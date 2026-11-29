// Browser verification of the paper reader.
//
//   node scripts/site.mjs --fixtures && npm run build && node tests/reader.visual.mjs
//
// Most checks run against dist-fixtures/ (synthetic readings). The privacy
// checks run against dist/ (the public build, with the committed note list).
// Screenshots go to ATLAS_SCREENSHOTS when set.
import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { fixtureNotes, matched, standalone } from "./fixtures/content-vault.mjs";
import { content } from "../scripts/content.mjs";
import { chromium } from "playwright-core";
import { prefix, serveDist } from "../scripts/serve-dist.mjs";

const catalogue = JSON.parse(await readFile("publication/catalogue.json", "utf8"));
const shots = process.env.ATLAS_SCREENSHOTS;
if (shots) await mkdir(shots, { recursive: true });
const fx = await serveDist("dist-fixtures");
const pub = await serveDist("dist");

const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push(["✓", name]);
  } catch (error) {
    results.push(["✗", name, error.message.split("\n").slice(0, 8).join("\n    ")]);
  }
}

const browser = await chromium.launch({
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
const origins = { fx: fx.origin, pub: pub.origin };
const go = async (page, route, which = "fx") => {
  await page.goto(origins[which] + prefix + route);
  await page.locator("h1").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
};
const mathDone = (page) => page.waitForFunction(() => document.querySelector(".prose-body") && !document.querySelector(".math-pending"), null, { timeout: 30000 });
const shot = async (page, name) => {
  if (shots) await page.screenshot({ path: path.join(shots, name) });
};
const headingTop = (page, text) =>
  page.evaluate((text) => {
    const h = [...document.querySelectorAll(".prose-body h2, .prose-body h3")].find((e) => e.textContent.replace(/^§/, "").trim() === text);
    return h ? h.getBoundingClientRect().top : null;
  }, text);
const scrollToHeading = async (page, text) => {
  await page.evaluate((text) => {
    const h = [...document.querySelectorAll(".prose-body h2, .prose-body h3")].find((e) => e.textContent.replace(/^§/, "").trim() === text);
    scrollTo(0, scrollY + h.getBoundingClientRect().top - 100);
  }, text);
  await page.waitForTimeout(300);
};
const paperOf = (id) => catalogue.papers.find((p) => p.id === id);
const paths = (page) => new URL(page.url()).pathname.slice(prefix.length - 1) + new URL(page.url()).search;

// ---------------------------------------------------------------------------
/** Poll until `read()` deep-equals `expected` (up to 10 s); the caller still asserts. */
async function settle(read, expected) {
  const want = JSON.stringify(expected);
  for (let t = 0; t < 100; t++) {
    if (JSON.stringify(await read()) === want) return;
    await new Promise((r) => setTimeout(r, 100));
  }
}

await check("personal note routes render the approved slots, body and backlinks in order", async () => {
  const page = await newPage();
  try {
    await go(page, "notes");
    await page.getByRole("link", {name:"Lattice walk", exact:true}).click();
    await mathDone(page);
    // Layout: title, body, then the drawing canvas (the connections wheel is not a slot).
    assert.deepEqual(await page.locator("main h1, main figure:not(.note-wheel), main video, main .reading-prose").evaluateAll(els => els.map(e => e.matches(".reading-prose") ? "body" : e.localName)), ["h1","body","figure"]);
    // The drawing loads into the pan/zoom canvas as inline SVG.
    await page.locator(".drawing-viewer .dv-stage svg").first().waitFor();
    assert((await page.locator(".drawing-viewer .dv-stage svg").first().boundingBox()).width > 0);
    assert(await page.locator(".reading-prose .katex").count());
    await page.locator(".reading-prose").getByRole("link", {name:"Training trajectory"}).click();
    await page.getByRole("heading", {name:"Training trajectory",exact:true}).waitFor();
    assert.equal(await page.locator("main figure:not(.note-wheel), main video").count(), 0);
    await go(page, "papers/gptq");
    await page.getByRole("heading", {name:"Personal Notes",exact:true}).waitFor();
    assert.equal(await page.getByRole("heading", {name:"No notes yet"}).count(), 0);
    await go(page, "papers/grokking");
    await page.getByRole("heading", {name:"No notes yet"}).waitFor();
  } finally { await page.context().close(); }
});

await check("delisting and rebuilding withdraws the route, full-text hit, backlink and sitemap URL", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "reader-removal-"));
  const page = await newPage();
  let server;
  try {
    const release = JSON.parse(await readFile("publication/release.json"));
    for (const file of ["publication/release.json", ...Object.keys(release.inputs), ...Object.keys(release.repository), ...Object.keys(release.assets).map(n=>"publication/assets/"+n)]) {
      const dest = path.join(root,file);
      await mkdir(path.dirname(dest),{recursive:true});
      await copyFile(file,dest);
    }
    await symlink(path.resolve("node_modules"),path.join(root,"node_modules"));
    const scope = await fixtureNotes(root,catalogue);
    const dir = path.join(root,"publication");
    const load = async () => JSON.parse(await readFile(path.join(dir,"notes.json"))).notes;
    const before = await load();
    const removed = before.find(n=>n.path===standalone);
    const kept = before.find(n=>n.path===matched);
    await go(page,"notes/"+removed.slug);
    await page.keyboard.press("/");
    await page.getByRole("combobox").fill("tesseralstep");
    await page.getByRole("option",{name:/Lattice walk/}).waitFor();
    assert((await readFile("dist-fixtures/sitemap.xml","utf8")).includes(prefix+"notes/"+removed.slug+"<"));
    await writeFile(path.join(dir,"notes.txt"),matched+"\n");
    await content(root,scope,"sync");
    await promisify(execFile)(process.execPath, ["scripts/site.mjs"], {cwd:root});
    const dist = path.join(root,"dist");
    assert(!(await readFile(path.join(dist,"sitemap.xml"),"utf8")).includes(removed.slug));
    server = await serveDist(dist);
    await page.goto(server.origin+prefix+"notes/"+removed.slug);
    await page.getByRole("heading",{name:"Page not found"}).waitFor();
    await page.keyboard.press("/");
    await page.getByRole("combobox").fill("tesseralstep");
    await page.getByText("Nothing matches every term.").waitFor();
    assert.equal(await page.getByRole("option").count(),0);
    await page.goto(server.origin+prefix+"notes/"+kept.slug);
    await page.getByText(/Private or unavailable/).waitFor();
    assert.equal(await page.locator('a[href$="'+removed.slug+'"]').count(),0);
    await page.goto(server.origin+prefix+"graph?note="+removed.slug);
    await page.getByRole("heading",{name:"Literature, citations and concepts"}).waitFor();
    assert.equal(await page.getByRole("region",{name:"Note connections"}).count(),0);
  } finally {
    await page.context().close();
    if (server) await new Promise(resolve=>server.server.close(resolve));
    await rm(root,{recursive:true,force:true});
  }
});

