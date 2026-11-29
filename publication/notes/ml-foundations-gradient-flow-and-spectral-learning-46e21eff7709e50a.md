---
video: ""
tags: [ml/optimization, math/differential-equations, manim]
---

# Gradient flow and spectral learning: training is a bank of clocks

<div align="center" style="color:#FF7F50"><b>GD = forward Euler on ẇ = −∇L --> on a quadratic every eigen-direction decays on its own clock (1−ηλ)^k --> steep directions are learned first, flat ones last --> "how long you train" is a filter on the spectrum (early stopping ≈ ridge, zero init ≈ min-norm)</b></div>

> [!abstract] the flow
> gradient descent → Euler on the flow $\dot w=-\nabla L$ → quadratic loss → rotate into the eigenbasis of $H$ → $n$ **independent** scalar decays $e^{-\lambda_i t}$ → fast modes first (**spectral bias**), speed limit $\eta<2/\lambda_{\max}$ → stopping at step $k$ = multiply mode $i$ by $1-(1-\eta\lambda_i)^k$ = a soft **ridge** → more weights than data: GD never leaves $w_0+\text{row space}$ = **min-norm** → depth turns the exponentials into **sigmoids** (Saxe) → linearise the net and it is [[NTK - tangent features]] = the same clocks in function space

![[ǀEDǀ-Spectral-learning.excalidraw]]

▶ video · companion pdf · 6:49 · deep dive (15 pp) · ← [[Linear systems and Euler stability]] · ↔ [[Conditioning and preconditioning]] · ↔ [[Implicit acceleration by overparameterization]] · → [[NTK - tangent features]]

## the hook
i fit a linear model with plain GD and plotted *how much of each direction* it had learned (a toy with six eigen-directions, curvatures $\lambda=100,30,10,3,1,0.1$, $\eta=0.019$, from zero). fraction learned $=1-|1-\eta\lambda|^k$:

| steps $k$ | $\lambda=100$ | 30 | 10 | 3 | 1 | 0.1 |
|---|---|---|---|---|---|---|
| 10 | 65% | 100% | 88% | 44% | 17% | 2% |
| 100 | 100% | 100% | 100% | 99.7% | 85% | 17% |
| 1000 | 100% | 100% | 100% | 100% | 100% | **85%** |

--> training is not "one thing converging". it is a **sweep through the spectrum**: steep first, flat last. (WHY? and what does it buy me?)
	↳ note the 100-curvature mode is at 65% after 10 steps but 100% (well, 1.0000) at 100: it is not slow, it is *zigzagging* ($1-\eta\lambda=-0.9$, it flips sign every step). hold that thought for the break-it

> [!question]- the naive question: why would different directions have different speeds at all? the update is ONE rule
> because the rule is $w\leftarrow w-\eta\nabla L$ and $\nabla L$ is **linear** in $w$ for a quadratic: $\nabla L=H(w-w_\ast)$. a linear map acts on each eigenvector separately by its own eigenvalue. one rule, $d$ different speeds. nothing else is needed.

## 1. gradient descent is Euler on a flow
shrink the step: $w_{k+1}=w_k-\eta\nabla L(w_k)$ --> $\frac{w_{k+1}-w_k}{\eta}=-\nabla L$ --> the ODE
$$\dot w=-\nabla L(w),\qquad t=k\eta$$
and along it, chain rule: $\frac{dL}{dt}=\nabla L\cdot\dot w=-\|\nabla L\|^2\le0$ --> the flow can only go **down**, and stops exactly at critical points
	↳ GD is **forward Euler** with $h=\eta$ (compare [[Linear systems and Euler stability]]); the flow is the clean object, GD is its sampling
	one weight, $L=w^2/2$, $\eta=0.5$: flow $e^{-t}$, steps $0.5^k$. at $t=2$: flow 0.1353, GD 0.0625 --> same shape, error $O(\eta)$ (GD runs a bit fast here)

