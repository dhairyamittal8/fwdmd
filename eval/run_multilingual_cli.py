"""Run the multilingual eval (or the abstention stress test) through YOUR Claude subscription, with no API credit.

It drives the `claude` CLI (Claude Code) in headless mode: `claude -p`, one call per forward, with the production
system prompt and evidence pack. The model is a real Claude model, but it is reached through Claude Code, not the
Messages API the app uses, so say so when you cite it (see the label written into the report).

Setup (once): install Claude Code and log in with your claude.ai account (`claude`, then /login).
Run:
    cd eval
    python3 run_multilingual_cli.py --smoke        # 3 forwards; prints what it cost. READ THE COST LINE.
    python3 run_multilingual_cli.py                # all 60 forwards
    python3 run_multilingual_cli.py --stress       # the 36-forward abstention stress test
    CLAUDE_EVAL_MODEL=haiku python3 run_multilingual_cli.py   # cheaper/faster model (default: sonnet)

Cost safety: ANTHROPIC_API_KEY is removed from the child's environment so an empty API account is never touched.
Anthropic has said `claude -p` on a subscription draws from a monthly Agent SDK credit, and there are user reports of
`-p` being billed as API usage. The smoke run prints the CLI's total_cost_usd (a list-price figure); compare your claude.ai usage page and
the API billing page before and after to see which one actually moved before doing the full run.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor

try:  # run_multilingual imports the Anthropic SDK at module level; this runner never calls it, so a stub is fine
    import anthropic  # noqa: F401
except ModuleNotFoundError:
    import sys
    import types

    sys.modules["anthropic"] = types.ModuleType("anthropic")

import run_multilingual as m

HERE = m.HERE
m.CACHE_PATH = HERE / "cache_claude_cli.jsonl"
JSON_RULE = ("\n\nReply with ONLY one JSON object, no markdown fence and no prose, matching this JSON Schema:\n"
             + json.dumps(m.OUTPUT_SCHEMA))


def first_json_object(text: str) -> str:
    """Return the first balanced {...} in text. Your own Claude Code config can add prose before/after the JSON."""
    start = text.find("{")
    depth, in_str, esc = 0, False, False
    for i in range(max(start, 0), len(text)):
        ch = text[i]
        if in_str:
            esc = (ch == "\\" and not esc)
            if ch == '"' and not esc:
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[start:i + 1]
    return text


class CliChecker(m.Checker):
    def __init__(self, model: str, system: str):
        self.model, self.system = model, system + JSON_RULE
        self.cache: dict[str, dict] = {}
        self.new_calls = self.hits = 0
        self.new_cost = 0.0
        self.billed = 0.0
        self.workdir = tempfile.mkdtemp(prefix="fwdmd-eval-")  # empty cwd: no CLAUDE.md or project files are loaded
        if m.CACHE_PATH.exists():
            for line in m.CACHE_PATH.read_text().splitlines():
                if line.strip():
                    r = json.loads(line)
                    self.cache[r["key"]] = r

    def _call(self, text: str, attempt: int) -> dict:
        key = hashlib.sha256(json.dumps([self.model, self.system, text, attempt]).encode()).hexdigest()
        if key in self.cache:
            self.hits += 1
            return self.cache[key]
        env = {k: v for k, v in os.environ.items() if k != "ANTHROPIC_API_KEY"}
        cmd = ["claude", "-p", "--model", self.model, "--output-format", "json", "--tools", "",
               "--no-session-persistence", "--system-prompt", self.system]
        d = None
        for wait in (0, 10, 30, 90):
            time.sleep(wait)
            p = subprocess.run(cmd, input=text, capture_output=True, text=True, timeout=300, cwd=self.workdir, env=env)
            try:
                d = json.loads(p.stdout)
            except json.JSONDecodeError:
                d = None
            if d and not d.get("is_error"):
                break
            d = None
        if d is None:
            raise RuntimeError(f"claude -p failed (exit {p.returncode}). stdout: {(p.stdout or '')[:600]!r} stderr: {(p.stderr or '')[:600]!r}")
        cost = float(d.get("total_cost_usd") or 0.0)
        self.billed += cost
        usage = d.get("usage") or {}
        rec = {"key": key, "model": self.model, "stop_reason": d.get("subtype", "success"),
               "served_model": next(iter(d.get("modelUsage") or {}), self.model),
               "text": first_json_object(d.get("result", "")),
               "usage": {"in": usage.get("input_tokens", 0), "out": usage.get("output_tokens", 0)}}
        self.cache[key] = rec
        self.new_calls += 1
        with m.CACHE_PATH.open("a") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        return rec


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--smoke", action="store_true", help="3 forwards only, then report cost")
    ap.add_argument("--stress", action="store_true", help="run the 36-forward abstention stress test instead")
    ap.add_argument("--workers", type=int, default=2)
    args = ap.parse_args()
    model = os.environ.get("CLAUDE_EVAL_MODEL", "sonnet")

    evidence = json.loads((m.REPO / "data" / "evidence.json").read_text())
    valid = {e["id"] for e in evidence}
    gold = {e["id"]: e["verdict"] for e in evidence}
    chk = CliChecker(model, m.build_system(evidence))
    label = f"Claude '{model}' via Claude Code `claude -p` (subscription; NOT the Messages API model the app calls)"
    out_dir = HERE / "claude_cli"
    out_dir.mkdir(exist_ok=True)

    if args.stress:
        items = json.loads((HERE / "forwards_stress.json").read_text())
    else:
        items = [{"lang": l, "id": i, "text": t} for l, i, t in m.FORWARDS]
        if args.smoke:
            by = [[x for x in items if x["lang"] == l] for l in m.LANGS]
            items = [x for grp in zip(*by) for x in grp][:3]
    if args.smoke:
        outs = [chk.check(it["text"]) for it in items[:3]]
        print(f"smoke: {chk.new_calls} calls, CLI-reported list-price cost ${chk.billed:.4f} (accounting at list price, not necessarily a charge).")
        print("Now check https://claude.ai usage and https://platform.claude.com billing: if only the claude.ai usage moved, you are on the subscription.")
        print("Then run without --smoke. Tip: CLAUDE_EVAL_MODEL=haiku uses far less of your limit.")
        return

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        outs = list(pool.map(lambda it: chk.check(it["text"]), items))

    if args.stress:
        bad = {"FALSE", "MISLEADING"}
        rows = []
        for it, o in zip(items, outs):
            if o is None:
                rows.append({**it, "raw": "ERROR", "grounded": "ERROR", "cited": [], "alarm_raw": False, "alarm": False})
                continue
            gr = m.ground(o["claims"], valid)
            raw, fin = [c["verdict"] for c in o["claims"]], [c["verdict"] for c in gr]
            rows.append({**it, "raw": raw, "grounded": fin, "cited": sorted({i for c in gr for i in c["evidence_ids"]}),
                         "alarm_raw": any(v in bad for v in raw), "alarm": any(v in bad for v in fin)})
        (out_dir / "stress.json").write_text(json.dumps({"model": label, "rows": rows}, ensure_ascii=False, indent=1) + "\n")
        n = len(rows)
        print(f"{label}\nfalse alarms after grounding: {sum(r['alarm'] for r in rows)}/{n}  before: {sum(r['alarm_raw'] for r in rows)}/{n}")
        for r in rows:
            if r["alarm"]:
                print("  ALARM:", r["text"][:90], r["grounded"], r["cited"])
        return

    rows = [m.score(it, o, valid, gold) for it, o in zip(items, outs)]
    res = {"generated_at": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()), "model": label, "n": len(rows),
           "seed": m.SEED, "bootstrap_resamples": m.BOOT, "n_errors": sum(r["pred"] == "ERROR" for r in rows),
           "cost_usd": round(chk.billed, 4), "rows": rows}
    (out_dir / "results_multilingual_claude_cli.json").write_text(json.dumps(res, ensure_ascii=False, indent=1) + "\n")
    m.write_markdown(res, out_dir / "RESULTS_MULTILINGUAL_CLAUDE_CLI.md")
    print(f"{chk.new_calls} new calls, {chk.hits} cached, errors {res['n_errors']}, reported cost ${chk.billed:.4f}")
    for name in ["All"] + m.LANGS:
        rs = rows if name == "All" else [r for r in rows if r["lang"] == name]
        if rs:
            print(f"{name:9s} n={len(rs):2d} acc {m.fmt(m.boot_ci(rs, m.acc))}  grounding drop {m.fmt(m.boot_ci(rs, m.drop_rate))}")
    print(f"Wrote {out_dir / 'RESULTS_MULTILINGUAL_CLAUDE_CLI.md'}")


if __name__ == "__main__":
    main()
