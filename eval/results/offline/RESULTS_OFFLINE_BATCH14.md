[HELD-OUT set "batch14"] # Offline (no-AI) checker evaluation, v2: pack keywords + data/offline-aliases.json

`lib/offline.ts`: deterministic multilingual keyword retrieval over the 165-entry evidence pack. No model, no network, no cost. Evaluated on 12 forwards (held-out: written after the aliases were frozen, in colloquial wording). Bootstrap over forwards, 10,000 resamples, seed 42. Generated 2026-12-11 18:09 UTC.

## Matching the right entry (12 forwards)

| Language | n | Top-1 entry correct % [95% CI] | Target in shown set % [95% CI] | Verdict correct % [95% CI] | Abstained % |
|---|---:|---:|---:|---:|---:|
| **All** | 12 | 91.7 [75.0, 100.0] | 91.7 [75.0, 100.0] | 91.7 [75.0, 100.0] | 8.3 |
| Hindi | 4 | 75.0 [25.0, 100.0] | 75.0 [25.0, 100.0] | 75.0 [25.0, 100.0] | 25.0 |
| Bengali | 4 | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Hinglish | 4 | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |

## Misses (1 of 12 forwards where the top entry is not the target)


Of the misses, 1 abstained (UNVERIFIED, the safe failure) and 0 showed a different entry first.

| Language | Target | Shown instead | Forward |
|---|---|---|---|
| Hindi | onion-honey-immunity | (abstained) | प्याज़ के रस में शहद मिलाकर पिएं, इम्यूनिटी 200 प्रतिशत बढ़ जाती है, औ |

## Caveats

- The 12 forwards were written to match one entry each, using that entry's own topic words, so top-1 accuracy here is an upper bound for real WhatsApp forwards, which are messier. The pack's keywords were not tuned on these forwards.
- Gold verdict is the entry's verdict; the pack holds only FALSE and MISLEADING entries, so TRUE is never tested.
- Forwards and negatives were authored by an AI assistant and have not been reviewed by a native speaker.
- The offline mode does not translate: replies use a short template in the forward's language plus the evidence pack's English fact.
- This measures the offline mode only. The AI path's numbers come from `eval/run_multilingual.py` and need API credit.

## Reproduce

```bash
node eval/run_offline.ts
```
