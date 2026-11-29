import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { analyse, isPaperNote, loadValidateReadings, matchNote, scanVault } from "../scripts/vault-match.mjs";
import { readingsPlugin } from "../scripts/readings-plugin.mjs";
import { writeReadingsVault } from "./fixture-readings-vault.mjs";

const validateReadings = await loadValidateReadings();
const REPO = path.resolve(import.meta.dirname, "..");
const CLI = path.join(REPO, "scripts/readings.mjs");
const catalogue = JSON.parse(await readFile(path.join(REPO, "publication/catalogue.json"), "utf8"));
const papers = catalogue.papers;
const ids = new Set(papers.map((p) => p.id));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const tmp = [];
const mk = async (prefix) => {
  const d = await mkdtemp(path.join(os.tmpdir(), prefix));
  tmp.push(d);
  return d;
};
test.after(() => Promise.all(tmp.map((d) => rm(d, { recursive: true, force: true }))));

async function digests(dir, out = {}, base = dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) await digests(f, out, base);
    else out[path.relative(base, f)] = sha(await readFile(f));
  }
  return out;
}

const vault = await writeReadingsVault(await mk("readings-vault-"));
const vaultBefore = await digests(vault);
const notes = await scanVault(vault);
for (const n of notes) n.match = matchNote(n, papers);
const byPath = (p) => notes.find((n) => n.path === p);
const match = (p) => byPath("Opt-research/papers/" + p + ".md").match;

async function workspace(vaultDir) {
  const root = await mk("readings-root-");
  await mkdir(path.join(root, "publication"), { recursive: true });
  await cp(path.join(REPO, "publication/catalogue.json"), path.join(root, "publication/catalogue.json"));
  await cp(path.join(REPO, "publication/concept-aliases.json"), path.join(root, "publication/concept-aliases.json"));
  const run = (...args) =>
    new Promise((resolve) => {
      const child = spawn(process.execPath, [CLI, ...args], { env: { ...process.env, NEUROFOLD_ROOT: root, NEUROFOLD_VAULT: vaultDir, USER: "tester" } });
      let stdout = "";
      let stderr = "";
      child.stdout.on("data", (c) => (stdout += c));
      child.stderr.on("data", (c) => (stderr += c));
      child.on("close", (code) => resolve({ code, stdout, stderr }));
    });
  const ok = async (...args) => {
    const r = await run(...args);
    assert.equal(r.code, 0, r.stderr + r.stdout);
    return r;
  };
  const refused = async (pattern, ...args) => {
    const r = await run(...args);
    assert.notEqual(r.code, 0, "expected a refusal: " + r.stdout);
    assert.match(r.stderr, pattern);
    return r;
  };
  const inventory = async () => JSON.parse(await readFile(path.join(root, "private/inventory.json"), "utf8"));
  return { root, run, ok, refused, inventory };
}

test("scanVault skips dot-folders and reads notes read-only", () => {
  assert.equal(notes.length, 13);
  assert.equal(notes.some((n) => n.path.startsWith(".obsidian")), false);
  assert.ok(Buffer.isBuffer(byPath("Opt-research/papers/Random tickets.md").bytes));
  assert.equal(byPath("Opt-research/papers/Untitled superposition.md").title, null);
});

test("an exact title with the first author is VERIFIED", () => {
  const m = match("Lottery ticket hypothesis");
  assert.equal(m.confidence, "VERIFIED");
  assert.equal(m.paper.id, "lth");
});

test("a near-exact title with the authors is VERIFIED and says so", () => {
  const m = match("Intrinsic dimension");
  assert.equal(m.confidence, "VERIFIED");
  assert.equal(m.paper.id, "intrinsic-dimension");
  assert.match(m.evidence.join(" "), /near-exact title/);
});

test("an untitled note with the full author list is VERIFIED", () => {
  const m = match("Untitled superposition");
  assert.equal(m.confidence, "VERIFIED");
  assert.equal(m.paper.id, "superposition");
  assert.match(m.evidence.join(" "), /full author list/);
});

test("a stub still matches but is marked as a stub", () => {
  assert.equal(match("Random tickets").paper.id, "random-tickets");
  assert.equal(analyse(byPath("Opt-research/papers/Random tickets.md")).stub, true);
  assert.equal(analyse(byPath("Opt-research/papers/Lottery ticket hypothesis.md")).stub, false);
});

