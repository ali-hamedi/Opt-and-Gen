// Writes the synthetic fixture readings used by browser tests and screenshots.
// Every sentence here was written for testing; none comes from the author's
// notes, and the text says so. Run after editing: node tests/fixtures/generate.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const sha = (s) => createHash("sha256").update(s).digest("hex");
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const SYN = "*Synthetic fixture text for automated tests; it is not a reading of this paper.*";

function longNote() {
  const out = [`# Synthetic long reading\n\n${SYN}\n\nPRE::\nWhat should a long mathematical reading feel like on this site? This note exercises every construct the reader supports.\n\n---\n`];
  const topics = ["Setting and notation", "A first estimate", "Sparsity masks", "Rewinding", "Stability under noise", "Linear interpolation", "Spectral view", "Open questions"];
  topics.forEach((t, k) => {
    out.push(`## ${k + 1}. ${t}\n`);
    for (let j = 0; j < 3; j++) {
      out.push(`### ${k + 1}.${j + 1} Step ${j + 1}\n`);
      out.push(
        `Let $\\theta_${k}\\in\\mathbb{R}^d$ be the parameters and $m\\in\\{0,1\\}^d$ a mask, so that the pruned network computes $f(x; m\\odot\\theta)$. ` +
          `In this synthetic paragraph we only exercise layout: the sentence keeps going so that the measure, the hyphenation and the rhythm of a long paragraph can be judged, with an inline fraction $\\tfrac{\\lVert m\\rVert_0}{d}$ and a norm $\\lVert \\theta - \\theta_0 \\rVert_2$ set in the running text.`,
      );
      out.push(`\n$$\n\\mathcal{L}(m\\odot\\theta) = \\frac{1}{n}\\sum_{i=1}^{n} \\ell\\bigl(f(x_i; m\\odot\\theta), y_i\\bigr) + \\lambda\\,\\lVert m\\odot\\theta\\rVert_2^2\n$$\n`);
      out.push(
        `A second paragraph follows, again synthetic, referring back to [[#^claim-${k}]] and forward to [[Synthetic companion|the companion note]]. ` +
          `It mentions <span style="color:teal">a coloured phrase</span>, a ==highlighted phrase== and a footnote.[^n${k}${j}] ` +
          `Sentences of this kind are repeated so that the reading reaches a realistic length of several thousand words without carrying any claim about the paper itself.\n`,
      );
    }
    out.push(`D:: Synthetic deduction ${k + 1}: the inequality below is used only to exercise display mathematics. ^claim-${k}\n`);
    out.push(`$$\n\\begin{aligned}\n\\lVert m\\odot\\theta_T - \\theta_T \\rVert_2 &\\le \\sqrt{d - \\lVert m\\rVert_0}\\,\\max_i |\\theta_{T,i}| \\\\\n&\\le \\sqrt[3]{d}\\,\\epsilon\n\\end{aligned}\n$$\n`);
    out.push(`> [!note] Synthetic callout ${k + 1}\n> A callout with a list:\n>\n> - first point with $\\alpha_${k}$\n> - second point\n`);
    if (k % 3 === 0)
      out.push(`| Quantity | Symbol | Synthetic value |\n|---|---|---|\n| Sparsity | $s$ | ${(0.1 * (k + 1)).toFixed(1)} |\n| Width | $w$ | ${64 * (k + 1)} |\n| Matrix | $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$ | — |\n`);
    if (k === 2) out.push(`![[synthetic-figure.png]]\n`);
    if (k === 4) out.push("```python\n# synthetic code block\nmask = abs(theta) > threshold\n```\n");
    out.push(`- Q:: Synthetic open question ${k + 1}?\n- H:: Synthetic hypothesis ${k + 1}.\n`);
  });
  out.push("POST::\nSynthetic closing reflection.\n");
  for (let k = 0; k < topics.length; k++) for (let j = 0; j < 3; j++) out.push(`[^n${k}${j}]: Synthetic footnote ${k + 1}.${j + 1}.`);
  return out.join("\n");
}

const medium = (title, n) =>
  `# ${title}\n\n${SYN}\n\n` +
  Array.from({ length: n }, (_, i) =>
    `## Part ${i + 1}\n\nA synthetic paragraph about interpolation between two solutions $\\theta_A$ and $\\theta_B$, with the path $\\gamma(t) = (1-t)\\theta_A + t\\theta_B$ and the barrier\n\n$$\n\\max_{t\\in[0,1]} \\mathcal{L}(\\gamma(t)) - \\tfrac12\\bigl(\\mathcal{L}(\\theta_A)+\\mathcal{L}(\\theta_B)\\bigr).\n$$\n\nIt links to [[Synthetic long reading]] and repeats ordinary prose so that the reading has a realistic medium length for layout tests, without describing the paper.\n\n- a list item\n- another list item with **emphasis**\n`,
  ).join("\n");

