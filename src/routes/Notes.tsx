import notes from "virtual:personal-notes";
import { Link, useSearchParams } from "react-router-dom";
import { CONCEPTS, LENSES, conceptById, lensById, linksByPaper, paperById } from "../data/catalogue";
import { MODE, READINGS, readingHref, readingName, type Reading } from "../lib/readings";
import { readingLabel, INSPECTION_LABEL, KIND_LABEL, REVIEW_LABEL, type ReadingKind } from "../data/readings";
import { shortAuthors } from "../lib/cite";
import { fold } from "../lib/search";
import NoteWheel, { collectionLabel } from "../components/NoteWheel";

const KINDS: ReadingKind[] = ["author", "curated", "overview"];
const COLLECTIONS = [
  ["mathematics", "Mathematics"],
  ["machine-learning", "Machine learning"],
  ["papers", "Paper readings"],
  ["concepts", "Concept readings"],
] as const;

type Collection = (typeof COLLECTIONS)[number][0];

function inCollection(r: Reading, collection: Collection) {
  if (collection === "papers") return r.paper !== undefined;
  if (collection === "concepts") return r.concept !== undefined;
  const mathematics = r.concept !== undefined && conceptById.get(r.concept)?.section === "foundations";
  return collection === "mathematics" ? mathematics : !mathematics;
}

function Card({ r }: { r: Reading }) {
  const p = r.paper !== undefined ? paperById.get(r.paper) : undefined;
  const title = p?.title ?? conceptById.get(r.concept ?? "")!.title;
  const name = readingName(r, title);
  return (
    <li className={"note-card is-" + r.kind}>
      <Link to={readingHref(r)} className="note-card-link">
        <span className={"kind-chip is-" + r.kind}>{readingLabel(r)}</span>
        <span className={"note-card-title" + (name.caps ? " is-caps" : "")}>
          {name.repeatsPaper ? p?.shortTitle ?? title : name.text}
        </span>
      </Link>
      <p className="note-card-paper">
        {name.repeatsPaper ? title : p?.shortTitle ?? title} · {p ? `${shortAuthors(p.authors)} ${p.year}` : "Concept"}
      </p>
      <p className="note-card-meta">
        {r.words.toLocaleString("en")} words · {INSPECTION_LABEL[r.source.inspection]} · {REVIEW_LABEL[r.review.scientific]}
        {r.updated ? ` · updated ${r.updated}` : ""}
      </p>
      {p && (
        <p className="note-card-tags">
          {p.lenses.map((l) => (
            <span key={l} className={"lens " + l}>
              {lensById.get(l)?.title}
            </span>
          ))}
        </p>
      )}
    </li>
  );
}

/**
 * The reading library. Each reading has one address — its catalogue page — and
 * this page only lists and filters. In the public build it contains approved
 * readings only; unapproved material appears solely in the private preview,
 * in its own section.
 */
