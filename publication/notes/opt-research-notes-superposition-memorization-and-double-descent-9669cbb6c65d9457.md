---
authors: Tom Henighan, Shan Carter, Tristan Hume,Nelson Ehlage , Robert Lasenby, Stanislav Fort, Nicholas Schiefer, Christopher Olah
tags: [paper, lens/representation, lens/emergence]
---
# SUPERPOSITION, MEMORIZATION, AND DOUBLE DESCENT

PRE::

1 Why am I reading this?
more practical notation and future use-cases of superposition and relation between other phenomenon

2 What do I expect it to claim?
relation between generalization/memorization and superposition maybe a touch of Double Descent or even grokking


3 Which trench/lens question does it attack?
`lens/representation` and `lens/emergence`

---


Our investigation was limited to the infinite-data, underfitting regime. But there's reason to believe that understanding overfitting might be important if we want to succeed at mechanistic interpretability, and that superposition might be a central part of the story

We have little mechanistic understanding of what exactly is going on when deep learning models overfit or memorize examples
	- Additionally, previous work has hinted that there may be an important link between overfitting and learning interpretable features
	C:: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]


[[Double Descent]] (definition + picture moved there)


Consider the case of a language model which verbatim memorizes ->
	it's extremely inefficient – but it seems like a perfect candidate for superposition, since each case is mutually exclusive and can't interfere


In this note, we offer a very preliminary investigation of training the same toy models in our previous paper on limited datasets. Despite being extremely simple, the toy model turns out to be a surprisingly rich case study for overfitting. In particular, we find the following:
	C:: [[TMS]]

- Overfitting corresponds to <span style="color:teal">storing data points</span>, rather than features, in superposition.
- Depending on dataset size, our models fall into two different regimes: an  <span style="color:#FA2A55">overfitting regime</span> (characterized by storing data points in superposition), and a  <span style="color:#FA2A55">generalizing regime</span> (characterized by storing features in superposition).
- We observe <span style="color:gold">double descent</span> as the model transitions between these regimes

## Experiment setup

We hypothesize that real neural networks perform operations in a sparse, high-dimensional “feature” space, but these features are difficult for us to see directly because they’re stored in superposition


we attempt to simulate this feature space using synthetic input vectors $x$ which are sparse, high-dimensional, and non-negative

$x\in\mathbb R^n$ is a $n=10,000$ dimensional vector. We let individual features $x_i=0$ with probability $S=0.999$ , but otherwise uniformly distributed between $[0,1]$ .


However in contrast to our previous work, we then rescale $x$ such that $\lVert x\rVert^2=1$ :
	1. One could instead untie model weights $W$ and $W_{up}\neq W^T$ to achieve this, though the resulting $h_i$ will generally have different lengths, and so not quite form perfect T-gons. Untied weights like this are likely a more faithful representation of most real neural networks.
	2. in the limit of very large n, one should expect training examples $x_i$ to have equal norms thanks to the central limit theorem.

> [!note]
>
> ### Tied vs. Untied Weights
>
> **Tied:** the decoder is forced to use the transpose of the encoder:
>
> $$x \xrightarrow{W} h \xrightarrow{W^T} x'$$
>
> $$W_{\mathrm{up}} = W^T$$
>
> **Untied:** encoder and decoder are independent:
>
> $$x \xrightarrow{W} h \xrightarrow{W_{\mathrm{up}}} x'$$
>
> $$W_{\mathrm{up}} \neq W^T$$
>
> Untying gives the decoder extra freedom to compensate for different hidden-vector lengths, so the input vectors don't need to be normalized to produce clean equal-length hidden representations.


We also consider training sets of finite size T , whereas our previous work only considered $T=\infty$ . We will use $X\in\mathbb R^{n\times T}$ to refer to the matrix of training data, where each column $X_i$ is a training data point.

Model:
$$
h=Wx
$$
$$
x'=\operatorname{ReLU}(W^Th+b)=\operatorname{ReLU}(W^TWx+b)
$$

	- Xavier-initialized
Loss:
	mean-squared reconstruction error we limit ourselves to uniform importance $I_i=1$
Dynamics:
- 50,000 full-batch updates, as opposed to mini-batch
- AdamW
- optimizer. Our learning rate schedule includes a 2,500 step linear-warmup to 1e-3, followed by a cosine-decay to zero
- Unless otherwise specified, we use a weight decay of $1e-2$ .
	C:: [[Weight Decay]]

