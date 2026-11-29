---
related: "[[Group theory - numbers as actions]]"
tags: [math/complex-analysis]
---

# 1. Zeta function

$$
\zeta(s) \;=\; \frac{1}{1^s}+\frac{1}{2^s}+\frac{1}{3^s}+\dots \;=\; \sum_{n=1}^{\infty}\frac{1}{n^s}
$$

but $\zeta(-1) = -\tfrac{1}{12}$ ??
	A:: plug $s=-1$ into the sum: $1+2+3+\dots$ -> diverges. the sum only converges for $\operatorname{Re}(s) > 1$; $\zeta(-1)=-\tfrac{1}{12}$ is the value of the **analytic continuation** (the unique smooth extension of $\zeta$ to the rest of $\mathbb{C}$), NOT the sum
$\zeta(-2n) = 0$ ? wtf
	A:: same story; these are the *trivial zeros* ($-2,-4,-6,\dots$). the hypothesis is about the OTHER zeros: all non-trivial zeros sit on $\operatorname{Re}(s)=\tfrac12$

Bernhard Riemann -> father of complex analysis -> so $s$ is not only a natural number but a <u>complex number</u>

a number $^{\text{a complex number}}$ -> what does $2^{\,3+4i}$ even mean ??
	↳ $e^{i\pi}$ and the group-theory way to read it: [[Group theory - numbers as actions]]
	↳ the "walk" way to read $e^{i\theta}$: [[Euler's formula]]


