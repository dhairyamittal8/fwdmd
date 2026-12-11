// Direction checker for quick mode. Pure, no path aliases, so `node --test` and the eval scripts can import it.
//
// Quick mode matches a forward to the evidence pack by shared words, so it cannot tell "papaya leaf cures dengue"
// from "papaya leaf does not cure dengue". This small model (trained in base R by eval/polarity/train_polarity.R)
// estimates whether a forward pushes a myth or gives correct advice. Normalisation and hashing must match the R
// script exactly; tests/polarity.test.ts pins a few scores.
import type { CheckResult } from "./schema.ts";
import { aboutMythReply, type Lang, type OfflineEvidence } from "./offline.ts";

export type PolarityModel = {
  D: number;
  nmin: number;
  nmax: number;
  mod: number;
  gate: number;
  cues: Record<string, string[]>;
  bias: number;
  w: number[];
};

export function normalise(s: string): string {
  const t = s
    .replace(/[A-Z]/g, (c) => c.toLowerCase())
    .replace(/[.,!?;:'"()[\]{}/|*_।–—-]/gu, " ")
    .replace(/[ \t\r\n]+/g, " ")
    .replace(/^ +| +$/g, "");
  return ` ${t} `;
}

/** Feature vector: hashed char n-gram counts (log1p, L2-normalised), then one log1p count per cue group. */
export function features(text: string, m: PolarityModel): Float64Array {
  const t = normalise(text);
  const cps = Array.from(t, (c) => c.codePointAt(0) as number);
  const groups = Object.values(m.cues);
  const v = new Float64Array(m.D + groups.length);
  for (let k = m.nmin; k <= m.nmax; k++) {
    for (let i = 0; i + k <= cps.length; i++) {
      let h = 0;
      for (let j = i; j < i + k; j++) h = (h * 131 + cps[j]) % m.mod;
      v[h % m.D] += 1;
    }
  }
  let norm = 0;
  for (let i = 0; i < m.D; i++) {
    v[i] = Math.log1p(v[i]);
    norm += v[i] * v[i];
  }
  norm = Math.sqrt(norm);
  if (norm > 0) for (let i = 0; i < m.D; i++) v[i] /= norm;
  groups.forEach((phrases, g) => {
    v[m.D + g] = Math.log1p(phrases.filter((p) => t.includes(p)).length);
  });
  return v;
}

/** Probability that the forward pushes a myth rather than giving correct advice. */
export function mythProbability(text: string, m: PolarityModel): number {
  const x = features(text, m);
  let z = m.bias;
  for (let i = 0; i < x.length; i++) if (x[i] !== 0) z += x[i] * m.w[i];
  return 1 / (1 + Math.exp(-z));
}

/**
 * Quick mode's usual reply says "this message is false". If the forward instead reads like correct advice, keep the
 * claims (the myth itself is still false) but switch to a reply that names the myth and gives the fact without
 * calling the forward false. Nothing is held back, so no catch is lost; a wrong guess only softens the wording.
 */
export function wordByDirection(result: CheckResult, text: string, m: PolarityModel, evidence: OfflineEvidence[]): CheckResult {
  const top = result.claims.find((c) => (c.verdict === "FALSE" || c.verdict === "MISLEADING") && c.sources.length);
  if (!top) return result;
  const p = mythProbability(text, m);
  const e = evidence.find((x) => x.id === top.sources[0].id);
  if (p >= m.gate || !e) return { ...result, direction: { myth_probability: p, softened: false } };
  return { ...result, reply: aboutMythReply(result.detected_language as Lang, e), direction: { myth_probability: p, softened: true } };
}
