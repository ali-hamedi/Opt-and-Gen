---
tags: [ml]
---

KERNEL SMTH = NULL SPACE SMTH

---


### OBJECTIVE LANDSCAPE (LOSS LANDSCAPE):
Training a neural network to model a given dataset entails several steps. First, the network designerchooses a loss function and a network architecture for a given dataset. The architecture is then initialized by populating its weights with random values drawn from some distribution. Finally, the network is trained by adjusting its weights to produce a loss as low as possible. We can think of the training procedure as traversing some path along an objective landscape. 
<br>Consider a network parameterized by D weights. We can picture its associated objective landscape as a set of “hills and valleys” in D dimensions, where each point in RD corresponds to a value of the loss.
<br>The paper says **objective landscape** because they want a slightly broader term: in supervised learning it may literally be a loss, but in RL or other optimization problems the objective could be reward or some other scalar criterion.

So:
$$
\boxed{  
\text{loss landscape} ⊆ \text{objective landscape terminology​}
}
$$


---

## Saddlepoints

![[img59.png]]
saddlepoints: structures which are “valleys” along a multitude of dimensions with “exits” in a multitude of other dimensions ^dauphin-saddles

---

### Basin of attraction

basin of attraction: a region in weight space where gradient descent converges to the same minimum regardless of small perturbations.

Source: [[LTH]]

---

### Energy barrier

*and the loss increase on the path between two solutions is often referred to as <u>(energy) barrier</u>* #terminology

***Barrier Example:** If Models A and B both have 10% error, blending their weights 50/50 reveals the barrier. A 90% midpoint error means a high barrier (0.80 spike) where representations break, while a 10% midpoint error means a zero barrier where direct weight averaging works perfectly.*

Source: [[PERMUTATION INVARIANCE IN LMC]]

---

### Readout weights

$$
a\in\mathbb R^N  
$$

(a) is the **weight vector of the final/readout layer**, mapping the (N)-dimensional hidden representation to the output.

For a 2-layer NN:  
$$
x\xrightarrow{W_1}h\xrightarrow{a}y  
$$

- (W_1): weights producing the hidden representation
- (a): readout/output weights   

For multiple outputs, the readout is generally a matrix ($W_2$), e.g. ($W_2\in\mathbb R^{10\times100}$) for (100) hidden units and (10) outputs. Thus (a) is specifically the **readout weight vector** in the paper's notation, not universally “layer (n)'s weights.”


---
### Convex hull

Suppose one class has representation points

$$
z_1=(1,1),\qquad z_2=(3,1),\qquad z_3=(2,3).
$$

Their convex hull is the **filled triangle** connecting them:

$$
\operatorname{conv}\{z_1,z_2,z_3\}
=
\left\{
\sum_j \lambda_j z_j:
\lambda_j\ge0,\;
\sum_j\lambda_j=1
\right\}.
$$

So it contains every weighted average of the observed points, e.g.

$$
\frac13z_1+\frac13z_2+\frac13z_3
=
\left(2,\frac53\right).
$$

The weighted averages are **not assumed to be real cat examples**; they are synthetic points used to fill the smallest convex region containing the observed representations.

Intuition: put nails at the representation points, stretch a rubber band around them, and fill everything inside.

$$
\boxed{
M_i=\operatorname{conv}\{\Phi(x):x\in X_i\}
}
$$

means: take all representations of class $i$ and replace the finite point cloud by its filled convex envelope.

---
### Circuit

In mechanistic interpretability, a **circuit** is a specific **computational subgraph** within a neural network that implements a human-understandable algorithm.
It consists of two core components:
1. **Features (Nodes):** Interpretable directions in the network's activation space (e.g., a "base-10 number" feature).

2. **Weights (Edges):** The specific connections routing information between these features.

Source: [[EXPLAIN GROKKING CIRCUIT EFFICIENCY]]

---
### Mechanistic interpretability

#terminology #big-idea #foundation
Mechanistic interpretability is the field of reverse-engineering neural networks. It aims to break down black-box models into human-understandable features, circuits, and algorithms, similar to decompiling software code.

