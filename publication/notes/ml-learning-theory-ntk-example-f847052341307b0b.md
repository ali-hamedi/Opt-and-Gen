---
tags: [ml/learning-theory, ntk]
---

# NTK: worked example

<div align="center" style="color:#FF7F50"><b>NTK = Gram matrix of the parameter gradients. small net by hand, width-50 net by numpy, and the m→∞ closed form it converges to</b></div>

theory: [[NTK - tangent features]] · paper note: [[NTK]]

## the setup
one hidden layer, scalar input, ReLU, **NTK parameterization**:
$$f_\theta(x) = \frac{1}{\sqrt m}\sum_{j=1}^{m} a_j\,\sigma(w_j x + b_j), \qquad \sigma(u)=\max(u,0), \qquad w_j,b_j,a_j \sim \mathcal N(0,1)$$
parameters $\theta = (w_1..w_m,\ b_1..b_m,\ a_1..a_m) \in \mathbb R^{3m}$

> [!info] definition
> $$\boxed{K_\theta(x,x') = \big\langle \nabla_\theta f_\theta(x),\ \nabla_\theta f_\theta(x') \big\rangle = \sum_{p=1}^{3m} \frac{\partial f(x)}{\partial \theta_p}\frac{\partial f(x')}{\partial \theta_p}}$$
> one feature vector per input ($\varphi(x)=\nabla_\theta f(x)$, the tangent feature) -> K is just their inner product

## derivation
write $u_j = w_j x + b_j$ (pre-activation of unit j on input x), $u'_j$ for x'. chain rule, per unit:
$$\frac{\partial f}{\partial a_j} = \frac{\sigma(u_j)}{\sqrt m}, \qquad \frac{\partial f}{\partial w_j} = \frac{a_j\,\sigma'(u_j)\,x}{\sqrt m}, \qquad \frac{\partial f}{\partial b_j} = \frac{a_j\,\sigma'(u_j)}{\sqrt m}$$
multiply matching entries for x and x', sum over all $3m$ parameters; the $w$ and $b$ terms share $a_j^2\sigma'\sigma'$ and combine into $(xx'+1)$:
$$\boxed{K(x,x') = \frac1m\sum_{j=1}^{m}\Big[\underbrace{\sigma(u_j)\,\sigma(u'_j)}_{\text{output layer } a} \;+\; \underbrace{a_j^2\,\sigma'(u_j)\,\sigma'(u'_j)\,(xx'+1)}_{\text{hidden layer } w,\,b}\Big]}$$

- ==it's an average over units== -> by the LLN, as m → ∞ it converges to an expectation over one random unit -> **deterministic** at init
- the $1/\sqrt m$ in f becomes $1/m$ in K: that's exactly why NTK scaling has a finite limit
- ReLU: $\sigma'(u)=\mathbb 1[u>0]$ -> hidden-layer term only counts units **active on both** inputs (gating)

