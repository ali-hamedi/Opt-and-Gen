---
tags: [ml/optimization, generalization]
---

# Implicit bias of SGD: the loss doesn't pick the solution, the optimizer does

<div align="center" style="color:#FF7F50"><b>more weights than data --> infinitely many zero-loss solutions --> the loss can't tell them apart --> the start, the step size and the noise choose one --> that unrequested preference = implicit bias</b></div>

> [!abstract] the flow
> overparameterized --> a whole *set* of minima → **the start** picks (GD and SGD alike: smallest norm from 0) → **the noise** picks (SGD only: drifts along the minima toward flat ones) → **the step size** picks (acts like an extra penalty $\propto\eta/B$) → but the **architecture** may be doing part of the job (Peleg & Hein 2024)

![[ǀEDǀ-Implicit-bias-of-SGD.excalidraw]]

← [[SGD momentum and Adam]] · ↔ [[Implicit acceleration by overparameterization]] · ↔ [[Gradient flow and spectral learning]] · ↔ [[Regularization]] · → [[Empirical risk and generalization]] · used in [[BIAS OF SGD, EFFECTS OF OVERPARAMETERIZATION OF NNs]]

## papers
no single paper owns this, it is a research area. the ones to know:

| read | paper | what it gives you |
|---|---|---|
| **1st, the map** | [Vardi 2022, *On the Implicit Bias in Deep-Learning Algorithms*](https://arxiv.org/abs/2208.12591) | short survey, start here |
| **2nd, SGD itself** | [Smith, Dherin, Barrett, De 2021, *On the Origin of Implicit Regularization in SGD*](https://arxiv.org/abs/2101.12176) | the modified loss of §3 |
| the classic | [Soudry et al. 2017, *The Implicit Bias of GD on Separable Data*](https://arxiv.org/abs/1710.10345) | logistic loss → max margin |
| the noise | [Blanc et al. 2019](https://arxiv.org/abs/1904.09080) · [Damian, Ma, Lee 2021](https://arxiv.org/abs/2106.06530) | label-noise SGD prefers flat minima (§2) |
| **the control experiment** | [Peleg & Hein 2024, *Bias of SGD or the Architecture*](https://arxiv.org/abs/2407.03848) | SGD or the architecture? (§4) |
| the other side | [Geiping et al. 2021, *Stochastic Training is Not Necessary for Generalization*](https://arxiv.org/abs/2109.14119) | full batch can match SGD |

## lectures

1. **[Sam Smith, *On the Origin of Implicit Regularization in SGD*](https://www.youtube.com/watch?v=pZnZSxOttN0)** (UCL, 2021). the first author presenting the modified-loss paper (§3). ==the one specifically about SGD==
2. **[Nati Srebro, *Tutorial: Implicit Bias I*](https://www.youtube.com/watch?v=NeTUt5TJOiY)** and **[II](https://www.youtube.com/watch?v=8mO1CFfpbRE)** (Simons Institute, 2022). a two-part tutorial on implicit bias in general

## 1. the START picks (GD and SGD agree)
least squares, $n=20$ points, $d=100$ weights. $Xw=y$ has infinitely many solutions. every gradient, full or minibatch, is a combination of data rows $x_i$, so $w$ can never leave $w_0+\text{rowspace}(X)$. exactly one zero-loss point lives there:

$$\boxed{w_\infty=X^{+}y+(I-X^{+}X)\,w_0}$$

start at $w_0=0$ --> the **minimum-norm** solution. nobody wrote $\|w\|^2$ in the loss.

| start | optimizer | train residual | $\lVert w\rVert$ |
|---|---|---|---|
| $0$ | GD | 0 | **0.591** |
| $0$ | SGD, $B=1$ | 0 | **0.591** |
| random | GD | 0 | **4.53** |
| random | SGD, $B=1$ | 0 | **4.53** |

(numpy, zeros are at machine precision.) ==so here "implicit bias of SGD" is really the implicit bias of gradient steps + the start. the S does nothing to the endpoint.==

	↳ classification version: separable data, logistic loss --> $\|w\|\to\infty$, but the *direction* $w/\|w\|$ goes to the max-margin separator (Soudry et al.; [[Maximum margins and kernels]]). painfully slowly, like $1/\log t$: in a 6-point toy, GD is still 9.6° off after $10^6$ steps with the loss already at $10^{-6}$. that is one reason to keep training after train error hits 0

## 2. the NOISE picks (SGD only)
the toy of [[Implicit acceleration by overparameterization]]: $L=\tfrac12(ab-1)^2$. all of $ab=1$ is loss 0, all of it is the same function. on that curve the Hessian eigenvalues are $0$ and $a^2+b^2$, so sharpness $=a^2+b^2$, smallest (2) at $(1,1)$.

let $e$ be the residual that step sees: $a\leftarrow a-\eta e b$, $b\leftarrow b-\eta e a$. square and subtract, the cross terms cancel:

$$\boxed{Q=a^2-b^2\quad\Rightarrow\quad Q\leftarrow Q\,(1-\eta^2e^2)}$$

- **GD:** $e\to0$ at the minimum --> $Q$ freezes --> you stay wherever you landed
- **SGD with label noise** ($e=ab-1\pm\sigma$): $e$ never dies --> $Q\to0$ at rate $\approx\eta^2\sigma^2$ --> you slide along the zero-loss curve to the flattest point

start $(1.5,\,0.05)$, $\eta=0.02$, 30,000 steps:

| | end $(a,b)$ | $Q$ | sharpness $a^2+b^2$ |
|---|---|---|---|
| GD | (1.619, 0.618) | 2.239 | **3.00** |
| SGD, label noise $\sigma=0.5$ | (1.03, 0.98) | **0.104** | **2.02** |

(theory for the noisy $Q$: $2.2475\,e^{-\eta^2\sigma^2\cdot30000}=0.112$. five seeds: 0.104 to 0.105.)

> [!warning] the catch
> the noise must survive AT the minimum. if every example is fit exactly, each per-example gradient is 0 there, so $e=0$ and the drift stops. minibatch SGD with clean labels ($\eta=0.05$, 100,000 steps) stopped at $Q\approx2.20$, almost where GD stops. so the result is about *label noise*, not about any SGD.

## 3. the STEP SIZE picks
gradient flow is the $\eta\to0$ idealization. real steps are finite, and backward error analysis says that SGD, averaged over the shuffles of an epoch, follows gradient flow on a *different* loss (Smith et al.):

$$\boxed{\tilde L(w)=L(w)+\frac{\eta}{4}\cdot\frac1m\sum_{k=1}^{m}\|\nabla L_{B_k}(w)\|^2}\qquad m=\text{batches per epoch}$$

split the average: $\frac1m\sum_k\|\nabla L_{B_k}\|^2=\|\nabla L\|^2+\text{(spread of the batch gradients)}$
- first term: GD has it too (Barrett & Dherin 2020)
- second term: SGD only, $\propto1/B$ --> strength $\propto\eta/B$, the same ratio as the *temperature* in [[SGD momentum and Adam]] §1.1
- in words: ==prefer places where the batches agree with each other==

sanity check, 1-D, two examples $\ell_1=\tfrac12(w+1)^2$, $\ell_2=\tfrac32(w-1)^2$, $\eta=0.05$: the minimum of $L$ is **0.5000**, the mean SGD iterate settles at **0.5195**, the modified loss predicts **0.5176**. it gets the direction and most of the shift.

	↳ limits: small finite $\eta$, random shuffling, and a statement about the *mean* iterate. not a theorem about how your ResNet generalizes

## 4. or is it the ARCHITECTURE? (Peleg & Hein)
rival story, the **volume hypothesis** (Chiang et al. 2023): good solutions simply fill most of the zero-loss volume, so even a *random* net that fits the data generalizes, and SGD is secondary.

the test: compare SGD with **Guess & Check** (sample random weights, keep the nets with zero training error). G&C has no optimizer, so whatever it shows is architecture.

| grow the net in | SGD | G&C (random) | so the effect is from |
|---|---|---|---|
| **width** | improves | doesn't improve | **the bias of SGD** |
| **depth** | gets worse | gets worse, similarly | **the architecture** |

--> "SGD implicitly selects the more generalizing solution" gets **half** a yes: for width yes, for depth SGD doesn't rescue you.
	↳ scope: binary tasks from MNIST/CIFAR10, very few training samples (e.g. 16). they say explicitly that they do NOT claim depth is bad in general
	↳ G&C is only feasible because the tasks are that small, so carrying this over to big nets is extrapolation

## don't oversell it
- **SGD isn't required.** Geiping et al.: full-batch training + *explicit* regularization matches SGD on CIFAR-10. fits §3: if the bias is a penalty, you can write the penalty down
- **flat ⇒ generalizes is not a theorem.** you can rescale a ReLU net's weights and change the sharpness without changing the function
- **always ask: bias of WHAT?** the start (§1), the noise (§2), the step size (§3) or the network (§4). papers say "implicit bias of SGD" for all of them

## check yourself
> [!question]- 1. overparameterized least squares, start at 0. does SGD end somewhere different from GD?
> no. both stay in the row space of $X$ and hit the same minimum-norm solution. (the *path* differs, so early stopping can differ: [Wu et al. 2020](https://arxiv.org/abs/2011.02538).)

> [!question]- 2. $ab=1$ reached, clean labels, keep running SGD. do you drift to the flat point?
> no. $e=0$ --> $Q\leftarrow Q(1-0)$. you need noise that survives at the minimum.

> [!question]- 3. batch ×4, same $\eta$. what happens to the SGD-only part of the penalty, and how do you restore it?
> ÷4 (it goes like $\eta/B$, for $B\ll n$). multiply $\eta$ by 4, if training stays stable. that also makes the $\|\nabla L\|^2$ part 4× stronger.

> [!question]- 4. why is Guess & Check the right control?
> it keeps the architecture and the zero-train-error condition and removes the optimizer. a trend that SGD shows and G&C doesn't has to come from optimization.

> [!quote] the whole note in 1 line
> when many solutions fit, the start, the noise and the step size choose among them; SGD's own share is the noise part, a push $\propto\eta/B$ toward places where batches agree, and part of what gets credited to it belongs to the architecture.
