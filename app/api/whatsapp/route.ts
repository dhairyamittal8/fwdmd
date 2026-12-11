import { after } from "next/server";
import { POST as check } from "../check/route";
import type { CheckResult } from "@/lib/schema";
import { trustedRequests } from "@/lib/internal";
import { VOICE_OFF, VOICE_UNCLEAR, heardLine, transcribe, whatsappVoice } from "@/lib/transcribe";
import {
  BUSY,
  UNSUPPORTED,
  WELCOME,
  formatReply,
  makeDedupe,
  makeLimiter,
  parseIncoming,
  verifySignature,
  type Incoming,
} from "@/lib/whatsapp";

// WhatsApp Cloud API webhook (Meta). Free to run: user-initiated conversations get a 24 h free reply window.
// Setup is in docs/WHATSAPP.md. Env: WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET (required), and to actually send
// replies WHATSAPP_ACCESS_TOKEN + WHATSAPP_PHONE_NUMBER_ID. Without the last two it computes but does not send.
export const runtime = "nodejs";
export const maxDuration = 60;

const GRAPH = "https://graph.facebook.com/v21.0";
const allow = makeLimiter(10, 60 * 60 * 1000); // 10 checks per sender per hour per server instance
const fresh = makeDedupe();
const GREETING = /^\s*(hi|hello|hey|start|help|namaste|नमस्ते|হ্যালো|হাই)\W*$/i;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (token && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === token) {
    return new Response(q.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

async function send(to: string, body: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return; // dry run
  try {
    const res = await fetch(`${GRAPH}/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body, preview_url: false } }),
    });
    if (!res.ok) console.error("whatsapp send failed", res.status); // status only: never log message content
  } catch {
    console.error("whatsapp send failed (network)");
  }
}

async function handle(m: Incoming) {
  if (!fresh(m.id)) return; // Meta retries deliveries; reply once
  if (m.kind === "unsupported") return send(m.from, UNSUPPORTED);
  let heard = "";
  if (m.kind === "voice") {
    const key = process.env.GEMINI_API_KEY;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    if (!key || !token) return send(m.from, VOICE_OFF);
    if (!allow(m.from)) return send(m.from, BUSY);
    const audio = await whatsappVoice(GRAPH, token, m.mediaId!);
    const words = audio && (await transcribe(audio.bytes, audio.mime, key, process.env.GEMINI_MODEL));
    if (!words) return send(m.from, VOICE_UNCLEAR);
    heard = heardLine(words) + "\n\n";
    m = { ...m, kind: "text", text: words };
  } else {
    if (GREETING.test(m.text)) return send(m.from, WELCOME);
    if (!allow(m.from)) return send(m.from, BUSY);
  }
  const internal = new Request("http://internal/api/check", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: m.text }),
  });
  trustedRequests.add(internal); // per-sender limit already applied above
  const res = await check(internal);
  const data = (await res.json().catch(() => ({}))) as Partial<CheckResult> & { error?: string };
  if (!res.ok || !data.claims) return send(m.from, heard + (data.error ?? "Sorry, I couldn't check that. Please try again."));
  return send(m.from, heard + formatReply(data as CheckResult));
}

export async function POST(req: Request) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return new Response("Not configured", { status: 503 }); // never accept unsigned webhooks
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"), secret)) {
    return new Response("Bad signature", { status: 401 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const messages = parseIncoming(payload);
  after(async () => {
    for (const m of messages) await handle(m).catch(() => console.error("whatsapp handler error"));
  });
  return new Response("ok", { status: 200 }); // ack fast; Meta retries slow webhooks
}
