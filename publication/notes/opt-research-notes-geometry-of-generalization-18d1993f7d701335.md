---
authors: |-
  Cory Stephenson, Suchismita Padhy , Abhinav Ganesh , Yue Hui,
  Hanlin Tang an, SueYeon Chung,
tags: [paper, lens/geometry, lens/representation, lens/emergence]
---
# ON THE GEOMETRY OF GENERALIZATION AND MEMORIZATION IN DEEP NEURAL NETWORK

---

PRE::
		1. Why am I reading this?
		2. What do I expect it to claim?
		3. Which trench/lens question does it attack?

PRE::

1 Why am I reading this?
	link between loss landscape geometry and generalization/memorization, a different lens to view these 2 phenomenons and their links

2 What do I expect it to claim?
	that the emergance of memorization and generalization have different effect on the geometry of loss landscape OR the representation space geometry


3 Which trench/lens question does it attack?
( `lens/geometry` or `lens/representation`) and `lens/emergence`

---

~ *Understanding how large neural networks avoid memorizing training data is key to explaining their high generalization performance*

To examine the structure of when and where memorization occurs in a deep network --> we use a recently developed replica-based mean field theoretic geometric analysis method:

1. Train a network on data where a fraction of labels are randomly shuffled. Train until it memorizes the shuffled ones.
2. At any layer and epoch, take the activations for 100 classes $\times$ 50 images.
3. Group images by class. Each class is a cloud of points.
4. Ask:
	can a linear classifier separate these clouds? That is **manifold capacity ($\alpha$)**:
		**High:** Clouds are well separated.
		**Low:** Tangled.
5. Theory (MFTMA) also tells you why: clouds are small (radius), low-dimensional, and point in different directions (center correlation).

6. Do this for four groupings of the same images:
    - **Unpermuted:** Trained with the correct label.
    - **Permuted:** Grouped by the random label they were trained on.
    - **Restored:** The same permuted images, grouped by their true label.
    - **Test:** Held-out images, true label.

> [!info] What It Tells You
>
> - **Permuted $\alpha$ rises** $\to$ The layer has memorized the random labels.
>
> - **Restored $\alpha$ falls** $\to$ The layer has destroyed true-class structure for those images.
>
> - Compare across layers and epochs to locate where and when memorization happens.
>


We find that all layers  <span style="color:#FA2A55">preferentially</span> learn from examples which share features, and link this behavior to generalization performance

~  Memorization predominately occurs in the deeper layers, due to decreasing object manifolds’ radius and dimension,whereas early layers are minimally affected:
	C:: [[Opt-research/notes/FEATURE LEARNING BEYOND LAZY-RICH|Feature Learning Beyond Lazy-Rich]] cause the memorizing is lazy only change weights at the end, aka read-outs and the whole radius and dimension is a not very valuable link to the manifold capacity/geometry


<p style="color:gold">This predicts that generalization can be restored by reverting the final few layer weights to earlier epochs before significant memorization occurred, which is confirmed by the experiment
</p>
	<p style="color:cyan;padding:20px;border:1.5px solid white;border-radius:5px;"> Additionally, by studying generalization under different model sizes, we reveal the connection between the double descent phenomenon and the underlying model geometry.</p>


`Finally, analytical analysis shows that networks avoid memorization early in training because close to initialization, the gradient contribution from permuted examples are small`:
	Early in training, the network barely learns from the shuffled-label examples, because their gradient is tiny. The correctly labeled examples dominate the update


Deep neural networks have many more learnable parameters than training examples, and could simply memorize the data instead of converging to a generalizable solution
	 Moreover standard regularization methods are insufficient C:: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]]

> Yet, even though memorizing solutions exist, they are rarely learned in practice by neural network

Recent work have shown that a combination of architecture and stochastic gradient descent implicitly bias the training dynamics towards generalizable solution
	D:: the whole idea the SGD is an implicit regularizer C:: [[UNDERSTANDING DL REQUIRES RETHINKING GENERALIZATION]] and [[Opt-research/notes/LMC|LMC]] #big-idea

