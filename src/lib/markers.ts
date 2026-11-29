/**
 * Research markers and the single grammar that recognizes them. The public
 * renderer, the private reader and the private indexer all import this module,
 * so a marker is either recognized everywhere or nowhere.
 *
 * A marker is `KIND::` at the start of a line's content. The content may be
 * preceded by indentation, blockquote markers (`>`), one list bullet (`-`, `*`,
 * `+`, `1.` or `1)`) and a task box (`[ ]`, `[x]`). Markers inside fenced code,
 * inline code and Obsidian comments (`%% … %%`) are not markers.
 */
export const MARKER_KINDS = [
  "PRE",
  "O",
  "D",
  "H",
  "Q",
  "A",
  "C",
  "POST",
] as const;

export type MarkerKind = (typeof MARKER_KINDS)[number];

export interface MarkerMeta {
  label: string;
  /** What the marker means, shown in the notation legend and on hover. */
  gloss: string;
  glyph: string;
}

export const MARKER_META: Record<MarkerKind, MarkerMeta> = {
  PRE: { label: "Before reading", gloss: "What I expected going in", glyph: "⌐" },
  POST: { label: "After reading", gloss: "What changed in my world model", glyph: "¬" },
  D: { label: "Deduction", gloss: "What I take to follow", glyph: "∴" },
  Q: { label: "Open question", gloss: "Unresolved", glyph: "?" },
  A: { label: "Attack", gloss: "Where I disagree", glyph: "×" },
  C: { label: "Connection", gloss: "Link to another paper or idea", glyph: "⇄" },
  H: { label: "Hypothesis", gloss: "A guess I am willing to defend", glyph: "△" },
  O: { label: "Observation", gloss: "Noted, not yet interpreted", glyph: "·" },
};

export interface Marker {
  id: string;
  kind: MarkerKind;
  /** Plain-text preview for indexes and rails. */
  text: string;
}

const KIND = MARKER_KINDS.join("|");
// indentation, blockquotes, optional bullet, optional task box
const PREFIX = String.raw`[\t ]*(?:>[\t ]?)*[\t ]*(?:(?:[-*+]|\d{1,9}[.)])[\t ]+(?:\[[ xX]\][\t ]+)?)?`;
const LINE = new RegExp(String.raw`^(${PREFIX})(${KIND})::[\t ]*(.*)$`);

export interface MarkerLine {
  /** Everything before the kind, e.g. `  - ` or `> `. */
  prefix: string;
  kind: MarkerKind;
  rest: string;
  /** True when the prefix is only indentation: the marker opens a block. */
  block: boolean;
}

export function parseMarkerLine(line: string): MarkerLine | null {
  const m = LINE.exec(line);
  if (!m) return null;
  return {
    prefix: m[1],
    kind: m[2] as MarkerKind,
    rest: m[3],
    block: /^[\t ]*$/.test(m[1]),
  };
}

export function markerKindAt(line: string): MarkerKind | null {
  return parseMarkerLine(line)?.kind ?? null;
}

const FENCE = /^[\t ]*(`{3,}|~{3,})/;

/**
 * Replace code and Obsidian comments with blank space while keeping line
 * numbers, so line-based scanners see only prose.
 */
export function maskNonProse(text: string): string {
  const lines = text.split("\n");
  let fence: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const open = FENCE.exec(lines[i]);
    if (fence) {
      if (open && open[1][0] === fence[0] && open[1].length >= fence.length)
        fence = null;
      lines[i] = "";
    } else if (open) {
      fence = open[1];
      lines[i] = "";
    }
  }
  return lines
    .join("\n")
    .replace(/%%[\s\S]*?(?:%%|$)/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/`[^`\n]*`/g, (m) => " ".repeat(m.length));
}

/** Marker kinds present in a note, in reading order of first appearance. */
export function scanMarkers(text: string): MarkerKind[] {
  const kinds: MarkerKind[] = [];
  for (const line of maskNonProse(text).split("\n")) {
    const kind = markerKindAt(line);
    if (kind && !kinds.includes(kind)) kinds.push(kind);
  }
  return kinds;
}
