---
video: ""
tags: [math/linear-algebra, manim]
---

# QR, SVD and numerical least squares: orthogonal moves are free

<div align="center" style="color:#FF7F50"><b>closest point = perpendicular residual -> never form XᵀX (it squares κ) -> reflect X into triangular form with Householder (orthogonal, so no error growth) -> or rotate-stretch-rotate with the SVD and divide by σ only where σ is trustworthy</b></div>

> [!abstract] the flow
> $y$ is not in the column space → project: ==residual ⟂ every column== → normal equations $X^\top Xw=X^\top y$ (correct on paper, **bad in float**: $\kappa^2$) → $X=QR$ by **Householder** reflections → $Rw=Q^\top y$ → $X=U\Sigma V^\top$ → $w=V\Sigma^{+}U^\top y$ (min-norm when many answers) → ridge / truncation = **filters** on $1/\sigma_i$ → error $\approx\kappa\varepsilon$ not $\kappa^2\varepsilon$

![[ǀEDǀ-QR-SVD-and-numerical-least-squares.excalidraw]]

▶ video · companion pdf · 6:38 · deep dive (11 pp) · ← [[Gram matrix]] · ↔ [[Conditioning and preconditioning]] · ↔ [[PCA]] · → [[Implicit acceleration by overparameterization]] · → [[Double Descent]]

> [!note] convention (deviation, said once)
> the vault writes $X\in\mathbb R^{n\times d}$, weights $w$, targets $y$. The **video and the PDF use the numerical-linear-algebra letters** $A,x,b$ (so $A=X$, $x=w$, $b=y$) because LAPACK and every textbook do. Here I use $X,w,y$ and say so when a picture uses the others. Also: the vault's loss is $\|Xw-y\|^2/(2n)+\lambda\|w\|^2/2$, so its ridge $\lambda$ equals $\lambda_{\text{here}}/n$ below (I write the unnormalized $\lambda\|w\|^2$).

## the hook
fit a degree-15 polynomial to 40 points. NO noise: I choose the 16 coefficients myself, generate $y=Vw_\star$ exactly, and ask the computer to give them back
	$V$ = Vandermonde, $\kappa(V)=1.5\times10^{11}$
the 2-line textbook answer `np.linalg.solve(V.T@V, V.T@y)` returns coefficients wrong by a factor of ==1.56 (relative error; zero correct digits)==
	and its residual $\|Vw-y\|/\|y\|$ is $9\times10^{-9}$ -> **the curve fits, the coefficients are garbage**
`scipy.linalg.cho_factor(V.T@V)` doesn't even run: "13-th leading minor not positive definite" -> a Gram matrix of independent columns that the computer thinks is NOT PD
	-> same data, same math, `np.linalg.qr` gets $8.5\times10^{-7}$. wtf is the difference?

## 1. least squares = projection
3 points $(0,1),(1,3),(2,2)$ and a line $w_0+w_1x$: three equations, two unknowns, no solution
$$X=\begin{pmatrix}1&0\\1&1\\1&2\end{pmatrix},\quad y=\begin{pmatrix}1\\3\\2\end{pmatrix}$$
the columns of $X$ span a PLANE in $\mathbb R^3$; $y$ sticks out of it -> ask for the **closest point of the plane**
$$\hat y=Xw=\begin{pmatrix}1.5\\2\\2.5\end{pmatrix},\qquad r=y-\hat y=\begin{pmatrix}-0.5\\1\\-0.5\end{pmatrix},\quad \|r\|=\sqrt{1.5}=1.2247$$
	$w=(1.5,\,0.5)$ -> the line $1.5+0.5x$

closest point $\iff$ the gap is perpendicular to the plane:
$$X^\top r=\begin{pmatrix}1&1&1\\0&1&2\end{pmatrix}\begin{pmatrix}-0.5\\1\\-0.5\end{pmatrix}=\begin{pmatrix}0\\0\end{pmatrix}$$
	$\Rightarrow X^\top(y-Xw)=0\Rightarrow$ ==$X^\top Xw=X^\top y$== the **normal equations** ("normal" = perpendicular)
	~~so just solve them~~ -> correct in exact arithmetic, a trap in floating point -> $G=X^\top X$ is the [[Gram matrix]], and $\kappa(G)=\kappa(X)^2$

