"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site-strings";
import { useUiLang } from "@/components/ui-lang";

const LINKS = [
  { href: "/", key: "check" },
  { href: "/how-it-works", key: "how" },
  { href: "/radar", key: "radar" },
  { href: "/evaluation", key: "evaluation" },
  { href: "/privacy", key: "privacy" },
] as const;

export default function Nav() {
  const { ui } = useUiLang();
  const path = usePathname();
  const t = SITE[ui];
  return (
    <header className="bg-primary text-primary-foreground">
      <nav aria-label={t.menu} className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
        <Link href="/" lang="en" className="mr-auto text-lg font-bold tracking-tight">
          FwdMD
        </Link>
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={path === l.href ? "page" : undefined}
            className="inline-flex min-h-9 items-center text-sm underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline"
          >
            {t.nav[l.key]}
          </Link>
        ))}
      </nav>
    </header>
  );
}
