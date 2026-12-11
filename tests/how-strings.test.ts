import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HOW, howText } from "../lib/how-strings.ts";
import { UI } from "../lib/ui-strings.ts";
import { SITE } from "../lib/site-strings.ts";

const evidence: unknown[] = JSON.parse(readFileSync(new URL("../data/evidence.json", import.meta.url), "utf8"));
const flat = (o: unknown): string[] =>
  typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : Object.values(o as object).flatMap(flat);
const digits = (s: string) => (s.match(/\d+/g) ?? []).join(",");

test("How it works exists in English, Hindi and Bengali with the same shape and nothing empty", () => {
  for (const lang of ["hi", "bn"] as const) {
    for (const k of ["steps", "modes", "safety", "cert"] as const) assert.equal(HOW[lang][k].length, HOW.en[k].length, `${lang} ${k}`);
  }
  for (const lang of ["en", "hi", "bn"] as const) for (const s of flat(HOW[lang])) assert.ok(s.trim().length > 0, lang);
});

test("Hindi and Bengali text is in its own script and keeps the English numbers", () => {
  const script = { hi: /[ऀ-ॿ]/, bn: /[ঀ-৿]/ } as const;
  for (const lang of ["hi", "bn"] as const) {
    const pairs: [string, string][] = [
      ...HOW[lang].steps.map((s, i) => [s, HOW.en.steps[i]] as [string, string]),
      ...HOW[lang].modes.map(([, s], i) => [s, HOW.en.modes[i][1]] as [string, string]),
      ...HOW[lang].safety.map(([, s], i) => [s, HOW.en.safety[i][1]] as [string, string]),
      ...HOW[lang].cert.map((s, i) => [s, HOW.en.cert[i]] as [string, string]),
    ];
    for (const [s, en] of pairs) {
      assert.match(s, script[lang]);
      assert.equal(digits(s), digits(en), `${lang}: ${s.slice(0, 40)}`);
    }
  }
});

test("the page states the real number of myths and uses the check page's own 'unverified' label", () => {
  for (const lang of ["en", "hi", "bn"] as const) {
    const all = flat(howText(lang, evidence.length)).join(" ");
    assert.ok(all.includes(String(evidence.length)), lang);
    assert.ok(!all.includes("{n}"), lang);
    assert.ok(all.includes(UI[lang].verdict.UNVERIFIED), lang);
  }
});

test("no page names a source the evidence pack doesn't use", () => {
  const orgs = (evidence as { source_org: string }[]).map((e) => e.source_org).join(" ");
  assert.ok(!orgs.includes("ICMR"));
  for (const lang of ["en", "hi", "bn"] as const) {
    for (const s of [...flat(HOW[lang]), ...flat(UI[lang]), ...flat(SITE[lang])]) assert.ok(!s.includes("ICMR"), `${lang}: ${s.slice(0, 50)}`);
  }
});
