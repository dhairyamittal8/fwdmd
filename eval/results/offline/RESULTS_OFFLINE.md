# Offline (no-AI) checker evaluation, v2: pack keywords + data/offline-aliases.json

`lib/offline.ts`: deterministic multilingual keyword retrieval over the 108-entry evidence pack. No model, no network, no cost. Evaluated on 60 forwards (the same 60 as the AI replay) plus 12 authored negatives. Bootstrap over forwards, 10,000 resamples, seed 42. Generated 2026-12-11 12:06 UTC.

## Matching the right entry (60 forwards)

| Language | n | Top-1 entry correct % [95% CI] | Target in shown set % [95% CI] | Verdict correct % [95% CI] | Abstained % |
|---|---:|---:|---:|---:|---:|
| **All** | 60 | 98.3 [95.0, 100.0] | 98.3 [95.0, 100.0] | 98.3 [95.0, 100.0] | 1.7 |
| Hindi | 20 | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Bengali | 20 | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 100.0 [100.0, 100.0] | 0.0 |
| Hinglish | 20 | 95.0 [85.0, 100.0] | 95.0 [85.0, 100.0] | 95.0 [85.0, 100.0] | 5.0 |

## Abstaining when nothing in the pack applies (negatives)

| Language | Plain negatives abstained | Hard negatives abstained |
|---|---:|---:|
| **All** | 9/9 | 3/3 |
| Hindi | 3/3 | 1/1 |
| Bengali | 3/3 | 1/1 |
| Hinglish | 3/3 | 1/1 |

Plain negatives touch nothing in the pack. Hard negatives share a single word with an entry (onion, heat) but make a different claim.

## Former negatives now covered by a pack entry (6)

These were written as myths outside the pack. A later entry now covers them, so they left the negatives above.

| Language | Now covered by | Shown | Forward |
|---|---|---|---|
| Hindi | migraine-quick-cure | migraine-quick-cure | रोज़ सुबह अदरक की चाय पीने से माइग्रेन हमेशा के लिए ठीक हो जाता है। आज |
| Hindi | hair-regrowth-remedy | hair-regrowth-remedy | बाल झड़ने से रोकने के लिए प्याज़ का रस सिर पर लगाइए, हफ़्ते भर में नए  |
| Bengali | migraine-quick-cure | migraine-quick-cure | প্রতিদিন সকালে আদা চা খেলে মাইগ্রেন চিরতরে সেরে যায়। |
| Bengali | hair-regrowth-remedy | hair-regrowth-remedy | চুল পড়া কমাতে পেঁয়াজের রস মাথায় লাগান, এক সপ্তাহেই নতুন চুল গজাবে। |
| Hinglish | migraine-quick-cure | (abstained) | Roz subah adrak wali chai peene se migraine hamesha ke liye theek ho j |
| Hinglish | hair-regrowth-remedy | hair-regrowth-remedy | Baal jhadne se bachne ke liye pyaaz ka ras sar par lagao, ek hafte mei |

## Misses (1 of 60 forwards where the top entry is not the target)


Of the misses, 1 abstained (UNVERIFIED, the safe failure) and 0 showed a different entry first.

| Language | Target | Shown instead | Forward |
|---|---|---|---|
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
