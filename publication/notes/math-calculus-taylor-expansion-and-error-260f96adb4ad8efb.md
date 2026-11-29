---
video: ""
tags: [math/calculus, manim]
---

# Taylor expansion and error: same tilt here, wildly different height there

<div align="center" style="color:#FF7F50"><b>pin the derivatives HERE → predict THERE → ask the next derivative what you missed</b></div>

> [!abstract] the flow
> same dot → same tilt → same change in tilt → a polynomial you can actually work with → a red gap you can put a number on

![[ǀEDǀ-Taylor-expansion-and-error.excalidraw]]

▶ video · companion pdf · 5:58 · deep dive (11 pp) · ← [[Integration by parts]] · → [[Runge Kutta and error control]]

## the hook

two curves share a dot and they're pointing the same way. take half a step to the right:
	blue curve → height $2$
	straight line → height $1.5$
	uhh where the hell did the other half go?

blue is $f(x)=1/(1-x)$. at $x=0$: height $1$, slope $1$. the line has both. it has TWO pieces of information about the curve and it still loses half a unit.

give the line ONE more knob → let its slope change as you move. the quadratic $1+x+x^2$ now gets $1.75$.
	↳ better. who promised me the leftover would be small if I walked a bit further?

> [!success]- answer: the polynomial makes a prediction. the rest of the interval has to sign off on it
> the line knows the slope **at zero**. the parabola also knows how fast the slope changes **at zero**.
> the thing that happened *between* zero and the target is where the red gap comes from.

## 1. give each derivative its own knob

write $h=x-a$ → $h=0$ is where we take measurements. $a$ stays put.

$$P_2(h)=c_0+c_1h+c_2h^2$$

- at $h=0$: only $c_0$ survives → set it to $f(a)$.
- differentiate once: $c_1+2c_2h$. at zero only $c_1$ survives → set it to $f'(a)$.
- differentiate again: $2c_2$ survives → $c_2=f''(a)/2$.

~~the coefficient of $h^2$ is the second derivative~~ → the knob controls **half** the second derivative.
	$h^3$ leaves $3\cdot2\cdot1$ on the third pass. higher powers are still zero there. lower powers are already dead.

each coefficient has exactly one derivative it can set. if you want degree at most $m$ and all those matches, there is only ONE choice:
$$P_m(h)=\sum_{j=0}^{m}\frac{f^{(j)}(a)}{j!}h^j$$

that's the <span style="color:#FF7F50">Taylor polynomial</span> at $a$. at $a=0$ it also goes by **Maclaurin**.
	$f^{(0)}=f$, $0!=1$ → the height fits in the same sum.

> [!tip] where the yellow curve came from
> with $a=0$ and $f(x)=1/(1-x)$ the first three derivatives in the matching game (orders 0, 1, 2) read $1,1,2$. after dividing by $0!,1!,2!$ the knobs read $1,1,1$.

## 2. draw the leftover

same horizontal coordinate, two heights → a **vertical** red segment. keep its sign:
$$R_m(h)=f(a+h)-P_m(h).$$

$R_m(0)=R_m'(0)=\cdots=R_m^{(m)}(0)=0$. everything we paid to match has been removed from the leftover.
	so what's left if you differentiate the gap $m+1$ times? → just $f^{(m+1)}(a+h)$.

for the quadratic think of three running totals:
1. integrate the third derivative → error in the change of slope.
2. integrate that → error in slope.
3. integrate again → error in height.

for $h>0$, something happening at displacement $u$ has the whole remaining interval $[u,h]$ to affect the later integrals. in the last two totals it gets the area of a triangle with legs $h-u$.
	→ weight $(h-u)^2/2$. at the very end of the trip that weight is ZERO.

> [!success]- so why does the third derivative AT ZERO sometimes work so well?
> if it barely changes over the walk, pull it out of the integral as almost constant. integrate the triangle weight and you get $h^3/6$.
> that buys you a leading term $f'''(a)h^3/6+o(|h|^3)$ when $f'''$ is continuous at $a$. if the number in front is zero, you need another look.

## 3. the whole argument

take $f\in C^{m+1}$ on an interval containing the whole segment from $a$ to $a+h$. let $t$ be *fraction of the trip*, from $0$ to $1$.
	↳ $a+th$ works for a walk to the left too. $h^{m+1}$ already carries the direction.

