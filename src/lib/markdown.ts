import DOMPurify from "dompurify";
import markedFootnote from "marked-footnote";
import { Marked, type Tokens } from "marked";
import katex from "katex";
import {
  MARKER_META,
  parseMarkerLine,
  type Marker,
  type MarkerKind,
} from "./markers.ts";

// Rendering happens in two stages with different trust.
//
// parseNote (pure, runs anywhere): Markdown and author HTML are untrusted.
//   Author tags are escaped to text, and TeX is rendered by KaTeX with
//   `trust: false` into a side table. The page HTML carries only opaque
//   placeholders for each formula.
// renderNote (needs a DOM): the untrusted HTML is sanitized with an HTML-only
//   profile, then each placeholder is replaced by its KaTeX output after that
//   output passes a separate, exact allowlist of the elements, attributes and
//   style properties KaTeX emits (HTML layout, MathML and the SVG KaTeX draws
//   for radicals, arrows and braces). Author markup is never allowed SVG or
//   MathML, and KaTeX output never passes through the author profile, which
//   would strip the radical's SVG and the accessible MathML.

export interface Heading {
  id: string;
  depth: number;
  text: string;
}

export interface RenderedNote {
  html: string;
  frontmatter: Record<string, string>;
  headings: Heading[];
  markers: Marker[];
  /** Wiki-links that resolved to a route on this site. */
  links: string[];
}

export interface ParsedNote extends RenderedNote {
  /** KaTeX output and TeX source for each placeholder, by index. */
  math: { html: string; tex: string; display: boolean }[];
  /** Placeholder for formula `i`. */
  token: (i: number) => string;
  /** Matches every placeholder; group 1 is the index. */
  tokenPattern: RegExp;
}

export interface RenderContext {
  /** Absolute URL prefix, e.g. "/Opt-and-Gen". */
  base: string;
  alt?: (name: string) => string;
  figure?: (name: string) => string | undefined;
  figureContext?: boolean;
  /** vault note name (lowercased) -> site path, without base. */
  resolve: (target: string) => string | null;
}

// Placeholders use private-use code points and a per-render nonce, so text
// typed into a note can never address a stashed fragment.
const OPEN = "";
const CLOSE = "";
const nonce = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) =>
    (b % 36).toString(36),
  ).join("");

