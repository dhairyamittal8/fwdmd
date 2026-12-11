"use client";

import { SITE } from "@/lib/site-strings";
import { useUiLang } from "@/components/ui-lang";

export function SkipLink() {
  const { ui } = useUiLang();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-20 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-foreground focus:shadow"
    >
      {SITE[ui].skip}
    </a>
  );
}

export function Footer() {
  const { ui } = useUiLang();
  return (
    <footer className="fixed inset-x-0 bottom-0 z-10 border-t border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm font-medium text-amber-900">
      {SITE[ui].footer}
    </footer>
  );
}

/** On pages that are still English only, says so in the chosen language. The page's own article is marked lang="en". */
export function EnglishOnlyNote() {
  const { ui } = useUiLang();
  if (ui === "en") return null;
  return (
    <p lang={ui} className="rounded-md border bg-muted px-3 py-2 text-sm">
      {SITE[ui].englishOnly}
    </p>
  );
}
