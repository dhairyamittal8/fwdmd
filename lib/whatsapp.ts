// WhatsApp Cloud API helpers (Meta). Pure functions, no path aliases, so `node --test` can import them.
// Docs: webhook payload shape and X-Hub-Signature-256 are Meta's; nothing here stores or logs message text.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { CheckResult } from "./schema";

export type Incoming = { id: string; from: string; kind: "text" | "voice" | "unsupported"; text: string; mediaId?: string };

/** Meta signs the raw body with the app secret: header is `sha256=<hex>`. Constant-time compare. */
export function verifySignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header || !header.startsWith("sha256=") || !appSecret) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  const got = Buffer.from(header.slice("sha256=".length), "hex");
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/** Pull user messages out of a Cloud API webhook payload; ignores status updates and anything malformed. */
export function parseIncoming(payload: unknown): Incoming[] {
  const out: Incoming[] = [];
  const entries = (payload as { entry?: unknown[] })?.entry;
  if (!Array.isArray(entries)) return out;
  for (const entry of entries) {
    const changes = (entry as { changes?: unknown[] })?.changes;
    if (!Array.isArray(changes)) continue;
    for (const ch of changes) {
      const msgs = (ch as { value?: { messages?: unknown[] } })?.value?.messages;
      if (!Array.isArray(msgs)) continue;
      for (const m of msgs as Record<string, unknown>[]) {
        const id = typeof m.id === "string" ? m.id : "";
        const from = typeof m.from === "string" ? m.from : "";
        if (!id || !from) continue;
        const body = (m.text as { body?: unknown } | undefined)?.body;
        if (m.type === "text" && typeof body === "string" && body.trim()) {
          out.push({ id, from, kind: "text", text: body.slice(0, 6000) });
        } else if (m.type === "audio" && typeof (m.audio as { id?: unknown } | undefined)?.id === "string") {
          out.push({ id, from, kind: "voice", text: "", mediaId: (m.audio as { id: string }).id });
        } else {
          out.push({ id, from, kind: "unsupported", text: "" });
        }
      }
    }
  }
  return out;
}

const EMOJI: Record<string, string> = { FALSE: "❌", MISLEADING: "⚠️", TRUE: "✅", UNVERIFIED: "❔" };

/** One WhatsApp message (limit 4096 chars): verdicts, sources, then the ready-to-forward reply. */
export function formatReply(r: CheckResult): string {
  const lines: string[] = [];
  if (r.red_flag.triggered) lines.push(`🚩 ${r.red_flag.reason}`, "");
  for (const c of r.claims) {
    lines.push(`${EMOJI[c.verdict] ?? "❔"} *${c.verdict}*: ${c.claim}`);
    lines.push(c.explanation);
    for (const s of c.sources.slice(0, 2)) lines.push(`Source: ${s.source_org}, ${s.source_url}`);
    lines.push("");
  }
  if (r.mode === "offline") lines.push("_Quick mode (no AI): matched against our evidence pack; it may miss claims it doesn't recognise._", "");
  lines.push("*Reply you can send back:*", r.reply, "", "_Not medical advice. See a doctor for health decisions._");
  const text = lines.join("\n").trim();
  return text.length <= 4000 ? text : text.slice(0, 3990) + "\n…";
}

export const WELCOME =
  "Hi! I'm FwdMD. Forward or paste a health message here (English, Hindi, Bengali or Hinglish) and I'll check it against trusted health sources such as WHO and India's health ministry. I don't store your messages. Not medical advice.";
export const UNSUPPORTED =
  "I can only read text for now. Please paste the words of the forward as a text message.";
export const BUSY = "You're sending a lot of messages. Please try again in a little while.";

/** Tiny fixed-window per-sender limiter (in-memory, best effort per server instance). */
export function makeLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, { n: number; reset: number }>();
  return (key: string): boolean => {
    const t = now();
    const h = hits.get(key);
    if (!h || t >= h.reset) {
      hits.set(key, { n: 1, reset: t + windowMs });
      if (hits.size > 5000) for (const [k, v] of hits) if (t >= v.reset) hits.delete(k);
      return true;
    }
    h.n += 1;
    return h.n <= max;
  };
}

/** Remembers recently seen message ids so Meta's webhook retries don't double-reply. */
export function makeDedupe(max = 2000) {
  const seen = new Set<string>();
  return (id: string): boolean => {
    if (seen.has(id)) return false;
    seen.add(id);
    if (seen.size > max) seen.delete(seen.values().next().value as string);
    return true;
  };
}
