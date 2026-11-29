---
video: ""
tags: [math/linear-algebra, manim]
---

# PCA: the direction of the widest shadow

<div align="center" style="color:#FF7F50"><b>PC1 = direction of widest shadow = least squared error = top eigenvector of C</b></div>

![[ǀEDǀ-PCA-widest-shadow.excalidraw]]

▶ video · companion pdf · 5:24 · episode 01 · my own notes: [[PCA]]

## the hook
60 points, 2 numbers each; keep only ONE number per point -> which?
	keep $x_1$: spread 2.20; keep $x_2$: 1.00; but the cloud is tilted -> better single number than either coordinate?

## the whole argument
1. center the data; unit direction $\hat u$ turns each point into its shadow $\vec x\cdot\hat u$; spread = $\text{avg}[(\vec x\cdot\hat u)^2]$
2. Pythagoras: $|\vec x|^2 = (\vec x\cdot\hat u)^2 + r^2$; left side ignores $\hat u$ ->
	<u>max kept spread = min lost squared error</u> (same line!)
3. spread $= \hat u^\top C\,\hat u$, $C = \text{avg}[\vec x\vec x^\top]$ -> maximized by the top eigenvector:
$$\max_{|\hat u|=1}\hat u^\top C\hat u \;\Rightarrow\; \boxed{C\hat u = \lambda_1\hat u}$$
	at the peak $C\hat u \parallel \hat u$: C doesn't turn it, only stretches; max value = $\lambda_1$

spin the line: spread peaks at 31.7°, keeps 92%; minimum (⊥) = $\lambda_2$ = PC2

## break it
`FEATURE_SCALE = [3.0, 1.0]` (same data, $x_1$ in other units) -> PC1 jumps 31.7° → 10.5°, "keeps" 98%
	PCA is NOT scale-invariant -> standardize features (or use the correlation matrix) on mixed units
