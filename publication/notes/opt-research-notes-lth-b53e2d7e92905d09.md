---
authors: Jonathan Frankle, Michael Carbin
tags: [paper, lens/structure, lens/geometry]
---
# THE LOTTERY TICKET HYPOTHESIS: FINDING SPARSE, TRAINABLE NEURAL NETWORKS

---
PRE::
		1. Why am I reading this?
		2. What do I expect it to claim?
		3. Which trench/lens question does it attack?

PRE::

1 Why am I reading this?
first paper of the trench. i came in with an "inference" mentality (smaller, cheaper, faster; break the efficient-compute frontier) and shifted to WHAT PART OF A NEURAL NETWORK ACTUALLY WORKS. i want to use compression as a dissection tool to see where the "KNOWLEDGE" lives in a NN.

2 What do I expect it to claim?
that a sparse subnetwork that does the work is in the big dense network, and that pruning tells us which part was doing the work.

3 Which trench/lens question does it attack?
`lens/structure`: where is the computation? does useful computation live in a sparse subnetwork?
secondary (didn't expect this going in): `lens/geometry`

---

## The hypothesis and the conjecture

~ ***The Lottery Ticket Hypothesis.** A randomly-initialized, dense neural network contains a subnetwork that is initialized such that—when trained in isolation it can match the test accuracy of the original network after training for at most the same number of iterations.*

formally: dense net $f(x;\theta_0)$, $\theta_0 \sim D_\theta$. reaches min val loss $l$ at iter $j$ with test acc $a$. now train $f(x; m \odot \theta)$ with mask $m \in \{0,1\}^{|\theta|}$, init $m \odot \theta_0$. the hypothesis predicts $\exists m$ with:
	$j' \le j$ (commensurate training time)
	$a' \ge a$ (commensurate accuracy)
	$\|m\|_0 \ll |\theta|$ (fewer parameters)

$$
P_m = \frac{\|m\|_0}{|\theta|} \quad \text{(sparsity of the mask; } P_m=25\% \text{ means 75\% pruned)}
$$

~ ***The Lottery Ticket Conjecture.** ...we extend our hypothesis into an untested conjecture that SGD seeks out and trains a subset of well-initialized weights. Dense, randomly-initialized networks are easier to train than the sparse networks that result from pruning because there are more possible subnetworks from which training might recover a winning ticket.* #big-idea

NOTE the word **untested**. hypothesis = the empirical part. conjecture = the part i actually care about, and they do NOT show it.

## Core mechanics

the central experiment:
	1. randomly init $f(x;\theta_0)$
	2. train $j$ iterations -> $\theta_j$
	3. prune $p\%$ of $\theta_j$ by lowest magnitude -> mask $m$
	4. reset survivors to their values in $\theta_0$ -> winning ticket $f(x; m \odot \theta_0)$

**IMP** (Iterative Magnitude Pruning) = repeat that over $n$ rounds, each round pruning $p^{1/n}\%$ of the weights that survived the previous round. #terminology

- winning ticket = **(structure, $\theta_0$) pair**, not structure alone. random reinit with the right structure fails at the same sparsity.
- iterative > one-shot. one-shot cuts from a blurry photo; IMP sharpens it every round -> cleaner signal each round about which weights actually matter.
	~ *iterative pruning finds winning tickets that match the accuracy of the original network at smaller sizes than does one-shot pruning*
	(one-shot DOES still find winning tickets, Fig 4c. just bigger ones.)
- the mask isn't sampled, it's **discovered**: magnitude pruning after training, then applied back onto the pre-training weights.

D:: pruning is a **retrospective filter**: the selection criterion (magnitude) only exists after training, but the thing being selected ($\theta_0$ values) existed before it.

## Why rewind to $\theta_0$ specifically

- random reinit = right structure, wrong starting point in the loss landscape -> fails.
- $\theta_0$ rewind = back to the exact point that produced a good gradient trajectory.

D:: rewinding to the end of a previous round (instead of $\theta_0$ every time) breaks the experiment: you'd be testing partially-trained weights, not init. can't separate "good init" from "good early training" anymore.
	C:: [[LMC]] the 2020 follow-up goes after exactly this, and the thing i called a confound IS the mechanism. rewinding to $W_k$ isn't a broken experiment, it's the correct one at scale.

## The "lucky init" frame

- **Lucky** = the init sits inside a basin of attraction of a good sparse solution before training starts. [[TERMINOLOGY#Basin of attraction]] #terminology
- bad init -> early gradients go the wrong direction -> wrong weights grow large -> pruning kills the right ones -> rewind from that $\theta_0$ fails.
- good init -> early gradients flow through the right subgraph -> those weights grow -> pruning finds them -> rewind works.

D:: **this makes LTH secretly a loss landscape geometry claim**, even though the paper never says it like that. the (structure, init) pair matters cause it decides where you start in the landscape and whether SGD finds a good basin. #big-idea
	note to self:
	the paper really never says "basin", 0 times. closest it gets is the Discussion: ~ *the winning ticket initialization might land in a region of the loss landscape that is particularly amenable to optimization by the chosen optimization algorithm.* so the geometry reading is MINE, built on that one sentence

D:: training is the **detector**, not the **creator**. the goodness of a winning ticket was already there at $\theta_0$; SGD reveals it, doesn't build it.
	A:: (later, after [[LMC]]) this is the sentence that doesn't survive. the first $k$ iterations do real work. "detects not creates" only holds where basin selection is trivial, i.e. small scale.

## Overparameterization

- dense nets are easier to train than sparse-from-scratch cause they contain **more candidate subnetworks** -> more tickets in the pool -> higher chance at least one has a lucky init.
- D:: overparameterization is a **search strategy**, not a modeling choice. big nets aren't big cause the task needs the capacity; they're big to guarantee enough random overlapping subnetworks that one gets a good draw.
	C:: [[MEASURING INTRINSIC DIMENSION]] same conclusion from the geometry side: "parameters needed for the solution != parameters needed to get to the solution". Li et al. show you can't just directly train at $d$ DoF; LTH says the reason is you'd only have one ticket.
	C:: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]] Zhang says the capacity is there to memorize; LTH says it's there to search. not the same story about why we go big.

## Option A vs Option B (unresolved in the paper)

- **Option A:** the right subgraph is a unique truth about the task; discovered, not invented.
- **Option B:** no unique right subgraph; many different sparse subnetworks could solve the task equally well. the winning ticket is *one that worked*, not *the* one.
- my evidence for B: different random seeds find different tickets but of similar quality. if there was one right answer you'd expect high variance in quality across seeds when the subgraph differs. instead: different subgraph, similar quality -> many good basins exist.
	[flag: the paper reports means and min/max over five trials, but it does NOT report ticket-overlap across seeds anywhere. so "different seeds find different subgraphs" is an assumption i imported, not something measured here. the low variance in *quality* is real, it's in the error bars. verify the overlap claim elsewhere.]
	C:: [[PERMUTATION INVARIANCE IN LMC]] resolves this in a direction i didn't see coming: the many "different" solutions may be permutations of one. that's a third option (Option C) between A and B.
	C:: [[RANDOM TICKETS CAN WIN]] pushes hard on B: random tickets with the right layerwise ratios win too -> the specific mask isn't that special.

## Where it breaks: VGG-19 / ResNet-18 on CIFAR-10

under-weighted this on first read, and it's exactly the crack [[LMC]] opens up.

- for deeper nets they switch to **global** pruning (lowest-magnitude across all conv layers together) instead of per-layer, cause layer sizes are very different (VGG-19 first two conv layers: 1728 and 36864 params; last: 2.35M) and small layers become bottlenecks.
- ~ *At the higher learning rate, iterative pruning does not find winning tickets, and performance is no better than when the pruned networks are randomly reinitialized.*
- at lr 0.01 the usual pattern comes back but the subnetworks ~ *are not winning tickets, since they do not match the original accuracy.*
- warmup (linear 0 -> lr over $k$ iters) is what rescues it. VGG-19 with warmup $k$=10000 at lr 0.1 finds winning tickets at $P_m \ge 1.5\%$. ResNet with warmup lr 0.03, $k$=20000 reaches 90.5% at $P_m$=27.1%.
- ~ *Even with warmup, however, we could not find hyperparameters for which we could identify winning tickets at the original learning rate, 0.1.*

D:: so already inside the original paper the method is fragile to scale + lr, and the fix (warmup = suppress early large steps) is a fix on **early training**. the hint was right there.
	Q:: is warmup working cause it delays/softens basin selection until gradients are informative? `lens/geometry`
	C:: [[LMC]] answers this with instability analysis; turns out low-lr and warmup are exactly the 2 variants whose IMP subnetworks are *stable at init*.

[correction, external, from [[LMC]] Table 1 footnote: *"Frankle & Carbin mistakenly refer to ResNet-20 as 'ResNet-18,' which is a separate network."* so the "Resnet-18" in this paper is ResNet-20 (274K params, CIFAR-10).]

## Their own framing in the Discussion

~ *Test accuracy increases and then decreases as we prune, forming an Occam's Hill where the original, overparameterized model has too much complexity (perhaps overfitting) and the extremely pruned model has too little.* #terminology
~ *The lottery ticket hypothesis offers a complementary perspective on this relationship—that larger networks might explicitly contain simpler representations.*

D:: "explicitly contain simpler representations" is the one sentence closest to my trench. containment, not construction.
	Q:: contain in what sense? parameter subset, or function? cause parameter sparsity != representational sparsity != computational sparsity. LTH only ever shows the parameter version.

limitations they state themselves: only MNIST/CIFAR-10, no ImageNet (IMP costs 15+ consecutive trainings), unstructured sparse pruning only, and the warmup dependence on deeper nets.

---

## Surprise list

1. LTH is a loss landscape claim in disguise; never said, but implied.
2. overparameterization is a search strategy, not a modeling choice.
3. training is the detector, not the creator.
4. pruning is a retrospective filter: the selection criterion only exists after training.
5. winning ticket weights are go-getters, not already-there: they move *more*, not less. C:: [[Opt-research/notes/FEATURE LEARNING BEYOND LAZY-RICH|Feature Learning Beyond Lazy-Rich]] that the lottery ticket winners move more even [[ON THE MECHANISM AND DYNAMICS OF MODULAR ADDITION]] says that the dominant fourier frequency get stronger than others
		H:: ANY RELATIONS?
6. init magnitude predicts survival in deep layers but not the input layer (Adam); SGD shows it everywhere, bimodally.
7. sampling from the winning ticket distribution doesn't help: position matters, not shape.
8. the ticket isn't the weights. it's the (structure, starting point) pair.
9. Option B: many equivalent sparse solutions probably exist; overparameterization just raises the odds you contain one.

Q::
	is the winning subgraph unique to the task, or one of many equivalent solutions?
		C:: see Option A vs B above: [[PERMUTATION INVARIANCE IN LMC]] (Option C: permutations of one) + [[RANDOM TICKETS CAN WIN]] (leans B)
Q::
	can a winning ticket be found *before* full training? after a single epoch, or some other early signal? (F.5 hints at this: ticket weights already show larger training deltas, which they flag as "offering hope" for cheaper ticket-finding) C:: [[Opt-research/notes/FEATURE LEARNING BEYOND LAZY-RICH|Feature Learning Beyond Lazy-Rich]] poor initialization? move more or wealthy initialization? start better? H:: link to fourier freqs in [[ON THE MECHANISM AND DYNAMICS OF MODULAR ADDITION]]
Q::
	is the presence of a winning ticket necessary or sufficient for SGD to reach a given test accuracy?
		A:: [[RANDOM TICKETS CAN WIN]] disagree completely

---

POST::

1. What did they actually establish?
	existence, empirically, on MNIST + CIFAR-10 (Lenet, Conv-2/4/6, VGG-19, ResNet-20): magnitude pruning after training + weights rewound to $\theta_0$ -> sparse subnetworks at 10–20% (often way less) that match or beat the dense net's test acc in at most the same iterations. and the init matters: random reinit of the same mask fails, and fails harder the sparser you go. that's it. everything about *why* is conjecture and they say so.

2. What do I think it means?
	the computation lives in a subgraph, and the subgraph's identity is not a property of the architecture alone; it's architecture + where in weight space you started (subgraph + initial weights).
	so "which parts carry the computation" can't be answered by looking at the trained network alone;
		it's a fact about a trajectory. that reframed the whole trench for me. compression stopped being an inference-time thing and became a probe.

3. What remains unproven / questionable?
	- the Conjecture is untested. "SGD seeks out and trains a subset of well-initialized weights" is asserted, not shown.
	- the go-getter result may be partly an artifact of magnitude pruning selecting for large deltas (their own caveat, and i think it's serious).
	- scale. no ImageNet. and the deeper CIFAR nets already need warmup / lower lr, that's not a small asterisk, it's the whole crack.
	- "$\theta_0$ specifically" is softer than it sounds given F.7 (robust to $3\sigma$ noise). so it's a region.
	- unstructured sparsity only; nothing here says anything about hardware-realizable structure.

4. What changed in my world model?
	i came in thinking pruning tells you what was redundant. i left thinking pruning tells you what was *lucky*. and the luck is geometric: it's about where you start, not what you are. this is where the geometry lens entered the trench for me, even though the paper doesn't own that framing.
	also: "we overparameterize to find, not to represent" got its first hard evidence here.
