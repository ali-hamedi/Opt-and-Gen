---
video: ""
tags: [ml/learning-theory, manim]
---

# Neural tangent kernel: fixed tangent features

<div align="center" style="color:#FF7F50"><b>NTK limit: weights move, the tangent plane doesn't; learning = re-weighting tangent features from init. mean-field/μP scaling turns the plane (feature learning)</b></div>

![[ǀEDǀ-NTK-tangent-features.excalidraw]]

▶ video · companion pdf · 7:14 · deep dive (18 pp) · paper note: [[NTK]] · ↳ [[FEATURE LEARNING BEYOND LAZY-RICH]]

## the whole argument
every parameter vector $\theta$ has a <u>tangent plane</u> = the first-order model
$$f^{\text{lin}}_\theta(x) = f_{\theta_0}(x) + J(\theta - \theta_0)$$
its directions = <u>tangent features</u> $\varphi(x) = \nabla_\theta f_{\theta_0}(x)$; kernel
$$K(x,x') = \langle\varphi(x),\varphi(x')\rangle$$
gradient flow on squared loss: $\frac{d f_t}{dt} = -\eta\,K\,(f_t - y)$ -> if K stays fixed = LINEAR ODE -> trained net = kernel regression with $K_0$
	NTK parameterization, width → ∞: training reaches the data before the plane has time to TURN
	weights move, the function changes completely, the features do NOT
-> a statement about ONE scaling in ONE limit; change the scaling -> the plane turns = feature learning

## the toy (computed)
2-layer tanh, antisymmetric init ($f_0 = 0$), 3 points
	m = 1000, NTK scaling: loss 0.55 → 9.2e−6, kernel change 1.2%, max weight move 0.16, ‖Δθ‖ 1.39
	mean-field (1/m, lr × m), same init: loss 1.7e−3, kernel change **42%**; predictor gap 0.17; lazy vs kernel regression 0.021
	width sweep (8 seeds): kernel change ∝ $m^{-0.72}$ (bound $-\tfrac12$, asymptotic $-1$)

| | NTK / lazy | mean-field / μP |
|---|---|---|
| output scaling | $1/\sqrt m$ | $1/m$, lr × m |
| tangent plane | fixed | turns |
| kernel change | 1.2% | 42% |
| = | kernel regression | feature learning |

## break it
`M_WIDE = 10`: same NTK parameterization, loss only 2.1e−2, kernel moves 17%, largest weight move 0.78, gap to kernel regression 1.0
	scaling is still $1/\sqrt m$, but $m^{-1/2}$ is no longer small -> NOT in the lazy regime ("too narrow to be lazy")
