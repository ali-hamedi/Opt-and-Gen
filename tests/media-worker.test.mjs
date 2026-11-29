// Tests for the read-only media Worker against an in-memory stand-in for the
// R2 binding (head/get with a {offset,length} range, as in the Workers API).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHandler, keyFor, parseRange } from "../workers/media/src/index.js";

const VIDEO = new Uint8Array(1000).map((_, i) => i % 251);
function bucket(objects) {
  const calls = [];
  const meta = (key) => ({
    key,
    size: objects[key].length,
    httpEtag: `"etag-${key.length}"`,
    uploaded: new Date("2026-11-20T00:00:00Z"),
    httpMetadata: {},
  });
  return {
    calls,
    async head(key) {
      calls.push(["head", key]);
      return objects[key] ? meta(key) : null;
    },
    async get(key, opts = {}) {
      calls.push(["get", key, opts.range]);
      if (!objects[key]) return null;
      const r = opts.range;
      const bytes = r ? objects[key].slice(r.offset, r.offset + r.length) : objects[key];
      return { ...meta(key), body: new Blob([bytes]).stream() };
    },
    async put() {
      throw Error("write attempted");
    },
    async delete() {
      throw Error("write attempted");
    },
    async list() {
      throw Error("listing attempted");
    },
  };
}
const objects = { "videos/gram-matrix.mp4": VIDEO, "videos/gram-matrix.vtt": new TextEncoder().encode("WEBVTT\n\n"), "videos/secret.mp4": VIDEO };
const keys = new Set(["videos/gram-matrix.mp4", "videos/gram-matrix.vtt", "videos/missing.mp4"]);
const handler = createHandler({ keys, origins: ["https://ali-hamedi.github.io", "http://127.0.0.1:*"] });
const req = (path, init = {}) => new Request("https://media.example.workers.dev" + path, init);

test("only plain allowlisted keys are accepted", () => {
  assert.equal(keyFor("/videos/gram-matrix.mp4", keys), "videos/gram-matrix.mp4");
  for (const bad of ["/videos/secret.mp4", "/", "/videos/", "/videos/../videos/gram-matrix.mp4", "/videos/%2e%2e/x.mp4", "/videos%2fgram-matrix.mp4x",
    "/videos/gram-matrix.mp4%00", "/videos//gram-matrix.mp4", "/videos/%252e%252e/x.mp4", "/videos\\gram-matrix.mp4", "/videos/gram-matrix.exe"])
    assert.equal(keyFor(bad, keys), null, bad);
});

test("range parsing: first, open, suffix, clamped and unsatisfiable", () => {
  assert.deepEqual(parseRange("bytes=0-99", 1000), { offset: 0, length: 100 });
  assert.deepEqual(parseRange("bytes=500-", 1000), { offset: 500, length: 500 });
  assert.deepEqual(parseRange("bytes=-100", 1000), { offset: 900, length: 100 });
  assert.deepEqual(parseRange("bytes=900-5000", 1000), { offset: 900, length: 100 });
  assert.equal(parseRange(null, 1000), null);
  for (const bad of ["bytes=1000-", "bytes=5-2", "bytes=-0", "bytes=-", "bytes=0-1,5-6", "items=0-1"]) assert.equal(parseRange(bad, 1000), "unsatisfiable", bad);
});

test("GET streams the whole object with media headers and CORS for the site", async () => {
  const env = { MEDIA: bucket(objects) };
  const r = await handler(req("/videos/gram-matrix.mp4", { headers: { Origin: "https://ali-hamedi.github.io" } }), env);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("content-type"), "video/mp4");
  assert.equal(r.headers.get("content-length"), "1000");
  assert.equal(r.headers.get("accept-ranges"), "bytes");
  assert.ok(r.headers.get("etag"));
  assert.equal(r.headers.get("access-control-allow-origin"), "https://ali-hamedi.github.io");
  assert.match(r.headers.get("access-control-expose-headers"), /Content-Range/);
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()), VIDEO);
});

