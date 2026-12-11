# Direction checker (quick mode)

Quick mode matches forwards to the evidence pack by shared words, so on its own it cannot tell "papaya leaf cures dengue" from "papaya leaf does not cure dengue". This small model reads the forward and estimates whether it pushes a myth or gives correct advice. When quick mode finds a match but the model says the forward reads like correct advice, FwdMD keeps the claims but replies with the myth and the fact instead of saying "this message is false".

Trained in base R by `eval/polarity/train_polarity.R`: character 2- to 4-grams hashed into 4096 buckets, L2 logistic regression. 168 myth statements (`train_myth.json` and the 60-forward multilingual set) and 169 correct-advice statements (`train_advice.json`), all AI-written and not native-reviewed.

Penalty 0.03 and gate 0.391 were picked by 5-fold cross-validation grouped by evidence entry. Out-of-fold AUC 0.851; at the gate, 90.5% of out-of-fold myths keep the direct reply and 61.5% of out-of-fold correct advice gets the softer one.

## On sets the model never saw

| Set | n | Kind | Reads as a myth (p >= gate) |
|---|---:|---|---:|
| heldout (myths) | 30 | myth | 96.7% |
| heldout2 (myths) | 30 | myth | 86.7% |
| expansion (myths) | 57 | myth | 77.2% |
| expansion_near (correct advice) | 19 | correct advice | 31.6% |
| stress true + near (correct advice) | 20 | correct advice | 60.0% |

For myths, higher is better (catches kept). For correct advice, lower is better (wrong flags avoided). The end-to-end effect, with matching and certified abstention, is in `RESULTS_WORDING.md`.
