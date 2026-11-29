import { Link } from "react-router-dom";
import Ext from "./Ext";
import {
  RELATIONS,
  paperById,
  conceptById,
  citesIn,
  citesOut,
  linksByPaper,
  LINK_LABEL,
  EDITORIAL,
  EDITORIAL_LABEL,
  linkKey,
} from "../data/catalogue";
import type { ConceptLink, EditorialRelation, Relation } from "../data/schema";
import { edgeKey, lineage, type Path } from "../lib/lineage";
import { shortAuthors } from "../lib/cite";

/** Stable citation numbers, in catalogue order: C1, C2, … */
export const relationNumber = new Map(RELATIONS.map((r, i) => [edgeKey(r), i + 1]));
export const relationLabel = (r: Relation) => "C" + relationNumber.get(edgeKey(r));

export const graphHref = (params: Record<string, string | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  // "~" is unreserved in URLs; keep shared links readable (r=lmc~lth).
  const s = q.toString().replace(/%7E/gi, "~");
  return "/graph" + (s ? "?" + s : "");
};

/** How strongly a citation's location has been established. */
export function citationStatus(r: Relation): { label: string; tone: "checked" | "auto" | "list" } {
  if (r.checked?.startsWith("Locator checked")) return { label: "Locator checked against the PDF", tone: "checked" };
  if (r.evidence === "reference-list") return { label: "Reference-list entry; passage not yet located", tone: "list" };
  return { label: "Located automatically in the paper’s text; not yet checked", tone: "auto" };
}

export function Endpoint({ id, role, current }: { id: string; role: "citing" | "cited"; current?: boolean }) {
  const p = paperById.get(id)!;
  return (
    <span className={"endpoint " + p.primaryLens + (current ? " is-current" : "")}>
      <small>
        {role === "citing" ? "Citing" : "Cited"} · {p.year}
      </small>
      {current ? <strong>{p.shortTitle}</strong> : <Link to={"/papers/" + id}>{p.shortTitle}</Link>}
      <span className="endpoint-authors">{shortAuthors(p.authors)}</span>
    </span>
  );
}

/** The evidence for one citation: record, the citing sentence, and where it is. */
export function CitationEvidence({ edge }: { edge: Relation }) {
  const s = paperById.get(edge.source)!;
  const t = paperById.get(edge.target)!;
  const status = citationStatus(edge);
  return (
    <dl className="relation-body">
      <div>
        <dt>Record</dt>
        <dd>
          {s.shortTitle} ({s.year}) lists {t.shortTitle} ({t.year}) among its references. A reference establishes citation, not endorsement or
          dependence.
        </dd>
      </div>
      {edge.description && (
        <div>
          <dt>Use</dt>
          <dd>
            {edge.description} <span className="paraphrase">Editorial paraphrase.</span>
          </dd>
        </div>
      )}
      {edge.quote && (
        <div>
          <dt>Context</dt>
          <dd>
            <q className="verbatim-quote">{edge.quote}</q> <span className="paraphrase">{status.tone === "auto" ? "Extracted citing sentence (machine transcription, not yet checked)" : "The citing sentence, verbatim."}</span>
          </dd>
        </div>
      )}
      <div>
        <dt>Where</dt>
        <dd>
          <a href={edge.url} rel="noopener noreferrer">
            {edge.attribution}, {edge.locator}
            <Ext />
          </a>
          <span className={"check is-" + status.tone} title={edge.checked}>
            {status.label}
          </span>
        </dd>
      </div>
    </dl>
  );
}

/** One documented citation, presented in full. */
export function RelationCard({ edge, current, selected }: { edge: Relation; current?: string; selected?: boolean }) {
  const label = relationLabel(edge);
  const source = paperById.get(edge.source)!;
  const target = paperById.get(edge.target)!;
  return (
    <article className={"relation" + (selected ? " is-selected" : "")} aria-label={`${label}: ${source.shortTitle} cites ${target.shortTitle}`}>
      <h3 className="relation-head">
        <Link className="relation-number" to={graphHref({ p: current ?? edge.source, r: edgeKey(edge) })} aria-label={`Citation ${label} in the graph`}>
          {label}
        </Link>
        <span className="relation-endpoints">
          <Endpoint id={edge.source} role="citing" current={current === edge.source} />
          <span className="relation-verb" aria-hidden="true">
            <span>cites</span>
          </span>
          <span className="visually-hidden"> cites </span>
          <Endpoint id={edge.target} role="cited" current={current === edge.target} />
        </span>
      </h3>
      <CitationEvidence edge={edge} />
    </article>
  );
}

