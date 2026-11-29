---
video: ""
tags: [ml/optimization, manim]
---

# SGD, momentum and Adam: noise, averages, and a ruler per coordinate

<div align="center" style="color:#FF7F50"><b>minibatch gradient = true gradient + noise (variance ∝ 1/B, temperature ∝ η/B) --> momentum = moving average of gradients, step η/(1−β) --> Adam = (average of g) / √(average of g²), bias-corrected --> per-coordinate sign-like step = a diagonal P learned from the gradients --> AdamW decays OUTSIDE the division, warmup protects the first v</b></div>

> [!abstract] the flow
> **SGD** = GD + zero-mean noise → noise sets a *temperature* $\eta/B$ → **momentum** averages the noise away along zigzags and adds up the drift ($\eta/(1-\beta)$) → **RMSProp** divides by the RMS of recent gradients → **Adam** = both, started from zero so it needs **bias correction** → each coordinate moves ≈ $\eta\cdot$sign when gradients agree → **AdamW** + **warmup + cosine** are the repairs

![[ǀEDǀ-SGD-momentum-and-Adam.excalidraw]]

▶ video · companion pdf · 6:47 · deep dive (18 pp) · ← [[Conditioning and preconditioning]] · ↔ [[Implicit acceleration by overparameterization]] · ↔ [[Gradient flow and spectral learning]] · ↔ [[Weight Decay]] · → [[Empirical risk and generalization]]

(notation: the ledger says $k$ is the step index. in the Adam part i write $t$ because the whole literature does, and the bias correction is a function of it, exactly as $v_t$ in [[Conditioning and preconditioning]]. gradients are columns, $g_t=\nabla L_{B_t}(w_t)$, and squares/divisions/$\sqrt{\ }$ are coordinatewise.)

## the hook
a bowl $L=\tfrac12 w^2$. the gradient is $w$. now give GD the noise a minibatch brings (per-example gradient spread $s=1$) and run it three ways, 60,000 steps each, and measure how far the weight jitters around the minimum:

| learning rate $\eta$ | batch $B$ | $\eta/B$ | long-run SD of $w$ |
|---|---|---|---|
| 0.1 | 1 | 0.1 | **0.229** |
| 0.1 | 10 | 0.01 | **0.072** |
| 0.01 | 1 | 0.01 | **0.072** |

batch 10 at η = 0.1 and batch 1 at η = 0.01 are TWO DIFFERENT KNOBS and the SAME jitter --> (WHY?) --> the only thing that matters is the ratio $\eta/B$

> [!question]- naive question: more data per step = a better gradient. why is it equivalent to just shrinking the step?
> ==because a smaller step AVERAGES the noise over more steps instead of over more examples.== $B$ examples in one step vs $B$ steps of one example each, scaled by $\eta/B$: same total noise injected per unit of "time". that is the whole idea of §1 and why the **linear scaling rule** ($B\to kB$, $\eta\to k\eta$) exists. caveat: only valid while the steps are small enough that "many small steps ≈ one big step" (Goyal et al. 2017 ran it to $B\approx 8$k; it breaks beyond some critical batch).

## 1. SGD is GD plus noise
$L(w)=\frac1n\sum_i \ell_i(w)$ (a finite sum, [[Empirical risk and generalization]]). draw $B$ indices uniformly, $g_B=\frac1B\sum_{i\in B}\nabla\ell_i$:

$$\mathbb E[g_B]=\nabla L,\qquad \operatorname{Cov}(g_B)=\frac{\Sigma}{B}\Big(1-\frac{B}{n}\Big)\quad\text{(without replacement; with replacement drop the bracket)}$$

where $\Sigma$ is the covariance of the per-example gradients. assumptions that bite: **uniform sampling** (so unbiased), **independent draws** (so the $1/B$), finite second moments. real gradients are heavy-tailed sometimes (then $1/B$ is the wrong scaling), and with a fixed data order or augmentation correlations the formula is only a model.

measured on a tiny regression ($n=20000$, $d=5$, at $w=0$; $\|\nabla L\|=2.50$, per-example gradient SD $\sqrt{\operatorname{tr}\Sigma}=6.20$):

| $B$ | 1 | 4 | 16 | 64 | 256 | 1024 |
|---|---|---|---|---|---|---|
| RMS error $\|g_B-\nabla L\|$ (400 draws) | 6.03 | 2.98 | 1.60 | 0.77 | 0.38 | 0.19 |
| prediction $\sqrt{\operatorname{tr}\Sigma/B\,(1-B/n)}$ | 6.20 | 3.10 | 1.55 | 0.77 | 0.39 | 0.19 |

