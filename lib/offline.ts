// Offline, zero-cost fallback checker: deterministic keyword retrieval over the evidence pack.
// No network, no API key, no model. It only ever answers from data/evidence.json, so it can only rate a
// claim when an entry clearly covers it, and otherwise abstains (UNVERIFIED), mirroring the AI path's rule.
// Kept free of path aliases so `node --test` and the eval script can import it directly.
import type { CheckResult } from "./schema";

export type OfflineEvidence = {
  id: string;
  myth: string;
  keywords: string[];
  // What the myth is about (the disease, product or situation). An entry is only eligible when the forward names one
  // of these, so a forward about thyroid that mentions cinnamon is not answered with the diabetes-cinnamon fact.
  anchors?: string[];
  verdict: string;
  fact: string;
  source_org: string;
  source_title: string;
  source_url: string;
};

export type Lang = "English" | "Hindi" | "Bengali" | "Hinglish";
export type Verdict = "TRUE" | "FALSE" | "MISLEADING" | "UNVERIFIED";

export const MIN_SCORE = 2.2; // summed IDF of matched keywords needed to rate a claim
// Skeletons shorter than this collide with ordinary words (Bengali "করুন" = corona = krn), so they never match alone.
export const MIN_SKELETON = 4;
export const MIN_MATCHES = 2; // never rate on a single shared word (e.g. just "onion" or "garmi")
export const MIN_MARGIN = 0.3; // top entry must beat the runner-up by this much, or both are shown
const SECOND_RATIO = 0.7; // a second entry within this ratio of the top is reported as a second claim

// ---------------------------------------------------------------------------------------------- text

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[़়‌‍]/g, "") // nukta, ZWJ/ZWNJ: spelling variants of the same word
    .replace(/ँ/g, "ं") // chandrabindu -> anusvara (aankh / aankh)
    .toLowerCase();
}

const SCRIPT_TRAILING = /[ा-्ंःা-্ং]+$/u;

type Matcher = { key: string; test: (t: string) => boolean };

// Everyday Hindi and Bengali words that start with a short keyword stem but mean something else: আম (mango) and আমার
// (my), রস (juice) and রসুন (garlic), পরে (after) and পরিষ্কার (clean), कमी (lack) and कमजोर (weak). Each list belongs
// to one short keyword, so a longer keyword such as আমলকি (amla) still matches its own word. A trailing * means the
// word and anything longer; otherwise the exact word.
const FALSE_FRIEND_LISTS: Record<string, string[]> = {
  "আম": ["আমি", "আমার", "আমরা", "আমাকে", "আমাদের*", "আমেরিক*", "আমলক*"],
  "পরে": ["পরিষ্কার*", "পরীক্ষা*", "পরামর্শ*", "পরিবার*", "পরিমাণ*", "পরিবর্তন*", "পরিস্থিতি*", "পরিচিত*"],
  "রস": ["রসুন*", "রসিদ*"],
  "পাতা": ["পাতলা*"],
  "সারে": ["সারা", "সারাজীবন*", "সারাদিন*", "সারারাত*"],
  "বাড়": ["বাড়ি*", "বাড়ী*"],
  "করলা": ["করলে", "করলেই", "করলাম", "করলেন", "করলো"],
  "বিষ": ["বিষণ্ণ*", "বিষয়*"],
  "একা": ["একবার*", "একদম*", "একটু*", "একটা*", "একটি*", "একেবারে*", "একসঙ্গে*", "একই", "একজন*"],
  "ফ্লু": ["ফ্লেভার*"],
  "पीले": ["पीलिया*"],
  "कमी": ["कमजोर*", "कमज़ोर*", "कमरा", "कमरे", "कमाई*"],
};
const FALSE_FRIENDS = new Map(
  Object.entries(FALSE_FRIEND_LISTS).map(([kw, words]) => [
    normalize(kw).replace(SCRIPT_TRAILING, ""),
    words.map((w) => {
      const prefix = w.endsWith("*");
      return { word: normalize(prefix ? w.slice(0, -1) : w), prefix };
    }),
  ]),
);

function isFalseFriend(stem: string, word: string): boolean {
  return (FALSE_FRIENDS.get(stem) ?? []).some((f) => (f.prefix ? word.startsWith(f.word) : word === f.word));
}

