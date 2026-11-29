---
tags: [ml]
---



> [!abstract] 3.1 — Input Encoding via Random Compression
> **Q:: How can we represent $m$ Boolean features using only $n<m$ neurons, without losing the ability to recover which features are active?**
>
> **Core idea:** Give each feature a random sparse code distributed across several neurons. Superpose the active codes, approximately decode them, and threshold away the interference.
>
> $$
> \boxed{y\xrightarrow{\ C\ }x=Cy\xrightarrow{\ D\ }\hat y=Dx=DCy\xrightarrow{\text{threshold}}y}
> $$
>
> This works because **the input is sparse**: only a few features are active simultaneously.

---

### 1. The objects and their shapes

| Symbol | Shape | Meaning |
|---|---|---|
| $m$ | Scalar | Number of original Boolean features |
| $n$ | Scalar | Number of neurons, with $n<m$ |
| $y$ | $m\times1$ | Original monosemantic Boolean input |
| $C$ | $n\times m$ | Random binary compression matrix |
| $x=Cy$ | $n\times1$ | Superposed neuron activations |
| $D$ | $m\times n$ | Approximate decompression matrix |
| $\hat y=Dx$ | $m\times1$ | Reconstructed feature values |
| $R=DC$ | $m\times m$ | Effective reconstruction matrix |

**The pipeline:**

```text
          ORIGINAL                     COMPRESSED                   RECONSTRUCTED
          m features                   n neurons                    m estimates

          y ∈ {0,1}^m                  x ∈ ℤⁿ≥0                     ŷ ∈ ℝᵐ

             [1]                          [1]                           [1.00]
             [0]                          [1]                           [0.33]
             [0]                          [1]                           [0.33]
             [0]        C: n×m            [0]         D: m×n            [0.33]
             [0]  ──────────────────►     [0]    ──────────────────►    [0.33]
             [0]                          [0]                           [0.33]
             [0]                          [0]                           [0.33]
             [0]                          [0]                           [0.33]
             [0]                          [0.33]
             [0]                          [0.33]

          10 coordinates               8 coordinates                10 coordinates

                                               │
                                               ▼
                                        Threshold at 1/2
                                               │
                                               ▼
                                        [1,0,0,0,0,0,0,0,0,0]

                                          EXACT RECOVERY
```

The numbers above come from the concrete example below.

**N::** The compressed representation $x$ is not necessarily Boolean. If two active features share a neuron, their contributions add and that neuron can output $2$.

---

### 2. Random compression — What is $C$?

The authors construct:

$$
C\in\{0,1\}^{n\times m},
\qquad C_{ji}\sim\operatorname{Bernoulli}(p)
$$

Each matrix entry independently equals:

$$
C_{ji}=
\begin{cases}
1 & \text{with probability }p\\
0 & \text{with probability }1-p
\end{cases}
$$

**Each column of $C$ is the neural code for one feature.**

**Each row of $C$ corresponds to one neuron**, which may participate in representing several features.

For example, consider $m=10$ features and $n=8$ neurons.

We construct the following illustrative matrix:

$$
C=
\begin{bmatrix}
1&1&1&1&0&0&0&0&0&0\\
1&0&0&0&1&1&1&0&0&0\\
1&0&0&0&0&0&0&1&1&1\\
0&1&1&0&1&0&0&1&0&0\\
0&1&0&1&0&1&0&0&1&0\\
0&0&1&0&0&0&1&0&1&0\\
0&0&0&1&1&0&1&0&0&1\\
0&0&0&0&0&1&0&1&0&1
\end{bmatrix}
$$

This example uses exactly three $1$s per feature code for clarity. It is not intended to reproduce the paper's independent Bernoulli sampling procedure.

#### Visualizing $C$

```text
                    ORIGINAL FEATURES (COLUMNS)
                    y1 y2 y3 y4 y5 y6 y7 y8 y9 y10
                  ┌───────────────────────────────┐
         Neuron 1 │  1  1  1  1  0  0  0  0  0  0 │
         Neuron 2 │  1  0  0  0  1  1  1  0  0  0 │
         Neuron 3 │  1  0  0  0  0  0  0  1  1  1 │
         Neuron 4 │  0  1  1  0  1  0  0  1  0  0 │
         Neuron 5 │  0  1  0  1  0  1  0  0  1  0 │
         Neuron 6 │  0  0  1  0  0  0  1  0  1  0 │
         Neuron 7 │  0  0  0  1  1  0  1  0  0  1 │
         Neuron 8 │  0  0  0  0  0  1  0  1  0  1 │
                  └───────────────────────────────┘
```

Notice:

