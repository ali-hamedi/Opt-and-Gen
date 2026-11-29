---
video: ""
tags: [ml/computing, manim]
---

# Tensors: axis bookkeeping

<div align="center" style="color:#FF7F50"><b>index picks, reduce deletes, broadcast copies; matmul = broadcast · multiply · sum the shared axis; einsum writes it</b></div>

![[ǀEDǀ-Tensors.excalidraw]]

▶ video · companion pdf · 5:08 · → [[NumPy broadcasting]]

## the hook
`x.shape = (2, 3, 4)` -> shape of `x.sum(dim=1)`? which numbers come out?
	can't answer instantly -> every `(B, H, T, T)` in a paper is noise

## the 4 rules
1. **index**: one coordinate per axis; fixing an index removes that axis -> `x[1]`: (3, 4)
2. **reduce**: the axis you sum/mean/max over disappears -> (2,3,4) → (2,4); `keepdim=True` leaves size 1
3. **broadcast**: align shapes on the RIGHT; equal -> pair up; size-1 or missing -> copied (virtually); else shape error
4. **matmul** = broadcast, multiply, sum the shared axis:
$$C_{ik} = \sum_j A_{ij}B_{jk}:\quad (2,3,1)\cdot(1,3,4) \to (2,3,4) \xrightarrow{\ \sum_j\ } (2,4)$$
	`einsum('ij,jk->ik')`: letters missing on the right are SUMMED
	attention scores: `einsum('bhqd,bhkd->bhqk')` -> (B, H, T, T)

## break it
bias for a (3,4) matrix:
	(4,) -> per column ✓
	(3,1) -> per ROW, silently, no error ✗
	(3,) -> right-aligned 4 vs 3 -> shape error
the dangerous case is the one that WORKS -> when a shape "works" but numbers look wrong, check which axis got copied
