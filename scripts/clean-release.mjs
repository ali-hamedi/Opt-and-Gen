// Create a clean public release candidate: a new directory holding only the
// files approved in publication/release.json, read from one commit, in a fresh
// Git repository with exactly one commit, branch main and no remote.
//
//   node scripts/clean-release.mjs DIR [--from REV] [--canary TEXT]...
//
// DIR must not exist and must be outside this repository. The source is HEAD
// unless --from names another commit; the working tree is never read, so
// uncommitted or untracked files cannot leak into a release.
//
// Author: RELEASE_AUTHOR="Name <email>". Without it a neutral placeholder is
// used and reported; the owner sets their own identity before publishing.
// Date: the source commit's date, so the same source and author always give
// the same release commit.
//
// It refuses (non-zero exit, nothing left behind) when the snapshot fails the
// publication check, a path is one that is never released, or a file contains
// a local absolute path, this checkout's or the vault's location, the local
// user or Git e-mail, or private material: bytes or long lines of anything in
// private/ (inventory, AI overview drafts, audits) or of a vault note listed
// in the private inventory. Digest-approved note snapshots may repeat their
// own source. The gateway metadata identifies the exact selected paths.
//
// Nothing is pushed and no remote is configured; see docs/publication.md.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { lstat, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { commitSnapshot, git } from "./snapshot.mjs";
import { checkPublic, parseList } from "./content.mjs";
import { openScope } from "./vault-scope.mjs";
import { MANIFEST, approvals, isText, sha256, verifySnapshot } from "./publication.mjs";

const run = promisify(execFile);
export const PRE_PUSH_HOOK = "#!/bin/sh\nexec node scripts/check-tree.mjs --pre-push\n";
export const PLACEHOLDER_AUTHOR = "Release candidate <release-candidate@example.invalid>";
const READINGS_DIR = "publication/readings/";
const NEVER = /^(?:private|review|node_modules|\.obsidian|\.git|dist[^/]*|\.atlas-stage[^/]*)(?:\/|$)|(?:^|\/)\.env(?:\.|$)/;
const MIN_LINE = 60;
const LOCAL_PATH = /\/(?:home|Users)\/[A-Za-z0-9._-]+|[A-Za-z]:(?:\\){1,2}Users(?:\\){1,2}[A-Za-z0-9._-]+|file:\/\/\/[A-Za-z]/;

