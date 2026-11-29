---
video: ""
tags: [ml/foundations, manim]
---

# Empirical risk and generalization: the best-looking predictor lies

<div align="center" style="color:#FF7F50"><b>a FIXED f: gap ~ 1/√n (Hoeffding) --> the CHOSEN f: gap ~ √(ln|H| / n) (you took a max) --> uniform convergence = pay for the whole class --> nets fit pure noise, so that price is vacuous --> what's left = WHICH f the algorithm picks (implicit bias)</b></div>

> [!abstract] the flow
> **population risk** $R$ vs **empirical risk** $\hat R$ → fixed $f$: gap concentrates → chosen $f$: selection bias → union bound ($\ln M$) → **splits** → bias–variance → **Zhang et al.**: capacity bounds vacuous → **double descent** / **implicit bias**

![[ǀEDǀ-Empirical-risk-and-generalization.excalidraw]]

▶ video · companion pdf · 5:54 · deep dive (14 pp) · ← [[Concentration and tail bounds]] · → [[VC dimension]] · ↔ [[Validation and data leakage]]

## the hook

take 1000 classifiers, each a random hyperplane in $\mathbb R^{20}$. labels = **coin flips** (nothing to learn, literally)
	--> every single one is right ~50% of the time
pick the best one on $n=100$ training points --> ==65% accuracy==. from NOISE.
fresh 10000 points --> **49.8%**. chance.

> [!question] every classifier was honest. where did the lie come from?
> from the **choosing**. 72 of the 1000 scored ≥ 58% on the training set, just by luck; the winner is the luckiest. the number isn't a property of $f$, it's a property of "$f$ after I looked at the data".

that's the entire note. everything below is: how big can that lie get, how to stop it, and what to do when it can't be bounded.

## 1. two risks

$$R(f)=\mathbb E\,[\ell(f(X),Y)]\qquad \hat R(f)=\tfrac1n\sum_{i=1}^n\ell(f(x_i),y_i)$$
- $R$ = the thing we want (average loss over the world). **can't compute** (needs the distribution)
- $\hat R$ = the thing we can compute (average over our $n$ samples)
- <span style="color:#FF7F50">generalization gap</span> $=R(f)-\hat R(f)$ --> of the function we actually **return**

assumptions that bite: samples i.i.d. from the same $P$ that deploys (distribution shift --> $R$ is a different number, see [[Validation and data leakage]]) · loss bounded in $[0,1]$ below (else need sub-Gaussian tails)

### 1.1 a FIXED $f$: easy

fix $f$ **before** looking at data --> $\ell(f(x_i),y_i)$ are $n$ i.i.d. variables with mean $R(f)$ --> $\hat R(f)$ is a sample mean --> [[Concentration and tail bounds]] (Hoeffding):
$$\boxed{P(|\hat R(f)-R(f)|>\epsilon)\le 2e^{-2n\epsilon^2}}\quad\Rightarrow\quad \epsilon_{95}=\sqrt{\tfrac{\ln(2/0.05)}{2n}}$$

| $n$ | true std of the gap (accuracy, $p=\tfrac12$) | Hoeffding $\epsilon_{95}$ |
|---|---|---|
| 100 | 0.0500 | 0.136 |
| 1000 | 0.0158 | 0.043 |
| 10000 | 0.0050 | 0.0136 |

	↳ 100× the data --> 10× tighter. the $1/\sqrt n$ rate. (Hoeffding is a bit loose vs the true std: 0.136 vs ~0.10 = 1.96×0.05, because it makes no use of variance)

> [!warning] the catch in one line
> this needs $f$ chosen **independently of the sample**. the moment $f$ depends on the data, the $n$ terms are no longer i.i.d. for that $f$.

## 2. the CHOSEN $f$: the max over many

training = "look at the data, return the $f$ with small $\hat R$" = $\hat f=\arg\min_{f\in H}\hat R(f)$
$\hat f$ is a **random** function (depends on the sample) --> $\hat R(\hat f)$ is a **minimum of $M$ noisy numbers** --> biased down.

random classifiers, coin-flip labels, $n=100$: best training accuracy of $M$ of them (400 repeats each)

