import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { Paper } from "../data/catalogue";
import type { Relation } from "../data/schema";
import { focusedLayout, CONCEPT_W, CONCEPT_H, LABEL_W, LABEL_H, NODE_H, type Point } from "../lib/layout";
import { edgeKey } from "../lib/lineage";
import { shortAuthors } from "../lib/cite";
import { relationLabel } from "./Relation";

const svgPath = (points: Point[]) => points.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");

export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(1100);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export interface LaneConcept {
  id: string;
  title: string;
}
export interface LaneLink {
  paper: string;
  concept: string;
  key: string;
}

/**
 * The V3 timeline, drawn for a focused set of papers: years run left to right
 * and each solid arrow points from a citing paper back to the work it cites.
 * In combined mode a lane of concepts sits beneath, joined to papers by dashed
 * editorial connectors — a different visual grammar from citations.
 */
export default function Diagram({
  papers,
  edges,
  selected,
  selectedEdge,
  lens,
  preview,
  concepts = [],
  conceptLinks = [],
  selectedLink = "",
  onSelect,
  onSelectEdge,
  onSelectConcept,
  caption,
}: {
  papers: Paper[];
  edges: Relation[];
  selected: string;
  selectedEdge: string;
  lens: string;
  preview: string[] | null;
  concepts?: LaneConcept[];
  conceptLinks?: LaneLink[];
  selectedLink?: string;
  onSelect: (id: string) => void;
  onSelectEdge: (edge: Relation) => void;
  onSelectConcept?: (id: string) => void;
  caption: string;
}) {
  const [ref, availableWidth] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<string | null>(null);
  const {
    grid: layout,
    width,
    colW,
    nodeW,
    at,
    bottom,
    height,
    laneY,
    conceptX,
    citations,
    editorial,
  } = useMemo(() => focusedLayout(papers, edges, availableWidth, concepts, conceptLinks), [papers, edges, availableWidth, concepts, conceptLinks]);

  const focus = hover ?? selected;
  // Two levels of emphasis: citations touching the selected paper are drawn
  // in ink; the citation under the pointer, in a chain preview or selected is
  // drawn in coral.
  const incident = useMemo(() => new Set(edges.filter((e) => e.source === selected || e.target === selected).map(edgeKey)), [edges, selected]);
  const emphasised = useMemo(() => {
    if (preview) return new Set(preview);
    if (hover && hover !== selected) return new Set(edges.filter((e) => e.source === hover || e.target === hover).map(edgeKey));
    if (selectedEdge) return new Set([selectedEdge]);
    return new Set<string>();
  }, [preview, selectedEdge, hover, selected, edges]);
  const inLens = (p: Paper) => !lens || p.lenses.includes(lens);
  const neighbours = new Set(edges.filter((e) => emphasised.has(edgeKey(e)) || incident.has(edgeKey(e))).flatMap((e) => [e.source, e.target]));
  const byId = new Map(papers.map((p) => [p.id, p]));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = (document.activeElement as HTMLElement | null)?.dataset.paper;
    if (event.key === "Escape") return onSelect("");
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!dir || !current) return;
    event.preventDefault();
    const here = layout.place[current];
    let best: string | null = null;
    let score = Infinity;
    for (const p of papers) {
      const q = layout.place[p.id];
      const dc = q.col - here.col;
      const dr = q.row - here.row;
      const along = dir[0] ? dc * dir[0] : dr * dir[1];
      const across = dir[0] ? Math.abs(dr) : Math.abs(dc);
      if (along <= 0) continue;
      const s = along * 10 + across * 7;
      if (s < score) {
        score = s;
        best = p.id;
      }
    }
    if (best) ref.current?.querySelector<HTMLElement>(`[data-paper="${best}"]`)?.focus();
  };

  return (
    <figure className="diagram" aria-labelledby="diagram-caption">
      <div className="diagram-scroll" ref={ref}>
        <div
          className="diagram-stage"
          style={{ width, height }}
          onKeyDown={onKeyDown}
          role="group"
          aria-label="Citation timeline. Arrow keys move between papers, Enter selects, Escape clears."
        >
          <svg className="diagram-lines" width={width} height={height} aria-hidden="true">
            <defs>
              {["arrow", "arrow-strong"].map((id) => (
                <marker
                  key={id}
                  id={id}
                  viewBox="0 0 10 10"
                  refX="9.5"
                  refY="5"
                  markerWidth="8"
                  markerHeight="8"
                  orient="auto"
                  markerUnits="userSpaceOnUse"
                >
                  <path d="M1 1.5 L9.5 5 L1 8.5" className={"arrowhead " + id} />
                </marker>
              ))}
            </defs>
            <g className="axis">
              {layout.years.map((year, i) => (
                <g key={year} transform={`translate(${colW * (i + 0.5)},0)`}>
                  <line y1={26} y2={bottom} className="axis-rule" />
                  <text y={14} textAnchor="middle">
                    {year}
                  </text>
                </g>
              ))}
              {layout.breaks.map((i) => (
                <text key={i} x={colW * i} y={14} textAnchor="middle" className="axis-break">
                  ⋯
                </text>
              ))}
            </g>
            {edges.map((e, i) => {
              const key = edgeKey(e);
              const strong = emphasised.has(key);
              const touching = incident.has(key);
              const faded = (!inLens(byId.get(e.source)!) && !inLens(byId.get(e.target)!)) || (emphasised.size > 0 && !strong);
              return (
                <g key={key}>
                  {citations[i].paths.map((points, part) => (
                    <path
                      key={part}
                      d={svgPath(points)}
                      className={"edge" + (strong ? " is-strong" : touching ? " is-incident" : "") + (faded ? " is-faded" : "")}
                      markerEnd={part === 1 ? (strong ? "url(#arrow-strong)" : "url(#arrow)") : undefined}
                    />
                  ))}
                </g>
              );
            })}
            {concepts.length > 0 && (
              <g className="lane">
                {conceptLinks.map((l, i) => {
                  const on = l.key === selectedLink || l.paper === focus;
                  return <path key={l.key} d={svgPath(editorial[i])} className={"concept-edge" + (on ? " is-strong" : focus ? " is-faded" : "")} />;
                })}
              </g>
            )}
          </svg>
          {edges.map((e, i) => {
            const key = edgeKey(e);
            return (
              <button
                key={key}
                type="button"
                className={
                  "edge-label" +
                  (emphasised.has(key) ? " is-strong" : incident.has(key) ? " is-incident" : "") +
                  (selectedEdge === key ? " is-selected" : "")
                }
                style={{ left: citations[i].label.x, top: citations[i].label.y, width: LABEL_W, height: LABEL_H }}
                aria-pressed={selectedEdge === key}
                aria-label={`Citation ${relationLabel(e)}: ${byId.get(e.source)!.shortTitle} cites ${byId.get(e.target)!.shortTitle}`}
                onClick={() => onSelectEdge(e)}
              >
                {relationLabel(e)}
              </button>
            );
          })}
          {[...papers]
            .sort((a, b) => layout.place[a.id].col - layout.place[b.id].col || layout.place[a.id].row - layout.place[b.id].row)
            .map((p) => {
              const point = at(p.id);
              const state = p.id === selected ? " is-selected" : neighbours.has(p.id) ? " is-neighbour" : focus || preview ? " is-quiet" : "";
              return (
                <button
                  key={p.id}
                  type="button"
                  data-paper={p.id}
                  className={`node ${p.primaryLens}${state}${inLens(p) ? "" : " is-outside"}`}
                  style={{ left: point.x, top: point.y, width: nodeW, height: NODE_H }}
                  aria-pressed={p.id === selected}
                  title={p.title}
                  onClick={() => onSelect(p.id)}
                  onMouseEnter={() => setHover(p.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(p.id)}
                  onBlur={() => setHover(null)}
                >
                  <span className="node-title">{p.shortTitle}</span>
                  <span className="node-meta">{shortAuthors(p.authors)}</span>
                </button>
              );
            })}
          {concepts.map((c, i) => (
            <button
              key={c.id}
              type="button"
              className="lane-concept"
              style={{ left: conceptX(i), top: laneY, width: CONCEPT_W, height: CONCEPT_H }}
              onClick={() => onSelectConcept?.(c.id)}
              aria-label={`Concept: ${c.title}`}
            >
              {c.title}
            </button>
          ))}
        </div>
      </div>
      <figcaption id="diagram-caption">{caption}</figcaption>
    </figure>
  );
}
