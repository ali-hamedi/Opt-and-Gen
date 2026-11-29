import { mkdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { openScope } from "../../scripts/vault-scope.mjs";
import { content } from "../../scripts/content.mjs";

export const standalone = "Math/Lattice walk.md",
  matched = "ML/Training trajectory.md";
export async function fixtureNotes(stage, catalogue) {
  const vault = path.join(stage, "fixture-vault"),
    dir = path.join(stage, "publication");
  await mkdir(path.join(vault, "Math"), { recursive: true });
  await mkdir(path.join(vault, "ML"), { recursive: true });
  const paper =
    catalogue.papers.find((p) => p.id === "gptq") ?? catalogue.papers[4];
  await writeFile(
    path.join(vault, matched),
    "---\nsource: " +
      paper.url +
      "\n---\n# Training trajectory\nThe synthetic trajectory follows [[Lattice walk]].\n",
  );
  await writeFile(
    path.join(vault, standalone),
    "# Lattice walk\n![[Lattice.excalidraw]]\nEach tesseralstep moves a unit distance $d=1$. See [[Training trajectory]].\n",
  );
  await writeFile(
    path.join(vault, "Math/Lattice.excalidraw.md"),
    '## Drawing\n```json\n{"elements":[{"type":"ellipse","x":1,"y":2,"width":90,"height":32}]}\n```\n',
  );
  await rm(path.join(dir, "notes"), { recursive: true, force: true });
  await writeFile(
    path.join(dir, "notes.txt"),
    [matched, standalone].sort().join("\n") + "\n",
  );
  await writeFile(path.join(dir, "notes.json"), '{"notes":[]}');
  await writeFile(path.join(dir, "note-approvals.json"), "{}");
  await writeFile(path.join(dir, "media.yml"), 'origin: ""\nnotes: {}\n');
  await writeFile(
    path.join(dir, "content-authorization.json"),
    JSON.stringify({ batchUsed: false, drawings: {} }),
  );
  const scope = await openScope(vault);
  await content(stage, scope, "approve", ["--batch"]);
  await content(stage, scope, "sync");
  return scope;
}
