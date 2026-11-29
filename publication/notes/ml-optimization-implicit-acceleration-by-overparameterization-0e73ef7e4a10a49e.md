---
video: ""
tags: [ml/optimization, paper, manim]
---

# Implicit acceleration by overparameterization: depth is an optimizer you didn't ask for

<div align="center" style="color:#FF7F50"><b>w = a·b adds NOTHING to what the model can express --> but gradient descent on (a,b) moves w with a different, state-dependent geometry --> ẇ = −N|w|^(2−2/N)·g --> adaptive LR + momentum-like push, for free</b></div>

> [!abstract] the flow
> same function class → factorize $W = W_N\cdots W_1$ → loss landscape turns **nonconvex** (saddle + a whole hyperbola of minima) → gradient flow on the factors = gradient flow on $W$ with a **preconditioner** → scalar case: speed factor $N|w|^{2-2/N}$ → matrix case: left warp · $\nabla L$ · right warp → fast when weights are big, slow near zero → depth helps on some losses ($\ell_4$), hurts on others ($\ell_2$)

![[ǀEDǀ-Implicit-acceleration-by-overparameterization.excalidraw]]

▶ video · companion pdf · 6:52 · deep dive (14 pp) · paper: Arora, Cohen, Hazan 2018 · ← [[Conditioning and preconditioning]] · ↔ [[SGD momentum and Adam]] · ↔ [[NTK - tangent features]] · ↔ [[Gram matrix]]

## the hook
i read this one and understood the *story*, not the math. the story: take a linear model $y = Wx$, replace $W$ by $W_N W_{N-1}\cdots W_1$ --> **no new function can be expressed** (a product of matrices is still a matrix) --> yet gradient descent gets FASTER. (WHY THE FUCK?)

the race, computed by me (numpy, best step size per depth from a grid search, stop at loss $<10^{-6}$):

| loss | depth 1 | depth 2 | depth 3 |
|---|---|---|---|
| $\ell_4$: $\tfrac14\sum(w_i-y_i)^4$ | **515** | **151** | **92** (5.6× fewer) |
| $\ell_2$: $\tfrac12\sum(w_i-y_i)^2$ | 3 | 8 | 13 (depth SLOWER) |

($y=(2,\,0.5)$, start $(0.1,0.1)$, balanced init, tuned $\eta$ = 0.485 / 0.627 / 0.551 for $\ell_4$)

> [!question]- the question i actually asked: "does turning 1 W into 10 W's accelerate it?"
> ==not universally.== depth acts as a **state-dependent preconditioner**. it helps on $\ell_4$-type ill-conditioned landscapes once $|w|\gtrsim1$, it HURTS near a zero init (the factor is tiny there), it costs a bit on $\ell_2$, and every step is $N$ matmuls instead of 1.

## 1. the landscape picture (video scenes 2–3)
one weight, loss $\ell(w)=\tfrac12(w-1)^2$ --> a parabola, convex, one minimum.
now let $w = a\cdot b$:
$$L(a,b) = \tfrac12\big(ab - 1\big)^2$$
--> morph it: $L_s = \tfrac12\big((1-s)a + s\,ab - 1\big)^2$, $s: 0\to1$
	$s=0$: depends on $a$ only --> a TROUGH, convex, a line of minima $a=1$ ($b$ free)
	$s=1$: nonconvex. minima = the hyperbola $ab=1$ (two branches, infinitely many points), and a ==saddle at the origin==
		Hessian of $L$ at $(0,0)$ has eigenvalues $+1$ and $-1$ (the $-ab$ cross term)
	***all those minima are the SAME function*** $w=1$ --> one minimum in $w$-space, a whole curve in factor-space

> [!info] where the ball goes (gradient flow $\dot a=-b(ab-1),\ \dot b=-a(ab-1)$)
> - balanced start $(0.15,0.15)$ --> creeps (the saddle is almost flat) --> slides along the diagonal to $(1,1)$
> - unbalanced start $(1.5,\,0.05)$ --> ends at $(1.621,\,0.617)$. same $w=1$, different minimum
> - why: $\frac{d}{dt}(a^2-b^2)=2a\dot a-2b\dot b=-2ab\,g+2ab\,g=0$ --> $a^2-b^2$ is **conserved** (here $=2.2475$ forever) --> the paths are hyperbolas, and the START picks which minimum you land on

## 2. the scalar derivation, 4 lines
$w=ab$, $g=\ell'(w)$:
1. $\dot a = -\partial_a L = -b\,g$ , $\dot b = -a\,g$
2. product rule: $\dot w = \dot a\,b + a\,\dot b = -(a^2+b^2)\,g$
3. balanced ($a^2=b^2$) $\Rightarrow$ $a^2=b^2=|w|$ $\Rightarrow$ $\boxed{\dot w = -2|w|\,g}$
4. $N$ factors, each $|a_i|=|w|^{1/N}$: every term has $\prod_{j\ne i}a_j=|w|^{(N-1)/N}$, squared and summed over $i$:
$$\boxed{\dot w = -N\,|w|^{\,2-2/N}\; g}$$
	$N=1$: factor 1 = plain GD. $N>1$: the "learning rate" depends on WHERE $w$ is

