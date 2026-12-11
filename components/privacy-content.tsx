"use client";

import Link from "next/link";
import { SITE } from "@/lib/site-strings";
import { useUiLang } from "@/components/ui-lang";

export default function PrivacyContent() {
  const { ui } = useUiLang();
  const p = SITE[ui].privacy;
  const [before, link, after] = p.radar;
  return (
    <article className="space-y-6">
      <h1 className="text-2xl font-bold">{p.title}</h1>
      <p className="text-sm text-muted-foreground">{p.intro}</p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{p.sentTitle}</h2>
        <ul className="list-disc space-y-1 pl-5">
          {p.items.slice(0, 2).map((s) => (
            <li key={s}>{s}</li>
          ))}
          <li>
            {before}
            <Link className="underline" href="/radar">
              {link}
            </Link>
            {after}
          </li>
          {p.items.slice(2).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{p.dontTitle}</h2>
        <p>{p.dont}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{p.wrongTitle}</h2>
        <p>{p.wrong}</p>
      </section>
    </article>
  );
}
