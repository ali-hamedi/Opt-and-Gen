// Read-only vault scanning and conservative note-to-paper matching.
//
// Nothing here writes. A note is tied to a catalogue paper only by evidence
// about the paper itself (identifier, title, authors). Sharing a concept, a
// tag or a wiki-link is never evidence.
import { openScope } from "./vault-scope.mjs";
import path from "node:path";
import { parse } from "yaml";

const FRONT = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

/** Split raw note text into frontmatter (tolerating bad YAML) and body. */
export function splitFrontmatter(raw) {
  const text = raw.replace(/^﻿/, "");
  const m = FRONT.exec(text);
  if (!m) return { frontmatter: {}, body: text, bad: false };
  let frontmatter = {};
  let bad = false;
  try {
    const v = parse(m[1], { maxAliasCount: 20 });
    if (v && typeof v === "object" && !Array.isArray(v)) frontmatter = v;
  } catch {
    bad = true;
  }
  return { frontmatter, body: text.slice(m[0].length), bad };
}

function h1(body) {
  let fence = false;
  for (const line of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (!fence) {
      const m = /^# +(.+?)\s*$/.exec(line);
      if (m) return m[1].replace(/\s+#+\s*$/, "").trim() || null;
    }
  }
  return null;
}

/**
 * Every Markdown note in the allowlisted folders of `vaultDir`, opened
 * read-only through scripts/vault-scope.mjs. Nothing outside those folders is
 * listed or read; there is no fallback to the whole vault.
 */
export async function scanVault(vaultDir, roots) {
  const scope = await openScope(vaultDir, roots);
  const notes = [];
  for (const rel of await scope.files(".md")) {
    const stat = await scope.stat(rel);
    const bytes = await scope.read(rel);
    const text = bytes.toString("utf8");
    const { frontmatter, body } = splitFrontmatter(text);
    const fmTitle = typeof frontmatter.title === "string" && frontmatter.title.trim() ? frontmatter.title.trim() : null;
    notes.push({
      path: rel,
      bytes,
      text,
      body,
      frontmatter,
      title: h1(body) ?? fmTitle,
      basename: rel.split("/").pop().replace(/\.md$/i, ""),
      mtime: stat.mtime.toISOString(),
    });
  }
  return notes.sort((x, y) => (x.path < y.path ? -1 : x.path > y.path ? 1 : 0));
}

// ---------- normalisation ----------

const fold = (s) =>
  String(s)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
export const normTitle = (s) => fold(s).replace(/[^a-z0-9]/g, "");
const tokens = (s) => new Set(fold(s).match(/[a-z0-9]+/g) ?? []);
function jaccard(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const t of A) if (B.has(t)) n++;
  return n / (A.size + B.size - n);
}

const surnameOf = (name) => {
  const words = String(name).replace(/\[\[|\]\]/g, "").trim().split(/\s+/).filter(Boolean);
  return fold(words.at(-1) ?? "").replace(/[^a-z0-9]/g, "");
};
const uniq = (xs) => [...new Set(xs)];

/** Surnames from a frontmatter value: a list, or a comma separated string. */
export function surnames(value) {
  const parts = (Array.isArray(value) ? value : [value]).flatMap((v) =>
    typeof v === "string" ? v.split(/\s*(?:,|;|&|\band\b)\s*/i) : [],
  );
  return uniq(parts.map(surnameOf).filter(Boolean));
}

const noteAuthors = (fm) => surnames(fm.authors ?? fm.author);
const strings = (v) => (Array.isArray(v) ? v.flatMap(strings) : typeof v === "string" ? [v] : typeof v === "number" ? [String(v)] : []);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function hasIdentifier(idText, paper) {
  if (!idText) return null;
  if (paper.arxiv && new RegExp(`(?<![0-9.])${escapeRe(String(paper.arxiv))}(?:v\\d+)?(?![0-9])`, "i").test(idText))
    return `identifier: arXiv ${paper.arxiv} in frontmatter`;
  const url = typeof paper.url === "string" ? paper.url.toLowerCase().replace(/\/+$/, "") : "";
  if (url && idText.includes(url)) return `identifier: catalogue URL in frontmatter`;
  return null;
}

