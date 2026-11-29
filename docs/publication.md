# Optimization & Generalization — Publication and release

`publication/release.json` is the review boundary. A file can appear in the repository or the built site only if the manifest lists it with the SHA-256 of the bytes that were reviewed. A new vault file is private by default. A reading status, research marker, existing snapshot or wiki-link grants no public permission.

## What the checker verifies

`npm run check` (`node scripts/check-tree.mjs`) verifies several **snapshots**. Each snapshot supplies its own manifest, file list, file modes and bytes, and nothing is mixed between them:

| Snapshot | Source of truth | Why it matters |
| --- | --- | --- |
| Working tree | Files on disk (tracked plus untracked, non-ignored) | What you are reviewing |
| Index | `git ls-files --stage` blobs | What the next commit will contain, even if the disk differs |
| HEAD and outgoing commits | `git ls-tree -r` of each commit not on any remote | What a push discloses, including intermediate commits |
| Artifact (`--artifact dist`) | The build directory | What Pages will serve |

Within a snapshot it rejects:

- paths missing from the manifest and approved paths that are missing;
- changed digests;
- symlinks, executables, submodules and other non-regular files;
- unsafe paths (`..`, absolute paths, `.git`, unusual characters);
- binaries other than approved PNG, JPEG or PDF attachments and PNG documentation images;
- a malformed manifest;
- a catalogue that fails the closed schema: unknown keys at any level, invalid IDs, non-canonical or non-HTTPS URLs, dangling references, duplicates or citation cycles.

Options:

```sh
node scripts/check-tree.mjs                  # working tree, index, HEAD, outgoing commits
node scripts/check-tree.mjs --index          # only the staged snapshot
node scripts/check-tree.mjs --commit REV     # one commit tree
node scripts/check-tree.mjs --outgoing BASE  # every commit in BASE..HEAD
node scripts/check-tree.mjs --artifact dist  # a built site
```

`tests/snapshot.test.mjs` reproduces each attack in a disposable repository: staged bytes that differ from a clean working tree, an index-only file, a manifest with invalid approvals, executable and binary content, a private intermediate commit behind a clean tip, and symlinked files and directories.

### Pre-push hook (recommended)

The hook verifies exactly the commits being pushed. Install it once, locally:

```sh
printf '#!/bin/sh\nexec node scripts/check-tree.mjs --pre-push\n' > .git/hooks/pre-push
chmod +x .git/hooks/pre-push
```

CI runs after a push and cannot prevent disclosure; the hook can. A candidate built by `npm run release` already has this hook installed (run `npm ci` in the candidate before pushing, so the hook can run).

## What the catalogue may contain

Papers (with `summary`, `arxiv`, `provenance`), citations (`evidence`: `in-text` or `reference-list`; optional verbatim `quote` of the citing sentence), concepts and their `sections`, concept `links` and paper→paper `editorial` relations (each with a verbatim `quote`, `locator` and `url`), research `questions` and reading `paths`. Every object is closed: unknown fields are rejected. A citation means only that the citing paper's reference list contains the cited paper. An editorial relation must quote the passage it rests on. Private hypotheses and unverified connections do not belong in the catalogue.

## Add or change an entry

1. Work on a branch. Verify title, authors, venue, year and a canonical HTTPS URL against the original source. Add one object to `publication/catalogue.json` with a stable `id` and one or more lens IDs, primary lens first.
2. For a citation, set `source` to the citing paper and `target` to the cited paper, with `type: "cites"`. Also give:
   - `description`: a factual paraphrase of how the citation is used;
   - `attribution`;
   - `locator`: section and paragraph;
   - `url`: an accessible primary source.

   Add `checked` only after you have read the passage yourself, and say how and when you checked it. Do not record conjectural relationships here; keep them in the vault.
3. Optional paper fields are `description`, `roles`, `attachments` and `note: { body, attribution, figures }`. A private reading needs a separately written public version. Every sentence, title, filename and citation in the catalogue is public, even if no component displays it.
4. Put approved PNG, JPEG or PDF bytes in `publication/assets/` with a lowercase hyphenated name. Review rights, embedded metadata and captions first.
5. Read the exact diff, then record approvals for explicit paths:

   ```sh
   npm run approve -- publication/catalogue.json
   npm run approve -- --input src/new-file.ts            # a new build input
   npm run approve -- --repository docs/new-page.md      # a new repository file
   npm run approve -- --asset publication/assets/fig.png
   npm run approve -- --remove docs/old.md
   ```

   A digest records the bytes you reviewed. It does not grant permission by itself.

