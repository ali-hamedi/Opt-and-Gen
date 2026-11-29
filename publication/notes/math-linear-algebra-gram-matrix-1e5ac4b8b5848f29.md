---
video: ""
tags: [math/linear-algebra, manim]
---

# Gram matrix: the table of every dot product

<div align="center" style="color:#FF7F50"><b>G = AᵀA = all pairwise dot products of the columns -> lengths on the diagonal, angles off it -> the geometry of the arrows with the orientation thrown away</b></div>

> [!abstract] the flow
> columns of $A$ = arrows → dot every arrow with every arrow → table $G=A^\top A$ → it is ==blind to rotations/reflections== ($QA$ gives the same $G$) → but remembers EVERYTHING else (lengths, angles, volume, rank) → so $A$ is recoverable up to $Q$ → PSD, $\det G=\text{vol}^2$, $\kappa(G)=\kappa(A)^2$, kernels, attention, balance condition all fall out

![[ǀEDǀ-Gram-matrix.excalidraw]]

▶ video · companion pdf · 6:51 · deep dive (17 pp) · ↔ [[Positive Definite]] · ↔ [[QR SVD and numerical least squares]] · → [[NTK - tangent features]] · → [[Implicit acceleration by overparameterization]]

## the hook
3 arrows in the plane: $a_1=(3,1)$, $a_2=(1,2)$, $a_3=(-2,2)$ -> glue them side by side as columns:
$$A=\begin{pmatrix}3&1&-2\\1&2&2\end{pmatrix}$$
fill a table: row $i$, column $j$ = $a_i\cdot a_j$ (every arrow with every arrow, itself included)
$$G=A^\top A=\begin{pmatrix}10&5&-4\\5&5&2\\-4&2&8\end{pmatrix}$$
now SPIN the arrows by any angle, or flip them in a mirror -> all 6 coordinates change -> ==not one entry of $G$ moves==
	-> so what does this table remember, and what does it forget?

> [!note] convention (vault)
> features/arrows are **columns**, $X\in\mathbb R^{n\times d}$ has rows $x_i^\top$ (see ledger). So $X^\top X$ ($d\times d$) = Gram of the $d$ feature columns, and $XX^\top$ ($n\times n$) = Gram of the $n$ samples = the **kernel matrix**. Same animal, two sides (section 6).

## 1. the table
$$G_{ij}=a_i^\top a_j \quad\Longleftrightarrow\quad G=A^\top A$$
	row $i$ of $A^\top$ IS arrow $i$; column $j$ of $A$ IS arrow $j$ -> matrix multiplication = "dot every row with every column" = exactly the table, nothing more
	e.g. $G_{12}=3\cdot1+1\cdot2=5$

**diagonal** = an arrow with itself = squared length: $G_{11}=10$ -> $\|a_1\|=\sqrt{10}\approx3.16$
**off-diagonal** = $\|a_i\|\|a_j\|\cos\theta_{ij}$ -> divide out the lengths and read the angle:
$$\cos\theta_{ij}=\frac{G_{ij}}{\sqrt{G_{ii}G_{jj}}}$$

| pair | $G_{ij}$ | $\cos\theta$ | angle |
|---|---|---|---|
| $a_1,a_2$ | 5 | $5/\sqrt{50}=0.707$ | $45.00^\circ$ |
| $a_1,a_3$ | −4 | $-4/\sqrt{80}=-0.447$ | $116.57^\circ$ |
| $a_2,a_3$ | 2 | $2/\sqrt{40}=0.316$ | $71.57^\circ$ |

> [!tip] one sentence
> $G$ = ==**lengths on the diagonal, angles off it**==. That is the entire content. (Normalise the diagonal to 1 and you get the **correlation matrix** of the arrows.)

