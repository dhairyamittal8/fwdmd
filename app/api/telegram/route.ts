import { after } from "next/server";
import { POST as check } from "../check/route";
import type { CheckResult } from "@/lib/schema";
import { trustedRequests } from "@/lib/internal";
import { BUSY, UNSUPPORTED, WELCOME, formatReply, makeDedupe, makeLimiter } from "@/lib/whatsapp";
import { isCommand, parseUpdate, toPlain, verifySecret, type TgIncoming } from "@/lib/telegram";
import { MAX_VOICE_SECONDS, VOICE_OFF, VOICE_TOO_LONG, VOICE_UNCLEAR, heardLine, telegramVoice, transcribe } from "@/lib/transcribe";

// Telegram bot webhook. Free: no business verification, no per-message fees. Setup is in docs/TELEGRAM.md.
// Env (all required): TELEGRAM_BOT_TOKEN (from @BotFather) and TELEGRAM_WEBHOOK_SECRET (any random string you
// also pass to setWebhook as secret_token). Unsigned requests are rejected. Message content is never logged.
export const runtime = "nodejs";
export const maxDuration = 60;

const allow = makeLimiter(10, 60 * 60 * 1000); // 10 checks per chat per hour per server instance
const fresh = makeDedupe();
const GREETING = /^\s*(hi|hello|hey|start|help|namaste|नमस्ते|হ্যালো|হাই)\W*$/i;

async function send(chatId: number, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: toPlain(text).slice(0, 4096), disable_web_page_preview: true }),
    });
    if (!res.ok) console.error("telegram send failed", res.status); // status only
  } catch {
    console.error("telegram send failed (network)");
  }
}

async function handle(m: TgIncoming) {
  if (!fresh(m.updateId)) return; // Telegram retries on slow replies; answer once
  if (m.kind === "unsupported") return send(m.chatId, UNSUPPORTED);
  let heard = "";
  if (m.kind === "voice") {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return send(m.chatId, VOICE_OFF);
    if ((m.seconds ?? 0) > MAX_VOICE_SECONDS) return send(m.chatId, VOICE_TOO_LONG);
    if (!allow(String(m.chatId))) return send(m.chatId, BUSY);
    const audio = await telegramVoice(process.env.TELEGRAM_BOT_TOKEN!, m.fileId!);
    const words = audio && (await transcribe(audio.bytes, audio.mime, key, process.env.GEMINI_MODEL));
    if (!words) return send(m.chatId, VOICE_UNCLEAR);
    heard = heardLine(words) + "\n\n";
    m = { ...m, kind: "text", text: words };
  } else {
    if (isCommand(m.text) || GREETING.test(m.text)) return send(m.chatId, WELCOME);
    if (!allow(String(m.chatId))) return send(m.chatId, BUSY);
  }
  const internal = new Request("http://internal/api/check", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: m.text }),
  });
  trustedRequests.add(internal); // per-chat limit already applied above
  const res = await check(internal);
  const data = (await res.json().catch(() => ({}))) as Partial<CheckResult> & { error?: string };
  if (!res.ok || !data.claims) return send(m.chatId, heard + (data.error ?? "Sorry, I couldn't check that. Please try again."));
  return send(m.chatId, heard + formatReply(data as CheckResult));
}

export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !process.env.TELEGRAM_BOT_TOKEN) return new Response("Not configured", { status: 503 });
  if (!verifySecret(req.headers.get("x-telegram-bot-api-secret-token"), secret)) {
    return new Response("Forbidden", { status: 403 });
  }
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const msg = parseUpdate(payload);
  if (msg) after(async () => handle(msg).catch(() => console.error("telegram handler error")));
  return new Response("ok", { status: 200 });
}