class Vault {
  private items: string[] = [];
  private readonly tag: string;
  constructor(tag: string) {
    this.tag = tag;
  }
  stash(html: string): string {
    this.items.push(html);
    return `${OPEN}${this.tag}${this.items.length - 1}${CLOSE}`;
  }
  get pattern() {
    return new RegExp(`${OPEN}${this.tag}(\\d+)${CLOSE}`, "g");
  }
  /** Restore without unwrapping paragraphs (for inline fragments). */
  restoreInline(html: string): string {
    let out = html;
    for (let pass = 0; pass < 6; pass++) {
      const next = out.replace(this.pattern, (_m, i) => this.items[Number(i)] ?? "");
      if (next === out) break;
      out = next;
    }
    return out;
  }
  restore(html: string): string {
    let out = html;
    const wrapped = new RegExp(
      `(?:<p>\\s*)?${OPEN}${this.tag}(\\d+)${CLOSE}(?:\\s*</p>)?`,
      "g",
    );
    for (let pass = 0; pass < 6; pass++) {
      const next = out.replace(wrapped, (_m, i) => this.items[Number(i)] ?? "");
      if (next === out) break;
      out = next;
    }
    return out;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// KaTeX output depends only on the source and display mode, so it is cached
// across renders (bounded, cleared wholesale when full).
const TEX_CACHE = new Map<string, string>();
function renderTex(src: string, display: boolean): string {
  const key = (display ? "D" : "I") + src;
  const hit = TEX_CACHE.get(key);
  if (hit !== undefined) return hit;
  let html: string;
  try {
    html = katex.renderToString(src, {
      displayMode: display,
      throwOnError: false,
      strict: "ignore",
      trust: false,
      output: "htmlAndMathml",
      maxSize: 50,
      maxExpand: 1000,
    });
  } catch {
    html = `<code class="tex-fail">${escapeHtml(src)}</code>`;
  }
  if (TEX_CACHE.size > 5000) TEX_CACHE.clear();
  TEX_CACHE.set(key, html);
  return html;
}

class MathTable {
  readonly items: ParsedNote["math"] = [];
  readonly tag: string;
  constructor(tag: string) {
    this.tag = tag;
  }
  add(src: string, display: boolean): string {
    const html = renderTex(src, display);
    this.items.push({ html, tex: src, display });
    return `${OPEN}${this.tag}${this.items.length - 1}${CLOSE}`;
  }
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

/** Heading text is captured after inline parsing, so entities come back escaped. */
function decodeEntities(s: string): string {
  return s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m);
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

function stripFrontmatter(raw: string): {
  body: string;
  frontmatter: Record<string, string>;
} {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!m) return { body: raw, frontmatter: {} };
  const frontmatter: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (kv) frontmatter[kv[1]] = kv[2].trim();
  }
  return { body: raw.slice(m[0].length), frontmatter };
}

// ---------- author HTML ----------
//
// Obsidian notes use a little inline HTML, mostly coloured emphasis
// (`<span style="color:teal">`), underlines and centred lines. A fixed subset
// of tags is rebuilt from scratch: the tag name comes from this table, and
// the only attribute ever emitted is a class from a fixed vocabulary derived
// from `color`, `text-align`, `font-weight` and `font-style`. Every other tag
// is shown as text, exactly as before.
const HTML_TAGS: Record<string, string> = {
  span: "span", font: "span", p: "span", div: "span", pre: "span", center: "span",
  u: "u", ins: "u", b: "strong", strong: "strong", i: "em", em: "em", s: "s", del: "s",
  sub: "sub", sup: "sup", mark: "mark", small: "small", kbd: "kbd", br: "br",
};
const BLOCKISH = new Set(["p", "div", "pre", "center"]);
const NAMED_TINTS: Record<string, string> = {
  red: "coral", crimson: "coral", pink: "coral", hotpink: "coral", salmon: "coral", tomato: "coral", coral: "coral", orangered: "coral", deeppink: "coral",
  orange: "ochre", gold: "ochre", yellow: "ochre", goldenrod: "ochre", khaki: "ochre", amber: "ochre", darkorange: "ochre", brown: "ochre",
  cyan: "teal", teal: "teal", aqua: "teal", turquoise: "teal", green: "teal", lime: "teal", seagreen: "teal", aquamarine: "teal", darkcyan: "teal",
  blue: "slate", navy: "slate", skyblue: "slate", steelblue: "slate", royalblue: "slate", dodgerblue: "slate", lightblue: "slate",
  purple: "plum", violet: "plum", magenta: "plum", plum: "plum", orchid: "plum", fuchsia: "plum", indigo: "plum", lavender: "plum",
};

/** Map an author colour onto one of five palette tints that read in both themes. */
export function tintOf(value: string): string | null {
  const v = value.trim().toLowerCase();
  if (NAMED_TINTS[v]) return NAMED_TINTS[v];
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v)?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 0.15) return null; // greys keep the text colour
  let h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  h = (h * 60 + 360) % 360;
  return h < 22 || h >= 330 ? "coral" : h < 70 ? "ochre" : h < 200 ? "teal" : h < 260 ? "slate" : "plum";
}

/** Rebuild one author tag from the safe subset, or return null to show it as text. */
export function safeTag(tag: string): string | null {
  const m = /^<(\/?)([a-zA-Z]+)\b([^>]*?)\/?>$/.exec(tag);
  if (!m) return null;
  const name = m[2].toLowerCase();
  const out = HTML_TAGS[name];
  if (!out) return null;
  if (out === "br") return m[1] ? "" : "<br>";
  if (m[1]) return `</${out}>`;
  const classes: string[] = [];
  if (BLOCKISH.has(name)) classes.push("html-block");
  if (name === "pre") classes.push("html-pre");
  if (name === "center") classes.push("align-center");
  const style = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[3]);
  for (const decl of (style?.[1] ?? style?.[2] ?? "").split(";")) {
    const colon = decl.indexOf(":");
    if (colon < 0) continue;
    const prop = decl.slice(0, colon).trim().toLowerCase();
    const value = decl.slice(colon + 1).trim().toLowerCase();
    if (prop === "color") {
      const tint = tintOf(value);
      if (tint) classes.push("tint-" + tint);
    } else if (prop === "text-align" && value === "center") classes.push("align-center");
    else if (prop === "font-weight" && /^(bold|[6-9]00)$/.test(value)) classes.push("weight-bold");
    else if (prop === "font-style" && value === "italic") classes.push("style-italic");
  }
  return classes.length ? `<${out} class="${[...new Set(classes)].join(" ")}">` : `<${out}>`;
}

/** Display math written inside a quote or callout carries the quote prefix on every line. */
function unquoteMath(body: string): string {
  const lines = body.split("\n");
  const rest = lines.slice(1).filter((l) => l.trim());
  if (!rest.length || !rest.every((l) => /^[\t ]*>/.test(l))) return body;
  return lines.map((l, i) => (i === 0 ? l : l.replace(/^[\t ]*(?:>[\t ]?)+/, ""))).join("\n");
}