test("a lookalike by other authors is UNMATCHED with the nearest paper named", () => {
  const m = match("Lookalike");
  assert.equal(m.confidence, "UNMATCHED");
  assert.equal(m.paper, null);
  assert.equal(m.nearest.paper.id, "computation-superposition");
  assert.match(m.nearest.why, /author/);
});

test("a concept note is never VERIFIED for the paper and is not a paper note", () => {
  const n = byPath("Opt-research/notes/Lottery Ticket Hypothesis.md");
  assert.notEqual(n.match.confidence, "VERIFIED");
  assert.equal(isPaperNote(n), false);
});

test("an arXiv id in the body is not an identifier", () => {
  const m = match("Reading list");
  assert.equal(m.confidence, "UNMATCHED");
  assert.equal(m.paper, null);
});

test("two notes on one paper are both VERIFIED, by different evidence", () => {
  assert.equal(match("LMC notes").paper.id, "lmc");
  assert.equal(match("LMC notes").confidence, "VERIFIED");
  assert.equal(match("LMC second pass").paper.id, "lmc");
  assert.equal(match("LMC second pass").confidence, "VERIFIED");
  assert.match(match("LMC second pass").evidence.join(" "), /identifier/);
});

test("a shared author with a different title is only AMBIGUOUS", () => {
  const m = matchNote({ title: "Notes on pruning", frontmatter: { authors: "Jonathan Frankle" } }, papers);
  assert.equal(m.confidence, "AMBIGUOUS");
  const dup = matchNote(
    { title: null, frontmatter: { authors: ["Jonathan Frankle", "Gintare Karolina Dziugaite", "Daniel M. Roy", "Michael Carbin"] } },
    papers,
  );
  assert.equal(dup.confidence, "AMBIGUOUS", "two papers share this author list");
});

test("analyse counts words, embeds, links, headings and formulas", () => {
  const a = analyse(byPath("Opt-research/papers/LMC notes.md"));
  assert.deepEqual(a.embeds, ["figure.png"]);
  assert.deepEqual(a.wikilinks, ["Lottery ticket hypothesis"]);
  const b = analyse({ text: "---\ntags: [x]\n---\n# T\n## S\n[[a/b#c|d]] and ![[e.png]] $x$ and $$y$$\n" });
  assert.deepEqual(b.wikilinks, ["b"]);
  assert.equal(b.formulas, 2);
  assert.equal(b.headings, 2);
  assert.equal(b.stub, true);
});

test("scan writes the inventory with candidates, evidence and digests", async () => {
  const w = await workspace(vault);
  const r = await w.ok("scan");
  assert.match(r.stdout, /lmc-notes-2/);
  const inv = await w.inventory();
  const by = (c) => inv.items.find((i) => i.candidate === c);
  assert.equal(inv.items.length, 12, "paper notes and concept candidates only");
  assert.deepEqual(inv.items.map((i) => i.candidate).filter((c) => c.startsWith("lmc")), ["lmc-notes", "lmc-notes-2"]);
  assert.equal(by("lth-notes").confidence, "VERIFIED");
  assert.equal(by("lth-notes").sourceDigest, sha(await readFile(path.join(vault, "Opt-research/papers/Lottery ticket hypothesis.md"))));
  assert.equal(by("random-tickets-notes").stub, true);
  assert.deepEqual(by("lmc-notes").wikilinks, { published: [], private: ["Lottery ticket hypothesis"] });
  const unmatched = inv.items.find((i) => i.candidate.startsWith("unmatched-") && i.nearest);
  assert.equal(unmatched.paper, null);
  assert.equal(unmatched.nearest.paper, "computation-superposition");
  assert.equal(JSON.stringify(inv).includes("figure.png"), true);
});

test("scan refuses to write inside the vault", async () => {
  const w = await workspace(vault);
  const inside = path.join(vault, "Papers");
  const r = await new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, "scan"], { env: { ...process.env, NEUROFOLD_ROOT: inside, NEUROFOLD_VAULT: vault } });
    let stderr = "";
    child.stderr.on("data", (c) => (stderr += c));
    child.on("close", (code) => resolve({ code, stderr }));
  });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /inside the vault/);
  await assert.rejects(stat(path.join(inside, "private")));
  void w;
});