x4 in batch --> ÷2 in error. and at $B=1$ the error (6.0) is **2.4× the gradient itself** (2.5): single-example SGD is mostly noise, and it still works (§1.1).

### 1.1 the temperature
the update on a bowl of curvature $h$: $w\leftarrow w-\eta(hw+\xi)$ with $\operatorname{Var}\xi=s^2/B$. this is an AR(1) process, stationary variance in closed form:

$$\boxed{\operatorname{Var}(w_\infty)=\frac{\eta^2 s^2/B}{1-(1-\eta h)^2}=\frac{\eta}{B}\cdot\frac{s^2}{h\,(2-\eta h)}}$$

--> for $\eta h\ll1$ it is $\dfrac{\eta s^2}{2Bh}$: only $\eta/B$ shows up. the hook table: theory 0.0725 ($\eta=0.1,B=10$) and 0.0709 ($\eta=0.01,B=1$), simulation 0.072 and 0.072. they differ by the $(2-\eta h)$ factor, which is why $(0.2,20)$ gives $0.00556$ and not $0.00526$ ... and at $\eta=0.5$ it is $0.333$ not $0.25$.
	↳ ==SGD with a constant step does NOT converge to the minimum. it converges to a cloud of radius $\propto\sqrt{\eta/B}$.== to land you must shrink $\eta$ (schedule) or grow $B$.
	↳ it is Langevin dynamics with temperature $T\propto\eta/B$ (Mandt et al. 2017, Jastrzębski et al. 2017). [[Gradient flow and spectral learning]] was $T=0$; this is $T>0$.
	↳ same stability story as [[Linear systems and Euler stability]]: $\eta h<2$, the cloud blows up as $\eta h\to2$ (the $2-\eta h$ in the denominator).

### 1.2 why noise helps (pointer, one example)
sit EXACTLY on a saddle $L=\tfrac12(x^2-y^2)$, $\eta=0.1$. GD: gradient is $0$ --> **never moves**. SGD with noise 0.01 per step: the $y$ direction multiplies by $1+\eta=1.1$ per step, the noise seeds it --> $|y|>1$ after **71 steps** (seed 0; 64–97 over 5 seeds). real nets have saddles and flat plateaus everywhere, which is why a little noise is "free exploration" (formal version: perturbed GD, Jin et al. 2017).
	↳ **sharp vs flat minima:** the cloud radius $\propto\sqrt{\eta/(Bh)}$, and escape rates from a basin behave like $e^{-\Delta L/T}$. folklore says large-batch (low $T$) lands in sharper minima that generalize worse (Keskar et al. 2017). pointer only: the literature disagrees about how much of this is real, and it is NOT proved by the formula above.

## 2. momentum is an average
write it the way PyTorch does: $u_t=\beta u_{t-1}+g_t$, $w_{t+1}=w_t-\eta u_t$. unroll: $u_t=\sum_k\beta^k g_{t-k}$ --> an **exponentially weighted sum of past gradients**. normalizing it gives the EMA that Adam uses:

$$m_t=\beta m_{t-1}+(1-\beta)g_t,\qquad u_t=\frac{m_t}{1-\beta}\ \Rightarrow\ \boxed{\text{step}=\frac{\eta}{1-\beta}\,m_t}$$

	↳ ==constant gradient $g$: $u\to g/(1-\beta)$== --> $\beta=0.9$ is 10× the learning rate, $\beta=0.99$ is 100×, $\beta=0.999$ is 1000×. (that is why switching β from 0.9 to 0.99 "needs" a 10× smaller η.)
	↳ memory: the gradient $k$ steps back has weight $(1-\beta)\beta^k$. $\beta=0.9$: 0.100, 0.090, 0.059 (k=5), 0.035 (k=10), 0.012 (k=20); half-life **6.6 steps**. $\beta=0.99$: half-life **69 steps**.

the two things an average does, with numbers (β = 0.9):

| gradient sequence | what the average $m_t$ does | steady value |
|---|---|---|
| $g=+1,+1,+1,\dots$ (a drift) | climbs $1-0.9^t$ | **1** (and the *step* is $10\eta$) |
| $g=+1,-1,+1,\dots$ (a zigzag) | cancels | **0.053** $=\frac{1-\beta}{1+\beta}$ |

