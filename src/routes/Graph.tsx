import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  LENSES,
  PAPERS,
  RELATIONS,
  YEARS,
  LINKS,
  CONCEPTS,
  paperById,
  lensById,
  conceptById,
  linksByPaper,
  linksByConcept,
  LINK_LABEL,
  linkKey,
} from "../data/catalogue";
import notes from "virtual:personal-notes";
import Diagram from "../components/Diagram";
import OverviewMap from "../components/OverviewMap";
import { ConceptFocus, ConceptOverview } from "../components/ConceptView";
import { ConceptRows, EditorialRows, Lineage, LinkEvidence, RelationCard } from "../components/Relation";
import Ext from "../components/Ext";
import { ReadingMark } from "../components/ContextRail";
import { personalPaper, readingHref, readingsByPaper } from "../lib/readings";
import { readingLabel } from "../data/readings";
import { edgeKey } from "../lib/lineage";
import { authorLine, shortAuthors } from "../lib/cite";
import { search } from "../lib/search";

type Mode = "citations" | "concepts" | "combined";
const MODES: [Mode, string, string][] = [
  ["citations", "Citations", "Paper cites paper: a fact of the reference list."],
  ["concepts", "Concepts", "Paper bears on concept: a curated, quote-backed relationship."],
  ["combined", "Combined", "Both layers around one paper, drawn in different line styles."],
];

/** Citation-step distance from `id` for every paper within `depth` steps, either direction. */
function distances(id: string, depth: number) {
  const dist = new Map([[id, 0]]);
  let frontier = [id];
  for (let d = 1; d <= depth; d++) {
    const next: string[] = [];
    for (const r of RELATIONS)
      for (const [a, b] of [
        [r.source, r.target],
        [r.target, r.source],
      ])
        if (frontier.includes(a) && !dist.has(b)) {
          dist.set(b, d);
          next.push(b);
        }
    frontier = next;
  }
  return dist;
}
const neighbourhood = (id: string, depth: number) => new Set(distances(id, depth).keys());

