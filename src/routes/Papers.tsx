import { Link, useSearchParams } from "react-router-dom";
import { CONCEPTS, LENSES, PAPERS, YEARS, citesIn, citesOut, conceptById, lensById, linksByPaper, paperById, type Paper } from "../data/catalogue";
import { summarySource, authorLine } from "../lib/cite";
import { search } from "../lib/search";
import { personalPaper, READINGS, readingLevel, readingsByPaper, readingHref } from "../lib/readings";
import { readingLabel, KIND_LABEL } from "../data/readings";
import { ReadingMark } from "../components/ContextRail";

const READING_FILTERS: [string, string][] = [
  ["", "Any"],
  ["author", "Author’s notes"],
  ["curated", "Author-curated"],
  ...(READINGS.some(r=>r.kind==="overview") ? [["overview","AI overview"] as [string,string]] : []),
  ...(PAPERS.some(p=>personalPaper(p.id)) ? [["personal","Personal Notes"] as [string,string]] : []),
  ["any", "Any reading"],
  ["none", KIND_LABEL.none],
];

function Entry({ paper: p }: { paper: Paper }) {
  const cites = citesOut.get(p.id)?.length ?? 0;
  const citedBy = citesIn.get(p.id)?.length ?? 0;
  const personal=personalPaper(p.id);
  const readings = readingsByPaper.get(p.id) ?? [];
  return (
    <article className="entry" data-paper={p.id}>
      <span className="entry-year">{p.year}</span>
      <div className="entry-body">
        <h3>
          <Link to={"/papers/" + p.id}>{p.title}</Link>
        </h3>
        <p className="entry-authors">
          {authorLine(p.authors, 3)} · <span className="venue">{p.venue}</span>
          {p.arxiv && <span className="entry-arxiv"> · arXiv:{p.arxiv}</span>}
        </p>
        <p className="entry-meta">
          {p.lenses.map((l) => (
            <span key={l} className={"lens " + l}>
              {lensById.get(l)?.title}
            </span>
          ))}
          {p.summary && <span>{summarySource(p.summary.basis)}</span>}
          <span className="entry-links">
            cites {cites} · cited by {citedBy}
          </span>
          {personal ? <Link className="entry-reading" to={"/notes/"+personal.slug}>Personal Notes</Link> : readings.length ? (
            <Link className="entry-reading" to={readingHref(readings[0])}>
              <ReadingMark paper={p.id} /> {readingLabel(readings[0])}
              {readings.length > 1 ? ` +${readings.length - 1}` : ""}
            </Link>
          ) : (
            <span>{KIND_LABEL.none}</span>
          )}
        </p>
      </div>
    </article>
  );
}

const ORDERS: [string, string][] = [
  ["new", "Newest first"],
  ["old", "Oldest first"],
  ["cited", "Most cited here"],
  ["title", "Title A–Z"],
];