| $M$ | best train acc (sim) | $0.5+\sqrt{\ln M/2n}$ |
|---|---|---|
| 1 | 49.9% | 50.0% |
| 10 | 57.7% | 60.7% |
| 100 | 62.4% | 65.2% |
| 1000 | 66.0% | 68.6% |
| 10000 | 69.0% | 71.5% |

nobody knows anything, test accuracy is 50% for all of them. the training number just climbs with $\ln M$.

### 2.1 the union bound = the price list

want a bound that holds for the winner no matter which one wins --> make it hold for **all** $f\in H$ at once:
$$P\big(\sup_{f\in H}|\hat R-R|>\epsilon\big)\le \sum_{f\in H}P(|\hat R(f)-R(f)|>\epsilon)\le 2Me^{-2n\epsilon^2}$$
set the RHS $=\delta$:
$$\boxed{R(\hat f)\le \hat R(\hat f)+\sqrt{\frac{\ln(2M/\delta)}{2n}}}\quad(\text{prob.}\ \ge1-\delta)$$
	↳ complexity enters as $\ln M$ = the number of **bits** needed to name a hypothesis. 1000 → 10000 classifiers costs only $\ln 10=2.3$ extra.
	↳ for $M=1000,\ n=100,\ \delta=.05$: $\epsilon=0.230$. the sim shows the actual lie is ~0.16 (union bound is worst-case).
	↳ $M$ can be $\infty$ if you count *behaviours on $n$ points* instead of functions --> [[VC dimension]] ($\ln M\to d_{VC}\ln(n/d_{VC})$).

> [!success]- answer: why $\ln M$ and not $M$?
> the union bound adds probabilities ($M$ of them, each $e^{-2n\epsilon^2}$), so the failure probability is $Me^{-2n\epsilon^2}=e^{\ln M-2n\epsilon^2}$. $M$ sits in the exponent as $\ln M$: doubling the number of hypotheses costs the same as losing $\ln2/(2\epsilon^2)$ samples.

## 3. splits: stop choosing on what you judge

$$\text{train}\ \to\ \text{fit weights}\qquad \text{validation}\ \to\ \text{choose between configs}\qquad \text{test}\ \to\ \text{report ONCE}$$
- the **test set** gives a fixed-$f$ bound (§1.1) **only if** $f$ was fixed before opening it
- the **validation set** is where the choosing happens, so it ends up optimistic by §2 with $M$ = number of configs tried
- every peek at the test set = one more hypothesis in $H$

## 4. break it: 1000 configs tuned on the test set

every config is **truly** 80% accurate (the worst case: nothing to find). score all 1000 on one test set, report the best (500 repeats):

| what you report | accuracy | optimism |
|---|---|---|
| truth | 80.0% | 0 |
| best of 1000, tuned on **1000**-pt test set | ==83.97%== | **+4.0 pts** |
| best of 1000, tuned on **10000**-pt test set | 81.29% | +1.3 pts |
| pick on val (1000 pts), report on a fresh test set | 79.99% | 0 |

	--> the same math as the hook: $\sqrt{\ln1000/(2\cdot1000)}=0.059$ is the ceiling, the realized ≈ 0.040
	--> more test data shrinks the lie ($1/\sqrt n$) but never removes it. only **not choosing on it** removes it.
	--> in real life configs differ in truth, but the winner still carries a positive $\approx\sigma\sqrt{2\ln M}$ boost on top of its true accuracy.

~~"a bigger test set fixes it"~~ → it shrinks it. the fix is a **fresh** set.

## 5. bias–variance: what the error is made of

squared loss, truth $f^*$, noise $\sigma^2$, learner $\hat f_S$ trained on a random sample $S$:
$$\boxed{\mathbb E_S\,\mathbb E_{x}(\hat f_S(x)-y)^2=\underbrace{\mathbb E_x(\bar f(x)-f^*(x))^2}_{\text{bias}^2}+\underbrace{\mathbb E_{x}\mathrm{Var}_S\,\hat f_S(x)}_{\text{variance}}+\sigma^2},\quad \bar f=\mathbb E_S\hat f_S$$
	↳ cross terms vanish because the noise is independent of $S$ and $\mathbb E_S(\hat f_S-\bar f)=0$.

