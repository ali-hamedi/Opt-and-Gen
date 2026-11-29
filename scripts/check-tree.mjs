// Verify publication snapshots.
//
//   node scripts/check-tree.mjs              working tree, index, HEAD and
//                                            every commit not on a remote
//   node scripts/check-tree.mjs --index      only the staged snapshot
//   node scripts/check-tree.mjs --commit REV a specific commit tree
//   node scripts/check-tree.mjs --outgoing [BASE]
//                                            each commit in BASE..HEAD (default:
//                                            commits not on any remote)
//   node scripts/check-tree.mjs --artifact dist
//                                            a built Pages artifact, against the
//                                            manifest in the working tree and the
//                                            base path (SITE_BASE, scripts/site-base.mjs)
//   node scripts/check-tree.mjs --pre-push   read refs from a Git pre-push hook
//                                            and verify every commit being pushed
//
// Each snapshot is verified against the manifest it contains itself.
import {
  commitSnapshot,
  directorySnapshot,
  git,
  indexSnapshot,
  outgoingCommits,
  worktreeSnapshot,
} from "./snapshot.mjs";
import { verifyArtifact, verifySnapshot } from "./publication.mjs";
import { SITE_BASE } from "./site-base.mjs";

const args = process.argv.slice(2);
const root = (await git(process.cwd(), ["rev-parse", "--show-toplevel"]))
  .toString()
  .trim();
const jobs = [];
const commits = new Set();
let artifactDir = null;

const take = (i) => {
  const value = args[i + 1];
  return value && !value.startsWith("--") ? value : undefined;
};

if (!args.length) {
  jobs.push(() => worktreeSnapshot(root), () => indexSnapshot(root));
  const head = await git(root, ["rev-parse", "--verify", "--quiet", "HEAD"])
    .then((b) => b.toString().trim())
    .catch(() => null);
  if (head) commits.add(head);
  for (const c of await outgoingCommits(root)) commits.add(c);
}
for (let i = 0; i < args.length; i++) {
  const flag = args[i];
  if (flag === "--worktree") jobs.push(() => worktreeSnapshot(root));
  else if (flag === "--index") jobs.push(() => indexSnapshot(root));
  else if (flag === "--commit") {
    const rev = take(i);
    if (!rev) throw Error("--commit needs a revision");
    commits.add(rev);
    i++;
  } else if (flag === "--outgoing") {
    const base = take(i);
    if (base) i++;
    for (const c of await outgoingCommits(root, { base })) commits.add(c);
  } else if (flag === "--artifact") {
    artifactDir = take(i) ?? "dist";
    if (take(i)) i++;
  } else if (flag === "--pre-push") {
    // stdin: <local ref> <local sha> <remote ref> <remote sha>
    let input = "";
    for await (const chunk of process.stdin) input += chunk;
    for (const line of input.split("\n").filter(Boolean)) {
      const [, local, , remote] = line.split(" ");
      if (/^0+$/.test(local)) continue;
      const range = /^0+$/.test(remote)
        ? ["rev-list", local, "--not", "--remotes"]
        : ["rev-list", `${remote}..${local}`];
      for (const c of (await git(root, range)).toString().split("\n"))
        if (c) commits.add(c);
    }
  } else throw Error("Unknown option " + flag);
}
for (const rev of commits) jobs.push(() => commitSnapshot(root, rev));

let failed = false;
let workingManifest = null;
for (const job of jobs) {
  const snapshot = await job();
  const result = await verifySnapshot(snapshot);
  if (snapshot.label === "working tree") workingManifest = result.manifest;
  report(snapshot.label, result);
}
if (artifactDir) {
  if (!workingManifest) {
    const result = await verifySnapshot(await worktreeSnapshot(root));
    if (!result.ok) report("working tree", result);
    workingManifest = result.manifest;
  }
  if (workingManifest) {
    const snapshot = await directorySnapshot(artifactDir, "artifact " + artifactDir);
    report(snapshot.label, await verifyArtifact(snapshot, workingManifest, { base: SITE_BASE }));
  }
}
if (!jobs.length && !artifactDir) {
  console.log("Nothing to verify.");
}
process.exitCode = failed ? 1 : 0;

function report(label, result) {
  if (result.ok) console.log(`✓ ${label}`);
  else {
    failed = true;
    console.error(`✗ ${label}`);
    for (const p of result.problems) console.error("  - " + p);
  }
}
