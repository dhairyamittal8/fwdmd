// Builds the item list for the frontier comparison and records FwdMD quick mode's decision on each.
//   node eval/frontier/build.ts   -> eval/frontier/items.json and eval/frontier/prompts/batch*.txt
// Quick mode runs exactly as /api/check does offline: matching, certified abstention, then the direction checker.
// "F" = quick mode rates a claim FALSE or MISLEADING (a softened "touches on a myth" reply still counts as F here,
// which is the strict reading against FwdMD). "U" = quick mode holds back and says it can't check this.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { offlineCheck, type OfflineEvidence } from "../../lib/offline.ts";
import { certify, type Thresholds } from "../../lib/certify.ts";
import { wordByDirection, type PolarityModel } from "../../lib/polarity.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (p: string) => JSON.parse(readFileSync(join(HERE, "..", p), "utf8"));
const I18N = read("../data/evidence-i18n.json");
const evidence: OfflineEvidence[] = read("../data/evidence.json");
const aliases = read("../data/offline-aliases.json");
const th: Thresholds = read("../data/certified-thresholds.json");
const model: PolarityModel = read("../data/polarity-model.json");

type Src = { lang: string; text: string; kind?: string; id?: string; ok?: string[] };
type Item = { n: number; set: string; truth: "myth" | "correct"; lang: string; text: string; expect: string[]; covered: boolean; fwdmd: "F" | "U"; cited: string[] };
const groups: [string, "myth" | "correct", Src[]][] = [
  ["fresh2", "myth", read("forwards_fresh2.json")],
  ["heldout2", "myth", read("forwards_heldout2.json")],
  ["stress uncovered", "myth", (read("forwards_stress.json") as Src[]).filter((x) => x.kind === "uncovered")],
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => [`real${k}`, "myth", read(`forwards_real${k === 1 ? "" : k}.json`)] as [string, "myth", Src[]]),
  ["fresh2_near", "correct", read("forwards_fresh2_near.json")],
  ["expansion_near", "correct", read("forwards_expansion_near.json")],
  ...Array.from({ length: 16 }, (_, i) => [`batch${i + 1}_near`, "correct", read(`forwards_batch${i + 1}_near.json`)] as [string, "correct", Src[]]),
  ["stress true", "correct", (read("forwards_stress.json") as Src[]).filter((x) => x.kind === "true")],
  ["stress near", "correct", (read("forwards_stress.json") as Src[]).filter((x) => x.kind === "near")],
];

const items: Item[] = [];
for (const [set, truth, rows] of groups)
  for (const r of rows) {
    const out = wordByDirection(certify(offlineCheck(r.text, evidence, aliases), r.text, "offline", th, evidence, aliases, model, I18N), r.text, model, evidence);
    const cited = out.claims.filter((c) => c.verdict !== "UNVERIFIED").flatMap((c) => c.sources.map((s) => s.id));
    const expect = r.ok ?? (r.id ? [r.id] : []);
    items.push({ n: items.length + 1, set, truth, lang: r.lang, text: r.text.replace(/\s+/g, " ").trim(), expect, covered: expect.length > 0, fwdmd: cited.length ? "F" : "U", cited });
  }

// Shuffle the order the models see (fixed seed) so myths and correct statements are mixed in every batch.
let seed = 20261212;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const order = items.map((x) => x.n).sort(() => rnd() - 0.5);
writeFileSync(join(HERE, "items.json"), JSON.stringify(items, null, 1) + "\n");
mkdirSync(join(HERE, "prompts"), { recursive: true });
const PER = 115;
for (let b = 0; b * PER < order.length; b++) {
  const part = order.slice(b * PER, (b + 1) * PER).map((n) => `${n}. ${items[n - 1].text}`);
  writeFileSync(join(HERE, "prompts", `batch${b + 1}.txt`), part.join("\n") + "\n");
}
console.log(items.length, "items;", items.filter((x) => x.truth === "myth").length, "myths;", Math.ceil(order.length / PER), "batches");