`we'll further train multiple models with different random seeds for parameter-initialization and select the one with the lowest training loss in order to avoid local minima. However we qualitatively find these sensitivities are greatly reduced for models with m>3`

## "Datapoint Features" vs "Generalizing Features"


> [!note]
>
> ## Features vs. Hidden Vectors
>
> **The key distinction:**
>
> $$W\in\mathbb{R}^{m\times n},\qquad x\in\mathbb{R}^n,\qquad h=Wx$$
>
> The **columns of (W)** are the model's learned **feature vectors / feature representations** in the $m$-dimensional hidden space:
>
> $$W=[W_1,W_2,\ldots,W_n]$$
>
> so each
>
> $$W_i\in\mathbb{R}^m$$
>
> represents **feature $i$ in the hidden space**.
>
> ---
>
> **An input $x$ is different.** Its coordinates $x_i$ say **how active each feature is in this particular example**. Passing it through $W$ produces the example's hidden representation:
>
> $$h=Wx=\sum_{i=1}^{n}x_iW_i$$
>
> So:
>
> - $x_i$ = **activation of feature $i$ in one input**
>
> - $W_i$ = **representation/vector of feature $i$ in hidden space**
>
> - $h=Wx$ = **hidden representation of the whole input**
>

![[img54.png]]

But what happens if we train models on finite datasets instead? It turns out that the models we find will often look very messy and confusing if you try to look at them from the perspective of features, but very simple and clean if you look at them from the perspective of data point activations. #niche

If we visualize the resulting columns of $W$ , as in the previous paper, everything is "messy", forming complicated scatters of features rather than clean polygons. But if we instead visualize the training-set hidden-vectors ( $h_i=WX_i$ ), we see clean structure
![[img55.png]]

We might think of these models as operating on a different kind of feature: a <u>"single data point feature"</u> that can be used for memorization, instead of a "generalizing feature". This suggests a naive mechanistic theory of overfitting and memorization: memorization and overfitting occur when models operate on "data point features" instead of "generalizing features".


## How Do Models Change with Dataset Size?

![[img56.png]]


D:: the plot = 3 regimes over dataset size $T$:
	small $T$ → red (examples) ride $\frac{m}{T}$ → hidden vectors form a $T$-gon → **memorizing data points in superposition**
	middle $T$ → red and blue both ≈ 0 → no clean geometry → **test loss bump**
	large $T$ → 5 blue (features) jump up, rest ≈ 0 → feature pentagon → **generalizing features in superposition**
	C:: [[PERMUTATION INVARIANCE IN LMC]]
	C:: [[EXPLAIN GROKKING CIRCUIT EFFICIENCY]]

$$
\boxed{\text{data points in superposition} \rightarrow \text{nothing clean} \rightarrow \text{features in superposition}}
$$

$$
\boxed{\text{loss peaks exactly at the switch} \Rightarrow \text{double descent}}
$$

Small Data Regime:
	memorizing orthonormal training examples via $T$-gons → needs larger $W$ and $b$ as $T$ grows (see colab)
	→ matches observed behavior for $T<30$

Large Data Regime:
	once the model has enough data to generalize (the pentagon) → more data changes little
	→ matches the observed **plateau**
	oversimplified $T=\infty$ solution: $\|W\|=\sqrt5\approx2.2$ → surprisingly close to the true value (though their $b=0$ assumption was clearly unrealistic)

$$
\boxed{\text{memorizing: } \|W\|,\|b\| \uparrow \text{ with } T \qquad \text{generalizing: } \|W\| \approx \sqrt5 \text{ plateau}}
$$


![[img57.png]]

<p style="color:#FA2A55">
We find that, in toy models, memorization can be understood as models learning "single data point features" in superposition. These models exhibit double descent as they transition from this strategy of representing data points to representing features.
</p>

---

POST::
	1. What did they actually establish?
		it highlighted the notation of "features" are just inputs in the activation space, looked through double descent from another perspective and instantiated a link between superposition and learning task-specific features and generalization
	2. What do I think it means?
		a good intuition on double descent and the superposition that at first we learn data points and later on we learn features in those direction and this is the transition from memorization to generalization
	3. What remains unproven / questionable?
		the whole superposition ->learning task-specific features and generalization
	4. What changed in my world model?
		nothing much just expanded on the superposition phenomenon and the notations

---
