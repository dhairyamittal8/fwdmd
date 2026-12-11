[HELD-OUT set "heldout2"] [no phonetic matching] # Offline (no-AI) checker evaluation, v1: evidence-pack keywords only

`lib/offline.ts`: deterministic multilingual keyword retrieval over the 42-entry evidence pack. No model, no network, no cost. Evaluated on 30 forwards (held-out: written after the aliases were frozen, in colloquial wording). Bootstrap over forwards, 10,000 resamples, seed 42. Generated 2026-12-10 02:22 UTC.

## Matching the right entry (30 forwards)

| Language | n | Top-1 entry correct % [95% CI] | Target in shown set % [95% CI] | Verdict correct % [95% CI] | Abstained % |
|---|---:|---:|---:|---:|---:|
| **All** | 30 | 43.3 [26.7, 60.0] | 46.7 [30.0, 63.3] | 46.7 [30.0, 63.3] | 53.3 |
| Hindi | 10 | 40.0 [10.0, 70.0] | 40.0 [10.0, 70.0] | 40.0 [10.0, 70.0] | 60.0 |
| Bengali | 10 | 20.0 [0.0, 50.0] | 20.0 [0.0, 50.0] | 20.0 [0.0, 50.0] | 80.0 |
| Hinglish | 10 | 70.0 [40.0, 100.0] | 80.0 [50.0, 100.0] | 80.0 [50.0, 100.0] | 20.0 |

## Misses (17 of 30 forwards where the top entry is not the target)


Of the misses, 16 abstained (UNVERIFIED, the safe failure) and 1 showed a different entry first.

| Language | Target | Shown instead | Forward |
|---|---|---|---|
| Hindi | covid-steam | (abstained) | दिन में चार बार भाप ले लो, नाक में ही कोरोना मर जाता है |
| Hindi | diabetes-methi-cure | (abstained) | रात को मेथी दाना भिगो कर सुबह खाओ, शुगर जड़ से ख़त्म, फिर चेकअप की क्य |
| Hindi | turmeric-cures | (abstained) | कच्ची हल्दी चबाने से कैंसर और कोरोना दोनों भाग जाते हैं |
| Hindi | covid-hot-weather | (abstained) | गर्मी बढ़ते ही कोरोना ख़त्म हो जाएगा, 27 डिग्री पर वायरस जी नहीं सकता |
| Hindi | antibiotics-viral | (abstained) | ज़ुकाम-खाँसी में एंटीबायोटिक ले लो, वायरल बुखार तुरंत उतर जाएगा |
| Hindi | depression-weakness | (abstained) | डिप्रेशन सिर्फ़ कमज़ोर लोगों का बहाना है, थोड़ी हिम्मत रखो ठीक हो जाओग |
| Bengali | covid-cow-urine | (abstained) | গোমূত্র আর গোবর মাখলে করোনা কখনও হয় না |
| Bengali | polio-drops-infertility | (abstained) | পোলিও ফোঁটা খাওয়ালে বড় হয়ে বাচ্চারা বন্ধ্যা হয়ে যায় |
| Bengali | snakebite-first-aid | (abstained) | সাপে কামড়ালে আগে ওঝার কাছে যান, ঝাড়ফুঁকেই বিষ নেমে যায় |
| Bengali | diabetes-sugar-cause | (abstained) | শুধু বেশি মিষ্টি খেলেই ডায়াবেটিস হয়, যে মিষ্টি খায় না তার হবে না |
| Bengali | bp-rock-salt | (abstained) | সাদা নুন বাদ দিয়ে সৈন্ধব লবণ যত খুশি খান, রক্তচাপ বাড়বে না |
| Bengali | tobacco-digestion | (abstained) | খাওয়ার পর জর্দা দিয়ে পান খেলে হজম ভালো হয় |
| Bengali | epilepsy-shoe-smell | (abstained) | মৃগীর খিঁচুনি হলে রোগীকে জুতো শোঁকান, সঙ্গে সঙ্গে জ্ঞান ফিরবে |
| Bengali | malaria-home-cure | (abstained) | ম্যালেরিয়া হলে নিম আর গুলঞ্চের কাড়া খান, ওষুধ লাগবে না |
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
