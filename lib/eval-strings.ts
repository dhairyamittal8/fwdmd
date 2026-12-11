// A plain-language summary of FwdMD's own test results for the top of the Evaluation page, in English, Hindi and Bengali.
// The numbers come from eval/results/real.json and the evidence pack, so the text never goes stale. AI-written, pending
// native-speaker review (docs/NATIVE_REVIEW.md). Pure data so `node --test` covers it.

import type { UiLang } from "./ui-strings.ts";

export type EvalNumbers = {
  n: number; // myths in the evidence pack
  total: number; // real claims tested
  sets: number;
  covered: number; // claims the pack has a fact for
  right: number; // covered claims answered with the right fact
  wrong: number; // claims answered with a fact that doesn't fit
  uncovered: number;
  held: number; // uncovered claims held back
};

export type EvalText = { title: string; paras: string[] };

export const EVAL: Record<UiLang, EvalText> = {
  en: {
    title: "In plain words",
    paras: [
      "FwdMD has two ways to check a forward. Quick mode is free and works without AI: it compares the message with {n} health myths that fact-checkers and health bodies have already checked. AI mode can read any message, but needs an AI key.",
      "We tested quick mode on {total} health claims that really spread in India, taken from published fact-checks in {sets} sets. For {covered} of them FwdMD has the right fact: it answered {right} with that fact and held the rest back. It answered {wrong} claims with a fact that didn't fit. Of the {uncovered} claims outside its list it held back {held}, so AI mode or a fact-checker can answer them instead.",
      "Quick mode only answers when it is confident enough. The cutoff is set so that, on our test forwards, harmful answers stay at about 5 in 100 or fewer (certified abstention). Most of the real-claim sets were also used to improve FwdMD, so these numbers are better than a brand-new forward would get.",
      "The detailed results below measure AI mode on an English research benchmark.",
    ],
  },
  hi: {
    title: "आसान शब्दों में",
    paras: [
      "FwdMD किसी फ़ॉरवर्ड को दो तरह से जाँचता है। क्विक मोड मुफ़्त है और बिना AI के चलता है: यह संदेश को सेहत के {n} ऐसे मिथकों से मिलाता है जिन्हें फ़ैक्ट-चेकर और स्वास्थ्य संस्थाएँ पहले ही जाँच चुकी हैं। AI मोड कोई भी संदेश पढ़ सकता है, पर उसके लिए AI की चाबी चाहिए।",
      "हमने क्विक मोड को सेहत के {total} ऐसे दावों पर जाँचा जो भारत में सच में फैले, प्रकाशित फ़ैक्ट-चेक से लिए गए, {sets} सेट में। इनमें से {covered} के लिए FwdMD के पास सही तथ्य है: उसने {right} का जवाब उसी तथ्य से दिया और बाकी को रोक लिया। {wrong} दावों का जवाब उसने ऐसे तथ्य से दिया जो मेल नहीं खाता था। उसकी सूची से बाहर के {uncovered} दावों में से उसने {held} को रोक लिया, ताकि उनका जवाब AI मोड या कोई फ़ैक्ट-चेकर दे सके।",
      "क्विक मोड तभी जवाब देता है जब उसे काफ़ी भरोसा हो। यह सीमा इस तरह तय की गई है कि हमारे टेस्ट फ़ॉरवर्ड पर नुकसानदेह जवाब 100 में लगभग 5 या उससे कम रहें (सर्टिफ़ाइड एब्स्टेंशन)। असली दावों के ज़्यादातर सेट FwdMD को बेहतर बनाने में भी इस्तेमाल हुए, इसलिए ये आँकड़े किसी बिल्कुल नए फ़ॉरवर्ड से बेहतर हैं।",
      "नीचे दिए गए विस्तृत नतीजे AI मोड को अंग्रेज़ी के एक रिसर्च बेंचमार्क पर मापते हैं।",
    ],
  },
  bn: {
    title: "সহজ কথায়",
    paras: [
      "FwdMD কোনো ফরোয়ার্ড দুইভাবে যাচাই করে। কুইক মোড বিনামূল্যে, AI ছাড়াই চলে: এটি বার্তাটিকে স্বাস্থ্যের এমন {n}টি মিথের সঙ্গে মেলায় যেগুলো ফ্যাক্ট-চেকার আর স্বাস্থ্য সংস্থাগুলো আগেই যাচাই করেছে। AI মোড যেকোনো বার্তা পড়তে পারে, তবে তার জন্য AI-এর চাবি লাগে।",
      "আমরা কুইক মোডকে স্বাস্থ্যের এমন {total}টি দাবিতে পরীক্ষা করেছি যা ভারতে সত্যিই ছড়িয়েছিল, প্রকাশিত ফ্যাক্ট-চেক থেকে নেওয়া, {sets}টি সেটে। এর মধ্যে {covered}টির জন্য FwdMD-এর কাছে সঠিক তথ্য আছে: সে {right}টির উত্তর সেই তথ্য দিয়ে দিয়েছে আর বাকিগুলো আটকে রেখেছে। {wrong}টি দাবির উত্তর সে এমন তথ্য দিয়ে দিয়েছে যা মেলে না। তার তালিকার বাইরের {uncovered}টি দাবির মধ্যে সে {held}টি আটকে রেখেছে, যাতে সেগুলোর উত্তর AI মোড বা কোনো ফ্যাক্ট-চেকার দিতে পারেন।",
      "কুইক মোড তখনই উত্তর দেয় যখন তার যথেষ্ট ভরসা থাকে। এই সীমা এমনভাবে ঠিক করা যে আমাদের পরীক্ষার ফরোয়ার্ডে ক্ষতিকর উত্তর 100-তে মোটামুটি 5 বা তার কম থাকে (সার্টিফায়েড অ্যাবস্টেনশন)। আসল দাবির বেশিরভাগ সেট FwdMD-কে উন্নত করতেও ব্যবহার হয়েছে, তাই এই সংখ্যাগুলো একেবারে নতুন কোনো ফরোয়ার্ডের চেয়ে ভালো।",
      "নিচের বিস্তারিত ফলাফল AI মোডকে ইংরেজির একটি গবেষণা বেঞ্চমার্কে মাপে।",
    ],
  },
};

type RealSet = {
  covered: Record<"right entry" | "held back" | "wrong entry", number>;
  uncovered: Record<"right entry" | "held back" | "wrong entry", number>;
};

/** Totals across the real-claim sets in eval/results/real.json. */
export function realTotals(sets: RealSet[], n: number): EvalNumbers {
  const sum = (f: (s: RealSet) => number) => sets.reduce((a, s) => a + f(s), 0);
  const all = (o: RealSet["covered"]) => o["right entry"] + o["held back"] + o["wrong entry"];
  return {
    n,
    total: sum((s) => all(s.covered) + all(s.uncovered)),
    sets: sets.length,
    covered: sum((s) => all(s.covered)),
    right: sum((s) => s.covered["right entry"]),
    wrong: sum((s) => s.covered["wrong entry"] + s.uncovered["wrong entry"] + s.uncovered["right entry"]),
    uncovered: sum((s) => all(s.uncovered)),
    held: sum((s) => s.uncovered["held back"]),
  };
}

export function evalText(lang: UiLang, nums: EvalNumbers): EvalText {
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in nums ? String(nums[k as keyof EvalNumbers]) : m));
  const t = EVAL[lang];
  return { title: t.title, paras: t.paras.map(fill) };
}
