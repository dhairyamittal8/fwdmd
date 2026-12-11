import EVIDENCE from "@/data/evidence.json";
import { SHOW_MIN, radarSnapshot } from "@/lib/radar";
import { EnglishOnlyNote } from "@/components/site-chrome";

export const metadata = { title: "Myth radar · FwdMD" };
export const revalidate = 600;

const myth = new Map((EVIDENCE as { id: string; myth: string; source_org: string }[]).map((e) => [e.id, e]));
const shown = (n: number) => (n < SHOW_MIN ? `<${SHOW_MIN}` : String(n));

export default async function Radar() {
  const rows = await radarSnapshot();
  const live = (rows ?? []).filter((r) => r.counts.some((c) => c >= SHOW_MIN)).slice(0, 25);
  return (
    <article lang="en" className="space-y-6">
      <EnglishOnlyNote />
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">Myth radar</h1>
        <p className="text-muted-foreground">
          Which health myths people are checking on FwdMD this fortnight, by language, and which ones are suddenly rising.
          Health workers and fact-checkers can use it to see a rumour spreading before it peaks.
        </p>
      </header>

      {rows === null ? (
        <p className="rounded-md border p-4 text-sm">The radar is off on this copy of FwdMD. It needs the optional shared store to be set up.</p>
      ) : live.length === 0 ? (
        <p className="rounded-md border p-4 text-sm">Not enough checks yet. A myth shows up here once it has at least {SHOW_MIN} checks in a day.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2 pr-3">Myth</th>
                <th className="py-2 pr-3">Language</th>
                <th className="py-2 pr-3">Last 7 days</th>
                <th className="py-2 pr-3">Yesterday</th>
              </tr>
            </thead>
            <tbody>
              {live.map((r) => (
                <tr key={`${r.id}|${r.lang}`} className="border-b align-top">
                  <td className="py-2 pr-3">
                    {r.alert && <span className="mr-2 rounded bg-red-600 px-1.5 py-0.5 text-xs font-semibold text-white">Rising</span>}
                    {myth.get(r.id)?.myth ?? r.id}
                  </td>
                  <td className="py-2 pr-3">{r.lang}</td>
                  <td className="py-2 pr-3 tabular-nums">{shown(r.week)}</td>
                  <td className="py-2 pr-3 tabular-nums">{shown(r.counts[r.counts.length - 1])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="space-y-2 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">How it stays private</h2>
        <p>
          For each answer that rates a claim false or misleading, FwdMD adds one to a counter for that myth, language and day.
          Nothing else is kept: no message, no hash of it, no phone number or IP address. Counters are deleted after 60 days.
        </p>
        <p>
          The numbers you see have random noise added (differential privacy, epsilon 1 per myth, language and day), and counts
          under {SHOW_MIN} are hidden, so no one can tell from this page whether any one person checked a myth. &quot;Rising&quot; means
          yesterday was well above the week before. In simulation it fires by chance about once per 100 myth-days and catches a
          tripling of a myth checked 10 times a day within 3 days in over 99% of runs. The full numbers are in
          eval/radar/RESULTS_RADAR.md.
        </p>
      </section>
    </article>
  );
}