await check("concept readings have provenance, tabs, an outline and responsive context", async () => {
  const page = await newPage();
  await go(page, "concepts/capacity");
  await mathDone(page);
  const concept = catalogue.concepts.find((c) => c.id === "capacity");
  assert.equal(await page.locator("h1").innerText(), concept.title);
  assert.equal(await page.locator(".reading-head .kind-chip").textContent(), "Author’s notes");
  assert(await page.locator(".outline-rail").getByRole("link", { name: "Open questions" }).isVisible());
  await page.getByText("About this text", { exact: true }).click();
  assert.match(await page.locator(".provenance-box").innerText(), /Fixture Author/);
  const link = catalogue.links.find((l) => l.concept === concept.id);
  const row = page.locator(".rail-row").filter({ hasText: link.quote }).first();
  await row.locator("summary").click();
  assert.equal(await row.locator("q").textContent(), link.quote);
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "concept overflows at " + width);
  }
  await page.getByRole("tab", { name: /AI overview/i }).click();
  await page.waitForURL((u) => u.search === "?r=capacity-overview");
  await page.locator(".reading-head .kind-chip", { hasText: "AI overview" }).waitFor({ timeout: 10000 }).catch(() => {});
  assert.equal(await page.locator(".reading-head .kind-chip").textContent(), "AI overview");
  await page.context().close();
});

await check("Notes collections use approved targets and recover from zero matches", async () => {
  const page = await newPage();
  await go(page, "notes");
  const ids = () => page.locator(".note-card-link").evaluateAll((links) => links.map((link) => new URL(link.href).searchParams.get("r")).sort());
  const conceptIds = ["capacity-notes", "capacity-overview"];
  const paperIds = ["lmc-notes", "lmc-notes-2", "lth-notes", "lth-overview", "ntk-curated", "rethinking-generalization-overview"];
  const collections = page.getByRole("group", { name: "Reading collections" });
  for (const [name, expected] of [["Mathematics", conceptIds], ["Machine learning", paperIds], ["Concept readings", conceptIds], ["Paper readings", paperIds]]) {
    await collections.getByRole("button", { name: new RegExp("^" + name) }).click();
    await settle(ids, expected);
    assert.deepEqual(await ids(), expected);
  }
  await page.getByRole("button", { name: "Compact", exact: true }).click();
  await page.locator(".note-list.is-compact").waitFor({ timeout: 10000 }).catch(() => {});
  assert(await page.locator(".note-list.is-compact").isVisible());
  await page.getByRole("searchbox").fill("zzzz-no-reading");
  await page.getByRole("heading", { name: "No readings match these filters" }).waitFor();
  assert.equal(await page.locator(".notes-none").count(), 0);
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await settle(ids, [...conceptIds, ...paperIds].sort());
  assert.deepEqual(await ids(), [...conceptIds, ...paperIds].sort());
  await page.locator(".note-list.is-compact").waitFor({ timeout: 10000 }).catch(() => {});
  assert(await page.locator(".note-list.is-compact").isVisible());
  await page.getByRole("button", { name: "Comfortable", exact: true }).click();
  await page.locator(".note-list.is-compact").waitFor({ state: "detached", timeout: 10000 }).catch(() => {});
  assert.equal(await page.locator(".note-list.is-compact").count(), 0);
  await page.context().close();
});

await check("Hub links approved paper and concept readings to their catalogue pages", async () => {
  const page = await newPage();
  await go(page, "hub");
  const links = page.locator("#excess-capacity .hub-readings a");
  for (const href of ["concepts/capacity?r=capacity-notes", "papers/ntk?r=ntk-curated"]) {
    assert.equal(await links.evaluateAll((items, href) => items.filter((item) => item.href.endsWith(href)).length, href), 1);
  }
  await page.context().close();
});

