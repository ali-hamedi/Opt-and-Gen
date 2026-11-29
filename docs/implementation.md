# Optimization & Generalization — Implementation record

V5 adopts the current notebook identity on the public site and in the local workspace. The primary navigation and legacy redirects are unchanged.

Notes with up to 150 pending formulas finish typesetting before their first paint. Longer notes typeset the first 60 formulas before paint and hydrate the rest in batches, prioritizing formulas near the viewport. The reader browser suite checks accessible names, tabindex, keyboard focus outlines, and text contrast in both themes.

## Historical record — NeuroFold V4.5 (reading experience)

Branch `neurofold-reading-ux`, from `neurofold-v4` at `d951fef`. Nothing has been pushed, merged or deployed, and no reading has been approved: every author note and AI overview waits for the owner (see [readings.md](readings.md)).

## What changed

- **Paper pages are reading pages.** The identity block is compact: kicker, title, authors and one row of actions. Below it are three columns: an outline with scroll-spy, the reading, and a context column. The context column holds the record and citation (reference or BibTeX, with copy feedback), an abstract digest, concept links with their quotes, and citations both ways whose evidence expands in place, followed by research questions and related readings.
  - Several readings of one paper are tabs, each with its own address (`?r=`).
  - A short reading drops the outline.
  - A paper without a reading lays its context across the page.
- **Four reading kinds**, labelled once, each with its notice. The four properties (authorship, source inspection, scientific review, publication) sit behind *About this text*. AI overviews sit on a soft surface, and author notes sit on the page itself.
- **Reader settings** (size, line length, spacing, outline, focus mode with `F`/Esc) persist in `localStorage`.
- **Back and Forward return to the passage being read.** The position is saved per history entry as a heading anchor plus an offset, and is restored once the reading exists. Paper pages opened from the Graph, Hub or Notes show "← Back to …" even when no reading is available.
- **Notes** is the library of approved readings. The Mathematics collection uses concept targets in Conceptual foundations. Machine learning covers the other concept targets and paper targets. Paper readings and Concept readings can also be browsed by target type. The list supports kind, lens, concept and text filters and a compact view. The private preview shows pending items in a dashed section.
- **Papers** shows compact bibliography rows with arXiv IDs where available. Search accepts bare IDs or IDs prefixed with `arXiv:`. The reading filter includes papers with no reading. Global search indexes readings.
- **Hub** groups concepts, key papers, and available approved readings under six research questions, each linked to a graph neighbourhood.
- **Narrower screens:**
  - Below 1181 px the outline moves into a contents drawer opened from a floating toolbar.
  - Below 901 px the context follows the reading.
  - At 390 px nothing overflows horizontally.

## Markdown engine

These features were added to the existing marked + KaTeX + DOMPurify pipeline, keeping the two-stage sanitization:

- Obsidian callouts (foldable with `-`/`+`), block references (`^id`, `[[#^id]]`, `[[Note#^id]]`), same-note heading links, path-style wiki-links, `==highlights==`, scrollable table wrappers, and a placeholder for figures that are not approved.
- A safe HTML subset. `span`, `u`, `b`, `i`, `p`, `div`, `pre`, `br` and a few more are rebuilt from a fixed table. Their only attribute is a class derived from `color` (mapped to five palette tints readable in both themes), `text-align`, `font-weight` or `font-style`. Every other tag is shown as text, as before.
- Display maths inside quotes and callouts.
- Footnote definitions are hoisted to the end of the note. A final flush `POST::` block used to swallow them.

**Performance.** A note is prepared once per session: parsed, prose sanitized, formulas left pending. The prepared note keeps its DOM tree, which is re-attached on return. Formulas are typeset in 40 ms tasks, those near the viewport first. Each reading body is its own lazily loaded chunk. The containment rule (`content-visibility: auto`) now targets the note's blocks; a wrapper element had silently disabled it during development.

Measured with synthetic notes in the workspace reader (Chromium, same machine, median of three runs; harness kept in the ignored `review/reading-ux/perf/`):

