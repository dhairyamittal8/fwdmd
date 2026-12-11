"use client";

import { useUiLang } from "@/components/ui-lang";
import { evalText, type EvalNumbers } from "@/lib/eval-strings";

export default function EvalSummary({ nums }: { nums: EvalNumbers }) {
  const { ui } = useUiLang();
  const t = evalText(ui, nums);
  return (
    <section lang={ui} className="space-y-2 rounded-md border px-4 py-3" aria-labelledby="eval-summary">
      <h2 id="eval-summary" className="text-lg font-semibold">
        {t.title}
      </h2>
      {t.paras.map((p) => (
        <p key={p} className="text-sm leading-relaxed">
          {p}
        </p>
      ))}
    </section>
  );
}