export default function Papers() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const lens = lensById.has(params.get("lens") ?? "") ? params.get("lens")! : "";
  const concept = conceptById.has(params.get("concept") ?? "") ? params.get("concept")! : "";
  const reading = READING_FILTERS.some(([r]) => r && r === params.get("reading")) ? params.get("reading")! : "";
  const order = ORDERS.some(([o]) => o === params.get("order")) ? params.get("order")! : "new";
  const from = YEARS.includes(Number(params.get("from"))) ? Number(params.get("from")) : YEARS[0];
  const to = YEARS.includes(Number(params.get("to"))) ? Number(params.get("to")) : YEARS[YEARS.length - 1];
  const update = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: k === "q" });
  };
  const ranked = q.trim() ? search(q, ["paper"]).map((h) => paperById.get(h.id)) : PAPERS;
  const matches = ranked
    .filter((p): p is Paper => !!p)
    .filter(
      (p) =>
        (!lens || p.lenses.includes(lens)) &&
        (!concept || (linksByPaper.get(p.id) ?? []).some((l) => l.concept === concept)) &&
        (!reading ||
          (reading==="personal" ? !!personalPaper(p.id) : reading === "any" ? readingLevel(p.id) !== "none" : reading === "none" ? readingLevel(p.id) === "none" : (readingsByPaper.get(p.id) ?? []).some((r) => r.kind === reading))) &&
        p.year >= from &&
        p.year <= to,
    );
  const sorted = q.trim()
    ? matches
    : [...matches].sort((a, b) =>
        order === "title"
          ? a.title.localeCompare(b.title)
          : order === "cited"
            ? (citesIn.get(b.id)?.length ?? 0) - (citesIn.get(a.id)?.length ?? 0) || a.title.localeCompare(b.title)
            : (order === "old" ? a.year - b.year : b.year - a.year) || a.title.localeCompare(b.title),
      );
  const grouped = !q.trim() && (order === "new" || order === "old");
  const years = [...new Set(sorted.map((p) => p.year))];
  return (
    <>
      <header className="page-head">
        <p className="kicker">Papers</p>
        <h1>Bibliography</h1>
        <p className="lede">
          {PAPERS.length} papers across five lenses. The catalogue was assembled with AI assistance. Counts show
          citations between papers in this collection.
        </p>
      </header>
      <div className="toolbar" role="search">
        <label className="field field-wide">
          <span>Search titles, authors, concepts and arXiv IDs</span>
          <input type="search" value={q} placeholder="e.g. Frankle 2020, arXiv:1803.03635" onChange={(e) => update("q", e.target.value)} />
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
        <label className="field">
          <span>Reading</span>
          <select aria-label="Reading" value={reading} onChange={(e) => update("reading", e.target.value)}>
            {READING_FILTERS.map(([r, label]) => (
              <option key={r} value={r}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field field-narrow">
          <span>From</span>
          <select aria-label="From year" value={from} onChange={(e) => update("from", e.target.value === String(YEARS[0]) ? "" : e.target.value)}>
            {YEARS.filter((y) => y <= to).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="field field-narrow">
          <span>To</span>
          <select aria-label="To year" value={to} onChange={(e) => update("to", e.target.value === String(YEARS[YEARS.length - 1]) ? "" : e.target.value)}>
            {YEARS.filter((y) => y >= from).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Order</span>
          <select aria-label="Order" value={order} onChange={(e) => update("order", e.target.value === "new" ? "" : e.target.value)} disabled={!!q.trim()}>
            {ORDERS.map(([o, label]) => (
              <option key={o} value={o}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="chips" role="group" aria-label="Research lens">
          <button type="button" aria-pressed={!lens} onClick={() => update("lens", "")}>
            All lenses
          </button>
          {LENSES.map((l) => (
            <button key={l.id} type="button" className={"chip " + l.id} aria-pressed={lens === l.id} onClick={() => update("lens", lens === l.id ? "" : l.id)}>
              {l.title} <span className="count">{PAPERS.filter((p) => p.lenses.includes(l.id)).length}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="result-count" role="status">
        {sorted.length === PAPERS.length ? `All ${sorted.length} papers` : `${sorted.length} of ${PAPERS.length} papers`}
        {lens && ` in ${lensById.get(lens)!.title}`}
        {concept && ` on ${conceptById.get(concept)!.title.toLowerCase()}`}
        {reading && ` · ${READING_FILTERS.find(([r]) => r === reading)![1].toLowerCase()}`}
        {q && ` matching “${q}”, best match first`}
      </p>
      <div className="bibliography">
        {grouped
          ? years.map((y) => (
              <section key={y} className="year-group" aria-label={String(y)}>
                {sorted
                  .filter((p) => p.year === y)
                  .map((p) => (
                    <Entry key={p.id} paper={p} />
                  ))}
              </section>
            ))
          : sorted.map((p) => <Entry key={p.id} paper={p} />)}
      </div>
      {!sorted.length && (
        <div className="empty-state">
          <h2>No matching papers</h2>
          <p>Try an author surname or arXiv ID, or clear the filters to browse the full bibliography.</p>
          <button type="button" onClick={() => setParams(new URLSearchParams())}>
            Clear search and filters
          </button>
        </div>
      )}
    </>
  );
}
