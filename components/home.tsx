"use client";

import { useEffect, useState } from "react";
import Checker from "@/components/checker";
import { UI, UI_LANGS, pickUiLang, type UiLang } from "@/lib/ui-strings";

import { BIG_TEXT_KEY as SIZE_KEY } from "@/components/text-size";

const LANG_KEY = "fwdmd-ui-lang";

/** The check page, in English, Hindi or Bengali, with a bigger-text switch. Both choices stay on this phone only. */
export default function Home() {
  const [ui, setUi] = useState<UiLang>("en");
  const [big, setBig] = useState(false);

  useEffect(() => {
    let saved: string | null = null;
    let savedBig: string | null = null;
    try {
      saved = localStorage.getItem(LANG_KEY);
      savedBig = localStorage.getItem(SIZE_KEY);
    } catch {
      // storage blocked (private mode): fall back to the browser's language
    }
    setUi(pickUiLang(saved, navigator.languages ?? [navigator.language]));
    setBig(savedBig === "1");
  }, []);

  useEffect(() => {
    document.documentElement.lang = ui;
    return () => {
      document.documentElement.lang = "en"; // the other pages are in English
    };
  }, [ui]);

  useEffect(() => {
    // Tailwind sizes are in rem, so scaling the root font scales the whole page, buttons included.
    document.documentElement.style.fontSize = big ? "120%" : "";
  }, [big]);

  function chooseLang(l: UiLang) {
    setUi(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
  }

  function toggleBig() {
    setBig((b) => {
      try {
        localStorage.setItem(SIZE_KEY, b ? "0" : "1");
      } catch {}
      return !b;
    });
  }

  const t = UI[ui];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span id="ui-lang-label" className="text-muted-foreground">
          {t.languageLabel}:
        </span>
        <div role="group" aria-labelledby="ui-lang-label" className="flex flex-wrap gap-1">
          {UI_LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              aria-pressed={ui === l.code}
              onClick={() => chooseLang(l.code)}
              className={
                "min-h-9 rounded-md border px-3 py-1 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 " +
                (ui === l.code ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent")
              }
            >
              {l.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={big}
          onClick={toggleBig}
          className={
            "ml-auto min-h-9 rounded-md border px-3 py-1 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 " +
            (big ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent")
          }
        >
          <span aria-hidden="true">A+ </span>
          {t.biggerText}
        </button>
      </div>
      <div>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-muted-foreground">{t.intro}</p>
      </div>
      <Checker ui={ui} />
    </div>
  );
}
