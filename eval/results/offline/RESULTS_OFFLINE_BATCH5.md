[HELD-OUT set "batch5"] # Offline (no-AI) checker evaluation, v2: pack keywords + data/offline-aliases.json

`lib/offline.ts`: deterministic multilingual keyword retrieval over the 117-entry evidence pack. No model, no network, no cost. Evaluated on 18 forwards (held-out: written after the aliases were frozen, in colloquial wording). Bootstrap over forwards, 10,000 resamples, seed 42. Generated 2026-12-11 13:30 UTC.

## Matching the right entry (18 forwards)

| Language | n | Top-1 entry correct % [95% CI] | Target in shown set % [95% CI] | Verdict correct % [95% CI] | Abstained % |
|---|---:|---:|---:|---:|---:|
| **All** | 18 | 88.9 [72.2, 100.0] | 94.4 [83.3, 100.0] | 94.4 [83.3, 100.0] | 5.6 |
| Hindi | 6 | 83.3 [50.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Bengali | 6 | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Hinglish | 6 | 83.3 [50.0, 100.0] | 83.3 [50.0, 100.0] | 83.3 [50.0, 100.0] | 16.7 |

## Misses (2 of 18 forwards where the top entry is not the target)


Of the misses, 1 abstained (UNVERIFIED, the safe failure) and 1 showed a different entry first.

| Language | Target | Shown instead | Forward |
|---|---|---|---|
| Hindi | autism-cure | infant-water-summer, autism-cure | यह आयुर्वेदिक चूर्ण छह महीने दीजिए, बच्चे का ऑटिज़्म पूरी तरह ठीक हो ज |
| Hinglish | thalassemia-contagious | (abstained) | Thalassemia wale ka jhootha mat khao, yeh failne wali bimari hai. |

## Caveats

- The 18 forwards were written to match one entry each, using that entry's own topic words, so top-1 accuracy here is an upper bound for real WhatsApp forwards, which are messier. The pack's keywords were not tuned on these forwards.
- Gold verdict is the entry's verdict; the pack holds only FALSE and MISLEADING entries, so TRUE is never tested.
- Forwards and negatives were authored by an AI assistant and have not been reviewed by a native speaker.
- The offline mode does not translate: replies use a short template in the forward's language plus the evidence pack's English fact.
- This measures the offline mode only. The AI path's numbers come from `eval/run_multilingual.py` and need API credit.

## Reproduce

```bash
node eval/run_offline.ts
```
