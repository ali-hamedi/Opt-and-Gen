---
authors: Micah Adler, Nir Shavit
tags: [paper, lens/representation, lens/emergence]
---
# ON THE COMPLEXITY OF NEURAL COMPUTATION IN SUPERPOSITION


---

PRE::
	Why am I reading this?
		press on the computation in a NN which what i'm looking for and it's link to generalization but from a lens of "COMPRESSION" , i think this paper is putting a *superposition* effect on it
	What do I expect it to claim?
		that more features in a neuron is not a good thing? and it's more overhead for complex tasks and moving to bigger sparse ideal models is better?
	Which trench/lens question does it attack?
		`lens/representation`  `lens/emergence`


---

~ *Superposition, the ability of neural networks to represent more features than neurons, is increasingly seen as key to the efficiency of large models.*
	Q:: Is superposition actually beneficial in large models, or is it merely a capacity mechanism with tradeoffs? cause ehlage [[TMS]] didn't explicitly say so (they proved for a toy model but didn't do the same for large models)


H1 — Superposition = efficiency
	More concepts stored in fewer neurons → fewer parameters needed.

H2 — Superposition = necessity/tradeoff
	The model uses superposition because dimensions are limited, but interference hurts interpretability/performance.
	A:: [[COMBINATORIAL INTERPRETABILITY]] answered this network use polysemantic neuron even with more param/neurons than features

H3 — Superposition = scaling strategy
	Large models have enough dimensions that superposition allows richer representations, but we don't know if it improves compute efficiency.


This paper investigates the theoretical foundations of computing in superposition, establishing complexity bounds for explicit, provably correct algorithms.

## Complexity Bounds

