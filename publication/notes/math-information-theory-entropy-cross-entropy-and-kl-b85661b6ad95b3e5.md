---
video: ""
tags: [math/information-theory, manim]
---

# Entropy cross-entropy and KL: same traffic, different bill

<div align="center" style="color:#FF7F50"><b>traffic sets the widths → the codebook sets the heights → same widths, new heights → the extra area is KL</b></div>

> [!abstract] the flow
> count the bits on a radio shift → turn a probability into a bit price → freeze the incoming traffic and change the prices → watch some rectangles shrink, but the **total** area grow

![[ǀEDǀ-Entropy-cross-entropy-and-KL.excalidraw]]

▶ video · companion pdf · 5:25 · deep dive (11 pp) · ← [[Logarithm]] · → [[Mutual information and channels]]

## the hook

you're at a radio relay and the whole vocabulary is **Clear / Hold / Ping**. today the tally is **4 / 3 / 1**.

two people hand you binary codebooks:

| | Clear | Hold | Ping |
|---|---:|---:|---:|
| book A | 0 | 10 | 11 |
| book B | 00 | 1 | 01 |

same wire, same traffic. does changing the book change the bill? and how much are we *forced* to pay, even with the perfect probability forecast?

> [!success]- answer: count the repeats
> A: $4(1)+3(2)+1(2)=12$ bits. B: $4(2)+3(1)+1(2)=13$ bits. The one-bit slot moved from Clear to Hold → we paid the new longer price four times and got the new shorter price back three times.
>
> No spaces needed. In either book, by the time you've read a complete codeword, it can't also be the beginning of another one. That's the **prefix** property.

## 1. what does a probability have to do with a bit?

picture an interval of width $1$. first digit $0$? left half. next digit $1$? right half of THAT half.
	↳ a prefix of length $\ell$ leaves $2^{-\ell}$ of the interval. Different prefix-free words occupy disjoint pieces.

flip the rule: if a forecast gives word $x$ a share $q(x)$, the corresponding **ideal price** is $-\log_2 q(x)$ bits.
	--> half the room = 1 bit. halve it once more = one extra bit, every time.
	--> same multiplication-to-addition trick from [[Logarithm]]: for independent draws the sequence probability multiplies and the prices add.

~~$q(x)=3/8$ means I literally send $1.415$ digits~~
	↳ can't send a fractional digit! the price is a **rate**. For a length-$n$ block with model probability $q(x_{1:n})$, use Shannon's prefix lengths $\lceil-\log_2 q(x_{1:n})\rceil$. Rounding happens *once*, with overhead $<1/n$ bit per message. Product probabilities apply when the model treats the messages as independent.

> [!note] where the picture stops
> A codebook from a complete binary prefix tree gives actual dyadic shares. A general model gives probability shares, and its log prices may require block coding to approach. The rectangles below are ideal costs.

## 2. two jobs, two slots

take the tally as the exact law of a toy source, $p=(1/2,3/8,1/8)$. book B offers the shares $q=(1/4,1/2,1/4)$.

1. **who arrives?** $p(x)$ → width of the rectangle for $x$.
2. **what do we charge when it arrives?** $-\log_2 q(x)$ → height.
3. **what is the bill per arrival?** multiply then add → sum of areas.

swap only the heights:
- using the source's own prices → <span style="color:#FF7F50">entropy</span> $H(p)=\mathbb E_p[-\log_2 p(X)]$.
- using the model's prices → <span style="color:#FF7F50">cross-entropy</span> $H(p,q)=\mathbb E_p[-\log_2 q(X)]$.
- area added minus area removed → <span style="color:#FF7F50">KL divergence</span> $D_{\mathrm{KL}}(p\|q)$.

wtf is entropy costing you when you already know $p$?
> [!success]- answer: you know the odds, you haven't seen the draw
> A relay that knows the exact odds still has to convey *which message arrived*. $H(p)$ is the average ideal bill for that job. If Clear arrived with certainty, both parties could agree on Clear and spend zero bits.

## 3. worked example · read the drawing left to right

| word | width $p$ | source height $-\log_2 p$ | model height $-\log_2 q$ | area before | area after | signed change |
|---|---:|---:|---:|---:|---:|---:|
| Clear | $1/2$ | 1 | 2 | .500 | 1.000 | +.500 |
| Hold | $3/8$ | 1.415 | 1 | .531 | .375 | −.156 |
| Ping | $1/8$ | 3 | 2 | .375 | .250 | −.125 |
| total | 1 | | | **1.406** | **1.625** | **+.219** |

all areas use **bits/message**. Ping really IS cheaper under book B. The fat Clear rectangle grows enough to swallow both savings.

	--> book A was 1.500 bits/message for this shift. The perfect ideal rate is 1.406 bits/message.
	--> that leftover gap exists even with the best single-message tree. With three positive leaves, at most one can have length one, and the other two need length at least two. Put Clear in that short slot.

## 4. the whole argument

finite alphabet. $S=\{x:p(x)>0\}$. only sum over $S$ → a zero-width row never sends a bill, even if its model price would be infinite. Write $0\log_2 0=0$ for entropy by continuity.

difference of heights = $\log_2 p(x)-\log_2 q(x)$, from the ratio rule:
$$\boxed{H(p,q)=H(p)+D_{\mathrm{KL}}(p\|q),\qquad D_{\mathrm{KL}}(p\|q)=\sum_{x\in S}p(x)\log_2\frac{p(x)}{q(x)}.}$$

