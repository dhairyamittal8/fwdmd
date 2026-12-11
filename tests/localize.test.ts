import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { offlineCheck, type OfflineEvidence } from "../lib/offline.ts";
import { localize, localizeAiCard, type EvidenceI18n } from "../lib/localize.ts";
import { certify, type Thresholds } from "../lib/certify.ts";
import { wordByDirection, type PolarityModel } from "../lib/polarity.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const evidence: OfflineEvidence[] = read("../data/evidence.json");
const aliases: Record<string, string[]> = read("../data/offline-aliases.json");
const i18n: EvidenceI18n = read("../data/evidence-i18n.json");
const model: PolarityModel = read("../data/polarity-model.json");

const DEV = /[ऀ-ॿ]/;
const BEN = /[ঀ-৿]/;

test("every evidence entry has a Hindi and a Bengali myth and fact, in the right script", () => {
  for (const e of evidence) {
    const t = i18n.entries[e.id];
    assert.ok(t, `missing ${e.id}`);
    for (const [lang, re] of [["Hindi", DEV], ["Bengali", BEN]] as const) {
      const x = t[lang];
      assert.ok(x && x.myth.length > 10 && x.fact.length > 20, `${e.id} ${lang}`);
      assert.match(x.fact, re, `${e.id} ${lang} fact script`);
      assert.match(x.myth, re, `${e.id} ${lang} myth script`);
    }
  }
  assert.deepEqual(Object.keys(i18n.entries).sort(), evidence.map((e) => e.id).sort());
});

test("numbers in a translated fact match the English fact (doses, days, ages)", () => {
  const nums = (s: string) =>
    (s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).match(/\d+/g) ?? [])
      .map(Number)
      .sort((a, b) => a - b);
  for (const e of evidence) {
    for (const lang of ["Hindi", "Bengali", "Hinglish"] as const) {
      assert.deepEqual(nums(i18n.entries[e.id][lang]!.fact), nums(e.fact), `${e.id} ${lang}`);
    }
  }
});

test("a Hindi forward gets its claim, explanation and whole reply in Hindi, fact first", () => {
  const text = "डेंगू में बकरी का दूध पिलाओ, प्लेटलेट बढ़ेंगे";
  const raw = offlineCheck(text, evidence, aliases);
  const out = localize(raw, evidence, i18n);
  const id = raw.claims[0].sources[0].id;
  assert.equal(out.claims[0].explanation, i18n.entries[id].Hindi!.fact);
  assert.equal(out.claims[0].claim, i18n.entries[id].Hindi!.myth);
  assert.equal(out.claims[0].verdict, raw.claims[0].verdict);
  assert.deepEqual(out.claims[0].sources, raw.claims[0].sources);
  assert.ok(!/[a-z]{4,}/.test(out.reply.replace(raw.claims[0].sources[0].source_org, "")), out.reply);
  // The fact comes before the myth, and the myth is named once.
  const fact = out.reply.indexOf(i18n.entries[id].Hindi!.fact);
  const myth = out.reply.indexOf(i18n.entries[id].Hindi!.myth);
  assert.ok(fact > 0 && myth > fact);
  assert.equal(out.reply.split(i18n.entries[id].Hindi!.myth).length, 2);
});

test("a Bengali forward gets a Bengali reply", () => {
  const out = localize(offlineCheck("ডেঙ্গুতে ছাগলের দুধ খান, প্লেটলেট বাড়ে", evidence, aliases), evidence, i18n);
  assert.match(out.reply, BEN);
  assert.match(out.claims[0].explanation, BEN);
});

test("English keeps the English fact; the reply still leads with it", () => {
  const raw = offlineCheck("Papaya leaf juice cures dengue in 2 days, share with everyone", evidence, aliases);
  const out = localize(raw, evidence, i18n);
  assert.equal(out.reply, raw.reply);
  assert.ok(out.reply.indexOf(raw.claims[0].explanation) < out.reply.indexOf("Myth:"));
});

test("every entry has a Hinglish myth and fact in Roman letters", () => {
  for (const e of evidence) {
    const x = i18n.entries[e.id].Hinglish;
    assert.ok(x && x.myth.length > 10 && x.fact.length > 20, `${e.id} Hinglish`);
    assert.doesNotMatch(x.myth + x.fact, /[^\x00-\x7F]/, `${e.id} Hinglish should be plain Roman text`);
    assert.notEqual(x.fact, e.fact, `${e.id} Hinglish fact is still English`);
  }
});

