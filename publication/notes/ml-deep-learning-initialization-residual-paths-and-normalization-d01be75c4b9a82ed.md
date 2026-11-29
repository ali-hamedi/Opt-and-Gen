---
video: ""
tags: [ml/deep-learning, manim]
---

# Initialization, residual paths and normalization: keep the product from exploding

<div align="center" style="color:#FF7F50"><b>depth = a product of L things --> a product of numbers a bit off from 1 is $a^L$ --> pick the scale (He) so a = 1, add a skip so the product becomes a SUM of paths, normalize so the scale can't drift</b></div>

> [!abstract] the flow
> layer = multiply by a random matrix → $L$ layers = **$L$ repeated multiplications** → variance $\propto(\text{fan}_{in}\,\sigma^2\,\text{gain})^L$ → ==one knob, $\sigma$, decides between $0$ and $\infty$== → **Xavier / He** pick it so the factor is exactly 1 → the **backward** pass is the same product (vanish / explode) → **residual** $x+F(x)$ turns the product into a sum over $2^L$ paths, with an identity path always there → scale the branch ($1/\sqrt L$, zero-init last layer) → **normalize** (BN / LN / RMS) so the scale is reset every layer → a weight in front of a norm is **scale-invariant** → weight decay changes the *effective* LR

![[ǀEDǀ-Initialization-residual-paths-and-normalization.excalidraw]]

▶ video · companion pdf · 6:55 · deep dive (15 pp) · ← [[Backpropagation and reverse mode]] · ↔ [[Conditioning and preconditioning]] · ↔ [[Implicit acceleration by overparameterization]] · ↔ [[NTK - tangent features]] · → [[Convolutions and receptive fields]] · → [[Multi-head attention]]

---

## the hook

a 50-layer ReLU MLP, width 256. the input has rms 1. all we change is the weight scale by **20%**:

| weights | after layer 1 | 10 | 25 | 50 |
|---|---|---|---|---|
| $0.8\times$ He | 0.80 | 0.116 | 0.0046 | $2.2\times10^{-5}$ |
| $1.0\times$ He | 1.00 | 1.08 | 1.23 | 1.51 |
| $1.2\times$ He | 1.20 | 6.7 | 117 | $1.4\times10^{4}$ |

(rms of the activations, one draw of the weights, numpy. the table is not a bug: it is $0.8^{50}$ and $1.2^{50}$.)

~~"a little too big is a little bad"~~ --> a little too big is **fourteen thousand times** too big. 20% off per layer, compounded 50 times.
	↳ and the loss at the end sees that number. softmax of logits $\sim10^4$ = a one-hot; logits $\sim10^{-5}$ = uniform, and the gradient has to climb back through 50 layers of the same story

this note = **how not to do that**, in 3 moves: set the scale right (init), give the signal a highway (residual), reset the scale as you go (norm).

## 1. depth = repeated multiplication

one layer: $z_j = \sum_{i=1}^{n} W_{ji}\,x_i$, with $W_{ji}$ iid, mean 0, variance $\sigma^2$, independent of $x$ (==assumptions: the weights are independent of the input, the $x_i$ roughly uncorrelated, wide layer so averages are sharp==)

$$\operatorname{Var}(z_j)=\sum_i \sigma^2\,\mathbb E[x_i^2] = \underbrace{n\,\sigma^2}_{\text{fan-in}\,\times\,\text{weight var}}\;\cdot\;\mathbb E[x^2]$$

so the second moment gets **multiplied** by $n\sigma^2$, per layer. do it $L$ times:

$$\boxed{\;q_L=(n\sigma^2\cdot g)^{L}\,q_0\;}\qquad q=\mathbb E[x^2],\quad g=\text{gain of the nonlinearity}$$

	--> factor $<1$ → $q\to0$ exponentially (signal dies: all inputs look the same)
	--> factor $>1$ → $q\to\infty$ exponentially
	--> factor $=1$ → the only stable choice, and it is a **knife edge**, not a plateau

> [!tip] why this is the right lens
> it is the same disease as $0.5^{1100}=0$ in a product of probabilities, or $a^L$ in the deep linear chain of [[Implicit acceleration by overparameterization]] (there $a=w^{1/N}$). a deep net is a long product, and a long product is only sane if each factor is **exactly** neutral on average.

### 1.1 Xavier and He: where the factor 1 comes from

**linear (or tanh near 0)**: $g=1$ → $n\sigma^2=1$ → $\sigma^2 = 1/\text{fan}_{in}$ (LeCun).

