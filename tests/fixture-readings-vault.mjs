// A synthetic vault for the reading-matcher tests. Every note body was written
// for this fixture; only paper titles and authors come from the catalogue.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const PROSE =
  "These invented lines record a reader's own thoughts about the paper: what the experiment varies, which comparison looked fragile, and what to check next time the code is rerun. They are long enough to count as a real note rather than a stub, and they contain nothing taken from any real vault.";

export const READING_NOTES = {
  // exact title + author list -> VERIFIED lth
  "Opt-research/papers/Lottery ticket hypothesis.md": `---\ntags: [paper]\nauthors: "Jonathan Frankle, Michael Carbin"\n---\n# The Lottery Ticket Hypothesis: Finding Sparse, Trainable Neural Networks\n${PROSE}\n`,
  // one stray word, four authors with stray spaces -> VERIFIED intrinsic-dimension (near-exact)
  "Opt-research/papers/Intrinsic dimension.md": `---\ntags: [paper]\nauthors: Chunyuan Li,Heerad Farkhoor, Rosanne Liu, and Jason Yosinski\n---\n# Measuring the Intrinsic Dimension of Objective Landscapes Revisited\n${PROSE}\n`,
  // no title, full Elhage et al. list (13 of 16) -> VERIFIED superposition
  "Opt-research/papers/Untitled superposition.md": `---\ntags: [paper]\nauthors:\n  - Nelson Elhage\n  - Tristan Hume\n  - Catherine Olsson\n  - Nicholas Schiefer\n  - Tom Henighan\n  - Shauna Kravec\n  - Zac Hatfield-Dodds\n  - Robert Lasenby\n  - Dawn Drain\n  - Carol Chen\n  - Roger Grosse\n  - Sam McCandlish\n  - Jared Kaplan\n---\n${PROSE}\n`,
  // frontmatter and title only -> VERIFIED random-tickets, stub
  "Opt-research/papers/Random tickets.md": `---\ntags: [paper]\nauthors: "Jingtong Su ,Yihang Chen, Tianle Cai"\n---\n# Sanity-Checking Pruning Methods: Random Tickets can Win the Jackpot\n`,
  // resembles computation-superposition but other authors, not in the catalogue -> UNMATCHED + nearest
  "Opt-research/papers/Lookalike.md": `---\ntags: [paper]\nauthors: Ada Fictional, Bo Imaginary\n---\n# Computation in Superposition: Toy Mechanics\n${PROSE}\n`,
  // concept note, no authors -> never VERIFIED, not a paper note
  "Opt-research/notes/Lottery Ticket Hypothesis.md": `---\ntags: [concept]\n---\n# Lottery Ticket Hypothesis\nA concept page. It links to [[Lottery ticket hypothesis]] and mentions sparse trainable subnetworks.\n`,
  // arXiv id only in the body -> must not match lmc by identifier
  "Opt-research/papers/Reading list.md": `---\ntags: [paper]\nauthors: Pat Nobody\n---\n# Reading list on loss landscapes\nSee arXiv 1912.05671 for the related result. ${PROSE}\n`,
  // two notes for lmc: exact title and authors ...
  "Opt-research/papers/LMC notes.md": `---\ntags: [paper]\nauthors: [Jonathan Frankle, Gintare Karolina Dziugaite, Daniel M. Roy, Michael Carbin]\n---\n# Linear Mode Connectivity and the Lottery Ticket Hypothesis\n${PROSE} See [[Lottery ticket hypothesis]] and ![[figure.png]].\n`,
  // ... and an identifier in frontmatter
  "Opt-research/papers/LMC second pass.md": `---\ntags: [paper]\nurl: https://arxiv.org/abs/1912.05671v2\n---\n# Second pass on stability\n${PROSE} Inline math $a+b$ and\n$$x^2$$\n`,
  "Math/Kernel notebook.md": `---\naliases: [NTK]\n---\n# Kernel notebook\n${PROSE}\n`,
  "ML/Feature superposition.md": `# Feature superposition\n${PROSE}\n`,
  "Math/Notes about benign overfitting.md": `# Notes about benign overfitting\n${PROSE}\n`,
  "Math/Misc.md": `---\ntags: [NTK]\n---\n# Misc\n[[Neural tangent kernel]]\n${PROSE}\n`,
  ...Object.fromEntries(["Section1", "HANDOFF draft", "Claude notes", "Paper-3", "SANDBOX", "The paper",
    "reflections/x", "reading-companions/x", "experiments/x"].map(name =>
    [`Opt-research/${name}.md`, `# NTK\n${PROSE}\n`])),
  // hidden folder: skipped
  ".obsidian/x.md": `---\ntags: [paper]\nauthors: Jonathan Frankle, Michael Carbin\n---\n# The Lottery Ticket Hypothesis: Finding Sparse, Trainable Neural Networks\n${PROSE}\n`,
};

export async function writeReadingsVault(dir) {
  for (const [file, body] of Object.entries(READING_NOTES)) {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await writeFile(path.join(dir, file), body);
  }
  return dir;
}
