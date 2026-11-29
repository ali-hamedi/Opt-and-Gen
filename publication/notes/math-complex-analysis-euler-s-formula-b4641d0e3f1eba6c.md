---
video: ""
tags: [math/complex-analysis, manim]
---

# Euler's formula: e^(iθ) is a place you walk to

<div align="center" style="color:#FF7F50"><b>velocity = i × position is a quarter-turn push -> pure rotation at speed 1 -> after time θ you're at arc θ = cos θ + i sin θ</b></div>

![[ǀEDǀ-Eulers-formula.excalidraw]]

▶ video · companion pdf · 5:46 · ↔ [[Group theory - numbers as actions]] · → [[RoPE]]

## the hook
$e^{i\pi} = -1$; if exponents = repeated multiplication, $e^{i\pi}$ = "e times itself $i\pi$ times" -> means NOTHING
	fix: read $e^{at}$ as a MOTION

## the whole argument
1. $e^{at}$ = where a point starting at 1 is, if it always moves with velocity $a\times$position:
$$\frac{dz}{dt} = a\,z,\quad z(0) = 1 \;\Rightarrow\; z(t) = e^{at}$$
	$a = 1$: growth (at 1 speed 1, at 2 speed 2) -> $t=1$: at $e = 2.718$; $a = -1$: decay, slows near 0
2. $\times i$ turns an arrow 90° and keeps its length ($1\to i\to-1\to-i\to1$; $z = 1.2+0.5i \to iz = -0.5+1.2i$)
	-> with $a = i$ velocity is ALWAYS ⊥ position, same length -> can't pull in or push out, only TURN -> circle at speed 1
3. speed 1 for time θ = arc θ = angle θ (radians); the point at angle θ is $(\cos\theta, \sin\theta)$ by definition of cos/sin:
$$\boxed{e^{i\theta} = \cos\theta + i\sin\theta}\qquad e^{i\pi} = -1$$
	no magic: half a lap of a unit circle is exactly π long

## second road: (1 + iπ/n)ⁿ
each factor = small push ⊥ where you are, in $n$ straight steps
	n = 2: −1.47 + 3.14i (big overshoot); n = 64: −1.08; n → ∞: −1
	honest footnote: straight steps leave the circle a bit -> finite versions drift OUTWARD; drift → 0

## break it
`RATE = 0.15 + 1j` -> angle between velocity and position 81°, not 90° -> SPIRAL out: $|z(2\pi)| = e^{0.3\pi} = 2.57$, arc 10.56 ≠ 6.28
	any real part leaks into distance: + spirals out, − spirals in (damped oscillation) -> why $|e^{i\theta}| = 1$ can't be "approximately" true

## check yourself
> [!question]- walk $a$ then $b$ = walk $a+b$ -> what does it say about $e^{ia}e^{ib}$?
> $e^{ia}e^{ib} = e^{i(a+b)}$: rotations add; expand -> $\cos(a+b) = \cos a\cos b - \sin a\sin b$, $\sin(a+b) = \sin a\cos b + \cos a\sin b$

> [!question]- where is $e^{2+i\pi/2}$?
> $e^2\cdot e^{i\pi/2} = 7.39i$: real part STRETCHES, imaginary part TURNS -> $e^{x+iy} = e^x(\cos y + i\sin y)$

## as a differential equation
$z' = az$ is the simplest linear ODE; $a = \alpha + i\omega$ -> $e^{\alpha t}$ (grow/decay) × $e^{i\omega t}$ (spin)
	same shape as [[Graph heat flow]]: diagonalize -> each mode = $e^{\lambda t}$

## where in ML
`np.exp(1j*np.pi)` = −1 + 1.2e−16i; `torch.polar(r, φ)` = $re^{i\varphi}$
	[[RoPE]]: rotate each (x,y) pair of q at position $m$ by $e^{im\theta_k}$ -> $q_m\cdot k_n$ only depends on $m-n$
left out (future): Taylor-series proof, complex log & branch cuts, $e^A$ for matrices, Fourier series
