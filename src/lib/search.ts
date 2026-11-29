import notes from "virtual:personal-notes";
import { READINGS, readingHref } from "./readings";
import { readingLabel } from "../data/readings";
import { CONCEPTS, LENSES, PAPERS, QUESTIONS, linksByPaper, conceptById, lensById, paperById } from "../data/catalogue";

export type Hit =
  | { kind: "paper"; id: string; title: string; detail: string; href: string; score: number }
  | { kind: "concept"; id: string; title: string; detail: string; href: string; score: number }
  | { kind: "question"; id: string; title: string; detail: string; href: string; score: number }
  | { kind: "lens"; id: string; title: string; detail: string; href: string; score: number }
  | { kind: "reading"; id: string; title: string; detail: string; href: string; score: number };

export const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

type Entry = { hit: Omit<Hit, "score">; title: string; strong: string; weak: string };

const surname = (a: string) => a.trim().split(/\s+/).pop() ?? a;

const ENTRIES: Entry[] = [
  ...notes.map(n=>({hit:{kind:"reading" as const,id:n.id,title:n.title,detail:"Personal Notes · "+n.collection,href:"/notes/"+n.slug},title:fold(n.title),strong:fold(n.collection),weak:fold(n.body)})),
  ...PAPERS.map((p) => ({
    hit: {
      kind: "paper" as const,
      id: p.id,
      title: p.title,
      detail: `${p.authors.length > 2 ? surname(p.authors[0]) + " et al." : p.authors.map(surname).join(" & ")} · ${p.venue} ${p.year}`,
      href: "/papers/" + p.id,
    },
    title: fold(p.title + " " + p.shortTitle),
    strong: fold([...p.authors, p.venue, String(p.year), p.arxiv ? `arXiv:${p.arxiv}` : ""].join(" ")),
    weak: fold(
      [
        p.summary?.overview ?? "",
        p.summary?.question ?? "",
        ...p.lenses.map((l) => lensById.get(l)?.title ?? ""),
        ...(linksByPaper.get(p.id) ?? []).map((l) => conceptById.get(l.concept)?.title ?? ""),
      ].join(" "),
    ),
  })),
  ...CONCEPTS.map((c) => ({
    hit: { kind: "concept" as const, id: c.id, title: c.title, detail: "Concept", href: "/concepts/" + c.id },
    title: fold(c.title),
    strong: "",
    weak: fold(c.description),
  })),
  ...QUESTIONS.map((q) => ({
    hit: { kind: "question" as const, id: q.id, title: q.title, detail: "Research question", href: "/hub#" + q.id },
    title: fold(q.title),
    strong: "",
    weak: fold(q.lede),
  })),
  ...READINGS.map((r) => {
    const p = r.paper !== undefined ? paperById.get(r.paper) : undefined;
    const title = p?.shortTitle ?? conceptById.get(r.concept ?? "")!.title;
    return {
      hit: {
        kind: "reading" as const,
        id: r.id,
        title: r.kind === "overview" ? `${title} — overview` : r.title,
        detail: `${readingLabel(r)} · ${title}`,
        href: readingHref(r),
      },
      title: fold(r.title + " " + title),
      strong: fold([...(r.aliases ?? []), readingLabel(r)].join(" ")),
      weak: fold("reading notes " + (p?.title ?? title)),
    };
  }),
  ...LENSES.map((l) => ({
    hit: { kind: "lens" as const, id: l.id, title: l.title, detail: "Research lens", href: "/papers?lens=" + l.id },
    title: fold(l.title),
    strong: "",
    weak: fold(l.description ?? ""),
  })),
];

/** Every term must match somewhere; title matches rank above author, venue and body matches. */
export function search(query: string, kinds?: Hit["kind"][]): Hit[] {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const out: Hit[] = [];
  for (const e of ENTRIES) {
    if (kinds && !kinds.includes(e.hit.kind)) continue;
    let score = 0;
    let ok = true;
    for (const t of terms) {
      const s = (e.title.includes(t) ? 10 : 0) + (e.strong.includes(t) ? 6 : 0) + (e.weak.includes(t) ? 1 : 0);
      if (!s) {
        ok = false;
        break;
      }
      score += s + (e.title.startsWith(t) ? 2 : 0);
    }
    // Notes rank a little below catalogue records with the same terms, so a
    // paper's exact title finds the paper before notes written about it.
    if (ok) out.push({ ...e.hit, score: e.hit.kind === "reading" ? score * 0.75 : score } as Hit);
  }
  // On a tie, catalogue records (papers, concepts, questions) come before notes
  // written about them, so a paper's exact title finds the paper first.
  const rank = (h: Hit) => (h.kind === "reading" ? 1 : 0);
  return out.sort((a, b) => b.score - a.score || rank(a) - rank(b) || a.title.localeCompare(b.title));
}
