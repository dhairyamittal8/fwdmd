// Certified abstention: answer only when the evidence support clears a cutoff that was calibrated per language (and, for
// quick mode, per reading of the direction checker) with
// conformal risk control (eval/conformal/certify.R). Under the calibration assumptions, the expected share of forwards
// that get a harmful answer stays at or below alpha. Below the cutoff FwdMD says it can't confirm the forward.
// Pure functions, relative imports only, so `node --test` can import it.
import { scoreAll, detectLanguage, unverifiedReply, type Aliases, type Lang, type OfflineEvidence } from "./offline.ts";
import type { CheckResult } from "./schema";
import { mythProbability, type PolarityModel } from "./polarity.ts";

export type System = "offline" | "claude" | "gemini";
type Cutoff = number | "never" | null;
/** offline_myth / offline_advice: quick mode calibrated separately for each reading of the direction checker. */
export type Table = System | "offline_myth" | "offline_advice";
export type Thresholds = Partial<Record<Table, Record<string, Record<string, Cutoff>>>> & Record<System, Record<string, Record<string, Cutoff>>>;

/**
 * alpha used in production per system: 5% everywhere. Quick mode reaches 5% because its cutoff also depends on whether
 * the direction checker reads the forward as pushing a myth or giving advice (eval/conformal/RESULTS_CERTIFIED.md).
 */
export const PRODUCTION_ALPHA: Record<System, string> = { offline: "0.05", claude: "0.05", gemini: "0.05" };

const LANGS: Lang[] = ["English", "Hindi", "Bengali", "Hinglish"];

export type CutoffChoice = { cutoff: number; scope: "language" | "pooled" | "none" };

/** The language's own certified cutoff; if that language could not be certified, the pooled one; else never answer. */
export function cutoffFor(th: Thresholds, system: Table, lang: string, alpha = PRODUCTION_ALPHA[system === "offline_myth" || system === "offline_advice" ? "offline" : system]): CutoffChoice {
  const table = th[system]?.[alpha] ?? {};
  const own = table[lang];
  if (typeof own === "number") return { cutoff: own, scope: "language" };
  if (own === "never") return { cutoff: Infinity, scope: "language" };
  const pooled = table["All"];
  if (typeof pooled === "number") return { cutoff: pooled, scope: "pooled" };
  return { cutoff: Infinity, scope: "none" };
}

/**
 * Confidence of an answer: each rated claim is as strong as its best-supported cited entry, and the answer is as
 * strong as its weakest rated claim. -1 when nothing is rated (the answer already abstains).
 */
export function answerConfidence(text: string, citedPerRatedClaim: string[][], evidence: OfflineEvidence[], aliases: Aliases = {}): number {
  const rated = citedPerRatedClaim.filter((ids) => ids.length > 0);
  if (rated.length === 0) return -1;
  const support = new Map(scoreAll(text, evidence, aliases).map((s) => [s.id, s.score]));
  return Math.min(...rated.map((ids) => Math.max(...ids.map((id) => support.get(id) ?? 0))));
}

export type Certification = {
  abstained: boolean;
  alpha: number;
  cutoff: number | null; // null = never answers in this language
  scope: CutoffChoice["scope"];
  confidence: number;
  direction?: "myth" | "advice"; // quick mode only: which direction group's cutoff was used
};

/** Quick mode's cutoff table for this forward: by the direction checker's reading when the thresholds have one. */
export function tableFor(system: System, th: Thresholds, text: string, polarity?: PolarityModel): { table: Table; direction?: "myth" | "advice" } {
  if (system !== "offline" || !polarity || !th.offline_myth || !th.offline_advice) return { table: system };
  return mythProbability(text, polarity) >= polarity.gate ? { table: "offline_myth", direction: "myth" } : { table: "offline_advice", direction: "advice" };
}

/** Apply the certified cutoff to a result. Red flags are always kept: an abstention never hides a "don't stop your medicine" warning. */
export function certify(
  result: CheckResult,
  text: string,
  system: System,
  th: Thresholds,
  evidence: OfflineEvidence[],
  aliases: Aliases = {},
  polarity?: PolarityModel,
): CheckResult & { certified: Certification } {
  const lang: Lang = (LANGS as string[]).includes(result.detected_language) ? (result.detected_language as Lang) : detectLanguage(text);
  const { table, direction } = tableFor(system, th, text, polarity);
  const { cutoff, scope } = cutoffFor(th, table, lang, PRODUCTION_ALPHA[system]);
  const rated = result.claims.filter((c) => c.verdict !== "UNVERIFIED");
  const confidence = answerConfidence(text, rated.map((c) => c.sources.map((s) => s.id)), evidence, aliases);
  const info = { alpha: Number(PRODUCTION_ALPHA[system]), cutoff: Number.isFinite(cutoff) ? cutoff : null, scope, confidence, ...(direction ? { direction } : {}) };
  if (rated.length === 0 || confidence >= cutoff) return { ...result, certified: { abstained: false, ...info } };
  return {
    ...result,
    claims: [
      {
        claim: "We aren't sure enough about this forward to rate it.",
        verdict: "UNVERIFIED",
        explanation:
          "FwdMD only gives a verdict when its evidence clears a safety bar set from tested forwards in this language. " +
          "This one didn't, so we can't confirm or deny it. Please check with a doctor.",
        sources: [],
      },
    ],
    reply: unverifiedReply(lang),
    certified: { abstained: true, ...info },
  };
}
