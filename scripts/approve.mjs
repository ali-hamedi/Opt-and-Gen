// Record the digest of files you have reviewed, by explicit path only.
//
//   node scripts/approve.mjs src/routes/Atlas.tsx README.md
//   node scripts/approve.mjs --input src/lib/new.ts          approve a new input
//   node scripts/approve.mjs --repository docs/new.md        approve a new repo file
//   node scripts/approve.mjs --asset publication/assets/f.png
//   node scripts/approve.mjs --remove docs/old.md            withdraw an approval
//
// Run it only after reading the exact diff of each named file. It never
// expands globs or directories, and a path that is not yet approved needs a
// section flag, so a new public file is always a deliberate decision.
import { readFile, writeFile, lstat } from "node:fs/promises";
import {
  ASSET_DIR,
  MANIFEST,
  checkPath,
  parseManifest,
  sha256,
} from "./publication.mjs";

import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export async function approveFiles(root, args, log = console.log) {
  const manifestPath = resolve(root, MANIFEST);
  const manifest = parseManifest(await readFile(manifestPath));
  const sections = {
    "--input": "inputs",
    "--repository": "repository",
    "--asset": "assets",
  };
  let section = null;
  let remove = false;
  for (const arg of args) {
    if (arg in sections) {
      section = sections[arg];
      continue;
    }
    if (arg === "--remove") {
      remove = true;
      continue;
    }
    const file = checkPath(arg);
    const key = (s) => (s === "assets" ? file.slice(ASSET_DIR.length) : file);
    const current = Object.keys(sections)
      .map((f) => sections[f])
      .find((s) => Object.hasOwn(manifest[s], key(s)));
    if (remove) {
      if (!current) throw Error(file + " is not approved");
      delete manifest[current][key(current)];
      log(`withdrawn  ${file}`);
      continue;
    }
    const target = current ?? section;
    if (!target)
      throw Error(
        `${file} is not approved yet; name a section (--input, --repository or --asset)`,
      );
    if (target === "assets" && !file.startsWith(ASSET_DIR))
      throw Error("Assets live in " + ASSET_DIR);
    const stat = await lstat(resolve(root, file));
    if (!stat.isFile() || stat.mode & 0o111)
      throw Error(file + " must be a non-executable regular file");
    const digest = sha256(await readFile(resolve(root, file)));
    const before = manifest[target][key(target)];
    manifest[target][key(target)] = digest;
    log(
      `${before === digest ? "unchanged " : before ? "updated   " : "added     "}${file}`,
    );
  }
  for (const s of ["inputs", "assets", "repository"])
    manifest[s] = Object.fromEntries(
      Object.entries(manifest[s]).sort(([a], [b]) =>
        a < b ? -1 : a > b ? 1 : 0,
      ),
    );
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  parseManifest(await readFile(manifestPath));
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  await approveFiles(process.cwd(), process.argv.slice(2));
