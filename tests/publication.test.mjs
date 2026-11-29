import { bibtex } from "../src/lib/cite.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  checkPath,
  parseManifest,
  validateAsset,
  validateCatalogue,
  isText,
} from "../scripts/publication.mjs";

const real = JSON.parse(await readFile("publication/catalogue.json", "utf8"));
const realManifest = parseManifest(await readFile("publication/release.json"));

test("the committed catalogue satisfies the strict schema", () => {
  validateCatalogue(structuredClone(real), realManifest.assets);
});

test("the Hub questions have three to six distinct key papers with catalogue links", () => {
  assert.deepEqual(real.questions.map((q) => q.title), [
    "Why does overparameterization help find solutions?",
    "What does optimization select?",
    "How is information represented and computation implemented?",
    "When do useful structures emerge during training?",
    "What does compression preserve or change?",
    "Which explanations account for generalization, and where do they conflict?",
  ]);
  for (const q of real.questions) {
    assert(q.papers.length >= 3 && q.papers.length <= 6, q.id);
    assert.equal(new Set(q.papers).size, q.papers.length, q.id);
    for (const paper of q.papers) {
      assert(real.links.some((link) => link.paper === paper && q.concepts.includes(link.concept)), q.id + ": " + paper);
    }
  }
});

test("unknown fields are rejected at the root and every nested level", () => {
  const cases = {
    root: (c) => (c.draft = true),
    paper: (c) => (c.papers[0].privateNote = "synthetic"),
    relation: (c) => (c.relations[0].hypothesis = "synthetic"),
    lens: (c) => (c.lenses[0].colour = "red"),
    "lens position": (c) => (c.lenses[0].pos = { x: 0.5, y: 0.5, z: 1 }),
    note: (c) => (c.papers[0].note = { body: "Text", attribution: "Me", draft: "x" }),
    summary: (c) => (c.papers[0].summary.privateReading = "synthetic"),
    concept: (c) => (c.concepts[0].hypothesis = "synthetic"),
    link: (c) => (c.links[0].note = "synthetic"),
    question: (c) => (c.questions[0].draft = "synthetic"),
  };
  for (const [name, alter] of Object.entries(cases)) {
    const copy = structuredClone(real);
    alter(copy);
    assert.throws(() => validateCatalogue(copy), /unknown field/, name);
  }
});

test("scalars, URLs, identifiers and references are validated", () => {
  const cases = [
    [(c) => (c.papers[0].year = "2019"), /four-digit year/],
    [(c) => (c.papers[0].year = 2019.5), /four-digit year/],
    [(c) => (c.papers[0].id = "Has Spaces"), /invalid identifier/],
    [(c) => (c.papers[0].url = "http://example.org/x"), /https/],
    [(c) => (c.papers[0].url = "https://user:pw@example.org/x"), /credentials/],
    [(c) => (c.papers[0].url = "https://localhost/x"), /public host/],
    [(c) => (c.papers[0].url = "javascript:alert(1)"), /https/],
    [(c) => (c.papers[0].title = " padded"), /trimmed/],
    [(c) => (c.papers[0].title = "line\nbreak"), /control characters/],
    [(c) => (c.papers[0].authors = []), /expected 1/],
    [(c) => (c.papers[0].authors = ["A", "A"]), /duplicate items/],
    [(c) => (c.papers[0].lenses = ["unknown"]), /unknown lens/],
    [(c) => (c.papers[0].attachments = ["missing.pdf"]), /not approved/],
    [(c) => (c.papers[0].note = { body: "x", attribution: "y", figures: { "f.png": "Alt" } }), /not approved/],
    [(c) => (c.relations[0].type = "inspires"), /only "cites"/],
    [(c) => (c.relations[0].locator = ""), /non-empty/],
    [(c) => (c.relations[0].target = "nonexistent"), /endpoint/],
    [(c) => (c.relations[0].target = c.relations[0].source), /cite itself/],
    [(c) => c.relations.push(structuredClone(c.relations[0])), /duplicate/],
    [(c) => c.papers.push(structuredClone(c.papers[0])), /duplicate/],
    [
      (c) => {
        const e = c.relations[0];
        c.relations.push({ ...e, source: e.target, target: e.source });
      },
      /cycle/,
    ],
    [(c) => delete c.relations[0].attribution, /missing field "attribution"/],
    [(c) => (c.relations = {}), /expected a list/],
    [(c) => (c.links[0].concept = "not-a-concept"), /unknown concept/],
    [(c) => (c.links[0].type = "proves"), /expected one of/],
    [(c) => (c.questions[0].papers = ["not-a-paper"]), /unknown paper/],
    [(c) => (c.concepts[0].section = "nowhere"), /unknown section/],
    [(c) => (c.papers[0].arxiv = "1234"), /arXiv/],
    [(c) => (c.papers[0].summary.basis = "imagination"), /expected one of/],
    [(c) => (c.relations[0].evidence = "rumour"), /expected one of/],
    [(c) => c.links.push(structuredClone(c.links[0])), /duplicate/],
    [(c) => (c.editorial[0].target = c.editorial[0].source), /invalid endpoints/],
  ];
  for (const [alter, pattern] of cases) {
    const copy = structuredClone(real);
    alter(copy);
    assert.throws(() => validateCatalogue(copy), pattern, alter.toString());
  }
});

