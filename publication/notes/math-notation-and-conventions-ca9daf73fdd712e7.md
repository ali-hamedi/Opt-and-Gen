---
tags: [math, notation]
---

# Notation and conventions

| Context | Symbols and reading |
|---|---|
| Probability | $(\Omega,\mathcal F,\mathbb P)$ is sample space, event collection, probability measure. $A^c$ is complement. $A\perp B$ is independence in probability and orthogonality in geometry. |
| Random variables | $X$ random, $x$ observed or a support value, $X_i$ the $i$th random observation. $X\sim P$ means has law $P$. $\stackrel d=$ means equality in distribution. |
| Distributions | $p(x)$ often means PMF or generic model density. $f_X$ often means PDF, $F_X(x)=\mathbb P(X\le x)$ is the CDF. $p(x\mid\theta)$ holds the parameter fixed when read as a distribution in $x$. |
| Conditioning | $\mathbb E[X\mid Y]$ is a function of the random variable $Y$. $\mathbb E[X\mid Y=y]$ is its value at a specified $y$ under the chosen conditional model. |
| Samples | $n$ = observations, $d$ = features. i.i.d. = independent and identically distributed. $\bar X$ random sample mean, $\bar x$ its observed value. |
| Estimates | $\theta$ parameter, $\hat\theta$ estimate or estimator depending on context, $\theta_0$ true or null value. $\mathcal L(\theta;x)$ likelihood and $\ell=\log\mathcal L$ here. ML often uses $\mathcal L$ or $\ell$ for a loss to minimize. |
| Uncertainty | $\sigma$ population SD, $\sigma^2$ variance, $s$ sample SD, $\mathrm{SE}$ SD of a statistic. $\alpha$ may be a test size, a Beta shape parameter, or a step size depending on context. |
| Limits | $\to$ ordinary limit unless specified, $\xrightarrow p$ convergence in probability, $\Rightarrow$ convergence in distribution here. Elsewhere $\Rightarrow$ also means logical implication. $\approx$ indicates an approximation and calls for checking its regime. |
| Arrays | $x\in\mathbb R^d$ is a column, $X\in\mathbb R^{n\times d}$ stacks row observations $x_i^\top$. $^\top$ transpose, $^*$ often conjugate transpose, $^\dagger$ pseudoinverse here. |
| Geometry | $\|x\|$ defaults to Euclidean norm. $\Sigma$ covariance, $\operatorname{tr}$ trace, $\det$ determinant. $A\succeq0$ = symmetric positive semidefinite, $A\succ0$ = positive definite. |
| Derivatives | $\dot x=dx/dt$, $x'$ derivatives in the named independent variable, $\partial_t u$ partial derivative. $\nabla L$ is a column, $H=\nabla^2L$ is its Hessian. $J_{ij}=\partial f_i/\partial x_j$ is the Jacobian convention. |
| Dynamics | $t$ continuous time, $k$ discrete index, $h=\Delta t$ Euler step, $\eta$ learning rate, $x_\ast$ equilibrium, $\lambda$ eigenvalue or a coefficient with a local definition. |
| Matrix exponential | $e^{At}=\sum_{k\ge0}(At)^k/k!$. The exponential acts on the matrix via powers. |
| Spectra | $A=Q\Lambda Q^\top$ for real symmetric $A$, with orthonormal columns of $Q$. $X=USV^\top$ is an SVD with nonnegative singular values. Ordering is stated where needed. |
| Diffusion | $\Delta=\sum_i\partial_{ii}$ in Euclidean space. Graph $L=D-A$ is PSD, so the corresponding heat generator is $-L$. |
| Stochastic dynamics | $W_t$ standard Brownian motion per coordinate, $dX_t=b(X_t,t)\,dt+\sigma(X_t,t)\,dW_t$ is read in the Itô sense here. |
| Logs and losses | $\log=\ln$ here. Mean squared error sometimes includes $1/2$ to cancel the derivative's factor of two. Sum/mean loss conventions rescale gradients and the stable learning rate. |

Before manipulating any formula, label shapes, identify which symbols are random, and find the normalization and sign. For a paper, keep a small symbol table alongside the derivation. A familiar symbol can carry several meanings even within one section.
