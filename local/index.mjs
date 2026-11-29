// Read-only, in-memory index of an Obsidian vault. Nothing here writes to the
// vault or leaves the process; the local server exposes it on loopback only.
import path from "node:path";
import { openScope } from "../scripts/vault-scope.mjs";
import { parse } from "yaml";
import { createHash } from "node:crypto";
import { maskNonProse, parseMarkerLine, scanMarkers } from "../src/lib/markers.ts";

function key(value) {
  return value.normalize("NFC").replace(/\.md$/i, "").toLowerCase();
}

const WIKILINK = /(!?)\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g;
const indentOf = (line) => line.match(/^[\t ]*/)[0].replace(/\t/g, "    ").length;

/**
 * Every wiki-link occurrence with the context it was written in: `link` for
 * ordinary prose, `embed` for `![[…]]`, or the research marker (Q, H, D, …)
 * whose block or line contains it. The block rules mirror the renderer: a
 * marker owns deeper-indented lines, and a bare `KIND::` line owns the text
 * written flush beneath it up to the next heading, rule or marker.
 */
export function linkOccurrences(body) {
  const lines = maskNonProse(body).split("\n");
  const found = [];
  let block = null; // { kind, indent, flush }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const marker = parseMarkerLine(line);
    if (block) {
      const ends = block.flush
        ? /^\s*(---+|\*\*\*+|#{1,6}\s)/.test(line) || (marker && marker.block)
        : line.trim() && (indentOf(line) <= block.indent || (marker && marker.block));
      if (ends) block = null;
    }
    let context = block?.kind ?? null;
    if (marker && marker.block) {
      const next = lines.slice(i + 1).find((l) => l.trim()) ?? "";
      block = {
        kind: marker.kind,
        indent: indentOf(line),
        flush: !marker.rest.trim() && Boolean(next) && indentOf(next) <= indentOf(line),
      };
      context = marker.kind;
    } else if (marker) context = marker.kind; // inline: this line only
    for (const m of line.matchAll(WIKILINK))
      found.push({ target: m[2].trim(), kind: m[1] ? "embed" : (context ?? "link") });
  }
  return found;
}

/**
 * Index the notes the owner allows to be read: only the allowlisted folders
 * (scripts/vault-scope.mjs) are listed or opened. A link to anything else is
 * unresolved and is shown as "Private or unavailable", never by its name.
 */
export async function indexVault(root, roots) {
  const scope = await openScope(root, roots);
  const notes = [];
  for (const relative of await scope.files(".md")) {
    {
      const raw = (await scope.read(relative)).toString("utf8");
      const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
      let meta = {},
        warning = "";
      try {
        meta = front ? (parse(front[1], { maxAliasCount: 20 }) ?? {}) : {};
      } catch {
        warning = "Unreadable frontmatter";
      }
      const values = (x) => (Array.isArray(x) ? x : [x]).filter((v) => typeof v === "string");
      const body = raw.slice(front?.[0].length ?? 0);
      const parts = relative.split("/");
      const occurrences = linkOccurrences(body);
      notes.push({
        id: createHash("sha256").update(relative).digest("hex"),
        path: relative,
        title: path.posix.basename(relative, ".md"),
        collection: parts.length > 1 ? parts[0] : "",
        shelf: parts.length > 2 ? parts.slice(0, 2).join("/") : parts.length > 1 ? parts[0] : "",
        raw,
        body,
        warning,
        tags: values(meta.tags).map((t) => t.replace(/^#/, "")),
        aliases: values(meta.aliases),
        markers: scanMarkers(body),
        occurrences,
        targets: [...new Set(occurrences.filter((o) => o.kind !== "embed").map((o) => o.target))],
        links: {},
        missing: [],
        backlinks: [],
        out: [],
      });
    }
  }
  notes.sort((a, b) => a.path.localeCompare(b.path));
  const names = new Map();
  for (const n of notes)
    for (const name of new Set([n.path, n.title, ...n.aliases].map(key))) {
      const entries = names.get(name) ?? [];
      entries.push(n);
      names.set(name, entries);
    }
  const resolve = (from, target) => {
    const relative = path.posix.join(path.posix.dirname(from.path), target);
    const matches = names.get(key(relative)) ?? names.get(key(target));
    return matches?.length === 1 ? matches[0] : null;
  };
  for (const n of notes) {
    n.links = Object.create(null);
    const kinds = new Map();
    const unresolved = new Set(); // target names stay server-side

    for (const o of n.occurrences) {
      const hit = resolve(n, o.target);
      if (!hit) {
        // An embed usually names an attachment, which is not a note.
        if (o.kind !== "embed" && !unresolved.has(o.target)) {
          unresolved.add(o.target);
          n.missing.push("unresolved-" + unresolved.size);
        }
        continue;
      }
      n.links[o.target] = hit.id;
      if (hit.id === n.id) continue;
      if (!kinds.has(hit.id)) kinds.set(hit.id, new Set());
      kinds.get(hit.id).add(o.kind);
      if (!hit.backlinks.includes(n.id)) hit.backlinks.push(n.id);
    }
    n.out = [...kinds].map(([id, k]) => ({ id, kinds: [...k].sort() }));
  }
  return notes;
}

const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Ranked full-text search. Every term must occur in the note's title, alias,
 * tag, path or body; title and alias matches rank above body matches.
 */
export function search(notes, query, limit = 200) {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return notes.map((n) => ({ note: n, score: 0, snippet: "" }));
  const results = [];
  for (const n of notes) {
    const fields = {
      title: fold(n.title),
      alias: fold(n.aliases.join(" ")),
      tag: fold(n.tags.join(" ")),
      path: fold(n.path),
      body: fold(n.body),
    };
    let score = 0;
    let ok = true;
    for (const t of terms) {
      const s =
        (fields.title === t ? 60 : 0) +
        (fields.title.includes(t) ? 20 : 0) +
        (fields.alias.includes(t) ? 12 : 0) +
        (fields.tag.includes(t) ? 8 : 0) +
        (fields.path.includes(t) ? 4 : 0) +
        (fields.body.includes(t) ? 1 : 0);
      if (!s) {
        ok = false;
        break;
      }
      score += s;
    }
    if (fields.title === terms.join(" ")) score += 100;
    if (!ok) continue;
    const line = n.body.split("\n").find((l) => terms.some((t) => fold(l).includes(t))) ?? "";
    results.push({ note: n, score, snippet: line.replace(/[#>*_`[\]]/g, "").trim().slice(0, 180) });
  }
  return results.sort((a, b) => b.score - a.score || a.note.path.localeCompare(b.note.path)).slice(0, limit);
}

/** Metadata-only graph: no note bodies. */
export function graph(notes) {
  return {
    nodes: notes.map((n) => ({
      id: n.id,
      path: n.path,
      title: n.title,
      collection: n.collection,
      shelf: n.shelf,
      tags: n.tags,
      markers: n.markers,
      missing: n.missing.length,
    })),
    edges: notes.flatMap((n) => n.out.map((o) => ({ source: n.id, target: o.id, kinds: o.kinds }))),
  };
}
