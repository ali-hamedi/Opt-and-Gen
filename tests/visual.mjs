// Browser verification of the built site and the local workspace.
//
//   npm run build && npm run visual
//
// Uses local Chromium (CHROMIUM_BIN), the built dist/ served on loopback, and
// a synthetic vault (tests/fixture-vault.mjs). No real vault content is read.
// Screenshots go to ATLAS_SCREENSHOTS (default: a new temporary directory).
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { SITE_BASE } from "../scripts/site-base.mjs";
import { writeVault } from "./fixture-vault.mjs";

const personal=JSON.parse(await readFile("publication/notes.json")).notes;
const catalogue = JSON.parse(await readFile("publication/catalogue.json", "utf8"));
const output = process.env.ATLAS_SCREENSHOTS ?? (await mkdtemp(path.join(os.tmpdir(), "atlas-screens-")));
await mkdir(output, { recursive: true });
const prefix = SITE_BASE;
const siteName = "Optimization & Generalization";
const types = { ".js": "application/javascript", ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".webp": "image/webp" };
const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  if (!pathname.startsWith(prefix)) return res.writeHead(404).end();
  const file = pathname.slice(prefix.length) || "index.html";
  try {
    const body = await readFile(path.join("dist", file));
    res.setHeader("Content-Type", types[path.extname(file)] ?? "application/octet-stream");
    res.end(body);
  } catch {
    // GitHub Pages serves 404.html, with status 404, for client-side routes.
    res.writeHead(404, { "Content-Type": "text/html" });
    res.end(await readFile("dist/404.html"));
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
const vault = await writeVault(await mkdtemp(path.join(os.tmpdir(), "atlas-synthetic-")));

const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push(["✓", name]);
  } catch (error) {
    results.push(["✗", name, error.message.split("\n").slice(0, 6).join("\n    ")]);
  }
}

