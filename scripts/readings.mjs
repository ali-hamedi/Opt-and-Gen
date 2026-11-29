// Owner review of vault notes and AI overview drafts, one explicit step at a time.
//
//   node scripts/readings.mjs scan [--vault PATH]
//   node scripts/readings.mjs status
//   node scripts/readings.mjs sheet
//   node scripts/readings.mjs show <candidate>
//   node scripts/readings.mjs decide <candidate> <decision> [--note T] [--inspection I] [--reviewed]
//                                    [--replacement FILE] [--statement T]
//   node scripts/readings.mjs overview <paper> approve|reject|replace|curate [--file F] [--statement T]
//   node scripts/readings.mjs publish <candidate|overview:paper>
//   node scripts/readings.mjs withdraw <reading-id>
//
// The vault is only ever read. Private state lives in <root>/private (ignored by
// git); only `publish` writes under <root>/publication, and it never edits the
// release manifest: it prints the approval command for the owner to run.
import { mkdir, readFile, readdir, realpath, rename, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { coverageReports, strongest, summarizeCoverage } from "./reading-coverage.mjs";
import { checkPath, sha256 } from "./publication.mjs";
import { ALLOWED_ROOTS, openScope } from "./vault-scope.mjs";
import { analyse, isPaperNote, loadValidateReadings, matchNote, matchConcept, inAcademicFolder, readingTarget, sameTarget, scanVault } from "./vault-match.mjs";

const ROOT = path.resolve(process.env.NEUROFOLD_ROOT ?? path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const PRIVATE = path.join(ROOT, "private");
const INVENTORY = path.join(PRIVATE, "inventory.json");
const DECISIONS = path.join(PRIVATE, "decisions.json");
const OVERVIEWS = path.join(PRIVATE, "overviews");
const REPLACEMENTS = path.join(PRIVATE, "replacements");
const PUBLICATION = path.join(ROOT, "publication");
const REGISTRY = path.join(PUBLICATION, "readings.json");
const READINGS_DIR = "publication/readings";

const NOTE_DECISIONS = ["approve-original", "edit-replace", "approve-curated", "keep-overview", "keep-private", "reject-association", "confirm-match"];
const PUBLISHING = new Set(["approve-original", "edit-replace", "approve-curated", "overview-approve", "overview-curate"]);
const INSPECTIONS = ["full-text", "abstract", "not-stated"];

const die = (msg) => {
  throw Object.assign(new Error(msg), { clean: true });
};
const today = () => new Date().toISOString().slice(0, 10);
const readJson = async (file, fallback) => {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    if (e.code === "ENOENT" && fallback !== undefined) return fallback;
    throw e;
  }
};
async function writeJson(file, value) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  await writeFile(tmp, JSON.stringify(value, null, 2) + "\n");
  await rename(tmp, file);
}
const exists = async (file) => readFile(file).then(() => true, () => false);

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  const valued = new Set(["vault", "note", "inspection", "replacement", "statement", "file", "out", "digest"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) positional.push(a);
    else if (a === "--reviewed") flags.reviewed = true;
    else if (valued.has(a.slice(2))) {
      if (i + 1 >= argv.length) die(`${a} needs a value`);
      flags[a.slice(2)] = argv[++i];
    } else die("Unknown option " + a);
  }
  return { positional, flags };
}

const catalogue = async () => (await readJson(path.join(PUBLICATION, "catalogue.json"))).papers;
const owner = () => {
  try {
    const name = execFileSync("git", ["-C", ROOT, "config", "user.name"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (name) return name;
  } catch {}
  return process.env.USER || "owner";
};

// ---------- the vault is never a place to write ----------

async function nearestReal(file) {
  let dir = path.resolve(file);
  for (;;) {
    try {
      return path.join(await realpath(dir), path.relative(dir, path.resolve(file)));
    } catch {
      const up = path.dirname(dir);
      if (up === dir) return path.resolve(file);
      dir = up;
    }
  }
}
async function assertOutsideVault(vault, target = PRIVATE) {
  const v = await realpath(vault).catch(() => path.resolve(vault));
  const t = await nearestReal(target);
  const rel = path.relative(v, t);
  if (rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel)))
    die(`Refusing to write inside the vault: ${t} is within ${v}`);
}

/**
 * A file the owner names on the command line. If it lies inside the vault it
 * must be inside the readable folders and pass the same gate as every other
 * vault read; outside the vault it is read as given.
 */
async function readOwnerFile(file, flags = {}) {
  const vault = path.resolve(flags.vault ?? process.env.NEUROFOLD_VAULT ?? path.join(os.homedir(), "Obsidian Vault"));
  const real = await nearestReal(file);
  const v = await realpath(vault).catch(() => vault);
  const rel = path.relative(v, real);
  if (rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel))) {
    const scope = await openScope(v);
    const inside = rel.split(path.sep).join("/");
    if (!scope.allows(inside)) die("Refusing to read a vault file outside the readable folders");
    return scope.read(inside);
  }
  return readFile(file);
}

// ---------- state ----------

