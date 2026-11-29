import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile, stat } from "node:fs/promises";
import { graph, indexVault, linkOccurrences, search } from "../local/index.mjs";
import { writeVault } from "./fixture-vault.mjs";

const vault = await writeVault(await mkdtemp(path.join(os.tmpdir(), "atlas-vault-")));
const notes = await indexVault(vault);
const by = (title) => notes.find((n) => n.title === title);
const edge = (from, to) => by(from).out.find((o) => o.id === by(to).id)?.kinds;

test.after(() => rm(vault, { recursive: true, force: true }));

test("links are typed by the context they were written in", () => {
  assert.deepEqual(edge("Gradient descent", "Overparameterization"), ["Q"], "flush Q:: block");
  assert.deepEqual(edge("Gradient descent", "Mode connectivity"), ["H"], "- H:: bullet");
  assert.deepEqual(edge("Gradient descent", "Convexity"), ["D", "link"], "prose and + D:: bullet");
  assert.deepEqual(edge("Gradient descent", "Lottery tickets"), ["C"], "1. C:: numbered");
  assert.deepEqual(edge("Gradient descent", "Norms"), ["embed", "link"], "![[Norms]] and prose");
  assert.deepEqual(edge("Overparameterization", "Mode connectivity"), ["POST"], "flush POST:: block");
  assert.deepEqual(edge("Convexity", "Gradient descent"), ["O"], "inline O:: line");
  assert.deepEqual(edge("Lottery tickets", "Overparameterization"), ["Q"], "- Q:: bullet");
  // Plain prose after a closed block is ordinary again.
  assert.deepEqual(edge("Overparameterization", "Lottery tickets"), ["link"]);
});

test("comments, code and attachments never create links", () => {
  const gd = by("Gradient descent");
  assert.equal(gd.targets.includes("Hidden comment target"), false);
  assert.equal(gd.targets.includes("Code target"), false);
  assert.equal(gd.missing.length, 1, "an embedded image is not an unresolved note");
  assert.ok(gd.targets.includes("Missing note"));
  // The unresolved name never leaves the index: it may be a private title.
  assert.doesNotMatch(JSON.stringify(gd.missing), /Missing note/);
  assert.deepEqual(gd.markers, ["Q", "H", "D", "C", "A", "PRE"]);
  assert.deepEqual(by("Orphan").out, []);
  assert.deepEqual(by("Orphan").backlinks, []);
});

test("aliases and backlinks resolve once per note pair", () => {
  assert.deepEqual(edge("Matrices", "Norms"), ["link"], "[[Vector norm]] is an alias of Norms");
  const norms = by("Norms");
  const sources = norms.backlinks.map((id) => notes.find((n) => n.id === id).title).sort();
  assert.deepEqual(sources, ["Gradient descent", "Matrices", "Start here"]);
});

test("the marker scanner and the link scanner agree on block boundaries", () => {
  const occ = linkOccurrences("Q::\nflush [[A]]\n\n## Heading\n[[B]]\n  - H:: [[C]]\n[[D]]");
  assert.deepEqual(
    occ.map((o) => o.target + ":" + o.kind),
    ["A:Q", "B:link", "C:H", "D:link"],
  );
});

test("search requires every term and ranks titles above bodies", () => {
  const titles = (q) => search(notes, q).map((r) => r.note.title);
  assert.equal(titles("gradient descent")[0], "Gradient descent");
  assert.equal(titles("vector norm")[0], "Norms", "alias match");
  assert.deepEqual(titles("pythagorean"), ["Norms"], "body match");
  assert.deepEqual(titles("gradient zzzz"), [], "all terms must match");
  assert.deepEqual(titles("CONVEXITY").slice(0, 1), ["Convexity"], "case-insensitive");
  assert.match(search(notes, "pythagorean")[0].snippet, /Pythagorean/);
});

test("the graph endpoint carries metadata but no note text", () => {
  const g = JSON.stringify(graph(notes));
  assert.doesNotMatch(g, /Pythagorean|Euclidean norm is/);
  assert.equal(graph(notes).nodes.length, notes.length);
});

