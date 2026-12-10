[no phonetic matching] # Offline (no-AI) checker evaluation, v2: pack keywords + data/offline-aliases.json

`lib/offline.ts`: deterministic multilingual keyword retrieval over the 42-entry evidence pack. No model, no network, no cost. Evaluated on 60 forwards (the same 60 as the AI replay) plus 18 authored negatives. Bootstrap over forwards, 10,000 resamples, seed 42. Generated 2026-12-10 02:24 UTC.

## Matching the right entry (60 forwards)

| Language | n | Top-1 entry correct % [95% CI] | Target in shown set % [95% CI] | Verdict correct % [95% CI] | Abstained % |
|---|---:|---:|---:|---:|---:|
| **All** | 60 | 96.7 [91.7, 100.0] | 96.7 [91.7, 100.0] | 96.7 [91.7, 100.0] | 3.3 |
| Hindi | 20 | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Bengali | 20 | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Hinglish | 20 | 90.0 [75.0, 100.0] | 90.0 [75.0, 100.0] | 90.0 [75.0, 100.0] | 10.0 |

## Abstaining when nothing in the pack applies (negatives)

| Language | Plain negatives abstained | Hard negatives abstained |
|---|---:|---:|
| **All** | 12/12 | 6/6 |
| Hindi | 4/4 | 2/2 |
| Bengali | 4/4 | 2/2 |
| Hinglish | 4/4 | 2/2 |

Plain negatives touch nothing in the pack. Hard negatives share a single word with an entry (onion, heat) but make a different claim.

## Misses (2 of 60 forwards where the top entry is not the target)


Of the misses, 2 abstained (UNVERIFIED, the safe failure) and 0 showed a different entry first.

| Language | Target | Shown instead | Forward |
|---|---|---|---|
| Hinglish | hiv-casual-contact | (abstained) | HIV haath milane, gale lagane, saath khana khane ya machhar ke kaatne  |
| Hinglish | conjunctivitis-eye-contact | (abstained) | Eye flu sirf infected insaan ki aankhon mein dekhne se fail jata hai.  |

## Caveats

- The 60 forwards were written to match one entry each, using that entry's own topic words, so top-1 accuracy here is an upper bound for real WhatsApp forwards, which are messier. The pack's keywords were not tuned on these forwards.
- Gold verdict is the entry's verdict; the pack holds only FALSE and MISLEADING entries, so TRUE is never tested.
- Forwards and negatives were authored by an AI assistant and have not been reviewed by a native speaker.
- The offline mode does not translate: replies use a short template in the forward's language plus the evidence pack's English fact.
- This measures the offline mode only. The AI path's numbers come from `eval/run_multilingual.py` and need API credit.

## Reproduce

```bash
node eval/run_offline.ts
```
