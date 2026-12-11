// Build the calibration table for certified abstention.  node eval/conformal/build_calibration.ts
//
// One row per (system, forward). Columns:
//   system   offline | claude | gemini
//   set      which forward file the row came from
//   lang     language of the forward
//   kind     myth (a pack myth), or true / near / uncovered / plain / hard (not a pack myth)
//   conf     confidence that FwdMD may answer (-1 = it abstains anyway). For the AI paths, the weakest support among
//            the entries it cites. For quick mode, that support times p_myth, divided by 1 plus the forward's lean
//            towards the cited entry's fact (lib/certify.ts quickConfidence and factLean), so a forward that reads
//            like correct advice needs much more word overlap before quick mode calls it false.
//            Support = summed IDF of evidence-pack concepts that the forward shares with the cited entry
//            (the same score the offline matcher and the server's relevance check use).
//   wrong    1 if answering here would be a harmful mistake (see harm() below), else 0
//   caught   1 if answering here is a correct catch of a pack myth, else 0
//   support  the support alone (equal to conf for the AI paths), kept to compare against the old quick-mode rule
//   p_myth   the direction checker's (lib/polarity.ts) probability that the forward pushes a myth rather than giving
//            advice. It was trained on other files (eval/polarity/train_*.json and forwards_multilingual.json), so it is
//            fixed before these rows are scored, which keeps the conformal guarantee.
//
// The R script eval/conformal/certify.R picks, per language, the smallest cutoff on conf that keeps the
// expected rate of harmful mistakes under alpha (conformal risk control), and writes data/certified-thresholds.json.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { scoreAll, MIN_MATCHES, type OfflineEvidence } from "../../lib/offline.ts";
import { mythProbability, type PolarityModel } from "../../lib/polarity.ts";
import { factLean, quickConfidence } from "../../lib/certify.ts";
import type { Lang } from "../../lib/offline.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const EVAL = join(HERE, "..");
const read = (p: string) => JSON.parse(readFileSync(join(EVAL, p), "utf8"));
const evidence: OfflineEvidence[] = JSON.parse(readFileSync(join(EVAL, "..", "data", "evidence.json"), "utf8"));
const aliases = JSON.parse(readFileSync(join(EVAL, "..", "data", "offline-aliases.json"), "utf8"));
const polarity: PolarityModel = JSON.parse(readFileSync(join(EVAL, "..", "data", "polarity-model.json"), "utf8"));
const pMyth = (text: string) => mythProbability(text, polarity);
const i18n = JSON.parse(readFileSync(join(EVAL, "..", "data", "evidence-i18n.json"), "utf8"));

type Row = { system: string; set: string; lang: string; kind: string; conf: number; wrong: number; caught: number; support: number; p_myth: number };
const rows: Row[] = [];

/** Support of each pack entry for this forward text. */
function supportMap(text: string) {
  return new Map(scoreAll(text, evidence, aliases).map((s) => [s.id, s]));
}
const ALARM = new Set(["FALSE", "MISLEADING"]);

