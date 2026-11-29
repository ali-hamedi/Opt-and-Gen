// Where a reader came from, per history entry, so a paper page can offer
// "Back to Graph · LMC neighbourhood" even after Back and Forward.
import { conceptById, paperById, QUESTIONS } from "../data/catalogue";

const KEY = "nf-from";
export type From = { href: string; label: string };

function read(): Record<string, From> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** A short name for a location, e.g. "the graph · Lottery Ticket Hypothesis". */
export function describe(pathname: string, search: string, hash: string): string | null {
  const q = new URLSearchParams(search);
  if (pathname === "/graph") {
    const p = paperById.get(q.get("p") ?? "");
    return p ? `the graph · ${p.shortTitle}` : q.get("c") ? "the concept graph" : "the graph";
  }
  if (pathname === "/hub") {
    const question = QUESTIONS.find((x) => "#" + x.id === hash);
    return question ? `the Hub · ${question.title}` : "the Hub";
  }
  if (pathname === "/notes") return "Notes";
  if (pathname === "/papers") return search ? "the filtered papers" : null;
  if (pathname === "/") return "Home";
  const concept = /^\/concepts\/([^/]+)$/.exec(pathname);
  if (concept) return conceptById.get(concept[1])?.title ?? null;
  const m = /^\/papers\/([^/]+)$/.exec(pathname);
  if (m) return paperById.get(m[1])?.shortTitle ?? null;
  return null;
}

export function recordFrom(key: string, prev: { pathname: string; search: string; hash: string }) {
  const label = describe(prev.pathname, prev.search, prev.hash);
  if (!label) return;
  const map = read();
  map[key] = { href: prev.pathname + prev.search + prev.hash, label };
  const keys = Object.keys(map);
  if (keys.length > 100) delete map[keys[0]];
  try {
    sessionStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    /* unavailable */
  }
}

export const fromFor = (key: string): From | null => read()[key] ?? null;
