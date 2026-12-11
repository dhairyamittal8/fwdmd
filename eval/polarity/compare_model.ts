// CI check: the committed data/polarity-model.json must match a fresh run of train_polarity.R.
// Compared with a small tolerance because R versions can differ in the last printed digit.
//   node eval/polarity/compare_model.ts <committed.json> <fresh.json>
import { readFileSync } from "node:fs";

const [a, b] = process.argv.slice(2).map((p) => JSON.parse(readFileSync(p, "utf8")));
const fail = (msg: string) => {
  console.error(`polarity model differs from a fresh training run: ${msg}`);
  process.exit(1);
};
for (const k of ["D", "nmin", "nmax", "mod"]) if (a[k] !== b[k]) fail(k);
if (JSON.stringify(a.cues) !== JSON.stringify(b.cues)) fail("cues");
if (Math.abs(a.gate - b.gate) > 1e-3) fail(`gate ${a.gate} vs ${b.gate}`);
if (Math.abs(a.bias - b.bias) > 1e-3) fail(`bias ${a.bias} vs ${b.bias}`);
if (a.w.length !== b.w.length) fail("weight count");
const worst = Math.max(...a.w.map((x: number, i: number) => Math.abs(x - b.w[i])));
if (worst > 1e-3) fail(`largest weight difference ${worst}`);
console.log(`polarity model matches a fresh run (largest weight difference ${worst.toExponential(1)})`);
