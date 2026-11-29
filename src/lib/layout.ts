// A deterministic timeline layout for the citation graph.
//
// Columns are the distinct publication years, oldest on the left, so every
// citation arrow points leftward, back in time. Empty years are elided and
// marked as axis breaks rather than drawn as empty space. Papers joined by a
// recorded citation occupy the upper band; papers with no recorded citation
// in this collection sit in a separate lower band, so the diagram never
// implies a connection that the evidence does not contain.

export interface LayoutPaper {
  id: string;
  year: number;
}
export interface LayoutEdge {
  source: string;
  target: string;
}

export interface Placement {
  col: number;
  row: number;
  band: "linked" | "unlinked";
}

export interface Timeline {
  years: number[];
  /** Index of each column that follows a gap of one or more empty years. */
  breaks: number[];
  rows: number;
  /** Row index where the unlinked band starts, or null if every paper is linked. */
  unlinkedRow: number | null;
  place: Record<string, Placement>;
}

export function timeline(papers: LayoutPaper[], edges: LayoutEdge[]): Timeline {
  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);
  const col = new Map(years.map((y, i) => [y, i]));
  const breaks = years.flatMap((y, i) => (i > 0 && y - years[i - 1] > 1 ? [i] : []));
  const byId = new Map(papers.map((p) => [p.id, p]));
  const order = [...papers].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
  const neighbours = new Map<string, string[]>(papers.map((p) => [p.id, []]));
  for (const e of edges) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    neighbours.get(e.source)!.push(e.target);
    neighbours.get(e.target)!.push(e.source);
  }

  // Connected components, in order of their earliest paper.
  const seen = new Set<string>();
  const components: string[][] = [];
  for (const p of order) {
    if (seen.has(p.id) || !neighbours.get(p.id)!.length) continue;
    const comp = [p.id];
    seen.add(p.id);
    for (let i = 0; i < comp.length; i++)
      for (const n of neighbours.get(comp[i])!)
        if (!seen.has(n)) {
          seen.add(n);
          comp.push(n);
        }
    components.push(comp.sort((a, b) => byId.get(a)!.year - byId.get(b)!.year || a.localeCompare(b)));
  }

  // Within a component, place oldest first. Each paper takes the free row in
  // its column closest to the median row of its already-placed neighbours.
  const place: Record<string, Placement> = {};
  const occupied = new Set<string>(); // `${col}:${row}`
  let rows = 0;
  for (const comp of components) {
    const local: Record<string, number> = {};
    const used = new Set<string>();
    for (const id of comp) {
      const c = col.get(byId.get(id)!.year)!;
      const placed = neighbours.get(id)!.filter((n) => n in local).map((n) => local[n]).sort((a, b) => a - b);
      const want = placed.length ? placed[Math.floor((placed.length - 1) / 2)] : 0;
      let row = want;
      for (let d = 0; used.has(`${c}:${row}`); d++)
        row = want + (d % 2 === 0 ? d / 2 + 1 : -(d + 1) / 2);
      local[id] = row;
      used.add(`${c}:${row}`);
    }
    const min = Math.min(...Object.values(local));
    for (const id in local) local[id] -= min;
    // Pack the component into the first row offset where none of its cells,
    // or the column span between them, collide with earlier components.
    const cells = comp.map((id) => [col.get(byId.get(id)!.year)!, local[id]] as const);
    const lo = Math.min(...cells.map(([c]) => c));
    const hi = Math.max(...cells.map(([c]) => c));
    const height = Math.max(...cells.map(([, r]) => r)) + 1;
    let offset = 0;
    const clashes = (o: number) => {
      for (let r = 0; r < height; r++)
        for (let c = lo; c <= hi; c++) if (occupied.has(`${c}:${r + o}`)) return true;
      return false;
    };
    while (clashes(offset)) offset++;
    for (let r = 0; r < height; r++) for (let c = lo; c <= hi; c++) occupied.add(`${c}:${r + offset}`);
    for (const id of comp) place[id] = { col: col.get(byId.get(id)!.year)!, row: local[id] + offset, band: "linked" };
    rows = Math.max(rows, offset + height);
  }

  const unlinked = order.filter((p) => !place[p.id]);
  const unlinkedRow = unlinked.length ? rows : null;
  const stack = new Map<number, number>();
  for (const p of unlinked) {
    const c = col.get(p.year)!;
    const r = stack.get(c) ?? 0;
    stack.set(c, r + 1);
    place[p.id] = { col: c, row: rows + r, band: "unlinked" };
  }
  rows += Math.max(0, ...stack.values());
  return { years, breaks, rows, unlinkedRow, place };
}