| $\lvert w\rvert$ | 0.01 | 0.5 | 1 | 2 |
|---|---|---|---|---|
| $N=1$ | 1 | 1 | 1 | 1 |
| $N=2$ | 0.02 | 1.0 | 2.0 | 4.0 |
| $N=3$ | 0.0065 | 1.19 | 3.0 | 7.56 |
| $N=10$ | 0.0025 | 2.87 | 10 | 34.8 |

	$N=10$: a **13,863×** spread between $|w|=0.01$ and $|w|=2$ --> an adaptive learning rate that nobody put there
	↳ slow when small, FAST when big (like a self-tuning step size; compare [[SGD momentum and Adam]], which adapts per coordinate from gradient history, not from the parameter size)

## 3. the matrix version (video scene 5), read piece by piece
$W_e = W_N\cdots W_1$ (the end-to-end matrix). each layer does its own GD: $\dot W_j = -(W_N\cdots W_{j+1})^{\top}\,\nabla L\,(W_{j-1}\cdots W_1)^{\top}$
--> product rule on $W_e$:
$$\dot W_e=\sum_j (W_N\cdots W_{j+1})\,\dot W_j\,(W_{j-1}\cdots W_1) = -\sum_j \underbrace{A_jA_j^{\top}}_{\text{layers above}}\;\nabla L\;\underbrace{B_j^{\top}B_j}_{\text{layers below}}$$
a messy sandwich --> unless the layers are **balanced**:
$$W_{j+1}^{\top}W_{j+1} = W_jW_j^{\top}$$
	↳ [[Gram matrix]] of each layer's input = Gram matrix of the next layer's output; "neighbours agree"
	↳ ==conserved by the flow== (the matrix cousin of $a^2-b^2$: $\frac{d}{dt}(W_{j+1}^\top W_{j+1}-W_jW_j^\top)=0$ with no weight decay) --> true at init, true forever
	↳ near-zero init makes it approximately true (the paper's assumption, eq. 7)

with the SVD $W_e = U\Sigma V^\top$ and balanced layers $W_j = R_j\,\Sigma^{1/N}R_{j-1}^\top$ the inner rotations $R$ cancel: layers above give $A_jA_j^\top=(W_eW_e^\top)^{(N-j)/N}$, layers below give $B_j^\top B_j=(W_e^\top W_e)^{(j-1)/N}$. re-index $k=j-1$:
$$\boxed{\dot W_e = -\sum_{k=0}^{N-1}\;\color{#4f9bff}{(W_eW_e^{\top})^{k/N}}\;\color{#FF7F50}{\nabla L}\;\color{#3ecf8e}{(W_e^{\top}W_e)^{(N-1-k)/N}}}$$
this is Theorem 1 (eq. 8). read it like a sentence:
- **left warp** (output side) · **the gradient** · **right warp** (input side)
- the two exponents ALWAYS add to $(N-1)/N$
- $N=1$: one term, $\nabla L$ itself. $N=3$: exponents $0+\tfrac23,\ \tfrac13+\tfrac13,\ \tfrac23+0$
- scalar check: $\sum_k |w|^{2k/N}|w|^{2(N-1-k)/N}=N|w|^{2-2/N}$ ✓ same as §2
- i checked the formula numerically against the exact product-rule flow with random balanced factors, $N=2,3,4$: max error $\sim10^{-15}$

> [!warning] why balance matters (same function, different speed)
> $N=2$, $W=I$ both ways:
> - $(W_2,W_1)=(I,I)$: $\dot W=-(1+1)\nabla L = -2\nabla L$
> - $(W_2,W_1)=(100I,\,0.01I)$: $\dot W=-(10^4+10^{-4})\nabla L\approx-10000\,\nabla L$
> same $W$, **5000× different speed**. the formula is a statement about balanced factors; unbalanced init is a different optimizer

## 4. what the preconditioner does, in plain words (scene 6)
single output ($W$ is a row vector), Claim 2:
$$\dot W = -\|W\|^{2-2/N}\Big(\nabla L + (N-1)\,\mathrm{Pr}_W\nabla L\Big)$$
- $\|W\|^{2-2/N}$ = the **adaptive learning rate** (big weights → big steps)
- $(N-1)\,\mathrm{Pr}_W\nabla L$ = the part of the gradient ALONG the current $W$ gets amplified $N$-fold ($1+(N-1)$), the part across it keeps weight 1
	--> "keep going the way you've been going" = ==momentum-like, with no velocity stored anywhere== (because $W$ itself is the memory of the path from the origin)
- numbers: $W=(1.5,0.5)$, $\nabla L=(-0.3,-0.9)$, $N=3$: $\|W\|=1.58$, factor $\|W\|^{4/3}=1.84$, the step is **3.63×** longer than the plain one and tilted toward $W$
- never uphill (PSD): $\langle\nabla L,\dot W\rangle=-\|W\|^{2-2/N}\big(\|\nabla L\|^2+(N-1)\langle\nabla L,\hat W\rangle^2\big)\le0$
- Claim 1 (matrix case): eigenvalues of the preconditioner $\sum_k\sigma_r^{2k/N}\sigma_{r'}^{2(N-1-k)/N}$ --> directions where $W$ is already strong (big singular values) are boosted most
- **Theorem 2**: this vector field is not the gradient of ANY function of $W$ ($N>2$; $N=2$ needs extra assumptions) --> ==no regularizer / modified loss reproduces it== --> unlike momentum-ish tricks it is not "a different objective", it is a different dynamics

↔ compare [[Conditioning and preconditioning]]: a preconditioner $P$ turns $\dot w=-\nabla L$ into $\dot w=-P\nabla L$. here $P$ is not fixed, it depends on $W$ itself --> a **state-dependent** preconditioner, written in the language of the layers

## 5. the race, and WHY (scene 7)
$\ell_4$ with 2 coordinates, $y=(2,0.5)$: coordinate 1 is far, coordinate 2 is close
- depth 1: the step size is capped by the early, steep part (coordinate 1). coordinate 2 then crawls: $(w_2-0.5)^3$ vanishes cubically near its optimum, a flat floor --> 515 iterations
- depth 3: the layers couple the two coordinates through $W_1\in\mathbb R^{1\times2}$ and the scalar factors. as $\|w\|$ grows the effective step grows with it, and the along-$w$ amplification carries the slow coordinate --> 92 iterations
- $\ell_2$: no flat floor, curvature is already uniform. the extra geometry has nothing to fix and costs a little --> depth 1/2/3 = 3/8/13

> [!bug] traps (all real)
> 1. **near-zero init freezes deep nets**: $N=10$, $|w|=0.01$: speed factor $0.0025$. the paper's depth-8 net sat stuck after 100K iterations, and ==identity init== fixed it
> 2. **$\ell_2$ gets slightly slower** (3 → 13)
> 3. each step costs $N$ matmuls: 92 steps of depth 3 $\approx$ 276 layer-steps, so compare **wall-clock**, not iterations
> 4. in my toy even from $10^{-3}$ init depth 3 still wins (201 vs 715 iters) --> the freeze is real but depends on $N$ and the init scale
> 5. the theory assumes small $\eta$ (gradient flow), balanced init, no weight-decay interference. eq. 10 is the discrete version

## where in ML
```python
# depth-N linear net: the end-to-end W is a product, the optimizer sees N matrices
Ws = [torch.nn.Parameter(torch.eye(d)) for _ in range(N)]   # identity init = balanced, avoids the freeze
W = functools.reduce(lambda A, B: B @ A, Ws)                  # W_N ... W_1
loss = ((x @ W.T - y)**4).mean()                               # try **2 too
```
- identity (or orthogonal) init of deep linear nets = the "balanced" assumption made true
- [[Gram matrix]] view of balance: $W_{j+1}^\top W_{j+1}=W_jW_j^\top$
- for the lit review (Section 3.1): ==factorizing $W$ changes which end-to-end directions GD amplifies, while expressivity $\mathcal H$ is held fixed. parameterization changes DISCOVERY through optimization geometry==
- [[NTK - tangent features]]: here the width does not matter (paper §5), only depth does; the kernel picture is a different lens on the same "same function, different dynamics"

## check yourself
> [!question]- why can't a product of matrices express anything new?
> $W_N\cdots W_1$ is just a matrix of shape $n_N\times n_0$, and every such matrix is reachable (with hidden widths $\ge\min(n_0,n_N)$). only the PATH to it changes.

> [!question]- compute $N|w|^{2-2/N}$ for $N=3$, $|w|=0.5$
> $3\cdot0.5^{4/3}=3\cdot0.397=1.19$ (table above)

> [!question]- what is conserved, and what does it buy?
> $a^2-b^2$ (matrix: $W_{j+1}^\top W_{j+1}-W_jW_j^\top$). it makes "balanced" an invariant, so a balanced init gives the clean formula forever; unbalanced starts end at different minima ($(1.62,0.62)$ vs $(1,1)$).

> [!question]- why can no regularizer do this?
> Theorem 2: the field $\|W\|^{2-2/N}(\nabla L+(N-1)\mathrm{Pr}_W\nabla L)$ is not conservative: its line integral around a closed curve is nonzero, but the gradient of any function integrates to $0$ on closed curves.

> [!question]- one-line claim for $\ell_2$ vs $\ell_4$?
> depth helps where the landscape has a flat floor that plain GD crawls on ($\ell_4$: 515 → 92), and costs a little where it is already well-conditioned ($\ell_2$: 3 → 13).

> [!quote] the whole note in 1 line
> a product $W_N\cdots W_1$ expresses nothing new, but GD on it is GD on $W$ with a state-dependent preconditioner: fast when weights are big, frozen near zero.

next promised: the discrete version (eq. 10) vs real SGD noise, and whether Adam already gives you this for free ↔ [[SGD momentum and Adam]]
