// Session-scoped scroll memory, keyed by history entry. A position is stored
// as an anchor (the first identified element at the top of the viewport, plus
// its offset) and a plain y fallback, because a long reading's height can
// change while formulas are typeset.
const KEY = "nf-positions";
type Spot = { y: number; id?: string; offset?: number };

function all(): Record<string, Spot> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function savePosition(key: string) {
  const spot: Spot = { y: scrollY };
  // The heading or block being read: the last visible one at or above a third
  // of the viewport (headings inside skipped or hidden blocks have no box).
  const marks = document.querySelectorAll<HTMLElement>(
    ".prose-body :is(h1, h2, h3, h4, h5, h6)[id], .prose-body .block-anchor[id], [data-anchor]",
  );
  let best: HTMLElement | null = null;
  for (const el of marks) {
    if (!el.getClientRects().length) continue;
    const top = el.getBoundingClientRect().top;
    if (top <= innerHeight / 3) best = el;
    else break;
  }
  if (best) {
    spot.id = best.id || best.dataset.anchor;
    spot.offset = Math.round(best.getBoundingClientRect().top);
  }
  const map = all();
  map[key] = spot;
  const keys = Object.keys(map);
  if (keys.length > 80) delete map[keys[0]];
  try {
    sessionStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    /* storage may be full or unavailable */
  }
}

/** Restore a stored position; returns false if there is none or its anchor is not on the page yet. */
export function restorePosition(key: string): boolean {
  const spot = all()[key];
  if (!spot) return false;
  if (spot.id) {
    const el = document.getElementById(spot.id) ?? document.querySelector<HTMLElement>(`[data-anchor="${CSS.escape(spot.id)}"]`);
    if (!el) return false;
    scrollTo(0, scrollY + el.getBoundingClientRect().top - (spot.offset ?? 0));
    return true;
  }
  if (document.documentElement.scrollHeight < spot.y + innerHeight / 2) return false;
  scrollTo(0, spot.y);
  return true;
}

export const hasPosition = (key: string) => Boolean(all()[key]);
