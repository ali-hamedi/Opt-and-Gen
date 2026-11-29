# Publishing Personal Notes

The owner selects exact vault-relative Markdown paths in `publication/notes.txt`. The supported roots are `Math/`, `ML/`, `Opt-research/notes/` and `Opt-research/papers/`. List one file per line. Blank lines and comments starting with `#` are allowed.

## Daily workflow

1. In the authoring checkout, run `npm run content:inventory`. To save the local report, run `npm run content:inventory -- --json`. An alternative owner-supplied ledger can be inspected with `npm run content:inventory -- --ledger FILE`. The default is the uploaded CSV in publication.
2. Inspect the exact source, its permissions and embedded drawings. Add the path to `publication/notes.txt`. Record approval for its current bytes with, for example, `npm run content:approve -- 'Math/Gram matrix.md'`. Repeat this approval after editing the note or an embedded drawing. The approval pins each resolved drawing source and SVG digest in `publication/content-authorization.json`.
3. For the initial November 29 batch only, the orchestrator supplies the selected list and runs `npm run content:approve -- --batch`. The batch permission is consumed after a successful approval, including if all notes are later withdrawn. The whole operation fails if any listed path is missing or ineligible. Completed and unlisted substantive notes qualify. A batch release records the owner's selection of those versions. Preparation and tool use are recorded as “not established.”
4. Run the following from the authoring checkout.

```sh
npm run content:sync -- --dry-run
npm run content:sync
npm run content:check
npm run content:check -- --public-only
npm run verify
```

Remove a note by deleting its line and running the same sync and checks. This withdraws its snapshot, drawings, approval, media association and current site references. The vault original and prior Git history persist.

## Drawings and video

Use an explicit embed such as `![[Diagram.excalidraw]]`. Sync resolves a scoped exact path, a sibling, or a unique scoped filename. Inspect the resulting SVG diff as part of each release. Unresolved drawings are reported and omitted. Register videos by note ID in `publication/media.yml` using a top-level HTTPS origin and a video record with key, URL and MIME type. Optional captions and poster URLs use the same origin. No media service configuration is required for an empty registry.

## Commit the publication

All daily content changes, including release digests, live under `publication/`. In the authorized clean public checkout, transfer those reviewed changes together and run the public-only check and build. Inspect additions, removals and staged bytes before committing.

```sh
git add -- publication/
git diff --cached --stat
git diff --cached
git status --short
git commit -m "Update published research notes"
```

Push only under the owner's release authorization. CI and Pages validate the committed list and snapshots without opening a vault.
