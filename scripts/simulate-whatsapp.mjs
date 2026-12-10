// Send a signed, Meta-shaped webhook payload to a local FwdMD server.
//   WHATSAPP_APP_SECRET=dev-secret node scripts/simulate-whatsapp.mjs "forward text" [url]
import { createHmac } from "node:crypto";

const text = process.argv[2];
const url = process.argv[3] ?? "http://localhost:3000/api/whatsapp";
const secret = process.env.WHATSAPP_APP_SECRET;
if (!text || !secret) {
  console.error('Usage: WHATSAPP_APP_SECRET=... node scripts/simulate-whatsapp.mjs "forward text" [url]');
  process.exit(1);
}
const body = JSON.stringify({
  object: "whatsapp_business_account",
  entry: [{ id: "0", changes: [{ field: "messages", value: { messaging_product: "whatsapp", messages: [
    { id: `wamid.sim-${Date.now()}`, from: "15550001111", timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: text } },
  ] } }] }],
});
const sig = "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-hub-signature-256": sig }, body });
console.log(res.status, await res.text());
const bad = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-hub-signature-256": "sha256=00" }, body });
console.log("wrong signature ->", bad.status, "(expected 401)");
