---
authors: Micah Adler, Dan Alistarh, Nir Shavit
tags: [paper, lens/representation, lens/emergence]
---
# Towards Combinatorial Interpretability of Neural Computation

---
PRE::
	Why am I reading this?
		to get some more insights on a NN mechanics BASED ON COMPUTATION which is my trench; and get introduced to a new notation
	What do I expect it to claim?
		a new term/phenomenon in the NN that has a relation with the computation
	Which trench/lens question does it attack?
	honestly idk ; `lens/representation` `lens/emergence`

---


~We <span style="color:#FA2A55">introduce combinatorial interpretability</span>, a methodology for understanding neural computation by analyzing the combinatorial structures in the sign-based categorization of a network’s weights and
biases.
sign patterns of weights and biases.

For a weight matrix:

$$
W=\begin{bmatrix} 2 & -3 & 0.5\\ -1 & 4 & -2 \end{bmatrix}
$$

Its sign pattern is:

$$
\operatorname{sign}(W)= \begin{bmatrix} + & - & +\\ - & + & - \end{bmatrix}
$$

They want to investigate whether the combinatorial organization of these
~ We demonstrate its power through  <span style="color:teal">feature channel coding</span>:
	a theory that explains how neuralnetworks compute Boolean expressions and potentially underlies other categories of neural network computation
	According to this theory features are computed via feature channels:
		unique cross-neuron encodings shared among the inputs the feature operates on. Because different feature channels share neurons, the neurons are polysemantic and the channels interfere with one another, making the computation appear inscrutable
	D:: polysymmetry among neurons in terms of channels Q:: don't know what it means now ; but based on the input
<span style="color:gold">We show how to decipher these computations by analyzing a network’s feature channel coding</span>

~ Feature channel coding reframes the superposition hypothesis
	C:: [[TMS]]
shifting the focus from neuron activation directionality in high-dimensional space to the combinatorial structure of codes

~It also allows us for the first time to exactly quantify and explain the relationship between a network’s parameter size and its computational capacity
**سایه میرزایی**## Combinatorial View

**Combinatorial = studying how discrete elements are selected, arranged, and connected, rather than focusing on their precise numerical values.**

A combinatorial view studies the **structure of relationships** between elements: which elements participate, which patterns occur, and how those patterns organize into larger structures.

### Examples

**1. Neural networks — sign patterns**

Consider two weight vectors:

$w_1=(2,-3,5)$ and $w_2=(20,-1,0.2)$.

Geometrically, they differ in magnitude, direction, and angles. But under a sign-based combinatorial view, both share:

$(+,-,+)$

The exact numerical values differ, but their discrete sign structure is identical.

**2. Graph theory — connectivity vs geometry**

Two neural-network architectures might have drastically different weight magnitudes but the same connectivity graph.

A combinatorial analysis could ask:

- Which neurons connect to which?
- Which paths exist between input and output?
- Which subgraphs can implement a particular computation?

Rather than asking how far apart their weight matrices are in Euclidean space.

**3. Optimization — activation patterns of ReLU networks**

For a ReLU network, each neuron is either active or inactive for a given input:

$z_i(x)=\mathbb{1}[w_i^\top x+b_i>0]$

The vector of binary activation states identifies a particular activation pattern.

A combinatorial approach can study which activation patterns occur and how they partition the input space, while a geometric approach studies the corresponding boundaries, distances, and angles.


~ In this combinatorial view, we focus much less on the actual values involved in these learned parameters and more on the sign-based categorization (+, - , or zero) of those values

> [!note]
> The existing vector space approach and the new combinatorial one are not mutually exclusive, but we show here that the combinatorial approach, at least in some cases, provides insights into a number of important facets of interpretability that are harder to analyze with the vector space approach, including the logic of the circuits that compute the features.

At the heart of our combinatorial approach is what we call the feature channel coding hypothesis
This hypothesis specifies both how a feature is represented (which has a natural analogue to the
superposition hypothesis), as well as how computation proceeds between those features (which does
not).

The real differentiator of feature channel coding is its theory of how computation proceeds.
### Feature Channel Coding — How a Feature Is Computed

**Main idea:** A feature is not necessarily computed by one dedicated neuron. Instead, it can be computed **independently by multiple neurons sharing the same feature code**.

Suppose we want to compute:

$f=x_1\land x_2=\operatorname{ReLU}(x_1+x_2-1)$

where $x_1,x_2\in{0,1}$.

Imagine a hidden layer with **4 neurons**, and assign feature $f$ the binary code:

$c_f=(1,0,1,1)$

This means neurons **1, 3, and 4** belong to the channel for $f$.

Each of those neurons receives the two required inputs and independently computes the AND operation:

- $h_1=\operatorname{ReLU}(x_1+x_2-1)$

- $h_2=0$ (not part of this channel)

- $h_3=\operatorname{ReLU}(x_1+x_2-1)$

- $h_4=\operatorname{ReLU}(x_1+x_2-1)$


**What happens?**

- If $x_1=0$ or $x_2=0$, all four neurons output zero.

- If $x_1=x_2=1$, the activation pattern becomes $h=(1,0,1,1)$.