export interface Point {
  x: number;
  y: number;
}

export const NODE_H = 70;
export const LABEL_W = 44;
export const LABEL_H = 24;
export const CONCEPT_W = 176;
export const CONCEPT_H = 40;

interface LaneLink {
  paper: string;
  concept: string;
}

/** Use separate horizontal tracks beneath each citing row. Vertical approaches
 * to a cited paper or concept stay in the gutters beside year columns. */
export function focusedLayout(
  papers: LayoutPaper[],
  edges: LayoutEdge[],
  availableWidth: number,
  concepts: { id: string }[] = [],
  links: LaneLink[] = [],
) {
  const grid = timeline(papers, edges);
  const columns = Math.max(1, grid.years.length);
  const width = Math.max(availableWidth, columns * 172, concepts.length * (CONCEPT_W + 12));
  const colW = width / columns;
  const nodeW = Math.min(204, colW * 0.76);
  const tracks = Array<number>(grid.rows).fill(0);
  const slots = edges.map((e) => tracks[grid.place[e.source].row]++);
  let bottom = 40;
  const rowY = tracks.map((count) => {
    const y = bottom + NODE_H / 2;
    bottom += NODE_H + 16 + Math.max(1, count) * (LABEL_H + 12);
    return y;
  });
  const at = (id: string): Point => {
    const { col, row } = grid.place[id];
    return { x: (col + 0.5) * colW, y: rowY[row] };
  };

  // Spread ports along each side and give each approach its own gutter line.
  const ports = new Map<string, number>();
  function reserve(group: string) {
    const index = (ports.get(group) ?? 0) + 1;
    ports.set(group, index);
    return () => index / (ports.get(group)! + 1);
  }
  function approach(id: string, side: number) {
    const p = at(id);
    const port = reserve("side/" + id + "/" + side);
    const gutter = reserve("gutter/" + grid.place[id].col + "/" + side);
    return () => ({
      x: p.x + (side * nodeW) / 2,
      y: p.y + (port() - 0.5) * (NODE_H - 14),
      rail: p.x + side * (nodeW / 2 + 4 + gutter() * ((colW - nodeW) / 2 - 8)),
    });
  }
  const citations = edges.map((edge, i) => {
    const a = at(edge.source);
    const b = at(edge.target);
    const direction = b.x >= a.x ? 1 : -1;
    const end = approach(edge.target, a.x === b.x ? direction : -direction);
    const stem = reserve("stem/" + edge.source + "/" + direction);
    return () => {
      const port = end();
      const x = a.x - direction * (LABEL_W / 2 + 6 + stem() * (nodeW / 2 - LABEL_W / 2 - 14));
      const y = a.y + NODE_H / 2 + 8 + (slots[i] + 0.5) * (LABEL_H + 12);
      const label = { x: a.x, y };
      // Break the shaft at the two ends of its numbered button.
      const paths = [
        [
          { x, y: a.y + NODE_H / 2 },
          { x, y },
          { x: a.x - (direction * LABEL_W) / 2, y },
        ],
        [
          { x: a.x + (direction * LABEL_W) / 2, y },
          { x: port.rail, y },
          { x: port.rail, y: port.y },
          { x: port.x, y: port.y },
        ],
      ];
      return { label, paths };
    };
  });
  const conceptX = (i: number) => ((i + 0.5) * width) / concepts.length;
  const laneY = bottom + links.length * 6 + 36;
  const editorial = links.map((link, i) => {
    const tx = conceptX(concepts.findIndex((c) => c.id === link.concept));
    const start = approach(link.paper, tx >= at(link.paper).x ? 1 : -1);
    const port = reserve("concept/" + link.concept);
    return () => {
      const p = start();
      const track = bottom + i * 6;
      const x = tx + (port() - 0.5) * 56;
      return [
        { x: p.x, y: p.y },
        { x: p.rail, y: p.y },
        { x: p.rail, y: track },
        { x, y: track },
        { x, y: laneY - CONCEPT_H / 2 },
      ];
    };
  });
  return {
    grid,
    width,
    colW,
    nodeW,
    at,
    bottom,
    laneY,
    conceptX,
    height: concepts.length ? laneY + 24 : bottom,
    citations: citations.map((draw) => draw()),
    editorial: editorial.map((draw) => draw()),
  };
}
