import { EnglishOnlyNote } from "@/components/site-chrome";

export const metadata = { title: "How it works · FwdMD" };

export default function HowItWorks() {
  return (
    <article lang="en" className="space-y-6">
      <EnglishOnlyNote />
      <h1 className="text-2xl font-bold">How FwdMD works</h1>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">The pipeline</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>You paste a forward or upload a screenshot. If it&apos;s an image, Claude reads the text from it.</li>
          <li>Claude detects the language (English, Hindi, Bengali or Hinglish) and picks out 1–4 checkable health claims.</li>
          <li>
            Each claim is compared only against our evidence pack: 117 common Indian health myths, each tied to a
            WHO, ICMR, MoHFW, NCDC or PIB Fact Check source.
          </li>
          <li>The answer is checked against a strict schema. If it doesn&apos;t fit, we retry once, then show an error.</li>
          <li>
            You get a verdict per claim with sources, plus a kind reply in the same language to send back. The reply
            leads with the fact, names the myth once, and ends with when to see a doctor, so the true part is what sticks.
          </li>
        </ol>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Safety design</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Evidence-only grounding.</strong> Verdicts come only from the evidence pack, not from the
            model&apos;s general knowledge. Any source the model cites that isn&apos;t in the pack is removed on our server.
          </li>
          <li>
            <strong>Abstention.</strong> If no entry covers a claim, it&apos;s marked UNVERIFIED. A claim rated TRUE, FALSE
            or MISLEADING without a valid source is automatically downgraded to UNVERIFIED.
          </li>
          <li>
            <strong>Red flags.</strong> If a forward urges stopping medicine, skipping the doctor or delaying care, a red
            warning appears at the top.
          </li>
          <li>
            <strong>No data stored.</strong> There&apos;s no database and no login. Your forward is sent to Claude to be
            checked and is not saved by FwdMD.
          </li>
        </ul>
      </section>

      <section id="certified" className="space-y-2">
        <h2 className="text-lg font-semibold">Certified abstention</h2>
        <p>
          Every answer gets a confidence: how strongly the forward&apos;s own words support each evidence entry it cites,
          taking the weakest one. FwdMD gives a verdict only when that confidence clears a cutoff set separately for
          Hindi, Bengali and Hinglish. Each cutoff is chosen from tested forwards with a statistical method called
          conformal risk control, so that on forwards like the tested ones the expected share of harmful answers (correct
          advice called false, a myth called true, or the wrong myth cited) stays at or below 5%. In quick mode the
          confidence is also weighted by how much the forward reads like it pushes a myth rather than correcting one,
          because correct advice shares words with the myth it corrects.
        </p>
        <p>
          The guarantee is only as good as the tested forwards. Today they are AI-written and not yet reviewed by native
          speakers, so treat it as a working method that will be re-run on real forwards. The calibration is done in R
          and published in the repository with every number, including where it fails.
        </p>
      </section>

      <p className="text-sm text-muted-foreground">
        FwdMD is a hackathon prototype. It is not medical advice. In an emergency, see a doctor.
      </p>
    </article>
  );
}
