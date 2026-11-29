---
video: ""
tags: [ml/optimization, manim]
---

# Backpropagation and reverse mode: the chain rule, multiplied in the right order

<div align="center" style="color:#FF7F50"><b>gradient = a product of Jacobians --> associative, so the ORDER is free --> start from the scalar loss and every intermediate is a row vector (VJP) --> ALL ∂L/∂θ_i in ≈ 3 forwards, whatever n is --> price: remember the forward pass (memory), buy it back with checkpointing</b></div>

> [!abstract] the flow
> graph of cheap ops → **forward** pass, keep every number → **backward** pass: local derivative × incoming gradient (plus *copies*, product *swaps*, fan-out *sums*) → this is a **chain of vector–Jacobian products** → reverse ≈ 2–4× forward for $f:\mathbb R^n\to\mathbb R$, forward mode = $n$ passes → matmul rules from *shapes* → softmax+CE = $p-y$ → memory $\leftrightarrow$ recompute (√L) → 25 lines of Python do all of it

![[ǀEDǀ-Backpropagation-and-reverse-mode.excalidraw]]

▶ video · companion pdf · 6:27 · deep dive (14 pp) · ← [[Jacobians and change of variables]] · ↔ [[Initialization residual paths and normalization]] · ↔ [[Implicit acceleration by overparameterization]] · → [[Tensors]] · → [[Training loops and numerical debugging]]

## the hook
a network has $n=10^6$ parameters, the loss is ONE number $L\in\mathbb R$ --> we need all $10^6$ partials $\partial L/\partial\theta_i$ --> every step of training
	naive way: nudge $\theta_i$, rerun the network, see how $L$ moved --> $10^6$ forward passes. per STEP.
	the actual way: ==one backward sweep, about 3 forwards in total, ALL gradients at once==

(WHY THE FUCK IS THAT POSSIBLE?) --> not a trick about neural nets, it is about **the order in which you multiply matrices**

I measured it so it isn't folklore (torch.func, a tiny tanh MLP with 8,970 parameters, one full gradient):
- forward mode, one JVP per parameter: **18.7 s**
- reverse mode: **1.0 ms**
- same gradient (max difference $1.8\cdot10^{-7}$, float32) --> a ratio of ≈ **19,000×** at $n=8970$; at $n=10^6$ it grows with $n$

> [!tip] what this note does NOT redo
> **what the product of Jacobians DOES to the gradient's norm** (vanishing, exploding) is in [[Initialization residual paths and normalization]], and the product-rule gradient of factors $W=ab$ is in [[Implicit acceleration by overparameterization]]. here: **how that product gets computed cheaply**, and what it costs.

---

## 1. forward, by hand
tiny expression, small enough to hold in your head:
$$L=\big(\tanh(w\,x+b)-y\big)^2,\qquad w=0.5,\; x=2,\; b=-0.3,\; y=0.5$$
break into nodes, each ONE cheap op (this is the **computational graph**):

| node | op | value |
|---|---|---|
| $m$ | $w\cdot x$ | $0.5\cdot2=1$ |
| $z$ | $m+b$ | $1-0.3=0.7$ |
| $h$ | $\tanh z$ | $0.6044$ |
| $r$ | $h-y$ | $0.1044$ |
| $L$ | $r^2$ | $0.01089$ |

