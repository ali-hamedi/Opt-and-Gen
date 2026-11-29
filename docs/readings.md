# Optimization & Generalization — Readings, review and publication

Every paper and concept page has a reading area. Each reading targets exactly one catalogue ID in either `paper` or `concept`. A concept reading opens at `/concepts/<id>?r=<reading-id>`. The public reader lists only approved readings.

| Kind | Label | Notice shown |
| --- | --- | --- |
| A | **Author’s notes** | Personal research notes and interpretations. May be incomplete or contain errors; consult the original publication. |
| B | **Author-curated · AI-assisted** | Prepared with AI assistance and reviewed or substantially edited by the notebook author. Original sources remain authoritative. |
| C | **AI overview** | AI-generated overview from cited sources. Not independently verified by the author. |
| D | **Reading unavailable** | No reading has been published for this paper or concept. |

The page states the kind once. An expandable **About this text** panel lists four separate properties. They are never merged into one badge:

| Property | Field | Values |
| --- | --- | --- |
| Authorship | `kind`, `authorship`, `generated`, `curation` | Who wrote it; the model and tool used and the date; for curated text, the digest of the generated draft and the owner's statement about the revision |
| Source inspection | `source.inspection` | Full paper, abstract only, publication page, bibliographic record, or not stated |
| Scientific review | `review.scientific` | Not independently reviewed, or reviewed by the author (with a date) |
| Publication | `publication.status` | Approved (with a date and the approver), or local preview |

The schema and its consistency rules are in `src/data/readings.ts`:

- An overview must say how it was generated and cannot name a human author.
- Curated text must record its draft digest, and that digest must differ from the published text.
- An approval needs a date and an approver.

## Where material lives

| State | Where | Reaches |
| --- | --- | --- |
| Locally viewable | The vault, read in place; matches are listed in `private/inventory.json` | The private preview only |
| Ready for owner review | A VERIFIED, non-stub match with no decision yet (`npm run readings -- status`) | The private preview only |
| Approved for publication | `publication/readings/<id>.md` (exact bytes) plus a record in `publication/readings.json`, both listed in `publication/release.json` | The public build |
| Published | An approved reading in a deployed build | The live site, after the owner merges and deploys |

`private/` is ignored by Git. The public build never reads the vault or `private/`: `scripts/readings-plugin.mjs` reads readings only from the staged, manifest-approved inputs, and it checks every body against the digest in its record. AI overview drafts (`private/overviews/`) also stay private until approved.

## Matching notes to papers

`npm run readings -- scan` reads the vault (read-only) and classifies each paper note as follows. The code is in `scripts/vault-match.mjs`.

- **VERIFIED** when one of these holds:
  - an identifier (arXiv id or URL) appears in the frontmatter;
  - the normalized title matches exactly and the first author matches;
  - the title is near-exact and most authors match;
  - the note has no title and its full author list matches.
- **AMBIGUOUS** when the evidence is partial. It needs `decide <candidate> confirm-match`.
- **UNMATCHED** otherwise. The nearest paper is recorded when it is close, together with the reason it was rejected.

Shared concepts, tags and wiki-links never count as evidence. An arXiv id that appears only in a note's body does not count either, because notes cite other papers. Notes with fewer than 40 words are marked as stubs and cannot be approved.

## Owner review

```sh
npm run readings -- scan                 # refresh the inventory (vault read-only)
npm run readings -- status               # every item and its state
npm run preview:private                  # http://127.0.0.1:5173/Opt-and-Gen/ — this computer only
npm run readings -- show lth-notes       # metadata, digest, embeds, private links
```

Open **Review** at `/Opt-and-Gen/review` in the private preview. It shows paper and concept candidates, match evidence, embeds and private links, rendered previews, and commands for the owner. It also shows overview drafts with their sources and word counts, and compares public reading coverage with the approval scenario. The Review route is available only in the private preview. Restart the server after scanning, changing a draft, or recording a decision.

The preview's Notes page also lists pending readings in a section marked "Awaiting your review". Paper and concept readings show a "Local preview · not approved" label. The source Markdown is the vault file itself, and `show` prints its path.

