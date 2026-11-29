---
video: ""
tags: [math/group-theory, manim]
---

# Permutations and dihedral symmetry: a shuffle is a group element, its cycles are its fingerprint

<div align="center" style="color:#FF7F50"><b>a shuffle of labelled slots = a permutation -> follow one card until it's home (cycles) -> order = lcm of the cycle lengths -> swaps give a sign ±1 that can never change parity -> the polygon's symmetries are the few shuffles that keep neighbours neighbours</b></div>

> [!abstract] the flow
> **permutation** (a shuffle of $n$ labelled slots, $n!$ of them) → **cycles** (follow one slot until home) → **order** = lcm of cycle lengths → **sign** (swaps only ever flip it; a homomorphism to $\{\pm1\}$) → **$D_n$** = the $2n$ shuffles of a polygon's corners that keep neighbours neighbours → ==non-commutative: $rf \neq fr$, they differ by a half turn==

![[ǀEDǀ-Permutations-and-dihedral-symmetry.excalidraw]]

▶ video · companion pdf · 6:12 · deep dive (17 pp) · ← [[Subgroups cyclic groups and orders]] · → [[Homomorphisms and quotient groups]] · ↔ [[Group actions and Burnside counting]]

---

## the hook

take a deck of 52 cards. cut it EXACTLY 26/26 and interleave perfectly, one from each half, top card stays on top (the "out-shuffle"). do it again. and again...
	--> after **8** perfect shuffles the deck is back in the exact original order (computed, brute force on the permutation)
	--> the OTHER perfect shuffle (the "in-shuffle": top card goes second) needs **52** of them
	--> deck of 54, out-shuffle: **52**. deck of 50: **21**. deck of 52: 8. (WHY THE FUCK 8?)

second puzzle, same note: the 15-puzzle (slide tiles into the one gap). take the solved board and **swap tiles 14 and 15**. no sequence of slides, ever, gets you back. not "hard". IMPOSSIBLE.

~~"a shuffle comes back after some random-ish number of repeats; a position is reachable if you're clever enough"~~

> [!success]- answer in 1 line (the note earns it)
> both are the same object: a shuffle is an element of a **group** ($S_n$); *its cycles* decide when it comes home (lcm of cycle lengths = 8 for the deck), and *its parity* (how many swaps, mod 2, is an invariant) decides what is reachable

this is #2 after [[Subgroups cyclic groups and orders]]. there: closed little worlds (subgroups) inside a group, tiles, Lagrange. here: the group that ALL finite groups live inside, and the best-known small non-commutative family ($D_4$ from [[Group theory - numbers as actions]], now with its corners labelled)

## 1. a permutation = a shuffle of labelled slots

$n$ slots, labelled $1..n$, each holding a card. a **permutation** $\sigma$ = "the card in slot $i$ moves to slot $\sigma(i)$", every slot gets exactly one card (a bijection of $\{1..n\}$ to itself)

$$\begin{pmatrix}1&2&3\\2&3&1\end{pmatrix}\;=\;(1\,2\,3)\qquad\text{slot 1}\to 2\to 3\to 1$$

how many? $n$ choices for where card 1 goes, $n-1$ for card 2, ... --> $\boxed{|S_n|=n!}$

| $n$ | 3 | 4 | 5 | 10 | 52 |
|---|---|---|---|---|---|
| $n!$ | 6 | 24 | 120 | $3{,}628{,}800$ | $8.07\times10^{67}$ |

group check (as in note 1): do-nothing = every card stays · undo = reverse every arrow · closed = shuffle then shuffle = a shuffle ✅ --> the <span style="color:#FF7F50">symmetric group</span> $S_n$
	$\hookrightarrow$ *every* finite group is hiding inside some $S_n$ (**Cayley**: let each element act on the group's own elements by multiplying: that's a shuffle of $|G|$ slots). so "the group of ALL shuffles" is the biggest sandbox there is

### 1.1 composing: rightmost first (ledger convention)