/** An inventory is usable only if it was built under the current source boundary. */
const inScope = (inv) =>
  Array.isArray(inv?.scope) && inv.scope.join("\n") === ALLOWED_ROOTS.join("\n") &&
  inv.items.every((i) => ALLOWED_ROOTS.some((r) => String(i.vaultPath).startsWith(r + "/")));
const loadInventory = async () => {
  const inv = await readJson(INVENTORY, null);
  if (!inv) die("No inventory yet; run: node scripts/readings.mjs scan");
  if (!inScope(inv)) die("private/inventory.json predates the source boundary (scripts/vault-scope.mjs); run: node scripts/readings.mjs scan");
  return inv;
};
const loadDecisions = () => readJson(DECISIONS, []);
const latest = (decisions, candidate) => decisions.filter((d) => d.candidate === candidate).at(-1);
async function appendDecision(decision) {
  const all = await loadDecisions();
  all.push(decision);
  await writeJson(DECISIONS, all);
}

async function vaultBytes(inv, item) {
  const scope = await openScope(inv.vault);
  if (!scope.allows(item.vaultPath)) die("Outside the readable folders: " + item.candidate);
  try {
    return await scope.read(item.vaultPath);
  } catch (e) {
    if (e.code === "ENOENT" || e.name === "ScopeError" || e.constructor?.name === "ScopeError") return null;
    throw e;
  }
}

async function publishedDigest(id, root = ROOT) {
  try {
    return sha256(await readFile(path.join(root, READINGS_DIR, id + ".md")));
  } catch {
    return null;
  }
}

async function itemState(inv, decisions, item) {
  const d = latest(decisions, item.candidate);
  if (!d) return item.confidence === "VERIFIED" && !item.stub ? "ready-for-review" : "local";
  if (!PUBLISHING.has(d.decision)) return d.decision;
  const bytes = await vaultBytes(inv, item);
  if (!bytes) return "missing-from-vault";
  if (sha256(bytes) !== d.sourceDigest) return "changed-since-approval";
  return (await publishedDigest(item.candidate)) === (d.replacementDigest ?? d.sourceDigest) ? "published" : "approved";
}

const slug = (s) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/, "") || "note";

function table(rows) {
  if (!rows.length) return;
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  for (const r of rows) console.log(r.map((c, i) => String(c).padEnd(widths[i])).join("  ").trimEnd());
}

// ---------- scan ----------

