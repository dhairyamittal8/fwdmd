// Words on the check page in English, Hindi and Bengali, so someone who reads only Hindi or Bengali can use FwdMD.
// AI-written, pending native-speaker review (docs/NATIVE_REVIEW.md). Pure data and functions so `node --test` covers them.

export type UiLang = "en" | "hi" | "bn";

export const UI_LANGS: { code: UiLang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "bn", label: "বাংলা" },
];

type Strings = {
  languageLabel: string;
  textSize: string;
  biggerText: string;
  title: string;
  intro: string;
  examples: string;
  forwardLabel: string;
  placeholder: string;
  addShot: string;
  changeShot: string;
  removeShot: string;
  check: string;
  checking: string;
  loading: string;
  errEmpty: string;
  errGeneric: string;
  errNetwork: string;
  errType: string;
  errSize: string;
  errCopy: string;
  redTitle: string;
  redAdvice: string;
  quickNote: string;
  detected: string;
  heldBack: string;
  safetyBar: (pct: number) => string;
  howWorks: string;
  results: (n: number) => string;
  replyTitle: string;
  copy: string;
  copied: string;
  share: string;
  newTab: string;
  speak: string;
  stop: string;
  speakLang: string;
  micDenied: string;
  micFail: string;
  readAloud: string;
  stopReading: string;
  noVoice: string;
  verdict: Record<"TRUE" | "FALSE" | "MISLEADING" | "UNVERIFIED", string>;
  language: Record<"English" | "Hindi" | "Bengali" | "Hinglish", string>;
};

