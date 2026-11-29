// Read-only views of one coherent publication snapshot.
//
// Every view answers the same two questions from a single source: which paths
// exist, and what mode and bytes each path has. The verifier never mixes
// sources, so a staged blob is checked against the staged manifest, a commit
// tree against the manifest inside that tree, and the working tree against the
// manifest on disk.
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { lstat, readFile, realpath } from "node:fs/promises";
import path from "node:path";

const run = promisify(execFile);

export async function git(root, args, options = {}) {
  const { stdout } = await run("git", args, {
    cwd: root,
    encoding: "buffer",
    maxBuffer: 256 * 1024 * 1024,
    ...options,
  });
  return stdout;
}

// Git modes that can appear in a tree or the index.
function kindOfGitMode(mode) {
  if (mode === "100644") return "file";
  if (mode === "100755") return "executable";
  if (mode === "120000") return "symlink";
  if (mode === "160000") return "submodule";
  return "other";
}

/** Read many blobs through one `git cat-file --batch` process. */
async function readBlobs(root, oids) {
  const unique = [...new Set(oids)];
  if (!unique.length) return new Map();
  const child = spawn("git", ["cat-file", "--batch"], {
    cwd: root,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const chunks = [];
  child.stdout.on("data", (c) => chunks.push(c));
  const done = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(Error("git cat-file failed")),
    );
  });
  child.stdin.end(unique.join("\n") + "\n");
  await done;
  const out = Buffer.concat(chunks);
  const blobs = new Map();
  let offset = 0;
  for (const oid of unique) {
    const eol = out.indexOf(10, offset);
    const header = out.subarray(offset, eol).toString();
    const [got, type, size] = header.split(" ");
    if (got !== oid || type !== "blob")
      throw Error("Unexpected Git object " + header);
    const start = eol + 1;
    blobs.set(oid, out.subarray(start, start + Number(size)));
    offset = start + Number(size) + 1;
  }
  return blobs;
}

function splitZ(buffer) {
  return buffer.toString("utf8").split("\0").filter(Boolean);
}

/** The staged index: exactly what the next `git commit` would record. */
export async function indexSnapshot(root) {
  const entries = new Map();
  const records = splitZ(await git(root, ["ls-files", "--stage", "-z"]));
  for (const record of records) {
    const tab = record.indexOf("\t");
    const [mode, oid, stage] = record.slice(0, tab).split(" ");
    const file = record.slice(tab + 1);
    if (stage !== "0") throw Error("Unresolved merge conflict: " + file);
    entries.set(file, { kind: kindOfGitMode(mode), oid });
  }
  const blobs = await readBlobs(
    root,
    [...entries.values()]
      .filter((e) => e.kind !== "submodule")
      .map((e) => e.oid),
  );
  return finish("index", entries, (e) => blobs.get(e.oid));
}

/** A commit tree: exactly what pushing that commit would disclose. */
export async function commitSnapshot(root, rev) {
  const commit = (
    await git(root, ["rev-parse", "--verify", "--quiet", rev + "^{commit}"])
  )
    .toString()
    .trim();
  const entries = new Map();
  for (const record of splitZ(
    await git(root, ["ls-tree", "-r", "-z", "--full-tree", commit]),
  )) {
    const tab = record.indexOf("\t");
    const [mode, , oid] = record.slice(0, tab).split(" ");
    entries.set(record.slice(tab + 1), { kind: kindOfGitMode(mode), oid });
  }
  const blobs = await readBlobs(
    root,
    [...entries.values()]
      .filter((e) => e.kind !== "submodule")
      .map((e) => e.oid),
  );
  return finish("commit " + commit.slice(0, 12), entries, (e) =>
    blobs.get(e.oid),
  );
}

/**
 * The working tree as a reviewer sees it: tracked paths plus untracked,
 * non-ignored paths. A tracked path deleted from disk is absent here; it is
 * still present in the index snapshot, which is verified separately.
 */
export async function worktreeSnapshot(root) {
  const base = await realpath(root);
  const listed = splitZ(
    await git(root, [
      "ls-files",
      "--cached",
      "--others",
      "--exclude-standard",
      "-z",
    ]),
  );
  const entries = new Map();
  for (const file of new Set(listed)) {
    const full = path.join(base, file);
    const stat = await lstat(full).catch(() => null);
    if (!stat) continue;
    let kind = stat.isSymbolicLink()
      ? "symlink"
      : stat.isDirectory()
        ? "submodule"
        : !stat.isFile()
          ? "other"
          : stat.mode & 0o111
            ? "executable"
            : "file";
    // A regular file reached through a symlinked directory is still a link
    // out of the repository.
    if (kind === "file" && (await realpath(full)) !== full) kind = "symlink";
    entries.set(file, { kind, full });
  }
  return finish("working tree", entries, (e) => readFile(e.full));
}

/** Read a directory of generated files, such as `dist`, as a snapshot. */
export async function directorySnapshot(dir, label = "artifact") {
  const { readdir } = await import("node:fs/promises");
  const base = await realpath(dir);
  const entries = new Map();
  for (const item of await readdir(base, {
    recursive: true,
    withFileTypes: true,
  })) {
    const full = path.join(item.parentPath, item.name);
    if (item.isDirectory()) continue;
    const kind = item.isSymbolicLink()
      ? "symlink"
      : !item.isFile()
        ? "other"
        : (await lstat(full)).mode & 0o111
          ? "executable"
          : "file";
    entries.set(path.relative(base, full).split(path.sep).join("/"), {
      kind,
      full,
    });
  }
  return finish(label, entries, (e) => readFile(e.full));
}

function finish(label, entries, load) {
  return {
    label,
    paths: () => [...entries.keys()].sort(),
    has: (file) => entries.has(file),
    kind: (file) => entries.get(file)?.kind,
    async read(file) {
      const entry = entries.get(file);
      if (!entry) throw Error(`${label}: missing ${file}`);
      if (entry.kind !== "file")
        throw Error(`${label}: ${file} is a ${entry.kind}, not a regular file`);
      const bytes = await load(entry);
      if (!bytes) throw Error(`${label}: unreadable ${file}`);
      return Buffer.from(bytes);
    },
  };
}

/** Commits that would leave this repository if HEAD were pushed. */
export async function outgoingCommits(root, { base, head = "HEAD" } = {}) {
  const hasHead = await git(root, ["rev-parse", "--verify", "--quiet", head])
    .then(() => true)
    .catch(() => false);
  if (!hasHead) return [];
  const args = base
    ? ["rev-list", "--reverse", `${base}..${head}`]
    : ["rev-list", "--reverse", head, "--not", "--remotes"];
  return (await git(root, args)).toString().split("\n").filter(Boolean);
}
