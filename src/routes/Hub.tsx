import notes from "virtual:personal-notes";
import { AxisFragment, CitationFragment } from "../components/Motifs";
import { Link } from "react-router-dom";
import { LENSES, PAPERS, PATHS, QUESTIONS, SECTIONS, conceptById, lensById, linksByConcept, linksByPaper, paperById, LINK_LABEL } from "../data/catalogue";
import { graphHref } from "../components/Relation";
import { shortAuthors } from "../lib/cite";
import { readingLabel } from "../data/readings";
import { READINGS, readingHref, readingName } from "../lib/readings";

const approved = READINGS.filter((r) => r.publication.status === "approved");

export default function Hub() {
  return (
    <>
      <header className="page-head">
        <p className="kicker">Hub</p>
        <h1>Research entry points</h1>
        <p className="lede">
          Six questions organize the notebook. Each leads to the concepts it depends on, the papers that bear on them, and the part of the graph
          where they meet. The same material can be entered through questions, papers or relationships.
        </p>
      </header>

      <div className="hub-layout">
        <nav className="hub-index" aria-label="Questions">
          <p className="kicker">Questions</p>
          <ol>
            {QUESTIONS.map((q, i) => (
              <li key={q.id}>
                <a href={"#" + q.id}>
                  <span className="q-index">{String.fromCharCode(65 + i)}</span> {q.title}
                </a>
              </li>
            ))}
          </ol>
          <p className="kicker">Also here</p>
          <ol>
            <li>
              <a href="#lenses">Research lenses</a>
            </li>
            <li>
              <a href="#reading-path">Reading path</a>
            </li>
          </ol>
        </nav>

        <div className="hub-main">
          {QUESTIONS.map((q, i) => {
            const concepts = q.concepts.map((c) => conceptById.get(c)!);
            const lead = q.papers.map((p) => paperById.get(p)!);
            const personal=notes.filter(n=>n.target && (n.target.type==="paper"?q.papers:q.concepts).includes(n.target.id));
            const readings = approved.filter((r) => r.paper !== undefined ? q.papers.includes(r.paper) : q.concepts.includes(r.concept));
            return (
              <section key={q.id} id={q.id} className="hub-question" aria-labelledby={q.id + "-title"}>
                <header className="hub-q-head">
                  <span className="q-index big" aria-hidden="true">
                    {String.fromCharCode(65 + i)}
                    <CitationFragment paper={q.papers[0]} />
                  </span>
                  <div>
                    <h2 id={q.id + "-title"}>{q.title}</h2>
                    <p className="hub-lede">{q.lede}</p>
                  </div>
                </header>
                <div className="hub-q-body">
                  <div>
                    <h3 className="mini-head">Foundational concepts</h3>
                    <ul className="hub-concepts">
                      {concepts.map((c) => (
                        <li key={c.id}>
                          <Link to={"/concepts/" + c.id}>{c.title}</Link>
                          <span className="hub-concept-meta">
                            {SECTIONS.find((s) => s.id === c.section)?.title} · {(() => {
                              const n = new Set((linksByConcept.get(c.id) ?? []).map((l) => l.paper)).size;
                              return `${n} ${n === 1 ? "paper" : "papers"}`;
                            })()}
                          </span>
                          <p>{c.description}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="mini-head">Key papers</h3>
                    <ul className="hub-papers">
                      {lead.map((p) => {
                        const rel = (linksByPaper.get(p.id) ?? []).find((l) => q.concepts.includes(l.concept));
                        return (
                          <li key={p.id} className={p.primaryLens}>
                            <Link to={"/papers/" + p.id}>{p.shortTitle}</Link>
                            <span className="row-year">
                              {shortAuthors(p.authors)} · {p.year}
                            </span>
                            {rel && (
                              <span className="hub-rel">
                                {LINK_LABEL[rel.type].verb} {conceptById.get(rel.concept)!.title.toLowerCase()}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    <h3 className="mini-head hub-readings-head">Approved readings</h3>
                    {personal.length || readings.length ? (
                      <ul className="hub-readings">
                        {personal.map(n=><li key={n.id}><Link to={"/notes/"+n.slug}>{n.title}</Link><span className="row-year">Personal Notes</span></li>)}
                        {readings.map((r) => {
                          const paper = r.paper !== undefined ? paperById.get(r.paper)! : undefined;
                          const title = paper?.title ?? conceptById.get(r.concept!)!.title;
                          const name = readingName(r, title);
                          return (
                            <li key={r.id}>
                              <Link to={readingHref(r)}>{name.repeatsPaper ? paper?.shortTitle ?? title : name.text}</Link>
                              <span className="row-year">{readingLabel(r)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    ) : <p className="hub-reading-empty">No approved readings for these papers or concepts yet.</p>}
                    <p className="hub-actions">
                      <Link className="button small" to={graphHref({ mode: "concepts", c: q.concepts[0] })}>
                        Open in the concept graph →
                      </Link>
                      <Link to={graphHref({ mode: "combined", p: q.papers[0] })}>Start from {paperById.get(q.papers[0])!.shortTitle} →</Link>
                    </p>
                  </div>
                </div>
              </section>
            );
          })}

          <section id="lenses" className="hub-lenses" aria-labelledby="lenses-title">
            <header className="section-label">
              <h2 className="motif-line" id="lenses-title">Research lenses<AxisFragment /></h2>
              <span>Papers may sit under more than one</span>
            </header>
            <ol className="lens-grid-list">
              {LENSES.map((l) => (
                <li key={l.id} className={l.id}>
                  <h3>
                    <Link to={"/papers?lens=" + l.id}>{l.title}</Link>
                  </h3>
                  <p>{l.description}</p>
                  <span className="lens-count">
                    {PAPERS.filter((p) => p.lenses.includes(l.id)).length} papers · <Link to={graphHref({ lens: l.id })}>in the graph</Link>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {PATHS.map((path) => (
            <section key={path.id} id="reading-path" className="reading-path" aria-labelledby="path-title">
              <header className="section-label">
                <h2 className="motif-line" id="path-title">Reading path: {path.title}<AxisFragment /></h2>
                <span>An editorial reading order, not an argument</span>
              </header>
              <ol className="path-steps">
                {path.steps.map((step, i) => (
                  <li key={step.title}>
                    <span className="step-index">{i + 1}</span>
                    <h3>{step.title}</h3>
                    <ol>
                      {step.papers.map((id) => {
                        const p = paperById.get(id)!;
                        return (
                          <li key={id} className={p.primaryLens}>
                            <Link to={"/papers/" + id}>{p.shortTitle}</Link>
                            <span className="row-year">
                              {p.year} · {lensById.get(p.primaryLens)?.title}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