So when the AND condition is satisfied, **the entire feature channel lights up**.

The feature $f$ is therefore represented by a distributed activation pattern rather than one neuron.

**What the authors mean by "mapping previous-layer features to the code":** The network's weights route the inputs required for $f$ to every neuron participating in $c_f$, allowing each one to perform the same operation.

**Connection to TMS:** Multiple features can have different, partially overlapping codes. A neuron may belong to several channels, becoming polysemantic.

_Important:_ This is a simplified, deliberately constructed example with isolated replicated computations. The paper's more interesting case involves overlapping channels, where interference and the actual weight-sign organization matter.


Note that the channel’s code is somewhat unrelated to the function being computed by the feature

 <p style="color:#FA2A55"> the goal of the channel’s code is to bring together the inputs that need to be combined to compute this function.</p>
	There may be noise on each channel due to the overlap between codes, but as long as the overlap is small, the computation still produces a result that approximates the correct code sufficiently well

Demonstration categorized in 3 areas:

1. Establishing the Feature Channel Coding Hypothesis and Demonstrating its Manifestation
		proposing that neural networks internally represent and compute with features using a specific, interpretable coding scheme
2. Quantifying Feature Channel Coding, Scaling, and the Learning Process
	- quantify the frequency with which the combinatorial structures of feature channel coding appear in the weight matrices
	- demonstrating that these structures appear much more often than random, we provide further evidence for feature channel coding
	- also apply this combinatorial approach to quantitatively analyze scaling laws based on feature coding
			` This yields, to our knowledge, the first concrete mechanistic explanation for why model accuracy can break down as problem complexity (e.g., the size of the underlying Boolean formula) increases: there is a combinatorial limit to the ability to “pack in” the necessary structures for feature channel codes, leading to representational collapse`
	- Furthermore, we use this quantitative approach to demonstrate how feature channel codes emerge dynamically during gradient descent training, showing a gradual structuring of weights from initial randomness Q:: C?:: [[LTH]]
3. Introducing a Framework for Deeper Networks
	` facilitate the analysis of deeper networks, we propose a novel disentangled perspective on neural network computation, building on techniques from . This framework conceptualizes each layer’s weight matrix (Wi) as a product of two distinct matrices: Di, which transforms the previous layer’s feature codes into a monosematic representation, and Ci, which projects each monosematic feature into its feature channel codes required by the features of the subsequent layer`
## $W_i \approx C_iD_i$: Feature-Space Factorization

The paper proposes viewing each trained weight matrix as:

$W_i \approx C_iD_i$

This is **not LoRA, not SVD, and not ordinary matrix decomposition**. The important claim is that the two factors may correspond to meaningful feature-level computation.

- $D_i$: **decode / disentangle**

  Maps the previous layer's polysemantic neuron representation into an approximate monosemantic feature space.

  $D_i:\mathbb{R}^{n_{i-1}}\rightarrow\mathbb{R}^{m_{i-1}}$

- $C_i$: **compute / encode**

  Uses those disentangled features to compute the next features and encode them back into the next layer's neuron space.

  $C_i:\mathbb{R}^{m_{i-1}}\rightarrow\mathbb{R}^{n_i}$

So conceptually:

$\text{polysemantic neurons} \xrightarrow{D_i} \text{features} \xrightarrow{C_i} \text{new polysemantic code}$

and the actual layer hides both operations inside:

$W_i \approx C_iD_i$

The non-trivial hypothesis is not that $W_i$ can be factorized, but that there exists a factorization where the intermediate coordinates correspond to the **actual latent features / circuit** used by the network.

- **SVD:** factorization chosen by linear algebra.
- **LoRA:** low-rank update for efficient training.
- **$C_iD_i$ here:** mechanistic / feature-semantic factorization of an already-trained layer.

For deeper networks, recovering these hidden $C_i,D_i$ factors layer by layer is what they call **cascading feature disentanglement**.

$$
\boxed{ \text{They use Boolean tasks because they are one of the few places}}
$$
$$
\boxed{\text{where the true computation is known, controllable, and provably analyzable.} }
$$
D:: The inputs can still be normal Boolean bits $x_i\in\{0,1\}$. The "soft" part happens inside the network: instead of computing an AND that outputs exactly $0$ or $1$, a neuron computes something like $ReLU(w_i x_i+w_j x_j-b)$, so the result is either $0$ or some positive real number. It still behaves like an AND detector, just with a real-valued activation strength instead of a hard Boolean output (Differentiable) .

### An Introduction to Feature Channel Coding

