---
authors: Jonathan Frankle, Gintare Karolina Dziugaite, Daniel M. Roy, Michael Carbin
tags: [paper, lens/structure, lens/geometry]
---
# LINEAR MODE CONNECTIVITY AND THE LOTTERY TICKET HYPOTHESIS

---
PRE::
		1. Why am I reading this?
		2. What do I expect it to claim?
		3. Which trench/lens question does it attack?

PRE::

1 Why am I reading this?
[[LTH]] left me with "the ticket is fixed at init" + an open question: does that survive scale? also LTH never says "landscape" and i already decided it's secretly a geometry claim, so i want the paper that says it explicitly.

2 What do I expect it to claim?
to introduce a new notion called mode connectivity and it's linearity in some cases + that the LTH story extends/breaks at scale, and that the fix is about *when* you look, not *where*

3 Which trench/lens question does it attack?
bridge between `lens/structure` and `lens/geometry`. my first real entry into the loss-landscape lens; not fully on it yet, more of a bridge.

---

## 1. The ruler: instability

this is the actual contribution. everything else comes after having a ruler.

$E(W)$ = the (train or test) error of a network with weights $W$. for two weight vectors:

$$
E_\alpha(W_1,W_2) = E(\alpha W_1 + (1-\alpha)W_2), \qquad \alpha \in [0,1]
$$
$$
E_{sup}(W_1,W_2) = \sup_\alpha E_\alpha(W_1,W_2)
$$
$$
\bar{E}(W_1,W_2) = \text{mean}(E(W_1), E(W_2))
$$

![[img58.png]]

**error barrier height** on the linear path = $E_{sup} - \bar{E}$. used for instability analysis they call it **linear interpolation instability**. #terminology

~ *We consider a network N stable to SGD noise when the networks that result from instability analysis are linearly mode connected; that is, when the linear interpolation instability of N ≈ 0.*

thresholds they use:
	stable: instability $< 2\%$ (picked to match the barrier heights reported by Draxler et al. and Garipov et al.)
	matching: accuracy drop $< 0.2\%$ vs the full network
	30 evenly-spaced $\alpha$; 3 inits × 3 data orders = 9 samples per point

the control (why this means "instability to SGD noise" and not just "2 nets are different"): $W_1$ and $W_2$ come from the SAME starting checkpoint ($W_0$ or $W_k$), same architecture, same data, same loss. the ONLY thing that varies is the SGD noise: data order + augmentation.

Algorithm 1:
	$W_T^1 = A_{k\to T}(W_k, u_1)$, $u_1 \sim U$
	$W_T^2 = A_{k\to T}(W_k, u_2)$, $u_2 \sim U$
	return $f(W_T^1, W_T^2)$

D:: $E_{sup} - \bar{E} \approx 0$ is a **strict** geometric claim. not "same general low-loss region"; it means the *straight chord* between the 2 endpoints stays low the whole way. 2 nets can both have good acc and still be linearly disconnected. linear connectivity through low error is tight and rare -> that's why it works as a probe. #big-idea
	the paper says it too: ~ *the modes found by Draxler et al. and Garipov et al. are not connected by linear paths.* nonlinear mode connectivity is generic, linear is not. ~ *The only extant example of linear mode connectivity is by Nagarajan & Kolter (2019)*.
	C:: [[PERMUTATION INVARIANCE IN LMC]] Entezari builds directly on this ruler and then argues the barriers are permutation artifacts. read LMC first then that one; order matters.

appendix G (remember this): they try other comparison functions and they're all worse.
	$L_2$ distance: no clean relationship. ~ *there is no clear interpretation of L2 distance*, and it stays far from 0 even when the network is stable.
	classification differences (how many examples the 2 nets label differently): no relationship for the unpruned nets, BUT it does track instability for the IMP subnetworks (50% of max possible differences at $k$=0 -> 21% at $k$=1000 for ResNet-20).
	per-example loss vector distance: same behaviour as classification differences.
	D:: so linear interpolation isn't a cosmetic choice. 2 nets can be functionally similar and still barrier-separated, or far apart in $L_2$ and still linearly connected. the chord measures something the other rulers don't.

## 2. Basins (MY picture, not theirs)

careful here, for the "what did they show vs what did i think" test:
**the word "basin" is NOT in this paper. 0 times.** they say "linearly connected minimum" everywhere. basin is my vocabulary, imported and then reinforced by [[PERMUTATION INVARIANCE IN LMC]].

