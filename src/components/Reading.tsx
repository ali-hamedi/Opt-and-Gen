import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { firstPaintMathLimit, hydrate, prepareNote, type PreparedNote, type RenderContext } from "../lib/markdown.ts";
import "katex/dist/katex.min.css";

// A prepared note owns a detached DOM tree. Returning to a note re-attaches
// the same tree, with every formula it already typeset, instead of parsing
// and sanitizing again. Entries are keyed by a digest of the source and the
// rendering context, and the least recently used are dropped.
const CACHE = new Map<string, PreparedNote>();
const LIMIT = 8;
function digest(s: string): string {
  // FNV-1a over the string, combined with its length; used only as a cache key.
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36) + ":" + s.length;
}

export function prepared(raw: string, context: RenderContext, key: string): PreparedNote {
  const k = digest(raw) + "|" + context.base + "|" + key;
  const hit = CACHE.get(k);
  if (hit) {
    CACHE.delete(k);
    CACHE.set(k, hit); // most recently used last
    return hit;
  }
  performance.mark("nf-render-start");
  const note = prepareNote(raw, context);
  performance.measure("nf-render", "nf-render-start");
  CACHE.set(k, note);
  if (CACHE.size > LIMIT) CACHE.delete(CACHE.keys().next().value!);
  return note;
}

/**
 * `cacheKey` must change whenever `context` would resolve links differently;
 * the prepared note is reused otherwise, even if the context object is new.
 */
export function useNote(raw: string, context: RenderContext, cacheKey = ""): PreparedNote {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- context identity is deliberately ignored; cacheKey stands for it
  return useMemo(() => prepared(raw, context, cacheKey), [raw, cacheKey, context.base]);
}

// Formulas typeset before the note is first shown; the rest follow in short
// tasks, those near the viewport first, so a long note never blocks input.
const BUDGET_MS = 40;

/**
 * Shows a prepared note. Formulas still pending are typeset in the
 * background; `onSettled` runs once none remain. Clicks on internal links are
 * passed to `onNavigate` (a path without the base), and same-page anchors
 * scroll smoothly and are recorded in history.
 */
export function NoteBody({
  note,
  base,
  onNavigate,
  onSettled,
  className = "prose",
}: {
  note: PreparedNote;
  base: string;
  onNavigate?: (path: string) => void;
  onSettled?: () => void;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const settled = useRef(onSettled);
  useLayoutEffect(() => {
    settled.current = onSettled;
  });
  useLayoutEffect(() => {
    const el = host.current!;
    el.replaceChildren(note.root);
    hydrate(note, firstPaintMathLimit(note.pending()));
    performance.mark("nf-shown");
    const finish = () => {
      performance.mark("nf-settled");
      settled.current?.();
    };
    if (!note.pending()) {
      finish();
      return;
    }
    let timer = 0;
    let cancelled = false;
    const near = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) near.add(e.target);
      },
      { rootMargin: "1200px 0px" },
    );
    for (const p of note.root.querySelectorAll(".math-pending")) io.observe(p);
    const step = () => {
      if (cancelled) return;
      const start = performance.now();
      while (note.pending() && performance.now() - start < BUDGET_MS) {
        const first = [...near];
        near.clear();
        hydrate(note, 64, first);
      }
      if (note.pending()) timer = window.setTimeout(step, 0);
      else {
        io.disconnect();
        finish();
      }
    };
    timer = window.setTimeout(step, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      io.disconnect();
    };
  }, [note]);
  return (
    <article
      ref={host}
      className={className}
      onClick={(e) => {
        const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
        if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        const href = a.getAttribute("href") ?? "";
        if (href.startsWith("#")) {
          const target = document.getElementById(decodeURIComponent(href.slice(1)));
          if (!target) return;
          e.preventDefault();
          history.pushState(history.state, "", href);
          target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
          target.classList.add("is-target");
          setTimeout(() => target.classList.remove("is-target"), 1600);
        } else if (a.dataset.internal && onNavigate && href.startsWith(base + "/")) {
          e.preventDefault();
          onNavigate(href.slice(base.length));
        }
      }}
    />
  );
}

/** The workspace reader: contents beside the note. */
function Reading({ raw, context, cacheKey = "" }: { raw: string; context: RenderContext; cacheKey?: string }) {
  const note = useNote(raw, context, cacheKey);
  useEffect(() => {
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }, [note]);
  const contents = note.headings.filter((h) => h.depth <= 3);
  return (
    <div className={contents.length > 1 ? "reading" : "reading reading--single"}>
      {contents.length > 1 ? (
        <details open className="contents">
          <summary>Contents</summary>
          {contents.map((h) => (
            <a key={h.id} href={"#" + h.id} className={"depth-" + h.depth}>
              {h.text}
            </a>
          ))}
        </details>
      ) : null}
      <NoteBody note={note} base={context.base} />
    </div>
  );
}

export default memo(Reading, (a, b) => a.raw === b.raw && a.cacheKey === b.cacheKey && a.context.base === b.context.base);
