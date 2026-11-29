// The clean release candidate: one commit of exactly the approved files, and a
// refusal (with nothing left behind) for every way private material could leak.
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { lstat, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { cleanRelease, privateMaterial } from "../scripts/clean-release.mjs";

const run = promisify(execFile);
const sha = (s) => createHash("sha256").update(s).digest("hex");
const env = {
  ...process.env,
  GIT_AUTHOR_NAME: "Fixture",
  GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_NAME: "Fixture",
  GIT_COMMITTER_EMAIL: "fixture@example.invalid",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
};
const catalogue = JSON.stringify({
  papers: [
    { id: "a", title: "Paper A", shortTitle: "A", authors: ["X. Author"], year: 2019, venue: "Venue", url: "https://example.org/a", lenses: ["l"] },
    { id: "b", title: "Paper B", shortTitle: "B", authors: ["Y. Author"], year: 2020, venue: "Venue", url: "https://example.org/b", lenses: ["l"] },
  ],
  relations: [{ source: "b", target: "a", type: "cites", description: "B cites A.", locator: "Section 1", url: "https://example.org/b", attribution: "Author" }],
  lenses: [{ id: "l", title: "Lens" }],
});
const DRAFT_LINE = "This synthetic overview paragraph is long enough to count as private prose for the scan.";
const NOTE_LINE = "A synthetic vault note sentence that only the owner has written and never approved for release.";

/** A repository whose HEAD is fully approved, plus an ignored private/ and a fake vault. */
async function fixture(extra = {}) {
  const base = await mkdtemp(path.join(tmpdir(), "atlas-release-"));
  const dir = path.join(base, "repo");
  const vault = path.join(base, "vault");
  await mkdir(dir);
  const g = (...args) => run("git", args, { cwd: dir, env });
  await g("init", "-q", "-b", "main");
  await g("config", "core.hooksPath", "/dev/null");
  const write = async (root, file, body) => {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), body);
  };
  const files = {
    ".gitignore": "private/\n",
    "index.html": "<!doctype html><title>Fixture</title>",
    "publication/catalogue.json": catalogue,
    "README.md": "# Approved readme\n",
    ...extra,
  };
  for (const [f, b] of Object.entries(files)) await write(dir, f, b);
  const inputs = { "index.html": sha(files["index.html"]), "publication/catalogue.json": sha(catalogue) };
  const repository = Object.fromEntries(
    Object.entries(files).filter(([f]) => !(f in inputs)).map(([f, b]) => [f, sha(b)]),
  );
  await write(dir, "publication/release.json", JSON.stringify({ inputs, assets: {}, repository }, null, 2));
  await g("add", "-A");
  await g("commit", "-q", "-m", "approved base");
  // Private, ignored material and the vault note it points to.
  await write(vault, "Opt-research/papers/Secret reading.md", "# Notes\n\n" + NOTE_LINE + "\n");
  await write(dir, "private/inventory.json", JSON.stringify({ vault, items: [{ candidate: "a", vaultPath: "Opt-research/papers/Secret reading.md", sourceDigest: sha("x") }] }));
  await write(dir, "private/overviews/a.md", "## Overview\n\n" + DRAFT_LINE + "\n");
  const material = () => privateMaterial(dir, { home: "/nonexistent-home", user: "" });
  const release = async (name = "out", options = {}) =>
    cleanRelease({ root: dir, dest: path.join(base, name), material: await material(), ...options });
  return { base, dir, vault, g, write: (f, b) => write(dir, f, b), release, done: () => rm(base, { recursive: true, force: true }) };
}

const absent = async (p) => assert.equal(await lstat(p).catch(() => null), null, p + " should not exist");

test("a release is one commit of exactly the approved files, built from HEAD only", async () => {
  const f = await fixture();
  try {
    // Uncommitted and untracked bytes never reach the release.
    await f.write("README.md", "# Edited on disk\n" + DRAFT_LINE + "\n");
    await f.write("notes/untracked.md", "untracked");
    const r = await f.release("one");
    const g = (...a) => run("git", a, { cwd: r.dir, env }).then((x) => x.stdout.trim());
    assert.deepEqual(
      (await g("ls-tree", "-r", "--name-only", "HEAD")).split("\n").sort(),
      [".gitignore", "README.md", "index.html", "publication/catalogue.json", "publication/release.json"],
    );
    assert.equal(await g("rev-list", "--all", "--count"), "1");
    assert.equal(await g("remote"), "");
    assert.equal(await g("branch", "--show-current"), "main");
    assert.equal(await g("show", "HEAD:README.md"), "# Approved readme");
    assert.equal(r.placeholder, true);
    await absent(path.join(r.dir, "private"));
    // Hooks are not left disabled, and the pre-push check is installed.
    await assert.rejects(g("config", "--get", "core.hooksPath"));
    const hook = await stat(path.join(r.dir, ".git", "hooks", "pre-push"));
    assert.equal(hook.mode & 0o111, 0o111);
    assert.match(await readFile(path.join(r.dir, ".git", "hooks", "pre-push"), "utf8"), /check-tree\.mjs --pre-push/);
    // Same source and author: the same commit.
    const again = await f.release("two");
    assert.equal(again.sha, r.sha);
    const named = await f.release("three", { author: "Owner Name <owner@example.org>" });
    assert.notEqual(named.sha, r.sha);
    assert.equal(named.placeholder, false);
  } finally {
    await f.done();
  }
});

