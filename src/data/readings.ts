// Reading records: the content model behind each paper or concept’s reading area.
//
// Four properties are kept apart and never collapsed into one badge:
//
//   authorship   who wrote or edited the text            (kind, authorship, generated, curation)
//   source       what of the paper was inspected         (source.inspection)
//   review       whether someone checked the claims      (review.scientific)
//   publication  whether it may be published            (publication.status)
//
// A paper with no reading record is "reading unavailable". Only records with
// publication.status "approved" are read by the public build, and only from
// publication/readings.json plus body files the release manifest approves.
// Unapproved material (vault notes awaiting review, AI overview drafts) lives
// in the ignored private/ directory and reaches only the local preview.

export type ReadingKind = "author" | "curated" | "overview";
export type Inspection = "full-text" | "abstract" | "page" | "metadata" | "not-stated";
export type ScientificReview = "not-reviewed" | "author-reviewed";
export type PublicationStatus = "approved" | "preview";

export type ReadingTarget = { paper: string; concept?: never } | { concept: string; paper?: never };

export type Reading = ReadingTarget & {
  /** Stable identifier, e.g. "lth-notes", "lth-overview". */
  id: string;
  kind: ReadingKind;
  /** Original note title, or "AI overview". */
  title: string;
  /** Repository path of the Markdown body, e.g. "publication/readings/lth-notes.md". */
  file: string;
  /** SHA-256 of the body bytes as reviewed. */
  digest: string;
  words: number;
  authorship: {
    /** Human author or editor, when there is one. */
    author?: string;
    /** Plain statement of AI involvement, when there was any. */
    assistance?: string;
  };
  source: {
    inspection: Inspection;
    consulted: { label: string; url: string }[];
  };
  review: {
    scientific: ScientificReview;
    /** ISO date of the review action, when reviewed. */
    date?: string;
  };
  publication: {
    status: PublicationStatus;
    /** ISO date of the owner's approval (approved records only). */
    approved?: string;
    by?: string;
  };
  /** For AI-generated text (overview) and the first draft of curated text. */
  generated?: { tool: string; model: string; date: string; method: string };
  /** For curated text: the generated draft and the human revision. */
  curation?: { draftDigest: string; revised: string; statement: string };
  /** Last change to the source note, when known (ISO date). */
  updated?: string;
  /** Note names that wiki-links may use to reach this reading. */
  aliases?: string[];
  /** Approved figure files (publication/assets) with alt text. */
  figures?: Record<string, string>;
};

export interface ReadingRegistry {
  readings: Reading[];
}

export const KIND_LABEL: Record<ReadingKind | "none", string> = {
  author: "Author’s notes",
  curated: "Author-curated · AI-assisted",
  overview: "AI overview",
  none: "Reading unavailable",
};

export const NOTICE: Record<ReadingKind | "none", string> = {
  author: "Personal research notes and interpretations. May be incomplete or contain errors; consult the original publication.",
  curated: "Prepared with AI assistance and reviewed or substantially edited by the notebook author. Original sources remain authoritative.",
  overview: "AI-generated overview from cited sources. Not independently verified by the author.",
  none: "No reading has been published for this paper.",
};

export const INSPECTION_LABEL: Record<Inspection, string> = {
  "full-text": "Full paper inspected",
  abstract: "Abstract only",
  page: "Publication page only",
  metadata: "Bibliographic record only",
  "not-stated": "Source coverage not stated",
};

export const REVIEW_LABEL: Record<ScientificReview, string> = {
  "not-reviewed": "Not independently reviewed",
  "author-reviewed": "Reviewed by the author",
};

// ---------- validation (closed objects, as in schema.ts) ----------

const fail = (where: string, why: string): never => {
  throw new Error(`Readings ${where}: ${why}`);
};
type Check = (v: unknown, where: string) => void;
const obj =
  (req: Record<string, Check>, opt: Record<string, Check> = {}): Check =>
  (v, where) => {
    if (!v || typeof v !== "object" || Array.isArray(v) || Object.getPrototypeOf(v) !== Object.prototype) fail(where, "expected a plain object");
    const r = v as Record<string, unknown>;
    for (const k of Object.keys(r)) if (!Object.hasOwn(req, k) && !Object.hasOwn(opt, k)) fail(where, `unknown field "${k}"`);
    for (const [k, c] of Object.entries(req)) {
      if (!Object.hasOwn(r, k)) fail(where, `missing field "${k}"`);
      c(r[k], `${where}.${k}`);
    }
    for (const [k, c] of Object.entries(opt)) if (Object.hasOwn(r, k)) c(r[k], `${where}.${k}`);
  };
const text =
  (max: number): Check =>
  (v, where) => {
    if (typeof v !== "string" || !v.trim() || v !== v.trim()) fail(where, "expected trimmed text");
    if ((v as string).length > max) fail(where, `longer than ${max}`);
    if (/[\u0000-\u001f\u007f\u2028\u2029]/.test(v as string)) fail(where, "control characters");
  };
