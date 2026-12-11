import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mythProbability, wordByDirection, normalise, type PolarityModel } from "../lib/polarity.ts";
import { offlineCheck, type OfflineEvidence } from "../lib/offline.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const model: PolarityModel = read("../data/polarity-model.json");
const parity: { text: string; p: number }[] = read("../eval/polarity/parity.json");
const evidence: OfflineEvidence[] = read("../data/evidence.json");
const aliases: Record<string, string[]> = read("../data/offline-aliases.json");

test("TypeScript scores match the R training script", () => {
  assert.ok(parity.length >= 10);
  for (const { text, p } of parity) {
    assert.ok(Math.abs(mythProbability(text, model) - p) < 1e-3, `${text}: ts ${mythProbability(text, model)} vs R ${p}`);
  }
});

test("normalise lowercases ASCII only and turns punctuation into spaces", () => {
  assert.equal(normalise("Papaya, LEAF!! डेंगू।"), " papaya leaf डेंगू ");
});

test("a denial reads less like a myth than the myth itself", () => {
  const myth = "Papaya leaf juice cures dengue in 2 days!!! Doctors won't tell you. Share with everyone";
  const advice = "Papaya leaf juice does not cure dengue. See a doctor and get your platelets checked.";
  assert.ok(mythProbability(myth, model) > mythProbability(advice, model));
});

test("advice-like forwards keep their claims but get a reply that doesn't call them false", () => {
  const text = "Papaya leaf juice does not cure dengue. See a doctor and get your platelets checked.";
  const raw = offlineCheck(text, evidence, aliases);
  assert.notEqual(raw.claims[0].verdict, "UNVERIFIED");
  const soft = wordByDirection(raw, text, { ...model, gate: 1 }, evidence);
  assert.equal(soft.claims, raw.claims);
  assert.equal(soft.direction?.softened, true);
  assert.notEqual(soft.reply, raw.reply);
  assert.ok(soft.reply.includes(raw.claims[0].explanation));
  assert.ok(!/is false/.test(soft.reply));
  const kept = wordByDirection(raw, text, { ...model, gate: 0 }, evidence);
  assert.equal(kept.reply, raw.reply);
  assert.equal(kept.direction?.softened, false);
});

test("nothing changes when quick mode found nothing to flag", () => {
  const raw = offlineCheck("Good morning, have a nice day", evidence, aliases);
  assert.equal(wordByDirection(raw, "Good morning, have a nice day", model, evidence), raw);
});
