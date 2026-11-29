import { Link } from "react-router-dom";
import { useLayoutEffect, useRef, useState } from "react";
import { CONCEPTS, SECTIONS, conceptsSharingPapers, LINK_LABEL, linksByConcept, paperById, conceptById, linkKey } from "../data/catalogue";
import type { ConceptLink } from "../data/schema";
import { shortAuthors } from "../lib/cite";

const TYPE_ORDER: ConceptLink["type"][] = ["formalizes", "account", "evidence", "qualifies", "investigates", "method"];

/** Five columns, one per line of inquiry; each concept shows how many papers bear on it. */
export function ConceptOverview({ lens, onSelect }: { lens: string; onSelect: (id: string) => void }) {
  const count = (id: string) =>
    new Set((linksByConcept.get(id) ?? []).filter((l) => !lens || paperById.get(l.paper)!.lenses.includes(lens)).map((l) => l.paper)).size;
  const max = Math.max(...CONCEPTS.map((c) => count(c.id)), 1);
  return (
    <div className="concept-overview" role="group" aria-label="Concepts by line of inquiry">
      {SECTIONS.map((s, i) => (
        <section key={s.id} className="co-column" aria-labelledby={"co-" + s.id}>
          <h3 id={"co-" + s.id}>
            <span className="co-index">{String(i + 1).padStart(2, "0")}</span> {s.title}
          </h3>
          <ul>
            {CONCEPTS.filter((c) => c.section === s.id).map((c) => {
              const n = count(c.id);
              return (
                <li key={c.id}>
                  <button type="button" className={"co-concept" + (n ? "" : " is-empty")} onClick={() => onSelect(c.id)}>
                    <span className="co-title">{c.title}</span>
                    <span className="co-bar" aria-hidden="true">
                      <span style={{ width: `${(n / max) * 100}%` }} />
                    </span>
                    <span className="co-count">
                      {n} {n === 1 ? "paper" : "papers"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * One concept with everything attached to it: papers grouped by the kind of
 * relationship (each a dashed editorial connector), and concepts that share
 * papers with it — a derived association, labelled as such.
 */
export function ConceptFocus({
  id,
  lens,
  selectedLink,
  onSelectLink,
  onSelectConcept,
}: {
  id: string;
  lens: string;
  selectedLink: string;
  onSelectLink: (key: string) => void;
  onSelectConcept: (id: string) => void;
}) {
  const concept = conceptById.get(id)!;
  const links = (linksByConcept.get(id) ?? []).filter((l) => !lens || paperById.get(l.paper)!.lenses.includes(lens));
  const related = conceptsSharingPapers(id, links).slice(0, 8);
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ d: string; key: string; kind: "link" | "derived"; on: boolean }[]>([]);
  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    const measure = () => {
      const o = root.getBoundingClientRect();
      const f = root.querySelector(".cf-focus")!.getBoundingClientRect();
      const fy = f.top + f.height / 2 - o.top;
      const next: typeof lines = [];
      for (const el of root.querySelectorAll<HTMLElement>("[data-cf]")) {
        const r = el.getBoundingClientRect();
        const y = r.top + r.height / 2 - o.top;
        if (el.dataset.cf === "derived") {
          const x1 = r.right - o.left + 4;
          const x2 = f.left - o.left - 4;
          next.push({ key: "d" + el.dataset.key, kind: "derived", on: false, d: `M${x1},${y} C${(x1 + x2) / 2},${y} ${(x1 + x2) / 2},${fy} ${x2},${fy}` });
        } else {
          const x1 = f.right - o.left + 4;
          const x2 = r.left - o.left - 4;
          next.push({ key: el.dataset.key!, kind: "link", on: el.dataset.key === selectedLink, d: `M${x1},${fy} C${(x1 + x2) / 2},${fy} ${(x1 + x2) / 2},${y} ${x2},${y}` });
        }
      }
      setLines(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [id, lens, selectedLink, links.length]);

  return (
    <figure className="concept-focus" aria-label={`Papers and concepts around ${concept.title}`}>
      <div className="cf-grid" ref={box}>
        <svg className="cf-lines" aria-hidden="true">
          {lines.map((l) => (
            <path key={l.key} d={l.d} className={"cf-line is-" + l.kind + (l.on ? " is-on" : "")} />
          ))}
        </svg>
        <section className="cf-col cf-related" aria-label="Concepts that share papers">
          <h3>Shares papers with</h3>
          {related.length ? (
            <ul>
              {related.map(({ c, shared }) => (
                <li key={c.id}>
                  <button type="button" className="cf-item" data-cf="derived" data-key={c.id} onClick={() => onSelectConcept(c.id)}>
                    <span className="cf-title">{c.title}</span>
                    <span className="cf-meta">
                      {shared.length} shared {shared.length === 1 ? "paper" : "papers"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">No other concept shares a paper.</p>
          )}
          <p className="cf-note">Derived from shared papers, not an asserted relationship.</p>
        </section>
        <section className="cf-col cf-centre" aria-label="Concept">
          <div className="cf-focus">
            <span className="cf-kicker">Concept</span>
            <strong><Link to={"/concepts/" + id}>{concept.title}</Link></strong>
            <span className="cf-desc">{concept.description}</span>
          </div>
        </section>
        <section className="cf-col cf-papers" aria-label="Papers with an editorial relationship to this concept">
          {TYPE_ORDER.filter((t) => links.some((l) => l.type === t)).map((t) => (
            <div key={t} className="cf-group">
              <h3>{LINK_LABEL[t].noun}</h3>
              <ul>
                {links
                  .filter((l) => l.type === t)
                  .sort((a, b) => paperById.get(a.paper)!.year - paperById.get(b.paper)!.year)
                  .map((l) => {
                    const p = paperById.get(l.paper)!;
                    const k = linkKey(l);
                    return (
                      <li key={k}>
                        <button
                          type="button"
                          className={"cf-item " + p.primaryLens + (k === selectedLink ? " is-selected" : "")}
                          data-cf="link"
                          data-key={k}
                          aria-pressed={k === selectedLink}
                          onClick={() => onSelectLink(k)}
                        >
                          <span className="cf-title">{p.shortTitle}</span>
                          <span className="cf-meta">
                            {shortAuthors(p.authors)} · {p.year}
                          </span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
          {!links.length && <p className="empty">No paper in this lens bears on this concept.</p>}
        </section>
      </div>
    </figure>
  );
}