#### Explicit Feature Channel Coding
![[img69.png]]
> [!note]
> **Figure 1 — Feature Channel Coding for AND**
>
> Read the figure **right → left**:
>
> $\text{input }x \rightarrow W \rightarrow +b \rightarrow ReLU \rightarrow \text{feature channels}$
>
> Each **column** of the weight matrix corresponds to one input feature $x_i$.
>
> Each **row** corresponds to one hidden neuron.
>
> For $x_3 \land x_6$, columns $3$ and $6$ have matching $1$s on neurons $4$ and $10$:
>
> $x_3 \rightarrow \{4,10\}$
>
> $x_6 \rightarrow \{4,10\}$
>
> So both neurons compute:
>
> $ReLU(x_3+x_6-1)$
>
> which behaves like AND:
>
> - one active input $\rightarrow ReLU(1-1)=0$
> - both active $\rightarrow ReLU(2-1)=1$
>
> Therefore:
>
> $\{4,10\}$ is the **feature channel code** for $x_3\land x_6$.
>
> Same idea:
>
> $x_2\land x_4 \rightarrow \{2,8\}$
>
> $x_7\land x_9 \rightarrow \{2,6,n\}$
>
> Important: neuron $2$ is shared by two channels, so one neuron can participate in multiple features:
>
> $\text{polysemantic neuron} = \text{one neuron used by multiple feature codes}$
>
> The whole trick is:
>
> $\boxed{\text{inputs that should interact are mapped to the same set of neurons}}$
>
> Then the shared neurons perform the local Boolean computation using bias + ReLU.
>
> Overlap between feature codes creates interference/noise, but larger distributed codes make that overlap more tolerable.

We can think of the code consisting of those two neurons as serving as a “computational channel” for computing $x_3 ∧ x_6$

($x_2 ∧ x_4$) does not overlap with ($x_3 ∧ x_6$) but it overlaps with ($x_7 ∧ x_9$)
	* see fig *
This introduces ”noise” into the computational channel:
	and for that reason it can be helpful to use larger codes (i.e., codes with 1s in a larger number of neurons), so as to reduce the impact of this noise
D:: another reason to increase width of a neural network alongside the ability to "FIND" a solution C:: [[MEASURING INTRINSIC DIMENSION]] and ensuring sufficient features(Fourier Frequencies Per Neuron) C:: [[Opt-research/notes/ON THE MECHANISM AND DYNAMICS OF MODULAR ADDITION|ON THE MECHANISM AND DYNAMICS OF MODULAR ADDITION]] is having enough diversity to distinguish feature channel codes and enable less noise in computation
#### Neural Networks Learn Feature Channel Coding

One of the main open questions from [[COMPLEXITY OF NEURAL COMPUTATION IN SUPERPOSITION]] was whether these kinds of codes occur naturally in
networks trained via gradient descent. In other words, does an SGD trained neural network learn to use feature channel coding?
	In short: a similar algorithm emerges naturally from training using gradient descent

`Let us turn to a specific example of this. We constructed a two layer MLP, with 16 inputs, 16 neurons at the first layer, and a single neuron at the second layer, with a Layer 1 bias but no Layer 2 bias. `

EXPERIMENT SETUP

Model:
	`Linear(16,16,bias=True), Linear(16,1,bias=False)`
Input :
	16 booleans ($x_0 \dots x_15$)
	- With random inputs, each chosen with equal probability of being a True or False instance of the formula
	- There were 30,000 random inputs chosen. Each input had between two and six True variable

Output:
	$f (x0 \dots x15)=(x3∧x11)∨(x9∧x13)∨(x2∧x6)∨(x0∧x4)∨(x5∧x12)∨(x7∧x15)∨(x8∧x10)∨(x1∧x14)$

BCE loss function and the Adam optimizer with a learning rate of 0.01

2000 epochs
![[img70.png]]


D:: Figure 2:

- **Up right:** raw learned weights. $W_1$ looks mostly random / unreadable; fun fact: neuron 2 basically doesn't do shit.

- **Up left:** same $W_1$, but they sort the input columns based on the AND clauses in the target formula, so paired inputs like $(x_3,x_{11})$ are next to each other. Now we start seeing that paired columns often look similar.

- **Down right:** keep only hidden neurons whose $W_2$ weight is **positive**. This is where the feature-channel structure becomes obvious: inputs belonging to the same AND clause have almost identical $W_1$ columns on these rows.
  Example: $(x_3\land x_{11})$ uses neurons $\{0,4,6,10,12,15\}$ as its code.

- A **positive $W_2$ weight** means: if that hidden neuron activates, it pushes the final output toward **True**. So it is not really a gateway; it is a **positive witness / positive contribution to the output logit**.

- These neurons are polysemantic. For example, neuron 4 reacts positively to multiple AND features: $(x_3\land x_{11})$, $(x_0\land x_4)$, $(x_7\land x_{15})$, and $(x_1\land x_{14})$.

- On these positive-$W_2$ rows, the $W_1$ bias is strongly negative. This makes the neuron behave roughly like a soft AND:

  $ReLU(w_i x_i+w_j x_j-b)$

  so both clause inputs together can overcome the negative bias, while one input alone usually cannot.

- **Down left:** keep the neurons whose $W_2$ weight is **negative**. These are **negative witnesses**. Their job is to cancel false-positive signal that still gets through because overlapping/polysemantic feature channels can activate on the wrong input combination.

  Example: for the false input $x_3=x_4=1$, neuron 3 receives positive signal from both columns and activates after ReLU. But its $W_2$ weight is negative, so that activation becomes a strong **negative contribution** at Layer 2 and cancels the accidental positive signal from overlapping positive-witness rows.

So the story is:

