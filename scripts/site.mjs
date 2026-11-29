// Build or serve the public site from an isolated staging directory that holds
// only manifest-approved inputs.
//
//   node scripts/site.mjs                 build from the working tree
//   node scripts/site.mjs --from REV      build from the bytes of a commit
//   node scripts/site.mjs --dev           serve the staged working tree
//   node scripts/site.mjs --dev --preview serve it with unapproved readings from
//                                         private/ (local review only; never built)
//   node scripts/site.mjs --fixtures      build with synthetic test readings into
//                                         dist-fixtures/ (never dist/)
import { mkdir, writeFile, cp, rm, lstat, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";
import { commitSnapshot, directorySnapshot } from "./snapshot.mjs";
import { readingsPlugin } from "./readings-plugin.mjs";
import { noticesPlugin } from "./notices.mjs";
import { noteSite } from "./note-site.mjs";
import { SITE_BASE } from "./site-base.mjs";
import {
  ASSET_DIR,
  CATALOGUE,
  MANIFEST,
  checkPath,
  parseManifest,
  sha256,
  validateAsset,
  validateCatalogue,
  verifyArtifact,
} from "./publication.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const fromIndex = process.argv.indexOf("--from");
const rev = fromIndex > 0 ? process.argv[fromIndex + 1] : null;
const dev = process.argv.includes("--dev");
const preview = process.argv.includes("--preview");
const fixtures = process.argv.includes("--fixtures");
if (preview && !dev) throw Error("--preview is for the local development server only; it cannot build an artifact");
if (preview && fixtures) throw Error("--preview and --fixtures are exclusive");
if (rev && (preview || fixtures)) throw Error("--from builds the public site only");
const readingsMode = preview ? "preview" : fixtures ? "fixtures" : "public";
const outDir = fixtures ? "dist-fixtures" : "dist";

// A minimal snapshot over approved paths in the working tree. Repository
// inventory is check-tree's job; the build only needs to prove that every
// staged byte is an approved, regular file inside the root.
function approvedFiles() {
  return {
    label: "working tree",
    has: () => true,
    async read(file) {
      const full = path.join(root, checkPath(file));
      const stat = await lstat(full);
      if (!stat.isFile() || (await realpath(full)) !== full)
        throw Error(file + " is not a regular file inside the repository");
      if (stat.mode & 0o111) throw Error(file + " is executable");
      return readFile(full);
    },
  };
}

const source = rev ? await commitSnapshot(root, rev) : approvedFiles();
const manifest = parseManifest(await source.read(MANIFEST));
const approved = async (file, digest) => {
  const bytes = await source.read(file);
  if (sha256(bytes) !== digest)
    throw Error(`${source.label}: changed since review: ${file}`);
  return bytes;
};

// The stage path is fixed on purpose. Rolldown derives chunk hashes partly
// from module paths, so a random temporary directory made every build emit
// different file names. A fixed path relative to the checkout keeps two builds
// of the same inputs byte-identical (see docs/implementation.md).
// Development servers and fixture builds use their own stages, so a preview can
// run while the public site is built.
const stage = path.join(root, dev ? ".atlas-stage-dev" : fixtures ? ".atlas-stage-fixtures" : ".atlas-stage");
await rm(stage, { recursive: true, force: true });
await mkdir(stage);
try {
  for (const [file, digest] of Object.entries(manifest.inputs)) {
    const dest = path.join(stage, file);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, await approved(file, digest));
  }
  validateCatalogue(
    JSON.parse(await readFile(path.join(stage, CATALOGUE), "utf8")),
    manifest.assets,
  );
  const figures = new Map();
  for (const [name, digest] of Object.entries(manifest.assets)) {
    const bytes = await approved(ASSET_DIR + name, digest);
    validateAsset(name, bytes);
    figures.set("figures/" + name, bytes);
  }
  for (const file of ["publication/concept-aliases.json", ...(fixtures ? ["publication/rewrite-status.csv"] : [])]) {
    await writeFile(path.join(stage,file),await approved(file,manifest.repository[file] ?? manifest.inputs[file]));
  }
  if (fixtures) {
    await writeFile(path.join(stage, MANIFEST), JSON.stringify(manifest));
    const {fixtureNotes} = await import("../tests/fixtures/content-vault.mjs");
    await fixtureNotes(stage, JSON.parse(await readFile(path.join(stage, CATALOGUE))));
  }
  const config = {
    root: stage,
    configFile: false,
    envDir: false,
    base: SITE_BASE,
    publicDir: false,
    logLevel: "warn",
    oxc: { jsx: { runtime: "automatic" } },
    server: {
      host: "127.0.0.1",
      fs: { strict: true, allow: [stage, path.join(root, "node_modules")] },
    },
    plugins: [
      readingsPlugin({ mode: readingsMode, stage, root }),
      noticesPlugin(),
      await noteSite(path.join(stage,"publication"),SITE_BASE),
      {
        name: "approved-attachments",
        generateBundle() {
          for (const [fileName, source] of figures)
            this.emitFile({ type: "asset", fileName, source });
        },
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const url = req.url?.split("?")[0] ?? "";
            const name = url.startsWith(SITE_BASE) ? url.slice(SITE_BASE.length) : "";
            if (!figures.has(name)) return next();
            res.setHeader(
              "Content-Type",
              name.endsWith(".pdf")
                ? "application/pdf"
                : name.endsWith(".png")
                  ? "image/png"
                  : "image/jpeg",
            );
            res.end(figures.get(name));
          });
        },
      },
    ],
    build: {
      sourcemap: false,
      assetsInlineLimit: 0,
      reportCompressedSize: false,
    },
  };
  if (dev) {
    const server = await createServer(config);
    await server.listen();
    server.printUrls();
    await new Promise((resolve) => {
      for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, resolve);
    });
    await server.close();
  } else {
    await build(config);
    const dir = path.join(stage, "dist");
    await cp(path.join(dir, "index.html"), path.join(dir, "404.html"));
    await writeFile(path.join(dir, ".nojekyll"), "");
    const result = await verifyArtifact(
      await directorySnapshot(dir, "artifact"),
      manifest,
      { forbidden: [stage, root], base: SITE_BASE },
    );
    if (!result.ok) throw Error(result.problems.join("\n"));
    await rm(path.join(root, outDir), { force: true, recursive: true });
    await cp(dir, path.join(root, outDir), { recursive: true });
    console.log(
      `Built ${rev ? "commit " + rev : "working tree"}${fixtures ? " with synthetic fixture readings" : ""} into ${outDir}/ for ${SITE_BASE} and verified the artifact.`,
    );
  }
} finally {
  await rm(stage, { recursive: true, force: true });
}
