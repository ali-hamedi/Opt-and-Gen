---
video: ""
tags: [ml/computing, manim]
---

# Broadcasting & matmul: is it O(1)?

<div align="center" style="color:#FF7F50"><b>stride 0 makes the VIEW O(1); matmul-by-broadcast = Σₖ outer products = nkm multiplies (stored!); vectorizing lowers depth, not work</b></div>

![[ǀEDǀ-NumPy-broadcasting.excalidraw]]

▶ video · companion pdf · 5:59 · ← [[Tensors]] · ↳ [[Asymptotic Complexity]]

## the hook
3 nested loops: $C = AB$ with $n^3$ multiply-adds; `(A[:,:,None] * B[None]).sum(1)` -> same answer, no loops
	did broadcasting make matmul O(1)? NO

## the whole argument
1. array = flat memory + shape + strides: $(i,j)$ at `base + i·s0 + j·s1`; transpose/slice only edit these integers -> O(1)
	`arange(12).reshape(3,4)`: strides (4,1) elements = (32,8) bytes; `.T` -> (1,4), same memory
2. broadcasting sets a stride to **0**: $(i,j)\mapsto 0\cdot i + j$ forgets $i$ -> one row read as many rows, nothing copied
	`broadcast_to(r, (10**9, 4))`: instant, 32 real bytes posing as 32 GB
3. `A[:,:,None] * B[None]` has shape $(n,k,m)$; slice $k$ = outer product $A_{:,k}\otimes B_{k,:}$:
$$C = \sum_k A_{:,k}\otimes B_{k,:}$$
	ALL $nkm$ multiplies, and the whole cube is STORED (8 GB at n = 1000, vs 8 MB for C)
4. cost exponents: view $n^0$, multiplies $n^3$, just writing C $n^2$ (floor nobody beats); Strassen $n^{2.81}$, record $\omega < 2.372$
5. it FEELS O(1) because it's parallel: work $W \approx 2n^3$, depth $D = 1 + \lceil\log_2k\rceil$
$$T_p \le \frac Wp + D \quad\text{(Brent)}$$
	$p = 10^9$ lanes -> ~13 ticks; $p = 10^4$ -> ~200k ticks = $n^3/p$ again

> vectorizing changes WHO runs the loop and how many steps run at once, never HOW MUCH work there is

## break it
`MATERIALIZE = True` (np.tile instead of broadcast_to): strides (4,1), 12 numbers in memory vs (0,1), 4 numbers
	same values, same shape, printouts identical; the memory strip underneath is not