/** Everything that must not be touched by the line-level rewrites. */
function protect(text: string, vault: Vault, math: MathTable, inline: Vault): string {
  let out = text;

  // fenced code, with backticks or tildes, closed by a fence at least as long
  out = out.replace(
    /^[\t ]*(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^[\t ]*\1[`~]*[\t ]*$/gm,
    (_block, _fence, body: string) =>
      vault.stash(
        `<pre class="code"><code>${escapeHtml(body.replace(/\n$/, ""))}</code></pre>`,
      ),
  );

  // inline code
  out = out.replace(/`([^`\n]+)`/g, (_m, body) =>
    vault.stash(`<code>${escapeHtml(body)}</code>`),
  );

  // Obsidian comments are private to the editor and never rendered.
  out = out.replace(/%%[\s\S]*?(?:%%|$)/g, "");

  // Display math. A note with an unbalanced `$$` would otherwise swallow the
  // rest of the page, so anything containing a heading or rule is left alone
  // and rendered as ordinary text.
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, (whole, body: string) => {
    // Real display math never contains a blank line or a heading.
    if (
      body.length > 2000 ||
      /\n[\t ]*\n/.test(body) ||
      /^\s*(#{1,6}\s|-{3,}\s*$)/m.test(body)
    ) {
      return whole;
    }
    return vault.stash(
      `<div class="math-display">${math.add(unquoteMath(body).replace(/[\t ]*>[\t ]*$/, "").trim(), true)}</div>`,
    );
  });

  // Inline math follows the Obsidian/Pandoc rule: the opening `$` is not
  // escaped and is followed by a non-space, the closing `$` follows a
  // non-space and is not followed by a digit. So "$5 and $10" stays prose.
  out = out.replace(
    /(?<![\\$])\$(?=[^\s$])([^$\n]*?[^\s\\$])\$(?!\d)/g,
    (_m, body: string) => math.add(body, false),
  );

  // Author HTML: a safe subset is rebuilt (see safeTag); the rest is text.
  // Inline stashes keep their paragraph, unlike block stashes.
  out = out.replace(/<\/?[a-zA-Z][^>\n]*>/g, (tag) =>
    inline.stash(safeTag(tag) ?? escapeHtml(tag)),
  );

  // Block references: `text ^id` and a lone `^id` line become anchors that
  // [[#^id]] and [[Note#^id]] can address.
  out = out.replace(/(^|[\t ])\^([A-Za-z0-9][A-Za-z0-9-]*)[\t ]*$/gm, (_m, pre: string, id: string) =>
    pre + inline.stash(`<span class="block-anchor" id="block-${id.toLowerCase()}"></span>`),
  );

  // Obsidian indents with tabs and shows them as nesting, but a tab counts as
  // four spaces in markdown, which turns indented prose into a code block.
  // Two spaces keeps the nesting and keeps the prose prose.
  out = out.replace(/^\t+/gm, (tabs) => "  ".repeat(tabs.length));

  // Obsidian also starts a list straight under a paragraph, with no blank
  // line. CommonMark would fold it into the paragraph.
  const lines = out.split("\n");
  const isList = (l: string) => /^[\t ]*([-*+]|\d+[.)])[\t ]+\S/.test(l);
  for (let i = lines.length - 1; i > 0; i--) {
    const prev = lines[i - 1];
    if (
      isList(lines[i]) &&
      prev.trim() &&
      !isList(prev) &&
      !/^\s*[>#|]/.test(prev)
    ) {
      lines.splice(i, 0, "");
    }
  }
  out = lines.join("\n");

  return out;
}

function inlineRewrites(text: string, ctx: RenderContext, links: string[]) {
  let out = text;

  // ![[image.png]] — vault attachments are copied to public/notes/. A figure
  // on its own line is padded with blank lines so it stays its own HTML block
  // and does not swallow the markdown that follows it.
  const figure = (file: string) => {
    const src = ctx.figure?.(file.trim());
    if (!src) {
      // An embedded note becomes a link to it; anything else stays its name.
      const note = ctx.resolve(file.trim());
      if (note) {
        links.push(note);
        return `<a class="wikilink wikilink--embed" href="${ctx.base}${note}" data-internal="1">${escapeHtml(file.trim())}</a>`;
      }
      return /\.(png|jpe?g|gif|svg|webp|pdf)$/i.test(file.trim())
        ? `<span class="figure-missing" title="${escapeHtml(file.trim())}">Figure not included in this edition.${ctx.figureContext ? ' <a href="#context">See related sources</a>.' : ""}</span>`
        : `<span class="embed-name">${escapeHtml(file.trim())}</span>`;
    }
    return `<figure class="note-figure"><img src="${src}" alt="${escapeHtml(
      ctx.alt?.(file.trim()) ?? file.trim(),
    )}" loading="lazy" /></figure>`;
  };
  out = out.replace(
    /^[\t ]*!\[\[([^\]|]+?)(?:\|[^\]]*)?\]\][\t ]*$/gm,
    (_m, file: string) => `\n${figure(file)}\n`,
  );
  out = out.replace(/!\[\[([^\]|]+?)(?:\|[^\]]*)?\]\]/g, (_m, file: string) =>
    figure(file),
  );

  // [[Note#anchor|alias]], [[#Heading]], [[Note#^block]], [[folder/Note]]
  const hashFor = (anchor: string | undefined) =>
    !anchor ? "" : anchor.startsWith("#^") ? `#block-${anchor.slice(2).trim().toLowerCase()}` : `#${slugify(anchor.slice(1))}`;
  out = out.replace(
    /\[\[([^\]|#]*?)(#[^\]|]+)?(?:\|([^\]]+))?\]\]/g,
    (
      whole,
      target: string,
      anchor: string | undefined,
      alias: string | undefined,
    ) => {
      const name = target.trim();
      if (!name && !anchor) return whole;
      const shown = alias ?? (name ? name.split("/").pop()! : anchor!.replace(/^#\^?/, ""));
      const label = escapeHtml(shown.trim());
      if (!name) return `<a class="wikilink wikilink--local" href="${hashFor(anchor)}">${label}</a>`;
      const path = ctx.resolve(name) ?? (name.includes("/") ? ctx.resolve(name.split("/").pop()!) : null);
      // Unresolved: never show the target's name, which may be the title of
      // a private note outside what may be read or published.
      if (!path)
        return `<span class="wikilink wikilink--unwritten">Private or unavailable</span>`;
      links.push(path);
      return `<a class="wikilink" href="${ctx.base}${path}${hashFor(anchor)}" data-internal="1">${label}</a>`;
    },
  );

  // ==highlight==
  out = out.replace(/(?<![=\w])==(?=\S)([^=\n]+?)(?<=\S)==(?![=\w])/g, "<mark>$1</mark>");

  // #tags, but never a markdown heading and never a CSS colour
  out = out.replace(
    /(^|[\s(])#([A-Za-z][\w/-]*)/gm,
    (_m, pre: string, tag: string) =>
      `${pre}<span class="hashtag">#${escapeHtml(tag)}</span>`,
  );

  return out;
}

function dedent(lines: string[]): string {
  const indents = lines
    .filter((l) => l.trim())
    .map((l) => l.match(/^[\t ]*/)![0].replace(/\t/g, "    ").length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines
    .map((l) => l.replace(/\t/g, "    ").slice(min))
    .join("\n")
    .trim();
}

/** A marker that opens a block: only indentation before `KIND::`. */
function blockMarker(line: string): [string, string, MarkerKind, string] | null {
  const m = parseMarkerLine(line);
  return m && m.block ? [line, m.prefix, m.kind, m.rest] : null;
}

/** A readable one-liner for rails and the synthesis index. */
function plainPreview(src: string): string {
  return src
    .replace(new RegExp(`${OPEN}[a-z0-9]+${CLOSE}`, "g"), "…")
    .replace(
      /!?\[\[([^\]|]+?)(?:\|([^\]]+))?\]\]/g,
      (_m, t, alias) => alias ?? t,
    )
    .replace(/[*_`>~]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

/**
 * A marker owns its own line plus every following line indented deeper than it,
 * up to the next marker, heading or rule. Handles both the inline form
 * (`D:: one sentence`) and the block form (`PRE::` then an indented list).
 */
function extractMarkers(
  text: string,
  render: (inner: string) => string,
  vault: Vault,
  markers: Marker[],
): string {
  const lines = text.split("\n");
  const out: string[] = [];
  let i = 0;
  let n = 0;

  while (i < lines.length) {
    const m = blockMarker(lines[i]);
    if (!m) {
      out.push(lines[i]);
      i += 1;
      continue;
    }
    const indent = m[1].replace(/\t/g, "    ").length;
    const kind = m[2] as MarkerKind;
    const body: string[] = m[3].trim() ? [m[3]] : [];
    i += 1;

    // A marker written on its own line, with the answer written flush beneath
    // it (the PRE::/POST:: habit), owns everything up to the next rule,
    // heading or marker. Otherwise it owns only what is indented under it.
    const nextNonBlank = lines.slice(i).find((l) => l.trim()) ?? "";
    const nextIndent = nextNonBlank
      .match(/^[\t ]*/)![0]
      .replace(/\t/g, "    ").length;
    const flush =
      body.length === 0 && Boolean(nextNonBlank) && nextIndent <= indent;

    while (i < lines.length) {
      const line = lines[i];
      const lineIndent = line
        .match(/^[\t ]*/)![0]
        .replace(/\t/g, "    ").length;

      if (flush) {
        if (/^\s*(---+|\*\*\*+|#{1,6}\s)/.test(line) || /^\[\^[^\]\s]+\]:/.test(line) || blockMarker(line))
          break;
        // a line of nothing but #tags belongs to the note, not to the marker
        if (body.length === 0 && /^\s*(#[A-Za-z][\w/-]*\s*)+$/.test(line)) {
          out.push(line);
          i += 1;
          continue;
        }
        body.push(line);
        i += 1;
        continue;
      }

      if (!line.trim()) {
        // a blank line only ends the block if what follows is not deeper
        const nxt = lines[i + 1] ?? "";
        const nxtIndent = nxt
          .match(/^[\t ]*/)![0]
          .replace(/\t/g, "    ").length;
        if (!nxt.trim() || nxtIndent <= indent) break;
        body.push("");
        i += 1;
        continue;
      }
      if (lineIndent <= indent || blockMarker(line)) break;
      body.push(line);
      i += 1;
    }

    const inner = dedent(body);
    const id = `mk-${kind.toLowerCase()}-${n++}`;
    markers.push({
      id,
      kind,
      text: plainPreview(inner),
    });
    const meta = MARKER_META[kind];
    const html =
      `<aside class="marker marker--${kind.toLowerCase()}" id="${id}">` +
      `<span class="marker__tag" aria-hidden="true"><span class="marker__glyph">${meta.glyph}</span>${kind}</span>` +
      `<span class="marker__label">${meta.label}</span>` +
      `<div class="marker__body">${render(inner)}</div>` +
      `</aside>`;
    out.push("");
    out.push(vault.stash(html));
    out.push("");
  }
  return out.join("\n");
}

const CALLOUT_FAMILY: Record<string, string> = {
  note: "note", info: "note", todo: "note",
  abstract: "abstract", summary: "abstract", tldr: "abstract", example: "abstract",
  tip: "tip", hint: "tip", important: "tip", success: "tip", check: "tip", done: "tip",
  question: "question", help: "question", faq: "question",
  warning: "warning", caution: "warning", attention: "warning",
  failure: "danger", fail: "danger", missing: "danger", danger: "danger", error: "danger", bug: "danger",
  quote: "quote", cite: "quote",
};

/**
 * Obsidian callouts: `> [!kind]± Title` followed by quoted lines. The quoted
 * body is rendered recursively; `-` folds the callout closed, `+` open.
 */
function extractCallouts(
  text: string,
  render: (inner: string) => string,
  renderInline: (inner: string) => string,
  vault: Vault,
): string {
  const lines = text.split("\n");
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const m = /^([\t ]*)>[\t ]?\[!([A-Za-z][\w-]*)\]([+-]?)[\t ]*(.*)$/.exec(lines[i]);
    if (!m) {
      out.push(lines[i]);
      i += 1;
      continue;
    }
    const [, indent, rawKind, fold, title] = m;
    const prefix = new RegExp("^" + indent.replace(/\t/g, "\\t") + ">[\\t ]?");
    const body: string[] = [];
    i += 1;
    while (i < lines.length && prefix.test(lines[i])) {
      body.push(lines[i].replace(prefix, ""));
      i += 1;
    }
    const kind = rawKind.toLowerCase();
    const family = CALLOUT_FAMILY[kind] ?? "note";
    const label = title.trim() ? renderInline(title.trim()) : escapeHtml(kind.charAt(0).toUpperCase() + kind.slice(1));
    const inner = render(body.join("\n"));
    const head = `<span class="callout__kind">${escapeHtml(kind)}</span><span class="callout__title">${label}</span>`;
    const html = fold
      ? `<details class="callout callout--${family}"${fold === "+" ? " open" : ""}><summary class="callout__head">${head}</summary><div class="callout__body">${inner}</div></details>`
      : `<aside class="callout callout--${family}"><div class="callout__head">${head}</div><div class="callout__body">${inner}</div></aside>`;
    out.push(indent + vault.stash(html));
    out.push("");
  }
  return out.join("\n");
}

/** `~ *quoted from the paper*` — my convention for verbatim author text. */
function extractVerbatim(
  text: string,
  render: (inner: string) => string,
  vault: Vault,
): string {
  const lines = text.split("\n");
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    if (/^[\t ]*~[\t ]+\S/.test(lines[i])) {
      const chunk: string[] = [];
      while (i < lines.length && /^[\t ]*~[\t ]+\S/.test(lines[i])) {
        chunk.push(lines[i].replace(/^[\t ]*~[\t ]+/, ""));
        i += 1;
      }
      out.push("");
      out.push(
        vault.stash(
          `<blockquote class="verbatim"><div class="verbatim__body">${render(
            chunk.join("\n"),
          )}</div><span class="verbatim__note">verbatim</span></blockquote>`,
        ),
      );
      out.push("");
      continue;
    }
    out.push(lines[i]);
    i += 1;
  }
  return out.join("\n");
}

/**
 * `- Q:: ...` in a list, `> D:: ...` in a quote. Breaking the list or quote
 * apart would read worse than the note does, so these are set inline instead
 * — still marked, still indexed.
 */
function inlineMarkers(text: string, markers: Marker[]): string {
  let n = markers.length;
  return text
    .split("\n")
    .map((line) => {
      const m = parseMarkerLine(line);
      if (!m || m.block) return line;
      const k = m.kind;
      const id = `mk-${k.toLowerCase()}-i${n++}`;
      markers.push({ id, kind: k, text: plainPreview(m.rest) });
      return `${m.prefix}<span class="marker-inline marker-inline--${k.toLowerCase()}" id="${id}" title="${MARKER_META[k].label}">${
        MARKER_META[k].glyph
      } ${k}</span> ${m.rest}`;
    })
    .join("\n");
}

/** Stage one: untrusted HTML with formula placeholders. Needs no DOM. */
export function parseNote(raw: string, ctx: RenderContext): ParsedNote {
  const { body, frontmatter } = stripFrontmatter(raw);
  const vault = new Vault("v" + nonce());
  const inline = new Vault("i" + nonce());
  const math = new MathTable("m" + nonce());
  const headings: Heading[] = [];
  const markers: Marker[] = [];
  const links: string[] = [];
  const mathPattern = () =>
    new RegExp(`${OPEN}${math.tag}(\\d+)${CLOSE}`, "g");
  // Formulas in headings and previews read as their TeX source.
  const asText = (s: string) =>
    s.replace(mathPattern(), (_m, i) => math.items[Number(i)]?.tex ?? "");

  const parser = new Marked({ gfm: true, breaks: false });
  parser.use(markedFootnote());
  const ids = new Set<string>();
  parser.use({
    renderer: {
      heading(
        this: { parser: { parseInline: (t: Tokens.Generic[]) => string } },
        token: Tokens.Heading,
      ): string {
        const { tokens, depth } = token;
        const text = this.parser.parseInline(tokens);
        const plain = decodeEntities(asText(text).replace(/<[^>]+>/g, ""));
        const initial = slugify(plain) || `h-${headings.length}`;
        let id = initial;
        for (let n = 2; ids.has(id); n++) id = initial + "-" + n;
        ids.add(id);
        headings.push({ id, depth, text: plain });
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">§</a>${text}</h${depth}>\n`;
      },
    },
  });

  const toHtml = (src: string, depth = 0): string => {
    let t = src;
    if (depth < 3) {
      t = extractCallouts(
        t,
        (inner) => toHtml(inner, depth + 1),
        (inner) => parser.parseInline(inlineRewrites(inner, ctx, links), { async: false }) as string,
        vault,
      );
      t = extractMarkers(
        t,
        (inner) => toHtml(inner, depth + 1),
        vault,
        markers,
      );
      t = extractVerbatim(t, (inner) => toHtml(inner, depth + 1), vault);
    }
    t = inlineMarkers(t, markers);
    t = inlineRewrites(t, ctx, links);
    return parser.parse(t, { async: false }) as string;
  };

  // Footnote definitions belong to the whole note. Hoisted to its end, they
  // cannot be swallowed by a marker block (a final POST:: owns everything
  // written flush beneath it) and are rendered once, as the note's footnotes.
  const hoistFootnotes = (src: string) => {
    const keep: string[] = [];
    const notes: string[] = [];
    const lines = src.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (/^\[\^[^\]\s]+\]:/.test(lines[i])) {
        notes.push(lines[i]);
        while (i + 1 < lines.length && /^(?: {2,}|\t)\S/.test(lines[i + 1])) notes.push(lines[++i]);
      } else keep.push(lines[i]);
    }
    return notes.length ? keep.join("\n") + "\n\n" + notes.join("\n") + "\n" : src;
  };
  const html = inline
    .restoreInline(vault.restore(toHtml(hoistFootnotes(protect(body, vault, math, inline)))))
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, "</table></div>");
  for (const m of markers) m.text = asText(m.text);
  return {
    html,
    frontmatter,
    headings,
    markers,
    links,
    math: math.items,
    token: (i) => `${OPEN}${math.tag}${i}${CLOSE}`,
    tokenPattern: mathPattern(),
  };
}

