import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { review, loadSource } from "virtual:neurofold/review";
import { NoteBody, useNote } from "../components/Reading";
import { INSPECTION_LABEL, type Inspection } from "../data/readings";
import { readingHref, resolveNoteLink } from "../lib/readings";
import "./review.css";

type Target = { type: "paper" | "concept"; id: string };
type Action = { label: string; command: string };
type Item = {
  id: string;
  target: Target;
  targetTitle: string;
  words: number;
  digest: string;
  preview: "reader" | "source" | null;
};
type Candidate = Item & {
  title: string;
  label: string;
  confidence: string;
  evidence: string[];
  embeds: string[];
  privateLinks: string[];
  blocker: string | null;
  actions: Action[];
};
type Overview = Item & {
  state: string;
  inspection: Inspection;
  sources: { label: string; url: string }[];
  approval: string | null;
  curation: string | null;
  rejection: string;
};

const METRICS = [
  ["personal", "Personal (40–60%)"],
  ["overview", "AI overview (30–40%)"],
  ["unavailable", "Unavailable (10–20%)"],
] as const;
type Metrics = Record<(typeof METRICS)[number][0], { count: number; percent: number | null; band: string | null }>;
const GROUPS = { paper: "Papers", concept: "Concepts", combined: "Combined" };

export type ReviewData = {
  scanned: string | null;
  candidates: Candidate[];
  overviews: Overview[];
  coverage: { group: keyof typeof GROUPS; total: number; public: Metrics; preview: Metrics }[];
};

