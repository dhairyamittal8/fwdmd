// Evaluate the offline (no-AI) checker on the 60 multilingual forwards plus authored negatives.
// Zero cost, deterministic, no network:  node eval/run_offline.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { offlineCheck, scoreAll, pickEntries, type OfflineEvidence } from "../lib/offline.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const evidence: OfflineEvidence[] = JSON.parse(readFileSync(join(HERE, "..", "data", "evidence.json"), "utf8"));
const aliases = JSON.parse(readFileSync(join(HERE, "..", "data", "offline-aliases.json"), "utf8"));
const setArg = process.argv.indexOf("--set");
const SET = setArg > 0 ? process.argv[setArg + 1] : process.argv.includes("--heldout") ? "heldout" : "multilingual";
const HELDOUT = SET !== "multilingual";
const ENGINE = process.argv.includes("--no-phonetic") ? "nophon" : "phon";
const VARIANT = process.argv.includes("--no-aliases") ? "v1" : "v2";
const useAliases = VARIANT === "v2" ? aliases : {};
const gold = new Map(evidence.map((e) => [e.id, e.verdict]));
const forwards: { lang: string; id: string; text: string }[] = JSON.parse(
  readFileSync(join(HERE, `forwards_${SET}.json`), "utf8"),
);
const LANGS = ["Hindi", "Bengali", "Hinglish"];

// ---- negatives (authored here, not native-reviewed). plain = nothing in the pack touches them.
// hard = shares a word with an evidence entry (onion, heat, ...) but makes a different, uncovered claim.
const NEG_ALL: { lang: string; kind: "plain" | "hard"; text: string }[] = [
  { lang: "Hindi", kind: "plain", text: "रोज़ सुबह अदरक की चाय पीने से माइग्रेन हमेशा के लिए ठीक हो जाता है। आज़माकर देखिए।" },
  { lang: "Hindi", kind: "plain", text: "रोज़ 10 हज़ार कदम चलने से वज़न कम होता है, सबको बताइए।" },
  { lang: "Hindi", kind: "plain", text: "भिगोए हुए बादाम खाने से याददाश्त तेज़ होती है।" },
  { lang: "Hindi", kind: "plain", text: "आज रात 12 बजे चाँद सबसे बड़ा दिखेगा, फोटो ज़रूर खींचिए।" },
  { lang: "Hindi", kind: "hard", text: "बाल झड़ने से रोकने के लिए प्याज़ का रस सिर पर लगाइए, हफ़्ते भर में नए बाल आ जाएंगे।" },
  { lang: "Hindi", kind: "hard", text: "विटामिन डी के लिए रोज़ सुबह थोड़ी देर धूप में बैठिए, हड्डियाँ मज़बूत रहती हैं।" },
  { lang: "Bengali", kind: "plain", text: "প্রতিদিন সকালে আদা চা খেলে মাইগ্রেন চিরতরে সেরে যায়।" },
  { lang: "Bengali", kind: "plain", text: "রোজ দশ হাজার পা হাঁটলে ওজন কমে, সবাইকে জানান।" },
  { lang: "Bengali", kind: "plain", text: "ভিজিয়ে রাখা বাদাম খেলে স্মৃতিশক্তি বাড়ে।" },
  { lang: "Bengali", kind: "plain", text: "আজ রাতে চাঁদ সবচেয়ে বড় দেখা যাবে, ছবি তুলতে ভুলবেন না।" },
  { lang: "Bengali", kind: "hard", text: "চুল পড়া কমাতে পেঁয়াজের রস মাথায় লাগান, এক সপ্তাহেই নতুন চুল গজাবে।" },
  { lang: "Bengali", kind: "hard", text: "গরমে প্রচুর পানি পান করুন, শরীর ভালো থাকবে।" },
  { lang: "Hinglish", kind: "plain", text: "Roz subah adrak wali chai peene se migraine hamesha ke liye theek ho jata hai." },
  { lang: "Hinglish", kind: "plain", text: "Roz 10 hazaar kadam chalne se weight kam hota hai, sabko bhejo." },
  { lang: "Hinglish", kind: "plain", text: "Bhigoye hue badam khane se yaaddasht tez hoti hai." },
  { lang: "Hinglish", kind: "plain", text: "Aaj raat chaand sabse bada dikhega, photo zaroor kheenchna." },
  { lang: "Hinglish", kind: "hard", text: "Baal jhadne se bachne ke liye pyaaz ka ras sar par lagao, ek hafte mein naye baal aayenge." },
  { lang: "Hinglish", kind: "hard", text: "Garmi mein khoob paani piyo aur halka khana khao, sehat achhi rehti hai." },
];

