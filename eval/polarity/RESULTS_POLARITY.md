# Direction checker (quick mode)

Quick mode matches forwards to the evidence pack by shared words, so on its own it cannot tell "papaya leaf cures dengue" from "papaya leaf does not cure dengue". This small model reads the forward and estimates whether it pushes a myth or gives correct advice. When quick mode finds a match but the model says the forward reads like correct advice, FwdMD keeps the claims but replies with the myth and the fact instead of saying "this message is false".

Trained in base R by `eval/polarity/train_polarity.R`: character 2- to 4-grams hashed into 4096 buckets, L2 logistic regression. 171 myth statements (`train_myth.json` and the 60-forward multilingual set) and 172 correct-advice statements (`train_advice.json`), all AI-written and not native-reviewed.

Penalty 0.03 and gate 0.356 were picked by 5-fold cross-validation grouped by evidence entry. Out-of-fold AUC 0.842; at the gate, 90.1% of out-of-fold myths keep the direct reply and 58.7% of out-of-fold correct advice gets the softer one.

## On sets the model never saw

| Set | n | Kind | Reads as a myth (p >= gate) |
|---|---:|---|---:|
| heldout (myths) | 30 | myth | 96.7% |
| heldout2 (myths) | 30 | myth | 93.3% |
| expansion (myths) | 57 | myth | 78.9% |
| expansion_near (correct advice) | 19 | correct advice | 31.6% |
| stress true + near (correct advice) | 20 | correct advice | 65.0% |

For myths, higher is better (catches kept). For correct advice, lower is better (wrong flags avoided). The end-to-end effect, with matching and certified abstention, is in `RESULTS_WORDING.md`.
