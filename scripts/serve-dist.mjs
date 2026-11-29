// Serve an existing Pages artifact on loopback for browser tooling.
import { once } from "node:events";
import { readFile, realpath } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { SITE_BASE } from "./site-base.mjs";

/** The base path the artifact was built for (SITE_BASE, scripts/site-base.mjs). */
export const prefix = SITE_BASE;
const types = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "application/javascript",
  ".json": "application/json",
  ".md": "text/markdown",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
};

export async function serveDist(dir) {
  const root = await realpath(dir);
  const read = async (name) => {
    const file = await realpath(path.resolve(root, name));
    if (!file.startsWith(root + path.sep)) throw Error("Path outside artifact");
    return readFile(file);
  };
  const [index, missing] = await Promise.all([read("index.html"), read("404.html")]);
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, "http://localhost").pathname;
    if (!pathname.startsWith(prefix)) return res.writeHead(404).end();
    try {
      const name = decodeURIComponent(pathname.slice(prefix.length)) || "index.html";
      const body = name === "index.html" ? index : await read(name);
      res.writeHead(200, { "Content-Type": types[path.extname(name)] ?? "application/octet-stream" }).end(body);
    } catch {
      if (req.headers.accept?.includes("text/html"))
        res.writeHead(404, { "Content-Type": "text/html" }).end(missing);
      else res.writeHead(404).end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { server, origin: "http://127.0.0.1:" + server.address().port };
}
