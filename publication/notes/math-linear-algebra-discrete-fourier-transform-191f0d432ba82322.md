---
tags: [math/linear-algebra]
---

## Angular frequency

$$
\omega_k=\frac{2\pi k}{p}
$$

converts discrete frequency index $k$ into angular frequency.

For $p=23$:

$$
k=3
\Rightarrow
\omega_3=\frac{6\pi}{23}.
$$

Mental model:

$$
\boxed{
k=\text{frequency label},
\quad
\omega_k=\text{actual angular frequency}
}
$$

---

## Real Fourier basis of a length-p vector

For $p=23$, a length-23 real vector has 23 Fourier degrees of freedom.

You can write it in the real Fourier basis as
$$
\theta[j] = c_0 + \sum_{k=1}^{11} \left[ a_k\cos\left(\frac{2\pi kj}{23}\right) + b_k\sin\left(\frac{2\pi kj}{23}\right) \right].
$$
Count them:

1+2(11)=23.

So:

- 1 constant component
- 11 cosine components
- 11 sine components

= exactly 23 dimensions.

$$
\cos\left(\frac{2\pi (23-k)j}{23}\right) = \cos\left(\frac{2\pi kj}{23}\right),
$$
while
$$
\sin\left(\frac{2\pi (23-k)j}{23}\right) = -\sin\left(\frac{2\pi kj}{23}\right).
$$
So k=22 gives no genuinely new real frequency beyond k=1; k=21 duplicates k=2, etc

---

## Used in

- [[ON THE MECHANISM AND DYNAMICS OF MODULAR ADDITION]]

Source: [[ON THE MECHANISM AND DYNAMICS OF MODULAR ADDITION]]
