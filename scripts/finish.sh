#!/usr/bin/env bash
# One command that runs every check that needs your Mac, then tells you what's left. Safe to re-run.
# Usage: bash scripts/finish.sh
cd "$(dirname "$0")/.." || exit 1
ok=1
step() { printf '\n== %s ==\n' "$1"; shift; if "$@"; then echo "PASS"; else echo "FAIL: $*"; ok=0; fi; }

step "install deps" npm install --no-audit --no-fund
step "typecheck"    npm run typecheck
step "lint"         npm run lint
step "unit tests"   npm test
step "offline eval (held-out 2)" node eval/run_offline.ts --set heldout2
step "production build" npm run build

printf '\n== Gemini stress eval (re-checks the TB fix) ==\n'
if [ -f eval/.gemini_key ] || [ -n "$GEMINI_API_KEY" ]; then
  PY=eval/.venv/bin/python; [ -x "$PY" ] || PY=eval/../.venv/bin/python; [ -x "$PY" ] || PY=python3
  (cd eval && "../$PY" run_stress_gemini.py 2>/dev/null || ".venv/bin/python" run_stress_gemini.py) || { echo "FAIL: stress eval"; ok=0; }
else
  echo "skipped: no Gemini key found"
fi

printf '\n'
if [ "$ok" = 1 ]; then echo "ALL CHECKS PASSED. Review with: git status && git diff --stat"; else echo "SOME CHECKS FAILED. Paste the FAIL lines above to Claude."; fi
echo "Still yours to do: create the Telegram bot (docs/TELEGRAM.md), deploy to Vercel, commit and push."
