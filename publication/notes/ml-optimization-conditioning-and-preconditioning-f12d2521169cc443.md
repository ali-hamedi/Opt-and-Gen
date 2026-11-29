---
video: ""
tags: [ml/optimization, manim]
---

# Conditioning and preconditioning: ill-conditioning is a coordinate problem

<div align="center" style="color:#FF7F50"><b>κ = λ_max/λ_min = the zigzag in a long narrow valley --> GD pays ∝ κ iterations (momentum √κ) --> w = P^{1/2}u turns H into P^{1/2}HP^{1/2} --> P = diag(H)^{-1} is feature standardization, P = H^{-1} is Newton --> Adam, BatchNorm, natural gradient, Shampoo = cheaper P's</b></div>

> [!abstract] the flow
> quadratic loss → Hessian eigenvalues = curvature along each eigen-direction → **steep direction caps the step** ($\eta<2/\lambda_{\max}$), **flat direction sets the progress** → pay $\kappa$ → change coordinates ($P$) so the ratio shrinks → ladder: $P=I$ (GD) → diagonal (standardize, Adam) → Kronecker (Shampoo/K-FAC) → $H^{-1}$ (Newton)

![[ǀEDǀ-Conditioning-and-preconditioning.excalidraw]]

▶ video · companion pdf · 5:23 · deep dive (12 pp) · ← [[Gradient flow and spectral learning]] · ↔ [[Implicit acceleration by overparameterization]] · ↔ [[Gram matrix]] · → [[SGD momentum and Adam]]

## the hook
take least squares with 2 features. multiply the **second column by 1000**. NOTHING about the data changed (same predictions reachable; the weight on that feature is just 1000× smaller). now run gradient descent with the best step size i can find:

| scale $c$ of feature 2 | $\kappa$ | GD iterations to loss gap $10^{-6}$ |
|---|---|---|
| 1 | 3 | **10** |
| 10 | 134 | 463 |
| 100 | 13,334 | 46,055 |
| 1000 | 1,333,334 | **4,605,173** |

10 --> 4.6 million for a UNIT CHANGE. (WHY THE FUCK?) --> the thing that moved is $\kappa$, and GD pays $\kappa$ in iterations
	(setup: $x_1, x_2$ exactly standardized, correlation $\tfrac12$, so $H = X^\top X/n = \begin{pmatrix}1&c/2\\c/2&c^2\end{pmatrix}$; target $w^*=(1,1/c)$; start $0$; loss $\frac1{2n}\|Xw-y\|^2$ as in the ledger)

> [!question]- naive question: GD is "just go downhill", how can a *unit change* cost 460,000×?
> ==because "downhill" is measured in the coordinates you happened to pick.== the steepest-descent direction is the gradient, and the gradient depends on the metric. in a stretched coordinate system the steepest direction points across the valley, not along it. the cure is not a cleverer algorithm, it is **better coordinates** (see §4).

