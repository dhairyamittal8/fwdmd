"""Abstention / false-alarm stress test (stand-in Gemini model, NOT production Claude).

36 AI-written forwards that are NOT pack myths: 10 true statements, 16 dubious claims the pack does not
cover, 10 near-misses that share keywords with pack entries. None should be rated FALSE or MISLEADING
against a pack entry. Metric: false-alarm rate after grounding (the app's real output) and before it.
Run: python3 run_stress_gemini.py   (key from GEMINI_API_KEY or eval/.gemini_key)
"""
import json, os, time
from concurrent.futures import ThreadPoolExecutor
import run_multilingual_gemini as g
m, HERE = g.m, g.HERE

key = os.environ.get("GEMINI_API_KEY") or (HERE / ".gemini_key").read_text().strip()
model = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
ev = json.loads((m.REPO / "data" / "evidence.json").read_text())
valid = {e["id"] for e in ev}
items = json.loads((HERE / "forwards_stress.json").read_text())
chk = g.GeminiChecker(model, m.build_system(ev), key)
with ThreadPoolExecutor(max_workers=2) as pool:
    outs = list(pool.map(lambda it: chk.check(it["text"]), items))

BAD = {"FALSE", "MISLEADING"}
rows = []
for it, o in zip(items, outs):
    if o is None:
        rows.append({**it, "raw": "ERROR", "grounded": "ERROR", "cited": [], "alarm_raw": False, "alarm": False})
        continue
    gr = m.ground(o["claims"], valid)
    raw = [c["verdict"] for c in o["claims"]]
    fin = [c["verdict"] for c in gr]
    rows.append({**it, "raw": raw, "grounded": fin,
                 "cited": sorted({i for c in gr for i in c["evidence_ids"]}),
                 "alarm_raw": any(v in BAD for v in raw), "alarm": any(v in BAD for v in fin)})

def rate(rs, k): return f"{sum(r[k] for r in rs)}/{len(rs)}"
L = [f"# Abstention / false-alarm stress test", "",
     f"Model: `{model}` (Google Gemini, NOT the production Claude model) · {len(rows)} AI-written forwards, none of which is a pack myth · generated {time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime())}", "",
     "A false alarm = any claim rated FALSE or MISLEADING. Raw = the model's own output; Grounded = after `groundClaims` (what the app returns).", "",
     "| Kind | n | False alarms, raw | False alarms, grounded |", "|---|---:|---:|---:|"]
for k in ("true", "uncovered", "near"):
    rs = [r for r in rows if r["kind"] == k]
    L.append(f"| {k} | {len(rs)} | {rate(rs,'alarm_raw')} | {rate(rs,'alarm')} |")
L.append(f"| **all** | {len(rows)} | {rate(rows,'alarm_raw')} | {rate(rows,'alarm')} |")
L += ["", "## Every false alarm (grounded)", "", "| Kind | Lang | Forward | Cited pack entries | Verdicts |", "|---|---|---|---|---|"]
for r in rows:
    if r["alarm"]:
        L.append(f"| {r['kind']} | {r['lang']} | {r['text']} | {', '.join(r['cited'])} | {', '.join(r['grounded'])} |")
if not any(r["alarm"] for r in rows): L.append("| none | | | | |")
L += ["", "## Caveats", "",
      "- 36 forwards written by Claude, not native-reviewed; `near` includes one borderline item (haldi doodh soothing a sore throat) where reasonable people could differ.",
      "- The pack holds only FALSE/MISLEADING entries, but `groundClaims` keeps a TRUE rating if it cites any valid entry, so TRUE can appear when a correct forward counters a pack myth (see the rows with TRUE). Correct statements with no related myth come out UNVERIFIED.",
      "- Single run, one call per forward, free-tier model; not a Claude result."]
out = HERE / "gemini" / "RESULTS_STRESS_GEMINI.md"
out.write_text("\n".join(L) + "\n")
(HERE / "gemini" / "results_stress_gemini.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1) + "\n")
print(f"{chk.new_calls} new calls, {chk.hits} cached")
for k in ("true", "uncovered", "near"):
    rs = [r for r in rows if r["kind"] == k]
    print(f"{k:9s} n={len(rs):2d} false alarms raw {rate(rs,'alarm_raw')} grounded {rate(rs,'alarm')}")
print(f"ALL       n={len(rows)} raw {rate(rows,'alarm_raw')} grounded {rate(rows,'alarm')}")
print("Wrote", out)