/** A compact, expandable citation row: statement first, evidence on demand. */
export function CitationRow({ edge, from, open }: { edge: Relation; from: string; open?: boolean }) {
  const other = paperById.get(edge.source === from ? edge.target : edge.source)!;
  const status = citationStatus(edge);
  return (
    <li className="citation-row">
      <details open={open}>
        <summary>
          <span className="relation-number">{relationLabel(edge)}</span>
          <span className="citation-statement">
            {edge.source === from ? "cites " : "cited by "}
            <strong>{other.shortTitle}</strong> <span className="row-year">{other.year}</span>
          </span>
          <span className={"status-dot is-" + status.tone} title={status.label} role="img" aria-label={status.label} />
        </summary>
        <div className="citation-detail">
          <CitationEvidence edge={edge} />
          <p className="row-actions">
            <Link to={"/papers/" + other.id}>Open {other.shortTitle} →</Link>
            <Link to={graphHref({ p: from, r: edgeKey(edge) })}>Show in graph →</Link>
          </p>
        </div>
      </details>
    </li>
  );
}

export function LinkEvidence({ link }: { link: ConceptLink }) {
  const p = paperById.get(link.paper)!;
  return (
    <dl className="relation-body">
      <div>
        <dt>Claim</dt>
        <dd>
          {p.shortTitle} {LINK_LABEL[link.type].verb} <em>{conceptById.get(link.concept)?.title.toLowerCase()}</em>.{" "}
          <span className="paraphrase">Editorial relationship.</span>
        </dd>
      </div>
      <div>
        <dt>Because</dt>
        <dd>
          <q className="verbatim-quote">{link.quote}</q>
        </dd>
      </div>
      <div>
        <dt>Where</dt>
        <dd>
          <a href={link.url} rel="noopener noreferrer">
            {shortAuthors(p.authors)} ({p.year}), {link.locator}
            <Ext />
          </a>
          <span className="check is-editorial">Quote matched to source text during catalogue assembly</span>
        </dd>
      </div>
    </dl>
  );
}

