# Optimization & Generalization

**AN INDEPENDENT RESEARCH NOTEBOOK**

Notes on mathematics, learning, and computation.

Optimization & Generalization follows one question: *how do overparameterized neural networks discover, represent, and execute efficient computations that generalize?* It collects verified papers, the citations between them, and curated, quote-backed links to the concepts they bear on.

Site: <https://ali-hamedi.github.io/Opt-and-Gen/> · [Readings and review](docs/readings.md) · [Publication workflow](docs/publication.md) · [Private workspace](docs/local.md) · [Implementation record](docs/implementation.md)

> Published from `ali-hamedi/Opt-and-Gen`, whose history starts with one clean commit (see [docs/publication.md](docs/publication.md#clean-release-candidate)). The notebook holds 63 Personal Notes (Math, ML and paper notes), released by the owner on 2026-11-29; videos are not yet connected (see *Status and limitations*).

## What is in it

| | |
| --- | --- |
| **60 papers** | Generalization, optimization geometry, representation and computation, training dynamics, compression. 59 matched in OpenAlex. The summaries draw on 59 abstracts and one publication page. |
| **140 citations** | Taken from the citing papers' own reference lists. 38 name the passage where the citation occurs (5 locators checked against the PDF, 33 located automatically and labelled as such); 102 are reference-list entries only. |
| **35 concepts, 117 concept links** | Editorial relationships (*formalizes*, *provides evidence on*, *offers an account of*, *qualifies*, *investigates*, *uses as method*), each resting on a short verbatim quote from the paper matched to the source text when the catalogue was assembled. |
| **6 research questions** | Entry points that tie concepts, papers and graph neighbourhoods together. |

The catalogue was assembled with AI assistance. Summaries identify their source, and limitations appear only where the authors state them. Published Personal Notes come from exact, digest-approved snapshots. Pending AI overview drafts stay private.

## Two kinds of line

The graph never mixes its two layers:

- **Citation** (solid arrow, numbered C1…C140): paper A lists paper B among its references. A fact about the literature — not endorsement and not dependence. Chains of citations are shown step by step with that caveat.
- **Concept link** (dashed): paper A bears on concept X in a stated way, with the quoted passage that justifies it. An editorial judgement, labelled as one.

Concepts that merely share papers are shown as a derived association, never as a relationship. Unverified connections and private hypotheses are not published.

## Using the site

- **Home** — the central question, collection counts, research directions, a citation neighbourhood and a path from a Hub question to source evidence. Featured readings appear when published.
- **Graph** — an overview of every paper by lens and year; select one to open its neighbourhood as a timeline (one or two citation steps, citations among neighbours on request). Switch to **Concepts** or **Combined**. Search, lens, year and depth filters; every selection is a shareable URL and Back undoes it; arrow keys move between papers. Below 1080 px the drawings become readable lists.
- **Papers** — a bibliography with search, lens, concept, reading, year and order filters.
- **Paper pages** are reading pages. A compact identity sits above three columns:
  - an outline of the reading, highlighting the section you are in;
  - the reading itself: author’s notes, author-curated text or an AI overview, each labelled, with an expandable *About this text*;
  - the research context: record and citation (copy as a reference or BibTeX), an abstract digest, concept links with quotes, citations both ways with expandable evidence, and related questions and readings.

  A paper without a reading says so and lays its context across the page. Reading settings cover text size, line length, spacing, the outline and focus mode (`F`). Settings persist, and Back/Forward return to the passage you were reading.
- **Notes** — Personal Notes grouped by Math, ML and Opt-research, with searchable text and standalone addresses at `/notes/<slug>`. A matched paper or concept also shows the reading. See the [owner content workflow](docs/content.md).
- **Concept pages** (`/concepts/<id>`) — each concept with its editorial description, linked papers by relationship, the concepts that share papers with it, related research questions and, once approved, its readings; otherwise an honest “no reading yet”.
- **Hub** — six research questions, each leading to concepts, key papers and the matching graph neighbourhood, plus the lenses and an editorial reading path.
- **Search** — press `/` or Ctrl/⌘-K anywhere.

## Screenshots

| | |
| --- | --- |
| ![Home: the central question, collection counts and research directions](docs/images/home.png) | ![Graph: a paper's citation neighbourhood on a year timeline, with a selected citation and its evidence](docs/images/graph.png) |
| ![A paper page without a published reading: record, abstract digest, concept links and citations](docs/images/paper.png) | ![The concept layer: papers grouped by their editorial relationship to a concept](docs/images/concepts.png) |
| ![The graph at 390 px as readable lists](docs/images/mobile.png) | ![The private workspace on a synthetic test vault](docs/images/workspace.png) |

## Private workspace

`npm run local` serves a read-only reader for an Obsidian vault on `127.0.0.1`, with ranked search, typed note neighbourhoods and a folder-level map. It is never part of the public build. See [docs/local.md](docs/local.md).

## Run it

Node.js 24; Chromium for browser tests.

```sh
git clone https://github.com/ali-hamedi/Opt-and-Gen.git
cd Opt-and-Gen
npm ci
npm test            # schema, publication attacks, renderer, graph, workspace
npm run build       # verify snapshots, type-check, build dist/ and verify it
npm run preview     # http://127.0.0.1:4173/Opt-and-Gen/ (base path: SITE_BASE, scripts/site-base.mjs)
npm run visual      # Chromium checks and screenshots (CHROMIUM_BIN, ATLAS_SCREENSHOTS)
npm run reproduce   # two builds, compared file by file
npm run verify      # all of the above
npm run release -- ../opt-and-gen-release   # clean one-commit release candidate (no push)
npm run local       # private workspace (ATLAS_VAULT, ATLAS_PORT)
npm run readings -- status      # vault matches and AI overview drafts awaiting review
npm run preview:private         # the site with unapproved readings, on this computer only
```

Run `node scripts/screens.mjs dist-fixtures review/screens` to capture an existing build at four widths in both themes. Prepare `dist-fixtures` separately with `node scripts/site.mjs --fixtures` to include the long reading and concept reading. The capture command reports overflow, page errors, and missing long-reading coverage. If ImageMagick's `montage` is installed, it also writes a contact sheet.

## Architecture

| Path | Role |
| --- | --- |
| `publication/catalogue.json` | Papers, citations, concepts, links, questions; validated against the closed schema in `src/data/schema.ts` |
| `publication/release.json` | SHA-256 approval of every file that may reach the repository or the build |
| `scripts/` | Snapshot verification (working tree, index, outgoing commits, artifact), isolated reproducible build, explicit approvals |
| `src/` | React views, timeline and overview layouts, path-aware lineage, search, the two-stage Markdown/KaTeX renderer |
| `local/` | Loopback server, vault indexer and workspace |
| `tests/` | Unit, adversarial Git, artifact, server and browser tests |

The public build never reads the vault. Publishing rules, the pre-push hook and the release procedure are in [docs/publication.md](docs/publication.md).

## Status and limitations

- 33 citation passages were located by script and 102 citations have no located passage; both are labelled in the interface. Five locators were checked against the PDF.
- Summaries are drawn from abstracts or a publication page. Personal Notes are part of the author's notebook, released by the owner in one batch on 2026-11-29 (exact source digests recorded in `publication/note-approvals.json`); how each was prepared, including any tool assistance, is not established, and none is peer reviewed. 60 AI paper overviews remain private and unpublished.
- Videos: a read-only media Worker (`workers/media/`) and registry (`publication/media.yml`) are in place, but no video is registered yet, so pages show none. Excalidraw drawings embedded in published notes are exported to static SVG.
- Concept groups follow the five lines of inquiry of the author's research plan (titles only).
- This repository starts from one clean commit made from the approved files; no earlier history is included.
- Accessibility is checked by automated browser assertions, not by an assistive-technology audit.

## Attribution and licence

Paper records come from each paper's arXiv or publisher page and OpenAlex. Summaries paraphrase the authors' abstracts or publication page and identify their source; concept links quote short passages from the papers for commentary, each with its source. Paper titles, abstracts and figures belong to their authors and publishers. The owner publishes this project without an outbound licence: no licence is granted for its code or writing (all rights reserved). Bundled third-party software and fonts keep their own licences, listed in `THIRD-PARTY-NOTICES.txt` in the built site and linked from its footer.