but there is also the **backward** pass: $\partial L/\partial x_i=\sum_j W_{ji}\,\partial L/\partial z_j$ sums over the *fan-out* $m$ outputs → factor $m\sigma^2$ → wants $\sigma^2=1/\text{fan}_{out}$. the two disagree unless the layer is square. the compromise (<span style="color:#FF7F50">Xavier / Glorot</span>):

$$\boxed{\sigma^2_{\text{Xavier}}=\frac{2}{\text{fan}_{in}+\text{fan}_{out}}}\qquad\text{(the harmonic mean of the two demands)}$$

**ReLU**: $z$ symmetric around 0 → ==half of the units are off== → $\mathbb E[\max(z,0)^2]=\tfrac12\operatorname{Var}(z)$. gain $g=\tfrac12$ → need $n\sigma^2\cdot\tfrac12=1$:

$$\boxed{\sigma^2_{\text{He}}=\frac{2}{\text{fan}_{in}}}\qquad\text{(torch: \texttt{kaiming\_normal\_(w, nonlinearity='relu')})}$$

> [!success]- answer: what happens if you use Xavier (1/fan_in) on a ReLU net?
> the factor per layer is $\tfrac12$ in second moment = $1/\sqrt2$ in rms. after 50 layers: $2^{-25}=3.0\times10^{-8}$. measured: **$4.5\times10^{-8}$**. and $\mathcal N(0,1)$ weights at width 256 go the other way: $\sqrt{256/2}=11.3$ per layer → $11.3^{50}\approx10^{52.7}$. while $\mathcal N(0,0.01^2)$ gives $0.113$ per layer → $7\times10^{-48}$ (measured). a "reasonable-looking" constant is **never** reasonable at depth 50; the right one depends on the width.

another table, where $c=\sigma/\sigma_{He}$ and rms after $L$ layers is $c^L$:

| $c$ | theory $c^{50}$ | measured (draw 0) | median of 5 draws |
|---|---|---|---|
| 0.8 | $1.4\times10^{-5}$ | $2.2\times10^{-5}$ | $1.8\times10^{-5}$ |
| 1.0 | 1 | 1.51 | 1.24 |
| 1.2 | $9.1\times10^{3}$ | $1.4\times10^{4}$ | $1.1\times10^{4}$ |

measured is a bit above theory: width 256 is finite, so each layer's factor fluctuates and $\mathbb E[\text{product}]\ne\prod\mathbb E$. even at $c=1$ it drifts (1.24–1.51). that is the first hint that init alone is **fragile**.

## 2. the gradient is the same product, backwards

backprop ([[Backpropagation and reverse mode]]): $g_{l}=J_l^{\top}g_{l+1}$ with $J_l=D_l W_l$ ($D_l$ = the 0/1 ReLU mask). so

$$\frac{\partial L}{\partial x_0}=J_1^{\top}J_2^{\top}\cdots J_L^{\top}\,\frac{\partial L}{\partial x_L}$$

the same long product, so the same three outcomes. measured ratio $\|\nabla_{x_0}\|/\|\nabla_{x_L}\|$ (width 256, median of 5 draws):

| $c$ | gradient at input / at output |
|---|---|
| 0.8 | $6.7\times10^{-5}$ (**vanishing**: layer 1 never learns) |
| 1.0 | 4.7 |
| 1.2 | $4.3\times10^{4}$ (**exploding**: step size must be $10^{-5}$) |

the *whole* spread of this product is what matters, not just its average size → look at the singular values of the end-to-end Jacobian $J=J_L\cdots J_1$:

> [!info] dynamical isometry
> 50-layer **linear** net, width 128, Gaussian weights with variance $1/n$: $\sigma_{\max}(J)=6.1$, **median $\sigma=2.7\times10^{-8}$**, smallest $\sim10^{-18}$ (float noise): condition number $\sim10^{18}$. some directions are amplified, almost all are killed.
> same with **orthogonal** weights: every singular value is exactly **1.000**.
> that is the whole idea of <span style="color:#FF7F50">dynamical isometry</span> (Saxe '13, Pennington '17): not "variance 1" but "the Jacobian acts like a rotation". `nn.init.orthogonal_(w, gain=2**.5)` for ReLU (the gain keeps the ½). it is the same picture as [[Conditioning and preconditioning]]: a product of badly conditioned maps is *horribly* conditioned, so the optimizer's effective Hessian is too.

