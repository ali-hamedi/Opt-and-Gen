---
authors: Nelson Elhage,Tristan Hume, Catherine Olsson, Nicholas Schiefer, Tom Henighan, Shauna Kravec, Zac Hatfield-Dodds, Robert Lasenby, Dawn Drain, Carol Chen, Roger Grosse, Sam McCandlish, Jared Kaplan, Dario Amodei, Martin Wattenberg,Christopher Olah
tags: [paper, lens/geometry, lens/representation, lens/emergence]
---
----

PRE::
		1. Why am I reading this?
		2. What do I expect it to claim?
		3. Which trench/lens question does it attack?

PRE::

1 Why am I reading this?


2 What do I expect it to claim?


3 Which trench/lens question does it attack?



---

~ the starting idea / light bulb is : "It would be very convenient if the individual neurons of artificial neural networks corresponded to cleanly interpretable features of the input"

~ next step : "This brings up many questions. Why is it that neurons sometimes align with features and sometimes don't?"

title expl:
toy model of superposition

the toy model:
	"small ReLU networks trained on synthetic data with sparse input features"
superposition: 
	"how and when models represent more features than they have dimensions"


<span style="color:teal">superposition allows compression beyond what a linear model would do, at the cost of "interference" that requires nonlinear filtering.</span>

BIG PICTURE:
	1 SETUP:
		Consider a toy model where we train an embedding of five features of varying importance ("Where “importance” is a scalar multiplier on mean squared error loss.") in two dimensions add a ReLU afterwards for filtering, and vary the sparsity of the features.
			Embedding part: 
				nn.Linear(5, 2, bias=False)
			then decoding part:
				h = W @ x                    # 5 -> 2
				x_hat = relu(W.T @ h + b)   # 2 -> 5
		the variying importance is: **errors on some features matter more than errors on others**. They assign each feature an importance weight, say:$I_1>I_2>I_3>I_4>I_5$
		Then the reconstruction loss is weighted:
			$L=\sum_i I_i(x_i-\hat x_i)^2$
	2 RESULT:
		the model learns to represent an orthogonal basis of the most important two features (similar to what Principal Component Analysis might give us), and the other three features are not represented. But if we make the features sparse
		![[img27.png]]introducting sparcisty:
		each feature is zero / absent on most examples.
		Example:$$x=(0.7,0.4,0.9,0.2,0.6)$$dense: many features active together.
		With high sparsity:$$x=(0,0,0.9,0,0)$$or$$x=(0,0.4,0,0,0.6)$$So:$$\boxed{\text{sparsity} \uparrow \Rightarrow \text{features co-occur less often}}$$This makes superposition useful because multiple features can share the same low-dimensional space with less interference. 

1. **Antipodal** = two feature vectors point in exactly opposite directions:

$$
v_j = -v_i
$$
2. **Interference** = because multiple features share the same limited dimensions, one feature can affect the reconstruction of another.

$$
\boxed{\text{interference}=\text{cross-talk between superposed features}}
$$


terminology:
	 They continue to explain why neurons aresometimes "monosemantic" responding to a single feature, and sometimes "polysemantic" responding to many unrelated features.


-- Key Results From Our Toy Models

In our toy models, we are able to demonstrate that:

- Superposition is a real, observed phenomenon.
- Both monosemantic and polysemantic neurons can form.
- At least some kinds of computation can be performed in superposition.
- Whether features are stored in superposition is governed by a phase change. 
- Superposition organizes features into geometric structures such as digons, triangles, pentagons, and tetrahedrons.


----


D:: Imagine an ideal network with many more neurons/dimensions, enough to give each useful feature its own clean direction:

$$
\text{feature}_1 \rightarrow e_1,\quad
\text{feature}_2 \rightarrow e_2,\quad
\dots
$$

Because features do not have to share directions, there is little interference.

But the real network is smaller. It does not have enough separate dimensions for every feature, so it packs many features into the same limited representation space:

$$
\text{many features}
\rightarrow
\text{shared limited neurons/dimensions}
$$

This sharing creates cross-talk / interference between features.

Their hypothesis is:

$$
\boxed{
\text{small dense network using superposition}
\approx
\text{much larger sparse network}
+
\text{interference noise}
}
$$

The imagined larger network is called **sparse** because each feature or circuit could have its own more dedicated units, and only a small subset of those units/features would need to be active for a given input.

So superposition may let a smaller dense network approximately simulate the feature set and computation of a much larger sparse network, but with interference introduced by packing many features into fewer dimensions.

----

In this work they often think of neural networks as having features of the input represented as directions in activation space

`It isn't obvious what kind of structure we should expect neural network representations to have. When we say something like "word embeddings have a gender direction" or "vision models have curve detector neurons", one is implicitly making strong claims about the structure of network representations.`

BUT we have "linear representation hypothesis" supported BY significant empirical findings and theoretical arguments:
- Decomposability: Network representations can be described in terms of independently understandable features.
- Linearity: Features are represented by direction.



> [!note] Feature Directions in Activation Space
> If
>
> $$
> h = Wx
> $$
>
> take
>
> $$
> x=
> \begin{bmatrix}
> 0.5\\
> 15\\
> 191\\
> 86
> \end{bmatrix}
> =
> \begin{bmatrix}
> \text{blood sugar}\\
> \text{age}\\
> \text{height}\\
> \text{weight}
> \end{bmatrix}
> $$
>
> and
>
> $$
> W=
> \begin{bmatrix}
> 0.4 & 0.1 & -0.2 & 0.3\\
> -0.2 & 0.5 & 0.1 & -0.4\\
> 0.7 & -0.3 & 0.2 & 0.1\\
> 0.1 & 0.2 & 0.6 & 0.5
> \end{bmatrix}.
> $$
>
> Each input feature corresponds to a **column of \(W\)**. For blood sugar,
>
> $$
> W_{:,1}
> =
> \begin{bmatrix}
> 0.4\\
> -0.2\\
> 0.7\\
> 0.1
> \end{bmatrix}
> $$
>
> is its direction in activation space. The first value \(0.4\) is only its effect on neuron 1; the whole column describes how blood sugar affects all four neurons.
>
> After the linear layer:
>
> $$
> h=Wx=
> \begin{bmatrix}
> -10.5\\
> 11\\
> 43.65\\
> 160.25
> \end{bmatrix}
> $$
>
> and after ReLU:
>
> $$
> \operatorname{ReLU}(h)=
> \begin{bmatrix}
> 0\\
> 11\\
> 43.65\\
> 160.25
> \end{bmatrix}.
> $$
>
> $$
> \boxed{\text{feature} \leftrightarrow \text{direction across neurons, not necessarily one neuron}}
> $$
>
> Sometimes a feature direction aligns almost exactly with one neuron axis, e.g.
>
> $$
> v_{\text{curve}}\approx(0,0,1,0),
> $$
>
> so neuron 3 alone behaves like a curve detector. Other times the feature is distributed across several neurons, e.g. \((0.4,-0.2,0.7,0.1)\).
>
> $$
> \boxed{\text{sometimes: feature} \approx \text{single neuron axis} \qquad \text{sometimes: feature} = \text{mixed direction}}
> $$

