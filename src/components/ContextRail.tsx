import { useState } from "react";
import { Link } from "react-router-dom";
import {
  EDITORIAL,
  EDITORIAL_LABEL,
  LINK_LABEL,
  QUESTIONS,
  citesIn,
  citesOut,
  conceptById,
  linkKey,
  linksByConcept,
  linksByPaper,
  paperById,
  type Paper,
} from "../data/catalogue";
import { CitationEvidence, LinkEvidence, citationStatus, graphHref, relationLabel } from "./Relation";
import Ext from "./Ext";
import { edgeKey } from "../lib/lineage";
import { bibtex, summarySource, reference, shortAuthors } from "../lib/cite";
import { personalPaper, readingHref, readingLevel, readingsByPaper } from "../lib/readings";
import { readingLabel } from "../data/readings";
import type { Relation } from "../data/schema";

/** A short marker for papers that have a reading: ● author, ◐ curated, ○ overview. */
export function ReadingMark({ paper }: { paper: string }) {
  const level = readingLevel(paper);
  if (level === "none") return null;
  const label = level==="personal"?"Personal Notes":readingLabel(readingsByPaper.get(paper)![0]);
  const glyph = level === "personal" || level === "author" ? "●" : level === "curated" ? "◐" : "○";
  return (
    <span className={"reading-mark is-" + level} title={label} role="img" aria-label={label}>
      {glyph}
    </span>
  );
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return (
    <button
      type="button"
      className={"copy is-" + state}
      onClick={() =>
        navigator.clipboard?.writeText(text).then(
          () => {
            setState("done");
            setTimeout(() => setState("idle"), 1800);
          },
          () => setState("failed"),
        ) ?? setState("failed")
      }
    >
      <span aria-live="polite">{state === "done" ? "Copied ✓" : state === "failed" ? "Copy failed" : label}</span>
    </button>
  );
}

function CiteRow({ edge, from }: { edge: Relation; from: string }) {
  const other = paperById.get(edge.source === from ? edge.target : edge.source)!;
  const status = citationStatus(edge);
  return (
    <li className="rail-row">
      <details>
        <summary>
          <span className="relation-number">{relationLabel(edge)}</span>
          <span className="rail-row-title">
            {other.shortTitle} <span className="row-year">{other.year}</span>
          </span>
          <ReadingMark paper={other.id} />
          <span className={"status-dot is-" + status.tone} title={status.label} role="img" aria-label={status.label} />
        </summary>
        <div className="rail-detail">
          <CitationEvidence edge={edge} />
          <p className="row-actions">
            <Link to={"/papers/" + other.id}>Open {other.shortTitle} →</Link>
            <Link to={graphHref({ p: from, r: edgeKey(edge) })}>In the graph →</Link>
          </p>
        </div>
      </details>
    </li>
  );
}

/**
 * Everything around a reading, in one column: the source and how to cite it,
 * what the abstract says, the paper's concepts and citations with their
 * evidence, the research questions it serves and related readings.
 * Citations (a bibliographic fact) and concept links (an editorial judgement)
 * are kept in separate, labelled groups.
 */