## 1. one number, two jobs
$L(w)=\tfrac12(w-w^*)^\top H(w-w^*)$, $H=H^\top\succ0$. eigen-decompose $H=\sum\lambda_i v_iv_i^\top$ --> the error in mode $i$ gets multiplied by $(1-\eta\lambda_i)$ each step ([[Gradient flow and spectral learning]]: that's the discrete cousin of $e^{-\lambda t}$)
	↳ stability: all $|1-\eta\lambda_i|<1$ <=> ==$\eta<2/\lambda_{\max}$== (the STEEP direction, the biggest $\lambda$, sets the speed limit)
	↳ progress: the mode with the smallest $\lambda_{\min}$ decays at $1-\eta\lambda_{\min}$ --> with $\eta\approx 1/\lambda_{\max}$ that's $1-1/\kappa$ (the FLAT direction sets how long you wait)

$$\kappa=\frac{\lambda_{\max}}{\lambda_{\min}}\qquad\text{= (speed limit)/(what the slowest mode needs)}$$

geometrically: level sets are ellipses with semi-axes $\propto 1/\sqrt{\lambda_i}$ --> $\kappa$ big = **long narrow valley**, aspect ratio $\sqrt\kappa$
	GD moves along $-\nabla L$ = perpendicular to the level set --> on the valley's walls that points ACROSS --> overshoot, bounce, creep along the floor = **zigzag**

picture it for $c=3$ (so the ellipse is visible): $\lambda=(0.728,\ 9.272)$, $\kappa=12.74$, stability limit $2/\lambda_{\max}=0.216$

## 2. the best step and why it is (κ−1)/(κ+1)
two curves in $\eta$: $|1-\eta\lambda_{\min}|$ (slowly falling) and $|1-\eta\lambda_{\max}|$ (falls fast, then climbs past 1). the worst factor is the MAX of them --> smallest where they cross:

$$1-\eta\lambda_{\min}=\eta\lambda_{\max}-1\ \Rightarrow\ \boxed{\eta^\ast=\frac{2}{\lambda_{\max}+\lambda_{\min}},\qquad \rho=\frac{\kappa-1}{\kappa+1}}$$

$c=3$: $\eta^*=0.200$, $\rho=0.854$, and GD needs **44** steps (loss gap $10^{-6}$). loss $\propto\rho^{2k}$ --> $k\approx\dfrac{\ln 10^6}{2\ln(1/\rho)}\approx\dfrac{\ln 10^6}{2\cdot 2/\kappa}$ --> ==iterations $\propto\kappa$==
	$\kappa=1{,}333{,}334$: $\rho=0.9999985$, $k=4{,}605{,}173$ (formula: 4,605,172.5)
	$\kappa=1$ (round bowl): one step with $\eta=1/\lambda$ and you're there
	at the optimum the signed factors are $\pm\rho$ --> **the best GD zigzags**: steep mode flips sign every step ($-\rho$), flat mode creeps ($+\rho$)

> [!warning] assumptions that bite
> exact for **quadratics** (or locally, near a minimum with $H$ = the Hessian there). for a nonconvex net the "$\kappa$" is a moving local quantity; for SGD the noise floor matters too. also $\lambda_{\min}>0$ needed (else $\kappa=\infty$: that's the flat-directions/overparameterized regime, GD just never moves in the null space)

## 3. momentum: pay √κ instead
heavy ball $w_{k+1}=w_k-\eta\nabla L+\beta(w_k-w_{k-1})$ with $\eta=\frac4{(\sqrt{\lambda_{\max}}+\sqrt{\lambda_{\min}})^2}$, $\beta=\Big(\frac{\sqrt\kappa-1}{\sqrt\kappa+1}\Big)^2$ --> per-mode characteristic roots have modulus exactly $\sqrt\beta=\frac{\sqrt\kappa-1}{\sqrt\kappa+1}$ --> **iterations $\propto\sqrt\kappa$** (Nesterov gets the same rate for general convex smooth, no quadratic needed; it is optimal among first-order methods)
	c = 1000: plain GD **4,605,173** vs heavy ball **9,599** = 480× fewer, with $\sqrt\kappa=1{,}155$
	(asymptotic estimate $\ln10^6/(2\ln1/\rho_{hb})=3{,}988$; the repeated root adds a polynomial factor, so the actual count is ~2.4× that. the SCALING is what matters)

## 4. preconditioning = change the coordinates
$w=P^{1/2}u$ with $P\succ0$ --> $\tilde L(u)=L(P^{1/2}u)$ --> Hessian $\tilde H=P^{1/2}HP^{1/2}$ --> GD in $u$, then map back:

$$\boxed{\,w_{k+1}=w_k-\eta\,P\,\nabla L(w_k)\,}\qquad\tilde\kappa=\kappa(P^{1/2}HP^{1/2})$$

	↳ the gradient is a covector (it lives in the dual space); to get a step you need a metric --> **$P$ is the inverse metric**. $P=I$ says "Euclidean in the coordinates i happened to write down"
	↳ ==the algorithm is the same; only the coordinates (the metric) changed==

the ladder (all computed at $c=1000$, $\kappa=1{,}333{,}334$):

| $P$ | what it is | $\tilde\kappa$ | GD iterations |
|---|---|---|---|
| $I$ | plain GD | 1,333,334 | 4,605,173 |
| $\operatorname{diag}(H)^{-1}$ | Jacobi = **feature standardization** | **3** | **10** |
| $H^{-1}$ | **Newton**: the perfect preconditioner | 1 | **1** (exact on a quadratic) |

### 4.1 Newton is the perfect P
$P=H^{-1}$ --> $w-H^{-1}\nabla L=w-(w-w^*)=w^*$ in one step. cost: forming/solving with the $d\times d$ Hessian $\sim d^3$ --> hopeless at $d=10^9$ --> EVERY practical optimizer is a cheaper $P$ (diagonal, Kronecker, low-rank, running averages)

### 4.2 why standardizing features is a preconditioner
scaling the columns, $X\to XD$, is the change of variables $w=Du$ --> the Hessian becomes $H\to DHD$ (a $P^{1/2}$-sandwich with $P^{1/2}=D$). with $D=\operatorname{diag}(1,c)$: $\lambda_{\max}\approx c^2$ while $\lambda_{\min}\to 1-\rho^2=0.75$ (the residual variance of $x_1$ after regressing out $x_2$; this part DOESN'T grow) --> ==$\kappa\approx c^2/0.75$== (1,333,334 vs $c^2/0.75 = 1{,}333{,}333$)
	dividing each column by its norm is exactly $P=\operatorname{diag}(H)^{-1}$ --> $\tilde H$ = the correlation matrix $\begin{pmatrix}1&\tfrac12\\\tfrac12&1\end{pmatrix}$ --> $\kappa=\frac{1+\rho}{1-\rho}=3$ whatever $c$ was
	diagonal rescaling is **within a factor $d$ of the best possible diagonal $P$** (van der Sluis); here ($2\times2$) a grid search over scales finds nothing better than 3
	the rest, $\kappa=3$, is the real correlation between the features: no DIAGONAL fix removes it. **whitening** ($P=\Sigma^{-1}$, [[Covariance and Gaussian geometry]], [[PCA - widest shadow]]) does: $\tilde H=I$

> [!tip] the Gram connection
> $H=X^\top X/n$ is a Gram matrix --> $\kappa(H)=\kappa(X)^2$ ([[Gram matrix]]). at $c=1000$: $\kappa(X)=1{,}155$, $\kappa(H)=1{,}333{,}334$. the normal equations / GD on least squares SQUARE the damage, which is also why [[QR SVD and numerical least squares]] avoids forming $X^\top X$

## 5. Adam and RMSProp: a diagonal P from gradient statistics
$v_t=\beta_2v_{t-1}+(1-\beta_2)g_t^2$, update $-\eta\,m_t/(\sqrt{v_t}+\epsilon)$ ([[SGD momentum and Adam]]). read it as ==$P_t=\operatorname{diag}(1/\sqrt{v_t})$ a diagonal preconditioner that is learned from the gradients themselves, with no Hessian==
	c = 1000, full batch, lr grid-searched: Adam **461** iterations (GD 4,605,173). at $c=10, 100$: 82, 105 (GD 463, 46,055) --> grows MUCH slower than $\kappa$
	why the scale cancels: the gradient of coordinate 2 is $\sim c$ times bigger --> so is $\sqrt v_2$ --> the ratio doesn't care. Adam (with $\epsilon\approx0$) is invariant to rescaling each gradient coordinate
	careful: it divides by $\sqrt{v}\sim|g|$, not by $H_{jj}$. for linear regression with noise, $\mathbb E g_j^2\propto H_{jj}$ so $\sqrt v_j\propto\sqrt{H_{jj}}$: it's the SQUARE ROOT of Jacobi's rescaling, applied to a moving target. diagonal only --> sees the scale, blind to the correlation 1/2 (and to rotations of the parameters)
	↔ [[Implicit acceleration by overparameterization]]: depth gives a *state-dependent* $P$ (speed factor $N|w|^{2-2/N}$); Adam gives a *history-dependent* diagonal one

## 6. natural gradient: the metric that doesn't care about coordinates (one paragraph)
$\Delta\theta=-\eta F^{-1}\nabla L$ with $F=\mathbb E[s\,s^\top]$, $s=\nabla_\theta\log p_\theta(y|x)$ = the **Gram matrix of the scores** ([[Scores Fisher information and the delta method]], [[Gram matrix]]). the metric is KL between output distributions, so reparametrizing $\theta\to D\theta$ changes $F\to D^{-\top}FD^{-1}$ and the step transforms covariantly --> **the trajectory in function space is identical**: the factor-1000 trick of the hook is invisible to it. for a logistic model $F$ equals the Hessian (canonical GLM): numerically ($n=20000$, correlation 0.5) the score Gram is $\begin{pmatrix}.193&.120\\.120&.192\end{pmatrix}$ vs the Hessian $\begin{pmatrix}.191&.118\\.118&.190\end{pmatrix}$ --> natural gradient = Newton there. in general $F$ is the Gauss–Newton piece: PSD always (a Gram matrix), where the true Hessian can be indefinite.

## 7. where else κ hides
- **centering / BatchNorm.** features $[1,\ x]$ with $x\sim(\text{mean }10,\text{ var }1)$: Gram $=\begin{pmatrix}1&10\\10&101\end{pmatrix}$, $\kappa=10{,}402$; center $x$ --> $\kappa=1$. BatchNorm normalizes each layer's inputs per batch --> conditions the block of the layer Hessian that is the Gram matrix of its inputs. (why BN *really* helps is debated: Santurkar et al. 2018 argue loss smoothness, not "covariate shift"; the conditioning story is one plausible piece, not proof)
- **whitening** the input: $\tilde H=I$, $\kappa=1$.
- **Shampoo / K-FAC.** for a weight matrix $W$, approximate the inverse curvature by a Kronecker product $(L\otimes R)^{-1}$ of two small matrices (gradient second-moment on each side) --> richer than diagonal, far cheaper than $H^{-1}$. K-FAC does it with the Fisher blocks. pointer only: out of scope here.

## 8. the whole argument
> [!note] in five lines
> 1. mode $i$ of the error is multiplied by $1-\eta\lambda_i$ per step
> 2. stability needs $\eta<2/\lambda_{\max}$; the slowest mode then moves at $1-1/\kappa$
> 3. so iterations $\propto\kappa$ (momentum: $\propto\sqrt\kappa$)
> 4. $\kappa$ depends on your coordinates: $w=P^{1/2}u$ makes $H\to P^{1/2}HP^{1/2}$
> 5. everything practical (standardize, Adam, BN, K-FAC, Newton) is a choice of $P$ between "free but weak" and "perfect but $d^3$"

## break it
**change one constant: $c=1\to1000$ on one feature.**
- $\lambda_{\max}$: $1.5\to1{,}000{,}000.25$ · $\lambda_{\min}$: $0.5\to0.75$ (!) · $\kappa$: $3\to1{,}333{,}334$ · $\eta^*$: $1\to2\times10^{-6}$ · iterations $10\to4{,}605{,}173$ (×460,517)
- the step that was perfect at $c=1$ ($\eta=1$) now multiplies the steep mode by $|1-10^6|\approx999{,}999$ per step --> ==DIVERGES== (not slow: explosive)
- the safe step is $2\times10^{-6}$, so the flat mode moves at $1-1.5\times10^{-6}$ per step
- remedies, same problem: standardize (10 iterations), heavy ball (9,599), Adam (461), Newton (1)
	nothing "wrong": the data are equivalent. the PARAMETERS just got a unit that GD can't see. this is what "learning-rate sensitivity" and "always standardize your inputs" mean in numbers.

## where it shows up in ML
```python
H = X.T @ X / n;  lam = np.linalg.eigvalsh(H);  kappa = lam[-1] / lam[0]      # the number
eta = 2 / (lam[-1] + lam[0]);  rho = (kappa - 1) / (kappa + 1)                # best fixed step, rate
Xs = (X - X.mean(0)) / X.std(0)                                               # = P = diag(H)^-1 (+ centering)
w -= eta * np.linalg.solve(H, grad)                                           # Newton: P = H^-1
torch.optim.Adam(model.parameters(), lr=1e-3)                                 # diagonal P from sqrt(v)
torch.nn.BatchNorm1d(d)                                                       # per-layer standardization of activations
```
- the lr-vs-batch-size and "warmup" folklore is a $\lambda_{\max}$ story (edge of stability: sharpness settles near $2/\eta$)
- loss-curve plateaus then drops = small-$\lambda$ modes finally getting their turn ([[Gradient flow and spectral learning]])
- [[Optimizer spectrum lab]]: same idea, many optimizers as different $P$'s

## check yourself
> [!question]- 1. $H=\operatorname{diag}(1,99)$. best fixed step, rate, and what does Newton do?
> $\eta^*=2/100=0.02$, $\kappa=99$, $\rho=98/100=0.98$ with signed factors $+0.98$ (flat) and $-0.98$ (steep): the iterate zigzags. $P=H^{-1}$ maps $Hw\mapsto w$: minimum in one step.

> [!question]- 2. why does multiplying a feature by $c$ make $\kappa\approx c^2$ and not $c$?
> $H$ is a Gram matrix: its entry for the scaled feature is $c^2\cdot\operatorname{var}$, so $\lambda_{\max}\approx c^2$ while $\lambda_{\min}$ stays $O(1)$. $\kappa(H)=\kappa(X)^2$.

> [!question]- 3. Adam divides by $\sqrt v$, not by the curvature. why can that still fix feature scale?
> scaling a feature by $c$ scales its gradient coordinate by $c$, hence $\sqrt v$ by $c$: the update is invariant to per-coordinate gradient scale. it does NOT remove the correlation between features (that needs a non-diagonal $P$).

> [!question]- 4. what is $w=P^{1/2}u$ doing to the Hessian, and what is the update in $w$?
> $\tilde H=P^{1/2}HP^{1/2}$; plain GD in $u$ equals $w\leftarrow w-\eta P\nabla L(w)$.

> [!question]- 5. where does the factor 1000 *not* matter?
> natural gradient (reparametrization-invariant), Newton ($P=H^{-1}$ undoes any linear change of coordinates), and any method that standardizes first.

> [!quote] the whole note in 1 line
> GD pays κ because it only sees the ruler it was given; preconditioning swaps the ruler: $w=P^{1/2}u$, $\tilde H=P^{1/2}HP^{1/2}$, and everything from standardization to Adam to Newton is a different $P$.

next promised: [[SGD momentum and Adam]] properly (the $m$/$v$ bookkeeping, bias correction, AdamW), then the edge-of-stability story ($\lambda_{\max}\to2/\eta$)