function Coverage() {
  return (
    <section aria-labelledby="review-coverage">
      <h2 id="review-coverage">Reading coverage</h2>
      <p>Each catalogue target counts once. The approval scenario includes eligible candidates and intact readings awaiting release.</p>
      <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="review-coverage">
        <table>
          <thead>
            <tr>
              <th scope="col">Targets</th>
              <th scope="col">Scenario</th>
              {METRICS.map(([key, label]) => <th key={key} scope="col">{label}</th>)}
            </tr>
          </thead>
          {review.coverage.map(row => (
            <tbody key={row.group}>
              {(["public", "preview"] as const).map((scenario, index) => (
                <tr key={scenario}>
                  {index === 0 && <th scope="rowgroup" rowSpan={2}>{GROUPS[row.group]} ({row.total})</th>}
                  <th scope="row">{scenario === "public" ? "Actual public" : "If approved"}</th>
                  {METRICS.map(([key]) => {
                    const { count, percent, band } = row[scenario][key];
                    return <td key={key}>{percent === null ? "0 (n/a)" : `${count} (${percent.toFixed(1)}%, ${band})`}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}

function PreviewLink({ item }: { item: Item }) {
  if (item.preview === "reader") {
    const target = item.target.type === "paper" ? { paper: item.target.id } : { concept: item.target.id };
    return <Link to={readingHref({ ...target, id: item.id })}>Open rendered preview</Link>;
  }
  if (item.preview === "source") return <Link to={`?candidate=${encodeURIComponent(item.id)}`}>Open rendered preview</Link>;
  return null;
}

function CommandList({ actions }: { actions: Action[] }) {
  return (
    <ul className="review-commands">
      {actions.map(({ label, command }) => <li key={label}>{label}<pre><code>{command}</code></pre></li>)}
    </ul>
  );
}

function CandidateCard({ item }: { item: Candidate }) {
  return (
    <li className="note-card">
      <h3>{item.title}</h3>
      <p>{item.target.type === "paper" ? "Paper" : "Concept"} · {item.targetTitle}</p>
      <p>{item.label} · {item.words.toLocaleString("en")} words · {item.confidence} · <code>{item.id}</code></p>
      <dl className="review-fields">
        <dt>Match evidence</dt>
        <dd>{item.evidence.length ? <ul>{item.evidence.map((value, i) => <li key={i}>{value}</li>)}</ul> : "None recorded"}</dd>
        <dt>Scanned source SHA-256</dt>
        <dd><code>{item.digest}</code></dd>
        <dt>Embeds and assets</dt>
        <dd>{item.embeds.length ? <ul>{item.embeds.map((value, i) => <li key={i}>{value}</li>)}</ul> : "None recorded"}</dd>
        <dt>Private links</dt>
        <dd>{item.privateLinks.length ? <ul>{item.privateLinks.map(value => <li key={value}>{value}</li>)}</ul> : "None recorded"}</dd>
      </dl>
      {item.blocker && <p>{item.blocker}</p>}
      <PreviewLink item={item} />
      {item.actions.length > 0 && (
        <details>
          <summary>Owner commands</summary>
          <CommandList actions={item.actions} />
        </details>
      )}
    </li>
  );
}

function OverviewDraft({ draft }: { draft: Overview }) {
  const actions = [{ label: "Reject draft", command: draft.rejection }];
  if (draft.approval) actions.unshift({ label: "Approve AI overview", command: draft.approval });
  if (draft.curation) actions.unshift({ label: "Record as AI-assisted curation (describe your edit)", command: draft.curation });
  return (
    <li>
      <details className="note-card">
        <summary>{draft.targetTitle} · {draft.words.toLocaleString("en")} words</summary>
        <p>{INSPECTION_LABEL[draft.inspection]} · {draft.state}</p>
        {draft.sources.length ? <ul>{draft.sources.map(({ label, url }, i) => (
          <li key={i}>{url.startsWith("https://") ? <a href={url}>{label}</a> : label}</li>
        ))}</ul> : <p>No source recorded.</p>}
        <PreviewLink item={draft} />
        <CommandList actions={actions} />
      </details>
    </li>
  );
}

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
const sourceContext = { base, resolve: resolveNoteLink, figureContext: true };

function RenderedSource({ id, raw }: { id: string; raw: string }) {
  const navigate = useNavigate();
  const note = useNote(raw, sourceContext, id);
  return <NoteBody note={note} base={base} onNavigate={navigate} className="prose reading-prose is-author" />;
}

function SourcePreview({ item }: { item?: Candidate }) {
  const [raw, setRaw] = useState<string>();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!item) return;
    let active = true;
    loadSource(item.id).then(
      result => { if (active) setRaw(result); },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [item]);
  return (
    <section className="owner-review">
      <Link to="/review">Back to owner review</Link>
      <h1>{item?.title ?? "Candidate unavailable"}</h1>
      <p className="preview-banner">Private preview · owner review</p>
      {item && (error ? <p role="alert">Source unavailable. Scan again and restart the private preview.</p>
        : raw === undefined ? <p role="status">Loading preview…</p>
        : <RenderedSource id={item.id} raw={raw} />)}
    </section>
  );
}

export default function Review() {
  const [params] = useSearchParams();
  const selected = params.get("candidate");
  if (selected !== null) {
    return <SourcePreview key={selected} item={review.candidates.find(item => item.id === selected && item.preview === "source")} />;
  }
  return (
    <div className="owner-review">
      <header className="page-head">
        <h1>Owner review</h1>
        <p className="preview-banner">Private preview · This computer only</p>
        <nav aria-label="On this page" className="source-buttons">
          <a href="#review-coverage">Coverage</a>
          <a href="#review-queue">Pending candidates</a>
          <a href="#review-overviews">AI overview drafts</a>
        </nav>
      </header>
      <Coverage />
      <section aria-labelledby="review-queue">
        <h2 id="review-queue">Pending candidates ({review.candidates.length})</h2>
        {!review.scanned && <p>Run <code>npm run readings -- scan</code> and restart the private preview to load the vault inventory.</p>}
        {review.scanned && !review.candidates.length && <p>No pending paper or concept candidates.</p>}
        {review.candidates.length > 0 && <ul className="review-list">{review.candidates.map(item => <CandidateCard key={item.id} item={item} />)}</ul>}
      </section>
      <section aria-labelledby="review-overviews">
        <h2 id="review-overviews">AI overview drafts ({review.overviews.length})</h2>
        {review.overviews.length ? <ul className="review-list">{review.overviews.map(draft => <OverviewDraft key={draft.id} draft={draft} />)}</ul>
          : <p>No pending drafts.</p>}
      </section>
    </div>
  );
}
