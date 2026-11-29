---
video: ""
tags: [math/differential-equations, math/numerical-analysis, manim]
---

# Linear systems and Euler stability: the matrix decides, then the step size decides again

<div align="center" style="color:#FF7F50"><b>x' = Ax --> x(t) = e^{At}x(0) = V e^{Λt} V⁻¹ --> eigenvalues = (growth × rotation) per mode --> a computer replaces e^{hλ} by 1 + hλ --> stable only if hλ lands in a DISC</b></div>

> [!abstract] the flow
> $\dot x = Ax$ --> diagonalize --> every mode is $z'=\lambda z$ (see [[Euler's formula]]) --> trace & det sort all 2×2 pictures --> forward Euler multiplies mode by $1+h\lambda$ --> disc of stability, centre $-1$ radius $1$ --> stiff = eigenvalues $-1$ and $-1000$ --> implicit Euler / symplectic Euler / non-normal transients

![[ǀEDǀ-Euler-stability.excalidraw]]

▶ video · companion pdf · 7:24 · deep dive (13 pp) · ← [[Euler's formula]] · ← [[Gradient flow and spectral learning]] · ← [[Graph heat flow]] · → [[Hamiltonian systems and symplectic Euler]]

## the hook
the system $x' = Ax$ with $A=\operatorname{diag}(-1,-1000)$. both eigenvalues negative --> everything decays. the second coordinate is DEAD by $t=0.005$.
	so just run forward Euler with $h = 0.003$, who cares about accuracy on a coordinate that's already zero... right?
	second coordinate gets multiplied by $1-1000\cdot0.003 = -2$ EVERY step --> $1,-2,4,-8,\dots$ --> the thing that is dead in reality **explodes** on the computer
	(WHY THE FUCK DOES A DECAYING SYSTEM EXPLODE?) --> because the step size and the matrix are talking to each other, and the note is about that conversation

## 1. the continuous side: $e^{At}$
scalar: $z'=az \Rightarrow z=e^{at}z_0$ (the [[Euler's formula]] note: velocity = $a\times$ position)
matrix: same sentence, $x' = Ax \Rightarrow x(t)=e^{At}x_0$ with
$$e^{At} = I + At + \tfrac{(At)^2}{2!}+\dots$$
	↳ nobody sums that. if $A=V\Lambda V^{-1}$ (diagonalizable) then $A^k = V\Lambda^kV^{-1}$ so
$$\boxed{e^{At} = V\,\mathrm{diag}(e^{\lambda_1 t},\dots,e^{\lambda_n t})\,V^{-1}}$$
	--> 3 steps: **change coordinates** ($c=V^{-1}x_0$), **let each coordinate evolve alone** ($c_i e^{\lambda_i t}$), **change back**
	numbers: $A=\begin{pmatrix}-1&2\\0&-3\end{pmatrix}$, eigenvalues $-1,-3$, eigenvectors $(1,0)$ and $(1,-1)/\sqrt2$. $t=0.7$: $e^{At}=\begin{pmatrix}0.4966&0.3741\\0&0.1225\end{pmatrix}$, and $Ve^{\Lambda t}V^{-1}$ gives the same four numbers (checked)

> [!info] difference to [[Gradient flow and spectral learning]]
> there $A=-H$ was SYMMETRIC --> orthogonal eigenvectors, real eigenvalues, no rotation, $V^{-1}=V^\top$. here $A$ is anything. skewed axes, complex pairs, Jordan blocks. the whole new zoo comes from dropping "symmetric".

~~every linear system is "decay along some axes"~~ no: with complex eigenvalues no real axis is invariant at all, the matrix turns things

## 2. the 2×2 zoo from two numbers
$\lambda^2 - \tau\lambda + \Delta = 0$ with $\tau=\operatorname{tr}A$, $\Delta=\det A$ --> $\lambda = \tfrac{\tau}{2}\pm\sqrt{\tau^2/4-\Delta}$
	--> the sign of $\Delta$, the sign of $\tau$, and the sign of $\tau^2-4\Delta$ draw the whole map