export const UI: Record<UiLang, Strings> = {
  en: {
    languageLabel: "Language",
    textSize: "Text size",
    biggerText: "Bigger text",
    title: "Got a health forward?",
    intro:
      "Paste it (English, Hindi, Bengali or Hinglish) or add a screenshot. We check it against trusted health sources, such as WHO and India's health ministry, and write a kind reply you can send back.",
    examples: "Try an example:",
    forwardLabel: "WhatsApp forward",
    placeholder: "Paste the WhatsApp forward here…",
    addShot: "Add screenshot",
    changeShot: "Change screenshot",
    removeShot: "Remove screenshot",
    check: "Check forward",
    checking: "Checking…",
    loading: "Reading the forward and checking each claim against our sources…",
    errEmpty: "Paste a forward or add a screenshot first.",
    errGeneric: "Something went wrong. Please try again.",
    errNetwork: "Couldn't reach the checker. Check your connection and try again.",
    errType: "Please upload a JPG, PNG, WEBP or GIF screenshot.",
    errSize: "That screenshot is too big (max 3.5 MB). Try cropping it.",
    errCopy: "Couldn't copy. Please select the reply and copy it by hand.",
    redTitle: "Warning: this forward could put someone in danger",
    redAdvice: "Don't stop medicine or delay care without talking to a doctor.",
    quickNote:
      "Quick mode: matched against our evidence pack without AI, so it can miss claims it doesn't recognise. When unsure it says so. Not medical advice.",
    detected: "Detected language:",
    heldBack:
      "Held back: the evidence for this forward is below FwdMD's tested safety bar for this language, so it is not rated.",
    safetyBar: (pct) =>
      `Safety bar: FwdMD only rates forwards when tested evidence keeps expected harmful answers at or below ${pct}%.`,
    howWorks: "How this works",
    results: (n) => `Result: ${n} claim${n === 1 ? "" : "s"} checked`,
    replyTitle: "Reply you can send back",
    copy: "Copy",
    copied: "Copied!",
    share: "Share on WhatsApp",
    newTab: "(opens in a new tab)",
    speak: "Speak instead",
    stop: "Stop",
    speakLang: "Language you will speak",
    micDenied: "Allow the microphone to speak your forward.",
    micFail: "Couldn't hear that. Please try again or type.",
    readAloud: "Read aloud",
    stopReading: "Stop reading",
    noVoice: "Your phone may not have a voice for this language.",
    verdict: { TRUE: "TRUE", FALSE: "FALSE", MISLEADING: "MISLEADING", UNVERIFIED: "UNVERIFIED" },
    language: { English: "English", Hindi: "Hindi", Bengali: "Bengali", Hinglish: "Hinglish" },
  },
  hi: {
    languageLabel: "भाषा",
    textSize: "अक्षरों का आकार",
    biggerText: "बड़े अक्षर",
    title: "सेहत से जुड़ा कोई मैसेज आया है?",
    intro:
      "उसे यहाँ पेस्ट करें (हिंदी, अंग्रेज़ी, बांग्ला या हिंग्लिश में) या उसका स्क्रीनशॉट जोड़ें। हम उसे भरोसेमंद स्वास्थ्य स्रोतों, जैसे WHO और भारत के स्वास्थ्य मंत्रालय, से मिलाते हैं और एक नरम जवाब लिखते हैं जिसे आप वापस भेज सकते हैं।",
    examples: "एक उदाहरण आज़माएँ:",
    forwardLabel: "व्हाट्सऐप मैसेज",
    placeholder: "व्हाट्सऐप मैसेज यहाँ पेस्ट करें…",
    addShot: "स्क्रीनशॉट जोड़ें",
    changeShot: "स्क्रीनशॉट बदलें",
    removeShot: "स्क्रीनशॉट हटाएँ",
    check: "मैसेज जाँचें",
    checking: "जाँच हो रही है…",
    loading: "मैसेज पढ़कर हर दावे को हमारे स्रोतों से मिलाया जा रहा है…",
    errEmpty: "पहले कोई मैसेज पेस्ट करें या स्क्रीनशॉट जोड़ें।",
    errGeneric: "कुछ गड़बड़ हो गई। कृपया फिर से कोशिश करें।",
    errNetwork: "जाँच करने वाली सेवा तक नहीं पहुँच पाए। इंटरनेट देखकर फिर कोशिश करें।",
    errType: "कृपया JPG, PNG, WEBP या GIF स्क्रीनशॉट डालें।",
    errSize: "यह स्क्रीनशॉट बहुत बड़ा है (ज़्यादा से ज़्यादा 3.5 MB)। इसे थोड़ा काटकर देखें।",
    errCopy: "कॉपी नहीं हो पाया। जवाब को चुनकर खुद कॉपी करें।",
    redTitle: "चेतावनी: यह मैसेज किसी को खतरे में डाल सकता है",
    redAdvice: "डॉक्टर से बात किए बिना दवा बंद न करें और इलाज में देर न करें।",
    quickNote:
      "क्विक मोड: बिना AI के हमारे सबूतों के संग्रह से मिलाया गया, इसलिए यह कुछ दावे पहचान नहीं पाता। पक्का न हो तो यह साफ़ बताता है। यह डॉक्टरी सलाह नहीं है।",
    detected: "पहचानी गई भाषा:",
    heldBack:
      "रोका गया: इस मैसेज के लिए सबूत इस भाषा में FwdMD की जाँची हुई सुरक्षा सीमा से कम है, इसलिए इसे रेट नहीं किया गया।",
    safetyBar: (pct) =>
      `सुरक्षा सीमा: FwdMD तभी रेट करता है जब जाँचे गए सबूत दिखाते हैं कि नुकसानदेह जवाब ${pct}% या उससे कम रहेंगे।`,
    howWorks: "यह कैसे काम करता है",
    results: (n) => (n === 1 ? "नतीजा: 1 दावा जाँचा गया" : `नतीजा: ${n} दावे जाँचे गए`),
    replyTitle: "जवाब जो आप वापस भेज सकते हैं",
    copy: "कॉपी करें",
    copied: "कॉपी हो गया!",
    share: "व्हाट्सऐप पर भेजें",
    newTab: "(नए टैब में खुलेगा)",
    speak: "बोलकर बताएँ",
    stop: "रोकें",
    speakLang: "आप किस भाषा में बोलेंगे",
    micDenied: "बोलने के लिए माइक्रोफ़ोन की अनुमति दें।",
    micFail: "सुनाई नहीं दिया। फिर से बोलें या टाइप करें।",
    readAloud: "पढ़कर सुनाएँ",
    stopReading: "पढ़ना रोकें",
    noVoice: "आपके फ़ोन में शायद इस भाषा की आवाज़ नहीं है।",
    verdict: { TRUE: "सही", FALSE: "गलत", MISLEADING: "भ्रामक", UNVERIFIED: "पुष्टि नहीं" },
    language: { English: "अंग्रेज़ी", Hindi: "हिंदी", Bengali: "बांग्ला", Hinglish: "हिंग्लिश" },
  },
  bn: {
    languageLabel: "ভাষা",
    textSize: "লেখার মাপ",
    biggerText: "বড় লেখা",
    title: "স্বাস্থ্য নিয়ে কোনো মেসেজ এসেছে?",
    intro:
      "এখানে পেস্ট করুন (বাংলা, হিন্দি, ইংরেজি বা হিংলিশে) বা স্ক্রিনশট যোগ করুন। আমরা সেটা বিশ্বস্ত স্বাস্থ্য-উৎস, যেমন WHO আর ভারতের স্বাস্থ্য মন্ত্রকের তথ্যের সঙ্গে মিলিয়ে দেখি আর একটা নরম উত্তর লিখে দিই, যা আপনি পাঠাতে পারেন।",
    examples: "একটা উদাহরণ দেখুন:",
    forwardLabel: "হোয়াটসঅ্যাপ মেসেজ",
    placeholder: "হোয়াটসঅ্যাপ মেসেজটা এখানে পেস্ট করুন…",
    addShot: "স্ক্রিনশট যোগ করুন",
    changeShot: "স্ক্রিনশট বদলান",
    removeShot: "স্ক্রিনশট সরান",
    check: "মেসেজ যাচাই করুন",
    checking: "যাচাই চলছে…",
    loading: "মেসেজটা পড়ে প্রতিটা দাবি আমাদের তথ্যসূত্রের সঙ্গে মেলানো হচ্ছে…",
    errEmpty: "আগে একটা মেসেজ পেস্ট করুন বা স্ক্রিনশট যোগ করুন।",
    errGeneric: "কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।",
    errNetwork: "যাচাইয়ের সার্ভারে পৌঁছানো গেল না। ইন্টারনেট দেখে আবার চেষ্টা করুন।",
    errType: "JPG, PNG, WEBP বা GIF স্ক্রিনশট দিন।",
    errSize: "স্ক্রিনশটটা খুব বড় (সর্বোচ্চ 3.5 MB)। একটু কেটে ছোট করে দেখুন।",
    errCopy: "কপি করা গেল না। উত্তরটা বেছে নিজে কপি করুন।",
    redTitle: "সাবধান: এই মেসেজ কাউকে বিপদে ফেলতে পারে",
    redAdvice: "ডাক্তারের সঙ্গে কথা না বলে ওষুধ বন্ধ করবেন না, চিকিৎসায় দেরি করবেন না।",
    quickNote:
      "কুইক মোড: AI ছাড়া আমাদের তথ্যভান্ডারের সঙ্গে মেলানো হয়েছে, তাই কিছু দাবি চিনতে না-ও পারে। নিশ্চিত না হলে সেটা জানিয়ে দেয়। এটা ডাক্তারি পরামর্শ নয়।",
    detected: "শনাক্ত করা ভাষা:",
    heldBack:
      "আটকে রাখা হয়েছে: এই মেসেজের পক্ষে প্রমাণ এই ভাষায় FwdMD-র যাচাই করা নিরাপত্তা সীমার নিচে, তাই রেটিং দেওয়া হয়নি।",
    safetyBar: (pct) =>
      `নিরাপত্তা সীমা: FwdMD তখনই রেটিং দেয় যখন যাচাই করা প্রমাণ দেখায় যে ক্ষতিকর উত্তর ${pct}% বা তার কম থাকবে।`,
    howWorks: "এটা কীভাবে কাজ করে",
    results: (n) => `ফলাফল: ${n}টি দাবি যাচাই করা হয়েছে`,
    replyTitle: "যে উত্তর আপনি পাঠাতে পারেন",
    copy: "কপি করুন",
    copied: "কপি হয়েছে!",
    share: "হোয়াটসঅ্যাপে পাঠান",
    newTab: "(নতুন ট্যাবে খুলবে)",
    speak: "বলে দিন",
    stop: "থামান",
    speakLang: "আপনি কোন ভাষায় বলবেন",
    micDenied: "বলার জন্য মাইক্রোফোনের অনুমতি দিন।",
    micFail: "শোনা গেল না। আবার বলুন বা টাইপ করুন।",
    readAloud: "পড়ে শোনান",
    stopReading: "পড়া থামান",
    noVoice: "আপনার ফোনে হয়তো এই ভাষার কণ্ঠস্বর নেই।",
    verdict: { TRUE: "সত্য", FALSE: "মিথ্যা", MISLEADING: "বিভ্রান্তিকর", UNVERIFIED: "যাচাই হয়নি" },
    language: { English: "ইংরেজি", Hindi: "হিন্দি", Bengali: "বাংলা", Hinglish: "হিংলিশ" },
  },
};