$\text{positive witness rows detect the AND features} \rightarrow \text{negative witness rows suppress false overlaps} \rightarrow \text{output logit + sigmoid gives True/False}$


~ As we discuss in the next section, feature channel coding allows the neural network to compute in “superposition” [[COMPLEXITY OF NEURAL COMPUTATION IN SUPERPOSITION]] &[[TMS]], and in a different example than the one presented in this section, the number of features encoded can be much larger than the number of neurons.


#### Combinatorial Interpretation Using Feature Channel Coding
`We demonstrate that even just the Layer 1 weight matrices are sufficient to reconstruct the entire formula, as long as the trained network was provided with enough training samples to generalize fairly well. In fact, we found that a straightforward algorithm allows us to reconstruct the formula (for this 2-variable AND special case): we take the absolute values of all entries of the Layer 1 weight matrix, and then find for each column of the resulting matrix which other column it is most closely correlated with. If column i is most closely correlated with column j, then we assume that input i is paired with input j in the Boolean formula`;
A:: H:: for n-AND ($n \uparrow$) and not-sufficient width($noise \uparrow$) they cannot reconstruct very good and their simple algo will fail

![[img71.png]]

- different model/network/layer sizes; 1 test when generalize 2 test reconstruction accuracy (10 different boolean formulas)
D::
	the bigger the model the harder,
	when hitting generalization we can do the reconstruction very better for all layer-sizes

#### Polysemanticity and Superposition

Getting back to our example network, if overlapping codes introduce noise, given that our network was trained on 8 clauses using 16 neurons in the first layer, the training could have found a coding that had one code row per clause: one monosemantic neuron per feature. In this way, there would be no overlaps among codes, and thus no cross-feature noise. However, as in the matrices resulting from our training, we see that the training settled on multiple overlapping codes and the neurons are polysemantic.

<div style="color:gold;text-align:center">In other words, polysemanticity appears even when there are fewer features than neurons</div>
A:: [[TMS]] not only the num-neurons > num-features the sparsity is not that much (they said 2-6 neurons) out of 16; thats 12.5% to 37.5% resulting in 87.5 to 62.5 % of sparsity versus the >95% setup ehlage used


### Combinatorial Analysis of a Scaling Law

analyze scaling laws around:
- "how" a model computes Boolean formulas
- "why" the model breaks down as a result of increasing complexity

`To study this, we start with a formula with a small number of clauses, and gradually increase the number of clauses in the formula, until the point the model is no longer able to learn the formula accurately`<br>
	`Note that this does not change the size or structure of the network or the size of its inputs in any way. It merely creates a Boolean formula with a more complex underlying truth table for the model to learn.`


1. input : 32 variables
2. single hidden layer; with W=16,32,64 + bias and ReLU after
3. 1 neuron for output + sigmoid and + output layer bias
4. we test formulas with number of clauses being: 2, 4, 8, 12, 16, 24,
32, 42, 56, and 64.

\* In all cases, we average results over 10 trials, each with a different random Boolean formula (an OR of clauses in 32 variables ==> DNF)

- 100 epochs + early stopping on 20,000 samples

\* We use the Adam optimizer with a learning rate of 0.001, a batch size of 64, and a patience of 10 epochs for early stoppin

\* NOTE: this time 4-6 variables are true (MORE SPARSITY : cause they use 32 input instead of 16)

![[img72.png]]

`In other experiments, not described in this paper, we see that the fraction of negative and positive rows is strongly influenced by the fraction of positive and negative examples in the training set. For example, if the training set has 90% positive examples instead of 50% positive examples, there will be very few negative rows`

> [!abstract] Why Positive Examples Increase $W_2$ Weights and Negative Examples Decrease Them
>
> **Setup:** One hidden ReLU layer followed by a sigmoid output.
>
> - $h_j=ReLU(W_{1,j:}x+b_j)\geq0$ — activation of hidden neuron $j$.
> - $z=\sum_j w_{2,j}h_j$ — output logit.
> - $p=\sigma(z)$ — predicted probability of True.
> - $y\in\{0,1\}$ — ground-truth Boolean label (positive example = $1$, negative = $0$).
>
> **Loss:** Binary Cross-Entropy (BCE)
>
> $L=-[y\log p+(1-y)\log(1-p)]$
>
> **Backpropagation:** We want to know how training changes $w_{2,j}$.
>
> By the chain rule:
>
> $$
> \frac{\partial L}{\partial w_{2,j}}
> =
> \underbrace{\frac{\partial L}{\partial p}}_{-\frac yp+\frac{1-y}{1-p}}
> \underbrace{\frac{\partial p}{\partial z}}_{p(1-p)}
> \underbrace{\frac{\partial z}{\partial w_{2,j}}}_{h_j}
> =
> (p-y)h_j
> $$
>
> **Gradient Descent Update:**
>
> $$
> \Delta w_{2,j}=-\eta(p-y)h_j
> $$
>
> Since ReLU guarantees $h_j\geq0$, the direction of the gradient depends on the label:
>
> - **Positive example ($y=1$):**
>   $\Delta w_{2,j}=\eta(1-p)h_j\geq0$ → weight increases or stays unchanged.
> - **Negative example ($y=0$):**
>   $\Delta w_{2,j}=-\eta ph_j\leq0$ → weight decreases or stays unchanged.
>
> **Numeric example:** $h_j=2$, $p=0.3$, $\eta=0.1$.
>
> - If $y=1$: $\Delta w_{2,j}=0.1(0.7)(2)=+0.14$
> - If $y=0$: $\Delta w_{2,j}=-0.1(0.3)(2)=-0.06$
>
> **N::** This explains why the balance of positive/negative training examples can influence the fraction of positive and negative $W_2$ weights (positive vs negative witnesses). But **50/50 labels do not mathematically guarantee 50/50 witnesses**: update magnitudes also depend on $p$ and $h_j$.
>
> **N::** The derivation is exact for the instantaneous BCE gradient and vanilla SGD without additional regularization. The paper uses Adam, whose optimizer state means individual parameter updates do not necessarily follow the current example's gradient direction.