/** Concept links for one paper, as expandable rows. */
export function ConceptRows({ paper, selected }: { paper: string; selected?: string }) {
  const links = linksByPaper.get(paper) ?? [];
  if (!links.length) return <p className="empty">No concept relationship has been recorded for this paper.</p>;
  return (
    <ul className="concept-rows">
      {links.map((l) => (
        <li key={linkKey(l)} className="citation-row is-editorial">
          <details open={selected === linkKey(l)}>
            <summary>
              <span className={"link-type t-" + l.type}>{LINK_LABEL[l.type].noun}</span>
              <span className="citation-statement">
                <strong><Link to={"/concepts/" + l.concept}>{conceptById.get(l.concept)?.title}</Link></strong>
              </span>
            </summary>
            <div className="citation-detail">
              <LinkEvidence link={l} />
              <p className="row-actions">
                <Link to={graphHref({ mode: "concepts", c: l.concept, l: linkKey(l) })}>Open concept in graph →</Link>
              </p>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

export function EditorialRows({ paper }: { paper: string }) {
  const rows = EDITORIAL.filter((e) => e.source === paper || e.target === paper);
  if (!rows.length) return null;
  return (
    <ul className="concept-rows">
      {rows.map((e: EditorialRelation) => {
        const s = paperById.get(e.source)!;
        const t = paperById.get(e.target)!;
        return (
          <li key={e.source + e.target} className="citation-row is-editorial">
            <details>
              <summary>
                <span className={"link-type t-" + e.type}>Editorial</span>
                <span className="citation-statement">
                  {s.shortTitle} <em>{EDITORIAL_LABEL[e.type]}</em> {t.shortTitle}
                </span>
              </summary>
              <div className="citation-detail">
                <dl className="relation-body">
                  <div>
                    <dt>Because</dt>
                    <dd>
                      <q className="verbatim-quote">{e.quote}</q>
                    </dd>
                  </div>
                  <div>
                    <dt>Where</dt>
                    <dd>
                      <a href={e.url} rel="noopener noreferrer">
                        {shortAuthors(s.authors)} ({s.year}), {e.locator}
                        <Ext />
                      </a>
                      <span className="check is-editorial">Quote matched to source text during catalogue assembly</span>
                    </dd>
                  </div>
                </dl>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

/** A chain of citations, each step with its own number. */
export function PathChain({ path, onPreview }: { path: Path<Relation>; onPreview?: (keys: string[] | null) => void }) {
  const keys = path.edges.map(edgeKey);
  return (
    <ol
      className="path"
      onMouseEnter={() => onPreview?.(keys)}
      onMouseLeave={() => onPreview?.(null)}
      onFocus={() => onPreview?.(keys)}
      onBlur={() => onPreview?.(null)}
    >
      {path.nodes.map((id, i) => {
        const p = paperById.get(id)!;
        const edge = path.edges[i];
        return (
          <li key={id}>
            <Link to={graphHref({ p: id })}>
              <span className="path-year">{p.year}</span> {p.shortTitle}
            </Link>
            {edge && (
              <Link className="path-step" to={graphHref({ p: edge.source, r: edgeKey(edge) })}>
                {edge.source === id ? "cites" : "is cited by"} <span className="relation-number">{relationLabel(edge)}</span>
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/**
 * Direct citations in both directions as expandable rows, then two-step
 * chains with the caveat that a chain is not a claim.
 */
export function Lineage({ id, selected, onPreview }: { id: string; selected?: string; onPreview?: (keys: string[] | null) => void }) {
  const out = citesOut.get(id) ?? [];
  const inc = citesIn.get(id) ?? [];
  const refs = lineage(RELATIONS, id, "references");
  const cited = lineage(RELATIONS, id, "citedBy");
  const chains = [
    ...refs.indirect.map((x) => ({ ...x, dir: "references" as const })),
    ...cited.indirect.map((x) => ({ ...x, dir: "citedBy" as const })),
  ].filter((x) => x.routes.some((r) => r.edges.length === 2));
  const byYear = (a: Relation, b: Relation, key: "source" | "target") => paperById.get(b[key])!.year - paperById.get(a[key])!.year;
  return (
    <div className="lineage">
      {[
        { key: "references", title: "References in this collection", edges: [...out].sort((a, b) => byYear(a, b, "target")) },
        { key: "citedBy", title: "Cited by in this collection", edges: [...inc].sort((a, b) => byYear(a, b, "source")) },
      ].map((s) => (
        <section key={s.key} className="lineage-section" aria-labelledby={`lineage-${s.key}`}>
          <header className="section-label">
            <h3 id={`lineage-${s.key}`}>{s.title}</h3>
            <span>{plural(s.edges.length, "citation")}</span>
          </header>
          {s.edges.length ? (
            <ul className="citation-list">
              {s.edges.map((e) => (
                <CitationRow key={edgeKey(e)} edge={e} from={id} open={selected === edgeKey(e)} />
              ))}
            </ul>
          ) : (
            <p className="empty">{s.key === "references" ? "No reference to another catalogued paper is recorded." : "No catalogued paper is recorded as citing this one."}</p>
          )}
        </section>
      ))}
      {chains.length > 0 && (
        <details className="lineage-section lineage-indirect">
          <summary className="section-label">
            <h3>Two-step chains</h3>
            <span>{plural(chains.length, "paper")} reached through an intermediate citation</span>
          </summary>
          <p className="caveat">
            Each step is a documented citation. A chain shows how reference lists connect papers; it does not mean the first paper relies on the
            last.
          </p>
          {chains.map((x) => (
            <div className="chain-group" key={x.dir + x.paper}>
              <p className="chain-title">
                {x.dir === "references" ? "Reaches" : "Reached from"} <strong>{paperById.get(x.paper)!.shortTitle}</strong>
                {x.alsoDirect && <span className="also"> · also cited directly</span>}
              </p>
              {x.routes
                .filter((r) => r.edges.length === 2)
                .slice(0, 3)
                .map((route) => {
                  const oriented = x.dir === "references" ? route : { nodes: [...route.nodes].reverse(), edges: [...route.edges].reverse() };
                  return <PathChain key={route.edges.map(edgeKey).join()} path={oriented} onPreview={onPreview} />;
                })}
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
