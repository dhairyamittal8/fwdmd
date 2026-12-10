import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifySignature, parseIncoming, formatReply, makeLimiter, makeDedupe } from "../lib/whatsapp.ts";
import type { CheckResult } from "../lib/schema.ts";

const sign = (body: string, secret: string) => "sha256=" + createHmac("sha256", secret).update(body).digest("hex");

test("accepts a correct signature and rejects wrong, missing or malformed ones", () => {
  const body = JSON.stringify({ a: 1 });
  assert.equal(verifySignature(body, sign(body, "s3cret"), "s3cret"), true);
  assert.equal(verifySignature(body, sign(body, "other"), "s3cret"), false);
  assert.equal(verifySignature(body + " ", sign(body, "s3cret"), "s3cret"), false);
  assert.equal(verifySignature(body, null, "s3cret"), false);
  assert.equal(verifySignature(body, "sha256=zz", "s3cret"), false);
  assert.equal(verifySignature(body, sign(body, "s3cret"), ""), false);
});

const payload = {
  entry: [{ changes: [{ value: { messages: [
    { id: "m1", from: "9199", type: "text", text: { body: "डेंगू में बकरी का दूध" } },
    { id: "m2", from: "9199", type: "image", image: { id: "x" } },
    { id: "", from: "9199", type: "text", text: { body: "no id" } },
  ] } }, { value: { statuses: [{ id: "s", status: "read" }] } }] }],
};

test("parses text, flags unsupported, skips malformed and status updates", () => {
  const m = parseIncoming(payload);
  assert.deepEqual(m.map((x) => [x.id, x.kind]), [["m1", "text"], ["m2", "unsupported"]]);
  assert.equal(m[0].text, "डेंगू में बकरी का दूध");
  assert.deepEqual(parseIncoming(null), []);
  assert.deepEqual(parseIncoming({ entry: "x" }), []);
});

const result: CheckResult = {
  detected_language: "Hindi",
  claims: [{ claim: "Goat milk raises platelets", verdict: "FALSE", explanation: "No.", sources: [{ id: "a", source_org: "WHO", source_title: "t", source_url: "https://who.int/x" }] }],
  red_flag: { triggered: true, reason: "Do not skip care." },
  reply: "शुक्रिया, यह सही नहीं है।",
  mode: "offline",
};

test("formats a single WhatsApp-sized message with verdict, source, red flag and reply", () => {
  const t = formatReply(result);
  assert.match(t, /FALSE/);
  assert.match(t, /https:\/\/who\.int\/x/);
  assert.match(t, /Do not skip care/);
  assert.match(t, /शुक्रिया/);
  assert.match(t, /Quick mode/);
  assert.ok(t.length <= 4096);
  const long = formatReply({ ...result, reply: "x".repeat(9000) });
  assert.ok(long.length <= 4096);
});

test("limiter blocks after max within the window and resets after it", () => {
  let now = 0;
  const allow = makeLimiter(2, 1000, () => now);
  assert.deepEqual([allow("a"), allow("a"), allow("a")], [true, true, false]);
  assert.equal(allow("b"), true);
  now = 1001;
  assert.equal(allow("a"), true);
});

test("dedupe replies once per message id", () => {
  const fresh = makeDedupe();
  assert.deepEqual([fresh("x"), fresh("x"), fresh("y")], [true, false, true]);
});
