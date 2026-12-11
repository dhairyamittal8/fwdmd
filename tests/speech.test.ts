import { test } from "node:test";
import assert from "node:assert/strict";
import { langForText, pickVoice, speakable } from "../lib/speech.ts";

test("langForText: reads Hindi, Bengali and Latin-script replies with the right voice", () => {
  assert.equal(langForText("यह दावा गलत है।"), "hi-IN");
  assert.equal(langForText("এই দাবিটি ভুল।"), "bn-IN");
  assert.equal(langForText("Yeh dawa galat hai, doctor se milo."), "en-IN");
  assert.equal(langForText("WHO के अनुसार dengue का कोई इलाज नहीं"), "hi-IN");
});

test("pickVoice: exact region first, then same language, on-device preferred; none for a missing language", () => {
  const voices = [
    { lang: "en-US", name: "a", localService: true },
    { lang: "hi_IN", name: "b", localService: false },
    { lang: "hi-IN", name: "c", localService: true },
    { lang: "bn-BD", name: "d", localService: true },
  ];
  assert.equal(pickVoice(voices, "hi-IN")?.name, "c");
  assert.equal(pickVoice(voices, "bn-IN")?.name, "d");
  assert.equal(pickVoice(voices, "en-IN")?.name, "a");
  assert.equal(pickVoice([{ lang: "en-US", name: "a" }], "bn-IN"), undefined);
});

test("speakable: drops links so the voice doesn't spell out URLs", () => {
  assert.equal(speakable("Per WHO: rest and fluids.\nSource: https://www.who.int/x\n\nSee a doctor."), "Per WHO: rest and fluids.\nSource:\nSee a doctor.");
});