export default function ContextRail({ p }: { p: Paper }) {
  const out = [...(citesOut.get(p.id) ?? [])].sort((a, b) => paperById.get(b.target)!.year - paperById.get(a.target)!.year);
  const inc = [...(citesIn.get(p.id) ?? [])].sort((a, b) => paperById.get(b.source)!.year - paperById.get(a.source)!.year);
  const links = linksByPaper.get(p.id) ?? [];
  const editorial = EDITORIAL.filter((e) => e.source === p.id || e.target === p.id);
  const questions = QUESTIONS.filter((q) => q.papers.includes(p.id));
  const related = [
    ...new Set(
      links.flatMap((l) => (linksByConcept.get(l.concept) ?? []).map((x) => x.paper)).filter((id) => id !== p.id && readingLevel(id) !== "none"),
    ),
  ].slice(0, 6);
  const s = p.summary;
  return (
    <div className="context">
      <section className="rail-section" aria-labelledby="ctx-source" data-anchor="source">
        <h2 id="ctx-source" className="rail-head">
          Record &amp; citation
        </h2>
        <div className="cite-box">
          <p className="cite-text">{reference(p)}</p>
          <p className="cite-actions">
            <CopyButton text={reference(p)} label="Copy reference" />
            <CopyButton text={bibtex(p)} label="Copy BibTeX" />
          </p>
        </div>
        <details className="rail-more">
          <summary>How this record was verified</summary>
          <p>{p.provenance ?? "Bibliographic record from the original V3 catalogue."}</p>
        </details>
      </section>

      {s && (
        <section className="rail-section" aria-labelledby="ctx-glance" data-anchor="glance">
          <h2 id="ctx-glance" className="rail-head">
            At a glance <span className="rail-note">{summarySource(s.basis)}</span>
          </h2>
          <p className="glance-question">{s.question}</p>
          <ul className="glance-list">
            {s.contributions.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="glance-setting">
            <span className="mini-label">Setting</span> {s.setting}
          </p>
          {s.limitations && (
            <p className="glance-setting">
              <span className="mini-label">Stated limits</span> {s.limitations.join(" ")}
            </p>
          )}
          <p className="rail-fine">
            Paraphrased from the paper’s {s.basis === "abstract" ? "abstract" : "publication page"} with AI assistance during catalogue production; not an
            evaluation, and not reviewed by the author.
          </p>
        </section>
      )}

      <section className="rail-section" aria-labelledby="ctx-concepts" data-anchor="concepts">
        <h2 id="ctx-concepts" className="rail-head">
          Concepts <span className="rail-note">editorial links · {links.length}</span>
        </h2>
        {links.length ? (
          <ul className="rail-list">
            {links.map((l) => (
              <li key={linkKey(l)} className="rail-row is-editorial">
                <details>
                  <summary>
                    <span className={"link-type t-" + l.type}>{LINK_LABEL[l.type].noun}</span>
                    <span className="rail-row-title">{conceptById.get(l.concept)?.title}</span>
                  </summary>
                  <div className="rail-detail">
                    <LinkEvidence link={l} />
                    <p className="row-actions">
                      <Link to={"/concepts/" + l.concept}>Open concept page →</Link>
                      <Link to={graphHref({ mode: "concepts", c: l.concept, l: linkKey(l) })}>Concept graph →</Link>
                      <Link to={"/papers?concept=" + l.concept}>All papers on this concept →</Link>
                    </p>
                  </div>
                </details>
              </li>
            ))}
            {editorial.map((e) => (
              <li key={e.source + e.target} className="rail-row is-editorial">
                <details>
                  <summary>
                    <span className={"link-type t-" + e.type}>Editorial</span>
                    <span className="rail-row-title">
                      {paperById.get(e.source)!.shortTitle} <em>{EDITORIAL_LABEL[e.type]}</em> {paperById.get(e.target)!.shortTitle}
                    </span>
                  </summary>
                  <div className="rail-detail">
                    <q className="verbatim-quote">{e.quote}</q>
                    <p className="row-actions">
                      <a href={e.url} rel="noopener noreferrer">
                        {shortAuthors(paperById.get(e.source)!.authors)}, {e.locator}
                        <Ext />
                      </a>
                      <Link to={"/papers/" + (e.source === p.id ? e.target : e.source)}>Open the other paper →</Link>
                    </p>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty small">No concept relationship has been recorded.</p>
        )}
      </section>

      <section className="rail-section" aria-labelledby="ctx-cites" data-anchor="citations">
        <h2 id="ctx-cites" className="rail-head">
          Citations <span className="rail-note">reference lists · not endorsement</span>
        </h2>
        <h3 className="rail-sub">
          Cites <span>{out.length}</span>
        </h3>
        {out.length ? (
          <ul className="rail-list">
            {out.map((e) => (
              <CiteRow key={edgeKey(e)} edge={e} from={p.id} />
            ))}
          </ul>
        ) : (
          <p className="empty small">No reference to another catalogued paper.</p>
        )}
        <h3 className="rail-sub">
          Cited by <span>{inc.length}</span>
        </h3>
        {inc.length ? (
          <ul className="rail-list">
            {inc.map((e) => (
              <CiteRow key={edgeKey(e)} edge={e} from={p.id} />
            ))}
          </ul>
        ) : (
          <p className="empty small">No catalogued paper cites this one.</p>
        )}
        <p className="rail-legend">
          <span className="status-dot is-checked" aria-hidden="true" /> passage checked · <span className="status-dot is-auto" aria-hidden="true" /> located
          automatically · <span className="status-dot is-list" aria-hidden="true" /> reference list only
        </p>
        <p className="row-actions">
          <Link to={graphHref({ mode: "combined", p: p.id })}>Open this neighbourhood in the graph →</Link>
        </p>
      </section>

      {(questions.length > 0 || related.length > 0) && (
        <section className="rail-section" aria-labelledby="ctx-next" data-anchor="next">
          <h2 id="ctx-next" className="rail-head">
            Continue
          </h2>
          {questions.map((q) => (
            <Link key={q.id} className="rail-question" to={"/hub#" + q.id}>
              <span className="mini-label">Research question</span>
              {q.title}
            </Link>
          ))}
          {related.length > 0 && (
            <>
              <h3 className="rail-sub">Readings on the same concepts</h3>
              <ul className="rail-list plain">
                {related.map((id) => {
                  const personal=personalPaper(id);
                  const href=personal?"/notes/"+personal.slug:readingHref(readingsByPaper.get(id)![0]);
                  return (
                    <li key={id}>
                      <Link to={href}>{paperById.get(id)!.shortTitle}</Link> <ReadingMark paper={id} />
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}
