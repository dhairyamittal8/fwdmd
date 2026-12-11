import { test } from "node:test";
import assert from "node:assert/strict";
import { RADAR, radarText } from "../lib/radar-strings.ts";
import { SHOW_MIN, EPSILON, KEEP_DAYS } from "../lib/radar.ts";

const flat = (o: unknown): string[] =>
  typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : Object.values(o as object).flatMap(flat);
const digits = (s: string) => (s.match(/\d+/g) ?? []).sort().join(","); // word order differs between languages

test("the radar page exists in English, Hindi and Bengali with the same numbers", () => {
  const script = { hi: /[ऀ-ॿ]/, bn: /[ঀ-৿]/ } as const;
  for (const lang of ["hi", "bn"] as const) {
    const r = RADAR[lang];
    assert.equal(r.privacy.length, RADAR.en.privacy.length);
    for (const [s, en] of [
      [r.intro, RADAR.en.intro],
      [r.off, RADAR.en.off],
      [r.empty, RADAR.en.empty],
      ...r.privacy.map((p, i) => [p, RADAR.en.privacy[i]]),
    ] as [string, string][]) {
      assert.match(s, script[lang]);
      assert.equal(digits(s), digits(en), `${lang}: ${s.slice(0, 40)}`);
    }
  }
});

test("the radar text states the real limits from lib/radar.ts", () => {
  for (const lang of ["en", "hi", "bn"] as const) {
    const all = flat(radarText(lang, SHOW_MIN)).join(" ");
    assert.ok(!all.includes("{min}"), lang);
    assert.ok(all.includes(String(SHOW_MIN)) && all.includes(String(KEEP_DAYS)), lang);
    assert.ok(all.includes(`epsilon ${EPSILON}`), lang);
  }
});