Source: [[EXPLAIN GROKKING CIRCUIT EFFICIENCY]]

---
### Deep linear network

"Linear" = **no nonlinearity between layers**. The model is

$$
y=W_2W_1x.
$$

Collapsed, it's one matrix $W=W_2W_1$, so the **function is linear**. But the **training isn't**, because the weights multiply each other: the gradient for $W_1$ depends on $W_2$ and vice versa. That coupling makes the learning curves nonlinear.

$$
\frac{\partial L}{\partial W_1}=W_2^T\,(\text{error})\,x^T,
\qquad
\frac{\partial L}{\partial W_2}=(\text{error})\,(W_1x)^T.
$$

**Tiny example (scalar, target product = 1):**

$$
\begin{array}{c|c|c}
 & \text{shallow: }y=wx & \text{deep: }y=w_2w_1x\\
\hline
\text{gradient flow} & \dot w=1-w & \dot w_1=(1-w_1w_2)\,w_2,\;\; \dot w_2=(1-w_1w_2)\,w_1\\
\text{product }u & u=w & u=w_1w_2,\;\;\dot u=2u(1-u)\;(\text{balanced init})\\
\text{curve} & \text{exponential: fast start, no plateau} & \text{sigmoid: long plateau, then a sudden drop}
\end{array}
$$

Starting from a small init ($u_0=10^{-4}$), the deep model sits on a plateau for $\approx\tfrac12\ln(1/u_0)\approx4.6$ time units and then learns almost all at once. **Same function class, completely different dynamics.**

> small weights -> small gradients for each other -> slow start; once they grow, they speed each other up -> sudden jump.

**Research context: [Saxe, McClelland & Ganguli 2014](https://arxiv.org/abs/1312.6120)**
- Exact solutions of these dynamics: the network learns the input–output correlation **one singular mode at a time**. A mode with singular value $s$ takes about $\frac1s\ln(\cdot)$ to learn, so strong modes come first and weak ones last. The result is **stage-like learning**: plateaus, then drops, in order of strength.
- Contrast with a fixed kernel ([[NTK]] section 5): there each direction decays smoothly, $e^{-\lambda t}$, with no plateau. The plateau comes from the **multiplicative coupling**, which needs **small init**. Large init makes deep linear nets behave lazily (kernel-like). Small init makes them rich ([[FEATURE LEARNING BEYOND LAZY-RICH]]).
- Implicit bias: deeper factorizations prefer **low-rank** solutions (Arora et al. 2019, deep matrix factorization). The weak modes are the last to be learned, so stopping early leaves them out.
- Why people use it: it's the simplest model with **nonlinear learning dynamics** that you can still solve by hand. It's a toy for phase changes / sudden learning ([[EXPLAIN GROKKING CIRCUIT EFFICIENCY]]) and for superposition dynamics ([[TMS]], which cites Saxe).

Seen in: [[TMS]], [[GEOMETRY OF GENERALIZATION]]

---

### Feature vector vs activation

**The key distinction:**

$$W\in\mathbb{R}^{m\times n},\qquad x\in\mathbb{R}^n,\qquad h=Wx$$

The **columns of (W)** are the model's learned **feature vectors / feature representations** in the $m$-dimensional hidden space:

$$W=[W_1,W_2,\ldots,W_n]$$

so each

$$W_i\in\mathbb{R}^m$$

represents **feature $i$ in the hidden space**.

**An input $x$ is different.** Its coordinates $x_i$ say **how active each feature is in this particular example**. Passing it through $W$ produces the example's hidden representation:

$$h=Wx=\sum_{i=1}^{n}x_iW_i$$

So:

- $x_i$ = **activation of feature $i$ in one input**
- $W_i$ = **representation/vector of feature $i$ in hidden space**
- $h=Wx$ = **hidden representation of the whole input**

Source: [[SUPERPOSITION, MEMORIZATION, AND DOUBLE DESCENT]]
