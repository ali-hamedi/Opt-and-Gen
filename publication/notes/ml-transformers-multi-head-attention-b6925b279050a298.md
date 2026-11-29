---
video: ""
tags: [ml/transformers, manim]
---

# Multi-head attention: many questions at once

<div align="center" style="color:#FF7F50"><b>one softmax ANDs its questions (scores add -> weights multiply); h heads = h softmaxes (OR); concat + W_O, same 4d² budget</b></div>

![[ǀEDǀ-Multi-head-attention.excalidraw]]

▶ video · companion pdf · 3:53 · attention part 3 · ← [[RoPE]]

## the hook
"fluffy cats chase tiny mice": mice needs 2 facts: who's after me? (cats) and what am I like? (tiny)
	1 head = 1 query, 1 softmax, 1 set of weights -> can it answer both?

## the whole argument
1. one head = one softmax per word = ONE weighted average = one pattern of where to look
2. merge 2 questions into one query -> scores ADD, and $e^{s_1+s_2} = e^{s_1}e^{s_2}$ -> weights MULTIPLY
	-> asks Q1 AND Q2 -> rewards a word that half-fits both
3. geometry: softmax favours keys sticking out furthest along the query; a compromise key beyond the segment between the 2 answers beats both
4. each question its own head ($W_Q^{(i)}, W_K^{(i)}, W_V^{(i)}$, own softmax), outputs $d/h$ wide -> concat -> $W_O$
	params stay $4d^2$: you split the WIDTH, not the budget

## the toy
keys in (does sth to me, describes me); $d_k = 2$, scores ÷√2

| word | key | head 1 $q=(2,0)$ | head 2 $q=(0,2)$ | one head $q_1+q_2$ |
|---|---|---|---|---|
| fluffy | (0.3, 1.2) | 2% | 6% | 3% |
| cats | (3, 0) | **81%** | 1% | 22% |
| chase | (1.8, 1.8) | 15% | 14% | **52%** |
| tiny | (0, 3) | 1% | **77%** | 22% |
| mice | (0.2, 0.2) | 2% | 1% | 1% |

no query direction gets both: at best 22% each

## break it
chase key → (1.2, 1.2) (inside the segment) -> one head CAN favour both, but only by splitting: 39% / 39% (vs 81% / 77% with 2 heads), blended into ONE vector instead of 2 slots
	the compromise word made the failure dramatic; the split is the failure that's always there
