#!/usr/bin/env bash
# Smoke test, then the full 60-forward Gemini stand-in run. Needs eval/.gemini_key (or GEMINI_API_KEY).
# Free-tier rate limits make this take several minutes; results are cached, so re-running resumes.
set -euo pipefail
cd "$(dirname "$0")"
PY=.venv/bin/python
[ -x "$PY" ] || PY=python3
"$PY" run_multilingual_gemini.py --n 6
"$PY" run_multilingual_gemini.py
echo "Done. See eval/gemini/RESULTS_MULTILINGUAL_GEMINI.md"
