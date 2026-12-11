# Telegram bot (free, ~5 minutes)

Telegram is the fastest way to put FwdMD in people's pockets: no business verification, no per-message fees, and a
bot works in any country. Anyone can message it; nothing is stored.

## 1. Create the bot
1. In Telegram, open **@BotFather** and send `/newbot`. Pick a name and a username ending in `bot`.
2. BotFather replies with a token. Treat it like a password.

## 2. Deploy and set env vars (Vercel free tier works)
```
TELEGRAM_BOT_TOKEN=<token from BotFather>
TELEGRAM_WEBHOOK_SECRET=<any long random string, e.g. output of: openssl rand -hex 24>
```
For AI answers also set `GEMINI_API_KEY` (free) or `ANTHROPIC_API_KEY`. With neither, the bot answers in free quick mode.

## 3. Point Telegram at your deployment
Run this once, in your own terminal (the values come from your environment, nothing is printed):
```
curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=https://YOUR-DOMAIN/api/telegram" \
  --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}"
```
Expect `{"ok":true,...}`. Then message your bot: `/start`, then paste a forward.

## Behaviour and safety
- Requests without the secret header are rejected (403); the bot is off (503) until both env vars are set.
- Only private chats are answered. Groups, channels, edits and photos are ignored or told to paste text.
- 10 checks per chat per hour per server instance; Telegram retries are de-duplicated.
- Message text is never logged or stored. See `/privacy`.

## Test locally without Telegram
```
TELEGRAM_BOT_TOKEN=dummy TELEGRAM_WEBHOOK_SECRET=test npm run dev
node scripts/simulate-telegram.mjs
```
The simulator posts a signed update (and a wrong-secret one that must be rejected). The reply send fails harmlessly
because the token is a dummy.

## Voice notes

With `GEMINI_API_KEY` set, the bot also checks voice notes (up to 2 minutes). It downloads the clip, asks Gemini to write down the words in the language spoken, replies with "I heard: …" above the usual check, and keeps nothing. Without a Gemini key it asks the person to type the message instead.