- Feature $y_1$ is represented by neurons $\{1,2,3\}$.
- Feature $y_2$ is represented by neurons $\{1,4,5\}$.
- Feature $y_3$ is represented by neurons $\{1,4,6\}$.

**Different features overlap in neuron space.**

$$
\operatorname{Code}(y_1)=\{1,2,3\}
$$

$$
\operatorname{Code}(y_2)=\{1,4,5\}
$$

Their overlap is:

$$
\operatorname{Code}(y_1)\cap\operatorname{Code}(y_2)=\{1\}
$$

D:: **Superposition means we encode features using overlapping neural codes, instead of dedicating one neuron exclusively to each feature.**

C:: [[TMS|Toy Models of Superposition]] — Same fundamental idea of multiple feature directions sharing a lower-dimensional representation space.

---

### 3. Execute compression: $x=Cy$

Suppose only $y_1$ is active:

$$
y=
\begin{bmatrix}
1\\0\\0\\0\\0\\0\\0\\0\\0\\0
\end{bmatrix}
$$

Then:

$$
x=Cy
$$

Since only the first element of $y$ equals $1$, matrix multiplication selects the first column of $C$.

$$
\boxed{
x=
\begin{bmatrix}
1\\1\\1\\0\\0\\0\\0\\0
\end{bmatrix}
}
$$

```text
Feature activations:                  Neuron activations:

   y1  ●                               neuron 1  ●
   y2  ○                               neuron 2  ●
   y3  ○                               neuron 3  ●
   y4  ○                               neuron 4  ○
   y5  ○           C                   neuron 5  ○
   y6  ○      ───────────►             neuron 6  ○
   y7  ○                               neuron 7  ○
   y8  ○                               neuron 8  ○
   y9  ○
   y10 ○

10 original features                   8 neurons
```

**● = active, ○ = inactive**

We have compressed the input from 10 coordinates to 8.

But now we need to recover $y_1$ without falsely activating other features whose codes overlap with it.

---

### 4. Decompression — Constructing $D$

The problem: $C$ is rectangular ($8\times10$), so it cannot have an ordinary two-sided inverse.

Instead, the authors use the transpose of $C$, with each row normalized by the number of $1$s in that row.

Let:

$$
r_i=\sum_{j=1}^n C_{ji}
$$

be the number of neurons participating in the code for feature $i$.

Then:

$$
D_{ij}=
\begin{cases}
\frac{1}{r_i} & C_{ji}=1\\
0 & C_{ji}=0
\end{cases}
$$

In our example, each column of $C$ contains exactly three $1$s.

Therefore:

$$
\boxed{D=\frac13C^\top}
$$

**Intuition:** To estimate whether feature $y_i$ is active, average the activations of the neurons assigned to its code.

#### Recovering feature $y_1$

Its code uses neurons 1, 2, and 3.

$$
\hat y_1=\frac{x_1+x_2+x_3}{3}
$$

$$
\hat y_1=\frac{1+1+1}{3}=\boxed{1}
$$

Correct.

#### Recovering feature $y_2$

Its code uses neurons 1, 4, and 5.

$$
\hat y_2=\frac{x_1+x_4+x_5}{3}
$$

$$
\hat y_2=\frac{1+0+0}{3}=\boxed{\frac13}
$$

But $y_2$ was inactive!

This is **cross-feature interference**: $y_2$ shares neuron 1 with $y_1$.

#### Visualization

```text
ACTUAL INPUT                DECODED VALUES

y1 = 1    ██████████        ŷ1  = 1.00  ██████████   TRUE SIGNAL
y2 = 0                        ŷ2  = 0.33  ███░░░░░░░   interference
y3 = 0                        ŷ3  = 0.33  ███░░░░░░░   interference
y4 = 0                        ŷ4  = 0.33  ███░░░░░░░   interference
y5 = 0                        ŷ5  = 0.33  ███░░░░░░░   interference
y6 = 0                        ŷ6  = 0.33  ███░░░░░░░   interference
y7 = 0                        ŷ7  = 0.33  ███░░░░░░░   interference
y8 = 0                        ŷ8  = 0.33  ███░░░░░░░   interference
y9 = 0                        ŷ9  = 0.33  ███░░░░░░░   interference
y10= 0                        ŷ10 = 0.33  ███░░░░░░░   interference

                             ┆
                             ┆ Threshold = 0.5
                             ▼

                             [1,0,0,0,0,0,0,0,0,0]
```

The decoded values aren't exactly correct, but the true signal is distinguishable from the interference.

Apply:

$$
T_{1/2}(z)=
\begin{cases}
1 & z\ge\frac12\\
0 & z<\frac12
\end{cases}
$$