test("approve, publish, edit: the whole review path", async () => {
  const v = await writeReadingsVault(await mk("readings-vault2-"));
  const w = await workspace(v);
  await w.ok("scan");
  let status = (await w.ok("status")).stdout;
  assert.match(status, /lth-notes\s+lth\s+VERIFIED\s+ready-for-review/);
  assert.match(status, /random-tickets-notes\s+random-tickets\s+VERIFIED\s+stub\s+local/);

  await w.refused(/stub/, "decide", "random-tickets-notes", "approve-original");
  await w.refused(/needs --replacement/, "decide", "lth-notes", "approve-curated", "--statement", "x".repeat(60));
  const note = path.join(v, "Opt-research/papers/Lottery ticket hypothesis.md");
  const same = path.join(await mk("readings-rep-"), "same.md");
  await writeFile(same, await readFile(note));
  await w.refused(/identical/, "decide", "lth-notes", "approve-curated", "--replacement", same, "--statement", "x".repeat(60));
  const revised = path.join(path.dirname(same), "revised.md");
  await writeFile(revised, "# Revised\nA genuinely revised text of several words.\n");
  await w.refused(/statement/, "decide", "lth-notes", "approve-curated", "--replacement", revised);
  await w.refused(/statement/, "decide", "lth-notes", "approve-curated", "--replacement", revised, "--statement", "checked");
  await w.refused(/AMBIGUOUS|UNMATCHED/, "decide", "lth-notes", "confirm-match");
  assert.equal((await w.run("show", "lth-notes")).code, 0);
  await assert.rejects(readFile(path.join(w.root, "private/decisions.json")), "refusals record nothing");

  await w.refused(/No decision/, "publish", "lth-notes");
  await w.ok("decide", "lth-notes", "approve-original", "--inspection", "full-text", "--reviewed", "--note", "ok");
  const decisions = JSON.parse(await readFile(path.join(w.root, "private/decisions.json"), "utf8"));
  assert.equal(decisions.length, 1);
  assert.equal(decisions[0].reviewed, true);
  assert.match(decisions[0].date, /^\d{4}-\d{2}-\d{2}$/);
  assert.match((await w.ok("status")).stdout, /lth-notes\s+lth\s+VERIFIED\s+approved/);

  const out = (await w.ok("publish", "lth-notes")).stdout;
  assert.match(out, /npm run approve -- --input publication\/readings\/lth-notes\.md publication\/readings\.json/);
  assert.deepEqual(await readFile(path.join(w.root, "publication/readings/lth-notes.md")), await readFile(note));
  const registry = JSON.parse(await readFile(path.join(w.root, "publication/readings.json"), "utf8"));
  validateReadings(registry, ids, { publicOnly: true });
  const rec = registry.readings[0];
  assert.equal(rec.kind, "author");
  assert.equal(rec.source.inspection, "full-text");
  assert.equal(rec.review.scientific, "author-reviewed");
  assert.deepEqual(rec.aliases, ["Lottery ticket hypothesis", "The Lottery Ticket Hypothesis: Finding Sparse, Trainable Neural Networks"]);
  assert.equal(JSON.stringify(registry).includes(v), false, "no vault paths in publication");
  assert.match((await w.ok("status")).stdout, /lth-notes\s+lth\s+VERIFIED\s+published/);

  // A curated reading, with a real revision and statement.
  await w.ok("decide", "intrinsic-dimension-notes", "approve-curated", "--replacement", revised, "--statement", "Rewrote the summary after rereading section 3 and checking each claim against the paper.");
  await w.ok("publish", "intrinsic-dimension-notes");
  const curatedRegistry = JSON.parse(await readFile(path.join(w.root, "publication/readings.json"), "utf8"));
  validateReadings(curatedRegistry, ids, { publicOnly: true });
  assert.deepEqual(curatedRegistry.readings.map((r) => r.id), ["intrinsic-dimension-notes", "lth-notes"]);
  assert.equal(curatedRegistry.readings[0].kind, "curated");
  assert.equal(curatedRegistry.readings[0].generated.model, "not stated");
  assert.equal(curatedRegistry.readings[0].generated.tool, "not stated");
  assert.deepEqual(curatedRegistry.readings[0].source.consulted, []);

  // The vault note changes: the approval no longer covers it.
  await writeFile(note, (await readFile(note, "utf8")) + "\nAn afterthought added later.\n");
  assert.match((await w.ok("status")).stdout, /lth-notes\s+lth\s+VERIFIED\s+changed-since-approval/);
  await w.refused(/changed since approval; review again/, "publish", "lth-notes");
  await w.refused(/changed since the last scan/, "decide", "lth-notes", "approve-original");

  const gone = (await w.ok("withdraw", "intrinsic-dimension-notes")).stdout;
  assert.match(gone, /npm run approve -- --remove publication\/readings\/intrinsic-dimension-notes\.md/);
  await assert.rejects(stat(path.join(w.root, "publication/readings/intrinsic-dimension-notes.md")));
  assert.deepEqual(JSON.parse(await readFile(path.join(w.root, "publication/readings.json"), "utf8")).readings.map((r) => r.id), ["lth-notes"]);
});

