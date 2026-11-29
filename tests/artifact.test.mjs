import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  readFile,
  writeFile,
  copyFile,
  symlink,
  readdir,
  rm,
} from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import os from "node:os";
import { randomUUID } from "node:crypto";

test("public and fixture artifacts exclude the private review route and data", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "atlas-release-test-")),
    root = process.cwd();
  try {
    const manifest = JSON.parse(await readFile("publication/release.json"));
    for (const file of [
      ...Object.keys(manifest.inputs),
      ...Object.keys(manifest.assets).map((n) => "publication/assets/" + n),
      "publication/release.json",
      "publication/concept-aliases.json",
      "publication/rewrite-status.csv",
      "scripts/publication.mjs",
      "scripts/snapshot.mjs",
      "scripts/site.mjs",
      ...["content","approve","note-site","vault-scope","vault-match","excalidraw"].map(n=>"scripts/"+n+".mjs"),
      "scripts/site-base.mjs",
      "scripts/notices.mjs",
      "scripts/readings-plugin.mjs",
      "package.json",
      ...Object.keys(manifest.repository).filter(file => file.startsWith("tests/fixtures/")),
    ]) {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await copyFile(file, path.join(dir, file));
    }
    await symlink(
      path.join(root, "node_modules"),
      path.join(dir, "node_modules"),
    );
    const canary = randomUUID();
    for (const folder of ["public", "content", "local", "private"]) {
      await mkdir(path.join(dir, folder), { recursive: true });
      await writeFile(
        path.join(dir, folder, "private-" + canary + ".txt"),
        canary,
      );
    }
    // Invalid preview input must stay unread in both builds.
    await writeFile(path.join(dir, "private/inventory.json"), canary);
    for (const [flags, output] of [[[], "dist"], [["--fixtures"], "dist-fixtures"]]) {
      await promisify(execFile)(process.execPath, ["scripts/site.mjs", ...flags], {
        cwd: dir,
        env: {
          ...process.env,
          VAULT: path.join(dir, "absent"),
          ATLAS_VAULT: path.join(dir, "absent"),
          SITE_BASE: "/Base-Check/",
        },
        stdio: "pipe",
      });
      const dist = path.join(dir, output);
      for (const file of await readdir(dist, { recursive: true, withFileTypes: true })) {
        if (!file.isFile()) continue;
        assert(!file.name.includes(canary));
        assert(!file.name.endsWith(".map"));
        const bytes = await readFile(path.join(file.parentPath, file.name));
        for (const marker of [canary, "/api/notes", "/review", "Owner review", "owner-review", "Open rendered preview"]) {
          assert(!bytes.includes(marker), `${output}/${file.name} contains ${marker}`);
        }
      }
      assert.deepEqual(
        await readFile(path.join(dist, "404.html")),
        await readFile(path.join(dist, "index.html")),
      );
      // The shell loads its bundles from the configured base path only.
      const html = await readFile(path.join(dist, "index.html"), "utf8");
      const urls = [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((m) => m[1]);
      assert(urls.length >= 2, `${output}: expected script and stylesheet URLs`);
      for (const url of urls) assert(url.startsWith("/Base-Check/assets/"), `${output}: ${url}`);
      // Bundled code and fonts ship with their licence notices.
      const { noticedPackages } = await import("../scripts/notices.mjs");
      const notices = await readFile(path.join(dist, "THIRD-PARTY-NOTICES.txt"), "utf8");
      const listed = noticedPackages(notices);
      for (const pkg of ["react", "react-dom", "react-router", "katex", "marked", "dompurify", "@fontsource-variable/source-serif-4", "@fontsource/ibm-plex-mono"])
        assert(listed.includes(pkg), `${output}: notices lack ${pkg}`);
      assert.match(notices, /Permission is hereby granted/);
      assert.match(notices, /SIL OPEN FONT LICENSE/i);
    }
    // Rebuild the same checkout after withdrawing a real fixture snapshot.
    const { fixtureNotes, matched, standalone } = await import("./fixtures/content-vault.mjs");
    const { content } = await import("../scripts/content.mjs");
    const pub = path.join(dir, "publication");
    const scope = await fixtureNotes(dir, JSON.parse(await readFile(path.join(pub, "catalogue.json"))));
    const published = JSON.parse(await readFile(path.join(pub, "notes.json"))).notes;
    const removed = published.find(n => n.path === standalone);
    const kept = published.find(n => n.path === matched);
    const fixtureMap = await readFile(path.join(dir, "dist-fixtures/sitemap.xml"), "utf8");
    assert(fixtureMap.includes("/Base-Check/notes/" + removed.slug + "</loc>"));
    await writeFile(path.join(pub, "notes.txt"), matched + "\n");
    await content(dir, scope, "sync");
    await promisify(execFile)(process.execPath, ["scripts/site.mjs"], {cwd:dir, env:{...process.env,SITE_BASE:"/Base-Check/"}});
    const sitemap = await readFile(path.join(dir, "dist/sitemap.xml"), "utf8");
    assert(sitemap.includes("/Base-Check/notes/" + kept.slug + "</loc>"));
    assert(!sitemap.includes(removed.slug));
    for (const name of await readdir(path.join(dir,"dist/assets"))) {
      if (!name.endsWith(".js")) continue;
      const js = await readFile(path.join(dir,"dist/assets",name),"utf8");
      assert(!js.includes(removed.slug) && !js.includes("tesseralstep"), name + " retains delisted note");
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("the base path is one validated setting", async () => {
  const { siteBase, DEFAULT_BASE } = await import("../scripts/site-base.mjs");
  assert.equal(siteBase(""), DEFAULT_BASE);
  assert.equal(DEFAULT_BASE, "/Opt-and-Gen/");
  for (const ok of ["/", "/Opt-and-Gen/", "/a/b-c_d.e/"]) assert.equal(siteBase(ok), ok);
  for (const bad of ["Opt-and-Gen/", "/Opt-and-Gen", "//", "/a//b/", "/../", "/a/./", "/a b/", "https://x/"])
    assert.throws(() => siteBase(bad), /SITE_BASE/, bad);
});

test("the artifact check rejects shell URLs outside the base path", async () => {
  const { verifyArtifact } = await import("../scripts/publication.mjs");
  const files = new Map([
    ["index.html", Buffer.from('<script type="module" src="/elsewhere/assets/index-AAAAAAAA.js"></script>')],
    [".nojekyll", Buffer.alloc(0)],
    ["THIRD-PARTY-NOTICES.txt", Buffer.from("== react@1.0.0 (MIT) ==\n\nMIT\n\n== react-dom@1.0.0 (MIT) ==\n\nMIT\n")],
  ]);
  files.set("404.html", files.get("index.html"));
  const snapshot = {
    label: "synthetic",
    paths: () => [...files.keys()],
    has: (f) => files.has(f),
    kind: () => "file",
    read: async (f) => files.get(f),
  };
  const manifest = { inputs: {}, assets: {}, repository: {} };
  const bad = await verifyArtifact(snapshot, manifest, { base: "/Opt-and-Gen/" });
  assert.equal(bad.ok, false);
  assert.match(bad.problems.join("\n"), /outside the base path \/Opt-and-Gen\//);
  const good = await verifyArtifact(snapshot, manifest, { base: "/elsewhere/" });
  assert.equal(good.ok, true, good.problems.join("\n"));
});

test("the artifact check requires licence notices for bundled code", async () => {
  const { verifyArtifact } = await import("../scripts/publication.mjs");
  const html = Buffer.from('<script type="module" src="/b/assets/index-AAAAAAAA.js"></script>');
  const files = new Map([["index.html", html], ["404.html", html], [".nojekyll", Buffer.alloc(0)]]);
  const snapshot = {
    label: "synthetic",
    paths: () => [...files.keys()],
    has: (f) => files.has(f),
    kind: () => "file",
    read: async (f) => files.get(f),
  };
  const manifest = { inputs: {}, assets: {}, repository: {} };
  assert.match((await verifyArtifact(snapshot, manifest, { base: "/b/" })).problems.join("\n"), /missing THIRD-PARTY-NOTICES.txt/);
  files.set("THIRD-PARTY-NOTICES.txt", Buffer.from("== react@1.0.0 (MIT) ==\n\nMIT\n"));
  assert.match((await verifyArtifact(snapshot, manifest, { base: "/b/" })).problems.join("\n"), /does not list react-dom/);
});