async function scan({ flags }) {
  const vault = path.resolve(flags.vault ?? process.env.NEUROFOLD_VAULT ?? path.join(os.homedir(), "Obsidian Vault"));
  await assertOutsideVault(vault, INVENTORY);
  const { papers, concepts } = await readJson(path.join(PUBLICATION, "catalogue.json"));
  const aliases = await readJson(path.join(PUBLICATION, "concept-aliases.json"));
  const notes = await scanVault(vault);
  const prior = await readJson(INVENTORY, { items: [] });
  // Candidate names are reused only from an inventory built inside the boundary.
  const previous = inScope(prior) ? prior : { items: [] };
  const decisions = await loadDecisions();
  const keep = new Map(previous.items.map((i) => [i.vaultPath, i]));

  const reserved = new Set(decisions.map(d => d.candidate));
  const entries = [];
  for (const note of notes) {
    note.match = matchNote(note, papers);
    const paperNote = isPaperNote(note);
    if (note.match.confidence !== "VERIFIED" && inAcademicFolder(note)) {
      const concept = matchConcept(note, concepts, aliases);
      if (concept && (!paperNote || concept.confidence === "VERIFIED")) note.match = concept;
    }
    if (!paperNote && !note.match.concept) continue;
    const match = note.match;
    const target = match.concept ? { type: "concept", id: match.concept.id } : match.paper ? { type: "paper", id: match.paper.id } : null;
    entries.push({ note, match, target, info: analyse(note) });
  }
  const rank = { VERIFIED: 0, AMBIGUOUS: 1, UNMATCHED: 2 };
  entries.sort((a, b) => rank[a.match.confidence] - rank[b.match.confidence] || Number(Boolean(a.match.concept)) - Number(Boolean(b.match.concept)) || (a.note.path < b.note.path ? -1 : 1));

  const used = new Set();
  const stem = (e) => (e.target ? `${e.target.id}-notes` : `unmatched-${slug(e.note.basename)}`);
  const free = (base) => {
    for (let n = 1; ; n++) {
      const c = n === 1 ? base : `${base}-${n}`;
      if (!used.has(c) && !reserved.has(c)) return c;
    }
  };
  for (const e of entries) {
    const prior = keep.get(e.note.path);
    const old = prior && (sameTarget(readingTarget(prior), e.target) || (!readingTarget(prior) && !e.target)) && prior.candidate;
    const base = stem(e);
    if (old && (old === base || new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-\\d+$`).test(old)) && !used.has(old)) {
      e.candidate = old;
      used.add(old);
    }
  }
  for (const e of entries) if (!e.candidate) used.add((e.candidate = free(stem(e))));

  const approved = new Set();
  for (const e of entries) {
    const d = latest(decisions, e.candidate);
    if (d && PUBLISHING.has(d.decision)) {
      approved.add(e.note.basename.toLowerCase());
      if (e.note.title) approved.add(e.note.title.toLowerCase());
    }
  }
  const items = entries.map(({ note, match, target, info, candidate }) => ({
    candidate,
    target,
    paper: match.paper?.id ?? null,
    confidence: match.confidence,
    evidence: match.evidence,
    ...(match.nearest ? { nearest: { paper: match.nearest.paper.id, why: match.nearest.why } } : {}),
    vaultPath: note.path,
    title: note.title,
    sourceDigest: sha256(note.bytes),
    bytes: note.bytes.length,
    words: info.words,
    stub: info.stub,
    embeds: info.embeds,
    wikilinks: {
      published: info.wikilinks.filter((w) => approved.has(w.toLowerCase())),
      private: info.wikilinks.filter((w) => !approved.has(w.toLowerCase())),
    },
    headings: info.headings,
    formulas: info.formulas,
    modified: note.mtime,
  }));
  items.sort((a, b) => (a.candidate < b.candidate ? -1 : 1));
  const byRoot = Object.fromEntries(ALLOWED_ROOTS.map((r) => [r, notes.filter((n) => n.path.startsWith(r + "/")).length]));
  await writeJson(INVENTORY, { scanned: new Date().toISOString(), vault, scope: [...ALLOWED_ROOTS], sources: { notes: notes.length, byRoot }, items });

  console.log(`Scanned ${notes.length} notes in ${vault}; ${items.length} candidates -> private/inventory.json`);
  table([
    ["candidate", "target", "confidence", "stub", "words", "vault path"],
    ...items.map((i) => [i.candidate, readingTarget(i)?.id ?? "-", i.confidence, i.stub ? "stub" : "", i.words, i.vaultPath]),
  ]);
}

// ---------- overviews ----------

const draftPath = (paper) => path.join(OVERVIEWS, paper + ".md");
const metaPath = (paper) => path.join(OVERVIEWS, paper + ".json");

async function overviewDraft(root, paper, decisions) {
  const dir = path.join(root, "private/overviews");
  const body = await readFile(path.join(dir, paper + ".md")).catch(e => { if (e.code !== "ENOENT") throw e; });
  if (!body) return null;
  const meta = await readJson(path.join(dir, paper + ".json"), null);
  const digest = sha256(body);
  const d = latest(decisions, "overview:" + paper);
  if (d?.decision === "overview-reject") return null;
  let state;
  if (!d) state = !meta ? "draft (no metadata)" : meta.digest && meta.digest !== digest ? "draft (edited; needs curate)" : "draft";
  else if (d.decision === "overview-replace") state = "draft (replaced)";
  else if (digest !== d.sourceDigest) state = "changed-since-approval";
  else {
    const id = d.decision === "overview-curate" ? `${paper}-curated` : `${paper}-overview`;
    state = (await publishedDigest(id, root)) === d.sourceDigest ? "published" : "approved";
  }
  return { state, digest, body, meta };
}

async function overview({ positional, flags }) {
  const [, paper, action] = positional;
  if (!paper || !action) die("Usage: overview <paper> approve|reject|replace|curate [--file F] [--statement T]");
  const papers = await catalogue();
  if (!papers.some((p) => p.id === paper)) die(`Unknown paper "${paper}"`);
  const decisions = await loadDecisions();
  const candidate = "overview:" + paper;
  const prior = latest(decisions, candidate);
  const base = { candidate, paper, date: today(), at: new Date().toISOString(), by: owner() };
  if (flags.note) base.note = flags.note;
  if (flags.reviewed) base.reviewed = true;

  if (action === "replace") {
    if (!flags.file) die("replace needs --file with the new draft");
    const bytes = await readOwnerFile(flags.file);
    const meta = await readJson(metaPath(paper), null);
    const digest = sha256(bytes);
    await mkdir(OVERVIEWS, { recursive: true });
    await writeFile(draftPath(paper), bytes);
    await writeJson(metaPath(paper), { ...(meta?.digest === digest ? meta : {}), digest, replaced: today() });
    await appendDecision({ ...base, decision: "overview-replace", sourceDigest: digest, replacementDigest: digest });
    return console.log(`Replaced the ${paper} overview draft; it is a new draft awaiting your decision.`);
  }
  if (!["approve", "reject", "curate"].includes(action)) die("Unknown overview action " + action);
  const body = await readFile(draftPath(paper)).catch(() => die(`No draft at private/overviews/${paper}.md`));
  const digest = sha256(body);
  if (flags.digest && flags.digest !== digest) die("The overview digest changed; review the current draft again");
  if (flags.file && sha256(await readOwnerFile(flags.file)) !== digest) die("--file differs from the draft in private/overviews");
  if (prior?.decision === "overview-reject" && action !== "reject")
    die(`The ${paper} overview was rejected; supply a new draft with: overview ${paper} replace --file F`);

  if (action === "reject") {
    await appendDecision({ ...base, decision: "overview-reject", sourceDigest: digest });
    return console.log(`Rejected the ${paper} overview; it is skipped until a replacement is recorded.`);
  }
  const meta = await readJson(metaPath(paper), null);
  if (!meta) die(`No metadata at private/overviews/${paper}.json; the draft's provenance is unknown`);
  base.generation = generatedFrom(meta);
  base.sources = meta.consulted ?? [];
  if (action === "approve") {
    if (meta.digest && meta.digest !== digest)
      die(`The draft was edited after generation. Approving as written would mislabel it; record the edit instead:\n  overview ${paper} curate --statement "<what you revised and why>"`);
    if (!meta.digest) base.generationBaseline = "generation baseline unknown";
    await appendDecision({ ...base, decision: "overview-approve", sourceDigest: digest, ...(meta.inspection ? { inspection: meta.inspection } : {}) });
    return console.log(`Approved the ${paper} overview (${base.generationBaseline ?? "matches generation digest"}). Next: publish overview:${paper}`);
  }
  // curate
  if (!meta.digest) die("The draft metadata has no digest, so the original generated text cannot be identified");
  if (meta.digest === digest) die("The draft is unchanged from its generated text; use approve, or edit it first");
  if ((flags.statement ?? "").trim().length < 40) die("curate needs --statement (at least 40 characters) describing your revision");
  await appendDecision({
    ...base,
    decision: "overview-curate",
    sourceDigest: digest,
    draftDigest: meta.digest,
    statement: flags.statement.trim(),
    ...(meta.inspection ? { inspection: meta.inspection } : {}),
  });
  console.log(`Recorded the edited ${paper} overview as curated. Next: publish overview:${paper}`);
}

// ---------- status / show ----------

async function status() {
  const inv = await loadInventory();
  const decisions = await loadDecisions();
  const rows = [["candidate", "target", "confidence", "stub", "state"]];
  for (const i of inv.items) rows.push([i.candidate, readingTarget(i)?.id ?? "-", i.confidence, i.stub ? "stub" : "", await itemState(inv, decisions, i)]);
  console.log(`Vault notes (scanned ${inv.scanned})`);
  table(rows);
  const names = (await readdir(OVERVIEWS).catch(() => [])).filter((n) => n.endsWith(".md")).map((n) => n.slice(0, -3)).sort();
  const drafts = [];
  for (const paper of names) {
    const draft = await overviewDraft(ROOT, paper, decisions);
    if (draft) drafts.push(["overview:" + paper, paper, draft.state]);
  }
  if (drafts.length) {
    console.log("\nAI overview drafts");
    table([["candidate", "paper", "state"], ...drafts]);
  }
}

async function show({ positional }) {
  const inv = await loadInventory();
  const item = inv.items.find((i) => i.candidate === positional[1]);
  if (!item) die("No such candidate: " + positional[1]);
  const decisions = await loadDecisions();
  console.log(JSON.stringify({ ...item, state: await itemState(inv, decisions, item), decisions: decisions.filter((d) => d.candidate === item.candidate) }, null, 2));
}

// ---------- decide ----------

async function decide({ positional, flags }) {
  const [, candidate, decision] = positional;
  if (!candidate || !NOTE_DECISIONS.includes(decision)) die("Usage: decide <candidate> <" + NOTE_DECISIONS.join("|") + "> [options]");
  const inv = await loadInventory();
  await assertOutsideVault(inv.vault);
  const item = inv.items.find((i) => i.candidate === candidate);
  if (!item) die("No such candidate: " + candidate);
  if (flags.inspection && !INSPECTIONS.includes(flags.inspection)) die("--inspection must be one of " + INSPECTIONS.join(", "));
  const bytes = await vaultBytes(inv, item);
  if (!bytes) die(`${item.vaultPath} is no longer in the vault; scan again`);
  const sourceDigest = sha256(bytes);
  if (flags.digest && flags.digest !== sourceDigest) die("The source digest changed; review the current note again");
  if (sourceDigest !== item.sourceDigest) die("The note changed since the last scan; run scan, then review it again");
  const decisions = await loadDecisions();
  const target = readingTarget(item);
  const confirmed = confirmedAssociation(decisions, candidate, target);

  const entry = { candidate, target, paper: item.paper, decision, date: today(), at: new Date().toISOString(), by: owner(), sourceDigest };
  if (flags.note) entry.note = flags.note;
  if (flags.inspection) entry.inspection = flags.inspection;
  if (flags.reviewed) entry.reviewed = true;

  if (decision === "confirm-match") {
    if (item.confidence !== "AMBIGUOUS") die("confirm-match is for AMBIGUOUS associations; this one is " + item.confidence);
    if (!target) die("There is no candidate target to confirm");
  }
  const publishing = ["approve-original", "approve-curated", "edit-replace"].includes(decision);
  if (publishing) {
    if (!target) die("This note is not associated with a catalogue target");
    if (item.confidence !== "VERIFIED" && !confirmed) die(`The association is ${item.confidence}; use confirm-match first, or reject-association`);
  }
  if (publishing && item.stub) die("This note is a stub; it cannot be approved");
  if (decision === "approve-original" && flags.replacement) die("approve-original publishes the note unchanged; use edit-replace for a replacement");

  if (decision === "edit-replace" || decision === "approve-curated") {
    if (!flags.replacement) die(`${decision} needs --replacement FILE`);
    const replacement = await readOwnerFile(flags.replacement);
    const replacementDigest = sha256(replacement);
    if (!replacement.toString("utf8").trim()) die("The replacement is empty");
    if (decision === "approve-curated") {
      if (replacementDigest === sourceDigest) die("The replacement is identical to the vault note; a curated reading must be revised text");
      if ((flags.statement ?? "").trim().length < 40) die("approve-curated needs --statement (at least 40 characters) describing the human revision");
    }
    await mkdir(REPLACEMENTS, { recursive: true });
    await writeFile(path.join(REPLACEMENTS, replacementDigest + ".md"), replacement);
    entry.replacementDigest = replacementDigest;
  }
  if (flags.statement) {
    if ((flags.statement ?? "").trim().length < 40 && decision === "approve-curated") die("statement too short");
    entry.statement = flags.statement.trim();
  }
  await appendDecision(entry);
  console.log(`Recorded ${decision} for ${candidate}${publishing ? `. Next: publish ${candidate}` : ""}`);
}

function confirmedAssociation(decisions, candidate, target) {
  const last = decisions.filter(d => d.candidate === candidate && ["confirm-match", "reject-association"].includes(d.decision)).at(-1);
  return last?.decision === "confirm-match" && sameTarget(readingTarget(last), target);
}

// ---------- publish / withdraw ----------

async function approvalCommand(files) {
  let approved = new Set();
  try {
    const { parseManifest, approvals } = await import("./publication.mjs");
    approved = new Set(approvals(parseManifest(await readFile(path.join(PUBLICATION, "release.json")))).keys());
  } catch {}
  const known = files.filter((f) => approved.has(f));
  const fresh = files.filter((f) => !approved.has(f));
  return ["npm run approve --", ...known, ...(fresh.length ? ["--input", ...fresh] : [])].join(" ");
}

async function upsert(record, body) {
  const { papers, concepts = [] } = await readJson(path.join(PUBLICATION, "catalogue.json"));
  const registry = await readJson(REGISTRY, { readings: [] });
  registry.readings = [...registry.readings.filter((r) => r.id !== record.id), record].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  (await loadValidateReadings())(registry, new Set(papers.map((p) => p.id)), { publicOnly: true, concepts: new Set(concepts.map((c) => c.id)) });
  checkPath(record.file);
  await mkdir(path.join(ROOT, READINGS_DIR), { recursive: true });
  await writeFile(path.join(ROOT, record.file), body);
  await writeJson(REGISTRY, registry);
  console.log(`Published ${record.id} -> ${record.file} (${record.words} words, ${record.digest.slice(0, 12)})`);
  console.log("\nThis does not make it public. After reading the exact bytes, run:\n  " + (await approvalCommand([record.file, "publication/readings.json"])));
}

function generatedFrom(meta) {
  return {
    tool: meta?.tool ?? "not stated",
    model: meta?.model ?? "not stated",
    date: meta?.date ?? "not stated",
    method: meta?.method ?? "not stated",
  };
}
const assistanceText = (g) => `Generated by ${g.model} (${g.tool}); ${g.method}`.slice(0, 300);
const wordsOf = (bytes) => analyse({ text: bytes.toString("utf8") }).words;

async function publish({ positional }) {
  const target = positional[1];
  if (!target) die("Usage: publish <candidate|overview:paper>");
  const decisions = await loadDecisions();
  const papers = await catalogue();
  const d = latest(decisions, target);
  if (!d) die(`No decision recorded for ${target}`);
  if (!PUBLISHING.has(d.decision)) die(`The latest decision for ${target} is ${d.decision}; nothing to publish`);
  const paper = papers.find((p) => p.id === d.paper);

  if (target.startsWith("overview:")) {
    if (!paper) die("Unknown paper " + d.paper);
    const bytes = await readFile(draftPath(d.paper)).catch(() => die("The draft is missing"));
    if (sha256(bytes) !== d.sourceDigest) die("The draft changed since approval; review again");
    const meta = await readJson(metaPath(d.paper), null);
    if (!meta) die("Draft metadata is missing");
    const curated = d.decision === "overview-curate";
    const generated = d.generation ?? generatedFrom(meta);
    const id = curated ? `${d.paper}-curated` : `${d.paper}-overview`;
    const record = {
      id,
      paper: d.paper,
      kind: curated ? "curated" : "overview",
      title: "AI overview",
      file: `${READINGS_DIR}/${id}.md`,
      digest: d.sourceDigest,
      words: wordsOf(bytes),
      authorship: curated ? { author: d.by, assistance: assistanceText(generated) } : { assistance: assistanceText(generated) },
      source: { inspection: d.inspection ?? meta.inspection ?? "not-stated", consulted: d.sources ?? meta.consulted ?? [] },
      review: { scientific: d.reviewed ? "author-reviewed" : "not-reviewed", ...(d.reviewed ? { date: d.date } : {}) },
      publication: { status: "approved", approved: d.date, by: d.by },
      generated,
      ...(curated ? { curation: { draftDigest: d.draftDigest, revised: d.date, statement: d.statement } } : {}),
    };
    return upsert(record, bytes);
  }

  const inv = await loadInventory();
  await assertOutsideVault(inv.vault, path.join(ROOT, READINGS_DIR));
  const item = inv.items.find((i) => i.candidate === target);
  if (!item) die("No such candidate: " + target);
  const association = readingTarget(item);
  if (!sameTarget(association, readingTarget(d)) || item.stub) die("Candidate target or eligibility changed since approval");
  const source = await vaultBytes(inv, item);
  if (!source || sha256(source) !== d.sourceDigest) die(`${target} changed since approval; review again`);
  let bytes = source;
  if (d.decision !== "approve-original") {
    bytes = await readFile(path.join(REPLACEMENTS, d.replacementDigest + ".md")).catch(() => die("The recorded replacement is missing from private/replacements"));
    if (sha256(bytes) !== d.replacementDigest) die("The recorded replacement was altered");
  }
  const curated = d.decision === "approve-curated";
  const generated = curated ? generatedFrom(null) : null;
  const base = path.basename(item.vaultPath).replace(/\.md$/i, "");
  const aliases = [...new Set([base, item.title].filter((a) => a && a === a.trim()))].slice(0, 12);
  const record = {
    id: item.candidate,
    [association.type]: association.id,
    kind: curated ? "curated" : "author",
    title: (item.title ?? base).trim(),
    file: `${READINGS_DIR}/${item.candidate}.md`,
    digest: sha256(bytes),
    words: wordsOf(bytes),
    authorship: curated ? { author: d.by, assistance: assistanceText(generated) } : { author: d.by },
    source: { inspection: d.inspection ?? "not-stated", consulted: [] },
    review: { scientific: d.reviewed ? "author-reviewed" : "not-reviewed", ...(d.reviewed ? { date: d.date } : {}) },
    publication: { status: "approved", approved: d.date, by: d.by },
    ...(curated
      ? { generated, curation: { draftDigest: d.sourceDigest, revised: d.date, statement: d.statement } }
      : {}),
    updated: item.modified.slice(0, 10),
    aliases,
  };
  return upsert(record, bytes);
}

async function withdraw({ positional }) {
  const id = positional[1];
  if (!id) die("Usage: withdraw <reading-id>");
  const registry = await readJson(REGISTRY, { readings: [] });
  const record = registry.readings.find((r) => r.id === id);
  if (!record) die("No such reading: " + id);
  if (!record.file.startsWith(READINGS_DIR + "/")) die("Unexpected reading path " + record.file);
  checkPath(record.file);
  registry.readings = registry.readings.filter((r) => r.id !== id);
  await writeJson(REGISTRY, registry);
  await rm(path.join(ROOT, record.file), { force: true });
  console.log(`Withdrew ${id} and deleted ${record.file}.\nThen run:\n  npm run approve -- --remove ${record.file}\n  ${await approvalCommand(["publication/readings.json"])}`);
}

async function coverageRows(root, inv, decisions, { papers, concepts }, drafts) {
  const rows = new Map();
  for (const [type, entries] of [["paper", papers], ["concept", concepts]]) {
    for (const { id, title } of entries) rows.set(type + ":" + id, {
      type, id, title, public: "unavailable", preview: "unavailable", candidates: 0, digest: "none", titles: [],
    });
  }

  const inputs = (await readJson(path.join(root, "publication/release.json"), { inputs: {} })).inputs;
  const registryBytes = await readFile(path.join(root, "publication/readings.json")).catch(e => { if (e.code !== "ENOENT") throw e; });
  if (registryBytes) {
    const registry = JSON.parse(registryBytes);
    (await loadValidateReadings())(registry, new Set(papers.map(p => p.id)), { publicOnly: true, concepts: new Set(concepts.map(c => c.id)) });
    const registryApproved = inputs["publication/readings.json"] === sha256(registryBytes);
    for (const r of registry.readings) {
      const row = rows.get(r.paper ? "paper:" + r.paper : "concept:" + r.concept);
      checkPath(r.file);
      const body = await readFile(path.join(root, r.file)).catch(e => { if (e.code !== "ENOENT") throw e; });
      const intact = body && sha256(body) === r.digest;
      const approved = intact && registryApproved && inputs[r.file] === r.digest;
      if (approved) row.public = strongest(row.public, r.kind);
      if (intact) row.preview = strongest(row.preview, r.kind);
      const status = approved ? "approved" : intact ? "pending release" : "missing or changed";
      row.digest = row.digest === "none" || row.digest === status ? status : "mixed";
    }
  }
  for (const item of inv.items) {
    const target = readingTarget(item);
    const row = target && rows.get(target.type + ":" + target.id);
    if (!row) continue;
    row.candidates++;
    // A filename-derived title cannot disclose a directory or arbitrary note text.
    row.titles.push(path.basename(item.vaultPath, ".md"));
    if (item.stub) continue;
    const d = latest(decisions, item.candidate);
    if (d && (!sameTarget(target, readingTarget(d)) || (!PUBLISHING.has(d.decision) && d.decision !== "confirm-match"))) continue;
    if (item.confidence !== "VERIFIED" && !d) continue;
    const source = await vaultBytes(inv, item);
    if (!source || sha256(source) !== (d?.sourceDigest ?? item.sourceDigest)) continue;
    if (d?.replacementDigest) {
      const replacement = await readFile(path.join(root, "private/replacements", d.replacementDigest + ".md")).catch(() => null);
      if (!replacement || sha256(replacement) !== d.replacementDigest) continue;
    }
    row.preview = strongest(row.preview, d?.decision === "approve-curated" ? "curated" : "author");
  }
  for (const { id } of papers) {
    const row = rows.get("paper:" + id);
    const draft = drafts.get(id);
    if (!draft?.meta) continue;
    row.candidates++;
    const d = latest(decisions, "overview:" + id);
    if (draft.state === "changed-since-approval" || draft.state === "draft (edited; needs curate)") continue;
    row.preview = strongest(row.preview, d?.decision === "overview-curate" ? "curated" : "overview");
  }
  return [...rows.values()];
}

async function overviewDrafts(root, papers, decisions) {
  return new Map(await Promise.all(papers.map(async ({ id }) => [id, await overviewDraft(root, id, decisions)])));
}

async function coverage({ flags }) {
  const inv = await loadInventory();
  const out = path.resolve(flags.out ?? path.join(ROOT, "review/v5"));
  await assertOutsideVault(inv.vault, out);
  const decisions = await loadDecisions();
  const catalogue = await readJson(path.join(PUBLICATION, "catalogue.json"));
  const drafts = await overviewDrafts(ROOT, catalogue.papers, decisions);
  const { csv, summary } = coverageReports(await coverageRows(ROOT, inv, decisions, catalogue, drafts));
  await mkdir(out, { recursive: true });
  for (const [name, content] of [["reading-coverage.csv", csv], ["reading-coverage-summary.md", summary]]) {
    const file = path.join(out, name);
    const tmp = file + "." + process.pid + ".tmp";
    await writeFile(tmp, content, { flag: "wx" });
    await rename(tmp, file);
  }
  console.log(`Coverage: ${catalogue.papers.length} papers, ${catalogue.concepts.length} concepts.`);
}

async function pendingReview(inv, decisions, catalogue, drafts, readings = []) {
  const targets = new Map([
    ...catalogue.papers.map(p => ["paper:" + p.id, p.title]),
    ...catalogue.concepts.map(c => ["concept:" + c.id, c.title]),
  ]);
  const released = new Set(readings.filter(r => r.publication.status === "approved").map(r => r.id));
  const previews = new Map(readings.filter(r => r.publication.status === "preview").map(r => [r.id, r]));
  const fallbacks = new Map();
  const candidates = [];
  for (const item of inv.items) {
    const target = readingTarget(item);
    const targetTitle = target && targets.get(target.type + ":" + target.id);
    if (!targetTitle || released.has(item.candidate)) continue;
    const decision = latest(decisions, item.candidate);
    if (decision && decision.decision !== "confirm-match" &&
        (!PUBLISHING.has(decision.decision) || decision.sourceDigest === item.sourceDigest)) continue;
    const bytes = await vaultBytes(inv, item);
    const digest = bytes && sha256(bytes);
    const current = digest === item.sourceDigest;
    const command = `npm run readings -- decide ${item.candidate}`;
    const checked = action => `${command} ${action} --digest ${item.sourceDigest}`;
    const actions = [];
    let blocker = null;
    let approval = null;
    if (!bytes) blocker = "Source file missing. Scan the vault again.";
    else if (!current) blocker = "Source changed since the scan. Scan the vault and review the current version.";
    else {
      const confirmed = confirmedAssociation(decisions, item.candidate, target);
      if (item.stub) blocker = "Stub. Add content and scan again before approval.";
      else if (item.confidence !== "VERIFIED" && !confirmed) blocker = "Confirm the association before approval.";
      if (item.confidence === "AMBIGUOUS" && !confirmed) actions.push({ label: "Confirm association", command: checked("confirm-match") });
      if (!item.stub && (item.confidence === "VERIFIED" || item.confidence === "AMBIGUOUS" || confirmed)) {
        approval = checked("approve-original");
        actions.push({ label: blocker ? "Approve original after confirming the association" : "Approve original", command: approval });
        if (!blocker) actions.push({ label: "Approve as AI-assisted curation (supply the revised file and describe your edit)", command: checked('approve-curated --replacement REVISED.md --statement "Describe your revision"') });
      }
      actions.push({ label: "Reject association", command: checked("reject-association") });
      actions.push({ label: "Keep as AI overview", command: checked("keep-overview") });
      actions.push({ label: "Keep private", command: checked("keep-private") });
    }
    const hasReaderPreview = previews.get(item.candidate)?.digest === digest;
    if (bytes && !hasReaderPreview) fallbacks.set(item.candidate, { item, digest });
    const words = bytes ? wordsOf(bytes) : item.words;
    candidates.push({
      id: item.candidate, target, targetTitle, kind: "author", title: item.title ?? path.basename(item.vaultPath, ".md"),
      label: words ? "Vault note — authorship unconfirmed" : "Stub — no content",
      confidence: item.confidence, evidence: item.evidence ?? [], words, digest: item.sourceDigest,
      embeds: item.embeds ?? [], privateLinks: item.wikilinks?.private ?? [],
      preview: hasReaderPreview ? "reader" : bytes ? "source" : null, blocker, approval, actions,
    });
  }
  const overviews = [];
  for (const paper of catalogue.papers) {
    const draft = drafts.get(paper.id);
    const id = paper.id + "-overview";
    if (!draft || released.has(id) || ["approved", "published"].includes(draft.state)) continue;
    const { digest, meta, state } = draft;
    const command = `npm run readings -- overview ${paper.id}`;
    const edited = meta?.digest && meta.digest !== digest;
    const approval = meta && !edited ? `${command} approve --digest ${digest}` : null;
    const curation = edited ? `${command} curate --digest ${digest} --statement "Describe your revision"` : null;
    overviews.push({
      id, target: { type: "paper", id: paper.id }, targetTitle: paper.title, kind: "overview", state,
      words: analyse({ text: draft.body.toString("utf8") }).words, digest,
      inspection: meta?.inspection ?? "not-stated", sources: meta?.consulted ?? [],
      preview: previews.get(id)?.digest === digest ? "reader" : null,
      approval, curation, rejection: `${command} reject --digest ${digest}`,
    });
  }
  return { candidates, overviews, fallbacks };
}

export async function loadOwnerReview(root, catalogue, readings) {
  const inv = await readJson(path.join(root, "private/inventory.json"), { items: [] });
  const decisions = await readJson(path.join(root, "private/decisions.json"), []);
  const drafts = await overviewDrafts(root, catalogue.papers, decisions);
  const { fallbacks, candidates, overviews } = await pendingReview(inv, decisions, catalogue, drafts, readings);
  return {
    data: { scanned: inv.scanned ?? null, candidates, overviews, coverage: summarizeCoverage(await coverageRows(root, inv, decisions, catalogue, drafts)) },
    sourceIds: [...fallbacks.keys()],
    async loadSource(id) {
      const source = fallbacks.get(id);
      if (!source) return;
      const bytes = await vaultBytes(inv, source.item);
      if (bytes && sha256(bytes) === source.digest) return bytes.toString("utf8");
    },
  };
}

function sheetCell(value) {
  return String(value).replace(/[\r\n]+/g, " ").replaceAll("|", "&#124;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

async function sheet() {
  const inv = await loadInventory();
  const file = path.join(ROOT, "review/v5/owner-approval.md");
  await assertOutsideVault(inv.vault, file);
  const catalogue = await readJson(path.join(PUBLICATION, "catalogue.json"));
  const decisions = await loadDecisions();
  const drafts = await overviewDrafts(ROOT, catalogue.papers, decisions);
  const { candidates, overviews } = await pendingReview(inv, decisions, catalogue, drafts);
  const lines = [
    "# Owner approval sheet", "",
    "Local only. Review each item in `/review` via `npm run preview:private` before running its command. Regenerate this sheet after a new scan or a decision.",
  ];
  for (const [heading, items] of [
    ["Paper notes", candidates.filter(item => item.target.type === "paper")],
    ["Concept notes", candidates.filter(item => item.target.type === "concept")],
    ["AI overview drafts", overviews],
  ]) {
    lines.push("", "## " + heading, "");
    if (!items.length) {
      lines.push("No pending items.");
      continue;
    }
    lines.push("| Target | Candidate | Kind | Words | Source SHA-256 | Owner action |", "| --- | --- | --- | ---: | --- | --- |");
    for (const item of items) {
      const confirm = item.actions?.find(action => action.label === "Confirm association")?.command;
      const action = item.approval ? (confirm ? "First run `" + confirm + "`. Then run " : "") + "`" + item.approval + "`"
        : item.curation ? "Supply your revision statement and run `" + item.curation + "`"
        : (item.blocker ?? item.state) + (confirm ? " Run `" + confirm + "` and regenerate the sheet." : "");
      lines.push("| " + [
        `${item.targetTitle} (${item.target.id})`, item.id, item.label ?? "AI overview",
        item.words, "`" + item.digest + "`", action,
      ].map(sheetCell).join(" | ") + " |");
    }
  }
  lines.push("", "## Release decisions", "",
    "- [ ] License decision ____________________",
    "- [ ] Decide whether and when to make the final push and deploy.",
    "- [ ] Decide whether and when to retire the old repository.", "");
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = file + "." + process.pid + ".tmp";
  await writeFile(tmp, lines.join("\n"), { flag: "wx" });
  await rename(tmp, file);
  console.log("Wrote review/v5/owner-approval.md");
}

// ---------- main ----------

if (import.meta.main) {
  const commands = { scan, coverage, sheet, status, show, decide, overview, publish, withdraw };
  try {
    const args = parseArgs(process.argv.slice(2));
    const run = Object.hasOwn(commands, args.positional[0]) && commands[args.positional[0]];
    if (!run) die("Usage: node scripts/readings.mjs <" + Object.keys(commands).join("|") + ">");
    await run(args);
  } catch (error) {
    console.error(error.clean ? "error: " + error.message : error);
    process.exit(1);
  }
}
