import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, NavLink, Link, useLocation, Navigate, useNavigate, useNavigationType } from "react-router-dom";
import { restorePosition, savePosition } from "./lib/position";
import { fromFor, recordFrom } from "./lib/journey";
import { pageTitle, REPOSITORY_URL, SITE_NAME } from "./lib/identity";
import Home from "./routes/Home";
import { Logo } from "./components/Logo";
import Papers from "./routes/Papers";
import { Missing } from "./routes/Missing";
import { search, type Hit } from "./lib/search";
import reviewRoute from "virtual:neurofold/review-route";

// Heavier views load on demand.
const Graph = lazy(() => import("./routes/Graph"));
const Concept = lazy(() => import("./routes/Concept"));
const Paper = lazy(() => import("./routes/Paper"));
const Hub = lazy(() => import("./routes/Hub"));
const Notes = lazy(() => import("./routes/Notes"));
const Note = lazy(() => import("./routes/Note"));
const Videos = lazy(() => import("./routes/Videos"));
const OwnerReview = reviewRoute && lazy(reviewRoute.load);

const NAV: [string, string][] = [
  ["/", "Home"],
  ["/graph", "Graph"],
  ["/papers", "Papers"],
  ["/notes", "Notes"],
  ["/videos", "Videos"],
  ["/hub", "Hub"],
];
if (reviewRoute) NAV.push([reviewRoute.path, reviewRoute.label]);

const TITLES = new Map(NAV.map(([path, label]) => [path, pageTitle(label)]));

const KIND_LABEL: Record<Hit["kind"], string> = { paper: "Paper", concept: "Concept", question: "Question", lens: "Lens", reading: "Reading" };

/** Global search over papers, concepts, research questions and lenses. */
function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const hits = search(q).slice(0, 12);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setQ("");
      setActive(0);
      requestAnimationFrame(() => input.current?.focus());
    } else if (!open && d.open) d.close();
  }, [open]);
  const go = (h: Hit) => {
    onClose();
    navigate(h.href);
  };
  return (
    <dialog ref={dialog} className="search-dialog" aria-label={`Search ${SITE_NAME}`} onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      <div className="search-box">
        <label className="field">
          <span>Search papers, readings, concepts and questions</span>
          <input
            ref={input}
            type="search"
            value={q}
            placeholder="e.g. lottery ticket, superposition, Frankle 2020"
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls="search-results"
            aria-activedescendant={hits[active] ? "hit-" + active : undefined}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, hits.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter" && hits[active]) {
                e.preventDefault();
                go(hits[active]);
              }
            }}
          />
        </label>
        <ul id="search-results" role="listbox" aria-label="Results">
          {hits.map((h, i) => (
            <li key={h.kind + h.id} id={"hit-" + i} role="option" aria-selected={i === active}>
              <button type="button" tabIndex={-1} onClick={() => go(h)} onMouseEnter={() => setActive(i)}>
                <span className="hit-kind">{KIND_LABEL[h.kind]}</span>
                <span className="hit-title">{h.title}</span>
                <span className="hit-detail">{h.detail}</span>
              </button>
            </li>
          ))}
        </ul>
        {q.trim() && !hits.length && <p className="empty">Nothing matches every term.</p>}
        <p className="search-hint">
          <kbd>↑</kbd> <kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close
        </p>
      </div>
    </dialog>
  );
}