my picture:
- the loss landscape $L(W)$ is a fixed function of architecture + data + loss. training doesn't reshape it, it only moves weights *through* it. (i tested this against "training carves the landscape" and rejected it: $L(W)$ has the same value no matter how you got to $W$.)
- **basin** = a connected low-loss region. different basins = separated by a barrier.
- $E_{sup} - \bar{E} \approx 0$ between 2 endpoints = same basin, and a basin shaped so the straight chord between them stays on the floor.

D:: landscape is fixed -> basin-*selection* is the right word, not basin-*construction*. the basin was always there; which one we commit to gets decided during $0 \to k$. #big-idea

## 3. What they actually measured (unpruned nets)

~ *Except for LeNet (MNIST), none of the networks are stable at initialization. In fact, train and test error rise to the point of random guessing when linearly interpolating.*

when they become stable (test error):

| network | becomes stable | fraction of training |
|---|---|---|
| LeNet (MNIST) | at init | 0% |
| ResNet-20 (CIFAR-10) | iter 2000 | 3% |
| VGG-16 (CIFAR-10) | iter 1000 | 1.5% |
| ResNet-50 (ImageNet) | epoch 18 | 20% |
| Inception-v3 (ImageNet) | epoch 28 | 16% |

the confound they kill (remember they killed it): running instability from step $k$ changes 2 things at once, the starting state AND the number of remaining steps $T-k$. maybe instability drops just cause the copies have less time to diverge. so they redo it training both copies for the full $T$ steps with the LR schedule reset. ~ *Instability is indistinguishable in both cases.* good -> it's the state, not the clock.

D:: **basin selection is a phase, not a quantity.** it has a start, an end, and the boundary is measurable. that's what instability analysis gives you. #big-idea
their version, more careful than mine:
~ *Our full network results divide training into two phases: an unstable phase where the network finds linearly unconnected minima due to SGD noise and a stable phase where the linearly connected minimum is determined.*
they connect it to Gur-Ari et al. (Hessian eigenspectrum settling into a few large values + a bulk) and to why large-batch/high-lr training needs warmup (Goyal et al.).
	C:: warmup again. [[LTH]] needed warmup to find tickets in VGG-19/ResNet at high lr and couldn't explain why. here warmup is a known intervention on exactly the unstable phase. same crack seen from 2 directions.

appendix B (careful with "committed"): when the nets become stable they are still FAR from their final weights, lots of distance left. and even after stability the $L_2$ distance between the 2 copies is still 25% / 45% / 27% / 28% of the total distance the net travels over training (ResNet-20 / VGG-16 / ResNet-50 / Inception-v3).
	D:: so stable != converged, and stable != "both runs end at the same point". they end far apart AND linearly connected. the commitment is to a *region*, and the region is big.
	Q:: how big is a linearly connected region really? if 2 points 25–45% of the whole trajectory apart are chord-connected, "basin" might be too much of a mental image; less a valley, more a plain. `lens/geometry`

## 4. Instability applied to lottery tickets

IMP generalized (Algorithm 2): train $W_0 \to W_k$, then loop { train $m \odot W_k \to W_T$, prune lowest-magnitude globally, rewind survivors to $W_k$ }. $k=0$ = exactly [[LTH]].

~ *When we rewind to iteration k > 0, subnetworks are no longer randomly initialized, so the term winning ticket is no longer appropriate. Instead, we refer to such subnetworks simply as **matching**.* #terminology

**central result:**
~ *IMP subnetworks are only matching when they are stable to SGD noise.*

at $k=0$ (Table 2): LeNet matching. ResNet-20 low/warmup and VGG-16 low/warmup matching. standard ResNet-20, standard VGG-16, ResNet-50, Inception-v3 **not** matching, and ~ *they are no more accurate than subnetworks generated by randomly pruning or reinitializing the IMP subnetworks, suggesting that neither the structure nor the initialization uncovered by IMP provides a performance advantage.*

D:: that last part kills the strong reading of LTH. at scale, at $k$=0, the ticket has NOTHING in it; not the mask, not the values.

the low/warmup detail: Frankle & Carbin picked those hyperparameters only to make IMP work. turns out those are exactly the variants that are *stable at init*. they were tuning for stability without knowing it.

**rewinding fixes it.** IMP subnetworks unstable at $k$=0 become stable when rewound later: ResNet-20 at iter 500, VGG-16 at iter 1000, ResNet-50 at epoch 5, Inception-v3 at epoch 6. and matching shows up at closely coinciding rewind points.

~ *In all cases, the IMP subnetworks become stable sooner than the unpruned networks, substantially so for ResNet-50 (epoch 5 vs. 18) and Inception-v3 (epoch 6 vs. 28).*