Why is it that we sometimes get this extremely helpful property, but in other cases don't? We hypothesize that there are really two countervailing forces driving this:

- Privileged Basis: Only some representations have a privileged basis which encourages features to align with basis directions (i.e. to correspond to neurons)
- Superposition: Linear representations can represent more features than dimensions, using a strategy we call superposition. This can be seen as neural networks simulating larger networks. This pushes features away from corresponding to neurons.


Empirical Phenomena:

- **Word embeddings** — semantic properties can appear as directions, enabling vector arithmetic.
- **Latent spaces** — GAN latent spaces can also contain interpretable directions.
- **Interpretable neurons** — some individual neurons respond to understandable properties.
- **Universality** — similar feature-detecting neurons can emerge across different networks.
- **Polysemantic neurons** — many neurons respond to multiple unrelated properties rather than one clean feature.

### WHAT ARE FEATURES? 
#niche

Our use of the term "feature" is motivated by the interpretable properties of the input we observe neurons

`In the context of vision, these have ranged from low-level neurons like [curve detectors and to more complex neurons like to extremely abstract neurons corresponding to and more In language models, researchers have found word embedding directions such as a male-female or singular-plural direction low-level neurons disambiguating words that occur in multiple languages, much more abstract neurons, and "action" output neurons that help produce certain words`

we consider three potential working definitions:
1 Features as arbitrary functions:
	doesn't quite seem to fit our motivations:
	` features seem to in some sense be fundamental abstractions for reasoning about the data, with the same features forming reliably across models. Features also seem identifiable: cat and car are two features while cat+car and cat-car seem like mixtures of features rather than features in some important sense`
2 Features as interpretable properties:
	But it seems important to allow for features we might not understand. `If AlphaFold discovers some important chemical structure for predicting protein folding, it very well might not be something we initially understand!`
3 Neurons in Sufficiently Large Models.
	This definition is trickier than it seems. Specifically, something is a feature if there _exists_ a large enough model size such that it gets a dedicated neuron. This creates a kind "epsilon-delta" like definition. Our present understanding – as we'll see in later sections – is that arbitrarily large models can still have a large fraction of their features be in superposition. However, for any given feature, assuming the feature importance curve isn't flat, it should eventually be given a dedicated neuron. This definition can be helpful in saying that something _is_ a feature – curve detectors are a feature because you find them across a range of models larger than some minimal size – but unhelpful for the much more common case of features we only hypothesize about or observe in superposition.


TERMINOLOGY:
	**Monosemantic neuron** — a neuron that responds to one coherent/interpretable feature.
	**Polysemantic neuron** — a neuron that responds to multiple distinct/unrelated features.

They say:
$$
\boxed{\text{representation is linear} \iff \text{features correspond to directions in activation space}} 
$$


each feature $f_i$​ has a corresponding representation direction WiWi​ . The presence of multiple features $f_1$,$f_2$… activating with values $x_{f1}​​,x_{f2}​​…$ is represented by $x_{f1}W_{f1}+x_{f2}W_{f2}...$

> “Note that whether something is a linear representation depends on what you consider to be the features.”

A representation can be linear for one choice of features but not for another.

Example:

$$
h=(h_1,h_2)
$$

If the features are

$$
f_1=h_1,\qquad f_2=h_2,
$$

then they correspond to directions in activation space, so the representation is linear.

But if we define a feature

$$
g=h_1h_2,
$$

there is generally no single direction \(v\) such that

$$
g\propto \langle h,v\rangle.
$$

So:

$$
\boxed{\text{linearity depends on which properties you call features}}
$$

That is **non-local generalization**:

$$\boxed{\text{learn feature once} \rightarrow \text{reuse it across many distant inputs}}$$

versus a purely local model, which might need separate examples/rules for “striped cat,” “striped shirt,” “striped texture,” etc.

So “statistical efficiency” here means:
$$ \boxed{\text{fewer examples needed because one linear feature direction can be reused broadly}} $$



One might think that a linear representation can only store as many features as it has dimensions, but it turns out this isn't the case! We'll see that the phenomenon we call superposition will allow models to store more features – potentially many more features – in linear representations.

- **Linear representation** = features are stored as directions in activation space.

$$
h = x_{f_1}W_{f_1} + x_{f_2}W_{f_2} + \cdots
$$

Why this is useful:

1. Neurons naturally detect directions with dot products.
2. The next layer can easily read/select a feature if it is a direction.
3. The same feature direction can be reused across many different inputs, so learning is more data-efficient.

$$
\boxed{\text{linear directions are an easy internal language for neural nets}}
$$



They want to show that the raw coordinate axes of the embedding are **not inherently special**--> 
	"When researchers study word embeddings, it doesn't make sense to analyze basis directions. There would be no reason to expect a basis dimension to be different from any other possible direction. One way to see this is to imagine applying some random linear transformation MM to the word embedding, and apply $M^{−1}$ to the following weights."
--> **non-privileged basis**


 **Privileged basis** does **not** mean the axes already have semantic meaning. It means the neuron axes are computationally special because the architecture treats them differently from arbitrary rotated directions.

  ReLU is the key example: it acts separately on each neuron coordinate, so rotating the representation generally changes what ReLU does. That breaks the symmetry and makes the neuron basis privileged.

  $$\boxed{\text{ReLU} \Rightarrow \text{privileged basis}}$$

  A separate question is whether meaningful features actually align with those axes.

  - Sometimes yes: one neuron becomes a clean curve detector.
  - Sometimes no: the feature is spread across several neurons.

  $$\boxed{\text{privileged basis} \neq \text{semantic alignment}}$$

  The paper's tension is:

  **privileged basis** pushes features toward individual neuron axes, while **superposition** pushes features to share dimensions and move away from one-neuron-per-feature
  ![[img28.png]]


From this perspective, it only makes sense to ask if a neuron is interpretable when it is in a privileged basis
In fact, we typically reserve the word "neuron" for basis directions which are in a privileged basis



Even when there is a privileged basis --> it's often the case that neurons are <span style="color:red">"polysemantic"</span> --><span style="color:cyan"> responding to several unrelated features</span>.
	Roughly, the idea of superposition is that neural networks "want to represent more features than they have neurons", so they exploit a property of high-dimensional spaces to simulate a model with many more neurons.

how? by the neurons/privilaged-axis being orthogonal or almost orthogonal;
imagine we have 2 neurons and 3 features: if the 2 neurons are othogonal each one can representa  feature and the 3rd can be a linear comb in their 2d space; but if they are in the same spanning line; we can't

- Almos Orthogonal Vectors:
	- Although it's only possible to have nn orthogonal vectors in an n-dimensional space, it's possible to have $exp⁡(n)$ many "almost orthogonal" ( $<ϵ$ cosine similarity) vectors in high-dimensional spaces. 
- Compressed sensing:
	- In general, if one projects a vector into a lower-dimensional space, one can't reconstruct the original vector. However, this changes if one knows that the original vector is sparse. In this case, it is often possible to recover the original vector
		\* SPARSITY MAKES AGGRESSIVE COMPRESSION POSSIBLE 