## 2. what it forgets: any $Q$ with $Q^\top Q=I$
$$(QA)^\top(QA)=A^\top\underbrace{Q^\top Q}_{I}A=A^\top A$$
	$Q$ = rotation OR reflection (anything orthogonal) -> rigid motions don't change lengths or angles, so of course not
	check: rotate our 3 arrows by $30^\circ$ -> `np.allclose((Q@A).T@(Q@A), G)` = True; mirror in the x-axis -> True

> [!success]- answer: why does $QA$ use the SAME $Q$ for every column?
> because $Q$ acts on the **left**, i.e. on each column (each arrow) separately: $QA=[Qa_1\;Qa_2\;Qa_3]$ -> every arrow gets the same turn -> the whole picture moves rigidly. A matrix on the **right**, $AB$, would MIX the arrows (new arrows = combos of old) -> that changes $G$ to $B^\top GB$.

~~"G remembers A"~~ -> G remembers $A$ **modulo** orthogonal motions. Next: is that ALL it forgets?

## 3. what it remembers: rebuild $A$ from $G$
**yes that's all.** Take only $a_1,a_2$: $G_2=\begin{pmatrix}10&5\\5&5\end{pmatrix}$. Rebuild the arrows by hand:
1. lay $a_1'$ flat on the x-axis, length $\sqrt{10}=3.162$ -> $a_1'=(3.162,\,0)$
2. $a_2'$ needs dot product 5 with it -> x-coordinate $5/\sqrt{10}=1.581$
3. $\|a_2'\|^2=5$ -> height $=\sqrt{5-1.581^2}=1.581$ -> $a_2'=(1.581,\,1.581)$

$$R=\begin{pmatrix}3.162&1.581\\0&1.581\end{pmatrix},\qquad R^\top R=\begin{pmatrix}10&5\\5&5\end{pmatrix}=G_2\ \checkmark$$
	this recipe = the **Cholesky factorization** $G=R^\top R$ ($R$ upper triangular, positive diagonal; exists + unique iff $G\succ0$)
	the real arrows $(3,1),(1,2)$ are just $R$ rotated by $+18.43^\circ$ ($=\arctan\frac13$, where $a_1$ really points)

$$\boxed{\,A^\top A=B^\top B\;\Longleftrightarrow\;B=QA\text{ for some orthogonal }Q\,}$$
	(if $A,B$ have the same shape; the reverse direction is exactly the rebuild above)
	second recipe: the symmetric square root $\sqrt G=V\Sigma V^\top$ -> $A=Q\sqrt G$ = **polar decomposition** (rotation after a pure stretch, section 6)

**how many dimensions do the arrows need?** $=\text{rank}\,G$. Ours is $3\times3$ but rank 2: eigenvalues $14.19,\;8.81,\;0$ (float: $3\times10^{-15}$, the 0 is real) -> 3 arrows living in a plane. Rebuild coordinates from eigenvectors, $X=\Lambda^{1/2}V^\top$ -> `[[0.415,1.775,2.342],[3.135,1.360,-1.586]]` -> a different rotation of the same arrows, `X.T@X == G` ✓
	this is classical **MDS**: only pairwise geometry known -> Gram -> eigen -> coordinates

## 4. never negative: PSD
for any recipe $x$ (how much of each arrow to mix):
$$x^\top Gx=x^\top A^\top Ax=\|Ax\|^2\ \ge0$$
	$x=(1,-1,2)$: $Ax=1\cdot(3,1)-1\cdot(1,2)+2\cdot(-2,2)=(-2,3)$ -> $x^\top Gx=13=4+9$ ✓ (compute it both ways)
	$\Rightarrow$ $G\succeq0$ ALWAYS (→ [[Positive Definite]]); converse: every PSD matrix IS a Gram matrix ($G=R^\top R$ from Cholesky/sqrt) -> "PSD" and "table of dot products" are the same club

