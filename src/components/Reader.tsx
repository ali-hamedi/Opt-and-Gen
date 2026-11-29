import notes from "virtual:personal-notes";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Ext from "../components/Ext";
import { MODE, cachedBody, fetchBody, readingHref, readingName, type Reading } from "../lib/readings";
import { readingLabel, INSPECTION_LABEL, NOTICE, REVIEW_LABEL } from "../data/readings";
import { usePrefs, type ReaderPrefs } from "../lib/prefs";
import type { From } from "../lib/journey";
import { pageTitle } from "../lib/identity";
import type { Heading } from "../lib/markdown";

const PersonalReading = lazy(() => import("../routes/Note").then(m=>({default:m.PersonalReading})));
const ReadingBody = lazy(() => import("../components/ReadingBody"));

const SIZE_LABEL = ["Small", "Standard", "Large", "Extra large"];

function ReaderControls({
  prefs,
  set,
  focus,
  setFocus,
}: {
  prefs: ReaderPrefs;
  set: (p: Partial<ReaderPrefs>) => void;
  focus: boolean;
  setFocus: (f: boolean) => void;
}) {
  return (
    <details className="reader-controls">
      <summary aria-label="Reading settings">
        <span aria-hidden="true">Aa</span> <span className="rc-label">Reading settings</span>
      </summary>
      <div className="rc-panel" role="group" aria-label="Reading settings">
        <fieldset>
          <legend>Text size</legend>
          <div className="seg">
            {SIZE_LABEL.map((l, i) => (
              <button key={l} type="button" aria-pressed={prefs.size === i} aria-label={l} onClick={() => set({ size: i as ReaderPrefs["size"] })}>
                <span style={{ fontSize: `${0.8 + i * 0.14}rem` }} aria-hidden="true">
                  A
                </span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Line length</legend>
          <div className="seg">
            {(["narrow", "standard", "wide"] as const).map((w) => (
              <button key={w} type="button" aria-pressed={prefs.width === w} onClick={() => set({ width: w })}>
                {w[0].toUpperCase() + w.slice(1)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Spacing</legend>
          <div className="seg">
            {(["comfortable", "compact"] as const).map((d) => (
              <button key={d} type="button" aria-pressed={prefs.density === d} onClick={() => set({ density: d })}>
                {d[0].toUpperCase() + d.slice(1)}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="rc-check">
          <input type="checkbox" checked={prefs.outline} onChange={(e) => set({ outline: e.target.checked })} /> Show the outline beside the text
        </label>
        <button type="button" className="button small" onClick={() => setFocus(!focus)} aria-pressed={focus}>
          {focus ? "Leave focus mode" : "Focus mode"} <kbd>F</kbd>
        </button>
      </div>
    </details>
  );
}

function Provenance({ r }: { r: Reading }) {
  return (
    <details className="provenance-box">
      <summary>About this text</summary>
      <dl>
        <div>
          <dt>Authorship</dt>
          <dd>
            {readingLabel(r)}
            {r.authorship.author ? ` — ${r.authorship.author}` : ""}
            {r.authorship.assistance ? `. ${r.authorship.assistance}.` : "."}
          </dd>
        </div>
        {r.generated && (
          <div>
            <dt>Generation</dt>
            <dd>
              {r.generated.model} via {r.generated.tool}, {r.generated.date}. {r.generated.method}
            </dd>
          </div>
        )}
        {r.curation && (
          <div>
            <dt>Human revision</dt>
            <dd>
              {r.curation.statement} Revised {r.curation.revised}; the generated draft is recorded by its digest ({r.curation.draftDigest.slice(0, 12)}…).
            </dd>
          </div>
        )}
        <div>
          <dt>Source inspected</dt>
          <dd>
            {INSPECTION_LABEL[r.source.inspection]}
            {r.source.consulted.length > 0 && (
              <>
                {" — "}
                {r.source.consulted.map((c, i) => (
                  <span key={c.url}>
                    {i > 0 && ", "}
                    <a href={c.url} rel="noopener noreferrer">
                      {c.label}
                      <Ext />
                    </a>
                  </span>
                ))}
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Scientific review</dt>
          <dd>
            {REVIEW_LABEL[r.review.scientific]}
            {r.review.date ? ` (${r.review.date})` : ""}
          </dd>
        </div>
        <div>
          <dt>Publication</dt>
          <dd>
            {r.publication.status === "approved"
              ? `Approved for publication by ${r.publication.by} on ${r.publication.approved}`
              : "Local preview — not approved for publication"}
          </dd>
        </div>
        {r.updated && (
          <div>
            <dt>Source note updated</dt>
            <dd>{r.updated}</dd>
          </div>
        )}
        <div>
          <dt>Version</dt>
          <dd className="mono">
            {r.words.toLocaleString("en")} words · sha256 {r.digest.slice(0, 12)}
          </dd>
        </div>
      </dl>
    </details>
  );
}

function Outline({ headings, active, sections, onPick }: { sections: [string, string][]; headings: Heading[]; active: string; onPick?: () => void }) {
  const nav = useRef<HTMLElement>(null);
  // Keep the current section visible inside a long outline.
  useEffect(() => {
    const el = nav.current?.querySelector('[aria-current="location"]') as HTMLElement | null;
    const box = nav.current?.closest(".outline-rail") as HTMLElement | null;
    if (!el || !box) return;
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (r.top < b.top + 40 || r.bottom > b.bottom - 40) box.scrollTop += r.top - b.top - b.height / 3;
  }, [active]);
  const list = headings.filter((h) => h.depth >= 2 && h.depth <= 3);
  const top = Math.min(...list.map((h) => h.depth), 3);
  return (
    <nav className="outline" aria-label="On this page" ref={nav}>
      <p className="rail-head">On this page</p>
      {list.length > 0 && (
        <ol className="outline-headings">
          {list.map((h) => (
            <li key={h.id} className={"d" + (h.depth - top)}>
              <a href={"#" + h.id} aria-current={active === h.id ? "location" : undefined} onClick={onPick}>
                {h.text}
              </a>
            </li>
          ))}
        </ol>
      )}
      <ol className="outline-sections">
        {sections.map(([id, label]) => (
          <li key={id}>
            <a href={"#" + id} onClick={onPick}>
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** A reading's opening: what kind of text it is, said once and quietly, with details on request. */
function ReadingHead({ r, title }: { r: Reading; title: string }) {
  const name = readingName(r, title);
  return (
    <header className={"reading-head is-" + r.kind}>
      <p className="reading-kind">
        <span className={"kind-chip is-" + r.kind}>{readingLabel(r)}</span>
        {r.publication.status !== "approved" && <span className="preview-chip">Local preview · not approved</span>}
      </p>
      {!name.repeatsPaper && <h2 className={"reading-title" + (name.caps ? " is-caps" : "")}>{name.text}</h2>}
      <p className="reading-meta">
        {[r.authorship.author, INSPECTION_LABEL[r.source.inspection], REVIEW_LABEL[r.review.scientific], `${r.words.toLocaleString("en")} words`]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className="notice">{r.kind === "author" && !r.authorship.author ? "Matched to this catalogue entry by association." : NOTICE[r.kind]}</p>
      <Provenance r={r} />
    </header>
  );
}

interface ReaderProps {
  kind: "concept" | "paper";
  title: string;
  shortTitle?: string;
  targetId: string;
  readings: Reading[];
  from: From | null;
  breadcrumb: ReactNode;
  identity: ReactNode;
  actions?: ReactNode;
  context: ReactNode;
  sections: [string, string][];
  sourceUrl?: string;
  unavailableNotice: string;
  unavailableDetails?: ReactNode;
}

export default function Reader({
  kind,
  targetId,
  title,
  shortTitle = title,
  readings,
  from,
  breadcrumb,
  identity,
  actions,
  context,
  sections,
  sourceUrl,
  unavailableNotice,
  unavailableDetails,
}: ReaderProps) {
  const personal = notes.filter(n=>n.target?.type===kind && n.target.id===targetId);
  const loc = useLocation();
  const navigate = useNavigate();
  const want = new URLSearchParams(loc.search).get("r");
  const current = readings.find((r) => r.id === want) ?? readings[0];
  const [loaded, setLoaded] = useState<{ id: string; text: string } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [headings, setHeadings] = useState<{ id: string; list: Heading[] }>({ id: "", list: [] });
  const [active, setActive] = useState("");
  const [prefs, setPrefs] = usePrefs();
  const [focus, setFocus] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const readingTop = useRef<HTMLDivElement>(null);

  // A body loaded earlier in this session is shown synchronously, so Back
  // and Forward land on a page that already has its full height.
  const cached = current ? cachedBody(current.id) : undefined;
  const body = current && cached !== undefined ? { id: current.id, text: cached } : loaded?.id === current?.id ? loaded : null;
  const unavailable = current != null && failed === current.id && !body;
  const sourceAction = sourceUrl ? (
    <a href={sourceUrl} rel="noopener noreferrer">Read the original <Ext /></a>
  ) : (
    <a href="#context">See related sources</a>
  );
  const loading = (
    <div className="reading-loading">
      <p role="status">Loading the reading…</p>
      <div className="reading-skeleton" aria-hidden="true" />
      {sourceAction}
    </div>
  );
  const shownHeadings = headings.id === current?.id ? headings.list : [];

  useEffect(() => {
    if (!current || cachedBody(current.id) !== undefined) return;
    let live = true;
    fetchBody(current.id).then(
      (text) => live && setLoaded({ id: current.id, text }),
      () => live && setFailed(current.id),
    );
    return () => {
      live = false;
    };
  }, [current]);

  useEffect(() => {
    document.title = pageTitle(`${shortTitle}${current && !unavailable ? " · " + readingLabel(current) : ""}`);
  }, [shortTitle, current, unavailable]);

  // Focus mode: F toggles, Escape leaves. Never while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "f" || e.key === "F") setFocus((f) => !f);
      else if (e.key === "Escape") {
        setFocus(false);
        setDrawer(false);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("is-focus", focus);
    return () => document.documentElement.classList.remove("is-focus");
  }, [focus]);

  // Scroll-spy over the reading's headings.
  useEffect(() => {
    if (!shownHeadings.length) return;
    const els = shownHeadings.map((h) => document.getElementById(h.id)).filter(Boolean) as HTMLElement[];
    let frame = 0;
    const update = () => {
      frame = 0;
      let cur = "";
      for (const el of els) {
        if (el.getBoundingClientRect().top < 90) cur = el.id;
        else break;
      }
      setActive(cur);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [shownHeadings]);

  const onReady = useCallback((rid: string, list: Heading[]) => {
    setHeadings({ id: rid, list });
    // A deep link to a heading or block is honoured once the reading exists.
    if (location.hash) {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) requestAnimationFrame(() => el.scrollIntoView());
    }
    dispatchEvent(new Event("nf:content"));
  }, []);

  const hasOutline = shownHeadings.filter((h) => h.depth === 2 || h.depth === 3).length >= 3;
  const showOutline = prefs.outline && !focus && hasOutline;
  return (
    <article
      className={"paper-reader" + (focus ? " is-focus" : "") + (showOutline ? "" : " no-outline") + (hasOutline ? "" : " short") + (current || personal.length ? "" : " has-none")}
      data-size={prefs.size}
      data-width={prefs.width}
      data-density={prefs.density}
    >
      <nav className="crumbs" aria-label="Breadcrumb">
        {from && (
          <>
            <Link className="return" to={from.href}>
              ← Back to {from.label}
            </Link>
            <span className="crumb-sep" aria-hidden="true">
              ·
            </span>
          </>
        )}
        {breadcrumb} <span aria-hidden="true">/</span> <span>{shortTitle}</span>
      </nav>

      <header className="paper-id">
        {identity}
        <div className="paper-actions">
          {actions}
          <span className="actions-spacer" />
          {current && <ReaderControls prefs={prefs} set={setPrefs} focus={focus} setFocus={setFocus} />}
        </div>
        {readings.length > 1 && (
          <div className="reading-tabs" role="tablist" aria-label={`Readings of this ${kind}`}>
            {readings.map((r) => (
              <Link
                key={r.id}
                role="tab"
                aria-selected={r.id === current?.id}
                to={readingHref(r)}
                onClick={() => {
                  const top = readingTop.current;
                  if (top && top.getBoundingClientRect().top < 0) requestAnimationFrame(() => top.scrollIntoView());
                }}
              >
                <span className="mini-label">{readingLabel(r)}</span>
                <span className={"tab-title" + (readingName(r, title).caps ? " is-caps" : "")}>{readingName(r, title).text}</span>
              </Link>
            ))}
          </div>
        )}
      </header>

      {current && (
        <div className="reader-dock" role="toolbar" aria-label="Reading tools">
          <button type="button" onClick={() => setDrawer(true)}>
            Contents
          </button>
          <a href="#context">Context</a>
          <button type="button" onClick={() => setFocus(!focus)} aria-pressed={focus}>
            Focus
          </button>
          <button type="button" onClick={() => scrollTo({
            top: 0,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          })}>
            Top ↑
          </button>
        </div>
      )}
      <div className="reader-grid">
        <aside className="outline-rail" aria-label="Outline">
          <Outline sections={sections} headings={shownHeadings} active={active} />
        </aside>

        <div className="reading-col" ref={readingTop} role={readings.length > 1 ? "tabpanel" : undefined} data-anchor="reading">
          {MODE === "preview" && <p className="preview-banner">Private preview: includes unapproved material from this computer. Never deploy this view.</p>}
          {personal.length > 0 && (!want || !current) ? (
            <section>
              <h2>Personal Notes</h2>
              {personal.map(n => (
                <section key={n.id}>
                  <h3><Link to={"/notes/" + n.slug}>{n.title}</Link></h3>
                  <Suspense fallback={loading}><PersonalReading n={n}/></Suspense>
                </section>
              ))}
            </section>
          ) : unavailable ? (
            <section className="reading-none" aria-labelledby="source-unavailable">
              <h2 id="source-unavailable" className="reading-title">Reading source unavailable</h2>
              <p className="notice">The reading could not be loaded. You can reload the page or consult the source.</p>
              <p className="source-buttons">
                <button type="button" className="button small" onClick={() => location.reload()}>Reload page</button>
                {sourceAction}
              </p>
            </section>
          ) : current ? (
            <>
              <ReadingHead title={title} r={current} />
              {body ? (
                <Suspense fallback={loading}>
                  <ReadingBody key={current.id} reading={current} raw={body.text} onReady={onReady} onNavigate={(to) => navigate(to)} />
                  <footer className="reading-end">
                    <p>
                      End of {current.kind === "overview" ? "the overview" : "the reading"}.
                      {sourceUrl && (
                        <>
                          {" "}
                          The original publication remains authoritative —{" "}
                          <a href={sourceUrl} rel="noopener noreferrer">
                            read it at the source
                            <Ext />
                          </a>
                          .
                        </>
                      )}
                    </p>
                  </footer>
                </Suspense>
              ) : loading}
            </>
          ) : (
            <section className="reading-none" aria-labelledby="none-title">
              <h2 id="none-title" className="reading-title">
                No notes yet
              </h2>
              <p className="notice">{unavailableNotice}</p>
              {unavailableDetails}
            </section>
          )}
        </div>

        <aside className="context-rail" aria-label="Research context" id="context">
          {context}
        </aside>
      </div>

      {drawer && (
        <div className="drawer" role="dialog" aria-modal="true" aria-label="Contents" onClick={(e) => e.target === e.currentTarget && setDrawer(false)}>
          <div className="drawer-panel">
            <button type="button" className="quiet drawer-close" onClick={() => setDrawer(false)}>
              Close
            </button>
            <Outline sections={sections} headings={shownHeadings} active={active} onPick={() => setDrawer(false)} />
          </div>
        </div>
      )}
    </article>
  );
}