## 2. the quadratic, solved exactly (the whole note in one line of algebra)
least squares, $L=\frac1{2n}\|Xw-y\|^2$, $H=X^\top X/n=Q\Lambda Q^\top$ (symmetric PSD), $w_\ast$ any minimiser. error $e=w-w_\ast$:
$$\dot e=-He\quad\Longrightarrow\quad c=Q^\top e\;:\;\dot c_i=-\lambda_i c_i\;\Longrightarrow\;c_i(t)=e^{-\lambda_i t}c_i(0)$$
and GD: $c_i^{(k)}=(1-\eta\lambda_i)^k\,c_i^{(0)}$
$$\boxed{\text{mode }i\text{ has its own clock: time constant }1/\lambda_i\text{ (flow), multiplier }1-\eta\lambda_i\text{ (GD)}}$$
	two modes, $\lambda=100$ and $1$, $\eta=0.015$: multipliers $-0.5$ and $0.985$
	to reach 1% of the start: **7 steps** vs **305 steps**
	↳ one step size, two clocks. the ratio $\lambda_{\max}/\lambda_{\min}=100$ is the **condition number**; steps-to-converge $\propto\kappa$ --> that is the whole reason [[Conditioning and preconditioning]] exists
	↳ the eigenvectors of $H=X^\top X/n$ are the right singular vectors of $X$ and $\lambda_i=\sigma_i^2/n$ --> "learns the top **singular directions** first" ([[Gram matrix]]: $XX^\top/n$ has the same nonzero eigenvalues)

> [!info] why "spectral bias" is not mystical
> if the data's variance is mostly in a few directions, those are the steep ones. GD hears them first. for **images/functions** the same sentence reads "low frequencies first", because the NTK's top eigenfunctions are smooth (section 7)

## 3. the stability edge: η < 2/λ_max
mode $i$ shrinks iff $|1-\eta\lambda_i|<1\iff0<\eta<2/\lambda_i$. the **steepest** mode sets the speed limit:
$$\boxed{\eta<\frac2{\lambda_{\max}}}$$
| $\eta$ | multiplier of $\lambda=100$ | what happens |
|---|---|---|
| 0.01 | 0 | steep mode dies in ONE step |
| 0.015 | −0.5 | zigzags, gone in 7 steps |
| 0.0199 | −0.990 | $0.99^{100}=0.37$: still alive after 100 steps |
| **0.0205** | **−1.05** | grows: $\times131.5$ at $k=100$, $\times17{,}293$ at $k=200$ |
| 0.03 | −2 | $\times10^{30}$ at $k=100$ |
	the one that matters is the sharpest: at $\eta=0.0199$ vs $0.0205$ ( 3% apart) the mode goes from "decaying very slowly" to "$\times17{,}000$". the loss on that mode is $\frac12\cdot100\cdot c^2$, so $\times10^8$ in loss. the flat modes did not notice (multiplier 0.9795)

> [!warning] break it: η just above 2/λ_max
> `eta = 0.0205` with $\lambda_{\max}=100$: multiplier $1-2.05=-1.05$. $|c_1|$ doubles every $\ln2/\ln1.05=14.2$ steps. not "slower", **divergent**. and it is invisible if you only watch the flat directions.
> exception that proves it: on a nonconvex loss GD can survive $\eta>2/\lambda$ at the start (next block)

**pointer: catapult / edge of stability.** a·b toy: $L=\frac12(ab-1)^2$, $\eta=0.9$, start $(1.5,0.7)$. sharpness at a minimum $=a^2+b^2$ (top Hessian eigenvalue). start: $\approx2.74>2/\eta=2.22$ --> loss spikes $0.00125\to0.115$ (92×, at step 9) --> then it *settles* in a flatter minimum with sharpness **2.104 < 2.222**. GD steers itself to the edge and ends just inside.
	↳ real nets (Cohen et al. 2021): the sharpness *climbs* until it hits $2/\eta$ and then hovers there while the loss still goes down non-monotonically. the quadratic picture above breaks, and what replaces it is an open topic. (Lewkowycz et al. 2020: "catapult" for the wide-net version.) i only point at it here

