import http from "node:http";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { build } from "vite";
import { graph, indexVault, search } from "./index.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = await mkdtemp(path.join(os.tmpdir(), "atlas-reader-"));
const result = await build({
  root,
  configFile: false,
  publicDir: false,
  oxc: { jsx: { runtime: "automatic" } },
  envDir: false,
  logLevel: "error",
  build: { outDir, emptyOutDir: false },
});
const assets = new Map();
for (const f of result.output)
  assets.set("/" + f.fileName, await readFile(path.join(outDir, f.fileName)));
await rm(outDir, { recursive: true });
// Only the allowlisted folders (scripts/vault-scope.mjs) are indexed.
const notes = await indexVault(
  process.env.ATLAS_VAULT ?? path.join(os.homedir(), "Obsidian Vault"),
);
const records = new Map(notes.map((n) => [n.id, n]));
const vaultGraph = graph(notes);
const port = Number(process.env.ATLAS_PORT ?? 4199);
const server = http.createServer((req, res) => {
  const host = "127.0.0.1:" + server.address().port;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; img-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );
  if (
    req.method !== "GET" ||
    req.headers.host !== host ||
    (req.headers.origin && req.headers.origin !== "http://" + host) ||
    req.headers["sec-fetch-site"] === "cross-site"
  ) {
    res.writeHead(403);
    return res.end();
  }
  if (!req.url.startsWith("/") || req.url.startsWith("//")) {
    res.writeHead(400);
    return res.end();
  }
  const url = new URL(req.url, "http://" + host);
  const json = (value) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(value));
  };
  if (url.pathname === "/api/notes") {
    return json(
      search(notes, url.searchParams.get("q") ?? "").map(({ note: n, score, snippet }) => ({
        id: n.id,
        path: n.path,
        title: n.title,
        collection: n.collection,
        shelf: n.shelf,
        tags: n.tags,
        markers: n.markers,
        links: n.out.length,
        backlinks: n.backlinks.length,
        score,
        snippet,
      })),
    );
  }
  if (url.pathname === "/api/graph") return json(vaultGraph);
  if (url.pathname.startsWith("/api/note/")) {
    const note = records.get(url.pathname.slice(10));
    if (note) {
      // Link targets stay server-side: an unresolved name may be the title
      // of a note outside the readable folders.
      const { body, occurrences, targets, ...rest } = note;
      void body;
      void occurrences;
      void targets;
      return json(rest);
    }
  }
  const file = url.pathname === "/" ? "/index.html" : url.pathname;
  if (assets.has(file)) {
    const types = {
      ".html": "text/html",
      ".js": "application/javascript",
      ".css": "text/css",
      ".woff2": "font/woff2",
      ".woff": "font/woff",
      ".ttf": "font/ttf",
    };
    res.setHeader(
      "Content-Type",
      types[path.extname(file)] ?? "application/octet-stream",
    );
    return res.end(assets.get(file));
  }
  res.writeHead(404);
  res.end();
});
server.listen(port, "127.0.0.1", () =>
  console.log(
    "Local reader on http://127.0.0.1:" +
      server.address().port +
      " (" +
      notes.length +
      " notes)",
  ),
);
