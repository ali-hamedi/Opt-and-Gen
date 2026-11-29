---
video: ""
tags: [math/calculus, manim]
---

# Convexity and constrained optimization: the downhill arrow hits a fence

<div align="center" style="color:#FF7F50"><b>downhill points through the fence -> every allowed step has a nonnegative slope -> convexity turns that into a receipt for the GLOBAL minimum</b></div>

> [!abstract] the flow
> **first touch** of a loss contour and a wall → **tangent** gives a floor for the loss → **multipliers** tell you which walls support that floor → move a wall and read its **price**.

![[ǀEDǀ-Convexity-and-constrained-optimization.excalidraw]]

▶ video · companion pdf · 5:59 · deep dive (11 pp) · ← [[Gradient flow and spectral learning]] · → [[Maximum margins and kernels]]

## the hook

two knobs $(x,y)$, a loss meter, a fence at $x=1$. the dial lets you turn as far left as you like.
the lowest reading in the whole room is at $(3,1)$ -> on the wrong side.

take the best point you can reach. put an orange downhill arrow on it.
the arrow has length **3** and points dead right. ~~so the optimizer is stuck at a bad point?~~

> [!success]- answer: the arrow is pointing through the fucking fence
> the point is $(1,2)$. move up/down the fence and the loss rises **quadratically**. move inward and it already rises **to first order**.
> the constraint gets to say which directions count. convexity gets to say how far that local information travels.

## 1. draw the loss with the height taken out

write $p=(x,y)^\top$. center $c=(3,1)^\top$. set $u=x-3$, $v=y-1$.
$$f(p)=u^2+uv+v^2.$$

same reading on the meter -> same ring on the map. the $uv$ term tilts those rings.
	↳ which is why the first contact is at $(1,2)$ even though the center has $y=1$.
	↳ just clipping the first coordinate of the unconstrained solution gives $(1,1)$ -> loss $4$. one more unit of loss sitting there for no reason.

let a ring swell out of $(3,1)$ until it makes its first allowed contact. there it runs **parallel** to the fence.
if it crossed the fence, you'd have had allowed points at smaller readings just a little earlier.

| point $(x,y)$ | what it tests | loss |
|---|---|---:|
| $(3,1)$ | whole-room winner, forbidden | $0$ |
| $(1,1)$ | clip the center's first coordinate | $4$ |
| $(1,2)$ | first contact | $3$ |
| $(1,5/2)$ | half a step up the fence | $13/4$ |
| $(1/2,2)$ | half a step inward | $19/4$ |

slide along the fence: $f(1,2+s)=3+s^2$.
slide inward: $f(1-s,2)=3+3s+s^2$.
	-> which move looks flat if your microscope only shows the linear term?

## 2. two different things get called convex

**convex set** -> pick two legal settings, drag the knobs on the straight segment between them, every stop is legal.
	the half-plane passes. the line $x=1$ passes too (it has empty interior in the plane, still convex).
	you can intersect any bunch of convex sets and keep this property: the whole segment passes every rule.

**convex function** -> on a convex domain, pick two settings and interpolate their LOSS READINGS.
$$f((1-t)p+tq)\le (1-t)f(p)+tf(q),\qquad 0\le t\le1.$$
actual midpoint down here, midpoint of the chord up there.
	-> already kills a fake local minimum: if $f(q)<f(p)$, EVERY sufficiently short step on the segment toward $q$ improves the loss. requires the segment to be allowed.

> [!success]- answer: why does a chord ABOVE the bowl give a tangent BELOW it?
> move the far endpoint in to $p$, keeping the direction $d=q-p$. rearrange the chord bound to
> $$\frac{f(p+td)-f(p)}{t}\le f(q)-f(p).$$
> $t\downarrow0$ -> the actual slope at your feet is no bigger than the average slope of the whole walk.
> $$f(q)\ge f(p)+\nabla f(p)^\top(q-p).$$
> reverse direction of the theorem? apply the tangent bound at the point between the endpoints, once toward each endpoint. the weighted linear terms cancel.

columns for gradients. $H=\nabla^2 f$ here.
on an open convex domain with $f\in C^2$, convexity ↔ $d^\top H(p)d\ge0$ at **every** $p$, in **every** direction $d$.
	↳ do ordinary 1D calculus on $t\mapsto f(p+td)$ -> its second derivative is that quadratic form.
	↳ one eigendirection bends like $3$, the other like $1$ here. $H=\begin{bmatrix}2&1\\1&2\end{bmatrix}$.
	↳ positive definite everywhere gives strict convexity. semidefinite allows flats. $z^4$ is strictly convex even though $f''(0)=0$.

