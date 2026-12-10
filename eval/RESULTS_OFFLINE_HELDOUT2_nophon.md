[HELD-OUT set "heldout2"] [no phonetic matching] # Offline (no-AI) checker evaluation, v2: pack keywords + data/offline-aliases.json

`lib/offline.ts`: deterministic multilingual keyword retrieval over the 42-entry evidence pack. No model, no network, no cost. Evaluated on 30 forwards (held-out: written after the aliases were frozen, in colloquial wording). Bootstrap over forwards, 10,000 resamples, seed 42. Generated 2026-12-10 02:24 UTC.

## Matching the right entry (30 forwards)

| Language | n | Top-1 entry correct % [95% CI] | Target in shown set % [95% CI] | Verdict correct % [95% CI] | Abstained % |
|---|---:|---:|---:|---:|---:|
| **All** | 30 | 86.7 [73.3, 96.7] | 93.3 [83.3, 100.0] | 93.3 [83.3, 100.0] | 6.7 |
| Hindi | 10 | 90.0 [70.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Bengali | 10 | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Hinglish | 10 | 70.0 [40.0, 100.0] | 80.0 [50.0, 100.0] | 80.0 [50.0, 100.0] | 20.0 |

## Misses (4 of 30 forwards where the top entry is not the target)


Of the misses, 2 abstained (UNVERIFIED, the safe failure) and 2 showed a different entry first.

| Language | Target | Shown instead | Forward |
|---|---|---|---|
| Hindi | covid-steam | covid-hot-water, covid-steam | दिन में चार बार भाप ले लो, नाक में ही कोरोना मर जाता है |
| Hinglish | covid-alcohol | (abstained) | Do peg daaru piyo, gale ka corona khatam, doctor ne bola hai |
| Hinglish | covid-vaccine-microchip | covid-vaccine-infertility, covid-vaccine-microchip | Corona vaccine mein microchip hai, tika lagwaoge toh tracking hogi |
| Hinglish | conjunctivitis-eye-contact | (abstained) | Aankh aana sirf dekhne se phailta hai, unki aankhon mein mat dekhna |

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
