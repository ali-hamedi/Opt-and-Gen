// Adversarial tests for the source boundary (scripts/vault-scope.mjs). Every
// file here is synthetic; the canary strings stand in for private material.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import http from "node:http";
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ALLOWED_ROOTS, checkRelative, openScope } from "../scripts/vault-scope.mjs";
import { indexVault, search, graph } from "../local/index.mjs";
import { scanVault } from "../scripts/vault-match.mjs";
import { parseNote } from "../src/lib/markdown.ts";

const CANARY = "forbidden-" + randomUUID();
const SECRET_TITLE = "Secret manuscript " + CANARY.slice(-8);

/** A vault with allowed notes beside forbidden siblings, root files and escapes. */
async function adversarialVault() {
  const top = await mkdtemp(path.join(os.tmpdir(), "scope-"));
  const vault = path.join(top, "vault");
  const outside = path.join(top, "outside");
  const files = {
    "Opt-research/papers/Allowed paper.md": `# Allowed paper\nLinks to [[${SECRET_TITLE}]] and [[Run log|a run]] and [[Math note]].\n![[secret-figure.png]]\n`,
    "Opt-research/notes/Allowed note.md": "# Allowed note\nPlain allowed text.\n",
    "Math/Math note.md": "# Math note\n$x^2$\n",
    "ML/ML note.md": "# ML note\nSee [[Diary]].\n",
    // forbidden: root-level manuscript, sibling folders, other vault folders, attachments
    [`Opt-research/${SECRET_TITLE}.md`]: `# ${SECRET_TITLE}\n${CANARY} root-level manuscript\n`,
    "Opt-research/experiments/Run log.md": `# Run log\n${CANARY} sibling folder\n`,
    "Opt-research/reflections/Reflection.md": `# Reflection\n${CANARY}\n`,
    "Opt-research/secret-figure.png": CANARY,
    "Private/Diary.md": `# Diary\n${CANARY} other folder\n`,
    "Root note.md": `# Root note\n${CANARY} vault root\n`,
  };
  for (const [rel, body] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(vault, rel)), { recursive: true });
    await writeFile(path.join(vault, rel), body);
  }
  await mkdir(outside, { recursive: true });
  await writeFile(path.join(outside, "secret.md"), `# Outside\n${CANARY} outside the vault\n`);
  // escaping symlinks: a file and a folder inside allowed roots
  await symlink(path.join(outside, "secret.md"), path.join(vault, "Math/Escape.md"));
  await symlink(path.join(vault, "Private"), path.join(vault, "ML/linked-private"));
  await symlink(path.join(vault, "Opt-research", SECRET_TITLE + ".md"), path.join(vault, "Opt-research/notes/Alias.md"));
  return { top, vault, outside };
}

/**
 * Make forbidden folders unlistable: any attempt to list them (or the
 * Opt-research root) fails, so a passing scan proves they were not traversed.
 */
async function lockForbidden(vault) {
  for (const d of ["Opt-research/experiments", "Opt-research/reflections", "Private"]) await chmod(path.join(vault, d), 0o000);
  await chmod(path.join(vault, "Opt-research"), 0o311); // enter, never list
  await chmod(vault, 0o311);
}
async function unlock(vault) {
  await chmod(vault, 0o755);
  await chmod(path.join(vault, "Opt-research"), 0o755);
  for (const d of ["Opt-research/experiments", "Opt-research/reflections", "Private"]) await chmod(path.join(vault, d), 0o755);
}
const isRoot = process.getuid?.() === 0;

test("the allowlist is exactly the four readable folders", () => {
  assert.deepEqual([...ALLOWED_ROOTS], ["Opt-research/papers", "Opt-research/notes", "Math", "ML"]);
  assert.throws(() => { ALLOWED_ROOTS.push("x"); });
});

