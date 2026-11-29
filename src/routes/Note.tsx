import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import notes, { type PersonalNote } from "virtual:personal-notes";
import { conceptById, paperById } from "../data/catalogue";
import { NoteBody, useNote } from "../components/Reading";
import { pageTitle } from "../lib/identity";
import { Missing } from "./Missing";

function Player({ video }: { video: NonNullable<PersonalNote["video"]> }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <p role="status">Video unavailable.</p>
  ) : (
    <video
      style={{ width: "100%", aspectRatio: "16/9" }}
      controls
      preload="metadata"
      crossOrigin={video.captions ? "anonymous" : undefined}
      playsInline
      poster={video.poster}
      onError={() => setFailed(true)}
    >
      <source
        src={video.url}
        type={video.type}
        onError={() => setFailed(true)}
      />
      {video.captions && (
        <track kind="captions" label="Captions" src={video.captions} default />
      )}
    </video>
  );
}
export function PersonalReading({ n }: { n: PersonalNote }) {
  const navigate = useNavigate(),
    base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const rendered = useNote(
    n.body,
    { base, resolve: (t) => (n.links.includes(t) ? t : null) },
    n.id,
  );
  const backlinks = notes.filter(
    (other) => other.id !== n.id && other.links.includes("/notes/" + n.slug),
  );
  const target =
    n.target &&
    (n.target.type === "paper" ? paperById : conceptById).get(n.target.id);
  return (
    <>
      <p className="reading-meta">
        {n.collection} · {n.words.toLocaleString("en")} words
      </p>
      {n.drawings.map((d, index) => (
        <figure className="note-figure" key={index}>
          <img
            style={{ background: "white", maxWidth: "100%" }}
            src={d.url}
            alt={d.alt}
          />
        </figure>
      ))}
      {n.video && <Player key={n.video.url} video={n.video} />}
      <NoteBody
        note={rendered}
        base={base}
        onNavigate={navigate}
        className="prose reading-prose"
      />
      {(target || backlinks.length > 0) && (
        <section>
          <h2>Related links</h2>
          <ul>
            {target && (
              <li>
                <Link to={"/" + n.target!.type + "s/" + target.id}>
                  {target.title}
                </Link>
              </li>
            )}
            {backlinks.map((b) => (
              <li key={b.id}>
                <Link to={"/notes/" + b.slug}>{b.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <details>
        <summary>About this note</summary>
        <p>
          Part of the author's personal notebook, released by the owner on{" "}
          {n.approval.date}
          {n.approval.basis === "batch-2026-11-29" ? " (batch release)" : ""}.
          Preparation and tool use: not established. Not peer reviewed.
        </p>
      </details>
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
    <section className="reading-col">
      <header className="page-head">
        <Link to="/notes">Personal Notes</Link>
        <h1>{n.title}</h1>
      </header>
      <PersonalReading key={n.id} n={n} />
      <Link to={"/graph?note=" + n.slug}>Explore note connections →</Link>
    </section>
  );
}