{Fully understanding and quantifying this phenomenon is an interesting open problem, but for this work, we maintained a balanced distribution of positive and negative examples}

- Positive witnesses: \($w_{2,j}>0$\), pushing the output toward True.
- Negative witnesses: \($w_{2,j}<0$\), pushing the output toward False.

the sign of that weight differentiates how the model uses that neuron, for positive or negative witnesses


![[img73.png]]

D:: number of positive rows(positive w2 row) increase a bit but settle near 50% fraction wise for all layers and the number of positive rows with negative bias tend to decrease a bit settling at 40% which 40%of50% we doing 80% of the positive rows have negative biases and follow our ideal AND detector while some  ten to reach a small positive bias(WHEN WE MOVE TO MORE CLAUSES):{this is where the simple AND-detector explanation stops being sufficient}
![[img74.png]]

D:: i know that the general pos of rows decrease a bit and pos claude rows dec a bit and neg clause rows inc a bit so they all settle at 0.5 approximately but wtf for non clauses
	"Non-clause means the variable does NOT appear anywhere in the target formula"
At sufficiently many clauses, almost every input variable is used. The non-clause curves disappear because there may be no unused inputs left to measure.
for clause rows both neg and pos rows have their contribution but for non-clause the negatives *USUALLY* tend to do better not raising false positives in comparison to non-clause positive rows but authors mention their small magnitude overwhelms their sign

D:: Networks with different widths start failing at different levels of task complexity, but their overall weight-sign and bias-sign trends are similar. So these simple statistics cannot explain why the narrower networks fail earlier.


#### Feature Channel Coding is Real

we study what patterns of positive and negative values in the weight matrix the clauses of the Boolean formula line up with. We partition the patterns into five different types:
	4P, 4N, 3P1N, 3N1P, and 2P2N;
		for example, 3P1N represents the four variables of a clause lining up with a row of the weight matrix with 3 positive values and 1 negative value

PAUSE:: Combinatorial Interpretability — Section 4.1
	What I understand:
		that there is a very nice neuron pattern to a learned task that we can both identify and also discover, based on each task/formula we need the network to compute;
	What I don't understand:
		i didn't get the whole positive negative thing and where the paper is taking me
	The exact point where I lost the argument:
		a bit started at the figure with negative/positive w2 and w1 bias; then boom at section 4


NEGATIVE W1 bias and W2 weight(negative row):
1. Negative \($W_1$\) bias: Acts as a threshold. For a 2-AND, one active input isn't enough to activate the neuron; both inputs must provide sufficient signal.

2. Negative \($W_2$\) weight: Cancels false-positive evidence from other neurons when overlapping feature channels respond to the wrong combination of inputs.

$$
f=x\land y\land z\land w
$$

They inspect the four columns corresponding to \(x,y,z,w\), within one row (neuron) of \(W_1\).

For example:

|Pattern|\(W_{j,x}\)|\(W_{j,y}\)|\(W_{j,z}\)|\(W_{j,w}\)|
|---|---|---|---|---|
|4P|+|+|+|+|
|4N|−|−|−|−|
|3P1N|+|+|−|+|
|3N1P|−|−|+|−|
|2P2N|+|−|+|−|

![[img75.png]]
D:: num of 4p and 4n decrease giving more room to balanced clauses representations within neurons 3p1n and 1p3n and 2p2n; kinda demonstrating the moving from monosemantic to polysemantic C:: [[TMS]] and showing that this a sign of learning compared to random nets
	NOTES:
		1. This does NOT demonstrate a transition from monosemantic to polysemantic representations. A 4P pattern is not a monosemantic neuron. One neuron can have a 4P pattern for multiple clauses simultaneously.

The relevant finding is:

> As the number of clauses grows, each clause gets fewer complete 4P coding patterns. Other mixed-sign patterns become more common, while the trained distribution differs substantially from the random baseline.

niche: And crucially, the 4P frequency is much higher than random, especially for simpler formulas, AND FOR HARDER FORMULAS WHEN WIDTH IS SUFFICIENT; so
D:: 4p and 4n are cleaner representations while 3p1n and 1p3n are a bit noisy more normal representations

