import { test } from "node:test";
import assert from "node:assert/strict";
import { groundClaims, NOT_COVERED } from "../lib/sanitize.ts";

const valid = new Set(["dengue-lemon-hot-water", "covid-5g"]);

test("drops unknown ids and keeps known ones", () => {
  const [c] = groundClaims(
    [{ claim: "x", verdict: "FALSE", explanation: "e", evidence_ids: ["dengue-lemon-hot-water", "made-up", "dengue-lemon-hot-water"] }],
    valid,
  );
  assert.equal(c.verdict, "FALSE");
  assert.deepEqual(c.evidence_ids, ["dengue-lemon-hot-water"]);
});

test("downgrades a rated claim with no valid evidence", () => {
  const [c] = groundClaims([{ claim: "x", verdict: "TRUE", explanation: "e", evidence_ids: ["made-up"] }], valid);
  assert.equal(c.verdict, "UNVERIFIED");
  assert.equal(c.explanation, NOT_COVERED);
  assert.deepEqual(c.evidence_ids, []);
});

test("leaves UNVERIFIED claims alone", () => {
  const [c] = groundClaims([{ claim: "x", verdict: "UNVERIFIED", explanation: "e", evidence_ids: [] }], valid);
  assert.equal(c.explanation, "e");
});

test("drops a cited id the claim has no support for, then abstains", () => {
  const [c] = groundClaims(
    [{ claim: "avoid medicine", verdict: "FALSE", explanation: "e", evidence_ids: ["covid-5g"] }],
    valid,
    () => false,
  );
  assert.equal(c.verdict, "UNVERIFIED");
  assert.deepEqual(c.evidence_ids, []);
});

test("keeps only the supported ids when some are supported", () => {
  const [c] = groundClaims(
    [{ claim: "x", verdict: "FALSE", explanation: "e", evidence_ids: ["covid-5g", "dengue-lemon-hot-water"] }],
    valid,
    (_claim, id) => id === "covid-5g",
  );
  assert.equal(c.verdict, "FALSE");
  assert.deepEqual(c.evidence_ids, ["covid-5g"]);
});

test("polarity: correct advice rated FALSE is flipped to TRUE", () => {
  const [c] = groundClaims(
    [{ claim: "finish the TB course", verdict: "FALSE", explanation: "e", evidence_ids: ["covid-5g"], stance: "agrees_with_facts" }],
    valid,
  );
  assert.equal(c.verdict, "TRUE");
  assert.deepEqual(c.evidence_ids, ["covid-5g"]);
});

test("polarity: a claim the model says repeats the myth cannot be TRUE", () => {
  const [c] = groundClaims(
    [{ claim: "x", verdict: "TRUE", explanation: "e", evidence_ids: ["covid-5g"], stance: "repeats_myth" }],
    valid,
  );
  assert.equal(c.verdict, "UNVERIFIED");
});

test("polarity: a myth rated FALSE stays FALSE", () => {
  const [c] = groundClaims(
    [{ claim: "x", verdict: "FALSE", explanation: "e", evidence_ids: ["covid-5g"], stance: "repeats_myth" }],
    valid,
  );
  assert.equal(c.verdict, "FALSE");
});

import { mythLike, fixTrueDisplay } from "../lib/sanitize.ts";

test("mythLike detects an echoed myth but not a distinct claim", () => {
  const myth = "You can stop TB medicines once you feel better.";
  assert.equal(mythLike("You can stop TB medicines once you feel better", myth), true);
  assert.equal(mythLike("You should finish the full course of TB medicines even if you feel better", myth), false);
});

test("fixTrueDisplay replaces an echoed myth on a TRUE claim with the source fact", () => {
  const c = { claim: "You can stop TB medicines once you feel better.", verdict: "TRUE" as const, explanation: "x", evidence_ids: ["a"] };
  const out = fixTrueDisplay(c, "You can stop TB medicines once you feel better.", "Finish the full course.");
  assert.equal(out.explanation, "Finish the full course.");
  assert.notEqual(out.claim, c.claim);
  const ok = { ...c, claim: "Finish the full TB course even if you feel better" };
  assert.deepEqual(fixTrueDisplay(ok, "You can stop TB medicines once you feel better.", "f"), ok);
  assert.deepEqual(fixTrueDisplay({ ...c, verdict: "FALSE" }, "You can stop TB medicines once you feel better.", "f"), { ...c, verdict: "FALSE" });
});
