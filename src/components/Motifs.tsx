import type { ReactNode } from "react";
import { citesIn, citesOut, paperById } from "../data/catalogue";

function Fragment({ children }: { children: ReactNode }) {
  return (
    <svg className="motif" viewBox="0 0 96 40" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** Each arc spans the publication years of a paper and one of its references. */
export function CitationArcs({ paper }: { paper: string }) {
  const source = paperById.get(paper);
  const targets = (citesOut.get(paper) ?? []).map((edge) => paperById.get(edge.target)!);
  if (!source || !targets.length) return null;
  const years = [source.year, ...targets.map((target) => target.year)];
  const earliest = Math.min(...years);
  const x = (year: number) => 4 + 88 * (year - earliest) / (Math.max(...years) - earliest || 1);
  const end = x(source.year);
  return (
    <Fragment>
      {targets.map((target) => {
        const start = x(target.year);
        const height = Math.max(4, Math.abs(end - start) * 0.32);
        return <path key={target.id} d={`M${start} 36 Q${(start + end) / 2} ${36 - height * 2} ${end} 36`} />;
      })}
      <circle cx={end} cy="36" r="2.5" fill="currentColor" />
    </Fragment>
  );
}

export function CitationFragment({ paper }: { paper: string }) {
  const neighbours = [...new Set([
    ...(citesOut.get(paper) ?? []).map((r) => r.target),
    ...(citesIn.get(paper) ?? []).map((r) => r.source),
  ])].slice(0, 4).map((id) => paperById.get(id)!);
  const centre = paperById.get(paper);
  if (!centre || !neighbours.length) return null;

  const years = [centre.year, ...neighbours.map((p) => p.year)];
  const first = Math.min(...years);
  const span = Math.max(...years) - first;
  const x = (year: number) => span ? 5 + 86 * (year - first) / span : 48;
  return (
    <Fragment>
      {neighbours.map((p, i) => (
        <g key={p.id}>
          <line x1={x(centre.year)} y1="20" x2={x(p.year)} y2={4 + i * 10} />
          <circle cx={x(p.year)} cy={4 + i * 10} r="2" fill="currentColor" />
        </g>
      ))}
      <circle cx={x(centre.year)} cy="20" r="3" fill="currentColor" />
    </Fragment>
  );
}

export function AxisFragment() {
  return (
    <Fragment>
      <path d="M-2 28h101 M8 12v22 M24 22v6 M40 18v10 M56 22v6 M72 18v10 M88 22v6" />
    </Fragment>
  );
}