// Folder names scope discovery. They never supply evidence for an association.
export function inAcademicFolder(note) {
  return note.path.split("/").slice(0, -1).some(folder =>
    /(?:^|[^a-z])(?:math(?:ematics)?|ml|machine learning|deep learning|research|concepts?|topics?|papers?|literature|academic|courses?|lectures?|theory|statistics|probability|physics|optimization|optimisation|computer science|linear algebra)(?:$|[^a-z])/i.test(folder)
  );
}

function assess(note, paper, ctx) {
  const { titles, authors, idText } = ctx;
  const pAuth = surnames(paper.authors ?? []);
  const first = pAuth[0];
  const have = new Set(authors);
  const jac = Math.max(0, ...titles.map((t) => jaccard(t, paper.title)));
  const exact = titles.some((t) => normTitle(t) === normTitle(paper.title));
  const firstMatch = Boolean(first) && authors[0] === first;
  const present = pAuth.filter((s) => have.has(s)).length;
  const frac = pAuth.length ? present / pAuth.length : 0;
  const ident = hasIdentifier(idText, paper);
  const why = [];
  let level = 0;
  if (ident) {
    level = 2;
    why.push(ident);
  } else if (exact && firstMatch) {
    level = 2;
    why.push(`exact title; first author ${first}`);
  } else if (jac >= 0.75 && firstMatch && frac >= 0.6) {
    level = 2;
    why.push(`near-exact title (token similarity ${jac.toFixed(2)}); first author ${first}; ${present}/${pAuth.length} authors`);
  } else if (!titles.length && firstMatch && frac >= 0.8 && pAuth.length >= 3) {
    level = 2;
    why.push(`full author list (${present}/${pAuth.length} authors, first author ${first}); note has no title`);
  } else if (exact || jac >= 0.75 || firstMatch || (frac >= 0.5 && pAuth.length >= 2 && present >= 2)) {
    level = 1;
    if (exact) why.push("exact title");
    else if (jac >= 0.75) why.push(`near-exact title (token similarity ${jac.toFixed(2)})`);
    if (firstMatch) why.push(`first author ${first} matches`);
    if (present && !firstMatch) why.push(`${present}/${pAuth.length} authors match`);
    if (!authors.length) why.push("note lists no authors");
    else if (!present) why.push("note authors do not match");
    else if (!firstMatch || frac < 0.6) why.push(`only ${present}/${pAuth.length} authors match`);
    if (jac < 0.75 && !exact) why.push(`title differs (token similarity ${jac.toFixed(2)})`);
  }
  const score = (ident ? 100 : 0) + (exact ? 10 : 0) + jac * 10 + (firstMatch ? 3 : 0) + frac * 3;
  return { paper, level, score, jac, frac, present, total: pAuth.length, why };
}

/** Match one note against catalogue papers. */
export function matchNote(note, papers) {
  const fm = note.frontmatter ?? {};
  const titles = uniq([note.title, typeof fm.title === "string" ? fm.title.trim() : null].filter(Boolean));
  const idText = ["url", "source", "arxiv", "doi", "paper"].flatMap((k) => strings(fm[k])).join("\n").toLowerCase();
  const ctx = { titles, authors: noteAuthors(fm), idText };
  const rated = papers.map((p) => assess(note, p, ctx));
  const ranked = [...rated].sort((a, b) => b.level - a.level || b.score - a.score);
  const best = ranked[0];
  if (best && best.level === 2) {
    const ties = ranked.filter((r) => r.level === 2);
    if (ties.length > 1)
      return {
        paper: best.paper,
        confidence: "AMBIGUOUS",
        evidence: [`${ties.length} papers match equally: ${ties.map((t) => t.paper.id).join(", ")}`, ...best.why],
      };
    return { paper: best.paper, confidence: "VERIFIED", evidence: best.why };
  }
  if (best && best.level === 1) return { paper: best.paper, confidence: "AMBIGUOUS", evidence: best.why };
  const near = [...rated].sort((a, b) => b.jac - a.jac || b.frac - a.frac)[0];
  const result = { paper: null, confidence: "UNMATCHED", evidence: [] };
  if (near && near.jac >= 0.3) {
    const authorsWhy = !ctx.authors.length
      ? "note lists no authors"
      : near.present
        ? `only ${near.present}/${near.total} authors match`
        : "no author overlap";
    result.nearest = {
      paper: near.paper,
      why: `title similarity ${near.jac.toFixed(2)} is below 0.75; ${authorsWhy}`,
    };
    result.evidence.push(`nearest ${near.paper.id}: ${result.nearest.why}`);
  }
  return result;
}

