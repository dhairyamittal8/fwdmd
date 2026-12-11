"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { pickUiLang, type UiLang } from "@/lib/ui-strings";

export const LANG_KEY = "fwdmd-ui-lang";

const Ctx = createContext<{ ui: UiLang; setUi: (l: UiLang) => void }>({
  ui: "en",
  setUi: () => {},
});

/** Holds the page language chosen on the check page (saved on this phone only), so the menu, footer and privacy page follow it. */
export function UiLangProvider({ children }: { children: React.ReactNode }) {
  const [ui, set] = useState<UiLang>("en");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(LANG_KEY);
    } catch {
      // storage blocked (private mode): fall back to the browser's language
    }
    set(pickUiLang(saved, navigator.languages ?? [navigator.language]));
  }, []);

  useEffect(() => {
    document.documentElement.lang = ui;
  }, [ui]);

  function setUi(l: UiLang) {
    set(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
  }

  return <Ctx.Provider value={{ ui, setUi }}>{children}</Ctx.Provider>;
}

export const useUiLang = () => useContext(Ctx);