test("lexical check: traversal, encoded traversal, absolute and sibling paths are refused", () => {
  for (const ok of ["Math/a.md", "ML/b/c.md", "Opt-research/papers/p.md", "Opt-research/notes/x y.md", "Math/100%.md"])
    assert.equal(checkRelative(ok), ok);
  for (const bad of [
    "Opt-research/Draft.md", "Opt-research/experiments/x.md", "Opt-research/papers", "Opt-research/papersX/a.md",
    "Private/x.md", "Root.md", "math/a.md", "", "/etc/passwd", "C:/x.md", "Math\\..\\Private\\x.md",
    "Math/../Private/x.md", "Math/./a.md", "Math//a.md", "Opt-research/papers/../Draft.md",
    "Math/%2e%2e/Private/x.md", "Math/%2E%2E%2FPrivate%2Fx.md", "Math/%252e%252e/Private/x.md",
    "Math%2f..%2fPrivate/x.md", "Math/.hidden.md", "Math/a.md\0", "Opt-research/notes/%2e%2e/Draft.md",
  ])
    assert.throws(() => checkRelative(bad), /./, JSON.stringify(bad));
});

test("allowed notes read; forbidden siblings, root files, attachments and escaping symlinks do not", async () => {
  const { top, vault } = await adversarialVault();
  try {
    const scope = await openScope(vault);
    assert.match((await scope.read("Opt-research/papers/Allowed paper.md")).toString(), /Allowed paper/);
    assert.match((await scope.read("Math/Math note.md")).toString(), /Math note/);
    for (const rel of [
      `Opt-research/${SECRET_TITLE}.md`, "Opt-research/experiments/Run log.md", "Opt-research/secret-figure.png",
      "Private/Diary.md", "Root note.md", "Math/Escape.md", "ML/linked-private/Diary.md", "Opt-research/notes/Alias.md",
      "Math/../Private/Diary.md", "Math/%2e%2e/Private/Diary.md",
    ])
      await assert.rejects(scope.read(rel), /./, rel);
    assert.deepEqual(await scope.files(".md"), [
      "ML/ML note.md", "Math/Math note.md", "Opt-research/notes/Allowed note.md", "Opt-research/papers/Allowed paper.md",
    ]);
  } finally {
    await rm(top, { recursive: true, force: true });
  }
});

test("a readable folder that is itself a symlink, or a symlinked vault, is refused", async () => {
  const { top, vault } = await adversarialVault();
  try {
    await rm(path.join(vault, "ML"), { recursive: true });
    await symlink(path.join(vault, "Private"), path.join(vault, "ML"));
    await assert.rejects(openScope(vault), /ML is not a plain directory/);
    await symlink(vault, path.join(top, "vault-link"));
    await assert.rejects(openScope(path.join(top, "vault-link")), /symbolic link/);
  } finally {
    await rm(top, { recursive: true, force: true });
  }
});

test("indexing never lists forbidden folders or the Opt-research root", { skip: isRoot && "permissions do not bind root" }, async () => {
  const { top, vault } = await adversarialVault();
  try {
    await lockForbidden(vault);
    const notes = await indexVault(vault);
    const scanned = await scanVault(vault);
    assert.deepEqual(notes.map((n) => n.path).sort(), scanned.map((n) => n.path).sort());
    assert.equal(notes.length, 4);
  } finally {
    await unlock(vault);
    await rm(top, { recursive: true, force: true });
  }
});

test("search, graph and note records carry no forbidden title, content or metadata", async () => {
  const { top, vault } = await adversarialVault();
  try {
    const notes = await indexVault(vault);
    const paper = notes.find((n) => n.title === "Allowed paper");
    assert.equal(Object.hasOwn(paper.links, SECRET_TITLE), false, "a forbidden wiki-link is not resolved");
    assert.equal(paper.missing.length, 2);
    const exposed = JSON.stringify({
      graph: graph(notes),
      search: search(notes, "").map((r) => ({ ...r, note: { ...r.note, raw: "", body: "", occurrences: [], targets: [] } })),
      hits: search(notes, CANARY),
      records: notes.map(({ body, raw, occurrences, targets, ...rest }) => (void body, void raw, void occurrences, void targets, rest)),
    });
    for (const leak of [CANARY, SECRET_TITLE, "Run log", "Diary", "Root note", "Reflection", "secret-figure", "Outside"])
      assert.doesNotMatch(exposed, new RegExp(leak), leak);
    // Rendering shows a placeholder, not the destination's name.
    const html = parseNote(paper.body, { base: "", resolve: (t) => (Object.hasOwn(paper.links, t) ? "/?note=" + paper.links[t] : null) }).html;
    assert.doesNotMatch(html, new RegExp(SECRET_TITLE));
    assert.doesNotMatch(html, />a run</);
    assert.match(html, /Private or unavailable/);
    assert.match(html, /Math note/);
  } finally {
    await rm(top, { recursive: true, force: true });
  }
});

