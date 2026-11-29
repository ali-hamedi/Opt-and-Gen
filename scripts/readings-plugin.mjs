// Readings for the site, as virtual modules. Three sources, by mode:
//
//   public    publication/readings.json and its bodies, read from the staged
//             (manifest-approved) inputs only. Every record must be approved,
//             and every body must match the digest the record states.
//   preview   public readings plus unapproved material from the ignored
//             private/ directory: vault notes matched in private/inventory.json
//             (read in place, never copied) and AI overview drafts. Only the
//             local development server may use this mode.
//   fixtures  synthetic readings from tests/fixtures/, for browser tests.
//
// `virtual:neurofold/readings` exports MODE, READINGS (metadata only) and
// loadBody(id); each body is its own lazily loaded chunk, so opening one paper
// never downloads another paper's reading.
import { readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { validateReadings } from "../src/data/readings.ts";

const INDEX = "virtual:neurofold/readings";
const BODY = "virtual:neurofold/reading/";
const REVIEW_ROUTE = "virtual:neurofold/review-route";
const REVIEW = "virtual:neurofold/review";
const REVIEW_SOURCE = "virtual:neurofold/review-source/";
const sha256 = (b) => createHash("sha256").update(b).digest("hex");
const isoDate = (d) => d.toISOString().slice(0, 10);

async function json(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw Error(`${file}: ${error.message}`);
  }
}

/** Approved readings from a directory holding publication/ (the stage, or the repository for previews). */
async function approvedReadings(dir, papers, concepts) {
  const registry = await json(path.join(dir, "publication/readings.json"), { readings: [] });
  validateReadings(registry, papers, { publicOnly: true, concepts });
  const out = [];
  for (const r of registry.readings) {
    const bytes = await readFile(path.join(dir, r.file)).catch(() => {
      throw Error(`Reading ${r.id}: body ${r.file} is not an approved input`);
    });
    if (sha256(bytes) !== r.digest) throw Error(`Reading ${r.id}: body differs from its reviewed digest`);
    out.push({ record: r, body: bytes.toString("utf8") });
  }
  return out;
}

/** Latest decision per item from private/decisions.json. */
function latestDecisions(decisions) {
  const latest = new Map();
  for (const d of decisions) latest.set(d.candidate ?? "overview:" + d.paper, d);
  return latest;
}

async function previewReadings(root, papers, concepts, published) {
  const { analyse } = await import("./vault-match.mjs");
  const out = [];
  const have = new Set(published.map((r) => r.record.id));
  const inventory = await json(path.join(root, "private/inventory.json"), { items: [] });
  const decisions = latestDecisions(await json(path.join(root, "private/decisions.json"), []));
  // Preview only from an inventory built inside the source boundary, and read
  // every note through the same allowlist gate (scripts/vault-scope.mjs).
  const { ALLOWED_ROOTS, openScope } = await import("./vault-scope.mjs");
  if (!Array.isArray(inventory.scope) || inventory.scope.join("\n") !== ALLOWED_ROOTS.join("\n")) return out;
  const scope = await openScope(inventory.vault).catch(() => null);
  if (!scope) return out;
  for (const item of inventory.items ?? []) {
    const decision = decisions.get(item.candidate)?.decision;
    const confirmed = item.confidence === "VERIFIED" || decision === "confirm-match";
    const target = item.target ?? (item.paper && { type: "paper", id: item.paper });
    if (!target || !confirmed || item.stub || have.has(item.candidate)) continue;
    if (["keep-private", "reject-association", "keep-overview"].includes(decision)) continue;
    if (!scope.allows(item.vaultPath)) continue;
    let bytes, file;
    try {
      file = await scope.resolve(item.vaultPath);
      bytes = await readFile(file); // read in place; the vault is never written
    } catch {
      continue;
    }
    const body = bytes.toString("utf8");
    const { words } = analyse({ text: body });
    if (!words || sha256(bytes) !== item.sourceDigest) continue;
    out.push({
      record: {
        id: item.candidate,
        [target.type]: target.id,
        kind: "author",
        title: item.title ?? path.basename(item.vaultPath, ".md"),
        file: `private/notes/${item.candidate}.md`,
        digest: sha256(bytes),
        words,
        authorship: {},
        source: { inspection: "not-stated", consulted: [] },
        review: { scientific: "not-reviewed" },
        publication: { status: "preview" },
        updated: isoDate((await stat(file)).mtime),
        aliases: [path.basename(item.vaultPath, ".md"), ...(item.title ? [item.title] : [])].slice(0, 12),
      },
      body,
    });
  }
  const dir = path.join(root, "private/overviews");
  for (const paper of papers) {
    if (have.has(paper + "-overview")) continue;
    const meta = await json(path.join(dir, paper + ".json"), null);
    if (!meta?.consulted?.length || !existsSync(path.join(dir, paper + ".md"))) continue;
    const last = decisions.get("overview:" + paper)?.decision;
    if (last === "overview-reject") continue;
    const bytes = await readFile(path.join(dir, paper + ".md"));
    const { words } = analyse({ text: bytes.toString("utf8") });
    if (!words) continue;
    out.push({
      record: {
        id: paper + "-overview",
        paper,
        kind: "overview",
        title: "AI overview",
        file: `private/overviews/${paper}.md`,
        digest: sha256(bytes),
        words,
        authorship: { assistance: `Generated by ${meta.model ?? "not stated"} (${meta.tool ?? "not stated"})` },
        source: { inspection: meta.inspection ?? "not-stated", consulted: meta.consulted },
        review: { scientific: "not-reviewed" },
        publication: { status: "preview" },
        generated: { tool: meta.tool ?? "not stated", model: meta.model ?? "not stated", date: meta.date ?? "not stated", method: meta.method ?? "not stated" },
      },
      body: bytes.toString("utf8"),
    });
  }
  const registry = { readings: out.map((r) => r.record) };
  validateReadings(registry, papers, { concepts });
  return [...published, ...out];
}

