---
from: "[[Riemann hypothesis]]"
tags: [math/group-theory]
---

# Group theory: numbers as actions

$e^{i\pi}$ --> group theory
	↳ came from [[Riemann hypothesis]] ($n^{s}$ with complex $s$)

> [!abstract] the flow
> **symmetry** → **group** → numbers as **actions** (slides $+$ / stretch-rotations $\times$) → **exponent** = the bridge between the two groups (a *homomorphism*) → $e^{i\pi} = -1$ falls out for free

![[ǀEDǀ-Group-theory-numbers-as-actions.excalidraw]]

---

## 1. symmetry

group theory is all about studying the nature of ==symmetry==
what do we mean by "symmetry"? --> 1 way to think about it: **what we can do to a thing and it stays the same** (indistinguishable)
all the symmetries together --> a <u>group of symmetries</u>

a square --> 1 do-nothing, 3 rotations, 4 flips = <span style="color:#FF7F50">dihedral group of order 8</span> ($D_4$) --> **finite**
	--> we also have **infinite** ones --> circle + rotation (any angle works)

the interesting thing is how symmetries **interact** with each other =>
	rotate $90^\circ$ left + flip horizontally = flip on the top-left/bottom-right diagonal
		(flip over the horizontal axis, rotation first: $(x,y) \xrightarrow{R_{90}} (-y,x) \xrightarrow{\text{flip}} (-y,-x)$ = mirror in $y=-x$)
	circle: $270^\circ$ + $120^\circ$ rotation = $390^\circ$ = $30^\circ$ rotation (angles add mod $360^\circ$)

![[Pasted image 20261122143605.png]]

> [!info] what makes a bunch of actions a **group**
> 1. **closed**: do one, then another → still an action in the bunch
> 2. **do-nothing** is in there (identity $e$)
> 3. every action can be **undone** (inverse)
> 4. (associative: $(a\circ b)\circ c = a\circ(b\circ c)$ → comes free with "do one after another")
>
> order matters in general: $D_4$ is ==non-commutative== (rotate→flip $\neq$ flip→rotate); slides and rotations of a circle are commutative

## 2. numbers as actions

looking at numbers; 2 ways:
1. **additive** actions
2. **multiplicative** actions

we don't usually look at numbers like actions; we look at them as counting shit

### 2.1 the additive group

imagine: the collection of sliding a line left/right = a group

the number $-2$ $\equiv$ (= associated with) the action "slide 2 units to the left" --> "GROUP" of sliding actions = <span style="color:#FF7F50">additive group of real numbers</span> $(\mathbb{R}, +)$

$+3$ then $+2$ = $+5$ · do-nothing = $0$ · undo $+3$ = $-3$

extend it: slide on the complex plane; $i$ --> on the vertical line
	$3+2i$: move $0 \to 3+2i$; 3 right, 2 up

"additive" group of complex numbers $(\mathbb{C}, +)$

> [!tip] addition = **successively applying slides**

### 2.2 the multiplicative group

numbers act in ANOTHER GROUP at the same time

stretching or squishing the number line ---> this group of actions -->
	$\times 3$: stretching by a factor of 3; move $1 \to 3$
	$\times \tfrac12$: squishing by a factor of half; move $1 \to \tfrac12$ or $2 \to 1$

stretch by 3 ($\times 3$) + stretch by 2 ($\times 2$) = stretch by 6 ($3 \cdot 2 = 6$) · do-nothing = $\times 1$ · undo $\times 3$ = $\times\tfrac13$
	($\times 0$ squishes everything to a point → can't undo → kicked out; that's why $\setminus\{0\}$ below)

when we move to the complex plane, we don't just have stretch or squish; WE HAVE ROTATIONNNNNN
	<span style="color:#FF7F50">multiplicative group</span> $(\mathbb{C}\setminus\{0\}, \times)$ = stretch + rotate

multiply by $i$ = $90^\circ$ rotation (counterclockwise; move $1 \to i$)

($\times i$) + ($\times i$) = $180^\circ$ rotation; move $1 \to -1$, $2 \to -2$, ... = because ==$i^2=-1$==

~~$2+i$ acts as a $30^\circ$ rotation~~ (WHY THE FUCK DOES IT DO SOOOOOOO?)

> [!success]- answer: not $30^\circ$ → $\arctan\tfrac12 \approx 26.57^\circ$, **plus** a stretch by $\sqrt5$
> the action is **pinned by where it sends $1$** → $1 \cdot (2+i) = 2+i$, the point at angle $26.57^\circ$, distance $|2+i|=\sqrt5 \approx 2.24$
>
> multiplication is linear: $(2+i)\,z = 2z + iz$ = 2 copies of $z$ + $z$ turned $90^\circ$ → the same picture for EVERY arrow $z$, just scaled/rotated → every arrow gets the **same turn + same stretch**
> $$\boxed{\,2+i \;=\; \sqrt5\, e^{\,i\cdot 26.57^\circ}\,}$$
> in general: $\times a$ = stretch by $|a|$ + rotate by $\arg a$ → angles **add**, stretches **multiply**
> $$\arg(ab)=\arg a+\arg b \qquad |ab|=|a|\,|b|$$

---

## 3. exponents: the bridge between the 2 groups