## 3. the whole argument

let $C$ be a nonempty convex feasible set and $f$ differentiable on an open set containing it. assume $f$ convex on $C$ for the ← direction.
take a feasible candidate $p_*\in C$.
$$\boxed{\ p_*\text{ minimizes }f\text{ on }C\quad\Longleftrightarrow\quad
\nabla f(p_*)^\top(q-p_*)\ge0\quad\text{for every }q\in C.\ }$$

→ if that dot product were negative, a short **feasible** step toward $q$ would decrease loss.
← the tangent bound takes your first-order prediction and makes it a lower bound for the **whole** trip.

equivalently $-\nabla f(p_*)\in N_C(p_*)$ with $N_C(p)=\{n:n^\top(q-p)\le0\ \forall q\in C\}$.
	-> <span style="color:#FF7F50">normal cone</span>: all the arrows whose tip points toward a supporting side of the set.
	-> interior? only the zero arrow works. edge? an outward ray. corner? a whole wedge.
	-> on our wall the gradient is $(-3,0)^\top$, so for **any** legal $(x,y)$, its linear prediction from the contact is $3(1-x)\ge0$.

> [!note] the exact receipt in this bowl
> $$f(q)-f(p_*)=3(1-x)+\tfrac12(q-p_*)^\top H(q-p_*),\qquad q=(x,y)^\top.$$
> at $q=(0.1,3.4)$ the tangent promises a rise of at least $2.7$. the real rise is $4.21$ (new loss $7.21$).
> at $x=1$ the linear term vanishes. the positive quadratic term is what pays for moving along the wall.
> **strict** convexity gives at most one minimizer on a convex set. existence is a separate bill. here the loss grows unbounded as $\|p\|\to\infty$ and the feasible set is nonempty and closed.

## 4. rails, walls, the balance equation

### 4.1 if we have to stay ON something

$h(p)=0$ is a rail. at a regular point of a smooth rail ($h\in C^1$, $\nabla h\ne0$), the legal tangent directions satisfy $\nabla h^\top d=0$.
both signs of every tangent velocity are available -> derivative in every such direction is zero -> $\nabla f+\nu\nabla h=0$.

who decides the sign of $\nu$? pick $h=x-b$. at $b=1$ we get $\nu=3$. at $b=4$ we get $\nu=-3/2$.
	the rail can hold you on either side of your favorite setting.
	for a curved rail, this geometry finds **candidates**. the set cut out by a nonlinear equality needn't be convex.

### 4.2 if we can stay on ONE SIDE

minimize with $g_i(p)\le0$ and affine equalities $Ap=b$. put
$$\mathcal L(p,\lambda,\nu)=f(p)+\sum_i\lambda_i g_i(p)+\nu^\top(Ap-b).$$

| the KKT check | what's happening on the map |
|---|---|
| $g_i(p_*)\le0,\ Ap_*=b$ | stand somewhere legal |
| $\lambda_i\ge0$ | use outward normals with the right sign |
| $\nabla_p\mathcal L(p_*,\lambda,\nu)=0$ | those normals and the gradient balance |
| $\lambda_i g_i(p_*)=0$ | a wall with slack does nothing |

==touching permits a price; it doesn't force one==. put the same wall through the center $x=3$: active, but $\lambda=0$.