const overview = (subject) =>
  `${SYN} The paragraph has the length and register of a real overview so that the reader's layout for short generated text can be checked. ` +
  `It names a question, a contribution, a setting and a qualification in turn, each as a placeholder sentence about ${subject}. ` +
  "A real overview would paraphrase the paper's abstract and cite it; this one cites nothing and claims nothing. " +
  "The second paragraph exists to show paragraph spacing.\n\n" +
  "Placeholder sentences continue here, at a comfortable length, so that the box, the notice and the provenance disclosure can be judged together on desktop, tablet and phone.";

const bodies = {
  "capacity-notes": "## A question about capacity\n\nThis synthetic concept note exercises the reader.\n\n## A comparison\n\nCompare the linked papers.\n\n## Open questions\n\nWhich examples would clarify this idea?\n",
  "capacity-overview": "This synthetic overview exercises the concept reader and its source disclosure.\n",

  "lth-notes": longNote(),
  "lth-overview": overview("a pruning hypothesis"),
  "lmc-notes": medium("Synthetic companion", 6),
  "lmc-notes-2": medium("Synthetic second note", 2),
  "ntk-curated": medium("Synthetic curated reading", 5),
  "rethinking-generalization-overview": overview("generalization experiments"),
};

const today = "2026-11-28";
const base = (id, target, kind, title) => ({
  id,
  ...target,
  kind,
  title,
  file: `tests/fixtures/readings/${id}.md`,
  digest: sha(bodies[id]),
  words: words(bodies[id]),
  authorship: {},
  source: { inspection: "not-stated", consulted: [] },
  review: { scientific: "not-reviewed" },
  publication: { status: "approved", approved: today, by: "Fixture" },
});
const gen = { tool: "Fixture generator", model: "none (synthetic text)", date: today, method: "Written by hand for automated tests." };
const readings = [
  { ...base("capacity-notes", { concept: "capacity" }, "author", "Synthetic capacity note"), authorship: { author: "Fixture Author" } },
  {
    ...base("capacity-overview", { concept: "capacity" }, "overview", "AI overview"),
    source: { inspection: "abstract", consulted: [{ label: "arXiv abstract 1611.03530", url: "https://arxiv.org/abs/1611.03530" }] },
    generated: gen,
  },
  { ...base("lth-notes", { paper: "lth" }, "author", "Synthetic long reading"), authorship: { author: "Fixture Author" }, updated: today, aliases: ["Synthetic long reading"] },
  {
    ...base("lth-overview", { paper: "lth" }, "overview", "AI overview"),
    authorship: { assistance: "Synthetic placeholder for an AI overview" },
    source: { inspection: "abstract", consulted: [{ label: "arXiv abstract 1803.03635", url: "https://arxiv.org/abs/1803.03635" }] },
    generated: gen,
  },
  { ...base("lmc-notes", { paper: "lmc" }, "author", "Synthetic companion"), authorship: { author: "Fixture Author" }, source: { inspection: "full-text", consulted: [] }, review: { scientific: "author-reviewed", date: today }, aliases: ["Synthetic companion"] },
  { ...base("lmc-notes-2", { paper: "lmc" }, "author", "Synthetic second note"), authorship: { author: "Fixture Author" }, aliases: ["Synthetic second note"] },
  {
    ...base("ntk-curated", { paper: "ntk" }, "curated", "Synthetic curated reading"),
    authorship: { author: "Fixture Author", assistance: "First draft generated by a fixture generator, then revised" },
    source: { inspection: "full-text", consulted: [{ label: "arXiv 1806.07572", url: "https://arxiv.org/abs/1806.07572" }] },
    review: { scientific: "author-reviewed", date: today },
    generated: gen,
    curation: { draftDigest: sha("synthetic draft"), revised: today, statement: "Synthetic statement: the fixture author rewrote every section of the generated draft." },
  },
  {
    ...base("rethinking-generalization-overview", { paper: "rethinking-generalization" }, "overview", "AI overview"),
    authorship: { assistance: "Synthetic placeholder for an AI overview" },
    source: { inspection: "abstract", consulted: [{ label: "arXiv abstract 1611.03530", url: "https://arxiv.org/abs/1611.03530" }] },
    generated: gen,
  },
];

await mkdir(path.join(dir, "readings"), { recursive: true });
for (const [id, body] of Object.entries(bodies)) await writeFile(path.join(dir, "readings", id + ".md"), body);
await writeFile(path.join(dir, "readings.json"), JSON.stringify({ readings }, null, 2) + "\n");
console.log(Object.entries(bodies).map(([id, b]) => `${id}: ${words(b)} words`).join("\n"));