D:: the **subnetwork stabilizes before the dense network**. i want to read it as "pruning helps you commit faster" BUT careful: the mask came from a full IMP run that saw the whole trajectory. the subnetwork isn't ahead of the dense net; it's built with info from the dense net's future. `lens/geometry`
	Q:: is early stability of the subnetwork a *property* of the sparse landscape, or an artifact of the mask being computed with hindsight? no clean way to separate these here.

also: random pruning and random reinit are unstable and non-matching at **all** rewind points (LeNet excepted). so stability isn't something any sparse net gets by training a bit; it tracks IMP specifically.

## 5. Sparsity ranges I / II / III

**[CORRECTION: my earlier notes were wrong here, and wrong in a way that generated a whole fake mechanism. writing it down so i don't re-derive the error.]**

my earlier notes had Range I/II/III as *rewinding-point* ranges (Range I = very early/$W_0$, Range II = early $W_k$, Range III = late $W_k$, "pruned too late"). **NOT what the paper says.** the ranges are **levels of sparsity**, measured at the best rewinding iteration (Figure 9 / §4.4):

- **Range I: trivial sparsity.** so overparameterized that even *randomly pruned* subnetworks are matching.
	ResNet-20: $>80.0\%$ weights remaining. VGG-16: $>16.8\%$.
- **Range II: the interesting band.** only IMP subnetworks are matching.
	ResNet-20: $80.0\%$–$13.4\%$. VGG-16: $16.8\%$–$1.2\%$.
	and in part of this band matching and stable arrive at ~the *same* rewinding iteration: ResNet-20 $51.2\%$–$13.4\%$, VGG-16 $6.9\%$–$1.5\%$.
- **Range III: too sparse.** even IMP is not matching at *any* rewinding iteration they tried.
	ResNet-20: $<13.4\%$. VGG-16: $<1.2\%$.
	~ *the error of IMP subnetworks still decreases when they become stable (although not to the point that they are matching), potentially suggesting a broader relationship between instability and accuracy.*

so **Range III IS the over-pruned / too-sparse thing.** my "correction" that it was pruned-too-late / landscape-mismatch reversed the truth: i corrected a right label into a wrong mechanism. the "teleport into a landscape tuned for $L_{dense}$" story was built on top of that misreading.

what survives the correction:
	- the **stability vs matchability split** is still real and still mine, and still the right way to read Range III: the subnetwork *is* stable there (basin selection still works) but the minimum it commits to has a higher floor. the quote above says exactly this in their words.
	- the **teleport framing** (pruning = a jump between $L_{dense}$ and $L_{sparse}$, 2 different functions over different-dimensional spaces, not a move inside one landscape) is still a frame i like and still NOT in the paper. keep it, keep it labelled mine.
	- **"pruning late hurts" does NOT survive as a claim about this paper.** Figure 7: networks matching at $k$=0 ~ *generally remain matching at later iterations (except for ResNet-20 low and VGG-16 low at the latest rewinding points).* that parenthetical is the ONLY late-rewind degradation in the whole paper, it's an aside, and only for the low-lr variants. so the intuition isn't dead but it has ~no support here.
		C:: [[Rewinding in Pruning]] (Renda, Frankle & Carbin 2020) is where late vs early actually gets tested properly: LR rewinding $\ge$ weight rewinding $\ge$ fine-tuning. that paper owns this question, not this one.

**the stability-vs-sparsity curve answers my old open question.** i had asked: *"can we prune more aggressively at later $W_k$, given the network is more committed?"* Figure 9 answers it directly:
~ *As sparsity increases, the iteration at which the IMP subnetworks become stable decreases, plateaus, and eventually increases. In contrast, the iteration at which randomly pruned subnetworks become stable only increases until the subnetworks are no longer stable at any rewinding iteration.*
	D:: so it's not monotone. sparser doesn't just need a later rewind: first earlier, then flat, then later. and Range III is where "later" stops buying anything. partial answer: yes up to a point, then no.
	Q:: what is this non-monotonicity?? the decreasing arm is weird to me and i have no story for it.

## 6. What this does to my LTH entry

original [[LTH]] entry: the winning ticket is (structure, $\theta_0$), fixed at init, SGD "detects, doesn't create".

corrections:
- "fixed at initialization" does not survive scale. IMP rewound to $W_0$ fails on ResNet-50/ImageNet.
- the unit of a winning ticket is **(structure, $W_k$)**, not (structure, $W_0$). #big-idea
- "SGD detects it, doesn't create it" needs revision: the first $k$ iterations do real work. what gets detected is detected *after* that phase, not before.
- at small scale LTH works "by accident": basin selection is trivial for LeNet, so $W_0$ and $W_k$ are in the same catchment and rewinding to either works. **LTH's init-time claim only held cause small networks hide basin selection.** scale is what exposes the dependence on $W_k$.

what survives:
- sparse subgraphs do carry the computation.
- overparameterization is still a search strategy: more candidate minima to select from.

their own practical upshot, less dramatic than mine:
~ *Recent proposals attempt to prune networks at initialization, but our results suggest that the best time to do so may be after some training.* ...*The existence of matching subnetworks early in training suggests that there is an unexploited opportunity to prune networks much earlier than current methods.*

## 7. Open question: what selects the basin?

LMC tells you *when* selection happens ($0 \to k$) and *that* it happens. it does NOT say *what* mechanistically decides which one gets chosen. 3 candidates i built and argued against each other; **none of these are in the paper**, this whole section is mine:

**H1: Feature lottery.**
	different SGD noise -> different order/composition of gradient signal -> the network commits early to whichever features/configurations dominate first -> different minimum.

> **my hypothesis:** LMC doesn't show that this is actually what happens; it would require looking at what features/representations are forming during this unstable period.

**H2: Symmetry breaking / symmetry selection.**
	the network has many parameter symmetries (e.g. neurons can be permuted without changing the function). early SGD/noise can break/select between these possible configurations -> different minimum/configuration gets selected -> after this selection, training becomes stable.

> **important correction:** $W_0$ itself is not necessarily a "high-symmetry state" because random initialization already gives different neurons different weights. the symmetry is in the network/function, not that all neurons literally start identical.

*C:: [[PERMUTATION INVARIANCE IN LMC]] makes this more concrete: if some of the apparent different minima/configurations are actually just permutation-related, then some of the "different solutions" may not be functionally different at all.*

**H3: Curvature settling / flat minima.**
different SGD noise -> different trajectories encounter different regions of the loss landscape -> curvature determines which regions SGD can settle into -> different minimum; **hypothesis: SGD preferentially selects the flattest reachable minimum from $W_0$.**

*tension with the data:* if there is one dominant flat minimum reachable from $W_0$, different noise variants should funnel into it -> low instability at $W_0$. but instability at $W_0$ is empirically high. this weakens the strong version of H3.

---

## Surprise list (session)

1. linear connectivity is a *strict* probe: the straight chord staying low is way stronger than "same general low-loss region". aka a "Basin"
2. the loss landscape is fixed; training moves weights through it, doesn't carve it. (rejects "training constructs the basin", and i was one step from believing the opposite.)
3. basin selection is a *phase*, not a quantity: start, end, and a boundary you can measure with instability.
4. pruning = a jump between landscapes, not a move inside one (the "teleport" framing). mine, not theirs, and it survived the Range correction.
5. the winning-ticket unit goes from (structure, $W_0$) to (structure, $W_k$); LTH's init-time claim only holds trivially at small scale.
6. flat minima (H3) is a real research line but LMC's own $W_0$-instability data partially weakens its strong form.
7. stable != converged: at the stability point the nets still have 25–45% of their total travel left, and the 2 copies end up that far apart while still chord-connected.

---

POST::

1. What did they actually establish?
	we over parametrize to reach a solution [[MEASURING INTRINSIC DIMENSION]] but the cost is at init we are unstable so we need to get pruned to sgd noise and settle toward a basin,
	they introduced the instability analysis and mode connectivity conventions
	and the at init died and we don't do $W_0$ anymore we believe in $W_k$ instead
	NOT established: any mechanism. they don't say what happens during $0 \to k$, and they don't use basin/flatness/symmetry language anywhere.

2. What do I think it means?
	"which parts carry the computation" gets a *time* answer. the lucky pair isn't (structure, $W_0$), it's (structure, $W_k$), with $W_k$ = the point where the network became stable to SGD noise. so the ticket's identity is not a fact about init, it's a fact about a short early window of the trajectory. and what decides it is noise -> the ticket isn't even a property of the network until the noise is resolved.
	that pushed my trench sideways:
	from "where is the computation"
	toward "when does it become determined",
	which is the dynamics axis, and it's the first time the geometry lens actually did work for me instead of just being there.

3. What remains unproven / questionable?
	- the mechanism of $0 \to k$. wide open. H1/H2/H3 are mine and undistinguished.
	- the basin vocabulary i'm using is not the paper's and might be smuggling in more structure than "linearly connected minimum"

4. What changed in my world model?
	"fixed at initialization" died. the interesting object now = the early window, not the init and not the trained net.
	also, the one that lasts: **instability analysis is a template.** take 2 runs that differ in exactly 1 controlled way, interpolate, measure the barrier. reusable instrument for "when does X become determined", and X doesn't have to be SGD noise.
	Q:: could i run instability analysis with the controlled variable being something other than data order? e.g. 2 runs differing only in 1 feature's presence early on. that would directly test H1, same apparatus. #probe