await check("a stalled reading shows a skeleton and a failed load offers the source", async () => {
  const page = await newPage();
  let release;
  const stalled = new Promise((resolve) => { release = resolve; });
  await page.route(/\/lth-notes-[^/]+\.js$/, async (route) => {
    await stalled;
    await route.abort();
  });
  try {
    await page.goto(fx.origin + prefix + "papers/lth?r=lth-notes", { waitUntil: "domcontentloaded" });
    const loading = page.locator(".reading-loading");
    await loading.locator(".reading-skeleton").waitFor();
    assert.equal(await loading.getByRole("link", { name: "Read the original" }).getAttribute("href"), paperOf("lth").url);
    release();
    const unavailable = page.getByRole("region", { name: "Reading source unavailable" });
    await unavailable.waitFor();
    assert(await unavailable.getByRole("button", { name: "Reload page" }).isVisible());
    assert.equal(await unavailable.getByRole("link", { name: "Read the original" }).getAttribute("href"), paperOf("lth").url);
  } finally {
    release();
    await page.context().close();
  }
});

await check("concept without a reading shows the unavailable notice", async () => {
  const page = await newPage();
  await go(page, "concepts/interpolation");
  assert.equal(await page.locator(".reading-none .notice").innerText(), "No published reading is available for this item.");
  assert.doesNotMatch(await page.locator("main").innerText(), /Personal/);
  await page.context().close();
});

await check("graph to concept page and Back restores the selected concept", async () => {
  const page = await newPage();
  await go(page, "graph?mode=concepts&c=capacity");
  const url = page.url();
  await page.locator(".cf-focus a").click();
  await page.waitForURL((u) => u.pathname === prefix + "concepts/capacity");
  await page.goBack();
  await page.waitForURL(url);
  assert.equal(await page.locator(".cf-focus strong").innerText(), catalogue.concepts.find((c) => c.id === "capacity").title);
  await page.context().close();
});

await check("1. long author note: head, outline and scrolling to a section", async () => {
  const page = await newPage();
  await go(page, "papers/lth?r=lth-notes");
  const head = page.locator(".reading-head");
  assert.equal((await head.locator(".kind-chip").textContent()).trim(), "Author’s notes");
  assert.match(await head.locator(".notice").innerText(), /Personal research notes/);
  assert.match(await head.innerText(), /4,0\d\d words/);
  await mathDone(page);
  const outline = page.locator("aside.outline-rail").getByRole("navigation", { name: "On this page" });
  assert(await outline.isVisible(), "outline visible at 1440px");
  const items = await outline.locator(".outline-headings a").allInnerTexts();
  for (const t of ["1. Setting and notation", "1.1 Step 1", "5. Stability under noise", "8. Open questions"]) assert(items.includes(t), "outline lists " + t);
  await outline.getByRole("link", { name: "5. Stability under noise", exact: true }).click();
  await page.waitForFunction(() => /^#5/.test(location.hash));
  await page.waitForFunction(
    () => {
      const h = [...document.querySelectorAll(".prose-body h2")].find((e) => e.textContent.replace(/^§/, "").trim() === "5. Stability under noise");
      return Math.abs(h.getBoundingClientRect().top) < 120;
    },
    null,
    { timeout: 5000 },
  );
  const top = await headingTop(page, "5. Stability under noise");
  assert(Math.abs(top) < 120, "heading near the top, got " + top);
  assert(new URL(page.url()).hash.length > 1, "hash updated");
  await page.waitForFunction(() => document.querySelector('.outline-rail [aria-current="location"]')?.textContent.trim() === "5. Stability under noise");
  assert.equal((await outline.locator('[aria-current="location"]').count()), 1, "exactly one current item");
  await shot(page, "reader-long-1440.png");
  await page.context().close();
});

await check("2. mathematics, tables, callouts, footnotes and the missing figure", async () => {
  const page = await newPage();
  await go(page, "papers/lth?r=lth-notes");
  await mathDone(page);
  assert.equal(await page.locator(".math-pending").count(), 0);
  assert((await page.locator(".katex").count()) >= 100, "at least 100 formulas");
  const displays = await page.locator(".prose-body .math-display").count();
  assert(displays >= 10, "display formulas present: " + displays);
  assert.equal(await page.locator(".prose-body .math-display:not(:has(.katex-display))").count(), 0, "every display formula is typeset as display");
  assert(await page.locator(".katex-mathml math annotation[encoding='application/x-tex']").count() > 0, "MathML with TeX annotation");
  const radical = await page.evaluate(() => {
    const k = [...document.querySelectorAll(".katex")].find((e) => /\\sqrt\[3\]\{d\}/.test(e.querySelector("annotation")?.textContent ?? ""));
    if (!k) return "no cube-root formula";
    const paths = [...k.querySelectorAll(".hide-tail svg path, svg path")];
    const widths = paths.map((p) => p.getBBox().width);
    return widths.some((w) => w > 0) ? "ok" : "radical svg path has zero width (" + widths + ")";
  });
  assert.equal(radical, "ok");
  assert((await page.locator(".prose-body .table-wrap table").count()) > 0, "tables wrapped");
  assert.equal(await page.locator(".prose-body table:not(.table-wrap table)").count(), 0, "no bare table");
  assert((await page.locator(".prose-body .callout").count()) > 0, "callouts");
  assert((await page.locator(".prose-body .footnotes, .prose-body section[data-footnotes]").count()) > 0, "footnotes section");
  const fig = page.locator(".figure-missing").first();
  assert.match(await fig.textContent(), /Figure not included in this edition/);
  assert.equal(await fig.getByRole("link", { name: "See related sources" }).getAttribute("href"), "#context");
  assert.equal(await page.locator(".prose-body img").count(), 0, "no <img> in the reading");
  await page.context().close();
});

await check("3. internal link to another reading, with Back/Forward restoring position", async () => {
  const page = await newPage();
  await go(page, "papers/lth?r=lth-notes");
  await mathDone(page);
  await scrollToHeading(page, "6. Linear interpolation");
  const before = await headingTop(page, "6. Linear interpolation");
  // Click the companion link the reader can see: the first one below the heading.
  const index = await page.evaluate(() => {
    const links = [...document.querySelectorAll(".reading-prose a")].filter((a) => a.textContent === "the companion note");
    return links.findIndex((a) => a.getBoundingClientRect().top > 0);
  });
  assert(index > 0, "a companion link is on screen in section 6");
  // History updates before React commits the new paper, even on Back/Forward.
  const waitForPaper = async (id) => {
    await page.waitForURL((u) => u.pathname === prefix + "papers/" + id && u.search === "?r=" + id + "-notes");
    await page.locator(".paper-id").getByRole("heading", { level: 1, name: paperOf(id).title, exact: true }).waitFor();
  };
  await page.locator(".reading-prose a", { hasText: "the companion note" }).nth(index).click();
  await waitForPaper("lmc");
  assert.equal((await page.locator(".paper-id h1").innerText()).trim(), paperOf("lmc").title);
  const restored = async (label) => {
    await waitForPaper("lth");
    await mathDone(page);
    await page.locator(".prose-body h2").first().waitFor();
    await page.waitForTimeout(600);
    const t = await headingTop(page, "6. Linear interpolation");
    assert(t !== null && Math.abs(t - before) <= 150, `${label}: heading top ${t} vs recorded ${before}`);
  };
  await page.goBack();
  await restored("after Back");
  await page.goForward();
  await waitForPaper("lmc");
  await page.goBack();
  await restored("after Forward and Back");
  await page.context().close();
});

await check("4. same-note block reference scrolls to its anchor", async () => {
  const page = await newPage();
  await go(page, "papers/lth?r=lth-notes");
  await mathDone(page);
  const href = await page.locator('.prose-body a[href^="#block-"]').first().getAttribute("href");
  assert(href, "a block link exists");
  const id = decodeURIComponent(href.slice(1));
  assert(await page.locator(`[id="${id}"]`).count() === 1, "anchor exists once: " + id);
  await page.locator('.prose-body a[href^="#block-"]').first().scrollIntoViewIfNeeded();
  await page.locator('.prose-body a[href^="#block-"]').first().click();
  await page.waitForFunction((id) => location.hash === "#" + id, id);
  await page.waitForFunction((id) => Math.abs(document.getElementById(id).getBoundingClientRect().top) < 200, id, { timeout: 5000 });
  await page.context().close();
});

await check("5. several readings of one paper are tabs with their own address", async () => {
  const page = await newPage();
  await go(page, "papers/lmc");
  const tabs = page.getByRole("tablist", { name: "Readings of this paper" }).getByRole("tab");
  assert.equal(await tabs.count(), 2);
  assert.equal(await tabs.nth(0).getAttribute("aria-selected"), "true");
  assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "false");
  const title0 = await page.locator(".reading-title").innerText();
  await tabs.nth(1).click();
  await page.waitForURL((u) => u.search === "?r=lmc-notes-2");
  await page.waitForFunction(() => document.querySelectorAll('[role=tab][aria-selected="true"]').length === 1 && document.querySelector('[role=tab]:nth-child(2)').getAttribute("aria-selected") === "true");
  assert.notEqual(await page.locator(".reading-title").innerText(), title0);
  assert.match(await page.locator(".reading-title").innerText(), /Synthetic second note/);
  await page.goBack();
  await page.waitForFunction(() => !location.search.includes("lmc-notes-2"));
  await page.waitForFunction(() => document.querySelector("[role=tab]").getAttribute("aria-selected") === "true");
  assert.equal(await page.locator(".reading-title").innerText(), title0);
  await page.context().close();
});