**example**: $f^*(x)=\sin2\pi x$, $n=20$ equispaced points, noise $\sigma=0.3$ ($\sigma^2=0.09$), polynomial fit of degree $d$. computed *exactly* (a linear smoother $\hat f=A y$: bias² from $A f^*$, variance $=\sigma^2\|A_x\|^2$):

| degree $d$ | bias² | variance | test = sum + 0.09 | train error |
|---|---|---|---|---|
| 0 | 0.4998 | 0.0045 | 0.594 | 0.585 |
| 1 | 0.1964 | 0.0090 | 0.295 | 0.274 |
| **3** | 0.0044 | 0.0183 | ==0.113== | 0.076 |
| 5 | 0.0000 | 0.0284 | 0.118 | 0.063 |
| 9 | 0.0000 | 0.0667 | 0.157 | 0.045 |
| 12 | 0.0000 | 0.455 | 0.545 | 0.032 |
| 15 | 0.0000 | 42.2 | 42.3 | 0.018 |

- train error falls **monotonically** (→ 0 at $d=19=n-1$: interpolation) while test error is a U
- train error underestimates test by about $2\sigma^2 p/n$ ($p=d+1$ params) -- the **optimism** of a fixed-design fit. at $d=3$: $0.076$ vs $0.113$
- variance of a linear smoother $=\sigma^2\,\mathrm{tr}(A^\top A)/n$-ish: grows with the number of free parameters **and** with how badly conditioned they are (that explosion at $d\ge12$ is the Runge phenomenon on equispaced points)

> [!note] connect to §2
> the degree is a hyper-parameter, so picking the degree with the best *training* error is picking $\arg\min\hat R$ over a class of 20 nested models --> always the largest. pick it on validation.

## 6. uniform convergence and where it stops

§2.1 generalizes: bound $\sup_{f\in\mathcal F}|\hat R-R|$ with a **capacity** of the class
$$\sup_{f\in\mathcal F}|\hat R(f)-R(f)|\ \lesssim\ 2\,\hat{\mathfrak R}_n(\mathcal F)+\sqrt{\tfrac{\ln(1/\delta)}{2n}},\qquad \hat{\mathfrak R}_n=\mathbb E_\sigma\sup_{f}\tfrac1n\sum_i\sigma_i f(x_i)$$
$\hat{\mathfrak R}_n$ = how well the class can **correlate with random signs** $\sigma_i=\pm1$. (also: VC, covering numbers, margins, norms; see [[Model Complexity Measures]], [[VC dimension]])
	↳ it covers the chosen $f$ **whatever the rule** that picks it. that's its strength and its weakness: it's worst-case over the class.

### 6.1 Zhang et al. 2017

same model, same algorithm, different labels. 200 points in $\mathbb R^{20}$, 2000 random ReLU features, minimum-norm fit (interpolates):

| labels | train acc | test acc |
|---|---|---|
| true (a linear teacher) | 100% | ==75.9%== |
| **random** coin flips | 100% | ==50.8%== |

	--> the class fits **pure noise** perfectly ⇒ $\hat{\mathfrak R}_n\approx1$ ⇒ bound $\approx 2+\dots>1$ ⇒ **vacuous** (the loss is in $[0,1]$)
	--> yet the same family generalizes on real labels. (their finding at scale: Inception/ResNets fit random CIFAR-10 labels to 0 train error, test ≈ 10%.)
	--> so: ==the class is too big to explain it==; something about **which** function SGD finds on structured labels matters → my notes: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]

## 7. what's left: the algorithm

more parameters than data --> infinitely many exact fits --> the algorithm picks one. test error of **minimum-norm least squares**, $n=40$ points, $p$ features used (median of 200 draws):

