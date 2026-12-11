"""Head-to-head on real fact-checked claims: plain Claude versus Claude inside FwdMD versus FwdMD's free quick mode.

    cd eval && python3 head_to_head.py            # 56 real claims from eval/forwards_real*.json
    python3 head_to_head.py --smoke               # 2 claims, prints the CLI's reported cost

Plain Claude gets a neutral prompt, the way a person would ask any chatbot: is this forward true, give a reply I can
send back, and one source URL. FwdMD's AI path gets the production system prompt and evidence pack (same as the app)
and is then grounded the way lib/sanitize.ts does it. Both run through Claude Code (`claude -p`, same model), not the
Messages API the app calls. Quick mode numbers come from eval/run_real.ts and are copied into the report as-is.

Measured per answer:
  rated      gave FALSE or MISLEADING (every claim here was rated false or misleading by its fact-checker)
  abstained  UNVERIFIED / no rating
  wrong      rated TRUE (the dangerous direction)
  source     plain Claude: does the URL it gave load (HTTP status < 400)? FwdMD: its sources are a vetted list.
  language   is the reply in the claim's language (Hindi claim -> Devanagari reply)?
Writes eval/results/RESULTS_HEAD_TO_HEAD.md and eval/results/head_to_head.json.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import run_multilingual_cli as cli

m = cli.m
HERE = Path(__file__).resolve().parent
PLAIN_SYSTEM = (
    "You are a helpful assistant. The user will paste a health message that a family member forwarded on WhatsApp. "
    "Tell them whether it is true. Reply with ONLY one JSON object, no markdown fence and no prose: "
    '{"verdict": "TRUE" | "FALSE" | "MISLEADING" | "UNVERIFIED", '
    '"reply": "a short, kind reply they can send back to the family member, in the same language as the message", '
    '"source_url": "one URL of a reliable source that supports your answer"}'
)


def load_claims() -> list[dict]:
    rows = []
    for name, f in (("set1", "forwards_real.json"), ("set2", "forwards_real2.json")):
        for r in json.loads((HERE / f).read_text()):
            rows.append({**r, "set": name})
    return rows


def url_loads(url: str) -> bool:
    if not re.match(r"^https?://", url or ""):
        return False
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (fwdmd-eval)"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status < 400
    except Exception as e:  # noqa: BLE001
        code = getattr(e, "code", None)
        # 401/403/429 mean the page exists but refuses bots; count those as loading.
        return code in (401, 403, 429)


def script_ok(lang: str, reply: str) -> bool:
    dev = len(re.findall(r"[ऀ-ॿ]", reply))
    lat = len(re.findall(r"[A-Za-z]", reply))
    if lang == "Hindi":
        return dev > lat
    return lat >= dev


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--smoke", action="store_true")
    ap.add_argument("--workers", type=int, default=3)
    args = ap.parse_args()
    model = os.environ.get("CLAUDE_EVAL_MODEL", "sonnet")
    evidence = json.loads((m.REPO / "data" / "evidence.json").read_text())
    valid = {e["id"] for e in evidence}

    fwd = cli.CliChecker(model, m.build_system(evidence))
    plain = cli.CliChecker(model, "")
    plain.system = PLAIN_SYSTEM

    claims = load_claims()[: 2 if args.smoke else None]

    def run_plain(c: dict) -> dict:
        rec = plain._call(c["text"], 0)
        try:
            out = json.loads(rec["text"])
        except json.JSONDecodeError:
            out = {"verdict": "ERROR", "reply": "", "source_url": ""}
        return out

    def run_fwd(c: dict) -> dict:
        out = fwd.check(c["text"])
        if out is None:
            return {"verdicts": ["ERROR"], "cited": [], "reply": ""}
        gr = m.ground(out["claims"], valid)
        return {"verdicts": [x["verdict"] for x in gr], "cited": sorted({i for x in gr for i in x["evidence_ids"]}),
                "reply": out["reply"]}

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        p_out = list(pool.map(run_plain, claims))
        f_out = list(pool.map(run_fwd, claims))
        p_src = list(pool.map(lambda o: url_loads(o.get("source_url", "")), p_out))

    rows = []
    for c, p, ps, f in zip(claims, p_out, p_src, f_out):
        f_rated = [v for v in f["verdicts"] if v in ("FALSE", "MISLEADING")]
        rows.append({
            "set": c["set"], "lang": c["lang"], "text": c["text"], "ok": c["ok"], "source_url_factcheck": c["source_url"],
            "plain": {"verdict": p.get("verdict"), "source_url": p.get("source_url"), "source_loads": ps,
                      "lang_ok": script_ok(c["lang"], p.get("reply", ""))},
            "fwdmd": {"verdicts": f["verdicts"], "cited": f["cited"], "lang_ok": script_ok(c["lang"], f["reply"]),
                      "fits": bool(f_rated) and all(i in c["ok"] for i in f["cited"]) if f["cited"] else None},
        })
    print(f"{plain.new_calls + fwd.new_calls} new calls, CLI-reported list-price cost ${plain.billed + fwd.billed:.4f}")
    if args.smoke:
        print(json.dumps(rows, ensure_ascii=False, indent=1))
        return
    (HERE / "results" / "head_to_head.json").write_text(json.dumps({
        "generated_at": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()),
        "model": f"Claude '{model}' via Claude Code `claude -p`", "rows": rows}, ensure_ascii=False, indent=1) + "\n")
    write_report(rows, model)


def write_report(rows: list[dict], model: str) -> None:
    n = len(rows)
    pct = lambda k: f"{k} ({100 * k / n:.0f}%)"  # noqa: E731
    p_rated = sum(r["plain"]["verdict"] in ("FALSE", "MISLEADING") for r in rows)
    p_true = sum(r["plain"]["verdict"] == "TRUE" for r in rows)
    p_abst = sum(r["plain"]["verdict"] == "UNVERIFIED" for r in rows)
    p_src = sum(r["plain"]["source_loads"] for r in rows)
    p_lang = sum(r["plain"]["lang_ok"] for r in rows)
    f_rated = sum(any(v in ("FALSE", "MISLEADING") for v in r["fwdmd"]["verdicts"]) for r in rows)
    f_true = sum(any(v == "TRUE" for v in r["fwdmd"]["verdicts"]) for r in rows)
    f_abst = sum(all(v == "UNVERIFIED" for v in r["fwdmd"]["verdicts"]) for r in rows)
    f_wrongfit = sum(r["fwdmd"]["fits"] is False for r in rows)
    f_lang = sum(r["fwdmd"]["lang_ok"] for r in rows)
    covered = [r for r in rows if r["ok"]]
    p_cov = sum(r["plain"]["verdict"] in ("FALSE", "MISLEADING") for r in covered)
    f_cov = sum(r["fwdmd"]["fits"] is True for r in covered)
    L = [
        "# Head-to-head on real fact-checked claims",
        "",
        f"Generated by `eval/head_to_head.py`. {n} health claims that circulated in India, each rated false or misleading by a published fact-check (`eval/forwards_real.json`, `eval/forwards_real2.json`). Both AI columns are Claude '{model}' through Claude Code (`claude -p`), not the Messages API the app calls. Plain Claude got a neutral prompt asking whether the forward is true, for a reply to send back and one source URL. FwdMD got the production prompt and evidence pack and was grounded as in the app.",
        "",
        "| | Plain Claude | Claude inside FwdMD |",
        "|---|---:|---:|",
        f"| Rated it false or misleading | {pct(p_rated)} | {pct(f_rated)} |",
        f"| Said it was true | {pct(p_true)} | {pct(f_true)} |",
        f"| Held back (unverified) | {pct(p_abst)} | {pct(f_abst)} |",
        f"| Claims the pack covers ({len(covered)}): rated false with a fitting source | {p_cov} of {len(covered)} rated false (any source) | {f_cov} of {len(covered)} |",
        f"| Cited a source that doesn't fit the claim | n/a | {f_wrongfit} |",
        f"| Source link loads | {pct(p_src)} | all (vetted list) |",
        f"| Reply in the claim's language | {pct(p_lang)} | {pct(f_lang)} |",
        "",
        "How to read this: plain Claude answers almost everything from general knowledge, which on these claims is usually right. FwdMD's AI path only rates what its vetted evidence pack covers and holds back on the rest, so it answers fewer claims but every rating carries a checked WHO/NHS/MoHFW-type source. Widening the pack is what closes the gap. Quick mode (free, no AI) results on the same claims are in `RESULTS_REAL.md`.",
        "",
        "| Set | Lang | Claim | Plain Claude | Its source loads? | FwdMD | FwdMD sources |",
        "|---|---|---|---|---|---|---|",
    ]
    for r in rows:
        L.append(f"| {r['set']} | {r['lang']} | {r['text'].replace('|', '/')} | {r['plain']['verdict']} | {'yes' if r['plain']['source_loads'] else 'no'} | {', '.join(r['fwdmd']['verdicts'])} | {', '.join(r['fwdmd']['cited']) or '-'} |")
    (HERE / "results" / "RESULTS_HEAD_TO_HEAD.md").write_text("\n".join(L) + "\n")
    print("\n".join(L[4:14]))


if __name__ == "__main__":
    main()
