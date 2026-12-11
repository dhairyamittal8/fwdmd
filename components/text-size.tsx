"use client";

import { useEffect } from "react";

export const BIG_TEXT_KEY = "fwdmd-big-text";

/** Applies the "Bigger text" choice from the check page on every page. Tailwind sizes are in rem, so this scales all of it. */
export default function TextSize() {
  useEffect(() => {
    try {
      if (localStorage.getItem(BIG_TEXT_KEY) === "1") document.documentElement.style.fontSize = "120%";
    } catch {}
  }, []);
  return null;
}