// Everything KaTeX 0.16+ emits with trust disabled (verified against a corpus
// of radicals, fractions, matrices, arrows, braces, accents, cancel, colour
// and errors). Nothing else survives in a formula.
const KATEX_TAGS = [
  "span", "svg", "path", "line",
  "math", "semantics", "annotation", "mrow", "mi", "mn", "mo", "mtext",
  "mspace", "msqrt", "mroot", "mfrac", "msub", "msup", "msubsup", "munder",
  "mover", "munderover", "mtable", "mtr", "mtd", "mlabeledtr", "mstyle",
  "mpadded", "mphantom", "menclose", "mmultiscripts", "mprescripts", "none",
];
const KATEX_ATTRS = [
  "class", "style", "aria-hidden", "title", "xmlns", "width", "height",
  "viewBox", "preserveAspectRatio", "d", "x1", "x2", "y1", "y2",
  "stroke-width", "encoding", "display", "mathvariant", "mathcolor",
  "mathbackground", "stretchy", "fence", "separator", "lspace", "rspace",
  "minsize", "maxsize", "symmetric", "movablelimits", "accent",
  "accentunder", "displaystyle", "scriptlevel", "linethickness",
  "columnalign", "columnlines", "columnspacing", "rowspacing", "rowlines",
  "notation", "voffset", "depth",
];
const KATEX_STYLE = new Set([
  "border-bottom-width", "border-right-style", "border-right-width",
  "border-style", "border-top-width", "border-width", "bottom", "color",
  "height", "left", "margin", "margin-left", "margin-right", "min-width",
  "padding-left", "position", "top", "vertical-align", "width",
  "background-color", "border-color", "border-bottom-style",
  "border-top-style",
]);
const STYLE_VALUE = /^(?:[#\w.%\s,+-]+|rgba?\([\d\s.,%]+\))$/;

const SLOT = "data-nf-math";
function katexFragment(html: string, extraAttr: string[] = []): DocumentFragment {
  DOMPurify.addHook("uponSanitizeAttribute", katexStyleHook);
  try {
    return DOMPurify.sanitize(html, {
      RETURN_DOM_FRAGMENT: true,
      ALLOWED_TAGS: KATEX_TAGS,
      // No URL-bearing attribute (href, src, xlink:href) is in the list, so
      // formulas cannot link or load anything.
      ALLOWED_ATTR: [...KATEX_ATTRS, ...extraAttr],
      ALLOW_DATA_ATTR: false,
    });
  } finally {
    DOMPurify.removeHook("uponSanitizeAttribute");
  }
}

/**
 * Sanitize every formula of a note in one pass: each formula is wrapped in a
 * numbered slot, the whole batch goes through the KaTeX allowlist once, and
 * the slots are read back. If any slot is not a top-level element afterwards
 * (malformed output nesting one formula inside another), fall back to
 * sanitizing formulas one by one.
 */
function katexBatch(formulas: { html: string }[], used: number[]): Map<number, DocumentFragment> {
  const out = new Map<number, DocumentFragment>();
  if (!used.length) return out;
  const batch = katexFragment(used.map((i) => `<span ${SLOT}="${i}">${formulas[i].html}</span>`).join(""), [SLOT]);
  const slots = [...batch.children];
  const ok =
    slots.length === used.length &&
    slots.every((el, k) => el.getAttribute(SLOT) === String(used[k]) && !el.querySelector(`[${SLOT}]`));
  if (!ok) {
    for (const i of used) out.set(i, katexFragment(formulas[i].html));
    return out;
  }
  for (const el of slots) {
    const f = document.createDocumentFragment();
    f.append(...el.childNodes);
    out.set(Number(el.getAttribute(SLOT)), f);
  }
  return out;
}

function katexStyleHook(_node: Element, data: { attrName: string; attrValue: string; keepAttr: boolean }) {
  if (data.attrName !== "style") return;
  const safe = data.attrValue
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .every((decl) => {
      const colon = decl.indexOf(":");
      return (
        colon > 0 &&
        KATEX_STYLE.has(decl.slice(0, colon).trim().toLowerCase()) &&
        STYLE_VALUE.test(decl.slice(colon + 1).trim())
      );
    });
  if (!safe) data.keepAttr = false;
}

/** Timings of recent renders, for profiling (read by performance tests). */
export const STAGES: { parse: number; sanitize: number; katex: number; place: number }[] = [];
(globalThis as { __nfStages?: typeof STAGES }).__nfStages = STAGES;

/**
 * A note whose prose has been sanitized and placed in a detached element.
 * Formulas start as `.math-pending` spans holding their TeX source and are
 * replaced by verified KaTeX output by `hydrate`, in batches, so a long note
 * can be shown and read before every formula has been typeset.
 */
export interface PreparedNote extends RenderedNote {
  root: HTMLElement;
  math: ParsedNote["math"];
  /** Formulas still waiting for KaTeX output. */
  pending: () => number;
}

const PENDING = "math-pending";

/** Stage two, part one: sanitize prose; formulas become pending spans. Requires a DOM. */
export function prepareNote(raw: string, ctx: RenderContext): PreparedNote {
  const t0 = performance.now();
  const parsed = parseNote(raw, ctx);
  const t1 = performance.now();
  const fragment = DOMPurify.sanitize(parsed.html, {
    RETURN_DOM_FRAGMENT: true,
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      "form",
      "input",
      "button",
      "audio",
      "video",
      "source",
      "style",
      "iframe",
    ],
    FORBID_ATTR: ["srcset", "background", "ping", "style"],
  });
  for (const img of fragment.querySelectorAll("img")) {
    const url = img.getAttribute("src") ?? "";
    if (
      !ctx.figure ||
      !url.startsWith(ctx.base + "/figures/") ||
      url.includes("..")
    )
      img.remove();
  }
  for (const link of fragment.querySelectorAll("a[href]")) {
    const href = link.getAttribute("href") ?? "";
    if (
      !(
        href.startsWith("#") ||
        (href.startsWith(ctx.base + "/") &&
          !href.startsWith("//") &&
          !href.includes("\\")) ||
        /^https:\/\//i.test(href)
      )
    )
      link.removeAttribute("href");
    else if (/^https:/i.test(href)) link.setAttribute("rel", "noopener noreferrer");
  }

  // A placeholder in an attribute (alt text, a title) reads as TeX source.
  const source = (s: string) =>
    s.replace(new RegExp(parsed.tokenPattern.source, "g"), (_m, i) => parsed.math[Number(i)]?.tex ?? "");
  for (const el of fragment.querySelectorAll("*"))
    for (const attr of [...el.attributes])
      if (attr.value.includes(OPEN)) el.setAttribute(attr.name, source(attr.value));

  // In text, a placeholder becomes a pending span that shows its TeX source.
  // Each index is placed once.
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode())
    if ((n as Text).data.includes(OPEN)) texts.push(n as Text);
  const placed = new Set<number>();
  for (const node of texts) {
    const parts = node.data.split(new RegExp(parsed.tokenPattern.source, "g"));
    const replacement = document.createDocumentFragment();
    parts.forEach((part, i) => {
      if (i % 2 === 0) {
        if (part) replacement.append(part);
        return;
      }
      const k = Number(part);
      const formula = parsed.math[k];
      if (!formula || placed.has(k)) return;
      placed.add(k);
      const span = document.createElement("span");
      span.className = PENDING + (formula.display ? " " + PENDING + "--display" : "");
      span.dataset.nfM = String(k);
      span.textContent = formula.tex;
      replacement.append(span);
    });
    node.replaceWith(replacement);
  }
  const root = document.createElement("div");
  root.className = "prose-body";
  root.append(fragment);
  STAGES.push({ parse: t1 - t0, sanitize: performance.now() - t1, katex: 0, place: 0 });
  return {
    root,
    html: "",
    math: parsed.math,
    frontmatter: parsed.frontmatter,
    headings: parsed.headings,
    markers: parsed.markers,
    links: parsed.links,
    pending: () => root.getElementsByClassName(PENDING).length,
  };
}