> [!success]- answer: why is the *fit* unique even when $w$ isn't?
> the projection $\hat y$ onto the column space is unique. If columns are dependent, $w$ can move along the null space of $X$ and $\hat y$ doesn't change. So fitted values: unique; coefficients: a whole affine family (section 6 picks one).

## 2. QR by Householder: one mirror per column
goal: $X=QR$, $Q$ orthogonal, $R$ upper triangular. Then $\|Xw-y\|=\|Rw-Q^\top y\|$ (orthogonal maps keep lengths) and the bottom rows of $R$ are zero -> the top $d$ rows are solved exactly, the rest is the residual
how to zero a column without stretching anything? a **mirror**
$$H=I-\frac{2vv^\top}{v^\top v},\qquad v=a+\operatorname{sign}(a_1)\,\|a\|\,e_1\ \Rightarrow\ Ha=-\operatorname{sign}(a_1)\|a\|\,e_1$$
	$a=(3,4)$: $v=(8,4)$, $H=\begin{pmatrix}-0.6&-0.8\\-0.8&0.6\end{pmatrix}$, $Ha=(-5,0)$, same length 5
	first column of our $X$: $a=(1,1,1)$, $v=(2.732,1,1)$, $Ha=(-1.732,0,0)$
	the **sign** makes $a$ and $\|a\|e_1$ ADD instead of cancel (if $a\approx\|a\|e_1$, $v=a-\|a\|e_1$ would subtract two almost-equal numbers -> garbage direction)