| $p$ | 5 | 20 | 30 | 38 | **40** | 42 | 50 | 80 | 100 |
|---|---|---|---|---|---|---|---|---|---|
| test error | 1.36 | 2.05 | 3.81 | 14.4 | ==80.9== | 13.9 | 3.50 | 1.30 | 1.01 |

	→ the peak sits at $p=n$ (barely interpolating, a badly conditioned system) and then error **falls again** as $p$ grows: [[Double Descent]]. the classical U (§5) is only the left half.
	→ **same fit quality (zero train error), different test error**: $n=40,\ d=200$, only 5 coordinates carry signal.

| interpolator (all fit the 40 points to 1e-14) | test error |
|---|---|
| minimum-norm | ==4.06== |
| min-norm + a null-space vector of the same norm | 5.04 |

- gradient descent from 0 on least squares --> **minimum $\ell_2$ norm** interpolator (see [[Gradient flow and spectral learning]])
- gradient descent on separable logistic loss --> direction → **max-margin** (SVM)
- so the "capacity" that counts = the set of functions the *algorithm* reaches, not the class: this is the road to [[NTK]]-style and norm/margin-based bounds.

> [!tip] uniform convergence ⊂ the story
> fixed $f$: concentration. chosen $f$ from a *small* class: pay $\ln|H|$. chosen $f$ from a huge class: you must say **which** $f$ → implicit bias, margins, compression/PAC-Bayes.

## where in ML

```python
# the hook: best of M random classifiers
tr = ((Xtr @ W.T > 0) == ytr[:, None]).mean(0); b = tr.argmax()   # train acc of the winner
te = ((Xte @ W.T > 0) == yte[:, None]).mean(0)[b]                 # its test acc
# Hoeffding eps for a fixed f
np.sqrt(np.log(2/0.05) / (2*n))
# union-bound eps with M hypotheses
np.sqrt(np.log(2*M/0.05) / (2*n))
# min-norm interpolation (what GD from 0 finds when p > n)
w = np.linalg.pinv(X) @ y
```
- hyper-parameter search, early stopping, architecture search, leaderboard chasing = all choosing --> all inflate $\hat R$. **nested CV / a locked test set** is the defence.
- Kaggle public/private leaderboard gap = §4 with $M$ = submissions.
- scaling-law fits and model selection on the same benchmark: same disease.

## check yourself

> [!question]- you try 50 models on a validation set of 400 points; the best scores 91%. roughly how optimistic is that? (assume all are truly equal)
> the max of 50 wobbles of std $\sqrt{.09/400}\approx0.015$ (taking $p\approx.9$) is about $2.2\times0.015\approx0.033$ above the truth (expected max of 50 normals $\approx2.25\sigma$). so the true accuracy is plausibly ~88%. use $\sqrt{\ln50/(2\cdot400)}=0.07$ as the worst-case ceiling.

> [!question]- why can't you fix the $\arg\min\hat R$ bias just by averaging over many runs?
> averaging over runs gives you the **expected** $\hat R(\hat f)$, which is *itself* biased low: the bias is in the mean, not the variance. only an independent sample for judging removes it.

> [!question]- a net fits random labels to 100% train accuracy. does that mean the same net's test accuracy on real labels must be bad?
> no. it means **uniform** bounds over the class are vacuous. the algorithm + real structure can still pick a good function (§6.1: 75.9% on true labels with the same features). only the *explanation* needs the algorithm.

> [!question]- fixed design, degree $d=n-1=19$ polynomial interpolates 20 points. train error? test error?
> train error is exactly 0 (the $d=19$ row); the variance is ~2e6 at the worst conditioning. interpolation is fine in principle ([[Double Descent]]) but equispaced high-degree polynomials are about the worst interpolator.

> [!question]- why is test error at $p=n$ in §7 so much worse than at $p=100$?
> at $p=n$ the design matrix is square and nearly singular: tiny singular values blow up the min-norm solution along noisy directions. extra features shrink the pseudo-inverse's amplification.

> [!quote] the whole note in 1 line
> a fixed $f$ concentrates at $1/\sqrt n$; the $f$ you *chose* pays $\sqrt{\ln|H|/n}$; and for nets that fit noise the price is infinite, so what generalizes is decided by the algorithm.

next promised: [[Double Descent]] revisited with the interpolation threshold, and norm/margin bounds that depend on the *found* solution, not the class.