| Measure | V4 `d951fef` | V4.5 |
| --- | --- | --- |
| 286 KB note, 1,200 formulas: first content | 1,806 ms | 432 ms |
| — fully typeset | 1,810 ms | 1,499 ms |
| — longest main-thread task | 1,701 ms | 320 ms |
| 71 KB note: first / all / longest task | 448 / 451 / 423 ms | 264 / 436 / 164 ms |
| 7 KB note: first / all / longest task | 214 / 236 / 152 ms | 288 / 324 / 134 ms |
| Back to the 286 KB note | 189 ms (140 ms task) | 84 ms (no long task) |
| Search keystroke with a note open (median) | 17 ms | 17 ms |

Small notes show their first formula about 70 ms later than before, because typesetting now yields to the browser; this is a known regression.

Remaining limits:

- Embedded notes are linked, not transcluded.
- Footnote references written inside a marker block do not link to their definitions.
- Images need owner approval under `publication/assets/`.

## Verification

See the final report and `review/reading-ux/` (ignored) for logs, screenshots and benchmark output.

---

# Historical record — NeuroFold V4

Branch `neurofold-v4`, from `research-atlas-v3-refinement` at `cb091ca`. Nothing has been pushed, merged or deployed.

Screenshots (refreshed from the V5 build; the earlier-branded images were replaced): [Home](images/home.png), [citation graph](images/graph.png), [concept graph](images/concepts.png), [mobile citation](images/mobile.png), [paper page](images/paper.png), and [local workspace with a synthetic vault](images/workspace.png).

## What changed

- **Identity and information architecture.** NeuroFold; five destinations (Home, Graph, Papers, Notes, Hub); global search (`/`, Ctrl/⌘-K); `/atlas` and `/library` redirect to their V4 pages. The coral, teal and ochre palette keeps text at 4.5:1 or better in both themes (asserted in the browser suite).
- **Corpus.** 60 papers. Candidates came from the author's manuscript bibliography (95 entries, reference list only; no manuscript prose was used) plus the brief's seeds. Each accepted paper's title, authors and abstract were read from its arXiv abstract page (one publisher page), and the record was matched in OpenAlex. A title-only OpenAlex match was not trusted: it had returned a different paper for Yang & Hu (Tensor Programs VI instead of IV), which the first-author cross-check caught. Summaries paraphrase each abstract. An audit removed details that had come from memory rather than the abstract (venues of experiments, model families).
- **Citations (Layer 1).** 140 edges, derived from the citing paper's own reference list: the cited title must appear in it. In-text passages were located automatically only when unambiguous. Mentions with the same surname and year, or a suffixed year ("2020b"), were left unlocated rather than guessed; one such case (Maene et al. citing "Evci et al. (2020b)") pointed at a different paper. The V3 Renda locator is now checked: §1, paragraph beginning "Work on the lottery ticket hypothesis introduces a new retraining technique".
- **Concepts (Layer 2).** 35 concepts in five groups, 118 paper→concept links (117 since the V5 correction removed one unsupported link) and 5 paper→paper editorial relations. Each carries a verbatim quote that the catalogue build rejects unless it is a substring of the stated source; two quotes failed on first build and were corrected to the arXiv wording.
- **Graph.** An overview map (lens × year; edges appear on hover or focus; labels placed without overlap). The focused V3 timeline shows only citations stepping outward from the selected paper, with the rest on request. Each citation gets a numbered track beneath its citing paper and enters the cited paper through the gutter beside its year column. Combined-view concept links use the same gutters to reach a separate lane beneath the timeline. The concept graph and the combined mode draw editorial links dashed.
- **Reader performance.** Render cache keyed by content digest, a KaTeX output cache, one batched sanitization pass for all formulas (same allowlist), and CSS containment. See the table below.

## Root causes found