test("symlinks are never followed", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "atlas-link-"));
  try {
    await mkdir(path.join(dir, "Math"));
    await writeFile(path.join(dir, "Math", "Real.md"), "[[Real]]");
    await symlink(path.join(dir, "Math", "Real.md"), path.join(dir, "Math", "Linked.md"));
    assert.deepEqual((await indexVault(dir)).map((n) => n.title), ["Real"]);
    await assert.rejects(indexVault(path.join(dir, "..", path.basename(dir), "Linked.md")));
  } finally {
    await rm(dir, { recursive: true });
  }
});

// ---------- the server ----------

async function fingerprint(dir) {
  const h = createHash("sha256");
  for (const e of (await readdir(dir, { recursive: true, withFileTypes: true })).sort((a, b) =>
    path.join(a.parentPath, a.name).localeCompare(path.join(b.parentPath, b.name)),
  )) {
    const full = path.join(e.parentPath, e.name);
    h.update(full);
    if (e.isFile()) h.update(await readFile(full)).update(String((await stat(full)).mtimeMs));
  }
  return h.digest("hex");
}

function request(port, { method = "GET", path: p = "/", headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, method, path: p, headers: { host: `127.0.0.1:${port}`, ...headers } }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

test("the local server is loopback-only, read-only and rejects cross-site use", async () => {
  const before = await fingerprint(vault);
  const child = spawn(process.execPath, ["local/server.mjs"], {
    env: { ...process.env, ATLAS_PORT: "0", ATLAS_VAULT: vault },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    const port = await new Promise((resolve, reject) => {
      child.stdout.on("data", (c) => {
        const m = String(c).match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (m) resolve(Number(m[1]));
      });
      child.once("exit", (code) => reject(Error("server exited " + code)));
    });
    const home = await request(port);
    assert.equal(home.status, 200);
    assert.match(home.headers["content-security-policy"], /default-src 'none'/);
    assert.match(home.headers["content-security-policy"], /connect-src 'self'/);
    assert.equal(home.headers["cache-control"], "no-store");

    const g = JSON.parse((await request(port, { path: "/api/graph" })).body);
    assert.equal(g.nodes.length, 10);
    const results = JSON.parse((await request(port, { path: "/api/notes?q=vector%20norm" })).body);
    assert.equal(results[0].title, "Norms");
    const note = JSON.parse((await request(port, { path: "/api/note/" + results[0].id })).body);
    assert.equal(note.title, "Norms");
    assert.equal("body" in note || "occurrences" in note, false);

    // DNS rebinding: a request for another host name is refused.
    assert.equal((await request(port, { path: "/api/graph", headers: { host: `attacker.example:${port}` } })).status, 403);
    assert.equal((await request(port, { path: "/api/graph", headers: { origin: "https://attacker.example" } })).status, 403);
    assert.equal((await request(port, { path: "/api/graph", headers: { "sec-fetch-site": "cross-site" } })).status, 403);
    for (const method of ["POST", "PUT", "DELETE", "PATCH"])
      assert.equal((await request(port, { method, path: "/api/graph" })).status, 403, method);
    for (const p of ["/../package.json", "/%2e%2e/package.json", "/api/note/../../etc/passwd", "/api/note/unknown", "/Norms.md"])
      assert.equal((await request(port, { path: p })).status === 200, false, p);

    // Nothing answers on a non-loopback interface.
    const external = Object.values(os.networkInterfaces())
      .flat()
      .find((i) => i && i.family === "IPv4" && !i.internal);
    if (external) {
      const reached = await new Promise((resolve) => {
        const req = http.get({ host: external.address, port, path: "/", timeout: 1500 }, () => resolve(true));
        req.on("error", () => resolve(false));
        req.on("timeout", () => (req.destroy(), resolve(false)));
      });
      assert.equal(reached, false, "server answered on " + external.address);
    }
  } finally {
    child.kill();
  }
  assert.equal(await fingerprint(vault), before, "the vault is unchanged");
});
