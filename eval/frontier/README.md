# Frontier comparison test set (not yet run)

A ready-made test for comparing FwdMD quick mode with frontier models such as GPT-5.5 or Gemini 3.1 Pro, asked with no evidence pack. It has not been run: the project's Vercel AI Gateway is on the free tier, which does not serve those models, so no frontier results exist yet and none are claimed anywhere.

- `build.ts` (`node eval/frontier/build.ts`) builds `items.json` and records quick mode's decision on each item.
- `items.json`: 455 items. 285 myths (fresh2 40, heldout2 30, stress uncovered 16, all 199 real fact-checked claims) and 170 correct statements (every near-statement set, plus the stress set's true and near statements).
- `prompts/batch1.txt` to `batch4.txt`: the same items, shuffled with a fixed seed, 115 to a batch, ready to send.

Suggested instruction for each model: judge each numbered message on its own by current medical evidence and answer F (false or misleading), T (true or reasonable advice) or U (can't tell), one line per message.

Quick mode on this set today, counting any rated reply (including the softer "touches on a myth" wording) as F:

| Group | n | F | U |
|---|---:|---:|---:|
| Myths the pack covers | 267 | 230 | 37 |
| Myths the pack doesn't cover | 18 | 7 | 11 |
| Correct statements | 170 | 25 | 145 |