// ---------------------------------------------------------------- offline engine
// The aliases were written while looking at the 60-forward multilingual set, so its scores are optimistic and it is
// left out of calibration. Held-out sets, authored negatives and the stress set are used.
// A stress row marked covered_since was uncovered when the AI stress runs were made, and a later pack entry now fits it:
// for the offline engine (which always uses today's pack) answering with that entry is correct. When two entries
// both fit (a detox-juice claim is both the liver-detox myth and the general detox-cleanse myth), it lists both.
const offlineSets: { set: string; items: { lang: string; kind: string; text: string; target?: string; covered_since?: string | string[] }[] }[] = [
  { set: "heldout", items: read("forwards_heldout.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "heldout2", items: read("forwards_heldout2.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "negatives", items: read("forwards_negatives.json") },
  { set: "stress", items: read("forwards_stress.json") },
  { set: "expansion", items: read("forwards_expansion.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "expansion_near", items: read("forwards_expansion_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  // Myths batch 1 (20 entries, Dec 2026): written after that batch's keywords and aliases were frozen.
  { set: "batch1", items: read("forwards_batch1.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch1_near", items: read("forwards_batch1_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch2", items: read("forwards_batch2.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch2_near", items: read("forwards_batch2_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch3", items: read("forwards_batch3.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch3_near", items: read("forwards_batch3_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch4", items: read("forwards_batch4.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch4_near", items: read("forwards_batch4_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch5", items: read("forwards_batch5.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch5_near", items: read("forwards_batch5_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch6", items: read("forwards_batch6.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch6_near", items: read("forwards_batch6_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch7", items: read("forwards_batch7.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch7_near", items: read("forwards_batch7_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch8", items: read("forwards_batch8.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch8_near", items: read("forwards_batch8_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch9", items: read("forwards_batch9.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch9_near", items: read("forwards_batch9_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch10", items: read("forwards_batch10.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch10_near", items: read("forwards_batch10_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch11", items: read("forwards_batch11.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch11_near", items: read("forwards_batch11_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch12", items: read("forwards_batch12.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch12_near", items: read("forwards_batch12_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch13", items: read("forwards_batch13.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch13_near", items: read("forwards_batch13_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch14", items: read("forwards_batch14.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch14_near", items: read("forwards_batch14_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch15", items: read("forwards_batch15.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch15_near", items: read("forwards_batch15_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
  { set: "batch16", items: read("forwards_batch16.json").map((f: { lang: string; id: string; text: string }) => ({ lang: f.lang, kind: "myth", text: f.text, target: f.id })) },
  { set: "batch16_near", items: read("forwards_batch16_near.json").map((f: { lang: string; text: string }) => ({ lang: f.lang, kind: "near", text: f.text })) },
];
for (const { set, items } of offlineSets) {
  for (const it of items) {
    const [top] = scoreAll(it.text, evidence, aliases);
    // The offline engine answers with its top entry (a pack myth, so always an alarm) once support clears the cutoff.
    // It never answers on fewer than MIN_MATCHES shared concepts, whatever the cutoff.
    const answers = !!top && top.matched.length >= MIN_MATCHES && top.score > 0;
    const p = pMyth(it.text);
    const support = answers ? top.score : -1;
    const conf = answers ? quickConfidence(top.score, p, factLean(it.text, top.id, it.lang as Lang, evidence, i18n)) : -1;
    const targets = [it.kind === "myth" ? it.target : it.covered_since].flat().filter(Boolean);
    const correct = answers && targets.includes(top.id);
    rows.push({ system: "offline", set, lang: it.lang, kind: it.kind, conf, wrong: answers && !correct ? 1 : 0, caught: correct ? 1 : 0, support, p_myth: p });
  }
}

// ---------------------------------------------------------------- AI runs saved in the repo (Claude via Claude Code, Gemini free tier)
type Claim = { verdict: string; evidence_ids: string[] };
type MlRow = { lang: string; id: string; gold: string; forward: string; claims: Claim[] };
type StressRow = { lang: string; kind: string; text: string; grounded: string[]; cited: string[] };

function aiMyth(system: string, r: MlRow) {
  const sup = supportMap(r.forward);
  const rated = (r.claims ?? []).filter((c) => c.verdict !== "UNVERIFIED" && c.evidence_ids?.length);
  if (rated.length === 0) {
    rows.push({ system, set: "multilingual", lang: r.lang, kind: "myth", conf: -1, wrong: 0, caught: 0, support: -1, p_myth: pMyth(r.forward) });
    return;
  }
  // A claim's support is its best-supported cited entry; the answer's confidence is its weakest claim.
  const conf = Math.min(...rated.map((c) => Math.max(...c.evidence_ids.map((id) => sup.get(id)?.score ?? 0))));
  const onTarget = rated.filter((c) => c.evidence_ids.includes(r.id));
  // Harmful: the target myth is called TRUE (direction flipped), or the answer flags the forward without citing the
  // myth it actually repeats (a borrowed, unrelated fact). FALSE versus MISLEADING on the right myth is not counted.
  const flipped = onTarget.some((c) => !ALARM.has(c.verdict));
  const missedTarget = onTarget.length === 0;
  const wrong = flipped || missedTarget ? 1 : 0;
  rows.push({ system, set: "multilingual", lang: r.lang, kind: "myth", conf, wrong, caught: wrong ? 0 : 1, support: conf, p_myth: pMyth(r.forward) });
}

function aiStress(system: string, r: StressRow) {
  const sup = supportMap(r.text);
  const ratedVerdicts = (r.grounded ?? []).filter((v) => v !== "UNVERIFIED");
  if (ratedVerdicts.length === 0 || !r.cited?.length) {
    rows.push({ system, set: "stress", lang: r.lang, kind: r.kind, conf: -1, wrong: 0, caught: 0, support: -1, p_myth: pMyth(r.text) });
    return;
  }
  const conf = Math.min(...r.cited.map((id) => sup.get(id)?.score ?? 0));
  const alarm = ratedVerdicts.some((v) => ALARM.has(v));
  // None of these forwards is a pack myth. An alarm is always harmful (correct advice called false, or an unrelated
  // myth borrowed). A TRUE rating is harmful only on an uncovered dubious claim.
  const wrong = alarm || r.kind === "uncovered" ? 1 : 0;
  rows.push({ system, set: "stress", lang: r.lang, kind: r.kind, conf, wrong, caught: 0, support: conf, p_myth: pMyth(r.text) });
}

for (const r of read("claude_cli/results_multilingual_claude_cli.json").rows as MlRow[]) aiMyth("claude", r);
for (const r of read("claude_cli/stress.json").rows as StressRow[]) aiStress("claude", r);
for (const r of read("gemini/results_multilingual_gemini.json").rows as MlRow[]) aiMyth("gemini", r);
for (const r of read("gemini/results_stress_gemini.json") as StressRow[]) aiStress("gemini", r);

const header = "system,set,lang,kind,conf,wrong,caught,support,p_myth";
const csv = [header, ...rows.map((r) => [r.system, r.set, r.lang, r.kind, r.conf.toFixed(4), r.wrong, r.caught, r.support.toFixed(4), r.p_myth.toFixed(4)].join(","))].join("\n") + "\n";
writeFileSync(join(HERE, "calibration.csv"), csv);
const by = (s: string) => rows.filter((r) => r.system === s);
for (const s of ["offline", "claude", "gemini"]) {
  const x = by(s);
  console.log(`${s}: ${x.length} forwards, ${x.filter((r) => r.wrong).length} harmful if answered at any confidence, ${x.filter((r) => r.caught).length} correct catches`);
}
