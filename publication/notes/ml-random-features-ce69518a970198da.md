---
tags: [ml]
---

## Definition

A random-features model keeps a random feature map $\Phi$ fixed (e.g. a frozen random hidden layer) and trains only the linear readout $a$.

---

## Interpolation

Suppose fixed random features give:

$$
\Phi\in\mathbb R^{n\times m},
\qquad
m\ge n,
\qquad
\operatorname{rank}(\Phi)=n.
$$

Then for arbitrary labels $y$ there can exist a readout $a$ satisfying:

$$
\Phi a=y.
$$

So:

$$
\boxed{
\text{hidden features can move almost zero}
}
$$

while

$$
\boxed{
\text{the model still memorizes arbitrary labels}
}
$$

because the huge fixed random basis is already expressive enough.

---

## Underdetermined linear systems

Start with the model:
$$
\hat y = w^\top x,
$$
where
$$
w\in\mathbb R^d,\qquad x_i\in\mathbb R^d.
$$
With $n$ training examples, ERM is
$$
\min_{w\in\mathbb R^d}
\frac1n\sum_{i=1}^n
\mathrm{loss}(w^\top x_i,y_i).
$$
If the loss is zero whenever prediction equals target, then any $w$ satisfying
$$
w^\top x_i=y_i
\qquad \forall i
$$

gets zero training loss.

Put all training examples into the matrix
$$
X=
\begin{bmatrix}
x_1^\top\\
x_2^\top\\
\vdots\\
x_n^\top
\end{bmatrix}
\in\mathbb R^{n\times d},
$$
and labels into
$$
y=
\begin{bmatrix}
y_1\\
\vdots\\
y_n
\end{bmatrix}.
$$
Then fitting the training data exactly becomes simply
$$
\boxed{Xw=y}.
$$

### Why does $d\ge n$ matter?

You have:
- $n$ equations
- $d$ unknown components of $w$

If $d>n$

you have more unknowns than constraints.
There are infinitely many solutions.

### What does “$X$ has rank $n$” add?

rank(X)=n -> we need -> d≥n

$d\ge n$ alone is not enough.

$$
\operatorname{rank}(X)=n.
$$

Since $X$ has $n$ rows, this means the rows are linearly independent.

Then the map

$$
w\mapsto Xw
$$

can produce **every vector in $\mathbb R^n$**.

Therefore for any arbitrary target vector

$$
y\in\mathbb R^n,
$$

there exists some $w$ such that

$$
Xw=y.
$$

That is what they mean by:

> “we can fit any labeling.”

It is the linear-model analogue of the random-label memorization story.

### Why infinitely many solutions?

For $X\in\mathbb R^{n\times d}$ with rank $(n)$,
$$
\dim(\ker X)=d-n
$$
by rank-nullity (kerX = null space of X)

Suppose $w_0$ is one solution:

$Xw_0=y$ Then for any vector $v\in\ker X$ we have $Xv=0$

So the entire solution set is

$$
\boxed{
w=w_0+v,\qquad v\in\ker X
}
$$

$d-n$-dimensional affine subspace.

This is the key geometry.

---

## Used in

- [[FEATURE LEARNING BEYOND LAZY-RICH]]
- [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]

Source: [[FEATURE LEARNING BEYOND LAZY-RICH]], [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]
