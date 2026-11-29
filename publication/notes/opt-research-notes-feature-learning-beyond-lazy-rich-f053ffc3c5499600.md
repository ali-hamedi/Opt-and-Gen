---
authors: Chi-Ning Chou, Hang Le, Yichen Wang, SueYeon Chung
tags: [paper, lens/geometry, lens/representation, lens/emergence]
---
# FEATURE LEARNING BEYOND THE LAZY-RICH DICHOTOMY: INSIGHTS FROM REPRESENTATIONAL GEOMETRY

---

PRE::
		1. Why am I reading this?
		2. What do I expect it to claim?
		3. Which trench/lens question does it attack?

PRE::

1 Why am I reading this?
to get a sense about the feature representation a network learn and the whole rich-lazy dichotomy

2 What do I expect it to claim?
that there is more to "feature representation" than the whole rich-lazy criteria

3 Which trench/lens question does it attack?
`lens/representation` `lens/emergence`

---

~ *learning as 2 regimes:*
	- the rich regime: where neural networks actively learn task-relevant features |||| AKA FEATURE-LEARNING REGIME
	- the lazy regime: where networks behave like random feature mode |||| AKA KERNEL REGIME C:: [[NTK]]

D:: (I got this later):
	explicitly, strongly speaking :
		Rich regime : parameters/weights move a lot
		Lazy regime : parameters/weights move a little

~ *they introduce an analysis framework to study feature learning via the geometry of neural representations*

~ *they characterize how task-relevant
representational manifolds evolve throughout the learning process*

![[img17.png]]

~ *They address the above-mentioned gaps
by investigating feature learning though the geometric properties of task-relevant manifolds*:
	task-relevant manifolds refer to the point clouds of neural activity patterns that are related to the tasks

Example: cats.
	Take 500 cat images:
		$x_1,\dots,x_{500}$
	Pass them through some layer:
		$\Phi(x_j)\in\mathbb R^{512}$
	You now have 500 points in 512-D:
		$\Phi(x_1),\dots,\Phi(x_{500})$
	Their cloud/convex hull is the **cat manifold**.
		convex hull : put a rubber band on a set of points
	Dogs produce another manifold:
		$\mathcal M_{\text{dog}}$
	Feature learning then changes the geometry:
		$\mathcal M_{\text{cat}}(t), \qquad \mathcal M_{\text{dog}}(t)$

The paper's core idea is roughly:
$$
\boxed{
\text{feature learning}
=
\text{training reorganizes these class manifolds}.
}
$$

network that does not learn task-relevant features (e.g., lazy learning, random features) ==> manifolds are poorly organized, making them harder to distinguish:
	e.g: smaller margin, smaller solution volume

network learns task-relevant features (e.g., rich learning, neural collapse) ==> manifolds become well-organized and easier to
separate:
	e.g. larger margin, larger solution volume

D::
	the definition of rich and lazy are based on parameter movements;
	but the traditional references are that
	rich -> network learns task-relevant features
	lazy ->  network behaves approximately like a random-feature model / kernel machine
	we later on would see that task-relevant feature learning cannot be optimal in some cases (e.g ultra rich regimes)

