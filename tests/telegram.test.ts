import { test } from "node:test";
import assert from "node:assert/strict";
import { verifySecret, parseUpdate, isCommand, toPlain } from "../lib/telegram.ts";
import { formatReply } from "../lib/whatsapp.ts";
import type { CheckResult } from "../lib/schema.ts";

test("secret token: exact match only", () => {
  assert.equal(verifySecret("abc123", "abc123"), true);
  assert.equal(verifySecret("abc124", "abc123"), false);
  assert.equal(verifySecret("abc1234", "abc123"), false);
  assert.equal(verifySecret(null, "abc123"), false);
  assert.equal(verifySecret("x", ""), false);
});

test("parses a private text message and ignores groups, edits and malformed updates", () => {
  const ok = { update_id: 7, message: { chat: { id: 42, type: "private" }, text: "डेंगू में कीवी खाओ" } };
  assert.deepEqual(parseUpdate(ok), { updateId: "7", chatId: 42, kind: "text", text: "डेंगू में कीवी खाओ" });
  assert.equal(parseUpdate({ update_id: 8, message: { chat: { id: 1, type: "group" }, text: "hi" } }), null);
  assert.equal(parseUpdate({ update_id: 9, edited_message: { chat: { id: 1, type: "private" }, text: "x" } }), null);
  assert.equal(parseUpdate({ message: { chat: { id: 1, type: "private" }, text: "x" } }), null);
  assert.equal(parseUpdate(null), null);
  assert.equal(parseUpdate({ update_id: 1, message: { chat: { id: 5, type: "private" }, photo: [{}] } })?.kind, "unsupported");
  assert.equal(parseUpdate({ update_id: 1, message: { chat: { id: 5, type: "private" }, text: "   " } })?.kind, "unsupported");
});

test("caps very long input at 6000 chars", () => {
  const u = { update_id: 2, message: { chat: { id: 3, type: "private" }, text: "a".repeat(9000) } };
  assert.equal(parseUpdate(u)?.text.length, 6000);
});

test("recognises /start and /help, with or without the bot suffix", () => {
  assert.equal(isCommand("/start"), true);
  assert.equal(isCommand("/help@FwdMDBot"), true);
  assert.equal(isCommand("/starting soon"), false);
  assert.equal(isCommand("garlic cures covid"), false);
});

test("reply is plain text: WhatsApp markup stripped, content kept", () => {
  const r: CheckResult = {
    detected_language: "English",
    red_flag: { triggered: false, reason: "" },
    reply: "Please see a doctor.",
    claims: [{ claim: "Garlic cures COVID", verdict: "FALSE", explanation: "No.", sources: [] }],
  };
  const plain = toPlain(formatReply(r));
  assert.ok(!plain.includes("*"));
  assert.ok(plain.includes("FALSE: Garlic cures COVID"));
  assert.ok(plain.includes("Reply you can send back:"));
});