--> drift survives, zigzag is killed, by a factor $\frac{1+\beta}{1-\beta}=19$. a narrow valley ([[Conditioning and preconditioning]]) is exactly "drift along the floor + zigzag across the walls".

### 2.1 heavy ball vs Nesterov
heavy ball: $w_{t+1}=w_t-\eta\nabla L(w_t)+\beta(w_t-w_{t-1})$ (a ball with inertia: the second term is its velocity). **Nesterov**: the same, but evaluate the gradient where the velocity is about to carry you:

$$w_{t+1}=\underbrace{w_t+\beta(w_t-w_{t-1})}_{\text{look-ahead }u_t}-\eta\nabla L(u_t)$$

a different valley from the conditioning note: $L=\tfrac12(w_1^2+100\,w_2^2)$, $\kappa=100$, start $(1,0.1)$, loss $<10^{-6}$:

| method | settings | steps |
|---|---|---|
| GD | $\eta=2/101$ | **346** |
| heavy ball | $\eta=4/(1+10)^2$, $\beta=((10-1)/(10+1))^2=0.67$ | **56** |
| Nesterov | $\eta=1/100$, $\beta=9/11=0.82$ | **84** |

(√κ = 10 gives the ~6× for heavy ball, exactly the story of [[Conditioning and preconditioning]] §3; i won't redo the $c=1000$ race.) heavy ball overshoots WIDER on the first bounce (it has the bigger $\eta$) and then the bounces cancel. honest caveat: on a *quadratic* the tuned heavy ball can beat Nesterov. Nesterov's selling point is the optimal $O(1/t^2)$ rate for general smooth convex functions; heavy ball has no such guarantee (Lessard et al. 2016 build a smooth strongly convex example where it cycles).

## 3. RMSProp --> Adam, one piece at a time
**step A, a ruler per coordinate (RMSProp, Hinton).** keep a running average of $g^2$ and divide by its root:

$$v_t=\beta_2v_{t-1}+(1-\beta_2)\,g_t^2,\qquad w_{t+1}=w_t-\eta\,\frac{g_t}{\sqrt{v_t}+\epsilon}$$

big recent gradients --> small steps; tiny ones --> big steps. it is $P_t=\operatorname{diag}(1/\sqrt{v_t})$ in the language of [[Conditioning and preconditioning]] §5: a diagonal preconditioner learned from the gradients, no Hessian.

**step B, put the momentum in the numerator.** replace $g_t$ by $m_t=\beta_1m_{t-1}+(1-\beta_1)g_t$. direction from the average, scale from the RMS.

**step C, both started at 0, so they start too small.** $m_0=v_0=0$ and for a stationary gradient $\mathbb E[m_t]=(1-\beta_1^t)\,\mathbb E g$, $\mathbb E[v_t]=(1-\beta_2^t)\,\mathbb E g^2$. divide the bias out:

$$\hat m_t=\frac{m_t}{1-\beta_1^t},\quad \hat v_t=\frac{v_t}{1-\beta_2^t},\qquad\boxed{w_{t+1}=w_t-\eta\,\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}}$$

the correction factors (defaults $\beta_1=0.9$, $\beta_2=0.999$):

| $t$ | $1/(1-\beta_1^t)$ | $1/(1-\beta_2^t)$ |
|---|---|---|
| 1 | **10** | **1000** |
| 2 | 5.26 | 500.3 |
| 10 | **1.535** | **100.45** |
| 100 | **1.00003** | **10.50** |
| 1000 | 1 | 1.58 |

--> the first average is fully "warm" after ~50 steps. the second takes THOUSANDS (it remembers 1000 steps).

> [!example] first step, by hand, $g=4$
> $m_1=0.1\cdot4=0.4$ · $v_1=0.001\cdot16=0.016$ · $\hat m_1=0.4\cdot10=4$ · $\hat v_1=0.016\cdot1000=16$ · step $=4/\sqrt{16}=\mathbf{1}\cdot\eta$.
> any $g\neq0$ gives $\hat m_1/\sqrt{\hat v_1}=g/|g|=\pm1$: ==the very first Adam step is $\pm\eta$ in EVERY coordinate, whatever the gradient.==

