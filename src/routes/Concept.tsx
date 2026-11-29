import { Link, useParams } from "react-router-dom";
import Reader from "../components/Reader";
import { LinkEvidence, graphHref } from "../components/Relation";
import { QUESTIONS, LINK_LABEL, conceptById, sectionById, linksByConcept, paperById, linkKey, conceptsSharingPapers } from "../data/catalogue";
import { readingsByConcept } from "../lib/readings";
import type { From } from "../lib/journey";
import { Missing } from "./Missing";

export default function Concept({ from }: { from: From | null }) {
  const id = useParams().id ?? "";
  const concept = conceptById.get(id);
  if (!concept) return <Missing />;
  const links = linksByConcept.get(id) ?? [];
  const related = conceptsSharingPapers(id, links);
  const questions = QUESTIONS.filter((q) => q.concepts.includes(id));
  const sections: [string, string][] = [["ctx-papers", "Linked papers"]];
  if (related.length) sections.push(["ctx-related", "Shares papers with"]);
  if (questions.length) sections.push(["ctx-questions", "Research questions"]);

  return (
    <Reader
      targetId={id}
      kind="concept"
      title={concept.title}
      readings={readingsByConcept.get(id) ?? []}
      from={from}
      breadcrumb={<Link to={graphHref({ mode: "concepts" })}>Concepts</Link>}
      identity={
        <>
          <p className="kicker">Concept · {sectionById.get(concept.section)?.title}</p>
          <h1>{concept.title}</h1>
          <p className="concept-description">
            <span className="mini-label">Editorial description</span> {concept.description}
          </p>
        </>
      }
      unavailableNotice="No published reading is available for this item."
      unavailableDetails={
        <p className="source-buttons">
          <a href="#ctx-papers">See linked papers →</a>
          <Link to={graphHref({ mode: "concepts", c: id })}>Explore its neighbourhood →</Link>
        </p>
      }
      sections={sections}
      context={
        <div className="context">
          <section className="rail-section" aria-labelledby="ctx-papers">
            <h2 id="ctx-papers" className="rail-head">
              Linked papers <span className="rail-note">editorial relationships</span>
            </h2>
            {[...new Set(links.map((l) => l.type))].map((type) => (
              <div key={type}>
                <h3 className="rail-sub">{LINK_LABEL[type].noun}</h3>
                <ul className="rail-list">
                  {links
                    .filter((l) => l.type === type)
                    .map((l) => (
                      <li key={linkKey(l)} className="rail-row is-editorial">
                        <details>
                          <summary>
                            <span className="rail-row-title">{paperById.get(l.paper)!.shortTitle}</span>
                            <span className="mini-label">Evidence</span>
                          </summary>
                          <div className="rail-detail">
                            <LinkEvidence link={l} />
                            <Link to={"/papers/" + l.paper}>Open paper →</Link>
                          </div>
                        </details>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
            {!links.length && <p>No linked papers.</p>}
            <p className="row-actions">
              <Link to={graphHref({ mode: "concepts", c: id })}>Concept graph →</Link>
            </p>
          </section>
          {related.length > 0 && (
            <section className="rail-section" aria-labelledby="ctx-related">
              <h2 id="ctx-related" className="rail-head">
                Shares papers with
              </h2>
              <ul className="rail-list plain">
                {related.map(({ c, shared }) => (
                  <li key={c.id}>
                    <Link to={"/concepts/" + c.id}>{c.title}</Link> · {shared.length} shared {shared.length === 1 ? "paper" : "papers"}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {questions.length > 0 && (
            <section className="rail-section" aria-labelledby="ctx-questions">
              <h2 id="ctx-questions" className="rail-head">
                Research questions
              </h2>
              {questions.map((q) => (
                <Link key={q.id} className="rail-question" to={"/hub#" + q.id}>
                  {q.title}
                </Link>
              ))}
            </section>
          )}
        </div>
      }
    />
  );
}
