// Quick mode answers from an evidence pack written in English. This step puts the claim, the explanation and the
// reply into the forward's own language (Hindi, Bengali, or Hinglish in Roman Hindi) when data/evidence-i18n.json has
// that entry, so a grandmother who forwarded a Hindi message gets a Hindi reply she can read and send back. English
// forwards keep the English pack text. It changes wording only:
// verdicts, sources, certification and the direction check are decided before it runs and stay as they were.
// Pure function, relative imports only, so `node --test` can import it.
import { aboutMythReply, mythReply, type EntryText, type Lang, type OfflineEvidence, type Verdict } from "./offline.ts";
import type { CheckResult } from "./schema.ts";

export type EvidenceI18n = { entries: Record<string, Partial<Record<Lang, EntryText>>> };

export function localize(result: CheckResult, evidence: OfflineEvidence[], i18n: EvidenceI18n): CheckResult {
  if (result.mode !== "offline") return result;
  const lang = result.detected_language as Lang;
  const textFor = (id: string): EntryText | undefined => i18n.entries[id]?.[lang];

  const claims = result.claims.map((c) => {
    const t = c.sources[0] && textFor(c.sources[0].id);
    return t && c.verdict !== "UNVERIFIED" ? { ...c, claim: t.myth, explanation: t.fact } : c;
  });

  // The reply is rebuilt only when it was built from an entry: an abstained or unmatched forward keeps its
  // "couldn't confirm" reply, which is already in the forward's language.
  if (result.certified?.abstained) return { ...result, claims };
  // Same entry the reply was built from: the first claim, or for a softened reply the first flagged claim
  // (lib/polarity.ts wordByDirection).
  const top = result.direction?.softened
    ? result.claims.find((c) => (c.verdict === "FALSE" || c.verdict === "MISLEADING") && c.sources.length)
    : result.claims[0]?.sources.length && result.claims[0].verdict !== "UNVERIFIED"
      ? result.claims[0]
      : undefined;
  const e = top && evidence.find((x) => x.id === top.sources[0].id);
  if (!top || !e) return { ...result, claims };
  const t = textFor(e.id) ?? e;
  const reply = result.direction?.softened ? aboutMythReply(lang, e, t) : mythReply(lang, top.verdict as Verdict, e, t);
  return { ...result, claims, reply };
}
