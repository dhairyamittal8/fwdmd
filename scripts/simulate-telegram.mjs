// Posts a sample Telegram update to a local dev server. Usage: node scripts/simulate-telegram.mjs [baseUrl]
const base = process.argv[2] || "http://localhost:3000";
const secret = process.env.TELEGRAM_WEBHOOK_SECRET || "test";
const update = { update_id: Date.now(), message: { chat: { id: 1, type: "private" }, text: "dengue mein kiwi khao, platelets badh jayenge" } };
async function post(headerSecret) {
  const res = await fetch(`${base}/api/telegram`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": headerSecret },
    body: JSON.stringify(update),
  });
  return res.status;
}
console.log("correct secret ->", await post(secret), "(expect 200)");
console.log("wrong secret   ->", await post("nope"), "(expect 403)");