function Shell() {
  const loc = useLocation();
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem("atlas-theme", dark ? "dark" : "light");
    } catch {
      /* storage may be unavailable */
    }
  }, [dark]);
  const navType = useNavigationType();
  const prev = useRef(loc);
  const [journey, setJourney] = useState(() => ({ key: loc.key, from: fromFor(loc.key) }));
  const from = journey.key === loc.key ? journey.from : null;
  // While a stored position is being restored, the page may still be short
  // and its scroll clamped; nothing is saved until the restore settles.
  const restoring = useRef(false);
  useEffect(() => {
    history.scrollRestoration = "manual";
  }, []);
  // Arriving: remember where a paper page was opened from; on Back/Forward
  // restore the stored position (retrying while a reading is still being
  // laid out); on a new page start at the top.
  useEffect(() => {
    const before = prev.current;
    prev.current = loc;
    const title = TITLES.get(loc.pathname);
    if (title) document.title = title;
    if (before.key === loc.key) return;
    if (/^\/(papers|concepts)\//.test(loc.pathname)) {
      if (navType === "PUSH" && before.pathname !== loc.pathname) recordFrom(loc.key, before);
      setJourney({ key: loc.key, from: fromFor(loc.key) });
    }
    if (navType === "POP") {
      restoring.current = true;
      let done = restorePosition(loc.key);
      if (done) {
        restoring.current = false;
        return;
      }
      const retry = () => {
        if (!done) done = restorePosition(loc.key);
        if (done) restoring.current = false;
      };
      addEventListener("nf:content", retry);
      const timers = [60, 200, 500, 1000, 2000].map((t) => setTimeout(retry, t));
      const giveUp = setTimeout(() => (restoring.current = false), 2100);
      return () => {
        removeEventListener("nf:content", retry);
        timers.forEach(clearTimeout);
        clearTimeout(giveUp);
        restoring.current = false;
      };
    }
    if (loc.hash) return;
    if (before.pathname !== loc.pathname) window.scrollTo(0, 0);
  }, [loc, navType]);
  // Leaving: positions are saved continuously, since the next page has
  // already replaced this one by the time an unmount could run.
  useEffect(() => {
    let timer = 0;
    const save = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => restoring.current || savePosition(loc.key), 120);
    };
    // Navigation itself: save at once, while this page is still on screen.
    const now = () => {
      clearTimeout(timer);
      if (!restoring.current) savePosition(loc.key);
    };
    addEventListener("scroll", save, { passive: true });
    addEventListener("pagehide", now);
    addEventListener("click", now, true);
    addEventListener("popstate", now, true);
    return () => {
      clearTimeout(timer);
      removeEventListener("scroll", save);
      removeEventListener("pagehide", now);
      removeEventListener("click", now, true);
      removeEventListener("popstate", now, true);
    };
  }, [loc.key]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearching(true);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  const legacy = loc.pathname === "/" && ["p", "lens"].some((key) => new URLSearchParams(loc.search).has(key));
  return (
    <div className="wrap">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="masthead-bar">
        <Link className="brand" to="/" aria-label={`${SITE_NAME} home`}>
          <Logo size={30} />
          {SITE_NAME}
        </Link>
        <nav aria-label="Primary">
          {NAV.map(([to, label]) => (
            <NavLink key={to} end={to === "/"} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="utilities">
          <button type="button" className="search-trigger" onClick={() => setSearching(true)} aria-label="Search">
            Search <kbd aria-hidden="true">/</kbd>
          </button>
          <button type="button" className="theme" aria-label="Dark theme" aria-pressed={dark} onClick={() => setDark(!dark)}>
            Dark
          </button>
        </div>
      </header>
      <SearchDialog open={searching} onClose={() => setSearching(false)} />
      <main id="main" tabIndex={-1}>
        <Suspense
          fallback={
            <div className="page-loading">
              <p role="status">Loading page…</p>
              <div className="reading-skeleton" aria-hidden="true" />
              <Link to="/papers">Browse the papers</Link>
            </div>
          }
        >
          <Routes>
            <Route path="/" element={legacy ? <Navigate replace to={"/graph" + loc.search} /> : <Home />} />
            <Route path="/graph" element={<Graph />} />
            <Route path="/papers" element={<Papers />} />
            <Route path="/concepts/:id" element={<Concept from={from} />} />
            <Route path="/papers/:id" element={<Paper from={from} />} />
            <Route path="/notes/:slug" element={<Note />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/videos" element={<Videos />} />
            <Route path="/hub" element={<Hub />} />
            {OwnerReview && <Route path={reviewRoute?.path} element={<OwnerReview />} />}
            <Route path="/atlas" element={<Navigate replace to={"/graph" + loc.search} />} />
            <Route path="/library" element={<Navigate replace to={"/papers" + loc.search} />} />
            <Route path="*" element={<Missing />} />
          </Routes>
        </Suspense>
      </main>
      <footer>
        <p>
          <strong>{SITE_NAME}</strong> — an independent research notebook.
        </p>
        <a href={REPOSITORY_URL} rel="noopener noreferrer">
          Source on GitHub
        </a>
        <a href={import.meta.env.BASE_URL + "THIRD-PARTY-NOTICES.txt"}>Third-party notices</a>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Shell />
    </BrowserRouter>
  );
}