await check("6. AI overview states what it is and what was read", async () => {
  const page = await newPage();
  await go(page, "papers/rethinking-generalization");
  await page.locator(".reading-head").waitFor();
  assert.equal((await page.locator(".reading-head .kind-chip").textContent()).trim(), "AI overview");
  assert.equal((await page.locator(".reading-head .notice").textContent()).trim(), "AI-generated overview from cited sources. Not independently verified by the author.");
  await page.locator("details.provenance-box summary", { hasText: "About this text" }).click();
  const box = page.locator("details.provenance-box");
  const text = await box.innerText();
  assert.match(text, /Abstract only/);
  assert.match(text, /Not independently reviewed/);
  assert.equal(await box.locator("dt", { hasText: "Generation" }).count(), 1);
  assert.equal(await box.locator('a[href="https://arxiv.org/abs/1611.03530"]').count(), 1);
  assert.equal(await page.locator("aside.outline-rail").isVisible(), false, "no outline for a short reading");
  await page.context().close();
});

await check("7. curated reading names the human revision", async () => {
  const page = await newPage();
  await go(page, "papers/ntk");
  assert.equal((await page.locator(".reading-head .kind-chip").textContent()).trim(), "Author-curated · AI-assisted");
  await page.locator("details.provenance-box summary").click();
  assert.equal(await page.locator("details.provenance-box dt", { hasText: "Human revision" }).count(), 1);
  assert.match(await page.locator("details.provenance-box").innerText(), /rewrote every section/);
  await page.context().close();
});