test("a rejected AI overview is never publishable again, until replaced", async () => {
  const w = await workspace(vault);
  await w.ok("scan");
  const dir = path.join(w.root, "private/overviews");
  await mkdir(dir, { recursive: true });
  const draft = "# Overview\nAn invented summary of the abstract of this paper, written for the test.\n";
  const meta = (body) => JSON.stringify({ digest: sha(body), tool: "Claude Code subagent", model: "claude-sonnet-5-5", date: "2026-11-27", method: "Summarised from the arXiv abstract", consulted: [{ label: "Documented source", url: "https://example.org/source" }], inspection: "abstract" });
  await writeFile(path.join(dir, "grokking.md"), draft);
  await writeFile(path.join(dir, "grokking.json"), meta(draft));
  await writeFile(path.join(dir, "cka.md"), draft + "edited\n");
  await writeFile(path.join(dir, "cka.json"), meta(draft));
  await writeFile(path.join(dir, "ntk.md"), draft);

  assert.match((await w.ok("status")).stdout, /overview:grokking\s+grokking\s+draft\b/);
  await w.refused(/edited after generation[\s\S]*curate/, "overview", "cka", "approve");
  await w.refused(/metadata/, "overview", "ntk", "approve");
  await w.refused(/statement/, "overview", "cka", "curate", "--statement", "short");

  await writeFile(path.join(dir, "ntk.json"), "{}");
  assert.match((await w.ok("overview", "ntk", "approve")).stdout, /generation baseline unknown/);
  const decisions = JSON.parse(await readFile(path.join(w.root, "private/decisions.json"), "utf8"));
  assert.equal(decisions.at(-1).generationBaseline, "generation baseline unknown");
  await w.ok("overview", "grokking", "reject");
  const after = (await w.ok("status")).stdout;
  assert.doesNotMatch(after, /overview:grokking/);
  await w.refused(/rejected|nothing to publish/, "publish", "overview:grokking");
  await w.refused(/rejected/, "overview", "grokking", "approve");
  await w.refused(/rejected/, "overview", "grokking", "curate", "--statement", "x".repeat(60));

  // approve a clean one and publish it
  await w.ok("overview", "cka", "reject");
  await writeFile(path.join(dir, "cka.md"), draft);
  const fresh = path.join(w.root, "fresh.md");
  await writeFile(fresh, "# Overview\nA replacement draft, again invented for the test.\n");
  await writeFile(path.join(dir, "cka.json"), meta(await readFile(fresh)));
  await w.ok("overview", "cka", "replace", "--file", fresh);
  assert.match((await w.ok("status")).stdout, /overview:cka\s+cka\s+draft \(replaced\)/);
  await w.ok("overview", "cka", "approve");
  await writeFile(path.join(dir, "cka.json"), JSON.stringify({ model: "unrelated model" }));
  await w.ok("publish", "overview:cka");
  const registry = JSON.parse(await readFile(path.join(w.root, "publication/readings.json"), "utf8"));
  validateReadings(registry, ids, { publicOnly: true });
  assert.equal(registry.readings[0].id, "cka-overview");
  assert.equal(registry.readings[0].kind, "overview");
  assert.equal(registry.readings[0].generated.model, "claude-sonnet-5-5");
  assert.equal(registry.readings[0].source.consulted[0].label, "Documented source");
  assert.deepEqual(await readFile(path.join(w.root, "publication/readings/cka-overview.md")), await readFile(fresh));
  assert.match((await w.ok("status")).stdout, /overview:cka\s+cka\s+published/);
});

test("the vault is byte-identical after every test", async () => {
  assert.deepEqual(await digests(vault), vaultBefore);
});

