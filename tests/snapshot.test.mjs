// Adversarial publication checks against disposable Git repositories.
// Each scenario builds a repository whose committed state is approved, then
// tampers with exactly one Git view and asserts the checker rejects that view.
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile, chmod, symlink, readFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const checker = fileURLToPath(new URL("../scripts/check-tree.mjs", import.meta.url));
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

const catalogue = (extra = {}) =>
  JSON.stringify(
    {
      papers: [
        { id: "a", title: "Paper A", shortTitle: "A", authors: ["X. Author"], year: 2019, venue: "Venue", url: "https://example.org/a", lenses: ["l"] },
        { id: "b", title: "Paper B", shortTitle: "B", authors: ["Y. Author"], year: 2020, venue: "Venue", url: "https://example.org/b", lenses: ["l"] },
      ],
      relations: [
        { source: "b", target: "a", type: "cites", description: "B cites A.", locator: "Section 1", url: "https://example.org/b", attribution: "Author" },
      ],
      lenses: [{ id: "l", title: "Lens" }],
      ...extra,
    },
    null,
    2,
  );

async function fixture() {
  const dir = await mkdtemp(path.join(tmpdir(), "atlas-git-"));
  const g = (...args) => run("git", args, { cwd: dir, env });
  await g("init", "-q", "-b", "main");
  await g("config", "core.hooksPath", "/dev/null");
  await g("config", "core.fileMode", "true");
  const files = {
    "index.html": "<!doctype html><title>Fixture</title>",
    "publication/catalogue.json": catalogue(),
    "README.md": "# Approved readme\n",
  };
  const write = async (file, body) => {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await writeFile(path.join(dir, file), body);
  };
  for (const [f, b] of Object.entries(files)) await write(f, b);
  const manifest = {
    inputs: { "index.html": sha(files["index.html"]), "publication/catalogue.json": sha(files["publication/catalogue.json"]) },
    assets: {},
    repository: { "README.md": sha(files["README.md"]) },
  };
  const setManifest = (m) => write("publication/release.json", JSON.stringify(m, null, 2));
  await setManifest(manifest);
  await g("add", "-A");
  await g("commit", "-q", "-m", "approved base");
  // Pretend the base is already published, so only later commits are outgoing.
  await g("update-ref", "refs/remotes/origin/main", "HEAD");
  const check = async (...args) => {
    try {
      const { stdout } = await run(process.execPath, [checker, ...args], { cwd: dir, env });
      return { ok: true, out: stdout };
    } catch (error) {
      return { ok: false, out: String(error.stdout) + String(error.stderr) };
    }
  };
  return { dir, g, write, manifest, setManifest, check, done: () => rm(dir, { recursive: true, force: true }) };
}

const rejected = (result, pattern) => {
  assert.equal(result.ok, false, "expected rejection, got:\n" + result.out);
  assert.match(result.out, pattern);
};

test("an approved fixture passes every view", async () => {
  const f = await fixture();
  try {
    const result = await f.check();
    assert.equal(result.ok, true, result.out);
    assert.match(result.out, /✓ working tree/);
    assert.match(result.out, /✓ index/);
  } finally {
    await f.done();
  }
});

test("A. clean working tree with malicious staged bytes", async () => {
  const f = await fixture();
  try {
    const canary = "private-" + randomUUID();
    await f.write("README.md", "# Approved readme\n" + canary);
    await f.g("add", "README.md");
    await f.write("README.md", "# Approved readme\n"); // restore the reviewed bytes on disk
    // The working tree alone still looks approved: this is the reviewer's exploit.
    assert.equal((await f.check("--worktree")).ok, true);
    rejected(await f.check("--index"), /index: changed since review: README\.md/);
    rejected(await f.check(), /index: changed since review: README\.md/);
    // Committing the staged bytes produces a commit the outgoing check refuses.
    await f.g("commit", "-q", "-m", "looks harmless");
    rejected(await f.check("--outgoing"), /commit [0-9a-f]{12}: changed since review: README\.md/);
  } finally {
    await f.done();
  }
});

test("B. unapproved file that exists only in the index", async () => {
  const f = await fixture();
  try {
    await f.write("notes/secret.md", "synthetic private note");
    await f.g("add", "notes/secret.md");
    await unlink(path.join(f.dir, "notes/secret.md"));
    assert.equal((await f.check("--worktree")).ok, true);
    rejected(await f.check("--index"), /index: unreviewed file notes\/secret\.md/);
  } finally {
    await f.done();
  }
});

test("C. a changed manifest cannot smuggle invalid approvals", async () => {
  const f = await fixture();
  try {
    // Wrong digest for a newly approved file.
    await f.write("notes/private.md", "synthetic private note");
    await f.setManifest({ ...f.manifest, repository: { ...f.manifest.repository, "notes/private.md": sha("something else") } });
    await f.g("add", "-A");
    rejected(await f.check("--index"), /changed since review: notes\/private\.md/);
    // Traversal in an approved path.
    await f.setManifest({ ...f.manifest, repository: { ...f.manifest.repository, "../outside.md": sha("x") } });
    await f.g("add", "-A");
    rejected(await f.check("--index"), /Unsafe release path/);
    // Unknown top-level manifest section.
    await f.setManifest({ ...f.manifest, extra: {} });
    await f.g("add", "-A");
    rejected(await f.check("--index"), /must contain exactly/);
    // A catalogue with an unknown nested field, even with a correct digest.
    await f.g("checkout", "-q", "--", ".");
    await f.g("reset", "-q", "--hard");
    const tampered = JSON.parse(catalogue());
    tampered.relations[0].privateHypothesis = "synthetic private claim";
    const body = JSON.stringify(tampered);
    await f.write("publication/catalogue.json", body);
    await f.setManifest({ ...f.manifest, inputs: { ...f.manifest.inputs, "publication/catalogue.json": sha(body) } });
    await f.g("add", "-A");
    rejected(await f.check("--index"), /unknown field "privateHypothesis"/);
  } finally {
    await f.done();
  }
});