==nine numbers, and we KEEP all of them== (you will see why in 2 minutes; it's the whole memory bill)

## 2. backward, by hand
start at the output: $\partial L/\partial L=1$. every node asks only a LOCAL question: *if my input moves, how much does my output move?* then multiplies by the gradient arriving from above.

| node | local rule | gradient |
|---|---|---|
| $r$ | $d(r^2)/dr=2r=0.2087$ | $1\cdot0.2087=\mathbf{0.2087}$ |
| $h$ | minus passes it through | $\mathbf{0.2087}$ (and $y$ gets $-0.2087$) |
| $z$ | $\tanh'=1-h^2=0.6347$ | $0.2087\cdot0.6347=\mathbf{0.1325}$ |
| $m,\;b$ | plus **copies** | $\mathbf{0.1325}$ each |
| $w$ | product **swaps**: $\times x$ | $0.1325\cdot2=\mathbf{0.2650}$ |
| $x$ | product **swaps**: $\times w$ | $0.1325\cdot0.5=\mathbf{0.0662}$ |

nudge each input by $10^{-6}$ (central differences): $0.26499,\;0.06625,\;0.13249$ --> ✓✓✓

> [!note] the whole algorithm in 4 rules
> - **plus copies** the incoming gradient to both inputs
> - **product swaps**: each factor gets (incoming) × (the *other* factor)
> - **unary** $\phi$: incoming × $\phi'(\text{input})$ --> needs the stored forward value (here $h$, $w$, $x$)
> - **fan-out sums**: a node used in $k$ places receives $k$ gradients --> ADD them
>
> that's backprop. everything else (matmul, conv, attention) is these 4 with bigger objects.

## 3. why it is a chain of Jacobians, and why ORDER is everything
a deep function is a composition $f=f_3\circ f_2\circ f_1$ --> chain rule, **Jacobians** (row $i$ = derivatives of output $i$, as in the vault's convention):
$$J_f=J_3\,J_2\,J_1,\qquad J_k=\frac{\partial\,\text{out}_k}{\partial\,\text{in}_k}$$
matrix product is **associative** --> we may group it any way we like --> **same answer, wildly different cost**.

two ways to evaluate $J_3(J_2J_1)$ vs $(J_3J_2)J_1$:
- ==**forward mode**== multiplies from the INPUT side: carries a **tangent** $\dot x$ along: $J_3(J_2(J_1\dot x))$ = **JVP** (Jacobian–vector product). one sweep = one input direction = **one COLUMN** of $J$
- ==**reverse mode**== multiplies from the OUTPUT side: carries a **cotangent** $\bar y$ back: $((\bar y^{\top}J_3)J_2)J_1$ = **VJP** (vector–Jacobian product). one sweep = one output direction = **one ROW** of $J$

for a scalar loss $J_f$ is ONE row --> reverse mode needs ONE sweep. forward mode needs $n$ (one per column).

concrete: three layers each 1000 wide, ending in a scalar. $J_1,J_2$: $1000\times1000$, $J_3$: $1\times1000$.

| grouping | first product | second | total mult-adds |
|---|---|---|---|
| forward-style $J_3(J_2J_1)$ | $1000^3=10^9$ (a full matrix!) | $10^6$ | $1.001\cdot10^9$ |
| reverse-style $(J_3J_2)J_1$ | $1\cdot1000\cdot1000=10^6$ (stays a row) | $10^6$ | $2\cdot10^6$ |

==500× cheaper, and the gap grows linearly with the width.== no cleverness: just "a row times a matrix is a row".
	↳ the dual story: many outputs, few inputs ($f:\mathbb R^2\to\mathbb R^{1000}$) --> forward mode wins. neural-net training is $n\gg1$, output $=1$ --> reverse.

## 4. the cost, honestly (and "≈3×" is not a vibe)
MLP $784\to256\to256\to10$, batch 1, **269,322 parameters**, counting multiply-adds as 2 flops:

| layer | forward $Wx$ | backward $\delta x^\top$ (dW) | backward $W^\top\delta$ (dx) |
|---|---|---|---|
| 784→256 | 401,408 | 401,408 | — (first layer: nobody needs $\partial L/\partial\text{input}$) |
| 256→256 | 131,072 | 131,072 | 131,072 |
| 256→10 | 5,120 | 5,120 | 5,120 |
| total | **537,600** | 673,792 (both columns) | |

$$\text{forward + backward}=537{,}600+673{,}792=1{,}211{,}392\;\approx\;\mathbf{2.25\times}\text{ forward}$$
--> in general each layer's backward = 2 matmuls (dW and dx), each as big as the forward one --> **≈ 3×** (2.25 here because layer 1 skips dx). add elementwise ops and memory traffic and it lands in ==2–4×==. **independent of $n$**.

forward mode for the same gradient: $269{,}322$ JVPs, each ≈ 2 forwards --> $\approx 5.4\cdot10^5$ forwards vs 2.25 = **≈ $2.4\cdot10^5$× more**. at $n=10^6$: $10^6\cdot2/3\approx 6.7\cdot10^5$×.

and wall clock (torch CPU, batch 256, 4 hidden tanh layers of width 1024, noisy): forward 11.7 ms, forward+backward 21.3 ms = **1.8×**. (smaller widths are dominated by python overhead; the flop count is the law, the stopwatch is the sanity check.)

## 5. the matmul backward rules, from SHAPES alone
$z=Wx$, $W\in\mathbb R^{2\times3}$, $x\in\mathbb R^3$, $z\in\mathbb R^2$, incoming $\delta=\partial L/\partial z\in\mathbb R^2$ (a column, gradients are columns)
	$\partial L/\partial W$ must be **2×3**: from a $2\times1$ and a $3$-vector only one product fits --> $\delta\,x^\top$ = outer product
	$\partial L/\partial x$ must have **3** entries: from $W$ ($2\times3$) and $\delta$ ($2$) only $W^\top\delta$ fits
$$\boxed{\;\partial L/\partial W=\delta\,x^{\top},\qquad \partial L/\partial x=W^{\top}\delta\;}$$
(proof, not just shapes: $dL=\delta^\top dz$, $dz=dW\,x+W\,dx$ --> $\delta^\top dW\,x=\mathrm{tr}(x\delta^\top dW)$ gives $(\delta x^\top)$; $\delta^\top W\,dx$ gives $W^\top\delta$.)

numbers: $\delta=(0.4,-0.2)$, $x=(1,0.5,-2)$:
$$\delta x^\top=\begin{bmatrix}0.4&0.2&-0.8\\-0.2&-0.1&0.4\end{bmatrix},\qquad W^\top\delta=(0.4,\;1.0,\;-0.6)\quad\text{for }W=\begin{bmatrix}1&2&0\\0&-1&3\end{bmatrix}$$
the transpose is the forward map **run backwards** --> that is what "back"propagation literally is.
batched ($X\in\mathbb R^{B\times d}$): $\partial L/\partial W=\Delta^\top X$, **sum over the batch** --> same sum-over-broadcast duality as in [[NumPy broadcasting]] / [[Tensors]]: *a broadcast forward = a sum backward*.

### softmax + cross-entropy collapses
logits $(2,\,0.5,\,-1)$, true class 2: $p=\mathrm{softmax}=(0.786,\,0.175,\,0.039)$, $L=-\ln p_2=1.741$
$$\boxed{\partial L/\partial\text{logits}=p-y=(0.786,\;-0.825,\;0.039)}$$
finite differences give the same three numbers to 6 digits. (softmax Jacobian $\mathrm{diag}(p)-pp^\top$ times $-1/p_2$ on the log: the ugly stuff CANCELS.)
	↳ read it: push the true logit up by $0.825$ (not-yet-explained mass), push the wrong ones down by their probability. gradient = **what the model believed minus what was true**. bounded in $[-1,1]$ --> no exploding from the loss itself.

## 6. memory: why reverse mode is expensive in the OTHER currency
section 2 used $h$, $w$, $x$ while going backward --> the forward values must be **alive** when the backward sweep arrives
	forward mode needs none of this (it carries the tangent with it and forgets) --> **O(1)** extra memory
	reverse mode stores all activations --> **O(L · batch · width)** --> this, not flops, is what OOMs your GPU

**checkpointing**: keep only $\sqrt L$ checkpoints; during backward, recompute each segment of $\sqrt L$ layers from its checkpoint, just in time
$$\text{memory}\;\approx\;\sqrt L+\sqrt L=2\sqrt L\quad(\text{vs }L),\qquad\text{cost}\;3\to4\text{ forwards}$$

| depth $L$ | store all | checkpointed $2\sqrt L$ | extra compute |
|---|---|---|---|
| 16 | 16 | 8 | +1 forward (3 → 4, +33%) |
| 100 | 100 | 20 | +1 forward (+33%) |
| 1000 | 1000 | 63 | +1 forward (+33%) |

==a third more compute for a square-root of the memory.== (torch: `torch.utils.checkpoint`; JAX: `jax.checkpoint`/`remat`.)

## 7. 25 lines: a micrograd-style engine (it IS backprop)
```python
import math
class Value:
    def __init__(s, d, ch=()): s.d, s.g, s._ch, s._bw = d, 0.0, ch, lambda: None
    def __add__(s, o):
        o = o if isinstance(o, Value) else Value(o); out = Value(s.d + o.d, (s, o))
        def bw(): s.g += out.g; o.g += out.g                  # += : a node used twice SUMS its paths
        out._bw = bw; return out
    def __mul__(s, o):
        o = o if isinstance(o, Value) else Value(o); out = Value(s.d * o.d, (s, o))
        def bw(): s.g += o.d * out.g; o.g += s.d * out.g      # a product swaps
        out._bw = bw; return out
    def __neg__(s): return s * -1
    def __sub__(s, o): return s + (-o if isinstance(o, Value) else Value(-o))
    def tanh(s):
        t = math.tanh(s.d); out = Value(t, (s,))
        def bw(): s.g += (1 - t * t) * out.g
        out._bw = bw; return out
    def backward(s):
        order, seen = [], set()
        def topo(v):
            if v not in seen: seen.add(v); [topo(c) for c in v._ch]; order.append(v)
        topo(s); s.g = 1.0
        for v in reversed(order): v._bw()                     # outputs first, inputs last

W, X, B = Value(0.5), Value(2.0), Value(-0.3)
r = (W * X + B).tanh() - 0.5; L = r * r; L.backward()
print(L.d, W.g, X.g, B.g)    # 0.010893  0.264985  0.066246  0.132493
```
checked against central differences ($10^{-6}$): $0.264985,\;0.066246,\;0.132493$ --> identical to 6 digits, and identical to the hand table in section 2.
the **topological sort** is what makes "outputs first" legal: a node's `_bw` runs only after every node that USES it has already pushed its gradient in.

## 8. break it
**(a) fan-out, `=` instead of `+=`.** let $z=wx+b=0.7$ feed TWO places: $f=z\cdot\tanh z$
- path through tanh: $z\,(1-\tanh^2z)\cdot x=0.8886$
- direct path: $\tanh z\cdot x=1.2088$
- ==true $\partial f/\partial w=2.0974$== (finite differences: 2.0974; the engine above: 2.0974)
- change the `+=` in `tanh`'s `bw` to `=`: its write ERASES the direct path's contribution already sitting in `z.g` --> **0.8886**, wrong by 1.2088 (−58%), and training still runs, just worse. no crash, no NaN. (the same reason you call `optimizer.zero_grad()`: torch *accumulates* into `.grad`, so forgetting it makes every step add the previous batches' gradients.)

**(b) the wrong mode.** forward mode on a $10^6$-parameter scalar loss = $10^6$ passes. at 1 ms per forward and ≈ 2 forwards per JVP: ≈ 2000 s ≈ **33 min per gradient** vs ≈ 3 ms. you do 100,000 steps.
**(c) the Hessian.** $H\in\mathbb R^{n\times n}$ for $n=269{,}322$ is $7.3\cdot10^{10}$ entries = **290 GB** in float32 --> never form it.

## 9. where it shows up in ML
- `loss.backward()` = reverse mode on the tape; `.grad` = the accumulator from break-it (a)
- **JVP / VJP as functions**: `torch.func.vjp(f, x)` returns `(f(x), vjp_fn)` and `vjp_fn(v)` $=v^\top J$; `torch.func.jvp(f, (x,), (t,))` $=J t$. JAX: `jax.vjp`, `jax.jvp`, `jax.grad`. one VJP = one backward, one JVP = one forward-mode sweep
- **Hessian-vector products**: $Hv=\frac{d}{d\epsilon}\nabla L(\theta+\epsilon v)$ = a JVP of the gradient = **forward-over-reverse**: `jvp(grad(L), (θ,), (v,))`. cost ≈ 2–3 gradients, no $H$. checked on the toy net: matches a central difference of gradients to $1.7\cdot10^{-3}$ at scale 14.7 (float32 noise, relative $10^{-4}$). used in Newton–CG, power iteration for the top eigenvalue (sharpness), influence functions
- **forward mode is not useless**: few inputs, many outputs (a Jacobian of a physics sim), or Hessian-vector products, or the "forward gradient" trick (a random tangent $t$: $(\nabla L\cdot t)\,t$ is an unbiased gradient estimate, no backward memory)
- the numerics of vanishing/exploding: it is this chain, $g_l=J_l^\top g_{l+1}$, whose norm the init note studies. tensors: backward of a broadcast is a sum ([[Tensors]]). debugging: always check a new op's backward against finite differences ([[Training loops and numerical debugging]])

## check yourself
> [!question]- $f:\mathbb R^{3}\to\mathbb R^{500}$ vs $g:\mathbb R^{500}\to\mathbb R^{3}$: which mode for each full Jacobian?
> $f$: 3 inputs --> **forward mode**, 3 JVPs (3 columns). $g$: 3 outputs --> **reverse mode**, 3 VJPs (3 rows). cost ∝ min(inputs, outputs) sweeps.

> [!question]- why does softmax+CE give $p-y$, in one line?
> $\partial(-\ln p_c)/\partial\ell_j=-\frac1{p_c}p_c(\delta_{cj}-p_j)=p_j-\delta_{cj}$: the $1/p_c$ from the log kills the $p_c$ that the softmax Jacobian carries.

> [!question]- $W\in\mathbb R^{4\times5}$, batch $B=8$, $Z=XW^\top$, $\Delta=\partial L/\partial Z\in\mathbb R^{8\times4}$. what's $\partial L/\partial W$ and its shape?
> $\Delta^\top X$: $(4\times8)(8\times5)=4\times5$ ✓. the batch is summed inside the matmul.

> [!question]- activations cost 40 GB at depth 100. checkpoint at $\sqrt L$: memory? extra compute?
> $2\sqrt{100}=20$ blocks instead of 100 --> **8 GB**, at +1 forward (3 → 4 forwards, +33% time).

> [!question]- $f(x)=x\cdot x$ at $x=3$: what's $\partial f/\partial x$ and what does the engine give if `__mul__` used `=` ?
> true: $2x=6$ (two uses of $x$, each contributes 3). with `=`: the second write overwrites the first --> **3**.

> [!quote] the whole note in 1 line
> a gradient is a product of Jacobians; multiply from the scalar end and it's always a row, so ALL $n$ partials cost about 3 forwards, paid for in memory.

next promised: backprop **through tensors** ([[Tensors]]): gradient shape = tensor shape, broadcast ↔ sum. and the Hessian-vector power iteration for sharpness in [[Training loops and numerical debugging]].