their words
<p style="color:teal">
We see that when the number of clauses is small, the clauses exhibit a large number of 4P patterns	However, this would not be possible when the number of clauses increases
</p>
--- This is evidence that these patterns are central to how the
network has learned the Boolean function, which is exactly what the feature coding hypothesis
predicts.

 <p style="color:#FA2A55">We believe that this is due to 4P and 4N being preferable and leading to more precise results when there is room for them, but when there is not such room, the network uses 3P1N and
3N1P as an approximation to the better patterns, since more of them can fit into the network</p>

2P2N is always suppressed, although it becomes less so as the clauses
increase. This is not surprising, since 2P2N is not helpful for feature channel coding of positive rows. However, as the number of clauses increases, through random chance some of the clauses will
increasingly see them showing up

`Perhaps most importantly, we also want to make clear that with all three network sizes, the error starts to accumulate right around the time that the number of 4P patterns per clause decreases below a threshold between 1.5 and 2.`

Once the network is no longer able to ”pack in” enough of the 4P patterns, it is no longer able to properly learn the function

H:: is there C::[[TMS]] to 4p,4n being near-orthogonal and at 2p2n they do a lot if interference; let's say we 10-AND; when we at 10p and 10n the signal is much cleaner that 5p5n

~As pointed out above, the saturation of the 4P patterns seems to be a real limitation of the
network.
	C:: [[TMS]] sufficient width --> no interference? we are doing a dense mixed representation of a sparse monosemantic network??

We first point out that the positive rows have roughly half positive (coding) values, and half of them are negative
<span style="color:yellow">The reason for half neg and half pos neurons is :</span>
	This is necessary to group the inputs contained in a feature together if all inputs were positive it would not be possible to distinguish 4 inputs from the same ANDclause being true from 4 inputs from different AND clauses being true
	$F(x)=(x_1\land x_2\land x_3\land x_4)\lor(x_5\land x_6\land x_7\land x_8)$
	**Case 1 — Selective weights:**
		- $W_{1,j:}=[+1,+1,+1,+1,-1,-1,-1,-1]$, bias $=-3$
		- $(x_1,x_2,x_3,x_4)=1$ → $ReLU(4-3)=1$ ✅ True
		- $(x_1,x_2,x_5,x_6)=1$ → $ReLU(0-3)=0$ ✅ False
	**Case 2 — All positive weights:**
		- $W_{1,j:}=[+1,+1,+1,+1,+1,+1,+1,+1]$, bias $=-3$
		- $(x_1,x_2,x_3,x_4)=1$ → $ReLU(4-3)=1$
		- $(x_1,x_2,x_5,x_6)=1$ → $ReLU(4-3)=1$ ❌ Can't distinguish!

D:: More positive weights allow more 4P patterns per neuron, but too many positive weights destroy selectivity. The network needs a balance of positive/negative weights, limiting how many 4P patterns can fit.

<span style="color:yellow">To distinguish</span>
The trade-off is:
- More positive weights → more clauses can have 4P patterns in the same neuron.
- Too many positive weights → the neuron becomes less selective and may activate on incorrect combinations.
Q:: Could the approximately 50/50 pos-neg balance  be inherited from symmetric initialization rather than being computationally necessary

<div style="border:1px solid teal;padding:10px">
If we have ℓ input variables, each row will have roughly ℓ/2 positive values that can go towards 4P patterns</div>


Let ρ be the fraction of positive rows. If there are j hidden neurons, then the total number of positive entries in positive rows will be roughly $\frac{jℓρ}{2}$

Each 4P pattern requires 4 of those positive entries. There may be some overlap between the 4 positive entries of different 4P patterns, but since the clauses are chosen randomly, that overlap will be small, and we shall ignore that effect here (but we note that for clauses of size 2 that overlap is much more significant, and in fact we see that networks trained on such smaller clauses can handle a much larger number of clauses).
	D:: The stronger explanation for why 2-AND can fit more clauses is that each clause uses fewer positive entries, and with many clauses, shared entries can be reused across multiple patterns.

As a result, the average number of 4P patterns per clause, when
there are k clauses, will be $\frac{jℓρ}{8k}$ . Since ρ is approximately 1/2, this will be roughly $\frac{jℓ}{16k}$ This explains the saturation point we see in the above graphs. For example, when j = k = ℓ = 32, according to this formula, we would not expect to see more than 2 occurrences of 4P per clause.


#### 4.3 Codes as Negative Witnesses
#### 4.4 Code Interference

![[img76.png]]

