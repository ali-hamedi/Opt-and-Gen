import notes from "virtual:personal-notes";
// Client view of the readings the build provided (see scripts/readings-plugin.mjs).
import { MODE, READINGS, loadBody } from "virtual:neurofold/readings";
import type { Reading, ReadingKind, ReadingTarget } from "../data/readings";

export { MODE, READINGS, loadBody };
export type { Reading };

/** Order within a catalogue item: the author's own words first, generated text last. */
const RANK: Record<ReadingKind, number> = { author: 0, curated: 1, overview: 2 };

export const readingById = new Map(READINGS.map((r) => [r.id, r]));
export const readingsByPaper = new Map<string, Reading[]>();
export const readingsByConcept = new Map<string, Reading[]>();
for (const r of [...READINGS].sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.id.localeCompare(b.id))) {
  const byTarget = r.paper !== undefined ? readingsByPaper : readingsByConcept;
  const id = r.paper ?? r.concept;
  byTarget.set(id, [...(byTarget.get(id) ?? []), r]);
}

export const readingHref = (r: ReadingTarget & { id: string }) =>
  r.paper !== undefined ? `/papers/${r.paper}?r=${r.id}` : `/concepts/${r.concept}?r=${r.id}`;

// Wiki-links in a reading reach another reading through its note names.
const byAlias = new Map<string, Reading>();
for (const r of READINGS) for (const a of [...(r.aliases ?? []), r.id]) byAlias.set(a.normalize("NFC").toLowerCase(), r);
export function resolveNoteLink(name: string): string | null {
  const hits=notes.filter(n=>[n.title,n.slug].some(s=>s.toLowerCase()===name.toLowerCase().replace(/\.md$/,"")));
  if(hits.length===1)return "/notes/"+hits[0].slug;
  const r = byAlias.get(name.normalize("NFC").replace(/\.md$/i, "").toLowerCase());
  return r ? readingHref(r) : null;
}

/** The strongest reading kind a paper has, or "none". */
export const personalPaper = (id:string)=>notes.find(n=>n.target?.type==="paper" && n.target.id===id);
export function readingLevel(paper: string): ReadingKind | "personal" | "none" {
  if(personalPaper(paper))return "personal";
  return readingsByPaper.get(paper)?.[0]?.kind ?? "none";
}

const bodies = new Map<string, string>();
/** Load a body once per session; later calls are synchronous through `cachedBody`. */
export async function fetchBody(id: string): Promise<string> {
  const hit = bodies.get(id);
  if (hit !== undefined) return hit;
  const body = await loadBody(id);
  bodies.set(id, body);
  return body;
}
export const cachedBody = (id: string) => bodies.get(id);

const norm = (s: string) => s.normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

/**
 * How to name a reading in tabs, cards and its own heading. A note titled
 * with its paper's title adds nothing to the page heading above it, so it is
 * named by its kind; an all-capitals title is set in small capitals by CSS.
 */
export function readingName(r: Reading, paperTitle: string): { text: string; repeatsPaper: boolean; caps: boolean } {
  if (r.kind === "overview") return { text: "Generated summary", repeatsPaper: true, caps: false };
  const a = norm(r.title);
  const b = norm(paperTitle);
  const repeats = a === b || (a.length > 12 && (b.startsWith(a) || a.startsWith(b)));
  if (repeats) return { text: r.kind === "curated" ? "Curated reading" : "Reading notes", repeatsPaper: true, caps: false };
  return { text: r.title, repeatsPaper: false, caps: !/\p{Ll}/u.test(r.title) };
}