Concretely, in the superposition hypothesis, features are represented as almost-orthogonal directions in the vector space of neuron outputs. Since the features are only almost-orthogonal, one feature activating looks like other features slightly activating. Tolerating this "noise" or "interference" comes at a cost.

But for neural networks with highly sparse features, this cost may be outweighed by the benefit of being able to represent more features!
![[img29.png]]
				\* so we cannot know it without knowing the input

D:: ONE OF THEIR MAJOR CLAIMS:
	One way to think of this is that a small neural network may be able to noisily "simulate" a sparse larger model



<span style="color:#FA2A55">!!!Although we've described superposition with respect to neurons, it can also occur in representations with an unprivileged basis, such as a word embedding. Superposition simply means that there are more features than dimensions</span> 

---
- **Decomposability** — activations can be broken into independent, understandable features whose meanings do not depend on other features.

- **Linearity** — each feature corresponds to a direction \(W_i\) in activation space, and multiple active features add linearly:

  $$
  h = x_{f_1}W_{f_1} + x_{f_2}W_{f_2} + \cdots
  $$

- **Superposition vs. non-superposition** — in a linear representation, superposition occurs when there are more feature directions than independent representational dimensions:

  $$
  W^T W \text{ not invertible} \Rightarrow \text{superposition}
  $$

  $$
  W^T W \text{ invertible} \Rightarrow \text{no superposition}
  $$

- **Basis-aligned** — every feature direction \(W_i\) is a one-hot basis vector, so each feature aligns with a single neuron. **Partially basis-aligned** means the \(W_i\) are sparse, so each feature uses only a few neurons. This requires a **privileged basis**.

$$
\boxed{
\text{Decomposability}
\rightarrow
\text{Linearity}
\rightarrow
\text{Non-superposition}
\rightarrow
\text{Basis-alignment}
}
$$

These are progressively stricter properties. The authors think **decomposability and linearity are widespread**, while **non-superposition and basis-alignment only sometimes occur**.

---
## Demonstrating Superposition

natural first question -> whether neural networks can actually noisily represent more features than they have neurons?

intuition from linear models -> this isn't possible
the best a linear model can do is to store the principal components


#### Experiment Setup
Our goal is to explore whether a neural network can project a high dimensional vector $x∈R^n$ into a lower dimensional vector $h∈R^m$ and then recover it:
	This experiment setup could also be viewed as an autoencoder reconstructing xx .

**▶**1 Feature Vector (X):
	We call each element $x_i4$ a "feature" :
		 we're imagining features to be perfectly aligned with neurons in the hypothetical larger model
			In a vision model, this might be a Gabor filter, a curve detector, or a floppy ear detector
			In a language model, it might correspond to a token referring to a specific famous person, or a clause being a particular kind of description.
			
			
\+ 3 major assumptions:
	1. Feature Sparsity
	2. More Features Than Neurons
	3. Features Vary in Importance*
		For computational reasons, we won't focus on it in this article, but we often imagine an infinite number of features with importance asymptotically approaching zero.
=
Each one has an associated sparsity $\boxed{S_i}$​ and importance  $\boxed{I_i}$​ . We let  $\boxed{x_i=0}$ with probability  $\boxed{S_i}$​ , but it is otherwise uniformly distributed between $[0,1]$ In practice, we focus on the case where all features have the same sparsity, $S_i=S$


**▶** 2 The model: We will actually consider two models

| Model | Hidden | Output |
|---|---|---|
| Linear | $h=Wx$ | $x'=W^T h+b=W^TWx+b$ |
| ReLU output | $h=Wx$ | $x'=\mathrm{ReLU}(W^T h+b)=\mathrm{ReLU}(W^TWx+b)$ |
$$
 \boxed{\text{same encoding/decoding, but the second model filters negative output with ReLU}}
 $$
 
 A higher-dimensional feature is represented as one direction in the lower-dimensional activation space, and that direction is usually a linear combination of the lower-dimensional neuron axes.

Example:

$$
v_f=(0.6,0.8)
$$

means feature \(f\) is represented using both neurons: \(0.6\) along neuron 1 and \(0.8\) along neuron 2

This means we can represent the down projection as a linear map $h=W_x$ Note that each column $W_i$​ corresponds to the direction in the lower-dimensional space that represents a feature $x_i$​

This means we can represent the down projection as a linear map $h=W_x$ Note that each column WiWi​ corresponds to the direction in the lower-dimensional space that represents a feature $x_i​$

TRecall that WT=W−1WT=W−1 if WW is orthonormal. Although WW can't be literally orthonormal, our intuition from compressed sensing is that it will be "almost orthonormal" in the sense

To recover the original vector, we'll use the transpose of the same matrix WTWT . This has the advantage of avoiding any ambiguity regarding what direction in the lower-dimensional space really corresponds to a feature
	Recall that $W^T=W^{−1}$ if W is orthonormal. Although W can't be literally orthonormal, our intuition from compressed sensing is that it will be "almost orthonormal" in the sense 

D:: superposition can be thought of as:

**Store by vector addition**

$$
h = Wx = \sum_i x_i W_i
$$

If features 1 and 3 are active:

$$
h = W_1 + W_3
$$

**Retrieve by projection**

$$
\hat{x} = W^T h
$$

If the feature directions are almost orthogonal,

$$
W_i^T W_j \approx 0 \quad (i \neq j)
$$

then \(W^T h\) approximately recovers the original feature activations, with some interference.


We also add a bias
	But we'll see later that the ability to set a negative bias is important for superposition for a second set of reasons
		~ roughly it allows models to discard small amounts of noise

The final step is whether to add an activation function
They do cause in real life we have activation function BUT : 
	turns out to be critical to whether superposition occurs

**▶** 3 The Loss