await check("8. a paper without a reading still gives the record, concepts and citations", async () => {
  const page = await newPage();
  await go(page, "papers/grokking");
  const none = page.locator(".reading-none");
  assert(await none.isVisible());
  assert.equal(await none.getByRole("heading").first().innerText(), "No notes yet");
  assert.match(await none.textContent(), /No reading has been published for this paper\./);
  assert.equal(await page.locator('[role=tablist][aria-label="Readings of this paper"]').count(), 0);
  for (const id of ["ctx-source", "ctx-concepts", "ctx-cites"]) {
    const el = page.locator("#" + id);
    await el.scrollIntoViewIfNeeded();
    assert(await el.isVisible(), id + " visible");
  }
  assert.match(await page.locator("#ctx-source").textContent(), /Record & citation/);
  assert.match(await page.locator("#ctx-concepts").textContent(), /Concepts/);
  assert.match(await page.locator("#ctx-cites").textContent(), /Citations/);
  const url = paperOf("grokking").url;
  assert.equal(await none.getByRole("link", { name: /Read the original/ }).getAttribute("href"), url);
  await page.context().close();
});

await check("9. citation evidence expands in place", async () => {
  const page = await newPage();
  await go(page, "papers/lth");
  const before = page.url();
  const row = page.locator("#ctx-cites").locator("..").locator(".rail-row details").first();
  await row.scrollIntoViewIfNeeded();
  const label = await row.locator("summary .relation-number").innerText();
  assert.match(label, /^C\d+/);
  await row.locator("summary").click();
  const detail = row.locator(".rail-detail");
  assert(await detail.isVisible());
  const t = await detail.textContent();
  assert.match(t, /Record/i);
  assert.match(t, /Where/i);
  assert((await detail.locator('a[href^="https://"]').count()) > 0, "an https evidence link");
  assert.equal(page.url(), before, "URL unchanged");
  await page.context().close();
});

await check("10. copy buttons confirm and really copy", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ["clipboard-read", "clipboard-write"] });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: fx.origin });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => requests.push(r.url()));
  await go(page, "papers/lth");
  const btn = page.getByRole("button", { name: "Copy BibTeX" });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await page.locator("button.copy", { hasText: "Copied ✓" }).waitFor();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assert(clip.startsWith("@"), "starts with @: " + clip.slice(0, 20));
  assert(clip.includes("1803.03635"), "contains the arXiv id");
  await page.locator("button.copy", { hasText: "Copy BibTeX" }).waitFor({ timeout: 4000 });
  await ctx.close();
});

await check("11. graph -> paper -> breadcrumb back to the same graph state", async () => {
  const page = await newPage();
  await go(page, "graph?mode=combined&p=lth");
  const link = page.locator(".focus-links").getByRole("link", { name: /^(Read:|Paper page)/ }).first();
  await link.click();
  await page.waitForURL(/\/papers\/lth/);
  const back = page.locator(".crumbs a.return");
  await back.waitFor();
  assert.match(await back.innerText(), /^← Back to the graph · /);
  await back.click();
  await page.waitForURL((u) => u.pathname === prefix + "graph" && u.searchParams.get("p") === "lth");
  assert.match(page.url(), /p=lth/);
  await page.context().close();
});

await check("12. hub -> paper -> Back restores the hub scroll position", async () => {
  const page = await newPage();
  await go(page, "hub");
  const link = page.locator(".hub-papers a").first();
  await link.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 150));
  await page.waitForTimeout(300);
  const y = await page.evaluate(() => scrollY);
  assert(y > 100, "the hub scrolled (" + y + ")");
  const name = (await link.innerText()).trim();
  await link.click();
  await page.waitForURL(/\/papers\//);
  const crumb = page.locator(".crumbs a.return");
  await crumb.waitFor();
  assert.match(await crumb.innerText(), /^← Back to the Hub/);
  assert(name.length > 0);
  await page.goBack();
  await page.waitForURL((u) => u.pathname === prefix + "hub");
  await page.waitForTimeout(700);
  const y2 = await page.evaluate(() => scrollY);
  assert(Math.abs(y2 - y) <= 150, `hub scroll restored: ${y2} vs ${y}`);
  await page.context().close();
});

await check("13. search finds a reading, opens it, and stays responsive on a long reading", async () => {
  const page = await newPage();
  await go(page, "papers/lth?r=lth-notes");
  await page.keyboard.press("/");
  const dlg = page.locator("dialog[open]");
  await dlg.waitFor();
  const input = dlg.getByRole("combobox");
  await input.pressSequentially("companion", { delay: 0 });
  await page.waitForFunction(() => [...document.querySelectorAll("#search-results .hit-kind")].some((e) => e.textContent === "Reading"));
  // Keystroke handling while the long reading is still typeset behind the dialog.
  await input.fill("");
  const start = Date.now();
  await input.pressSequentially("companion", { delay: 0 }).catch(() => {});
  await input.fill("");
  const t0 = Date.now();
  await input.pressSequentially("abcdefgh", { delay: 0 });
  const took = Date.now() - t0;
  assert(took < 400, `8 keystrokes took ${took}ms`);
  void start;
  await input.fill("companion");
  await page.waitForFunction(() => [...document.querySelectorAll("#search-results .hit-kind")].some((e) => e.textContent === "Reading"));
  const idx = await page.evaluate(() => [...document.querySelectorAll("#search-results li")].findIndex((li) => li.querySelector(".hit-kind")?.textContent === "Reading"));
  for (let i = 0; i < idx; i++) await input.press("ArrowDown");
  await input.press("Enter");
  await page.waitForURL((u) => u.pathname === prefix + "papers/lmc" && u.search === "?r=lmc-notes");
  await page.context().close();
});