$\sigma=(1\,2\,3)$ and $\tau=(1\,2)$ (swap slots 1 and 2). three balls A B C in slots 1 2 3:
- **$\sigma\tau$** = do $\tau$ FIRST, then $\sigma$: $ABC \xrightarrow{\tau} BAC \xrightarrow{\sigma} CBA$ = swap slots 1,3 = $(1\,3)$
- **$\tau\sigma$** = $\sigma$ first: $ABC \xrightarrow{\sigma} CAB \xrightarrow{\tau} ACB$ = swap slots 2,3 = $(2\,3)$

$$\sigma\tau=(1\,3)\;\neq\;(2\,3)=\tau\sigma$$
	==3 slots is already non-commutative==. $S_3$ (order 6) is the smallest non-commutative group, and $\mathbb Z_{12}$ from note 1 can never do this
	order matters --> this is the whole reason for the ledger convention note: ==$\sigma\tau$ means "$\tau$ then $\sigma$"== (same as functions, $(\sigma\tau)(i)=\sigma(\tau(i))$)

> [!warning] conventions bite
> GAP and sympy compose **left-to-right** (`p*t` = apply `p` first). I checked: sympy gives `(p*t)(0) = 0` for `p=[1,2,0], t=[1,0,2]`, my convention gives `2`. numpy indexing is right-to-left like us: `a[b]` is "$a$ after $b$" ($a[b][i]=a[b[i]]$). when a result looks like the inverse of what you expected, check the convention first

## 2. cycle notation: follow one slot until it's home

