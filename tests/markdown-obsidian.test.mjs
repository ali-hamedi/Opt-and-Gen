// Syntax fixtures for the Obsidian-flavoured Markdown renderer (pure stage).
import test from "node:test";
import assert from "node:assert/strict";
import { parseNote } from "../src/lib/markdown.ts";

const ctx = {
  base: "",
  resolve: (name) => ({ Note: "/n", Target: "/t" })[name] ?? null,
};
const html = (src, c = ctx) => parseNote(src, c).html;
const spans = (src) => html(src).replace(/\n/g, "");

test("callout: title, kind label, family class, body markdown, title math", () => {
  const r = parseNote("> [!info] Title with $x^2$\n> body **bold**", ctx);
  assert.match(r.html, /<aside class="callout callout--note">/);
  assert.match(r.html, /<span class="callout__kind">info<\/span>/);
  assert.match(r.html, /<span class="callout__title">Title with [^<]+<\/span>/);
  assert.match(r.html, /<strong>bold<\/strong>/);
  assert.deepEqual(r.math.map((m) => [m.tex, m.display]), [["x^2", false]]);
});

test("callout kinds map to their own class, unknown kinds fall back to note", () => {
  assert.match(html("> [!warning]\n> w"), /callout callout--warning/);
  assert.match(html("> [!abstract] A\n> w"), /callout callout--abstract/);
  assert.match(html("> [!zzz] A\n> w"), /callout callout--note/);
  assert.match(html("> [!zzz] A\n> w"), /callout__kind">zzz</);
});

test("foldable callouts become details, + opens them", () => {
  const closed = html("> [!note]- Fold\n> w");
  assert.match(closed, /^<details class="callout callout--note">/);
  assert.doesNotMatch(closed, /<details[^>]*\sopen/);
  assert.match(closed, /<summary class="callout__head">/);
  assert.match(html("> [!note]+ Fold\n> w"), /^<details class="callout callout--note" open>/);
});

test("callout without a title shows the capitalized kind", () => {
  assert.match(html("> [!warning]\n> w"), /<span class="callout__title">Warning<\/span>/);
  assert.match(html("> [!tip]\n> w"), /<span class="callout__title">Tip<\/span>/);
});

test("display math inside a callout reaches the math table exactly", () => {
  const r = parseNote("> [!note] T\n> $$\n> \\sigma(x)=x^3\n> $$", ctx);
  assert.equal(r.math.length, 1);
  assert.equal(r.math[0].tex, "\\sigma(x)=x^3");
  assert.equal(r.math[0].display, true);
});

test("nested lists inside a callout keep nesting", () => {
  const h = html("> [!note] T\n> - a\n>   - b");
  assert.match(h.replace(/\n/g, ""), /<ul><li>a<ul><li>b<\/li><\/ul><\/li><\/ul>/);
});

test("author HTML: color values map to tint classes", () => {
  const cases = [
    ["#FA2A55", "tint-coral"],
    ["cyan", "tint-teal"],
    ["teal", "tint-teal"],
    ["gold", "tint-ochre"],
    ["orange", "tint-ochre"],
    ["yellow", "tint-ochre"],
    ["purple", "tint-plum"],
    ["blue", "tint-slate"],
  ];
  for (const [color, cls] of cases) {
    assert.match(spans(`<span style="color:${color}">x</span>`), new RegExp(`<span class="${cls}">x</span>`), color);
  }
  for (const color of ["grey", "#777"]) {
    const h = spans(`<span style="color:${color}">x</span>`);
    assert.doesNotMatch(h, /tint-/, color);
    assert.match(h, /<span>x<\/span>/, color);
  }
});

test("author HTML: u, b, i, br, div and pre", () => {
  assert.match(html('<u style="color:pink">u</u>'), /<u class="tint-coral">u<\/u>/);
  const h = html("<b>b</b> <i>i</i> a<br>b");
  assert.match(h, /<strong>b<\/strong> <em>i<\/em> a<br>b/);
  const d = html('<div style="color:#FF7F50;text-align:center">hi</div>');
  assert.match(d, /<span class="(?=[^"]*\bhtml-block\b)(?=[^"]*\balign-center\b)(?=[^"]*\btint-coral\b)[^"]*">hi<\/span>/);
  assert.doesNotMatch(d, /<div|style=/);
  const p = html("<pre style='font-size:14px'>code</pre>");
  assert.match(p, /<span class="html-block html-pre">code<\/span>/);
  assert.doesNotMatch(p, /font-size|style=|<pre/);
});

