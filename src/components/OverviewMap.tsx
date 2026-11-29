import { useMemo, useState, type KeyboardEvent } from "react";
import { LENSES, PAPERS, RELATIONS, YEARS, type Paper } from "../data/catalogue";
import { edgeKey } from "../lib/lineage";
import { useWidth } from "./Diagram";

const ROW_PAD = 30;
const DOT_GAP = 19;
const LEFT = 150; // lens labels

/**
 * The whole corpus at a glance: research lenses down the side, years across.
 * Each paper is a point in its primary lens; citations are drawn only for the
 * paper under the pointer or keyboard focus, so the overview never becomes a
 * hairball. Selecting a point opens its focused timeline.
 */
export default function OverviewMap({ lens, from, to, onSelect }: { lens: string; from: number; to: number; onSelect: (id: string) => void }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<string | null>(null);
  const years = YEARS.filter((y) => y >= from && y <= to);
  const visible = PAPERS.filter((p) => p.year >= from && p.year <= to);
  const degree = useMemo(() => {
    const d = new Map<string, number>();
    for (const r of RELATIONS) {
      d.set(r.source, (d.get(r.source) ?? 0) + 1);
      d.set(r.target, (d.get(r.target) ?? 0) + 1);
    }
    return d;
  }, []);
  const cells = new Map<string, Paper[]>();
  for (const p of visible) {
    const k = p.primaryLens + "|" + p.year;
    // Most cited last: the lowest position in a cell has the most room for a label.
    cells.set(k, [...(cells.get(k) ?? []), p].sort((a, b) => (degree.get(a.id) ?? 0) - (degree.get(b.id) ?? 0) || a.id.localeCompare(b.id)));
  }
  const rowHeight = (l: string) => Math.max(...years.map((y) => cells.get(l + "|" + y)?.length ?? 0), 1) * DOT_GAP + ROW_PAD * 2;
  const rowTop = new Map<string, number>();
  let acc = 34;
  for (const l of LENSES) {
    rowTop.set(l.id, acc);
    acc += rowHeight(l.id);
  }
  const height = acc + 8;
  const colW = (width - LEFT) / Math.max(1, years.length);
  const pos = new Map<string, { x: number; y: number }>();
  for (const [k, ps] of cells) {
    const [l, y] = k.split("|");
    const col = years.indexOf(+y);
    ps.forEach((p, i) => pos.set(p.id, { x: LEFT + colW * (col + 0.5), y: rowTop.get(l)! + ROW_PAD + i * DOT_GAP }));
  }
  const focusEdges = hover ? RELATIONS.filter((r) => (r.source === hover || r.target === hover) && pos.has(r.source) && pos.has(r.target)) : [];
  const near = new Set(focusEdges.flatMap((r) => [r.source, r.target]));
  // Labels: always for the focused paper and its citations; otherwise for the
  // most cited papers, placed greedily so that no two labels overlap.
  const labelled = useMemo(() => {
    // Every point is an obstacle; a label is only placed where it covers none.
    const placed: { x1: number; x2: number; y1: number; y2: number }[] = [...pos.values()].map((d) => ({ x1: d.x - 7, x2: d.x + 7, y1: d.y - 7, y2: d.y + 7 }));
    const out = new Set<string>();
    const labelW = (p: Paper) => p.shortTitle.length * 6.4 + 22;
    const free = (b: (typeof placed)[number]) => placed.every((q) => b.x2 < q.x1 || q.x2 < b.x1 || b.y2 < q.y1 || q.y2 < b.y1);
    const want = [...visible]
      .filter((p) => p.id === hover || near.has(p.id))
      .concat([...visible].sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0)));
    for (const p of want) {
      if (out.has(p.id)) continue;
      const at = pos.get(p.id);
      if (!at) continue;
      const box = { x1: at.x + 8, x2: at.x + labelW(p), y1: at.y - 7, y2: at.y + 7 };
      const forced = p.id === hover || near.has(p.id);
      if (box.x2 > width - 4 && !forced) continue;
      if (forced || ((degree.get(p.id) ?? 0) >= 3 && free(box))) {
        out.add(p.id);
        placed.push(box);
      }
    }
    return out;
  }, [visible, hover, near, degree, pos, width]); // eslint-disable-line react-hooks/exhaustive-deps

  const ordered = [...visible].sort((a, b) => a.year - b.year || LENSES.findIndex((l) => l.id === a.primaryLens) - LENSES.findIndex((l) => l.id === b.primaryLens));
  const onKey = (e: KeyboardEvent) => {
    const i = ordered.findIndex((p) => p.id === (document.activeElement as HTMLElement)?.dataset.paper);
    if (i < 0) return;
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? ordered[i + 1] : e.key === "ArrowLeft" || e.key === "ArrowUp" ? ordered[i - 1] : null;
    if (next) {
      e.preventDefault();
      ref.current?.querySelector<HTMLElement>(`[data-paper="${next.id}"]`)?.focus();
    }
  };

  return (
    <figure className="overview-map" aria-labelledby="overview-caption">
      <div ref={ref} className="overview-stage" style={{ height }} onKeyDown={onKey} role="group" aria-label="All papers by research lens and year. Arrow keys move in time order; Enter opens a paper's neighbourhood.">
        <svg width={width} height={height} aria-hidden="true">
          {years.map((y, i) => (
            <g key={y} transform={`translate(${LEFT + colW * (i + 0.5)},0)`}>
              <text y={16} textAnchor="middle" className="om-year">
                {y}
              </text>
              <line y1={26} y2={height} className="axis-rule" />
            </g>
          ))}
          {LENSES.map((l) => (
            <g key={l.id} transform={`translate(0,${rowTop.get(l.id)})`} className={"om-row " + l.id}>
              <line x1={0} x2={width} className="om-rule" />
              <text x={0} y={20} className="om-lens">
                {l.title}
              </text>
            </g>
          ))}
          {focusEdges.map((r) => {
            const a = pos.get(r.source)!;
            const b = pos.get(r.target)!;
            const mx = (a.x + b.x) / 2;
            const my = Math.min(a.y, b.y) - 18 - Math.abs(a.x - b.x) * 0.08;
            return <path key={edgeKey(r)} d={`M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`} className="om-edge" />;
          })}
        </svg>
        {visible.map((p) => {
          const at = pos.get(p.id)!;
          const dim = (lens && !p.lenses.includes(lens)) || (hover && !near.has(p.id) && p.id !== hover);
          return (
            <button
              key={p.id}
              type="button"
              data-paper={p.id}
              className={"om-dot " + p.primaryLens + (dim ? " is-dim" : "") + (p.id === hover ? " is-hover" : "")}
              style={{ left: at.x, top: at.y }}
              onClick={() => onSelect(p.id)}
              onMouseEnter={() => setHover(p.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(p.id)}
              onBlur={() => setHover(null)}
              aria-label={`${p.title} (${p.year}), ${degree.get(p.id) ?? 0} citations in this collection`}
            >
              <span className="om-mark" aria-hidden="true" />
              {labelled.has(p.id) && <span className="om-label">{p.shortTitle}</span>}
            </button>
          );
        })}
      </div>
      <figcaption id="overview-caption">
        Each point is a paper, placed by its primary lens and year. Hover or focus a point to draw its citations; select it to open its
        neighbourhood. Labels show the most connected papers.
      </figcaption>
    </figure>
  );
}
