import data from "../../publication/catalogue.json";
import type {
  Catalogue,
  Concept,
  ConceptLink,
  EditorialRelation,
  Lens,
  Paper as Record,
  Question,
  ReadingPath,
  Relation,
  Section,
} from "./schema";

// The JSON is validated against the same schema before every build.
const catalogue: Catalogue = data as Catalogue;

export type Paper = Record & { primaryLens: string };
export const LENSES: Lens[] = catalogue.lenses;
export const PAPERS: Paper[] = catalogue.papers.map((p) => ({ ...p, primaryLens: p.lenses[0] }));
export const RELATIONS: Relation[] = catalogue.relations;
export const SECTIONS: Section[] = catalogue.sections ?? [];
export const CONCEPTS: Concept[] = catalogue.concepts ?? [];
export const LINKS: ConceptLink[] = catalogue.links ?? [];
export const EDITORIAL: EditorialRelation[] = catalogue.editorial ?? [];
export const QUESTIONS: Question[] = catalogue.questions ?? [];
export const PATHS: ReadingPath[] = catalogue.paths ?? [];

export const paperById = new Map(PAPERS.map((p) => [p.id, p]));
export const lensById = new Map(LENSES.map((l) => [l.id, l]));
export const conceptById = new Map(CONCEPTS.map((c) => [c.id, c]));
export const sectionById = new Map(SECTIONS.map((s) => [s.id, s]));

const group = <T, K>(items: T[], key: (t: T) => K) => {
  const m = new Map<K, T[]>();
  for (const it of items) m.set(key(it), [...(m.get(key(it)) ?? []), it]);
  return m;
};
export const linksByPaper = group(LINKS, (l) => l.paper);
export const linksByConcept = group(LINKS, (l) => l.concept);
export const citesOut = group(RELATIONS, (r) => r.source);
export const citesIn = group(RELATIONS, (r) => r.target);

export const LINK_LABEL: { [K in ConceptLink["type"]]: { verb: string; noun: string } } = {
  formalizes: { verb: "formalizes", noun: "Formalizes" },
  evidence: { verb: "provides evidence on", noun: "Provides evidence" },
  account: { verb: "offers an account of", noun: "Offers an account" },
  qualifies: { verb: "qualifies", noun: "Qualifies" },
  investigates: { verb: "investigates", noun: "Investigates" },
  method: { verb: "uses as method", noun: "Uses as method" },
};
export const EDITORIAL_LABEL: { [K in EditorialRelation["type"]]: string } = {
  evidence: "provides evidence for",
  qualifies: "qualifies",
  method: "applies the method of",
  extends: "extends",
  contrasts: "offers a contrasting account to",
};

export const YEARS = [...new Set(PAPERS.map((p) => p.year))].sort((a, b) => a - b);
export const linkKey = (l: ConceptLink) => `${l.paper}~${l.concept}~${l.type}`;

export function conceptsSharingPapers(id: string, links: ConceptLink[]) {
  const papers = new Set(links.map((l) => l.paper));
  return CONCEPTS.filter((c) => c.id !== id)
    .map((c) => ({ c, shared: [...new Set((linksByConcept.get(c.id) ?? []).map((l) => l.paper))].filter((p) => papers.has(p)) }))
    .filter((x) => x.shared.length)
    .sort((a, b) => b.shared.length - a.shared.length || a.c.title.localeCompare(b.c.title));
}