↳ link to [[Gradient flow and spectral learning]]: each singular direction of $J$ is a mode learned at a rate $\propto\sigma^2$. spread $10^{-8}$..$6$ = modes that learn at rates $10^{-16}$ apart = frozen next to the rest.
↳ link to [[Implicit acceleration by overparameterization]]: balanced factors $a_i=w^{1/N}$ with $w=0.9^{50}=0.005$ give the speed factor $N|w|^{2-2/N}=0.0016$: the **deep-linear freeze**. identity init ($a_i=1$, $w=1$) gives factor $N=50$. that is why "start near the identity" works: the product starts where the dynamics are alive.

## 3. residual connections: a product becomes a sum of paths

$$x_{l+1}=x_l+F_l(x_l)\;\;\Longrightarrow\;\;\frac{\partial x_{l+1}}{\partial x_l}=I+J_l$$

end to end: $\prod_{l}(I+J_l)$. expand like $(1+a)(1+b)=1+a+b+ab$: ==a sum over **every subset of branches**==, $2^L$ terms. for $L=4$:

$$\prod_{l=1}^{4}(I+J_l)=\underbrace{I}_{1\text{ path, length }0}+\underbrace{\textstyle\sum J_l}_{4}+\underbrace{\textstyle\sum J_lJ_m}_{6}+\underbrace{\textstyle\sum J_lJ_mJ_n}_{4}+\underbrace{J_1J_2J_3J_4}_{1}$$

(1, 4, 6, 4, 1 = binomials = $2^4=16$ paths.) for $L=50$: $2^{50}=1.1\times10^{15}$ paths, and the lengths are $\text{Binomial}(50,\tfrac12)$: mean **25**, std 3.5; 90% of paths take between **19 and 31** branches. a 50-block resnet is an ensemble of *shorter* nets (Veit et al. 2016). if each branch has gain $<1$ the long paths die first and the short ones dominate.

> [!tip] the identity path
> the term $I$ is always there: the gradient reaching layer $l$ always contains $\partial L/\partial x_L$ **unchanged**. so it can't *vanish* through the skips. (if $J_F=0$ at a point, the incoming gradient passes through the block untouched.)

~~so residual nets don't blow up~~ --> they can. the identity term guarantees a floor, not a ceiling. forward, with the branch $F=W_2\,\text{ReLU}(W_1x)$ at He-scale (branch second moment measured at 0.998 ≈ 1):

$$\mathbb E\|x_{l+1}\|^2=\|x_l\|^2+\mathbb E\|F\|^2\approx 2\,\|x_l\|^2\;\;\Rightarrow\;\;\text{rms}_L=2^{L/2}$$

$L=50$: $2^{25}=3.4\times10^7$ (measured $3.7\times10^7$; the gradient ratio input/output also $3.5\times10^7$). a plain resnet at the "right" init blows up **worse than the plain net at 1.2×He**.

### 3.1 scale the branch

make the branch small: $x_{l+1}=x_l+\alpha F_l(x_l)$. the second moment is multiplied by $(1+\alpha^2)$ per block:

$$\Big(1+\alpha^2\Big)^{L}\overset{\alpha^2=1/L}{=}\Big(1+\tfrac1L\Big)^L\to e=2.72\quad(\text{measured }2.7\;\Rightarrow\;\text{rms }1.66)$$

