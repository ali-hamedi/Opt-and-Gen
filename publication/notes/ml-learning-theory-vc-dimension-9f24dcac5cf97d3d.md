---
video: ""
tags: [ml/learning-theory, manim]
---

# VC dimension: the proof techniques

<div align="center" style="color:#FF7F50"><b>VC ≥ d: pick ONE set, make all 2ᵈ labellings. VC ≤ d: for EVERY d+1 points name one impossible labelling (Radon / Dudley null vector). params ≠ VC</b></div>

![[ǀEDǀ-VC-dimension.excalidraw]]

▶ video · companion pdf · 5:42 · deep dive (15 pp) · ↳ [[Model Complexity Measures]]

## definitions
$\mathcal H$ <u>shatters</u> $S$ if every one of the $2^{|S|}$ labellings of $S$ is realized by some $h\in\mathcal H$
$\text{VC}(\mathcal H)$ = size of the largest shattered set

## two proofs, opposite quantifiers
- **VC ≥ d**: $\exists$ ONE set of $d$ points, $\forall$ labellings $\exists h$ -> YOU choose the nicest set
- **VC ≤ d**: $\forall$ sets of $d+1$ points, $\exists$ ONE labelling no $h$ makes -> the OPPONENT chooses; you need a recipe that kills every set

## lines in the plane: VC = 3
≥ 3: 3 points in general position, all 8 labellings separable
≤ 3: any 4 points fail -> 2 cases: XOR (convex position, hulls of the diagonals cross) or one point inside the triangle of the others
	**Radon**: any $d+2$ points in $\mathbb R^d$ split into 2 groups whose convex hulls intersect -> label them +/− -> no halfspace works
	-> $\text{VC}(\text{halfspaces in }\mathbb R^d) = d+1$

## the linear-algebra recipe (Dudley)
$h = \text{sign}(f)$, $f$ in a $d$-dim vector space $\mathcal F$ -> for $d+1$ points the vectors $(f(x_1),\dots,f(x_{d+1}))$ span ≤ $d$ dims
	-> $\exists\,a\ne0$ with $\sum_i a_i f(x_i) = 0$ for all $f$ -> labelling $\text{sign}(a_i)$ is impossible -> $\boxed{\text{VC} \le d}$

## params ≠ VC
$\text{sign}(\sin\omega x)$: ONE parameter, VC = ∞ (crank ω high enough to fit any labelling of well-chosen points)

## break it
`COLLINEAR = True`: 3 points on a line -> lines realize only 6/8; (+,−,+) and (−,+,−) fail (middle point trapped, like intervals)
	lifted points $(x_i, 1)$ are dependent with weights (1, −2, 1) -> Dudley's recipe gives exactly the 2 missing labellings
	still VC(lines) = 3: the lower bound is an ∃
