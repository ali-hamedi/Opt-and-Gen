import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { lineage, paths, trace, edgeKey } from "../src/lib/lineage.ts";
import { timeline, focusedLayout, CONCEPT_W, CONCEPT_H, LABEL_W, LABEL_H, NODE_H } from "../src/lib/layout.ts";

const { papers, relations, links } = JSON.parse(await readFile("publication/catalogue.json", "utf8"));
const year = new Map(papers.map((p) => [p.id, p.year]));

test("direct citations and two-step chains are reported with every step", () => {
  const refs = lineage(relations, "permutation-invariance", "references");
  const direct = refs.direct.map((e) => e.target);
  for (const t of ["lmc", "lth"]) assert(direct.includes(t), "Entezari et al. cite " + t);
  const toLth = refs.indirect.find((x) => x.paper === "lth");
  assert(toLth, "LTH is also reached indirectly");
  assert.equal(toLth.alsoDirect, true);
  const viaLmc = toLth.routes.find((r) => r.nodes.join(">") === "permutation-invariance>lmc>lth");
  assert(viaLmc, "the chain through Linear Mode Connectivity is reported");
  assert.deepEqual(viaLmc.edges.map(edgeKey), ["permutation-invariance~lmc", "lmc~lth"]);
  for (const e of viaLmc.edges) assert(relations.includes(e), "each step is a documented relation");
});

test("both directions agree: whatever cites LTH lists it as a reference", () => {
  const cited = lineage(relations, "lth", "citedBy").direct.map((e) => e.source).sort();
  const citing = relations.filter((r) => r.target === "lth").map((r) => r.source).sort();
  assert.deepEqual(cited, citing);
  assert(cited.length >= 5);
});

test("multiple routes are all reported and cycles terminate", () => {
  const edges = [
    { source: "d", target: "c" },
    { source: "d", target: "b" },
    { source: "c", target: "a" },
    { source: "b", target: "a" },
    { source: "a", target: "d" },
  ];
  const l = lineage(edges, "d", "references");
  const toA = l.indirect.find((x) => x.paper === "a");
  assert.deepEqual(toA.routes.map((r) => r.nodes.join(">")).sort(), ["d>b>a", "d>c>a"]);
  assert.equal(l.indirect.some((x) => x.paper === "d"), false, "never returns to the origin");
  const bounded = paths(edges, "d", "references", { maxPaths: 2 });
  assert.equal(bounded.paths.length, 2);
  assert.equal(bounded.truncated, true);
  assert.deepEqual(trace(edges, "d"), ["c", "b", "a"]);
});

test("the timeline places each paper once and keeps citations between earlier and later columns", () => {
  const linked = papers.filter((p) => relations.some((r) => r.source === p.id || r.target === p.id));
  const layout = timeline(linked, relations);
  const cells = Object.values(layout.place).map((p) => `${p.col}:${p.row}`);
  assert.equal(new Set(cells).size, cells.length, "no two papers share a cell");
  assert.equal(Object.keys(layout.place).length, linked.length);
  for (const r of relations) {
    const a = layout.place[r.source];
    const b = layout.place[r.target];
    const ys = year.get(r.source), yt = year.get(r.target);
    if (ys > yt) assert(a.col > b.col, `${edgeKey(r)} points back in time`);
    if (ys === yt) assert.equal(a.col, b.col);
  }
  // Preprints make a few citations point forward in published years; they are counted, not hidden.
  const forward = relations.filter((r) => year.get(r.source) < year.get(r.target));
  assert(forward.length <= 3, "forward citations stay rare: " + forward.map(edgeKey).join(", "));
});

// All rendered segments are orthogonal. Contact at a button's border is a
// connector endpoint. Crossing its open interior is an obstruction.
function crosses(a, b, box) {
  assert(a.x === b.x || a.y === b.y, "expected an orthogonal segment");
  return Math.max(a.x, b.x) > box.x - box.w / 2 && Math.min(a.x, b.x) < box.x + box.w / 2 &&
    Math.max(a.y, b.y) > box.y - box.h / 2 && Math.min(a.y, b.y) < box.y + box.h / 2;
}

for (const focus of ["lth", "lmc", "grokking"]) {
  test(focus + " routes clear every node and citation label", () => {
    const direct = relations.filter(e => e.source === focus || e.target === focus);
    assert(direct.length > 0);
    const ids = new Set(direct.flatMap(e => [e.source, e.target]));
    const nodes = papers.filter(p => ids.has(p.id));
    const concepts = [...new Set(links.filter(l => l.paper === focus).map(l => l.concept))].map(id => ({ id }));
    const lane = links.filter(l => ids.has(l.paper) && concepts.some(c => c.id === l.concept));
    for (const width of [980, 1123, 1440]) {
      for (const edges of [direct, relations.filter(e => ids.has(e.source) && ids.has(e.target))]) {
        const g = focusedLayout(nodes, edges, width, concepts, lane);
        assert.equal(g.citations.length, edges.length);
        assert.equal(g.editorial.length, lane.length);
        const boxes = [
          ...nodes.map(p => ({ ...g.at(p.id), id: p.id, w: g.nodeW, h: NODE_H })),
          ...concepts.map((c, i) => ({ x: g.conceptX(i), y: g.laneY, id: c.id, w: CONCEPT_W, h: CONCEPT_H })),
          ...g.citations.map((c, i) => ({ ...c.label, id: edgeKey(edges[i]), w: LABEL_W, h: LABEL_H })),
        ];
        for (const [i, box] of boxes.entries()) {
          for (const other of boxes.slice(i + 1)) {
            assert(Math.abs(box.x - other.x) >= (box.w + other.w) / 2 ||
              Math.abs(box.y - other.y) >= (box.h + other.h) / 2, box.id + " overlaps " + other.id);
          }
        }
        for (const path of [...g.citations.flatMap(c => c.paths), ...g.editorial]) {
          for (let i = 1; i < path.length; i++) {
            for (const box of boxes) assert(!crosses(path[i - 1], path[i], box), "segment crosses " + box.id);
          }
        }
      }
    }
  });
}
