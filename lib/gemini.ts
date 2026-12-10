// Google Gemini adapter (free tier available): lets AI mode run without a paid Anthropic key.
// Pure functions + one fetch wrapper, no path aliases, so `node --test` can import it.
// Note for operators: on Google's free tier, prompts may be used to improve Google products (see /privacy).

export const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta/models";
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

const VERDICT_ENUM = ["TRUE", "FALSE", "MISLEADING", "UNVERIFIED"];

// Same shape as ModelOutput in lib/schema.ts, written in Gemini's OpenAPI-subset schema dialect.
export const GEMINI_SCHEMA = {
  type: "object",
  properties: {
    detected_language: { type: "string" },
    claims: {
      type: "array",
      items: {
        type: "object",
        properties: {
          claim: { type: "string" },
          verdict: { type: "string", enum: VERDICT_ENUM },
          explanation: { type: "string" },
          evidence_ids: { type: "array", items: { type: "string" } },
          stance: { type: "string", enum: ["repeats_myth", "agrees_with_facts", "other"] },
        },
        required: ["claim", "verdict", "explanation", "evidence_ids", "stance"],
      },
    },
    red_flag: {
      type: "object",
      properties: { triggered: { type: "boolean" }, reason: { type: "string" } },
      required: ["triggered", "reason"],
    },
    reply: { type: "string" },
  },
  required: ["detected_language", "claims", "red_flag", "reply"],
};

export type GeminiImage = { media_type: string; data: string };

export function buildGeminiBody(system: string, text: string, image?: GeminiImage) {
  const parts: Record<string, unknown>[] = [];
  if (image) parts.push({ inlineData: { mimeType: image.media_type, data: image.data } });
  parts.push({ text });
  return {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: GEMINI_SCHEMA,
      maxOutputTokens: 8000,
      temperature: 0,
    },
  };
}

export type GeminiParsed = { blocked: boolean; json: unknown };

/** Turn a generateContent response into parsed JSON, or flag a safety block. Throws SyntaxError on bad JSON. */
export function parseGeminiResponse(d: unknown): GeminiParsed {
  const r = d as {
    promptFeedback?: { blockReason?: string };
    candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
  };
  const cand = r?.candidates?.[0];
  const blocked =
    !!r?.promptFeedback?.blockReason ||
    ["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(cand?.finishReason ?? "");
  if (blocked) return { blocked: true, json: null };
  const text = (cand?.content?.parts ?? []).map((p) => p.text ?? "").join("");
  return { blocked: false, json: JSON.parse(text) };
}

export class GeminiError extends Error {
  status: number; // explicit field: Node's type stripping does not support constructor parameter properties
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Opts = {
  apiKey: string;
  model?: string;
  system: string;
  text: string;
  image?: GeminiImage;
  fetchImpl?: typeof fetch;
  retryDelayMs?: number;
  timeoutMs?: number;
};

/** One call, with a single short retry on 429/5xx (free tier is rate limited). The key goes in a header, never a URL. */
export async function callGemini(o: Opts): Promise<GeminiParsed> {
  const f = o.fetchImpl ?? fetch;
  const url = `${GEMINI_API}/${o.model || DEFAULT_GEMINI_MODEL}:generateContent`;
  const init = {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": o.apiKey },
    body: JSON.stringify(buildGeminiBody(o.system, o.text, o.image)),
  };
  // Network failures and hangs become GeminiError (status 0) so the caller can fall back instead of returning a 500.
  const go = () => f(url, { ...init, signal: AbortSignal.timeout(o.timeoutMs ?? 25_000) }).catch(() => {
    throw new GeminiError("Gemini network error", 0);
  });
  let res = await go();
  if ([429, 500, 502, 503, 504].includes(res.status)) {
    await new Promise((r) => setTimeout(r, o.retryDelayMs ?? 2000));
    res = await go();
  }
  if (!res.ok) throw new GeminiError(`Gemini HTTP ${res.status}`, res.status); // never include the response body: it can echo the prompt
  return parseGeminiResponse(await res.json());
}
