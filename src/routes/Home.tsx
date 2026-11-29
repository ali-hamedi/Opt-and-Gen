import notes from "virtual:personal-notes";
import { Link } from "react-router-dom";
import { CONCEPTS, LENSES, LINKS, PAPERS, QUESTIONS, RELATIONS, linksByPaper, paperById } from "../data/catalogue";
import descent from "../assets/descent.webp";
import { SITE_EYEBROW, SITE_NAME, SITE_SUBTITLE } from "../lib/identity";
import { READINGS, readingHref } from "../lib/readings";
import { readingLabel } from "../data/readings";


const approved = READINGS.filter((reading) => reading.publication.status === "approved");
const counts = [
  [PAPERS.length, "papers"],
  [RELATIONS.length, "citations"],
  [CONCEPTS.length, "concepts"],
  [LINKS.length, "concept links"],
  [notes.length, notes.length === 1 ? "published note" : "published notes"],
] as const;

function PathPreview() {
  const question = QUESTIONS.find((q) => q.id === "excess-capacity");
  if (!question) return null;
  const paper = paperById.get(question.papers[0]);
  if (!paper) return null;
  const evidence = linksByPaper.get(paper.id)?.find((link) => question.concepts.includes(link.concept) && link.quote);
  if (!evidence) return null;
  const personal=notes.find(n=>n.target?.type==="paper" && n.target.id===paper.id);
  const reading = approved.find((r) => r.paper === paper.id);
  return (
    <section aria-labelledby="path-title">
      <header className="section-label">
        <h2 id="path-title">From question to evidence</h2>
      </header>
      <ol className="home-path">
        <li>
          <small>Hub question</small>
          <Link to={"/hub#" + question.id}>{question.title}</Link>
        </li>
        <li>
          <small>Paper · {paper.year}</small>
          <Link to={"/papers/" + paper.id}>{paper.shortTitle}</Link>
        </li>
        <li>
          <small>Reading</small>
          {personal ? <Link to={"/notes/"+personal.slug}>Personal Notes · {personal.title}</Link> : reading ? (
            <Link to={readingHref(reading)}>
              {readingLabel(reading)} · {reading.title}
            </Link>
          ) : (
            <span>No published reading for this paper.</span>
          )}
        </li>
        <li>
          <small>Evidence</small>
          <q>{evidence.quote}</q> <a href={evidence.url}>{evidence.locator}</a>
        </li>
      </ol>
    </section>
  );
}

export default function Home() {
  return (
    <div className="home-showcase">
      <section className="masthead hero" aria-labelledby="home-title">
        <div className="masthead-grid">
          <div className="masthead-identity">
            <p className="kicker motif-line">
              {SITE_EYEBROW}
            </p>
            <h1 id="home-title">{SITE_NAME}</h1>
            <p className="tagline">{SITE_SUBTITLE}</p>
          </div>
          <div className="masthead-question">
            <p className="kicker">The central question</p>
            <p className="central-question">
              How do overparameterized neural networks discover, represent, and execute efficient computations that generalize?
            </p>
            <p className="masthead-note">
              Trace citations between papers and follow links to the passages behind concepts such as interpolation, symmetry and sparse
              subnetworks.
            </p>
            <p className="actions">
              <Link className="button" to="/graph">
                Explore the graph <span aria-hidden="true">→</span>
              </Link>
              <Link to="/papers">Browse papers</Link>
            </p>
          </div>
        </div>
        <img className="hero-art" src={descent} alt="" width={1800} height={600} decoding="async" />
        <ul className="home-counts" aria-label="Collection">
          {counts.map(([count, label]) => (
            <li key={label}>
              <strong>{count}</strong> {label}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="directions-title">
        <header className="section-label">
          <h2 id="directions-title">Research directions</h2>
          <Link to="/hub">Research Hub →</Link>
        </header>
        <ul className="home-lenses">
          {LENSES.map((lens) => (
            <li key={lens.id}>
              <Link className={"lens " + lens.id} to={"/papers?lens=" + lens.id}>
                {lens.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>


      <section className="home-notebook" aria-labelledby="notebook-title">
        <header className="section-label">
          <h2 id="notebook-title">From the notebook</h2>
          <Link to="/notes">All {notes.length} notes →</Link>
        </header>
        <ul className="notebook-tiles">
          <li className="tile is-notes">
            <Link to="/notes">
              <strong>{notes.length}</strong>
              <span>Personal Notes</span>
              <small>Mathematics, machine learning and the research questions</small>
            </Link>
          </li>
          <li className="tile is-videos">
            <Link to="/videos">
              <strong>{notes.filter((n) => n.video).length}</strong>
              <span>Animations</span>
              <small>Short visual derivations, each beside its note</small>
            </Link>
          </li>
          <li className="tile is-drawings">
            <Link to="/notes">
              <strong>{notes.reduce((a, n) => a + n.drawings.length, 0)}</strong>
              <span>Drawings</span>
              <small>Hand-drawn diagrams you can zoom and search</small>
            </Link>
          </li>
        </ul>
      </section>

      <PathPreview />

      {approved.length > 0 && (
        <section aria-labelledby="featured-title">
          <header className="section-label">
            <h2 id="featured-title">Featured readings</h2>
            <Link to="/notes">Browse readings →</Link>
          </header>
          <ul className="home-path">
            {approved.slice(0, 3).map((r) => (
              <li key={r.id}>
                <small className={"kind-chip is-" + r.kind}>{readingLabel(r)}</small>
                <Link to={readingHref(r)}>{r.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
