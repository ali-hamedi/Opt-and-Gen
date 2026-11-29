---
tags: [ml/learning-theory]
---

# Model Complexity Measures

## Metrics

This is actually useful for your research notes.

|Lens|Question|Typical metrics|
|---|---|---|
|**Parameters / storage**|How much information is stored?|\#params, bits, compression ratio|
|**Representation**|How are features encoded?|neurons/features, sparsity, superposition, dimension|
|**Computation**|How much work to produce output?|FLOPs, operations, circuit size|
|**Inference**|How fast/expensive is deployment?|latency, memory bandwidth|
|**Optimization**|Why this solution?|loss landscape, implicit bias, SGD dynamics|
|**Generalization**|Why does it work on unseen data?|test error, margin, complexity measures|
|**Structure/circuits**|What algorithm did it learn?|subnetworks, circuits, modular structure|
|**Compression**|What is actually necessary?|pruning, distillation, MDL|

Source: [[COMPLEXITY OF NEURAL COMPUTATION IN SUPERPOSITION]]

---

## Used in

- [[COMPLEXITY OF NEURAL COMPUTATION IN SUPERPOSITION]]
