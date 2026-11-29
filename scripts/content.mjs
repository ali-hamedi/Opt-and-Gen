import {
  readFile,
  writeFile,
  mkdir,
  readdir,
  rm,
  cp,
  rename,
  mkdtemp,
  lstat,
  realpath,
} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual as equal } from "node:util";
import { parse, stringify } from "yaml";
import { openScope, checkRelative } from "./vault-scope.mjs";
import { matchNote, matchConcept, splitFrontmatter } from "./vault-match.mjs";
import { sha256, isText, parseManifest } from "./publication.mjs";
import { approveFiles } from "./approve.mjs";
import { exportDrawing } from "./excalidraw.mjs";

const json = (data) => JSON.stringify(data, null, 2) + "\n";
const insist = (ok, message) => {
  if (!ok) throw Error(message);
};
const text = (dir, file) => readFile(path.join(dir, file), "utf8");
const data = async (dir, file) => JSON.parse(await text(dir, file));
const folded = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
const basename = (p) => path.posix.basename(p, ".md");
export function parseList(raw) {
  const paths = raw
    .split(/\r?\n/)
    .filter((p) => p.trim() && !p.trimStart().startsWith("#"));
  for (const p of paths) {
    checkRelative(p);
    insist(
      p === p.trim() &&
        p.endsWith(".md") &&
        !/\.excalidraw\.md$/i.test(p) &&
        !/[\x00-\x1f*?\[\]{}]|%[a-f0-9]{2}/i.test(p),
      "Invalid note path: " + p,
    );
  }
  insist(new Set(paths).size === paths.length, "Duplicate note path");
  return paths.sort();
}
function slugFor(p) {
  const name = p
    .slice(0, -3)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/-+$/, "");
  return (name || "note") + "-" + sha256(p).slice(0, 16);
}
const object = (v) => !!v && typeof v === "object" && !Array.isArray(v);
function keys(v, allowed, required = allowed) {
  insist(
    object(v) &&
      Object.keys(v).every((k) => allowed.includes(k)) &&
      required.every((k) => Object.hasOwn(v, k)),
    "Invalid registry fields",
  );
}
export function validateMedia(raw, ids) {
  const media = parse(raw, { maxAliasCount: 0 });
  keys(media, ["origin", "notes"], ["notes"]);
  insist(
    media.origin == null || typeof media.origin === "string",
    "Invalid media origin",
  );
  function secure(url) {
    insist(
      typeof url === "string" &&
        url.startsWith("https://") &&
        !/[\s\\]/.test(url),
      "Expected HTTPS media URL",
    );
    const u = new URL(url);
    insist(
      !u.username && !u.password && u.origin === media.origin,
      "Invalid media origin",
    );
    return u;
  }
  if (media.origin)
    insist(
      secure(media.origin).origin === media.origin,
      "Expected bare origin",
    );
  insist(object(media.notes), "Invalid media notes");
  for (const [id, entry] of Object.entries(media.notes)) {
    insist(ids.has(id), "Unknown media note: " + id);
    keys(entry, ["video"]);
    const v = entry.video;
    keys(
      v,
      ["key", "url", "type", "captions", "poster"],
      ["key", "url", "type"],
    );
    insist(
      typeof v.key === "string" &&
        v.key.trim() &&
        typeof v.type === "string" &&
        /^video\/[a-z0-9.+-]+$/i.test(v.type),
      "Invalid video key/type",
    );
    for (const k of ["url", "captions", "poster"]) if (k in v) secure(v[k]);
  }
  return media;
}
// The uploaded CSV uses RFC-style double quoted fields.
function ledgerRows(raw) {
  const rows = [],
    row = [];
  let value = "",
    quoted = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '"') {
      if (quoted && raw[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && c === ",") {
      row.push(value);
      value = "";
    } else if (!quoted && c === "\n") {
      row.push(value.replace(/\r$/, ""));
      rows.push(row.splice(0));
      value = "";
    } else value += c;
  }
  if (row.length || value) rows.push([...row, value.replace(/\r$/, "")]);
  const header = rows.shift() ?? [],
    ti = header.indexOf("note_title"),
    si = header.indexOf("rewrite_status");
  insist(!quoted && ti >= 0 && si >= 0, "Malformed rewrite ledger");
  const ledger = new Map();
  for (const r of rows) {
    const title = folded(r[ti]);
    insist(
      title && ["completed", "queued", "interrupted"].includes(r[si]),
      "Malformed ledger row",
    );
    ledger.set(title, ledger.has(title) ? "ambiguous" : r[si]);
  }
  return ledger;
}
// Odd segments are code examples. Only prose may authorize an embed.
export function markdownParts(body) {
  return body.split(
    /(^[ \t]*(?:`{3,}[^\n]*\n[\s\S]*?^[ \t]*`{3,}[ \t]*$|~{3,}[^\n]*\n[\s\S]*?^[ \t]*~{3,}[ \t]*$)|`+[^`\n]+`+)/gm,
  );
}
/**
 * Public form of a note: links and embeds pointing at local files (file://)
 * are removed — a link keeps its text, an embed disappears — because they
 * name paths on the owner's computer and files outside what may be published.
 * Video files linked this way are returned by name, so they can be matched
 * exactly to registered media; nothing else changes.
 */
export function sanitize(text) {
  const videos = new Set();
  const note = (url) => {
    let u = url;
    try {
      u = decodeURIComponent(url);
    } catch {}
    const m = /\/assets\/(?:animation )?videos\/([^/]+\.(?:mp4|m4v|webm|mov))$/i.exec(u);
    if (m) videos.add(m[1]);
  };
  const out = text
    .replace(/(!?)\[([^\]]*)\]\(\s*(?:<(file:\/\/[^>]*)>|(file:\/\/[^)\s]*))(?:\s+"[^"]*")?\s*\)/gi, (_m, bang, label, a, b) => {
      note(a ?? b);
      return bang ? "" : label;
    })
    .replace(/<(file:\/\/[^>]*)>|file:\/\/[^\s)>\]"'`]+/gi, (url, inner) => {
      note(inner ?? url);
      return "";
    });
  return { text: out, videos: [...videos].sort() };
}
const cleanBytes = (bytes) => Buffer.from(sanitize(bytes.toString("utf8")).text, "utf8");

