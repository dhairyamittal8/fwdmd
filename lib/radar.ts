// Myth radar: privacy-safe counts of which pack myths people are checking, per day and language.
//
// What is stored: for each check that FwdMD rates (FALSE or MISLEADING, not held back), one counter per cited evidence
// entry and language for that UTC day. No text, no hash of the text, no IP, no account. Counters expire after 60 days.
// Off unless the optional Upstash store is configured.
//
// What is shown: each day's count plus Laplace noise (epsilon 1 per entry, language and day; one check changes a cell
// by at most 1). The noise is fixed per cell (derived from a server secret), so asking again does not average it away.
// Cells under 10 after noise are shown as "fewer than 10". Alerts are computed only from the noisy counts.
// The detector mirrors eval/radar/simulate_radar.R, which measures its false-alarm rate and power; tests check parity.
import { createHash } from "node:crypto";
import { kvCommand, kvConfig } from "./kv.ts";
import type { CheckResult } from "./schema.ts";

type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;

export const EPSILON = 1;
export const SHOW_MIN = 10;
export const KEEP_DAYS = 60;
export const BASELINE_DAYS = 7;
export const GUARD_DAYS = 2;

export const day = (d: Date) => d.toISOString().slice(0, 10);

/** The counter fields a result adds to, "entryId|Language". Only rated, not held-back, claims count. */
export function radarCells(r: CheckResult): string[] {
  if (r.certified?.abstained) return [];
  const ids = r.claims.filter((c) => c.verdict === "FALSE" || c.verdict === "MISLEADING").flatMap((c) => c.sources.map((s) => s.id));
  return [...new Set(ids)].map((id) => `${id}|${r.detected_language}`);
}

export async function recordRadar(r: CheckResult, now = new Date(), env: Env = process.env, f: Fetch = fetch): Promise<void> {
  if (!kvConfig(env)) return;
  const cells = radarCells(r);
  if (cells.length === 0) return;
  const key = `fwdmd:v1:radar:${day(now)}`;
  await Promise.all(cells.map((c) => kvCommand(["HINCRBY", key, c, 1], env, f)));
  await kvCommand(["EXPIRE", key, KEEP_DAYS * 86400], env, f);
}

/** Laplace(0, scale) noise that is fixed for a given seed: the inverse CDF of a uniform taken from a hash. */
export function laplaceFromSeed(seed: string, scale = 1 / EPSILON): number {
  const h = createHash("sha256").update(seed).digest();
  const u = (h.readUIntBE(0, 6) + 0.5) / 2 ** 48 - 0.5; // (-0.5, 0.5)
  return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
}

export function noisy(count: number, secret: string, dayStr: string, cell: string): number {
  return Math.max(0, Math.round(count + laplaceFromSeed(`${secret}|${dayStr}|${cell}`)));
}

/**
 * EARS C2-style alert on a daily series (oldest first, last = the day being judged): baseline is the 7 days that end
 * 2 days before it. Alert when the day has at least SHOW_MIN and exceeds mean + 3 sd, with sd at least sqrt(max(mean, 1))
 * (the Poisson floor, so a flat baseline doesn't alert on tiny bumps).
 */
export function detect(series: number[]): { alert: boolean; mean: number; threshold: number } {
  const x = series[series.length - 1];
  const base = series.slice(-(1 + GUARD_DAYS + BASELINE_DAYS), -(1 + GUARD_DAYS));
  const mean = base.reduce((a, b) => a + b, 0) / (base.length || 1);
  const sd = Math.sqrt(base.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(base.length - 1, 1));
  const threshold = mean + 3 * Math.max(sd, Math.sqrt(Math.max(mean, 1)));
  return { alert: base.length === BASELINE_DAYS && x >= SHOW_MIN && x > threshold, mean, threshold };
}

export type RadarRow = { id: string; lang: string; days: string[]; counts: number[]; week: number; alert: boolean };

/** Noisy daily counts for the last `n` days, one row per entry and language that shows up, plus alerts on the last full day. */
export async function radarSnapshot(n = 14, now = new Date(), env: Env = process.env, f: Fetch = fetch): Promise<RadarRow[] | null> {
  const cfg = kvConfig(env);
  if (!cfg) return null;
  const secret = createHash("sha256").update("fwdmd-radar|" + cfg.token).digest("hex");
  const days = Array.from({ length: n }, (_, i) => day(new Date(now.getTime() - (n - i) * 86400000))); // up to yesterday
  const raw = await Promise.all(days.map((d) => kvCommand(["HGETALL", `fwdmd:v1:radar:${d}`], env, f)));
  const perDay = raw.map((r) => {
    const m = new Map<string, number>();
    if (Array.isArray(r)) for (let i = 0; i + 1 < r.length; i += 2) m.set(String(r[i]), Number(r[i + 1]) || 0);
    return m;
  });
  const cells = new Set(perDay.flatMap((m) => [...m.keys()]));
  const rows: RadarRow[] = [];
  for (const cell of cells) {
    const counts = days.map((d, i) => noisy(perDay[i].get(cell) ?? 0, secret, d, cell));
    const [id, lang] = cell.split("|");
    rows.push({ id, lang, days, counts, week: counts.slice(-7).reduce((a, b) => a + b, 0), alert: detect(counts).alert });
  }
  return rows.sort((a, b) => Number(b.alert) - Number(a.alert) || b.week - a.week);
}