## 4. early stopping = a soft ridge
start from zero, stop at step $k$. what fraction of the least-squares coefficient did mode $i$ get?
$$\text{GD, }k\text{ steps: }\;1-(1-\eta\lambda)^k\;\approx\;1-e^{-\eta k\lambda}\qquad\text{ridge, }\alpha\text{: }\;\frac{\lambda}{\lambda+\alpha}$$
both are $\approx0$ for $\lambda\ll$ something and $\approx1$ for $\lambda\gg$ something. match the "something": $\alpha\leftrightarrow\frac1{\eta k}$.
at $k=100$, $\alpha=1/(0.019\cdot100)=0.526$:

| $\lambda$ | 100 | 30 | 10 | 3 | 1 | 0.1 |
|---|---|---|---|---|---|---|
| GD, $k=100$ | 1.000 | 1.000 | 1.000 | 0.997 | 0.853 | 0.173 |
| ridge, $\alpha=0.526$ | 0.995 | 0.983 | 0.950 | 0.851 | 0.655 | 0.160 |
	~~same filter~~ **same shape, not same filter**: with $x=\eta k\lambda$, GD is $\approx1-e^{-x}$ and ridge is $\frac x{1+x}$; $e^x\ge1+x$ says GD is never below ridge, and the ratio peaks at 1.30 (at $x=1.79$). it is the same *idea*: let the big directions through, mute the small.
	↳ theory: Ali, Kolter, Tibshirani 2019 — the **risk** of gradient flow at time $t$ is within a factor ≈1.69 of ridge at $\alpha=1/t$ (as i remember it; the PDF says what i verified)

why you would want this: noise lives in the flat directions (signal weak there, but the noise variance is $\sigma^2/(n\lambda_i)$, biggest for small $\lambda$) --> letting those in late costs variance. my toy ($n=60$, $\sigma=1$, true coefficient 0.5 in each mode), **exact expected error** $\mathbb E\|w_k-w_\ast\|^2=\sum_i[(1-f_i)^2\beta_i^2+f_i^2\sigma^2/(n\lambda_i)]$ (a 2000-draw simulation agrees: min 0.1262 at $k=464$):
- stop at $k=482$: **0.1246**
- keep training to $k=3000$: **0.1902** (+53%; OLS = 0.1913: the flat modes absorb noise, $\lambda=0.1$ alone brings 0.167 of variance)
- best ridge ($\alpha=0.0665$): **0.1234**. basically tied
- naive $\alpha=1/(\eta k_\ast)=0.109$ is 1.6× the best $\alpha$ --> the match is order-of-magnitude, tune it
	~~i first ran ONE noise draw and got 0.0014 vs 0.019, a "14×" overfit. that was a lucky draw. the expectation is the honest number.~~
	↳ **number of steps = a regularisation knob**, free, and the reason [[Weight Decay]] and early stopping sit in the same drawer ([[Double Descent]]: epoch-wise descent is this plus noise)

```python
filt_gd    = 1 - (1 - eta*lam)**k          # k steps from zero
filt_ridge = lam / (lam + 1/(eta*k))        # alpha = 1/(eta k)
```

## 5. more weights than data: GD from zero is min-norm
$n<d$: $H=X^\top X/n$ has rank $\le n$ --> **zero eigenvalues** --> those modes have multiplier $1-\eta\cdot0=1$: they **never move**. every GD step is $\eta X^\top r/n$ = a combination of the *rows* of $X$ --> the iterate stays in $w_0+\text{row}(X)$
$$w_\infty=\underbrace{X^+y}_{\text{min-norm interpolant}}+\underbrace{(I-X^+X)\,w_0}_{\text{null-space part, frozen}}$$
	toy: one equation $w_1+2w_2=2.5$, two weights: a whole LINE of perfect fits. $x=(1,2)$ is perpendicular to it.
		start $0$: land on $(0.50,\,1.00)$, norm 1.12 (the foot of the perpendicular)
		start $(1.8,-0.3)$: slide along $x$, keep the sideways offset, land on $(2.06,\,0.22)$, norm 2.07
	random $3\times8$ problem ($\eta=1/\lambda_{\max}$, 5000 steps, train loss $\to0$): null-space part of the iterate moved by **$2\times10^{-15}$**. zero init: $\|w\|=0.599$ = $\|X^+y\|$. normal init: $\|w\|=1.566$
	assumptions: full-batch GD, squared loss, **linear** model, $\eta<2/\lambda_{\max}$. (SGD: the same row-space argument, still min-norm. Adam: NOT, it rescales coordinates --> a different implicit bias.)

