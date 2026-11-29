---
video: ""
tags: [math/differential-equations, manim]
---

# Heat flow on a graph (why GNNs over-smooth)

<div align="center" style="color:#FF7F50"><b>x ← (I − εL)x fades mode k by (1 − ελₖ): wiggles die first, v₂ lingers, v₁ (the average) never dies; a GNN layer = one tick</b></div>

![[ǀEDǀ-Graph-heat-flow.excalidraw]]

▶ video · companion pdf · 5:29 · part 2 of [[Graph Laplacian]]

## the hook
same 16 people, each with a temperature; every tick each node moves a little toward its neighbours -> contrasts melt, eventually everyone equal
	which patterns melt first? what's the last thing standing? (= GCN over-smoothing)

## the whole argument
1. $x_i \leftarrow x_i + \varepsilon\sum_{j\sim i}(x_j - x_i)$; that sum is $-(Lx)_i$ -> one tick:
$$x \leftarrow (I - \varepsilon L)\,x$$
2. eigenvector: $(I-\varepsilon L)v_k = (1-\varepsilon\lambda_k)v_k$ -> the tick RESCALES it, never mixes modes
3. $x = \sum c_kv_k$ -> $c_k(t) = (1-\varepsilon\lambda_k)^t c_k(0) \approx e^{-\varepsilon\lambda_kt}c_k(0)$
	big λ (wiggly) dies fast; $v_1$ ($\lambda_1 = 0$, the average) never dies; $v_2$ last to go, after ~$1/(\varepsilon\lambda_2)$ ticks
	video: ε = 0.1, factors 1.00 / 0.97 / 0.84 / 0.81 … 0.275, $\tau_2 \approx 34$ ticks
4. GCN layer multiplies by $\hat A = I - \tilde L$ (normalized, ε = 1)
	few layers = low-pass filter = denoise ✓ (0/3/30/300 layers: community gap 0.55 → 5.4e−5)
	many layers shrink the representation toward the stationary mode on each connected component, assuming the remaining mode multipliers have magnitude below one. For unnormalized heat flow the stationary mode is constant. For symmetric GCN normalization with self-loops it is proportional to $\sqrt{\hat d_i}$ on node $i$, so the surviving features differ by degree scaling.

## as a differential equation
ticks → continuous time ($\varepsilon \to 0$):
$$\frac{dx}{dt} = -Lx \quad\Rightarrow\quad \boxed{x(t) = \sum_k c_k\,e^{-\lambda_kt}\,v_k}$$
	= the **heat equation** on a graph ($\partial_t u = \Delta u$, with $-L$ the discrete Laplacian)
	recipe for ANY linear ODE $x' = Ax$: diagonalize -> each eigen-direction evolves alone as $e^{\lambda t}$
	the 1-D version is $z' = az$ -> [[Euler's formula]]; the tick $x \leftarrow (I-\varepsilon L)x$ = forward Euler method

## break it
`EPS = 0.35` (> $2/\lambda_{max} = 2/7.25 = 0.276$) -> wiggliest mode × (1 − 0.35·7.25) = −1.54 per tick: flips sign AND grows -> 600 after 20 ticks, $10^{13}$ after 80
	the LARGEST eigenvalue sets the speed limit = learning rate too big for the sharpest direction of a loss ($\eta < 2/\lambda_{max}$ of the Hessian)
