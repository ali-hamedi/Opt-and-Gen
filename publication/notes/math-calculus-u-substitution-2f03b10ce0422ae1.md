---
video: ""
tags: [math/calculus, manim]
---

# u-substitution: the chain rule, read backwards

<div align="center" style="color:#FF7F50"><b>strips get u′ times wider and u′ times shorter -> area unchanged -> u′(x)dx IS du</b></div>

![[ǀEDǀ-u-substitution.excalidraw]]

▶ video · companion pdf · 4:59 · part 2 of 4 · ← [[Integrals]] · → [[Integration by parts]]

## the hook
area under $2x\sin(x^2)$ on $[0,\sqrt\pi]$ = 2.000 = area of one arch of $\sin u$
	shapes look NOTHING alike, and $2x\sin(x^2)$ is in no table row. why equal??

## the whole argument
1. chain rule: $\frac{d}{dx}F(u(x)) = f(u(x))\,u'(x)$ -> read backwards:
$$\int f(u(x))\,u'(x)\,dx = F(u(x)) + C$$
	e.g. $\frac{d}{dx}[-\cos x^2] = \sin(x^2)\cdot 2x$ -> $\int_0^{\sqrt\pi} 2x\sin x^2\,dx = [-\cos x^2]_0^{\sqrt\pi} = 2$
2. geometry: send $(x,y) \mapsto (u(x),\ y/u'(x))$ -> widths ×$u'$, heights ÷$u'$ -> areas preserved -> region under $f(u(x))u'(x)$ lands EXACTLY on region under $f(u)$
3. so $u'(x)\,dx$ literally is $du$, and the limits move with it:
$$\boxed{\int_a^b f(u(x))\,u'(x)\,dx = \int_{u(a)}^{u(b)} f(u)\,du}$$

## recipe
1. spot an inner function $u(x)$ (inside a power, exp, log, trig, denominator)
2. is $u'(x)$ sitting outside as a factor (up to a constant)? -> $u'dx = du$
3. rewrite EVERYTHING in $u$; no $x$ may survive
4. integrate, put $x$ back OR move the limits $a \to u(a)$, $b \to u(b)$
5. differentiate to check

| integrand | $u$ | answer |
|---|---|---|
| $e^{3x}$ | $3x$ | $\tfrac13 e^{3x}$ |
| $x e^{x^2}$ | $x^2$ | $\tfrac12 e^{x^2}$ |
| $\tan x$ | $\cos x$ | $-\ln\lvert\cos x\rvert$ (the $1/x$ row in disguise) |
| $\sin x\cos x$ | $\sin x$ | $\tfrac12\sin^2 x$ |
| $\frac{2x}{1+x^2}$ | $1+x^2$ | $\ln(1+x^2)$ |
| $\frac{\ln x}{x}$ | $\ln x$ | $\tfrac12(\ln x)^2$ |
| $(3x+1)^7$ | $3x+1$ | $\tfrac1{24}(3x+1)^8$ |
| $\frac{f'(x)}{f(x)}$ | $f$ | $\ln\lvert f(x)\rvert$ |

## when it fails
$\int e^{x^2}dx$: $du = 2x\,dx$ but NO $x$ to pay with -> no elementary antiderivative EVER -> that's why erf exists
$\int x e^x dx$: no inner function, it's a PRODUCT -> [[Integration by parts]]

## break it
`DROP_U_PRIME = True` -> region under $\sin(x^2)$ without the $2x$ -> falls short: 0.895, not 2
	classic mistake: "let $u=x^2$ so $\int\sin x^2\,dx = \int \sin u\,du$" -> swaps $dx$ for $du$ at a 1:1 rate; the honest rate is $du = 2x\,dx$ (Fresnel integral, no elementary form)

## check yourself
> [!question]- $\int_0^1 2x e^{x^2}dx$?
> $u=x^2$, limits 0→0, 1→1: $\int_0^1 e^u du = e-1 \approx 1.718$

> [!question]- strip at $x=0.1$? at $x=0$?
> $u' = 0.2$: strip ×0.2 narrower, ÷0.2 taller; at 0, $u'=0$ crushes the width -> $u$ must be monotone (or signed bookkeeping)

> [!question]- $\int \sin x\cos x$ with $u=\sin x$ vs $u=\cos x$ -> different answers?
> both right: $\tfrac12\sin^2 x$ and $-\tfrac12\cos^2x$ differ by $\tfrac12$ = absorbed by $+C$

## where in ML
change of variables in probability: mass is conserved -> densities pick up $|dx/dy|$ = the strip squash
	normalizing flows: $\log p_Y = \log p_X - \log|\det J|$; reparameterization trick (VAEs)
