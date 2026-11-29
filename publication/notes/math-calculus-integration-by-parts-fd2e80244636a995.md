---
video: ""
tags: [math/calculus, manim]
---

# Integration by parts: the product rule, read backwards

<div align="center" style="color:#FF7F50"><b>the rectangle uv splits into the area you WANT and a LEFTOVER -> pick u so the leftover is easier</b></div>

![[ǀEDǀ-Integration-by-parts.excalidraw]]

▶ video · companion pdf · 4:15 · part 3 of 4 · ← [[u-substitution]] · → [[Gaussian integral]]

## the hook
$\int_0^1 x e^x dx$ = 1.000 by rectangles; no table row, u-sub finds no inner function -> it's a PRODUCT. what undoes a product?

## the whole argument
1. product rule $(uv)' = u'v + uv'$ -> integrate both sides, solve:
$$\boxed{\int u\,dv = uv - \int v\,du}$$
	$u = x$, $dv = e^x dx$ -> $du = dx$, $v = e^x$ -> $[xe^x]_0^1 - \int_0^1 e^x dx = e - (e-1) = 1$ ✓
2. geometry: as $x$ runs $a \to b$ the point $(v,u)$ traces a curve
	area UNDER it (down to the $v$ axis) = $\int u\,dv$ (wanted, 1.000)
	area LEFT of it (to the $u$ axis) = $\int v\,du$ (leftover, 1.718)
	together = rectangle $u_b v_b - u_a v_a$ (here $1\cdot e = 2.718$); holds at EVERY moment, not just the end
3. so by parts TRADES your integral for the leftover; pick $u$ to get simpler when differentiated (LIATE), $dv$ something you can integrate; if the leftover comes back as the original -> solve for it

## choosing u: LIATE
**L**ogs > **I**nverse trig > **A**lgebraic > **T**rig > **E**xponential -> earlier = better $u$
	it's just a proxy for: which factor gets simpler when differentiated, and which one can you still integrate?

| integrand | $u$ | answer |
|---|---|---|
| $xe^x$ | $x$ | $(x-1)e^x$ |
| $\ln x$ | $\ln x$ ($dv = dx$!) | $x\ln x - x$ |
| $x\sin x$ | $x$ | $\sin x - x\cos x$ |
| $e^x\sin x$ | $\sin x$ | $\tfrac12 e^x(\sin x - \cos x)$ |
| $x^2e^x$ | $x^2$ | $(x^2-2x+2)e^x$ (2 rounds) |
| $x\ln x$ | $\ln x$ | $\tfrac{x^2}2\ln x - \tfrac{x^2}4$ |
| $\arctan x$ | $\arctan x$ | $x\arctan x - \tfrac12\ln(1+x^2)$ |
| $x\cos x$ | $x$ | $x\sin x + \cos x$ |

slips: forgetting the minus; dropping the boundary term $[uv]_a^b$; $\int\sin = -\cos$

## the integral that comes back
$I = \int e^x\sin x\,dx$ -> parts ($u=\sin x$) -> $\int e^x\cos x$, no simpler -> parts again ($u=\cos x$) -> $I = e^x\sin x - e^x\cos x - I$
	not a dead end, an EQUATION -> $2I = e^x(\sin x-\cos x)$; $\int_0^\pi$ = 12.07 ✓

## break it
`SWAP_UV = True` ($u = e^x$, $dv = x\,dx$): picture still adds up (1.000 + 0.359 = 1.359) but leftover = $\int \tfrac12 x^2 e^x$ -> WORSE
	by parts never lies; it only HELPS when the leftover is easier

## check yourself
> [!question]- $\int_0^1 x^2e^x$? how many rounds?
> 2 (each round lowers the power by 1) -> $(x^2-2x+2)e^x$ -> $e-2 \approx 0.718$

> [!question]- $\int_1^2 xe^x$ in the picture? where does $-u_av_a$ come from?
> curve starts at $(e,1)$ -> big rectangle minus corner $[0,e]\times[0,1]$ = the $u_av_a$ -> answer $e^2$

> [!question]- $X\sim\mathcal N(0,1)$: show $\mathbb E[f'(X)] = \mathbb E[Xf(X)]$
> parts with $u=\varphi$, $dv = f'dx$, $\varphi' = -x\varphi$, boundary term dies -> **Stein's identity** (checked: 0.6059 vs 0.6054)

## where in ML
"integrating by parts, the boundary term vanishes" = this page: score matching (Hyvärinen), Stein's method / SVGD, REINFORCE vs reparameterization agreeing in expectation