most of the literature --> study linear networks or two-layer non-linear network --> for deep neural networks open questions remain on the structure


We find that deep neural networks ignore randomly labeled data in the early layers and epochs, instead learning generalizing feature

- Memorization occurs abruptly with depth in the final layers, caused by decreasing manifold radius and dimension
	C:: [[FEATURE LEARNING BEYOND LAZY-RICH]] H:: over-rich regimes increase radius in low dimension (ball,sphere turn to a long line,rectangle) maybe the increase in the radius is the difference between over-rich and memorization regimes???
"this structure does not arise due to gradients vanishing with depth"

 <P style="color:#FA2A55"> analytical analysis show that near initialization, the gradients from noise examples contribute minimally to the total gradient, and that networks are able to ignore noise due to the existence of ’shared features’ consisting of linear features shared by objects of the same class</p>

<p style="color:cyan"> Of practical consequence, generalization can then be regained by rolling back the parameters of the final layers of the network to an earlier epoch before the structural signatures of memorization occur</p>

Moreover, the ’double descent’ phenomenon [[Double Descent]]


double descent --> linked to the non-monotonic dimensionality expansion
of the object manifolds
	as measured by the geometric probe:
		The manifold dimensionality also undergoes double descent, whereas other geometric measures, such as radius and center correlation are monotonic with model size
		[[TMS]]

`Our work builds on this line of research by using a direct, rather than comparative, theory-based measure of the representation geometry`
	they tackle representation space geometry not loss landscape's geometry `lens/representation`

## Experiment setup

They enforce a memorization regime to the model by:
	adopt the view of memorization as "the behavior exhibited by DNNs trained on noise."
	we induce memorization by randomly permuting the labels for a fraction $\epsilon$ of the dataset
		$1-\epsilon$ of the data : real label, $\epsilon$ of the data : randomly "permutated" labels (some correct labels might fall back in)
		example : $\epsilon=0.05$ OR $5\%$
	We train our models for either 1, 000 epochs, or until they achieve > 99% accuracy on the training set
	We do not use weight decay or any other regularization


"we apply the recently developed replica-based mean-field theoretic manifold analysis technique (MFTMA hereafter) "


DATASETS used: CIFAR-100 and Tiny ImageNet (a reduced ImageNet dataset).
MODELS: AlexNet, VGG-16, and ResNet-18 on CIFAR-100, each slightly modified for that dataset; ResNet-18 on Tiny ImageNet.
	Main-text results: VGG-16 on CIFAR-100. The other model/dataset results are similar and are in the Appendix.
	Tiny ImageNet did not fully memorize with the CIFAR-100-style training, so the paper reports partial memorization after 1,000 epochs.

- Unpermuted examples:
		The set of labeled examples from the training set which did not have their labels permuted.
		That is, the networks were trained on these examples using the correct label.
		In the case of $\epsilon$ = 100% permuted data, this set is empty
		as we do not count examples with labels randomly assigned to the correct class.
- Permuted examples:
		The set of labeled examples from the training set which had their labels randomly permuted
		The networks were trained to classify these examples according to their random labels
- Restored examples:
	These examples are the same as the permuted examples, except when carrying out analysis we restored the correct, unpermuted label

![[img60.png]]

Test examples: The set of labeled examples from a holdout set not seen during training. All analyses on test examples are done using the correct label

all below are older/another ver of [[Opt-research/notes/FEATURE LEARNING BEYOND LAZY-RICH|Feature Learning Beyond Lazy-Rich]]
#### What is measured
~ take one layer, one epoch. Group activations by class. Each class = a point cloud = a manifold.
~ $P=100$ classes, $M=50$ examples each, 10 seeds. Post-nonlinearity activations.

