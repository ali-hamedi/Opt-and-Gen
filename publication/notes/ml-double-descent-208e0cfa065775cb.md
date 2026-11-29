---
tags: [ml]
---

# Double Descent

## Definition

Double descent = test loss rises to a peak at the interpolation threshold (model just barely fits/stores the data)

...and then **falls again** as capacity keeps growing. The classic bias–variance U-curve is only the first half of the picture.

![[img53.png]]

- **under-parameterized:** the classic U. More capacity helps, then starts to overfit.
- **interpolation threshold:** \#params ≈ \#data points. The model can *just barely* fit the train set, so there is essentially **one** way to fit it, and that fit is forced to be wild. Test error peaks.
- **over-parameterized:** there are **many** ways to fit the train set, and training (GD from small init) picks a smooth / small-norm one. Test error drops again, often below the U-curve's minimum.

$$
\boxed{
\text{peak}\iff\text{capacity}\approx\text{data}\qquad(\text{one forced fit})
}
$$

---

## Why the peak? (tiny example)

Fit $y=\Phi a$ with $n=2$ data points. Each row is a data point, each column a feature.

**$p=n=2$ features (at the threshold).** The two features are almost identical on the data:

$$
\Phi=\begin{bmatrix}1&1\\1&1.01\end{bmatrix},
\qquad
s_{\min}(\Phi)\approx0.005.
$$

$$
\begin{array}{c|c|c}
\text{labels }y & \text{solution }a=\Phi^{-1}y & \lVert a\rVert\\
\hline
[1,\;1] & [1,\;0] & 1\\
[1,\;1.02]\;(\text{noise }0.02) & [-1,\;2] & 2.24
\end{array}
$$

A tiny label noise completely flips the weights. With one exact fit, the noise gets divided by $s_{\min}$, i.e. **amplified ×100**.

**$p=3>n$ features (over-parameterized).** Add a third feature and take the **min-norm** interpolator $a=\Phi^T(\Phi\Phi^T)^{-1}y$:

$$
\Phi=\begin{bmatrix}1&1&1\\1&1.01&-1\end{bmatrix},
\qquad
s_{\min}(\Phi)\approx1.41.
$$

$$
\begin{array}{c|c|c}
\text{labels }y & \text{min-norm }a & \lVert a\rVert\\
\hline
[1,\;1] & [0.50,\;0.50,\;0.00] & 0.71\\
[1,\;1.02] & [0.50,\;0.51,\;-0.01] & 0.71
\end{array}
$$

Same noise, and the weights barely move.

> at the threshold: one fit, badly conditioned -> noise blows up -> test error peaks.
> past it: many fits, pick the smallest -> well conditioned -> noise stays small -> test error comes back down.

---

## Three flavours ([Nakkiran et al. 2020, Deep Double Descent](https://arxiv.org/abs/1912.02292))

- **model-wise:** vary width / \#params (the picture above).
- **epoch-wise:** fix a big model. Test error over training goes down, then up, then down.
- **sample-wise:** **more data can hurt.** Adding data moves the threshold toward your model's size, so near it the test error goes *up*.

They unify all three with **effective model complexity** (EMC): the largest \#samples the training procedure can fit to ~0 train error. The peak sits where EMC ≈ \#data.

- **label noise** makes the peak much bigger (there's more noise to amplify)
- **tuned regularization** (ridge / weight decay) and **early stopping** can flatten it

---

## Research context

- **[Belkin, Hsu, Ma & Mandal 2019](https://arxiv.org/abs/1812.11118)** ("Reconciling modern machine-learning practice and the classical bias–variance trade-off") named it and showed it for random features, decision trees and neural nets.
- The second descent is an **implicit-bias** story: among all interpolators, GD from small init picks the min-norm one (exact for linear models / [[Random Features]]). In the [[NTK]] limit, the trained net *is* the min-norm kernel interpolator (NTK section 5).
- Interpolating (0 train error) != bad test error: this is the "classical theory says overfit, practice says fine" puzzle from [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]].

---

## Seen in the vault

- [[SUPERPOSITION, MEMORIZATION, AND DOUBLE DESCENT]]: the peak is exactly the switch from storing **data points** in superposition to storing **features** in superposition (sample-wise, over dataset size $T$).
- [[GEOMETRY OF GENERALIZATION]]: the object manifolds' **dimensionality** also goes through double descent, while radius / center correlation are monotonic.
- [[PERMUTATION INVARIANCE IN LMC]]: the LMC barrier peaks at the capacity needed to barely memorize, then drops with width.

---

## Used in

- [[SUPERPOSITION, MEMORIZATION, AND DOUBLE DESCENT]]
- [[GEOMETRY OF GENERALIZATION]]
- [[PERMUTATION INVARIANCE IN LMC]]