await check("14. reader settings apply, persist, and focus mode toggles", async () => {
  const page = await newPage();
  await go(page, "papers/ntk");
  await mathDone(page);
  const reader = page.locator("article.paper-reader");
  const fontSize = () => page.locator(".reading-prose").first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const standard = await fontSize();
  await page.locator("details.reader-controls summary").click();
  await page.getByRole("button", { name: "Large", exact: true }).click();
  await page.getByRole("button", { name: "Wide", exact: true }).click();
  await page.getByRole("button", { name: "Compact", exact: true }).click();
  assert.equal(await reader.getAttribute("data-size"), "2");
  assert.equal(await reader.getAttribute("data-width"), "wide");
  assert.equal(await reader.getAttribute("data-density"), "compact");
  assert((await fontSize()) > standard, `font grew: ${standard} -> ${await fontSize()}`);
  assert.equal(await page.getByRole("button", { name: "Large", exact: true }).getAttribute("aria-pressed"), "true");
  assert(await page.evaluate(() => localStorage.getItem("nf-reader")), "stored");
  await page.reload();
  await page.locator("article.paper-reader").waitFor();
  assert.equal(await reader.getAttribute("data-size"), "2");
  assert.equal(await reader.getAttribute("data-width"), "wide");
  assert.equal(await reader.getAttribute("data-density"), "compact");
  // Focus mode (key F), left with Escape.
  await page.locator(".paper-id h1").click();
  await page.keyboard.press("f");
  await page.waitForFunction(() => document.documentElement.classList.contains("is-focus"));
  assert.equal(await page.locator("header.masthead, body > header, #root header").first().isVisible(), false, "masthead hidden in focus mode");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.documentElement.classList.contains("is-focus"));
  assert(await page.locator("header.masthead, body > header, #root header").first().isVisible(), "masthead back");
  // The outline can be turned off (a long reading has one).
  await go(page, "papers/lth?r=lth-notes");
  await mathDone(page);
  assert(await page.locator("aside.outline-rail").isVisible());
  await page.locator("details.reader-controls summary").click();
  await page.getByLabel("Show the outline beside the text").uncheck();
  assert.equal(await page.locator("aside.outline-rail").isVisible(), false);
  await page.context().close();
});

await check("15. 390px: no overflow, text first, contents drawer, context below", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await go(page, "papers/lth?r=lth-notes");
  await mathDone(page);
  const m = await page.evaluate(() => ({
    toolbarBottom: document.querySelector(".reader-dock").getBoundingClientRect().bottom,
    proseTop: document.querySelector(".prose-body").getBoundingClientRect().top,
    headingTop: Array.from(document.querySelectorAll(".prose-body :is(h1,h2,h3,h4,h5,h6)"))
      .find((heading) => heading.getClientRects().length > 0)?.getBoundingClientRect().top,
    sw: document.documentElement.scrollWidth,
    iw: innerWidth,
    ih: innerHeight,
    h1: document.querySelector("h1").getBoundingClientRect().bottom,
    p: document.querySelector(".prose-body p").getBoundingClientRect().top + scrollY,
    ctx: document.querySelector("#ctx-source").getBoundingClientRect().top + scrollY,
    prose: document.querySelector(".prose-body").getBoundingClientRect().bottom + scrollY,
  }));
  assert(m.sw <= m.iw + 1, `horizontal overflow ${m.sw} > ${m.iw}`);
  assert(m.toolbarBottom <= m.proseTop, "reader toolbar clears the reading body");
  assert(m.toolbarBottom <= m.headingTop, "reader toolbar clears the first reading heading");
  assert(m.h1 < 1.3 * m.ih, "h1 within 1.3 viewports: " + m.h1);
  assert(m.p < 1.3 * m.ih, "first paragraph within 1.3 viewports: " + m.p);
  assert(m.ctx >= m.prose - 2, `context below the reading (${m.ctx} vs ${m.prose})`);
  assert.equal(await page.locator("aside.outline-rail").isVisible(), false, "no outline rail at 390px");
  await shot(page, "reader-mobile-390.png");
  await page.getByRole("toolbar", { name: "Reading tools" }).getByRole("button", { name: "Contents" }).tap();
  const dlg = page.getByRole("dialog", { name: "Contents" });
  await dlg.waitFor();
  const items = await dlg.locator(".outline-headings a").allInnerTexts();
  assert(items.includes("5. Stability under noise") && items.includes("8. Open questions"));
  await dlg.getByRole("link", { name: "5. Stability under noise", exact: true }).tap();
  await dlg.waitFor({ state: "detached" });
  await page.waitForFunction(() => {
    const h = [...document.querySelectorAll(".prose-body h2")].find((e) => e.textContent.replace(/^§/, "").trim() === "5. Stability under noise");
    return Math.abs(h.getBoundingClientRect().top) < 200;
  }, null, { timeout: 5000 });
  await page.context().close();
});

await check("16. dark mode keeps reading text and the kind chip legible", async () => {
  const page = await newPage();
  await page.addInitScript(() => localStorage.setItem("atlas-theme", "dark"));
  await go(page, "papers/lth?r=lth-notes");
  await mathDone(page);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  const c = await page.evaluate(() => {
    const parse = (s) => s.match(/[\d.]+/g).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    // First opaque background up the tree.
    const bg = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const v = parse(getComputedStyle(e).backgroundColor);
        if (v.length < 4 || v[3] > 0.99) if (!(v.length === 4 && v[3] === 0)) return v.slice(0, 3);
      }
      return parse(getComputedStyle(document.body).backgroundColor).slice(0, 3);
    };
    const p = document.querySelector(".prose-body p");
    const chip = document.querySelector(".reading-head .kind-chip");
    return {
      prose: ratio(parse(getComputedStyle(p).color).slice(0, 3), bg(p)),
      page: ratio(parse(getComputedStyle(p).color).slice(0, 3), parse(getComputedStyle(document.body).backgroundColor).slice(0, 3)),
      chip: ratio(parse(getComputedStyle(chip).color).slice(0, 3), bg(chip)),
    };
  });
  assert(c.prose >= 7, "prose contrast " + c.prose.toFixed(2));
  assert(c.page >= 7, "prose on page background " + c.page.toFixed(2));
  assert(c.chip >= 4.5, "kind chip contrast " + c.chip.toFixed(2));
  await shot(page, "reader-dark-1440.png");
  await page.context().close();
});

