// Certified abstention: answer only when the evidence support clears a cutoff that was calibrated per language with
// conformal risk control (eval/conformal/certify.R). Under the calibration assumptions, the expected share of forwards
// that get a harmful answer stays at or below alpha. Below the cutoff FwdMD says it can't confirm the forward.
// Pure functions, relative imports only, so `node --test` can import it.
import { scoreAll, detectLanguage, unverifiedReply, type Aliases, type Lang, type OfflineEvidence } from "./offline.ts";
import type { CheckResult } from "./schema";
import { mythProbability, type PolarityModel } from "./polarity.ts";

export type System = "offline" | "claude" | "gemini";
type Cutoff = number | "never" | null;
export type Thresholds = Record<string, Record<string, Record<string, Cutoff>>> & Record<System, Record<string, Record<string, Cutoff>>>;

/**
 * alpha used in production per system: 5% everywhere. Quick mode reaches 5% because its confidence is weighted by the
 * direction checker, so correct advice that shares words with a myth needs far more support (eval/conformal/RESULTS_CERTIFIED.md).
 */
export const PRODUCTION_ALPHA: Record<System, string> = { offline: "0.05", claude: "0.05", gemini: "0.05" };

const LANGS: Lang[] = ["English", "Hindi", "Bengali", "Hinglish"];

export type CutoffChoice = { cutoff: number; scope: "language" | "pooled" | "none" };

/** The language's own certified cutoff; if that language could not be certified, the pooled one; else never answer. */
export function cutoffFor(th: Thresholds, system: System, lang: string, alpha = PRODUCTION_ALPHA[system]): CutoffChoice {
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
  myth_probability?: number; // quick mode only: the direction checker's reading, which weights the confidence
};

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
  const { cutoff, scope } = cutoffFor(th, system, lang);
  const rated = result.claims.filter((c) => c.verdict !== "UNVERIFIED");
  const support = answerConfidence(text, rated.map((c) => c.sources.map((s) => s.id)), evidence, aliases);
  // Quick mode: weight the word support by how much the forward reads like it pushes a myth (the calibration used the same).
  const p = system === "offline" && polarity ? mythProbability(text, polarity) : undefined;
  const confidence = p === undefined || support < 0 ? support : support * p;
  const info = { alpha: Number(PRODUCTION_ALPHA[system]), cutoff: Number.isFinite(cutoff) ? cutoff : null, scope, confidence, ...(p === undefined ? {} : { myth_probability: p }) };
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
