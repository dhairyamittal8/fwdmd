#!/usr/bin/env python3
"""Run the multilingual eval against Google Gemini (free tier) instead of Claude.

IMPORTANT: this is NOT the production model. /api/check in the app runs Claude, so these numbers describe
Gemini on the same prompt, schema, forwards and scoring. Outputs go to eval/gemini/ and are labelled as such.
Use it only as a stand-in when no Anthropic credits are available; rerun run_multilingual.py for real numbers.

Usage (run it on your own machine, with a free key from https://aistudio.google.com/apikey):
    export GEMINI_API_KEY=...            # do not commit it
    export GEMINI_MODEL=gemini-3.5-flash-lite # optional
    python run_multilingual_gemini.py --n 6      # smoke -> eval/gemini/smoke/
    python run_multilingual_gemini.py            # all 60 -> eval/gemini/

It reuses the prompt builder, forwards, grounding port, scoring, bootstrap and markdown writer from
run_multilingual.py, so only the API call differs.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import run_multilingual as m

HERE = m.HERE
m.CACHE_PATH = HERE / "cache_gemini.jsonl"
API = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


def gemini_schema(node):
    """Gemini's responseSchema is an OpenAPI subset: drop additionalProperties, keep the rest."""
    if isinstance(node, dict):
        return {k: gemini_schema(v) for k, v in node.items() if k != "additionalProperties"}
    if isinstance(node, list):
        return [gemini_schema(v) for v in node]
    return node


class GeminiChecker(m.Checker):
    def __init__(self, model: str, system: str, api_key: str):
        self.model, self.system, self.api_key = model, system, api_key
        self.cache: dict[str, dict] = {}
        self.new_calls = self.hits = 0
        self.new_cost = 0.0  # free tier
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
        body = {"systemInstruction": {"parts": [{"text": self.system}]},
                "contents": [{"role": "user", "parts": [{"text": text}]}],
                "generationConfig": {"responseMimeType": "application/json",
                                     "responseSchema": gemini_schema(m.OUTPUT_SCHEMA),
                                     "maxOutputTokens": 8000, "temperature": 0.0}}
        req = urllib.request.Request(API.format(model=self.model), data=json.dumps(body).encode(),
                                     headers={"content-type": "application/json",
                                              "x-goog-api-key": self.api_key})
        d = None
        for wait in (0, 5, 15, 40, 90):  # free tier rate limits: back off on 429/5xx
            time.sleep(wait)
            try:
                with urllib.request.urlopen(req, timeout=300) as r:
                    d = json.load(r)
                break
            except urllib.error.HTTPError as e:
                if e.code in (429, 500, 502, 503, 504):
                    continue
                raise RuntimeError(f"Gemini HTTP {e.code}: {e.read().decode()[:300]}") from None
        if d is None:
            raise RuntimeError("Gemini: retries exhausted (rate limit?). Lower --workers or retry later.")
        cand = (d.get("candidates") or [{}])[0]
        parts = (cand.get("content") or {}).get("parts") or []
        blocked = bool(d.get("promptFeedback", {}).get("blockReason")) or cand.get("finishReason") in (
            "SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII")
        um = d.get("usageMetadata", {})
        rec = {"key": key, "model": self.model, "stop_reason": "refusal" if blocked else cand.get("finishReason"),
               "served_model": d.get("modelVersion", self.model),
               "text": "".join(p.get("text", "") for p in parts),
               "usage": {"in": um.get("promptTokenCount", 0), "out": um.get("candidatesTokenCount", 0)}}
        self.cache[key] = rec
        self.new_calls += 1
        with m.CACHE_PATH.open("a") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        return rec


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--n", type=int, default=len(m.FORWARDS))
    ap.add_argument("--workers", type=int, default=2)
    args = ap.parse_args()
    key = os.environ.get("GEMINI_API_KEY")
    kf = HERE / ".gemini_key"  # git-ignored; lets the run need no secret on the command line
    if not key and kf.exists():
        key = kf.read_text().strip()
    if not key:
        raise SystemExit("Set GEMINI_API_KEY or put a key in eval/.gemini_key (free key: https://aistudio.google.com/apikey).")
    model = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")

    evidence = json.loads((m.REPO / "data" / "evidence.json").read_text())
    valid = {e["id"] for e in evidence}
    gold = {e["id"]: e["verdict"] for e in evidence}
    items = [{"lang": l, "id": i, "text": t} for l, i, t in m.FORWARDS]
    full = args.n >= len(items)
    if not full:
        by = [[x for x in items if x["lang"] == l] for l in m.LANGS]
        items = [x for grp in zip(*by) for x in grp][: args.n]
    out_dir = HERE / "gemini" if full else HERE / "gemini" / "smoke"
    out_dir.mkdir(parents=True, exist_ok=True)

    checker = GeminiChecker(model, m.build_system(evidence), key)
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        outs = list(pool.map(lambda it: checker.check(it["text"]), items))
    rows = [m.score(it, o, valid, gold) for it, o in zip(items, outs)]

    res = {"generated_at": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()),
           "model": f"{model} (Google Gemini - NOT the production Claude model; stand-in run)",
           "n": len(rows), "seed": m.SEED, "bootstrap_resamples": m.BOOT,
           "n_errors": sum(r["pred"] == "ERROR" for r in rows), "cost_usd": 0.0, "rows": rows}
    (out_dir / "results_multilingual_gemini.json").write_text(json.dumps(res, ensure_ascii=False, indent=1) + "\n")
    m.write_markdown(res, out_dir / "RESULTS_MULTILINGUAL_GEMINI.md")

    print(f"{checker.new_calls} new calls, {checker.hits} cached, errors {res['n_errors']}")
    for name in ["All"] + m.LANGS:
        rs = rows if name == "All" else [r for r in rows if r["lang"] == name]
        if rs:
            print(f"{name:9s} n={len(rs):2d} acc {m.fmt(m.boot_ci(rs, m.acc))}  "
                  f"grounding drop {m.fmt(m.boot_ci(rs, m.drop_rate))}")
    print(f"Wrote {out_dir / 'RESULTS_MULTILINGUAL_GEMINI.md'}")


if __name__ == "__main__":
    main()
