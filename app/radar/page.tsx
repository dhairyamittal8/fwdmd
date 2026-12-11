import EVIDENCE from "@/data/evidence.json";
import I18N from "@/data/evidence-i18n.json";
import { SHOW_MIN, radarSnapshot } from "@/lib/radar";
import RadarView, { type RadarRow } from "@/components/radar-view";

export const metadata = { title: "Myth radar · FwdMD" };
export const revalidate = 600;

type EntryText = { myth: string };
const myth = new Map((EVIDENCE as { id: string; myth: string }[]).map((e) => [e.id, e.myth]));
const i18n = (I18N as unknown as { entries: Record<string, { Hindi?: EntryText; Bengali?: EntryText }> }).entries;
const shown = (n: number) => (n < SHOW_MIN ? `<${SHOW_MIN}` : String(n));

export default async function Radar() {
  const rows = await radarSnapshot();
  const live: RadarRow[] | null =
    rows === null
      ? null
      : rows
          .filter((r) => r.counts.some((c) => c >= SHOW_MIN))
          .slice(0, 25)
          .map((r) => {
            const en = myth.get(r.id) ?? r.id;
            return {
              key: `${r.id}|${r.lang}`,
              myth: { en, hi: i18n[r.id]?.Hindi?.myth ?? en, bn: i18n[r.id]?.Bengali?.myth ?? en },
              lang: r.lang,
              alert: r.alert,
              week: shown(r.week),
              yesterday: shown(r.counts[r.counts.length - 1]),
            };
          });
  // Only the rows shown are sent to the browser, with their myth in each language, so switching language needs no fetch.
  return <RadarView rows={live} showMin={SHOW_MIN} />;
}
