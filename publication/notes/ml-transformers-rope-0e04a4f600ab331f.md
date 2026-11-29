---
video: ""
tags: [ml/transformers, manim]
---

# RoPE: position as a rotation

<div align="center" style="color:#FF7F50"><b>rotate q,k by position·θ -> score depends only on m − n; many clock speeds avoid wrap/blur</b></div>

![[ǀEDǀ-RoPE.excalidraw]]

▶ video · companion pdf · 4:35 · attention part 2 · ← [[Attention]] · math: [[Euler's formula]]

## the hook
"dog bites man ." vs "man bites dog ." -> at the final "." attention gives IDENTICAL outputs
	every score is $\vec q\cdot\vec k$; nothing knows where a word sits -> a sentence is a bag (a SET: permute inputs -> outputs permute the same way)

## the whole argument
1. dot products + weighted sums ignore order -> position must be injected somewhere
2. attention wants RELATIVE position ("one step back" should score the same at 5 or 105) -> score $= f(\vec q, \vec k, m-n)$
3. rotate q at position $m$ by $m\theta$, k at $n$ by $n\theta$; $R_a^\top R_b = R_{b-a}$:
$$(R_{m\theta}\vec q)\cdot(R_{n\theta}\vec k) = \vec q^\top R_{(n-m)\theta}\,\vec k$$
	absolute positions CANCEL; lengths untouched
4. one angle either wraps (fast) or can't resolve neighbours (slow) -> split into $d/2$ pairs, pair $i$ gets its own speed
$$\theta_i = 10000^{-2i/d}$$
	like second / minute / hour hands; only gap 0 gets every hand to agree

## in the real formula
$\vec q_m = R^d_{\Theta,m}W_Q\vec x_m$, $\vec k_n = R^d_{\Theta,n}W_K\vec x_n$, $R^d_{\Theta,m} = \text{diag}(R_{m\theta_1},\dots,R_{m\theta_{d/2}})$
	values NOT rotated; nothing added to the embedding; 0 params; applied in every layer after $W_Q, W_K$
	code: `q*cos + rotate_half(q)*sin` = complex view: each pair × $e^{im\theta_i}$

## break it
`CLOCK_THETAS = [30°]*4` -> 4 copies of one clock = one clock -> score repeats every 12 words (gaps 12, 24, 36, 48 score 4 like gap 0)
	the spread of speeds isn't decoration: fast clocks separate neighbours, slow clocks separate everything else
