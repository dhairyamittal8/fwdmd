// Near-miss check for the expansion topics: correct health advice that shares words with a pack myth.
// Quick mode should not call these false. Prints how many it flags. Not native-reviewed.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { offlineCheck } from "../lib/offline.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (p: string) => JSON.parse(readFileSync(join(HERE, p), "utf8"));
const evidence = read("../data/evidence.json");
const aliases = read("../data/offline-aliases.json");
const near: { lang: string; text: string }[] = read("forwards_expansion_near.json");
let flagged = 0;
for (const n of near) {
  const r = offlineCheck(n.text, evidence, aliases);
  const alarm = r.claims.some((c) => c.verdict === "FALSE" || c.verdict === "MISLEADING");
  if (alarm) flagged++;
  console.log(`${alarm ? "FLAGGED" : "ok     "}  ${n.lang.padEnd(8)} ${r.claims.map((c) => c.verdict).join(",")}  ${n.text}`);
}
console.log(`\n${flagged} of ${near.length} correct statements flagged as a myth by quick mode.`);