## Verify

```sh
git status --short --branch
git diff --check main...HEAD
npm ci
npm run verify      # tests, build, artifact check, browser checks, reproducibility
```

The build runs without a vault and copies only manifest inputs into `.atlas-stage/`. The artifact check allows only the HTML shell, hashed bundles and fonts, and approved figures. It also rejects files that mention a local path or the workspace API. Scientific accuracy, licensing and publication approval still need human review.

## Third-party notices

The artifact ships `THIRD-PARTY-NOTICES.txt` beside `index.html`: every npm package whose code, styles or fonts are in the bundle (found from the bundle's own module and asset origins), with its version, declared licence and the licence text it ships (`scripts/notices.mjs`). The build fails if a bundled package declares no licence, and the artifact check fails without the file or if it omits React. The site footer links to it.

## Base path

The site is served under one path, `SITE_BASE` (default `/Opt-and-Gen/`, in `scripts/site-base.mjs`). GitHub Pages serves a project site at `https://<owner>.github.io/<repository>/` with the repository's exact case, so the default matches `ali-hamedi/Opt-and-Gen` and the Pages workflow passes `/${{ github.event.repository.name }}/`. The build, `npm run preview`, the browser suites' servers and the artifact check all read the same setting; the artifact check rejects a shell whose script or stylesheet URLs lie outside it. Use `SITE_BASE=/` for a user site or a custom domain.

## Clean release candidate

The public repository never inherits this repository's history. `npm run release -- DIR` (scripts/clean-release.mjs) writes a new directory outside this checkout containing only the files approved in `publication/release.json`, read from one commit (HEAD, or `--from REV`), and records them as the single commit of a fresh repository on `main` with no remote. The released bytes never come from the working tree. The privacy scan, by contrast, compares them with local evidence: `private/` and the vault notes in the private inventory. Build the candidate in the authoring checkout, where that evidence exists; a clean clone has none of it and would scan against nothing private. Verify the candidate afterwards from a clean clone.

It refuses, leaving nothing behind, when the commit fails the publication check, a path is one that is never released (`private/`, `review/`, build output, `.env`), or any file contains a local absolute path, this checkout's or the vault's location, the local user name or Git e-mail, or private material: the exact bytes of anything in `private/`, a line of 60 or more characters from a private draft or audit, or from a vault note in the private inventory. The scan permits approved legacy readings and each listed Personal Note’s own digest-approved snapshot. The gateway metadata may identify its selected vault-relative paths. Add `--canary TEXT` to search for further strings.

The commit's author is `RELEASE_AUTHOR="Name <email>"`; without it a neutral placeholder is used and reported. Its date is the source commit's date, so the same source and author always give the same commit SHA. The script prints that SHA and an inventory of every file with its size and SHA-256.

## Release (owner only)

1. Build the candidate with your identity and verify it from a fresh clone:

   ```sh
   RELEASE=$(realpath ..)/opt-and-gen-release
   RELEASE_AUTHOR="Your Name <you@example.org>" npm run release -- "$RELEASE"
   git -C "$RELEASE" remote -v          # empty: the candidate has no remote
   git clone "$RELEASE" /tmp/opt-and-gen-check && cd /tmp/opt-and-gen-check
   npm ci && npm run verify             # (this clone's origin is the local candidate)
   ```

2. In the GitHub repository settings, set Pages → Source to **GitHub Actions**.
3. Push the candidate's `main` to the empty repository. `ci.yml` verifies every push and pull request; `deploy.yml` builds `main` under `/<repository>/` and deploys it (only its deploy job holds `pages: write` and `id-token: write`):

   ```sh
   cd "$RELEASE" && npm ci             # lets the installed pre-push hook run
   git remote add origin https://github.com/ali-hamedi/Opt-and-Gen.git
   git push -u origin main
   gh run list --workflow deploy.yml --limit 3
   gh run watch RUN_ID
   ```

4. On the live host, check `/Opt-and-Gen/`, `/Opt-and-Gen/papers/lth`, a refreshed deep link (it renders through the 404 fallback) and a shared graph URL such as `/Opt-and-Gen/graph?p=lmc&r=lmc~lth`.

A new deployment replaces the current artifact only. The earlier public repository, its Pages site, forks and caches still hold older content; retiring them is a separate decision for the owner.

## Notebook releases

Run `npm run content:check -- --public-only` before building from a clone. The authoring checkout also runs the local digest check. Daily note updates and their release approvals are staged together with `git add -- publication/`. See the [exact content commands and commit procedure](content.md).