export default function Notes() {
  const [params, setParams] = useSearchParams();
  const collection = COLLECTIONS.find(([id]) => id === params.get("collection"))?.[0];
  const compact = params.get("density") === "compact";
  const kind = KINDS.includes(params.get("kind") as ReadingKind) ? (params.get("kind") as ReadingKind) : "";
  const lens = lensById.has(params.get("lens") ?? "") ? params.get("lens")! : "";
  const concept = conceptById.has(params.get("concept") ?? "") ? params.get("concept")! : "";
  const q = params.get("q") ?? "";
  const update = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: k === "q" });
  };
  const terms = fold(q).split(/\s+/).filter(Boolean);
  const match = (r: Reading) => {
    const p = r.paper !== undefined ? paperById.get(r.paper) : undefined;
    const title = p?.title ?? conceptById.get(r.concept ?? "")!.title;
    const hay = fold([r.title, title, p?.shortTitle, ...(p?.authors ?? []), p?.year].join(" "));
    return (
      (!collection || inCollection(r, collection)) &&
      (!kind || r.kind === kind) &&
      (!lens || p?.lenses.includes(lens)) &&
      (!concept || r.concept === concept || (p && linksByPaper.get(p.id)?.some((l) => l.concept === concept))) &&
      terms.every((t) => hay.includes(t))
    );
  };
  const approved = READINGS.filter((r) => r.publication.status === "approved");
  const pending = READINGS.filter((r) => r.publication.status !== "approved");
  const shown = approved.filter(match);
  const shownPending = pending.filter(match);
  // In the private preview, counts include pending items; publicly there are none.
  const pool = MODE === "preview" ? READINGS : approved;
  const inSelectedCollection = collection ? pool.filter((r) => inCollection(r, collection)) : pool;
  const count = (k: ReadingKind) => inSelectedCollection.filter((r) => r.kind === k).length;
  const clearFilters = () => setParams(compact ? { density: "compact" } : {});
  const group = params.get("group") ?? "";
  const groups = ["Math", "ML", "Opt-research"];
  const filtered = notes.filter(n => (!group || n.collection === group) &&
    terms.every(t => fold(n.title + " " + n.body).includes(t)));
  const listClass = "note-list" + (compact ? " is-compact" : "");
  return (
    <>
      <header className="page-head">
        <p className="kicker">Notes</p>
        <h1>Personal Notes</h1>
      </header>
      {notes.length > 0 && <>
        <NoteWheel />
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Collection">
            <button type="button" aria-pressed={!group} onClick={() => update("group", "")}>All <span className="count">{notes.length}</span></button>
            {groups.map(c => <button key={c} type="button" className={"c-" + c} aria-pressed={group === c} onClick={() => update("group", group === c ? "" : c)}>{collectionLabel(c)} <span className="count">{notes.filter(n => n.collection === c).length}</span></button>)}
          </div>
          <label className="field">
            Collection
            <select value={group} onChange={e => update("group", e.target.value)}>
              <option value="">All collections</option>
              {groups.map(c => <option key={c} value={c}>{collectionLabel(c)}</option>)}
            </select>
          </label>
          {!pool.length && <label className="field field-wide">
            Search notes
            <input type="search" value={q} placeholder="e.g. entropy, attention" onChange={e => update("q", e.target.value)} />
          </label>}
        </div>
        <p role="status" className="result-count">{filtered.length} of {notes.length} published notes</p>
        {groups.map(c => {
          const items = filtered.filter(n => n.collection === c);
          return items.length > 0 && <section key={c} className={"pn-group c-" + c}>
            <h2>{collectionLabel(c)} <span className="count">{items.length}</span></h2>
            <ul className="personal-note-list">
              {items.map(n => <li key={n.id}>
                <Link to={"/notes/" + n.slug}>{n.title}</Link>
                <span className="pn-meta">{n.words} words{n.drawings.length ? <span className="pn-badge is-draw">{n.drawings.length} drawing{n.drawings.length > 1 ? "s" : ""}</span> : null}{n.video ? <span className="pn-badge is-video">{"▶\uFE0E video"}</span> : null}</span>
              </li>)}
            </ul>
          </section>;
        })}
      </>}

      {!notes.length && !approved.length && (
        <section className="notes-none" aria-labelledby="notes-none-title">
          <h2 id="notes-none-title">No reading has been published yet.</h2>
          <p>Readings appear here once the author has approved them for publication.</p>
          <p className="notes-links">
            <Link to="/graph">Explore the graph →</Link>
            <Link to="/hub">Start from a research question →</Link>
            <Link to="/papers">Browse the papers →</Link>
          </p>
        </section>
      )}

      {pool.length>0 && <>
      <div className="notes-collections chips" role="group" aria-label="Reading collections">
        <button type="button" aria-pressed={!collection} onClick={() => update("collection", "")}>
          All readings <span className="count">{approved.length}</span>
        </button>
        {COLLECTIONS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={collection === id} onClick={() => update("collection", id)}>
            {label} <span className="count">{approved.filter((r) => inCollection(r, id)).length}</span>
          </button>
        ))}
      </div>
      <div className="toolbar notes-toolbar" role="search" aria-label="Filter readings">
        <label className="field field-wide">
          <span>Search readings by paper, concept, author or title</span>
          <input type="search" value={q} placeholder="e.g. lottery, Frankle" onChange={(e) => update("q", e.target.value)} />
        </label>
        <label className="field">
          <span>Lens</span>
          <select aria-label="Lens" value={lens} onChange={(e) => update("lens", e.target.value)}>
            <option value="">All lenses</option>
            {LENSES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Concept</span>
          <select aria-label="Concept" value={concept} onChange={(e) => update("concept", e.target.value)}>
            <option value="">All concepts</option>
            {CONCEPTS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <div className="chips" role="group" aria-label="Kind of reading">
          <button type="button" aria-pressed={!kind} onClick={() => update("kind", "")}>
            All kinds <span className="count">{inSelectedCollection.length}</span>
          </button>
          {KINDS.map((k) => (
            <button key={k} type="button" className={"chip kind-" + k} aria-pressed={kind === k} onClick={() => update("kind", kind === k ? "" : k)}>
              {KIND_LABEL[k]} <span className="count">{count(k)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="notes-list-controls">
        <p className="result-count" role="status">
          {shown.length} of {approved.length} published {approved.length === 1 ? "reading" : "readings"}
        </p>
        <div className="chips" role="group" aria-label="List density">
          <button type="button" aria-pressed={!compact} onClick={() => update("density", "")}>Comfortable</button>
          <button type="button" aria-pressed={compact} onClick={() => update("density", "compact")}>Compact</button>
        </div>
      </div>

      {approved.length > 0 && (shown.length ? (
        <ul className={listClass} aria-label="Published readings">
          {shown.map((r) => <Card key={r.id} r={r} />)}
        </ul>
      ) : (
        <section className="empty-state notes-filtered" aria-labelledby="notes-filtered-title">
          <h2 id="notes-filtered-title">No readings match these filters</h2>
          <p>Try a shorter search or choose another collection. Clear the filters to see all {approved.length} published {approved.length === 1 ? "reading" : "readings"}.</p>
          <button type="button" className="button small" onClick={clearFilters}>Clear search and filters</button>
        </section>
      ))}

      </>}
      {MODE === "preview" && pending.length > 0 && (
        <section className="note-group is-pending" aria-labelledby="group-pending">
          <header className="section-label">
            <h2 id="group-pending">Awaiting your review · this computer only</h2>
            <span>
              {pending.length} unapproved items. Not in the public build. Approve with <code>npm run readings</code>.
            </span>
          </header>
          <ul className={listClass}>
            {shownPending.map((r) => (
              <Card key={r.id} r={r} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
