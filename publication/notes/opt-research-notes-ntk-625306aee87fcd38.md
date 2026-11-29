---
authors: Arthur Jacot, Franck Gabriel, Clément Hongler
tags: [paper, lens/geometry, lens/representation]
---

# NEURAL TANGENT KERNEL: CONVERGENCE AND GENERALIZATION IN NEURAL NETWORKS

---
PRE::
	1. Why am I reading this?
	2. What do I expect it to claim?
	3. Which trench/lens question does it attack?

PRE::

1 Why am I reading this? to hopefully reach a new notation or insights on the generalization definition and it's mechanistics

2 What do I expect it to claim? claim insights about generalization and specially the process of getting there in a representation space, detailed, and math heavy

3 Which trench/lens question does it attack?
`lens/representation`  `lens/geometry`

---

~ *While it has long been known that ANNs can approximate any function with sufficiently many hidden neurons*
~ *it is not known what the optimization of ANNs converges to*
	~ *Indeed the loss surface of neural networks optimization problems is highly non-convex: it has a high number of saddle points which may slow down the convergence*

~ A particularly mysterious feature of ANNs is their good generalization properties in spite of their usual over-parametrization
C:: to the idea that we generalize when we have the option to memorize [[Datasets, Models and Phenomena#Grokking|Grokking]] [[EXPLAIN GROKKING CIRCUIT EFFICIENCY]]

~ seems paradoxical that a reasonably large neural network can fit
random labels, while still obtaining good test accuracy when trained on real data
	C:: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]

In the infinite-width limit, ANNs have a Gaussian distribution described by a kernel These kernels are used in Bayesian inference or Support Vector Machines, yielding results comparable to ANNs trained with gradient descent. We will see that in the same limit, the behavior of
ANNs during training is described by a related kernel, which we call the neural tangent network (NTK).

___

> [!note] Infinite-width NN → GP → Kernel
> At random initialization, the NN is a random function:
>
> $$
> f_\theta(x).
> $$
>
> For one input:
>
> $$
> f(x)\sim \text{Gaussian}.
> $$
>
> For $N$ inputs:
>
> $$
> [f(x_1),\dots,f(x_N)]
> $$
>
> becomes one **joint multivariate Gaussian** as width $\to\infty$.
>
> A Gaussian process is characterized by
>
> $$
> m(x)=\mathbb E[f(x)],
> \qquad
> K(x,x')=\operatorname{Cov}(f(x),f(x')).
> $$
>
> For points $x_1,\dots,x_N$:
>
> $$
> \Sigma_{ij}=K(x_i,x_j).
> $$
>
> So:
>
> $$
> \text{wide random NN at init}
> \rightarrow
> \text{Gaussian Process}
> \rightarrow
> \text{covariance kernel }K(x,x').
> $$
>
> <span style="color:cyan"><b>Kernel connection:</b></span>  
> The NN-induced kernel can be used in classical kernel methods such as GP inference or SVMs.
>
> <span style="color:orange"><b>Mental model:</b></span>
>
> $$
> \text{before training: GP / covariance kernel}
> $$
>
> $$
> \text{during training: NTK}
> $$

___

~ In the limit as the widths of the hidden layers tend to infinity, the network function at initialization, fθ converges to a Gaussian distribution
~ we investigate fully connected networks in this infinite-width limit, and describe the dynamics of the network function fθ during training
	 infinite-width limit:
	 They are studying what happens as hidden-layer widths grow:
$$
n_1,n_2,\dots,n_{L-1}\to\infty.
$$
	So your mental experiment
$$
32, 64, 256, 1024,…
$$

we consider fully-connected ANNs with layers numbered from 0 (input) to L (output), each containing n0, ... , nL neurons, and with a Lipschitz, twice differentiable nonlinearity function $\sigma:\mathbb R\to\mathbb R$, with bounded second derivative
> [!note] Activation assumptions in NTK theorem
> They assume $\sigma:\mathbb R\to\mathbb R$ is:
>
> - Lipschitz:
>
> $$
> \lvert\sigma(x)-\sigma(y)\rvert\le L\lvert x-y\rvert
> $$
>
> - twice differentiable
>
> - with bounded curvature:
>
> $$
> \lvert\sigma''(x)\rvert\le C
> $$
>
> <span style="color:cyan"><b>Good example — $\tanh(x)$:</b></span>
>
> $$
> \sigma(x)=\tanh(x)
> $$
>
> First derivative:
>
> $$
> \sigma'(x)=\operatorname{sech}^2(x)
> $$
>
> and
>
> $$
> 0\le \sigma'(x)\le1.
> $$
>
> Therefore $\tanh$ is Lipschitz with $L=1$.
>
> Second derivative:
>
> $$
> \sigma''(x)
> =
> -2\tanh(x)\operatorname{sech}^2(x).
> $$
>
> Since
>
> $$
> \lvert\tanh(x)\rvert\le1,
> \qquad
> 0\le\operatorname{sech}^2(x)\le1,
> $$
>
> we get
>
> $$
> \lvert\sigma''(x)\rvert\le2.
> $$
>
> So $\tanh$ satisfies all three assumptions.
>
> <span style="color:orange"><b>Counterexample 1 — non-smooth:</b></span> ReLU
>
> $$
> \operatorname{ReLU}(x)=\max(0,x)
> $$
>
> Lipschitz, but not differentiable at $x=0$.
>
> <span style="color:orange"><b>Counterexample 2 — exploding curvature:</b></span>
>
> $$
> \sigma(x)=x^3
> $$
>
> with
>
> $$
> \sigma''(x)=6x,
> $$
>
> so
>
> $$
> \lvert\sigma''(x)\rvert\to\infty
> \qquad\text{as }\lvert x\rvert\to\infty.
> $$
>
> **Takeaway:** the theorem wants an activation whose slope and curvature remain controlled enough for the NTK dynamics proof.

realization function $F^{(L)}:\mathbb R^P\to\mathcal F$, mapping parameters $\theta$ to
functions $f_θ$ in a space $F$

For the network
	$16 \to 100 \to 100 \to 10$
the parameter vector $\theta$ is simply **all weights and biases in the entire network**:
	$\theta= \left( W^{(0)},b^{(0)}, W^{(1)},b^{(1)}, W^{(2)},b^{(2)} \right)$
So not
	$F(\text{NN})=(a+b)\bmod p$
but rather
	$F^{(L)}(\theta)=f_\theta$
and ideally
	$f_\theta(a,b)=\operatorname{onehot}((a+b)\bmod p)$

### The parameter count
They write $P=\sum_{\ell=0}^{L-1}(n_\ell+1)n_{\ell+1}$

For layer $\ell\to \ell+1$:
	weights:$W^{(\ell)}\in\mathbb R^{n_\ell\times n_{\ell+1}}$

so there are $n_\ell n_{\ell+1}$ weights & Bias: $b^{(\ell)}\in\mathbb R^{n_{\ell+1}}$
so there are $n_{\ell+1}$ biases.

Total for that layer:
$$
n_\ell n_{\ell+1}+n_{\ell+1} = (n_\ell+1)n_{\ell+1}.
$$
Then sum over all connections:
$$
\sum_{\ell=0}^{L-1}.
$$
And yes, the **last layer is included**. The index $\ell=L-1$ corresponds to the connection
$n_{L-1}\to n_L$

So the summation stops at $L-1$ because $W^{(L-1)}$ maps into the output layer . $16\to100\to100\to10$ example

Here
$$
n_0=16,\quad n_1=100,\quad n_2=100,\quad n_3=10.
$$
So $L=3$.

Parameter count:
$$
P=(16+1)100+(100+1)100+(100+1)10.
$$
That is
$$
1700+10100+1010=12810.
$$
So parameter space is
$$
\mathbb R^{12810}.
$$

~  In our setup, the parameters are initialized as iid Gaussians $N (0, 1)$

> [!note] Function space + empirical input distribution
> The function space is
>
> $$
> \mathcal F=\{f:\mathbb R^{n_0}\to\mathbb R^{n_L}\}.
> $$
>
> The paper takes the input distribution to be the **empirical distribution of the finite dataset**:
>
> $$
> p_{\mathrm{in}}
> =
> \frac1N\sum_{i=1}^N \delta_{x_i}.
> $$
>
> Here $\delta_{x_i}$ just means: **put probability mass at the training point $x_i$**.
>
> So if the dataset is $x_1,\dots,x_N$:
>
> $$
> P(x=x_i)=\frac1N.
> $$
>
> Therefore sampling
>
> $$
> x\sim p_{\mathrm{in}}
> $$
>
> simply means: **pick one training example uniformly at random**.
>
> Hence, for any function $h$,
>
> $$
> \mathbb E_{x\sim p_{\mathrm{in}}}[h(x)]
> =
> \frac1N\sum_{i=1}^N h(x_i),
> $$
>
> i.e. expectation = **average over the dataset**.
>
> For two functions $f,g\in\mathcal F$:
>
> $$
> \langle f,g\rangle_{p_{\mathrm{in}}}
> =
> \mathbb E_{x\sim p_{\mathrm{in}}}
> [f(x)^Tg(x)]
> =
> \frac1N\sum_{i=1}^N f(x_i)^Tg(x_i).
> $$
>
> So their function-space inner product is just:
>
> $$
> \text{average output dot-product over training examples}.
> $$
>
> The induced seminorm is
>
> $$
> \|f\|_{p_{\mathrm{in}}}^2
> =
> \frac1N\sum_{i=1}^N \|f(x_i)\|_2^2.
> $$
>
> It is a **seminorm** because two functions can differ outside the dataset but still have distance $0$ under this measure.

### Network forward-pass notation

Input layer:

$$
\alpha^{(0)}(x;\theta)=x.
$$

For each layer:

$$
\tilde{\alpha}^{(\ell+1)}
=
\frac{1}{\sqrt{n_\ell}}
W^{(\ell)}\alpha^{(\ell)}
+
\beta b^{(\ell)}
$$

where $\tilde{\alpha}$ is the **preactivation**.

Then apply the activation function:

$$
\alpha^{(\ell+1)}
=
\sigma\left(\tilde{\alpha}^{(\ell+1)}\right).
$$

The final network output is the last **preactivation**:

$$
f_\theta(x)=\tilde{\alpha}^{(L)}(x;\theta).
$$

So the flow is:

$$
\alpha^{(\ell)}
\rightarrow
W^{(\ell)}
\rightarrow
\tilde{\alpha}^{(\ell+1)}
\rightarrow
\sigma
\rightarrow
\alpha^{(\ell+1)}.
$$

The factor

$$
\frac{1}{\sqrt{n_\ell}}
$$

keeps activations well-scaled as width grows, while $\beta$ controls the strength of the bias term.

~ Our definition of the realization function F (L) slightly differs from the classical one. Usually, the factors $\frac{1}{\sqrt{n_\ell}}$  and the parameter $β$ are absent and the parameters are initialized usin

That sentence is really about this distinction:
		expressivity unchanged != optimization dynamics unchanged

{The factors 1√n are key to obtaining a consistent asymptotic behavior of neural networks as the
widths of the hidden layers n1, ..., nL−1 grow to infinity. However a side-effect of these factors is
that they reduce greatly the influence of the connection weights during training when n` is large: the
factor β is introduced to balance the influence of the bias and connection weights. In our numerical
experiments, we take β = 0.1 and use a learning rate of 1.0, which is larger than usual, see Section 6.
This gives a behaviour similar to that of a classical network of width 100 with a learning rate of 0.01}

> [!note] NTK parameterization + scaling
> Classical parameterization often uses
>
> $$
> W_{ij}^{(\ell)}\sim \mathcal N\left(0,\frac1{n_\ell}\right),
> \qquad
> b_j^{(\ell)}\sim\mathcal N(0,1).
> $$
>
> This paper instead uses
>
> $$
> \tilde\alpha^{(\ell+1)}
> =
> \frac1{\sqrt{n_\ell}}
> W^{(\ell)}\alpha^{(\ell)}
> +
> \beta b^{(\ell)}
> $$
>
> with
>
> $$
> W_{ij}^{(\ell)}\sim\mathcal N(0,1).
> $$
>
> The two parameterizations represent the same function class, because the scale can be absorbed into the parameters.
>
> But their derivatives differ:
>
> $$
> \frac{\partial F}{\partial W_{ij}^{(\ell)}}
> \propto
> \frac1{\sqrt{n_\ell}},
> \qquad
> \frac{\partial F}{\partial b_j^{(\ell)}}
> \propto
> \beta.
> $$
>
> So:
>
> $$
> \text{same expressivity}
> \neq
> \text{same optimization dynamics}.
> $$
>
> The factor
>
> $$
> \frac1{\sqrt{n_\ell}}
> $$
>
> prevents width-induced variance growth:
>
> $$
> \operatorname{Var}\left(
> \sum_{i=1}^{n_\ell}W_i a_i
> \right)\sim n_\ell
> $$
>
> but
>
> $$
> \operatorname{Var}\left(
> \frac1{\sqrt{n_\ell}}
> \sum_{i=1}^{n_\ell}W_i a_i
> \right)\sim O(1).
> $$
>
> So each layer normalizes its own width effect.
>
> It is **not mainly** about getting $(1/\sqrt n)^L$ across depth; it is layer-by-layer variance control.

### Kernel gradient
$$
K:\mathbb R^{n_0}\times\mathbb R^{n_0}\to\mathbb R^{n_L\times n_L}
$$
the kernel takes **two inputs** $x'\in\mathbb R^{n_0}$ and returns an $n_L\times n_L$ matrix.
If your network is $16\to100\to100\to10$ then $n_0=16,n_L=10$
So:
$$
K(x,x')\in\mathbb R^{10\times10}.
$$
That means for every pair of inputs $x,x'$ the kernel gives you a $10×10$ matrix

For example $K_{3,7}(x,x')$ is the interaction between output coordinate 3 at x and output coordinate 7 at x'.

$K(x,x')=K(x',x)^T$ cause by nature we have  $K_{ab}(x,x')=K_{ba}(x',x)$
### Bilinear kernel form

A multi-output kernel is

$$
K:\mathbb R^{n_0}\times\mathbb R^{n_0}
\to
\mathbb R^{n_L\times n_L}.
$$

For two inputs $x,x'$, it returns a matrix

$$
K(x,x')
$$

whose entry

$$
K_{ab}(x,x')
$$

describes how output coordinate $a$ at $x$ couples to output coordinate $b$ at $x'$.

The symmetry condition is

$$
K(x,x')=K(x',x)^T,
$$

equivalently

$$
K_{ab}(x,x')=K_{ba}(x',x).
$$

Now take two whole functions

$$
f,g\in\mathcal F,
\qquad
f,g:\mathbb R^{n_0}\to\mathbb R^{n_L}.
$$

For one pair $x,x'$,

$$
f(x)^T K(x,x')g(x')
$$

is the function-space analogue of the linear algebra bilinear form

$$
u^TAv.
$$

Here $K$ mixes/transforms the coordinates of $g(x')$, then the result is compared with $f(x)$.

For a 2-output case,

$$
f(x)=
\begin{bmatrix}
f_1\\
f_2
\end{bmatrix},
\qquad
g(x')=
\begin{bmatrix}
g_1\\
g_2
\end{bmatrix},
$$

$$
K(x,x')
=
\begin{bmatrix}
K_{11}&K_{12}\\
K_{21}&K_{22}
\end{bmatrix}.
$$

Then

$$
f(x)^TK(x,x')g(x')
$$

expands to

$$
f_1K_{11}g_1
+
f_1K_{12}g_2
+
f_2K_{21}g_1
+
f_2K_{22}g_2.
$$

So in general,

$$
f(x)^TK(x,x')g(x')
=
\sum_{a=1}^{n_L}
\sum_{b=1}^{n_L}
f_a(x)
K_{ab}(x,x')
g_b(x').
$$

This gives one scalar for one input pair.

The paper then averages over independent

$$
x,x'\sim p_{\mathrm{in}}
$$

to define

$$
\langle f,g\rangle_K
=
\mathbb E_{x,x'\sim p_{\mathrm{in}}}
\left[
f(x)^TK(x,x')g(x')
\right].
$$

Since $p_{\mathrm{in}}$ is the empirical distribution over $N$ training points,

$$
\langle f,g\rangle_K
=
\frac1{N^2}
\sum_{i=1}^N
\sum_{j=1}^N
f(x_i)^T
K(x_i,x_j)
g(x_j).
$$

Fully expanded:

$$
\langle f,g\rangle_K
=
\frac1{N^2}
\sum_{i=1}^N
\sum_{j=1}^N
\sum_{a=1}^{n_L}
\sum_{b=1}^{n_L}
f_a(x_i)
K_{ab}(x_i,x_j)
g_b(x_j).
$$

where

$$
i,j
$$

sum over datapoint pairs, while

$$
a,b
$$

sum over output-coordinate pairs.

**Mental model:**

$$
K(x,x')
=
\text{local interaction rule for one input pair}
$$

$$
\langle f,g\rangle_K
=
\text{one global scalar measuring the kernel-weighted interaction of the whole functions}.
$$

### Positive definiteness: matrix → function space

1. In matrix language, for a symmetric matrix $A$:

$$
v\neq0
\Rightarrow
v^TAv>0
$$

means $A$ is **positive definite**.

For **positive semidefinite**:

$$
v^TAv\ge0.
$$

2. In function-space language:

$$
v
\longrightarrow
f
$$

and

$$
v\neq0
\longrightarrow
\|f\|_{p_{\mathrm{in}}}>0
$$

meaning $f$ is nonzero on the dataset.

The analogue of

$$
v^TAv
$$

is

$$
\langle f,f\rangle_K
=
\|f\|_K^2.
$$

So positive definiteness becomes

$$
\|f\|_{p_{\mathrm{in}}}>0
\Rightarrow
\|f\|_K>0.
$$

---

We denote by $\mathcal F^*$ the dual of $\mathcal F$ with respect to $p_{\mathrm{in}}$, i.e. the set of linear forms $\mu:\mathcal F\to\mathbb R$ of the form $\mu=\langle d,\cdot\rangle_{p_{\mathrm{in}}}$ for some $d\in\mathcal F$.
$$
\mu(f)=\langle d,f\rangle_{p_{\mathrm{in}}}
$$
Two elements of F define the same linear form if and only if they
are equal on the data.
Different functions can represent the same $\mu$:

$$
d_1\neq d_2
$$

globally, but if

$$
d_1(x_i)=d_2(x_i)
$$

for every training point $x_i$, then they define the same linear functional.

So $\mu$ only cares about $d$ **on the dataset**, not outside it.

$d_1(x_i)=d_2(x_i)$ $\forall$ training points $x_i$ but somewhere off-dataset $d_1(z)\neq d_2(z)$

---

### NTK setup — my reconstruction

1. We have layers

$$
0,\dots,L
$$

2. Each layer contains

$$
n_0,n_1,\dots,n_L
$$

neurons.

3. $\sigma$ is the activation function.

4. We have a realization function

$$
F^{(L)}:\mathbb R^P\to\mathcal F
$$

that maps the whole parameter setting

$$
\theta
=
(W^{(0)},b^{(0)},\dots,W^{(L-1)},b^{(L-1)})
$$

to the function represented by the NN:

$$
F^{(L)}(\theta)=f_\theta.
$$

For modular addition, ideally $f_\theta$ represents the mapping

$$
(a,b)\mapsto (a+b)\bmod p
$$

(up to the output/logit representation).

5. The dimension of parameter space is

$$
P=
\sum_{\ell=0}^{L-1}
(n_\ell+1)n_{\ell+1}.
$$

For

$$
16\to100\to100\to10,
$$

$$
P=(16+1)100+(100+1)100+(100+1)10.
$$

The $+1$ accounts for biases; the multiplication counts the weights between two layers.

6. Parameters are initialized i.i.d. Gaussian:

$$
W_{ij}^{(\ell)},b_j^{(\ell)}
\sim\mathcal N(0,1).
$$

7. Function space:

$$
\mathcal F
=
\{f:\mathbb R^{n_0}\to\mathbb R^{n_L}\}.
$$

8. $p_{\mathrm{in}}$ is the empirical distribution over the dataset.

9. The function-space bilinear form is

$$
\langle f,g\rangle_{p_{\mathrm{in}}}
=
\mathbb E_{x\sim p_{\mathrm{in}}}
[f(x)^Tg(x)].
$$

So: for every datapoint, take the dot product of the two function outputs, then average over the dataset.

10. The Dirac notation

$$
p_{\mathrm{in}}
=
\frac1N\sum_{i=1}^N\delta_{x_i}
$$

is just fancy notation for:

$$
P(x=x_i)=\frac1N.
$$

So expectation means averaging over the datapoints.

11. Their layer notation is

$$
\alpha^{(0)}(x;\theta)=x
$$

$$
\tilde\alpha^{(\ell+1)}
=
\frac1{\sqrt{n_\ell}}
W^{(\ell)}\alpha^{(\ell)}
+
\beta b^{(\ell)}
$$

$$
\alpha^{(\ell)}
=
\sigma(\tilde\alpha^{(\ell)}).
$$

The factor

$$
\frac1{\sqrt{n_\ell}}
$$

controls width-induced scaling as $n_\ell\to\infty$.

$\beta$ mainly controls/balances the influence of biases relative to connection weights during training.

12. Their parameterization and the classical one can represent the same function class:

$$
F^{(L)}(\mathbb R^P)
$$

is unchanged.

But derivatives are rescaled:

$$
\frac{\partial F^{(L)}}{\partial W_{ij}^{(\ell)}}
\propto
\frac1{\sqrt{n_\ell}},
\qquad
\frac{\partial F^{(L)}}{\partial b_j^{(\ell)}}
\propto
\beta.
$$

So:

$$
\text{same representability}
\neq
\text{same optimization dynamics}.
$$

13. The cost functional

$$
C:\mathcal F\to\mathbb R
$$

takes a represented function and outputs one scalar cost.

14. The composite cost

$$
C\circ F^{(L)}:\mathbb R^P\to\mathbb R
$$

is the usual loss as a function of parameters:

$$
\theta
\to
f_\theta
\to
C(f_\theta).
$$

15. A multi-dimensional kernel is

$$
K:
\mathbb R^{n_0}\times\mathbb R^{n_0}
\to
\mathbb R^{n_L\times n_L}.
$$

For example,

$$
K_{3,7}(x,x')
$$

describes the interaction between output coordinate $3$ at $x$ and output coordinate $7$ at $x'$.

Symmetry:

$$
K(x,x')=K(x',x)^T.
$$

16. The kernel defines another bilinear form:

$$
\langle f,g\rangle_K
=
\mathbb E_{x,x'\sim p_{\mathrm{in}}}
[
f(x)^T K(x,x')g(x')
].
$$

This is analogous to

$$
v^TAv
$$

in LA: $K$ mixes/transforms the coordinates of $g(x')$, then we compare with $f(x)$, and finally average over datapoint pairs.

17. Positive definiteness:

$$
\|f\|_{p_{\mathrm{in}}}>0
\Rightarrow
\|f\|_K>0.
$$

This is the function-space analogue of

$$
v\neq0
\Rightarrow
v^TAv>0.
$$

18. $\mathcal F^*$ is **not** just $\mathcal F$ limited to $p_{\mathrm{in}}$.

It is the dual space:

$$
\mathcal F^*
=
\{\text{linear maps }\mu:\mathcal F\to\mathbb R\}.
$$

19. A dual element can be represented as

$$
\mu(h)
=
\langle d,h\rangle_{p_{\mathrm{in}}}
$$

for some $d\in\mathcal F$.

This uses the simple $p_{\mathrm{in}}$ bilinear form, **not** $\langle\cdot,\cdot\rangle_K$.

20. Different functions can represent the same $\mu$.

We can have

$$
d_1\neq d_2
$$

globally, but if

$$
d_1(x_i)=d_2(x_i)
$$

for every datapoint, then they define the same linear functional.

21. Fix $x$ and output coordinate $i$.

Then

$$
K_{i,\cdot}(x,\cdot)
$$

is itself a function:

$$
x'
\mapsto
K_{i,\cdot}(x,x').
$$

Therefore

$$
K_{i,\cdot}(x,\cdot)\in\mathcal F.
$$

22. Since

$$
\mu:\mathcal F\to\mathbb R,
$$

we can feed that kernel-generated function into $\mu$:

$$
\mu\left(K_{i,\cdot}(x,\cdot)\right).
$$

This gives one scalar, which they define as

$$
f_{\mu,i}(x).
$$

So

$$
f_{\mu,i}(x)
=
\mu\left(K_{i,\cdot}(x,\cdot)\right)
=
\left\langle
d,
K_{i,\cdot}(x,\cdot)
\right\rangle_{p_{\mathrm{in}}}.
$$

23. $\Phi_K$ is just the map

$$
\Phi_K:\mathcal F^*\to\mathcal F
$$

that takes the linear functional $\mu$ and returns the ordinary function

$$
f_\mu=\Phi_K(\mu).
$$

So:

$$
\mu
\overset{\Phi_K}{\longrightarrow}
f_\mu.
$$
24. For $\mu$, we still use the simple $p_{\mathrm{in}}$ bilinear form:

$$
\mu(h)
=
\langle d,h\rangle_{p_{\mathrm{in}}}.
$$

Now choose

$$
h
=
K_{i,\cdot}(x,\cdot).
$$

So

$$
\mu\left(K_{i,\cdot}(x,\cdot)\right)
=
\left\langle
d,
K_{i,\cdot}(x,\cdot)
\right\rangle_{p_{\mathrm{in}}}.
$$

Meaning:

$$
\text{first use }K\text{ to build a function}
\rightarrow
\text{then feed that function into the simple }p_{\mathrm{in}}\text{ bilinear form}.
$$

This is **not** the same as

$$
\langle d,g\rangle_K.
$$

The $K$ is only inside the second function being passed to $\mu$.

For finite data:

$$
f_{\mu,i}(x)
=
\frac1N
\sum_{j=1}^N
d(x_j)^T
K_{i,\cdot}(x,x_j).
$$

So the clean mental model is:

$$
K
\rightarrow
\text{build a function}
\rightarrow
\mu
\rightarrow
\text{scalar output}.
$$

---

## Kernel Gradient — 4 Parts

### 1. Functional derivative as a dual element

The cost is

$$
C:\mathcal F\to\mathbb R.
$$

At the current function $f_0$, perturb it by

$$
f_0\to f_0+\epsilon h.
$$

Then

$$
C(f_0+\epsilon h)
\approx
C(f_0)
+
\epsilon
\left.\partial_f^{\mathrm{in}}C\right|_{f_0}(h).
$$

So

$$
\left.\partial_f^{\mathrm{in}}C\right|_{f_0}
$$

takes a function $h$ and outputs one scalar, therefore

$$
\left.\partial_f^{\mathrm{in}}C\right|_{f_0}\in\mathcal F^*.
$$

We represent it as

$$
\left.\partial_f^{\mathrm{in}}C\right|_{f_0}
=
\langle d|_{f_0},\cdot\rangle_{p_{\mathrm{in}}},
$$

meaning

$$
\left.\partial_f^{\mathrm{in}}C\right|_{f_0}(h)
=
\langle d|_{f_0},h\rangle_{p_{\mathrm{in}}}.
$$

Intuition: $d|_{f_0}(x_i)$ tells us how sensitive the loss is to changing the function output at datapoint $x_i$.

---

### 2. Kernel gradient

Now pass the functional derivative through

$$
\Phi_K:\mathcal F^*\to\mathcal F.
$$

Define

$$
\nabla_K C|_{f_0}
=
\Phi_K
\left(
\left.\partial_f^{\mathrm{in}}C\right|_{f_0}
\right).
$$

So:

$$
\text{functional derivative}
\to
\text{kernel}
\to
\text{ordinary function}.
$$

Concretely,

$$
\nabla_K C|_{f_0}(x)
=
\frac1N
\sum_{j=1}^N
K(x,x_j)d|_{f_0}(x_j).
$$

Intuition:

$$
\boxed{
\text{kernel gradient at }x
=
\text{kernel-weighted mixture of loss derivatives on the dataset}
}
$$

The kernel lets derivative information from training points affect arbitrary $x$.

This does **not** automatically mean better ML generalization; it only means the gradient is extended outside the dataset using $K$.

---

### 3. Kernel gradient descent

Training is defined as

$$
\partial_t f(t)
=
-\nabla_K C|_{f(t)}.
$$

This is continuous gradient descent directly in function space.

The cost changes as

$$
\partial_t C|_{f(t)}
=
\left\langle
d|_{f(t)},
\partial_t f(t)
\right\rangle_{p_{\mathrm{in}}}.
$$

Plugging in

$$
\partial_t f(t)
=
-\nabla_K C|_{f(t)},
$$

gives

$$
\partial_t C|_{f(t)}
=
-
\left\langle
d|_{f(t)},
\nabla_K C|_{f(t)}
\right\rangle_{p_{\mathrm{in}}}
=
-\|d|_{f(t)}\|_K^2.
$$

Therefore

$$
\boxed{
\frac{dC}{dt}\le0
}
$$

so kernel gradient descent always moves the cost downhill.

---

### 4. Positive definiteness and convergence

We have

$$
\frac{dC}{dt}
=
-\|d\|_K^2.
$$

If $K$ is positive definite w.r.t.

$$
\|\cdot\|_{p_{\mathrm{in}}},
$$

then

$$
\|d\|_{p_{\mathrm{in}}}>0
\Rightarrow
\|d\|_K>0.
$$

Meaning: if the derivative is **not zero on all datapoints**, then

$$
\frac{dC}{dt}<0.
$$

So the cost keeps decreasing until

$$
\|d\|_{p_{\mathrm{in}}}=0,
$$

i.e. the derivative is zero on the dataset.

Intuition:

$$
\boxed{
K\text{ positive definite}
\Rightarrow
\text{no nonzero data-gradient direction is ignored}
}
$$

If $C$ is also convex and bounded below, this critical point is a global minimum.

So the whole chain is

$$
\boxed{
\partial_f C
\to
\Phi_K
\to
\nabla_K C
\to
-\nabla_K C
\to
\partial_t f
}
$$

with

$$
\boxed{
\frac{dC}{dt}
=
-\|d\|_K^2.
}
$$
## Random Linear Model → Kernel Gradient Descent

### 1. Start from a fixed kernel $K$

We begin with a **fixed valid kernel**

$$
K(x,x').
$$

Then choose a distribution over random functions

$$
f^{(1)},\dots,f^{(P)}\in\mathcal F
$$

such that

$$
\mathbb E
\left[
f_k^{(p)}(x)
f_{k'}^{(p)}(x')
\right]
=
K_{kk'}(x,x').
$$

For scalar output:

$$
\mathbb E[f^{(p)}(x)f^{(p)}(x')]
=
K(x,x').
$$

So $K$ describes the average co-behavior / covariance structure of these random functions.

The functions $f^{(p)}$ are random; $K$ itself is fixed.

With finitely many samples,

$$
\frac1P
\sum_{p=1}^P
f^{(p)}(x)f^{(p)}(x')
$$

is just a noisy approximation of $K(x,x')$.

As

$$
P\to\infty,
$$

the law of large numbers gives

$$
\frac1P
\sum_{p=1}^P
f^{(p)}(x)f^{(p)}(x')
\to
K(x,x').
$$

Intuition:

$$
\boxed{
K
\to
\text{choose random-function distribution with covariance }K
\to
\text{sample fixed random functions }f^{(p)}
}
$$

---

### 2. Build a linear realization function

The sampled functions are now frozen.

We define

$$
F^{\mathrm{lin}}:\mathbb R^P\to\mathcal F
$$

by

$$
f_\theta^{\mathrm{lin}}
=
F^{\mathrm{lin}}(\theta)
=
\frac1{\sqrt P}
\sum_{p=1}^P
\theta_p f^{(p)}.
$$

So $f^{(p)}$ are fixed directions in function space, while $\theta_p$ are trainable coefficients controlling how much of each direction we use.

Analogous to

$$
v=\sum_p\theta_p e_p,
$$

but now the $e_p$'s are whole functions.

Since the $f^{(p)}$ are fixed,

$$
\partial_{\theta_p}F^{\mathrm{lin}}(\theta)
=
\frac1{\sqrt P}f^{(p)}.
$$

This derivative means:

> if I slightly change parameter $\theta_p$, the represented function moves in direction $\frac1{\sqrt P}f^{(p)}$.

These are the tangent directions of the parametrization.

Intuition:

$$
\boxed{
f^{(p)}
=
\text{fixed function-space direction},
\qquad
\theta_p
=
\text{trainable amount of that direction}.
}
$$

---

### 3. Perform gradient descent on the parameters

We optimize

$$
C\circ F^{\mathrm{lin}}.
$$

So parameter gradient flow is

$$
\partial_t\theta_p
=
-\partial_{\theta_p}
(C\circ F^{\mathrm{lin}}).
$$

By the chain rule,

$$
\partial_{\theta_p}
(C\circ F^{\mathrm{lin}})
=
\partial_f^{\mathrm{in}}C
\left(
\partial_{\theta_p}F^{\mathrm{lin}}
\right).
$$

Since

$$
\partial_{\theta_p}F^{\mathrm{lin}}
=
\frac1{\sqrt P}f^{(p)}
$$

and

$$
\partial_f^{\mathrm{in}}C(h)
=
\langle d,h\rangle_{p_{\mathrm{in}}},
$$

we get

$$
\partial_t\theta_p
=
-\frac1{\sqrt P}
\left\langle
d,
f^{(p)}
\right\rangle_{p_{\mathrm{in}}}.
$$

Meaning:

$$
\boxed{
\text{how much }\theta_p\text{ changes}
=
-\text{alignment of }f^{(p)}
\text{ with the current loss-gradient signal }d.
}
$$

The whole represented function therefore evolves as

$$
\partial_t f_\theta^{\mathrm{lin}}
=
\frac1{\sqrt P}
\sum_{p=1}^P
\partial_t\theta_p f^{(p)}
$$

so

$$
\boxed{
\partial_t f_\theta^{\mathrm{lin}}
=
-\frac1P
\sum_{p=1}^P
\langle d,f^{(p)}\rangle_{p_{\mathrm{in}}}
f^{(p)}.
}
$$

Intuition:

$$
\boxed{
d
\to
\text{measure alignment with every available function direction}
\to
\text{move along those directions}.
}
$$

---

### 4. The sum is exactly kernel gradient descent

Define the tangent kernel

$$
\tilde K
=
\sum_{p=1}^P
\partial_{\theta_p}F^{\mathrm{lin}}
\otimes
\partial_{\theta_p}F^{\mathrm{lin}}.
$$

Using

$$
\partial_{\theta_p}F^{\mathrm{lin}}
=
\frac1{\sqrt P}f^{(p)},
$$

we get

$$
\tilde K
=
\frac1P
\sum_{p=1}^P
f^{(p)}\otimes f^{(p)}.
$$

For scalar outputs,

$$
\tilde K(x,x')
=
\frac1P
\sum_{p=1}^P
f^{(p)}(x)f^{(p)}(x').
$$

So $\tilde K$ is the finite random approximation to the fixed kernel $K$.

The function dynamics from Part 3 can now be written as

$$
\boxed{
\partial_t f_\theta^{\mathrm{lin}}
=
-\nabla_{\tilde K}C.
}
$$

Therefore

$$
\boxed{
\text{gradient descent in parameter space}
=
\text{kernel gradient descent in function space with }\tilde K.
}
$$

And because

$$
\tilde K(x,x')
=
\frac1P
\sum_p
f^{(p)}(x)f^{(p)}(x'),
$$

the law of large numbers gives

$$
P\to\infty
\Rightarrow
\tilde K\to K.
$$

So in the infinite-$P$ limit,

$$
\boxed{
\text{parameter GD}
\to
\text{kernel gradient descent with fixed }K.
}
$$

Whole chain:

$$
\boxed{
K
\to
f^{(p)}
\to
F^{\mathrm{lin}}(\theta)
\to
\text{parameter GD}
\to
\tilde K
\to
K
\quad(P\to\infty)
}
$$

Main intuition:

$$
\boxed{
\text{parameter-space gradient descent can induce kernel gradient descent in function space.}
}
$$

---

## The rest of the paper (the part I dropped), the kind version

Everything above was the warm-up: a **fixed** kernel $K$ + a random linear model. From here the paper does the same thing for a **real** network.

The whole paper in 4 lines:
1. GD on params = kernel GD in function space, with kernel = the NTK $\Theta$ (always true, any width)
2. at init + infinite width -> $\Theta$ becomes deterministic (Theorem 1)
3. during training + infinite width -> $\Theta$ does NOT move (Theorem 2) -> the net trains like a fixed kernel machine
4. $\Theta$ positive definite -> converges to a global min; with MSE the solution is explicit, and the top kernel directions are learned first (-> early stopping)

<div style="color:#FF7F50;text-align:center">during gradient descent on the parameters of an ANN, the network function fθ (which maps input vectors to output vectors) follows the kernel gradient of the functional cost (which is convex, in contrast to the parameter cost) w.r.t. a new kernel: the Neural Tangent Kernel (NTK)</div>

---

### 1. The Neural Tangent Kernel (the real net, not the toy)

In the random linear model, $\partial_{\theta_p}F^{\mathrm{lin}}=\frac1{\sqrt P}f^{(p)}$ was **fixed**. In a real net, $\partial_{\theta_p}F^{(L)}(\theta)$ depends on $\theta$. Same construction anyway:

$$
\Theta^{(L)}(\theta)
=
\sum_{p=1}^P
\partial_{\theta_p}F^{(L)}(\theta)
\otimes
\partial_{\theta_p}F^{(L)}(\theta).
$$

For scalar output and one input pair it is just a dot product of two gradients:

$$
\Theta(x,x')
=
\nabla_\theta f_\theta(x)\cdot\nabla_\theta f_\theta(x').
$$

Meaning: **if a GD step pushes $f(x)$, how much does $f(x')$ move with it?**

Tiny example: $f_\theta(x)=\theta_1x+\theta_2x^2$, so $\nabla_\theta f(x)=(x,\;x^2)$ and

$$
\Theta(x,x')=xx'+x^2x'^2.
$$

$$
\begin{array}{c|c|l}
(x,x') & \Theta & \text{meaning}\\
\hline
(1,2) & 2+4=6 & \text{pushing }f(1)\text{ drags }f(2)\text{ a lot}\\
(1,-1) & -1+1=0 & \text{pushing }f(1)\text{ does not move }f(-1)\text{ at all}
\end{array}
$$

And the dynamics are exactly the kernel GD from "Kernel Gradient — 4 Parts":

$$
\partial_t f_{\theta(t)}
=
-\nabla_{\Theta^{(L)}(\theta(t))}C\big|_{f_{\theta(t)}}.
$$

> problem: $\Theta$ depends on $\theta(t)$, so it is **random at init** and **changes during training**. The 2 theorems kill both problems in the infinite-width limit.

---

### 2. Theorem 1: at init, the NTK becomes deterministic

As $n_1,\dots,n_{L-1}\to\infty$:

$$
\Theta^{(L)}
\to
\Theta^{(L)}_\infty\otimes\operatorname{Id}_{n_L}.
$$

- $\otimes\operatorname{Id}_{n_L}$: output coordinates stop talking to each other. The $10\times10$ matrix $K(x,x')$ from "Kernel gradient" becomes **diagonal**, with the same number on the diagonal.
- $\Theta_\infty$ has a recursive formula:

$$
\Theta^{(1)}_\infty(x,x')=\Sigma^{(1)}(x,x')
$$

$$
\Theta^{(\ell+1)}_\infty(x,x')
=
\Theta^{(\ell)}_\infty(x,x')\,\dot\Sigma^{(\ell+1)}(x,x')
+
\Sigma^{(\ell+1)}(x,x')
$$

where $\Sigma^{(\ell)}$ is the GP covariance from the first callout (the "before training" kernel) and

$$
\dot\Sigma^{(\ell+1)}(x,x')
=
\mathbb E_{f\sim\mathcal N(0,\Sigma^{(\ell)})}
\left[\dot\sigma(f(x))\,\dot\sigma(f(x'))\right].
$$

Read it as: NTK of depth $\ell+1$ = (NTK of depth $\ell$, gated by how much $\sigma$ lets gradient through) + (the new layer's own GP kernel).

You never need to compute it by hand. The point is that it depends only on $\sigma$, depth and $\beta$, **not on the random init**.

$$
\boxed{
\Theta=\sum_{p=1}^{P\to\infty}(\text{tiny random terms})
\;\xrightarrow{\text{law of large numbers}}\;
\text{deterministic}
}
$$

Same trick as $\tilde K\to K$ in the random linear model.

---

### 3. Theorem 2: during training, the NTK stays frozen

Same limit. For any training time $T$ where the loss gradient stays bounded ($\int_0^T\lVert d_t\rVert_{p_{\mathrm{in}}}\,dt$ bounded), uniformly on $[0,T]$:

$$
\Theta^{(L)}(t)\to\Theta^{(L)}_\infty\otimes\operatorname{Id}_{n_L}.
$$

So

$$
\partial_t f_{\theta(t)}
=
-\nabla_{\Theta_\infty\otimes\operatorname{Id}}C\big|_{f_{\theta(t)}}
$$

is **exactly** the fixed-kernel gradient descent from "Kernel gradient descent" and "Positive definiteness and convergence" above. All of that math now applies to a real (infinitely wide) net.

**Why it freezes (tiny example).** One hidden layer:

$$
f(x)=\frac1{\sqrt n}\sum_{i=1}^n a_i\,\sigma(w_ix).
$$

Each weight's gradient carries the $\frac1{\sqrt n}$:

$$
\frac{\partial f}{\partial w_i}=\frac1{\sqrt n}\,a_i\,\sigma'(w_ix)\,x
\quad\Rightarrow\quad
\Delta w_i\sim\frac1{\sqrt n}.
$$

But the function sums $n$ such moves:

$$
\Delta f\approx\sum_{i=1}^n\frac{\partial f}{\partial w_i}\Delta w_i
\sim
n\cdot\frac1{\sqrt n}\cdot\frac1{\sqrt n}
=O(1).
$$

$$
\begin{array}{c|c|c}
n & \Delta w_i\text{ (each weight)} & \Delta f\text{ (the function)}\\
\hline
100 & \sim0.1 & O(1)\\
10{,}000 & \sim0.01 & O(1)\\
\infty & 0 & O(1)
\end{array}
$$

> the function moves, the features don't. Hidden features $\sigma(w_ix)$ stay at their random init values, so the kernel built from them stays fixed.

<span style="color:teal">So an infinitely wide net is secretly a linear model in its parameters around init: it only re-weights the random features it was born with.</span> This is the **lazy regime**: [[FEATURE LEARNING BEYOND LAZY-RICH]], [[Random Features]].

---

### 4. Positive definite NTK -> global minimum (why wide nets fit anything)

If $\sigma$ is Lipschitz and **non-polynomial**, the inputs lie on the unit sphere, and $L\ge2$, then $\Theta^{(L)}_\infty$ is **positive definite** ([[Positive Definite]]).

Then from "Positive definiteness and convergence" above:

$$
\frac{dC}{dt}=-\lVert d\rVert_K^2<0
\quad\text{until } d=0\text{ on the data}.
$$

For a convex cost (MSE) that is the **global** min.

Nothing in this argument cares whether the labels are real or random, so random labels get fitted too: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]].

---

### 5. Least squares: the solution in closed form

Take $C(f)=\frac12\lVert f-f^*\rVert^2_{p_{\mathrm{in}}}$. Then $d=f-f^*$ and training is a **linear ODE**:

$$
\partial_tf_t=-\Pi\,(f_t-f^*),
\qquad
\Pi(h)=\Phi_K\left(\langle h,\cdot\rangle_{p_{\mathrm{in}}}\right)
\quad(\text{on the data: }\tfrac1N K\,h).
$$

Solution:

$$
\boxed{
f_t=f^*+e^{-t\Pi}(f_0-f^*)
}
$$

Split the starting error along the eigenvectors of $\Pi$ (the **kernel principal components**) with eigenvalues $\lambda_i$. Component $i$ shrinks like $e^{-\lambda_it}$.

**Tiny example, 2 datapoints** (drop the $\frac1N$):

$$
K=\begin{bmatrix}2&1\\1&2\end{bmatrix},
\qquad
\lambda=3\text{ on }\begin{bmatrix}1\\1\end{bmatrix}\;(\text{both points move together}),
\qquad
\lambda=1\text{ on }\begin{bmatrix}1\\-1\end{bmatrix}\;(\text{points move opposite}).
$$

Start with error $e_0=[1,0]=\frac12[1,1]+\frac12[1,-1]$:

$$
e(t)=\tfrac12e^{-3t}\begin{bmatrix}1\\1\end{bmatrix}+\tfrac12e^{-t}\begin{bmatrix}1\\-1\end{bmatrix}.
$$

$$
\begin{array}{c|c|c}
t & \text{along }[1,1]\;(\lambda=3) & \text{along }[1,-1]\;(\lambda=1)\\
\hline
0 & 0.5 & 0.5\\
1 & 0.025 & 0.184\\
3 & 0.00006 & 0.025
\end{array}
$$

> big-eigenvalue directions are learned first and small ones last. Early stopping = stop before the small (often noisy / point-specific) directions get fitted.

As $t\to\infty$, on the data $f=f^*$. Off the data (scalar output, $\kappa_x=[\Theta_\infty(x,x_1),\dots,\Theta_\infty(x,x_N)]$, $\tilde K_{ij}=\Theta_\infty(x_i,x_j)$):

$$
f_\infty(x)
=
\underbrace{\kappa_x^T\tilde K^{-1}y^*}_{\text{kernel regression with the NTK}}
+
\underbrace{\left(f_0(x)-\kappa_x^T\tilde K^{-1}y_0\right)}_{\text{leftover from the random init}}
$$

Since $f_0$ is a GP, $f_\infty$ is Gaussian too.

$$
\boxed{
\text{trained infinitely wide net}=\text{kernel regression with }\Theta_\infty\;(+\text{init noise})
}
$$

That is a very old and well-understood object.

---

### 6. Experiments (short)

*details from memory, check Fig. 1–3 in the PDF before quoting numbers*

- **NTK convergence.** Inputs on the unit circle $x=(\cos\gamma,\sin\gamma)$, a narrow vs a very wide net (widths ~500 vs ~10,000). They plot $\Theta(x_0,x)$ over $\gamma$ at init and after training, for several seeds. Wide = the seeds agree and the kernel barely moves. Narrow = spread across seeds + visible movement during training. The theorems are already visible at finite width.
- **Function at convergence.** For a few training points on the circle, the spread of wide nets' outputs matches the Gaussian predicted in section 5.
- **Principal components (MNIST).** The error along the top kernel PCs drops first and the lower ones slowly: the section 5 story, and the case for early stopping.
- Setup: $\beta=0.1$, lr $=1.0$ (the quote above).

---

### 7. What the NTK can't explain

- **finite width:** the kernel does move. The paper leaves how much, and whether it matters, open.
- **no feature learning:** hidden features stay at init (section 3), so there are no learned circuits and no reallocation between circuits. Other scalings (lazy vs rich, mean-field / μP) let features move. The $1/\sqrt n$ NTK scaling is a *choice*: [[FEATURE LEARNING BEYOND LAZY-RICH]] has "Lazy / NTK -> moderately rich -> ultra-rich".
- **real nets beat their own kernel:** e.g. the exact convolutional NTK gets ~77% on CIFAR-10 (Arora et al. 2019), vs 90%+ for trained ResNets. That gap is feature learning.
- **activation mismatch:** the theorem needs smooth $\sigma$ (tanh ok, ReLU not, see the activation callout), but practice uses ReLU.

---

D:: What does NTK say overparameterization buys us?
	-> EASY OPTIMIZATION: wide -> kernel fixed + positive definite -> convex in function space -> global min, for any labels. NOT better features (see 3. Theorem 2)

D:: What does the fixed-kernel/infinite-width regime fail to explain about real neural-network learning?
	-> feature learning (features frozen at init), the finite-width kernel moving, why real nets beat their own kernel, phase changes like grokking (see 7.)

D:: How does this paper change or challenge my “dense scaffold discovers an efficient sparse computation” hypothesis?
	-> challenges it: in the NTK limit the dense scaffold discovers NOTHING, it only re-weights random features -> the discovery needs the rich regime. supports the other half: the scaffold makes optimization easy (see POST 4)

---

POST::
	1. What did they actually establish?
		GD on params == kernel GD in function space, kernel = NTK $\Theta(x,x')=\nabla_\theta f(x)\cdot\nabla_\theta f(x')$ (true at ANY width)
		infinite width -> NTK deterministic at init (Thm 1) AND frozen during training (Thm 2)
		-> infinitely wide net == fixed kernel machine == linear model in params around init
		NTK positive definite (non-poly $\sigma$, inputs on sphere) -> loss goes down till grad = 0 on data -> global min for MSE
		MSE -> closed form $f_t=f^*+e^{-t\Pi}(f_0-f^*)$: big-eigenvalue directions learned first -> early stopping
	2. What do I think it means?
		width buys EASY OPTIMIZATION, not better features: each weight moves ~$1/\sqrt n$ -> features stay the random init ones
		so "overparam -> generalize" is NOT explained here; it only says "overparam -> you can fit anything" (random labels too) C:: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]
		whatever generalization it has = the kernel's built-in bias (which directions have big eigenvalues), nothing learned
		D:: NTK = the lazy end of [[FEATURE LEARNING BEYOND LAZY-RICH]]; the interesting stuff (circuits, grokking, tickets) lives in the rich end
	3. What remains unproven / questionable?
		finite width: the kernel moves; how much and does it matter? (they leave it open)
		real nets > their own NTK (CNTK ~77% CIFAR-10 vs 90%+ ResNets) -> the gap = feature learning, and NTK can't see it
		the theorem needs smooth $\sigma$ (tanh ok, ReLU not) but everyone uses ReLU
		Q:: is grokking = escaping the lazy/NTK regime? C:: [[EXPLAIN GROKKING CIRCUIT EFFICIENCY]] (my H:: "memorizing circuits are more lazy"); there's a paper on exactly this: "Grokking as the transition from lazy to rich training dynamics" (Kumar et al. 2023)
	4. What changed in my world model?
		"param space is non-convex and messy" != "function space is messy": with a fixed PD kernel, function space is convex and easy
		overparam = search scaffold (fits my D:: "params to find != params for the solution" in [[MEASURING INTRINSIC DIMENSION]]) BUT in the infinite-width limit the scaffold discovers NOTHING; it just re-weights random features
		-> the "dense scaffold discovers efficient sparse computation" hyp needs a regime where features move; NTK is the null hypothesis to beat
