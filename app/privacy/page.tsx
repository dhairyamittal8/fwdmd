import Link from "next/link";

export const metadata = { title: "Privacy · FwdMD" };

export default function Privacy() {
  return (
    <article className="space-y-6">
      <h1 className="text-2xl font-bold">Privacy</h1>
      <p className="text-sm text-muted-foreground">
        FwdMD is a student project. It is not medical advice, and it is not a substitute for a doctor.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">What happens to what you send</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>The text (and screenshot, if you add one) is used once to produce your answer. We do not keep a database of messages.</li>
          <li>To save cost, a repeated identical forward may be answered from a short-lived in-memory cache. It is keyed by a one-way hash, holds only the answer, and is lost when the server restarts. If the operator enables an optional shared cache (Upstash Redis), the same hashed key and answer are kept there for up to 6 hours instead.</li>
          <li>
            If the shared store is enabled, each answer that rates a claim false or misleading also adds one to a counter for
            that myth, language and day, for the public <Link className="underline" href="/radar">myth radar</Link>. The counter holds no
            text, hash, phone number or IP address, is deleted after 60 days, and is only ever shown with random noise added.
          </li>
          <li>
            &quot;Speak instead&quot; and &quot;Read aloud&quot; use your browser&apos;s own speech features. FwdMD never receives
            audio. Some browsers (for example Chrome) send what you say to their maker&apos;s speech service to turn it into text,
            under that company&apos;s terms.
          </li>
          <li>
            Voice notes sent to the Telegram or WhatsApp bot are only understood if the operator has set up Google&apos;s Gemini
            API. The audio is downloaded once, sent to Gemini to turn it into text, and not kept. Google&apos;s terms, described below, apply.
          </li>
          <li>We do not ask for your name, phone number or account. We do not use ads or tracking cookies.</li>
          <li>
            In AI mode, your text or screenshot is sent to Anthropic&apos;s Claude API to read and check it. Anthropic&apos;s own
            terms apply to that step. In quick mode the check runs on our server with no AI service.
          </li>
          <li>
            Depending on how this copy of FwdMD is set up, AI mode may use Google&apos;s Gemini API instead. On Google&apos;s free
            tier, Google may use submitted content to improve its products, so do not send anything private. The operator of
            each deployment chooses the provider.
          </li>
          <li>
            On Telegram, messages pass through Telegram&apos;s servers under its own terms. We reply and do not store the
            conversation.
          </li>
          <li>
            On WhatsApp, Meta delivers your messages to us under WhatsApp&apos;s own terms. We reply and do not store the
            conversation. Each number can make a limited number of checks per hour.
          </li>
          <li>Hosting providers may keep short-lived technical logs (for example the time of a request and an error code), but not the text you send.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Please don&apos;t send</h2>
        <p>Names, phone numbers, medical records or anything else you would not want a third-party service to see. Paste only the forward.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Wrong or unclear answer?</h2>
        <p>
          The checker only answers from a small set of WHO, ICMR and MoHFW sources and says &quot;unverified&quot; when it is unsure.
          It can still be wrong. If something looks off, check with a doctor and the cited source.
        </p>
      </section>
    </article>
  );
}