test("refuses an existing destination, one inside the repository, and a malformed author", async () => {
  const f = await fixture();
  try {
    await mkdir(path.join(f.base, "taken"));
    await assert.rejects(f.release("taken"), /already exists/);
    await assert.rejects(cleanRelease({ root: f.dir, dest: path.join(f.dir, "release"), material: { needles: [], lines: new Map(), digests: new Map() } }), /inside the repository/);
    await assert.rejects(cleanRelease({ root: f.dir, dest: f.dir, material: { needles: [], lines: new Map(), digests: new Map() } }), /inside the repository/);
    await assert.rejects(f.release("bad-author", { author: "no email" }), /RELEASE_AUTHOR/);
    await absent(path.join(f.base, "bad-author"));
  } finally {
    await f.done();
  }
});

test("refuses a source that fails the publication check", async () => {
  const f = await fixture();
  try {
    await f.write("notes/secret.md", "unreviewed");
    await f.g("add", "notes/secret.md");
    await f.g("commit", "-q", "-m", "unreviewed file");
    await assert.rejects(f.release(), /unreviewed file notes\/secret\.md/);
    await absent(path.join(f.base, "out"));
  } finally {
    await f.done();
  }
});

// Synthetic paths are assembled at run time so this file itself passes the
// release scan it tests.
const sep = "/";
const bs = "\\";
for (const [name, body, pattern] of [
  ["a local absolute path", `See ${sep}home${sep}someone/research for details.\n`, /README\.md:2: local absolute path/],
  ["a macOS path", `Copied from ${sep}Users${sep}someone/Desktop.\n`, /local absolute path/],
  ["a Windows path", `Copied from C:${bs}Users${bs}someone${bs}notes.\n`, /local absolute path/],
  ["a file URL", `Open file:${sep}${sep}${sep}etc/hosts.\n`, /local absolute path/],
  ["the vault note's path", "Source: Opt-research/papers/Secret reading.md\n", /contains the path of the vault note of candidate a/],
  ["a line of an AI overview draft", "Intro\n\n> " + DRAFT_LINE + "\n", /README\.md:4: repeats a line of private\/overviews\/a\.md/],
  ["a line of a private vault note", "- " + NOTE_LINE + "\n", /repeats a line of the vault note of candidate a/],
]) {
  test(`refuses ${name}`, async () => {
    const f = await fixture({ "README.md": "# Readme\n" + body });
    try {
      await assert.rejects(f.release(), pattern);
      await absent(path.join(f.base, "out"));
    } finally {
      await f.done();
    }
  });
}

test("refuses the vault location, an exact private file and an explicit canary", async () => {
  const f = await fixture();
  try {
    const material = await privateMaterial(f.dir, { home: "/nonexistent-home", user: "", extra: ["canary-7c1f"] });
    const repo = (body) => fixture({ "docs/x.md": body });
    const cases = [
      [`Vault: ${f.vault}\n`, /contains the vault path/],
      ["token canary-7c1f here\n", /contains canary 1/],
      ["## Overview\n\n" + DRAFT_LINE + "\n", /identical to private\/overviews\/a\.md/],
    ];
    for (const [body, pattern] of cases) {
      const r = await repo(body);
      try {
        await assert.rejects(cleanRelease({ root: r.dir, dest: path.join(r.base, "out"), material }), pattern);
      } finally {
        await r.done();
      }
    }
  } finally {
    await f.done();
  }
});

test("an approved reading may repeat its own note, and never-released paths are refused", async () => {
  const ok = await fixture({ "publication/readings/a.md": "# Reading\n\n" + NOTE_LINE + "\n" });
  try {
    const r = await ok.release();
    assert(r.files.some((x) => x.file === "publication/readings/a.md"));
  } finally {
    await ok.done();
  }
  const bad = await fixture({ "review/v5/log.md": "internal\n" });
  try {
    await assert.rejects(bad.release(), /review\/v5\/log\.md: this path is never released/);
  } finally {
    await bad.done();
  }
});
