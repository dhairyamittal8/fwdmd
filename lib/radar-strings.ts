// The myth radar page in English, Hindi and Bengali. {min} is the smallest daily count shown. AI-written, pending
// native-speaker review (docs/NATIVE_REVIEW.md). Pure data so `node --test` covers it.

import type { UiLang } from "./ui-strings.ts";

export type RadarText = {
  title: string;
  intro: string;
  off: string;
  empty: string;
  cols: [myth: string, language: string, week: string, yesterday: string];
  rising: string;
  privacyTitle: string;
  privacy: string[];
};

export const RADAR: Record<UiLang, RadarText> = {
  en: {
    title: "Myth radar",
    intro:
      "Which health myths people are checking on FwdMD this fortnight, by language, and which ones are suddenly rising. Health workers and fact-checkers can use it to see a rumour spreading before it peaks.",
    off: "The radar is off on this copy of FwdMD. It needs the optional shared store to be set up.",
    empty: "Not enough checks yet. A myth shows up here once it has at least {min} checks in a day.",
    cols: ["Myth", "Language", "Last 7 days", "Yesterday"],
    rising: "Rising",
    privacyTitle: "How it stays private",
    privacy: [
      "For each answer that rates a claim false or misleading, FwdMD adds one to a counter for that myth, language and day. Nothing else is kept: no message, no hash of it, no phone number or IP address. Counters are deleted after 60 days.",
      "The numbers you see have random noise added (differential privacy, epsilon 1 per myth, language and day), and counts under {min} are hidden, so no one can tell from this page whether any one person checked a myth. \"Rising\" means yesterday was well above the week before. In simulation it fires by chance about once per 100 myth-days and catches a tripling of a myth checked 10 times a day within 3 days in over 99% of runs. The full numbers are in eval/radar/RESULTS_RADAR.md.",
    ],
  },
  hi: {
    title: "मिथक रडार",
    intro:
      "इन दो हफ़्तों में लोग FwdMD पर सेहत के कौन-से मिथक जाँच रहे हैं, भाषा के हिसाब से, और कौन-से अचानक बढ़ रहे हैं। स्वास्थ्य कर्मी और फ़ैक्ट-चेकर इससे किसी अफ़वाह को चरम पर पहुँचने से पहले फैलते देख सकते हैं।",
    off: "FwdMD की इस कॉपी में रडार बंद है। इसके लिए वैकल्पिक साझा स्टोर सेट करना होता है।",
    empty: "अभी काफ़ी जाँचें नहीं हुईं। कोई मिथक यहाँ तब दिखता है जब एक दिन में उसकी कम से कम {min} जाँचें हों।",
    cols: ["मिथक", "भाषा", "पिछले 7 दिन", "कल"],
    rising: "बढ़ रहा है",
    privacyTitle: "यह निजी कैसे रहता है",
    privacy: [
      "जो जवाब किसी दावे को गलत या भ्रामक बताता है, उसके लिए FwdMD उस मिथक, भाषा और दिन के एक काउंटर में एक जोड़ता है। और कुछ नहीं रखा जाता: न संदेश, न उसका हैश, न फ़ोन नंबर, न IP पता। काउंटर 60 दिन बाद मिटा दिए जाते हैं।",
      "आपको दिखने वाले आँकड़ों में जान-बूझकर थोड़ा बेतरतीब शोर मिलाया जाता है (डिफ़रेंशियल प्राइवेसी, हर मिथक, भाषा और दिन पर epsilon 1), और {min} से कम गिनती छिपा दी जाती है, ताकि इस पेज से कोई यह न जान सके कि किसी एक व्यक्ति ने कोई मिथक जाँचा या नहीं। \"बढ़ रहा है\" का मतलब है कि कल की गिनती पिछले हफ़्ते से काफ़ी ज़्यादा थी। सिमुलेशन में यह संयोग से लगभग हर 100 मिथक-दिनों में एक बार दिखता है, और दिन में 10 बार जाँचे जाने वाले मिथक के तीन गुना होने को 99% से ज़्यादा बार 3 दिन के भीतर पकड़ लेता है। पूरे आँकड़े eval/radar/RESULTS_RADAR.md में हैं।",
    ],
  },
  bn: {
    title: "মিথ রাডার",
    intro:
      "এই দুই সপ্তাহে মানুষ FwdMD-তে কোন কোন স্বাস্থ্য-মিথ যাচাই করছেন, ভাষা অনুযায়ী, আর কোনগুলো হঠাৎ বাড়ছে। স্বাস্থ্যকর্মী আর ফ্যাক্ট-চেকাররা এটি দেখে কোনো গুজব চরমে পৌঁছনোর আগেই ছড়াতে দেখতে পারেন।",
    off: "FwdMD-এর এই কপিতে রাডার বন্ধ। এর জন্য ঐচ্ছিক শেয়ার্ড স্টোর চালু করতে হয়।",
    empty: "এখনো যথেষ্ট যাচাই হয়নি। কোনো মিথ এখানে দেখা যায় যখন একদিনে তার অন্তত {min}টি যাচাই হয়।",
    cols: ["মিথ", "ভাষা", "গত 7 দিন", "গতকাল"],
    rising: "বাড়ছে",
    privacyTitle: "এটি কীভাবে গোপন থাকে",
    privacy: [
      "যে উত্তর কোনো দাবিকে মিথ্যা বা বিভ্রান্তিকর বলে, তার জন্য FwdMD সেই মিথ, ভাষা আর দিনের একটি কাউন্টারে এক যোগ করে। আর কিছু রাখা হয় না: না বার্তা, না তার হ্যাশ, না ফোন নম্বর, না IP ঠিকানা। কাউন্টারগুলো 60 দিন পরে মুছে ফেলা হয়।",
      "আপনি যে সংখ্যা দেখেন তাতে ইচ্ছে করে এলোমেলো গোলমাল মেশানো থাকে (ডিফারেনশিয়াল প্রাইভেসি, প্রতি মিথ, ভাষা আর দিনে epsilon 1), আর {min}-এর কম গণনা লুকিয়ে রাখা হয়, যাতে এই পাতা দেখে কেউ বুঝতে না পারেন কোনো একজন কোনো মিথ যাচাই করেছেন কি না। \"বাড়ছে\" মানে গতকালের সংখ্যা আগের সপ্তাহের চেয়ে অনেক বেশি ছিল। সিমুলেশনে এটি কাকতালীয়ভাবে প্রায় প্রতি 100 মিথ-দিনে একবার দেখা দেয়, আর দিনে 10 বার যাচাই হওয়া কোনো মিথ তিনগুণ হলে 99%-এর বেশি ক্ষেত্রে 3 দিনের মধ্যে ধরে ফেলে। পুরো সংখ্যা eval/radar/RESULTS_RADAR.md-এ আছে।",
    ],
  },
};

/** The page's text with {min} replaced by the smallest daily count shown. */
export function radarText(lang: UiLang, min: number): RadarText {
  const fill = (s: string) => s.replaceAll("{min}", String(min));
  const r = RADAR[lang];
  return { ...r, empty: fill(r.empty), privacy: r.privacy.map(fill) };
}