==$\alpha=1/\sqrt L$ makes the total growth bounded, independent of depth.== the variants:
	- **zero-init the last layer of each branch** ($\alpha=0$ effectively): the whole net *is* the identity at step 0 (rms stays 0.999 for 50 blocks). <span style="color:#FF7F50">Fixup</span> (Zhang '19) = zero-init + scale the other weights by $L^{-1/(2m-2)}$ → trains very deep resnets *without* normalization
	- **learnable scalar** $\alpha$ initialised at 0: <span style="color:#FF7F50">ReZero</span> (Bachlechner '20), <span style="color:#FF7F50">SkipInit</span> (De & Smith '20, $\alpha\lesssim 1/\sqrt L$)
	- GPT-2: scale the residual-output projections by $1/\sqrt{2\cdot\#\text{layers}}$ at init (2 adds per block)

> [!note] relation to the earlier notes
> zero-init-last-layer = start the *whole* product at $I$ = exactly the "identity init fixes the deep-linear freeze" move. and the two-line summary of [[NTK - tangent features]] still applies: init scale fixes the *forward* size at init for any width, but **how fast** features move per step is a separate choice (NTK vs μP parametrization).

## 4. normalization: reset the scale every layer

residual scaling controls the growth at init. a **normalization layer** controls it *forever*, whatever the weights do afterwards. all of them do $y=\gamma\,\dfrac{x-\mu}{\sqrt{v+\epsilon}}+\beta$ and differ only in **what $\mu,v$ are computed over**. take an activation tensor $X\in\mathbb R^{B\times T\times C}$ (batch, token, channel):

| | statistics over | group size for $B{=}4,T{=}3,C{=}5$ | at inference |
|---|---|---|---|
| **BatchNorm** | $(B,T)$, one $\mu,v$ **per channel** | 12 | running averages (a different function!) |
| **LayerNorm** | $C$, one $\mu,v$ **per token** | 5 | same as train |
| **RMSNorm** | $C$, **no mean**: $x/\sqrt{\overline{x^2}+\epsilon}$ | 5 | same as train |

(the drawing above shows the same three groupings on a $4\times3\times5$ block.)

computed on a toy $X$ (token $(0,0)$ has mean 0.378, rms 2.006): after **LN** it has mean 0, std 1.000; after **RMS** its rms is 1.000 but the mean stays at 0.188 (the mean is *kept*, only the scale is reset: one fewer reduction, which is why LLMs like it). BN gives each channel mean 0, std 1 *across the batch*, so it **couples examples** (train ≠ eval, small-batch trouble). LN couples nothing across the batch: it is the natural fit for sequences.

> [!tip] BN as conditioning
> BN on a linear layer = rescaling every feature to unit variance = a **diagonal preconditioner**. regression with features at scales $1$ and $100$: $\kappa(X^\top X/n)=1.2\times10^{4}$; after standardizing: $\kappa=3.0$. same story as [[Conditioning and preconditioning]]: the Hessian's condition number is half of the optimization problem.

### 4.1 scale invariance, and the secret life of weight decay

a weight $w$ *before* a norm: $\text{norm}(kWx)=\text{norm}(Wx)$ for any $k>0$. so $f(kw)=f(w)$:

$$\nabla f(kw)=\tfrac1k\nabla f(w),\qquad \nabla f(w)\cdot w=0$$

(checked on a toy: loss identical to 12 digits at $k=3$; gradient norm ratio **3.000**; $\nabla f\cdot w=2\times10^{-10}$.) the gradient is **tangent** to the sphere, so a GD step *always* lengthens $w$: $\|w-\eta g\|^2=\|w\|^2+\eta^2\|g\|^2$. and the *angular* step is $\eta\|g\|/\|w\|\propto\eta/\|w\|^2$:

$$\boxed{\eta_{\text{eff}}=\eta/\|w\|^2}$$

so: no weight decay → $\|w\|$ creeps up → the effective LR **decays by itself** (toy: $\|w\|$ 1→1.16, $\eta_{\text{eff}}$ 0.50→0.37). **with** decay ($\lambda=0.01$): the norm settles where the pull of $\lambda$ balances the push of $\eta g$, **from any start** (starting at $\|w\|=1$ and $3$ both end at $0.561$), and $\eta_{\text{eff}}$ climbs to **1.59, 3.2× up**. at equilibrium the angular step is roughly $\sqrt{2\eta\lambda}$, independent of the start (Wan '20, Li–Arora). so in a normalized net weight decay is **not regularization** in the usual sense, it is an **LR knob** → [[Weight Decay]], [[SGD momentum and Adam]] (AdamW decouples it for that reason).

### 4.2 where to put the norm: post-LN vs pre-LN

$$\text{post-LN: }x_{l+1}=\text{LN}\big(x_l+F(x_l)\big)\qquad\text{pre-LN: }x_{l+1}=x_l+F\big(\text{LN}(x_l)\big)$$

	--> **post**: the skip path *passes through a norm* every layer → no clean identity highway; the gradient is not shielded. 50 random blocks, weight-grad norm per block: **1.4 at block 1, 5.5 at block 50** (ratio 0.26: biggest near the output → the famous need for LR warmup, Xiong '20)
	--> **pre**: the stream is untouched, a clean identity path. grads **3.7 → 1.5** (first/last = 2.4). price: the stream's second moment grows ~**linearly**, 2.0 → 10.9 → 25.9 → 52.8 at layers 1, 10, 25, 50 ($\approx1+l$), so block $l$ is only $\sim1/l$ of the stream: deep blocks are nudges ("curse of depth": the last layers barely matter)

(geometric mean of 5 init draws, width 128, ReLU blocks, a toy: the direction is the result, not the exact numbers.) post-LN needs warmup and care; pre-LN trains without fuss. modern LLMs mostly pick pre-LN + RMSNorm → [[Multi-head attention]].

## break it

**plain net, $\sigma=1.2\times$ He, 50 layers, width 256**: activations rms $\mathbf{1.4\times10^{4}}$ at the end (theory $1.2^{50}=9.1\times10^3$), gradient at the input $3.8\times10^4\times$ the one at the output.

**the same depth, with residuals and branch scale $1/\sqrt L$** (He-scaled branches, $\alpha=1/\sqrt{50}$): rms **1.66**, gradient ratio **1.59**. same 50 blocks. and with $\alpha=1$ (a resnet, no scaling): $3.7\times10^7$, about 2600 times *worse* than the plain net: **the skip is not magic, the scale is**.

## where in ML

```python
nn.init.kaiming_normal_(w, nonlinearity='relu')   # sigma^2 = 2/fan_in (He)
nn.init.xavier_normal_(w)                         # 2/(fan_in+fan_out)
nn.init.orthogonal_(w, gain=2**.5)                # dynamical isometry for ReLU
nn.init.zeros_(branch.out_proj.weight)            # zero-init last layer: block = identity at step 0
x = x + alpha * branch(norm(x))                   # pre-LN block, alpha ~ 1/sqrt(L) or learnable (ReZero)
nn.LayerNorm(C); nn.RMSNorm(C); nn.BatchNorm1d(C) # stats over: C per token / C per token no mean / (B,T) per channel
```

- CNNs: BN + He init + resnets = the 2015 recipe. transformers: pre-LN/RMSNorm + 1/√(2L) init scale + warmup.
- width changes the right init, but *not* the right **learning rate scaling**: that is what [[NTK - tangent features]] vs μP is about.
- BN at test time is a *different function* (running stats): classic source of train/eval gaps.

## check yourself

> [!question]- a layer has fan-in 100 and unit input second moment; weight variance 0.02. what is the post-ReLU second moment?
> pre-activation variance $=100\cdot0.02\cdot1=2$. ReLU of a symmetric variable keeps half: $\mathbb E[\max(z,0)^2]=1$. the factor per layer is exactly 1: that is He ($2/100=0.02$).

> [!question]- why doesn't a resnet *vanish*, but can still *explode*?
> $\partial x_L/\partial x_0=\prod(I+J_l)$ contains the term $I$ (all skips): the gradient always has a unit component. but the other $2^L-1$ terms add on top, and if branches have gain $\approx1$ the second moment doubles per block ($2^{25}=3\times10^7$ at $L=50$). cure: branch scale $\alpha\approx1/\sqrt L$ gives total growth $\to e$.

> [!question]- BN and LN both use "mean and variance". what exactly differs, and why does it matter for a transformer?
> the *axes*. BN: one $(\mu,v)$ per channel over batch (and tokens): couples examples, needs running averages at test time. LN: one per token over channels: independent of the batch and of the sequence length, same function in train and test. a transformer's batch statistics would also leak across padded/causal positions.

> [!question]- weight decay on weights followed by a norm: does it regularize?
> it does not shrink the function (scale-invariant). it shrinks $\|w\|$, which **raises** $\eta/\|w\|^2$: in our toy $0.37\to1.59$. it acts as a learning-rate schedule. (without it, $\|w\|$ grows and the effective LR decays.)

> [!question]- why is the product of $L$ *orthogonal* matrices perfectly conditioned, and what does a ReLU do to that?
> orthogonal $W$ preserves lengths: all singular values 1, any product too (measured 1.000 for 50 layers). a ReLU multiplies by a 0/1 mask $D$: half the singular values become 0, so a ReLU net is never an exact isometry; scaling by $\sqrt2$ only restores the *average* second moment. residuals sidestep it: the identity path skips the mask.

> [!quote] the whole note in 1 line
> a deep net is a long product: set its factor to exactly 1 (He), add a skip so the product is a sum of paths (and shrink the branch by $1/\sqrt L$), and normalize so the scale cannot drift: that is why 50-layer nets train at all.

next promised: [[Convolutions and receptive fields]] (the same $n\sigma^2$ with fan-in $=k^2c$) and the transformer block in [[Multi-head attention]] (pre-LN + residual stream).