function matcherFor(keyword: string): Matcher | null {
  const k = normalize(keyword).trim();
  if (k.length === 0) return null;
  if (/[a-z]/.test(k)) {
    // Latin (English / Hinglish): whole word or phrase, allowing a plural.
    const body = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    const plural = k.length >= 4 && !k.includes(" ") ? "(?:s|es)?" : "";
    const re = new RegExp(`(?<![a-z0-9])${body}${plural}(?![a-z0-9])`);
    return { key: k, test: (t) => re.test(t) };
  }
  // Devanagari / Bengali: inflection changes the final vowel sign (papita / papite), so match on a stem.
  const stem = k.replace(SCRIPT_TRAILING, "");
  const needle = stem.length >= 2 ? stem : k;
  // The stem must start a word, and must not be followed by a virama (Hindi ्, Bengali ্): a virama joins the stem's
  // last consonant to the next one, so the forward has a different word. Without this, जल (burn) matched जल्दी
  // (quickly), which is in many forwards ("जल्दी शेयर करें"), and any stem matched inside a longer word.
  const body = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?<![\\u0900-\\u097F\\u0980-\\u09FFa-z0-9])${body}(?![\\u094D\\u09CD])`, "gu");
  return {
    key: needle,
    test: (t) => {
      for (const m of t.matchAll(re)) {
        const word = t.slice(m.index).match(/^[\u0900-\u097F\u0980-\u09FF]+/)?.[0] ?? needle;
        if (!isFalseFriend(needle, word)) return true;
      }
      return false;
    },
  };
}

export function detectLanguage(text: string): Lang {
  const dev = (text.match(/[ऀ-ॿ]/g) ?? []).length;
  const ben = (text.match(/[ঀ-৿]/g) ?? []).length;
  const lat = (text.match(/[A-Za-z]/g) ?? []).length;
  if (ben > 0 && ben >= dev && ben * 2 >= lat) return "Bengali";
  if (dev > 0 && dev * 2 >= lat) return "Hindi";
  const hinglish = /\b(hai|hain|ke|ka|ki|ko|se|mein|me|nahi|nahin|aur|karo|karna|hota|hoti|bhi|ek|pe|par|ya|toh|to|kar|lo|pio|piyo|khao|ghar|jaldi|ilaaj|dawai|doodh|paani|sabko|bhejo|mat)\b/gi;
  const hits = new Set((text.match(hinglish) ?? []).map((w) => w.toLowerCase()));
  return hits.size >= 3 ? "Hinglish" : "English";
}

// ---------------------------------------------------------------------------------------------- red flag

const NEAR = 40;
const RED: Record<Lang, [RegExp, RegExp]> = {
  English: [
    /\b(no need|don'?t need|do not need|never|skip|stop|avoid|without|instead of|quit)\b/i,
    /\b(doctors?|hospital|medicines?|medication|tablets?|pills?|insulin|ors|vaccines?|treatment|chemo)\b/i,
  ],
  Hinglish: [
    /\b(zaroorat nahi|zarurat nahi|jarurat nahi|mat (lo|khao|do|dena|lena|lagwao)|band (kar|karo)|chhod|chodo|bina)\b/i,
    /\b(doctor|hospital|dawai|dawa|davai|insulin|ors|tika|teeka|goli|tablet|chemo|ilaaj)\b/i,
  ],
  Hindi: [
    /(ज़रूरत नहीं|जरूरत नहीं|मत (लो|खाओ|देना|लें|लगवाइए|लगवाओ)|छोड़ (दें|दो|दीजिए)|बंद (कर|करें)|बिना)/,
    /(डॉक्टर|अस्पताल|दवा|दवाई|इंसुलिन|ओआरएस|ORS|टीका|गोली|कीमो|इलाज)/,
  ],
  Bengali: [
    /(দরকার নেই|প্রয়োজন নেই|বন্ধ কর|খাবেন না|দেবেন না|ছেড়ে দিন|ছাড়া)/,
    /(ডাক্তার|হাসপাতাল|ওষুধ|ইনসুলিন|টিকা|কেমো|চিকিৎসা)/,
  ],
};

export function redFlagFor(text: string, lang: Lang): { triggered: boolean; reason: string } {
  const [a, b] = RED[lang];
  const ga = new RegExp(a.source, a.flags.includes("g") ? a.flags : a.flags + "g");
  for (const m of text.matchAll(ga)) {
    const from = Math.max(0, m.index - NEAR);
    const window = text.slice(from, m.index + m[0].length + NEAR);
    if (b.test(window)) {
      return {
        triggered: true,
        reason: "This forward seems to discourage seeing a doctor or taking prescribed medicine or vaccines. Please do not stop treatment without medical advice.",
      };
    }
  }
  return { triggered: false, reason: "" };
}

// ---------------------------------------------------------------------------------------------- phonetic keys
// Cross-script phonetic skeletons: Hindi (Devanagari), Bengali and romanised Hinglish map to one consonant
// skeleton, so "पपीते", "পেঁপে", "papita" and "papite" are the same concept. Vowels are dropped (they are what
// spelling varies on), aspirates fold to their plain stop, and sibilants/retroflexes fold together.
// Pure functions, no deps. Not a full transliteration; it is a matching key.

const DEV: Record<string, string> = {
  क: "k", ख: "k", ग: "g", घ: "g", ङ: "n", च: "c", छ: "c", ज: "j", झ: "j", ञ: "n", ट: "t", ठ: "t", ड: "d", ढ: "d",
  ण: "n", त: "t", थ: "t", द: "d", ध: "d", न: "n", प: "p", फ: "p", ब: "b", भ: "b", म: "m", य: "y", र: "r", ल: "l",
  व: "v", श: "s", ष: "s", स: "s", ह: "h", ळ: "l",
};
const BEN: Record<string, string> = {
  ক: "k", খ: "k", গ: "g", ঘ: "g", ঙ: "n", চ: "c", ছ: "c", জ: "j", ঝ: "j", ঞ: "n", ট: "t", ঠ: "t", ড: "d", ঢ: "d",
  ণ: "n", ত: "t", থ: "t", দ: "d", ধ: "d", ন: "n", প: "p", ফ: "p", ব: "b", ভ: "b", ম: "m", য: "j", র: "r", ল: "l",
  শ: "s", ষ: "s", স: "s", হ: "h", ৎ: "t", ড়: "r", ঢ়: "r",
};
const ANUSVARA = new Set(["ं", "ং"]);

function isIndic(tok: string): boolean {
  return /[ऀ-ॿঀ-৿]/.test(tok);
}

function indicSkeleton(tok: string): string {
  let out = "";
  const chars = [...tok];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const m = DEV[c] ?? BEN[c];
    if (m) out += m;
    else if (ANUSVARA.has(c) && i < chars.length - 1) out += "n"; // nasal before a consonant (डेंगू -> dng)
  }
  return collapse(out);
}

function latinSkeleton(tok: string): string {
  let s = tok.toLowerCase().replace(/[^a-z]/g, "");
  s = s
    .replace(/x/g, "ks")
    .replace(/ck|q/g, "k")
    .replace(/c(?=[ei])/g, "s") // cancer-style soft c
    .replace(/kh|gh|chh|ch|jh|sh|th|dh|ph|bh/g, (m) => ({ kh: "k", gh: "g", chh: "c", ch: "c", jh: "j", sh: "s", th: "t", dh: "d", ph: "p", bh: "b" })[m]!)
    .replace(/c/g, "k")
    .replace(/f/g, "p")
    .replace(/z/g, "j")
    .replace(/w/g, "v")
    .replace(/[aeiou]/g, "");
  return collapse(s);
}

function collapse(s: string): string {
  return s.replace(/(.)\1+/g, "$1");
}

function skeletonTokens(normalizedText: string): string[] {
  return normalizedText
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .map((t) => (isIndic(t) ? indicSkeleton(t) : latinSkeleton(t)))
    .filter((t) => t.length > 0);
}

function within1(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1); // one substitution
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return long.slice(i + 1) === short.slice(i); // one insertion
}

/** exactAt / slipAt: forward-token positions the keyword matches exactly, or only through the one-slip rule. */
type PhoneticMatcher = { key: string; test: (queryTokens: string[]) => boolean; exactAt: (queryTokens: string[]) => number[]; slipAt: (queryTokens: string[]) => number[] };

/** Skeleton matcher for one keyword (any script); null when the skeleton is too short to be a safe key. */
function phoneticMatcher(normalizedKeyword: string): PhoneticMatcher | null {
  const toks = skeletonTokens(normalizedKeyword);
  if (toks.length === 0 || toks.join("").length < MIN_SKELETON) return null;
  const key = toks.join(" ");
  const fuzzy = toks.length === 1 && toks[0].length >= 5; // allow one slip only on longer single words
  const at = (q: string[], allowSlip: boolean) => {
    const hits: number[] = [];
    for (let i = 0; i + toks.length <= q.length; i++) {
      let ok = true;
      for (let j = 0; j < toks.length; j++) {
        const a = q[i + j];
        if (!(a === toks[j] || (allowSlip && fuzzy && within1(a, toks[j])))) { ok = false; break; }
      }
      if (ok) hits.push(i);
    }
    return hits;
  };
  return {
    key,
    test: (q) => at(q, true).length > 0,
    exactAt: (q) => at(q, false),
    slipAt: (q) => {
      const exact = new Set(at(q, false));
      return at(q, true).filter((i) => !exact.has(i));
    },
  };
}

// ---------------------------------------------------------------------------------------------- scoring

/** words: how many different forward words the matched concepts rest on (MIN_MATCHES counts these). */
export type Scored = { id: string; score: number; matched: string[]; words?: number };

export type Aliases = Record<string, string[]>;
export type Options = { phonetic?: boolean };

type Concept = { key: string; direct: Matcher[]; phon: PhoneticMatcher | null };

export function scoreAll(text: string, evidence: OfflineEvidence[], aliases: Aliases = {}, opts: Options = {}): Scored[] {
  const usePhonetic = opts.phonetic !== false;
  const t = normalize(text);
  const qTokens = skeletonTokens(t);
  const prepared = evidence.map((e) => {
    // One concept = one vote: spellings and scripts that share a phonetic skeleton (papita / पपीता) are merged.
    const byKey = new Map<string, Concept>();
    for (const raw of [...e.keywords, ...(aliases[e.id] ?? [])]) {
      const norm = normalize(raw).trim();
      const m = matcherFor(raw);
      if (!m) continue;
      const phon = usePhonetic ? phoneticMatcher(norm) : null;
      // A trailing "s" (plural) must not make a second concept: "platelets" and "प्लेटलेट" are one word, one vote.
      let key = phon ? "p:" + (phon.key.length >= 5 ? phon.key.replace(/s$/, "") : phon.key) : m.key;
      // Two spellings whose skeletons are one letter apart (antibiotic / एंटीबायोटिक: ntbtk / ntbytk) match the same
      // forward word through the one-slip rule, so they are one concept too, not two votes for one word.
      if (phon && !byKey.has(key)) {
        const near = [...byKey.keys()].find((k) => k.startsWith("p:") && !k.includes(" ") && !key.includes(" ") && Math.min(k.length, key.length) >= 7 && within1(k, key));
        if (near) key = near;
      }
      const c = byKey.get(key) ?? { key, direct: [], phon };
      c.direct.push(m);
      byKey.set(key, c);
    }
    const anchors = (e.anchors ?? [])
      // An anchor with a number in it ("70 बीमारियाँ", "5जी") has no phonetic twin: the skeleton drops the digits, and
      // "70 बीमारियाँ" would then anchor on any बीमारियों.
      .map((raw) => ({
        m: matcherFor(raw),
        phon: usePhonetic && !/[0-9०-९০-৯]/.test(raw) ? phoneticMatcher(normalize(raw).trim()) : null,
      }))
      .filter((a) => a.m);
    return { id: e.id, concepts: [...byKey.values()], anchors };
  });
  const df = new Map<string, number>();
  for (const p of prepared) for (const c of p.concepts) df.set(c.key, (df.get(c.key) ?? 0) + 1);
  const n = evidence.length;
  return prepared
    .map((p) => {
      const anchored = p.anchors.length === 0 || p.anchors.some((a) => a.m!.test(t) || (a.phon?.test(qTokens) ?? false));
      if (!anchored) return { id: p.id, score: 0, matched: [] as string[] };
      const matched = p.concepts.filter((c) => c.direct.some((m) => m.test(t)) || (c.phon?.test(qTokens) ?? false));
      const score = matched.reduce((sum, c) => sum + Math.log(n / (df.get(c.key) ?? 1)), 0);
      // MIN_MATCHES means two different forward words. A concept that only matches through the one-slip rule, on a
      // word another matched concept already matches exactly ("cancer" is p:knsr, "कैंसर" is p:kjnsr), is the same word.
      const claimed = new Set<number>();
      for (const c of matched) if (c.phon && !c.phon.key.includes(" ")) for (const i of c.phon.exactAt(qTokens)) claimed.add(i);
      const sameWord = (c: Concept) =>
        !c.direct.some((m) => m.test(t)) && !!c.phon && c.phon.exactAt(qTokens).length === 0 && c.phon.slipAt(qTokens).every((i) => claimed.has(i));
      const words = matched.filter((c) => !sameWord(c)).length;
      return { id: p.id, score, matched: matched.map((c) => c.key), words };
    })
    .sort((a, b) => b.score - a.score);
}

export function pickEntries(scored: Scored[]): Scored[] {
  const [top, second] = scored;
  const ok = (x?: Scored) => !!x && x.score >= MIN_SCORE && (x.words ?? x.matched.length) >= MIN_MATCHES;
  if (!top || !ok(top)) return [];
  const out = [top];
  if (second && ok(second) && (top.score - second.score < MIN_MARGIN || second.score >= SECOND_RATIO * top.score)) {
    out.push(second);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------- reply

const WORD: Record<Lang, Record<Exclude<Verdict, "UNVERIFIED" | "TRUE">, string> & { TRUE: string }> = {
  English: { FALSE: "false", MISLEADING: "misleading", TRUE: "accurate" },
  Hinglish: { FALSE: "galat", MISLEADING: "bhramak (adhoora sach)", TRUE: "sahi" },
  Hindi: { FALSE: "ग़लत", MISLEADING: "भ्रामक", TRUE: "सही" },
  Bengali: { FALSE: "ভুল", MISLEADING: "বিভ্রান্তিকর", TRUE: "সঠিক" },
};

/** The kind "couldn't confirm this, please ask a doctor" reply in the forward's language. */
export function unverifiedReply(lang: Lang): string {
  return replyFor(lang, "UNVERIFIED", null);
}

/** The myth and fact an entry's reply uses, in the forward's language when we have them (data/evidence-i18n.json). */
export type EntryText = { myth: string; fact: string };

const OPEN: Record<Lang, string> = {
  English: "Thanks for sharing, I know you care.",
  Hinglish: "Share karne ke liye shukriya, aapki fikar samajh aati hai.",
  Hindi: "साझा करने के लिए शुक्रिया, आपकी परवाह समझ आती है।",
  Bengali: "শেয়ার করার জন্য ধন্যবাদ, আপনার যত্ন বুঝতে পারি।",
};

const TAIL: Record<Lang, string> = {
  English: "If someone is unwell, please see a doctor.",
  Hinglish: "Agar koi bimaar hai toh doctor ko zaroor dikhayein.",
  Hindi: "यदि कोई बीमार है तो कृपया डॉक्टर को दिखाएँ।",
  Bengali: "কেউ অসুস্থ হলে অনুগ্রহ করে ডাক্তার দেখান।",
};

/**
 * Reply that is true whichever way the forward leans: it names the myth the forward touches on and gives the fact,
 * without calling the forward itself false. Used when the direction checker (lib/polarity.ts) thinks the forward
 * already gives correct advice.
 */
export function aboutMythReply(lang: Lang, e: OfflineEvidence, t: EntryText = e): string {
  const head = {
    English: `Thanks for sharing. This message touches on a common health myth. Per ${e.source_org}:`,
    Hinglish: `Share karne ke liye shukriya. Yeh message ek aam health myth se juda hai. ${e.source_org} ke mutabik:`,
    Hindi: `साझा करने के लिए शुक्रिया। यह संदेश एक आम स्वास्थ्य भ्रम से जुड़ा है। ${e.source_org} के अनुसार:`,
    Bengali: `শেয়ার করার জন্য ধন্যবাদ। এই বার্তাটি একটি প্রচলিত স্বাস্থ্য-ভ্রান্তির সঙ্গে জড়িত। ${e.source_org}-এর মতে:`,
  }[lang];
  return `${head}\n\n${t.fact}\n\n${TAIL[lang]}`;
}

/**
 * The usual reply when a forward repeats a myth, built as a "truth sandwich" (Debunking Handbook 2020): a warm
 * opener, the fact first, the myth named once with a clear label and the source's verdict, then what to do.
 * Leading with the fact means the fact, not the myth, is what sticks, and the preview line people see first is true.
 */
export function mythReply(lang: Lang, verdict: Verdict, e: OfflineEvidence, t: EntryText = e): string {
  const w = WORD[lang][verdict as "FALSE" | "MISLEADING" | "TRUE"];
  if (verdict === "TRUE") {
    const head = {
      English: `Thanks for sharing. Per ${e.source_org}, this message is ${w}.`,
      Hinglish: `Share karne ke liye shukriya. ${e.source_org} ke mutabik yeh message ${w} hai.`,
      Hindi: `साझा करने के लिए शुक्रिया। ${e.source_org} के अनुसार यह संदेश ${w} है।`,
      Bengali: `শেয়ার করার জন্য ধন্যবাদ। ${e.source_org}-এর মতে এই বার্তাটি ${w}।`,
    }[lang];
    return `${head}\n\n${t.fact}\n\n${TAIL[lang]}`;
  }
  const myth = {
    English: `Myth: "${t.myth}" Per ${e.source_org}, this is ${w}.`,
    Hinglish: `Myth: "${t.myth}" ${e.source_org} ke mutabik yeh ${w} hai.`,
    Hindi: `भ्रम: "${t.myth}" ${e.source_org} के अनुसार यह ${w} है।`,
    Bengali: `ভ্রান্ত ধারণা: "${t.myth}" ${e.source_org}-এর মতে এটি ${w}।`,
  }[lang];
  return `${OPEN[lang]} ${t.fact}\n\n${myth}\n\n${TAIL[lang]}`;
}

function replyFor(lang: Lang, verdict: Verdict, e: OfflineEvidence | null): string {
  if (verdict === "UNVERIFIED" || !e) {
    return {
      English: "Thanks for caring enough to share this. I couldn't confirm it from trusted health sources, so please check with a doctor before acting on it.",
      Hinglish: "Aapne yeh share kiya, shukriya. Main ise bharosemand health sources se confirm nahi kar paya, isliye kuch bhi karne se pehle doctor se zaroor poochh lein.",
      Hindi: "इसे साझा करने के लिए शुक्रिया। मैं इसे भरोसेमंद स्वास्थ्य स्रोतों से पुष्ट नहीं कर पाया, इसलिए कुछ भी करने से पहले कृपया डॉक्टर से सलाह लें।",
      Bengali: "এটি শেয়ার করার জন্য ধন্যবাদ। বিশ্বস্ত স্বাস্থ্য সূত্র থেকে আমি এটি নিশ্চিত করতে পারিনি, তাই কিছু করার আগে অনুগ্রহ করে ডাক্তারের পরামর্শ নিন।",
    }[lang];
  }
  // offlineCheck itself stays in English; lib/localize.ts swaps in the forward's language where we have it.
  return mythReply(lang, verdict, e);
}

// ---------------------------------------------------------------------------------------------- main

export function offlineCheck(text: string, evidence: OfflineEvidence[], aliases: Aliases = {}, opts: Options = {}): CheckResult {
  const lang = detectLanguage(text);
  const byId = new Map(evidence.map((e) => [e.id, e]));
  const picked = pickEntries(scoreAll(text, evidence, aliases, opts));
  const claims =
    picked.length === 0
      ? [
          {
            claim: "No claim in this forward matches our evidence pack.",
            verdict: "UNVERIFIED" as Verdict,
            explanation:
              "Our evidence pack does not cover this claim, so we can't confirm or deny it. Please check with a doctor.",
            sources: [],
          },
        ]
      : picked.map(({ id }) => {
          const e = byId.get(id)!;
          return {
            claim: e.myth,
            verdict: e.verdict as Verdict,
            explanation: e.fact,
            sources: [{ id, source_org: e.source_org, source_title: e.source_title, source_url: e.source_url }],
          };
        });
  const top = picked.length ? byId.get(picked[0].id)! : null;
  return {
    detected_language: lang,
    claims,
    red_flag: redFlagFor(text, lang),
    reply: replyFor(lang, claims[0].verdict, top),
    mode: "offline",
  };
}