test("a Hinglish forward gets the Roman Hindi fact first, then the myth once", () => {
  const raw = offlineCheck("dengue mein papite ke patte ka juice piyo, platelets badh jayenge", evidence, aliases);
  assert.equal(raw.detected_language, "Hinglish");
  const out = localize(raw, evidence, i18n);
  const t = i18n.entries[raw.claims[0].sources[0].id].Hinglish!;
  assert.equal(out.claims[0].explanation, t.fact);
  const fact = out.reply.indexOf(t.fact);
  const myth = out.reply.indexOf(t.myth);
  assert.ok(fact > 0 && myth > fact, out.reply);
  assert.equal(out.reply.split(t.myth).length, 2);
});

test("a held-back forward keeps its 'couldn't confirm' reply", () => {
  const text = "डेंगू में बकरी का दूध पिलाओ, प्लेटलेट बढ़ेंगे";
  const th = { offline: { "0.05": { Hindi: 1e9 } } } as unknown as Thresholds;
  const held = certify(offlineCheck(text, evidence, aliases), text, "offline", th, evidence, aliases);
  assert.equal(held.certified?.abstained, true);
  assert.equal(localize(held, evidence, i18n).reply, held.reply);
});

test("a softened reply in Hindi gives the Hindi fact and does not call the forward false", () => {
  const text = "पपीते के पत्ते का रस डेंगू ठीक नहीं करता। डॉक्टर को दिखाएँ और प्लेटलेट की जाँच कराएँ।";
  const raw = offlineCheck(text, evidence, aliases);
  assert.notEqual(raw.claims[0].verdict, "UNVERIFIED");
  const soft = wordByDirection(raw, text, { ...model, gate: 1 }, evidence);
  const out = localize(soft, evidence, i18n);
  const id = soft.claims.find((c) => c.verdict !== "UNVERIFIED")!.sources[0].id;
  assert.ok(out.reply.includes(i18n.entries[id].Hindi!.fact));
  assert.ok(!out.reply.includes("ग़लत"));
});

test("AI answers are left alone", () => {
  const r = { ...offlineCheck("डेंगू में बकरी का दूध पिलाओ", evidence, aliases), mode: "ai" as const };
  assert.equal(localize(r, evidence, i18n), r);
});

test("an AI answer to a Hindi forward shows the cited entry's Hindi myth and fact on the card", () => {
  const base = offlineCheck("डेंगू में बकरी का दूध पिलाओ, प्लेटलेट बढ़ेंगे", evidence, aliases);
  const id = base.claims[0].sources[0].id;
  const r = {
    ...base,
    mode: "ai" as const,
    detected_language: "Hindi",
    reply: "model reply",
    claims: [
      { ...base.claims[0], verdict: "FALSE" as const, claim: "Goat milk raises platelets", explanation: "English" },
      { ...base.claims[0], verdict: "TRUE" as const, claim: "See a doctor for dengue", explanation: "English" },
      { ...base.claims[0], verdict: "UNVERIFIED" as const, claim: "Something else", explanation: "English", sources: [] },
    ],
  };
  const out = localizeAiCard(r, i18n);
  assert.equal(out.claims[0].claim, i18n.entries[id].Hindi!.myth);
  assert.equal(out.claims[0].explanation, i18n.entries[id].Hindi!.fact);
  assert.equal(out.claims[1].claim, "See a doctor for dengue");
  assert.equal(out.claims[1].explanation, i18n.entries[id].Hindi!.fact);
  assert.deepEqual(out.claims[2], r.claims[2]);
  assert.equal(out.reply, "model reply");
  assert.deepEqual(out.claims.map((c) => c.verdict), ["FALSE", "TRUE", "UNVERIFIED"]);
});

test("an AI answer to an English or other-language forward is left alone", () => {
  const base = { ...offlineCheck("Goat milk cures dengue", evidence, aliases), mode: "ai" as const };
  assert.equal(localizeAiCard({ ...base, detected_language: "English" }, i18n).claims, base.claims);
  assert.equal(localizeAiCard({ ...base, detected_language: "Tamil" }, i18n).claims, base.claims);
  const off = offlineCheck("डेंगू में बकरी का दूध पिलाओ", evidence, aliases);
  assert.equal(localizeAiCard(off, i18n), off);
});