why can't those negative rows win?
	↳ one-line calculus move: $\ln u\le u-1$, equality only at $u=1$ (tangent line to the concave log).
	↳ use $\ln$ for the proof, divide by $\ln 2$ to get bits. Assume $q(x)>0$ on $S$ for the finite calculation.

$$-(\ln 2)D_{\mathrm{KL}}(p\|q)
=\sum_{x\in S}p(x)\ln\frac{q(x)}{p(x)}
\le\sum_{x\in S}[q(x)-p(x)]\le 0.$$

look at the last $\le$: $p$ uses its **whole** budget on $S$. $q$ might have put some somewhere else. Equality forces $q=p$ on $S$ → they've already spent the whole budget there → they match everywhere.

> [!tip] how to read the arrow in your head
> $D_{\mathrm{KL}}(p\|q)$ = **traffic from $p$, prices from $q$**. Reversing the order changes the weights AND the price differences. Here $D_{\mathrm{KL}}(q\|p)\approx .208$ bits/message.

## 5. break it · erase Ping from the book

give Ping share $\varepsilon$. divide the remaining share between Clear and Hold in their old $4:3$ ratio:
$$q_\varepsilon=\bigl((1-\varepsilon)4/7,\ (1-\varepsilon)3/7,\ \varepsilon\bigr).$$

| $\varepsilon$ | Ping's height | Ping's area | total area $H(p,q_\varepsilon)$ |
|---:|---:|---:|---:|
| $1/8$ | 3 | .375 | 1.406 |
| $1/64$ | 6 | .750 | 1.632 |
| $1/1024$ | 10 | 1.250 | 2.113 |
| $0$ | $\infty$ | $\infty$ | $\infty$ |

each halving adds $1/8$ bit/message to Ping's column. the other two columns approach **finite** heights → the total goes through the roof.
	--> set `PING_LIMIT=0` in the scene environment to see the endpoint card.
	--> reverse the experiment: if Ping never arrives, a zero model share on Ping is fine. That zero-width row gets skipped.

> [!warning] averaging doesn't rescue a forbidden outcome
> If $p(x)>0$ and $q(x)=0$, one positive-width rectangle has infinite height. Tiny traffic times infinity is infinity.

## 6. where in ML · the batch is your tally

you don't get handed $p$. you get $x_1,\ldots,x_n$ and a model.
	--> grab $q_\theta(x_i)$ at the observed outcome, take $-\log$, average. For a fixed model and i.i.d. draws (finite expectation), this converges to $H(p,q_\theta)$ in the chosen units.
	--> the dataset gives you widths **by counting**. the population score is what you'd get with true widths.
	--> $H(p)$ is independent of $\theta$ → minimizing the population cross-entropy is minimizing forward KL. To see whether the learned prices transfer, measure the bill on fresh traffic.

```python
loss_bits = -np.log2(q[observed_ids]).mean()
loss_nats = torch.nn.functional.cross_entropy(logits, observed_ids)
```

in the first line `q` is a single categorical forecast. In the second, each logits row may predict its own example. PyTorch's cross-entropy uses **natural logs** → nats.
	↳ $1.625$ bits/message $\times\ln 2 = 1.126$ nats/message. Perplexity $=2^{1.625}=3.084$.
	↳ for features $Z$, use this whole argument at each $Z=z$ with true $p(\cdot\mid z)$, then average over $Z$. ↔ [[Regression losses and calibration]]

## 7. continuous traffic · the ruler enters the bill

on a continuous line split into bins of width $\Delta$. a bin has mass $\approx f(x)\Delta$, so the price is approximately $-\log_2 f(x)-\log_2\Delta$. For example, with continuous $f$ of compact support, the binned integral converges:
$$H(X_{\text{bin}})=h(X)+\log_2(1/\Delta)+o(1),\qquad h(X)=-\int f(x)\log_2 f(x)\,dx.$$
	--> the offset depends on the ruler. Uniform on $[0,1/4]$ gives $h=-2$ bits. Stretch by $8$ → uniform on $[0,2]$ gives $h=1$ bit. In general $h(aX)=h(X)+\log_2|a|$ for $a\ne0$ and finite $h$.

KL compares **two** densities measured with the same ruler. Under a smooth bijection with nonsingular derivative the same Jacobian factor appears upstairs and downstairs → ratio unchanged, and the probability measure providing the widths follows the change of variables.

## check yourself

> [!question]- why can a model be cheaper on TWO of the three words and still lose?
> Count **area**. Clear's gain is $+.500$ and the savings total about $.281$. The price changes have unequal widths.

> [!question]- if I discover an unused fourth outcome and spend some probability on it, where does the bill rise?
> The unused row still pays zero. If you scale all the old shares by $1-r$, every active height rises by $-\log_2(1-r)$ and their widths add to $1$.

> [!question]- if the batch is one Ping and nothing else, which probability does the loss read?
> Just $q(\mathrm{Ping})$. Book B pays $2$ bits on that batch. Its population charge is $1.625$ bits/message.

> [!question]- why doesn't the same ruler change cancel in differential entropy?
> There's one density inside the log. The change of variables preserves the outer probability weight, while the Jacobian term inside the log stays. With two densities in a ratio it cancels.

> [!quote] the whole note in 1 line
> who shows up makes the widths, who sets the prices makes the heights → entropy is the bill with the right prices, cross-entropy is the bill you got, KL is the difference.

next promised: what if the receiver already has a clue about which traffic is coming? → [[Mutual information and channels]] · actual integer code trees → [[Source coding and Huffman trees]]