Then:

$$
\boxed{T_{1/2}(\hat y)=y}
$$

**Exact Boolean recovery from approximate linear decoding.**

---

### 5. The important mathematical object: $R=DC$

We have:

$$
x=Cy,\qquad \hat y=Dx
$$

Substituting:

$$
\hat y=DCy
$$

Define:

$$
\boxed{R:=DC}
$$

Then:

$$
\boxed{\hat y=Ry}
$$

Ideally, we'd like $R=I_m$, the identity matrix.

But because $n<m$, this cannot hold for a linear compression-decompression pair over all of $\mathbb R^m$.

Instead, we want $R$ to behave **approximately like the identity on sparse Boolean inputs**.

#### What does each entry of $R$ mean?

$$
R_{ij}=\frac{1}{r_i}\sum_{a=1}^{n}C_{ai}C_{aj}
$$

The numerator counts the neurons shared by feature codes $i$ and $j$.

The denominator normalizes by the size of feature $i$'s code.

Therefore:

$$
\boxed{
R_{ij}=
\frac{|\operatorname{Code}(i)\cap\operatorname{Code}(j)|}
{|\operatorname{Code}(i)|}
}
$$

#### Diagonal entries: Perfect self-overlap

For $i=j$:

$$
R_{ii}=\frac{r_i}{r_i}=1
$$

Each feature completely overlaps with itself.

```text
Feature 1:   [1 1 1 0 0 0 0 0]
Feature 1:   [1 1 1 0 0 0 0 0]
              ↑ ↑ ↑
              3 shared neurons

R11 = 3/3 = 1
```

#### Off-diagonal entries: Interference

For $i\ne j$:

$$
R_{ij}=\frac{\text{shared neurons}}{\text{code size of }i}
$$

Example:

```text
Feature 1:   [1 1 1 0 0 0 0 0]
Feature 2:   [1 0 0 1 1 0 0 0]
              ↑
              1 shared neuron

R21 = 1/3
```

So:

$$
R_{21}=\frac13
$$

**The off-diagonal entries measure interference between different feature codes.**

For our example, because every pair of distinct codes shares exactly one neuron:

$$
R=
\begin{bmatrix}
1&1/3&1/3&\cdots&1/3\\
1/3&1&1/3&\cdots&1/3\\
1/3&1/3&1&\cdots&1/3\\
\vdots&\vdots&\vdots&\ddots&\vdots\\
1/3&1/3&1/3&\cdots&1
\end{bmatrix}
$$

Thus:

$$
\boxed{R=I+\text{interference}}
$$

D:: Instead of requiring $DC=I$, the authors tolerate small off-diagonal terms because sparse inputs activate only a few columns of $R$ at once.

---

### 6. Why random codes? Why Bernoulli?

The authors choose:

$$
n=\Theta(\sqrt m\log m)
$$

$$
p=\Theta\left(\frac{\log m}{n}\right)
$$

Each feature code contains approximately:

$$
\mathbb E[r_i]=np=\Theta(\log m)
$$

So every feature gets roughly $\log m$ coding neurons.

For two independently sampled feature codes, a position contains a $1$ in both with probability $p^2$.

Therefore:

$$
\mathbb E[\text{overlap}]=np^2
$$

After normalization:

$$
\mathbb E[R_{ij}]\approx\frac{np^2}{np}=p
$$

Since:

$$
p=\Theta\left(\frac1{\sqrt m}\right)
$$

the expected normalized interference becomes small as $m$ grows.

**Intuition:** Random sparse patterns distribute features across neurons without making their codes overlap too heavily.

```text
Two random sparse feature codes:

Feature A:   1 0 0 1 0 0 1 0 0 0 1 0
Feature B:   0 0 1 0 0 0 1 0 1 0 0 0
                          ↑
                    shared neuron

Most positions don't overlap.
```

The authors invoke **Chernoff bounds** to establish that, with high probability:

$$
\boxed{
R_{ii}=1,\qquad R_{ij}=O(1/\log m)\quad(i\ne j)
}
$$

- **Diagonal:** Exact desired signal.
- **Off-diagonal:** Small interference.

**N::** Expected overlap alone is not sufficient for a recovery guarantee. The concentration bounds control the probability of unusually large overlaps across the random construction.

---

### 7. Why sparsity is absolutely necessary

Consider:

$$
\hat y_i=\sum_{j=1}^{m}R_{ij}y_j
$$

Separate the correct signal from interference:

$$
\boxed{
\hat y_i=
\underbrace{R_{ii}y_i}_{\text{correct signal}}
+
\underbrace{\sum_{j\ne i}R_{ij}y_j}_{\text{interference}}
}
$$