let local, browser;
try {
  local = spawn(process.execPath, ["local/server.mjs"], {
    env: { ...process.env, ATLAS_PORT: "0", ATLAS_VAULT: vault },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const address = await new Promise((resolve, reject) => {
    local.stdout.on("data", (c) => {
      const m = String(c).match(/http:\/\/127\.0\.0\.1:\d+/);
      if (m) resolve(m[0]);
    });
    local.once("exit", (c) => reject(Error("Reader exited " + c)));
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BIN ?? "/usr/bin/chromium",
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const requests = [];
  const errors = [];
  const newPage = async (options = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => requests.push(r.url()));
    return page;
  };
  const go = async (page, route) => {
    await page.goto(origin + prefix + route);
    await page.locator("h1").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
  };
  const paper = (id) => catalogue.papers.find((p) => p.id === id);
  const rel = (s, t) => catalogue.relations.find((r) => r.source === s && r.target === t);
  const label = (r) => "C" + (catalogue.relations.indexOf(r) + 1);

  const sum = (id) => paper(id).summary;
  const linksOf = (id) => catalogue.links.filter((l) => l.paper === id);
  const conceptOf = (id) => catalogue.concepts.find((c) => c.id === id);

  // ---------- navigation and search ----------
  await check("six primary destinations, in order, each with its own page", async () => {
    const page = await newPage();
    await go(page, "");
    const nav = await page.getByRole("navigation", { name: "Primary" }).getByRole("link").allInnerTexts();
    assert.deepEqual(nav, ["Home", "Graph", "Papers", "Notes", "Videos", "Hub"]);
    for (const [label, path, heading] of [["Graph", "/graph", /Literature, citations/], ["Papers", "/papers", /Bibliography/], ["Notes", "/notes", /^Personal Notes$/], ["Videos", "/videos", /^Videos$/], ["Hub", "/hub", /Research entry points/], ["Home", "/", /^Optimization & Generalization$/]]) {
      await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label, exact: true }).click();
      await page.waitForURL((u) => u.pathname === prefix.slice(0, -1) + path || u.pathname === prefix + path.slice(1));
      await page.locator("h1", { hasText: heading }).waitFor();
      await page.waitForFunction((title) => document.title === title, `${label} · ${siteName}`);
      assert.equal(await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label, exact: true }).getAttribute("aria-current"), "page");
    }
    await page.context().close();
  });

  await check("global search finds papers, concepts and questions and opens the chosen one", async () => {
    const page = await newPage();
    await go(page, "");
    await page.keyboard.press("/");
    const dialog = page.getByRole("dialog", { name: `Search ${siteName}`, exact: true });
    await dialog.waitFor();
    const input = dialog.getByRole("combobox");
    await input.fill("lottery ticket hypothesis finding sparse");
    await page.waitForFunction(() => document.querySelectorAll("#search-results li").length > 0);
    assert.match(await page.locator("#search-results li").first().innerText(), /The Lottery Ticket Hypothesis: Finding Sparse/);
    await input.press("Enter");
    await page.waitForURL(/papers\/lth$/);
    await page.locator("dialog[open]").waitFor({ state: "detached" });
    await page.locator("h1").filter({ hasText: /Lottery Ticket/ }).waitFor();
    await page.waitForFunction(
      ({ shortTitle, brand }) => document.title.startsWith(`${shortTitle} · `) && document.title.endsWith(` · ${brand}`),
      { shortTitle: paper("lth").shortTitle, brand: siteName },
    );
    await page.keyboard.press("Control+k");
    await page.locator("dialog[open]").waitFor();
    await page.locator("dialog[open]").getByRole("combobox").fill("superposition");
    await page.waitForFunction(() => document.querySelectorAll("#search-results .hit-kind").length > 1);
    const kinds = (await page.locator("#search-results .hit-kind").evaluateAll((els) => els.map((e) => e.textContent)));
    assert(kinds.includes("Paper") && kinds.includes("Concept"), "papers and concepts both match: " + kinds);
    await page.locator("dialog[open]").getByRole("combobox").fill("what does optimization select");
    await page.waitForFunction(() => document.querySelector("#search-results .hit-kind")?.textContent === "Question");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page.context().close();
  });

  await check("legacy graph and bibliography addresses redirect with their filters", async () => {
    const page = await newPage();
    await go(page, "atlas?p=lmc");
    await page.waitForURL(/graph\?p=lmc/);
    await go(page, "library?lens=compression");
    await page.waitForURL(/papers\?lens=compression/);
    await page.context().close();
  });

  await check("unknown routes and catalogue ids offer recovery links", async () => {
    const page = await newPage();
    for (const route of ["not-a-route", "papers/not-a-paper", "concepts/not-a-concept"]) {
      await go(page, route);
      assert.equal(await page.locator("h1").innerText(), "Page not found");
      assert.equal(await page.getByRole("link", { name: "Return home" }).getAttribute("href"), prefix);
      assert.equal(await page.getByRole("link", { name: "Browse the papers" }).getAttribute("href"), prefix + "papers");
    }
    await page.context().close();
  });

  // ---------- home ----------
  await check("home states the identity, the question and the real collection size", async () => {
    const page = await newPage();
    await go(page, "");
    assert.equal(await page.locator("h1").innerText(), siteName);
    assert.equal(await page.locator(".masthead-identity .kicker").innerText(), "AN INDEPENDENT RESEARCH NOTEBOOK");
    assert.equal(await page.locator(".tagline").innerText(), "Notes on mathematics, learning, and computation.");
    assert.equal(await page.getByRole("link", { name: `${siteName} home`, exact: true }).innerText(), siteName);
    assert.equal(await page.locator("footer strong").innerText(), siteName);
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute("content"), siteName);
    assert.equal(await page.locator('meta[property="og:type"]').getAttribute("content"), "website");
    assert.equal(await page.locator('meta[property="og:description"]').getAttribute("content"), `${siteName} — an independent research notebook. Notes on mathematics, learning, and computation.`);
    assert.equal(await page.locator('meta[name="description"]').getAttribute("content"), await page.locator('meta[property="og:description"]').getAttribute("content"));
    assert.equal(await page.locator('meta[property="og:url"], link[rel="canonical"]').count(), 0);
    assert.match(await page.locator(".central-question").innerText(), /overparameterized neural networks discover, represent, and execute/);
    const registry = await readFile("publication/readings.json", "utf8").then(JSON.parse).catch((error) => {
      if (error.code === "ENOENT") return { readings: [] };
      throw error;
    });
    const approved = registry.readings.filter((reading) => reading.publication.status === "approved");
    assert.deepEqual(await page.locator(".home-counts li").allTextContents(), [
      `${catalogue.papers.length} papers`, `${catalogue.relations.length} citations`, `${catalogue.concepts.length} concepts`,
      `${catalogue.links.length} concept links`, `${personal.length} published note${personal.length === 1 ? "" : "s"}`,
    ]);
    const featured = page.getByRole("region", { name: "Featured readings" });
    assert.equal(await featured.count(), approved.length ? 1 : 0);
    for (const r of approved.slice(0, 3)) {
      assert.equal(await featured.getByRole("link", { name: r.title, exact: true }).and(page.locator(`[href$="?r=${r.id}"]`)).count(), 1);
    }
    assert.equal(await page.locator(".home-showcase .hero-art").count(), 1);
    assert.equal(await page.locator(".home-lenses a").count(), catalogue.lenses.length);
    for (const lens of catalogue.lenses) {
      assert.equal(await page.getByRole("link", { name: lens.title, exact: true }).getAttribute("href"), prefix + "papers?lens=" + lens.id);
    }
    const question = catalogue.questions.find((q) => q.id === "excess-capacity");
    const lead = paper(question.papers[0]);
    const evidence = linksOf(lead.id).find((l) => question.concepts.includes(l.concept));
    const path = page.getByRole("region", { name: "From question to evidence" });
    assert.equal(await path.getByRole("link", { name: question.title }).getAttribute("href"), prefix + "hub#" + question.id);
    assert.equal(await path.getByRole("link", { name: lead.shortTitle, exact: true }).getAttribute("href"), prefix + "papers/" + lead.id);
    assert.equal(await path.locator("q").innerText(), evidence.quote);
    assert.equal(await path.getByRole("link", { name: evidence.locator }).getAttribute("href"), evidence.url);
    const reading = approved.find((r) => r.paper === lead.id);
    const leadNote = personal.find(n=>n.target?.type==="paper" && n.target.id===lead.id);
    if (leadNote) assert.equal(await path.locator(`a[href$="/notes/${leadNote.slug}"]`).count(),1);
    else if (reading) assert.equal(await path.locator(`a[href$="?r=${reading.id}"]`).count(), 1);
    else assert.match(await path.innerText(), /No published reading for this paper/);
    assert.equal(await page.getByRole("link", { name: "Browse papers", exact: true }).getAttribute("href"), prefix + "papers");
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      for (const selector of [".central-question", ".masthead .actions"]) {
        assert(await page.locator(selector).evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight), `${selector} below fold at ${width}`);
      }
    }
    await page.getByRole("link", { name: /Explore the graph/ }).click();
    await page.waitForURL(/\/graph$/);
    await page.context().close();
  });

  // ---------- papers ----------
  await check("paper search and filters return exactly the matching papers", async () => {
    const page = await newPage();
    await go(page, "papers");
    const ids = () => page.locator(".entry").evaluateAll((els) => els.map((e) => e.dataset.paper).sort());
    const status = page.getByRole("status");
    const unfiltered = status.filter({ hasText: new RegExp(`^All ${catalogue.papers.length} papers$`) });
    assert.deepEqual(await ids(), catalogue.papers.map((p) => p.id).sort());
    for (const query of ["1803.03635", "arXiv:1803.03635"]) {
      await page.getByRole("searchbox").fill(query);
      // Both queries return the same paper, so wait for the rendered query to change.
      await status.filter({ hasText: `matching “${query}”, best match first` }).waitFor();
      assert.deepEqual(await ids(), ["lth"]);
    }
    await page.getByRole("searchbox").fill("Frankle 2020");
    const frankle2020 = catalogue.papers.filter((p) => p.year === 2020 && p.authors.some((a) => a.includes("Frankle"))).map((p) => p.id).sort();
    await page.waitForFunction((n) => document.querySelectorAll(".entry").length === n, frankle2020.length);
    assert.deepEqual(await ids(), frankle2020);
    await page.getByRole("searchbox").fill("");
    await unfiltered.waitFor();
    await page.getByRole("group", { name: "Research lens" }).getByRole("button", { name: /^Compression/ }).click();
    const comp = catalogue.papers.filter((p) => p.lenses.includes("compression")).map((p) => p.id).sort();
    await page.waitForFunction((n) => document.querySelectorAll(".entry").length === n, comp.length);
    assert.deepEqual(await ids(), comp);
    await page.getByRole("combobox", { name: "Concept", exact: true }).selectOption("grokking");
    const grok = [...new Set(catalogue.links.filter((l) => l.concept === "grokking").map((l) => l.paper))].filter((p) => comp.includes(p)).sort();
    await page.waitForFunction((n) => document.querySelectorAll(".entry").length === n, grok.length);
    assert.deepEqual(await ids(), grok);
    assert.match(new URL(page.url()).search, /lens=compression/);
    assert.match(new URL(page.url()).search, /concept=grokking/);
    await page.getByRole("searchbox").fill("zzzz-no-paper");
    await page.getByRole("heading", { name: "No matching papers" }).waitFor();
    await page.getByRole("button", { name: "Clear search and filters" }).click();
    await unfiltered.waitFor();
    await page.getByRole("combobox", { name: "Reading", exact: true }).selectOption({ label: "Reading unavailable" });
    await status.filter({ hasText: "reading unavailable" }).waitFor();
    assert.deepEqual(await ids(), catalogue.papers.filter(p=>!personal.some(n=>n.target?.type==="paper" && n.target.id===p.id)).map(p=>p.id).sort());
    assert.doesNotMatch(await page.locator(".bibliography").innerText(), /Personal/);
    await page.context().close();
  });

  await check("a paper page shows its record, concepts, citations and sources in the context rail", async () => {
    const page = await newPage();
    await go(page, "papers/lmc");
    assert.equal(await page.locator("h1").innerText(), paper("lmc").title);
    const rail = page.locator("aside.context-rail");
    for (const [id, title] of [["ctx-source", /Record & citation/i], ["ctx-glance", /At a glance/i], ["ctx-concepts", /Concepts/i], ["ctx-cites", /Citations/i]]) {
      assert.match(await rail.locator("#" + id).innerText(), title, id);
    }
    assert.equal(await rail.locator("#ctx-glance").locator("xpath=..").locator(".glance-question").innerText(), sum("lmc").question);
    assert.match(await rail.locator("#ctx-glance").locator("xpath=..").innerText(), /Paraphrased from the paper’s abstract/);
    const concepts = rail.locator("section[data-anchor=concepts] .rail-row");
    assert.equal(await concepts.count(), linksOf("lmc").length + catalogue.editorial.filter((e) => e.source === "lmc" || e.target === "lmc").length);
    const out = catalogue.relations.filter((r) => r.source === "lmc").length;
    const inc = catalogue.relations.filter((r) => r.target === "lmc").length;
    const cites = rail.locator("section[data-anchor=citations]");
    assert.equal(await cites.locator(".rail-sub", { hasText: /^Cites/ }).locator("span").innerText(), String(out));
    assert.equal(await cites.locator(".rail-sub", { hasText: /^Cited by/ }).locator("span").innerText(), String(inc));
    assert.equal(await cites.locator(".rail-row").count(), out + inc);
    assert.equal(await page.locator(`.paper-actions a[href="${paper("lmc").url}"]`).count(), 1);
    assert.equal(await page.locator(`.paper-actions a[href="https://arxiv.org/pdf/${paper("lmc").arxiv}"]`).count(), 1);
    // Expanding a concept row reveals the verbatim quote it rests on.
    const first = linksOf("lmc")[0];
    await concepts.first().locator("summary").click();
    assert((await concepts.first().innerText()).includes(first.quote.slice(0, 40)));
    if (personal.some(n=>n.target?.type==="paper" && n.target.id==="lmc")) await page.getByRole("heading",{name:"Personal Notes",exact:true}).waitFor();
    else assert.match(await page.locator(".reading-none").innerText(), /No reading has been published for this paper\./);
    await page.context().close();
  });

  // ---------- graph ----------
  await check("the overview shows every paper; selecting one opens its neighbourhood and evidence", async () => {
    const page = await newPage();
    await go(page, "graph");
    assert.equal(await page.locator(".om-dot").count(), catalogue.papers.length);
    await page.locator('.om-dot[data-paper="lmc"]').click();
    await page.waitForURL(/p=lmc/);
    const neighbours = new Set(["lmc", ...catalogue.relations.filter((r) => r.source === "lmc").map((r) => r.target), ...catalogue.relations.filter((r) => r.target === "lmc").map((r) => r.source)]);
    await page.waitForFunction((n) => document.querySelectorAll(".diagram .node").length === n, neighbours.size);
    const drawn = await page.locator(".diagram .node").evaluateAll((els) => els.map((e) => e.dataset.paper).sort());
    assert.deepEqual(drawn, [...neighbours].sort());
    const r = catalogue.relations.find((x) => x.source === "permutation-invariance" && x.target === "lmc");
    await page.locator(".edge-label", { hasText: new RegExp(`^C${catalogue.relations.indexOf(r) + 1}$`) }).click();
    await page.waitForURL(/r=permutation-invariance~lmc/);
    const card = await page.locator("#evidence-pane .selected-relation").innerText();
    assert(card.includes(r.locator) && card.includes("Locator checked against the PDF"));
    await page.goBack();
    await page.waitForURL((u) => !u.searchParams.has("r") && u.searchParams.get("p") === "lmc");
    await page.context().close();
  });

  await check("focused graphs never draw a paper on top of another", async () => {
    const page = await newPage();
    for (const id of ["lth", "rethinking-generalization", "grokking"]) {
      await go(page, "graph?p=" + id);
      const boxes = await page.locator(".diagram .node").evaluateAll((els) => els.map((e) => ({ id: e.dataset.paper, ...e.getBoundingClientRect().toJSON() })));
      for (let i = 0; i < boxes.length; i++)
        for (const o of boxes.slice(i + 1))
          assert(boxes[i].right <= o.left || o.right <= boxes[i].left || boxes[i].bottom <= o.top || o.bottom <= boxes[i].top, `${id}: ${boxes[i].id} overlaps ${o.id}`);
      const spill = await page.locator(".diagram .node").evaluateAll((els) => els.filter((e) => e.scrollHeight > e.clientHeight + 1).length);
      assert.equal(spill, 0);
      // Every citation number must be clickable: no label may sit on another.
      const labels = await page.locator(".edge-label").evaluateAll((els) => els.map((e) => ({ t: e.textContent, ...e.getBoundingClientRect().toJSON() })));
      for (let i = 0; i < labels.length; i++)
        for (const o of labels.slice(i + 1))
          assert(labels[i].right <= o.left + 1 || o.right <= labels[i].left + 1 || labels[i].bottom <= o.top + 1 || o.bottom <= labels[i].top + 1, `${id}: label ${labels[i].t} overlaps ${o.t}`);
    }
    await page.context().close();
  });

  await check("the concept layer lists each paper by relationship and shows its quoted evidence", async () => {
    const page = await newPage();
    await go(page, "graph?mode=concepts&c=sparse-subnetworks");
    const expected = catalogue.links.filter((l) => l.concept === "sparse-subnetworks");
    assert.equal(await page.locator(".cf-papers .cf-item").count(), expected.length);
    await page.locator('.cf-papers .cf-item', { hasText: paper("lth").shortTitle }).click();
    await page.waitForURL(/l=lth~sparse-subnetworks~formalizes/);
    const link = expected.find((l) => l.paper === "lth");
    // The pane re-renders after the address changes; wait for it (slower CI runners).
    await page.waitForFunction((q) => document.getElementById("evidence-pane")?.innerText.includes(q), link.quote.slice(0, 50), { timeout: 10000 }).catch(() => {});
    const card = await page.locator("#evidence-pane").innerText();
    assert(card.includes(link.quote.slice(0, 50)), "verbatim quote shown");
    assert.match(card, /Quote matched to source text during catalogue assembly/);
    assert.match(await page.locator(".cf-note").innerText(), /not an asserted relationship/);
    await page.context().close();
  });

  await check("combined mode draws concepts with a separate, dashed grammar", async () => {
    const page = await newPage();
    await go(page, "graph?mode=combined&p=lth");
    const concepts = [...new Set(linksOf("lth").map((l) => conceptOf(l.concept).title))].sort();
    assert.deepEqual((await page.locator(".lane-concept").allInnerTexts()).sort(), concepts);
    const dash = await page.locator(".concept-edge").first().evaluate((e) => getComputedStyle(e).strokeDasharray);
    const solid = await page.locator(".edge").first().evaluate((e) => getComputedStyle(e).strokeDasharray);
    assert.notEqual(dash, "none");
    assert.equal(solid, "none");
    await page.context().close();
  });

  // ---------- hub and notes ----------
  await check("hub questions lead into the matching graph neighbourhood", async () => {
    const page = await newPage();
    await go(page, "hub");
    assert.equal(await page.locator(".hub-question").count(), catalogue.questions.length);
    for (const question of catalogue.questions) {
      const section = page.locator("#" + question.id);
      assert.equal(await section.getByRole("heading", { level: 2 }).innerText(), question.title);
      assert.equal(await section.locator(".hub-concepts a").count(), question.concepts.length);
      assert.equal(await section.locator(".hub-papers a").count(), question.papers.length);
      assert((await section.locator(".motif").count()) <= 1);
      const related = personal.filter(n=>n.target && (n.target.type==="paper"?question.papers:question.concepts).includes(n.target.id));
      if (related.length) assert.equal(await section.locator('.hub-readings a[href*="/notes/"]').count(),related.length);
      else assert.match(await section.locator(".hub-reading-empty").innerText(), /No approved readings/);
    }
    const q = catalogue.questions[1];
    await page.locator("#" + q.id).getByRole("link", { name: /Open in the concept graph/ }).click();
    await page.waitForURL(new RegExp(`mode=concepts&c=${q.concepts[0]}`));
    assert.match(await page.locator(".cf-focus strong").innerText(), new RegExp(conceptOf(q.concepts[0]).title));
    await page.context().close();
  });

  await check("public notes say that no reading has been published and import nothing private", async () => {
    const page = await newPage();
    await go(page, "notes");
    assert.equal(await page.locator("h1").innerText(), "Personal Notes");
    if (!personal.length) assert.match(await page.locator(".notes-none").innerText(), /No reading has been published yet\./);
    else assert.equal(await page.locator(".notes-none").count(),0);
    assert.deepEqual(await page.locator('main a[href*="/notes/"]').evaluateAll(links=>links.map(a=>a.pathname.split("/").pop()).sort()),personal.map(n=>n.slug).sort());
    assert.equal(await page.locator('a[href*="?r="], .note-card').count(), 0);
    assert.equal(await page.locator("[class*=preview], .is-pending").count(), 0, "no private-preview material in the public build");
    await page.context().close();
  });

  // ---------- mobile ----------
  await check("390px: paper → citation → evidence without a diagram or panning", async () => {
    const page = await newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await go(page, "graph");
    assert.equal(await page.locator(".overview-map").isVisible(), false);
    await page.locator(".index-row", { hasText: paper("lmc").shortTitle }).tap();
    await page.waitForURL(/p=lmc/);
    assert.equal(await page.locator(".diagram").isVisible(), false, "the diagram is replaced, not shrunk");
    const row = page.locator("#lineage-citedBy").locator("xpath=ancestor::section[1]").locator(".citation-row").first();
    await row.locator("summary").tap();
    const parts = await row.locator(".relation-body a, .relation-body dd").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
    for (const b of parts) assert(b.left >= 0 && b.right <= 390, `evidence within 390px (${b.left}–${b.right})`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.context().close();
  });

  // ---------- theme, motion, accessibility smoke ----------
  await check("theme choice persists and both palettes keep text contrast", async () => {
    const page = await newPage({ colorScheme: "light" });
    await go(page, "");
    await page.getByRole("button", { name: "Dark theme" }).click();
    await page.reload();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
    for (const theme of ["light", "dark"]) {
      const ratios = await page.evaluate((theme) => {
        document.documentElement.dataset.theme = theme;
        const css = getComputedStyle(document.documentElement);
        const rgb = (v) => {
          const n = parseInt(css.getPropertyValue(v).trim().slice(1), 16);
          return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
        };
        const lum = (v) => {
          const [r, g, b] = rgb(v);
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
        return Object.fromEntries(["--ink", "--ink-2", "--muted", "--accent", "--teal", "--generalization", "--geometry", "--representation", "--dynamics", "--compression"].map((v) => [v, ratio(v, "--paper")]));
      }, theme);
      for (const [v, r] of Object.entries(ratios)) assert(r >= 4.5, `${theme} ${v} contrast ${r.toFixed(2)}`);
    }
    await page.context().close();
  });

  await check("reduced motion removes transitions; every control has a name; one h1 per page", async () => {
    const page = await newPage({ reducedMotion: "reduce" });
    for (const route of ["", "graph", "graph?p=lth", "graph?mode=concepts&c=grokking", "papers", "papers/lmc", "hub", "notes"]) {
      await go(page, route);
      assert.equal(await page.locator("h1").count(), 1, route);
      const unnamed = await page.locator("a, button, input, select").evaluateAll((els) =>
        els.filter((e) => e.offsetParent && !(e.getAttribute("aria-label") || e.textContent.trim() || e.labels?.length)).map((e) => e.outerHTML.slice(0, 80)),
      );
      assert.deepEqual(unnamed, [], route);
    }
    await go(page, "graph?p=lth");
    assert.equal(await page.locator(".edge").first().evaluate((e) => getComputedStyle(e).transitionDuration), "0s");
    await page.context().close();
  });

  // ---------- screenshots ----------
  await check("public screenshot matrix renders without horizontal overflow", async () => {
    for (const width of [1440, 1024, 768, 390])
      for (const theme of ["light", "dark"]) {
        const page = await newPage({ viewport: { width, height: width === 390 ? 844 : 1000 }, colorScheme: theme });
        await page.addInitScript((t) => localStorage.setItem("atlas-theme", t), theme);
        for (const [route, name] of [
          ["", "home"],
          ["graph", "graph-overview"],
          ["graph?p=lmc&r=permutation-invariance~lmc", "graph-paper-citation"],
          ["graph?mode=concepts&c=sparse-subnetworks&l=lth~sparse-subnetworks~formalizes", "graph-concept-relationship"],
          ["graph?mode=combined&p=lth", "graph-combined"],
          ["papers", "papers"],
          ["papers?lens=dynamics&concept=grokking", "papers-filtered"],
          ["papers/lmc", "paper"],
          ["papers/superposition-double-descent", "paper-long-title"],
          ["hub", "hub"],
          ["notes", "notes"],
        ]) {
          await go(page, route);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} overflows at ${width}`);
          // Chromium cannot capture arbitrarily tall pages; cap long pages.
          const tall = await page.evaluate(() => document.documentElement.scrollHeight);
          await page.screenshot({ path: path.join(output, `${name}-${width}-${theme}.png`), fullPage: true, ...(tall >= 9000 ? { clip: { x: 0, y: 0, width, height: 9000 } } : {}) });
        }
        await page.context().close();
      }
  });

  // ---------- local workspace (synthetic vault) ----------
  const ws = async (options = {}) => {
    const page = await newPage(options);
    await page.goto(address);
    await page.locator("h1").first().waitFor();
    return page;
  };
  const noteId = async (title) => (await (await fetch(address + "/api/notes?q=" + encodeURIComponent(title))).json()).find((n) => n.title === title).id;

  await check("workspace search and marker filters return the right notes", async () => {
    const page = await ws();
    await page.waitForFunction((title) => document.title === title, `Local workspace · ${siteName}`);
    assert.equal((await page.locator(".ws-bar .brand").textContent()).trim(), `${siteName} Local workspace`);
    await page.getByLabel("Search the vault").fill("pythagorean");
    await page.waitForFunction(() => document.querySelectorAll(".ws-results li").length === 1);
    assert.equal(await page.locator(".ws-results .r-title").innerText(), "Norms");
    assert.match(await page.locator(".r-snippet").innerText(), /Pythagorean/);
    await page.getByLabel("Search the vault").fill("");
    await page.getByRole("group", { name: "Research marker" }).getByRole("button", { name: /Hypothesis/ }).click();
    await page.waitForFunction(() => document.querySelectorAll(".ws-results li").length === 1);
    assert.equal(await page.locator(".ws-results .r-title").innerText(), "Gradient descent");
    await page.context().close();
  });

  await check("the neighbourhood graph types each link by its context and navigates", async () => {
    const page = await ws();
    await page.goto(address + "/?note=" + (await noteId("Gradient descent")));
    await page.locator(".nb-focus").waitFor();
    const column = async (sel) => page.locator(`${sel} .nb-item`).evaluateAll((els) => els.map((e) => e.querySelector(".nb-title").textContent + ":" + e.dataset.kinds));
    assert.deepEqual((await column(".nb-out")).sort(), ["Lottery tickets:C", "Mode connectivity:H", "Private or unavailable:missing"]);
    // An unresolved link never shows its target name (it may be a private title).
    assert.equal(await page.getByText("Missing note").count(), 0);
    assert.deepEqual((await column(".nb-in")).sort(), ["Start here:link"]);
    assert.deepEqual((await column(".nb-both")).map((s) => s.split(":")[0]).sort(), ["Convexity", "Norms", "Overparameterization"]);
    await page.waitForFunction(() => document.querySelectorAll(".nb-line").length === document.querySelectorAll("[data-edge]").length);
    await page.getByRole("group", { name: "Link kinds" }).getByRole("button", { name: /Hypothesis/ }).click();
    await page.waitForFunction(() => document.querySelectorAll(".nb-out .nb-item:not(.is-missing)").length === 1);
    assert.equal(await page.locator(".nb-out .nb-item:not(.is-missing) .nb-title").innerText(), "Mode connectivity");
    await page.locator(".nb-item", { hasText: "Mode connectivity" }).click();
    await page.waitForFunction(() => document.querySelector(".ws-note h1")?.textContent === "Mode connectivity");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector(".ws-note h1")?.textContent === "Gradient descent");
    await page.context().close();
  });

  await check("mathematics renders with its meaning, its radicals drawn, and author markup neutralised", async () => {
    const page = await ws();
    await page.goto(address + "/?note=" + (await noteId("Norms")));
    await page.locator(".prose .katex").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const math = await page.evaluate(() =>
      [...document.querySelectorAll(".prose .katex")].map((k) => ({
        tex: k.querySelector("annotation")?.textContent,
        mathml: !!k.querySelector("math semantics"),
        visible: k.querySelector(".katex-html").getBoundingClientRect().width > 0,
      })),
    );
    const expected = ["x \\in \\mathbb{R}^n", "\\lVert x \\rVert_2 = \\sqrt{\\sum_{i=1}^{n} x_i^2}.", "(3,4)", "5"];
    assert.deepEqual(math.slice(0, 4).map((m) => m.tex), expected);
    assert(math.every((m) => m.mathml && m.visible), "every formula keeps MathML and is drawn");
    const radicals = await page.evaluate(() =>
      [...document.querySelectorAll(".prose .sqrt svg")].map((svg) => {
        const p = svg.querySelector("path");
        const box = p?.getBBox();
        return { viewBox: svg.getAttribute("viewBox"), width: svg.getBoundingClientRect().width, path: box ? box.width * box.height : 0 };
      }),
    );
    assert.equal(radicals.length, 2, "two radicals: √(Σ…) and ∛27");
    for (const r of radicals) assert(r.viewBox && r.width > 0 && r.path > 0, "radical geometry " + JSON.stringify(r));
    assert.equal(await page.locator(".prose mroot").count(), 1, "cube root keeps its index in MathML");
    assert.equal(await page.locator(".prose mtable").count() >= 2, true, "matrix and aligned environment");
    assert.equal(await page.locator(".prose script").count(), 0);
    assert.equal(await page.locator(".prose svg").evaluateAll((els) => els.filter((e) => !e.closest(".katex")).length), 0, "author SVG is text");
    assert.equal(await page.locator('.prose a[href^="javascript:"]').count(), 0);
    assert.equal(await page.evaluate(() => window.privateTestFailure), undefined);
    assert.equal(await page.locator(".prose #example-2").count(), 1, "duplicate headings get distinct anchors");
    assert.match(await page.locator(".prose .footnotes").innerText(), /Pythagorean/);
    const shot = await page.locator(".prose .math-display").first().screenshot({ path: path.join(output, "math-display.png") });
    assert(shot.length > 1000);
    await page.context().close();
  });

  await check("workspace screenshots (synthetic vault) render without overflow", async () => {
    for (const width of [1440, 390])
      for (const theme of ["light", "dark"]) {
        const page = await ws({ viewport: { width, height: 1000 }, colorScheme: theme });
        await page.addInitScript((t) => localStorage.setItem("atlas-theme", t), theme);
        for (const [q, name] of [
          ["", "workspace-map"],
          ["?note=" + (await noteId("Gradient descent")), "workspace-graph"],
          ["?note=" + (await noteId("Norms")), "workspace-math"],
        ]) {
          await page.goto(address + "/" + q);
          await page.locator("h1").first().waitFor();
          await page.waitForTimeout(150);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} overflows at ${width}`);
          await page.screenshot({ path: path.join(output, `${name}-${width}-${theme}.png`), fullPage: true });
        }
        await page.context().close();
      }
  });

  await check("the workspace refuses cross-origin use and nothing leaves loopback", async () => {
    assert.equal((await fetch(address + "/api/notes", { headers: { Origin: "https://example.invalid" } })).status, 403);
    assert.equal((await fetch(address + "/api/note/unknown")).status, 404);
    // The only other origin is the registered read-only media Worker (publication/media.yml).
    const media = (await readFile("publication/media.yml", "utf8")).match(/^origin:\s*"?([^"\s]+)"?/m)?.[1];
    const outside = requests.filter((u) => !u.startsWith(origin + "/") && !u.startsWith(address + "/") && !u.startsWith("data:") && !(media && u.startsWith(media + "/videos/")));
    assert.deepEqual(outside, []);
    assert.deepEqual(errors, []);
  });
} finally {
  await browser?.close();
  if (local && local.exitCode === null) {
    local.kill();
    await once(local, "exit");
  }
  await new Promise((resolve) => server.close(resolve));
  await rm(vault, { recursive: true, force: true });
}

for (const [mark, name, detail] of results) console.log(`${mark} ${name}${detail ? "\n    " + detail : ""}`);
const failed = results.filter((r) => r[0] === "✗").length;
console.log(`\n${results.length - failed} passed, ${failed} failed. Screenshots: ${output}`);
process.exitCode = failed ? 1 : 0;
