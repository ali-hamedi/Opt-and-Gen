// Read-only media Worker for Optimization & Generalization.
//
// Serves only the object keys listed in ./allowlist.js (generated from
// publication/media.yml by scripts/media-allowlist.mjs) from the R2 bucket
// bound as MEDIA. GET, HEAD and OPTIONS only; no listing, no writes.
// Videos are streamed from R2 (never buffered) with single-range support.
import { ALLOWED_KEYS, ALLOWED_ORIGINS } from "./allowlist.js";

const TYPES = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  vtt: "text/vtt; charset=utf-8",
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};
const KEY = /^(?:[A-Za-z0-9][A-Za-z0-9._ ()-]*\/)*[A-Za-z0-9][A-Za-z0-9._ ()-]*\.(?:mp4|m4v|webm|vtt|webp|jpe?g|png)$/;
const CACHE = "public, max-age=86400";

/** The object key for a request path, or null if it is not a plain, allowed key. */
export function keyFor(pathname, allowed = ALLOWED_KEYS) {
  let key;
  try {
    key = decodeURIComponent(pathname.slice(1));
  } catch {
    return null;
  }
  if (!key || key.includes("\\") || key.includes("\0") || key.split("/").some((s) => s === "" || s === "." || s === "..")) return null;
  if (/%[0-9a-f]{2}/i.test(key)) return null; // double-encoded
  if (!KEY.test(key) || !allowed.has(key)) return null;
  return key;
}

/** Parse a single byte range against `size`: {offset,length}, null (no range) or "unsatisfiable". */
export function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return "unsatisfiable";
  let start, end;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    if (suffix === 0) return "unsatisfiable";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
    if (m[2] !== "" && Number(m[2]) < start) return "unsatisfiable";
  }
  if (start >= size || size === 0) return "unsatisfiable";
  return { offset: start, length: end - start + 1 };
}

function cors(request, headers, origins = ALLOWED_ORIGINS) {
  const origin = request.headers.get("Origin");
  headers.set("Vary", "Origin");
  if (origin && origins.some((o) => (o.endsWith(":*") ? origin.startsWith(o.slice(0, -1)) && /^\d+$/.test(origin.slice(o.length - 1)) : origin === o))) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Expose-Headers", "Accept-Ranges, Content-Length, Content-Range, ETag");
  }
  return headers;
}

/** A fetch handler serving only `keys`, with CORS for `origins`. */
export function createHandler({ keys = ALLOWED_KEYS, origins = ALLOWED_ORIGINS } = {}) {
  const corsFor = (request, headers) => cors(request, headers, origins);
  const plainFor = (request, status, text, extra = {}) =>
    new Response(request.method === "HEAD" ? null : text, {
      status,
      headers: corsFor(request, new Headers({ "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store", ...extra })),
    });
  return async function fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      const h = corsFor(request, new Headers({ "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS", "Access-Control-Allow-Headers": "Range, If-None-Match, If-Range", "Access-Control-Max-Age": "86400" }));
      return new Response(null, { status: 204, headers: h });
    }
    if (request.method !== "GET" && request.method !== "HEAD") return plainFor(request, 405, "Method not allowed\n", { Allow: "GET, HEAD, OPTIONS" });
    if (url.search) return plainFor(request, 404, "Not found\n");
    const key = keyFor(url.pathname, keys);
    if (!key) return plainFor(request, 404, "Not found\n");
    try {
      const head = await env.MEDIA.head(key);
      if (!head) return plainFor(request, 404, "Not found\n");
      const headers = corsFor(request, new Headers({
        "Content-Type": head.httpMetadata?.contentType || TYPES[key.split(".").pop().toLowerCase()],
        "Accept-Ranges": "bytes",
        ETag: head.httpEtag,
        "Last-Modified": head.uploaded.toUTCString(),
        "Cache-Control": CACHE,
        "X-Content-Type-Options": "nosniff",
      }));
      const inm = request.headers.get("If-None-Match");
      if (inm && inm.split(",").map((s) => s.trim()).some((t) => t === head.httpEtag || t === "*")) return new Response(null, { status: 304, headers });
      const ifRange = request.headers.get("If-Range");
      const rangeHeader = ifRange && ifRange !== head.httpEtag ? null : request.headers.get("Range");
      const range = parseRange(rangeHeader, head.size);
      if (range === "unsatisfiable") {
        headers.set("Content-Range", `bytes */${head.size}`);
        return new Response(null, { status: 416, headers });
      }
      if (request.method === "HEAD") {
        headers.set("Content-Length", String(range ? range.length : head.size));
        if (range) headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${head.size}`);
        return new Response(null, { status: range ? 206 : 200, headers });
      }
      const object = await env.MEDIA.get(key, range ? { range } : {});
      if (!object || !object.body) return plainFor(request, 404, "Not found\n");
      if (object.httpEtag !== head.httpEtag) return plainFor(request, 503, "Media changed; retry\n", { "Retry-After": "1" });
      headers.set("Content-Length", String(range ? range.length : head.size));
      if (range) headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${head.size}`);
      return new Response(object.body, { status: range ? 206 : 200, headers });
    } catch {
      return plainFor(request, 502, "Media temporarily unavailable\n");
    }
  };
}

export default { fetch: createHandler() };