test("Range gives 206 with the exact bytes; middle and backward seeks", async () => {
  const env = { MEDIA: bucket(objects) };
  for (const [range, from, to] of [["bytes=500-599", 500, 599], ["bytes=100-199", 100, 199], ["bytes=-10", 990, 999]]) {
    const r = await handler(req("/videos/gram-matrix.mp4", { headers: { Range: range } }), env);
    assert.equal(r.status, 206, range);
    assert.equal(r.headers.get("content-range"), `bytes ${from}-${to}/1000`);
    assert.equal(r.headers.get("content-length"), String(to - from + 1));
    assert.deepEqual(new Uint8Array(await r.arrayBuffer()), VIDEO.slice(from, to + 1));
  }
  // Only the requested range is read from R2 (streamed, not buffered whole).
  assert.deepEqual(env.MEDIA.calls.filter((c) => c[0] === "get").map((c) => c[2]), [{ offset: 500, length: 100 }, { offset: 100, length: 100 }, { offset: 990, length: 10 }]);
});

test("416, 404, 405, 304, HEAD and captions", async () => {
  const env = { MEDIA: bucket(objects) };
  const bad = await handler(req("/videos/gram-matrix.mp4", { headers: { Range: "bytes=2000-" } }), env);
  assert.equal(bad.status, 416);
  assert.equal(bad.headers.get("content-range"), "bytes */1000");
  assert.equal((await handler(req("/videos/secret.mp4"), env)).status, 404, "in the bucket but not allowlisted");
  assert.equal((await handler(req("/videos/missing.mp4"), env)).status, 404, "allowlisted but absent");
  assert.equal((await handler(req("/videos/gram-matrix.mp4?list=1"), env)).status, 404);
  for (const method of ["PUT", "POST", "DELETE", "PATCH"]) {
    const r = await handler(req("/videos/gram-matrix.mp4", { method, body: method === "DELETE" ? undefined : "x" }), env);
    assert.equal(r.status, 405, method);
    assert.equal(r.headers.get("allow"), "GET, HEAD, OPTIONS");
  }
  const etag = (await handler(req("/videos/gram-matrix.mp4", { method: "HEAD" }), env)).headers.get("etag");
  assert.equal((await handler(req("/videos/gram-matrix.mp4", { headers: { "If-None-Match": etag } }), env)).status, 304);
  const head = await handler(req("/videos/gram-matrix.mp4", { method: "HEAD", headers: { Range: "bytes=0-9" } }), env);
  assert.equal(head.status, 206);
  assert.equal(head.headers.get("content-length"), "10");
  assert.equal(await head.text(), "");
  // If-Range with a stale validator falls back to the full object.
  assert.equal((await handler(req("/videos/gram-matrix.mp4", { headers: { Range: "bytes=0-9", "If-Range": '"old"' } }), env)).status, 200);
  const vtt = await handler(req("/videos/gram-matrix.vtt", { headers: { Origin: "http://127.0.0.1:4173" } }), env);
  assert.equal(vtt.headers.get("content-type"), "text/vtt; charset=utf-8");
  assert.equal(vtt.headers.get("access-control-allow-origin"), "http://127.0.0.1:4173");
});

test("CORS: preflight allows Range; other origins get no allow header; no writes or listing ever", async () => {
  const env = { MEDIA: bucket(objects) };
  const pre = await handler(req("/videos/gram-matrix.mp4", { method: "OPTIONS", headers: { Origin: "https://ali-hamedi.github.io", "Access-Control-Request-Headers": "range" } }), env);
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get("access-control-allow-headers"), /Range/);
  assert.equal(pre.headers.get("access-control-allow-methods"), "GET, HEAD, OPTIONS");
  for (const o of ["https://evil.example", "http://127.0.0.1.evil.example", "http://127.0.0.1:80x"]) {
    const r = await handler(req("/videos/gram-matrix.mp4", { headers: { Origin: o } }), env);
    assert.equal(r.headers.get("access-control-allow-origin"), null, o);
  }
  assert.equal(env.MEDIA.calls.some((c) => !["head", "get"].includes(c[0])), false);
});

test("storage failure does not leak details", async () => {
  const env = { MEDIA: { head: async () => { throw Error("internal bucket detail xyz"); } } };
  const r = await handler(req("/videos/gram-matrix.mp4"), env);
  assert.equal(r.status, 502);
  assert.doesNotMatch(await r.text(), /xyz|bucket/);
});