the key fact: ==$H^\top H=I$ for ANY $v$== (it's a reflection) -> do $H_1$ on column 1, $H_2$ on the lower block for column 2, ... -> $H_d\cdots H_1X=R$, $Q=H_1\cdots H_d$
	for our line: $R=\begin{pmatrix}-1.732&-1.732\\0&-1.414\end{pmatrix}$, $Q^\top y=(-3.464,\,-0.707)$

## 3. why Gram–Schmidt loses orthogonality
Gram–Schmidt ([[Gram matrix]] has the exact version) is the same $X=QR$ built by SUBTRACTING projections: $q_j\leftarrow a_j-\sum_i(q_i^\top a_j)q_i$
	when $a_j$ is almost in the span of the earlier $q$'s, you subtract two nearly equal vectors -> **cancellation** -> the leftover is mostly rounding noise, and it is NOT orthogonal to the old $q$'s
	Householder never subtracts nearby things; each step is a product of orthogonal matrices -> orthogonality is built in
$\|Q^\top Q-I\|_F$ (computed, float64; 0 = perfect, ~1 = $Q$ is garbage):

| matrix | $\kappa$ | classical GS | modified GS | Householder |
|---|---|---|---|---|
| Vandermonde 15 pts, deg 7 | $1.1\times10^5$ | $9.8\times10^{-7}$ | $3.9\times10^{-12}$ | $9.4\times10^{-16}$ |
| Hilbert 8 | $1.5\times10^{10}$ | 1.42 | $3.0\times10^{-7}$ | $1.2\times10^{-15}$ |
| Hilbert 12 | $1.7\times10^{16}$ | 5.48 | 0.11 | $1.4\times10^{-15}$ |
	row 1 matches the folklore: classical $\approx\kappa^2\varepsilon=1.3\times10^{-6}$, modified $\approx\kappa\varepsilon=1.2\times10^{-11}$, Householder $\approx\varepsilon=1.1\times10^{-16}$
	rows 2–3: $\kappa^2\varepsilon$ is already $>1$ so classical just saturates (the "Q" is not orthogonal at all)
	at $\kappa\approx1/\varepsilon$ (Hilbert 12) Householder is STILL at $10^{-15}$. It does not care about $X$.

> [!warning] modified GS is not "fixed": it still loses $\kappa\varepsilon$. And for least squares, MGS is only OK if you treat $y$ as an extra column (Björck). Householder is the default for a reason.

## 4. solving
once you have $Q,R$ ($d\times d$ triangle on top):
$$\boxed{\,Rw=Q^\top y\,}$$
back-substitution. our line: $-1.414\,w_1=-0.707\Rightarrow w_1=0.5$ (slope), then $-1.732w_0-1.732(0.5)=-3.464\Rightarrow w_0=1.5$ ✓
	the part of $Q^\top y$ below row $d$ has norm $\|r\|$ (the residual comes for free)
	cost: $2nd^2-\tfrac23d^3$ flops (vs $nd^2+\tfrac13d^3$ to form $X^\top X$ and Cholesky it: ~2x cheaper, and that's the whole price of 8 digits)

## 5. the SVD: rotate, stretch, rotate
$$X=U\Sigma V^\top\quad(U^\top U=I,\ V^\top V=I,\ \Sigma=\operatorname{diag}(\sigma_1\ge\sigma_2\ge\dots\ge0))$$
every matrix = rotate/reflect ($V^\top$) -> stretch each axis ($\Sigma$) -> rotate/reflect ($U$). The unit circle becomes an ellipse with semi-axes $\sigma_i$
	$M=\begin{pmatrix}2&1\\0&1.5\end{pmatrix}$: $\sigma=(2.379,\,1.261)$, $V^\top$ rotates by $-39.7^\circ$, $U$ by $23.7^\circ$
	==$\kappa_2(X)=\sigma_1/\sigma_{\min}$== = how elongated the ellipse is = how much the problem amplifies error ($M$: 1.89)
	$X^\top X=V\Sigma^2V^\top$ -> eigenvalues $\sigma_i^2$ -> $\kappa(X^\top X)=\kappa(X)^2$. there's the square, in one line
	-> the same $V,\Sigma$ ARE [[PCA]] (centered data) and the eigen-directions of the Hessian in [[Conditioning and preconditioning]]

## 6. pseudoinverse and the minimum-norm solution
undo the three moves in reverse:
$$X^{+}=V\,\Sigma^{+}\,U^\top,\qquad \Sigma^{+}=\operatorname{diag}(1/\sigma_i\ \text{if}\ \sigma_i>0,\ \text{else }0),\qquad \boxed{w=X^{+}y}$$
	a zero singular value has no inverse -> leave it at **0** (don't divide)
**underdetermined**: one equation, two unknowns, $w_1+2w_2=5$ -> a whole LINE of exact solutions
	$X^+y=(1,2)$, $\|w\|=2.24$. Others: $(5,0)$ has $\|w\|=5$, $(0,2.5)$ has 2.5. Every other solution = $(1,2)+t(2,-1)$, an extra piece in the **null space** that changes nothing and costs length
	bigger: $X=\begin{pmatrix}1&2&3\\2&1&0\end{pmatrix}$, $y=(6,3)$: $X^+y=(1,1,1)$, $\|w\|=1.73$; $(0,3,0)$ also solves it, $\|w\|=3$
	**rank-deficient**: $X$ = two identical columns of ones, $y=(1,2,3)$: `lstsq` returns $(1,1)$, not $(2,0)$ -> the min-norm point of the family
==gradient descent from $w=0$ on $\|Xw-y\|^2$ only ever adds $X^\top(\cdot)$ = rows of $X$ = **stays in the row space** -> converges to exactly $X^+y$== (checked: GD from 0 on the 2×3 example lands on $(1,1,1)$)
	-> this is the implicit bias of interpolation: when $d>n$ many weights have zero loss and GD quietly picks the min-norm one -> [[Double Descent]], [[Implicit acceleration by overparameterization]]

## 7. filter factors: ridge and truncation
$w=\sum_i\frac{u_i^\top y}{\sigma_i}v_i$ -> noise in $y$ lives in EVERY direction $u_i$, and the weak ones get multiplied by $1/\sigma_i$
	$\sigma=1,0.1,0.01,0.001$: gain $1,\,10,\,100,\,1000$. noise $0.01$ in the $\sigma=0.001$ direction -> error ==10== in $w$ (pinv)
| | gain on $u_i^\top y$ | at $\sigma=0.001$ ($\lambda=10^{-2}$) | noise 0.01 becomes |
|---|---|---|---|
| plain pinv | $1/\sigma$ | 1000 | 10 |
| ridge | $\dfrac{\sigma}{\sigma^2+\lambda}=\dfrac1\sigma\cdot\dfrac{\sigma^2}{\sigma^2+\lambda}$ | 0.0999 | 0.001 |
| truncated SVD (cut $\tau=0.05$) | $1/\sigma$ if $\sigma>\tau$ else 0 | 0 | 0 |
	**filter factor** $f_i=\sigma_i^2/(\sigma_i^2+\lambda)$: $\sigma=1$: 0.99 · 0.1: 0.5 · 0.01: 0.0099 · 0.001: $10^{-4}$
	ridge = SMOOTH filter (rolls off around $\sigma\approx\sqrt\lambda$), truncation = HARD filter. Both throw away the directions the data can't be trusted on, i.e. pay a little **bias** for a lot less **variance** ([[Regularization]], [[Weight Decay]])
	ridge can also be done through QR on the stacked matrix $\binom{X}{\sqrt\lambda I}$, never via $X^\top X+\lambda I$ if $\kappa$ is large

## 8. backward stability and the error bound
**backward stable**: the computed $\hat w$ is the exact answer to a slightly perturbed problem, $\|\delta X\|\le c\,\varepsilon\|X\|$. Householder QR and the SVD solvers are. Then the forward error is that perturbation times the sensitivity of the problem:
$$\boxed{\frac{\|\hat w-w\|}{\|w\|}\lesssim\kappa(X)\,\varepsilon}\qquad\text{vs. normal equations}\qquad\lesssim\kappa(X)^2\,\varepsilon$$
	degree-15 Vandermonde: $\kappa\varepsilon=3.3\times10^{-5}$ (observed QR $8.5\times10^{-7}$, SVD $9.4\times10^{-7}$ ✓ below the bound), $\kappa^2\varepsilon=5.0\times10^{6}$ (so "relative error 1.56" is the computer saying "I know nothing")
	$\kappa\varepsilon$ is the best ANYONE can do: the problem itself multiplies rounding in $X$ by $\kappa$. So QR isn't clever, normal equations are wasteful
	honest footnote: with a large residual, even QR picks up a $\kappa^2\varepsilon\,\|r\|/(\|X\|\|w\|)$ term (Golub–Van Loan, Thm 5.3.1). In my 40×16 experiment, noise of 0.1 (residual 15% of $\|y\|$) and QR's error still stayed at $7\times10^{-7}$ (measured against an 80-digit mpmath solution), so the bound is conservative here. It is a worst case, not a guarantee of failure.

## 9. what numpy actually calls
| call | LAPACK | what it is |
|---|---|---|
| `np.linalg.qr(X)` | `geqrf` + `orgqr` | Householder QR |
| `np.linalg.lstsq(X, y)` | `gelsd` | SVD (divide and conquer); treats $\sigma<\texttt{rcond}\cdot\sigma_1$ as 0 |
| `np.linalg.pinv(X)` | `gesdd` | SVD, default `rcond=1e-15` (numpy 2.2) |
| `scipy.linalg.lstsq(X, y)` | `gelsd` (default), `gelsy`, `gelss` | SVD or pivoted QR |
| `np.linalg.solve(X.T@X, X.T@y)` | `gesv` (LU) | the trap |
	`lstsq` default `rcond=None` means $\varepsilon\cdot\max(n,d)$: for the 40×16 matrix $=8.9\times10^{-15}$ relative. That's the truncated-SVD cutoff of section 7, just set at "numerically zero"
	`pinv(X)@y` is slightly worse than `lstsq`: it forms $X^+$ explicitly (residual $6.6\times10^{-7}$ vs $6\times10^{-16}$ on the break-it problem). Use `lstsq` for solving, `pinv` when you need the matrix

## the whole argument
> [!tip] one chain
> $X^\top Xw=X^\top y$ is right and fragile. Orthogonal matrices preserve lengths, so multiplying by them never amplifies error: $\|Xw-y\|=\|Rw-Q^\top y\|$ and $\|X\|=\|\Sigma\|$. The only error you cannot remove is the problem's own sensitivity, $\kappa=\sigma_1/\sigma_d$. Forming $X^\top X$ squares that sensitivity; Householder/SVD pay it once.
$$\boxed{\ \text{error}_{\text{QR/SVD}}\approx\kappa\,\varepsilon\qquad\text{error}_{\text{normal}}\approx\kappa^2\,\varepsilon\ }$$

## break it
degree-15 polynomial, 40 equispaced points on $[0,1]$, $\|w_\star\|$ known, $y=Vw_\star$ exactly. $\kappa(V)=1.5\times10^{11}$, $\varepsilon=1.1\times10^{-16}$
| method | coefficient rel. error | residual $\|Vw-y\|/\|y\|$ |
|---|---|---|
| normal equations (`solve`) | **1.56** | $9.0\times10^{-9}$ |
| Cholesky on $V^\top V$ | fails: not positive definite | |
| classical-GS QR | $1.8\times10^{4}$ | $1.6\times10^{-2}$ |
| Householder QR (`np.linalg.qr`) | $8.5\times10^{-7}$ | $1.5\times10^{-16}$ |
| SVD (`V@diag(1/s)@U.T`) | $9.4\times10^{-7}$ | $2.8\times10^{-16}$ |
	$\kappa^2=2\times10^{22}\gg1/\varepsilon\approx9\times10^{15}$ -> normal equations are numerically singular, so they must fail
	classical-GS QR is WORSE than normal equations: $Q$ lost orthogonality, so $Q^\top y$ is not the projection
	smallest singular value $5.9\times10^{-11}$, largest 8.86. A cutoff `rcond` $\approx10^{-8}$ would drop the last few directions and fit the data almost as well with stable coefficients -> truncated SVD (section 7)
	change the basis: Legendre (`np.polynomial.legendre.legvander`, on $[-1,1]$) instead of monomials and $\kappa$ collapses -> the CHOICE OF BASIS is a conditioning decision

## where in ML
- `torch.linalg.lstsq(X, y)` defaults to `gelsy` on CPU (pivoted QR); `torch.linalg.pinv` is SVD-based
- linear probes / closed-form heads: `lstsq` beats `inv(X.T@X)@X.T@y` once features are correlated (the [[Gram matrix]] of embeddings is nearly rank-deficient)
- ridge regression via SVD: `w = Vt.T @ (s/(s**2+lam) * (U.T@y))`, one SVD, then every $\lambda$ is free
- overparameterized nets: GD from small init in a linear model gives min-norm interpolation; the pseudoinverse is the closed form ([[Double Descent]])
- low-rank adapters / PCA / truncated SVD: keep the top-$k$ $\sigma_i$ = Eckart–Young best rank-$k$ ([[PCA]])
- $\kappa(H)=\kappa(X)^2$ for a least-squares Hessian: why preconditioning matters ([[Conditioning and preconditioning]])

## check yourself
> [!question]- why can't I just use `np.linalg.inv(X.T@X)` when `X` has $\kappa=10^9$?
> $\kappa(X^\top X)=10^{18}>1/\varepsilon\approx10^{16}$: the matrix is singular to double precision, the inverse is dominated by rounding. QR/SVD work with $\kappa=10^9$ and lose ~9 digits, keeping ~7.

> [!question]- why is the Householder sign $\operatorname{sign}(a_1)$ and not always $+$?
> $v=a+s\|a\|e_1$. If $a_1>0$ and you pick $-$, $a_1-\|a\|$ subtracts two nearly equal numbers when $a\approx a_1e_1$ -> cancellation, wrong direction. Matching the sign makes it an addition.

> [!question]- a $50\times200$ system: how many solutions, and which does `lstsq` return?
> if $X$ has rank 50: infinitely many exact solutions (a 150-dim family $w_0+\ker X$). `lstsq` returns the minimum-norm one, $X^+y$, the only one lying in the row space.

> [!question]- ridge with $\lambda=10^{-2}$ vs truncation at $\tau=0.05$: what happens to $\sigma=0.1$?
> ridge keeps half of it ($f=0.5$); truncation keeps all of it (0.1 > 0.05). At $\sigma=0.03$: ridge $f=0.083$, truncation drops it entirely.

> [!question]- does a good residual mean good coefficients?
> no: normal equations in the break-it: residual $9\times10^{-9}$ and coefficients off by 156%. The residual only sees $Vw$; the error lives in the near-null directions of $V$.

> [!quote] the whole note in 1 line
> least squares is a projection; compute it with orthogonal moves (Householder, SVD) that never amplify error, because squaring $\kappa$ by forming $X^\top X$ costs you half your digits.

next promised: [[Linear systems and Euler stability]] (the same $\kappa\varepsilon$ in solving $Ax=b$), and the Eckart–Young theorem with a proof.
