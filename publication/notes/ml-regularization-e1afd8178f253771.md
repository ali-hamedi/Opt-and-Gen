---
tags: [ml]
---

## Definition

Regularizers are the standard tool in theory and practice to mitigate overfitting in the regime when there are more parameters than data points #foundation

---

## Explicit regularizers

• Data augmentation:
	augment the training set via domain-specific transformations. For image data, commonly used transformations include random cropping, random perturbation of brightness, saturation, hue and contrast
• Weight decay ([[Weight Decay]]):
	equivalent to a $\ell_2$ regularizer on the weights
• Dropout (Srivastava et al., 2014):
	mask out each element of a layer output randomly with a given dropout probability.

---

## Implicit regularizers

Early stopping was shown to implicitly regularize on some convex learning problem

#niche #foundation

batch normalization is usually found to improve the generalization performance

---

## Used in

- [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]

Source: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]