### the m → ∞ limit (closed form)
$(u,u')$ is bivariate Gaussian with $\operatorname{Var}u = x^2+1$, $\operatorname{Cov}(u,u') = xx'+1$, and $\mathbb E[a^2]=1$. let
$$n=\sqrt{x^2+1},\quad n'=\sqrt{x'^2+1},\quad \cos\vartheta = \frac{xx'+1}{n\,n'}$$
the two Gaussian ReLU integrals (arc-cosine kernels):
$$\mathbb E[\sigma(u)\sigma(u')] = \frac{n n'}{2\pi}\big(\sin\vartheta + (\pi-\vartheta)\cos\vartheta\big), \qquad \mathbb E[\sigma'(u)\sigma'(u')] = \frac{\pi-\vartheta}{2\pi}$$
plug in, using $xx'+1 = nn'\cos\vartheta$:
$$\boxed{K_\infty(x,x') = \frac{n\,n'}{2\pi}\Big(\sin\vartheta + 2(\pi-\vartheta)\cos\vartheta\Big)}$$
check: $x=x'$ -> $\vartheta=0$ -> $K_\infty(x,x) = x^2+1$

## small example by hand (m = 2)
$$w=(1,-1),\quad b=(0,2),\quad a=(1,2), \qquad \text{inputs } x_1 = 1,\ x_2 = -1, \qquad \text{targets } y=(1,0)$$

pre-activations:

| | $u_1 = w_1x+b_1$ | $u_2 = w_2x+b_2$ |
|---|---|---|
| $x_1 = 1$ | 1 (on) | 1 (on) |
| $x_2 = -1$ | −1 (**off**) | 3 (on) |

gradients, all × $\tfrac{1}{\sqrt2}$ (order $w_1,w_2,b_1,b_2,a_1,a_2$):
$$\sqrt2\,\varphi(1) = (1,\ 2,\ 1,\ 2,\ 1,\ 1), \qquad \sqrt2\,\varphi(-1) = (0,\ -2,\ 0,\ 2,\ 0,\ 3)$$
unit 1 is off at $x_2$ -> its whole gradient vanishes there

kernel entries (dot products, × ½):
- $K(1,1) = \tfrac12(1+4+1+4+1+1) = 6$
- $K(-1,-1) = \tfrac12(4+4+9) = 8.5$
- $K(1,-1) = \tfrac12(0 - 4 + 0 + 4 + 0 + 3) = 1.5$

same thing from the boxed formula, $K(1,-1)$: unit 1 gives $0\cdot\ldots = 0$; unit 2 gives $1\cdot3 + 4\cdot1\cdot1\cdot(-1+1) = 3$; average over m=2 -> **1.5** ✓
$$K = \begin{pmatrix} 6 & 1.5 \\ 1.5 & 8.5\end{pmatrix}, \qquad \det = 48.75 > 0 \text{ (PSD, as any Gram matrix)}$$

> [!example] what K is for: one gradient step
> $f = (3/\sqrt2,\ 6/\sqrt2) = (2.121,\ 4.243)$, residual $r = f-y = (1.121,\ 4.243)$
> GD on $\tfrac12\|f-y\|^2$: $\Delta\theta = -\eta J^\top r$, so to first order
> $$\boxed{\Delta f \approx -\eta\,K\,r}$$
> $\eta = 0.01$: predicted $\Delta f = (-0.131,\ -0.377)$; actual step = $(-0.129,\ -0.369)$ -> within 2%
> ==the kernel tells you how a step pushed by one point's error moves the output at the other point==. off-diagonal 1.5 is small -> the points barely affect each other

## width 50 (numpy)
inputs $x = (-2,-1,0,1,2)$, seed 0, m = 50 (150 params)

$K_{50}$ at init:
$$\begin{pmatrix}
3.96 & 2.16 & 0.87 & 0.12 & -0.20\\
2.16 & 1.69 & 0.87 & 0.31 & 0.06\\
0.87 & 0.87 & 0.99 & 0.96 & 1.12\\
0.12 & 0.31 & 0.96 & 2.06 & 3.06\\
-0.20 & 0.06 & 1.12 & 3.06 & 5.35
\end{pmatrix}
\quad\text{vs}\quad
K_\infty = \begin{pmatrix}
5 & 2.85 & 0.97 & 0.08 & -0.25\\
2.85 & 2 & 0.91 & 0.32 & 0.08\\
0.97 & 0.91 & 1 & 0.91 & 0.97\\
0.08 & 0.32 & 0.91 & 2 & 2.85\\
-0.25 & 0.08 & 0.97 & 2.85 & 5
\end{pmatrix}$$
- relative error $\|K_{50}-K_\infty\|_F / \|K_\infty\|_F$ = **15.6%**
- eigenvalues: $K_{50}$ (7.55, 5.53, 0.68, 0.19, 0.09) vs $K_\infty$ (7.26, 6.76, 0.71, 0.17, 0.11) -> spectrum shape already right
- $K_\infty$ is symmetric under $x \to -x$; $K_{50}$ isn't -> finite-width noise breaks the symmetry
- diagonal $= x^2+1$ in the limit -> far inputs have bigger tangent features -> they get learned faster

### width sweep (10 seeds, full-batch GD to loss ≈ 0, lr = 0.5/λ_max)

| m | init error vs $K_\infty$ | kernel change during training |
|---|---|---|
| 10 | 53% | **80%** |
| 50 | 21% | 29% |
| 100 | 17% | 13% |
| 1000 | 6% | 1.9% |
| 10000 | 1.6% | 0.7% |

> [!important] reading it
> - init error ∝ $m^{-1/2}$ (LLN fluctuation)
> - kernel change shrinks with m -> ==at m=50 the net is NOT lazy== (K moves 29%): you need ~1000+ for "trained net ≈ kernel regression with $K_0$"
> - all widths fit the 5 points; only the wide ones do it **with a fixed kernel**

> [!note]- code
> ```python
> import numpy as np
> relu=lambda u: np.maximum(u,0); step=lambda u:(u>0).astype(float)
> def grads(x,w,b,a):                      # order: w, b, a
>     u=w*x+b
>     return np.concatenate([a*step(u)*x, a*step(u), relu(u)])/np.sqrt(len(w))
> def f(x,w,b,a): return a@relu(w*x+b)/np.sqrt(len(w))
> def K_emp(X,w,b,a):
>     J=np.stack([grads(x,w,b,a) for x in X]); return J@J.T
> def K_inf(X):
>     K=np.zeros((len(X),)*2)
>     for i,x in enumerate(X):
>         for j,y in enumerate(X):
>             n,n2=np.hypot(x,1),np.hypot(y,1); c=np.clip((x*y+1)/(n*n2),-1,1); t=np.arccos(c)
>             K[i,j]=n*n2/(2*np.pi)*(np.sin(t)+2*(np.pi-t)*c)
>     return K
> X=np.array([-2,-1,0,1,2.])
> w,b,a=np.random.default_rng(0).standard_normal((3,50))
> print(K_emp(X,w,b,a)); print(K_inf(X))
> ```