- Keystroke latency: `<Reading>` re-parsed the note on every parent render, because the workspace passed a new context object each time.
- Revisit and open cost: layout and paint of every off-screen formula; fixed with `content-visibility: auto`.
- Catalogue build: a rebuild once read the "V3" relations from the file it had just overwritten, relabelling 102 reference-list citations as located. The build now reads V3 data from `cb091ca`, and a unit test asserts that each evidence label matches its locator.

## Measurements (synthetic notes, Chromium)

| Measure | V3 `cb091ca` | V4 |
| --- | --- | --- |
| Search keystroke, 286 KB note open (median) | 2,469 ms | 15 ms |
| Open 286 KB note (~1,600 formulas) | 5,951 ms | 2,233 ms |
| Open 71 KB note | 3,387 ms | 880 ms |
| Return to the 286 KB note via Back | 4,538 ms | 2,233 ms |

The remaining cold-open cost is DOMPurify over KaTeX output (about 1.1 s for 1,600 formulas), kept for safety.

## Catalogue production

`publication/catalogue.json` is the reviewed artifact. It was produced by local scripts kept in the ignored `review/neurofold-v4/` folder: parse the bibliography, look up OpenAlex, read the arXiv pages, extract citations from local PDF text, assemble and verify quotes. Downloaded PDFs stay there and are never committed. The review package in the same folder holds the verification ledger, coverage report, graph statistics, unpublished candidates, performance data, outstanding decisions, screenshots and contact sheets.

---

# Earlier record — V3 refinement

Branch `research-atlas-v3-refinement`, created from `research-atlas-v2` at `fe3562a`. The original baseline is `97d34f0` (`main`), and the preservation archive of that baseline sits outside the repository, untouched. Nothing has been pushed, merged or deployed.

| Commit | Milestone |
| --- | --- |
| `d846b43` | Snapshot-coherent publication checks, strict schema, reproducible builds |
| `cdb5664` | Correct mathematics rendering; one marker grammar |
| `41addca` | Public atlas rebuilt around documented, path-aware citations |
| `666accc` | Private workspace with a typed knowledge graph; outcome-based tests |
| `efcb972` | Documentation, reproducibility tooling, refreshed showcase |

## Findings and root causes

**Publication checks mixed sources (P0).** `check-tree.mjs` took its file list from the Git index but read bytes and the manifest from disk, and it silently skipped index paths missing from disk. A clean working tree could therefore hide staged private bytes or an index-only file. Each view is now read from a single source (`scripts/snapshot.mjs`), and `verifySnapshot` judges it only against the manifest inside it. The default run covers the working tree, the index, HEAD and every commit not on a remote; `--pre-push` checks exactly the commits being pushed. The V2 checker was run against the reviewer's exploit and accepted it (exit 0); the new checker rejects it. Six disposable-repository scenarios in `tests/snapshot.test.mjs` cover the attack classes.

**Radicals disappeared (P1).** DOMPurify's HTML profile removed KaTeX's SVG, and with it MathML. Rendering now has two stages:

- Untrusted Markdown is sanitized with formula placeholders still in place.
- Each formula's KaTeX output (`trust: false`) then goes through an exact allowlist built from the elements, attributes and style properties KaTeX actually emits.

A second bug appeared during this work: setting `ALLOWED_URI_REGEXP` to `/^$/` made DOMPurify drop every non-URI attribute, including `d`, `width` and `viewBox`. The radical element existed but was invisible, so the browser test now asserts path geometry (`getBBox`) and `viewBox`, not just that the element is present.

**Non-deterministic builds (P2).** The JavaScript differed only in content-hashed chunk names, and those names refer to each other. Holding the stage path fixed made consecutive builds identical, which isolated the cause: the random `mkdtemp` staging directory entered Rolldown's hashes through module paths. The stage is now `<root>/.atlas-stage`, which is gitignored. Builds are byte-identical across runs and across checkout locations (73 files, 0 differences). `npm run reproduce` and CI check this.

**Marker grammar (P2).** The indexer accepted `-`, `*` and `>` prefixes, while the renderer accepted `+` and `1.` but not `1)`. Neither handled tilde fences or `%%` comments consistently. Both now import `src/lib/markers.ts`, and a test checks that they find identical marker sets.

