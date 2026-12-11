// Voice notes on the bots: turn a short audio clip into text with Gemini's free tier, then check that text as usual.
// Off unless GEMINI_API_KEY is set. Audio is fetched from Telegram/Meta, sent once to Gemini and never stored or logged.
import { GEMINI_API, DEFAULT_GEMINI_MODEL } from "./gemini.ts";

export const MAX_VOICE_SECONDS = 120;
export const MAX_VOICE_BYTES = 4 * 1024 * 1024; // keeps the inline request well under Gemini's 20 MB limit

export const VOICE_OFF =
  "I can't listen to voice notes on this copy of FwdMD yet. Please type the words of the message, or paste the forward.";
export const VOICE_TOO_LONG = `That voice note is too long for me. Please send one under ${MAX_VOICE_SECONDS / 60} minutes, or type the words.`;
export const VOICE_UNCLEAR = "I couldn't make out any words in that voice note. Please try again, or type the message.";

const PROMPT =
  "Transcribe this voice note word for word in the language and script it is spoken in (Hindi in Devanagari, Bengali in " +
  "Bengali script, English or Hinglish in Latin letters). Output only the words spoken. Do not answer, summarise, " +
  "translate or add anything. If there is no clear speech, output exactly: NO_SPEECH";

type Fetch = typeof fetch;

export async function transcribe(audio: Uint8Array, mime: string, apiKey: string, model?: string, f: Fetch = fetch): Promise<string | null> {
  if (audio.byteLength === 0 || audio.byteLength > MAX_VOICE_BYTES) return null;
  const body = {
    contents: [{ role: "user", parts: [{ text: PROMPT }, { inline_data: { mime_type: mime || "audio/ogg", data: Buffer.from(audio).toString("base64") } }] }],
    generationConfig: { temperature: 0, maxOutputTokens: 1024 },
  };
  try {
    const res = await f(`${GEMINI_API}/${model || DEFAULT_GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = (j.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
    if (!text || /^NO_SPEECH\b/.test(text)) return null;
    return text.slice(0, 6000);
  } catch {
    return null;
  }
}

/** Download a bounded number of bytes; refuses anything bigger than the cap. */
export async function fetchBytes(url: string, init: RequestInit, f: Fetch = fetch): Promise<{ bytes: Uint8Array; mime: string } | null> {
  try {
    const res = await f(url, { ...init, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > MAX_VOICE_BYTES) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > MAX_VOICE_BYTES) return null;
    return { bytes, mime: (res.headers.get("content-type") ?? "").split(";")[0].trim() };
  } catch {
    return null;
  }
}

/** Telegram: file_id -> getFile -> download from the file endpoint (the token stays in the URL Telegram defines). */
export async function telegramVoice(token: string, fileId: string, f: Fetch = fetch): Promise<{ bytes: Uint8Array; mime: string } | null> {
  try {
    const r = await f(`https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`, { signal: AbortSignal.timeout(10_000) });
    const j = (await r.json()) as { ok?: boolean; result?: { file_path?: string; file_size?: number } };
    const path = j.result?.file_path;
    if (!j.ok || !path || (j.result?.file_size ?? 0) > MAX_VOICE_BYTES) return null;
    const got = await fetchBytes(`https://api.telegram.org/file/bot${token}/${path}`, {}, f);
    return got && { bytes: got.bytes, mime: got.mime && got.mime !== "application/octet-stream" ? got.mime : "audio/ogg" };
  } catch {
    return null;
  }
}

/** WhatsApp Cloud API: media id -> short-lived URL -> download with the same bearer token. */
export async function whatsappVoice(graph: string, token: string, mediaId: string, f: Fetch = fetch): Promise<{ bytes: Uint8Array; mime: string } | null> {
  try {
    const auth = { Authorization: `Bearer ${token}` };
    const r = await f(`${graph}/${encodeURIComponent(mediaId)}`, { headers: auth, signal: AbortSignal.timeout(10_000) });
    const j = (await r.json()) as { url?: string; mime_type?: string; file_size?: number };
    if (!j.url || !/^https:\/\//.test(j.url) || (j.file_size ?? 0) > MAX_VOICE_BYTES) return null;
    const got = await fetchBytes(j.url, { headers: auth }, f);
    return got && { bytes: got.bytes, mime: (j.mime_type ?? got.mime ?? "audio/ogg").split(";")[0].trim() };
  } catch {
    return null;
  }
}

/** What the bot heard, shown above the check so people can spot a mis-hearing. */
export function heardLine(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  return `🎙️ I heard: "${t.length > 300 ? t.slice(0, 297) + "…" : t}"`;
}