/** Use note names only. An exact but conflicting association still needs review. */
export function matchConcept(note, concepts, aliases) {
  const fm = note.frontmatter;
  const titles = [note.title, fm.title, note.basename, ...strings(fm.alias), ...strings(fm.aliases)]
    .filter(t => typeof t === "string" && t.trim());
  const normalize = s => fold(s).replace(/[^\p{L}\p{N}]/gu, "");
  const normalized = new Set(titles.map(normalize).filter(Boolean));
  const rated = concepts.map(concept => {
    const names = [concept.title, ...(aliases[concept.id] ?? [])];
    const exact = names.find(n => normalized.has(normalize(n)));
    const similarity = Math.max(0, ...names.flatMap(n => titles.map(t => jaccard(n, t))));
    return { concept, exact, similarity };
  }).sort((a, b) => Number(Boolean(b.exact)) - Number(Boolean(a.exact)) || b.similarity - a.similarity);
  const best = rated[0];
  if (!best || (!best.exact && best.similarity < 0.5)) return null;
  const exact = rated.filter(r => r.exact);
  return {
    concept: best.concept,
    confidence: exact.length === 1 ? "VERIFIED" : "AMBIGUOUS",
    evidence: exact.length ? exact.map(r => `exact title or alias: ${r.exact} (${r.concept.id})`) :
      [`title token similarity ${best.similarity.toFixed(2)}; no exact concept title or synonym`],
  };
}

export const readingTarget = item => item?.target ?? (item?.paper ? { type: "paper", id: item.paper } : null);
export const sameTarget = (a, b) => Boolean(a && b && a.type === b.type && a.id === b.id);

/** Paper evidence or metadata identifying an unmatched paper note. */
export function isPaperNote(note) {
  // Math and ML notes are standalone study notes: only an independently
  // verified match to a catalogue paper makes one a paper note.
  if (/^(Math|ML)\//.test(note.path ?? "")) return note.match?.confidence === "VERIFIED";
  const fm = note.frontmatter ?? {};
  const tags = strings(fm.tags).flatMap((t) => String(t).split(/[\s,]+/)).map((t) => t.replace(/^#/, "").toLowerCase());
  if (tags.includes("paper")) return true;
  if (noteAuthors(fm).length) return true;
  const c = note.match?.confidence;
  return c === "AMBIGUOUS" || c === "VERIFIED";
}

const target = (raw) => raw.split("|")[0].split("#")[0].split("/").pop().replace(/\.md$/i, "").trim();

/** Size and structure of a note body. */
export function analyse(note) {
  let body = note.body ?? splitFrontmatter(note.text ?? "").body;
  let fence = false;
  let dropped = false;
  const kept = [];
  let headings = 0;
  for (const line of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (!fence && /^#{1,6}\s/.test(line)) headings++;
    if (!fence && !dropped && /^# +\S/.test(line)) {
      dropped = true;
      continue;
    }
    kept.push(line);
  }
  body = kept.join("\n");
  const words = body.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const embeds = [...body.matchAll(/!\[\[([^\]]+)\]\]/g)].map((m) => m[1].split("|")[0].split("#")[0].trim());
  const wikilinks = uniq(
    [...body.replace(/!\[\[[^\]]*\]\]/g, "").matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => target(m[1])).filter(Boolean),
  );
  const prose = body.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, "");
  const display = prose.match(/\$\$[\s\S]*?\$\$/g) ?? [];
  const inline = prose.replace(/\$\$[\s\S]*?\$\$/g, "").match(/\$[^$\n]+\$/g) ?? [];
  return { words, stub: words < 40, embeds, wikilinks, headings, formulas: display.length + inline.length };
}

/**
 * `validateReadings` from src/data/readings.ts. The source currently holds
 * literal U+2028/U+2029 characters inside a regular expression, which Node
 * rejects (bundlers accept it). Until that is escaped in the source, retry
 * with those two characters written as escapes.
 */
/** The registry validator, shared with the site build. */
export async function loadValidateReadings() {
  return (await import("../src/data/readings.ts")).validateReadings;
}
