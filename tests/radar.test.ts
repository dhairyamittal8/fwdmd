import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detect, laplaceFromSeed, noisy, radarCells, radarSnapshot, recordRadar } from "../lib/radar.ts";
import type { CheckResult } from "../lib/schema.ts";

const env = { UPSTASH_REDIS_REST_URL: "https://x.upstash.io", UPSTASH_REDIS_REST_TOKEN: "t" };
const src = (id: string) => ({ id, source_org: "WHO", source_title: "t", source_url: "https://who.int" });
const result = (over: Partial<CheckResult> = {}): CheckResult =>
  ({
    detected_language: "Hindi",
    claims: [
      { claim: "a", verdict: "FALSE", sources: [src("dengue-papaya-leaf"), src("dengue-papaya-leaf")] },
      { claim: "b", verdict: "TRUE", sources: [src("ors-diarrhoea")] },
      { claim: "c", verdict: "MISLEADING", sources: [src("turmeric-cures")] },
    ],
    ...over,
  }) as unknown as CheckResult;

test("radarCells: one cell per rated myth and language, none for true claims or held-back answers", () => {
  assert.deepEqual(radarCells(result()), ["dengue-papaya-leaf|Hindi", "turmeric-cures|Hindi"]);
  assert.deepEqual(radarCells(result({ certified: { abstained: true } } as Partial<CheckResult>)), []);
});

test("recordRadar: never calls the store when off; sends only counters (no text) when on", async () => {
  await recordRadar(result(), new Date(), {}, (() => assert.fail("fetch called")) as unknown as typeof fetch);
  const bodies: unknown[][] = [];
  const f = (async (_u: string, init: RequestInit) => {
    bodies.push(JSON.parse(init.body as string));
    return new Response(JSON.stringify({ result: 1 }));
  }) as unknown as typeof fetch;
  await recordRadar(result(), new Date("2026-12-11T10:00:00Z"), env, f);
  assert.deepEqual(bodies, [
    ["HINCRBY", "fwdmd:v1:radar:2026-12-11", "dengue-papaya-leaf|Hindi", 1],
    ["HINCRBY", "fwdmd:v1:radar:2026-12-11", "turmeric-cures|Hindi", 1],
    ["EXPIRE", "fwdmd:v1:radar:2026-12-11", 60 * 86400],
  ]);
});

test("noise: fixed per cell and day, so asking again can't average it out; roughly Laplace(1)", () => {
  assert.equal(noisy(20, "s", "2026-12-01", "x|Hindi"), noisy(20, "s", "2026-12-01", "x|Hindi"));
  const draws = Array.from({ length: 4000 }, (_, i) => laplaceFromSeed(`seed-${i}`));
  const meanAbs = draws.reduce((a, b) => a + Math.abs(b), 0) / draws.length;
  assert.ok(Math.abs(meanAbs - 1) < 0.08, `mean |noise| ${meanAbs}`);
  assert.ok(Math.abs(draws.reduce((a, b) => a + b, 0) / draws.length) < 0.08);
});

test("detect: matches the R simulation's verdicts on the parity fixture", () => {
  const cases = JSON.parse(readFileSync(new URL("../eval/radar/parity.json", import.meta.url), "utf8")) as { series: number[]; alert: boolean; threshold: number }[];
  assert.ok(cases.some((c) => c.alert) && cases.some((c) => !c.alert));
  for (const c of cases) {
    const d = detect(c.series);
    assert.equal(d.alert, c.alert, JSON.stringify(c.series));
    assert.ok(Math.abs(d.threshold - c.threshold) < 1e-5, JSON.stringify(c));
  }
});

test("radarSnapshot: off without the store; reads 14 days and flags a jump", async () => {
  assert.equal(await radarSnapshot(14, new Date(), {}), null);
  const now = new Date("2026-12-15T12:00:00Z");
  const f = (async (_u: string, init: RequestInit) => {
    const [, key] = JSON.parse(init.body as string) as string[];
    const d = Number(key.slice(-2));
    const n = d === 14 ? 200 : 20; // the last full day jumps tenfold
    return new Response(JSON.stringify({ result: ["dengue-papaya-leaf|Hindi", String(n)] }));
  }) as unknown as typeof fetch;
  const rows = (await radarSnapshot(14, now, env, f))!;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].days.at(-1), "2026-12-14");
  assert.equal(rows[0].alert, true);
  assert.ok(Math.abs(rows[0].counts.at(-1)! - 200) < 15);
});
