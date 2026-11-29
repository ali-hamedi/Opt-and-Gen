// The public catalogue schema, shared by the type checker and the release
// validator. Every object is closed: a key not listed here is rejected, at the
// root and at every nesting level, because an unexpected field is an
// unreviewed channel for text to reach the public build.

export interface Lens {
  id: string;
  title: string;
  /** One sentence describing what the lens studies. */
  description?: string;
  /** Accepted for catalogue revisions written before V3; not displayed. */
  pos?: { x: number; y: number };
}

export interface PublicNote {
  body: string;
  attribution: string;
  figures?: Record<string, string>;
}

/** A summary written from the paper's own abstract (or page), never from a private reading. */
export interface PaperSummary {
  question: string;
  overview: string;
  contributions: string[];
  setting: string;
  /** Only limitations the source itself states. */
  limitations?: string[];
  basis: "abstract" | "page" | "full-text";
}

export interface Paper {
  id: string;
  title: string;
  shortTitle: string;
  authors: string[];
  year: number;
  venue: string;
  url: string;
  lenses: string[];
  description?: string;
  roles?: string[];
  attachments?: string[];
  note?: PublicNote;
  arxiv?: string;
  summary?: PaperSummary;
  /** How the bibliographic record was verified. */
  provenance?: string;
}

/**
 * A bibliographic fact (`source` lists `target` among its references) plus an
 * editorial paraphrase of how the citation is used, and the place in the
 * citing paper where a reader can check both.
 */
export interface Relation {
  source: string;
  target: string;
  type: "cites";
  /** Editorial paraphrase of how the citation is used, when reviewed. */
  description?: string;
  locator: string;
  url: string;
  attribution: string;
  /** How and when the locator was checked against the primary source. */
  checked?: string;
  /** "in-text": a located passage; "reference-list": the bibliography entry only. */
  evidence?: "in-text" | "reference-list";
  /** The citing sentence, verbatim from the citing paper's text. */
  quote?: string;
}

export type LinkType = "investigates" | "formalizes" | "evidence" | "account" | "qualifies" | "method";
export type EditorialType = "evidence" | "qualifies" | "method" | "extends" | "contrasts";

export interface Section {
  id: string;
  title: string;
}

export interface Concept {
  id: string;
  section: string;
  title: string;
  description: string;
}

/** A curated paper → concept relationship, grounded in a verbatim quote. */
export interface ConceptLink {
  paper: string;
  concept: string;
  type: LinkType;
  quote: string;
  locator: string;
  url: string;
}

/** A curated paper → paper relationship that is not a citation fact. */
export interface EditorialRelation {
  source: string;
  target: string;
  type: EditorialType;
  quote: string;
  locator: string;
  url: string;
}

export interface Question {
  id: string;
  title: string;
  lede: string;
  concepts: string[];
  papers: string[];
}

export interface ReadingPath {
  id: string;
  title: string;
  steps: { title: string; papers: string[] }[];
}

export interface Catalogue {
  papers: Paper[];
  relations: Relation[];
  lenses: Lens[];
  sections?: Section[];
  concepts?: Concept[];
  links?: ConceptLink[];
  editorial?: EditorialRelation[];
  questions?: Question[];
  paths?: ReadingPath[];
}

type Check = (value: unknown, where: string) => void;

const fail = (where: string, why: string): never => {
  throw new Error(`Catalogue ${where}: ${why}`);
};

const object =
  (required: Record<string, Check>, optional: Record<string, Check> = {}) =>
  (value: unknown, where: string) => {
    if (!value || typeof value !== "object" || Array.isArray(value))
      fail(where, "expected an object");
    const record = value as Record<string, unknown>;
    if (Object.getPrototypeOf(record) !== Object.prototype)
      fail(where, "expected a plain object");
    for (const key of Object.keys(record))
      if (!Object.hasOwn(required, key) && !Object.hasOwn(optional, key))
        fail(where, `unknown field "${key}"`);
    for (const [key, check] of Object.entries(required)) {
      if (!Object.hasOwn(record, key)) fail(where, `missing field "${key}"`);
      check(record[key], `${where}.${key}`);
    }
    for (const [key, check] of Object.entries(optional))
      if (Object.hasOwn(record, key)) check(record[key], `${where}.${key}`);
  };

// Printable text: no control characters other than newlines and tabs in
// long-form bodies, no leading or trailing whitespace, bounded length.
const text =
  (max: number, multiline = false): Check =>
  (value, where) => {
    if (typeof value !== "string") return fail(where, "expected text");
    if (!value.trim() || value !== value.trim())
      fail(where, "expected trimmed, non-empty text");
    if (value.length > max) fail(where, `longer than ${max} characters`);
    const control = new RegExp(
      multiline
        ? "[\\u0000-\\u0008\\u000b-\\u001f\\u007f\\u2028\\u2029]"
        : "[\\u0000-\\u001f\\u007f\\u2028\\u2029]",
    );
    if (control.test(value)) fail(where, "contains control characters");
  };

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const id: Check = (value, where) => {
  text(64)(value, where);
  if (!ID.test(value as string)) fail(where, "invalid identifier");
};