function get(port, p) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: p, headers: { host: `127.0.0.1:${port}` } }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

test("the local reader cannot be made to serve a forbidden file", async () => {
  const { top, vault } = await adversarialVault();
  const child = spawn(process.execPath, ["local/server.mjs"], {
    env: { ...process.env, ATLAS_PORT: "0", ATLAS_VAULT: vault },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    const port = await new Promise((resolve, reject) => {
      child.stdout.on("data", (c) => {
        const m = String(c).match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (m) resolve(Number(m[1]));
      });
      child.once("exit", (code) => reject(Error("server exited " + code)));
    });
    const id = (rel) => createHash("sha256").update(rel).digest("hex");
    for (const rel of [`Opt-research/${SECRET_TITLE}.md`, "Opt-research/experiments/Run log.md", "Private/Diary.md", "Math/Escape.md"])
      assert.equal((await get(port, "/api/note/" + id(rel))).status, 404, rel);
    for (const p of ["/Private/Diary.md", "/Opt-research/secret-figure.png", "/%2e%2e/outside/secret.md", "/api/note/..%2f..%2fPrivate%2fDiary.md"])
      assert.notEqual((await get(port, p)).status, 200, p);
    const everything = [
      (await get(port, "/api/graph")).body,
      (await get(port, "/api/notes?q=")).body,
      (await get(port, "/api/notes?q=" + encodeURIComponent(CANARY))).body,
      (await get(port, "/api/note/" + id("Opt-research/papers/Allowed paper.md"))).body,
    ].join("\n");
    assert.doesNotMatch(everything, new RegExp(CANARY));
    assert.doesNotMatch(everything.replace(/"raw":"(?:[^"\\]|\\.)*"/g, ""), new RegExp(SECRET_TITLE), "only the allowed note's own text may name it");
    assert.equal(JSON.parse((await get(port, "/api/graph")).body).nodes.length, 4);
  } finally {
    child.kill();
    await rm(top, { recursive: true, force: true });
  }
});

test("the reading CLI refuses an inventory from before the boundary and forbidden owner files", async () => {
  const { top, vault } = await adversarialVault();
  const root = await mkdtemp(path.join(os.tmpdir(), "scope-root-"));
  const REPO = path.resolve(".");
  const run = (...args) =>
    new Promise((resolve) => {
      const c = spawn(process.execPath, [path.join(REPO, "scripts/readings.mjs"), ...args], {
        env: { ...process.env, NEUROFOLD_ROOT: root, NEUROFOLD_VAULT: vault, USER: "tester" },
      });
      let out = "";
      c.stdout.on("data", (x) => (out += x));
      c.stderr.on("data", (x) => (out += x));
      c.on("close", (code) => resolve({ code, out }));
    });
  try {
    await mkdir(path.join(root, "publication"), { recursive: true });
    for (const f of ["catalogue.json", "concept-aliases.json"])
      await writeFile(path.join(root, "publication", f), await readFile(path.join(REPO, "publication", f)));
    await mkdir(path.join(root, "private"), { recursive: true });
    // An old whole-vault inventory naming a forbidden note.
    await writeFile(path.join(root, "private/inventory.json"), JSON.stringify({
      vault, items: [{ candidate: "old-notes", target: { type: "paper", id: "lth" }, paper: "lth", confidence: "VERIFIED", vaultPath: "Private/Diary.md", sourceDigest: "0".repeat(64), words: 10, stub: false }],
    }));
    const stale = await run("decide", "old-notes", "keep-private");
    assert.notEqual(stale.code, 0);
    assert.match(stale.out, /predates the source boundary/);
    // A fresh scan sees only the readable folders.
    const scan = await run("scan");
    assert.equal(scan.code, 0, scan.out);
    const inv = JSON.parse(await readFile(path.join(root, "private/inventory.json"), "utf8"));
    assert.deepEqual(inv.scope, [...ALLOWED_ROOTS]);
    assert.equal(inv.sources.notes, 4);
    assert.doesNotMatch(JSON.stringify(inv), new RegExp(CANARY));
    assert.equal(inv.items.every((i) => ALLOWED_ROOTS.some((r) => i.vaultPath.startsWith(r + "/"))), true);
  } finally {
    await rm(top, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});
