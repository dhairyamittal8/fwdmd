import { test } from "node:test";
import assert from "node:assert/strict";
import { UI, UI_LANGS, pickUiLang, verdictLabel, languageName, langAttr } from "../lib/ui-strings.ts";

test("every page string exists in English, Hindi and Bengali", () => {
  const keys = Object.keys(UI.en).sort();
  for (const { code } of UI_LANGS) {
    assert.deepEqual(Object.keys(UI[code]).sort(), keys, code);
    for (const k of keys) {
      const v = (UI[code] as Record<string, unknown>)[k];
      if (typeof v === "string") assert.ok(v.trim().length > 0, `${code}.${k} is empty`);
    }
  }
});

test("Hindi and Bengali strings are in their own scripts, and numbers match English", () => {
  const deva = /[ऀ-ॿ]/, beng = /[ঀ-৿]/;
  for (const k of ["title", "intro", "check", "loading", "redTitle", "redAdvice", "quickNote", "heldBack", "replyTitle"] as const) {
    assert.ok(deva.test(UI.hi[k]), `hi.${k}`);
    assert.ok(beng.test(UI.bn[k]), `bn.${k}`);
  }
  const digits = (s: string) => (s.match(/\d+(\.\d+)?/g) ?? []).join(",");
  for (const k of ["errSize"] as const) {
    assert.equal(digits(UI.hi[k]), digits(UI.en[k]));
    assert.equal(digits(UI.bn[k]), digits(UI.en[k]));
  }
  for (const code of ["en", "hi", "bn"] as const) {
    assert.match(UI[code].safetyBar(5), /5%/);
    assert.match(UI[code].results(3), /3/);
  }
});

test("page language: saved choice, then the browser's languages, then English", () => {
  assert.equal(pickUiLang("bn", ["hi-IN"]), "bn");
  assert.equal(pickUiLang(null, ["hi-IN", "en-US"]), "hi");
  assert.equal(pickUiLang(null, ["bn-BD"]), "bn");
  assert.equal(pickUiLang(null, ["en-IN", "hi"]), "en");
  assert.equal(pickUiLang("xx", ["ta-IN"]), "en");
  assert.equal(pickUiLang(undefined, []), "en");
});

test("verdict badges and language names are translated, unknown values pass through", () => {
  assert.equal(verdictLabel("FALSE", "hi"), "गलत");
  assert.equal(verdictLabel("MISLEADING", "bn"), "বিভ্রান্তিকর");
  assert.equal(verdictLabel("FALSE", "en"), "FALSE");
  assert.equal(verdictLabel("OTHER", "hi"), "OTHER");
  assert.equal(languageName("Hinglish", "hi"), "हिंग्लिश");
  assert.equal(languageName("Tamil", "bn"), "Tamil");
});

test("lang attribute follows the text's script, so screen readers use the right voice", () => {
  assert.equal(langAttr("पपीते के पत्ते"), "hi");
  assert.equal(langAttr("পেঁপে পাতার রস"), "bn");
  assert.equal(langAttr("Papite ke patte", "Hinglish"), "hi-Latn");
  assert.equal(langAttr("Papaya leaf", "English"), "en");
});