pick slot 1 and follow it: $1\to\sigma(1)\to\sigma(\sigma(1))\to\dots$ until you return --> a **cycle**. repeat with the next unused slot --> the permutation splits into **disjoint cycles**:
$$\sigma=(1\,2\,3)(4\,5)\in S_5\qquad\text{cycle type }(3,2)$$
	--> disjoint cycles **commute** (they touch different slots), so the order of writing them doesn't matter
	--> the **cycle type** (the multiset of lengths, here $\{3,2\}$) is the fingerprint. two shuffles have the same type iff one is the other with the slots **relabelled** (conjugate: $\tau\sigma\tau^{-1}$ just renames every number in $\sigma$'s cycles by $\tau$, e.g. $(1\,2)(1\,2\,3)(1\,2)=(1\,3\,2)$) --> in $S_5$ there are exactly $p(5)=7$ types

### 2.1 order = lcm of the cycle lengths

press $\sigma=(1\,2\,3)(4\,5)$ again and again (computed):
| presses $k$ | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| $\sigma^k$ | $(1\,2\,3)(4\,5)$ | $(1\,3\,2)$ | $(4\,5)$ | $(1\,2\,3)$ | $(1\,3\,2)(4\,5)$ | $e$ ✅ |

the 3-cycle is home at $3,6,\dots$; the 2-cycle at $2,4,6,\dots$; both at the first common multiple:
$$\boxed{\ \operatorname{ord}(\sigma)=\operatorname{lcm}(\text{cycle lengths})\ }$$
	why: $\sigma^m=\prod c_i^{\,m}$ (they commute), and a cycle of length $\ell$ is the identity exactly when $\ell\mid m$ (same rule as note 1: $g^m=e\iff\operatorname{ord}\mid m$)
	NOTE: $\sigma$ lives in $S_5$ (order 120) and has order 6 --> $6\mid120$ ✅ Lagrange, and $S_5$ has NO element of order 7 (cycle lengths $\le 5$)
	$\hookrightarrow$ biggest possible order in $S_n$ (Landau): $S_5$: 6 · $S_8$: 15 · $S_{10}$: 30 · $S_{20}$: 420 · $S_{52}$: ==180,180== (= lcm of $4,9,5,7,11,13$, which sum to 49)

## 3. back to the deck: the 8 is a cycle type

positions $0..51$ top to bottom. the out-shuffle sends position $i\mapsto 2i \bmod 51$ (and the bottom card stays: $51\mapsto51$). check: top-half card $i<26$ lands at $2i$ ✅; bottom-half card $26+j$ lands at $2(26+j)\bmod 51=2j+1$ ✅ (interleaved)

--> **it is "multiply by 2" on the dial $\mathbb Z_{51}$** (note 1's dial, but now a button that is a multiplier). computed cycle type:
$$\text{out-shuffle}_{52}\;=\;8^{6}\cdot 2^{1}\cdot 1^{2}\qquad(6\cdot8+2+2=52\ ✅)$$
	two fixed cards (top, bottom) · one 2-cycle (positions 17 and 34: $2\cdot17=34$, $2\cdot34=68\equiv17$) · six 8-cycles --> lcm = ==8== ✅
	why 8? the order of $2$ in the multiplicative group mod 51: $2^8=256=5\cdot51+1$. and $8\mid\varphi(51)=32$ ✅ (Lagrange on the group of units, note 1 again)

in-shuffle: position $i\mapsto 2i+1 \bmod 53$, i.e. multiply by 2 mod **53**, and 53 is prime, and 2 is a generator of the units mod 53 (note 1: "$2^k$ walks ALL of them") --> one single 52-cycle --> order 52

| deck size $N$ | 8 | 10 | 50 | 52 | 54 |
|---|---|---|---|---|---|
| out-shuffle order ($=\operatorname{ord}_{N-1}2$) | 3 | 6 | 21 | **8** | 52 |
| in-shuffle order ($=\operatorname{ord}_{N+1}2$) | 6 | 10 | 8 | **52** | 20 |

(all computed by iterating the permutation; the formula is a one-line check). so "8" is not a property of cards, it's a property of the number $51=3\cdot17$

## 4. sign: swaps, and why parity can't cheat

a **transposition** = a 2-cycle = swap two slots. every permutation is a product of swaps (peel off one cycle at a time: $(a_1\,a_2\,\dots\,a_k)=(a_1\,a_2)(a_2\,a_3)\cdots(a_{k-1}\,a_k)$ --> a $k$-cycle is $k-1$ swaps)

question: can the SAME shuffle be written with an even number of swaps AND an odd number?
	~~"sure, add a swap and its undo"~~ --> that adds 2, parity unchanged. the real question is whether it can *ever* change. **no**:

draw the shuffle as strands from the top row to the bottom row, strand $i\to\sigma(i)$. count the **crossings** = pairs $i<j$ with $\sigma(i)>\sigma(j)$ (inversions)
$$\operatorname{sgn}(\sigma)=\prod_{i<j}\frac{\sigma(j)-\sigma(i)}{j-i}=(-1)^{\#\text{inversions}}$$
	the product has the SAME numerator factors as the denominator, up to order and sign (each unordered pair once) --> it is $\pm1$
	and $\operatorname{sgn}(\sigma\tau)=\operatorname{sgn}(\sigma)\operatorname{sgn}(\tau)$: split $\frac{\sigma\tau(j)-\sigma\tau(i)}{j-i}=\frac{\sigma(\tau j)-\sigma(\tau i)}{\tau j-\tau i}\cdot\frac{\tau j-\tau i}{j-i}$, and the first factor over all pairs is again $\operatorname{sgn}(\sigma)$ (a pair $\{\tau i,\tau j\}$ is a pair)
	a swap of neighbouring slots adds exactly one crossing --> $\operatorname{sgn}=-1$ for $(i\ i{+}1)$, and $(i\,j)$ has $2(j-i)-1$ crossings (odd) --> **every swap is $-1$**
	==so $\operatorname{sgn}=(-1)^{\#\text{swaps}}$ no matter how you write the shuffle==, and:
$$\boxed{\operatorname{sgn}:S_n\to\{+1,-1\}\ \text{is a homomorphism}},\qquad \operatorname{sgn}(k\text{-cycle})=(-1)^{k-1}$$

(homomorphism = "same shape" from the first note: combine-then-map = map-then-combine. the next note studies exactly this map: its **kernel** is the **even** permutations $A_n$, and $|A_n|=n!/2$ because the map hits both $\pm1$ and Lagrange says kernel size $\times$ 2 = $n!$)

$S_4$ by cycle type (computed; 24 shuffles):
| type | identity | swap | 2 swaps | 3-cycle | 4-cycle |
|---|---|---|---|---|---|
| cycles | $1^4$ | $2\,1^2$ | $2^2$ | $3\,1$ | $4$ |
| how many | 1 | 6 | 3 | 8 | 6 |
| order | 1 | 2 | 2 | 3 | 4 |
| sign | $+$ | $-$ | $+$ | $+$ | $-$ |

evens: $1+3+8=12$ = $A_4$ = the tetrahedron rotations from note 1 (note 1's group with NO subgroup of size 6: only the identity, 3-cycles and double swaps live in it)

### 4.1 the 15-puzzle is a sign argument

a move = swap the gap with a neighbouring tile = **one transposition** of the 16 positions' contents (the gap counts as tile 16) --> each move flips the sign
- colour the board like a chessboard: each move changes the gap's colour --> the gap is back home only after an **even** number of moves
- so every reachable position with the gap home is an **even** permutation of the 15 tiles
- swapped 14 and 15 = ONE transposition = **odd** ==> unreachable. (proof done. no search.)

the converse is also true (classical, Johnson–Story 1879): every even arrangement IS reachable --> reachable $=16!/2=10{,}461{,}394{,}944{,}000$ of the $2.09\times10^{13}$ arrangements (exactly half)
	I brute-forced the small cousins to check the bookkeeping: $2\times2$ board: 12 reachable $=4!/2$ ✅ · $2\times3$: 360 $=6!/2$ ✅ · $3\times3$ (8-puzzle): 181,440 $=9!/2$ ✅
	same bookkeeping on the deck: the out-shuffle is **odd** (six 8-cycles: each $-1$, six of them $\to+1$; the 2-cycle $\to-1$; total $-1$, also computed). eight of them: $(-1)^8=+1$ ✅ consistent with coming home, and a quick sanity rule: an odd shuffle can only be the identity after an even number of repeats (here 8)

## 5. dihedral: the shuffles that keep neighbours neighbours

label an $n$-gon's corners $1..n$ counterclockwise. a **symmetry** = a shuffle of the corners that keeps every edge an edge (neighbours stay neighbours; this is exactly "the shape looks the same" from note 0). two generators:
- **$r$** = rotate by one step = $(1\,2\,\dots\,n)$
- **$f$** = mirror through corner 1 = $i\mapsto 2-i \bmod n$ (square: $f=(2\,4)$)

$$\boxed{\,r^n=f^2=e,\qquad frf=r^{-1}\,}\qquad |D_n|=2n:\ \ r^k\ \text{and}\ r^kf,\ \ 0\le k<n$$
	$frf=r^{-1}$: a mirror reverses the sense of rotation. trace one corner of the square: $2\xrightarrow{f}4\xrightarrow{r}1\xrightarrow{f}1$, and $r^{-1}(2)=1$ ✅
	slide $f$ through: $fr^k=r^{-k}f$ --> every product reduces to $r^a f^\varepsilon$: $\ (r^3f)(rf)=r^3\,(frf)=r^3r^{-1}=r^2$ ✅ (so the table of $D_n$ is "add exponents, but a flip negates what is to its right")

### 5.1 non-commutativity, concretely (the square)

$r=(1\,2\,3\,4)$, $f=(2\,4)$ (computed):
- $rf$ (flip, then rotate) $=(1\,2)(3\,4)$ = flip through the midpoints of edges 12 and 34
- $fr$ (rotate, then flip) $=(1\,4)(2\,3)$ = flip through the midpoints of edges 41 and 23
$$rf=r^{2}\,fr\qquad\text{(they differ by a half turn)}$$
	~~"rotate then flip = flip then rotate"~~ --> different elements. this IS the line from note 0 ("rotate $90^\circ$ then flip = a diagonal flip") with corners numbered. in general $rf=r^2fr$, so ==$D_n$ is commutative only when $r^2=e$, i.e. $n\le2$==

all 8 elements of $D_4$ inside $S_4$ (computed):
| element | $e$ | $r,\,r^3$ | $r^2$ | $f,\ r^2f$ (corner axes) | $rf,\ r^3f$ (edge axes) |
|---|---|---|---|---|---|
| as shuffle | id | $(1234),(1432)$ | $(13)(24)$ | $(24),(13)$ | $(12)(34),(14)(23)$ |
| order | 1 | 4 | 2 | 2 | 2 |
| sign | $+$ | $-$ | $+$ | $-$ | $+$ |

--> $\operatorname{sgn}$ restricted to $D_4$ is onto $\{\pm1\}$ with kernel $\{e,r^2,rf,r^3f\}$ = a Klein world (note 1's "two Klein groups inside $D_4$": this is the one that is also inside $A_4$)
	the 4-cycle $r$ is **odd** ($k=4$: $(-1)^3$). rotating a square is an odd shuffle of its corners. $D_5\le A_5$ though ($r$ = 5-cycle, even; $f=(2\,5)(3\,4)$, even)

## 6. break it

### 6.1 flip the convention
left-to-right composition: $\sigma\tau$ now means "$\sigma$ first". then $(1\,2\,3)(1\,2)=(2\,3)$ instead of $(1\,3)$, and $rf$ and $fr$ **swap names** in section 5.1. nothing mathematical changes (the group of the opposite order is isomorphic via $\sigma\mapsto\sigma^{-1}$), but a copied formula flips. every formula in this note is rightmost-first

### 6.2 change the deck size
$N=52\to54$: out-shuffle order $8\to52$; $N=50$: $21$. the only thing that moved is $\operatorname{ord}_{N-1}(2)$ (table in section 3). the 8 was never about "52 cards", it was about 51

### 6.3 is $D_n$ everything?
count shuffles of corners that keep edges as edges (brute force over all $n!$):
| $n$ | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|
| neighbour-preserving | 6 | 8 | 10 | 12 | 14 |
| all shuffles $n!$ | 6 | 24 | 120 | 720 | 5040 |
	==only for the triangle is every shuffle a symmetry== ($D_3=S_3$). for the square, swapping corners 1 and 2 only gives a bow-tie: edge 1–4 would turn into 2–4, a diagonal. $D_n$ has index $(n-1)!/2$ in $S_n$ (square: 3 ✅ = 24/8, Lagrange)

### 6.4 let the puzzle cheat
pick a tile up and swap two (an illegal move) = one transposition --> parity flips --> the swapped-14-15 board is now reachable. the invariant is only an invariant for *legal* moves, because each legal move is exactly one swap with the gap. (graph shape matters too: the 15-puzzle's checkerboard colouring is what ties "gap home" to "even moves")

## 7. where it shows up (ML / CS)

### 7.1 hidden units can be shuffled for free
a 1-hidden-layer net $f(x)=W_2\tanh(W_1x+b_1)$. relabel the $h$ hidden units: permute **rows** of $W_1$, entries of $b_1$, **columns** of $W_2$ by the same $\pi$ --> the output is **identical** (numpy: max difference $3\times10^{-15}$ at $h=64$)
```python
perm = rng.permutation(h)
f(x, W1, b1, W2)  ==  f(x, W1[perm], b1[perm], W2[:, perm])     # same function, different weights
```
	--> every trained net comes with $h!$ twin copies: $64!\approx1.27\times10^{89}$ (and $\tanh$ is odd, so flipping the sign of unit $j$'s in/out weights is also free: the real symmetry group has $2^h\,h!$ elements. for $h=2$ that's $8$ = **$D_4$**, the square again: swap the two units, negate either)
	--> consequences: **model merging** (averaging two nets' weights fails until you align their units; find the permutation with the Hungarian algorithm, `scipy.optimize.linear_sum_assignment`; Entezari et al. 2021, Ainsworth et al. 2022 "Git Re-Basin") · if two units start identical (same in/out weights) their gradients are identical forever: a symmetric init is a fixed point of the shuffle group, why we randomise

### 7.2 sets, attention and the missing positions
a function of a *set* should not care about order: $F(PX)=F(X)$ (**invariant**), or for per-token outputs $F(PX)=PF(X)$ (**equivariant**, here $P$ = a permutation matrix shuffling the rows)
- self-attention with no positional information is equivariant: numpy, $n=6$ tokens, random weights: $\max|\text{attn}(PX)-P\,\text{attn}(X)|=4\times10^{-16}$ ✅. mean-pool afterwards --> invariant. this is why a bare transformer sees a **bag of tokens** ([[Attention]])
- add absolute position vectors $+\,\text{pos}$ and the difference jumps to $6.9$: the position signal **breaks the symmetry** from $S_n$ down to the trivial group. that is the whole job of positional encodings ([[RoPE]] does it by rotation so only the offset $m-n$ is visible)
- DeepSets (Zaheer et al. 2017): $F(X)=\rho\big(\sum_i\varphi(x_i)\big)$, a sum is invariant for free
```python
perm = rng.permutation(n)
np.allclose(attn(X[perm]), attn(X)[perm])         # True: equivariant
np.allclose(attn(X[perm]).mean(0), attn(X).mean(0))   # True: pooled -> invariant
```

### 7.3 a shuffle IS a matrix, and its determinant is the sign
$P_\sigma e_i=e_{\sigma(i)}$ is orthogonal, $P_{\sigma\tau}=P_\sigma P_\tau$ (computed, $S_3$) --> a **representation** ($S_n\to O(n)$, next up: [[Representations and equivariance]]) and ==$\det P_\sigma=\operatorname{sgn}\sigma$== (checked for all 120 elements of $S_5$). the sign homomorphism of section 4 is the determinant of the shuffle matrix

### 7.4 sorting, matching, Sinkhorn
argsort and the Hungarian algorithm return a permutation: discrete, zero gradient. relax: the **doubly stochastic** matrices (rows and columns sum to 1) are exactly the convex hull of the $n!$ permutation matrices (Birkhoff–von Neumann). **Sinkhorn**: take $K=\exp(M/\tau)$, alternate normalising rows and columns --> a smooth near-permutation as $\tau\to0$
	a random $5\times5$ score matrix (seed 0): $\tau=1$: its argmax matching DISAGREES with the exact assignment; $\tau=0.1$: agrees, row maxima $0.60$ to $0.98$ (200 iterations)
```python
K = np.exp(M / tau)
for _ in range(200): K /= K.sum(1, keepdims=True); K /= K.sum(0, keepdims=True)   # ~doubly stochastic
```

## check yourself

> [!question]- order and sign of $(1\,2\,3\,4)(5\,6\,7)$ in $S_7$?
> order $\operatorname{lcm}(4,3)=12$ ($12\mid5040$ ✅). sign: 4-cycle $-1$, 3-cycle $+1$ --> $-1$ (odd)

> [!question]- can a shuffle of 5 cards have order 7? order 6?
> 7: no, cycle lengths are $\le5$ and 7 would need a 7-cycle. 6: yes, $(1\,2\,3)(4\,5)$. ($6\mid120$ is all Lagrange would promise; the cycle lengths decide what actually exists)

> [!question]- someone hands you a 15-puzzle with tiles 1 and 2 swapped AND tiles 14 and 15 swapped, gap home. solvable?
> two transpositions = even ==> not ruled out by the parity argument, and by the classical converse (every even position is reachable) ==> solvable. (one swap alone: no)

> [!question]- simplify $(r^2f)(r^3f)$ and $frf$ in $D_n$
> $(r^2f)(r^3f)=r^2(fr^3f)=r^2r^{-3}=r^{-1}$ (so $r^{n-1}$; in $D_4$: $r^3$). and $frf=r^{-1}$ by the defining relation

> [!question]- is $D_5$ inside $A_5$? is $D_4$ inside $A_4$?
> $D_5$: yes (5-cycle even, $f$ = two swaps, even). $D_4$: no ($r$ is a 4-cycle, odd; $D_4$ has 4 even and 4 odd elements)

> [!question]- a generic tanh net with 3 hidden units: how many weight settings give the same function?
> $2^3\cdot3!=48$ (permute the units, negate any subset). ReLU nets: $3!$ permutations $\times$ positive per-unit rescalings (a continuous family), since $\operatorname{relu}(cz)=c\operatorname{relu}(z)$ for $c>0$

> [!quote] the whole note in 1 line
> a shuffle is an element of $S_n$; its cycles give its order (lcm: 8 for the perfect riffle of 52) and its swaps give an unchangeable parity (so 14–15 can't be swapped); the polygon's symmetries $D_n$ are the $2n$ shuffles that keep neighbours neighbours, and $rf\neq fr$ by a half turn

next promised: [[Homomorphisms and quotient groups]]: the sign map $S_n\to\{\pm1\}$ is the first honest homomorphism; its kernel $A_n$ and the two tiles "even / odd" become the 2 elements of a quotient group. also: [[Group actions and Burnside counting]] (a group of shuffles acting on colourings of the corners: how many necklaces?).