we depict the number of clauses that do not coincide with any 4P rows. This is depicted on the right side - the left side is a duplicate of Figure 4, shown again here for convenience.
> [!abstract] Figure 10 — Code Size & Overlap
> **Q:: Does sharing neurons between different Boolean clauses cause the network to fail as the number of clauses grows?**
>
> ### 1. What is a clause's code?
> Consider two 4-AND clauses:
>
> $C_A=x_1\land x_2\land x_3\land x_4$
>
> $C_B=x_5\land x_6\land x_7\land x_8$
>
> Suppose we have **6 positive-witness neurons** ($W_{2,j}>0$), with these first-layer sign patterns:
>
> | Neuron | $C_A$ weights | $C_B$ weights |
> |---|---|---|
> | 1 | `++++` | `++--` |
> | 2 | `++++` | `++++` |
> | 3 | `+--+` | `++++` |
> | 4 | `++++` | `++++` |
> | 5 | `--++` | `--++` |
> | 6 | `++++` | `-+++` |
>
> A clause's **4P code** is the set of positive-witness neurons where all four weights corresponding to that clause are positive.
>
> Thus:
>
> $\operatorname{Code}(C_A)=\{1,2,4,6\}$
>
> $\operatorname{Code}(C_B)=\{2,3,4\}$
>
> Neurons **2 and 4 belong to both codes** — they participate in representing both clauses.
>
> ### 2. Understanding the two curves
>
> **🔵 Blue — Average code size**
>
> Number of 4P neurons representing each clause.
>
> In our example:
>
> $$
> \text{Code size}=\frac{4+3}{2}=3.5
> $$
>
> **🟢 Green — Average pairwise code overlap**
>
> Number of 4P neurons shared by two clauses.
>
> $$
> |\operatorname{Code}(C_A)\cap\operatorname{Code}(C_B)|=|\{2,4\}|=2
> $$
>
> **The Y-axis measures neuron rows, NOT the number of clauses.**
>
> For $k$ clauses, both quantities are averaged across clauses/clause pairs and training runs.
>
> **Important:** Clauses with zero 4P coding rows are excluded from Figure 10's averages. This is why its blue curve differs from Figure 7.
>
> ### 3. Reading Figure 10
>
> For $j=64$:
>
> | Clauses ($k$) | Avg. code size 🔵 | Avg. overlap 🟢 |
> |---|---|---|
> | 2 | ~14 | ~9 |
> | 64 | ~2.5 | ~1 |
>
> As $k$ increases:
> - **Code size decreases:** fewer 4P neurons available per clause.
> - **Absolute overlap decreases:** fewer shared 4P neurons between pairs of clauses.
> - All three widths show broadly similar trends, with different scales.
>
> **N::** Decreasing pairwise overlap does NOT necessarily mean decreasing polysemanticity. A neuron may still participate in many different clauses. Pairwise overlap and total polysemanticity are different measurements.
>
> ### 4. What does this tell us about network failure?
>
> The authors consider two competing explanations:
>
> - **H1 — Insufficient code size:** As $k$ grows, each clause receives too few 4P coding neurons.
> - **H2 — Excessive code overlap:** Different clauses share too many neurons, potentially creating harmful interference.
>
> **Observation:** As task complexity increases, both code size and absolute overlap decrease, while narrower networks begin failing.
>
> **Authors' interpretation:** They see no indication that code overlap is responsible for training failure. The results are more consistent with limited 4P coding capacity being the bottleneck.
>
> **D::** The network appears to run out of sufficient 4P coding patterns as the number of clauses grows, rather than failing because pairwise code overlap becomes larger.
>
> **C::** [[TMS]] — Shared neurons resemble polysemantic representations, but sharing does not automatically imply harmful interference.
>
> **Caution:** Figure 10 is correlational, not causal. Also, excluding zero-code clauses can hide how many clauses have lost their 4P representation entirely.
>
> $$
> \boxed{\text{Code overlap}\neq\text{harmful interference}}
> $$


#### 4.5 Towards Combinatorial Scaling Law
![[img77.png]]


similar data from a more traditional scaling law perspective, where we keep the number of features (clauses) fixed at k = 64, and increase the size of the hidden layer. We plot both the error and the frequency of 4P codes in positive rows (blue) and 3N1P codes in negative rows (green) versus the size of the hidden layer.
	They are not claiming 3N1P is the only useful negative-witness pattern.
	BUT NOTATION-WISE:
		- Positive-witness neurons $W_2>0$ → 4P: Detect completed AND clauses and contribute positive evidence.
		- Negative-witness neurons $W_2<0$ → 3N1P: Detect incomplete clauses and contribute negative evidence, suppressing false positives.

This provides an easily explainable scaling law: the network’s size implies a capacity to code the feature channels, with smaller networks being more limited in their coding ability, which explains the higher error rate. #niche

- As discussed in Section 4.2, there is a limit to how much of the 4P pattern can fit into the network, and the network roughly achieves that limit.
- As before, when the hidden layer size increases and there is more space, the network starts to not need to take full advantage of that extra space.

D:: When width is limiting, the network nearly saturates its available 4P coding capacity. As width increases, extra coding capacity becomes unnecessary, so the network stops packing patterns as densely.

#### 4.6 How Feature Channel Codes Emerge

what is learned when
![[img78.png]]
D::
	4p pos $\uparrow$ , 4p neg $\downarrow$,
	3n1p neg $\uparrow$, 3n1p pos $\downarrow$,
	3p1n neg $\downarrow$, 3p1n pos $\downarrow$,
	at last 3n1p neg > 4p pos > 2p2n neg

D:: During training, the network organizes sign patterns into specialized roles:

