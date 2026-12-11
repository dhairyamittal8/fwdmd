import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EVAL, evalText, realTotals } from "../lib/eval-strings.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
const digits = (s: string) => (s.match(/\d+/g) ?? []).sort().join(",");

test("the evaluation summary exists in English, Hindi and Bengali with the same numbers", () => {
  const script = { hi: /[ऀ-ॿ]/, bn: /[ঀ-৿]/ } as const;
  for (const lang of ["hi", "bn"] as const) {
    assert.equal(EVAL[lang].paras.length, EVAL.en.paras.length);
    EVAL[lang].paras.forEach((p, i) => {
      assert.match(p, script[lang]);
      assert.equal(holes(p), holes(EVAL.en.paras[i]), `${lang} para ${i}`);
      assert.equal(digits(p), digits(EVAL.en.paras[i]), `${lang} para ${i}`);
    });
  }
});

test("the evaluation summary fills in the real-claim totals and the pack size", () => {
  const real = read("../eval/results/real.json");
  const n = read("../data/evidence.json").length;
  const nums = realTotals(real.sets, n);
  assert.equal(nums.total, real.total);
  assert.equal(nums.covered + nums.uncovered, nums.total);
  assert.ok(nums.right <= nums.covered && nums.held <= nums.uncovered);
  for (const lang of ["en", "hi", "bn"] as const) {
    const all = evalText(lang, nums).paras.join(" ");
    assert.ok(!/\{\w+\}/.test(all), lang);
    for (const v of [n, nums.total, nums.right, nums.wrong]) assert.ok(all.includes(String(v)), `${lang} ${v}`);
  }
});
