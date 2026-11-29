import test from "node:test";
import assert from "node:assert/strict";
import { decompressFromBase64, exportDrawing } from "../scripts/excalidraw.mjs";
const plain =
  '{"elements":[{"type":"rectangle","x":1,"y":2,"width":20,"height":10}]}';
const compressed =
  "N4IgpgNmC2YHYBcDOIBcBtUCCeAHMaIATmAMYICGcA5lCADQgAeaAjI9mgEyMDuAlgBMEAC24AGRiLD9qIhG3EBfALpKgA==";
const wrap = (type, body) => "## Drawing\n```" + type + "\n" + body + "\n```";
test("plain and LZ-String drawings produce identical SVG", () => {
  assert.equal(decompressFromBase64(compressed), plain);
  assert.deepEqual(
    exportDrawing(wrap("compressed-json", compressed)),
    exportDrawing(wrap("json", plain)),
  );
  assert.throws(() => decompressFromBase64(compressed.slice(0, 8)));
});
test("all supported shapes use bounded geometry and inert text", () => {
  const base = {
    x: 0,
    y: 0,
    width: 20,
    height: 10,
    points: [
      [0, 0],
      [20, 10],
    ],
    strokeColor: "url(https://example.invalid)",
    text: "<script>\nA&B",
  };
  const elements = [
    "rectangle",
    "ellipse",
    "diamond",
    "freedraw",
    "line",
    "arrow",
    "text",
    "image",
    "frame",
    "embeddable",
  ].map((type) => ({ ...base, type }));
  elements.push(
    { ...base, type: "text", link: "javascript:alert(1)" },
    { ...base, type: "rectangle", x: 1e200 },
  );
  const { svg, skipped } = exportDrawing(
    wrap("json", JSON.stringify({ elements })),
  );
  assert.equal(skipped, 5);
  for (const tag of ["rect", "ellipse", "polygon", "polyline", "tspan"])
    assert.ok(svg.includes("<" + tag));
  assert.match(svg, /&lt;script&gt;/);
  assert.match(svg, /A&amp;B/);
  assert.doesNotMatch(svg, /<script|href|javascript:|example.invalid|1e\+200/);
});