**$x^\top Gx=0$ for some $x\ne0$ $\iff$ $Ax=0$ $\iff$ the columns are dependent $\iff$ $G$ singular**
	ours: $x=(6,-8,5)$: $6a_1-8a_2+5a_3=(18-8-10,\;6-16+10)=(0,0)$ -> the three arrows close into a triangle -> eigenvalue 0
	$\Rightarrow$ $G\succ0\iff$ the columns are independent -> that needs **at most as many arrows as dimensions** (3 arrows in a plane can never give $G\succ0$)

> [!warning] assumption that bites
> "PD $\iff$ independent" is about **columns**. A tall $X$ ($n>d$) generically gives $X^\top X\succ0$ ($d\times d$) but $XX^\top$ ($n\times n$) is ALWAYS singular (rank $\le d<n$). Mixing these up is the classic bug.

## 5. $\det G$ = (volume)$^2$
2 arrows, parallelogram area $=\|a_1\|\|a_2\|\sin\theta$:
$$\det G=\|a_1\|^2\|a_2\|^2-(a_1\cdot a_2)^2=\|a_1\|^2\|a_2\|^2(1-\cos^2\theta)=(\text{area})^2$$
	ours: $10\cdot5-5^2=25=5^2$; direct: $|3\cdot2-1\cdot1|=5$ ✓
	$n$ arrows in any dimension: $\det G=\text{vol}(\text{box})^2$ (for square $A$ it's $\det(A)^2$, so the SIGN of the orientation is lost: another thing $G$ forgets)
	squash the box -> volume 0 -> $\det G=0$ -> section 4 again (dependent). The formula is the SAME fact in 3 costumes: dependent / flat / singular.

## 6. $A^\top A$ vs $AA^\top$ and fractional powers
$A=U\Sigma V^\top$ (SVD) ->
$$A^\top A=V\Sigma^2V^\top\quad(\text{input side, eigenvectors }V),\qquad AA^\top=U\Sigma^2U^\top\quad(\text{output side, eigenvectors }U)$$
	the SAME nonzero eigenvalues $\sigma_i^2$: if $A^\top Av=\lambda v$ then $AA^\top(Av)=\lambda(Av)$ -> $Av$ is the matching eigenvector, with $\|Av\|^2=\lambda$
	ours: $A$ is $2\times3$: $A^\top A$ ($3\times3$) has $14.19,\;8.81,\;0$; $AA^\top=\begin{pmatrix}14&1\\1&9\end{pmatrix}$ has $14.19,\;8.81$ (just the 2 nonzero ones) -> the extra dimension = the extra 0 = the null direction $(6,-8,5)$

picture: $A$ maps the unit circle to an ellipse; axes = $\sigma_iu_i$ in the output, and $v_i$ are the input directions that land on them. $A^\top A$ and $AA^\top$ are the SAME stretches seen from the two ends.

**fractional powers** (for $G\succeq0$, keep the eigenvectors, power the eigenvalues):
$$G^{p}=V\Sigma^{2p}V^\top,\qquad \boxed{\,(A^\top A)^{1/2}=V\Sigma V^\top\,}$$
	$p=0$: identity (a circle) · $p=\tfrac12$: pure stretch along $v_i$ by $\sigma_i$, NO rotation · $p=1$: the full $\sigma^2$
	$A=(UV^\top)\,(A^\top A)^{1/2}$ -> **rotation after stretch** (polar). Example $W=\begin{pmatrix}3&1\\0&2\end{pmatrix}$: $(W^\top W)^{1/2}=\begin{pmatrix}2.94&0.59\\0.59&2.16\end{pmatrix}$, rotation $UV^\top=\begin{pmatrix}0.98&0.20\\-0.20&0.98\end{pmatrix}$, product $=W$ ✓
	for a symmetric PSD matrix this is the unique PSD square root; with $A$ symmetric, $\sqrt{A^2}=A$ (that's why $\sqrt{G_2}=\begin{pmatrix}3&1\\1&2\end{pmatrix}$ gave back OUR $A$: it was symmetric by luck)

> [!info] this is what the **balance condition** means (more in [[Implicit acceleration by overparameterization]])
> two layers $W_j$ (applied first) and $W_{j+1}$ (applied second) share a space: $W_j$'s output is $W_{j+1}$'s input. $W_{j+1}^\top W_{j+1}$ = how $W_{j+1}$ stretches that space, $W_jW_j^\top$ = how $W_j$ stretched it on the way in.
> $$W_{j+1}^\top W_{j+1}=W_jW_j^\top\;\Longleftrightarrow\;\text{same axes }(U_j=V_{j+1})\text{ and same stretches }(\Sigma_j=\Sigma_{j+1})$$
> -> the two factors "agree on the shared side". Then each layer is an equal share of the end-to-end map: $\sigma_{\text{layer}}=\sigma_{\text{total}}^{1/N}$ -> **fractional powers** appear: $(W_eW_e^\top)^{a/N}$.

## 7. Gram–Schmidt = QR = the same recipe
Gram–Schmidt on the columns of $A$: $A=QR$, $Q$ has orthonormal columns, $R$ upper triangular -> $A^\top A=R^\top Q^\top QR=R^\top R$
	so **QR of $A$ and Cholesky of $G$ give the same $R$** (up to signs). The entries are exactly section 3:
	$r_{11}=\|a_1\|$, $r_{12}=q_1\cdot a_2$ (how much of $a_2$ lies along $a_1$), $r_{22}$ = the height of $a_2$ ABOVE $a_1$ (what's left after subtracting the shadow)
	-> Gram–Schmidt is "rebuild the arrows one by one from lengths and angles to the earlier ones" = Cholesky on $G$, but QR does it on $A$ WITHOUT ever forming $G$ (section: break it)

## 8. least squares: the normal equations
fit $y\approx Xw$. The residual $y-Xw$ must be ⟂ every column of $X$ (else slide along that column to shrink it):
$$X^\top(y-Xw)=0\;\Longrightarrow\;\boxed{\,(X^\top X)\,w=X^\top y\,}$$
	left side: Gram matrix of the features ("how much do features overlap") · right side: dot of each feature with the target
	if two features are nearly parallel, $G$ is nearly singular, and $w$ swings wildly (multicollinearity); ridge adds $\lambda I$ to lift the eigenvalues (→ [[Conditioning and preconditioning]])
	(uses the vault loss $\|Xw-y\|^2/(2n)$ -> same equations, scaled by $1/n$)

## break it
columns $a_1=(1,\varepsilon,0)$, $a_2=(1,0,\varepsilon)$ (nearly parallel), $y=Aw^\star$ with $w^\star=(1,2)$ -> solve for $w$ two ways in float64:

| $\varepsilon$ | angle | $\det G$ | $\kappa(A)$ | $\kappa(G)$ | error, normal eq. | error, QR |
|---|---|---|---|---|---|---|
| $10^{-1}$ | $8.07^\circ$ | $2.0\times10^{-2}$ | 14.2 | $2.0\times10^{2}$ | $1.6\times10^{-14}$ | $5.0\times10^{-16}$ |
| $10^{-3}$ | $0.081^\circ$ | $2.0\times10^{-6}$ | $1.4\times10^{3}$ | $2.0\times10^{6}$ | $1.4\times10^{-10}$ | $5.0\times10^{-16}$ |
| $10^{-5}$ | $8.1\times10^{-4}{}^\circ$ | $2.0\times10^{-10}$ | $1.4\times10^{5}$ | $2.0\times10^{10}$ | $7.1\times10^{-11}$ | $0$ |
| $10^{-7}$ | $8.1\times10^{-6}{}^\circ$ | $2.0\times10^{-14}$ | $1.4\times10^{7}$ | $2.0\times10^{14}$ | ==$1.6\times10^{-2}$== | $9.9\times10^{-16}$ |
| $10^{-8}$ | **$0^\circ$** | **0** | $1.4\times10^{8}$ | $6.0\times10^{16}$ | ==FAIL: `LinAlgError: Singular matrix`== | $0$ |

	$\kappa(G)=\kappa(A)^2$: $1.4\times10^3\to2.0\times10^6$ ✓. $\det G\approx2\varepsilon^2$ (the area is $\sqrt2\,\varepsilon$)
	at $\varepsilon=10^{-8}$: $G_{11}=1+\varepsilon^2=1+10^{-16}$ rounds to exactly $1.0$ (float64 spacing near 1 is $2.2\times10^{-16}$) -> $G=\begin{pmatrix}1&1\\1&1\end{pmatrix}$, rank 1, ==even the angle is lost== (`arccos(1.0)=0`) -> the Gram matrix THREW AWAY the information, QR (which never squares $A$) is fine
	(errors in the middle rows are not monotone: this $y$ is exactly in the column space, so the loss is partly luck; the clean statement is the condition number)

> [!warning] the moral
> $G$ keeps the geometry **but squares every numerical difficulty** ($\kappa^2$; float64 has ~16 digits, so $\kappa(A)\gtrsim10^8$ is already game over). -> solve least squares with QR / SVD ([[QR SVD and numerical least squares]]), never `inv(X.T@X)`. `np.linalg.lstsq` uses the SVD for exactly this reason.

## where it shows up
- **kernels**: $K_{ij}=\varphi(x_i)\cdot\varphi(x_j)$ = Gram matrix of the *feature vectors* ($n\times n$, rows = samples). Kernel trick: skip $\varphi$, compute $K$ directly. $\varphi(x)=(1,\sqrt2x,x^2)$ gives $K(x,y)=(1+xy)^2$; on $x=(-1,0,1)$: $K=\begin{pmatrix}4&1&0\\1&1&1\\0&1&4\end{pmatrix}$ (eigenvalues $0.44,\,4,\,4.56$, PSD ✓). **Mercer/PSD**: a function $K$ is a kernel iff every such table is PSD
- **NTK**: $K_{ij}=\nabla_\theta f(x_i)\cdot\nabla_\theta f(x_j)=JJ^\top$ = Gram matrix of the *parameter-gradients* → [[NTK - tangent features]] (lazy regime: this table stays fixed while training)
- **attention**: $S=QK^\top/\sqrt{d_k}$ = table of dot products of queries with keys (a CROSS-Gram of two sets, not symmetric); with $q_i=k_i$ it'd be a real Gram matrix. softmax then turns each row into weights
- **style transfer** (Gatys et al.): feature maps $F\in\mathbb R^{C\times HW}$, style $=FF^\top$ ($C\times C$). It sums over positions -> ==forgets WHERE things are, keeps which channels fire together== = the same "blind to the arrangement" trick as sections 2–3. E.g. $F=\begin{pmatrix}1&0&2&1\\0&1&1&3\end{pmatrix}$, $FF^\top=\begin{pmatrix}6&5\\5&11\end{pmatrix}$
- **covariance / PCA**: centered $X$: $C=X^\top X/(n-1)$ = Gram of the centered feature columns (÷ $n-1$) → [[PCA - widest shadow]]; its eigenvectors are $V$ of section 6
- **graph Laplacian**: $L=B^\top B$ with $B$ the edge–node incidence matrix (rows $e_{ij}=e_i-e_j$). Path 1–2–3: $L=\begin{pmatrix}1&-1&0\\-1&2&-1\\0&-1&1\end{pmatrix}$: diagonal = degrees (lengths²), off-diagonal −1 = adjacent. $x^\top Lx=\|Bx\|^2=\sum(x_i-x_j)^2\ge0$ (section 4!) → [[Graph Laplacian]]
- **the balance condition** in [[Implicit acceleration by overparameterization]] (Arora–Cohen–Hazan 2018): $W_{j+1}^\top W_{j+1}=W_jW_j^\top$ is an equality of two Gram matrices on the shared space; it is preserved by gradient flow (and drifts only $7\times10^{-5}$ after 20,000 GD steps with $\eta=10^{-4}$ in a $2\times2$ test of mine). Then the end-to-end update gets a preconditioner built from $(W_eW_e^\top)^{(j-1)/N}$ and $(W_e^\top W_e)^{(N-j)/N}$: fractional powers of Gram matrices, section 6. Scalar sanity check: $N$ layers, each $w$, $e=w^N$ -> $\dot e=-N\,e^{2-2/N}L'(e)$ (faster than $-L'(e)$ when $|e|>1$)

```python
G = A.T @ A                      # Gram of the columns
R = np.linalg.cholesky(G).T      # G = R.T @ R   (needs G > 0)
w, V = np.linalg.eigh(G)         # eigen -> sqrt(G) = V @ diag(sqrt(w)) @ V.T
K = Phi @ Phi.T                  # kernel matrix (n x n) of feature rows
S = Q @ K.T / d_k**0.5           # attention scores
G_style = F @ F.T / F.size       # F: (C, H*W)
np.linalg.cond(A.T@A) ≈ np.linalg.cond(A)**2
```

## check yourself
> [!question]- $A$ and $B$ have the same Gram matrix. What can you say about them, and is it true if they have different shapes ($2\times3$ vs $3\times3$)?
> if they have the same shape: $B=QA$ with $Q$ orthogonal. With different numbers of rows ($2\times3$ vs $3\times3$) it still holds after padding $A$ with a zero row: the same arrows, one just sits in a bigger room, and only $\text{rank}\,G$ dimensions are really used. The number of COLUMNS must match, since $G$ is $n\times n$.

> [!question]- is $G=\begin{pmatrix}1&2\\2&1\end{pmatrix}$ a Gram matrix? What about $\begin{pmatrix}1&0.5\\0.5&1\end{pmatrix}$?
> first: eigenvalues $3,\,-1$ -> not PSD. Equivalent: $\cos\theta=2/\sqrt{1\cdot1}=2>1$ (impossible angle; Cauchy–Schwarz $|a\cdot b|\le\|a\|\|b\|$ fails). Second: $\cos\theta=0.5$ -> $60^\circ$ -> yes, e.g. $a_1=(1,0),\,a_2=(\tfrac12,\tfrac{\sqrt3}2)$.

> [!question]- $\det(A^\top A)$ for a $3\times3$ $A$ with $\det A=-4$?
> $\det(A^\top A)=\det(A)^2=16$ = (volume 4)²; the minus sign (orientation) is exactly what $G$ cannot see.

> [!question]- why does solving the normal equations lose twice as many digits as QR?
> $\kappa(A^\top A)=\kappa(A)^2$: if the problem has $\kappa=10^{8}$, QR loses ~8 digits (8 left), normal equations have $\kappa=10^{16}$ ≈ $1/\epsilon_{\text{mach}}$ -> 0 digits, or exactly singular.

> [!question]- balance condition $W_2^\top W_2=W_1W_1^\top$ with scalars ($1\times1$ layers): what does it say?
> $w_2^2=w_1^2$, so $|w_2|=|w_1|$: the two layers carry equal magnitude; for $N$ layers each carries $|e|^{1/N}$.

> [!quote] the whole note in 1 line
> a Gram matrix is the table of all dot products of a set of vectors: lengths on the diagonal, angles off it, orientation forgotten (so $A$ is known up to an orthogonal $Q$); PSD because it is a squared length, $\det$ = volume², and it squares the condition number

next promised: [[Implicit acceleration by overparameterization]] (balance condition, the $(WW^\top)^{a/L}$ preconditioner, why depth accelerates)
left out (future): Cholesky with pivoting for singular $G$, Mercer's theorem proof, double-centering for MDS from distances, Gram determinants in Hadamard's inequality