test("reading targets resolve in exactly one catalogue namespace", async () => {
  const fixture = JSON.parse(await readFile(path.join(REPO, "tests/fixtures/readings.json"), "utf8"));
  const { concept, ...record } = fixture.readings.find((r) => r.concept && r.kind === "author");
  const concepts = new Set(catalogue.concepts.map((c) => c.id));
  const check = (target) => validateReadings({ readings: [{ ...record, ...target }] }, ids, { concepts });
  check({ concept });
  check({ paper: "lth" });
  assert.throws(() => check({}), /exactly one/);
  assert.throws(() => check({ concept, paper: "lth" }), /exactly one/);
  assert.throws(() => check({ concept: "lth" }), /unknown concept/);
  assert.throws(() => check({ paper: concept }), /unknown paper/);
});

test("concept candidates, exclusions and release coverage", async () => {
  const w = await workspace(vault);
  await w.ok("scan");
  const { items } = await w.inventory();
  const find = id => items.find(i => i.target?.type === "concept" && i.target.id === id);
  assert.equal(find("lazy-training").confidence, "VERIFIED");
  assert.equal(find("superposition").confidence, "VERIFIED");
  assert.equal(find("benign-overfitting").confidence, "AMBIGUOUS");
  // Nothing outside the readable folders is ever a candidate.
  assert.equal(items.some(i => /^Opt-research\/(?!papers\/|notes\/)|Misc/.test(i.vaultPath)), false);
  await w.refused(/stub/, "decide", find("sparse-subnetworks").candidate, "edit-replace");
  await w.refused(/confirm-match/, "decide", find("benign-overfitting").candidate, "approve-original");
  await w.ok("decide", find("superposition").candidate, "keep-private");
  const candidate = find("lazy-training").candidate;
  await w.ok("decide", candidate, "approve-original");
  await w.ok("publish", candidate);
  const registryPath = path.join(w.root, "publication/readings.json");
  const bytes = await readFile(registryPath);
  const [record] = JSON.parse(bytes).readings;
  assert.equal(record.concept, "lazy-training");
  assert.equal(record.paper, undefined);
  const drafts = path.join(w.root, "private/overviews");
  await mkdir(drafts, { recursive: true });
  for (const id of ["lmc", "cka", "ntk"]) {
    const draft = "# AI overview\nSynthetic overview for coverage.\n";
    await writeFile(path.join(drafts, id + ".md"), draft);
    await writeFile(path.join(drafts, id + ".json"), JSON.stringify({ digest: sha(draft) }));
  }
  await w.ok("overview", "ntk", "reject");
  const dir = path.join(w.root, "out");
  const coverage = async () => {
    await w.ok("coverage", "--out", dir);
    const csv = await readFile(path.join(dir, "reading-coverage.csv"), "utf8");
    const summary = await readFile(path.join(dir, "reading-coverage-summary.md"), "utf8");
    assert.equal(csv.trimEnd().split("\n").length, papers.length + catalogue.concepts.length + 1);
    assert.doesNotMatch(csv + summary, /Math\/|Opt-research|These invented lines/);
    assert.doesNotMatch(summary, /Kernel notebook|lazy-training/);
    return { csv, summary };
  };
  const pending = await coverage();
  assert.match(pending.csv, /concept,lazy-training,[^,]+,unavailable,author,1,pending release/);
  assert.match(pending.csv, /concept,superposition,Superposition,unavailable,unavailable/);
  assert.match(pending.csv, /paper,lmc,[^,]+,unavailable,author,3,none/);
  assert.match(pending.csv, /paper,cka,[^,]+,unavailable,overview,1,none/);
  assert.match(pending.summary, /combined \| 95 \| 5 \(5.3%, below\) \| 1 \(1.1%, below\) \| 89 \(93.7%, above\)/);
  assert.match(pending.summary, /concept \| 35 \| 1 \(2.9%, below\)/);
  const inputs = { "publication/readings.json": sha(bytes), [record.file]: record.digest };
  await writeFile(path.join(w.root, "publication/release.json"), JSON.stringify({ inputs }));
  assert.match((await coverage()).csv, /concept,lazy-training,[^,]+,author,author,1,approved/);
  await writeFile(path.join(w.root, record.file), "# Changed");
  assert.match((await coverage()).csv, /concept,lazy-training,[^,]+,unavailable,author,1,missing or changed/);
});

