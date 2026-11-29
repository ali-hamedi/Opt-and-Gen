import { useCallback, useEffect, useRef, useState } from "react";

type View = { x: number; y: number; k: number };
const MIN = 0.2,
  MAX = 12;

/** Remove anything executable from an SVG before it is shown inline. */
function clean(svg: SVGSVGElement) {
  svg.querySelectorAll("script, foreignObject, iframe, object, embed").forEach((e) => e.remove());
  for (const el of [svg, ...svg.querySelectorAll("*")])
    for (const a of [...el.attributes])
      if (/^on/i.test(a.name) || (/href$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) el.removeAttribute(a.name);
}

/**
 * A drawing as a canvas: drag to pan, wheel or pinch to zoom, search the
 * words written on it, fit, and full screen.
 */
export default function DrawingViewer({ url, alt, index, total }: { url: string; alt: string; index: number; total: number }) {
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [inline, setInline] = useState<SVGSVGElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SVGGraphicsElement[]>([]);
  const [at, setAt] = useState(0);
  const [full, setFull] = useState(false);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);

  useEffect(() => {
    let live = true;
    fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((text) => {
        const doc = new DOMParser().parseFromString(text, "image/svg+xml");
        const svg = doc.documentElement as unknown as SVGSVGElement;
        if (!live || svg.nodeName !== "svg") throw new Error("not svg");
        clean(svg);
        svg.removeAttribute("width");
        svg.removeAttribute("height");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", alt);
        setInline(document.importNode(svg, true) as unknown as SVGSVGElement);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [url, alt]);

  const fit = useCallback(() => {
    const f = frame.current,
      s = stage.current?.firstElementChild as HTMLElement | null;
    if (!f || !s) return setView({ x: 0, y: 0, k: 1 });
    const fw = f.clientWidth,
      fh = f.clientHeight;
    const vb = (s as unknown as SVGSVGElement).viewBox?.baseVal;
    const w = vb?.width || s.clientWidth || fw,
      h = vb?.height || s.clientHeight || fh;
    const k = Math.min((fw - 32) / w, (fh - 32) / h);
    setView({ k, x: (fw - w * k) / 2, y: (fh - h * k) / 2 });
  }, []);

  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    if (inline) {
      const vb = inline.viewBox?.baseVal;
      if (vb?.width) {
        inline.setAttribute("width", String(vb.width));
        inline.setAttribute("height", String(vb.height));
      }
      s.replaceChildren(inline);
    }
    requestAnimationFrame(fit);
  }, [inline, fit]);

  useEffect(() => {
    const on = () => {
      setFull(document.fullscreenElement === frame.current?.parentElement);
      requestAnimationFrame(fit);
    };
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, [fit]);

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    const f = frame.current;
    if (!f) return;
    const px = cx ?? f.clientWidth / 2,
      py = cy ?? f.clientHeight / 2;
    setView((v) => {
      const k = Math.min(MAX, Math.max(MIN, v.k * factor));
      const r = k / v.k;
      return { k, x: px - (px - v.x) * r, y: py - (py - v.y) * r };
    });
  }, []);

  // A non-passive wheel listener, so the page does not scroll while zooming.
  useEffect(() => {
    const f = frame.current;
    if (!f) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const b = f.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - b.left, e.clientY - b.top);
    };
    f.addEventListener("wheel", wheel, { passive: false });
    return () => f.removeEventListener("wheel", wheel);
  }, [zoomAt]);

  // Search the words drawn on the canvas.
  useEffect(() => {
    if (!inline) return;
    inline.querySelectorAll(".dv-hit, .dv-hit-active").forEach((e) => e.classList.remove("dv-hit", "dv-hit-active"));
    const term = q.trim().toLowerCase();
    if (!term) return setHits([]);
    const found = [...inline.querySelectorAll("text")].filter((t) => (t.textContent ?? "").toLowerCase().includes(term));
    found.forEach((t) => t.classList.add("dv-hit"));
    setHits(found);
    setAt(0);
  }, [q, inline]);

  useEffect(() => {
    const el = hits[at];
    if (!el || !inline || !frame.current) return;
    hits.forEach((h) => h.classList.remove("dv-hit-active"));
    el.classList.add("dv-hit-active");
    const box = el.getBBox();
    const m = el.getCTM(),
      root = inline.getCTM();
    if (!m || !root) return;
    const p = new DOMPoint(box.x + box.width / 2, box.y + box.height / 2).matrixTransform(root.inverse().multiply(m));
    const f = frame.current;
    const k = Math.max(view.k, Math.min(MAX, 1.6));
    setView({ k, x: f.clientWidth / 2 - p.x * k, y: f.clientHeight / 2 - p.y * k });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- centre only when the match changes
  }, [at, hits, inline]);

  const down = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
  };
  const move = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current) {
        const r = frame.current!.getBoundingClientRect();
        zoomAt(d / pinch.current, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      }
      pinch.current = d;
      drag.current = null;
      return;
    }
    const d = drag.current;
    if (d) setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }));
  };
  const up = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (!pointers.current.size) drag.current = null;
  };
  const toggleFull = () => {
    const host = frame.current?.parentElement;
    if (!host) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void host.requestFullscreen?.();
  };
  const step = (d: number) => hits.length && setAt((i) => (i + d + hits.length) % hits.length);

  return (
    <figure className={"drawing-viewer" + (full ? " is-full" : "")}>
      <div className="dv-bar">
        <span className="dv-title">
          Drawing {index + 1}
          {total > 1 ? ` of ${total}` : ""}
        </span>
        <label className="dv-search">
          <span className="sr-only">Search this drawing</span>
          <input
            type="search"
            placeholder="Search the drawing"
            value={q}
            disabled={!inline}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && step(e.shiftKey ? -1 : 1)}
          />
          {q && (
            <span className="dv-count" role="status">
              {hits.length ? `${at + 1}/${hits.length}` : "0"}
            </span>
          )}
        </label>
        <div className="dv-tools" role="group" aria-label="Drawing view">
          <button type="button" onClick={() => step(-1)} disabled={!hits.length} aria-label="Previous match">
            ↑
          </button>
          <button type="button" onClick={() => step(1)} disabled={!hits.length} aria-label="Next match">
            ↓
          </button>
          <button type="button" onClick={() => zoomAt(1 / 1.3)} aria-label="Zoom out">
            −
          </button>
          <span className="dv-zoom">{Math.round(view.k * 100)}%</span>
          <button type="button" onClick={() => zoomAt(1.3)} aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={fit}>
            Fit
          </button>
          <button type="button" onClick={toggleFull} aria-pressed={full}>
            {full ? "Exit" : "Full screen"}
          </button>
        </div>
      </div>
      <div
        ref={frame}
        className="dv-frame"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDoubleClick={(e) => {
          const b = frame.current!.getBoundingClientRect();
          zoomAt(1.8, e.clientX - b.left, e.clientY - b.top);
        }}
        tabIndex={0}
        aria-label={"Drawing canvas: " + alt + ". Drag to pan, scroll to zoom."}
        onKeyDown={(e) => {
          const s = 60;
          if (e.key === "+" || e.key === "=") zoomAt(1.25);
          else if (e.key === "-") zoomAt(0.8);
          else if (e.key === "0") fit();
          else if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            setView((v) => ({
              ...v,
              x: v.x + (e.key === "ArrowLeft" ? s : e.key === "ArrowRight" ? -s : 0),
              y: v.y + (e.key === "ArrowUp" ? s : e.key === "ArrowDown" ? -s : 0),
            }));
          }
        }}
      >
        <div ref={stage} className="dv-stage" style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.k})` }}>
          {failed && <img src={url} alt={alt} />}
        </div>
      </div>
    </figure>
  );
}
