# Optimization & Generalization — Local workspace

Run `npm ci` once. After that the workspace works offline.

```sh
npm run local
# a different vault or port
ATLAS_VAULT="/path/to/vault" ATLAS_PORT=4201 npm run local
```

Open the printed `http://127.0.0.1:…` address. The default vault is `~/Obsidian Vault` and the default port is 4199. Stop the server with Ctrl-C. Restart it to pick up edits made in Obsidian, because the index is built at startup.

## What it offers

- **Search** ranks matches in titles, then aliases, tags and paths, then bodies; every term must match, and accents are ignored. Results show the folder, link counts, marker glyphs and a snippet. Folder and research-marker filters combine with the query.
- **Collection map.** With no note selected, folders are drawn as points around a circle, and a curve joins two folders when notes in them link to each other (thicker for more links). Select a folder to list its notes. A table gives the same counts as text.
- **Neighbourhood.** For a selected note: backlinks on the left, outgoing links on the right, links in both directions beneath the note, and unresolved names as dashed entries. Each link is typed by where it was written:

  | Kind | Written as |
  | --- | --- |
  | Reference | ordinary prose |
  | Embedded | `![[Note]]` |
  | Open question, hypothesis, deduction, connection, observation, attack, before or after reading | inside that research marker's block or line |

  Filter by kind; each column shows ten entries until expanded, so hubs stay readable. A link records navigation; its kind is the context of the sentence, not a claim about the papers involved.
- **Reader.** The public renderer with KaTeX (including MathML), footnotes, aliases, relative paths, wiki-links, embedded-note links, marker blocks and inline markers. Obsidian `%% comments %%` are hidden.
- URLs record the note, query and filters, so Back and Forward work.

## Research markers

A marker is `KIND::` at the start of a line's content, where the kind is `PRE`, `POST`, `O`, `D`, `H`, `Q`, `A` or `C`. It may follow indentation, `>` quotes, one list bullet (`-`, `*`, `+`, `1.`, `1)`) and a task box. A bare `KIND::` line owns the text written flush beneath it, up to the next heading, rule or marker. Otherwise a marker owns its deeper-indented lines. Markers inside code fences (backticks or tildes), inline code and `%%` comments are ignored. The indexer and the renderer share this grammar (`src/lib/markers.ts`), and `tests/markdown.test.mjs` checks that they agree.

## Safety

- The server binds to `127.0.0.1` only. It refuses requests whose Host is not that address (which defeats DNS rebinding), cross-site Origins and `Sec-Fetch-Site` values, and every method except GET. Responses are `no-store` and carry a restrictive Content-Security-Policy (`default-src 'none'`, `connect-src 'self'`, no images). The workspace makes no external requests.
- The vault is opened read-only. Dot-folders and symlinks are skipped, and the vault root must not itself be a symlink. Notes are served by opaque identifiers, never by path, and no attachment or file-serving endpoint exists.
- Other processes running as the same user can reach the port while the server runs. Stop it before sharing the account.
- The workspace is not part of the public build. The artifact check rejects any built file that mentions its API.
- Tests use the synthetic vault in `tests/fixture-vault.mjs`. Never commit screenshots of real notes.
