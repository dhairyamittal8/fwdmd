"use client";

import { radarText } from "@/lib/radar-strings";
import { UI, type UiLang } from "@/lib/ui-strings";
import { useUiLang } from "@/components/ui-lang";

export type RadarRow = {
  key: string;
  myth: Record<UiLang, string>;
  lang: string;
  alert: boolean;
  week: string;
  yesterday: string;
};

export default function RadarView({ rows, showMin }: { rows: RadarRow[] | null; showMin: number }) {
  const { ui } = useUiLang();
  const t = radarText(ui, showMin);
  const langName = (l: string) => (UI[ui].language as Record<string, string>)[l] ?? l;
  return (
    <article lang={ui} className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-muted-foreground">{t.intro}</p>
      </header>

      {rows === null ? (
        <p className="rounded-md border p-4 text-sm">{t.off}</p>
      ) : rows.length === 0 ? (
        <p className="rounded-md border p-4 text-sm">{t.empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                {t.cols.map((c) => (
                  <th key={c} className="py-2 pr-3">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-b align-top">
                  <td className="py-2 pr-3">
                    {r.alert && <span className="mr-2 rounded bg-red-600 px-1.5 py-0.5 text-xs font-semibold text-white">{t.rising}</span>}
                    {r.myth[ui]}
                  </td>
                  <td className="py-2 pr-3">{langName(r.lang)}</td>
                  <td className="py-2 pr-3 tabular-nums">{r.week}</td>
                  <td className="py-2 pr-3 tabular-nums">{r.yesterday}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="space-y-2 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">{t.privacyTitle}</h2>
        {t.privacy.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </section>
    </article>
  );
}