## 4. what the division does
### 4.1 sign-like, and scale-free
gradient constant at $g$: $\hat m=g$, $\hat v=g^2$ --> step $=\eta\,g/|g|=\eta\operatorname{sign}(g)$. coordinate A with gradients near 1 and coordinate B with gradients near 1000 both move **1.0000 η** per step. Adam is invariant to the scale of each gradient coordinate (that is why the $c=1000$ trick of the conditioning note costs it only a few hundred steps, not millions).
	↳ with $\beta_1=\beta_2=0$ and $\epsilon=0$ it is EXACTLY signSGD: $(3,-2,5,1)\mapsto(+1,-1,+1,+1)$ (checked).

### 4.2 noisy gradients: the step is a signal-to-noise ratio
$g_t=\mu+\sigma\,z_t$, $z\sim N(0,1)$: $\hat m\approx\mu$, $\sqrt{\hat v}\approx\sqrt{\mu^2+\sigma^2}$:

$$\text{mean step}\approx\eta\,\frac{\mu}{\sqrt{\mu^2+\sigma^2}}\qquad\big(\text{simulated: }\mu/\sigma=0.1,\ 0.5,\ 1,\ 3\ \to\ 0.100,\ 0.447,\ 0.707,\ 0.948\big)$$

--> ==Adam walks fast where the gradient is trustworthy and slowly where it is noise==. pure noise ($\mu=0$): the update is still $\approx0.23\eta$ in magnitude (RMS), but random in sign; the exact steady value is $\sqrt{(1-\beta_1)/(1+\beta_1)}=0.2294$.

### 4.3 what is $\epsilon$ for?
$\epsilon$ keeps $\sqrt{\hat v}+\epsilon$ off zero for a dead coordinate. fraction of the sign-step that survives, $|g|/(|g|+\epsilon)$ at $\epsilon=10^{-8}$:

| $\|g\|$ | $10^{-3}$ | $10^{-6}$ | $10^{-8}$ | $10^{-10}$ |
|---|---|---|---|---|
| step / η | 0.99999 | 0.990 | **0.50** | **0.0099** |

--> below $|g|\sim\epsilon$ the step is $\eta g/\epsilon$: **plain SGD with learning rate $\eta/\epsilon$**. so $\epsilon$ is not a numerical afterthought, it is the dial between Adam ($\epsilon\to0$) and SGD ($\epsilon\to\infty$). big-model recipes sometimes use $10^{-6}$ or larger for that reason (and half precision makes $10^{-8}$ underflow).

## 5. weight decay: AdamW vs L2-in-Adam
the penalty $\frac\lambda2\|w\|^2$ ([[Weight Decay]]) has gradient $\lambda w$. two ways to use it:

- **L2 in Adam:** $g\leftarrow g+\lambda w$, THEN everything above. the penalty goes through $m$, $v$, and the division
- **AdamW** (Loshchilov & Hutter): $w\leftarrow w-\eta\Big(\dfrac{\hat m}{\sqrt{\hat v}+\epsilon}+\lambda w\Big)$. the decay is *decoupled*: it sits outside the division

for plain SGD the two are the same thing. under Adam's diagonal scaling they are NOT: L2's pull on coordinate $i$ is divided by $\sqrt{\hat v_i}$, so **a coordinate with big, noisy gradients is barely decayed, and a quiet coordinate is decayed hard.** the strength of the regularizer depends on the gradient statistics, which is not what anyone meant by "weight decay λ".

numbers, one hand example: $\lambda=0.1$, $w=1$, $\eta=10^{-3}$ --> AdamW shrinks BOTH coordinates by $\eta\lambda w=10^{-4}$ per step. L2-in-Adam: pull $=\eta\lambda w/\sqrt{\hat v}$ --> coordinate A ($\sqrt{\hat v}\approx10$): $10^{-5}$ per step (**10× less**); coordinate B ($\sqrt{\hat v}\approx0.1$): $10^{-3}$ (**10× more**).

and run for real (zero-mean noisy loss gradients of scale $\sigma_A=10$, $\sigma_B=0.01$, 3000 steps, start $w=1$):

| | coordinate A (σ=10) | coordinate B (σ=0.01) |
|---|---|---|
| L2 in Adam | **0.993** (barely moved) | **−0.001** (crushed to 0) |
| AdamW | **0.755** | **0.728** |
| prediction $e^{-\eta\lambda\cdot3000}$ | 0.741 | 0.741 |