Since $R_{ii}=1$:

$$
\hat y_i=y_i+\sum_{j\ne i}R_{ij}y_j
$$

**Only active features contribute to the interference**, because inactive features have $y_j=0$.

#### Case A — One active feature

If $y_1=1$ and everything else is zero:

$$
\hat y_i=R_{i1}
$$

For $i\ne1$, that's just one small off-diagonal term.

#### Case B — Two active features

If $y_1=y_2=1$:

$$
\hat y_i=R_{i1}+R_{i2}
$$

For an inactive feature $i$, interference is the sum of two terms.

If a feature's code contains 5 ones, and it overlaps each of the two active codes in one distinct neuron:

$$
\hat y_i=\frac15+\frac15=\frac25=0.4
$$

Thresholding at $0.5$ correctly returns zero.

```text
Inactive feature's code: [1 1 1 1 1 0 0 0]
Active feature A:         [1 0 0 0 0 ...]
Active feature B:         [0 1 0 0 0 ...]
                          ↑ ↑
                      2 shared neurons

Decoded value = 2/5 = 0.4

0.4 < 0.5 → INACTIVE ✓
```

#### Case C — Many active features

If $v$ features are active:

$$
\hat y_i=\sum_{j:y_j=1}R_{ij}
$$

For an inactive feature, if every relevant off-diagonal entry is bounded by $\delta$:

$$
\hat y_i\le v\delta
$$

To recover the inactive feature correctly, we require:

$$
\boxed{v\delta<\frac12}
$$

So:

- Fewer active features → less interference.
- More active features → more interference.
- To handle higher simultaneous activation, we need better-separated codes or more neurons.

D:: **Superposition works because the total number of possible features can be huge while the number active at any given moment remains small.**

C:: [[TMS|Toy Models of Superposition]] — Feature sparsity permits more features than neurons by controlling interference.

---

### 8. What is and isn't guaranteed?

**The paper's asymptotic argument:**

[[Asymptotic Complexity#Bounds]]

$$
n=\Theta(\sqrt m\log m)
$$

$$
R_{ij}=O(1/\log m),\quad i\ne j
$$

When at most two inputs are active:

$$
\hat y_i=
\begin{cases}
1+\text{small interference} & y_i=1\\
\text{small interference} & y_i=0
\end{cases}
$$

For sufficiently large $m$ and suitable constants, the interference is below $1/2$.

Hence:

$$
\boxed{T_{1/2}(DCy)=y}
$$

**N::** The probability is over the random construction of $C$. Once a suitable matrix is obtained, encoding and decoding are deterministic.

**N::** Our $10$-feature example illustrates the mechanism for one active input. It is not a proof of the paper's asymptotic result for every admissible sparse input.

---

### 9. Why this matters for computing in superposition

Until now we've only shown:

$$
\text{Features}\rightarrow\text{Neurons}\rightarrow\text{Approximately recovered features}
$$

This is a **representation result**, not yet a computation result.

The next challenge is:

> Can we perform operations such as $y_i\land y_j$ while keeping the entire intermediate neural representation compressed?

The authors will use the same encoding/decompression idea to construct neural circuits that compute logical operations in superposition.

Their matrices may be constructed using large intermediate matrices, but the final inference network uses $n\times n$ weight matrices.

**C::** [[COMPLEXITY OF NEURAL COMPUTATION IN SUPERPOSITION|On the Complexity of Neural Computation in Superposition]] — Section 3.3 extends the coding idea from storing features to computing 2-AND functions via shared computational channels.

---

> [!success] Final Mental Model
> Think of every feature as a **distributed signature across neurons**.
>
> - **Encode:** Activate the signatures of all present features and add them.
> - **Decode:** For each possible feature, measure how strongly its signature appears.
> - **Interference:** Other signatures may partially match.
> - **Threshold:** Separate real features from weak accidental matches.
>
> $$
> \boxed{
> \underbrace{y}_{\text{sparse Boolean features}}
> \xrightarrow{C}
> \underbrace{x}_{\text{superposed neurons}}
> \xrightarrow{D}
> \underbrace{\hat y}_{\text{signal + interference}}
> \xrightarrow{T_{1/2}}
> \underbrace{y}_{\text{exact recovery}}
> }
> $$

**D::** Compression does not preserve every possible input vector. It preserves enough information to recover inputs from the **restricted sparse Boolean domain**.

**D::** $DC$ is not the identity matrix, but its off-diagonal interference is small enough that thresholding recovers sparse inputs.

**D::** This separates *passive representation capacity* from the harder problem of *performing computation on superposed features*.
