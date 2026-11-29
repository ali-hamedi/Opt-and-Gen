import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import notes from "virtual:personal-notes";
import { Player } from "./Note";
import { COLLECTION_COLOR, collectionLabel } from "../components/NoteWheel";
import { pageTitle } from "../lib/identity";
import { fold } from "../lib/search";

/** A frame from the video, fetched only once the card is near the viewport. */
function Thumb({ url }: { url: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          v.src = url + "#t=6";
          io.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [url]);
  return <video ref={ref} preload="metadata" muted playsInline crossOrigin="anonymous" tabIndex={-1} />;
}

const withVideo = notes.filter((n) => n.video);
const GROUPS = ["Math", "ML", "Opt-research"].filter((c) => withVideo.some((n) => n.collection === c));

/** The animations, apart from the notes they belong to. */
export default function Videos() {
  const [params, setParams] = useSearchParams();
  const group = params.get("collection") ?? "";
  const [q, setQ] = useState("");
  const playing = params.get("v") ?? "";
  useEffect(() => {
    document.title = pageTitle("Videos");
  }, []);
  const terms = fold(q).split(/\s+/).filter(Boolean);
  const shown = withVideo.filter((n) => (!group || n.collection === group) && terms.every((t) => fold(n.title).includes(t)));
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const current = withVideo.find((n) => n.slug === playing);
  return (
    <div className="videos-page">
      <header className="page-head videos-head">
        <p className="kicker">Animations</p>
        <h1>Videos</h1>
        <p className="lede">
          {withVideo.length} short animations from the notebook, each beside the note it illustrates.
        </p>
      </header>
      {current && (
        <section className="video-stage" aria-label={"Now playing: " + current.title}>
          <Player key={current.slug} video={current.video!} title={current.title} />
          <div className="video-stage-meta">
            <span className="coll-chip">
              {collectionLabel(current.collection)}
            </span>
            <h2>{current.title}</h2>
            <Link className="button" to={"/notes/" + current.slug}>
              Read the note →
            </Link>
            <button type="button" className="button ghost" onClick={() => set("v", "")}>
              Close
            </button>
          </div>
        </section>
      )}
      <div className="toolbar videos-toolbar">
        <div className="chips" role="group" aria-label="Collection">
          <button type="button" aria-pressed={!group} onClick={() => set("collection", "")}>
            All <span className="count">{withVideo.length}</span>
          </button>
          {GROUPS.map((c) => (
            <button key={c} type="button" aria-pressed={group === c} onClick={() => set("collection", group === c ? "" : c)}>
              {collectionLabel(c)} <span className="count">{withVideo.filter((n) => n.collection === c).length}</span>
            </button>
          ))}
        </div>
        <label className="field">
          <span>Search videos</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. attention, Taylor" />
        </label>
      </div>
      <ul className="video-grid">
        {shown.map((n, i) => (
          <li key={n.slug} style={{ ["--c" as string]: COLLECTION_COLOR[n.collection] }}>
            <button
              type="button"
              className="video-card"
              onClick={() => {
                set("v", n.slug);
                scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <span className="video-thumb" aria-hidden="true">
                <Thumb url={n.video!.url} />
                <span className="video-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="video-play">{"▶\uFE0E"}</span>
              </span>
              <span className="video-meta">
                <small>{collectionLabel(n.collection)}</small>
                <strong>{n.title}</strong>
              </span>
            </button>
            <Link className="video-note" to={"/notes/" + n.slug}>
              Note →
            </Link>
          </li>
        ))}
      </ul>
      {!shown.length && <p role="status">No video matches.</p>}
    </div>
  );
}