[[Manifold Capacity#Definition]]

C:: empirical version = bisection on $N$ until ~50% of dichotomies are separable. This is Chou's $\alpha_{\rm sim}$ in another form (they use random projections to $n$ dims, same idea).
![[img61.png]]

#### Why the geometry decomposition exists
~ replica mean-field collapses the $P$-body problem into one manifold seeing Gaussian probes $(t, t_0)$.
~ each probe picks an **anchor point** $\tilde s(t,t_0)$: the support-vector-like point of the manifold for that random hyperplane.

$$
\alpha_{\rm MFT}^{-1}=\Big\langle \frac{[t_0+t\cdot\tilde s]_+^2}{1+\lVert\tilde s\rVert^2}\Big\rangle,\quad
R_M^2=\langle\lVert\tilde s\rVert^2\rangle,\quad
D_M=\langle (t\cdot\hat s)^2\rangle
$$

$$
\boxed{\alpha_{\rm MFT}\approx\alpha_{\rm Ball}(R_M,D_M)}
$$

D:: real manifold → effective $D$-ball of radius $R$. That is the sense in which $R_M, D_M$ "explain" $\alpha_M$.
D:: correlated centers: project data into the null space of the centers (Cohen 2019), then the random-orientation theory applies. $\rho_{\rm center}$ is reported separately.

| Measure | Meaning | $\alpha_M\uparrow$ when |
|---|---|---|
| $D_M$ | dim. of anchor (support) regions | $D_M\downarrow$ |
| $R_M$ | manifold size as seen by the boundary | $R_M\downarrow$ |
| $\rho_{\rm center}$ | mean $\lvert\text{pairwise corr}\rvert$ of class centers | $\rho\downarrow$ |

D:: vs Chou: they track 5 (adds axis alignment $\rho^a_M$ and center-axis $\psi_M$). Stephenson only uses the center correlation. No axis measure here.

---

#### The actual contribution: the 4 groupings
Same images, different labels. This is what turns a generic probe into a **memorization probe**.

| Set | Images | Label used for analysis |
|---|---|---|
| Unpermuted | train, label intact | true (= training) |
| Permuted | train, label shuffled | the random label it was trained on |
| Restored | same images as permuted | **true** label |
| Test | held-out | true |

~ permuted $\alpha$ ↑ ⇒ layer memorized the noise
~ restored $\alpha$ ↓ ⇒ layer destroyed true-class structure for those images
~ floor: $\alpha=2/M=0.04$ (Cover). Permuted sits here before memorization.
~ permuted set includes examples whose random label happened to equal the true one (App. A.3), so the inputs carry no label info on average and must be memorized.

$$
\boxed{\text{same ruler as Chou; here it is an instrument for locating memorization, there it is the object of study}}
$$

## Results
![[img62.png]]
D::
	memorizing mess up the not-very-good restored clustering (cause we not doing ungrokking the network did not generalize (UNTANGLE) the restored cluster) and most importantly untangle the permuted ones which it shouldn't

D:: **Fig 2: accuracy curves + UMAP (VGG16, CIFAR-100, ε=50%)**

**A left (train vs test):** test peaks early, then falls as train → 100%. Train accuracy covers *all* training examples, permuted included, so the rise to 1.0 is memorization.

**A right (the informative one):** same training set, split three ways.
~ unpermuted (blue) → ~1 first
~ permuted (orange) → flat, then an abrupt sigmoid jump *after* unpermuted is done
~ restored (green) → rises, peaks, then collapses to ~0 exactly as permuted rises
~ green's peak ≈ test's peak in every row (~0.35 VGG/ResNet, ~0.2 AlexNet). Restored images behave like held-out data until the net memorizes their random label.

**B (UMAP of final-layer features):**
~ epoch 0: everything mixed
~ best epoch: unpermuted / restored / test cluster by true class, permuted is a blob (no noise fit yet)
~ last epoch: unpermuted AND permuted are tight clusters (permuted by its random label), restored is a blob, test is looser than at best epoch


C:: the only support for "too tight can hurt" is [[Opt-research/notes/FEATURE LEARNING BEYOND LAZY-RICH|Feature Learning Beyond Lazy-Rich]]: ultra-rich → over-specialized → worse CIFAR-100 transfer. That's cross-task transfer, not in-task generalization. Different claim, don't merge them.

### TAKEAWAYS:

<span style="color:cyan">Generalizing features are learned in early layers and epochs</span>
<span style="color:cyan">Memorization occurs abruptly in later layers and epochs</span>

![[img63.png]]
 MGMs computed on VGG-16 trained on CIFAR-100.

D::
	the capacity of permuted rises at last epoch and radius and dimensionality drop; correlated / same thing;
	Q:: (IDK why?) and the center-correlation decreases for the rest to match the permuted in the last epoch
D:: at early layers are mostly unchanged during best and last epoch
	but at last epoch and at the last layers the radius and dimensionality of the permuted and unpermuted drop significantly (parameters change a lot but only at last layers [[Opt-research/notes/FEATURE LEARNING BEYOND LAZY-RICH|Feature Learning Beyond Lazy-Rich]]) to be able to memorize while the restored and test get a bit bigger (radius and dimensionality wise)
	- the capacity of permuted and unpermuted features(examples * model weights = feature representation) in last layers increase(their size&dim decrease so capacity increase)


<span style="color:#FA2A55">Undoing memorization by rewinding individual layers</span>
If memorization occurs mostly in later layers:
	the effects of memorization should be undone by selectively modifying only the weights of the final layers.

Using the final model trained for 1,000 epochs, we selectively rewind the parameters of a single layer to their values at an earlier epoch (the rewind epoch E) only examine E = 0

we rewind to various E throughout training to probe the dynamics

<p style="color:yellow">simply rewinding the parameters of the final convolutional layer (yellow curve) to an earlier epoch reverses the memorization effect, yielding a model that is >90% as accurate as the best early-stopped model.</p>
 <span style="color:#FA2A55">Note that the final three linear layers are not being rewound</span>

![[img64.png]]
D:: **Fig 4A-B — Layer Rewinding:**
- **Early layers (purple):** Even rewinding to very early epochs keeps training accuracy relatively high; as rewind epoch increases, train accuracy gradually improves. Early-layer weights remain somewhat compatible with the final network even at early checkpoints.
- **Late layers (yellow):** Rewinding to very early epochs destroys train accuracy, but it recovers rapidly as rewind epoch increases.
- **The interesting part:** Late-layer test accuracy initially increases, reaches a peak, then **decreases as we rewind to later epochs** → their later weights increasingly support memorization, hurting generalization.
- **D::** Early layers mostly preserve generalizable features, while late layers first learn useful computation and later adapt to memorizing noise. Rewinding just one late layer can undo much of that damage, even though the rest of the network stays fully trained.
<p style="border:2px solid cyan;border-radius:8px;padding:10px 25px">Furthermore, note
that early layers (blue curves) monotonically approach their final performance, whereas later layers(green-yellow) initially learn weights that generalize before reaching the memorizing state</p>
early representations stabilize first,which is consistent with our MFTMA analysis of representations
However, the behavior of the network weights exhibit the opposite trend; early layer weights (blue curves) take longer to stabilize compared to deeper layer weights (green-yellow curves)

<span style="color:red">Double descent phenomenon in manifold dimensions: </span>

To check the representational correlates underlying this phenomenon, we varied the parameter count of a ResNet-18 network by scaling the layer width by a common factor, and trained on Cifar100 with 10% label noise

![[img65.png]]


D::
	Our geometric analysis on test data shows that the object manifolds’ dimensionality at the final epoch also first decreases, then increases, and decreases again with larger model size, whereas other geometric properties have monotonic relationships similar to the best epoch
D::
	relation between double descent and model representation geometry; acc $\uparrow$ then radius $\downarrow$ and dimensionality $\downarrow$ and vice versa

Manifolds dimensions are linked to the dimensions embedded to the linear classifying hyperplanes

<span style="color:teal">and higher object manifold dimension renders unfavorable geometry for linear classification, explaining the lower test accuracy</span>

Larger models with higher feature dimensions
allow a higher upper bound for object manifolds’ dimension.
However, large feature dimensions also allow more room for object manifolds
	Q:: C:: [[Opt-research/notes/MEASURING INTRINSIC DIMENSION|Measuring Intrinsic Dimension]] bigger model the representation dimensionality decreases automatically making it favorable for better test results

These two factors compete for object manifolds’ dimensionality:
	 **Expansion Capacity ($\uparrow$ dimension):** Larger feature spaces raise the geometric ceiling, allowing manifolds more degrees of freedom to expand into higher dimensions
     **Reduced Packing Pressure ($\downarrow$ dimension):** Abundant ambient space means manifolds can easily separate without needing to be compressed or flattened against the decision boundary.


<span style="color:pink;font-size:18px">Gradient descent dynamics initially ignores permuted examples</span>

~ A tempting explanation for the lack of memorization and slower training dynamics observed in the early layers is <span style="color:cyan">vanishing gradients</span> in early compared to later layer
![[img80.png]]

A) the gradients do not vanish in the early layers, and are not small until well after memorization\
B,C) Additionally, the unpermuted and permuted examples contribute similarly to the total gradient during the last phase of training as shown in

