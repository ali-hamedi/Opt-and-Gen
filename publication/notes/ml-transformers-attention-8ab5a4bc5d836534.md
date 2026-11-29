---
video: ""
tags: [ml/transformers, manim]
---

# Attention: a soft dictionary lookup

<div align="center" style="color:#FF7F50"><b>softmax(q·k/√d_k) weights blend the values -> same word, new vector per context</b></div>

![[ǀEDǀ-Attention.excalidraw]]

▶ video · companion pdf · 5:51 · attention part 1 · → [[RoPE]] → [[Multi-head attention]]

## the hook
"the river bank" vs "the savings bank": the embedding table has ONE row for bank -> same start vector
	how does the 1st one find out it's the muddy kind? -> look at neighbours, borrow some meaning. how much, from whom?

## the whole argument
1. meaning depends on context -> replace each word's vector with a blend $\sum_j w_j\vec v_j$ of the words it can see (LLM: itself + words before)
2. weights = relevance: score each pair with a dot product, softmax -> positive, sum to 1
3. scoring a word against itself ("who looks like me?") is the WRONG question -> 3 learned roles:
	$\vec q = W_Q\vec x$ (what I look for), $\vec k = W_K\vec x$ (what I offer), $\vec v = W_V\vec x$ (what I hand over)
4. stack as matrices:
$$\boxed{\text{Attention}(Q,K,V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}} + M\right)V}$$
	$M$ = causal mask ($-\infty$ on the future); $\sqrt{d_k}$ keeps scores O(1)

## the toy (every number)
embeddings (nature, money, topic): the (−0.3, 0.3, 0), river (2.2, −0.2, 1), savings (−0.2, 2.2, 1), bank (1.0, 1.4, 0.2); $d_k = 2$, matrices hand-picked
	bank's row: scores (0, 2.40, 0.48) -> ÷√2 -> (0, 1.70, 0.34) -> softmax (0.13, **0.69**, 0.18)
	output (1.67, 0.15) next to river; (0.00, 1.82) next to savings
	plain self-similarity blend: bank keeps 71% for itself (useless)

## break it
`TEMPERATURE` (scores ÷ $\sqrt{d_k}\cdot T$):
	T = 8: weights ≈ 31/38/32% -> mush, both banks drift to the phrase average
	T = 0.1: softmax → argmax = hard dictionary lookup -> zero gradient for every key it didn't pick
