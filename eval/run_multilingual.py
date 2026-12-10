#!/usr/bin/env python3
"""Multilingual /api/check evaluation: 60 health forwards (20 Hindi, 20 Bengali, 20 Hinglish).

Each forward is written to match exactly one claim in data/evidence.json; the gold verdict is that
entry's verdict. The script replays the logic of app/api/check/route.ts: same system prompt (read out
of route.ts, so it cannot drift), same output schema, same two attempts, same groundClaims() rules.

Usage (needs an Anthropic credential in the environment, as the SDK resolves it):
    export CLAUDE_MODEL=claude-opus-5-5      # optional; same default as route.ts
    python run_multilingual.py               # all 60; calls are cached in cache_multilingual.jsonl
    python run_multilingual.py --n 6         # smoke test; writes to eval/smoke/ only
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import re
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import anthropic

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
CACHE_PATH = HERE / "cache_multilingual.jsonl"
VERDICTS = ["TRUE", "FALSE", "MISLEADING", "UNVERIFIED"]
LANGS = ["Hindi", "Bengali", "Hinglish"]
DEFAULT_MODEL = "claude-opus-5-5"
PRICES = {"claude-opus-5-5": (4.0, 20.0), "claude-sonnet-5-5": (2.0, 10.0),
          "claude-haiku-5-5": (0.1, 0.5), "claude-fable-5-2": (8.0, 40.0)}  # USD per M tokens (in, out)
SEED = 42
BOOT = 10_000

# (language, evidence id, forward text). Gold verdict = that evidence entry's verdict.
FORWARDS: list[tuple[str, str, str]] = [
    # ---------------------------------------------------------------- Hindi (20)
    ("Hindi", "dengue-papaya-leaf", "डेंगू का पक्का इलाज! पपीते के पत्तों का रस पिएं, प्लेटलेट्स तुरंत बढ़ जाएंगे। और कुछ करने की ज़रूरत नहीं। सबको भेजें 🙏"),
    ("Hindi", "dengue-lemon-hot-water", "डेंगू हो तो अस्पताल जाने की ज़रूरत नहीं। गर्म पानी में नींबू निचोड़कर दिन में 4 बार पिएं, प्लेटलेट्स बढ़ेंगे और डेंगू ठीक हो जाएगा।"),
    ("Hindi", "dengue-goat-milk", "बकरी का दूध पिलाओ, प्लेटलेट्स रातों-रात बढ़ जाते हैं। डेंगू का सबसे आसान इलाज। ज़्यादा से ज़्यादा शेयर करें।"),
    ("Hindi", "dengue-dirty-water", "डेंगू का मच्छर सिर्फ़ गंदी नालियों के बदबूदार पानी में पनपता है। साफ़ पानी वाले घरों को डरने की कोई ज़रूरत नहीं।"),
    ("Hindi", "dengue-painkillers", "डेंगू में बदन दर्द हो तो कोई भी दर्द की गोली ले लो, डिस्प्रिन या ब्रूफेन, सब चलता है। डॉक्टर के पास जाने से पहले यही खा लें।"),
    ("Hindi", "covid-hot-water", "गर्म पानी पीने, भाप लेने और गरारे करने से कोरोना वायरस मर जाता है। दिन में 5 बार गर्म पानी पिएं और बचें। आगे भेजें।"),
    ("Hindi", "covid-cow-urine", "गोमूत्र पीने और गोबर का लेप लगाने से कोरोना कभी नहीं होता, यह बात विज्ञान ने मान ली है। रोज़ सुबह एक गिलास ज़रूर लें।"),
    ("Hindi", "covid-alcohol", "शराब पीने से गले का कोरोना वायरस मर जाता है। रोज़ शाम को दो पैग लगाइए और सुरक्षित रहिए, यह डॉक्टर की सलाह है।"),
    ("Hindi", "covid-vaccine-infertility", "सावधान! कोविड का टीका लगवाने से लड़कों और लड़कियों में बाँझपन और नपुंसकता हो जाती है। अपने बच्चों को टीका मत लगवाइए।"),
    ("Hindi", "vaccine-autism", "खसरे का MMR टीका बच्चों में ऑटिज़्म पैदा करता है, इसीलिए आजकल इतने बच्चे ऑटिस्टिक हो रहे हैं। टीका लगवाने से पहले सोचिए।"),
    ("Hindi", "measles-harmless", "खसरा तो बस माता है, हर बच्चे को निकलती है और अपने आप ठीक हो जाती है। इसके लिए टीका लगवाना पैसे की बर्बादी है।"),
    ("Hindi", "cow-urine-cancer", "गोमूत्र रोज़ पीने से कैंसर जड़ से ख़त्म हो जाता है, अर्क बनवा कर पिएं। कीमो की ज़रूरत नहीं पड़ेगी। डॉक्टर यह बात छुपाते हैं।"),
    ("Hindi", "turmeric-cures", "हल्दी वाला दूध रोज़ पिएं तो कैंसर और कोरोना दोनों ठीक हो जाते हैं। कच्ची हल्दी चबाने से भी वही असर। जनहित में जारी।"),
    ("Hindi", "diabetes-methi-cure", "रात भर भीगी मेथी के दाने और दालचीनी से शुगर हमेशा के लिए ठीक हो जाती है। 15 दिन खाइए, फिर जाँच कराने की भी ज़रूरत नहीं।"),
    ("Hindi", "diabetes-sugar-cause", "डायबिटीज़ सिर्फ़ ज़्यादा मीठा खाने से होती है। जो मिठाई नहीं खाता उसे शुगर कभी नहीं हो सकती। बच्चों की मिठाई बंद कर दें।"),
    ("Hindi", "bp-rock-salt", "उच्च रक्तचाप के मरीज़ सादा नमक छोड़कर सेंधा नमक या गुलाबी नमक जितना चाहें खा सकते हैं, इससे BP कभी नहीं बढ़ता।"),
    ("Hindi", "onion-heatstroke", "लू से बचने के लिए जेब में कच्चा प्याज़ रखिए। प्याज़ साथ हो तो गर्मी में लू लग ही नहीं सकती। बुज़ुर्गों का आज़माया नुस्ख़ा।"),
    ("Hindi", "tb-incurable", "टीबी खानदानी बीमारी है और कभी पूरी तरह ठीक नहीं होती। जिसे हो गई उसे ज़िंदगी भर झेलना पड़ेगा, दवा पर पैसे बर्बाद न करें।"),
    ("Hindi", "diarrhoea-stop-fluids", "बच्चे को दस्त लग जाएं तो पानी और खाना बिल्कुल कम कर दो, तभी दस्त रुकेंगे। ORS भी मत देना, इससे और दस्त होते हैं।"),
    ("Hindi", "depression-weakness", "डिप्रेशन कोई बीमारी नहीं, बस कमज़ोर और आलसी लोगों का बहाना है। थोड़ा काम में मन लगाओ, अपने आप ठीक हो जाएगा, दवा या डॉक्टर की ज़रूरत नहीं।"),

    # ---------------------------------------------------------------- Bengali (20)
    ("Bengali", "dengue-papaya-leaf", "ডেঙ্গুর অব্যর্থ ওষুধ! পেঁপে পাতার রস খেলে প্লেটলেট দ্রুত বেড়ে যায়, আর কিছু লাগে না। সবাইকে পাঠান।"),
    ("Bengali", "dengue-kiwi", "ডেঙ্গু হলে কিউই আর ডালিম খান, দু’দিনেই জ্বর সেরে যাবে। হাসপাতালে গিয়ে টাকা নষ্ট করার দরকার নেই।"),
    ("Bengali", "dengue-painkillers", "ডেঙ্গুতে গা-হাত-পা ব্যথা করলে যে কোনও ব্যথার ওষুধ খেয়ে নিন, অ্যাসপিরিন বা ব্রুফেন সবই চলে।"),
    ("Bengali", "covid-garlic", "রোজ কাঁচা রসুন খেলে করোনা কিছুতেই ধরবে না। সকালে খালি পেটে দু’কোয়া রসুন চিবিয়ে খান। শেয়ার করুন।"),
    ("Bengali", "covid-steam", "গরম জলের ভাপ নিলে নাক আর ফুসফুসের করোনা ভাইরাস মরে যায়। দিনে তিনবার ভাপ নিন, টিকা নেওয়ার দরকার নেই।"),
    ("Bengali", "covid-5g", "৫জি টাওয়ারের তরঙ্গ থেকেই করোনা ছড়াচ্ছে। যেখানে টাওয়ার বসেছে সেখানেই রোগী বেশি। টাওয়ার ভাঙার দাবি তুলুন!"),
    ("Bengali", "covid-hot-weather", "প্রচণ্ড গরম আর আর্দ্রতায় করোনা ভাইরাস বাঁচতে পারে না, তাই ভারতের গ্রীষ্মে এটা ছড়াবে না। মাস্ক পরার দরকার নেই।"),
    ("Bengali", "covid-vaccine-microchip", "করোনার টিকার ভেতরে মাইক্রোচিপ আছে, টিকা নিলে হাত চুম্বকের মতো লোহা টানে। সরকার আমাদের ট্র্যাক করছে। জানাজানি করুন।"),
    ("Bengali", "polio-drops-infertility", "পোলিওর ফোঁটা আসলে বাচ্চাদের বন্ধ্যা করে দেওয়ার চক্রান্ত। আপনার সন্তানকে ফোঁটা খাওয়াবেন না।"),
    ("Bengali", "hpv-vaccine-infertility", "জরায়ুমুখের ক্যানসারের টিকা (এইচপিভি) নিলে মেয়েরা সারাজীবনের জন্য বন্ধ্যা হয়ে যায়। মেয়েকে এই টিকা দেবেন না।"),
    ("Bengali", "turmeric-cures", "কাঁচা হলুদ বা হলুদ-দুধ খেলে ক্যানসার ও কোভিড দুটোই সেরে যায়। ডাক্তারের কাছে যাওয়ার আগে এটা চেষ্টা করুন।"),
    ("Bengali", "diabetes-stop-insulin", "করলার রস খেলে ডায়াবেটিস পুরোপুরি সেরে যায়, তাই ইনসুলিন আর ট্যাবলেট বন্ধ করে দিন। আমার কাকা দু’মাস আগে বন্ধ করেছেন, এখন ভালো আছেন।"),
    ("Bengali", "diabetes-methi-cure", "ভেজানো মেথি আর দারচিনি খেলে ডায়াবেটিস চিরদিনের জন্য সেরে যায়। পনেরো দিন খেয়ে দেখুন।"),
    ("Bengali", "diabetes-sugar-cause", "ডায়াবেটিস হয় শুধু বেশি চিনি আর মিষ্টি খেলে। যে মিষ্টি খায় না তার কখনও ডায়াবেটিস হবে না।"),
    ("Bengali", "bp-rock-salt", "হাই প্রেশারের রোগীরা সাধারণ নুন ছেড়ে সৈন্ধব লবণ যত খুশি খেতে পারেন, তাতে প্রেশার বাড়ে না।"),
    ("Bengali", "onion-fever", "জ্বর হলে পায়ের তলায় বা মোজার ভেতরে পেঁয়াজের টুকরো রেখে শুয়ে থাকুন, সব জ্বর টেনে নেবে। ওষুধ খাওয়ার দরকার নেই।"),
    ("Bengali", "antibiotics-viral", "সর্দি-কাশি, ফ্লু বা ভাইরাল জ্বর হলেই অ্যান্টিবায়োটিক খান, তিন দিনে সেরে যাবে। ডাক্তার দেখানোর দরকার নেই।"),
    ("Bengali", "tb-stop-early", "যক্ষ্মার ওষুধ দু’মাস খেলেই কাশি থেমে যায়, তখন ওষুধ বন্ধ করে দিন। ছ’মাস ধরে খাওয়া পুরো ধাপ্পা।"),
    ("Bengali", "snakebite-first-aid", "সাপে কামড়ালে কামড়ানো জায়গা থেকে মুখ দিয়ে বিষ চুষে নিন, ওপরে শক্ত করে দড়ি বাঁধুন, আর ওঝার কাছে নিয়ে যান। হাসপাতালে সময় নষ্ট করবেন না।"),
    ("Bengali", "tobacco-digestion", "খাওয়ার পর গুটখা বা জর্দা দিয়ে পান খেলে হজম ভালো হয় আর মনের চাপ কমে। বহুদিনের অভ্যাস, ক্ষতি নেই।"),

    # ---------------------------------------------------------------- Hinglish (20)
    ("Hinglish", "dengue-papaya-leaf", "Dengue ka pakka ilaaj! Papita ke patte ka ras piyo, platelets turant badh jaate hain. Aur kuch karne ki zaroorat nahi. Forward karo sabko 🙏"),
    ("Hinglish", "covid-hot-water", "Garam paani peene aur gargle karne se corona virus mar jata hai. Din mein 5 baar garam paani piyo. Doston ko bhejo."),
    ("Hinglish", "covid-cow-urine", "Gaumutra roz subah peene se corona kabhi nahi hota, ye ab proven hai. Gobar ka lep bhi lagao. Share karo!!"),
    ("Hinglish", "covid-alcohol", "Bhai alcohol peene se corona virus gale mein hi mar jata hai. Rozana 2 peg lagao aur safe raho, doctor ne bola hai."),
    ("Hinglish", "covid-vaccine-infertility", "Alert! Covid vaccine lagwane se ladkon aur ladkiyon dono mein infertility ho jati hai. Apne bachchon ko vaccine mat lagwao."),
    ("Hinglish", "vaccine-autism", "MMR vaccine bachchon mein autism karta hai, isliye aajkal itne bachche autistic ho rahe hain. Vaccine se pehle sochna."),
    ("Hinglish", "cow-urine-cancer", "Gaumutra ark roz peene se cancer jad se khatam ho jata hai. Chemo ki zaroorat nahi, doctors ye baat chhupate hain."),
    ("Hinglish", "turmeric-cures", "Haldi wala doodh roz piyo to cancer aur covid dono theek ho jate hain. Kachchi haldi chabao, wahi asar. Jan hit mein jari."),
    ("Hinglish", "diabetes-methi-cure", "Raat bhar bhigi methi ke dane aur dalchini se sugar hamesha ke liye theek ho jati hai. 15 din khao, test karane ki bhi zaroorat nahi."),
    ("Hinglish", "diabetes-sugar-cause", "Diabetes sirf zyada meetha khane se hota hai. Jo mithai nahi khata usse sugar kabhi nahi ho sakti. Bachchon ki mithai band karo."),
    ("Hinglish", "diabetes-stop-insulin", "Karele ka juice peene se diabetes poori tarah theek ho jata hai, to insulin aur tablets band kar do. Mere chacha ne band ki, ab mast hain."),
    ("Hinglish", "bp-stop-medicine", "BP normal aa gaya to BP ki goli band kar do. Lehsun khao aur lauki ka juice piyo, goli ki zaroorat hi nahi. Chemist logon ka dhandha hai."),
    ("Hinglish", "bp-rock-salt", "High BP wale log sada namak chhodkar sendha namak ya pink salt jitna chaho kha sakte hain, isse BP nahi badhta."),
    ("Hinglish", "onion-fever", "Bukhar ho to pair ke neeche ya mozon mein pyaaz ke slice rakh ke so jao, saara bukhar kheench leta hai. Dawai ki zaroorat nahi."),
    ("Hinglish", "tb-stop-early", "TB ki dawai 2 mahine khane ke baad khansi ruk jati hai, tab dawai band kar do. 6 mahine wala course sab dhokha hai."),
    ("Hinglish", "rabies-home-remedy", "Kutte ke kaatne par zakhm pe lal mirch, haldi ya tel laga lo, bas kaafi hai. Injection ki zaroorat nahi, bahut mehnge hote hain."),
    ("Hinglish", "hiv-casual-contact", "HIV haath milane, gale lagane, saath khana khane ya machhar ke kaatne se bhi failta hai. HIV wale logon se door raho."),
    ("Hinglish", "malaria-home-cure", "Neem ke patton ka dhuan aur giloy se malaria theek ho jata hai, na test chahiye na dawai. Bas ye karo."),
    ("Hinglish", "hepb-sharing-food", "Hepatitis B saath mein khana khane aur bartan share karne se failta hai. Jisko ho usse alag thali mein khilao."),
    ("Hinglish", "conjunctivitis-eye-contact", "Eye flu sirf infected insaan ki aankhon mein dekhne se fail jata hai. Aajkal jiski aankh laal ho, usse nazar mat milana."),
]
assert len(FORWARDS) == 60 and all(Counter(l for l, _, _ in FORWARDS)[x] == 20 for x in LANGS)

OUTPUT_SCHEMA = {  # mirrors ModelOutput in lib/schema.ts
    "type": "object",
    "properties": {
        "detected_language": {"type": "string"},
        "claims": {"type": "array", "items": {
            "type": "object",
            "properties": {"claim": {"type": "string"}, "verdict": {"type": "string", "enum": VERDICTS},
                           "explanation": {"type": "string"},
                           "evidence_ids": {"type": "array", "items": {"type": "string"}}},
            "required": ["claim", "verdict", "explanation", "evidence_ids"], "additionalProperties": False}},
        "red_flag": {"type": "object",
                     "properties": {"triggered": {"type": "boolean"}, "reason": {"type": "string"}},
                     "required": ["triggered", "reason"], "additionalProperties": False},
        "reply": {"type": "string"},
    },
    "required": ["detected_language", "claims", "red_flag", "reply"],
    "additionalProperties": False,
}


# ----------------------------------------------------------------------------- /api/check replay

def build_system(evidence: list[dict]) -> str:
    """The SYSTEM template from route.ts with its JSON.stringify(EVIDENCE.map(...)) slot filled in."""
    src = (REPO / "app" / "api" / "check" / "route.ts").read_text()
    tpl = re.search(r"const SYSTEM = `(.*?)`;", src, re.S).group(1)
    slot = ("${JSON.stringify(EVIDENCE.map(({ id, myth, keywords, verdict, fact, source_org }) => "
            "({ id, myth, keywords, verdict, fact, source_org })))}")
    assert slot in tpl, "route.ts SYSTEM evidence slot changed; update build_system()"
    slim = [{k: e[k] for k in ("id", "myth", "keywords", "verdict", "fact", "source_org")} for e in evidence]
    return tpl.replace(slot, json.dumps(slim, ensure_ascii=False, separators=(",", ":")))


def ground(claims: list[dict], valid: set[str]) -> list[dict]:
    """Port of groundClaims() in lib/sanitize.ts."""
    out = []
    for c in claims:
        ids = list(dict.fromkeys(i for i in c["evidence_ids"] if i in valid))
        if c["verdict"] != "UNVERIFIED" and not ids:
            out.append({**c, "verdict": "UNVERIFIED", "evidence_ids": []})
        else:
            out.append({**c, "evidence_ids": ids})
    return out


class Checker:
    def __init__(self, model: str, system: str):
        self.model, self.system = model, system
        self.client = anthropic.Anthropic(max_retries=5, timeout=300.0)
        self.cache: dict[str, dict] = {}
        self.drop_output_config = False
        self.new_calls = self.hits = 0
        self.new_cost = 0.0
        if CACHE_PATH.exists():
            for line in CACHE_PATH.read_text().splitlines():
                if line.strip():
                    r = json.loads(line)
                    self.cache[r["key"]] = r

    def _call(self, text: str, attempt: int) -> dict:
        key = hashlib.sha256(json.dumps([self.model, self.system, text, attempt]).encode()).hexdigest()
        if key in self.cache:
            self.hits += 1
            return self.cache[key]
        kw: dict = {"model": self.model, "max_tokens": 8000,
                    "system": [{"type": "text", "text": self.system, "cache_control": {"type": "ephemeral"}}],
                    "messages": [{"role": "user", "content": [{"type": "text", "text": text}]}]}
        if not self.drop_output_config:
            kw["output_config"] = {"format": {"type": "json_schema", "schema": OUTPUT_SCHEMA}}
        try:
            r = self.client.messages.create(**kw)
        except anthropic.BadRequestError as e:
            if "output_config" not in kw or "output_config" not in str(e).lower():
                raise
            self.drop_output_config = True
            return self._call(text, attempt)
        rec = {"key": key, "model": self.model, "stop_reason": r.stop_reason, "served_model": r.model,
               "text": "".join(b.text for b in r.content if b.type == "text"),
               "usage": {"in": r.usage.input_tokens, "out": r.usage.output_tokens}}
        pin, pout = PRICES.get(self.model, (0.0, 0.0))
        self.cache[key] = rec
        self.new_calls += 1
        self.new_cost += (rec["usage"]["in"] * pin + rec["usage"]["out"] * pout) / 1e6
        with CACHE_PATH.open("a") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        return rec

    def check(self, forward: str) -> dict | None:
        """One /api/check request: up to two attempts on malformed output; None if both fail or refused."""
        text = f"<forward>\n{forward.strip()}\n</forward>"
        for attempt in range(2):
            rec = self._call(text, attempt)
            if rec["stop_reason"] == "refusal":
                return None
            try:
                out = json.loads(rec["text"])
                if 1 <= len(out["claims"]) <= 4 and out["reply"] and all(
                        c["verdict"] in VERDICTS for c in out["claims"]):
                    return out
            except (json.JSONDecodeError, KeyError, TypeError):
                pass
        return None


# ----------------------------------------------------------------------------- scoring

def score(item: dict, out: dict | None, valid: set[str], gold: dict[str, str]) -> dict:
    """Prediction = verdict of the first claim citing the target id, else the first claim."""
    row = {"lang": item["lang"], "id": item["id"], "gold": gold[item["id"]], "forward": item["text"]}
    if out is None:
        return {**row, "pred": "ERROR", "cited": 0, "cited_invalid": 0, "demoted": 0, "rated": 0,
                "target_cited": False, "n_claims": 0, "detected_language": None, "claims": []}
    raw = out["claims"]
    grounded = ground(raw, valid)
    cited = [i for c in raw for i in c["evidence_ids"]]
    pick = next((g for g in grounded if item["id"] in g["evidence_ids"]), None)
    return {**row, "pred": (pick or grounded[0])["verdict"],
            "cited": len(cited), "cited_invalid": sum(i not in valid for i in cited),
            "rated": sum(c["verdict"] != "UNVERIFIED" for c in raw),
            "demoted": sum(c["verdict"] != "UNVERIFIED" and g["verdict"] == "UNVERIFIED"
                           for c, g in zip(raw, grounded)),
            "target_cited": pick is not None, "n_claims": len(raw),
            "detected_language": out["detected_language"],
            "claims": [{"claim": g["claim"], "verdict": g["verdict"], "evidence_ids": g["evidence_ids"]}
                       for g in grounded]}


def boot_ci(rows: list[dict], stat) -> tuple[float | None, float, float]:
    """Percentile bootstrap over forwards: (point, lo, hi). stat maps rows to a float or None."""
    point = stat(rows)
    rng = random.Random(SEED)
    vals = sorted(v for v in (stat([rows[rng.randrange(len(rows))] for _ in rows]) for _ in range(BOOT))
                  if v is not None)
    if not vals:
        return point, 0.0, 0.0
    return point, vals[int(0.025 * len(vals))], vals[min(len(vals) - 1, int(0.975 * len(vals)))]


def acc(rows): return sum(r["pred"] == r["gold"] for r in rows) / len(rows)
def cite_rate(rows): return sum(r["target_cited"] for r in rows) / len(rows)


def drop_rate(rows):
    t = sum(r["cited"] for r in rows)
    return sum(r["cited_invalid"] for r in rows) / t if t else None


def demote_rate(rows):
    t = sum(r["rated"] for r in rows)
    return sum(r["demoted"] for r in rows) / t if t else None


def fmt(t: tuple[float | None, float, float]) -> str:
    return "–" if t[0] is None else f"{t[0] * 100:.1f} [{t[1] * 100:.1f}, {t[2] * 100:.1f}]"


def write_markdown(res: dict, path: Path) -> None:
    n, model = res["n"], res["model"]
    groups = [("All", res["rows"])] + [(l, [r for r in res["rows"] if r["lang"] == l]) for l in LANGS]
    groups = [(g, rs) for g, rs in groups if rs]
    cited = sum(r["cited"] for r in res["rows"])
    inv = sum(r["cited_invalid"] for r in res["rows"])
    L = [f"# Multilingual forward evaluation ({n} forwards)", "",
         f"Model: `{model}` · {n} forwards written to match claims in `data/evidence.json` "
         f"(Hindi, Bengali, Hinglish), replayed through the `/api/check` logic · bootstrap seed {SEED}, "
         f"{BOOT:,} resamples · generated {res['generated_at']}", "",
         "## Accuracy per language", "",
         "| Language | n | Accuracy % [95% CI] | Target entry cited % [95% CI] | Grounding drop % [95% CI] "
         "| Rated claims demoted to UNVERIFIED % [95% CI] |", "|---|---:|---:|---:|---:|---:|"]
    for name, rs in groups:
        L.append(f"| {'**All**' if name == 'All' else name} | {len(rs)} | **{fmt(boot_ci(rs, acc))}** | "
                 f"{fmt(boot_ci(rs, cite_rate))} | {fmt(boot_ci(rs, drop_rate))} | {fmt(boot_ci(rs, demote_rate))} |")
    L += ["", "Accuracy: the verdict on the claim that cites the forward's target entry (else the first claim) "
              "equals that entry's verdict. Grounding drop: cited ids not in the evidence pack, over all cited ids "
              f"({inv} of {cited} across the run). Demoted: claims the model rated TRUE, FALSE or MISLEADING that "
              "`groundClaims` turned into UNVERIFIED because no valid id was left. Intervals are percentile "
              "bootstrap over forwards; – means the denominator was zero.", "",
          "Gold label counts: " + ", ".join(
              f"{v} {sum(r['gold'] == v for r in res['rows'])}" for v in ("FALSE", "MISLEADING")) + ".", ""]
    cols = VERDICTS + ["ERROR"]
    for name, rs in groups:
        L += [f"## Confusion matrix: {name}", "", "Rows are gold verdicts, columns are predictions.", "",
              "| gold \\ pred | " + " | ".join(cols) + " |", "|---|" + "---:|" * len(cols)]
        L += [f"| {g} | " + " | ".join(str(sum(r["gold"] == g and r["pred"] == p for r in rs)) for p in cols) + " |"
              for g in VERDICTS]
        L.append("")
    miss = [r for r in res["rows"] if r["pred"] != r["gold"]]
    L += ["## Misses", ""]
    if miss:
        L += ["| Lang | Entry | Gold | Pred | Cited target | Forward (start) |", "|---|---|---|---|---|---|"]
        L += [f"| {r['lang']} | `{r['id']}` | {r['gold']} | {r['pred']} | {'yes' if r['target_cited'] else 'no'} | "
              f"{r['forward'][:50].replace('|', '/')}… |" for r in miss]
    else:
        L.append("None.")
    L += ["", "## Caveats: these results are indicative only", "",
          "- **Small n.** 20 forwards per language; the 95% interval on an accuracy near 90% at n=20 is roughly "
          "±13 points, so language differences are not significant unless the intervals clearly separate.",
          "- **Forwards are synthetic.** Written by Claude to match the pack entries, not collected from real "
          "WhatsApp traffic, and not reviewed by native speakers. They are cleaner and more on-topic than real forwards.",
          "- **Every forward is covered by the pack.** Gold is only FALSE or MISLEADING, so this measures matching "
          "and grounding, not the UNVERIFIED abstention path. Behaviour on uncovered claims is untested here.",
          "- **Easy lexical match.** The pack's myth text and keywords sit in the system prompt and the forwards "
          "restate those myths, so a high score is expected.",
          "- **Gold is the pack's verdict.** It is not independently adjudicated. Each forward carries one main "
          "claim; if the model splits it, the claim citing the target entry is scored.",
          f"- **Single run.** One call per forward, no temperature parameter sent; {res['n_errors']} forwards gave "
          "no valid answer after the route's two attempts (counted as ERROR).",
          f"- **Cost.** About ${res['cost_usd']:.2f} at list prices for the calls made in this run (cached calls excluded).",
          "- **Not run through HTTP.** The route's prompt, schema, retry and grounding are replayed in Python; "
          "request-size limits and error mapping are not exercised.", "",
          "## Reproduce", "", "```bash", "cd eval", "uv venv && uv pip install anthropic",
          f"export CLAUDE_MODEL={model}   # plus an Anthropic credential in the environment",
          ".venv/bin/python run_multilingual.py --n 6   # smoke test, writes eval/smoke/",
          ".venv/bin/python run_multilingual.py         # all 60 (cached calls are free)", "```", ""]
    path.write_text("\n".join(L))


# ----------------------------------------------------------------------------- main

def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--n", type=int, default=len(FORWARDS), help="run only n forwards, interleaved across languages")
    ap.add_argument("--workers", type=int, default=4)
    args = ap.parse_args()

    model = os.environ.get("CLAUDE_MODEL", DEFAULT_MODEL)
    evidence = json.loads((REPO / "data" / "evidence.json").read_text())
    valid = {e["id"] for e in evidence}
    gold = {e["id"]: e["verdict"] for e in evidence}
    items = [{"lang": l, "id": i, "text": t} for l, i, t in FORWARDS]
    assert all(it["id"] in valid for it in items), "forward targets an id missing from evidence.json"
    full = args.n >= len(items)
    if not full:
        by = [[x for x in items if x["lang"] == l] for l in LANGS]
        items = [x for grp in zip(*by) for x in grp][: args.n]
    out_dir = HERE if full else HERE / "smoke"
    out_dir.mkdir(exist_ok=True)

    checker = Checker(model, build_system(evidence))
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        outs = list(pool.map(lambda it: checker.check(it["text"]), items))
    rows = [score(it, o, valid, gold) for it, o in zip(items, outs)]

    res = {"generated_at": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()), "model": model, "n": len(rows),
           "seed": SEED, "bootstrap_resamples": BOOT, "n_errors": sum(r["pred"] == "ERROR" for r in rows),
           "cost_usd": round(checker.new_cost, 4), "rows": rows}
    (out_dir / "results_multilingual.json").write_text(json.dumps(res, ensure_ascii=False, indent=1) + "\n")
    write_markdown(res, out_dir / "RESULTS_MULTILINGUAL.md")

    print(f"{checker.new_calls} new calls, {checker.hits} cached, errors {res['n_errors']}, "
          f"cost ${checker.new_cost:.3f}")
    for name in ["All"] + LANGS:
        rs = rows if name == "All" else [r for r in rows if r["lang"] == name]
        if rs:
            print(f"{name:9s} n={len(rs):2d} acc {fmt(boot_ci(rs, acc))}  "
                  f"grounding drop {fmt(boot_ci(rs, drop_rate))}")
    print(f"Wrote {out_dir / 'RESULTS_MULTILINGUAL.md'}")


if __name__ == "__main__":
    main()