await check("17. keyboard: tab order and visible focus reach the reading's controls", async () => {
  const page = await newPage();
  await go(page, "papers/ntk");
  const seen = [];
  let focusOk = true;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const s = await page.evaluate(() => {
      const e = document.activeElement;
      const cs = getComputedStyle(e);
      return {
        label: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 40),
        tag: e.tagName,
        outlined: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0,
        shadow: cs.boxShadow !== "none",
        matches: e.matches(":focus-visible"),
      };
    });
    if (!s.outlined && !s.shadow) focusOk = false;
    seen.push(s.label);
    if (/About this text/.test(s.label)) break;
  }
  const idx = (re) => seen.findIndex((l) => re.test(l));
  assert(idx(/Reading settings/) >= 0, "reading settings reachable: " + seen.join(" | "));
  assert(idx(/About this text/) >= 0, "About this text reachable: " + seen.join(" | "));
  assert(idx(/Reading settings/) < idx(/About this text/), "settings come before provenance");
  assert(focusOk, "every focused element shows a focus indicator: " + seen.join(" | "));
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector("details.provenance-box").open);
  // Tabs: reachable on a paper with several readings.
  await go(page, "papers/lmc");
  let reached = false;
  for (let i = 0; i < 30 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(() => document.activeElement.getAttribute("role") === "tab");
  }
  assert(reached, "reading tabs reachable by keyboard");
  await page.context().close();
});

// The main focus target and decorative heading permalinks have intentional
// negative tabindex values. All other rendered controls are audited.
const controls = [
  "a[href]:not(.anchor[aria-hidden='true'][tabindex='-1'])", "button", "input:not([type='hidden'])", "select", "textarea",
  "summary", "[contenteditable='true']", "[tabindex]:not(main):not(.anchor[aria-hidden='true'][tabindex='-1'])",
  "[role='button']", "[role='link']", "[role='tab']", "[role='checkbox']", "[role='radio']", "[role='switch']",
].join(", ");

async function auditReaderControls(page, label) {
  await page.keyboard.press("Tab");
  const states = await page.locator(controls).evaluateAll((elements) => elements.map((element) => {
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
    const description = element.outerHTML.split(">")[0] + "> " + element.textContent.trim().slice(0, 60);
    if (element.matches(":disabled")) return { description, ring: true };
    element.focus({ preventScroll: true });
    const style = getComputedStyle(element);
    const ring = document.activeElement === element && element.matches(":focus-visible") &&
      !["none", "hidden"].includes(style.outlineStyle) && parseFloat(style.outlineWidth) > 0 &&
      !["transparent", "rgba(0, 0, 0, 0)"].includes(style.outlineColor);
    return { description, ring };
  }));
  assert(states.some(Boolean), `${label}: expected rendered controls`);

  // Chromium supplies the computed name, including labels, ARIA references
  // and native naming rules for controls such as details summaries.
  // Long readings skip rendering of off-screen sections (content-visibility:
  // auto). Chromium reports controls in a skipped section as "notRendered"
  // until an assistive technology or scrolling renders it, so names are read
  // with every section rendered; the names themselves are what is audited.
  const rendered = await page.addStyleTag({ content: "* { content-visibility: visible !important; }" });
  const cdp = await page.context().newCDPSession(page);
  const missing = [];
  try {
    const { root } = await cdp.send("DOM.getDocument");
    const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: controls });
    assert.equal(nodeIds.length, states.length, `${label}: controls changed during the audit`);
    for (let index = 0; index < states.length; index++) {
      if (!states[index]) continue;
      const { nodes: [node] } = await cdp.send("Accessibility.getPartialAXTree", { nodeId: nodeIds[index], fetchRelatives: false });
      if (!node?.name?.value?.trim() || node.ignored) missing.push(states[index].description);
    }
  } finally {
    await cdp.detach();
    await rendered.evaluate((style) => style.remove());
  }
  assert.deepEqual(missing, [], `${label}: controls without accessible names`);
  assert.deepEqual(states.filter((state) => state && !state.ring).map(({ description }) => description), [], `${label}: controls without a visible keyboard focus ring`);
}

const readerContrast = (page) => page.evaluate(() => {
  const reader = document.querySelector(".paper-reader");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const colors = new Map();
  const rgba = (color) => {
    if (!colors.has(color)) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      colors.set(color, [r, g, b, a / 255]);
    }
    return colors.get(color);
  };
  const over = ([r, g, b, a], background) => [r, g, b].map((v, i) => v * a + background[i] * (1 - a));
  const backgrounds = new Map();
  const background = (element) => {
    if (!element) return [255, 255, 255];
    if (!backgrounds.has(element)) {
      const color = rgba(getComputedStyle(element).backgroundColor);
      backgrounds.set(element, color[3] === 1 ? color.slice(0, 3) : over(color, background(element.parentElement)));
    }
    return backgrounds.get(element);
  };
  const luminance = (rgb) => rgb.map((v) => v / 255)
    .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
  const results = [];
  const checkText = (element, text) => {
    const bg = background(element);
    const foreground = luminance(over(rgba(getComputedStyle(element).color), bg));
    const behind = luminance(bg);
    results.push({ text: text.slice(0, 70), ratio: (Math.max(foreground, behind) + 0.05) / (Math.min(foreground, behind) + 0.05) });
  };
  checkText(document.body, "body text color");
  for (const element of reader.querySelectorAll("*")) {
    const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join("").trim();
    if (text && !element.closest(".visually-hidden, .katex-mathml") && element.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      checkText(element, text);
  }
  return results;
});