test("D. executable bits and unexpected binaries are rejected even when approved", async () => {
  const f = await fixture();
  try {
    await chmod(path.join(f.dir, "README.md"), 0o755);
    await f.g("add", "README.md");
    rejected(await f.check("--index"), /README\.md is a executable/);
    await chmod(path.join(f.dir, "README.md"), 0o644);
    await f.g("add", "README.md");
    // A binary file approved under its real digest.
    const blob = Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0, 1, 2, 3]);
    await f.write("docs/tool.bin", blob);
    await f.setManifest({ ...f.manifest, repository: { ...f.manifest.repository, "docs/tool.bin": createHash("sha256").update(blob).digest("hex") } });
    await f.g("add", "-A");
    rejected(await f.check("--index"), /Unexpected binary file: docs\/tool\.bin/);
    // An approved attachment whose bytes are not the declared image type.
    await f.g("rm", "-q", "--cached", "docs/tool.bin");
    await unlink(path.join(f.dir, "docs/tool.bin"));
    const fake = Buffer.from("synthetic-private-canary");
    await f.write("publication/assets/figure.png", fake);
    await f.setManifest({ ...f.manifest, assets: { "figure.png": createHash("sha256").update(fake).digest("hex") } });
    await f.g("add", "-A");
    rejected(await f.check("--index"), /figure\.png is not a PNG/);
  } finally {
    await f.done();
  }
});

test("E. a private intermediate commit is caught behind a clean tip", async () => {
  const f = await fixture();
  try {
    await f.write("notes/secret.md", "synthetic private note");
    await f.g("add", "-A");
    await f.g("commit", "-q", "-m", "oops");
    const leaked = (await f.g("rev-parse", "HEAD")).stdout.trim();
    await f.g("rm", "-q", "notes/secret.md");
    await f.g("commit", "-q", "-m", "clean up");
    const tip = (await f.g("rev-parse", "HEAD")).stdout.trim();
    // The tip, index and working tree are all clean on their own.
    assert.equal((await f.check("--worktree", "--index", "--commit", "HEAD")).ok, true);
    const pattern = new RegExp(`commit ${leaked.slice(0, 12)}: unreviewed file notes/secret\\.md`);
    rejected(await f.check("--outgoing"), pattern);
    rejected(await f.check(), pattern);
    // The pre-push hook receives the refs being pushed on stdin.
    const hook = await new Promise((resolve) => {
      const child = execFile(process.execPath, [checker, "--pre-push"], { cwd: f.dir, env }, (error, stdout, stderr) =>
        resolve({ ok: !error, out: stdout + stderr }),
      );
      child.stdin.end(`refs/heads/main ${tip} refs/heads/main ${"0".repeat(40)}\n`);
    });
    rejected(hook, pattern);
  } finally {
    await f.done();
  }
});

test("F. symlinks and escaped paths never count as approved files", async () => {
  const f = await fixture();
  try {
    const outside = path.join(f.dir, "..", "outside-" + randomUUID() + ".md");
    await writeFile(outside, "# Approved readme\n"); // identical bytes, reached by a link
    await unlink(path.join(f.dir, "README.md"));
    await symlink(outside, path.join(f.dir, "README.md"));
    rejected(await f.check("--worktree"), /README\.md is a symlink/);
    await f.g("add", "README.md");
    rejected(await f.check("--index"), /README\.md is a symlink/);
    await f.g("commit", "-q", "-m", "link");
    rejected(await f.check("--outgoing"), /README\.md is a symlink/);
    await rm(outside);
    // A symlinked directory cannot carry approved paths out of the repository.
    await f.g("reset", "-q", "--hard", "origin/main");
    const elsewhere = await mkdtemp(path.join(tmpdir(), "atlas-elsewhere-"));
    await writeFile(path.join(elsewhere, "secret.md"), "synthetic private note");
    await symlink(elsewhere, path.join(f.dir, "docs"));
    rejected(await f.check("--worktree"), /docs is a symlink|unreviewed file docs/);
    await rm(elsewhere, { recursive: true });
  } finally {
    await f.done();
  }
});

test("the build stages the bytes of a named commit, not the working tree", async () => {
  // Reading a commit snapshot must ignore working-tree edits entirely.
  const { commitSnapshot } = await import("../scripts/snapshot.mjs");
  const f = await fixture();
  try {
    await f.write("README.md", "edited on disk only");
    const snapshot = await commitSnapshot(f.dir, "HEAD");
    assert.equal(String(await snapshot.read("README.md")), "# Approved readme\n");
    assert.equal(String(await readFile(path.join(f.dir, "README.md"))), "edited on disk only");
  } finally {
    await f.done();
  }
});