test("author HTML: disallowed tags appear only as escaped text", () => {
  const src = [
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    "<iframe src=x></iframe>",
    '<a href="javascript:alert(1)">x</a>',
    "<svg onload=1></svg>",
    "<style>a{}</style>",
  ].join(" ");
  const h = html(src);
  assert.match(h, /&lt;script&gt;/);
  assert.match(h, /&lt;img src=x/);
  assert.match(h, /&lt;iframe/);
  assert.match(h, /&lt;svg/);
  assert.match(h, /&lt;style&gt;/);
  assert.doesNotMatch(h, /<(script|img|iframe|svg|style)\b/i);
  assert.doesNotMatch(h, /<a [^>]*javascript:/i);
  assert.doesNotMatch(h, /<a\b/);
});

test("author HTML: only mapped style properties survive as classes", () => {
  const h = html('<span onclick="x" class="evil" style="color:red;background:url(x)">t</span>');
  assert.match(h, /<span class="tint-coral">t<\/span>/);
  assert.doesNotMatch(h, /onclick|evil|background|url\(|style=/);
});

test("author HTML: markdown inside spans renders, leading span stays in a paragraph", () => {
  const h = html('<span style="color:teal">**b**</span> rest');
  assert.match(h, /<span class="tint-teal"><strong>b<\/strong><\/span>/);
  assert.match(h, /^<p><span /);
  assert.match(h.trim(), /<\/p>$/);
});

test("block references: anchors, local and cross-note links", () => {
  const h = html("Claim text ^mem-dof");
  assert.match(h, /<span class="block-anchor" id="block-mem-dof"><\/span>/);
  assert.doesNotMatch(h, /\^mem-dof/);
  assert.match(html("[[#^mem-dof]]"), /href="#block-mem-dof"/);
  const r = parseNote("[[Note#^abc]]", ctx);
  assert.match(r.html, /href="\/n#block-abc"/);
  assert.deepEqual(r.links, ["/n"]);
});

test("block ids inside inline code and fences are untouched", () => {
  const h = html("see `x ^id` here\n\n```\nfoo ^bar\n```");
  assert.match(h, /<code>x \^id<\/code>/);
  assert.match(h, /<code>foo \^bar<\/code>/);
  assert.doesNotMatch(h, /block-anchor/);
});

test("wiki-links: heading anchor, basename resolution, unwritten, links[]", () => {
  const h = html("[[#Some Heading]]");
  assert.match(h, /href="#some-heading"[^>]*>Some Heading<\/a>/);
  const r = parseNote("[[folder/sub/Target|alias]] and [[Nope]] and [[Nope|al]]", ctx);
  assert.match(r.html, /<a [^>]*href="\/t"[^>]*>alias<\/a>/);
  // Unresolved links never show their target or alias (it may be a private title).
  assert.equal((r.html.match(/<span class="wikilink wikilink--unwritten">Private or unavailable<\/span>/g) ?? []).length, 2);
  assert.doesNotMatch(r.html, /Nope|>al</);
  assert.doesNotMatch(r.html, /<span[^>]*wikilink--unwritten[^>]*href=/);
  assert.deepEqual(r.links, ["/t"]);
});

test("highlights", () => {
  assert.match(html("==marked=="), /<p><mark>marked<\/mark><\/p>/);
  assert.doesNotMatch(html("a==b"), /<mark>/);
  assert.doesNotMatch(html("x == y"), /<mark>/);
  assert.doesNotMatch(html("text\n\n===\n\nmore"), /<mark>/);
  assert.match(html("text\n\n===\n\nmore"), /<p>===<\/p>/);
  const c = html("`==c==`");
  assert.match(c, /<code>==c==<\/code>/);
  assert.doesNotMatch(c, /<mark>/);
});

test("tables are wrapped and cell math reaches the math table", () => {
  const r = parseNote("|a|b|\n|-|-|\n|$x$|2|", ctx);
  assert.match(r.html, /^<div class="table-wrap"><table>/);
  assert.match(r.html, /<\/table><\/div>/);
  assert.match(r.html, /<td>[^<]+<\/td>/);
  assert.deepEqual(r.math.map((m) => [m.tex, m.display]), [["x", false]]);
});

test("figures: missing without ctx.figure, an img with it", () => {
  const h = html("![[img58.png]]");
  assert.match(h, /<span class="figure-missing" title="img58.png">/);
  assert.doesNotMatch(h, /<img/);
  assert.doesNotMatch(h.replace(/title="[^"]*"/, ""), /img58/);
  const withContext = html("![[img58.png]]", { ...ctx, figureContext: true });
  assert.match(withContext, /<a href="#context">See related sources<\/a>/);
  const f = html("![[img58.png]]", { ...ctx, figure: () => "/figures/x.png" });
  assert.match(f, /<figure class="note-figure"><img src="\/figures\/x\.png"/);
});

test("regressions: footnotes, unique heading ids, comments, dollars", () => {
  const fn = html("Hi[^1]\n\n[^1]: note here");
  assert.match(fn, /<section class="footnotes"/);
  assert.match(fn, /note here/);
  const r = parseNote("# Example\n\n# Example\n\ntext %% gone %% end", ctx);
  assert.deepEqual(r.headings.map((h) => h.id), ["example", "example-2"]);
  assert.doesNotMatch(r.html, /gone|%%/);
  assert.match(r.html, /text\s+end/);
  const d = parseNote("$5 and $10", ctx);
  assert.equal(d.math.length, 0);
  assert.match(d.html, /<p>\$5 and \$10<\/p>/);
});

test("regressions: display matrices and aligned, nested lists, tilde fences", () => {
  const r = parseNote(
    "$$\n\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}\n$$\n\n$$\\begin{aligned}a&=b\\\\c&=d\\end{aligned}$$",
    ctx,
  );
  assert.equal(r.math.length, 2);
  assert.ok(r.math.every((m) => m.display));
  assert.match(r.math[0].tex, /^\\begin\{pmatrix\}.*\\end\{pmatrix\}$/);
  assert.match(r.math[1].tex, /^\\begin\{aligned\}.*\\end\{aligned\}$/);
  assert.match(spans("- a\n  - b\n    - c"), /<ul><li>a<ul><li>b<ul><li>c<\/li><\/ul><\/li><\/ul><\/li><\/ul>/);
  assert.match(html("~~~\ncode <b>\n~~~"), /<pre class="code"><code>code &lt;b&gt;<\/code><\/pre>/);
});

test("smoke: a 3,000-word note with 200 formulas parses in under 500 ms", () => {
  const parts = [];
  let f = 0;
  for (let s = 0; s < 20; s++) {
    parts.push(`## Section ${s}`);
    parts.push("> [!note] Callout " + s + "\n> body text with **bold** and $a_" + s + "$");
    parts.push(Array.from({ length: 150 }, (_, i) => `w${s}x${i}`).join(" "));
    for (let k = 0; k < 8; k++) parts.push(`Inline $y_{${f++}} + z^2$ here.`);
    parts.push(`$$\nq_{${f++}} = \\frac{1}{2}\n$$`);
    parts.push(`| a | b |\n|---|---|\n| 1 | 2 |`);
  }
  const src = parts.join("\n\n");
  assert.ok(src.split(/\s+/).length >= 3000);
  parseNote(src, ctx); // warm up
  const t = performance.now();
  const r = parseNote(src, ctx);
  const ms = performance.now() - t;
  assert.equal(r.headings.length, 20);
  assert.equal(r.math.length, 200); // per section: 1 callout + 8 inline + 1 display
  assert.ok(ms < 500, `took ${ms.toFixed(0)} ms`);
});
