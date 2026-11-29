// Citation lineage as explicit paths. A path is a sequence of documented
// citations, each one checkable on its own; reachability alone is never shown
// as a relationship.

export type Edge = { source: string; target: string };
export type Direction = "references" | "citedBy";

/** A chain of edges, oriented from the starting paper outward. */
export interface Path<E extends Edge = Edge> {
  /** Papers in order, starting with the origin. */
  nodes: string[];
  /** The citation behind each step; `edges[i]` joins `nodes[i]` and `nodes[i+1]`. */
  edges: E[];
}

export const edgeKey = (e: Edge) => `${e.source}~${e.target}`;

/**
 * Every simple path from `origin`, following citations toward older work
 * (`references`) or toward newer work (`citedBy`). Cycles are cut because a
 * node is never revisited within one path; the release validator rejects
 * cyclic citation data anyway. Enumeration is bounded so a dense future
 * catalogue cannot hang the page: `truncated` reports when a bound was hit.
 */
export function paths<E extends Edge>(
  edges: E[],
  origin: string,
  direction: Direction,
  { maxDepth = 6, maxPaths = 200 } = {},
): { paths: Path<E>[]; truncated: boolean } {
  const out: Path<E>[] = [];
  let truncated = false;
  const step = (e: E) => (direction === "references" ? e.source : e.target);
  const next = (e: E) => (direction === "references" ? e.target : e.source);
  const walk = (nodes: string[], via: E[]) => {
    const here = nodes[nodes.length - 1];
    for (const e of edges) {
      if (step(e) !== here || nodes.includes(next(e))) continue;
      if (out.length >= maxPaths) {
        truncated = true;
        return;
      }
      const path = { nodes: [...nodes, next(e)], edges: [...via, e] };
      out.push(path);
      if (path.edges.length < maxDepth) walk(path.nodes, path.edges);
      else if (edges.some((f) => step(f) === next(e))) truncated = true;
    }
  };
  walk([origin], []);
  return { paths: out, truncated };
}

/** Direct neighbours and indirect paths, grouped by the paper they reach. */
export function lineage<E extends Edge>(
  edges: E[],
  origin: string,
  direction: Direction,
) {
  const { paths: all, truncated } = paths(edges, origin, direction);
  const direct = all.filter((p) => p.edges.length === 1).map((p) => p.edges[0]);
  const directIds = new Set(direct.map((e) => (direction === "references" ? e.target : e.source)));
  const indirect = new Map<string, Path<E>[]>();
  for (const p of all) {
    if (p.edges.length < 2) continue;
    const end = p.nodes[p.nodes.length - 1];
    indirect.set(end, [...(indirect.get(end) ?? []), p]);
  }
  return {
    direct,
    /** Papers reached only through intermediate citations, or also directly. */
    indirect: [...indirect].map(([paper, routes]) => ({
      paper,
      routes: routes.sort((a, b) => a.edges.length - b.edges.length),
      alsoDirect: directIds.has(paper),
    })),
    truncated,
  };
}

/** Papers reachable in one direction, nearest first (for compatibility). */
export function trace(edges: Edge[], id: string, reverse = false) {
  const { paths: all } = paths(edges, id, reverse ? "citedBy" : "references");
  const best = new Map<string, number>();
  for (const p of all) {
    const end = p.nodes[p.nodes.length - 1];
    best.set(end, Math.min(best.get(end) ?? Infinity, p.edges.length));
  }
  return [...best].sort((a, b) => a[1] - b[1]).map(([id]) => id);
}