While the gradient magnitudes cannot explain our observations, a more careful analysis of the gradient descent dynamics reveals their origin;
	near initialization, the gradient from the permuted examples are minimal, with learning dominated by gradients from the unpermuted example

Label-dependent means the gradient term explicitly depends on the ground-truth training labels. Label-independent means the term depends on the model's predictions but not directly on the ground-truth labels.

> [!info] Claim 1 — Cross-Entropy Gradient Decomposition
> Cross-entropy can be separated into two components:
>
> $$
> L=\underbrace{-\left\langle\sum_c P_L(c|x)N_c(x)\right\rangle_D}_{L_{\mathrm{dep}}}
> +\underbrace{\langle\log Z(x)\rangle_D}_{L_{\mathrm{ind}}}
> $$
>
> - **Label-dependent:** Depends on the true training labels $P_L$.
> - **Label-independent:** Depends on model logits through $Z=\sum_c e^{N_c(x)}$, not the labels.
>
> $$
> \boxed{\nabla_\theta L=\nabla_\theta L_{\mathrm{dep}}+\nabla_\theta L_{\mathrm{ind}}}
> $$

> [!warning] Claim 2 — Shared Features & Gradient Coherence
> For a final-layer weight $w_{\alpha\beta}^L$:
>
> $$
> \frac{\partial L_{\mathrm{dep}}}{\partial w_{\alpha\beta}^L}
> =-\left\langle P_L(\alpha|x_i)(\phi_\beta(x_i)-\bar\phi_\beta)\right\rangle_D
> $$
>
> - **Correct labels:** Shared class features → centered activations correlate with labels → gradients reinforce.
> - **Random labels:** No systematic feature-label correlation → contributions tend to cancel.
> - The label-independent term uses $P_M$ instead of $P_L$, with a positive sign.
>
> $$
> \boxed{\text{Shared features produce coherent gradients; random labels do not.}}
> $$

