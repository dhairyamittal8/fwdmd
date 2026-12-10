import { test } from "node:test";
import assert from "node:assert/strict";
import { buildGeminiBody, parseGeminiResponse, callGemini, GeminiError, GEMINI_SCHEMA } from "../lib/gemini.ts";

const okBody = (obj: unknown) => ({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(obj) }] } }] });
const resp = (status: number, body: unknown = {}) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

test("request carries system prompt, json mode, schema, and an image part when given", () => {
  const b = buildGeminiBody("SYS", "hello", { media_type: "image/png", data: "AAA" });
  assert.equal(b.systemInstruction.parts[0].text, "SYS");
  assert.equal(b.generationConfig.responseMimeType, "application/json");
  assert.equal(b.generationConfig.responseSchema, GEMINI_SCHEMA);
  assert.deepEqual(b.contents[0].parts[0], { inlineData: { mimeType: "image/png", data: "AAA" } });
  assert.deepEqual(b.contents[0].parts[1], { text: "hello" });
  assert.equal(buildGeminiBody("S", "t").contents[0].parts.length, 1);
});

test("schema enumerates exactly the four verdicts and requires every field", () => {
  const v = GEMINI_SCHEMA.properties.claims.items.properties.verdict.enum;
  assert.deepEqual(v, ["TRUE", "FALSE", "MISLEADING", "UNVERIFIED"]);
  assert.deepEqual(GEMINI_SCHEMA.required, ["detected_language", "claims", "red_flag", "reply"]);
});

test("parses JSON text, flags safety blocks, throws on malformed JSON", () => {
  assert.deepEqual(parseGeminiResponse(okBody({ a: 1 })), { blocked: false, json: { a: 1 } });
  assert.equal(parseGeminiResponse({ promptFeedback: { blockReason: "SAFETY" } }).blocked, true);
  assert.equal(parseGeminiResponse({ candidates: [{ finishReason: "PROHIBITED_CONTENT" }] }).blocked, true);
  assert.throws(() => parseGeminiResponse({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }), SyntaxError);
});

test("sends the key in a header, not the URL, and retries once on 429", async () => {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string> });
    return calls.length === 1 ? resp(429) : resp(200, okBody({ ok: true }));
  }) as unknown as typeof fetch;
  const r = await callGemini({ apiKey: "KEY", system: "s", text: "t", fetchImpl: f, retryDelayMs: 0 });
  assert.deepEqual(r.json, { ok: true });
  assert.equal(calls.length, 2);
  assert.ok(!calls[0].url.includes("KEY"));
  assert.equal(calls[0].headers["x-goog-api-key"], "KEY");
});

test("a persistent failure throws GeminiError with the status and no response body", async () => {
  const f = (async () => resp(403, { error: "echoed prompt" })) as unknown as typeof fetch;
  await assert.rejects(
    callGemini({ apiKey: "K", system: "s", text: "t", fetchImpl: f, retryDelayMs: 0 }),
    (e: unknown) => e instanceof GeminiError && e.status === 403 && !e.message.includes("echoed"),
  );
});

test("a network failure becomes GeminiError status 0, not a raw TypeError", async () => {
  const f = (async () => {
    throw new TypeError("fetch failed");
  }) as unknown as typeof fetch;
  await assert.rejects(
    callGemini({ apiKey: "K", system: "s", text: "t", fetchImpl: f, retryDelayMs: 0 }),
    (e: unknown) => e instanceof GeminiError && e.status === 0,
  );
});