> [!info] why those checks suffice
> for differentiable convex $f,g_i$ on a common open convex domain, $\mathcal L$ is convex in $p$ when $\lambda\ge0$.
> balance gives its global minimum at $p_*$. switching off slack terms makes $\mathcal L(p_*)=f(p_*)$.
> at a feasible $q$, $\mathcal L(q)\le f(q)$. chain the inequalities -> done.
>
> necessity needs care: in this convex setup, a feasible point strictly satisfying all the inequalities (Slater's condition here) suffices for multipliers at an attained optimum. for differentiable problems more generally, independence of active constraint gradients (including equalities) is one common sufficient regularity condition for KKT necessity at a local optimum.

## 5. slide the wall and charge for it

complete the square **along the rail**:
$$f(x,y)=\left(y-\tfrac{5-x}{2}\right)^2+\tfrac34(x-3)^2.$$
first choose $y=(5-x)/2$, then choose $x$ as close to $3$ as the wall permits. that's where the contact TRACK comes from.

| cap $b$ in $x\le b$ | contact / optimum | best loss $V(b)$ | $\lambda$ |
|---:|---|---:|---:|
| $0$ | $(0,5/2)$ | $27/4$ | $9/2$ |
| $1$ | $(1,2)$ | $3$ | $3$ |
| $5/4$ | $(5/4,15/8)$ | $147/64$ | $21/8$ |
| $2$ | $(2,3/2)$ | $3/4$ | $3/2$ |
| $3$ | $(3,1)$ | $0$ | $0$ |
| $4$ | $(3,1)$ | $0$ | $0$ |

$V(b)=\tfrac34(3-b)_+^2$ with $(a)_+=\max(a,0)$. hence $V'(b)=-\lambda(b)=-\tfrac32(3-b)_+$.
	-> at $b=1$ an extra quarter unit forecasts $3/4$ saved. actual saving $45/64=0.703125$.
	-> the wall gets cheaper AS you move it. $3$ is a marginal price in **loss per unit of cap**.
	-> write the same wall as $2(x-b)\le0$ and its raw multiplier halves. price per unit of $b$ stays the same.

## 6. break it

**cut a hole in the allowed set.** keep $x\le1$, also allow $x\ge4$. same bowl. nearest point in the right strip is $(4,1/2)$ with loss $3/4$.
	-> $(1,2)$ still wins in a neighborhood, loses globally. segment to the rival immediately leaves the feasible set.
	-> dot the old gradient with the displacement to the rival -> $-9$. yep, points downhill on a walk you can't take.
	-> in the Manim scene set `SPLIT = 2.5` -> now the right strip contains the center and wins at loss $0$. (The right-strip optimum clips to the center.)

**hide the normal without changing the rail.** replace $x-1=0$ by $(x-1)^2=0$. same feasible points and same answer.
	-> $\nabla h(p_*)=0$, so $(-3,0)^\top+\nu(0,0)^\top=0$ is impossible. the multiplier test lost its handle on the rail.

## 7. where in ML

- **projected gradient** -> take an ordinary step, pull the result back to the legal set. here `z = w - eta * (H @ (w-c)); z[0] = np.minimum(z[0], b)`. at $w=(1,2)$ and $\eta=1/4$ the raw step goes to $(7/4,2)$ and clipping puts you back at $(1,2)$.
- **convex fitting** -> with rows $x_i^\top$ in $X$ and column weights $w$, least-squares Hessian is `X.T @ X / len(X)` for $\|Xw-y\|^2/(2n)$. a cap on a coefficient adds a wall; correlations tilt the contours. clipping the final unconstrained fit can throw away the chance to adjust the OTHER coefficients.
- **logistic regression** -> with fixed features, `X.T @ ((p * (1-p))[:, None] * X) / len(X)` is PSD for Bernoulli probabilities `p = sigmoid(X @ w)`. a deep feature map trained jointly with $w$ changes that Hessian argument. ↔ [[Entropy cross-entropy and KL]]
- **margin constraints** -> for a hard-margin SVM, a point with strictly more than the required margin has zero multiplier. those that contribute to the normal balance determine the separating weights. → [[Maximum margins and kernels]]

## check yourself

> [!question]- why doesn't a zero slope UP the wall prove a minimum by itself?
> That's a tangent direction. You still have to check inward steps for an inequality, and you need convexity for the tangent test to give a global conclusion.

> [!question]- the fence is at $x=4$. replace $\le$ by $=$. what changes?
> Inequality admits the center, loss $0$, multiplier $0$. Equality forces $(4,1/2)$ with loss $3/4$ and signed multiplier $-3/2$ for $h=x-4$.

> [!question]- a solver claims $p=(1,2)$ and $\lambda=3$ for the cap $x\le2$. which check breaks?
> $g(p)=-1$, so $\lambda g(p)=-3$. balance still works, but that wall is a whole unit away. the new solution slides to $(2,3/2)$.

> [!question]- does an active inequality always matter if you relax it a tiny bit?
> At $b=3$, relaxing costs and saves exactly $0$. Tightening to $3-\varepsilon$ incurs $3\varepsilon^2/4$, so even that side has zero first-order price.

> [!quote] the whole note in 1 line
> the wall tells the orange arrow where it can point -> the tangent says every allowed point costs at least as much -> the same arrow gives the price of moving the wall.

next promised: derive the projection step as a nearest-point quadratic, then see what the multipliers do in [[Maximum margins and kernels]].