const https: Check = (value, where) => {
  text(400)(value, where);
  let url: URL;
  try {
    url = new URL(value as string);
  } catch {
    return fail(where, "invalid URL");
  }
  if (url.protocol !== "https:") fail(where, "URL must use https");
  if (url.username || url.password) fail(where, "URL contains credentials");
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(url.hostname))
    fail(where, "URL must name a public host");
  if (url.href !== value && url.href !== value + "/")
    fail(where, "URL is not in canonical form");
};

const list =
  (item: Check, { min = 0, max = 100 } = {}): Check =>
  (value, where) => {
    if (!Array.isArray(value)) return fail(where, "expected a list");
    if (value.length < min || value.length > max)
      fail(where, `expected ${min}–${max} items`);
    value.forEach((v, i) => item(v, `${where}[${i}]`));
    if (new Set(value.map((v) => JSON.stringify(v))).size !== value.length)
      fail(where, "duplicate items");
  };

const unit: Check = (value, where) => {
  if (typeof value !== "number" || !(value >= 0 && value <= 1))
    fail(where, "expected a number between 0 and 1");
};

export const ASSET_NAME = /^[a-z0-9][a-z0-9-]*\.(png|jpg|pdf)$/;
const assetName: Check = (value, where) => {
  text(80)(value, where);
  if (!ASSET_NAME.test(value as string)) fail(where, "invalid asset name");
};

const figures: Check = (value, where) => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return fail(where, "expected a map of figure names");
  for (const [name, alt] of Object.entries(value)) {
    assetName(name, `${where} key`);
    if (!/\.(png|jpg)$/.test(name)) fail(where, "figures must be images");
    text(300)(alt, `${where}.${name}`);
  }
};

const year: Check = (value, where) => {
  if (!Number.isInteger(value) || (value as number) < 1900 || (value as number) > 2100)
    fail(where, "expected a four-digit year");
};

export const lensSchema = object(
  { id, title: text(60) },
  { description: text(400), pos: object({ x: unit, y: unit }) },
);

const oneOf =
  (...values: string[]): Check =>
  (value, where) => {
    if (!values.includes(value as string)) fail(where, `expected one of ${values.join(", ")}`);
  };

const ARXIV = /^\d{4}\.\d{4,5}$/;
const arxivId: Check = (value, where) => {
  text(12)(value, where);
  if (!ARXIV.test(value as string)) fail(where, "invalid arXiv identifier");
};

const summarySchema = object(
  {
    question: text(300),
    overview: text(600),
    contributions: list(text(240), { min: 1, max: 5 }),
    setting: text(240),
    basis: oneOf("abstract", "page", "full-text"),
  },
  { limitations: list(text(300), { min: 1, max: 4 }) },
);

export const paperSchema = object(
  {
    id,
    title: text(300),
    shortTitle: text(80),
    authors: list(text(120), { min: 1, max: 60 }),
    year,
    venue: text(120),
    url: https,
    lenses: list(id, { min: 1, max: 4 }),
  },
  {
    description: text(800),
    roles: list(text(80), { min: 1, max: 8 }),
    attachments: list(assetName, { min: 1, max: 8 }),
    note: object(
      { body: text(200_000, true), attribution: text(200) },
      { figures },
    ),
    arxiv: arxivId,
    summary: summarySchema,
    provenance: text(300),
  },
);

export const relationSchema = object(
  {
    source: id,
    target: id,
    type: (value, where) => {
      if (value !== "cites") fail(where, 'only "cites" relations are published');
    },
    locator: text(200),
    url: https,
    attribution: text(120),
  },
  {
    description: text(500),
    checked: text(240),
    evidence: oneOf("in-text", "reference-list"),
    quote: text(400),
  },
);

const sectionSchema = object({ id, title: text(60) });
const conceptSchema = object({ id, section: id, title: text(80), description: text(400) });
const linkSchema = object({
  paper: id,
  concept: id,
  type: oneOf("investigates", "formalizes", "evidence", "account", "qualifies", "method"),
  quote: text(400),
  locator: text(80),
  url: https,
});
const editorialSchema = object({
  source: id,
  target: id,
  type: oneOf("evidence", "qualifies", "method", "extends", "contrasts"),
  quote: text(400),
  locator: text(80),
  url: https,
});
const questionSchema = object({
  id,
  title: text(120),
  lede: text(400),
  concepts: list(id, { min: 1, max: 12 }),
  papers: list(id, { min: 1, max: 16 }),
});
const pathSchema = object({
  id,
  title: text(120),
  steps: list(object({ title: text(60), papers: list(id, { min: 1, max: 12 }) }), { min: 1, max: 10 }),
});