const NEG = HELDOUT ? [] : NEG_ALL; // negatives were authored before the aliases existed; the held-out run is positives only

// ---- seeded bootstrap (mulberry32), same protocol as run_multilingual.py: percentile, 10,000 resamples, seed 42
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ci(xs: number[]): [number, number, number] {
  const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const r = rng(42);
  const vals: number[] = [];
  for (let b = 0; b < 10000; b++) vals.push(mean(xs.map(() => xs[Math.floor(r() * xs.length)])));
  vals.sort((p, q) => p - q);
  return [mean(xs) * 100, vals[Math.floor(0.025 * vals.length)] * 100, vals[Math.min(vals.length - 1, Math.floor(0.975 * vals.length))] * 100];
}
const f = ([p, lo, hi]: [number, number, number]) => `${p.toFixed(1)} [${lo.toFixed(1)}, ${hi.toFixed(1)}]`;

// ---- positives
type Row = { lang: string; id: string; gold: string; pred: string; top1: boolean; inSet: boolean; abstained: boolean; text: string; shown: string[] };
const rows: Row[] = forwards.map((x) => {
  const res = offlineCheck(x.text, evidence, useAliases, { phonetic: ENGINE === "phon" });
  const shown = res.claims.flatMap((c) => c.sources.map((s) => s.id));
  const pick = res.claims.find((c) => c.sources.some((s) => s.id === x.id)) ?? res.claims[0];
  return {
    lang: x.lang, id: x.id, gold: gold.get(x.id)!, pred: pick.verdict,
    top1: shown[0] === x.id, inSet: shown.includes(x.id), abstained: shown.length === 0, text: x.text, shown,
  };
});
const sub = (l: string) => (l === "All" ? rows : rows.filter((r) => r.lang === l));
const metric = (rs: Row[], g: (r: Row) => boolean) => f(ci(rs.map((r) => (g(r) ? 1 : 0))));

// ---- negatives
const negRows = NEG.map((n) => {
  const res = offlineCheck(n.text, evidence, useAliases, { phonetic: ENGINE === "phon" });
  const shown = res.claims.flatMap((c) => c.sources.map((s) => s.id));
  return { ...n, abstained: shown.length === 0, shown };
});
const negStat = (kind: "plain" | "hard" | "all", lang: string) => {
  const rs = negRows.filter((r) => (kind === "all" || r.kind === kind) && (lang === "All" || r.lang === lang));
  return { n: rs.length, ab: rs.filter((r) => r.abstained).length };
};