export default function Graph() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<string[] | null>(null);
  const [query, setQuery] = useState("");
  const get = (k: string) => params.get(k) ?? "";
  const mode: Mode = (["citations", "concepts", "combined"] as const).find((m) => m === get("mode")) ?? "citations";
  const id = paperById.has(get("p")) ? get("p") : "";
  const concept = conceptById.has(get("c")) ? get("c") : "";
  const lens = lensById.has(get("lens")) ? get("lens") : "";
  const from = YEARS.includes(+get("from")) ? +get("from") : YEARS[0];
  const to = YEARS.includes(+get("to")) ? +get("to") : YEARS[YEARS.length - 1];
  const depth = get("depth") === "2" ? 2 : 1;
  const showAll = get("all") === "1";
  const edge = RELATIONS.find((r) => edgeKey(r) === get("r"));
  const link = LINKS.find((l) => linkKey(l) === get("l"));
  const selected = paperById.get(id);
  const note = notes.find(n => n.slug === get("note"));
  const neighbours = note ? notes.filter(n => n.id !== note.id &&
    (note.links.includes("/notes/" + n.slug) || n.links.includes("/notes/" + note.slug))) : [];

  // Every selection is a URL, so it can be shared and Back restores it.
  const go = (next: Record<string, string | number | undefined>, replace = false) => {
    const merged: Record<string, string | number | undefined> = {
      mode: mode === "citations" ? "" : mode,
      p: id,
      c: concept,
      r: edge ? edgeKey(edge) : "",
      l: link ? linkKey(link) : "",
      lens,
      from: from === YEARS[0] ? "" : from,
      to: to === YEARS[YEARS.length - 1] ? "" : to,
      depth: depth === 2 ? 2 : "",
      all: showAll ? 1 : "",
      ...next,
    };
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) if (v !== "" && v !== undefined) q.set(k, String(v));
    const s = q.toString().replace(/%7E/gi, "~");
    navigate({ search: s ? "?" + s : "" }, { replace });
  };

  useEffect(() => {
    if (!edge && !link) return;
    const el = document.getElementById("evidence-pane");
    const rect = el?.getBoundingClientRect();
    if (rect && (rect.top > innerHeight - 120 || rect.bottom < 0))
      el!.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [edge, link]);

  const focusPapers = useMemo(() => {
    if (!id) return [];
    const ids = neighbourhood(id, depth);
    return PAPERS.filter((p) => ids.has(p.id) && ((p.year >= from && p.year <= to) || p.id === id));
  }, [id, depth, from, to]);
  const focusIds = new Set(focusPapers.map((p) => p.id));
  // Progressive disclosure: by default only citations that step outward from
  // the selected paper; citations among its neighbours appear on request.
  const focusEdges = useMemo(() => {
    const dist = distances(id, depth);
    return RELATIONS.filter(
      (r) => focusIds.has(r.source) && focusIds.has(r.target) && (showAll || Math.abs((dist.get(r.source) ?? 9) - (dist.get(r.target) ?? 9)) === 1),
    );
  }, [focusPapers, showAll]); // eslint-disable-line react-hooks/exhaustive-deps
  const hiddenAmong = id
    ? RELATIONS.filter((r) => focusIds.has(r.source) && focusIds.has(r.target)).length - (showAll ? RELATIONS.filter((r) => focusIds.has(r.source) && focusIds.has(r.target)).length : focusEdges.length)
    : 0;
  const lane = useMemo(() => {
    if (mode !== "combined" || !id) return { concepts: [], links: [] };
    const cs = (linksByPaper.get(id) ?? []).map((l) => l.concept);
    const unique = [...new Set(cs)];
    return {
      concepts: unique.map((c) => ({ id: c, title: conceptById.get(c)!.title })),
      links: LINKS.filter((l) => unique.includes(l.concept) && focusIds.has(l.paper)).map((l) => ({ paper: l.paper, concept: l.concept, key: linkKey(l) })),
    };
  }, [mode, id, focusPapers]); // eslint-disable-line react-hooks/exhaustive-deps
  const hits = query.trim() ? search(query, ["paper", "concept", "reading"])
    .filter(hit => hit.kind !== "reading" || hit.href.startsWith("/notes/")).slice(0, 6) : [];
  const choose = (kind: string, target: string) => {
    setQuery("");
    if (kind === "reading") navigate("/graph?note=" + target);
    else if (kind === "concept") go({ mode: mode === "citations" ? "concepts" : mode, c: target, p: "", r: "", l: "" });
    else go({ mode: mode === "concepts" ? "combined" : mode, p: target, c: "", r: "", l: "" });
  };
  const hiddenOutside = id ? neighbourhood(id, depth).size - focusPapers.length : 0;

  return (
    <>
      <header className="page-head graph-head">
        <p className="kicker">Graph</p>
        <h1>Literature, citations and concepts</h1>
        <p className="lede">
          {PAPERS.length} papers, {RELATIONS.length} citations taken from their reference lists, and {LINKS.length} curated links to{" "}
          {CONCEPTS.length} concepts. Citations are facts of the literature; concept links are editorial and each rests on a quoted passage.
        </p>
      </header>

      {note && <section aria-label="Note connections">
        <h2><Link to={"/notes/" + note.slug}>{note.title}</Link></h2>
        {note.target && <Link to={"/" + note.target.type + "s/" + note.target.id}>
          {(note.target.type === "paper" ? paperById : conceptById).get(note.target.id)?.title}
        </Link>}
        {neighbours.length > 0 && <ul>{neighbours.map(n => <li key={n.id}>
          <Link to={"/graph?note=" + n.slug}>{n.title}</Link>
          {" · "}{note.links.includes("/notes/" + n.slug) ? "Linked note" : "Backlink"}
        </li>)}</ul>}
      </section>}

      <div className="graph-modes" role="tablist" aria-label="Graph layer">
        {MODES.map(([m, label, gloss]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} className={"mode-tab" + (mode === m ? " is-active" : "")} onClick={() => go({ mode: m === "citations" ? "" : m, ...(m === "concepts" ? { r: "" } : {}) })}>
            <span className="mode-label">
              <span className={"mode-key mode-" + m} aria-hidden="true" /> {label}
            </span>
            <span className="mode-gloss">{gloss}</span>
          </button>
        ))}
      </div>

      <div className="toolbar graph-toolbar">
        <div className="field graph-search">
          <label htmlFor="graph-search">{notes.length ? "Find a paper, concept or note" : "Find a paper or concept"}</label>
          <input
            id="graph-search"
            type="search"
            value={query}
            placeholder="Title, author or concept"
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hits[0]) {
                e.preventDefault();
                choose(hits[0].kind, hits[0].id);
              }
            }}
          />
          {hits.length > 0 && (
            <ul className="graph-hits" aria-label="Matches">
              {hits.map((h) => (
                <li key={h.kind + h.id}>
                  <button type="button" onClick={() => choose(h.kind, h.id)}>
                    <span className="hit-kind">{h.kind === "paper" ? "Paper" : h.kind === "concept" ? "Concept" : "Note"}</span> {h.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label className="field field-narrow">
          <span>From</span>
          <select aria-label="From year" value={from} onChange={(e) => go({ from: +e.target.value === YEARS[0] ? "" : e.target.value }, true)}>
            {YEARS.filter((y) => y <= to).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="field field-narrow">
          <span>To</span>
          <select aria-label="To year" value={to} onChange={(e) => go({ to: +e.target.value === YEARS[YEARS.length - 1] ? "" : e.target.value }, true)}>
            {YEARS.filter((y) => y >= from).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        {(id || concept || lens || edge || link || from !== YEARS[0] || to !== YEARS[YEARS.length - 1]) && (
          <button type="button" className="quiet" onClick={() => go({ p: "", c: "", r: "", l: "", lens: "", from: "", to: "", depth: "" })}>
            Reset view
          </button>
        )}
        <div className="chips" role="group" aria-label="Research lens">
          <button type="button" aria-pressed={!lens} onClick={() => go({ lens: "" }, true)}>
            All lenses
          </button>
          {LENSES.map((l) => (
            <button key={l.id} type="button" className={"chip " + l.id} aria-pressed={lens === l.id} onClick={() => go({ lens: lens === l.id ? "" : l.id }, true)}>
              {l.title}
            </button>
          ))}
        </div>
      </div>

      <aside className="graph-legend" aria-label="Graph legend">
        <p><strong>Graph layers</strong> · A solid arrow points from a paper to a work it cites. A dashed line joins a paper to an editorially linked concept.</p>
        <p className="rail-legend"><strong>Citation evidence</strong> ·{" "}
          <span className="status-dot is-checked" aria-hidden="true" /> Checked against the PDF ·{" "}
          <span className="status-dot is-auto" aria-hidden="true" /> Passage located automatically ·{" "}
          <span className="status-dot is-list" aria-hidden="true" /> Reference list only
        </p>
      </aside>

      {/* ---------- the drawing ---------- */}
      {mode !== "concepts" && selected && (
        <>
          <div className="focus-bar">
            <p>
              <strong>{selected.shortTitle}</strong> and the papers within {depth === 1 ? "one citation step" : "two citation steps"}
              {hiddenOutside > 0 && ` · ${hiddenOutside} outside ${from}–${to} hidden`}
            </p>
            <div className="focus-actions">
              {(hiddenAmong > 0 || showAll) && (
                <button type="button" className="quiet" onClick={() => go({ all: showAll ? "" : 1 }, true)}>
                  {showAll ? "Only citations from the selected paper outward" : `Also show ${hiddenAmong} citations among these papers`}
                </button>
              )}
              <button type="button" className="quiet" onClick={() => go({ depth: depth === 1 ? 2 : "" })}>
                {depth === 1 ? "Expand to two steps" : "Collapse to one step"}
              </button>
              <button type="button" className="quiet" onClick={() => go({ p: "", r: "", l: "" })}>
                Back to overview
              </button>
            </div>
          </div>
          <Diagram
            papers={focusPapers}
            edges={focusEdges}
            selected={id}
            selectedEdge={edge ? edgeKey(edge) : ""}
            lens={lens}
            preview={preview}
            concepts={lane.concepts}
            conceptLinks={lane.links}
            selectedLink={link ? linkKey(link) : ""}
            onSelect={(p) => go({ p, r: "", l: "" })}
            onSelectEdge={(e) => go({ r: edgeKey(e), l: "" })}
            onSelectConcept={(c) => {
              const l = (linksByConcept.get(c) ?? []).find((x) => x.paper === id);
              go({ l: l ? linkKey(l) : "", r: "" });
            }}
            caption={
              mode === "combined"
                ? "Solid arrows are citations, pointing back in time; dashed lines join papers to concepts they bear on. Select a number or a concept for its evidence."
                : "Years run left to right; each arrow points from a citing paper to the work it cites. Numbers name citations; select one for its evidence."
            }
          />
        </>
      )}
      {mode !== "concepts" && !selected && (
        <OverviewMap lens={lens} from={from} to={to} onSelect={(p) => go({ p, r: "", l: "" })} />
      )}
      {mode === "concepts" && !concept && <ConceptOverview lens={lens} onSelect={(c) => go({ c, l: "" })} />}
      {mode === "concepts" && concept && (
        <>
          <div className="focus-bar">
            <p>
              <strong><Link to={"/concepts/" + concept}>{conceptById.get(concept)!.title}</Link></strong> — {new Set((linksByConcept.get(concept) ?? []).map((l) => l.paper)).size} papers
            </p>
            <div className="focus-actions">
              <button type="button" className="quiet" onClick={() => go({ c: "", l: "" })}>
                All concepts
              </button>
            </div>
          </div>
          <ConceptFocus id={concept} lens={lens} selectedLink={link ? linkKey(link) : ""} onSelectLink={(k) => go({ l: k })} onSelectConcept={(c) => go({ c, l: "" })} />
        </>
      )}

      {/* ---------- evidence, directly beneath ---------- */}
      <div className="reading-pane" id="evidence-pane" aria-live="polite">
        {edge && (
          <section className="selected-relation" aria-labelledby="sel-rel">
            <header className="section-label">
              <h2 id="sel-rel">Selected citation</h2>
              <button type="button" className="quiet" onClick={() => go({ r: "" })}>
                Close
              </button>
            </header>
            <RelationCard edge={edge} current={id || undefined} selected />
          </section>
        )}
        {link && (
          <section className="selected-relation is-editorial" aria-labelledby="sel-link">
            <header className="section-label">
              <h2 id="sel-link">Selected relationship</h2>
              <button type="button" className="quiet" onClick={() => go({ l: "" })}>
                Close
              </button>
            </header>
            <article className="relation is-selected link-card">
              <h3 className="link-head">
                <Link to={"/papers/" + link.paper}>{paperById.get(link.paper)!.shortTitle}</Link>
                <span className={"link-type t-" + link.type}>{LINK_LABEL[link.type].verb}</span>
                <Link to={"/concepts/" + link.concept}>{conceptById.get(link.concept)!.title}</Link>
              </h3>
              <LinkEvidence link={link} />
            </article>
          </section>
        )}

        {selected && mode !== "concepts" && (
          <section className="focus" aria-labelledby="focus-title">
            <header className="focus-head">
              <p className="kicker">
                Selected paper · {selected.venue} {selected.year}
              </p>
              <h2 id="focus-title">
                <Link to={"/papers/" + selected.id}>{selected.title}</Link>
              </h2>
              <p className="byline">{authorLine(selected.authors)}</p>
              {selected.summary && <p className="focus-summary">{selected.summary.overview}</p>}
              <p className="focus-links">
                {personalPaper(selected.id) ? <Link to={"/notes/"+personalPaper(selected.id)!.slug}>Personal Notes →</Link> : readingsByPaper.get(selected.id)?.[0] ? (
                  <Link className="button small" to={readingHref(readingsByPaper.get(selected.id)![0])}>
                    <ReadingMark paper={selected.id} /> Read: {readingLabel(readingsByPaper.get(selected.id)![0])} →
                  </Link>
                ) : null}
                <Link to={"/papers/" + selected.id}>Paper page →</Link>
                <a href={selected.url} rel="noopener noreferrer">
                  Original source
                  <Ext />
                </a>
              </p>
            </header>
            <div className="focus-columns">
              <Lineage id={selected.id} selected={edge ? edgeKey(edge) : undefined} onPreview={setPreview} />
              <div className="lineage">
                <section className="lineage-section" aria-labelledby="focus-concepts">
                  <header className="section-label">
                    <h3 id="focus-concepts">Concepts</h3>
                    <span>Editorial · quote-backed</span>
                  </header>
                  <ConceptRows paper={selected.id} selected={link ? linkKey(link) : undefined} />
                  <EditorialRows paper={selected.id} />
                </section>
              </div>
            </div>
          </section>
        )}

        {!selected && mode !== "concepts" && (
          <section className="paper-index" aria-labelledby="paper-index-title">
            <header className="section-label">
              <h2 id="paper-index-title">Start from a paper</h2>
              <span>
                {PAPERS.filter((p) => (!lens || p.lenses.includes(lens)) && p.year >= from && p.year <= to).length} papers, by year
              </span>
            </header>
            <ul>
              {[...PAPERS]
                .filter((p) => (!lens || p.lenses.includes(lens)) && p.year >= from && p.year <= to)
                .sort((a, b) => a.year - b.year || a.shortTitle.localeCompare(b.shortTitle))
                .map((p) => {
                  const out = RELATIONS.filter((r) => r.source === p.id).length;
                  const inc = RELATIONS.filter((r) => r.target === p.id).length;
                  return (
                    <li key={p.id}>
                      <button type="button" className={"index-row " + p.primaryLens} onClick={() => go({ p: p.id, r: "", l: "" })}>
                        <span className="index-year">{p.year}</span>
                        <span className="index-title">{p.shortTitle}</span>
                        <span className="index-degree">
                          {shortAuthors(p.authors)} · cites {out} · cited by {inc}
                        </span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