test("private review and owner sheet present the same pending material without recording decisions", async () => {
  const w = await workspace(vault);
  await w.ok("scan");
  const { items } = await w.inventory();
  const lmc = items.find(i => i.target?.id === "lmc" && i.embeds.length > 0);
  const concept = items.find(i => i.target?.id === "lazy-training");
  const ambiguous = items.find(i => i.target?.id === "benign-overfitting");
  await w.ok("decide", "intrinsic-dimension-notes", "keep-private");
  const drafts = path.join(w.root, "private/overviews");
  await mkdir(drafts);
  const body = "# AI overview\nSynthetic draft from the referenced abstract.\n";
  for (const id of ["cka", "ntk", "grokking"]) {
    await writeFile(path.join(drafts, id + ".md"), id === "ntk" ? body + "An edit." : body);
    await writeFile(path.join(drafts, id + ".json"), JSON.stringify({
      digest: sha(body), inspection: "abstract", consulted: [{ label: "Abstract", url: "https://example.org/abstract" }],
      tool: "Fixture authoring tool", model: "Fixture model", date: "2026-11-28", method: "Synthetic fixture",
    }));
  }
  await w.ok("overview", "grokking", "reject");
  const decisions = path.join(w.root, "private/decisions.json");
  const before = await readFile(decisions, "utf8");

  const plugin = readingsPlugin({ mode: "preview", stage: w.root, root: w.root });
  const virtual = id => plugin.load(plugin.resolveId("virtual:neurofold/" + id));
  assert.match(await virtual("review-route"), /path: "\/review"/);
  const data = JSON.parse((await virtual("review")).match(/^export const review = (.*);$/m)[1]);
  const notes = new Map(data.candidates.map(item => [item.id, item]));
  assert.equal(notes.has("intrinsic-dimension-notes"), false);
  assert.deepEqual(notes.get(lmc.candidate).embeds, ["figure.png"]);
  assert.deepEqual(notes.get(lmc.candidate).privateLinks, ["Lottery ticket hypothesis"]);
  assert.ok(notes.get(lmc.candidate).evidence.length);
  assert.equal(notes.get(concept.candidate).preview, "reader");
  assert.equal(notes.get(ambiguous.candidate).preview, "source");
  assert.match(await virtual("review-source/" + ambiguous.candidate), /These invented lines/);
  assert.match(notes.get(ambiguous.candidate).blocker, /Confirm the association/);
  assert.match(notes.get(ambiguous.candidate).approval, /approve-original --digest/);
  assert.match(notes.get(ambiguous.candidate).actions[0].command, /confirm-match/);
  assert.match(notes.get(lmc.candidate).approval, /approve-original --digest [0-9a-f]{64}$/);
  assert.equal(data.coverage.find(row => row.group === "combined").public.unavailable.percent, 100);
  assert.equal(data.coverage.find(row => row.group === "concept").preview.personal.count, 2);
  assert.deepEqual(data.overviews.map(draft => draft.id).sort(), ["cka-overview", "ntk-overview"]);
  const cka = data.overviews.find(draft => draft.id === "cka-overview");
  assert.equal(cka.words, 6);
  assert.equal(cka.sources[0].label, "Abstract");
  assert.match(cka.approval, /overview cka approve --digest/);
  assert.match(data.overviews.find(draft => draft.id === "ntk-overview").curation, /overview ntk curate --digest/);

  await w.ok("sheet");
  const sheet = await readFile(path.join(w.root, "review/v5/owner-approval.md"), "utf8");
  for (const heading of ["Paper notes", "Concept notes", "AI overview drafts", "Release decisions"]) assert.ok(sheet.includes("## " + heading));
  for (const entry of [notes.get(lmc.candidate), notes.get(concept.candidate), cka]) {
    assert.ok(sheet.includes(entry.approval));
    assert.ok(sheet.includes(entry.digest));
  }
  assert.match(sheet, /random-tickets-notes \| Stub — no content \| 0/);
  assert.match(sheet, /authorship unconfirmed/);
  assert.match(sheet, /License decision _+/);
  assert.match(sheet, /final push and deploy/);
  assert.match(sheet, /retire the old repository/);
  assert.doesNotMatch(sheet, /These invented lines|Synthetic draft from|Papers\/|figure\.png|grokking-overview|intrinsic-dimension-notes/);
  await w.refused(/digest changed/, "decide", lmc.candidate, "approve-original", "--digest", "0".repeat(64));
  await w.refused(/digest changed/, "overview", "cka", "approve", "--digest", "0".repeat(64));
  assert.equal(await readFile(decisions, "utf8"), before);
});