[[Asymptotic Complexity#Bounds]]


This paper studies **algorithmic complexity**, not hardware efficiency.

The question is:

> If a neural network stores information in superposition, what computational resources are fundamentally required to perform the computation?
The goal is understanding the tradeoff:

$$
\text{representation compression}
\leftrightarrow
\text{computational complexity}
$$

---


[[Model Complexity Measures#Metrics]]


---

they present the first lower bounds for a NN computing in superposition-> for a broad class of problems, including permutations:
	Input:
$$
[3,1,2]
$$
Output:
$$
[1,2,3]
$$
or:
		"apply some rearrangement." A permutation is: $f(x)=\pi(x)$

and pairwise logical operations:
	Input:
$$
(a,b)
$$
	Output:
$$
a \oplus b
$$
or:
$$
a \land b
$$
computing $m^′$ features in superposition requires at least $Ω(\sqrt{m^′ *log(m^′)})$neurons and $Ω(m^′ * log(m^′))$ parameters

<span style="color:teal">This implies an explicit limit on how much one can sparsify or distill a model while preserving its expressibility</span>
> [!note]
> ## Complexity Limit of Superposition
>
> Superposition allows a model to represent more features than neurons, but compression has a fundamental limit.
>
> For $m'$ output features in the studied problem families:
>
> $$
> \text{neurons} \geq \Omega(\sqrt{m'\log m'})
> $$
>
> $$
> \text{parameters} \geq \Omega(m'\log m')
> $$
>
> Example:
>
> Suppose:
>
> $$
> m'=10,000
> $$
>
> A naive representation:
>
> $$
> 10,000\text{ features}\rightarrow10,000\text{ neurons}
> $$
>
> Superposition compresses this:
>
> $$
> 10,000\text{ features}\rightarrow\text{fewer neurons}
> $$
>
> But the lower bound gives:
>
> $$
> \sqrt{10000\log_2(10000)}\approx365\quad\text{(constants suppressed)}
> $$
>
> So, in this unit-constant scaling illustration:
>
> $$
> 10,000\text{ features}\rightarrow\text{about }365\text{ neurons at the lower-bound scale}
> $$
>
> The theorem alone does not give a numeric minimum width for exactly 10,000 features.
>
> ---
>
> ### Sparsification
>
> Removing weights:
>
> $$
> \text{dense model}\rightarrow\text{sparse model}
> $$
>
> The question:
>
> "Can we remove $99.9\%$ of weights and keep the same computation?"
>
> The bound says:
>
> $$
> \text{too much pruning}\rightarrow\text{loss of expressibility}
> $$
>
> ---
>
> ### Distillation
>
> Teacher:
>
> $$
> \text{large model}\rightarrow\text{small student}
> $$
>
> The question:
>
> "Can the student be arbitrarily smaller?"
>
> The answer:
>
> No. If the computation requires representing $m'$ interacting features, the student still needs:
>
> $$
> \Omega(m'\log m')
> $$
>
> parameters.
>

And complements empirical scaling laws by implying the first subexponential bound on capacity:
	<span style="color:gold">a network with n neurons can compute at most </span>$O(\frac{n^2}{log(n)})$ <span style="color:gold">features.</span>
	The paper gives:
$$
m' \leq O\left(\frac{n^2}{\log n}\right)
$$
$n$ = number of neurons
	$m'$ = number of features the network can compute in superposition
	Derivation intuition:
		$\displaystyle n \geq \Omega(\sqrt{m'\log m'})$
		Ignoring constants:
			$n\approx\sqrt{m'\log m'}$
		Square both sides:
			$n^2\approx m'\log m'$
		Rearrange:
			$m'\approx\frac{n^2}{\log m'}$
		and asymptotically:
			$\log m'\approx\log n$
		giving a capacity roughly:
			$m'=O(\frac{n^2}{\log n})$
	Intuition:
		Without superposition:
			$n$ neurons $\rightarrow n$ features
		With superposition:
			$n$ neurons $\rightarrow \frac{n^2}{\log n}$ features
	Superposition gives **superlinear capacity**, but the logarithmic penalty means capacity does not grow freely.


Conversely, we provide a nearly tight constructive upper bound: logical operations like pairwise AND can be computed using $O(\sqrt{m^′} *log(m^′))$ neurons and $O(m^′ log^2(m^′))$ parameters.


 <span style="color:#FA2A55">There is thus an exponential gap between the complexity of computing in superposition (the subject of this work) versus merely representing features which can require as little as O(log m′) neurons based on the Johnson-Lindenstrauss Lemma.  </span>:
	we cannot say ok we can project m' features into n' neurons and we fine we need the computation also and we can project to much less dimension
		representation:
			$m'$ features -> $O(\log m')$ neurons *Johnson-Lindenstrauss Lemma*
			Example:
				$1,000,000\text{ features}$ -> $O(\log 1,000,000)\approx20$ $\text{neurons}$
		computation:
			$m'$ features -> $n\geq\Omega(\sqrt{m'\log m'})$ neurons
			Example:
				$1,000,000\text{ features}$ -> $\sqrt{1,000,000\log_2(1,000,000)}\approx4,464$ $\text{neurons}$, ignoring the hidden constant in $\Omega$

$$
\boxed{ \text{storage capacity} \gg \text{computational capacity} }
$$
$$
\boxed{ \text{represent} \ll \text{compute} }
$$

Our work analytically establishes that the number of parameters is a good estimator of the number of features a neural network computes

### TOY SETUP

The paper does not analyze full neural networks directly.
They study **parallel $k$-wise ANDs**.

Example:

A normal network computes:

$$
y_1 = x_1 \land x_2 \land x_3
$$

$$
y_2 = x_4 \land x_5 \land x_6
$$

$$
y_3 = x_7 \land x_8 \land x_9
$$

where each AND computation could have its own neurons.

Their question:

> Can many AND computations share the same neurons through superposition?

Instead of:

$$
\text{AND}_1 \rightarrow n_1
$$

$$
\text{AND}_2 \rightarrow n_2
$$

they study:

$$
\text{AND}_1+\text{AND}_2+\text{AND}_3
\rightarrow
\text{shared hidden representation}
$$

The challenge is recovering each computation despite interference.


### Everything is derived from this toy computational setup:
lower bounds: how many neurons/parameters are fundamentally required
upper bounds: explicit constructions showing how efficient computation can be achieved
capacity: how many features can be computed in superposition
mechanisms: what geometric/algorithmic strategies allow efficient computation


The results are proven for:

$$
\text{parallel Boolean functions (especially $k$-wise AND)}
$$

not directly for:

$$
\text{GPTs, CNNs, or arbitrary neural computation}
$$

## Problem Formulation

We consider a neural network tasked with computing a collection of Boolean formulas in parallel.

Formally, let: $F = \{f_1, \ldots, f_{m'}\}$ be a set of $m'$ Boolean formulas, each defined over $m$ input variables. Let: $U \subseteq \{0,1\}^{m}$ be a set of admissible inputs, where each $u \in U$ is an instantiation of the $m$ Boolean variables. Our goal is to construct a neural network $N(F)$ such that, for every input $u \in U$, the network computes: $(f_1(u), \ldots, f_{m'}(u))$ (possibly with errors on some $u \in U$).

Example

Let: $m=2$

meaning we have two input bits:

$$
u=(a,b)\in\{0,1\}^2
$$

Define:

$$
F=
\{
f_1=\text{AND},
f_2=\text{OR},
f_3=\text{XOR},
f_4=\text{XNOR}
\}
$$

Therefore:

$$
m'=4
$$

The input space is:

$$
U=\{(0,0),(0,1),(1,0),(1,1)\}
$$

The network:

$$
N(F): (2,100)\rightarrow(100,4)
$$

takes the two input bits, processes them through a hidden layer, and outputs four values:

$$
[f_1(u),f_2(u),f_3(u),f_4(u)]
$$

corresponding to:

- output 1 → AND
- output 2 → OR
- output 3 → XOR
- output 4 → XNOR


We view each input u as identifying which features are active --> $u=(1,0,1,0)$
means:
- feature 1 active
- feature 2 inactive
- feature 3 active
- feature 4 inactive

So:
$$
\boxed{ u=\text{which features are currently ON} }
$$

A class F of problems F we study here (and then generalize), is 2-AND, introduced by consisting of all ordered sets of m′ pairwise ANDs of m variables.
## 2-AND Problem Class: $F_{m,m'}$

The paper studies a class of problems called **2-AND**.

Each problem consists of $m'$ Boolean functions:

$$
F=\{f_1,\dots,f_{m'}\}
$$

where each $f_i$ is an AND between two of the $m$ input variables.

Example:

$$
f_1=x_1\land x_2
$$

$$
f_2=x_3\land x_5
$$

For fixed $m$ (number of input variables) and $m'$ (number of AND functions), they define:

$$
F_{m,m'}
$$

as the set of all possible ordered collections of $m'$ 2-AND functions.

### Counting the number of possible problems

For one AND function, we choose 2 variables from $m$:

$$
\binom{m}{2}
$$

For $m'$ distinct output functions, first choose $m'$ AND formulas from the $\binom{m}{2}$ possible pairs:

$$
\binom{\binom{m}{2}}{m'}
$$

Because the outputs are ordered ($f_1,f_2,\dots,f_{m'}$), arrange those chosen formulas:

$$
m'!
$$

Therefore:

$$
\boxed{
|F_{m,m'}|=
\binom{\binom{m}{2}}{m'}m'!
}
$$

If repetitions were allowed instead, independent choices would give $\binom{m}{2}^{m'}$ ordered outputs, with no additional $m'!$ factor.

[Paper, problem formulation](https://arxiv.org/html/2409.15318v3).

Meaning:

$$
\boxed{
\text{number of possible problems}
=
\text{choose AND formulas}
\times
\text{arrange outputs}
}
$$

The network's task is to take the $m$ input variables and compute all $m'$ AND functions in parallel, potentially using superposition.

<span style="color:pink">We also study the Neural Permutation problem, where m′ = m and F is the set of all permutations of the identity function on m Boolean inputs</span>

- Our primary measure of complexity is n: the number of neurons in N (F)
- We also are interested in the total parameter count of N (F ) which is a function of m.
- A model is said to compute in superposition if n < m
*we impose a feature sparsity constraint on the inputs U .We say U is feature sparse v if every u ∈ U has at most v ones. When v ≪ m*


Lower Bounds:
	Our lower bounds hold for a general computational model (defined below), that encompasses neural networks irrespective of specific architectural details like activation functions or connectivity patterns. We introduce a general technique within this model, and then use this technique to show that the minimum description of the parameters of the neural network must be at least $Ω(m^′ * \log{m^′})$ bits, for a broad class of problems that includes Neural Permutation, as well as $2-AND_{m,m^′}$ . For neural networks in our upper bound model using a constant number of bits per parameter, this implies $Ω(\sqrt{m′ * \log{m^′}})$ neurons are required
	A:: how do we know and 2-AND and Neural Permutation are sophisticated enough tasks to ensure bounds;
	O:: what if for a harder task we need more computation( bound become tighter so we can trust the upper bound) and we appreciate the demonstration of representation/storage-cpacity >> computation-capacity but i don't think the lower band is very reliable for harder tasks; it holds IFF we imagine the computation and task complexity are linear w.r.t eachother

D&A :: i mean if task harder lower bound "might" rise and upper band may fall; correct or not?

> [!info]
> ## Effect of Allowing Errors
>
> The paper proves lower bounds for both exact and approximate computation.
>
> **No errors allowed:**
>
> The network must compute every function exactly:
>
> $$
> \Omega\left(m'\log\frac{\binom{m}{2}}{m'}\right)
> $$
>
> bits of parameter description length are required.
>
> **Errors allowed:**
>
> The network can make mistakes on some inputs, reducing the requirement to:
>
> $$
> \Omega(m')
> $$
>
> Allowing errors removes the logarithmic factor:
>
> $$
> \Omega\left(m'\log\frac{\binom{m}{2}}{m'}\right)
> \rightarrow
> \Omega(m')
> $$
>
> Intuition:
>
> Exact computation requires every possible function to be distinguishable.
> With errors, different computations can share representations because some outputs are allowed to overlap.
>
> Therefore:
>
> $$
> \boxed{\text{errors weaken the information requirement, but do not remove the bottleneck}}
> $$

- **Main result:** Superposition does **not** allow unlimited feature computation.
    - A network with $n$ neurons can compute at most:
        - $O(n^2/\log n)$ output features.
- **Contrast: passive representation vs computation**
    - Passive storage:
        - JL lemma / Bloom filters allow:
        - $2^{O(n)}$ features represented with $n$ neurons.
    - Active computation:
        - Only polynomial capacity:
        - $O(n^2/\log n)$ features.
- **Key insight:**
    - Representation capacity is exponentially larger than computation capacity.
    - Storing many features ≠ performing useful computation on them.
- **Mechanistic interpretability implication:**
    - There is a fundamental limit on how many features a layer can actually compute, not just represent.
- **Compression implication:**
    - Pruning, quantization, and distillation cannot compress a model arbitrarily.
    - Beyond a point:
        - fewer parameters → loss of computational ability.

$$
\boxed{\text{Superposition increases capacity, but computation creates a fundamental bottleneck.}}
$$
### Upper Bound Construction: Near-Optimal Superposition

The paper constructs explicit neural networks for:

- $2$-AND$_{m,m'}$
- Neural Permutation

using:

$n=O(\sqrt{m'}\log m')$

neurons.

The lower bound was:

$n=\Omega(\sqrt{m'\log m'})$

neurons.

Therefore:

$$
\frac{O(\sqrt{m'}\log m')}
{\Omega(\sqrt{m'\log m'})}
=
\sqrt{\log m'}
$$

The construction is only a $\sqrt{\log m'}$ factor away from the optimal number of neurons.

---

### Parameter Description Length

Lower bound:

$$
\Omega(m'\log m')
$$

bits are required to describe the computation.

Their construction uses:

$$
O(m'\log^2m')
$$

parameters.

Because each parameter has:

$$
O(1)
$$

bits of description length, the total information is:

$$
O(m'\log^2m')
$$

bits.

Comparing:

$$
\frac{O(m'\log^2m')}
{\Omega(m'\log m')}
=
O(\log m')
$$

Therefore:

$$
\boxed{
\text{Their parameter description length is within a }\log m'\text{ factor of optimal.}
}
$$

Main takeaway:

> They provide an explicit superposition construction that is close to the theoretical minimum required for both neurons and parameter information.

>The paper first assumes $O(1)$ feature sparsity, meaning each input activates only a constant number of features. This can be generalized to sparsity $v$ (number of active features), with an additional complexity factor of $O(v^2v\log m)$. Higher sparsity increases the number of possible feature interactions, making computation in superposition more expensive. The constructions can also be extended to multi-layer networks and $k$-way AND functions.


#### Modeling Neural Computation

We use two models of computation for the neural network N (F ). For lower bounds we work in a general model of parameter driven algorithms, which subsumes neural networks (and more). For upper bounds we instantiate this
model with a standard neural network architecture

#### 2.1 Lower Bound: Parameter Driven Algorithms


$$
\forall F \in \mathcal{F}, \forall u \in U,\ T_P(F, u) = F(u).
$$
D::
	my explanation
		U: Input space -> $U=\{0,1\}^m$
		V: Output space -> $V=\{0,1\}^{m'}$
		$F\subseteq\{F:U\rightarrow V\}$
			means:
				$F= \{ AND,\ OR,\ XOR \}$
			Each task is a function:
				$F_i:U\rightarrow V$
		P:
			$F=\text{OR}$
			The weights that make this architecture compute OR are:
			$P(F)= \{ W_1,b_1,W_2,b_2 \}$
			So maybe:
			$P(OR)= (01010101...)$
			after encoding all the weights/biases into bits.
		T: Architecture
			$T=\text{Linear}(4,2)\rightarrow\text{Linear}(2,1)$
Example:
	input:
		$u=(1,0,0,1)$
	Then:
		$T(P(OR),u)=1$
Thus T is a single universal architecture that, given parameters $p = P (F)$ and an input $u ∈ U$ , outputs $F (u)$ for any $F ∈ F$.
They later generalize this definition to allow T to err on a fraction of inputs.

After establishing parameter lower bounds, we specialize to a network structure using the same kind of square n × n matrices as in our upper bound model below. For this structure, any lower bound of B parameters implies a lower bound of $Ω(√B)$ neuron

1 they establish the bounds on determining T and P for the network
2 They say the parameter lower bound is: $\Omega(m'\log m')$ and then the neuron lower bound is: $\Omega(\sqrt{m'\log m'})$ Are they using $B$ as: $B=m'\log m'$


#### 2.2 Upper Bound Model: Multi-Layer Perceptron (MLP)

For the upper bound, they specialize the abstract parameter-driven algorithm into a standard MLP.

The network has:

- depth $d$ (number of layers)
- fixed width $n$ (neurons per layer)

Each layer:

$L_i(z)=ReLU(A_i z+b_i)$

where:

- $A_i\in\mathbb{R}^{n\times n}$ are weights
- $b_i\in\mathbb{R}^{n}$ are biases

Each coordinate corresponds to one neuron:

$h_j=\max(0,\sum_k[A_i]_{j,k}z_k+[b_i]_j)$

The full network is:

$N(x)=L_d(L_{d-1}(...L_1(x)))$

Meaning:

$$
\boxed{\text{input}\rightarrow\text{MLP layers}\rightarrow\text{output}}
$$

They use this concrete architecture to build their upper-bound constructions.

`The network parameters are {Ai, bi} for 1 ≤ i ≤ d. We allow d to be arbitrary, though typically d ≪ n in practice. Note that n (the input dimension) need not equal m (the number of Boolean input variables) or m′ (the number ofBoolean formulas being computed). Instead, the n-vector input encodes the m variables under feature sparsity v. We say a layer computes in superposition if n < m′, `

`- We omit other common operations (e.g. batch normalization, pooling, or the quadratic activations of`
`- It remains open whether relaxing the ReLU restriction can yield significant asymptotic improvements for other problem`


---
![[img81.png]]
[[Input encoding via random compression]]

---


## On the Complexity of Neural Computation in Superposition
**Sections 3.2–5 | Supplementary Reading Notes**

*Source-derived summary — not my own deductions or interpretations. Detailed mathematical proofs are omitted.*

## 3 — Upper Bounds

**Q:: Can a neural network compute $m'$ Boolean functions using far fewer than $m'$ neurons, while keeping both inputs and outputs in superposition?**

The authors construct a neural network achieving:

$$
\boxed{n=O(\sqrt{m'}\log m')}
$$

With $O(m'\log^2m')$ parameters and $O(1)$ layers.

**Assumptions:**
- At most 2 input features are simultaneously active.
- Input and output representations are superposed.
- Interference must be sufficiently controlled to recover exact Boolean outputs.

**Central mechanism:** Approximate decompression $\rightarrow$ computation in shared neural channels $\rightarrow$ recompression $\rightarrow$ removal of interference.

### 3.2 — Neural Permutation in Superposition

**Goal:** Rearrange $m$ Boolean features without expanding the physical network to $m$ neurons.

Let $P$ be a permutation matrix.

The desired computation is:

$$
y'=Py,\qquad x'=CPy
$$

But the network only receives the compressed input $x=Cy$.

Construct:

$$
\boxed{T=CPD\in\mathbb R^{n\times n}}
$$

Then:

$$
Tx=CPDCy=CPy+CP\epsilon
$$

where $\epsilon=(DC-I)y$ represents decoding interference.

```text
COMPRESSED INPUT (x)
         │
         ▼
    D: Decompress
         │
         ▼
    P: Permute
         │
         ▼
    C: Recompress
         │
         ▼
   Remove interference
         │
         ▼
COMPRESSED OUTPUT (x')
```

- $D$ approximately recovers the original features.
- $P$ rearranges them.
- $C$ re-encodes them into $n$ dimensions.
- Bias/ReLU operations eliminate sufficiently small interference.

**Result:** Permutation can be performed entirely in superposition with $O(\sqrt m\log m)$ neurons.

### 3.3 — A Warm-Up: Single-Use 2-AND

**Goal:** Compute several pairwise ANDs when each input feature participates in **at most one output** (maximum feature influence = 1).

Example:

$$
f_1=y_1\land y_2,\qquad f_2=y_3\land y_4
$$

**Core mechanism: Output Channels**

Each output $f_i$ is assigned a sparse binary code $s_i$. The two inputs participating in that output share the same code.

```text
y1 ───┐
      ├──► Channel s1 ───► f1 = y1 ∧ y2
y2 ───┘

y3 ───┐
      ├──► Channel s2 ───► f2 = y3 ∧ y4
y4 ───┘
```

Within each channel, summation and a bias of $-1$ implement AND:

$$
\operatorname{ReLU}(y_i+y_j-1)
=
\begin{cases}
1 & y_i=y_j=1\\
0 & \text{otherwise}
\end{cases}
$$

**Full construction:**

$$
\boxed{
x_1=\operatorname{ReLU}
\left(C'_1D_1\operatorname{ReLU}(C_0D_0x_0+b)\right)
}
$$

| Component | Purpose |
|---|---|
| $D_0$ | Approximately decode the input |
| $C_0$ | Route paired inputs into shared output channels |
| $b=-1$ | Implement AND through ReLU thresholding |
| $D_1$ | Average channel activations, reducing interference |
| $C'_1$ | Encode outputs into a new superposed representation |

**Key insight:** The AND operation is performed through the overlap of two input codes in a shared computational channel.

The construction tolerates accidental overlaps between unrelated channels, then attenuates and removes their interference.

**At inference**, the large intermediate matrices are pre-multiplied into ordinary $n\times n$ neural-network weight matrices.

### 3.4 — High-Level Outline of the Main Algorithm

**Problem:** The single-use method is insufficient when one input participates in many different AND operations.

The authors introduce **feature influence**:

$$
\operatorname{Infl}(x_i)
=\text{Number of output functions affected by }x_i
$$

An input is classified as:

$$
\begin{aligned}
\text{Light: }&\operatorname{Infl}(x_i)\le m'^{1/4}\\
\text{Heavy: }&\operatorname{Infl}(x_i)>m'^{1/4}
\end{aligned}
$$

The output functions are partitioned into three cases:

| Output inputs | Algorithm | Coding strategy |
|---|---|---|
| Light + Light | Low-Influence-AND | Output channels |
| Heavy + Heavy | High-Influence-AND | Input channels |
| Light + Heavy | Mixed-Influence-AND | Hybrid |

**1. Output channels (low influence):** Assign codes to outputs and route their inputs into those codes. Effective when each input participates in relatively few computations.

**2. Input channels (high influence):** Assign reusable codes to inputs. Output functions are identified through overlaps between input codes. Effective when inputs are reused across many operations.

**3. Mixed channels:** Combine input and output channels. Extremely high-influence inputs require additional handling to avoid excessive interference.

```text
              ALL 2-AND OUTPUTS
                       │
          ┌────────────┼────────────┐
          ▼            ▼            ▼
       Light/Light  Heavy/Heavy  Light/Heavy
          │            │            │
       Output        Input        Hybrid
       channels      channels     channels
          │            │            │
          └────────────┼────────────┘
                       ▼
              COMPRESSED OUTPUT
```

The subproblems occupy separate regions of the matrices to prevent mutual interference.

**Result:** All three cases can be handled with:

$$
\boxed{n=O(\sqrt{m'}\log m')}
$$

The detailed constructions and correctness proofs are in Appendix B.

## 4 — Lower Bounds

**Q:: What is the minimum number of parameters and neurons necessary to compute these functions, even with an optimal construction?**

The authors use a general **parameter-driven algorithm**:

$$
\boxed{T(P(F),u)=F(u)}
$$

- $T$: Fixed computational procedure (analogous to a fixed architecture).
- $P(F)$: Parameter bitstring specifying the desired function $F$.
- $u$: Input.

The model can represent different functions by changing $P(F)$.

### Theorem 4.1 — Error-Free Computation

Suppose a fixed algorithm must be able to compute every function in a family $\mathcal F$ exactly.

To distinguish between $|\mathcal F|$ different functions, it needs sufficiently many distinct parameter descriptions.

For almost all $F\in\mathcal F$:

$$
\boxed{|P(F)|\ge\log_2|\mathcal F|}
$$

**Intuition:** If a family contains $2^{100}$ distinct functions, most cannot be uniquely specified with fewer than approximately 100 bits.

The lower bound comes from information theory, not the particular architecture or activation function.

### Theorem 4.2 — Computation With Errors

Now suppose the model may be wrong on an $\epsilon$ fraction of admissible inputs.

**Problem:** Two functions might differ only on the inputs where errors are permitted, making them indistinguishable.

The authors therefore introduce a **$\beta$-robust function family**:

Any two distinct functions disagree on more than a $\beta$ fraction of inputs.

If:

$$
\beta\ge2\epsilon
$$

their differences cannot be hidden by the permitted error budget.

For almost all functions in a suitable robust subset $\mathcal F'$:

$$
\boxed{|P(F)|\ge\log_2|\mathcal F'|}
$$

**Intuition:** Even approximate computation requires enough bits to distinguish sufficiently different functions.

### Main Lower-Bound Results

For the studied 2-AND and Neural Permutation problems:

**Parameter-description complexity:**

$$
\boxed{\Omega(m'\log m')\text{ bits}}
$$

For constant-depth networks using $n\times n$ weight matrices and $O(1)$ bits per parameter:

**Neuron complexity:**

$$
\boxed{n=\Omega(\sqrt{m'\log m'})}
$$

Rearranging gives an upper bound on the number of output features computable by such networks:

$$
\boxed{m'=O\left(\frac{n^2}{\log n}\right)}
$$

### Upper vs. Lower Bounds

| Resource | Lower bound | Constructive upper bound |
|---|---|---|
| Neurons | $\Omega(\sqrt{m'\log m'})$ | $O(\sqrt{m'}\log m')$ |
| Parameter-description bits | $\Omega(m'\log m')$ | $O(m'\log^2m')$ |

The constructions are therefore nearly optimal within the studied setting.

**Central distinction:**

| Passive representation | Active computation |
|---|---|
| Store sparse features | Perform logical operations on features |
| Can accommodate exponentially many features in $n$ dimensions | Studied function families have a polynomial feature-capacity bound |
| Primarily an encoding problem | Encoding + interference management + computation |

$$
\boxed{\text{Representing features}\neq\text{Computing with features}}
$$

---

**POST::**
1. What did they actually establish?
	1 lower and higher bound for this 2-AND / Neural Permutation setting:

| Resource | Necessary lower bound | Explicit construction / implication |
| --- | --- | --- |
| Computation | The model must distinguish the studied ordered Boolean functions (with feature sparsity 2). | Exact parallel 2-AND and Neural Permutation in superposition; not an arbitrary learned task. |
| Output features $m'$ | For width $n$, $m'=O(n^2/\log n)$ is a necessary capacity ceiling in this model. | The construction reaches $m'=\Omega(n^2/\log^2 n)$ up to constants. |
| Neurons $n$ | $\Omega(\sqrt{m'\log m'})$ for a constant number of $n\times n$ matrices and $O(1)$ bits per parameter. | $O(\sqrt{m'}\log m')$. |
| Parameter-description bits | $\Omega(m'\log m')$ for almost all functions in the relevant family. | $O(m'\log^2m')$ bits with the paper's average $O(1)$-bit encoding. |
| Parameters $P$ | $\Omega(m'\log m')$ if each parameter uses $O(1)$ bits. | $O(m'\log^2m')$ for the constant-depth construction. |

	For a **one-million-parameter scaling example**, take base-2 logs and set all hidden constants to 1 just to see the orders of magnitude. Solving $m'\log_2^2m'\approx10^6$ gives $m'\approx6,280$; then $n\approx\sqrt{m'}\log_2m'\approx1,000$ and $n^2\approx10^6$. At that same $m'$, the neuron lower-bound expression is $\sqrt{m'\log_2m'}\approx281$, and the parameter-description lower-bound expression is $m'\log_2m'\approx79,000$ bits. The construction and lower bound differ by logarithmic factors. Hidden constants, layer count, precision, and the chosen function family prevent this from being a literal feature count for any real one-million-parameter model. [Paper, Sections 1 and 3–4](https://arxiv.org/html/2409.15318v3).
	2 the whole encoding schema in D&C where later was a foundation for [[COMBINATORIAL INTERPRETABILITY]]
2. What changed in my thinking?
	nothing much, only that $\boxed{\text{storage capacity} >> \text{computation capacity}}$ with some upper/lower bands,
3. What deserves revisiting?
	the interesting layer,weight parameter decoding schema $C_i$ and $D_i$ for compression and decoding

---
