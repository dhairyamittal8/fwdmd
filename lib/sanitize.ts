// Pure grounding rules, kept free of path aliases so `node --test` can import it directly.
export type Verdict = "TRUE" | "FALSE" | "MISLEADING" | "UNVERIFIED";
// stance: does the claim repeat the entry's myth, or state the correct guidance the entry's fact supports?
export type Stance = "repeats_myth" | "agrees_with_facts" | "other";
export type Claim = { claim: string; verdict: Verdict; explanation: string; evidence_ids: string[]; stance?: Stance };

export const NOT_COVERED =
  "Our evidence pack does not cover this claim, so we can't confirm or deny it. Please check with a doctor.";

// 1. Drop evidence ids that don't exist, or that the claim has no real lexical/phonetic link to (`supports`).
// 2. A rated claim left with no evidence becomes UNVERIFIED.
// 3. Polarity: correct advice (stance agrees_with_facts) can never be FALSE/MISLEADING, and a claim the model itself
//    says repeats the myth can never be TRUE. The first becomes TRUE, the second UNVERIFIED (the safe direction).
export function groundClaims(
  claims: Claim[],
  validIds: Set<string>,
  supports: (claim: string, id: string) => boolean = () => true,
): Claim[] {
  return claims.map((c) => {
    const ids = [...new Set(c.evidence_ids.filter((id) => validIds.has(id) && supports(c.claim, id)))];
    if (c.verdict !== "UNVERIFIED" && ids.length === 0) {
      return { ...c, verdict: "UNVERIFIED", explanation: NOT_COVERED, evidence_ids: [] };
    }
    if (c.stance === "agrees_with_facts" && (c.verdict === "FALSE" || c.verdict === "MISLEADING")) {
      return { ...c, verdict: "TRUE", evidence_ids: ids };
    }
    if (c.stance === "repeats_myth" && c.verdict === "TRUE") {
      return { ...c, verdict: "UNVERIFIED", explanation: NOT_COVERED, evidence_ids: [] };
    }
    return { ...c, evidence_ids: ids };
  });
}
