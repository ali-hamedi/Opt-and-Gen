import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import notes, { type PersonalNote } from "virtual:personal-notes";

const ORDER = ["Math", "ML", "Opt-research"];
export const COLLECTION_COLOR: Record<string, string> = { Math: "var(--c-math)", ML: "var(--c-ml)", "Opt-research": "var(--c-opt)" };

/**
 * Every published note on one circle, grouped by collection; a curve through
 * the centre joins two notes when one links to the other. The current note
 * (or the hovered one) lights its own links.
 */
export default function NoteWheel({ current, size = 860 }: { current?: string; size?: number }) {
  const navigate = useNavigate();
  const [hover, setHover] = useState<string | null>(null);
  const { nodes, links, arcs } = useMemo(() => {
    const sorted = [...notes].sort((a, b) => ORDER.indexOf(a.collection) - ORDER.indexOf(b.collection) || a.slug.localeCompare(b.slug));
    // a gap between collections
    const slots = sorted.length + ORDER.length;
    let k = 0,
      prev = "";
    const nodes = sorted.map((n) => {
      if (n.collection !== prev) k += prev ? 1 : 0.5;
      prev = n.collection;
      const t = ((k++ + 0.5) / slots) * Math.PI * 2 - Math.PI / 2;
      return { n, t };
    });
    const bySlug = new Map(nodes.map((x) => [x.n.slug, x]));
    const seen = new Set<string>();
    const links: { a: string; b: string }[] = [];
    for (const x of nodes)
      for (const l of x.n.links) {
        if (!l.startsWith("/notes/")) continue;
        const s = l.slice(7);
        if (!bySlug.has(s) || s === x.n.slug) continue;
        const key = [x.n.slug, s].sort().join(" ");
        if (!seen.has(key)) seen.add(key), links.push({ a: x.n.slug, b: s });
      }
    const arcs = ORDER.map((c) => {
      const ts = nodes.filter((x) => x.n.collection === c).map((x) => x.t);
      return { c, a: Math.min(...ts) - 0.04, b: Math.max(...ts) + 0.04 };
    }).filter((x) => Number.isFinite(x.a));
    return { nodes, links, arcs };
  }, []);
  const C = size / 2,
    R = size * 0.25;
  const at = (t: number, r = R) => [C + r * Math.cos(t), C + r * Math.sin(t)] as const;
  const pos = new Map(nodes.map((x) => [x.n.slug, x]));
  const active = hover ?? current ?? null;
  const near = new Set<string>();
  if (active) for (const l of links) if (l.a === active || l.b === active) near.add(l.a === active ? l.b : l.a);
  const arcPath = (a: number, b: number, r: number) => {
    const [x1, y1] = at(a, r),
      [x2, y2] = at(b, r);
    return `M${x1},${y1} A${r},${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${x2},${y2}`;
  };
  const go = (n: PersonalNote) => navigate("/notes/" + n.slug);
  return (
    <figure className="note-wheel">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${notes.length} notes on a circle by collection; curves join linked notes.`}>
        <circle cx={C} cy={C} r={R - 8} className="nw-disc" />
        {arcs.map(({ c, a, b }) => (
          <g key={c}>
            <path d={arcPath(a, b, R + 6)} className="nw-arc" style={{ stroke: COLLECTION_COLOR[c] }} />
          </g>
        ))}
        {links.map((l) => {
          const a = pos.get(l.a)!,
            b = pos.get(l.b)!;
          const [x1, y1] = at(a.t, R - 6),
            [x2, y2] = at(b.t, R - 6);
          const on = active && (l.a === active || l.b === active);
          const color = COLLECTION_COLOR[(on ? pos.get(active!)! : a).n.collection];
          return (
            <path
              key={l.a + l.b}
              d={`M${x1},${y1} Q${C},${C} ${x2},${y2}`}
              className={"nw-link" + (on ? " is-on" : active ? " is-off" : "")}
              style={{ stroke: color }}
            />
          );
        })}
        {nodes.map(({ n, t }) => {
          const [x, y] = at(t);
          const right = Math.cos(t) >= 0;
          const deg = (t * 180) / Math.PI + (right ? 0 : 180);
          const state = n.slug === active ? " is-active" : near.has(n.slug) ? " is-near" : active ? " is-dim" : "";
          const title = n.title.length > 30 ? n.title.slice(0, 28) + "…" : n.title;
          return (
            <g
              key={n.slug}
              className={"nw-node" + state + (n.slug === current ? " is-current" : "")}
              transform={`translate(${x},${y})`}
              onMouseEnter={() => setHover(n.slug)}
              onMouseLeave={() => setHover(null)}
              onClick={() => go(n)}
              role="link"
              tabIndex={0}
              aria-label={n.title + " — connections wheel"}
              onKeyDown={(e) => e.key === "Enter" && go(n)}
            >
              <circle r={n.slug === current ? 7 : 4.2} style={{ fill: COLLECTION_COLOR[n.collection] }} />
              <text x={right ? 13 : -13} y={4} textAnchor={right ? "start" : "end"} transform={`rotate(${deg.toFixed(1)})`}>
                {title}
              </text>
            </g>
          );
        })}
        {arcs.map(({ c, a, b }) => {
          const [x, y] = at((a + b) / 2, R * 0.55);
          return (
            <text key={c} x={x} y={y} className="nw-label" textAnchor="middle" style={{ fill: COLLECTION_COLOR[c] }}>
              {c}
            </text>
          );
        })}
      </svg>
      <figcaption>
        {notes.length} notes and {links.length} links between them. Hover a note to light its links; select it to open.
      </figcaption>
    </figure>
  );
}