> [!note] Claim 3 — Why Generalization Comes First
> Near initialization:
>
> - **Label-dependent gradient (permuted):** Approximately vanishes for large randomly labeled datasets because feature-label correlations cancel.
> - **Label-dependent gradient (unpermuted):** Can remain significant because true classes share features.
> - **Label-independent gradient (both):** Small because initial softmax predictions are approximately uniform.
>
> **N::** This is a near-initialization, large-dataset argument under the paper's assumptions, not a guarantee throughout training.
>
> $$
> \boxed{\text{Early learning is dominated by shared features, not random-label memorization.}}
> $$

We provide quantitative evidence, based on representational geometry, of when and where memorization occurs throughout deep neural networks, and the drivers for such structur

---

POST::

1. What did they actually establish?
	- that the geometry of memorization is identifiable
	- they did an experiment with permutated data(random labels,....)
	- they say memorization happen in last layers
	- memorization at the last stages
	- cause at first the signal is weak from permutated examples
	- the geometry change
	- the same geometry notation as [[FEATURE LEARNING BEYOND LAZY-RICH]] + A LINK TO [[Double Descent]]
2. What changed in my thinking?
	a spark on the relation between over-rich and memorization regimes
3. What deserves revisiting?
	the rewinding to restore accuracy and the idea that memorization happen in last layers and last in training and why it does

---
