import notes from "virtual:personal-notes";
import { Link } from "react-router-dom";
import { CONCEPTS, LENSES, LINKS, PAPERS, QUESTIONS, RELATIONS, linksByPaper, paperById } from "../data/catalogue";
import { graphHref, relationLabel } from "../components/Relation";
import { edgeKey } from "../lib/lineage";
import { SITE_EYEBROW, SITE_NAME, SITE_SUBTITLE } from "../lib/identity";
import { CitationArcs } from "../components/Motifs";
import { READINGS, readingHref } from "../lib/readings";
import { readingLabel } from "../data/readings";

const find = (s: string, t: string) => RELATIONS.find((r) => r.source === s && r.target === t);

/** One place where a direct citation and a two-step chain reach the same paper. */
function FigureOne() {
  const direct = find("permutation-invariance", "lth");
  const first = find("permutation-invariance", "lmc");
  const second = find("lmc", "lth");
  if (!direct || !first || !second) return null;
  const [lth, lmc, pi] = ["lth", "lmc", "permutation-invariance"].map((id) => paperById.get(id)!);
  const node = (x: number, y: number, label: string, year: number, anchor: "start" | "middle" | "end", above = false) => (
    <g transform={`translate(${x},${y})`}>
      <circle r="4.5" className="fig-node" />
      <text y={above ? -30 : 26} textAnchor={anchor} className="fig-title">
        {label}
      </text>
      <text y={above ? -14 : 42} textAnchor={anchor} className="fig-year">
        {year}
      </text>
    </g>
  );
  const href = (r: NonNullable<typeof direct>) => graphHref({ p: r.source, r: edgeKey(r) });
  return (
    <figure className="figure-one">
      <svg viewBox="0 0 560 230" role="img" aria-labelledby="fig1-title fig1-desc">
        <title id="fig1-title">Two routes from Entezari et al. to the Lottery Ticket Hypothesis</title>
        <desc id="fig1-desc">
          Permutation Invariance (2022) cites Linear Mode Connectivity (2020), which cites the Lottery Ticket Hypothesis (2019). Permutation
          Invariance also cites the Lottery Ticket Hypothesis directly.
        </desc>
        <defs>
          <marker
            id="fig-arrow"
            viewBox="0 0 10 10"
            refX="9.5"
            refY="5"
            markerWidth="9"
            markerHeight="9"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path d="M1 1.5 L9.5 5 L1 8.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </marker>
        </defs>
        <path d="M488,168 L297,79" className="fig-edge" markerEnd="url(#fig-arrow)" />
        <path d="M269,79 L78,168" className="fig-edge" markerEnd="url(#fig-arrow)" />
        <path d="M490,172 L80,172" className="fig-edge fig-direct" markerEnd="url(#fig-arrow)" />
        <text x="404" y="112" className="fig-label">
          {relationLabel(first)}
        </text>
        <text x="156" y="112" textAnchor="end" className="fig-label">
          {relationLabel(second)}
        </text>
        <text x="283" y="164" textAnchor="middle" className="fig-label">
          {relationLabel(direct)} · direct
        </text>
        {node(70, 172, lth.shortTitle, lth.year, "start")}
        {node(283, 74, lmc.shortTitle, lmc.year, "middle", true)}
        {node(498, 172, "Permutation Invariance", pi.year, "end")}
      </svg>
      <figcaption>
        <span className="fig-number">Figure 1.</span> Entezari et al. cite the lottery ticket hypothesis directly (
        <Link to={href(direct)}>{relationLabel(direct)}</Link>) and through Frankle et al.’s study of linear mode connectivity (
        <Link to={href(first)}>{relationLabel(first)}</Link>, then <Link to={href(second)}>{relationLabel(second)}</Link>). Each step is a
        citation with a located passage.
      </figcaption>
    </figure>
  );
}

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
      <section className="masthead" aria-labelledby="home-title">
        <div className="masthead-grid">
          <div className="masthead-identity">
            <p className="kicker motif-line">
              {SITE_EYEBROW}
              <CitationArcs paper="permutation-invariance" />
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

      <section className="home-graph" aria-labelledby="feature-title">
        <header className="section-label">
          <h2 id="feature-title">Two routes to the lottery ticket hypothesis</h2>
          <Link to={graphHref({ p: "permutation-invariance" })}>Open this neighbourhood →</Link>
        </header>
        <FigureOne />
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
