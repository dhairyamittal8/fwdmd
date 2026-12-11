# Offline (no-AI) checker evaluation, v1: evidence-pack keywords only

`lib/offline.ts`: deterministic multilingual keyword retrieval over the 61-entry evidence pack. No model, no network, no cost. Evaluated on 60 forwards (the same 60 as the AI replay) plus 18 authored negatives. Bootstrap over forwards, 10,000 resamples, seed 42. Generated 2026-12-11 09:32 UTC.

## Matching the right entry (60 forwards)

| Language | n | Top-1 entry correct % [95% CI] | Target in shown set % [95% CI] | Verdict correct % [95% CI] | Abstained % |
|---|---:|---:|---:|---:|---:|
| **All** | 60 | 60.0 [46.7, 71.7] | 65.0 [53.3, 76.7] | 70.0 [58.3, 81.7] | 28.3 |
| Hindi | 20 | 60.0 [40.0, 80.0] | 65.0 [45.0, 85.0] | 70.0 [50.0, 90.0] | 25.0 |
| Bengali | 20 | 40.0 [20.0, 60.0] | 40.0 [20.0, 60.0] | 50.0 [30.0, 70.0] | 50.0 |
| Hinglish | 20 | 80.0 [60.0, 95.0] | 90.0 [75.0, 100.0] | 90.0 [75.0, 100.0] | 10.0 |

## Abstaining when nothing in the pack applies (negatives)

| Language | Plain negatives abstained | Hard negatives abstained |
|---|---:|---:|
| **All** | 12/12 | 6/6 |
| Hindi | 4/4 | 2/2 |
| Bengali | 4/4 | 2/2 |
| Hinglish | 4/4 | 2/2 |

Plain negatives touch nothing in the pack. Hard negatives share a single word with an entry (onion, heat) but make a different claim.

## Misses (24 of 60 forwards where the top entry is not the target)


Of the misses, 17 abstained (UNVERIFIED, the safe failure) and 7 showed a different entry first.

| Language | Target | Shown instead | Forward |
|---|---|---|---|
| Hindi | dengue-dirty-water | (abstained) | डेंगू का मच्छर सिर्फ़ गंदी नालियों के बदबूदार पानी में पनपता है। साफ़  |
| Hindi | covid-alcohol | (abstained) | शराब पीने से गले का कोरोना वायरस मर जाता है। रोज़ शाम को दो पैग लगाइए  |
| Hindi | measles-harmless | (abstained) | खसरा तो बस माता है, हर बच्चे को निकलती है और अपने आप ठीक हो जाती है। इ |
| Hindi | turmeric-cures | cow-urine-cancer, turmeric-cures | हल्दी वाला दूध रोज़ पिएं तो कैंसर और कोरोना दोनों ठीक हो जाते हैं। कच् |
| Hindi | diabetes-sugar-cause | (abstained) | डायबिटीज़ सिर्फ़ ज़्यादा मीठा खाने से होती है। जो मिठाई नहीं खाता उसे  |
| Hindi | bp-rock-salt | bp-stop-medicine | उच्च रक्तचाप के मरीज़ सादा नमक छोड़कर सेंधा नमक या गुलाबी नमक जितना चा |
| Hindi | tb-incurable | tb-stop-early | टीबी खानदानी बीमारी है और कभी पूरी तरह ठीक नहीं होती। जिसे हो गई उसे ज |
| Hindi | depression-weakness | (abstained) | डिप्रेशन कोई बीमारी नहीं, बस कमज़ोर और आलसी लोगों का बहाना है। थोड़ा क |
| Bengali | dengue-kiwi | dengue-lemon-hot-water | ডেঙ্গু হলে কিউই আর ডালিম খান, দু’দিনেই জ্বর সেরে যাবে। হাসপাতালে গিয়ে |
| Bengali | covid-5g | (abstained) | ৫জি টাওয়ারের তরঙ্গ থেকেই করোনা ছড়াচ্ছে। যেখানে টাওয়ার বসেছে সেখানেই |
| Bengali | covid-hot-weather | (abstained) | প্রচণ্ড গরম আর আর্দ্রতায় করোনা ভাইরাস বাঁচতে পারে না, তাই ভারতের গ্রী |
| Bengali | polio-drops-infertility | (abstained) | পোলিওর ফোঁটা আসলে বাচ্চাদের বন্ধ্যা করে দেওয়ার চক্রান্ত। আপনার সন্তান |
| Bengali | hpv-vaccine-infertility | covid-vaccine-infertility | জরায়ুমুখের ক্যানসারের টিকা (এইচপিভি) নিলে মেয়েরা সারাজীবনের জন্য বন্ |
| Bengali | diabetes-methi-cure | (abstained) | ভেজানো মেথি আর দারচিনি খেলে ডায়াবেটিস চিরদিনের জন্য সেরে যায়। পনেরো  |
| Bengali | diabetes-sugar-cause | (abstained) | ডায়াবেটিস হয় শুধু বেশি চিনি আর মিষ্টি খেলে। যে মিষ্টি খায় না তার কখ |
| Bengali | bp-rock-salt | (abstained) | হাই প্রেশারের রোগীরা সাধারণ নুন ছেড়ে সৈন্ধব লবণ যত খুশি খেতে পারেন, ত |
| Bengali | antibiotics-viral | (abstained) | সর্দি-কাশি, ফ্লু বা ভাইরাল জ্বর হলেই অ্যান্টিবায়োটিক খান, তিন দিনে সে |
| Bengali | tb-stop-early | (abstained) | যক্ষ্মার ওষুধ দু’মাস খেলেই কাশি থেমে যায়, তখন ওষুধ বন্ধ করে দিন। ছ’মা |
| Bengali | snakebite-first-aid | (abstained) | সাপে কামড়ালে কামড়ানো জায়গা থেকে মুখ দিয়ে বিষ চুষে নিন, ওপরে শক্ত ক |
| Bengali | tobacco-digestion | (abstained) | খাওয়ার পর গুটখা বা জর্দা দিয়ে পান খেলে হজম ভালো হয় আর মনের চাপ কমে। |
| Hinglish | covid-alcohol | alcohol-small-peg-healthy, covid-alcohol | Bhai alcohol peene se corona virus gale mein hi mar jata hai. Rozana 2 |
| Hinglish | diabetes-sugar-cause | diabetes-stop-insulin, diabetes-sugar-cause | Diabetes sirf zyada meetha khane se hota hai. Jo mithai nahi khata uss |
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