const catalogueShape = object(
  {
    papers: list(paperSchema, { min: 1, max: 2000 }),
    relations: list(relationSchema, { max: 20000 }),
    lenses: list(lensSchema, { min: 1, max: 12 }),
  },
  {
    sections: list(sectionSchema, { min: 1, max: 12 }),
    concepts: list(conceptSchema, { min: 1, max: 500 }),
    links: list(linkSchema, { max: 20000 }),
    editorial: list(editorialSchema, { max: 5000 }),
    questions: list(questionSchema, { min: 1, max: 40 }),
    paths: list(pathSchema, { min: 1, max: 20 }),
  },
);

/**
 * Validate structure and cross-references. `assets` names the approved
 * attachments, so figures and downloads can only refer to reviewed files.
 */
export function validateCatalogue(
  value: unknown,
  assets: Record<string, string> = {},
): asserts value is Catalogue {
  catalogueShape(value, "root");
  const { papers, relations, lenses } = value as Catalogue;
  const unique = (ids: string[], what: string) => {
    if (new Set(ids).size !== ids.length) fail(what, "duplicate identifier");
  };
  unique(papers.map((p) => p.id), "papers");
  unique(lenses.map((l) => l.id), "lenses");
  const paperIds = new Set(papers.map((p) => p.id));
  const lensIds = new Set(lenses.map((l) => l.id));
  for (const p of papers) {
    for (const l of p.lenses)
      if (!lensIds.has(l)) fail(`paper ${p.id}`, `unknown lens "${l}"`);
    for (const name of [
      ...(p.attachments ?? []),
      ...Object.keys(p.note?.figures ?? {}),
    ])
      if (!Object.hasOwn(assets, name))
        fail(`paper ${p.id}`, `asset "${name}" is not approved`);
  }
  const seen = new Set<string>();
  for (const r of relations) {
    const where = `relation ${r.source} → ${r.target}`;
    if (!paperIds.has(r.source) || !paperIds.has(r.target))
      fail(where, "endpoint is not a catalogued paper");
    if (r.source === r.target) fail(where, "a paper cannot cite itself");
    const key = r.source + "\u0000" + r.target;
    if (seen.has(key)) fail(where, "duplicate relation");
    seen.add(key);
  }
  const c = value as Catalogue;
  const sectionIds = new Set((c.sections ?? []).map((x) => x.id));
  const conceptIds = new Set((c.concepts ?? []).map((x) => x.id));
  unique([...sectionIds], "sections");
  unique((c.concepts ?? []).map((x) => x.id), "concepts");
  unique((c.questions ?? []).map((x) => x.id), "questions");
  for (const k of c.concepts ?? [])
    if (!sectionIds.has(k.section)) fail(`concept ${k.id}`, `unknown section "${k.section}"`);
  const linkKeys = new Set<string>();
  for (const l of c.links ?? []) {
    const where = `link ${l.paper} → ${l.concept}`;
    if (!paperIds.has(l.paper)) fail(where, "unknown paper");
    if (!conceptIds.has(l.concept)) fail(where, "unknown concept");
    const key = l.paper + "\u0000" + l.concept + "\u0000" + l.type;
    if (linkKeys.has(key)) fail(where, "duplicate link");
    linkKeys.add(key);
  }
  for (const e of c.editorial ?? []) {
    const where = `editorial ${e.source} → ${e.target}`;
    if (!paperIds.has(e.source) || !paperIds.has(e.target) || e.source === e.target) fail(where, "invalid endpoints");
  }
  for (const q of c.questions ?? []) {
    for (const k of q.concepts) if (!conceptIds.has(k)) fail(`question ${q.id}`, `unknown concept "${k}"`);
    for (const p of q.papers) if (!paperIds.has(p)) fail(`question ${q.id}`, `unknown paper "${p}"`);
  }
  for (const path of c.paths ?? [])
    for (const step of path.steps)
      for (const p of step.papers) if (!paperIds.has(p)) fail(`path ${path.id}`, `unknown paper "${p}"`);
  // A citation points back in time; a cycle signals a data-entry error.
  const done = new Set<string>();
  const active = new Set<string>();
  const visit = (node: string) => {
    if (done.has(node)) return;
    if (active.has(node)) fail("relations", "cycle in citation ancestry");
    active.add(node);
    for (const r of relations) if (r.source === node) visit(r.target);
    active.delete(node);
    done.add(node);
  };
  for (const p of papers) visit(p.id);
}
