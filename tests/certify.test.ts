import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { offlineCheck, type OfflineEvidence } from "../lib/offline.ts";
import { certify, cutoffFor, answerConfidence, tableFor, type Thresholds } from "../lib/certify.ts";
import type { PolarityModel } from "../lib/polarity.ts";
import type { CheckResult } from "../lib/schema.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const evidence: OfflineEvidence[] = read("../data/evidence.json");
const aliases: Record<string, string[]> = read("../data/offline-aliases.json");
const shipped: Thresholds = read("../data/certified-thresholds.json");
const polarity: PolarityModel = read("../data/polarity-model.json");

const th: Thresholds = {
  offline: { "0.05": { All: 3, Hindi: 100, Bengali: "never", Hinglish: null, English: null } },
  claude: { "0.05": { All: 0, Hindi: 0 } },
  gemini: { "0.05": {} },
};

test("cutoffFor uses the language's own cutoff, then the pooled one, then never answers", () => {
  assert.deepEqual(cutoffFor(th, "offline", "Hindi"), { cutoff: 100, scope: "language" });
  assert.deepEqual(cutoffFor(th, "offline", "Bengali"), { cutoff: Infinity, scope: "language" });
  assert.deepEqual(cutoffFor(th, "offline", "Hinglish"), { cutoff: 3, scope: "pooled" });
  assert.deepEqual(cutoffFor(th, "gemini", "Hindi"), { cutoff: Infinity, scope: "none" });
});

test("answer confidence is the weakest rated claim's best-supported entry", () => {
  const text = "Dengue mein papita ke patte ka ras piyo, platelets badh jaate hain";
  const strong = answerConfidence(text, [["dengue-papaya-leaf"]], evidence, aliases);
  const mixed = answerConfidence(text, [["dengue-papaya-leaf"], ["tb-stop-early"]], evidence, aliases);
  assert.ok(strong > 0);
  assert.equal(mixed, 0);
  assert.equal(answerConfidence(text, [], evidence, aliases), -1);
});

test("a rated answer below the cutoff becomes UNVERIFIED and keeps the red flag", () => {
  const text = "Dengue mein papita ke patte ka ras piyo, platelets badh jaate hain";
  const raw = offlineCheck(text, evidence, aliases);
  assert.notEqual(raw.claims[0].verdict, "UNVERIFIED");
  const flagged: CheckResult = { ...raw, red_flag: { triggered: true, reason: "test" } };
  const out = certify(flagged, text, "offline", { ...th, offline: { "0.05": { Hinglish: 1000 } } }, evidence, aliases);
  assert.equal(out.certified.abstained, true);
  assert.equal(out.claims.length, 1);
  assert.equal(out.claims[0].verdict, "UNVERIFIED");
  assert.equal(out.claims[0].sources.length, 0);
  assert.equal(out.red_flag.triggered, true);
});

test("an answer at or above the cutoff passes through unchanged, with its certificate", () => {
  const text = "Dengue mein papita ke patte ka ras piyo, platelets badh jaate hain";
  const raw = offlineCheck(text, evidence, aliases);
  const out = certify(raw, text, "offline", { ...th, offline: { "0.05": { Hinglish: 0 } } }, evidence, aliases);
  assert.equal(out.certified.abstained, false);
  assert.deepEqual(out.claims, raw.claims);
});

test("an answer that already abstains is never changed", () => {
  const text = "Aaj raat chaand sabse bada dikhega, photo zaroor kheenchna.";
  const raw = offlineCheck(text, evidence, aliases);
  const out = certify(raw, text, "offline", th, evidence, aliases);
  assert.equal(out.certified.abstained, false);
  assert.equal(out.certified.confidence, -1);
});

test("shipped thresholds cover every system with a production alpha", () => {
  for (const s of ["offline", "claude", "gemini"] as const) {
    const c = cutoffFor(shipped, s, "Hindi");
    assert.notEqual(c.scope, "none", s);
  }
});

test("quick mode uses the cutoff of the direction the forward reads as", () => {
  const myth = "Dengue mein papita ke patte ka ras piyo, platelets badh jaate hain, hospital ki zarurat nahi";
  const advice = "Dengue mein sirf paracetamol lo, aspirin ya brufen mat lo, aur doctor ko dikhao";
  assert.equal(tableFor("offline", shipped, myth, polarity).direction, "myth");
  assert.equal(tableFor("offline", shipped, advice, polarity).direction, "advice");
  // Without the model, or for the AI paths, the single table is used.
  assert.deepEqual(tableFor("offline", shipped, myth), { table: "offline" });
  assert.deepEqual(tableFor("claude", shipped, myth, polarity), { table: "claude" });
  const two: Thresholds = { ...th, offline_myth: { "0.05": { Hinglish: 0 } }, offline_advice: { "0.05": { Hinglish: 1000 } } };
  const raw = offlineCheck(myth, evidence, aliases);
  const out = certify(raw, myth, "offline", two, evidence, aliases, polarity);
  assert.equal(out.certified.direction, "myth");
  assert.equal(out.certified.abstained, false);
});

test("shipped thresholds have both quick-mode direction tables at the production alpha", () => {
  for (const t of ["offline_myth", "offline_advice"] as const) assert.notEqual(cutoffFor(shipped, t, "Hindi", "0.05").scope, "none", t);
});
