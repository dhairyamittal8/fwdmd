// Telegram Bot API helpers. Free to run, no business verification (unlike WhatsApp Cloud API).
// Pure functions, no path aliases, so `node --test` can import them. Nothing here stores or logs message text.
import { timingSafeEqual } from "node:crypto";

export type TgIncoming = { updateId: string; chatId: number; kind: "text" | "voice" | "unsupported"; text: string; fileId?: string; seconds?: number };

/** Telegram echoes the secret_token you gave setWebhook in X-Telegram-Bot-Api-Secret-Token. Constant-time compare. */
export function verifySecret(header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Pull one user message out of an Update. Only private chats are served; groups, channels and edits are ignored. */
export function parseUpdate(payload: unknown): TgIncoming | null {
  const u = payload as { update_id?: unknown; message?: Record<string, unknown> };
  const m = u?.message;
  if (!m || typeof u.update_id !== "number") return null;
  const chat = m.chat as { id?: unknown; type?: unknown } | undefined;
  if (!chat || chat.type !== "private" || typeof chat.id !== "number") return null;
  const updateId = String(u.update_id);
  const text = m.text;
  if (typeof text === "string" && text.trim()) return { updateId, chatId: chat.id, kind: "text", text: text.slice(0, 6000) };
  const voice = (m.voice ?? m.audio) as { file_id?: unknown; duration?: unknown } | undefined;
  if (voice && typeof voice.file_id === "string") {
    return { updateId, chatId: chat.id, kind: "voice", text: "", fileId: voice.file_id, seconds: typeof voice.duration === "number" ? voice.duration : 0 };
  }
  return { updateId, chatId: chat.id, kind: "unsupported", text: "" };
}

/** /start, /help and bare greetings get the welcome text instead of a fact-check. */
export function isCommand(text: string): boolean {
  return /^\s*\/(start|help)(@\w+)?\b/i.test(text);
}

/** formatReply() uses WhatsApp markup (*bold*, _italic_); Telegram is sent as plain text, so strip the markers. */
export function toPlain(s: string): string {
  return s.replace(/\*([^*\n]+)\*/g, "$1").replace(/^_(.+)_$/gm, "$1");
}