| picture | $A$ | $\tau$ | $\Delta$ | $\tau^2-4\Delta$ | eigenvalues |
|---|---|---|---|---|---|
| stable **node** | $\begin{pmatrix}-1&2\\0&-3\end{pmatrix}$ | −4 | 3 | 4 | −1, −3 |
| **saddle** | $\begin{pmatrix}1&2\\2&-2\end{pmatrix}$ | −1 | −6 | 25 | 2, −3 |
| stable **spiral** | $\begin{pmatrix}-0.5&-2\\2&-0.5\end{pmatrix}$ | −1 | 4.25 | −16 | −0.5 ± 2i |
| **center** | $\begin{pmatrix}1&-2\\1&-1\end{pmatrix}$ | 0 | 1 | −4 | ± i |
| **degenerate** node | $\begin{pmatrix}-1&1\\0&-1\end{pmatrix}$ | −2 | 1 | 0 | −1, −1 (one eigenvector) |

> [!tip] the parabola $\tau^2=4\Delta$ is the border between "real" and "complex"
> $\Delta<0$ --> saddle (always, product of eigenvalues negative = one each side). $\Delta>0,\tau<0$ --> sink (node under the parabola's outside, spiral inside). $\tau=0,\Delta>0$ --> center, the knife edge.
	the degenerate one sits ON the parabola: $x(t) = e^{-t}\big(x_0 + t\,y_0,\; y_0\big)$ --> polynomial × exponential, a Jordan block's $t e^{-t}$. it peaks at $t=1$ with the factor $e^{-1}=0.37$ before it decays

the center is special: $\tau=0$ exactly. wiggle $A$ by $\pm0.01$ on the diagonal --> slow spiral in or out. **centers are not robust**, nodes/saddles/spirals are. (that's the same fragility as "$|e^{i\theta}|=1$ can't be approximately true" in [[Euler's formula]])

## 3. complex eigenvalues = rotation × growth
$\lambda=\alpha\pm i\omega$ with a complex eigenvector $v=u+iw$ --> real solutions live in the plane spanned by $u,w$ and
$$x(t) = e^{\alpha t}\,R(\omega t)\,x_0\quad(\text{in the }u,w\text{ coordinates})$$
	--> **$\alpha$ = how fast the radius shrinks/grows, $\omega$ = how fast the angle turns**. it's literally $z'=(\alpha+i\omega)z$ from the other note, with $z=$ (coordinate along $u$) $+ i\,$(coordinate along $w$)
	spiral above: $\alpha=-0.5,\omega=2$ --> one lap takes $2\pi/2=3.14$ s, radius shrinks by $e^{-0.5\cdot3.14}=0.208$ per lap (computed)

## 4. now the computer: forward Euler is $z\mapsto 1+h\lambda$
one step: $x_{k+1} = x_k + h A x_k = (I+hA)x_k$. diagonalize: each mode gets multiplied by $1+h\lambda_i$.
	truth multiplies by $e^{h\lambda}$ ($=1+h\lambda+\tfrac{(h\lambda)^2}{2}+\dots$), Euler keeps the first two terms.
	decays iff $|1+h\lambda|<1$. write $z=h\lambda$ (complex plane):
$$\boxed{\text{forward Euler stable}\iff |1+z|<1\iff z\in\text{disc centred at }-1,\text{ radius }1}$$
	--> for REAL $\lambda<0$: $-2<h\lambda<0$, i.e. $h<2/|\lambda|$ (the [[Gradient flow and spectral learning]] bound $\eta<2/\lambda_{\max}$, same thing, $\eta=h$)
	--> the disc is tiny compared with the true stable set (the whole left half-plane). **every eigenvalue** must land in it, and the fastest one sets $h$.

> [!question]- naive question: why not just pick $h$ small enough? it's only one constant
> you can, and that's the problem when $\lambda$'s are far apart. cost = (time to cover) / $h$. the fast mode forces $h$ even after it has vanished from the solution. that's **stiffness**.

### 4.1 the stiff example, with numbers
$A=\operatorname{diag}(-1,-1000)$, goal: reach $t=1$, true answer $(e^{-1},0)=(0.368,0)$

| method | $h$ | multipliers (slow, fast) | verdict |
|---|---|---|---|
| forward | 0.001 | 0.999, **0** | OK. 1000 steps, slow coordinate $0.3677$ (true 0.3679) |
| forward | 0.002 | 0.998, **−1** | edge: fast coordinate flips sign forever, never decays |
| forward | 0.003 | 0.997, **−2** | explodes |
| forward | 0.1 | 0.9, **−99** | absurd |
| backward | 0.1 | 0.909, **0.0099** | fine, 10 steps |

	forward needs $h<2/1000=0.002$ --> **500+ steps** to reach $t=1$ just to babysit a coordinate that is 0 after $t\approx0.005$. backward (implicit) takes 10 steps of $h=0.1$ and gets $(1/1.1)^{10}=0.3855$ for the slow coordinate (true 0.3679; **error 0.018** from a first-order method, but nothing explodes)

### 4.2 backward Euler: solve instead of step
$x_{k+1} = x_k + hAx_{k+1}\Rightarrow x_{k+1}=(I-hA)^{-1}x_k$, multiplier $\dfrac1{1-z}$
$$\text{stable}\iff|1-z|>1\iff z\text{ OUTSIDE the disc centred at }+1\text{ radius }1$$
	--> contains the **whole left half-plane**, so any stable system stays stable for ANY $h>0$ (this is **A-stability**). price: one linear solve with $(I-hA)$ per step (nonlinear $f$ --> Newton).
	and the flip side: it also "stabilizes" some unstable things ($\lambda=+1,h=3$ gives $1/(1-3)=-0.5$, decays while the truth grows). in the real right half plane, the implicit method can be WRONG in the comforting direction. ↔ trapezoid rule $\frac{1+z/2}{1-z/2}$ is stable on exactly the left half-plane, no more no less

## 5. break it: just past $2/|\lambda|$
$A=\operatorname{diag}(-1,-1000)$, start $(1,1)$, forward Euler with $h=0.0021$ (= $2.1/1000$, only 5% over the limit)
	multiplier $1-2.1=-1.1$. the fast coordinate: $-1.1,\ 1.21,\ -1.61\ (k=5),\ 2.59\ (k=10),\ 117\ (k=50),\ 1.4\cdot10^4\ (k=100)$,
	at $t=1$ ($k=476$): $\approx 5\times10^{19}$, while the true value is $e^{-1000}=0$.
	and $h=0.0019$ (5% under)? multiplier $-0.9$: still flipping signs, but $0.9^{500}=1.3\times10^{-23}$ --> fine.
	==5% on the step = 19 orders of magnitude on the answer.== the stability limit is a CLIFF, not a slope

> [!warning] accuracy ≠ stability
> $h=0.0019$ is stable but the fast coordinate flips sign each step while truth is monotone, so it's *stable and wrong* for the first 20 steps. stability only says errors don't grow. the slow mode's accuracy is first order in $h$.

## 6. pure rotation: forward Euler spirals OUT
$x'=\begin{pmatrix}0&1\\-1&0\end{pmatrix}x$, i.e. $z'=-iz$ (a circle, [[Euler's formula]] with $\omega=\mp1$). $\lambda=\pm i$, so $z=h\lambda=\pm ih$ sits ON the imaginary axis --> and the disc $|1+z|<1$ touches the imaginary axis only at $0$. 
$$|1+ih|=\sqrt{1+h^2}>1\quad\text{for every }h>0$$
	--> **forward Euler is unstable on a center, for ALL step sizes**. same "honest footnote" as the $(1+i\pi/n)^n$ road in the other note: straight steps leave the circle OUTWARD, I just promised the drift goes to 0.
	one lap = $n=2\pi/h$ steps, radius after one lap $=(1+h^2)^{n/2}$:

| steps per lap $n$ | $h$ | forward, radius after 1 lap | backward, radius after 1 lap |
|---|---|---|---|
| 16 | 0.393 | 3.15 | 0.317 |
| 32 | 0.196 | 1.83 | 0.546 |
| 64 | 0.098 | 1.36 | 0.736 |

	$h=0.1$, 10 laps (630 steps): radius $\approx 23$, energy $\times527$. at $h=2\pi/32$ and 10 laps: radius 425, **energy ×1.8e5 (value $9.0\times10^4$)**.
	backward Euler is the mirror: $1/\sqrt{1+h^2}$ --> spirals IN (fake damping, a rotation that slowly forgets). the two errors cancel in the **trapezoid/midpoint rule** ($|(1+ih/2)/(1-ih/2)|=1$ exactly, norm stays 1.000 in the check).
	**symplectic (semi-implicit) Euler** for $q'=p,\ p'=-q$: first $p\leftarrow p-hq$, THEN $q\leftarrow q+hp$ (use the NEW $p$). the step matrix has $\det=1$ --> area preserved, energy cannot drift. $h=2\pi/32$ over 10 laps: energy $\frac12(q^2+p^2)$ stays between $0.456$ and $0.554$ (starts at 0.5), no trend. it's a rotation of a slightly squashed ellipse. full story --> [[Hamiltonian systems and symplectic Euler]]

> [!note] why the center is the nasty case
> for a spiral-in ($\alpha<0$), forward Euler has some slack: $|1+h(\alpha+i\omega)|^2 = (1+h\alpha)^2+h^2\omega^2<1$ needs $h<\dfrac{-2\alpha}{\alpha^2+\omega^2}$. for $\alpha=-0.5,\omega=2$: $h<0.235$. for $\alpha\to0^-$ the allowed $h\to0$: **the more oscillatory the mode, the smaller the step**. this is why wave-like systems demand RK4 or symplectic methods, [[Runge Kutta and error control]].

## 7. non-normal matrices: stable, and still a big transient
all eigenvalues in the left half-plane --> $e^{At}\to0$. but "$\to0$" isn't "monotone". take
$$A=\begin{pmatrix}-1&10\\0&-2\end{pmatrix},\quad\lambda=-1,-2,\quad e^{At}=\begin{pmatrix}e^{-t}&10(e^{-t}-e^{-2t})\\0&e^{-2t}\end{pmatrix}$$
	start $x_0=(0,1)$. the corner term $10(e^{-t}-e^{-2t})$ peaks at $t=\ln 2$ with value $10(\tfrac12-\tfrac14)=2.5$. $\|x(\ln 2)\|=2.51$ (computed), and the operator norm $\|e^{At}\|_2$ peaks at $2.563$ near $t=0.66$, then decays: $2.36$ at $t=1$, $0.476$ at $t=3$, $0.0034$ at $t=8$.
	the **symmetric part** $\tfrac12(A+A^\top)$ has eigenvalues $-6.52, +3.52$ --> positive! that's the "energy can grow" signal. normal matrices ($AA^\top=A^\top A$) have no such transient: $\|e^{At}\|=e^{\alpha_{\max}t}$.
	forward Euler $h=0.1$: $I+hA=\begin{pmatrix}0.9&1\\0&0.8\end{pmatrix}$, eigenvalues $0.9,0.8$, all inside the unit circle. the norm $\|(I+hA)^k\|$ rises to $2.76$ at $k=6$ and falls to $1.0$ at $k=20$, $0.05$ at $k=50$.
	--> **eigenvalues predict the end, not the middle**. a nonlinear system near the same equilibrium can be kicked out of the basin during the bump, so linearization is local in size too. ($\leftrightarrow$ [[Nonlinear stability and bifurcations]])

> [!question]- check: why is the bump from the off-diagonal 10?
> $e^{At}$'s upper right is the difference of two decaying exponentials $e^{-t}-e^{-2t}$, which starts at 0, rises (the slower one lasts), then dies. the 10 is how strongly mode 2 feeds mode 1. eigenvectors $(1,0)$ and $(10,-1)/\sqrt{101}$ are nearly parallel --> $V$ is badly conditioned (cond $=20.0$), and that cond is the transient's headroom: $\|e^{At}\|\le\kappa(V)e^{\alpha t}$.

## 8. where in ML
- **GD on a quadratic IS explicit Euler on the gradient flow**: $w_{k+1}=w_k-\eta Hw_k=(I-\eta H)w_k$, $h=\eta$, $A=-H$. symmetric $H$ --> real eigenvalues --> condition $\eta<2/\lambda_{\max}$ --> the note [[Gradient flow and spectral learning]] and its modes $(1-\eta\lambda)^k$. this note = the same story WITHOUT symmetry.
- **non-symmetric = games**: simultaneous gradient descent-ascent on $f(x,y)=xy$ gives $\dot x=-y,\dot y=x$ (a center!). GDA with step $\eta=0.1$ multiplies the radius by $\sqrt{1+\eta^2}=1.005$ per step; after 100 steps $\times1.64$, forever outward. that's the forward Euler instability of §6, and why GAN training needs extragradient/optimistic/implicit steps.
- **momentum is a 2D linear system**: heavy ball on a mode $\lambda$: $\begin{pmatrix}x_{k+1}\\x_k\end{pmatrix}=\begin{pmatrix}1+\beta-\eta\lambda&-\beta\\1&0\end{pmatrix}\begin{pmatrix}x_k\\x_{k-1}\end{pmatrix}$, $\tau=1+\beta-\eta\lambda$, $\Delta=\beta$. in the complex region ($\tau^2<4\Delta$) $|r|=\sqrt\beta$ for BOTH eigenvalues. with $\kappa=100$ ($\lambda\in[1,100]$): GD best rate $(\kappa-1)/(\kappa+1)=0.980$ (about 691 steps to $10^{-6}$), heavy ball with $\beta=0.669,\eta=0.0331$: rate $\sqrt\beta=0.818$ for every mode at once (**69 steps**). it's a SPIRAL in the 2D phase plane. ↔ [[SGD momentum and Adam]]
- **linear recurrent / state-space models** (S4, S5, Mamba): continuous $h'=Ah+Bu$ with $A$ diagonal, $\operatorname{Re}\lambda<0$, then DISCRETIZE with step $\Delta$ into $h_{k+1}=\bar Ah_k+\bar Bu_k$. the discretization is a choice of integrator = a point on the multiplier map $z\mapsto m(z)$:

| $\lambda=-20,\ \Delta=0.1$ ($z=-2$) | $\bar A=m(z)$ | note |
|---|---|---|
| exact / **ZOH** (zero-order hold) | $e^{-2}=0.135$ | the one Mamba uses for $A$ |
| forward Euler | $1+z=-1.0$ | marginal, sign-flipping |
| backward Euler | $1/(1-z)=0.333$ | always stable |
| bilinear (S4) | $\frac{1+z/2}{1-z/2}=0.000$ | A-stable, but kills this mode in one step |

	and $\bar B$ (ZOH) $=\lambda^{-1}(e^{\Delta\lambda}-1)B=0.0432B$ vs Euler's $\Delta B=0.1B$. =="which integrator" = "what does the model do to its fast modes"==. also, a learned $\Delta$ per token (Mamba) = a learned step size, trading memory ($\bar A\approx1$, small $\Delta$) against reset ($\bar A\approx0$, large $\Delta$).
	```python
	import numpy as np; lam, D = -20., .1
	Abar = np.exp(D*lam)                 # ZOH: 0.1353
	Bbar = (Abar - 1)/lam                # times B: 0.0432
	```
- a plain **linear RNN** $h_{k+1}=Wh_k$ is already discrete time: stable iff spectral radius $<1$ (the UNIT disc, not the left half-plane). the Euler map takes the left half-plane's disc $|1+z|<1$ to the unit disc.
```python
import numpy as np
A = np.array([[-1.,10],[0,-2]]); M = np.eye(2)+0.1*A
P = np.eye(2); print(max(np.linalg.norm(P := M@P, 2) for _ in range(200)))   # 2.757, eigs 0.9, 0.8
```

## check yourself
> [!question]- $A=\begin{pmatrix}0&-3\\3&0\end{pmatrix}$, forward Euler with $h=0.01$. radius after $1000$ steps?
> $\lambda=\pm3i$, $|1+3ih|=\sqrt{1+9\cdot10^{-4}}=1.00045$ per step; $1000$ steps --> $(1.0009)^{500}=e^{0.45}\approx1.57$ (computed: $1.568$). exact: $1$.

> [!question]- stiff system $\operatorname{diag}(-1,-1000)$: largest forward-Euler step? what's the multiplier of the fast mode at $h=0.1$?
> $h<0.002$. at $h=0.1$ it's $1-100=-99$. implicit: $1/101=0.0099$.

> [!question]- $\tau=-1,\Delta=4.25$ vs $\tau=-4,\Delta=3$: which is a spiral and why?
> first: $\tau^2-4\Delta=1-17=-16<0$ --> complex --> spiral ($-0.5\pm2i$). second: $16-12=4>0$ --> real $-1,-3$, node.

> [!question]- eigenvalues all negative, yet $\|x(t)\|$ grows for a while. possible?
> yes when $A$ is non-normal (symmetric part has a positive eigenvalue). example above: peak $2.5\times$ the start.

> [!question]- does implicit Euler let you pick ANY step for ANY system?
> stability yes for stable linear systems, accuracy no, and unstable modes ($\operatorname{Re}\lambda>0$ with $|1-z|>1$) can be wrongly damped.

> [!quote] the whole note in 1 line
> the matrix decides where the eigenvalues are, the integrator decides which set they must land in, and forward Euler's set is a small disc that your fastest (or most oscillatory) mode can leave.

next promised: [[Second-order oscillators and resonance]] (the same matrix with $\tau=-\gamma$, $\Delta=\omega_0^2$) · [[Runge Kutta and error control]] (bigger stability regions) · [[Hamiltonian systems and symplectic Euler]]
