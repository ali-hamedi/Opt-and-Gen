// The pure rendering stage, tested without a DOM. Sanitization and visible
// layout are exercised in Chromium by tests/visual.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { firstPaintMathLimit, parseNote } from "../src/lib/markdown.ts";
import { scanMarkers, parseMarkerLine } from "../src/lib/markers.ts";

const ctx = { base: "", resolve: () => null };

test("the first paint finishes small notes and batches larger ones", () => {
  for (const count of [0, 1, 60, 61, 149, 150]) assert.equal(firstPaintMathLimit(count), count);
  for (const count of [151, 1200]) assert.equal(firstPaintMathLimit(count), 60);
});

const MARKER_NOTE = [
  "PRE::",
  "Expectation written flush below.",
  "",
  "- Q:: dash bullet",
  "* O:: star bullet",
  "+ H:: plus bullet",
  "1. D:: numbered with a period",
  "2) A:: numbered with a parenthesis",
  "> C:: in a quote",
  "- [ ] Q:: in a task",
  "POST::no space after the colons",
  "```",
  "A:: inside a backtick fence is code",
  "```",
  "~~~",
  "H:: inside a tilde fence is code",
  "~~~",
  "%% D:: inside an Obsidian comment %%",
  "`O:: inline code` is code",
  "Q:not a marker, single colon",
  "XQ:: not a marker kind",
].join("\n");

test("indexer and renderer recognize exactly the same markers", () => {
  const indexed = scanMarkers(MARKER_NOTE);
  const rendered = [...new Set(parseNote(MARKER_NOTE, ctx).markers.map((m) => m.kind))];
  assert.deepEqual([...indexed].sort(), [...rendered].sort());
  assert.deepEqual(indexed, ["PRE", "Q", "O", "H", "D", "A", "C", "POST"]);
  // Count occurrences too, not only kinds: Q appears twice outside code.
  assert.equal(parseNote(MARKER_NOTE, ctx).markers.filter((m) => m.kind === "Q").length, 2);
});

test("the marker grammar distinguishes block markers from inline ones", () => {
  assert.deepEqual(parseMarkerLine("  H:: indented"), { prefix: "  ", kind: "H", rest: "indented", block: true });
  assert.equal(parseMarkerLine("+ H:: plus")?.block, false);
  assert.equal(parseMarkerLine("> > Q:: nested quote")?.kind, "Q");
  assert.equal(parseMarkerLine("10. D:: ten")?.kind, "D");
  assert.equal(parseMarkerLine("Prose with Q:: later in the line"), null);
});

test("Obsidian comments and code never reach the rendered page", () => {
  const { html } = parseNote("Visible %%hidden-private-comment%% text\n\n~~~\nA:: code\n~~~", ctx);
  assert.doesNotMatch(html, /hidden-private-comment/);
  assert.match(html, /<pre class="code"><code>A:: code<\/code><\/pre>/);
});

test("dollar signs follow the Obsidian inline-math rule", () => {
  const cases = [
    ["It costs $5 and $10 today.", 0],
    ["Escaped \\$x\\$ stays text.", 0],
    ["A $x$ and $y_i$ pair.", 2],
    ["Spaced $ x $ is not math.", 0],
    ["Display $$\\frac{a}{b}$$ math.", 1],
  ];
  for (const [src, n] of cases) assert.equal(parseNote(src, ctx).math.length, n, src);
});

// Each formula is checked for its mathematical structure in MathML (the
// accessible representation) and for its TeX annotation, not just for the
// presence of KaTeX markup.
const FORMULAS = [
  ["\\sqrt{x^2 + y^2}", ["<msqrt>", "<msup><mi>x</mi><mn>2</mn></msup>"]],
  ["\\sqrt[3]{x}", ["<mroot>"]],
  ["\\frac{a}{b}", ["<mfrac><mi>a</mi><mi>b</mi></mfrac>"]],
  // Limits sit beside the operator inline and above/below it on display.
  ["\\sum_{i=1}^{n} x_i", ["<mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi>", "<msub><mi>x</mi><mi>i</mi></msub>"], { inline: "<msubsup>", display: "<munderover>" }],
  ["\\int_0^\\infty e^{-x}\\,dx", ["<msubsup><mo>∫</mo><mn>0</mn><mi mathvariant=\"normal\">∞</mi></msubsup>"]],
  ["\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}", ["<mtable", "<mtr><mtd><mstyle", "<mo fence=\"true\">(</mo>"]],
  ["\\lim_{n \\to \\infty} a_n", ["<mi>lim</mi>", "<mi>n</mi><mo>→</mo><mi mathvariant=\"normal\">∞</mi>"], { inline: "<msub><mrow><mi>lim</mi>", display: "<munder><mrow><mi>lim</mi>" }],
  ["\\alpha + \\beta = \\Gamma", ["<mi>α</mi>", "<mi>β</mi>", "<mi mathvariant=\"normal\">Γ</mi>"]],
  ["\\begin{aligned} f(x) &= x^2 \\\\ g(x) &= \\lVert x \\rVert_2 \\end{aligned}", ["<mtable", "columnalign=\"right left"]],
];

test("formulas keep their mathematical meaning and TeX source", () => {
  for (const [tex, structure, byMode] of FORMULAS) {
    for (const display of [false, true]) {
      const src = display ? `$$\n${tex}\n$$` : `$${tex}$`;
      const { math } = parseNote(src, ctx);
      assert.equal(math.length, 1, src);
      const [{ html, tex: kept, display: shown }] = math;
      assert.equal(kept, tex);
      assert.equal(shown, display);
      const annotation = /<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/.exec(html)?.[1];
      assert.equal(annotation?.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"), tex);
      for (const piece of structure) assert(html.includes(piece), `${tex} should contain ${piece}`);
      if (byMode) assert(html.includes(display ? byMode.display : byMode.inline), `${tex} limits in ${display ? "display" : "inline"} mode`);
      assert.equal(/<math[^>]*display="block"/.test(html), display, "MathML display attribute");
      if (tex.startsWith("\\sqrt")) assert.match(html, /<svg[^>]*><path d="M/, "radical drawn as SVG");
      assert.doesNotMatch(html, /katex-error/, tex);
    }
  }
});

test("TeX cannot request links, HTML or classes while trust is off", () => {
  const { math } = parseNote("$\\href{https://example.org}{x}$ $\\htmlClass{evil}{y}$ $\\url{javascript:alert(1)}$", ctx);
  for (const { html } of math) {
    assert.doesNotMatch(html, /<a\b/);
    assert.doesNotMatch(html, /class="evil"/);
    assert.doesNotMatch(html, /href=/);
  }
});

test("placeholders cannot be forged from note text", () => {
  const { html, math } = parseNote("$x$ then m0 and ⟦0⟧", ctx);
  assert.equal(math.length, 1);
  // The forged strings remain inert text; only the real token is addressable.
  const real = html.match(/(m[a-z0-9]+)0/g) ?? [];
  assert.equal(real.length, 1);
});

test("headings that contain math read as TeX in the contents", () => {
  const { headings } = parseNote("## Bound on $\\lVert w \\rVert$", ctx);
  assert.equal(headings[0].text, "Bound on \\lVert w \\rVert");
});