// A line as it would read after copy and paste: no Markdown list, heading or
// quote marker, collapsed whitespace.
const normalise = (line) =>
  line.replace(/^\s*(?:[#>*+-]+|\d+[.)])\s+/, "").replace(/\s+/g, " ").trim();

function addLines(map, text, label, prefer = false) {
  for (const line of text.split("\n")) {
    const n = normalise(line);
    if (n.length >= MIN_LINE && (prefer || !map.has(n))) map.set(n, label);
  }
}

/**
 * Everything a release must not contain, each with a label that names where it
 * comes from but never repeats it.
 */
export async function privateMaterial(root, { home = os.homedir(), user = os.userInfo().username, extra = [] } = {}) {
  const needles = [];
  const vaultLabels = new Map();
  const lines = new Map();
  const digests = new Map();
  const needle = (text, label) => {
    if (typeof text === "string" && text.trim().length >= 4) needles.push({ text, label });
  };
  if (home && home !== "/") needle(home, "the home directory");
  needle(root, "this checkout's absolute path");
  if (user && user.length >= 3) needles.push({ re: new RegExp(`\\b${user.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`), label: "the local user name" });
  const email = await run("git", ["config", "user.email"], { cwd: root }).then((r) => r.stdout.trim(), () => "");
  needle(email, "the Git user e-mail");
  extra.forEach((text, i) => needle(text, `canary ${i + 1}`));
  const privateDir = path.join(root, "private");
  const entries = await readdir(privateDir, { recursive: true, withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const full = path.join(entry.parentPath, entry.name);
    const rel = path.relative(root, full);
    const bytes = await readFile(full);
    digests.set(sha256(bytes), rel);
    if (rel === path.join("private", "inventory.json")) {
      const inventory = JSON.parse(bytes.toString("utf8"));
      needle(inventory.vault, "the vault path");
      // Vault notes are read only through the allowlist gate; an entry outside
      // the readable folders is never opened (its path and digest still count).
      const scope = inventory.vault ? await openScope(inventory.vault).catch(() => null) : null;
      for (const item of inventory.items ?? []) {
        const label = `vault note of candidate ${item.candidate}`;
        vaultLabels.set(item.vaultPath, label);
        needle(item.vaultPath, `the path of the ${label}`);
        if (item.sourceDigest && !digests.has(item.sourceDigest)) digests.set(item.sourceDigest, `the ${label}`);
        if (!scope || !item.vaultPath || !scope.allows(item.vaultPath)) continue;
        const note = await scope.read(item.vaultPath).then((b) => b.toString("utf8"), () => null);
        if (note !== null) addLines(lines, note, `a line of the ${label}`);
      }
    } else if (/\.(?:md|txt)$/.test(entry.name) && isText(bytes)) {
      // Prose (drafts, audits). JSON metadata repeats catalogue fields such as
      // titles, so only its bytes are compared, not its lines.
      addLines(lines, bytes.toString("utf8"), `a line of ${rel}`, true);
    }
  }
  return { needles, lines, digests, vaultLabels };
}

/** Problems with one release file; messages name the source, never the text. */
export function scan(file, bytes, material, { noteLabel, metadataPaths, publishedLabels, approvedNote = false } = {}) {
  // An approved note snapshot may repeat its own source and any other vault
  // note that is itself published; nothing else from the vault.
  const allowed = (label) => label === `the ${noteLabel}` || (approvedNote && publishedLabels?.has(label.replace(/^(?:a line of )?the /, "")));
  const problems = new Set();
  const reading = file.startsWith(READINGS_DIR);
  const digest = material.digests.get(sha256(bytes));
  if (digest && !reading && !allowed(digest)) problems.add(`${file}: identical to ${digest}`);
  if (!isText(bytes)) return [...problems];
  bytes
    .toString("utf8")
    .split("\n")
    .forEach((line, i) => {
      const at = `${file}:${i + 1}`;
      if (LOCAL_PATH.test(line)) problems.add(`${at}: local absolute path`);
      for (const n of material.needles)
        if ((n.re ? n.re.test(line) : line.includes(n.text)) &&
          !(metadataPaths?.has(n.text) && n.label === "the path of the " + material.vaultLabels?.get(n.text))) problems.add(`${at}: contains ${n.label}`);
      const copied = !reading && material.lines.get(normalise(line));
      if (copied && !allowed(copied)) problems.add(`${at}: repeats ${copied}`);
    });
  return [...problems];
}

function parseAuthor(value) {
  const m = /^\s*([^<>\n]+?)\s*<([^<>\s@]+@[^<>\s@]+)>\s*$/.exec(value);
  if (!m) throw Error(`RELEASE_AUTHOR must look like "Name <email>", got ${JSON.stringify(value)}`);
  return { name: m[1], email: m[2] };
}

/** Build the release candidate. Throws, leaving nothing behind, on any problem. */
export async function cleanRelease({ root, dest, rev = "HEAD", author = PLACEHOLDER_AUTHOR, material }) {
  root = path.resolve(root);
  dest = path.resolve(dest);
  const inside = path.relative(root, dest);
  if (!inside || (!inside.startsWith("..") && !path.isAbsolute(inside)))
    throw Error(`${dest} is inside the repository; choose a directory outside it`);
  if (await lstat(dest).catch(() => null)) throw Error(`${dest} already exists; choose a new directory`);
  const who = parseAuthor(author);
  material ??= await privateMaterial(root);

  const snapshot = await commitSnapshot(root, rev);
  const checked = await verifySnapshot(snapshot);
  if (!checked.ok) throw Error("The source snapshot fails the publication check:\n" + checked.problems.join("\n"));
  const files = [MANIFEST, ...approvals(checked.manifest).keys()].sort();
  const problems = [];
  const contents = new Map();
  for (const file of files) {
    if (NEVER.test(file)) {
      problems.push(`${file}: this path is never released`);
      continue;
    }
    const bytes = await snapshot.read(file);
    contents.set(file, bytes);
  }
  if (problems.length) throw Error(`Refusing to release ${snapshot.label}:\n` + problems.join("\n"));

  const paths = new Set(parseList(contents.get("publication/notes.txt")?.toString("utf8") ?? ""));
  const approvedNotes = JSON.parse(contents.get("publication/note-approvals.json") ?? "{}");
  const notes = JSON.parse(contents.get("publication/notes.json") ?? '{"notes":[]}').notes;
  const labels = new Map();
  for (const n of notes) {
    const file = "publication/notes/" + n.slug + ".md";
    if (paths.has(n.path) && approvedNotes[n.path]?.digest === n.digest &&
        contents.has(file) && sha256(contents.get(file)) === (n.snapshot ?? n.digest)) {
      labels.set(file, material.vaultLabels?.get(n.path));
    }
  }
  const metadata = new Set(["publication/notes.txt", "publication/notes.json", "publication/note-approvals.json", "publication/content-authorization.json"]);
  for (const [file, bytes] of contents) {
    problems.push(...scan(file, bytes, material, {
      noteLabel: labels.get(file),
      approvedNote: labels.has(file),
      publishedLabels: new Set([...paths].map((p) => material.vaultLabels?.get(p)).filter(Boolean)),
      metadataPaths: metadata.has(file) || labels.has(file) ? paths : undefined,
    }));
  }
  if (problems.length) throw Error("Refusing to release " + snapshot.label + ":\n" + problems.join("\n"));

  const date = (await git(root, ["show", "-s", "--format=%cI", rev + "^{commit}"])).toString().trim();
  const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME ?? os.tmpdir(),
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: who.name,
    GIT_AUTHOR_EMAIL: who.email,
    GIT_COMMITTER_NAME: who.name,
    GIT_COMMITTER_EMAIL: who.email,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_DATE: date,
  };
  const g = async (...args) => (await git(dest, args, { env })).toString().trim();
  await mkdir(dest, { recursive: true });
  try {
    for (const [file, bytes] of contents) {
      const full = path.join(dest, file);
      await mkdir(path.dirname(full), { recursive: true });
      await writeFile(full, bytes, { mode: 0o644 });
    }
    if (contents.has("publication/notes.txt")) await checkPublic(path.join(dest, "publication"));
    await g("init", "-q", "-b", "main", "--template=");
    await g("config", "core.hooksPath", "/dev/null");
    await g("config", "core.fileMode", "true");
    await g("add", "--all", "--force", "--", ".");
    await g(
      "commit", "-q", "--no-gpg-sign", "-m",
      "Optimization & Generalization: public release candidate\n\n" +
        `One snapshot of the ${files.length} files approved in ${MANIFEST}.\n` +
        "No earlier history is included.",
    );
    const sha = await g("rev-parse", "HEAD");
    // Prove what was recorded: one commit, no remote, exactly these files,
    // and a tree that passes the same publication check on its own.
    if ((await g("rev-list", "--all", "--count")) !== "1") throw Error("The release must contain exactly one commit");
    if (await g("remote")) throw Error("The release must have no remote");
    const tree = (await g("ls-tree", "-r", "--name-only", "--full-tree", "HEAD")).split("\n").sort();
    if (tree.join("\n") !== files.join("\n")) throw Error("The release tree differs from the approved file list");
    const again = await verifySnapshot(await commitSnapshot(dest, "HEAD"));
    if (!again.ok) throw Error("The release commit fails the publication check:\n" + again.problems.join("\n"));
    // Hooks were off only while building. Install the pre-push check that
    // docs/publication.md recommends, so pushing the candidate re-verifies the
    // exact commits being pushed.
    await g("config", "--unset", "core.hooksPath");
    const hook = path.join(dest, ".git", "hooks", "pre-push");
    await mkdir(path.dirname(hook), { recursive: true });
    await writeFile(hook, PRE_PUSH_HOOK, { mode: 0o755 });
    if ((await git(dest, ["config", "--get-all", "core.hooksPath"], { env }).catch(() => "")).toString().trim())
      throw Error("The release must not disable hooks");
    return {
      dir: dest,
      sha,
      source: snapshot.label,
      author: `${who.name} <${who.email}>`,
      placeholder: author === PLACEHOLDER_AUTHOR,
      date,
      files: files.map((file) => ({ file, bytes: contents.get(file).length, sha256: sha256(contents.get(file)) })),
    };
  } catch (error) {
    await rm(dest, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  let dest;
  let rev = "HEAD";
  const extra = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--from") rev = args[++i];
    else if (args[i] === "--canary") extra.push(args[++i]);
    else if (!dest && !args[i].startsWith("--")) dest = args[i];
    else throw Error("Unexpected argument " + args[i]);
  }
  if (!dest || !rev) {
    console.error("Usage: node scripts/clean-release.mjs DIR [--from REV] [--canary TEXT]...");
    process.exit(2);
  }
  const root = fileURLToPath(new URL("../", import.meta.url));
  try {
    const material = await privateMaterial(path.resolve(root), { extra });
    const r = await cleanRelease({ root, dest, rev, author: process.env.RELEASE_AUTHOR || PLACEHOLDER_AUTHOR, material });
    const total = r.files.reduce((n, f) => n + f.bytes, 0);
    console.log(`Release candidate: ${r.dir}`);
    console.log(`Source: ${r.source}; ${material.needles.length} needles, ${material.lines.size} private lines, ${material.digests.size} private digests checked`);
    console.log(`Commit: ${r.sha} (branch main, one commit, no remote; date ${r.date})`);
    console.log(`Author: ${r.author}${r.placeholder ? "  [placeholder: set RELEASE_AUTHOR=\"Name <email>\" and rebuild before publishing]" : ""}`);
    console.log(`Files: ${r.files.length}, ${total} bytes`);
    for (const f of r.files) console.log(`  ${f.sha256}  ${String(f.bytes).padStart(8)}  ${f.file}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