for (const theme of ["light", "dark"]) {
  await check(`reader accessibility smoke in ${theme} theme`, async () => {
    const page = await newPage({ colorScheme: theme, reducedMotion: "reduce" });
    try {
      for (const [route, width, hasReading] of [
        ["papers/lth?r=lth-notes", 1440, true],
        ["papers/lth?r=lth-notes", 390, true],
        ["concepts/capacity?r=capacity-overview", 390, true],
        ["papers/grokking", 1440, false],
      ]) {
        const label = `${theme} ${route} at ${width}px`;
        await page.setViewportSize({ width, height: 900 });
        await go(page, route);
        if (hasReading) await mathDone(page);
        else await page.locator(".reading-none").waitFor();
        assert.equal(await page.locator("html").getAttribute("data-theme"), theme, label);
        // Include controls and labels revealed by the reader's disclosures.
        await page.locator(".paper-reader details").evaluateAll((details) => {
          for (const detail of details) detail.open = true;
        });
        const positive = await page.locator("[tabindex]").evaluateAll((elements) =>
          elements.filter((element) => element.tabIndex > 0).map((element) => element.outerHTML.slice(0, 100)));
        assert.deepEqual(positive, [], `${label}: positive tabindex`);
        const contrast = await readerContrast(page);
        assert(contrast.length > 1, `${label}: expected body text and reader labels`);
        assert.deepEqual(contrast.filter(({ ratio }) => ratio < 4.5).map(({ text, ratio }) => `${ratio.toFixed(2)}:1 ${text}`), [], `${label}: text contrast below 4.5:1`);
        await auditReaderControls(page, label);
      }
    } finally {
      await page.context().close();
    }
  });
}

await check("18. public build exposes exactly the released notes and excludes synthetic readings", async () => {
  assert.notEqual(path.resolve("dist"), path.resolve("dist-fixtures"));
  const index = await readFile("dist/index.html", "utf8");
  assert(!/dist-fixtures/.test(index), "dist/index.html does not mention dist-fixtures");
  const page = await newPage();
  const personal = JSON.parse(await readFile("publication/notes.json")).notes;
  for (const p of catalogue.papers) {
    await page.goto(pub.origin + prefix + "papers/" + p.id);
    const matched = personal.filter(n=>n.target?.type==="paper" && n.target.id===p.id);
    if (matched.length) {
      await page.getByRole("heading",{name:"Personal Notes",exact:true}).waitFor();
      for (const n of matched) assert(await page.locator('main a[href$="/notes/'+n.slug+'"]').count());
      assert.equal(await page.locator(".reading-none").count(),0);
      continue;
    }
    await page.locator(".reading-none").waitFor();
    assert.equal(await page.locator(".reading-none").getByRole("heading").first().innerText(), "No notes yet", p.id);
    assert.equal(await page.locator(".reading-head").count(), 0, p.id);
  }
  await go(page, "notes", "pub");
  if (personal.length) assert.equal(await page.locator('main a[href*="/notes/"]').count(),personal.length);
  else assert.match(await page.locator("main, body").first().innerText(), /No reading has been published yet\./);
  assert.equal(await page.locator('a[href*="?r="]').count(), 0);
  await page.context().close();
  const files = await readdir("dist/assets");
  const banned = ["Synthetic long reading", "Fixture Author", "synthetic-figure", "lth-notes", "Synthetic companion"];
  for (const f of files.filter((f) => /\.(js|css|json|html|md)$/.test(f))) {
    const text = await readFile(path.join("dist/assets", f), "utf8");
    for (const b of banned) assert(!text.includes(b), `${f} contains "${b}"`);
  }
  for (const b of banned) assert(!index.includes(b), `index.html contains "${b}"`);
  // Reader code (ReadingBody) ships publicly; reading bodies are their own chunks, named by reading id.
  const chunks = files.filter((f) => /^[a-z0-9-]+-(notes|notes-2|overview|curated)-[A-Za-z0-9_-]{8}\.js$/.test(f) || /\.md$/.test(f));
  assert.deepEqual(chunks, [], "no reading chunk files");
  const top = await readdir("dist");
  assert(!top.some((f) => /reading/i.test(f) && f !== "assets"), "no readings directory in dist: " + top);
});

// ---------------------------------------------------------------------------
await check("19. no page errors, and nothing left loopback", async () => {
  assert.deepEqual(errors, [], "page errors");
  const outside = requests.filter((u) => !/^(http:\/\/127\.0\.0\.1[:/]|data:|blob:|about:)/.test(u));
  assert.deepEqual(outside, [], "external requests");
});

await browser.close();
fx.server.close();
pub.server.close();
for (const r of results) console.log(r[0], r[1], r[2] ? "\n    " + r[2] : "");
const failed = results.filter((r) => r[0] === "✗").length;
console.log(`\n${results.length - failed}/${results.length} reader checks passed` + (shots ? `; screenshots in ${shots}` : ""));
process.exit(failed ? 1 : 0);
