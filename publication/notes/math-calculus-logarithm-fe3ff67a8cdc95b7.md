---
video: ""
tags: [math/calculus, manim]
---

# Logarithm: one rule, one curve on a dial

<div align="center" style="color:#FF7F50"><b>f(xy) = f(x) + f(y) -> f = k·ln x; k = 1 (slope 1 at x = 1) is "natural" = ∫dt/t = exp⁻¹ = the 0th power</b></div>

![[ǀEDǀ-Logarithm.excalidraw]]

▶ video · companion pdf · 6:27 · deep dive (15 pp) · ← [[Integrals]] (the hole at n = −1)

## 4 doors into 1 room
- D1 counting: $\log_b x$ = the $y$ with $b^y = x$
	hidden circularity: what is $2^{\sqrt2}$?? irrational powers need $b^y := \exp(y\ln b)$ -> already uses D2/D3
- D2 area: $\ln x = \int_1^x \frac{dt}t$
- D3 inverse: $\ln = \exp^{-1}$, $\exp$ = unique solution of $y' = y$, $y(0)=1$
- D4 functional: any continuous $f:(0,\infty)\to\mathbb R$, $f\not\equiv0$, with $f(xy) = f(x)+f(y)$
	THEY AGREE: every D4 solution = $k\ln x$; base $b = e^{1/k}$; $\log_b x = \ln x/\ln b$

## what the one rule forces (no regularity needed)
- $x=y=1$ -> $f(1) = 0$
- $y = 1/x$ -> $f(1/x) = -f(x)$, $f(x/y) = f(x)-f(y)$
- $f(x^{p/q}) = \tfrac pq f(x)$ -> powers come down
- no 0 in the domain ($f(0) = f(0)+f(y)$ kills $f$); negatives add nothing -> $\ln|x|$
- theorem: + continuous at ONE point (or monotone/bounded/measurable) -> $f = k\ln x$, $k = f(e)$
	proof: $g(t) = f(e^t)$ is additive (Cauchy) -> linear on $\mathbb Q$ -> continuity -> $g(t) = kt$
	without regularity: wild Hamel-basis solutions (axiom of choice), never in practice

the dial: $\log_2 = 1.4427\ln$, $\log_{10} = 0.4343\ln$ -> a base is a UNIT

## the slope has to be k/x
$$f'(x) = \lim_{h\to0}\frac{f(x(1+h/x)) - f(x)}{h} = \frac1x\cdot f'(1)$$
-> $f(x) = k\int_1^x\frac{dt}t$; **natural** = the only setting with no stray constant, $k=1$ (slope 1 at 1)
	area picture: $t = 2s$ -> $\int_{2a}^{2b}\frac{dt}t = \int_a^b\frac{ds}s$ -> every doubling adds 0.693 = ln 2

## everything from one integral
$L(x) = \int_1^x dt/t$:
1. $L(xy) = L(x)+L(y)$ (substitute $t = ys$)
2. $L' = 1/x > 0$, $L(2^n) \ge n/2$ -> bijection $(0,\infty)\to\mathbb R$
3. define $\exp := L^{-1}$, $e := \exp(1)$, $a^y := \exp(y\ln a)$ -> notation $e^x$ is EARNED
4. mirror: slope $m$ ↔ $1/m$ -> $\exp' = \exp$; $(a^x)' = \ln a\cdot a^x$; $(x^a)' = ax^{a-1}$ for every REAL $a$

## the number e
- $(1+\tfrac1n)^n \to e$: $n\ln(1+\tfrac1n) \to \ln'(1) = 1$
- $(b^h-1)/h \to \ln b$ -> $b^x$ has slope 1 at 0 iff $b = e$ (2ˣ: 0.693, 3ˣ: 1.099)
- $\ln x/x$ peaks at $e$ -> $\pi^e < e^\pi$ (22.46 < 23.14)

## units
| base | unit | 1 unit in nats |
|---|---|---|
| 2 | bit | 0.6931 |
| e | nat | 1 |
| 10 | digit | 2.3026 |
	0.693 nats/token = 1 bit/token; perplexity = $e^{\text{loss}}$; digits of $N$ = $\lfloor\log_{10}N\rfloor+1$
	log–log plot: power law $y = ax^p$ -> straight line slope $p$ (scaling laws: loss ∝ $N^{-0.076}$); exponential -> straight on semi-log

## the zeroth power
$$\lim_{\varepsilon\to0}\frac{x^\varepsilon - 1}{\varepsilon} = \ln x,\qquad \text{error} \approx \frac{\varepsilon(\ln x)^2}2$$
	the power rule's hole at $n=-1$ is a 0/0 with a limit -> Box–Cox ($\lambda=0$ = log)
	$\ln x = o(x^\varepsilon)$ for every $\varepsilon>0$, yet $\to\infty$ -> sits exactly at power 0 (but $\ln x > x^{0.1}$ until $x\approx 3.4\times10^{15}$!)

## numerics
$\ln(1+x) = x - \tfrac{x^2}2 + \tfrac{x^3}3 - \dots$ (slow at 1); $\ln\frac{1+x}{1-x} = 2(x + \tfrac{x^3}3 + \dots)$, $x = \tfrac13$ -> ln 2 in 5 terms
	`log1p` for args near 1; $H_n - \ln n \to \gamma = 0.5772$; Stirling $\ln n! \approx n\ln n - n + \tfrac12\ln 2\pi n$
	complex: $\ln z = \ln|z| + i(\arg z + 2\pi m)$, multi-valued -> [[Euler's formula]]

## ML lives in log space
- $\prod p_i$ underflows ($0.5^{1100} = 0$ in float64) -> $\sum\ln p_i$ (= −762.46); argmax unchanged; sum of per-example grads -> SGD
- log-sum-exp: $\text{LSE}(a) = m + \ln\sum e^{a_i - m}$ -> no overflow; smooth max; $\nabla\text{LSE}$ = softmax
- surprise $-\log p$ = only continuous measure additive over independent events (the one rule again!) -> cross-entropy, entropy, KL ≥ 0; uniform over 50,257 tokens = 10.83 nats
- predict $\log\sigma$; log-uniform LR search; flows: $\log p_X = \log p_Z + \log|\det J|$; perplexity = geometric mean

## break it
`K_NATURAL = 1.5` -> curve hits 1 at $e^{1/1.5} = 1.948$, reads 1.040 at 2, mirror $e^{x/1.5}$ is not its own derivative
	nothing wrong: it's $\log_{1.948}$; it just carries a constant in every formula

next promised: entropy ($H = -\sum p\log p$ = # yes/no questions)
