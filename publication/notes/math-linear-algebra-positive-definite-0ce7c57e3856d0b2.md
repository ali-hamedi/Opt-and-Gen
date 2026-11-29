---
tags: [math/linear-algebra]
---




For a symmetric matrix $A$:

$$
A\succ0
\iff
x^\top A x>0
\quad \forall x\neq0
$$

Equivalent:

$$
A\succ0
\iff
\lambda_i>0\ \forall i
\iff
\lambda_{\min}>0.
$$

Positive semidefinite:

$$
A\succeq0
\iff
x^\top A x\ge0
\iff
\lambda_i\ge0.
$$

<span style="color:orange"><b>Geometric intuition:</b></span>  
$A\succ0$ means there is no nonzero direction with zero or negative quadratic energy.

<span style="color:cyan"><b>Kernel use:</b></span>  
For dataset $x_1,\dots,x_N$,

$$
K_{ij}=K(x_i,x_j).
$$

If $K\succ0$, no nonzero combination of data directions is invisible to the kernel.