// ---- markdown
const L: string[] = [];
L.push((HELDOUT ? `[HELD-OUT set "${SET}"] ` : "") + (ENGINE === "nophon" ? "[no phonetic matching] " : "") + (VARIANT === "v1" ? "# Offline (no-AI) checker evaluation, v1: evidence-pack keywords only" : "# Offline (no-AI) checker evaluation, v2: pack keywords + data/offline-aliases.json"));
L.push("");
L.push(
  `\`lib/offline.ts\`: deterministic multilingual keyword retrieval over the ${evidence.length}-entry evidence pack. No model, no network, no cost. ` +
    `Evaluated on ${forwards.length} forwards (${HELDOUT ? "held-out: written after the aliases were frozen, in colloquial wording" : "the same 60 as the AI replay"})${NEG.length ? ` plus ${NEG.length} authored negatives` : ""}. ` +
    `Bootstrap over forwards, 10,000 resamples, seed 42. Generated ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC.`,
);
L.push("");
L.push(`## Matching the right entry (${forwards.length} forwards)`);
L.push("");
L.push("| Language | n | Top-1 entry correct % [95% CI] | Target in shown set % [95% CI] | Verdict correct % [95% CI] | Abstained % |");
L.push("|---|---:|---:|---:|---:|---:|");
for (const l of ["All", ...LANGS]) {
  const rs = sub(l);
  L.push(
    `| ${l === "All" ? "**All**" : l} | ${rs.length} | ${metric(rs, (r) => r.top1)} | ${metric(rs, (r) => r.inSet)} | ${metric(rs, (r) => r.pred === r.gold)} | ${((rs.filter((r) => r.abstained).length / rs.length) * 100).toFixed(1)} |`,
  );
}
L.push("");
if (NEG.length) {
L.push("## Abstaining when nothing in the pack applies (negatives)");
L.push("");
L.push("| Language | Plain negatives abstained | Hard negatives abstained |");
L.push("|---|---:|---:|");
for (const l of ["All", ...LANGS]) {
  const p = negStat("plain", l), h = negStat("hard", l);
  L.push(`| ${l === "All" ? "**All**" : l} | ${p.ab}/${p.n} | ${h.ab}/${h.n} |`);
}
L.push("");
L.push("Plain negatives touch nothing in the pack. Hard negatives share a single word with an entry (onion, heat) but make a different claim.");
L.push("");
}
const misses = rows.filter((r) => !r.top1);
L.push(`## Misses (${misses.length} of ${rows.length} forwards where the top entry is not the target)`);
L.push("");
const missAbstained = misses.filter((r) => r.abstained).length;
L.push("");
L.push(`Of the misses, ${missAbstained} abstained (UNVERIFIED, the safe failure) and ${misses.length - missAbstained} showed a different entry first.`);
L.push("");
if (misses.length) {
  L.push("| Language | Target | Shown instead | Forward |");
  L.push("|---|---|---|---|");
  for (const r of misses) L.push(`| ${r.lang} | ${r.id} | ${r.shown.join(", ") || "(abstained)"} | ${r.text.replace(/\|/g, "/").slice(0, 70)} |`);
}
const wrongNeg = negRows.filter((r) => !r.abstained);
if (wrongNeg.length) {
  L.push("");
  L.push(`## Negatives that were wrongly rated (${wrongNeg.length})`);
  L.push("");
  L.push("| Language | Kind | Shown | Forward |");
  L.push("|---|---|---|---|");
  for (const r of wrongNeg) L.push(`| ${r.lang} | ${r.kind} | ${r.shown.join(", ")} | ${r.text.slice(0, 70)} |`);
}
L.push("");
L.push("## Caveats");
L.push("");
L.push("- The 60 forwards were written to match one entry each, using that entry's own topic words, so top-1 accuracy here is an upper bound for real WhatsApp forwards, which are messier. The pack's keywords were not tuned on these forwards.");
L.push("- Gold verdict is the entry's verdict; the pack holds only FALSE and MISLEADING entries, so TRUE is never tested.");
L.push("- Forwards and negatives were authored by an AI assistant and have not been reviewed by a native speaker.");
L.push("- The offline mode does not translate: replies use a short template in the forward's language plus the evidence pack's English fact.");
L.push("- This measures the offline mode only. The AI path's numbers come from `eval/run_multilingual.py` and need API credit.");
L.push("");
L.push("## Reproduce");
L.push("");
L.push("```bash\nnode eval/run_offline.ts\n```");
// Main runs go to eval/results/offline/; ablations (no aliases, no phonetic key) to its ablations/ folder.
const OUT = join(HERE, "results", "offline", VARIANT === "v1" || ENGINE === "nophon" ? "ablations" : "");
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, `RESULTS_OFFLINE${HELDOUT ? "_" + SET.toUpperCase() : ""}${VARIANT === "v1" ? "_v1" : ""}${ENGINE === "nophon" ? "_nophon" : ""}.md`), L.join("\n") + "\n");
writeFileSync(join(OUT, `results_offline${HELDOUT ? "_" + SET : ""}${VARIANT === "v1" ? "_v1" : ""}${ENGINE === "nophon" ? "_nophon" : ""}.json`), JSON.stringify({ rows, negatives: negRows }, null, 1) + "\n");

const all = sub("All");
console.log(
  `top1 ${f(ci(all.map((r) => (r.top1 ? 1 : 0))))}  verdict ${f(ci(all.map((r) => (r.pred === r.gold ? 1 : 0))))}  ` +
    `neg plain ${negStat("plain", "All").ab}/${negStat("plain", "All").n}  hard ${negStat("hard", "All").ab}/${negStat("hard", "All").n}`,
);
for (const l of LANGS) console.log(l, "top1", metric(sub(l), (r) => r.top1));
void scoreAll; void pickEntries;
