"use client";

import Link from "next/link";
import { howText } from "@/lib/how-strings";
import { SITE } from "@/lib/site-strings";
import { useUiLang } from "@/components/ui-lang";

export default function HowContent({ entries }: { entries: number }) {
  const { ui } = useUiLang();
  const h = howText(ui, entries);
  return (
    <article lang={ui} className="space-y-6">
      <h1 className="text-2xl font-bold">{h.title}</h1>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{h.stepsTitle}</h2>
        <ol className="list-decimal space-y-1 pl-5">
          {h.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{h.modesTitle}</h2>
        <ul className="list-disc space-y-1 pl-5">
          {h.modes.map(([lead, text]) => (
            <li key={lead}>
              <strong>{lead}</strong> {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{h.safetyTitle}</h2>
        <ul className="list-disc space-y-1 pl-5">
          {h.safety.map(([lead, text]) => (
            <li key={lead}>
              <strong>{lead}</strong> {text}
            </li>
          ))}
        </ul>
      </section>

      <section id="certified" className="space-y-2">
        <h2 className="text-lg font-semibold">{h.certTitle}</h2>
        {h.cert.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p>
          <Link className="underline" href="/evaluation">
            {SITE[ui].nav.evaluation}
          </Link>
        </p>
      </section>

      <p className="text-sm text-muted-foreground">{h.note}</p>
    </article>
  );
}
