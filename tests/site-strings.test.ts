import { test } from "node:test";
import assert from "node:assert/strict";
import { SITE } from "../lib/site-strings.ts";
import { UI } from "../lib/ui-strings.ts";

const flat = (o: unknown): string[] =>
  typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(flat) : Object.values(o as object).flatMap(flat);
const digits = (s: string) => (s.match(/\d+/g) ?? []).join(",");

test("menu, footer and privacy page exist in English, Hindi and Bengali, with nothing empty", () => {
  for (const lang of ["en", "hi", "bn"] as const) {
    assert.equal(SITE[lang].privacy.items.length, SITE.en.privacy.items.length, lang);
    assert.deepEqual(Object.keys(SITE[lang].nav).sort(), Object.keys(SITE.en.nav).sort(), lang);
    for (const s of flat(SITE[lang])) assert.ok(s.trim().length > 0, `${lang} has an empty string`);
  }
});

test("Hindi and Bengali privacy lines are in their own scripts and keep the same numbers as English", () => {
  const script = { hi: /[ऀ-ॿ]/, bn: /[ঀ-৿]/ } as const;
  for (const lang of ["hi", "bn"] as const) {
    const p = SITE[lang].privacy;
    for (const s of [...p.items, p.radar[0], p.radar[2], p.dont, p.wrong, SITE[lang].footer]) assert.match(s, script[lang]);
    p.items.forEach((s, i) => assert.equal(digits(s), digits(SITE.en.privacy.items[i]), `${lang} item ${i}`));
    assert.equal(digits(p.radar.join("")), digits(SITE.en.privacy.radar.join("")), `${lang} radar`);
  }
});

test("the privacy page names the check page's own buttons and labels in each language", () => {
  for (const lang of ["en", "hi", "bn"] as const) {
    const all = SITE[lang].privacy.items.join(" ");
    assert.ok(all.includes(UI[lang].speak) && all.includes(UI[lang].readAloud), lang);
  }
  assert.ok(SITE.hi.privacy.wrong.includes(UI.hi.verdict.UNVERIFIED));
  assert.ok(SITE.bn.privacy.wrong.includes(UI.bn.verdict.UNVERIFIED));
});