**Evidence locators (P2).** Locators were checked against primary-source PDFs:

- LMC → LTH: the formal citation is in §1 (first paragraph and the paragraph "The lottery ticket hypothesis"), not the abstract. Corrected.
- Entezari → LMC and Entezari → LTH: §1, paragraph "The relationship between LMC and pruning". Confirmed.
- Li → Zhang: §3, paragraph "Are convnets always better on MNIST?". Confirmed.
- Renda → LTH: the source was unreachable from this environment (no shell network, and the fetch proxy refused arXiv, OpenReview and mirrors). Its original wording is kept and the interface labels it *not yet checked*.

A new optional `checked` field records how each locator was verified.

**Other.** Shareable graph URLs had `~` encoded as `%7E`. React Router re-encodes strings passed to `setSearchParams`, so the graph now navigates with the exact string. react-router 7 exposes only its development build through `exports`; this is upstream packaging and has been left as is.

## Design decisions

- **Timeline layout.** Year columns, oldest on the left, so every arrow points back in time. Empty years are elided and marked. Papers with no recorded citation are listed beneath the diagram instead of being placed among the linked ones, so position never implies a link.
- **Citation numbers.** C1–C5 are shared by the diagram, the evidence pane, the register and URLs. Evidence opens directly beneath the diagram.
- **Smaller screens.** Below 1080 px the diagram gives way to a vertical explorer rather than being shrunk.
- **Lineage.** Direct citations are listed first. Indirect chains name every step and carry a caveat. The drag-to-move feature was removed.
- **Private graph.** A whole-vault drawing would be a hairball (the vault has hubs of high degree). The workspace offers a folder-level collection map and per-note neighbourhoods instead, with links typed by the context they were written in.
- **Synthetic fixture.** The test vault is a JavaScript module, so realistic file names containing spaces never become tracked paths.

## Verification (fresh clone of `efcb972`, offline `npm ci`)

| Command | Result |
| --- | --- |
| `node scripts/check-tree.mjs --worktree --index --commit HEAD` | working tree, index and commit verified |
| `node scripts/check-tree.mjs` (original checkout) | all 7 outgoing commits verified |
| `npm test` | 35/35 (snapshot attacks, schema, renderer and marker parity, lineage and layout, index, search, server security, synthetic-canary artifact) |
| `ATLAS_VAULT=/nonexistent` build, then `--artifact dist` | built and verified without a vault |
| `node scripts/reproduce.mjs` | 73 files, 0 differ; same `index.html` hash as the original checkout |
| `node tests/visual.mjs` | 18/18 Chromium checks; screenshots at 1440, 768 and 390 px in both themes |
| `git diff --check main...HEAD` | clean |
| Private-text scan (local only, counts only) | 0 of 5,632 long vault prose lines and 0 of 111 multi-word note titles found in tracked files or the build |

The server test confirmed that the workspace did not answer on the machine's LAN address. Contrast was checked for ink, muted, accent and lens colours at 4.5:1 or better in both themes. Keyboard paths, focus visibility, reduced motion and accessible names were checked by assertion. No assistive-technology audit was performed.

**Vault integrity.** This work only read the private notes and wrote nothing to them.

## Remaining work

1. Check the Renda et al. locator against the paper and add `checked`, or correct it.
2. History: the public repository starts from one clean commit (see [publication](publication.md#clean-release-candidate)); earlier working history is not part of it.
3. Optional: a public reading for a paper (none exists), which needs a reviewed public text.
4. Optional: a screen-reader pass (VoiceOver or NVDA) over the graph and the register.
5. Optional: show the diagram on tablets in landscape by adding a compact node style for 900–1080 px.

## Continue

```sh
npm ci
npm run verify
npm run local          # private workspace against the real vault (local only)
```

Review artefacts that are not committed live in `review/` (gitignored): `review/before/` holds V2 captures, `review/after/` holds V3 captures (public pages and the synthetic vault only), and `review/before-after.png` puts them side by side.
