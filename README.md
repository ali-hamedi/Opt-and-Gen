<p align="center"><img src="docs/images/logo.svg" width="64" height="64" alt=""></p>

<h1 align="center">Optimization &amp; Generalization</h1>

<p align="center"><em>An independent research notebook on mathematics, learning, and computation.</em><br>
<a href="https://ali-hamedi.github.io/Opt-and-Gen/">Site</a> · <a href="https://ali-hamedi.github.io/Opt-and-Gen/notes">Notes</a> · <a href="https://ali-hamedi.github.io/Opt-and-Gen/videos">Videos</a> · <a href="https://ali-hamedi.github.io/Opt-and-Gen/graph">Graph</a></p>

---

**Question.** How do overparameterized neural networks discover, represent, and execute efficient computations that generalize?

The notebook pairs a verified literature graph with the author's working notes, drawings and animations.

## Contents

| Layer | Size | Provenance |
| --- | --- | --- |
| Papers | 60 | arXiv or publisher record; 59 matched in OpenAlex |
| Citations | 140 | Citing papers' own reference lists; 38 with a located passage |
| Concepts · concept links | 35 · 117 | Editorial, each backed by a verbatim quote |
| Research questions | 6 | Entry points into concepts, papers and neighbourhoods |
| Personal Notes | 63 | Math 24 · ML 25 · Opt-research 14; digest-pinned snapshots |
| Drawings · animations | 32 · 30 | Excalidraw exported to SVG · video served read-only from R2 |

## Method

- **Two layers, never merged.** A *citation* states that paper A lists paper B; a *concept link* states that A bears on concept X, with the passage that justifies it. Co-occurrence is shown as association, never as a relation.
- **Provenance over coverage.** Unlocated citations, automatic locators and paraphrased summaries are labelled as such. The catalogue was compiled with AI assistance; summaries paraphrase each paper's abstract.
- **Exact publication.** Every file that reaches the repository or the build is pinned by SHA-256 in `publication/release.json`; notes are published from approved snapshots only.

## Reproduce

Requires Node.js 24 and Chromium.

```sh
npm ci
npm test          # unit, schema and adversarial publication tests
npm run build     # verify approvals, type-check, build and verify dist/
npm run verify    # tests, browser checks and a byte-for-byte reproducibility check
```

## Layout

| Path | Role |
| --- | --- |
| `publication/` | Catalogue, note snapshots, media registry, release manifest |
| `src/` | Site: graph layouts, lineage, reader, Markdown/KaTeX renderer |
| `scripts/` | Approval, snapshot verification, reproducible build, content gateway |
| `workers/media/` | Read-only, allow-listed video Worker (range requests, CORS) |
| `tests/` | Unit, adversarial, artifact and browser tests |

Further detail: [publication](docs/publication.md) · [content](docs/content.md) · [readings](docs/readings.md) · [implementation](docs/implementation.md).

## Limitations

102 of 140 citations carry no located passage; 33 passages were located automatically and 5 checked by hand. Personal Notes are working notes and are not peer reviewed. Accessibility is checked by automated assertions, not an assistive-technology audit.

## Citation

```bibtex
@misc{hamedi2026optgen,
  author       = {Ali Hamedi},
  title        = {Optimization \& Generalization: An Independent Research Notebook},
  year         = {2026},
  howpublished = {\url{https://ali-hamedi.github.io/Opt-and-Gen/}}
}
```

## Licence

All rights reserved; no licence is granted for the code or writing. Paper titles, abstracts and quoted passages belong to their authors and publishers. Bundled third-party software and fonts keep their own licences (`THIRD-PARTY-NOTICES.txt` in the built site).
