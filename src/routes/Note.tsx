import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import notes, { type PersonalNote } from "virtual:personal-notes";
import { conceptById, paperById } from "../data/catalogue";
import { NoteBody, useNote } from "../components/Reading";
import DrawingViewer from "../components/DrawingViewer";
import NoteWheel from "../components/NoteWheel";
import { pageTitle } from "../lib/identity";
import { Missing } from "./Missing";

export function Player({ video, title }: { video: NonNullable<PersonalNote["video"]>; title?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <p role="status" className="video-failed">
      Video unavailable.
    </p>
  ) : (
    <video
      className="note-video"
      controls
      preload="metadata"
      crossOrigin="anonymous"
      playsInline
      poster={video.poster}
      aria-label={title ? "Animation: " + title : "Animation"}
      onError={() => setFailed(true)}
    >
      <source src={video.url + "#t=1"} type={video.type} onError={() => setFailed(true)} />
      {video.captions && <track kind="captions" label="Captions" src={video.captions} default />}
    </video>
  );
}

// Recurring section headings in the notebook, each with its own colour.
const KINDS: [RegExp, string, string][] = [
  [/^the hook/i, "hook", "Hook"],
  [/^the whole argument/i, "argument", "Argument"],
  [/^break it/i, "break", "Break it"],
  [/^check yourself/i, "check", "Check"],
  [/^(where in ml|where it shows up)/i, "ml", "In ML"],
  [/^used in/i, "used", "Used in"],
  [/^(definition|theorem)/i, "definition", "Definition"],
  [/^(example|experiment)/i, "example", "Example"],
];

/** Wrap each second-level section of a rendered note in its own card. */
function sectionize(root: HTMLElement) {
  if (root.dataset.sectioned) return;
  root.dataset.sectioned = "1";
  let card: HTMLElement | null = null;
  for (const el of [...root.children]) {
    if (el.tagName === "H2") {
      card = document.createElement("section");
      const text = (el.textContent ?? "").replace(/^\s*§\s*/, "").trim();
      const kind = KINDS.find(([re]) => re.test(text));
      card.className = "note-sec" + (kind ? " is-" + kind[1] : "");
      if (kind) card.dataset.tag = kind[2];
      root.insertBefore(card, el);
    }
    if (card) card.appendChild(el);
  }
}

export function PersonalReading({ n }: { n: PersonalNote }) {
  const navigate = useNavigate(),
    base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const rendered = useNote(n.body, { base, resolve: (t) => (n.links.includes(t) ? t : null) }, n.id);
  useMemo(() => sectionize(rendered.root as HTMLElement), [rendered]);
  const backlinks = notes.filter((other) => other.id !== n.id && other.links.includes("/notes/" + n.slug));
  const outgoing = notes.filter((other) => other.id !== n.id && n.links.includes("/notes/" + other.slug) && !backlinks.includes(other));
  const target = n.target && (n.target.type === "paper" ? paperById : conceptById).get(n.target.id);
  const related = [...backlinks, ...outgoing];
  return (
    <>
      {n.video && (
        <section className="note-media" aria-label="Animation">
          <header>
            <span className="tag">Animation</span>
            <Link to="/videos">All animations →</Link>
          </header>
          <Player key={n.video.url} video={n.video} title={n.title} />
        </section>
      )}
      <NoteBody note={rendered} base={base} onNavigate={navigate} className="prose reading-prose note-prose" />
      {n.drawings.length > 0 && (
        <section className="note-drawings" aria-label="Drawings">
          <h2 className="band-title">Drawings</h2>
          {n.drawings.map((d, index) => (
            <DrawingViewer key={d.url} url={d.url} alt={d.alt} index={index} total={n.drawings.length} />
          ))}
        </section>
      )}
      {(target || related.length > 0) && (
        <section className="note-related" aria-labelledby={"related-" + n.slug}>
          <h2 id={"related-" + n.slug} className="band-title">
            Related links
          </h2>
          <ul className="related-grid">
            {target && (
              <li className="is-target">
                <Link to={"/" + n.target!.type + "s/" + target.id}>
                  <small>{n.target!.type === "paper" ? "Paper" : "Concept"}</small>
                  <span>{target.title}</span>
                </Link>
              </li>
            )}
            {related.map((b) => (
              <li key={b.id} className={"c-" + b.collection}>
                <Link to={"/notes/" + b.slug}>
                  <small>
                    {b.collection} · {backlinks.includes(b) ? "links here" : "linked from this note"}
                  </small>
                  <span>{b.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Note() {
  const { slug } = useParams(),
    n = notes.find((n) => n.slug === slug);
  useEffect(() => {
    if (n) document.title = pageTitle(n.title);
  }, [n]);
  if (!n) return <Missing />;
  return (
    <div className={"note-page c-" + n.collection}>
      <section className="reading-col note-col">
        <header className="note-hero">
          <p className="note-crumbs">
            <Link to="/notes">Personal Notes</Link>
            <span className="coll-chip">{n.collection}</span>
          </p>
          <h1>{n.title}</h1>
          <ul className="note-stats">
            <li>
              <strong>{n.words.toLocaleString("en")}</strong> words
            </li>
            {n.drawings.length > 0 && (
              <li>
                <strong>{n.drawings.length}</strong> {n.drawings.length === 1 ? "drawing" : "drawings"}
              </li>
            )}
            {n.video && (
              <li>
                <strong>1</strong> animation
              </li>
            )}
          </ul>
        </header>
        <PersonalReading key={n.id} n={n} />
      </section>
      <section className="note-connections" aria-labelledby="connections-title">
        <header className="section-label">
          <h2 id="connections-title">Note connections</h2>
          <Link to={"/graph?note=" + n.slug}>Explore note connections →</Link>
        </header>
        <NoteWheel current={n.slug} />
      </section>
    </div>
  );
}