> [!tip] why this matters for my research
> "overparameterized GD picks the interpolant closest to init" is the **implicit regularisation** in one line. it is the baseline that [[Implicit acceleration by overparameterization]] changes: once $W=W_2W_1$ the flow is no longer on the row space and the closeness is measured in a different geometry (that note: a state-dependent preconditioner). the PDF has the two side by side

## 6. depth: exponentials become stages (Saxe et al.)
one mode, curvature $\lambda$, target $\beta$. linear model: $\dot u=\lambda(\beta-u)$ --> $u/\beta=1-e^{-\lambda t}$: **fastest at the start, then slows**.
two-layer linear net, $u=ab$, balanced small init (conserved $a^2-b^2$): $u=a^2$, $\dot u=2\lambda u(\beta-u)$ (the $2|w|$ speed factor from the implicit-acceleration note, with $g=u-\beta$) --> **logistic**: with $v=u/\beta$, $v_0=10^{-4}$:
$$v(t)=\frac1{1+(1/v_0-1)e^{-2\lambda\beta t}}$$
	plateau of length $\approx\frac1{2\lambda\beta}\ln\frac1{v_0}$, then a jump of width $\approx2.2/(\lambda\beta)$ (doesn't depend on $v_0$). half-way times (curvature $s$, unit target):

| $s$ | linear $\ln2/s$ | depth 2, $v_0=10^{-4}$ |
|---|---|---|
| 4 | 0.17 | 1.15 |
| 2 | 0.35 | 2.30 |
| 1 | 0.69 | 4.61 |
	(formula = Euler simulation to 4 digits.) --> steep mode first, then the next, as **separate stages**. depth with small init is *slower* to start (plateau, 6.7× later than linear for every $s$) but *sharper*: the long plateau = the saddle at the origin in [[Implicit acceleration by overparameterization]]
	↳ Saxe, McClelland, Ganguli 2014 use whitened inputs ($\lambda=1$, $s=\beta$ = singular value of the input-output correlation): then the *linear* model learns every mode at the same rate and gives NO ordering; depth is what orders them by $s$. "stage-like" = coarse structure (top singular mode) before details

## 7. the NTK: the same clocks, in function space
linearise around init: $f(w)\approx f(w_0)+J(w-w_0)$ with $J$ fixed. residual $r=f-y$ (length $n$):
$$\dot r=-\tfrac1n\,JJ^\top\,r,\qquad \text{eig}(JJ^\top/n)=\text{eig}(J^\top J/n)\ \text{(nonzero ones, via the SVD)}$$
--> parameter-space modes $\leftrightarrow$ prediction-space modes, same $\lambda$'s. $K=JJ^\top$ is the **tangent kernel** ([[NTK - tangent features]]): kernel gradient flow
	checked on a real net: $f(x)=\frac1{\sqrt m}\sum a_j\tanh(w_jx+b_j)$, $m=4000$, $n=12$ points on $[-1,1]$, $\eta=1/\lambda_{\max}=1.436$. kernel eigenvalues $0.696,\,0.278,\,0.0223,\,0.0047$. residual along kernel eigenvector 3 (starts at 0.180):
| step | actual net | kernel prediction $(1-\eta\lambda)^kc_0$ |
|---|---|---|
| 10 | 0.131 | 0.130 |
| 50 | 0.0355 | 0.0353 |
	eigenvector 4 after 200 steps: 0.2705 vs 0.2699. (width 4000 --> the tangent features barely move: lazy regime)
	↳ for functions: top eigenfunctions of the kernel are smooth --> "low frequencies first" (Rahaman et al. spectral bias). feature learning (finite width / mean-field) **moves** $J$ --> clocks change during training --> this note's linear story stops being exact

## the whole argument (one paragraph, no notation)
a quadratic loss is a bank of independent springs; each one relaxes at its own rate (its eigenvalue); gradient descent samples the relaxation with a fixed step, so the steepest spring caps the step ($2/\lambda_{\max}$) and the flattest one sets the training time ($\kappa$). any time you stop is a **filter** on the spectrum, and with more weights than data the springs of eigenvalue 0 never relax at all, which is the min-norm solution.

## where in ML (and what to compute)
- **LR range test / warmup**: you are finding $2/\lambda_{\max}$ empirically. the sharpness: `torch.autograd.functional.hvp` + power iteration; compare to `2/lr`
- **early stopping** = regularisation with no code: monitor validation, keep the epoch-482 weights (toy)
- **why bigger batch/lr hits the wall**: $\eta<2/\lambda_{\max}$, and $\lambda_{\max}$ is what BN/LayerNorm/preconditioners try to shrink (condition number) ([[SGD momentum and Adam]])
- **min-norm from zero init** is why "zero-init ridgeless regression" is a thing, and the baseline for double descent ([[Double Descent]])
- **PCA / spectral view**: the first directions GD learns are the top PCs of the input. whitening the inputs equalises the clocks
- **graph heat flow** is the same equation with $H=L$ (Laplacian) --> [[Graph heat flow]]: modes of the graph fade at $e^{-\lambda t}$ too

```python
H = X.T @ X / n; lam, Q = np.linalg.eigh(H)
c = Q.T @ (w - w_star)           # modes
print(1 - eta*lam)               # per-step multipliers; |.|<1 <=> stable
print(2/lam.max())               # the speed limit
```

## check yourself
> [!question]- $\lambda_{\max}=100$, $\eta=0.0199$ vs $0.0205$: predict the multiplier, and $|c_1|$ after 200 steps
> $1-1.99=-0.99$, $1-2.05=-1.05$. $0.99^{200}=0.134$, $1.05^{200}=17{,}293$ (and $1.05^{100}=131.5$)

> [!question]- why does early stopping not need a regulariser in the loss?
> the filter $1-(1-\eta\lambda)^k$ already mutes $\lambda\lesssim1/(\eta k)$. stopping = choosing a cutoff. ridge chooses the cutoff via $\alpha$. same knob ($\alpha\approx1/(\eta k)$), different shape.

> [!question]- start at $w_0\neq0$ on an underdetermined problem. what does GD converge to?
> $X^+y+(I-X^+X)w_0$: the interpolant **closest to $w_0$**. only $w_0=0$ gives the min-norm one.

> [!question]- a linear model vs a 2-layer linear net, small init, same loss: which learns the top mode first, and which has a plateau?
> both learn the steepest mode first (with whitened inputs only the deep net orders them). the linear model has no plateau (fast start, $1-e^{-st}$); the deep net has $\approx\frac1{2s}\ln(1/v_0)$ of plateau and then a sigmoid.

> [!question]- eigenvalues of $X^\top X/n$ vs $XX^\top/n$?
> same nonzero ones. $X^\top X/n$ ($d\times d$) has $d-n$ extra zeros when $n<d$: these are the frozen null-space directions.

> [!quote] the whole note in 1 line
> a quadratic is $d$ independent clocks $(1-\eta\lambda_i)^k$: GD learns the steep directions first, can't go faster than $2/\lambda_{\max}$, early stopping = soft ridge, zero-init = min-norm.

next promised: the Gram/kernel side of this (what the data *do* to the clocks: why spectra look the way they do) and Adam as a per-coordinate clock reset.

Related → [[Weight Decay]] · [[Double Descent]] · [[Graph heat flow]]
