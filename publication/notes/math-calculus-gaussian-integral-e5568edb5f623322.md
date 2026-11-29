---
video: ""
tags: [math/calculus, manim]
---

# Gaussian integral: a circle hiding in a bell curve

<div align="center" style="color:#FF7F50"><b>no antiderivative -> square it -> the 2D bump is ROUND -> rings supply the missing r -> volume π -> area √π</b></div>

![[ǀEDǀ-Gaussian-integral.excalidraw]]

▶ video · companion pdf · 4:27 · part 4 of 4 · ← [[Integration by parts]]

## the hook
area under $e^{-x^2}$ = 1.7725 = $\sqrt\pi$; but π is the circle constant and there's NO circle in the picture
	and $e^{-x^2}$ has no elementary antiderivative ($u = x^2$ needs an $x$ to pay $du = 2x\,dx$) -> [[u-substitution]] is stuck

## the whole argument
1. $I = \int_{-\infty}^{\infty} e^{-x^2}dx$ -> compute $I^2$ instead (2nd copy uses $y$, same number):
$$I^2 = \int e^{-x^2}dx\int e^{-y^2}dy = \iint e^{-(x^2+y^2)}\,dx\,dy$$
	= volume under ONE bump over the whole plane
2. $x^2+y^2 = r^2$ -> height only depends on distance -> contours are circles -> slice into rings:
	ring at radius $r$: height $e^{-r^2}$, length $2\pi r$, thickness $dr$
$$I^2 = \int_0^\infty e^{-r^2}\,2\pi r\,dr$$
3. the ring handed us the missing $r$! $u = r^2$, $du = 2r\,dr$:
$$I^2 = \pi\int_0^\infty e^{-u}du = \pi \quad\Rightarrow\quad \boxed{\int_{-\infty}^{\infty} e^{-x^2}dx = \sqrt\pi}$$
	the circle was there all along, one dimension up

## the family
| integral | value |
|---|---|
| $\int_{-\infty}^\infty e^{-x^2}$ | $\sqrt\pi$ |
| $\int_0^\infty e^{-x^2}$ | $\frac{\sqrt\pi}2$ (symmetry) |
| $\int e^{-ax^2}$ | $\sqrt{\pi/a}$ ($u = \sqrt a\,x$) |
| $\int e^{-(x-\mu)^2/2\sigma^2}$ | $\sqrt{2\pi\sigma^2}$ |
| $\int x\,e^{-x^2}$ | 0 (odd) |
| $\int x^2 e^{-x^2}$ | $\frac{\sqrt\pi}2$ (by parts) |
| $\iint e^{-(x^2+ay^2)}$ | $\pi/\sqrt a$ |

only the FULL line works: $\int_0^1 e^{-x^2}$ -> square region, rings get cut by corners -> partial areas tabulated as $\operatorname{erf}(x) = \frac2{\sqrt\pi}\int_0^x e^{-t^2}dt$

## payoff: the normal distribution
stretch $x$ by $\sigma\sqrt2$ -> $\sqrt\pi$ becomes $\sqrt{2\pi\sigma^2}$ -> divide by it -> area 1 for ANY σ
$$p(x) = \frac{1}{\sqrt{2\pi\sigma^2}}e^{-(x-\mu)^2/2\sigma^2}$$
	every $-\tfrac12\log(2\pi\sigma^2)$ in a log-likelihood = this circle
	$d$ dims: $-\tfrac d2\log 2\pi - \tfrac12\log\det\Sigma$ -> same circle, once per dimension (MSE, VAE KL, diffusion, GP marginal likelihood)

> stuck in 1-D? go one dimension UP where a symmetry (rotation) shows up

## break it
`ANISO = 4.0` -> bump $e^{-(x^2+4y^2)}$: contours are ELLIPSES, no rings of constant height, slicing has nothing to grab; volume still $\sqrt\pi\cdot\sqrt{\pi/4} = \pi/2$ (grid sum). the trick needed both factors = same bell

## check yourself
> [!question]- $\int e^{-3x^2}$?
> $\sqrt{\pi/3} \approx 1.023$; squeeze by $\sqrt3$ -> area ÷$\sqrt3$

> [!question]- why not $\int_0^1 e^{-x^2}$ the same way?
> $I^2$ = volume over the unit SQUARE; rings with $r>1$ only partly fit -> rotation symmetry needs the whole plane

> [!question]- variance of $\mathcal N(0,1)$ is 1?
> $x = \sqrt2 t$: $\frac1{\sqrt{2\pi}}\int 2t^2e^{-t^2}\sqrt2\,dt = \frac{2\sqrt2}{\sqrt{2\pi}}\cdot\frac{\sqrt\pi}2 = 1$

next promised: the Jacobian ($dx\,dy = r\,dr\,d\theta$), change of variables in >1 dim