/** Finish small notes before paint and leave larger notes to the progressive renderer. */
export function firstPaintMathLimit(pending: number): number {
  return pending <= 150 ? pending : 60;
}

/**
 * Stage two, part two: typeset pending formulas. `first` are typeset before
 * any others (for example, those on screen); then document order, until
 * `limit` formulas are done. Returns the number typeset.
 */
export function hydrate(note: Pick<PreparedNote, "root" | "math">, limit = Infinity, first: Element[] = []): number {
  const t0 = performance.now();
  const live = note.root.getElementsByClassName(PENDING);
  const chosen = new Set<Element>();
  for (const el of first) if (chosen.size < limit && el.classList.contains(PENDING) && note.root.contains(el)) chosen.add(el);
  for (let i = 0; i < live.length && chosen.size < limit; i++) chosen.add(live[i]);
  if (!chosen.size) return 0;
  const spans = [...chosen];
  const index = spans.map((el) => Number((el as HTMLElement).dataset.nfM));
  const sanitized = katexBatch(note.math, index.filter((i) => note.math[i]));
  spans.forEach((el, k) => {
    const formula = sanitized.get(index[k]);
    if (formula) el.replaceWith(formula);
    else el.remove();
  });
  const last = STAGES.at(-1);
  if (last) last.katex += performance.now() - t0;
  return spans.length;
}

/** Both parts of stage two at once: the complete, sanitized HTML. */
export function renderNote(raw: string, ctx: RenderContext): RenderedNote {
  const note = prepareNote(raw, ctx);
  hydrate(note);
  const { root, math, pending, ...rest } = note;
  void math;
  void pending;
  return { ...rest, html: root.innerHTML };
}
