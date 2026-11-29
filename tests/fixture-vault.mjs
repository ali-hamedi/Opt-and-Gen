// A synthetic Obsidian vault for automated tests and screenshots. Every note
// was written for this fixture; none comes from a real vault.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const NOTES = {
  "ML/Generalization/Mode connectivity.md": "# Mode connectivity\nTwo minima are linearly connected when the loss stays low along the segment between them. Related: [[Lottery tickets]].\n",
  "ML/Generalization/Overparameterization.md": "# Overparameterization\nModels with more parameters than examples. See [[Gradient descent]] and [[Lottery tickets]].\nPOST::\nThe question in [[Mode connectivity]] remains open.\n",
  "ML/Optimization/Gradient descent.md": "---\ntags: [optimization]\n---\n# Gradient descent\nThe update is $\\theta_{t+1} = \\theta_t - \\eta \\nabla L(\\theta_t)$. It uses [[Norms]] and [[Convexity]].\n\nQ::\nDoes the step size $\\eta$ interact with [[Overparameterization]]?\n\n- H:: Wider networks tolerate larger steps; compare [[Mode connectivity]].\n+ D:: A plus-bullet deduction linking [[Convexity]].\n1. C:: A numbered connection to [[Lottery tickets]].\n2) A:: A parenthesis-numbered disagreement.\n> PRE:: A quoted expectation.\n\n%% Q:: A private comment that must not count, linking [[Hidden comment target]] %%\n\n```\nH:: code is not a marker [[Code target]]\n```\n\n![[Norms]]\n![[diagram.png]]\nSee also [[Missing note]].\n",
  "Math/Analysis/Convexity.md": "# Convexity\nA function is convex when $f(\\lambda x + (1-\\lambda) y) \\le \\lambda f(x) + (1-\\lambda) f(y)$.\nO:: Convex objectives have no spurious local minima; see [[Gradient descent]].\n",
  "Math/Linear algebra/Matrices.md": "# Matrices\nA matrix $A \\in \\mathbb{R}^{m \\times n}$. See [[Vector norm]] for the induced norm.\n",
  "Math/Linear algebra/Norms.md": "---\ntags: [mathematics, fixture]\naliases: [Vector norm]\n---\n# Euclidean norm\nFor a vector $x \\in \\mathbb{R}^n$, its Euclidean norm is\n\n$$\\lVert x \\rVert_2 = \\sqrt{\\sum_{i=1}^{n} x_i^2}.$$\n\n## Example\nThe vector $(3,4)$ has norm $5$.[^1] Norms appear in [[Gradient descent]] and in [[Matrices]].\n\n## Example\nA matrix acts on vectors: $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}\\begin{pmatrix} x \\\\ y \\end{pmatrix}$.\n\n$$\\begin{aligned} f(x) &= \\tfrac{1}{2}\\lVert Ax - b \\rVert_2^2 \\\\ \\nabla f(x) &= A^\\top (Ax - b) \\end{aligned}$$\n\n$$\\lim_{n \\to \\infty} \\left(1 + \\frac{1}{n}\\right)^n = e, \\qquad \\int_0^\\infty e^{-x}\\,dx = 1, \\qquad \\sqrt[3]{27} = 3.$$\n\n[^1]: By the Pythagorean theorem.\n\n<script>window.privateTestFailure=true</script>\n<svg><path d=\"M0 0\"/></svg>\n[Unsafe](javascript:void(0))\n",
  "Opt-research/notes/Orphan.md": "# Orphan\nA note with no links in either direction.\n",
  "Opt-research/papers/A note with an exceptionally long title that should wrap gracefully in every column of the workspace.md": "# Long title\nLinks to [[Lottery tickets]].\n",
  "Opt-research/papers/Lottery tickets.md": "---\ntags: [paper]\n---\n# Lottery tickets\nA synthetic reading note with a very long title-like first heading that tests wrapping in narrow columns.\n- Q:: Which subnetworks train in isolation? [[Overparameterization]]\n",
  "Opt-research/notes/Start here.md": "# Start here\nA synthetic vault used only by automated tests. See [[Norms]], [[Gradient descent]] and [[Overparameterization]].\n",
};

export async function writeVault(dir) {
  for (const [file, body] of Object.entries(NOTES)) {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await writeFile(path.join(dir, file), body);
  }
  return dir;
}