Run `npm run readings -- sheet` after scanning to generate `review/v5/owner-approval.md`. The local sheet groups paper notes, concept notes and AI overview drafts, with target, reading kind, word count, digest and the next owner action for each item. It includes open decisions for licensing, the final push and deploy, and retirement of the old repository. Regenerate it after a new scan or a decision. The displayed commands use `--digest` to check that the source still matches the reviewed bytes.

Decisions are appended to `private/decisions.json`, together with the date, the approver and the source digest:

| Decision | Command |
| --- | --- |
| Approve the original | `decide <candidate> approve-original [--inspection full-text] [--reviewed]` |
| Edit or replace | `decide <candidate> edit-replace --replacement FILE` |
| Approve as AI-assisted curation | `decide <candidate> approve-curated --replacement FILE --statement "what you changed and checked"` |
| Keep as AI overview | `decide <candidate> keep-overview` |
| Keep private | `decide <candidate> keep-private` |
| Reject the association | `decide <candidate> reject-association` |
| AI overview drafts | `overview <paper> approve`, `reject`, `replace --file F`, or `curate --statement …` (after editing the draft) |

A few rules hold for these decisions:

- **Curated approval needs a real revision.** `approve-curated` refuses a replacement identical to the source and a statement shorter than 40 characters. A checkbox is not evidence of a rewrite.
- **Edited overviews are curated.** `overview <paper> approve` refuses a draft that was edited after generation, and points to `curate` instead. When the generation digest is missing, approval prints and records “generation baseline unknown”. Publication uses generation details and consulted sources from the overview’s own metadata. Missing model, tool, generation date and method are recorded as “not stated”. A curated vault note records its own source digest and lists no consulted sources unless documented. Publishing an overview requires documented sources.
- **Rejection is permanent.** A rejected overview is never shown again unless a later `replace` decision exists.
- **Changed notes need a new review.** If the vault note changes after approval, `status` reports `changed-since-approval` and `publish` refuses.

Then publish and approve the bytes:

```sh
npm run readings -- publish lth-notes    # copies the approved bytes, updates publication/readings.json
npm run approve -- --input publication/readings/lth-notes.md publication/readings.json
npm run verify
```

`publish` never edits the release manifest and never pushes. Embedded images are not published with a note. A figure is shown only after it has been approved under `publication/assets/` and named in the record's `figures`. Until then the reader shows "Figure not included in this edition".

## AI overviews

The 60 drafts in `private/overviews/` were written on 2026-11-28 by `claude-sonnet-5-5`, running as a Claude Code subagent. Each was written from the paper's arXiv abstract only, or, for the Transformer Circuits note, from the opening of its publication page. The orchestrating model (`claude-opus-5-5`) spot-checked them against their sources. It edited two for clarity and recorded the edit in their metadata. They are 103–157 words long and are labelled *Abstract only · Not independently reviewed*. None is approved. To regenerate one, write a new draft, record its sources and generation details in its metadata with the new draft’s SHA-256 digest, then record `overview <paper> replace --file F`.

## Concept notes and coverage

The scanner also considers concept notes in academic folders, including Math and ML. A title (heading, frontmatter title or filename) or frontmatter alias must equal a catalogue title or an entry in `publication/concept-aliases.json` after normalization for a verified match. Multiple exact concepts or a partial title match with token similarity of at least 0.5 require confirmation. Manuscript filename prefixes and the reflections, reading-companions and experiments directories are excluded. Concept candidates use the same decision and publication commands as paper candidates.

Run `npm run readings -- coverage` after scanning. Use `--out DIR` to override the default `review/v5`. Keep the CSV local. It includes candidate counts (associated notes including stubs, plus unrejected overview drafts with metadata), matched note names, and release digest status. The Markdown report contains aggregate coverage for papers, concepts and their union. Each target counts once, with author taking precedence over curated, then overview. Public coverage requires matching release-input digests for the registry and body. The approval scenario includes eligible verified or owner-confirmed notes, intact staged readings, and approvable overview drafts. It respects decisions to keep notes private, retain an overview or reject an association.

Regenerate the synthetic fixture bodies and their registry together with `node tests/fixtures/generate.mjs`.
