// Words around every page (menu, skip link, footer) and the privacy page, in English, Hindi and Bengali.
// AI-written, pending native-speaker review (docs/NATIVE_REVIEW.md). Pure data so `node --test` covers it.
// Button names and the "unverified" label come from lib/ui-strings.ts, so the privacy page uses the same words
// as the check page.

import { UI, type UiLang } from "./ui-strings.ts";

type Site = {
  menu: string;
  nav: {
    check: string;
    how: string;
    radar: string;
    evaluation: string;
    privacy: string;
  };
  skip: string;
  footer: string;
  englishOnly: string;
  privacy: {
    title: string;
    intro: string;
    sentTitle: string;
    items: string[];
    radar: [before: string, link: string, after: string];
    dontTitle: string;
    dont: string;
    wrongTitle: string;
    wrong: string;
  };
};

const q = (s: string) => `"${s}"`;

export const SITE: Record<UiLang, Site> = {
  en: {
    menu: "Main menu",
    nav: {
      check: "Check",
      how: "How it works",
      radar: "Myth radar",
      evaluation: "Evaluation",
      privacy: "Privacy",
    },
    skip: "Skip to content",
    footer: "Not medical advice. In an emergency, see a doctor.",
    englishOnly: "The detailed results below are in English for now.",
    privacy: {
      title: "Privacy",
      intro: "FwdMD is a student project. It is not medical advice, and it is not a substitute for a doctor.",
      sentTitle: "What happens to what you send",
      items: [
        "The text (and screenshot, if you add one) is used once to produce your answer. We do not keep a database of messages.",
        "To save cost, a repeated identical forward may be answered from a short-lived in-memory cache. It is keyed by a one-way hash, holds only the answer, and is lost when the server restarts. If the operator enables an optional shared cache (Upstash Redis), the same hashed key and answer are kept there for up to 6 hours instead.",
        `${q(UI.en.speak)} and ${q(UI.en.readAloud)} use your browser's own speech features. FwdMD never receives audio. Some browsers (for example Chrome) send what you say to their maker's speech service to turn it into text, under that company's terms.`,
        "Voice notes sent to the Telegram or WhatsApp bot are only understood if the operator has set up Google's Gemini API. The audio is downloaded once, sent to Gemini to turn it into text, and not kept. Google's terms, described below, apply.",
        "We do not ask for your name, phone number or account. We do not use ads or tracking cookies.",
        "In AI mode, your text or screenshot is sent to Anthropic's Claude API to read and check it. Anthropic's own terms apply to that step. In quick mode the check runs on our server with no AI service.",
        "Depending on how this copy of FwdMD is set up, AI mode may use Google's Gemini API instead. On Google's free tier, Google may use submitted content to improve its products, so do not send anything private. The operator of each deployment chooses the provider.",
        "On Telegram, messages pass through Telegram's servers under its own terms. We reply and do not store the conversation.",
        "On WhatsApp, Meta delivers your messages to us under WhatsApp's own terms. We reply and do not store the conversation. Each number can make a limited number of checks per hour.",
        "Hosting providers may keep short-lived technical logs (for example the time of a request and an error code), but not the text you send.",
      ],
      radar: [
        "If the shared store is enabled, each answer that rates a claim false or misleading also adds one to a counter for that myth, language and day, for the public ",
        "myth radar",
        ". The counter holds no text, hash, phone number or IP address, is deleted after 60 days, and is only ever shown with random noise added.",
      ],
      dontTitle: "Please don't send",
      dont: "Names, phone numbers, medical records or anything else you would not want a third-party service to see. Paste only the forward.",
      wrongTitle: "Wrong or unclear answer?",
      wrong: `The checker only answers from a fixed set of public-health and fact-check sources (such as WHO, the NHS and India's health ministry) and says ${q("unverified")} when it is unsure. It can still be wrong. If something looks off, check with a doctor and the cited source.`,
    },
  },
  hi: {
    menu: "मुख्य मेन्यू",
    nav: {
      check: "जाँचें",
      how: "यह कैसे काम करता है",
      radar: "मिथक रडार",
      evaluation: "जाँच के नतीजे",
      privacy: "गोपनीयता",
    },
    skip: "मुख्य हिस्से पर जाएँ",
    footer: "यह चिकित्सा सलाह नहीं है। आपात स्थिति में डॉक्टर को दिखाएँ।",
    englishOnly: "नीचे के विस्तृत नतीजे अभी सिर्फ़ अंग्रेज़ी में हैं।",
    privacy: {
      title: "गोपनीयता",
      intro: "FwdMD एक छात्र प्रोजेक्ट है। यह चिकित्सा सलाह नहीं है, और डॉक्टर की जगह नहीं ले सकता।",
      sentTitle: "आप जो भेजते हैं, उसका क्या होता है",
      items: [
        "टेक्स्ट (और स्क्रीनशॉट, अगर आप जोड़ें) सिर्फ़ एक बार आपका जवाब बनाने में इस्तेमाल होता है। हम संदेशों का कोई डेटाबेस नहीं रखते।",
        "खर्च बचाने के लिए, बिल्कुल वही फ़ॉरवर्ड दोबारा आने पर उसका जवाब थोड़ी देर की मेमोरी (कैश) से दिया जा सकता है। उसकी पहचान एक तरफ़ा हैश से होती है, उसमें सिर्फ़ जवाब रहता है, और सर्वर दोबारा शुरू होने पर वह मिट जाता है। अगर चलाने वाले ने वैकल्पिक साझा कैश (Upstash Redis) चालू किया है, तो वही हैश और जवाब वहाँ ज़्यादा से ज़्यादा 6 घंटे रखे जाते हैं।",
        `${q(UI.hi.speak)} और ${q(UI.hi.readAloud)} आपके ब्राउज़र की अपनी आवाज़ वाली सुविधाएँ इस्तेमाल करते हैं। FwdMD को कभी कोई ऑडियो नहीं मिलता। कुछ ब्राउज़र (जैसे Chrome) आपकी बोली को टेक्स्ट में बदलने के लिए उसे अपनी कंपनी की आवाज़ सेवा को भेजते हैं, उस कंपनी की शर्तों के तहत।`,
        "Telegram या WhatsApp बॉट को भेजे गए वॉइस नोट तभी समझे जाते हैं जब चलाने वाले ने Google का Gemini API सेट किया हो। ऑडियो एक बार डाउनलोड होता है, टेक्स्ट में बदलने के लिए Gemini को भेजा जाता है, और रखा नहीं जाता। नीचे बताई गई Google की शर्तें लागू होती हैं।",
        "हम आपका नाम, फ़ोन नंबर या खाता नहीं माँगते। हम विज्ञापन या ट्रैकिंग कुकीज़ इस्तेमाल नहीं करते।",
        "AI मोड में आपका टेक्स्ट या स्क्रीनशॉट पढ़ने और जाँचने के लिए Anthropic के Claude API को भेजा जाता है। उस कदम पर Anthropic की अपनी शर्तें लागू होती हैं। क्विक मोड में जाँच हमारे सर्वर पर ही होती है, बिना किसी AI सेवा के।",
        "FwdMD की यह कॉपी कैसे सेट की गई है, उसके हिसाब से AI मोड Google का Gemini API भी इस्तेमाल कर सकता है। Google के मुफ़्त प्लान पर Google भेजी गई सामग्री को अपने प्रोडक्ट सुधारने में इस्तेमाल कर सकता है, इसलिए कुछ भी निजी न भेजें। हर कॉपी को चलाने वाला खुद तय करता है कि कौन-सी सेवा इस्तेमाल हो।",
        "Telegram पर संदेश Telegram के सर्वरों से होकर जाते हैं, उसकी अपनी शर्तों के तहत। हम जवाब देते हैं और बातचीत नहीं रखते।",
        "WhatsApp पर Meta आपके संदेश WhatsApp की अपनी शर्तों के तहत हम तक पहुँचाता है। हम जवाब देते हैं और बातचीत नहीं रखते। हर नंबर एक घंटे में सीमित बार ही जाँच कर सकता है।",
        "होस्टिंग कंपनियाँ थोड़ी देर के लिए तकनीकी लॉग रख सकती हैं (जैसे अनुरोध का समय और कोई एरर कोड), पर आपका भेजा टेक्स्ट नहीं।",
      ],
      radar: [
        "अगर साझा स्टोर चालू है, तो जो भी जवाब किसी दावे को गलत या भ्रामक बताता है, वह सार्वजनिक ",
        "मिथक रडार",
        " के लिए उस मिथक, भाषा और दिन के एक गिनती-काउंटर में एक जोड़ देता है। काउंटर में कोई टेक्स्ट, हैश, फ़ोन नंबर या IP पता नहीं होता, 60 दिन बाद मिटा दिया जाता है, और हमेशा थोड़ा अनियमित फ़र्क (नॉइज़) मिलाकर ही दिखाया जाता है।",
      ],
      dontTitle: "कृपया ये न भेजें",
      dont: "नाम, फ़ोन नंबर, मेडिकल रिकॉर्ड, या ऐसा कुछ भी जो आप किसी बाहरी सेवा को नहीं दिखाना चाहेंगे। सिर्फ़ फ़ॉरवर्ड पेस्ट करें।",
      wrongTitle: "जवाब गलत लगा या साफ़ नहीं है?",
      wrong: `जाँच सिर्फ़ जन-स्वास्थ्य और फ़ैक्ट-चेक के कुछ तय स्रोतों (जैसे WHO, NHS और भारत का स्वास्थ्य मंत्रालय) से जवाब देती है, और पक्का न होने पर ${q(UI.hi.verdict.UNVERIFIED)} कहती है। फिर भी यह गलत हो सकती है। कुछ ठीक न लगे तो डॉक्टर से और बताए गए स्रोत से पक्का कर लें।`,
    },
  },
  bn: {
    menu: "প্রধান মেনু",
    nav: {
      check: "যাচাই করুন",
      how: "কীভাবে কাজ করে",
      radar: "মিথ রাডার",
      evaluation: "মূল্যায়ন",
      privacy: "গোপনীয়তা",
    },
    skip: "মূল অংশে যান",
    footer: "এটি চিকিৎসা-পরামর্শ নয়। জরুরি অবস্থায় ডাক্তার দেখান।",
    englishOnly: "নিচের বিস্তারিত ফলাফল এখন শুধু ইংরেজিতে আছে।",
    privacy: {
      title: "গোপনীয়তা",
      intro: "FwdMD একটি ছাত্র প্রকল্প। এটি চিকিৎসা-পরামর্শ নয়, এবং ডাক্তারের বিকল্প নয়।",
      sentTitle: "আপনি যা পাঠান, তার কী হয়",
      items: [
        "লেখা (এবং স্ক্রিনশট, যদি যোগ করেন) শুধু একবার আপনার উত্তর তৈরি করতে ব্যবহার হয়। আমরা কোনো বার্তার ডেটাবেস রাখি না।",
        "খরচ বাঁচাতে, হুবহু একই ফরওয়ার্ড আবার এলে অল্প সময়ের মেমরি (ক্যাশ) থেকে উত্তর দেওয়া হতে পারে। তার পরিচয় একমুখী হ্যাশ দিয়ে, তাতে শুধু উত্তর থাকে, আর সার্ভার আবার চালু হলে তা মুছে যায়। যিনি চালান তিনি ঐচ্ছিক শেয়ার্ড ক্যাশ (Upstash Redis) চালু করলে, একই হ্যাশ আর উত্তর সেখানে সর্বোচ্চ 6 ঘণ্টা রাখা হয়।",
        `${q(UI.bn.speak)} আর ${q(UI.bn.readAloud)} আপনার ব্রাউজারের নিজস্ব কণ্ঠস্বর-সুবিধা ব্যবহার করে। FwdMD কখনো কোনো অডিও পায় না। কিছু ব্রাউজার (যেমন Chrome) আপনার কথাকে লেখায় বদলাতে তা নির্মাতা কোম্পানির কণ্ঠস্বর-পরিষেবায় পাঠায়, সেই কোম্পানির শর্তে।`,
        "Telegram বা WhatsApp বটে পাঠানো ভয়েস নোট তখনই বোঝা যায় যখন যিনি চালান তিনি Google-এর Gemini API সেট করেছেন। অডিও একবার ডাউনলোড হয়, লেখায় বদলাতে Gemini-তে পাঠানো হয়, আর রাখা হয় না। নিচে বলা Google-এর শর্ত প্রযোজ্য।",
        "আমরা আপনার নাম, ফোন নম্বর বা অ্যাকাউন্ট চাই না। আমরা বিজ্ঞাপন বা ট্র্যাকিং কুকি ব্যবহার করি না।",
        "AI মোডে আপনার লেখা বা স্ক্রিনশট পড়ে যাচাই করার জন্য Anthropic-এর Claude API-তে পাঠানো হয়। সেই ধাপে Anthropic-এর নিজস্ব শর্ত প্রযোজ্য। কুইক মোডে যাচাই আমাদের সার্ভারেই হয়, কোনো AI পরিষেবা ছাড়া।",
        "FwdMD-এর এই কপি কীভাবে সেট করা, তার ওপর নির্ভর করে AI মোড Google-এর Gemini API-ও ব্যবহার করতে পারে। Google-এর বিনামূল্যের প্ল্যানে Google পাঠানো বিষয়বস্তু নিজের পণ্য উন্নত করতে ব্যবহার করতে পারে, তাই ব্যক্তিগত কিছু পাঠাবেন না। প্রতিটি কপি যিনি চালান, তিনিই ঠিক করেন কোন পরিষেবা ব্যবহার হবে।",
        "Telegram-এ বার্তা Telegram-এর সার্ভার দিয়ে যায়, তার নিজস্ব শর্তে। আমরা উত্তর দিই আর কথোপকথন রাখি না।",
        "WhatsApp-এ Meta আপনার বার্তা WhatsApp-এর নিজস্ব শর্তে আমাদের কাছে পৌঁছে দেয়। আমরা উত্তর দিই আর কথোপকথন রাখি না। প্রতিটি নম্বর ঘণ্টায় সীমিত সংখ্যক বার যাচাই করতে পারে।",
        "হোস্টিং সংস্থাগুলো অল্প সময়ের জন্য প্রযুক্তিগত লগ রাখতে পারে (যেমন অনুরোধের সময় আর কোনো এরর কোড), কিন্তু আপনার পাঠানো লেখা নয়।",
      ],
      radar: [
        "শেয়ার্ড স্টোর চালু থাকলে, যে উত্তর কোনো দাবিকে মিথ্যা বা বিভ্রান্তিকর বলে, তা সর্বজনীন ",
        "মিথ রাডার",
        "-এর জন্য সেই মিথ, ভাষা আর দিনের একটি গণনা-কাউন্টারে এক যোগ করে। কাউন্টারে কোনো লেখা, হ্যাশ, ফোন নম্বর বা IP ঠিকানা থাকে না, 60 দিন পরে মুছে যায়, আর সবসময় কিছুটা এলোমেলো তারতম্য (নয়েজ) মিশিয়েই দেখানো হয়।",
      ],
      dontTitle: "দয়া করে এগুলো পাঠাবেন না",
      dont: "নাম, ফোন নম্বর, মেডিকেল রেকর্ড, বা এমন কিছু যা আপনি বাইরের কোনো পরিষেবাকে দেখাতে চান না। শুধু ফরওয়ার্ডটি পেস্ট করুন।",
      wrongTitle: "উত্তর ভুল বা অস্পষ্ট?",
      wrong: `যাচাইকারী শুধু জনস্বাস্থ্য আর ফ্যাক্ট-চেকের কিছু নির্দিষ্ট উৎস (যেমন WHO, NHS আর ভারতের স্বাস্থ্য মন্ত্রক) থেকে উত্তর দেয়, আর নিশ্চিত না হলে ${q(UI.bn.verdict.UNVERIFIED)} বলে। তবু ভুল হতে পারে। কিছু ঠিক না লাগলে ডাক্তার আর উল্লেখ করা উৎস দেখে নিন।`,
    },
  },
};