/** The page's language: a saved choice first, then the browser's own languages, then English. */
export function pickUiLang(saved: string | null | undefined, browser: readonly string[]): UiLang {
  if (saved === "en" || saved === "hi" || saved === "bn") return saved;
  for (const l of browser) {
    const base = l.toLowerCase().slice(0, 2);
    if (base === "hi") return "hi";
    if (base === "bn") return "bn";
    if (base === "en") return "en";
  }
  return "en";
}

/** Verdict badge text in the page's language; unknown verdicts pass through. */
export function verdictLabel(verdict: string, lang: UiLang): string {
  return (UI[lang].verdict as Record<string, string>)[verdict] ?? verdict;
}

/** Name of the forward's language in the page's language; unknown names pass through. */
export function languageName(name: string, lang: UiLang): string {
  return (UI[lang].language as Record<string, string>)[name] ?? name;
}

/** HTML lang attribute for text written in the forward's language, so screen readers pronounce it right. */
export function langAttr(text: string, detected?: string): string {
  const deva = (text.match(/[ऀ-ॿ]/g) ?? []).length;
  const beng = (text.match(/[ঀ-৿]/g) ?? []).length;
  if (deva || beng) return beng > deva ? "bn" : "hi";
  return detected === "Hinglish" ? "hi-Latn" : "en";
}