async function fixtureReadings(root, papers, concepts) {
  const registry = await json(path.join(root, "tests/fixtures/readings.json"), null);
  if (!registry) throw Error("tests/fixtures/readings.json is missing");
  validateReadings(registry, papers, { concepts });
  const out = [];
  for (const r of registry.readings) {
    const bytes = await readFile(path.join(root, r.file));
    if (sha256(bytes) !== r.digest) throw Error(`Fixture ${r.id}: digest mismatch (run node tests/fixtures/generate.mjs)`);
    out.push({ record: r, body: bytes.toString("utf8") });
  }
  return out;
}

/**
 * @param {{ mode: "public"|"preview"|"fixtures", stage: string, root: string }} options
 */
export function readingsPlugin({ mode, stage, root }) {
  let all = null;
  let review = null;
  const readCatalogue = () => json(path.join(stage, "publication/catalogue.json"));
  const load = async () => {
    if (all) return all;
    const catalogue = await readCatalogue();
    const papers = new Set(catalogue.papers.map((p) => p.id));
    const concepts = new Set((catalogue.concepts ?? []).map((c) => c.id));
    if (mode === "fixtures") all = await fixtureReadings(root, papers, concepts);
    else {
      const published = await approvedReadings(stage, papers, concepts);
      all = mode === "preview" ? await previewReadings(root, papers, concepts, published) : published;
    }
    all = all.filter(({ body }) => body.trim().length > 0);
    return all;
  };
  const loadReview = () => review ??= Promise.all([import("./readings.mjs"), readCatalogue(), load()])
    .then(([{ loadOwnerReview }, catalogue, readings]) => loadOwnerReview(root, catalogue, readings.map(r => r.record)));
  return {
    name: "neurofold-readings",
    resolveId(id) {
      if (id === INDEX || id.startsWith(BODY) || id === REVIEW_ROUTE) return "\0" + id;
      if (mode === "preview" && (id === REVIEW || id.startsWith(REVIEW_SOURCE))) return "\0" + id;
    },
    async load(id) {
      if (id === "\0" + REVIEW_ROUTE) {
        return mode === "preview"
          ? 'export default { path: "/review", label: "Review", load: () => import("/src/routes/Review.tsx") };'
          : "export default undefined;";
      }
      if (mode === "preview" && id === "\0" + REVIEW) {
        const { data, sourceIds } = await loadReview();
        const loaders = sourceIds.map(id => `[${JSON.stringify(id)}, () => import(${JSON.stringify(REVIEW_SOURCE + id)})]`);
        return [
          `export const review = ${JSON.stringify(data)};`,
          `const sources = new Map([${loaders.join(", ")}]);`,
          'export const loadSource = id => sources.has(id) ? sources.get(id)().then(m => m.default) : Promise.reject(new Error("Source unavailable"));',
        ].join("\n");
      }
      if (mode === "preview" && id.startsWith("\0" + REVIEW_SOURCE)) {
        const source = await (await loadReview()).loadSource(id.slice(1 + REVIEW_SOURCE.length));
        if (source === undefined) throw Error("Source unavailable. Restart the preview after scanning again.");
        return `export default ${JSON.stringify(source)};`;
      }
      if (id === "\0" + INDEX) {
        const items = await load();
        const loaders = items
          .map(({ record }) => `${JSON.stringify(record.id)}: () => import(${JSON.stringify(BODY + record.id)})`)
          .join(",\n  ");
        return [
          `export const MODE = ${JSON.stringify(mode)};`,
          `export const READINGS = ${JSON.stringify(items.map((r) => r.record))};`,
          `const loaders = {\n  ${loaders}\n};`,
          `export const loadBody = (id) => (loaders[id] ? loaders[id]().then((m) => m.default) : Promise.reject(new Error("No reading " + id)));`,
        ].join("\n");
      }
      if (id.startsWith("\0" + BODY)) {
        const want = id.slice(1 + BODY.length);
        const item = (await load()).find((r) => r.record.id === want);
        if (!item) throw Error("Unknown reading " + want);
        return `export default ${JSON.stringify(item.body)};`;
      }
    },
  };
}