$$2^3 = 2\times2\times2 \qquad 2^5 = 2\times2\times2\times2\times2$$
$$2^{3+5} = 2^3 \times 2^5 \;\;\Longrightarrow\;\; \boxed{2^{x+y} = 2^x \times 2^y}$$

but wtf is $2^{1/2}$ or $2^{-1}$ orrrrr $2^{i}$ ??
	"multiply 2 by itself $i$ times" = meaningless → **drop the repeated-multiplication picture, keep only the rule** $2^{x+y} = 2^x\, 2^y$ and let it decide:
	$2^{1/2}\times 2^{1/2} = 2^{1} \;\Rightarrow\; 2^{1/2}=\sqrt2$
	$2^{-1}\times 2^{1} = 2^{0} = 1 \;\Rightarrow\; 2^{-1}=\tfrac12$

$2^{x+y} = 2^x \times 2^y$ ==> group theory lang: ==adding the INPUTS = multiplying the OUTPUTS==

inputs: **slidings**; outputs: **stretchings** (+ rotations)
cooomin in group theory: **functions take an action and spit out another type of action**

### 3.1 preserving group structure = homomorphism

> [!note] the slide (3B1B): "**Homo**-**morph**-ism" = **same** + **shape**
> $$f(X \circ Y) = f(X) \circ f(Y)$$
> a map between two groups that **doesn't care whether you combine first or map first**: combine $X,Y$ in group 1 then send it over = send each over then combine in group 2
> picture: π in a 2D box → π in a 3D box: different world, **same shape of relationships**

for exponents: group 1 = slides $(\mathbb{C},+)$, group 2 = stretch-rotations $(\mathbb{C}\setminus\{0\},\times)$, $\circ$ is $+$ on the left and $\times$ on the right
$$\underbrace{2^{\,x+y}}_{\text{combine slides, then map}} \;=\; \underbrace{2^{x}\cdot 2^{y}}_{\text{map, then combine stretches}}$$
	→ $2^x$ is not "repeated multiplication", it's ==the homomorphism that turns slide $x$ into stretch $2^x$==
	→ and a homomorphism always sends do-nothing to do-nothing: $2^0 = 1$ (slide by $0$ ↦ $\times 1$) → that's WHY $a^0=1$, not a convention

### 3.2 what each slide turns into

exponents take sliding to stretching:
- **real** slides (left/right) → pure **stretch/squish** ($2^{3}$: stretch ×8 · $2^{-1}$: squish ×½)
- **imaginary** slides (up/down the vertical line) → pure **rotation**; up ($+i$): counterclockwise · down ($-i$): clockwise
	why rotation? slide up by $t$: $\frac{d}{dt}e^{it} = i\,e^{it}$ → velocity = position turned $90^\circ$ → always ⟂ to the radius → never gets closer or further → walks the **unit circle** at speed 1 (more: [[Euler's formula]])
- general slide $x+iy$ → stretch from $x$ **times** rotation from $y$ (homomorphism again: $2^{x+iy}=2^x\cdot 2^{iy}$)

how far does $2^{i}$ rotate? $2 = e^{\ln 2}$ → $2^{i} = e^{i\ln 2}$ → covers ==$\ln 2 \approx 0.69$ radians== on the unit circle

| base | slide $i$ (1 unit up) rotates by | slide $\pi i$ rotates by |
|---|---|---|
| $2^{x}$ | $\ln 2 \approx 0.69$ rad | $\pi\ln2 \approx 2.18$ rad |
| $5^{x}$ | $\ln 5 \approx$ ==$1.61$== rad (~~1.69~~) | $\pi\ln5 \approx 5.06$ rad |
| $e^{x}$ | ==exactly $1.0$== rad | ==exactly $\pi$== = half circle |

$e$ is THE base where 1 unit of vertical slide = 1 unit of arc → $2i$ covers $2.0$, $\theta i$ covers $\theta$: $e^{i\theta} = \cos\theta + i\sin\theta$
	(any other base $a$ just rescales the input by $\ln a$: $a^{x} = e^{x\ln a}$)

### 3.3 so $e^{i\pi}$

$e^{\pi i}$ → slide up by $\pi$ ↦ rotate by $\pi$ = **half circle** ==> $1$ goes to $-1$ ==> $\times(-1)$

$$\boxed{\,e^{i\pi} = -1\,} \qquad\Longleftrightarrow\qquad e^{i\pi}+1=0$$

> [!warning] ~~$e^{\pi i} = 1$~~ → it's $-1$; a FULL turn is $e^{2\pi i} = 1$

> [!quote] the whole note in 1 line
> numbers live in 2 groups at once (**slides** and **stretch-rotations**); the exponential is the homomorphism between them; it turns up-slides into rotations, and with base $e$ the rotation angle = the slide length → slide up $\pi$ = half turn = $\times(-1)$

---

> [!question]- check yourself
> **$3^{i}$ rotates by?** → $\ln 3 \approx 1.10$ rad
> **$e^{2+i\pi/2}$ does what to $1$?** → stretch $e^2 \approx 7.39$, rotate $90^\circ$ → lands at $7.39\,i$
> **why can't $\times 0$ be in the multiplicative group?** → no undo (no inverse)
> **$\log$ in group lang?** → the homomorphism going back: stretches → slides, $\log(ab)=\log a+\log b$ (see [[Logarithm]])