Our loss is weighted mean squared error weighted by the feature importances, IiIi​ , described above: 
$$
L=\sum_x \sum_i I_i(x_i-x_i')^2
$$

**▶** 4 BASIC RESULTS

$$
\boxed{\text{linear model solution is essentially insensitive to sparsity}}
$$
But the **ReLU model** can exploit sparsity, because when features rarely co-occur, it can pack more of them into superposition and use the nonlinearity to filter interference.

BUT
$$
\boxed{\text{the optimal learned }W\text{ does not change with sparsity}}
$$
> [!note] Why visualize \(W^T W\)?
> Let \(W \in \mathbb{R}^{m \times n}\), where \(n\) is the number of features, \(m\) is the hidden dimension, and each column \(W_i \in \mathbb{R}^m\) is the direction representing feature \(i\).
>
> Then:
>
> $$
> W^T W \in \mathbb{R}^{n \times n}
> $$
>
> with
>
> $$
> (W^T W)_{ij}=W_i^T W_j.
> $$
>
> So \(W^T W\) is a **feature-vs-feature overlap matrix**.
>
> - Diagonal:
>
> $$
> (W^T W)_{ii}=\|W_i\|^2
> $$
>
> tells us how strongly feature \(i\) is represented.
>
> - Off-diagonal:
>
> $$
> (W^T W)_{ij}=W_i^T W_j
> $$
>
> tells us how much features \(i\) and \(j\) overlap / interfere.
>
> If they are orthogonal:
>
> $$
> W_i^T W_j=0
> $$
>
> so there is no linear overlap.
>
> For \(n=20,\;m=5\), a linear-model-like solution represents only about 5 features strongly, so \(W^T W\) has about 5 strong diagonal entries and the rest are near zero.
>
> $$
> \boxed{W^T W \text{ shows which features are represented and how much they overlap}}
> $$

![[img30.png]]
	$x\in\mathbb R^{20}$so there are **20 input features**, and the hidden layer has $h\in\mathbb R^5$  + " NO SUPERPOSITION"
- **Left: \(W^TW\)** — about **5 features are actually represented**. The 5 red diagonal cells mean those features reconstruct themselves with almost no overlap with the others. The remaining ~15 features are basically ignored.
    
- **Right: bias \(b\)** — one bias value per feature. For the represented 5 features, \($b_i\approx0$\). For ignored features, the model has no information about their actual value, so it uses the best constant guess under squared error:
    
	Example: if an ignored feature is \(0,0,0,1\) across samples, its average is \(0.25\), so the model always predicts roughly \(0.25\).

	So the whole plot says:
	$\boxed{\text{represent the important 5 exactly; ignore the rest and predict their average}}$



We'd also like to understand whether a given feature shares its dimension with other features. For this, we calculate $∑j≠i(Wi^⋅Wj)^2$ , projecting all other features onto the direction vector of WiWi​ . It will be 0 if the feature is orthogonal to other features (dark blue below). On the other hand, values ≥1≥1 mean that there is some group of other features which can activate WiWi​ as strongly as feature ii itself!


Now that we have a way to visualize models, we can start to actually do experiments.  We'll start by considering models with only a few features $( n=20; m=5; I_i​=0.7^i )$. This will make it easy to visually see what happens.
![[img31.png]]

so
D::
	features > dimesnions : no need for superposition
	features <= dimensions but dense,co-active features:superposition is costly beacuse of so much interference
	features <= dimensions + sparse features + **suitable nonlinearity like ReLU** → now superposition



As our standard intuitions would expect, the linear model always learns the top-m most important feature
	analogous to learning the top principal components

The ReLU output model behaves the same on dense features ( $1−S=1.0$), but as sparsity increase

so D::
	ReLU alone is not enough

the model represents more features by having them not be orthogonal to each other --> almost-orthogonal


Initially this involves arranging them in antipodal pairs, where one feature’s representation vector is exactly the negative of the other’s, but we observe it gradually transition to other geometric structures as it represents more features

![[img27.png]]


another result with : ($n=80,m=20,I_i=0.9^i$)
![[img32.png]]

adding a ReLU to the output of our model allowed a radically different solution – superposition – which doesn't occur in linear models.

D:: ReLU is necessary but not enough on it's own

‍‍~Can we analytically understand why superposition is occurring? And for that matter, why does adding a single non-linearity make things so different from the linear model case?
	<p style="color:#FA2A55">It turns out that we can get a fairly satisfying answer, revealing that our model is governed by balancing two competing forces – feature benefit and interference</p>

why linear models don't exhibit superposition -> the easy answer is to observe that linear models essentially perform PCA


if we set aside all our knowledge and intuition about linear functions for a moment, why exactly is it that superposition can't occur?

Adeeper understanding can come from the results of Saxe et al.who study the learning dynamics of linear neural networks – that is, neural networks without activation functions. Such models are ultimately linear functions, but because they are the composition of multiple linear functions the dynamics are potentially quite complex.

A deep linear network still collapses functionally to one linear map:

$$
f(x)=W_1W_2\cdots W_L, | f(x)=W_{\text{eff}}x
$$

So its **expressivity is just linear**.

But training does **not** collapse, because gradient descent updates each matrix \($W_1,\dots,W_L$\) separately. Many different factorizations can produce the same \($W_{\text{eff}}$\), so the optimization dynamics can still be nontrivial

$\boxed{\text{expressivity collapses to one linear map}}$
but
$\boxed{\text{optimization dynamics do not collapse}}$


<p style="color:#FA2A55">
The punchline of their paper reveals that neural network weights can be thought of as optimizing a simple closed-form solution
</p>


they mean that instead of tracking every matrix entry independently, we can describe how the strength of each learned mode changes over time with an explicit mathematical trajectory.

Very roughly:

$$
\text{big matrix optimization}
\rightarrow
\text{independent scalar modes}
\rightarrow
\text{closed-form learning curves}
$$

"Closed-form" here means we can write down the solution mathematically instead of only simulating gradient descent numerically.

So:

$$
\boxed{\text{function collapses to one linear map, but training dynamics simplify into analytically solvable modes}}
$$

TMS uses this because it gives a clean way to reason about when learning a feature is worth its cost and how those feature modes turn on during optimization.


---

We can tweak their problem to be a bit more similar to our linear case

We have the model be $x′=W^TWx$ , but leave xx Gaussianly distributed as in Saxe

![[img33.png]]

![[img35.png]]

> [!warning] Why sparsity + ReLU can make superposition worthwhile
> For the **linear model**, the loss has two competing parts:
>
> $$
> L \sim \sum_i I_i(1-\|W_i\|^2)^2
> + \sum_{i\neq j} I_j(W_j\cdot W_i)^2
> $$
>
> The first term is **feature benefit**: representing feature $i$ well means $\|W_i\|^2\approx1$, reducing reconstruction error.
>
> The second term is **interference**: if $W_i$ and $W_j$ are not orthogonal, feature $i$ leaks into feature $j$'s reconstruction through $W_j^T W_i$.
>
> So the linear model faces:
>
> **represent more features → less omission error, but more interference.**
>
> In $m$ dimensions, at most $m$ feature directions can be mutually orthogonal, so the linear model prefers to represent $m$ features cleanly and drop the rest.
>
> With the ReLU model:
>
> $$
> x'=\operatorname{ReLU}(W^TWx+b)
> $$
>
> Sparsity means each feature is zero with probability $S$. The loss can therefore be grouped by how many features are active:
>
> $$
> L=(1-S)^nL_n+\cdots +(1-S)S^{n-1}L_1+S^nL_0
> $$
>
> where $L_k$ is the loss when exactly $k$ features are active.
>
> As $S\to1$, almost all inputs have **zero or one active feature**, so $L_0$ and $L_1$ dominate.
>
> For $x=0$:
>
> $$
> L_0=\sum_i \operatorname{ReLU}(b_i)^2
> $$
>
> so positive biases are penalized because they hallucinate features. The interesting case is therefore $L_1$: **what happens when exactly one feature is active?**
>
> D:: **ReLU can filter some interference, while sparsity makes interference happen less often. Together, they can make it worthwhile to represent more features than dimensions.**

D:: ReLU cancels some negative interference, and sparsity means features are active together less often, so interference matters less on average. Together, that can make superposition worth it.

<p style="color:teal">
Another interesting property is that ReLU makes negative interference free in the 1-sparse case. This explains why the solutions we've seen prefer to only have negative interference when possible. Further, using a negative bias can convert small positive interferences into essentially being negative interferences.</p>


Less sparse inputs → **more active features at once → multiple interference terms can stack and even corrupt the active features themselves.**

Sparse interference graph → **each feature only interferes with a few others → stacking interference is less likely, so the simple 1-active-feature case matters more.**

---

(1) the feature may simply not be learned; (2) the feature may be learned, and represented in superposition; or (3) the model may represent a feature with a dedicated dimension. The transitions between these three outcomes seem sharp. Possibly, there's some kind of phase change. 13

D:

1. **Not learned** → like the dropped low-priority features in the PCA-ish linear model: \($W_i \approx 0$\).
    
2. **Learned in superposition** → feature gets a real direction \($W_i$\), but that direction shares the limited space with other features, so there is interference.
    
3. **Learned with a dedicated dimension** → feature gets essentially its own clean direction/dimension, with little or no interference from others.
    

So the progression is roughly:

$$\text{ignored} \;\rightarrow\; \text{represented in superposition} \;\rightarrow\; \text{represented cleanly / dedicated dimension} $$

to study this hey use a kinda "phase diagram" from physics, and setup an experiment:
	we consider models with 2 features but only 1 hidden layer dimension. We still consider the ReLU output model, ReLU(WTWx−b)ReLU(WTWx−b) . The first feature has an importance of 1.0. On one axis, we vary the importance of the 2nd "extra" feature from 0.1 to 10.we vary the sparsity of all features from 1.0 to 0.01
	<span style='color:gold;display:block'>We then plot whether the 2nd "extra" feature is not learned, learned in superposition, or learned and represented orthogonally</span>
 There are three natural ways to store 2 features in 1 dimension: 
 1. $W=[1,0]$ (ignore $[0,1]$, throwing away the extra feature)
 2.  $W=[0,1]$ (ignore $[1,0]$ , throwing away the first feature to give the extra feature a dedicated dimension)
 3. $W=[1,−1]$ (store the features in superposition, losing the ability to represent $[1,1]$ , the combination of both features at the same time). 
	 We call this last solution “antipodal” because the two basis vectors $[1,0]$ and $[0,1]$ are mapped in opposite directions
	 D:: case is  benefial, iff the features are spare 
		 The tradeoff is: represent both most of the time vs fail when both appear together
![[img36.png]]
D::
	we get superposition in mid-high sparsity and the importance is a deriving factor also so if the sparisy is low or even zero the bigger importance of the second feature(10 vs 1 for the first feature) dominate that and we get second feature represented singularly(orthogonal)(BLUE AREA) and if it's low get's dominated by the first feature (GRAY AREA)
	what seem interesting is more importance dosen't drive superposition in less sparsity on the contrary the least sparsity-superposition only happens when the importance of 2 features are equeal


another experiment with (n=3 and m=2)
For 3 features in 2 dimensions, the possible null directions reduce to four distinct cases because features 1 and 2 are symmetric:

1. $001$: ignore the extra feature.
2. $100$: ignore one original feature.
3. $011$: put the extra feature and one original feature in an antipodal pair.
4. $110$: put the two original features in an antipodal pair, giving the extra feature its own dimension.

Here $W\perp v$ means the feature combination $v$ is collapsed to zero, e.g. $W\perp011 \Rightarrow W_2+W_3=0 \Rightarrow W_3=-W_2$.

![[img37.png]]D:: In the sparse regime, relative importance does not just decide whether superposition happens; it decides **which features are sacrificed into superposition and which get dedicated dimensions**.


----
## The Geometry of Superposition

number of extra features increases as we increase sparsit -> investigate this relationship -> discovering an unexpected geometric story:
	features seem to organize themselves into geometric structures
	such as pentagons and tetrahedrons In some ways, the structure described in this section seems "too elegant to be true"

We'll start by investigating uniform superposition
	uniform superposition: where all features are identical:
		 independent, equally important and equally sparse

<span style="color:teal">It turns out that uniform superposition has a surprising connection to the geometry of uniform polytopes</span>


~ *in the case of non-uniform superposition, where features are not identical. It turns out that this can be understood, at least to some extent, as a deformation of uniform superposition*


`We'd like to understand what happens as we change feature sparsity, SS . Since all features are equally important, we will assume without loss of generality
	`* Scaling the importance of all features by the same amount simply scales the loss, and does not change the optimal solutions.`

case study ($n=400,m=30,I_i=1$)
	In particular, it turns out that the number of input features nn doesn't matter as long as it's much larger than the number of hidden dimensions, $n≫m
	And it also turns out that the number of hidden dimensions doesn't really matter as long as we're interested in the ratio of features learned to hidden features
	
<span style="color:gold">A convenient way to measure the number of features the model has learned is to look at the Frobenius norm, </span>$\color{gold}{\lVert W\rVert_F^2}$<span style="color:gold">. Since </span>$\color{gold}{\lVert W_i\rVert_2 \simeq 1}$<span style="color:gold"> if a feature is represented and </span>$\color{gold}{\lVert W_i\rVert_2 \simeq 0}$<span style="color:gold"> if it is not.</span>

We'll plot $D∗=m/∣∣W∣∣_{F}^2$​ , which we can think of as the "dimensions per feature":

![[img38.png]]

Frobenius norm is just the **matrix version of the $L_2$ norm**:

$$
\|W\|_F^2=\sum_i \|W_i\|_2^2
$$

If a feature is represented, $\|W_i\|_2^2\approx1$; if ignored, $\|W_i\|_2^2\approx0$.

Example: 5 features, only 3 represented:

$$
\|W_1\|^2\approx1,\quad
\|W_2\|^2\approx1,\quad
\|W_3\|^2\approx1,\quad
\|W_4\|^2\approx0,\quad
\|W_5\|^2\approx0
$$

so

$$
\|W\|_F^2\approx3.
$$

They define

$$
D^*=\frac{m}{\|W\|_F^2}
$$

where $m$ is the number of hidden dimensions and $\|W\|_F^2$ is roughly the number of represented features.

So

$$
D^*\approx\frac{\text{dimensions}}{\text{represented features}}.
$$

Example: if $m=5$ but the model represents about 10 features,

$$
D^*=\frac{5}{10}=0.5.
$$

So:

$$
\boxed{D^*<1 \Rightarrow \text{more features than dimensions} \Rightarrow \text{superposition}}
$$

Surprisingly we find that this graph is "sticky" at 1 and 1/2
	(This very vaguely resembles the fractional quantum Hall effect)
Why is this? 
	On inspection, the 1/2 "sticky point" seems to correspond to a precise geometric arrangement where features come in "antipodal pairs", each being exactly the negative of the other
<span style="color:#FA2A55"> It appears that antipodal pairs are so effective that the model preferentially uses them over a wide range of the sparsity regime.</span>

define the dimensionality of the ii th feature, DiDi​ , as:
$$
Di​ = \sum_j​\frac{∣∣W_i​∣∣^2}{(\hat{W}_i⋅W_j​)^2}​
$$

The whole formula is therefore:

$$
\boxed{
D_i
=
\frac{\text{how much feature }i\text{ exists}}
{\text{how many features effectively share its direction}}
}
$$

Very roughly:

- $D_i=1$: dedicated dimension
- $D_i=\frac12$: shares with one other feature
- $D_i=\frac13$: direction effectively shared among three
- $D_i=0$: not represented

Empirically, when the features are packed efficiently:

$$
\boxed{\sum_i D_i\approx m}
$$

So the individual feature dimensionalities approximately add up to the total number of embedding dimensions.


We now move from the average dimensionality to the **per-feature dimensionality** $D_i$.

At each sparsity level, we plot every feature's $D_i$ as a scatter point, revealing that features cluster around specific fractional values like $1$, $\frac12$, $\frac13$, etc.

We then connect these fractions to their underlying **feature geometry**: each feature is a node, and two features are connected when their embedding directions are not orthogonal.

![[img39.png]]


superposition isn't just one thing -> How can we relate this to our original understanding of the phase change?
We often think of water as only having three phases:
	ice, water and steam
But this is a simplification: 
	there are actually many phases of ice, often corresponding to different crystal structures (eg. hexagonal vs cubic ice). 
In a vaguely similar way, neural network features seem to also have many other phases within the general category of superposition


D:: The feature geometries seem to solve a packing problem similar to the Thomson problem: many feature directions must share limited dimensions while keeping pairwise interference small, so they spread into symmetric configurations like triangles, tetrahedra, pentagons, or square antiprisms.
![[img40.png]]

D:: Superposition doesn't mean every feature has to interfere with every other feature. A 5-feature representation can split into smaller interference groups: e.g. 3 features form a triangle and interfere with each other, while 2 form an antipodal pair and interfere with each other, with the two groups living in orthogonal subspaces and therefore not interfering across groups.

So instead of one 5-feature triangular-bipyramid geometry with one shared $D=3/5$, the model can use:

- triangle $\rightarrow D_i=2/3$
- antipodal pair $\rightarrow D_i=1/2$

This suggests the model may prefer **sparse / factorized interference graphs** over dense all-to-all interference, probably because many simultaneous interference terms are costly.


#### Aside: Polytopes and Low-Rank Matrices

- there's a correspondence between polytopes and symmetric, positive-definite, low-rank matrices (i.e. matrices of the form $W^TW$ )

![[img41.png]]

D:: **A superposition strategy is basically how feature vectors are geometrically arranged.**  
$W^TW$ is just the matrix that records that geometry, since $(W^TW)_{ij}=W_i^TW_j$ tells us how much each pair of features overlaps/interferes.



---
We focused on the geometry of uniform superposition, where all features are of equal importance, equal sparsity, and independent. The model is essentially solving a variant of the Thomson problem.


we're far from a comprehensive theory of the geometry of non-uniform superposition at this point. As a result, the goal of this section will merely be to highlight some of the more striking phenomena we observe:

![[img42.png]]
> [!note] Non-Uniform Superposition
> **Uniform superposition** assumes features have equal importance, equal sparsity, and are independent, so the geometry tends toward symmetric Thomson-like packings.
>
> **Non-uniform superposition** happens when feature statistics differ, which distorts that geometry.
>
> - **Importance / sparsity imbalance:** as one feature becomes more important or differently sparse, the polytope deforms smoothly. Past a critical point, another geometry has lower loss and the representation **snaps** to a new configuration.
> - **Correlated features:** because they often activate together, overlap creates costly simultaneous interference. They therefore prefer to be **orthogonal**, often forming local orthogonal bases / different tegum factors. If orthogonality is impossible, they prefer to sit **side-by-side** rather than antipodal. With very strong correlation, they can **merge into one shared feature**, which is more PCA-like.
> - **Anti-correlated features:** because they rarely activate together, sharing a dimension is cheap. They prefer the **same tegum factor** with **negative interference**, ideally an antipodal pair, since the inactive feature receives negative leakage that ReLU can clip.
>
> D:: **Superposition geometry is determined not only by how many features must fit into how many dimensions, but also by the joint statistics of those features: who co-occurs, who is redundant, and who is mutually exclusive determines who should separate, share, or merge.**



#### Perturbing a Single Feature
The simplest kind of non-uniform superposition is to vary one feature and leave the others uniform.


But if we vary one point – in this case we'll make it more or less sparse – we see the pentagram stretch to account for the new value. If we make it denser, activating more frequently  the other features repel from it, giving it more space. On the other hand, if we make it sparser, activating less frequently  it takes less space and other points push towards it.

D::
	sparse : let's include it in and take the interference damage
	more sparse --> let's lean in to reduce interference
	less spare/more dense --> let's space from it to reduce interference

![[img44.png]]
D:: I get the sparsity and the loss. My interpretation is that the pentagon keeps all 5 features represented in superposition, but pays more interference, while the digon/square solution has less interference because it drops one feature and represents the remaining 4 more cleanly. As we move from $1.0\times$ toward $0.1\times$ density, there is a crossover point where both geometries have the same loss; past that point, the digon solution becomes better.

N:: The fact that triangle solutions only appear around $1\times$–$10\times$ in this plot does **not** mean triangles cannot exist outside that range. It only means gradient descent found triangle-like solutions there in these runs. The key phase change is the loss crossover between the pentagon branch and the digon/square branch.


e allows us to see the loss curves for different geometries and gain greater insight into the phase change.

#### Correlated and Anticorrelated Features


more complicated form of non-uniform superposition -> there are correlations between features. 

very pragmatic question to ask -> whether we should expect polysemantic neurons to group the same features together across models?
	If the groupings were random:
		you could use this to detect polysemantic neurons, by comparing across models 
	However:
		 we'll see that correlational structure strongly influences which features are grouped together in superposition.


`The behavior seems to be quite nuanced, with a kind of "order of preferences" for how correlated features behave in superposition. The model ideally represents correlated features orthogonally, in separate tegum factors with no interactions between them. When that fails, it prefers to arrange them so that they're as close together as possible – it prefers positive interference between correlated features over negative interference. Finally, when there isn't enough space to represent all the correlated features, it will collapse them and represent their principal component instead! Conversely, when features are anti-correlated, models prefer to have them interfere, especially with negative interference. We'll demonstrate this with a few experiments below.`


**tegum factor** = a **sub-geometry of features that all live in the same subspace**


> [!note] Positive vs Negative Interference
> For feature $j$, the decoded pre-activation is roughly:
>
> $$
> \hat x_j \sim x_j\|W_j\|^2+\sum_{i\neq j}x_i\,W_j^TW_i+b_j
> $$
>
> The cross-term $W_j^TW_i$ tells us how feature $i$ interferes with feature $j$:
>
> - **Positive interference:** $W_j^TW_i>0$ → feature $i$ pushes feature $j$'s output **up**.
> - **Negative interference:** $W_j^TW_i<0$ → feature $i$ pushes feature $j$'s output **down**.
> - **No interference:** $W_j^TW_i=0$ → the two feature directions are orthogonal.
>
> Suppose $j$ is actually inactive, $x_j=0$. Then positive interference can create a fake activation for $j$, while negative interference can be harmless because ReLU clips it:
>
> $$
> \operatorname{ReLU}(+0.4)=0.4,\qquad
> \operatorname{ReLU}(-0.4)=0
> $$
>
> ### Concrete $5\to2\to5$ autoencoder example
>
> Imagine the 5 input features are:
>
> $$
> x=
> \begin{bmatrix}
> \text{sugar}\\
> \text{age}\\
> \text{height}\\
> \text{weight}\\
> \text{smoking}
> \end{bmatrix}
> \in\mathbb R^5
> $$
>
> and the model compresses them into only 2 hidden dimensions:
>
> $$
> W\in\mathbb R^{2\times5}
> $$
>
> with
>
> $$
> W=
> \begin{bmatrix}
> 1 & 0.8 & 0 & 0 & -1\\
> 0 & 0.6 & 1 & -1 & 0
> \end{bmatrix}.
> $$
>
> Each column is one feature direction in the 2D hidden space:
>
> $$
> W_1=
> \begin{bmatrix}1\\0\end{bmatrix},
> \quad
> W_2=
> \begin{bmatrix}0.8\\0.6\end{bmatrix},
> \quad
> W_3=
> \begin{bmatrix}0\\1\end{bmatrix},
> \quad
> W_4=
> \begin{bmatrix}0\\-1\end{bmatrix},
> \quad
> W_5=
> \begin{bmatrix}-1\\0\end{bmatrix}.
> $$
>
> Encoding:
>
> $$
> h=Wx
> $$
>
> Decoder:
>
> $$
> \hat x=\operatorname{ReLU}(W^Th+b)
> $$
>
> so the full autoencoder is:
>
> $$
> \hat x=\operatorname{ReLU}(W^TWx+b).
> $$
>
> Now look at the geometry:
>
> $$
> W_1^TW_2=0.8
> $$
>
> so features 1 and 2 have **positive interference**.
>
> $$
> W_1^TW_5=-1
> $$
>
> so features 1 and 5 are **antipodal** and have maximally negative interference.
>
> $$
> W_1^TW_3=0
> $$
>
> so features 1 and 3 are orthogonal and do not interfere.
>
> If only feature 1 is active, $x=[1,0,0,0,0]^T$, then:
>
> $$
> h=W_1=
> \begin{bmatrix}1\\0\end{bmatrix}.
> $$
>
> Decoding with $W^T$ gives:
>
> $$
> W^Th=
> \begin{bmatrix}
> 1\\
> 0.8\\
> 0\\
> 0\\
> -1
> \end{bmatrix}.
> $$
>
> So feature 1 correctly reconstructs itself as $1$, but it also creates:
>
> - a fake **positive** signal $+0.8$ in feature 2,
> - no signal in features 3 and 4,
> - a **negative** signal $-1$ in feature 5.
>
> After ReLU:
>
> $$
> \operatorname{ReLU}(W^Th)
> =
> \begin{bmatrix}
> 1\\
> 0.8\\
> 0\\
> 0\\
> 0
> \end{bmatrix}.
> $$
>
> So the positive interference survives and becomes reconstruction error, while the negative interference is clipped away.
>
> **Geometric takeaway:** the sign and magnitude of $W_i^TW_j$ directly determine how one represented feature leaks into another during decoding.


⚠️ note: anit-correlated != not correlated



<p style="
border:2px solid #FA2A55; border-radius:10px; padding:12px; margin:10px 0;
">
 **Anti-correlated features:** rarely co-active + negative cross-talk + ReLU clipping = cheap superposition.
</p>
 <p style="
border:2px solid cyan; border-radius:10px; padding:12px; margin:10px 0;
">
  **Sign preference:** correlated features avoid negative interference, while anti-correlated features can benefit from it.
 </p>
 <p style="
border:2px solid green; border-radius:10px; padding:12px; margin:10px 0;
">
**For correlated features:** orthogonal > positive overlap > negative overlap.</p>


![[img45.png]]### Small math intuition

**Correlated features** — they are often active together, so interference matters while both true signals need to survive:

$$
x_i>0,\;x_j>0
\qquad\Rightarrow\qquad
W_i^TW_j\approx0
$$

Ideally,

$$
\hat x_j
\sim
x_j\|W_j\|^2
+
x_iW_j^TW_i
\approx
x_j\|W_j\|^2
$$

so neither feature corrupts the other.  
If orthogonality is impossible: **positive interference is preferred over negative**, because negative cross-talk would suppress a genuinely active correlated feature.

---

**Anti-correlated features** — they are rarely active together:

$$
x_i>0 \Rightarrow x_j\approx0
$$

so the model can make them antipodal:

$$
W_j\approx-W_i
\qquad\Rightarrow\qquad
W_j^TW_i<0
$$

If $i$ is active while $j$ is absent:

$$
\hat x_j
\sim
0+x_iW_j^TW_i<0
$$

and ReLU removes the interference:

$$
\operatorname{ReLU}(\hat x_j)=0.
$$

So:

$$
\boxed{\text{anti-correlation}+\text{negative interference}+\text{ReLU}
\Rightarrow \text{cheap superposition}}
$$





One of the most interesting properties is that there seems to be a trade off with Principal Components Analysis (PCA) and superposition. If there are two correlated features aa and bb , but the model only has capacity to represent one, the model will represent their principal component $(a+b)/\sqrt{2}$​ , a sparse variable that has more impact on the loss than either individually, and ignore the second principal component $(a−b)/\sqrt{2}$​ 


experiment : 6 features into 3 sets of correlateds (The correlation is created by having both features always activate together – they're either both zero or neither zero2)

As we vary the sparsity of the features, we find that in the very sparse regime, we observe superposition as expected, with features arranged in a hexagon and correlated features side-by-side. As we decrease sparsity, the features progressively "collapse" into their principal components. In very dense regimes, the solution becomes equivalent to PCA.

![[img46.png]]



D:: These results seem to hint that PCA and superposition are in some sense complementary strategies which trade off with one another #niche



#### Phenomenon 1: Discrete "Energy Level" Jumps

D:: In the first phase, a lot of features lose dimensionality; some collapse all the way to $0$ and stop being represented, while the remaining features get more of the dimension budget.

In the second phase, the geometry reorganizes again: some of the already high-dimensional features move to even higher-dimensional states, some features get pushed down or killed, and some previously low- or zero-dimensional features can come back and get represented again.

N:: The important part is not the exact identity of which feature goes up or down, but that training reallocates representation in **discrete jumps between geometric states**, and these jumps line up with sudden drops in loss.

N:: Only call a feature “killed” when its dimensionality actually reaches $D_i=0$. A jump like $1\to\frac12$ means it moved from a dedicated dimension into superposition, not that it disappeared.

#### Phenomenon 2: Learning as Geometric Transformations

![[img47.png]]



#### Superposition in a Privileged Basis

D:: With a privileged basis, superposition is not just "put feature vectors wherever you want in space" anymore, because the neuron axes themselves matter.

So instead of arbitrary vector packing, the model learns **structured codes across actual neurons**.

As features get sparser and there are more features than neurons:

$$
\text{monosemantic neurons}
\rightarrow
\text{shared neurons}
\rightarrow
\text{polysemantic distributed codes}
$$

So polysemantic neurons can be an **efficient coding solution**, not just messy representations.

---

### Computation in Superposition


>we think that neural networks can perform computation entirely in superposition rather than just using it as storage

can superposition support computation and not just storage?

they do a small hiden layer (to get superposition) and try to fit an unlinear function in the model

we'll have the model compute $y=abs(x)$:
	$abs(x)=ReLU(x)+ReLU(−x)$ . This simple structure will make it easy for us to study the geometry of how the hidden layer is leveraged to do computation
input : 
	value is now sampled uniformly from $[−1,1]$ 
The target output:
	$y$ is $y=abs(x)

model:
$$
	h=ReLU(W1x)
$$
$$
	y′=ReLU(W2h+b)
$$loss:
	MSE with importance $I_i$


![[img48.png]]

With this model, it's a bit less straightforward to study how individual features get embedded: because of the ReLU on the hidden layer, we can't just study $W_2^TW_1$​ . And because $W2$ and $W1$​ are now learned independently, we can't just study columns of $W1$​

some manipulation we could recover much of the simplicity of the earlier model by considering "positive features" and "negative features" independently, but we're going to focus on another perspective instead.



first case -> n=3 and m=6 No superposition

modulo a subtle issue about rescaling input and output weights
`Note that there's a degree of freedom for the model in learning W1W1​ : We can rescale any hidden unit by scaling its row of W1W1​ by αα , and its column of W2W2​ by α−1α−1 , and arrive at the same model. For consistency in the visualization, we rescale each hidden unit before visualizing so that the largest-magnitude weight to that neuron from W1W1​ has magnitude 11 .`
C:: [[PERMUTATION INVARIANCE IN LMC]] they use that we can do $α*W1$ and $\frac{1}{α} * W2$


![[img49.png]]
![[img50.png]]

But can it use superposition to compute absolute value for more feature?

$n = 100$ , $m=40$ , $I_i=0.8$:
![[img51.png]]

To begin, we find that in some regimes, many of the model's neurons will encode pure features, but a subset of them will be highly polysemantic

However, in that case, the phase change was with respect to features, with more important features not being put in superposition.

but we see that the neurons representing the most important features (on the left) tend to be monosemantic.

We would find that the largest activations of that neuron were all or nearly-all associated with the presence of the "primary" feature, but that the lower-magnitude activations were much more polysemantic.

D:: 
	more importand weights --> higher W magnitude -> primary features and ONE feature
	less important weights -> lower W magnitude -> secondary features and multiple features in superposition

`One neuron does asymmetric superposition. In normal superposition, one might store features with equal weights (eg. W=[1,−1]W=[1,−1] ) and then have equal output weights ( W=[1,1]W=[1,1] ). In asymmetric superposition, one stores the features with different magnitudes (eg. W=[2,−12]W=[2,−21​] ) and then has reciprocal output weights (eg. W=[12,2]W=[21​,2] ). This causes one feature to heavily interfere with the other, but avoid the other interfering with the first!`

`To avoid the consequences of that interference, the model has another neuron heavily inhibit the feature in the case where there would have been positive interference. This essentially converts positive interference (which could greatly increase the loss) into negative interference (which has limited consequences due to the output ReLU`
![[img52.png]]



### The Strategic Picture of Superposition

"SOLVING superposition":
	we'll call any method that gives us the ability to enumerate over features – and equivalently, unfold activations – a "solution to superposition"
we care about it cuase it's necessary for :
	- Decomposing Activation Space.
	- Describing Activations in Terms of Pure Features.
	- Understanding Weights (ie. Circuit Analysis).
	- Even very basic approaches become perilous with superposition.



@@@@@@@ Three Ways Out

At a very high level, there seem to be three potential approaches to resolving superposition:

- 1 <span style="color:red">Create models without superposition</span>
- 2 <span style="color:red">Find an overcomplete basis</span> that describes how features are represented in models with superposition.
- 3 <span style="color:red">Hybrid approaches</span> in which one changes models, not resolving superposition, but making it easier for a second stage of analysis to find an overcomplete basis that describes it
Our sense is that all of these approaches are possible if one doesn't care about having a competitive model.

1 :
	Adding an $L_1$ penalty on hidden activations ($\lambda \Vert{}h\Vert{}_1$) easily eliminates superposition in toy models at the cost of higher loss by pruning features below an importance threshold, particularly non-basis-aligned ones. Scaling this to real networks is non-trivial but likely feasible, paralleling sparsity-based methods used to induce basis-aligned word embeddings.
2:

Instead of preventing superposition during training, recover true feature directions post-hoc via **dictionary learning** without modifying model weights.


#### Matrix Factorization Setup

Decompose observed activations $H$ into sparse activations $A$ and a feature dictionary $B$:
$$H \approx A B$$
- **$H \in \mathbb{R}^{d \times m}$**: Dense activation matrix ($d$ inputs/stimuli, $m$ neuron dimensions).
- **$B \in \mathbb{R}^{n \times m}$**: Overcomplete dictionary ($n \gg m$), where each row defines a feature's direction in activation space.
- **$A \in \mathbb{R}^{d \times n}$**: Sparse feature coefficient matrix, where each row indicates which underlying features fired for that input.

> **Intuition:** Frames superposition as a sparse recovery problem: model activations are a compressed projection ($m$) of a higher-dimensional, sparse feature vector space ($n$).

Challenges:
	1 It’s no longer easy to know how many features you have to enumerate
	2 Solutions are no longer integrated into the surface computational structure
	3 It's a different, major engineering challenge
	4 Interference is no longer pushing in your favor
3:
for example, even if one can't change models without superposition, it may be possible to produce models with less superposition, which are then easier to decode

it may be possible for architecture changes to make finding an overcomplete basis easier or more computationally tractable in large models, separately from trying to reduce superposition


--- 
DISCUSSON

### To What Extent Does Superposition Exist in Real Models?

- Polysemantic neurons exist
- Neurons are sometimes "cleanly interpretable" and sometimes "polysemantic", often in the same layer
- InceptionV1 has more polysemantic neurons in later layers
- Early Transformer MLP neurons are extremely polysemantic

Open Quesitons:
	- Is there a statistical test for catching superposition?
	- my C::  <span style="color:#FA2A55">How can we control whether superposition and polysemanticity occur?</span>
	- Are there any models of superposition which have a closed-form solution?
	- How realistic are these toy models?
	- my C::  <span style="color:#FA2A55">Can we estimate the feature importance curve or feature sparsity curve of real models?</span>
	- my C::  <span style="color:#FA2A55">Should we expect superposition to go away if we just scale enough?</span>
	- Are we measuring the maximally principled things?
	- How important are polysemantic neurons?
	- my C::  <span style="color:#FA2A55">How many features should we expect to be stored in superposition?</span>
	-  Does the apparent phase change we observe in features/neurons have any connection to phase changes in compressed sensing?
	- How does superposition relate to non-robust features?
	- my C::  <span style="color:#FA2A55">To what extent can neural networks "do useful computation" on features in superposition</span>
	- How does superposition change if features are not independent?
	- Can models effectively use nonlinear representations?

---



POST::

1. What did they actually establish?
	
2. What do I think it means?
	
3. What remains unproven / questionable?
	
4. What changed in my world model?
	