const oneOf =
  (...vals: string[]): Check =>
  (v, where) => {
    if (!vals.includes(v as string)) fail(where, "expected one of " + vals.join(", "));
  };
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const id: Check = (v, where) => {
  text(64)(v, where);
  if (!ID.test(v as string)) fail(where, "invalid identifier");
};
const date: Check = (v, where) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) fail(where, "expected an ISO date");
};
const digest: Check = (v, where) => {
  if (typeof v !== "string" || !/^[0-9a-f]{64}$/.test(v)) fail(where, "expected a SHA-256 digest");
};
const https: Check = (v, where) => {
  text(400)(v, where);
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test(v as string)) fail(where, "expected an https URL");
};
const list =
  (item: Check, min: number, max: number): Check =>
  (v, where) => {
    if (!Array.isArray(v) || v.length < min || v.length > max) fail(where, `expected ${min}–${max} items`);
    (v as unknown[]).forEach((x, i) => item(x, `${where}[${i}]`));
  };
const ASSET = /^[a-z0-9][a-z0-9-]*\.(png|jpg)$/;

const readingSchema = obj(
  {
    id,
    kind: oneOf("author", "curated", "overview"),
    title: text(300),
    file: (v, where) => {
      text(120)(v, where);
      if (!/^(publication\/readings|private\/[a-z0-9/-]+|tests\/fixtures\/readings)\/[a-z0-9-]+\.md$/.test(v as string)) fail(where, "unexpected reading path");
    },
    digest,
    words: (v, where) => {
      if (!Number.isInteger(v) || (v as number) < 1 || (v as number) > 200000) fail(where, "expected a word count");
    },
    authorship: obj({}, { author: text(120), assistance: text(300) }),
    source: obj({
      inspection: oneOf("full-text", "abstract", "page", "metadata", "not-stated"),
      consulted: list(obj({ label: text(160), url: https }), 0, 12),
    }),
    review: obj({ scientific: oneOf("not-reviewed", "author-reviewed") }, { date }),
    publication: obj({ status: oneOf("approved", "preview") }, { approved: date, by: text(120) }),
  },
  {
    paper: id,
    concept: id,
    generated: obj({ tool: text(120), model: text(80), date: (v, where) => { if (v !== "not stated") date(v, where); }, method: text(300) }),
    curation: obj({ draftDigest: digest, revised: date, statement: text(600) }),
    updated: date,
    aliases: list(text(200), 1, 12),
    figures: (v, where) => {
      if (!v || typeof v !== "object" || Array.isArray(v)) fail(where, "expected a map");
      for (const [k, alt] of Object.entries(v as object)) {
        if (!ASSET.test(k)) fail(where, "invalid figure name " + k);
        text(300)(alt, `${where}.${k}`);
      }
    },
  },
);

/**
 * Validate a registry. `papers` are the catalogue ids. Consistency rules that
 * make the labels truthful are enforced here, not left to the interface:
 * an overview must say how it was generated and cannot claim a human author;
 * curated text must record its draft and the human revision; an approved
 * record must say when and by whom.
 */
export function validateReadings(value: unknown, papers: Set<string>, { publicOnly = false, concepts = new Set<string>() } = {}): asserts value is ReadingRegistry {
  obj({ readings: list(readingSchema, 0, 2000) })(value, "root");
  const seen = new Set<string>();
  for (const r of (value as ReadingRegistry).readings) {
    const where = "reading " + r.id;
    if (seen.has(r.id)) fail(where, "duplicate id");
    seen.add(r.id);
    if (Object.hasOwn(r, "paper") === Object.hasOwn(r, "concept")) fail(where, "expected exactly one paper or concept target");
    if (r.concept !== undefined && !concepts.has(r.concept)) fail(where, `unknown concept "${r.concept}"`);
    if (r.paper !== undefined && !papers.has(r.paper)) fail(where, `unknown paper "${r.paper}"`);
    if (r.kind === "overview") {
      if (!r.generated) fail(where, "an AI overview must record how it was generated");
      if (r.authorship.author) fail(where, "an AI overview cannot name a human author");
      if (!r.source.consulted.length) fail(where, "an AI overview must cite its sources");
    }
    if (r.kind === "curated") {
      if (!r.generated || !r.curation) fail(where, "curated text must record its generated draft and the human revision");
      if (r.curation!.draftDigest === r.digest) fail(where, "curated text must differ from its generated draft");
      if (!r.authorship.author || !r.authorship.assistance) fail(where, "curated text names its author and the AI assistance");
    }
    if (r.kind === "author" && r.generated) fail(where, "author's notes cannot carry generation metadata");
    if (r.review.scientific === "author-reviewed" && !r.review.date) fail(where, "a review needs its date");
    if (r.publication.status === "approved" && (!r.publication.approved || !r.publication.by)) fail(where, "approval needs a date and an approver");
    if (publicOnly && r.publication.status !== "approved") fail(where, "only approved readings may be published");
    if (publicOnly && !r.file.startsWith("publication/readings/")) fail(where, "published bodies live in publication/readings/");
  }
}


export function readingLabel(r: Reading): string {
  return r.publication.status === "preview" && r.kind === "author" && !r.authorship.author
    ? "Vault note — authorship unconfirmed"
    : KIND_LABEL[r.kind];
}
