// The "How it works" page in English, Hindi and Bengali. {n} is filled in with the number of evidence entries, so the
// page never goes out of date when a batch of myths is added. AI-written, pending native-speaker review
// (docs/NATIVE_REVIEW.md). Pure data so `node --test` covers it.

import { UI, type UiLang } from "./ui-strings.ts";

const q = (s: string) => `"${s}"`;

export type How = {
  title: string;
  stepsTitle: string;
  steps: string[];
  modesTitle: string;
  modes: [lead: string, text: string][];
  safetyTitle: string;
  safety: [lead: string, text: string][];
  certTitle: string;
  cert: string[];
  note: string;
};

export const HOW: Record<UiLang, How> = {
  en: {
    title: "How FwdMD works",
    stepsTitle: "What happens when you check a forward",
    steps: [
      "You paste a forward, say it out loud, or add a screenshot. A screenshot needs AI mode, which reads the text in the picture.",
      "FwdMD works out the language (English, Hindi, Bengali or Hinglish) and picks out the health claims in it.",
      "Each claim is compared only with our evidence pack: {n} health myths common in India, each tied to a source page we read, such as WHO, the NHS, India's health ministry or a published fact-check.",
      "You get a verdict for each claim with its source, and a kind reply in the forward's own language to send back. The reply starts with the fact, names the myth once, and says when to see a doctor, so the true part is what people remember.",
    ],
    modesTitle: "Two ways it checks",
    modes: [
      [
        "Quick mode",
        "is free and needs no AI service. It matches the forward's words, in all four languages, with the words each myth is about. If no myth fits well enough, it says it couldn't confirm rather than guess.",
      ],
      [
        "AI mode",
        "is used when this copy of FwdMD has an AI key set up. Claude or Google's Gemini reads the forward, including screenshots, but may only rate a claim from the evidence pack, and our server checks every answer before you see it. If the AI service is down or out of credit, FwdMD falls back to quick mode.",
      ],
    ],
    safetyTitle: "Safety design",
    safety: [
      [
        "Evidence only.",
        "Verdicts come only from the evidence pack, not from an AI's general knowledge. A source that isn't in the pack, or that shares no real words with the claim, is removed on our server.",
      ],
      [
        "Saying when it doesn't know.",
        `If no entry covers a claim, it is marked ${q(UI.en.verdict.UNVERIFIED)}. A claim rated true, false or misleading without a valid source is marked ${q(UI.en.verdict.UNVERIFIED)} too.`,
      ],
      [
        "Correct advice is never called false.",
        "A forward that corrects a myth shares words with it. FwdMD checks which way the forward points, and a claim that gives the right advice cannot be rated false.",
      ],
      [
        "Red flags.",
        "If a forward urges stopping medicine, skipping the doctor or delaying care, a red warning appears at the top.",
      ],
      [
        "Little data.",
        "There is no login and no database of messages. The privacy page says exactly what is sent where.",
      ],
    ],
    certTitle: "Certified abstention",
    cert: [
      "Every answer gets a confidence: how strongly the forward's own words support each evidence entry it cites, taking the weakest one. FwdMD gives a verdict only when that confidence clears a cutoff set separately for Hindi, Bengali and Hinglish. Each cutoff is chosen from tested forwards with a statistical method called conformal risk control, so that on forwards like the tested ones the expected share of harmful answers (correct advice called false, a myth called true, or the wrong myth cited) stays at or below 5%. In quick mode the confidence is also weighted by how much the forward reads like it pushes a myth rather than correcting one, because correct advice shares words with the myth it corrects. It is lowered again when the forward's words follow the source's fact more than the myth, which is how correct advice usually reads.",
      "The guarantee is only as good as the tested forwards. Most of them are AI-written and not yet reviewed by native speakers. FwdMD is also tested on real viral claims taken from published fact-checks. The calibration is done in R, and the Evaluation page shows every number, including where it fails.",
    ],
    note: "FwdMD is a student project. It is not medical advice. In an emergency, see a doctor.",
  },
  hi: {
    title: "FwdMD कैसे काम करता है",
    stepsTitle: "फ़ॉरवर्ड जाँचने पर क्या होता है",
    steps: [
      "आप फ़ॉरवर्ड चिपकाते हैं, बोलकर सुनाते हैं, या स्क्रीनशॉट जोड़ते हैं। स्क्रीनशॉट के लिए AI मोड चाहिए, जो तस्वीर में लिखा पढ़ता है।",
      "FwdMD भाषा पहचानता है (अंग्रेज़ी, हिंदी, बांग्ला या हिंग्लिश) और उसमें सेहत से जुड़े दावे चुनता है।",
      "हर दावे को सिर्फ़ हमारे सबूत-संग्रह से मिलाया जाता है: भारत में आम {n} सेहत-मिथक, हर एक किसी ऐसे स्रोत-पेज से जुड़ा जिसे हमने पढ़ा है, जैसे WHO, NHS, भारत का स्वास्थ्य मंत्रालय या कोई छपा हुआ फ़ैक्ट-चेक।",
      "आपको हर दावे का फ़ैसला उसके स्रोत के साथ मिलता है, और फ़ॉरवर्ड की ही भाषा में एक प्यार भरा जवाब जिसे आप वापस भेज सकें। जवाब सच से शुरू होता है, मिथक का नाम एक बार लेता है, और बताता है कि डॉक्टर को कब दिखाएँ, ताकि लोगों को सच वाली बात याद रहे।",
    ],
    modesTitle: "जाँच के दो तरीके",
    modes: [
      [
        "क्विक मोड",
        "मुफ़्त है और इसमें कोई AI सेवा नहीं लगती। यह चारों भाषाओं में फ़ॉरवर्ड के शब्दों को हर मिथक से जुड़े शब्दों से मिलाता है। कोई मिथक ठीक से न बैठे, तो अंदाज़ा लगाने के बजाय कहता है कि पक्का नहीं कर सका।",
      ],
      [
        "AI मोड",
        "तब चलता है जब FwdMD की इस कॉपी में AI की चाबी लगी हो। Claude या Google का Gemini फ़ॉरवर्ड पढ़ता है, स्क्रीनशॉट भी, पर दावे का फ़ैसला सिर्फ़ सबूत-संग्रह से दे सकता है, और आपको दिखाने से पहले हमारा सर्वर हर जवाब जाँचता है। AI सेवा बंद हो या उसका क्रेडिट खत्म हो जाए, तो FwdMD क्विक मोड पर चला जाता है।",
      ],
    ],
    safetyTitle: "सुरक्षा के इंतज़ाम",
    safety: [
      [
        "सिर्फ़ सबूत।",
        "फ़ैसले सिर्फ़ सबूत-संग्रह से आते हैं, AI की अपनी आम जानकारी से नहीं। जो स्रोत संग्रह में नहीं है, या जिसके असली शब्द दावे से मेल नहीं खाते, उसे हमारा सर्वर हटा देता है।",
      ],
      [
        "न पता हो तो साफ़ कहना।",
        `कोई एंट्री दावे को न ढके, तो उस पर ${q(UI.hi.verdict.UNVERIFIED)} लिखा जाता है। बिना सही स्रोत के ${q(UI.hi.verdict.TRUE)}, ${q(UI.hi.verdict.FALSE)} या ${q(UI.hi.verdict.MISLEADING)} बताए गए दावे पर भी ${q(UI.hi.verdict.UNVERIFIED)} लिखा जाता है।`,
      ],
      [
        "सही सलाह को कभी गलत नहीं कहा जाता।",
        "जो फ़ॉरवर्ड किसी मिथक को सुधारता है, उसके शब्द भी मिथक जैसे होते हैं। FwdMD देखता है कि फ़ॉरवर्ड किस तरफ़ इशारा करता है, और सही सलाह देने वाले दावे को गलत नहीं बताया जा सकता।",
      ],
      [
        "खतरे की चेतावनी।",
        "अगर फ़ॉरवर्ड दवा बंद करने, डॉक्टर के पास न जाने या इलाज टालने को कहे, तो सबसे ऊपर लाल चेतावनी दिखती है।",
      ],
      [
        "कम से कम डेटा।",
        "न लॉगिन है, न संदेशों का कोई डेटाबेस। प्राइवेसी पेज पर साफ़ लिखा है कि क्या कहाँ भेजा जाता है।",
      ],
    ],
    certTitle: "प्रमाणित परहेज़ (जब पक्का न हो तो जवाब रोकना)",
    cert: [
      "हर जवाब को एक भरोसा-अंक मिलता है: फ़ॉरवर्ड के अपने शब्द हर बताई गई एंट्री का कितना साथ देते हैं, और इनमें सबसे कमज़ोर वाला गिना जाता है। FwdMD फ़ैसला तभी देता है जब यह अंक एक सीमा पार करे, जो हिंदी, बांग्ला और हिंग्लिश के लिए अलग-अलग तय है। हर सीमा जाँचे गए फ़ॉरवर्ड से कॉन्फ़ॉर्मल रिस्क कंट्रोल नाम के सांख्यिकीय तरीके से चुनी जाती है, ताकि जाँचे गए जैसे फ़ॉरवर्ड पर नुकसानदेह जवाबों का अनुमानित हिस्सा (सही सलाह को गलत कहना, मिथक को सच कहना, या गलत मिथक बताना) 5% या उससे कम रहे। क्विक मोड में यह अंक इससे भी तौला जाता है कि फ़ॉरवर्ड मिथक को आगे बढ़ाता लगता है या सुधारता, क्योंकि सही सलाह के शब्द भी उसी मिथक से मिलते हैं जिसे वह सुधारती है। अगर फ़ॉरवर्ड के शब्द मिथक से ज़्यादा स्रोत के सच से मिलते हों, तो यह अंक और घटा दिया जाता है, क्योंकि सही सलाह अक्सर ऐसी ही होती है।",
      "यह गारंटी उतनी ही पक्की है जितने जाँचे गए फ़ॉरवर्ड। इनमें से ज़्यादातर AI ने लिखे हैं और अभी मूल भाषा बोलने वालों ने नहीं देखे। FwdMD को छपे हुए फ़ैक्ट-चेक से लिए गए असली वायरल दावों पर भी जाँचा जाता है। हिसाब R में किया जाता है, और Evaluation पेज पर हर आँकड़ा दिखता है, वह भी जहाँ यह चूकता है।",
    ],
    note: "FwdMD एक छात्र प्रोजेक्ट है। यह चिकित्सा सलाह नहीं है। आपात स्थिति में डॉक्टर को दिखाएँ।",
  },
  bn: {
    title: "FwdMD কীভাবে কাজ করে",
    stepsTitle: "একটি ফরোয়ার্ড যাচাই করলে কী হয়",
    steps: [
      "আপনি ফরোয়ার্ডটি পেস্ট করেন, মুখে বলেন, বা একটি স্ক্রিনশট যোগ করেন। স্ক্রিনশটের জন্য AI মোড লাগে, যা ছবির লেখা পড়ে।",
      "FwdMD ভাষা চিনে নেয় (ইংরেজি, হিন্দি, বাংলা বা হিংলিশ) আর তার মধ্যে স্বাস্থ্য-সংক্রান্ত দাবিগুলো বেছে নেয়।",
      "প্রতিটি দাবি শুধু আমাদের প্রমাণ-সংগ্রহের সঙ্গে মেলানো হয়: ভারতে প্রচলিত {n}টি স্বাস্থ্য-মিথ, প্রতিটি এমন একটি উৎস-পাতার সঙ্গে যুক্ত যা আমরা পড়েছি, যেমন WHO, NHS, ভারতের স্বাস্থ্য মন্ত্রক বা প্রকাশিত কোনো ফ্যাক্ট-চেক।",
      "আপনি প্রতিটি দাবির রায় তার উৎস সহ পান, আর ফরোয়ার্ডের নিজের ভাষায় একটি আন্তরিক উত্তর, যা ফেরত পাঠাতে পারেন। উত্তরটি সত্য দিয়ে শুরু হয়, মিথের নাম একবার বলে, আর জানায় কখন ডাক্তার দেখাতে হবে, যাতে মানুষের মনে সত্যিটাই থাকে।",
    ],
    modesTitle: "যাচাইয়ের দুটি উপায়",
    modes: [
      [
        "কুইক মোড",
        "বিনামূল্যে, আর এতে কোনো AI পরিষেবা লাগে না। এটি চারটি ভাষাতেই ফরোয়ার্ডের শব্দ প্রতিটি মিথের সঙ্গে যুক্ত শব্দের সঙ্গে মেলায়। কোনো মিথ ঠিকমতো না মিললে আন্দাজ না করে জানায় যে নিশ্চিত হতে পারেনি।",
      ],
      [
        "AI মোড",
        "চলে যখন FwdMD-এর এই কপিতে AI-এর চাবি সেট করা থাকে। Claude বা Google-এর Gemini ফরোয়ার্ড পড়ে, স্ক্রিনশটও, কিন্তু দাবির রায় শুধু প্রমাণ-সংগ্রহ থেকে দিতে পারে, আর আপনাকে দেখানোর আগে আমাদের সার্ভার প্রতিটি উত্তর যাচাই করে। AI পরিষেবা বন্ধ থাকলে বা তার ক্রেডিট ফুরিয়ে গেলে FwdMD কুইক মোডে চলে যায়।",
      ],
    ],
    safetyTitle: "নিরাপত্তার ব্যবস্থা",
    safety: [
      [
        "শুধু প্রমাণ।",
        "রায় আসে শুধু প্রমাণ-সংগ্রহ থেকে, AI-এর নিজের সাধারণ জ্ঞান থেকে নয়। যে উৎস সংগ্রহে নেই, বা যার আসল শব্দ দাবির সঙ্গে মেলে না, আমাদের সার্ভার তা সরিয়ে দেয়।",
      ],
      [
        "না জানলে স্পষ্ট বলা।",
        `কোনো এন্ট্রি দাবিটি না ঢাকলে তাতে ${q(UI.bn.verdict.UNVERIFIED)} লেখা হয়। সঠিক উৎস ছাড়া ${q(UI.bn.verdict.TRUE)}, ${q(UI.bn.verdict.FALSE)} বা ${q(UI.bn.verdict.MISLEADING)} বলা দাবিতেও ${q(UI.bn.verdict.UNVERIFIED)} লেখা হয়।`,
      ],
      [
        "সঠিক পরামর্শকে কখনো মিথ্যা বলা হয় না।",
        "যে ফরোয়ার্ড কোনো মিথ শুধরে দেয়, তার শব্দও মিথের মতো হয়। FwdMD দেখে ফরোয়ার্ডটি কোন দিকে ইঙ্গিত করছে, আর সঠিক পরামর্শ দেওয়া দাবিকে মিথ্যা বলা যায় না।",
      ],
      [
        "বিপদের সংকেত।",
        "কোনো ফরোয়ার্ড ওষুধ বন্ধ করতে, ডাক্তার না দেখাতে বা চিকিৎসা দেরি করতে বললে সবার ওপরে লাল সতর্কবার্তা দেখা যায়।",
      ],
      [
        "যত কম সম্ভব তথ্য।",
        "কোনো লগইন নেই, বার্তার কোনো ডেটাবেসও নেই। প্রাইভেসি পাতায় স্পষ্ট লেখা আছে কী কোথায় পাঠানো হয়।",
      ],
    ],
    certTitle: "প্রমাণিত বিরতি (নিশ্চিত না হলে উত্তর আটকে রাখা)",
    cert: [
      "প্রতিটি উত্তর একটি আস্থা-মান পায়: ফরোয়ার্ডের নিজের শব্দ উল্লেখ করা প্রতিটি এন্ট্রিকে কতটা সমর্থন করে, তার মধ্যে সবচেয়ে দুর্বলটি ধরা হয়। FwdMD রায় দেয় তখনই, যখন এই মান একটি সীমা পেরোয়, যা হিন্দি, বাংলা আর হিংলিশের জন্য আলাদা করে ঠিক করা। প্রতিটি সীমা যাচাই করা ফরোয়ার্ড থেকে কনফর্মাল রিস্ক কন্ট্রোল নামের একটি পরিসংখ্যান-পদ্ধতিতে বাছা হয়, যাতে যাচাই করা ফরোয়ার্ডের মতো ফরোয়ার্ডে ক্ষতিকর উত্তরের প্রত্যাশিত ভাগ (সঠিক পরামর্শকে মিথ্যা বলা, মিথকে সত্য বলা, বা ভুল মিথ উল্লেখ করা) 5% বা তার কম থাকে। কুইক মোডে এই মান আরও মাপা হয় ফরোয়ার্ডটি মিথ ছড়াচ্ছে না শুধরাচ্ছে তা দিয়ে, কারণ সঠিক পরামর্শের শব্দও সেই মিথের সঙ্গে মেলে যা সে শুধরায়। ফরোয়ার্ডের শব্দ মিথের চেয়ে উৎসের সত্যের সঙ্গে বেশি মিললে এই মান আরও কমানো হয়, কারণ সঠিক পরামর্শ সাধারণত এমনই হয়।",
      "এই নিশ্চয়তা ততটাই পাকা, যতটা যাচাই করা ফরোয়ার্ডগুলো। এগুলোর বেশিরভাগ AI-এর লেখা আর এখনো মাতৃভাষীরা দেখেননি। FwdMD-কে প্রকাশিত ফ্যাক্ট-চেক থেকে নেওয়া আসল ভাইরাল দাবিতেও যাচাই করা হয়। হিসাব করা হয় R-এ, আর Evaluation পাতায় প্রতিটি সংখ্যা দেখা যায়, যেখানে এটি ভুল করে সেটাও।",
    ],
    note: "FwdMD একটি ছাত্র-প্রকল্প। এটি চিকিৎসা-পরামর্শ নয়। জরুরি অবস্থায় ডাক্তার দেখান।",
  },
};

/** The page's text with {n} replaced by the number of evidence entries. */
export function howText(lang: UiLang, n: number): How {
  const fill = (s: string) => s.replaceAll("{n}", String(n));
  const h = HOW[lang];
  return {
    ...h,
    steps: h.steps.map(fill),
    modes: h.modes.map(([a, b]) => [a, fill(b)]),
    safety: h.safety.map(([a, b]) => [a, fill(b)]),
    cert: h.cert.map(fill),
  };
}