repeated integration (or [[Integration by parts]]) gives
$$R_m(h)=\frac{h^{m+1}}{m!}\int_0^1(1-t)^m f^{(m+1)}(a+th)\,dt.$$

the weight is positive in the interior and its integral is $1/(m+1)$. a continuous derivative has to take its weighted average somewhere along the walk:
$$R_m(h)=\frac{f^{(m+1)}(\xi)}{(m+1)!}h^{m+1},\qquad \xi\text{ strictly between }a\text{ and }a+h\ (h\ne0).$$

that's the <span style="color:#FF7F50">Lagrange remainder</span>. $\xi$ is an existence claim. you usually have no idea where it is.
	so take $M\ge\sup_{0\le t\le1}|f^{(m+1)}(a+th)|$ and stop trying to find $\xi$:

$$\boxed{|f(a+h)-P_m(h)|\ \le\ \frac{M}{(m+1)!}|h|^{m+1}}$$

> [!warning] the derivative ceiling has a location
> if you promise the same $M$ for *all* $|h|\le r$, it has to work on $[a-r,a+r]$. for a single forward step you only need the forward segment. near a singularity those are very different asks.

### 3.1 what the O's say

- $R=O(|h|^p)$ as $h\to0$ → $|R|/|h|^p$ stays bounded for small nonzero $h$.
- $R=o(|h|^p)$ → that quotient tends to **zero**.
- if $f\in C^m$ near $a$ (with $m\ge1$), then $R_m=o(|h|^m)$. use the order-$m-1$ integral and subtract the constant contribution from $f^{(m)}(a)$. continuity makes the remaining integrand uniformly small.
- if $f\in C^{m+1}$ near $a$, then $R_m=O(|h|^{m+1})$. dividing by the **signed** power $h^{m+1}$ tends to $f^{(m+1)}(a)/(m+1)!$.

$O(|h|^3)$ doesn't name the first surviving power. $h^4$ also qualifies. it tells you how bad the absolute error can get **near zero**.

## 4. halve it and count

for the reciprocal the algebra lets us see what the bound is actually paying for:
$$(1-h)(1+h+h^2)=1-h^3 \quad\Longrightarrow\quad R_2(h)=\frac{h^3}{1-h}.$$

