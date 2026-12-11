import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_VOICE_BYTES, heardLine, telegramVoice, transcribe, whatsappVoice } from "../lib/transcribe.ts";
import { parseUpdate } from "../lib/telegram.ts";
import { parseIncoming } from "../lib/whatsapp.ts";

const ok = (body: unknown, headers: Record<string, string> = {}) => new Response(typeof body === "string" ? body : JSON.stringify(body), { headers });

test("bots: voice notes and audio files are recognised", () => {
  const tg = parseUpdate({ update_id: 3, message: { chat: { id: 9, type: "private" }, voice: { file_id: "F1", duration: 14 } } });
  assert.deepEqual(tg, { updateId: "3", chatId: 9, kind: "voice", text: "", fileId: "F1", seconds: 14 });
  const wa = parseIncoming({ entry: [{ changes: [{ value: { messages: [{ id: "w1", from: "91", type: "audio", audio: { id: "M1", mime_type: "audio/ogg; codecs=opus" } }] } }] }] });
  assert.deepEqual(wa, [{ id: "w1", from: "91", kind: "voice", text: "", mediaId: "M1" }]);
});

test("transcribe: sends the audio inline with the key in a header, returns the words", async () => {
  let sent: { url: string; key: string; body: { contents: { parts: { inline_data?: { mime_type: string; data: string } }[] }[] } } | null = null;
  const f = (async (url: string, init: RequestInit) => {
    sent = { url, key: (init.headers as Record<string, string>)["x-goog-api-key"], body: JSON.parse(init.body as string) };
    return ok({ candidates: [{ content: { parts: [{ text: " डेंगू में पपीते का पत्ता खाओ " }] } }] });
  }) as unknown as typeof fetch;
  const words = await transcribe(new Uint8Array([1, 2, 3]), "audio/ogg", "KEY", undefined, f);
  assert.equal(words, "डेंगू में पपीते का पत्ता खाओ");
  assert.ok(!sent!.url.includes("KEY"));
  assert.equal(sent!.key, "KEY");
  assert.deepEqual(sent!.body.contents[0].parts[1].inline_data, { mime_type: "audio/ogg", data: "AQID" });
});

test("transcribe: no speech, errors and oversized clips give null", async () => {
  const noSpeech = (async () => ok({ candidates: [{ content: { parts: [{ text: "NO_SPEECH" }] } }] })) as unknown as typeof fetch;
  assert.equal(await transcribe(new Uint8Array([1]), "audio/ogg", "K", undefined, noSpeech), null);
  const fail = (async () => new Response("x", { status: 500 })) as unknown as typeof fetch;
  assert.equal(await transcribe(new Uint8Array([1]), "audio/ogg", "K", undefined, fail), null);
  const never = (() => assert.fail("fetch called")) as unknown as typeof fetch;
  assert.equal(await transcribe(new Uint8Array(MAX_VOICE_BYTES + 1), "audio/ogg", "K", undefined, never), null);
});

test("telegramVoice and whatsappVoice: follow each platform's two-step download", async () => {
  const urls: string[] = [];
  const tg = (async (url: string) => {
    urls.push(url);
    return url.includes("getFile") ? ok({ ok: true, result: { file_path: "voice/a.oga", file_size: 10 } }) : ok("abc", { "content-type": "application/octet-stream" });
  }) as unknown as typeof fetch;
  const t = await telegramVoice("TOK", "F1", tg);
  assert.equal(t?.mime, "audio/ogg");
  assert.equal(t?.bytes.byteLength, 3);
  assert.deepEqual(urls, ["https://api.telegram.org/botTOK/getFile?file_id=F1", "https://api.telegram.org/file/botTOK/voice/a.oga"]);

  const auths: string[] = [];
  const wa = (async (url: string, init: RequestInit) => {
    auths.push((init.headers as Record<string, string>)?.Authorization);
    return url.endsWith("/M1") ? ok({ url: "https://lookaside.fbsbx.com/x", mime_type: "audio/ogg; codecs=opus", file_size: 5 }) : ok("hello");
  }) as unknown as typeof fetch;
  const w = await whatsappVoice("https://graph.facebook.com/v21.0", "T", "M1", wa);
  assert.equal(w?.mime, "audio/ogg");
  assert.deepEqual(auths, ["Bearer T", "Bearer T"]);
  const bad = (async () => ok({ url: "http://insecure/x" })) as unknown as typeof fetch;
  assert.equal(await whatsappVoice("https://g", "T", "M1", bad), null);
});

test("heardLine: shows what was heard, trimmed", () => {
  assert.equal(heardLine("  a   b "), '🎙️ I heard: "a b"');
  assert.ok(heardLine("x".repeat(500)).length < 330);
});