| Pattern | Positive witness ($W_2>0$) | Negative witness ($W_2<0$) |
|---|---|---|
| **4P** | ↑ Rapidly, then stabilizes. Detects complete AND clauses. | ↓ Disappears. Would penalize complete clauses. |
| **3P1N** | ↓ Remains relatively stable at ~3–4. Partial positive detection. | ↑ Late in training. May contribute to negative corrections, but its role is unclear. |
| **3N1P** | ↓ Suppressed. Poor positive clause detector. | ↑ Late and strongly. Detects incomplete clauses and suppresses false positives. |
| **2P2N** | ↓ Strongly. Initially common but progressively abandoned. | ↑ Early, then ↓. Initially provides negative evidence but is increasingly replaced by 3N1P. |

D:: **Two-stage learning dynamics:**
1. **Early:** 4P positive codes emerge rapidly, while 2P2N initially dominates negative witnesses. Error remains high (~55%).
2. **Late:** Positive codes are already stable, but negative witnesses reorganize from 2P2N toward 3N1P. Training error finally approaches zero.

D:: Learning complete-clause detection appears easier/faster than learning the negative corrections needed to distinguish true clauses from misleading partial activations.

N:: These computational roles are the authors' proposed interpretation of sign patterns, not proof of individual neurons' functions.

D:: Training favors complementary positive/negative witnesses: **4P detects completed clauses; 3N1P penalizes incomplete ones.** These are proposed computational roles inferred from sign patterns, not guaranteed functions of individual neurons.
Note:
	that the starting points of the curves are all about where we would expect through randomly setting each matrix entry to either positive or negative with equal probability

The authors discovered something surprising: the network learns the positive coding patterns early, but still cannot solve the task. It only succeeds much later, when the negative coding patterns reorganize.

---

 **STOP::**
	1. Can I explain why the central result holds, not just repeat it?
		yes cause the setup is boolean functions and the major rules are pos rows contribute neg rows neutralize (USUALLY) and the rest are noise-interference
    2. Have I understood the evidence/derivation and its limitations?
	    yes to a certain extent
    3. What specifically would the remaining pages teach me?
		CH5:
			Broader evidence for feature-channel coding: OR/CNF, De Morgan transformations, and a 1D vision task. Shows that a learned code can reveal more than the final classifier output.
		CH6:
			A proposed bridge from distributed representation to explicit computation. Introduces $W_i\approx C_iD_i$, a decode–compute–encode interpretation, and preliminary recovery of hidden feature codes. Directly relevant to compression as a probe.
		CH7:
			Tests multiple outputs sharing a hidden layer. Provides evidence of feature-channel allocation, some shared negative witnesses, and capacity limitations. Does not actually establish the framework for deeply stacked networks.

\* might get back to
	CH6 : Modeling Computation and Combinatorial Disentanglement
	& fig20 on page35 after [[COMPLEXITY OF NEURAL COMPUTATION IN SUPERPOSITION]]

---

POST::
1. What did they actually establish?
	- First they introduce another notation they keep pushing on "COMBINATORIAL" analysis,...
	- looking at something combinatorially is basically not analyzing the raw value but doing it "Studying how discrete elements can be selected, arranged, and combined"
	-  they analyze the weight matrices in +- groups/manner to utilize the neural computation
	- the whole setup is a one-layer network, aka. one hidden layer and mostly: linear(in,x)+bias->relu->relu(x,output)+bias?->sigmoid
	- then their notation of computation or their way of representing it is to do boolean functions where the input is $x_1,\dots, x_m$ and the output is a single boolean function like $F(x)= (x_1\land x_2)\lor(x_5\land x_6)$ and the input are hard boolean but in network they use relu so either 0 or a realNumber and the output is sigmoid so FALSE:<= 0.5 and TRUE >= 0.5;
	- then they analyze the weights of a trained network to represent a function and they see that there are neurons that fire-off for different feature codes: feature codes are a channels, representation that multiple neurons calculate/represent based on some neurons ; they mostly do
			- W1 weights where each neuron(m columns for $x_1 \dots x_m$ light up for some inputs that shows their and)
			- W1 bias that acts as a thresholds
			- So the ideal AND-detector is ReLU(x1w1,x2w2-b) so it should be ReLU(1+1-1) the bias avoid it to not activate with one input
			- W2 which decides which row can contribute positively and which row can contribute negatively(i will say it just now)
			- the negative rows are the neuron that activate and contribute in a negative way to Neutralize the false activation
			- some additional points on the emergence of them; which feature channel codes rise(become more) and which fall
			- a scaling law notation for it
			- an interesting thing that if the pos and neg examples are imbalanced in the training data the weights +- count would also become imbalanced
			- the nail in the coffin was increase clauses in the boolean formula or increasing the task complexity to see the network fail and they loosely and not generally tied it to the inability of the network to compact more clean feature code (4p) and distinguish them (3n1p);
2. What changed in my thinking?
	THEY APPROVED MY SUFFICIENT WIDTH , that we need sufficient width so neural codes can be distinguished and enough neuron to represent them ( for y-ANDs we need YP patterns and sufficient (Y-1)P1N,... ; they didn't mention large somes of and high numbers for AND) but they backed up my sufficient width hypothesis from another lens
3. What deserves revisiting?
	the vague relation with the [[TMS]] superposition and interference
