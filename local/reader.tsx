import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Reading from "../src/components/Reading.tsx";
import { pageTitle, SITE_NAME } from "../src/lib/identity";
import { MARKER_KINDS, MARKER_META, type MarkerKind } from "../src/lib/markers";
import "../src/styles/atlas.css";
import "./workspace.css";

// ---------- data ----------

type Kind = "link" | "embed" | MarkerKind;
type GNode = { id: string; path: string; title: string; collection: string; shelf: string; tags: string[]; markers: MarkerKind[]; missing: number };
type GEdge = { source: string; target: string; kinds: Kind[] };
type Graph = { nodes: GNode[]; edges: GEdge[] };
type Row = GNode & { links: number; backlinks: number; score: number; snippet: string };
type Note = GNode & {
  raw: string;
  aliases: string[];
  links: Record<string, string>;
  missing: string[];
  backlinks: string[];
  out: { id: string; kinds: Kind[] }[];
  warning: string;
};

const KIND_LABEL: Record<Kind, string> = {
  link: "Reference",
  embed: "Embedded",
  ...Object.fromEntries(MARKER_KINDS.map((k) => [k, MARKER_META[k].label])),
} as Record<Kind, string>;
const KINDS: Kind[] = ["link", "embed", ...MARKER_KINDS];
const glyph = (k: Kind) => (k === "link" ? "—" : k === "embed" ? "⧉" : MARKER_META[k].glyph);
const isMarker = (k: Kind) => k !== "link" && k !== "embed";

async function get<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error(response.status === 404 ? "This note is not in the index." : "The local server did not answer.");
  return response.json();
}

// Navigation lives in the URL so Back and Forward work and views can be bookmarked.
function useLocationState() {
  const read = () => Object.fromEntries(new URLSearchParams(location.search)) as Record<string, string>;
  const [state, setState] = useState(read);
  useEffect(() => {
    const onPop = () => setState(read());
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  const go = useCallback((next: Record<string, string | undefined>, replace = false) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) q.set(k, v);
    const url = "/" + (q.toString() ? "?" + q : "");
    history[replace ? "replaceState" : "pushState"](null, "", url);
    setState(read());
    if (!replace) scrollTo(0, 0);
  }, []);
  return [state, go] as const;
}

// ---------- neighbourhood graph ----------

/**
 * Backlinks on the left, the note in the middle, outgoing links on the right,
 * mutual links beneath the note. Each line is typed by the context the link
 * was written in. Columns are capped so a hub stays readable.
 */
