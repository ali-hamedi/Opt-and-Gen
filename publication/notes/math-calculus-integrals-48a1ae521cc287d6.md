---
video: ""
tags: [math/calculus, manim]
---

# Integrals: derivatives, read backwards

<div align="center" style="color:#FF7F50"><b>the area under f grows at rate f -> every integral is a derivative you already know, read right to left</b></div>

![[ǀEDǀ-Integrals.excalidraw]]

▶ video · companion pdf · 5:50 · part 1 of 4 -> next [[u-substitution]]

## the hook
area under $y=x^2$ on $[0,1]$ by rectangles: 4 -> 0.469, 8 -> 0.398, 16 -> 0.365, 64 -> 0.341 -> creeps to $\tfrac13$
	<span style="color:#FFBF00">where does the 3 come from??</span> and you can't grind 1000 rectangles every time

## the whole argument
1. $A(x)$ = area from 0 to $x$; nudge $x$ by $dx$ -> new sliver $f(x)\,dx$ ->
$$\frac{dA}{dx} = f(x)$$
	area is a function whose SLOPE is $f$ = an <u>antiderivative</u>
2. find ANY $F$ with $F' = f$ (read the derivative table backwards); two such $F$ differ by a constant $C$ -> cancels:
$$\boxed{\int_a^b f(x)\,dx = F(b) - F(a)}$$
3. power rule backwards: $\int x^n dx = \frac{x^{n+1}}{n+1}$ -> the 3 in $\tfrac13$ is the exponent you had to undo
	EXCEPT $n=-1$ (divide by 0) -> the hole

## the hole at n = −1
area under $1/x$: $[1,2]$ = 0.693, $[2,4]$ = 0.693, $[4,8]$ = 0.693
	stretch a piece 2× wide -> curve is 2× shorter there -> SAME area
	× in -> + out = a logarithm -> $\int_1^x \frac{dt}{t} = \ln x$ (hits 1 exactly at $x=e$)
	↳ full story: [[Logarithm]]

## the table (read right -> left)
| $f(x)$ | $\int f\,dx$ |
|---|---|
| $x^n$ | $\frac{x^{n+1}}{n+1}+C$  ($n\ne-1$) |
| $\frac1x$ | $\ln\lvert x\rvert+C$ |
| $e^x$ | $e^x+C$ |
| $\cos x$ | $\sin x+C$ |
| $\sin x$ | $-\cos x+C$ |
| $\frac{1}{1+x^2}$ | $\arctan x+C$ |
| $\frac{1}{\sqrt{1-x^2}}$ | $\arcsin x+C$ |
| $a^x$ | $\frac{a^x}{\ln a}+C$ |

recipe: split sums, pull constants -> table -> **differentiate to check (never optional)** -> $F(b)-F(a)$, drop $C$
	e.g. $\int_0^\pi \sin x\,dx = [-\cos x]_0^\pi = 2$;  $\int_0^1 (3x^2+e^x)\,dx = e$
classic slips: $\int \sin = -\cos$ (sign!); $\int e^{2x} = \tfrac12 e^{2x}$; $\int \frac{1}{x^2} = -\frac1x$, not $\ln x^2$
	inner function ($e^{2x}$, $\sin x^2$) -> [[u-substitution]]; product ($xe^x$) -> [[Integration by parts]]

## break it
`HYPERBOLA_P = 2.0` -> curve is $1/x^2$: each doubling has area ×$2^{1-p}$ = ½ -> 0.5 + 0.25 + … = 1 (converges)
	only $p=1$ gives factor exactly 1 -> constant per doubling -> log

## check yourself
> [!question]- why is every right-endpoint sum above ⅓?
> $x^2$ increasing -> right edge = tallest -> every rect pokes out; left endpoints undershoot (0.219, 0.273, …); excess = $\frac1{2n}+\frac1{6n^2}$

> [!question]- $\int_{-1}^1 x^3 dx$?
> 0; odd function, signed area cancels

> [!question]- $\int_1^{10^6}\frac{dx}{x}$ in your head?
> $10^6 \approx 2^{20}$ -> 20 × 0.693 ≈ 13.9 (exact 13.82); $\int_1^\infty dx/x = \infty$, $\int_1^\infty dx/x^2 = 1$

## where in ML
CDF = the area machine on a density (CDF′ = pdf); $\mathbb E[g(X)] = \int g\,p$, ELBO, diffusion ODE solvers; no closed form -> rectangles again (quadrature / Monte Carlo)