function record(p, bytes, catalogue, aliases, sourceDigest) {
  const { body, frontmatter, bad } = splitFrontmatter(bytes.toString("utf8"));
  const proseParts = markdownParts(body)
    .filter((_, i) => i % 2 === 0)
    .join("\n");
  const title =
    proseParts.match(/^#[ \t]+(.+)$/m)?.[1]?.trim() ||
    (typeof frontmatter.title === "string" && frontmatter.title.trim()) ||
    basename(p);
  const note = { path: p, title, frontmatter, basename: basename(p) };
  const paper = matchNote(note, catalogue.papers),
    concept = matchConcept(note, catalogue.concepts, aliases);
  const target =
    paper.confidence === "VERIFIED"
      ? { type: "paper", id: paper.paper.id }
      : concept?.confidence === "VERIFIED"
        ? { type: "concept", id: concept.concept.id }
        : null;
  const prose = body
    .replace(/^\s*#{1,6} .*$/gm, "")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, "")
    .replace(/!?\[\[[^\]]*\]\]|%%[\s\S]*?%%|!?\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/https?:\/\/[^\s<>]+/gi, "");
  const words = prose
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const slug = slugFor(p);
  return {
    bad,
    body,
    meta: {
      id: slug,
      slug,
      path: p,
      title,
      collection: p.split("/")[0],
      ...(target && { target }),
      digest: sourceDigest ?? sha256(bytes),
      snapshot: sha256(bytes),
      words,
    },
  };
}
const counts = (notes) =>
  Object.fromEntries([
    ["total", notes.length],
    ...["Math", "ML", "Opt-research"].map((c) => [
      c,
      notes.filter((n) => n.collection === c).length,
    ]),
  ]);
async function validateDirectory(dir) {
  insist(
    (await realpath(dir)) === path.resolve(dir),
    "Unexpected publication directory link",
  );
  for (const e of await readdir(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    insist(
      e.isFile() || e.isDirectory(),
      "Unexpected link or special file in publication",
    );
  }
}
async function state(dir) {
  await validateDirectory(dir);
  const [list, approvals, manifest, catalogue, aliases, consent] =
    await Promise.all([
      text(dir, "notes.txt").then(parseList),
      data(dir, "note-approvals.json"),
      data(dir, "notes.json"),
      data(dir, "catalogue.json"),
      data(dir, "concept-aliases.json"),
      data(dir, "content-authorization.json"),
    ]);
  return { list, approvals, manifest, catalogue, aliases, consent };
}
function approval(a) {
  keys(a, ["basis", "date", "digest"]);
  insist(
    ["owner", "batch-2026-11-29"].includes(a.basis) &&
      /^\d{4}-\d\d-\d\d$/.test(a.date) &&
      new Date(a.date).toISOString().slice(0, 10) === a.date &&
      /^[a-f0-9]{64}$/.test(a.digest),
    "Invalid approval",
  );
}
function unsafe(body, sourcePath, files) {
  if (/%%[\s\S]*?%%/.test(body)) return true;
  for (const match of body.matchAll(/\[\[([^|#\]]+)/g)) {
    const target = match[1].trim();
    if (target.includes("/") || /[\\%]/.test(target)) {
      try {
        checkRelative(target);
      } catch {
        if (!sourcePath || /^(?:Opt-research|Math|ML)\//.test(target))
          return true;
        const name = /\.(?:md|png|jpe?g|gif|svg|webp|pdf)$/i.test(target)
          ? target
          : target + ".md";
        const sibling = path.posix.dirname(sourcePath) + "/" + name;
        try {
          checkRelative(sibling);
        } catch {
          return true;
        }
        if (files && !files.has(sibling)) return true;
      }
    }
  }
  return /(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|password|secret[_-]?key)\s*[:=]\s*\S+|\bAKIA[A-Z0-9]{16}\b|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:file:\/\/|\/home\/|\/Users\/)|\[\[(?:\.\.|\/|Opt-research\/(?!papers\/|notes\/)))/i.test(
    body,
  );
}
async function inventory(scope, st, ledger) {
  const files = await scope.files(),
    scopedFiles = new Set(files),
    freq = new Map(),
    items = [];
  for (const p of files.filter(
    (p) => p.endsWith(".md") && !p.endsWith(".excalidraw.md"),
  )) {
    const k = folded(basename(p));
    freq.set(k, (freq.get(k) ?? 0) + 1);
  }
  for (const p of files) {
    let item = {
      path: p,
      collection: p.split("/")[0],
      words: 0,
      digest: null,
      eligibility: "blocked",
      reason: "non-Markdown attachment",
    };
    if (p.toLowerCase().endsWith(".excalidraw.md"))
      item.reason = "drawing source";
    else if (p.endsWith(".md")) {
      const bytes = await scope.read(p),
        k = folded(basename(p)),
        status = ledger.get(k);
      const { meta, bad } = record(p, bytes, st.catalogue, st.aliases);
      let reason = null;
      try {
        parseList(p);
      } catch {
        reason = "unsafe filename";
      }
      if (
        !isText(bytes) ||
        bad ||
        unsafe(sanitize(bytes.toString("utf8")).text, p, scopedFiles)
      )
        reason = "source requires safety review";
      if (status === "ambiguous" || freq.get(k) > 1)
        reason = "ambiguous normalized title";
      item = {
        ...meta,
        eligibility: reason
          ? "blocked"
          : !meta.words
            ? "stub"
            : (status ?? "unlisted"),
        reason,
      };
    }
    const a = st.approvals[p],
      published = st.manifest.notes.find((n) => n.path === p);
    item.status = !st.list.includes(p)
      ? "not-listed"
      : !a
        ? "approval-needed"
        : a.digest !== item.digest || published?.digest !== item.digest
          ? "stale"
          : "published";
    items.push(item);
  }
  return items;
}
async function filesUnder(dir, rel = "notes") {
  let entries;
  try {
    insist(
      (await lstat(path.join(dir, rel))).isDirectory(),
      "Unexpected snapshot directory",
    );
    entries = await readdir(path.join(dir, rel), { withFileTypes: true });
  } catch (e) {
    if (e.code === "ENOENT") return [];
    throw e;
  }
  const files = [];
  for (const e of entries) {
    const file = rel + "/" + e.name;
    if (e.isDirectory()) files.push(...(await filesUnder(dir, file)));
    else {
      insist(e.isFile(), "Invalid snapshot file");
      files.push(file);
    }
  }
  return files.sort();
}
export async function checkPublic(dir) {
  const st = await state(dir);
  insist(
    equal(st.list, Object.keys(st.approvals).sort()) &&
      equal(
        st.list,
        st.manifest.notes.map((n) => n.path),
      ),
    "List, manifest and approvals differ",
  );
  const ordered = (await text(dir, "notes.txt"))
    .split(/\r?\n/)
    .filter((p) => p.trim() && !p.trimStart().startsWith("#"));
  insist(equal(ordered, st.list), "Unsorted note list");
  keys(st.consent, ["batchUsed", "drawings"]);
  insist(
    typeof st.consent.batchUsed === "boolean" && object(st.consent.drawings),
    "Invalid content authorization",
  );
  insist(
    Object.keys(st.consent.drawings).every((p) => st.list.includes(p)),
    "Stale drawing approval",
  );
  keys(st.manifest, ["notes", "counts"]);
  const files = [];
  for (const n of st.manifest.notes) {
    const p = n.path,
      a = st.approvals[p];
    approval(a);
    insist(
      a.basis === "owner" || (st.consent.batchUsed && a.date === "2026-11-29"),
      "Invalid batch approval",
    );
    const file = "notes/" + slugFor(p) + ".md";
    files.push(file);
    const bytes = await readFile(path.join(dir, file));
    const { meta, bad } = record(p, bytes, st.catalogue, st.aliases, a.digest);
    insist(
      !bad && isText(bytes) && meta.words && !unsafe(bytes.toString("utf8"), p) && sanitize(bytes.toString("utf8")).text === bytes.toString("utf8"),
      "Blocked snapshot: " + p,
    );
    insist(
      Array.isArray(n.drawings) &&
        meta.digest === a.digest &&
        equal(n, {
          ...meta,
          approval: { basis: a.basis, date: a.date },
          videos: n.videos,
          drawings: n.drawings,
          provenance: { preparation: "not established" },
        }),
      "Snapshot or manifest differs: " + p,
    );
    const pins = st.consent.drawings[p] ?? [];
    insist(
      Array.isArray(pins) &&
        pins.length === n.drawings.length &&
        pins.every(
          (pin, i) =>
            /^[a-f0-9]{64}$/.test(pin.source) &&
            pin.digest === n.drawings[i].digest,
        ),
      "Invalid drawing approval",
    );
    for (const [i, d] of n.drawings.entries()) {
      const file = "notes/drawings/" + n.slug + "-" + (i + 1) + ".svg";
      files.push(file);
      keys(d, ["file", "digest", "alt"]);
      insist(
        d.file === file &&
          typeof d.alt === "string" &&
          d.alt.trim() &&
          sha256(await readFile(path.join(dir, file))) === d.digest,
        "Drawing mismatch",
      );
    }
  }
  insist(
    equal(st.manifest.counts, counts(st.manifest.notes)) &&
      equal(files.sort(), await filesUnder(dir)),
    "Stale snapshot files or counts",
  );
  validateMedia(
    await text(dir, "media.yml"),
    new Set(st.manifest.notes.map((n) => n.id)),
  );
  return st.manifest;
}
function drawingPath(embed, p, files) {
  const name = embed.endsWith(".md") ? embed : embed + ".md";
  const sibling = path.posix.dirname(p) + "/" + name;
  for (const candidate of [name, sibling]) {
    try {
      checkRelative(candidate);
    } catch {
      continue;
    }
    if (files.has(candidate)) return candidate;
  }
  if (name.includes("/")) return;
  const hits = [...files].filter((f) => path.posix.basename(f) === name);
  if (hits.length === 1) return hits[0];
}
async function noteDrawings(scope, p, files, body, meta, output = new Map()) {
  const drawings = [],
    pins = [];
  const prose = markdownParts(body)
    .filter((_, i) => i % 2 === 0)
    .join("\n");
  for (const [, embed] of prose.matchAll(
    /!\[\[([^\]|\n]+?\.excalidraw(?:\.md)?)(?:\|[^\]]*)?\]\]/gi,
  )) {
    const target = drawingPath(embed, p, files);
    if (!target) {
      console.warn("Unresolved drawing in " + p);
      continue;
    }
    const source = await scope.read(target);
    const { svg, skipped, rendered } = exportDrawing(source.toString("utf8"));
    if (skipped) console.warn(p + ": skipped " + skipped + " drawing elements");
    if (!rendered) continue;
    insist(!unsafe(svg), "Drawing requires safety review");
    const file =
      "notes/drawings/" + meta.slug + "-" + (drawings.length + 1) + ".svg";
    output.set(file, Buffer.from(svg));
    pins.push({
      source: sha256(target + "\0" + sha256(source)),
      digest: sha256(svg),
    });
    drawings.push({
      file,
      digest: sha256(svg),
      alt: "Illustration " + (drawings.length + 1) + " for " + meta.title,
    });
  }
  return { drawings, pins };
}
async function sync(root, scope, st, dry) {
  const dir = path.join(root, "publication"),
    output = new Map(),
    notes = [],
    approvals = {};
  const files = new Set(await scope.files());
  for (const p of st.list) {
    const bytes = await scope.read(p),
      a = st.approvals[p];
    insist(a, "approval-needed: " + p);
    approval(a);
    insist(a.digest === sha256(bytes), "stale: " + p);
    const { videos } = sanitize(bytes.toString("utf8"));
    const clean = cleanBytes(bytes);
    const { meta, body } = record(p, clean, st.catalogue, st.aliases, a.digest);
    insist(
      meta.words && isText(bytes) && !unsafe(clean.toString("utf8"), p, files),
      "Blocked source: " + p,
    );
    const { drawings, pins } = await noteDrawings(
      scope,
      p,
      files,
      body,
      meta,
      output,
    );
    insist(
      equal(pins, st.consent.drawings[p] ?? []),
      "Drawing approval-needed: " + p,
    );
    output.set("notes/" + meta.slug + ".md", clean);
    notes.push({
      ...meta,
      approval: { basis: a.basis, date: a.date },
      videos,
      drawings,
      provenance: { preparation: "not established" },
    });
    approvals[p] = a;
  }
  const mediaRaw = await text(dir, "media.yml"),
    ids = new Set(notes.map((n) => n.id));
  const media = validateMedia(
    mediaRaw,
    new Set([...ids, ...st.manifest.notes.map((n) => n.id)]),
  );
  let pruned = false;
  for (const id of Object.keys(media.notes))
    if (!ids.has(id)) {
      delete media.notes[id];
      pruned = true;
    }
  const listRaw = await text(dir, "notes.txt");
  const existing = listRaw
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.trimStart().startsWith("#"));
  let i = 0;
  const sorted = listRaw
    .split(/\r?\n/)
    .map((l) => (existing.includes(l) ? st.list[i++] : l))
    .join("\n");
  for (const [f, s] of Object.entries({
    "content-authorization.json": json({
      batchUsed: st.consent.batchUsed,
      drawings: Object.fromEntries(
        st.list
          .filter((p) => st.consent.drawings[p])
          .map((p) => [p, st.consent.drawings[p]]),
      ),
    }),
    "media.yml": pruned ? stringify(media) : mediaRaw,
    "notes.txt": sorted,
    "notes.json": json({ notes, counts: counts(notes) }),
    "note-approvals.json": json(approvals),
  }))
    output.set(f, Buffer.from(s));
  const stale = (await filesUnder(dir)).filter((f) => !output.has(f));
  const changed = [];
  for (const [f, bytes] of output) {
    const prior = await readFile(path.join(dir, f)).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
    if (!prior?.equals(bytes)) {
      changed.push(f);
      console.log((prior ? "update " : "add ") + f);
    }
  }
  for (const f of stale) console.log("remove " + f);
  const release = parseManifest(await readFile(path.join(dir, "release.json")));
  const add = [...output]
    .filter(([f, b]) => release.inputs["publication/" + f] !== sha256(b))
    .map(([f]) => "publication/" + f);
  const remove = Object.keys(release.inputs).filter(
    (f) => f.startsWith("publication/notes/") && !output.has(f.slice(12)),
  );
  for (const f of add) {
    if (!changed.includes(f.slice("publication/".length)))
      console.log("update release digest for " + f);
  }
  if (dry || !(changed.length + stale.length + add.length + remove.length))
    return;
  await updatePublication(dir, async (stage, tmp) => {
    for (const f of stale) await rm(path.join(stage, f));
    for (const f of changed) {
      await mkdir(path.dirname(path.join(stage, f)), { recursive: true });
      await writeFile(path.join(stage, f), output.get(f));
    }
    await approveFiles(
      tmp,
      ["--input", ...add, "--remove", ...remove],
      () => {},
    );
    await checkPublic(stage);
  });
}
async function updatePublication(dir, update) {
  const tmp = await mkdtemp(path.join(path.dirname(dir), ".content-stage-")),
    stage = path.join(tmp, "publication"),
    old = path.join(tmp, "previous");
  try {
    await cp(dir, stage, { recursive: true });
    await update(stage, tmp);
    await rename(dir, old);
    try {
      await rename(stage, dir);
    } catch (e) {
      await rename(old, dir);
      throw e;
    }
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}
export async function content(root, scope, cmd, args = []) {
  const dir = path.join(root, "publication");
  if (cmd === "check" && equal(args, ["--public-only"]))
    return checkPublic(dir);
  if (cmd === "check") {
    insist(!args.length, "Unknown check option");
    const st = await state(dir);
    const files = new Set(await scope.files(".md"));
    for (const p of st.list) {
      const a = st.approvals[p];
      insist(a, "approval-needed: " + p);
      insist(files.has(p), "missing: " + p);
      const bytes = await scope.read(p);
      insist(sha256(bytes) === a.digest, "stale: " + p);
      const { meta, body } = record(p, bytes, st.catalogue, st.aliases);
      const snap = await readFile(path.join(dir, "notes", meta.slug + ".md")).catch(() => null);
      insist(snap && snap.equals(cleanBytes(bytes)), "Snapshot differs from the approved source: " + p);
      const { pins } = await noteDrawings(scope, p, files, body, meta);
      insist(
        equal(pins, st.consent.drawings[p] ?? []),
        "Drawing approval-needed: " + p,
      );
    }
    await checkPublic(dir);
    return;
  }
  const lock = path.join(root, ".content-lock");
  const writing =
    cmd === "approve" || (cmd === "sync" && !args.includes("--dry-run"));
  if (writing) await mkdir(lock);
  try {
    const st = await state(dir);
    if (cmd === "sync") {
      insist(!args.length || equal(args, ["--dry-run"]), "Unknown sync option");
      return await sync(root, scope, st, args.length > 0);
    }
    insist(["inventory", "approve"].includes(cmd), "Unknown content command");
    let ledgerFile = path.join(dir, "rewrite-status.csv");
    if (cmd === "inventory" && args.includes("--ledger")) {
      args = [...args];
      const [_, file] = args.splice(args.indexOf("--ledger"), 2);
      insist(file, "Missing ledger file");
      ledgerFile = path.resolve(file);
      insist(
        ledgerFile !== scope.vault && !ledgerFile.startsWith(scope.vault + "/"),
        "Ledger must be outside vault",
      );
    }
    insist(
      (await realpath(ledgerFile)) === ledgerFile &&
        (await lstat(ledgerFile)).isFile(),
      "Ledger must be a regular file outside the vault",
    );
    const items = await inventory(
      scope,
      st,
      ledgerRows(await readFile(ledgerFile, "utf8")),
    );
    if (cmd === "inventory") {
      insist(
        !args.length || equal(args, ["--json"]),
        "Unknown inventory option",
      );
      for (const item of items)
        console.log(
          [
            item.path,
            item.collection,
            item.words,
            item.digest,
            item.eligibility,
            item.status,
            item.reason,
          ]
            .filter((v) => v != null)
            .join("\t"),
        );
      const notes = items.filter((i) => i.id);
      console.log(
        json({
          ...counts(notes),
          papers: notes.filter((i) => i.target?.type === "paper").length,
          concepts: notes.filter((i) => i.target?.type === "concept").length,
          standalone: notes.filter((i) => !i.target).length,
        }),
      );

      if (args.length) {
        const dir = path.join(root, "private");
        await mkdir(dir, { recursive: true });
        insist(
          (await realpath(dir)) === path.resolve(dir),
          "Invalid private report directory",
        );
        const temp = await mkdtemp(path.join(dir, ".inventory-"));
        try {
          const report = path.join(temp, "inventory.json");
          await writeFile(report, json(items), { mode: 0o600 });
          await rename(report, path.join(dir, "content-inventory.json"));
        } finally {
          await rm(temp, { recursive: true, force: true });
        }
      }
      return items;
    }
    const batch = equal(args, ["--batch"]),
      paths = batch ? st.list : args.filter((p, i) => !(i === 0 && p === "--"));
    insist(batch || paths.length, "Name exact paths or --batch");
    if (batch)
      insist(
        !st.consent.batchUsed && paths.length,
        "Batch permission is for one nonempty release only",
      );
    const files = new Set(await scope.files(".md"));
    for (const p of paths) {
      const item = items.find((n) => n.path === p);
      insist(
        item &&
          (batch
            ? ["completed", "unlisted"]
            : ["completed", "unlisted", "queued", "interrupted"]
          ).includes(item.eligibility),
        "Ineligible or missing: " + p,
      );
      const bytes = await scope.read(p);
      insist(sha256(bytes) === item.digest, "Source changed during approval");
      const { body, meta } = record(p, bytes, st.catalogue, st.aliases);
      const { pins } = await noteDrawings(scope, p, files, body, meta);
      if (pins.length) st.consent.drawings[p] = pins;
      else delete st.consent.drawings[p];
      st.approvals[p] = {
        digest: item.digest,
        basis: batch ? "batch-2026-11-29" : "owner",
        date: batch ? "2026-11-29" : new Date().toISOString().slice(0, 10),
      };
    }
    if (batch) st.consent.batchUsed = true;
    await updatePublication(dir, async (stage) => {
      await writeFile(
        path.join(stage, "content-authorization.json"),
        json(st.consent),
      );
      await writeFile(
        path.join(stage, "note-approvals.json"),
        json(st.approvals),
      );
    });
  } finally {
    if (writing) await rm(lock, { recursive: true, force: true });
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const [cmd, ...args] = process.argv.slice(2);
  const scope =
    cmd === "check" && equal(args, ["--public-only"])
      ? null
      : await openScope(path.join(os.homedir(), "Obsidian Vault"));
  await content(process.cwd(), scope, cmd, args);
}