(AdamW's small difference from 0.741 = the random walk of the noisy updates.) PyTorch: `AdamW(weight_decay=0.01)` multiplies by the *current* lr, so a schedule scales the decay too.

## 6. warmup and cosine: why Adam needs the ramp
the schedule: $\eta_t=\eta_{\max}\,\frac{t+1}{T_w}$ for $t<T_w$, then $\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\big(1+\cos\pi\frac{t-T_w}{T-T_w}\big)$. e.g. $T=10{,}000$, $T_w=500$, peak $3\cdot10^{-4}$, floor $3\cdot10^{-5}$: lr at $t=0$ is $6\cdot10^{-7}$, at 249 is $1.5\cdot10^{-4}$, at 499 is $3\cdot10^{-4}$, at 5250 is $1.65\cdot10^{-4}$, at 9999 is $3.0\cdot10^{-5}$.

why the ramp: $\hat v_t$ at small $t$ is an average of only $t$ squared gradients. simulate pure-noise gradients ($\mu=0$, $\sigma=1$, 4000 chains) and look at the RMS Adam update, in units of η:

| $t$ | 1 | 2 | 3 | 5 | 10 | 100 | 1000 |
|---|---|---|---|---|---|---|---|
| RMS update / η | **1.00** | **0.70** | 0.57 | 0.45 | **0.33** | **0.23** | 0.23 |

--> the first steps are ~**4× bigger** than the steady-state ones, because the denominator is estimated from a few samples (at $t=1$ it is the very gradient it divides). Adam's per-coordinate step is not "η" on average, it is η × a heavy-tailed random ratio that has not averaged out yet. warmup keeps $\eta$ small exactly while $\hat v$ is unreliable (Liu et al. 2020, RAdam, formalize the variance of this ratio). with transformers it matters more: the early loss surface is sharp, so a mis-scaled first step does damage ([[Conditioning and preconditioning]]: $\lambda_{\max}$ and warmup).

## the whole argument
> [!note] in six lines
> 1. $g_B=\nabla L+\xi$, $\operatorname{Var}\xi\propto1/B$ --> SGD is a noisy process with temperature $\propto\eta/B$ and a stationary cloud, not a point
> 2. momentum = EMA of gradients: drift is multiplied by $1/(1-\beta)$, zigzag cancelled by $(1-\beta)/(1+\beta)$
> 3. RMSProp divides by $\sqrt{\text{EMA}(g^2)}$: a per-coordinate, history-dependent diagonal $P$
> 4. Adam = 2 + 3 with both EMAs started at 0 --> divide by $1-\beta^t$ --> first step is exactly $\pm\eta$
> 5. steady state: step $\approx\eta\,\mu/\sqrt{\mu^2+\sigma^2}$, sign-like when gradients are consistent
> 6. decay must live outside the division (AdamW) and $\eta$ must ramp while $\hat v$ is young

## break it
**1. skip the bias correction on $v$ (keep it on $m$).** constant gradient: step $=1/\sqrt{1-\beta_2^t}\cdot\eta$:

| $t$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| step / η | **31.6** | 22.4 | 18.3 | 15.8 | 14.2 | 12.9 | 12.0 | 11.2 |

it takes **1751 steps** before the inflation drops below 10%. with $\eta=10^{-3}$ EVERY weight jumps by **0.0316** in step 1, against typical init scale $\sqrt{2/1000}=0.045$ for a width-1000 layer: a 70% relative change, everywhere at once. (skip BOTH corrections: 3.16, 4.25, 4.95, 5.44, 5.80, 6.06, ...: the errors half-cancel but the step is still 3 to 6× too big for a long time. skip only $m$'s: 0.10, 0.19, 0.27, ...: a slow start instead.)

**2. $\beta_2$ too small: Adam need not converge at all** (Reddi, Kale, Kumar 2018). 1-D, $x\in[-1,1]$, $f_t(x)=101\,x$ every third step and $-x$ otherwise. net per 3 steps: $+101-2=99>0$ --> the true minimizer is $x=-1$. take $\beta_1=0$, $\beta_2=1/(1+101^2)\approx10^{-4}$, step $0.1/\sqrt t$. with $\beta_2$ this tiny, $v_t\approx g_t^2$, so Adam's normalized step is about $\eta_t$ in size whatever the gradient: $-\eta_t$ on the $+101$ step, but then $+0.71\eta_t$ and $+1.0\eta_t$ on the two $-1$ steps (the first $-1$ still sees a leftover $v\approx2$). net $\approx+0.7\eta_t$ per 3 steps, the WRONG way (SGD would net $+99\eta_t$ the right way):

- Adam: $x=0.0077$ ($t=3$), $0.156$ ($t=30$), $0.70$ ($t=300$), $1.00$ ($t\ge3000$) --> ends at the WORST point
- **AMSGrad** (use $\max_{s\le t}v_s$ instead of $v_t$, so the rare big gradient is never forgotten): $x\to-1.00$

pointer: the theory needs the step $\eta/\sqrt{\hat v_t}$ not to *grow* between steps; real training with $\beta_2=0.999$ usually avoids this, but "Adam diverged late in training" in practice often has this flavour (a rare huge gradient, then a stale small $v$).

## where it shows up in ML
```python
torch.optim.SGD(params, lr=0.1, momentum=0.9, nesterov=True)      # u = b u + g ; w -= lr*u  (lr is NOT lr/(1-b)!)
torch.optim.Adam(params, lr=3e-4, betas=(0.9, 0.999), eps=1e-8)    # L2 via weight_decay= is the COUPLED one
torch.optim.AdamW(params, lr=3e-4, weight_decay=0.01)              # decoupled: w -= lr*wd*w
get_cosine_schedule_with_warmup(opt, num_warmup_steps=500, num_training_steps=10_000)   # HF transformers
```
```python
# Adam from scratch (one coordinate vector)
m = b1*m + (1-b1)*g;  v = b2*v + (1-b2)*g*g
mh, vh = m/(1-b1**t), v/(1-b2**t)          # t starts at 1!
w -= lr * mh / (np.sqrt(vh) + eps)
```
- LLM recipes: $\beta_2=0.95$ (not 0.999) is common, because a shorter memory tracks the nonstationary gradient scale; $\epsilon\sim10^{-8}$ to $10^{-6}$; warmup then cosine to 10% of peak.
- **the batch-size rule differs:** SGD wants $\eta\propto B$; for Adam, $\eta\propto\sqrt B$ is the usual heuristic (sign-like steps don't scale linearly with noise). treat both as starting points, not laws.
- Adam = a diagonal $P$, SGD = $P=I$: the whole [[Conditioning and preconditioning]] ladder, [[Optimizer spectrum lab]] compares them.
- in a deep factorization ([[Implicit acceleration by overparameterization]]) the preconditioner comes from the *architecture* and moves with the weights; Adam's comes from the gradient *history*. gradients come from [[Backpropagation and reverse mode]].

## check yourself
> [!question]- 1. batch 16 → 256, same $\eta$. what happens to the gradient noise SD and to the stationary jitter? what must $\eta$ do to keep the temperature?
> gradient SD ÷4 ($\sqrt{256/16}$); stationary variance ∝ $\eta/B$ so ÷16 (SD ÷4). to keep the temperature, $\eta$ ×16 (linear scaling) — if the steps stay small enough for that to hold.

> [!question]- 2. β = 0.99 momentum, constant gradient, `lr=0.01` in the PyTorch form. effective step?
> $u\to g/(1-\beta)=100g$, so the effective step is $0.01\cdot100=1\cdot g$. (switch β from 0.9 to 0.99 and keep the lr: you silently multiplied the step by 10.)

> [!question]- 3. Adam, $g_1=4$ in some coordinate and $\epsilon$ negligible. step 1? and if the same coordinate had $g_1=4000$?
> both $=\eta$ exactly ($\hat m=g$, $\hat v=g^2$, ratio $=g/|g|=1$). the scale is gone.

> [!question]- 4. why does L2-in-Adam decay a quiet coordinate harder than a noisy one, and what fixes it?
> the penalty gradient $\lambda w$ is divided by $\sqrt{\hat v}$ with everything else: small $\hat v$ → big effective decay, big $\hat v$ → tiny. AdamW applies $-\eta\lambda w$ outside the division, so decay is uniform.

> [!question]- 5. you forget bias correction on $v$ only, $\beta_2=0.999$, $\eta=10^{-3}$. first step per weight? how long until it is within 10% of normal?
> $31.6\eta=0.0316$; 1751 steps. (and it is why a warmup of a few hundred steps "fixes" this bug without anyone noticing it.)

> [!quote] the whole note in 1 line
> SGD is gradient plus noise at temperature η/B; momentum averages the noise away and multiplies the drift by 1/(1−β); Adam divides that average by the RMS of the gradients (bias-corrected, so step one is exactly η): a sign-like step with a ruler per coordinate.

next promised: edge of stability ($\lambda_{\max}$ settling near $2/\eta$ while the loss still falls) and what the Adam ruler does to it; [[Empirical risk and generalization]] for what the noise does to the generalization gap.
