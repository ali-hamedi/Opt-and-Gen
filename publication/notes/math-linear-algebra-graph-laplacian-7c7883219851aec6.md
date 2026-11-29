---
video: ""
tags: [math/linear-algebra, manim]
---

# Graph Laplacian: cutting a graph with an eigenvector

<div align="center" style="color:#FF7F50"><b>E = Σ(xᵢ−xⱼ)² = xᵀLx; the constant mode is free and banned; the cheapest allowed mode v₂ (Fiedler) -> its sign = the cut, λ₂ = how hard to cut</b></div>

![[ǀEDǀ-Graph-Laplacian.excalidraw]]

▶ video · companion pdf · 5:37 · → [[Graph heat flow]]

## the hook
16 people, 2 friend groups; split into 2 equal halves cutting as few friendships as possible
	brute force: $\binom{16}{8} = 12{,}870$ fine; 100 people ~$10^{29}$; a million ~$10^{301026}$ -> combinatorial, hopeless
	-> solve it (almost) with ONE eigenvector

## the whole argument
1. label nodes $x_i = \pm1$: $E = \sum_{\text{edges}}(x_i - x_j)^2 = 4\times(\text{edges cut})$ -> best cut = min energy
2. RELAX: $x_i \in \mathbb R$, but $\sum x_i = 0$ (balance: bans the lazy constant) and $\sum x_i^2 = 1$ (bans all-zero)
3. expand the squares:
$$E = x^\top L x,\qquad L = D - A$$
	degrees on the diagonal, −1 per edge; rows sum to 0 -> $L\mathbf 1 = 0$ -> constant vector = eigenvector with $\lambda_1 = 0$
4. $x = \sum_k c_kv_k$ in L's orthonormal eigenbasis -> $E = \sum_k\lambda_kc_k^2$, $\sum c_k^2 = 1$, $c_1 = 0$
	-> min puts ALL budget on $v_2$ (<u>Fiedler vector</u>), $E = \lambda_2$ -> split by sign of $v_2$
	video graph: $\lambda_2 = 0.30$, sign cut = 2 edges = optimum

$\lambda_2$ = <u>algebraic connectivity</u> (0 iff graph disconnected)

## break it
`N_BRIDGES = 8` (everyone gets 1 friend on the other side) -> $\lambda_2$: 0.30 → 1.66 (harder to cut)
	$v_2$ stops meaning "community": concentrates on 2 weakly connected nodes -> 7/9 split, 12 cut edges vs brute-force 8
	spectral cuts are only as good as the bottleneck is REAL; otherwise it finds the cheapest wiggle