function Neighbourhood({ note, graph, kinds, onOpen }: { note: Note; graph: Graph; kinds: Set<Kind>; onOpen: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const degree = useMemo(() => {
    const d = new Map<string, number>();
    for (const e of graph.edges) {
      d.set(e.source, (d.get(e.source) ?? 0) + 1);
      d.set(e.target, (d.get(e.target) ?? 0) + 1);
    }
    return d;
  }, [graph]);
  const keep = (k: Kind[]) => !kinds.size || k.some((x) => kinds.has(x));
  const outgoing = graph.edges.filter((e) => e.source === note.id && keep(e.kinds));
  const incoming = graph.edges.filter((e) => e.target === note.id && keep(e.kinds));
  const outIds = new Set(outgoing.map((e) => e.target));
  const inIds = new Set(incoming.map((e) => e.source));
  type Item = { id: string; kinds: Kind[]; dir: "in" | "out" | "both" };
  const order = (a: Item, b: Item) =>
    Number(b.kinds.some(isMarker)) - Number(a.kinds.some(isMarker)) ||
    (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0) ||
    byId.get(a.id)!.title.localeCompare(byId.get(b.id)!.title);
  const left: Item[] = incoming.filter((e) => !outIds.has(e.source)).map((e) => ({ id: e.source, kinds: e.kinds, dir: "in" as const })).sort(order);
  const right: Item[] = outgoing.filter((e) => !inIds.has(e.target)).map((e) => ({ id: e.target, kinds: e.kinds, dir: "out" as const })).sort(order);
  const both: Item[] = outgoing
    .filter((e) => inIds.has(e.target))
    .map((e) => ({ id: e.target, kinds: [...new Set([...e.kinds, ...incoming.find((i) => i.source === e.target)!.kinds])], dir: "both" as const }))
    .sort(order);
  const cap = expanded ? Infinity : 10;
  const hidden = Math.max(0, left.length - cap) + Math.max(0, right.length - cap) + Math.max(0, both.length - cap);

  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ d: string; kinds: Kind[]; key: string }[]>([]);
  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    const measure = () => {
      const origin = root.getBoundingClientRect();
      const focus = root.querySelector(".nb-focus")!.getBoundingClientRect();
      const fy = focus.top + focus.height / 2 - origin.top;
      const next: typeof lines = [];
      for (const el of root.querySelectorAll<HTMLElement>("[data-edge]")) {
        const r = el.getBoundingClientRect();
        const y = r.top + r.height / 2 - origin.top;
        const kinds = el.dataset.kinds!.split(",") as Kind[];
        const dir = el.dataset.edge ?? "";
        const itemId = el.dataset.id ?? "";
        if (dir === "in") {
          const x1 = r.right - origin.left + 4;
          const x2 = focus.left - origin.left - 2;
          next.push({ key: itemId + dir, kinds, d: `M${x1},${y} C${(x1 + x2) / 2},${y} ${(x1 + x2) / 2},${fy} ${x2},${fy}` });
        } else if (dir === "out" || dir === "missing") {
          const x1 = focus.right - origin.left + 2;
          const x2 = r.left - origin.left - 4;
          next.push({ key: itemId + dir, kinds, d: `M${x1},${fy} C${(x1 + x2) / 2},${fy} ${(x1 + x2) / 2},${y} ${x2},${y}` });
        } else {
          const spine = r.left - origin.left - 12;
          const y1 = focus.bottom - origin.top + 2;
          const x2 = r.left - origin.left - 3;
          next.push({ key: itemId + dir, kinds, d: `M${spine},${y1} L${spine},${y} L${x2},${y}` });
        }
      }
      setLines(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [note.id, kinds, expanded, graph]);

  const item = (it: Item) => {
    const n = byId.get(it.id)!;
    return (
      <li key={it.id + it.dir}>
        <button type="button" className="nb-item" data-edge={it.dir} data-id={it.id} data-kinds={it.kinds.join(",")} onClick={() => onOpen(it.id)}>
          <span className="nb-title">{n.title}</span>
          <span className="nb-meta">
            {it.kinds.map((k) => (
              <span key={k} className={"kind kind-" + k} title={KIND_LABEL[k]}>
                {glyph(k)} {isMarker(k) ? k : KIND_LABEL[k]}
              </span>
            ))}
            <span className="nb-shelf">{n.shelf || "vault root"}</span>
          </span>
        </button>
      </li>
    );
  };
  const empty = !left.length && !right.length && !both.length && !note.missing.length;
  return (
    <figure className="neighbourhood" aria-label={`Links around ${note.title}`}>
      <div className="nb-grid" ref={box}>
        <svg className="nb-lines" aria-hidden="true">
          {lines.map((l) => (
            <path key={l.key} d={l.d} className={"nb-line " + (l.kinds.some(isMarker) ? "is-marker" : l.kinds.includes("embed") ? "is-embed" : l.kinds[0] === ("missing" as Kind) ? "is-missing" : "")} />
          ))}
        </svg>
        <section className="nb-col nb-in" aria-label="Backlinks">
          <h3>
            Links here <span>{left.length}</span>
          </h3>
          <ul>{left.slice(0, cap).map(item)}</ul>
        </section>
        <section className="nb-col nb-centre" aria-label="This note and mutual links">
          <div className="nb-focus">
            <span className="nb-focus-title">{note.title}</span>
            <span className="nb-shelf">{note.shelf || "vault root"}</span>
          </div>
          {both.length > 0 && (
            <>
              <h3>
                Both directions <span>{both.length}</span>
              </h3>
              <ul className="nb-both">{both.slice(0, cap).map(item)}</ul>
            </>
          )}
        </section>
        <section className="nb-col nb-out" aria-label="Outgoing links">
          <h3>
            Links from here <span>{right.length}</span>
          </h3>
          <ul>
            {right.slice(0, cap).map(item)}
            {note.missing.map((m) => (
              <li key={"missing" + m}>
                <span className="nb-item is-missing" data-edge="missing" data-id={m} data-kinds="missing">
                  <span className="nb-title">Private or unavailable</span>
                  <span className="nb-meta">outside the readable folders, or no such note</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {empty && <p className="empty">{kinds.size ? "No link of the selected kinds." : "This note has no links in either direction."}</p>}
      {hidden > 0 && (
        <button type="button" className="quiet" onClick={() => setExpanded(true)}>
          Show {hidden} more
        </button>
      )}
      {expanded && (
        <button type="button" className="quiet" onClick={() => setExpanded(false)}>
          Show fewer
        </button>
      )}
    </figure>
  );
}

// ---------- collection map ----------

/** Links aggregated between folders: the vault at a readable scale. */
function CollectionMap({ graph, shelf, onPick }: { graph: Graph; shelf: string; onPick: (s: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const { shelves, links } = useMemo(() => {
    const count = new Map<string, number>();
    for (const n of graph.nodes) count.set(n.shelf || "vault root", (count.get(n.shelf || "vault root") ?? 0) + 1);
    const pair = new Map<string, number>();
    for (const e of graph.edges) {
      const a = byId.get(e.source)!.shelf || "vault root";
      const b = byId.get(e.target)!.shelf || "vault root";
      if (a === b) continue;
      const k = [a, b].sort().join("\u0000");
      pair.set(k, (pair.get(k) ?? 0) + 1);
    }
    return {
      shelves: [...count].sort((a, b) => a[0].localeCompare(b[0])),
      links: [...pair].map(([k, n]) => ({ a: k.split("\u0000")[0], b: k.split("\u0000")[1], n })),
    };
  }, [graph, byId]);
  const R = 250;
  const C = 380;
  const pos = new Map(shelves.map(([s], i) => {
    const t = (i / shelves.length) * Math.PI * 2 - Math.PI / 2;
    return [s, { x: C + R * Math.cos(t), y: C + R * Math.sin(t), t }];
  }));
  const active = hover ?? (shelf || null);
  const max = Math.max(1, ...links.map((l) => l.n));
  return (
    <figure className="collection-map">
      <svg viewBox="0 0 760 760" role="img" aria-label="Links between folders of the vault; the table below lists the same counts.">
        {links.map((l) => {
          const a = pos.get(l.a)!;
          const b = pos.get(l.b)!;
          const on = active && (l.a === active || l.b === active);
          return (
            <path
              key={l.a + l.b}
              d={`M${a.x},${a.y} Q${C},${C} ${b.x},${b.y}`}
              className={"cm-link" + (on ? " is-on" : active ? " is-off" : "")}
              style={{ strokeWidth: 0.6 + 3.4 * Math.sqrt(l.n / max) }}
            />
          );
        })}
        {shelves.map(([s, n]) => {
          const p = pos.get(s)!;
          const right = Math.cos(p.t) >= 0;
          return (
            <g
              key={s}
              className={"cm-node" + (s === active ? " is-on" : "")}
              transform={`translate(${p.x},${p.y})`}
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onPick(s === shelf ? "" : s)}
            >
              <circle r={3 + Math.sqrt(n) * 1.6} />
              <text x={right ? 12 : -12} y={4} textAnchor={right ? "start" : "end"} transform={`rotate(${((p.t * 180) / Math.PI + (right ? 0 : 180)).toFixed(1)})`}>
                {s.split("/").pop()} <tspan className="cm-count">{n}</tspan>
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>
        Each point is a folder; a curve joins two folders when a note in one links to a note in the other, thicker for more links. Select a folder
        to list its notes.
      </figcaption>
    </figure>
  );
}

// ---------- workspace ----------

function useTheme() {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("atlas-theme");
      if (saved) return saved === "dark";
    } catch {
      /* storage unavailable */
    }
    return matchMedia("(prefers-color-scheme: dark)").matches;
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem("atlas-theme", dark ? "dark" : "light");
    } catch {
      /* storage unavailable */
    }
  }, [dark]);
  return [dark, setDark] as const;
}

function Workspace() {
  const [loc, go] = useLocationState();
  const [dark, setDark] = useTheme();
  const [graph, setGraph] = useState<Graph | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [note, setNote] = useState<Note | null>(null);
  const [error, setError] = useState("");
  const [kinds, setKinds] = useState<Set<Kind>>(new Set());
  const q = loc.q ?? "";
  const shelf = loc.shelf ?? "";
  const marker = (loc.marker ?? "") as MarkerKind | "";
  const id = loc.note ?? "";

  useEffect(() => {
    get<Graph>("/api/graph").then(setGraph, (e) => setError(e.message));
  }, []);
  useEffect(() => {
    const c = new AbortController();
    get<Row[]>("/api/notes?q=" + encodeURIComponent(q), c.signal).then(setRows, () => {});
    return () => c.abort();
  }, [q]);
  useEffect(() => {
    if (!id) return setNote(null);
    const c = new AbortController();
    setError("");
    get<Note>("/api/note/" + encodeURIComponent(id), c.signal).then(setNote, (e) => !c.signal.aborted && setError(e.message));
    return () => c.abort();
  }, [id]);
  useEffect(() => {
    document.title = pageTitle(note ? `${note.title} · Local workspace` : "Local workspace");
  }, [note]);

  const shelves = useMemo(() => [...new Set((graph?.nodes ?? []).map((n) => n.shelf || "vault root"))].sort(), [graph]);
  const results = rows.filter((r) => (!shelf || (r.shelf || "vault root") === shelf) && (!marker || r.markers.includes(marker)));
  const markerCounts = useMemo(() => {
    const c: Partial<Record<MarkerKind, number>> = {};
    for (const n of graph?.nodes ?? []) for (const k of n.markers) c[k] = (c[k] ?? 0) + 1;
    return c;
  }, [graph]);
  const open = (next: string) => go({ ...loc, note: next });
  const byId = useMemo(() => new Map((graph?.nodes ?? []).map((n) => [n.id, n])), [graph]);
  const incomingKinds = (from: string) => graph?.edges.find((e) => e.source === from && e.target === note?.id)?.kinds ?? ["link"];

  return (
    <div className="workspace">
      <header className="masthead-bar ws-bar">
        <a className="brand" href="/" onClick={(e) => (e.preventDefault(), go({}))}>
          {SITE_NAME} <span className="brand-sub">Local workspace</span>
        </a>
        <span className="ws-status">
          {graph ? `${graph.nodes.length} notes · ${graph.edges.length} links` : "Indexing…"} · read-only · 127.0.0.1
        </span>
        <button type="button" className="theme" aria-label="Dark theme" aria-pressed={dark} onClick={() => setDark(!dark)}>
          Dark
        </button>
      </header>
      <div className="ws-layout">
        <aside className="ws-side" aria-label="Search and filters">
          <label className="field">
            <span>Search the vault</span>
            <input type="search" value={q} placeholder="Title, tag or text" onChange={(e) => go({ ...loc, q: e.target.value }, true)} />
          </label>
          <label className="field">
            <span>Folder</span>
            <select value={shelf} onChange={(e) => go({ ...loc, shelf: e.target.value }, true)}>
              <option value="">All folders</option>
              {shelves.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <div className="field">
            <span>Research marker</span>
            <div className="chips" role="group" aria-label="Research marker">
              {MARKER_KINDS.filter((k) => markerCounts[k]).map((k) => (
                <button key={k} type="button" aria-pressed={marker === k} title={MARKER_META[k].gloss} onClick={() => go({ ...loc, marker: marker === k ? "" : k }, true)}>
                  {MARKER_META[k].glyph} {MARKER_META[k].label} <span className="count">{markerCounts[k]}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="result-count" role="status">
            {results.length} {results.length === 1 ? "note" : "notes"}
            {q && ` matching “${q}”`}
          </p>
          <ol className="ws-results">
            {results.slice(0, 120).map((r) => (
              <li key={r.id}>
                <a
                  href={"/?note=" + r.id}
                  aria-current={r.id === id ? "page" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    open(r.id);
                  }}
                >
                  <span className="r-title">{r.title}</span>
                  <span className="r-meta">
                    {r.shelf || "vault root"} · {r.links}→ {r.backlinks}←{r.markers.length > 0 && " · " + r.markers.map((k) => MARKER_META[k].glyph).join(" ")}
                  </span>
                  {q && r.snippet && <span className="r-snippet">{r.snippet}</span>}
                </a>
              </li>
            ))}
          </ol>
          {results.length > 120 && <p className="empty">Showing the first 120; refine the search to see more.</p>}
        </aside>

        <main className="ws-main" id="main">
          {error && (
            <p role="alert" className="ws-error">
              {error}
            </p>
          )}
          {note && graph ? (
            <article className="ws-note">
              <p className="kicker">{note.path}</p>
              <h1>{note.title}</h1>
              {(note.tags.length > 0 || note.markers.length > 0) && (
                <p className="ws-tags">
                  {note.markers.map((k) => (
                    <span key={k} className="kind" title={MARKER_META[k].gloss}>
                      {MARKER_META[k].glyph} {MARKER_META[k].label}
                    </span>
                  ))}
                  {note.tags.map((t) => (
                    <span key={t} className="hashtag">
                      #{t}
                    </span>
                  ))}
                </p>
              )}
              {note.warning && <p className="ws-error">{note.warning}</p>}

              <section className="ws-section" aria-labelledby="nb-title">
                <header className="section-label">
                  <h2 id="nb-title">Neighbourhood</h2>
                  <div className="chips" role="group" aria-label="Link kinds">
                    {KINDS.filter((k) => graph.edges.some((e) => (e.source === note.id || e.target === note.id) && e.kinds.includes(k))).map((k) => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={kinds.has(k)}
                        onClick={() => {
                          const next = new Set(kinds);
                          if (next.has(k)) next.delete(k);
                          else next.add(k);
                          setKinds(next);
                        }}
                      >
                        {glyph(k)} {KIND_LABEL[k]}
                      </button>
                    ))}
                  </div>
                </header>
                <p className="ws-caveat">
                  A line records that one note links to another. Its kind is the context the link was written in — prose, an embed or a research
                  marker — not a claim about the work either note describes.
                </p>
                <Neighbourhood note={note} graph={graph} kinds={kinds} onOpen={open} />
              </section>

              <section className="ws-section" aria-label="Note">
                <Reading
                  raw={note.raw}
                  cacheKey={note.id + ":" + Object.keys(note.links).length}
                  context={{ base: "", resolve: (t) => (Object.hasOwn(note.links, t) ? "/?note=" + note.links[t] : null) }}
                />
              </section>

              <section className="ws-section ws-connections" aria-labelledby="conn-title">
                <header className="section-label">
                  <h2 id="conn-title">Connections</h2>
                  <span>
                    {note.out.length} out · {note.backlinks.length} in · {note.missing.length} unresolved
                  </span>
                </header>
                <div className="ws-conn-grid">
                  {[
                    ["Links from this note", note.out.map((o) => ({ id: o.id, kinds: o.kinds }))],
                    ["Backlinks", note.backlinks.map((b) => ({ id: b, kinds: incomingKinds(b) }))],
                  ].map(([title, list]) => (
                    <div key={title as string}>
                      <h3>{title as string}</h3>
                      {(list as { id: string; kinds: Kind[] }[]).length ? (
                        <ul>
                          {(list as { id: string; kinds: Kind[] }[]).map((l) => (
                            <li key={l.id}>
                              <a href={"/?note=" + l.id} onClick={(e) => (e.preventDefault(), open(l.id))}>
                                {byId.get(l.id)?.title ?? "Note"}
                              </a>{" "}
                              <span className="nb-meta">{l.kinds.map((k) => KIND_LABEL[k]).join(", ")}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="empty">None.</p>
                      )}
                    </div>
                  ))}
                  {note.missing.length > 0 && (
                    <div>
                      <h3>Unresolved</h3>
                      <ul>
                        {note.missing.map((m) => (
                          <li key={m} className="unresolved">
                            Private or unavailable
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            </article>
          ) : graph ? (
            <section className="ws-home">
              <p className="kicker">Overview</p>
              <h1>The vault at the scale of its folders</h1>
              <CollectionMap graph={graph} shelf={shelf} onPick={(s) => go({ ...loc, shelf: s })} />
              <details className="ws-table">
                <summary>Folder table (text alternative)</summary>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Folder</th>
                      <th scope="col">Notes</th>
                      <th scope="col">Links to other folders</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shelves.map((s) => {
                      const ids = new Set(graph.nodes.filter((n) => (n.shelf || "vault root") === s).map((n) => n.id));
                      const cross = graph.edges.filter((e) => ids.has(e.source) !== ids.has(e.target)).length;
                      return (
                        <tr key={s}>
                          <th scope="row">
                            <button type="button" className="quiet" onClick={() => go({ ...loc, shelf: s })}>
                              {s}
                            </button>
                          </th>
                          <td>{ids.size}</td>
                          <td>{cross}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </details>
            </section>
          ) : (
            <p className="empty">Loading the index…</p>
          )}
        </main>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Workspace />);