<span style="color:cyan">from this perspective, feature learning can be
viewed as a process of untangling task-relevant manifolds</span>
~ make it quantitative -> [[Manifold Capacity#Definition|manifold capacity]]
	The degree of manifold untangling via an average-case notion of how separable the manifolds are: manifold packability

a NOTE:

$\boxed{\text{SVM margin} \approx \text{worst-case separability}}$

because it is controlled by the points/manifold parts **closest to the decision boundary**.

Versus manifold capacity:

$\boxed{\text{manifold capacity}\approx\text{average-case separability}}$

studied 2 cases:
1. 2-layer non-linear NN on synthetic data: example for 16dim input features; 16->100->10 (2 matrix multiplication; 2 layers (16,100) and (100,10))
2. feedforward deep neural networks on real image classification dataset: vgg-11 and resnet-18 on cifar-10,cifar100,cifar10c;
all analyses were performed on the test data representations in the last layer:
	So the correspondence is:
		$16\to\boxed{100}\to10 \quad\Rightarrow\quad \text{analyze the }100\text{-D hidden representation}$
	and
		VGG-11⇒ x→conv blocks→$\boxed{h(x)\in\mathbb R^{512}}$→classification layer→R10.

A scale factor for interpolating between rich and lazy regime. In all experiments, we use the inverse scale factor $\eta^-$ as a tunable ground truth for the degree of feature learning. In particular, $\eta^-$ controls the magnitude of the output of the network as in (Chizat et al., 2019). Intuitively, a larger $\eta^-$ indicates that the learning rate of intermediate layers is faster compared to that of the readout weights, resulting in a richer learning process.

D::
	the $\eta^-$ is nothing special they divide the $\eta$ (learning rate) by a factor and the result is $\eta^-$ "the effective learning rate" they this way control rich and lazy learning: moving weights a lot/little
	A:: after: wrong, the raw $\eta$ doesn't change; $\alpha$ (output scale) changes and $\bar\eta\propto\eta/\alpha$ (see the scale-factor callout)
## Rich vs Lazy — Scale-factor setup

For the 2-layer network:

$$
f(x)
=
\frac{1}{\sqrt N}
a^\top \sigma(W^\top x)
$$

where:

- $x\in\mathbb R^d$: input
- $W\in\mathbb R^{N\times d}$: hidden-layer / feature weights
- $N$: hidden-layer width
- $\sigma(W^\top x)\in\mathbb R^N$: hidden representation
- $a\in\mathbb R^N$: readout weights [[TERMINOLOGY#Readout weights]]
- $1/\sqrt N$: width normalization

For a network

$$
16\rightarrow100\rightarrow1
$$

we have:

$$
x\in\mathbb R^{16}
$$

$$
h(x)=\sigma(Wx)\in\mathbb R^{100}
$$

and

$$
a\in\mathbb R^{100}
$$

combines the 100 hidden activations into the scalar output:

$$
a^\top h(x)
=
\sum_{i=1}^{100}a_i h_i(x).
$$

So:

$$
\boxed{
W=\text{feature-producing weights}
}
$$

$$
\boxed{
a=\text{readout weights}
}
$$

The factor

$$
\frac1{\sqrt N}
$$

normalizes the output with respect to hidden-layer width, preventing the output scale from growing with $N$.

The scaled network is:

$$
f_\alpha(x)
=
\frac{\alpha}{\sqrt N}
a^\top\sigma(W^\top x).
$$

Here:

$$
\boxed{
\alpha=\text{manually chosen output-scale hyperparameter}
}
$$

The paper uses an inverse/effective scale

$$
\bar\eta \propto \frac{\eta}{\alpha}
$$

as a knob for feature-learning richness.

Intuitively:

$$
\alpha\downarrow
\Rightarrow
\bar\eta\uparrow
\Rightarrow
\text{richer feature learning}
$$

while

$$
\alpha\uparrow
\Rightarrow
\bar\eta\downarrow
\Rightarrow
\text{lazier learning}.
$$

We have NOT yet derived why this happens.

Next:

$$
\boxed{
\text{Step 2: derive how }\alpha\text{ changes gradients of }W\text{ and }a.
}
$$

## D::
- rich regime doesn't necessarily mean generalization
- and lazy regime  doesn't necessarily mean memorizing
- rich mean a lot of move in the parameter space : $\lVert\theta_T-\theta_0\rVert$
- C:: [[LTH]] winning tickets move more → rich-regime signature
- e.g lots of weight that start near 0 get up to near 1 at the end
- and that doesn't contradict my hypothesis
- + H:: we need a lot of active neurons for memorizing and less for generalizing;
- + H:: we have more superposition on generalization and less on memorizing
- + C:: [[SUPERPOSITION, MEMORIZATION, AND DOUBLE DESCENT]]
- + the efficiency C:: [[MEASURING INTRINSIC DIMENSION]]
-  movement needed to find solution!=resources used by final solution.
	- $\boxed{ \text{memorization: little feature movement}}$
	- $\boxed{\text{memorization: high final resource usage}}$
	- no CONTRADICTION

- example of memorizing + being lazy (LESS MOVEMENTS):
	- huge random hidden representation already present at initialization,
	- hidden W almost frozen,
	- only the final readout $a$ adjusted.

D::
$\boxed{ \text{A solution can be cheap to reach but expensive to represent, or expensive to reach but cheap to represent.} }$
More explicitly:

$\boxed{\text{ optimization / discovery complexity!=final computational / representational complexity.}}$

D:: After:
	we already knew $\boxed{\text{num  params needed to reach solution} != \text{num params of solution}}$ but now we know it for the representational complexity, and the optimization process (WEIGHT MOVEMENTS)

C:: to my other deduction D:: num of params needed to reach the solution != number of params needed for the solution it self [[MEASURING INTRINSIC DIMENSION]]

> [!note] Rich vs Lazy — Scale-Factor Setup
>
> For the 2-layer network:
>
> $$
> f(x)
> =
> \frac{1}{\sqrt N}
> a^\top \sigma(Wx)
> $$
>
> where:
>
> - $x\in\mathbb R^d$: input
> - $W$: hidden-layer / feature weights
> - $N$: hidden-layer width
> - $\sigma(Wx)\in\mathbb R^N$: hidden representation
> - $a$: readout weights
> - $1/\sqrt N$: width normalization
>
> For
>
> $$
> 16\rightarrow100\rightarrow1,
> $$
>
> the hidden representation is
>
> $$
> h(x)=\sigma(Wx)\in\mathbb R^{100}.
> $$
>
> The final readout is just the last linear layer:
>
> ```python
> nn.Linear(16, 100)
> ReLU()
> nn.Linear(100, 1)
> ```
>
> So:
>
> $$
> \boxed{
> a=\text{weights of the final } \texttt{nn.Linear(100,1)}
> }
> $$
>
> and
>
> $$
> a^\top h(x)
> =
> \sum_i a_i h_i(x).
> $$
>
> For 10-class classification:
>
> ```python
> nn.Linear(16, 100)
> ReLU()
> nn.Linear(100, 10)
> ```
>
> the readout becomes
>
> $$
> A\in\mathbb R^{10\times100},
> $$
>
> i.e. one readout vector per class:
>
> $$
> z_j=a_j^\top h(x).
> $$
>
> Thus:
>
> $$
> \boxed{
> \text{readout}
> =
> \text{final linear layer mapping representation}\to\text{logits}
> }
> $$
>
> ---
>
> ### 1. What is the scale factor?
>
> They modify the 2-layer network to:
>
> $$
> f_\alpha(x)
> =
> \frac{\alpha}{\sqrt N}
> a^\top\sigma(Wx).
> $$
>
> Here $\alpha$ is a manually chosen output-scale hyperparameter.
>
> So:
>
> $$
> \boxed{
> \alpha\uparrow
> \Rightarrow
> \text{small parameter changes can cause larger output changes}
> }
> $$
>
> and
>
> $$
> \boxed{
> \alpha\downarrow
> \Rightarrow
> \text{larger parameter changes are needed for the same functional change}
> }
> $$
>
> ---
>
> ### 2. How does $\alpha$ affect gradients?
>
> For one sample with MSE
>
> $$
> L=\frac12(f_\alpha-y)^2,
> $$
>
> let
>
> $$
> e=f_\alpha-y.
> $$
>
> For the readout:
>
> $$
> \nabla_aL
> =
> e\frac{\alpha}{\sqrt N}h(x).
> $$
>
> For hidden neuron $j$:
>
> $$
> \nabla_{w_j}L
> =
> e
> \frac{\alpha}{\sqrt N}
> a_j
> \sigma'(w_j^\top x)x.
> $$
>
> So the output scaling changes the effective optimization scale.
>
> Important:
>
> $$
> \boxed{
> \text{large total parameter movement}
> \neq
> \text{unstably large per-step learning rate}
> }
> $$
>
> A small stable step size can still accumulate large total movement over many updates.
>
> ---
>
> ### 3. Why does $\bar\eta=\eta/\alpha$ control lazy vs rich?
>
> They define an effective richness scale roughly as
>
> $$
> \bar\eta\propto\frac{\eta}{\alpha}.
> $$
>
> The raw optimizer learning rate $\eta$ does not necessarily change; rather, changing $\alpha$ changes the effect of the same optimizer step relative to the network's output scale.
>
> Therefore:
>
> $$
> \alpha\uparrow
> \Rightarrow
> \bar\eta\downarrow
> \Rightarrow
> \text{lazy}
> $$
>
> and
>
> $$
> \alpha\downarrow
> \Rightarrow
> \bar\eta\uparrow
> \Rightarrow
> \text{rich}.
> $$
>
> Lazy means:
>
> $$
> W_t\approx W_0,
> \qquad
> h_t(x)\approx h_0(x),
> $$
>
> so the network behaves like a random-feature/kernel model.
>
> Rich means:
>
> $$
> h_t(x)
> $$
>
> changes substantially, i.e. the network actively learns task-relevant features.
>
> ---
>
> ### Important distinction I almost mixed up
>
> Lazy/rich is about:
>
> $$
> \boxed{
> \text{how much the representation/features change during learning}
> }
> $$
>
> It is NOT the same axis as:
>
> $$
> \boxed{
> \text{memorization vs generalization}
> }
> $$
>
> A network can memorize in the lazy regime.
>
> Why: [[Random Features#Interpolation]]
> C:: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]
>
> This gives an important distinction:
>
> $$
> \boxed{
> \text{movement needed to discover a solution}
> \neq
> \text{resource complexity of the final solution}
> }
> $$
>
> A generalizing solution may require more feature movement to discover reusable structure, yet end as a simple efficient circuit.
> C:: [[EXPLAIN GROKKING CIRCUIT EFFICIENCY]]
>
> A memorizing solution may stay close to initialization while using a large fixed random basis inefficiently.
>
> ---
>
> ### 4. How do they do the same thing in VGG / ResNet?
>
> The same basic idea is used with a new scale parameter $\beta$.
>
> Conceptually:
>
> $$
> \text{2-layer: }
> f_\alpha
> =
> \alpha\times\text{output}
> $$
>
> $$
> \text{deep net: }
> f_\beta
> =
> \beta\times\text{adjusted output}
> $$
>
> They use:
>
> $$
> \boxed{
> \bar\eta\propto\beta^{-1}
> }
> $$
>
> so:
>
> $$
> \beta\uparrow
> \Rightarrow
> \bar\eta\downarrow
> \Rightarrow
> \text{lazy}
> $$
>
> $$
> \beta\downarrow
> \Rightarrow
> \bar\eta\uparrow
> \Rightarrow
> \text{rich}.
> $$
>
> They also rescale the loss:
>
> $$
> L_\beta
> =
> \frac{L}{\beta^2}.
> $$
>
> The 2-layer setup has the analogous scaling with $\alpha$.
>
> Purpose:
>
> $$
> \boxed{
> \text{change feature-learning regime without merely changing optimization speed}
> }
> $$
>
> ---
>
> ### Zeroing the initial output in deep nets
>
> For VGG / ResNet they additionally use:
>
> $$
> f_\beta(W_t,x)
> =
> \beta
> \left[
> h(W_t,x)-h(W_0,x)
> \right].
> $$
>
> Here $h(W_t,x)$ means the current network logits/output, not the hidden representation being analyzed later.
>
> At initialization:
>
> $$
> f_\beta(W_0,x)
> =
> \beta
> \left[
> h(W_0,x)-h(W_0,x)
> \right]
> =0.
> $$
>
> PyTorch intuition:
>
> ```python
> for x, y in loader:
>     current_logits = model(x)
>
>     with torch.no_grad():
>         init_logits = init_model(x)
>
>     f_beta = beta * (current_logits - init_logits)
>     loss = criterion(f_beta, y) / beta**2
> ```
>
> `model` has current weights $W_t$.
>
> `init_model` is a frozen copy with weights $W_0$.
>
> Both are evaluated on the same minibatch $x$.
>
> This prevents different $\beta$ values from simply magnifying different random initial logits.
>
> ---
>
> ### 5. Why do they call $\bar\eta$ “ground-truth richness”?
>
> They manually control the regime using $\alpha$ or $\beta$.
>
> So before looking at manifold capacity, they already have an experimental ordering:
>
> $$
> \bar\eta_1
> <
> \bar\eta_2
> <
> \bar\eta_3
> $$
>
> interpreted as:
>
> $$
> \text{lazier}
> \rightarrow
> \text{richer}.
> $$
>
> Then they independently measure representation geometry using manifold capacity.
>
> So:
>
> $$
> \boxed{
> \bar\eta
> =
> \text{controlled richness intervention / proxy}
> }
> $$
>
> while
>
> $$
> \boxed{
> \text{manifold capacity}
> =
> \text{representation-based measurement}
> }
> $$
>
> The experiment asks:
>
> $$
> \boxed{
> \text{Does manifold capacity track the known lazy}\to\text{rich ordering induced by }\bar\eta?
> }
> $$
>
> “Ground truth” here should be read operationally, not metaphysically:
>
> $$
> \boxed{
> \bar\eta
> \approx
> \text{controlled proxy for feature-learning richness}
> }
> $$
>
> rather than “the uniquely true measure of feature learning.”

They synthetically generate several clusters of points and treat each cluster as one input manifold. For example, in 2D they might sample 20 points around $(2,2)$ for $\mathcal M_1$, 20 around $(-2,1)$ for $\mathcal M_2$, and 20 around $(0,-2)$ for $\mathcal M_3$. Each point is then passed through the 2-layer network, $x\rightarrow h(x)=\sigma(Wx)$, so every input cluster becomes a new point cloud in representation space, $\mathcal M_i^{\text{repr}}=\{h(x):x\in\mathcal M_i^{\text{input}}\}$. This controlled synthetic setup lets them directly observe how lazy versus rich learning changes the geometry of the manifolds. [[TERMINOLOGY#Convex hull]]
### Manifold capacity theory

Manifold capacity theory --> study untangling hypothesis in neuroscience --> extension to study "collection of neural representations that are invariant to the same input category"

Simulated manifold capacity
$$
p_n := \Pr_{y,\Pi_n}\left[
\exists \theta \in \mathbb{R}^n :
y_i \langle \theta, s \rangle \geq 0,
\quad \forall i \in [P],\; \forall s \in M_i
\right]
$$
where y is a random dichotomy sampled from $\{\pm1\}^P$ and
$\Pi_n$ is a random projection operator from $R^N$ to $R^n$.

D::
	probability over 2 things, y and $\Pi_n$ where $\Pi_n$ is a random projection from N to n dimensions (e.g 512->100,10,5,..) and for the same n they use multiple $\Pi_n$ , aka : multiple different RANDOM projections
	and the y is a random dichotomy sampled from $\{\pm1\}^P$
	<br> in short terms they calc probability of separability between manifold

so we do this multiple times( we sample y from  $\{\pm1\}^P$ for the P classes we have ) like if we have 4 classes we might sample : (+1,-1,-1,+1) meaning class 1 & 4 on one side and 2&3 on the other side

for P classes $2^P$ combinations; now we do it for n; $P_n$ n is a member of $[N]$
where N is the "dimension of representation space = number of neurons in the layer"

so if  N=512 then they test projected dimensions $n=1,2,\dots,512$
Original:
$$
M_i\subseteq\mathbb R^{512}
$$
maybe projected to:
$$
\mathbb R^{10}, \quad \mathbb R^{50}, \quad \mathbb R^{100}, \ldots
$$

$\theta\in\mathbb R^n$ This is the normal vector of a linear decision boundary.

For $(n=2)$: $\theta= \begin{bmatrix} \theta_1\\ \theta_2 \end{bmatrix}$
The boundary is:$\langle\theta,s\rangle=0$
One side has: $\langle\theta,s\rangle>0$
and the other side has: $\langle\theta,s\rangle<0$

The actual condition $y_i\langle\theta,s\rangle\ge0$

if $M_1$ and $M_4$ are on one side (positive $y=+1$) $\langle\theta,s\rangle \ge 0$ --> +1 * $\langle\theta,s\rangle \ge 0$ = $\langle\theta,s\rangle \ge 0$
if $M_2$ and $M_3$ are on the other side (negative $y=-1$) $\langle\theta,s\rangle \le 0$ --> -1 * $\langle\theta,s\rangle \le 0$ = $\langle\theta,s\rangle \ge 0$

so Therefore:
$$
\boxed{ \exists\theta: y_i\langle\theta,s\rangle\ge0 \quad \forall i,\forall s\in M_i }
$$
means:

> there exists one hyperplane that correctly separates **every point of every manifold** according to the randomly assigned \(+/-\) labels

## What is $p_n$

They repeatedly do:
$$
\boxed{ \text{random dichotomy }y + \text{random projection }\Pi_n }
$$
then ask:
$$
\boxed{\text{separable or not?}}
$$
So:
$$
p_n = \Pr[\text{success in }n\text{ dimensions}]
$$
Example:
Do 1000 random trials at $n=5$. Suppose 730 are separable.
Then: $p_5\approx0.73$

Suppose
$p_N = 1$ (\*) the simulated capacity of $\{M_i\}_{i∈[P ]}$ is defined as
$$
\alpha_{\mathrm{sim}} := \frac{P}{\sum_{n \in [N]} (1 - p_n)}.
$$
*ASSUMPTION
Imagine empirically we obtain:

$p_1=0.20 , p_2=0.70 , p_3=1.00$

Interpretation:

In 1D, only 20% of random projection+dichotomy combinations work.

In 2D: 70% work.

In the full 3D space: 100% work.

Hence their assumption:
	$p_N=1$
Here:
	$p_3=1$

so $\alpha_{\mathrm{sim}}$ is the manifold packability ~ how many manifolds/classes can we separate here

$$
\alpha_{\text{sim}}=\frac{P}{\sum_{n\in[N]}(1-p_n)}
$$

For $P=4$ and $p=(0.20,0.70,1)$:

$$
\sum_{n=1}^{3}(1-p_n)=0.8+0.3+0=1.1
$$

Therefore:

$$
\boxed{\alpha_{\text{sim}}=\frac{4}{1.1}\approx3.64}
$$
### Intuition: What does $\alpha_{\text{sim}}$ mean?

The denominator measures the accumulated failure probability across dimensions:

$$
\sum_n(1-p_n)
$$

Here, $1-p_n$ is the probability that the manifolds are **not linearly separable** in dimension $n$.

**1. Tangled manifolds → Low capacity**

If separability requires many dimensions, failure probabilities remain high:

$$
p_1\approx p_2\approx p_3\approx 0
$$

Large denominator $\Rightarrow$ small $\alpha_{\text{sim}}$.

**2. Untangled manifolds → High capacity**

If manifolds become separable in fewer dimensions:

$$
p_1=0.7,\quad p_2=0.95,\quad p_3=1
$$

Small denominator $\Rightarrow$ large $\alpha_{\text{sim}}$.

**Interpretation (packability):**

$$
\boxed{\alpha_{\text{sim}}\sim
\frac{\text{number of manifolds}}
{\text{dimensions required for separation}}}
$$

High capacity means many manifolds can be packed into relatively few dimensions while preserving linear separability of random dichotomies.

**Connection to feature learning:**

$$
\boxed{
\text{Feature learning}
\rightarrow \text{Manifold untangling}
\rightarrow p_n\uparrow\text{ at smaller }n
\rightarrow \alpha_{\text{sim}}\uparrow
}
$$

D::
	$\alpha_{\text{sim}}$ is basically a measure for the current feature learning (state of the model) based on the manifolds in hand to represent how many manifolds we can pack into this dimension;
		we calced $p_n$ at the top to calc is this dichotomy for manifold is packable in dim=n or not; then we aggregate the $p_n$s to see how many of these manifolds we can put here

notes:
- how projected from $R^N$ to $R^n$ : literally random projections $\Pi_n$
- how they assign labels +-1 : randomly ( i think they do it for all the $2^P$ permutations)
- D:: ~~what separate them (the $\theta$) is the learned weights, we untangle after learning at first they are tangled, the neural representations become untangled after learning and what separate them are the weights/parameters?~~
	- Q:: is $\theta$ the learned weights? → NO (the struck-out D:: above was wrong)
		- wtf is $\theta$: a throwaway hyperplane fitted fresh for each trial (one random projection $\Pi_n$ + one random dichotomy $y$), used only to test "separable or not?", then discarded. It's the measuring tool, not part of the network
		- where are the learned weights: $W$ (hidden layer) makes $h(x)=\sigma(Wx)$, i.e. training moves the **points** → untangles the manifolds. The readout $a$ is the network's own separator, but capacity never uses it
		- so: learned weights create the geometry, $\theta$ only measures it (untangled manifolds → a random $\theta$-test succeeds more often at small $n$ → $\alpha_{\text{sim}}\uparrow$)

$\boxed{ \alpha_{\text{sim}} = \text{how many class manifolds you can “fit” per effective dimension while still keeping random binary splits separable} }$
So:

$\boxed{ \alpha_{\text{sim}}=5 }$

means much better packability than

$\boxed{ \alpha_{\text{sim}}=1. }$

The intuition is:

$100\text{ manifolds in }20\text{ useful dimensions}$

is a much more efficiently untangled representation than

$100\text{ manifolds needing }100\text{ dimensions}$

$\alpha_{\text{sim}}$ is conceptually beautiful but computationally awful
imagine: N=512, 1000 random trials per n That's roughly $512*1000$

That's the **real reason** they introduce $\alpha_M$

They want:
$\boxed{ \alpha_{\rm sim} \quad\longrightarrow\quad \alpha_M }$

where $\alpha_M$ is:

1. much easier to estimate,
2. mathematically analyzable,
3. almost the same quantity at large $N$:
$$
 \boxed{ \lvert\alpha_{\rm sim}-\alpha_M\rvert = O(1/N). }
$$

$$
\alpha_M^{-1}
=
\frac{1}{P}
\mathbb{E}_{y,t}
\left[
\max_{s_i\in M_i}
\left\|
\operatorname{proj}_{\operatorname{cone}(\{y_is_i\})}t
\right\|_2^2
\right]
$$

**Intuition:** How much of a random direction $t$ gets caught by the geometry of the manifolds?

The projection measures geometric interference, which determines how difficult the manifolds are to pack and linearly separate.

$$
\boxed{
\text{Strong geometric interference}
\Rightarrow \text{Large projection}
\Rightarrow \alpha_M^{-1}\uparrow
\Rightarrow \alpha_M\downarrow
}
$$

**Takeaway:** Greater geometric interference means lower manifold capacity (packability).

$$
\boxed{ \underbrace{\alpha_{\rm sim}}_{\substack{\text{intuitive}\\\text{expensive}}} \approx \underbrace{\alpha_M}_{\substack{\text{ugly}\\\text{analytically tractable}}} \rightarrow \underbrace{\text{radius/dimension/alignment}}_{\text{interpretable geometry}} }
$$

> [!note] GLUE — Geometry Linked to Untangling Efficiency
> **Paper:** Chou et al. (2025), *Feature Learning beyond the Lazy–Rich Dichotomy*
>
> **Core idea:** Manifold capacity measures how easily class manifolds can be separated. GLUE examines their geometry to understand **how feature learning changes that separability**.
>
> $$
> \boxed{
> \text{Manifold capacity: how much untangling?}
> }
> $$
>
> $$
> \boxed{
> \text{GLUE: what geometric changes accompanied it?}
> }
> $$
>
> GLUE characterizes five geometric properties:
>
> $$
> D_M,\quad R_M,\quad \rho_M^c,\quad \rho_M^a,\quad \psi_M.
> $$

> [!note] 1. Anchor Points — The Foundation
> Each class manifold $M_i$ is a convex region containing the representations of class $i$.
>
> Instead of treating every point as equally important, the mean-field construction identifies **anchor points**: support-vector-like points that are geometrically relevant to a particular random separation probe.
>
> For each probe:
>
> - Sample a random dichotomy $y\in\{-1,+1\}^P$: one binary label per manifold.
> - Sample a random Gaussian vector $t\sim\mathcal N(0,I_N)$.
> - Solve the geometric optimization to obtain an anchor point $s_i(y,t)\in M_i$ for each manifold.
>
> **Important:** The anchor points themselves are not randomly sampled. The probes are random; the anchor points are selected by optimization.
>
> For example, if the cat manifold is a triangle, different probes might select different corners or boundary locations:
>
> $$
> s_{\mathrm{cat}}(y_1,t_1)=A,\qquad
> s_{\mathrm{cat}}(y_2,t_2)=C,\qquad
> s_{\mathrm{cat}}(y_3,t_3)=A.
> $$
>
> Repeating the process produces a **distribution of anchor points**. Some locations may be selected more frequently than others. The purpose is not to reconstruct every corner of the manifold, but to characterize the geometry relevant to capacity.

> [!note] 2. Center and Axis — Decomposing an Anchor Point
> The paper defines the center of manifold $i$ as the expected anchor point:
>
> $$
> \boxed{
> s_i^0=\mathbb E_{y,t}[s_i(y,t)]
> }
> $$
>
> This is the **anchor-based center**, not necessarily the ordinary mean of all examples belonging to the class.
>
> The axis part is the deviation of a selected anchor from that center:
>
> $$
> \boxed{
> s_i^1(y,t)=s_i(y,t)-s_i^0
> }
> $$
>
> Therefore:
>
> $$
> s_i(y,t)=s_i^0+s_i^1(y,t).
> $$
>
> **Example:** Suppose the center is $s_i^0=(5,5)$ and a particular anchor is $s_i=(7,4)$. Then:
>
> $$
> s_i^1=(7,4)-(5,5)=(2,-1).
> $$
>
> The axis vector points from the center toward the selected anchor:
>
> $$
> \boxed{
> s_i^0=\text{location},\qquad
> s_i^1=\text{deviation from that location}.
> }
> $$

> [!note] 3. Manifold Radius — How Much Does It Spread?
> The approximate radius measure is:
>
> $$
> R_M\approx
> \mathbb E_{y,t}
> \left[
> \frac1P\sum_{i=1}^P
> \frac{\|s_i^1(y,t)\|_2^2}
> {\|s_i^0\|_2^2}
> \right].
> $$
>
> For one manifold, the ratio compares:
>
> $$
> \underbrace{\|s_i^1\|_2^2}_{\text{variation around the center}}
> \Big/
> \underbrace{\|s_i^0\|_2^2}_{\text{center signal}}.
> $$
>
> **Example:** Suppose two manifolds have centers of norm $10$.
>
> - Manifold A: typical axis length $1$, giving $1^2/10^2=0.01$.
> - Manifold B: typical axis length $8$, giving $8^2/10^2=0.64$.
>
> Manifold B has substantially more variation relative to its center signal.
>
> $$
> \boxed{
> R_M=\text{relative within-manifold spread}
> }
> $$
>
> **Caution:** This is a relative, anchor-based measure. Decreasing $R_M$ does not necessarily mean the absolute size of every manifold decreased; its center magnitude may also have changed.

> [!note] 4. Manifold Dimension — How Many Directions Does It Vary Along?
> The approximate dimension formula is:
>
> $$
> D_M\approx
> \mathbb E_{y,t}
> \left[
> \frac1P\sum_{i=1}^P
> \left(
> \frac{
> \langle s_i^1(y,t),t\rangle
> }{
> \|s_i^1(y,t)\|_2
> }
> \right)^2
> \right].
> $$
>
> **Intuition:** A manifold might occupy a 512-dimensional representation space but vary mainly along only a few independent directions.
>
> - A long, thin line has approximately one direction of variation.
> - A flat disk has approximately two.
> - A more complex cloud may vary across many directions.
>
> $D_M$ measures the **effective dimensionality of the anchor-based manifold variation**, not the number of neurons in the layer.
>
> ### Why the dot product with $t$?
>
> The random Gaussian vector $t$ probes the manifold. The axis $s_i^1(y,t)$ describes how the selected anchor deviates from the center.
>
> Their dot product asks:
>
> $$
> \boxed{
> \langle s_i^1,t\rangle
> =
> \text{how strongly the selected variation responds along }t
> }
> $$
>
> For example, with $t=(1,0)$:
>
> $$
> s^1=(3,0)
> \Rightarrow
> \langle s^1,t\rangle=3,
> $$
>
> whereas:
>
> $$
> s^1=(0,3)
> \Rightarrow
> \langle s^1,t\rangle=0.
> $$
>
> The first axis responds horizontally; the second is perpendicular to the probe.
>
> ### Why divide by $\|s_i^1\|$?
>
> Without normalization, a longer axis automatically produces a larger dot product, even if its direction is identical.
>
> Suppose:
>
> $$
> s_A^1=(10,0),\qquad
> s_B^1=(1,0),\qquad
> t=(1,0).
> $$
>
> Their unnormalized responses are $10$ and $1$. But both axes point in exactly the same direction.
>
> After normalization:
>
> $$
> \frac{\langle s_A^1,t\rangle}{\|s_A^1\|}=1,
> \qquad
> \frac{\langle s_B^1,t\rangle}{\|s_B^1\|}=1.
> $$
>
> **The division removes the axis-length factor**, helping distinguish directional structure from radius. It does not normalize $t$, whose Gaussian magnitude remains part of the measure.
>
> ### Why does this relate to dimension?
>
> **The crucial fact is that $s_i^1$ depends on $t$.** Different probes can select different anchor points and therefore different variation directions.
>
> In an idealized case where a manifold varies in a $d$-dimensional subspace $S$, its response to $t$ follows the component of $t$ available within $S$:
>
> $$
> \operatorname{Proj}_S t.
> $$
>
> For standard Gaussian $t$:
>
> $$
> \mathbb E_t\|\operatorname{Proj}_S t\|_2^2=d.
> $$
>
> For example, if $S$ spans three orthogonal directions:
>
> $$
> \mathbb E[t_1^2+t_2^2+t_3^2]
> =1+1+1=3.
> $$
>
> This illustrates why random directional responses can reveal effective dimension. **The actual GLUE measure is more complicated:** anchor selection depends on the entire geometric optimization, so $D_M$ need not equal an integer or the exact dimension of a linear subspace.
>
> $$
> \boxed{
> R_M=\text{how far the manifold spreads relative to its center}
> }
> $$
>
> $$
> \boxed{
> D_M=\text{how many effective directions its variation occupies}
> }
> $$

> [!note] 5. Center Alignment — Do Different Class Centers Point Similarly?
> $$
> \rho_M^c=
> \frac{1}{P(P-1)}
> \sum_{i\ne j}
> \lvert\langle s_i^0,s_j^0\rangle\rvert.
> $$
>
> This compares the centers of **different manifolds**.
>
> For example:
>
> $$
> s_1^0=(1,0),\qquad
> s_2^0=(0,1)
> $$
>
> have zero dot product: their center directions are orthogonal.
>
> But:
>
> $$
> s_1^0=(1,0),\qquad
> s_2^0=(0.9,0.1)
> $$
>
> have a large positive dot product: their directions are similar.
>
> $$
> \boxed{
> \rho_M^c=\text{alignment between different class centers}
> }
> $$
>
> **Important:** The displayed formula uses absolute dot products, not cosine similarity. Consequently, center magnitudes also affect the numerical value.

> [!note] 6. Axis Alignment — Do Different Manifolds Vary Along Similar Directions?
> $$
> \rho_M^a=
> \frac{1}{P(P-1)}
> \sum_{i\ne j}
> \mathbb E_{y,t}
> \left[
> \lvert\langle s_i^1(y,t),s_j^1(y,t)\rangle\rvert
> \right].
> $$
>
> Here we compare the **variation axes** of different manifolds under the same random probe.
>
> For example, suppose cat and dog representations both vary primarily along a common lighting-related direction. Their axes may be strongly aligned.
>
> If cat variation uses one representation direction while dog variation uses an approximately orthogonal direction, axis alignment is lower.
>
> $$
> \boxed{
> \rho_M^a=\text{alignment between different manifolds' variation axes}
> }
> $$
>
> Unlike center alignment, this describes **how classes vary internally**, rather than where their centers are located.
>
> As with center alignment, the unnormalized dot products also depend on axis lengths.

> [!note] 7. Center–Axis Alignment — Does One Class's Variation Align With Another Class's Center?
> $$
> \psi_M=
> \frac{1}{P(P-1)}
> \sum_{i\ne j}
> \mathbb E_{y,t}
> \left[
> \lvert\langle s_i^0,s_j^1(y,t)\rangle\rvert
> \right].
> $$
>
> This compares:
>
> - the center of manifold $i$;
> - the variation axis of a **different** manifold $j$.
>
> For example, suppose the cat center points vertically in representation space. If the dog manifold also varies primarily along that vertical direction, center–axis alignment is relatively high.
>
> If the dog's variation is perpendicular to the cat center direction, the corresponding dot product is small.
>
> $$
> \boxed{
> \psi_M=
> \text{cross-alignment between class centers and other classes' variation axes}
> }
> $$
>
> This can reveal geometric relationships that center–center and axis–axis comparisons miss.

> [!important] The Entire GLUE Picture
> Imagine each class manifold as an ellipse in representation space.
>
> **Within one manifold:**
>
> $$
> \boxed{
> R_M:\text{ relative size of the ellipse}
> }
> $$
>
> $$
> \boxed{
> D_M:\text{ effective number of directions it spreads along}
> }
> $$
>
> **Across different manifolds:**
>
> $$
> \boxed{
> \rho_M^c:\text{ center–center alignment}
> }
> $$
>
> $$
> \boxed{
> \rho_M^a:\text{ axis–axis alignment}
> }
> $$
>
> $$
> \boxed{
> \psi_M:\text{ center–axis alignment}
> }
> $$
>
> These measures help distinguish different **geometric strategies of feature learning**. Two networks might achieve similar manifold capacities while arriving at different geometries: one might reduce within-class spread, another might compress variation into fewer directions, and another might reorganize relationships between class manifolds.
>
> **Research caution:** These quantities describe the geometry associated with feature learning. They do not, by themselves, establish the optimization mechanism that caused the changes, and none of their individual trends guarantees better generalization.

D::

|**Metric**|**Name**|**Geometric Meaning**|**Shift for αM↑**|
|---|---|---|---|
|$R_M$|Effective Radius|Noise-to-signal ratio; manifold compactness relative to center separation|$R_M \downarrow$|
|$D_M$|Effective Dimension|Degrees of freedom of within-manifold variations|$D_M \downarrow$|
|$\rho_M^c$|Center Alignment|Correlation between manifold centroid locations|$\rho_M^c \downarrow$|
|$\rho_M^a$|Axis Alignment|Correlation between manifold subspace variation axes|$\rho_M^a \uparrow$|
|$\psi_M$|Center-Axis Alignment|Cross-correlation between manifold centroids and axes of other manifolds|Non-monotonic|

![[img18.png]]

D:: During feature learning, task-relevant manifolds can become more untangled, which is reflected by increased manifold capacity. Lower effective manifold radius and dimension, and generally lower center alignment, increase packability. However, the different GLUE quantities do not all have one universal monotonic direction; different rich-learning strategies can reach higher capacity through different geometric changes.

$$
\boxed{ \text{each weight barely moves} + \text{millions of weights move coherently} \Rightarrow \text{prediction can change a lot} }
$$
That is one mechanism.

There is an even cleaner way to see it: **random-feature learning**.

feature map changes a little != the predictor changes a little
representation quality != representation change

manifolds are more untangled when training is richer and capacity correctly tracks the degree of feature learning
D::
	rich = explicitly more feature/representation movement = implicitly more feature learning ~= better feature learning BUT != generalization or better result
	lazy = explicitly less feature/representation movement = implicitly less feature learning or random-feature learning ~= worse feature learning BUT != memorizing or bad test result
	~= correlated with / tends to go with, not logically equivalent,

![[img19.png]]

D:: same acc but richer-learning=> more weight-change ofc => more manifold-capacity(what they offer)=> more rep-label alignment

rep-label alignment: for same label/category/class the network representation is more similar

higher rep-label alignment!=better feature learning
higher rep-label alignment∼=better task-relevant feature organization

D::
	η ↑
	→ stronger injection of the true task signal β*
	→ richer task-relevant feature learning
	→ manifold capacity αM ↑
	→ in this theoretical setup, prediction accuracy ↑
D::
	more η
	→ more true signal learned
	→ richer features
	→ more untangled / higher-capacity manifolds
	→ higher accuracy

BUT only in this teacher–student one-step theoretical setup.

D::
	manifold capacity ↑
	~= more task-relevant structure / more useful features for the current task
	~= better task-relevant feature learning

BUT != universally better representation / OOD / transfer / generalization

> [!note] Figure 4b — Wealthy vs Poor Initialization
> The key distinction is:
>
> $$
> \boxed{
> d=\text{ambient input dimension}
> }
> $$
>
> versus
>
> $$
> \boxed{
> D=\text{intrinsic dimension of each class manifold}
> }
> $$
>
> These are not the same thing.
>
> My intuition that “12 feature columns can be better than 8” concerns increasing the ambient/input dimension $d$, which can help if the additional features contain useful signal.
>
> Figure 4b instead varies the **intrinsic within-class manifold dimension** $D$ while keeping the ambient space fixed.
>
> Their synthetic manifold is approximately:
>
> $$
> M_i=
> \left\{
> u_i^0
> +
> R\sum_{j=1}^{D}s_j u_j
> +
> \epsilon v
> \right\}.
> $$
>
> Here, $D$ measures how many independent directions a class manifold spreads along.
>
> $$
> D=1
> \Rightarrow
> \text{roughly line-like class manifold}
> $$
>
> while
>
> $$
> D=4
> \Rightarrow
> \text{class varies along four independent within-class directions}.
> $$
>
> These extra dimensions are **within-class variation**, not additional useful predictive features.
>
> Therefore, in this constructed experiment:
>
> $$
> \boxed{
> D\uparrow
> \Rightarrow
> \text{more within-class variation}
> \Rightarrow
> \text{harder initial geometry}
> \Rightarrow
> \alpha_M(0)\downarrow
> }
> $$
>
> This is why they call:
>
> $$
> D\text{ small}\Rightarrow\text{wealthy initialization}
> $$
>
> and
>
> $$
> D\text{ large}\Rightarrow\text{poor initialization}.
> $$
>
> Here, **wealth** means how much task-relevant structure is already present in the representation before training.
>
> ---
>
> **Important distinction: initial wealth vs learned improvement**
>
> We should separate:
>
> $$
> \boxed{
> \alpha_M(0)
> =
> \text{quality / wealth of the initial representation}
> }
> $$
>
> from
>
> $$
> \boxed{
> \Delta\alpha_M
> =
> \alpha_M(T)-\alpha_M(0)
> =
> \text{capacity gained during training}
> }
> $$
>
> Figure 4b plots capacity across training, so it gives both.
>
> Roughly:
>
> - $D=1$ wealthy initialization: starts around $1.15$, ends around $1.22$.
> - $D=4$ poor initialization: starts around $0.55$, ends around $0.78$.
>
> Therefore:
>
> $$
> \boxed{
> \text{poorer initialization}
> \Rightarrow
> \text{lower }\alpha_M(0)
> \text{ but potentially larger }\Delta\alpha_M
> }
> $$
>
> ---
>
> H:: A poorer / higher-dimensional initial manifold may have lower initial capacity but more room, or possibly easier directions, for training to untangle.
>
> However, Figure 4b does **not** yet establish:
>
> $$
> D\uparrow
> \Rightarrow
> \text{faster/easier untangling}.
> $$
>
> A larger capacity gain could simply happen because the poorer representation starts further behind.
>
> To test the stronger hypothesis, compare something like:
>
> $$
> \frac{d\alpha_M}{dt}\Big|_{t\approx0}
> $$
>
> or the time required to achieve the same fixed capacity gain across different initial $D$.
>
> So the clean decomposition is:
>
> $$
> \boxed{
> \text{initial wealth }=\alpha_M(0)
> }
> $$
>
> versus
>
> $$
> \boxed{
> \text{learned untangling }=\Delta\alpha_M
> }.
> $$

![[img20.png]]
a) clustering stage (initial manifold compression)
b) structuring stage (increasing alignment)
C) separating stage (decreasing alignment to push manifolds
apart)
D) final stabilizing stage (further reducing center alignment)

D:: after:
	reduce in radius and dimension; then for further compactness increase radius(IN LOWER DIMENSION) and the alignments

H:: A poorer / higher-dimensional initial manifold may have lower initial capacity but more room, or possibly easier directions, for training to untangle.
	A:: after:
		why should it be like this? cause wealthier initialize mean less "Intrinsic dimension" per manifold (kind ~= easier task-feature relation) so not the "OUTPUT IS BETTER" but "THE GAIN IS BIGGER" in a poor initialization
![[img22.png]]
at C shows is (not necessarily my hypothesis):
$$
\boxed{ \text{poorer initialization} \Rightarrow \text{larger capacity gain during training} }
$$

## Experiment: Richness of Feature Learning vs. Transferability

> [!question] Research Question
>
> **Does richer feature learning always produce better transferable representations?**
>
>

### 1. Source Task Training ([[Datasets, Models and Phenomena#CIFAR-10|CIFAR-10]])

Train a family of **[[Datasets, Models and Phenomena#VGG-11|VGG-11]]** networks on CIFAR-10 while systematically varying the richness of representation learning using the inverse output-scaling hyperparameter $\bar{\eta}$:

$$
\bar{\eta} \uparrow \implies \text{richer feature learning}
$$

This establishes a controlled continuum across learning regimes:

$$
\text{Lazy / NTK} \longrightarrow \text{Moderately Rich} \longrightarrow \text{Ultra-Rich}
$$

### 2. Feature Extraction & Freezing

- Extract the **$512$-dimensional penultimate layer** representation vector ($z \in \mathbb{R}^{512}$).
- **Freeze** representation weights $\Theta_{\text{backbone}}$ completely so downstream evaluations isolate representation quality from optimization dynamics.

### 3. Downstream Transfer & Robustness Probes

Train a new **linear readout** ($W_{\text{probe}} \in \mathbb{R}^{C \times 512}$) on top of the frozen representations:

> [!formula] Linear Evaluation Pipeline
>
>
>
> $$
> \boxed{\text{CIFAR-10 Training} \xrightarrow{\text{freeze}} z \in \mathbb{R}^{512} \xrightarrow{\text{linear probe}} \text{Target Task Performance}}
> $$

#### Target Evaluation Sets

- **Cross-Task Generalization ([[Datasets, Models and Phenomena#CIFAR-100|CIFAR-100]]):**

    Evaluates whether the learned features generalize semantically to finer-grained, unseen classes beyond the source task distribution.
- **Corruption Robustness ([[Datasets, Models and Phenomena#CIFAR-10-C|CIFAR-10-C]]):**
    Evaluates out-of-distribution (OOD) feature stability and noise resilience across systematic visual corruptions.

D:: OOD transfer vs richness is non-monotonic.

Going from **lazy → moderately rich** learning improves CIFAR-100 transfer:

$$
\text{more task-relevant feature learning}
\Rightarrow
\text{better transferable features}
\Rightarrow
\text{OOD accuracy} \uparrow
$$

But making training **ultra-rich** reverses this:

$$
\text{ultra-rich feature learning}
\Rightarrow
\text{representation becomes too specialized to CIFAR-10}
\Rightarrow
\text{CIFAR-100 linear-probe accuracy} \downarrow
$$

**Punchline**

$$
\boxed{
\text{ultra-rich learning can over-specialize the representation}
}
$$

So:

$$
\boxed{
\text{more richness helps OOD generalization up to a point, but too much richness hurts it}
}
$$

This is specifically about **OOD / transfer generalization**, not a universal statement about all generalization.

D:: after:
	ultra-rich regime over focus on the task-features like the breed of the cats in the data set and not all cats so it later on messes with cat detection (OOD Generalization)

---
POST::
1. What did they actually establish?
	they established the rich-lazy notation/dichotomy for me, and they proceeded to link it to 1 parameter movement 2 task-relevant random-kernel feature representation/learning 3 they said that there is more to it 4 and introduced manifolds and a framework to study them 5 a notation of capacity for how many of the in hand manifold we can pack into our feature representation in hand 6 a bridge between capacity and the corresponding geometry of this manifolds 7 and at the end the evolution of this geometry while learning in both lazy and rich regimes
2. What do I think it means?
	rich->more param movement->task-related feature learning->not necessarily better feature representation-> sometimes better presentation and that implicitly improve generalization and OOD
3. What remains unproven / questionable?
	Q:: what if there isn't task-related features in this setup what if we enforce rich and lazy to see what happens?
	Q:: what is the relation between rich-lazy learning and phase-change and C:: [[Datasets, Models and Phenomena#Grokking|Grokking]]
	Q:: idk you suggest one while reading this claude
4. What changed in my world model?
	notation of rich and lazy, we can have lazy models memorize, we can have rich models memorize and vice-versa, a not very strong acceptance on my Hypothesis that rich learning->better learning -> generalization but they do not say that just contribute to it in a way

actual lenses : `lens/representation` `lens/geometry` `lens/emergence`

---
