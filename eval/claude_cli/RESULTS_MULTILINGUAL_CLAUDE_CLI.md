# Multilingual forward evaluation (60 forwards)

Model: `Claude 'sonnet' via Claude Code `claude -p` (subscription; NOT the Messages API model the app calls)` · 60 forwards written to match claims in `data/evidence.json` (Hindi, Bengali, Hinglish), replayed through the `/api/check` logic · bootstrap seed 42, 10,000 resamples · generated 2026-12-10 07:13 UTC

## Accuracy per language

| Language | n | Accuracy % [95% CI] | Target entry cited % [95% CI] | Grounding drop % [95% CI] | Rated claims demoted to UNVERIFIED % [95% CI] |
|---|---:|---:|---:|---:|---:|
| **All** | 60 | **100.0 [100.0, 100.0]** | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.0 [0.0, 0.0] |
| Hindi | 20 | **100.0 [100.0, 100.0]** | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.0 [0.0, 0.0] |
| Bengali | 20 | **100.0 [100.0, 100.0]** | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.0 [0.0, 0.0] |
| Hinglish | 20 | **100.0 [100.0, 100.0]** | 100.0 [100.0, 100.0] | 0.0 [0.0, 0.0] | 0.0 [0.0, 0.0] |

Accuracy: the verdict on the claim that cites the forward's target entry (else the first claim) equals that entry's verdict. Grounding drop: cited ids not in the evidence pack, over all cited ids (0 of 107 across the run). Demoted: claims the model rated TRUE, FALSE or MISLEADING that `groundClaims` turned into UNVERIFIED because no valid id was left. Intervals are percentile bootstrap over forwards; – means the denominator was zero.

Gold label counts: FALSE 45, MISLEADING 15.

## Confusion matrix: All

Rows are gold verdicts, columns are predictions.

| gold \ pred | TRUE | FALSE | MISLEADING | UNVERIFIED | ERROR |
|---|---:|---:|---:|---:|---:|
| TRUE | 0 | 0 | 0 | 0 | 0 |
| FALSE | 0 | 45 | 0 | 0 | 0 |
| MISLEADING | 0 | 0 | 15 | 0 | 0 |
| UNVERIFIED | 0 | 0 | 0 | 0 | 0 |

## Confusion matrix: Hindi

Rows are gold verdicts, columns are predictions.

| gold \ pred | TRUE | FALSE | MISLEADING | UNVERIFIED | ERROR |
|---|---:|---:|---:|---:|---:|
| TRUE | 0 | 0 | 0 | 0 | 0 |
| FALSE | 0 | 15 | 0 | 0 | 0 |
| MISLEADING | 0 | 0 | 5 | 0 | 0 |
| UNVERIFIED | 0 | 0 | 0 | 0 | 0 |

## Confusion matrix: Bengali

Rows are gold verdicts, columns are predictions.

| gold \ pred | TRUE | FALSE | MISLEADING | UNVERIFIED | ERROR |
|---|---:|---:|---:|---:|---:|
| TRUE | 0 | 0 | 0 | 0 | 0 |
| FALSE | 0 | 15 | 0 | 0 | 0 |
| MISLEADING | 0 | 0 | 5 | 0 | 0 |
| UNVERIFIED | 0 | 0 | 0 | 0 | 0 |

## Confusion matrix: Hinglish

Rows are gold verdicts, columns are predictions.

| gold \ pred | TRUE | FALSE | MISLEADING | UNVERIFIED | ERROR |
|---|---:|---:|---:|---:|---:|
| TRUE | 0 | 0 | 0 | 0 | 0 |
| FALSE | 0 | 15 | 0 | 0 | 0 |
| MISLEADING | 0 | 0 | 5 | 0 | 0 |
| UNVERIFIED | 0 | 0 | 0 | 0 | 0 |

## Misses

None.

## Caveats: these results are indicative only

- **Small n.** 20 forwards per language; the 95% interval on an accuracy near 90% at n=20 is roughly ±13 points, so language differences are not significant unless the intervals clearly separate.
- **Forwards are synthetic.** Written by Claude to match the pack entries, not collected from real WhatsApp traffic, and not reviewed by native speakers. They are cleaner and more on-topic than real forwards.
- **Every forward is covered by the pack.** Gold is only FALSE or MISLEADING, so this measures matching and grounding, not the UNVERIFIED abstention path. Behaviour on uncovered claims is untested here.
- **Easy lexical match.** The pack's myth text and keywords sit in the system prompt and the forwards restate those myths, so a high score is expected.
- **Gold is the pack's verdict.** It is not independently adjudicated. Each forward carries one main claim; if the model splits it, the claim citing the target entry is scored.
- **Single run.** One call per forward, no temperature parameter sent; 0 forwards gave no valid answer after the route's two attempts (counted as ERROR).
- **Cost.** About $5.04 at list prices for the calls made in this run (cached calls excluded).
- **Not run through HTTP.** The route's prompt, schema, retry and grounding are replayed in Python; request-size limits and error mapping are not exercised.

## Reproduce

```bash
cd eval
uv venv && uv pip install anthropic
export CLAUDE_MODEL=Claude 'sonnet' via Claude Code `claude -p` (subscription; NOT the Messages API model the app calls)   # plus an Anthropic credential in the environment
.venv/bin/python run_multilingual.py --n 6   # smoke test, writes eval/smoke/
.venv/bin/python run_multilingual.py         # all 60 (cached calls are free)
```