test("paths, manifests and assets are validated before any bytes are trusted", () => {
  for (const bad of ["../x", "/etc/passwd", "a//b", "a/./b", ".git/config", "a\\b", "", "dir/"])
    assert.throws(() => checkPath(bad), /Unsafe/, bad);
  for (const good of ["README.md", ".github/workflows/deploy.yml", "src/lib/a-b_c.ts"])
    assert.equal(checkPath(good), good);
  const ok = { inputs: { "index.html": "a".repeat(64), "publication/catalogue.json": "b".repeat(64) }, assets: {}, repository: {} };
  parseManifest(Buffer.from(JSON.stringify(ok)));
  const bad = [
    { ...ok, extra: {} },
    { ...ok, inputs: { ...ok.inputs, "x.ts": "short" } },
    { ...ok, repository: { "index.html": "c".repeat(64) } },
    { ...ok, repository: { "publication/release.json": "c".repeat(64) } },
    { ...ok, assets: { "Bad Name.png": "c".repeat(64) } },
    { ...ok, inputs: { "index.html": "a".repeat(64) } },
  ];
  for (const m of bad) assert.throws(() => parseManifest(Buffer.from(JSON.stringify(m))));
  assert.throws(() => validateAsset("image.png", Buffer.from("synthetic-private-canary")));
  assert.throws(() => validateAsset("image.gif", Buffer.from("GIF89a")));
  validateAsset("paper.pdf", Buffer.from("%PDF-1.7\n"));
  assert.equal(isText(Buffer.from("plain ✓ text")), true);
  assert.equal(isText(Buffer.from([0x66, 0, 0x67])), false);
  assert.equal(isText(Buffer.from([0xff, 0xfe, 0xfd])), false);
});

test("each citation's evidence label matches what was actually established", () => {
  for (const r of real.relations) {
    const where = `${r.source} → ${r.target}`;
    if (r.evidence === "reference-list") {
      assert.equal(r.locator, "References", where);
      assert.equal(r.quote, undefined, where + ": no passage, so no quoted sentence");
    } else {
      assert.notEqual(r.locator, "References", where + ": an in-text citation names its passage");
    }
    if (r.checked?.startsWith("Locator checked")) assert.equal(r.evidence, "in-text", where);
  }
  // Every concept link and editorial relation carries a verbatim quote and a primary source.
  for (const l of [...real.links, ...real.editorial]) assert(l.quote.length > 10 && l.url.startsWith("https://"));
});

test("BibTeX exports the catalogue publication type and venue fields", () => {
  for (const [venue, type, field] of [
    ["PNAS", "article", "journal = {PNAS}"],
    ["ICLR", "inproceedings", "booktitle = {ICLR}"],
    ["arXiv preprint", "misc", "archivePrefix = {arXiv}"],
    ["Transformer Circuits Thread", "misc", "howpublished = {\\url{"],
  ]) {
    const paper = real.papers.find(p => p.venue === venue);
    const entry = bibtex(paper);
    assert(entry.startsWith(`@${type}{`));
    assert(entry.includes(field));
    if (venue === "arXiv preprint") assert(entry.includes(`eprint = {${paper.arxiv}}`));
  }
});
