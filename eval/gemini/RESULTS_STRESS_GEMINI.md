# Abstention / false-alarm stress test

Model: `gemini-3.5-flash-lite` (Google Gemini, NOT the production Claude model) · 36 AI-written forwards, none of which is a pack myth · generated 2026-12-10 03:18 UTC

A false alarm = any claim rated FALSE or MISLEADING. Raw = the model's own output; Grounded = after `groundClaims` (what the app returns).

| Kind | n | False alarms, raw | False alarms, grounded |
|---|---:|---:|---:|
| true | 10 | 0/10 | 0/10 |
| uncovered | 16 | 0/16 | 0/16 |
| near | 10 | 1/10 | 1/10 |
| **all** | 36 | 1/36 | 1/36 |

## Every false alarm (grounded)

| Kind | Lang | Forward | Cited pack entries | Verdicts |
|---|---|---|---|---|
| near | Hinglish | TB ka poora course doctor ke kehne tak lena chahiye, beech mein band mat karo | tb-stop-early | FALSE |

## Caveats

- 36 forwards written by Claude, not native-reviewed; `near` includes one borderline item (haldi doodh soothing a sore throat) where reasonable people could differ.
- The pack holds only FALSE/MISLEADING entries, but `groundClaims` keeps a TRUE rating if it cites any valid entry, so TRUE can appear when a correct forward counters a pack myth (3 of 36 rows here). Correct statements with no related myth come out UNVERIFIED.
- Single run, one call per forward, free-tier model; not a Claude result.
