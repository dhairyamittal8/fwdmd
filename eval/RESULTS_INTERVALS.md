# PUBHEALTH results with bootstrap intervals

Computed from the confusion matrices in `eval/results.json` (200-claim stratified sample, seed 42, claude-opus-5-5, prompts v1).
Percentile bootstrap over the 200 (gold, predicted) pairs, 5,000 resamples, seed 0. Macro-F1 is over the four gold classes;
an `invalid` prediction counts as an error.

| Condition | Accuracy (95% CI) | Macro-F1 (95% CI) |
|---|---|---|
| DIRECT (zero-shot) | 81.0% (75.5 to 86.5) | 67.7 (56.4 to 77.5) |
| PIPELINE | 78.5% (72.5 to 84.0) | 61.2 (52.0 to 71.8) |

How to read this:

- The published SciBERT (70.52) and Mistral-7B PEFT (72.0) macro-F1 figures lie inside the DIRECT interval. On this sample, DIRECT is
  comparable to them, not better. Those baselines were evaluated on the full test split, not on this sample.
- Only 7 of the 200 claims are gold `unproven`, so that class's F1, and therefore macro-F1, is noisy.
- DIRECT versus PIPELINE, paired on the same 200 claims (gold labels from the PUBHEALTH test split on Hugging Face, joined to `cache.jsonl`
  by claim id; the join reproduces the reported 81.0% / 78.5% accuracy and 67.7 / 61.2 macro-F1 exactly):

  | Difference (DIRECT minus PIPELINE) | Estimate | 95% CI (10,000 paired resamples) |
  |---|---:|---|
  | Accuracy | +2.5 points | -1.0 to +6.0 |
  | Macro-F1 | +6.4 points | -0.4 to +16.1 |

  McNemar exact test on accuracy: DIRECT alone is right on 9 claims, PIPELINE alone on 4, p = 0.27. The gap is not statistically
  distinguishable from zero on this sample; the claim "the pipeline hurts" is not supported, and neither is "it helps".
