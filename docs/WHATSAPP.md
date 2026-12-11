# FwdMD on WhatsApp

People get these forwards on WhatsApp, so FwdMD can answer there. The webhook (`app/api/whatsapp/route.ts`) runs on Meta's
WhatsApp Cloud API. A user forwards or pastes a health message to your number and gets back verdicts, sources and a reply
they can send on, in their own language.

**Cost:** the Cloud API has a free tier, and replies to a message the user sent you within 24 hours are free service
conversations. The webhook needs a host (Vercel's free tier is enough). With no `ANTHROPIC_API_KEY` it answers in
quick mode (`lib/offline.ts`), so the bot works at zero model cost; with a key it uses Claude and falls back to quick
mode if the AI call fails.

**Privacy:** nothing is stored. Message text is never logged (only HTTP status codes on send failures). Unsigned
webhooks are refused. Each sender is limited to 10 checks per hour.

## Setup (about 20 minutes, done by you, in your own Meta account)

1. Create a Meta developer app (type Business) and add the **WhatsApp** product. Meta gives you a test phone number.
2. Note the **Phone number ID**, a **temporary access token** (later create a permanent System User token), and the
   **App secret** (App settings, Basic).
3. Set these environment variables where the app is deployed (never commit them):

   | Variable | Meaning |
   |---|---|
   | `WHATSAPP_VERIFY_TOKEN` | any string you choose; Meta echoes it during setup |
   | `WHATSAPP_APP_SECRET` | the app secret; used to verify `X-Hub-Signature-256` (required) |
   | `WHATSAPP_ACCESS_TOKEN` | token used to send replies |
   | `WHATSAPP_PHONE_NUMBER_ID` | the sending number's ID |
   | `ANTHROPIC_API_KEY` | optional; without it the bot uses quick (no-AI) mode |

4. Deploy, then in the Meta dashboard (WhatsApp, Configuration) set the callback URL to
   `https://<your-host>/api/whatsapp` and the verify token to your `WHATSAPP_VERIFY_TOKEN`. Subscribe to **messages**.
5. Message the test number from a phone you added as a recipient. Send `hi` for the welcome text, then a forward.

## Test locally without WhatsApp

```bash
npm run dev
export WHATSAPP_APP_SECRET=dev-secret WHATSAPP_VERIFY_TOKEN=dev-token   # also set before `npm run dev`
node scripts/simulate-whatsapp.mjs "Dengue mein bakri ka doodh pilao, platelets badh jaate hain"
```

With no `WHATSAPP_ACCESS_TOKEN` the handler computes the reply but does not send it. A signed payload gets `200 ok`; a
wrong signature gets `401`.

## Before going public

- Meta requires business verification and an approved display name before you can message the general public; the test
  number only reaches people you add.
- Add a privacy notice and a way for people to report a wrong answer.
- Have native speakers review the Hindi and Bengali output. The evidence pack's facts are English only, and quick mode
  does not translate them.
- Not medical advice. Keep the disclaimer.

## Voice notes

With `GEMINI_API_KEY` set, the bot also checks voice notes (up to 2 minutes). It downloads the clip, asks Gemini to write down the words in the language spoken, replies with "I heard: …" above the usual check, and keeps nothing. Without a Gemini key it asks the person to type the message instead.