$f'''(x)=6/(1-x)^4$. while $0\le h<1$ that increases along the walk → $M=6/(1-h)^4$.

| step $h$ | quadratic | actual gap $R_2$ | guaranteed ceiling |
|---:|---:|---:|---:|
| $0.5$ | $1.75$ | $0.25$ | $2$ |
| $0.25$ | $1.3125$ | $0.0208333$ | $0.0493827$ |
| $0.125$ | $1.140625$ | $0.00223214$ | $0.00333195$ |
| $0.0625$ | $1.06640625$ | $0.000260417$ | $0.000316049$ |

halvings → gap ratios $12$, $9.33$, $8.57$ → heading for $8$.
	$R_2(h)/R_2(h/2)=8(1-h/2)/(1-h)$: the cube gives the $8$, the denominator gives the extra kick.

one negative step: $h=-0.25$ → $R_2=-0.0125$, ceiling $0.015625$. now blue is BELOW yellow. the third derivative is positive, but the **signed cube** is negative.

~~~python
import numpy as np
h = np.array([.5, .25, .125, .0625])
r = h**3 / (1-h)         # exact algebra, no cancellation at tiny h
print(r[:-1] / r[1:])
~~~

## 5. break it

in the Manim source, <code>FAR_STEP = .9</code> → set it to <code>.25</code> to put the red gap back where the local model is decent. run the pole scene again.
	at $h=.9$: true $10$, forecast $2.71$, gap $7.29$, ceiling $7290$. same knobs at zero. same degree. the right edge of the interval got nasty.

> [!question]- OK, add a hundred terms? or go left so there isn't a pole?
> here $P_m=1+h+\cdots+h^m$ and $R_m=h^{m+1}/(1-h)$, so for fixed $|h|<1$ more terms eventually do work.
> at $h=-1.2$ the function is perfectly finite ($0.454545\ldots$), but the powers grow and flip sign. there is no convergence of these Taylor polynomials there.
> the finite-order theorem still applies on the entire leftward segment. the infinite-series question is a different limit: $m\to\infty$ with $h$ fixed.

there's another trap beyond this toy. define $b(h)=e^{-1/h^2}$ for $h\ne0$ and $b(0)=0$. each derivative away from zero is a polynomial in $1/h$ times the exponential. decay beats every inverse power → induction by difference quotients gives $b^{(j)}(0)=0$ for every $j$.
	ALL the Taylor polynomials are zero. $b(h)>0$ off the dot. $C^\infty$ gives all the knobs, and equality with the infinite series needs more.

## 6. put a line through a loss

$x$ and the displacement $\Delta$ are columns. $L$ is a scalar loss. slice parameter space along the proposed move:
$$g(t)=L(x+t\Delta),\qquad g'(0)=\nabla L(x)^\top\Delta,\qquad g''(0)=\Delta^\top H(x)\Delta.$$

just evaluate the one-variable quadratic at $t=1$:
$$L(x+\Delta)=L(x)+\nabla L(x)^\top\Delta+\tfrac12\Delta^\top H(x)\Delta+o(\|\Delta\|^2).$$

for $L\in C^2$ near $x$ the little-$o$ holds as the *vector* tends to zero, in any direction: integrate the Hessian difference along the segment and use its continuity in operator norm.
	if $H$ is $K$-Lipschitz there, the same integral gives $|R|\le K\|\Delta\|^3/6$ because $\int_0^1 t(1-t)\,dt=1/6$.

- $\Delta=-\eta\nabla L(x)$ → linear prediction $-\eta\|\nabla L(x)\|^2$. the quadratic adds back the directional curvature cost where that curvature is positive.
- near a stationary point the linear term dies → Hessian decides the first quadratic gains and losses. a zero eigenvalue sends you back to higher orders.
- $v^\top H v$ with $\|v\|=1$ is the bend along a unit direction. if $v$ isn't unit, scaling it by $c$ multiplies the result by $c^2$.
- trust-region idea → compare actual reduction to predicted reduction when predicted reduction is positive. the ratio is feedback about where this model earns its keep. ↔ [[Convexity and constrained optimization]]

### 6.1 a loss you can check without making a Hessian matrix

one logit $u$, label $0$ → $L(u)=\log(1+e^u)$.
	$L'(u)=\sigma(u)$, $L''(u)=\sigma(u)(1-\sigma(u))$. at zero → slope $1/2$, bend $1/4$.
	$u=0.5$ → model $0.974397$, actual $0.974077$. red gap $-0.000320196$.

~~~python
u = np.float64(.5)
actual = np.logaddexp(0., u)            # stable softplus
pred = np.log(2.) + u/2 + u*u/8
print(actual - pred)
# or get HΔ with jvp(grad(loss_fn), (x,), (delta,))[1] in torch.func
~~~

here $L'''(0)=0$ by symmetry of $L''$ about zero. the observed error is even smaller than a generic cubic estimate would suggest. the PDF works out the quartic term.

→ [[Scores Fisher information and the delta method]]: same slice-and-linearize move, but the displacement is now random. convergence of the random step to zero is what makes the local expansion useful.

## check yourself

> [!question]- if the first three knobs match, can the gap be negative?
> yes. the reciprocal at $h=-1/4$ sits below its quadratic by $1/80$. signed error carries the direction when the leading power is odd.

> [!question]- $P_2$ nails a curve at $a+.1$. does that certify $a+.2$?
> no. you measured one endpoint. a new interval needs its own bound (or a ceiling that you already proved covers both steps).

> [!question]- if $H=0$ at a stationary point, is it a local minimum?
> undecided. $u^4$, $-u^4$ and $u^3$ all have zero first and second derivatives at zero. they give a minimum, a maximum and neither.

> [!question]- does matching infinitely many derivatives force two smooth curves to be equal?
> no. $0$ and $b$ from the break-it section match all derivatives at zero and differ at every nonzero displacement.

> [!quote] the whole note in 1 line
> derivatives at the dot buy a polynomial → the next derivative along the walk pays for the red gap.

next promised: [[Runge Kutta and error control]] → how to decide whether to halve a step when the exact endpoint is the thing you're trying to compute.
