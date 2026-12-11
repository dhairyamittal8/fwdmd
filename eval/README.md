# Evaluation

Every number FwdMD reports comes from a script in this folder. This page says which result answers which question, and how far to trust it.

## Which number to look at

| Question | Result | Where | How much to trust it |
|---|---|---|---|
| Does the no-AI quick mode find the right fact on forwards it never saw? | 83.3% and 93.3% top-1 on two held-out sets of 30 | [results/offline/RESULTS_OFFLINE_HELDOUT.md](results/offline/RESULTS_OFFLINE_HELDOUT.md), [results/offline/RESULTS_OFFLINE_HELDOUT2.md](results/offline/RESULTS_OFFLINE_HELDOUT2.md) | The most honest offline numbers. Small n, AI-written forwards. |
| Does quick mode find the 3 myths of batch 4 (December 2026)? | 100% top-1 on 9 new forwards (3 each in Hindi, Bengali, Hinglish), written after the batch's keywords were frozen; 2 of 3 near-miss correct statements still get a FALSE or MISLEADING verdict (a Hindi dengue tip right at the Hindi cutoff, and a Hinglish cold tip, because the Hinglish cutoff is very low) | [results/offline/RESULTS_OFFLINE_BATCH4.md](results/offline/RESULTS_OFFLINE_BATCH4.md), `node eval/polarity/run_wording.ts` | Same author for keywords and forwards. Topics chosen because real-claims sets 1 to 6 kept showing them, so 11 claims in those sets are now marked `covered_since: "batch 4"` and are tuned results. |
| Does quick mode find the 6 myths of batch 5 (December 2026)? | 17 of 18 new forwards top-1 (3 per entry, in Hindi, Bengali and Hinglish), written after the batch's keywords were frozen. The miss: a Hindi autism forward that also says "six months" goes to the newborn-feeding entry. 2 of 4 near-miss correct statements still get a FALSE or MISLEADING verdict, which raises the certified cutoffs a little | [results/offline/RESULTS_OFFLINE_BATCH5.md](results/offline/RESULTS_OFFLINE_BATCH5.md), `node eval/polarity/run_wording.ts` | Same author for keywords and forwards. Topics chosen because real-claims sets 3 and 6 showed them, so 7 claims there are now marked `covered_since: "batch 5"` and are tuned results. The direction checker was not retrained with batch-5 rows: doing so made every measure worse. |
| Does quick mode find the 9 myths of batch 3 (December 2026)? | 100% top-1 on 27 new forwards (9 each in Hindi, Bengali, Hinglish), written after the batch's keywords were frozen; 3 of 12 near-miss correct statements reach a FALSE or MISLEADING entry by word support, and certified abstention holds back 2 of those 3 | [results/offline/RESULTS_OFFLINE_BATCH3.md](results/offline/RESULTS_OFFLINE_BATCH3.md), `node eval/polarity/run_wording.ts` | Same author for keywords and forwards. Two near-miss hits made me narrow the glasses entry's topic words before this run, and two English stress claims it covers are now marked covered. |
| Does quick mode find the 13 myths of batch 2 (December 2026)? | 100% top-1 on 39 new forwards (13 each in Hindi, Bengali, Hinglish), written after the batch's keywords were frozen; 4 of 13 near-miss correct statements still get a FALSE or MISLEADING verdict, 2 of them worded as a myth plus fact rather than "false" | [results/offline/RESULTS_OFFLINE_BATCH2.md](results/offline/RESULTS_OFFLINE_BATCH2.md), `node eval/polarity/run_wording.ts` | Same author for keywords and forwards. Batch-2 topics came from real-claims set 5, so set 5 is now optimistic for nine of its claims. |
| Does quick mode find the 20 myths of batch 1 (December 2026)? | 98.3% top-1 on 60 new forwards (20 each in Hindi, Bengali, Hinglish), written after the batch's keywords were frozen (96.7% before the everyday-words change); 9 of 9 plain and 3 of 3 hard negatives still abstain | [results/offline/RESULTS_OFFLINE_BATCH1.md](results/offline/RESULTS_OFFLINE_BATCH1.md) | Same author for keywords and forwards. Several batch-1 topics came from the real-claim sets below, so those sets are now optimistic for them. |
| Does quick mode find the 19 myths added in December 2026? | 98.2% top-1 on 57 new forwards (19 each in Hindi, Bengali, Hinglish) | [results/offline/RESULTS_OFFLINE_EXPANSION.md](results/offline/RESULTS_OFFLINE_EXPANSION.md) | An upper bound: the same author wrote the keywords and then the forwards. |
| Does quick mode wrongly flag correct advice on those topics? | 10 of 19 correct statements flagged by word matching; 1 of 19 after certified abstention weighted by the direction checker | `node eval/run_near.ts` | The known weak spot: word overlap can't tell a myth from its correction. The AI path does not have this problem. |
| On real viral claims from published fact-checks, does quick mode answer with a fact that doesn't fit? | Clean set 5 (29 Hindi and English claims collected after batch 1, labels committed before running): 0 answered with a fact that doesn't fit; 8 of 18 covered claims answered with the right fact; 11 of 11 uncovered claims held back. Batches 2 and 3 then covered nine more of its claims: 17 of 27 covered now answered, still 0 wrong. Sets 1 to 4 were used for tuning, so they score higher (set 3 still has 2 wrong answers out of 23). Clean set 6 (35 claims, 29 English and 6 Hindi, collected after the everyday-words change, labels committed before running): 9 of 15 covered claims answered with the right fact and 0 wrong; 18 of 20 uncovered claims held back and 2 answered with a true fact that doesn't answer the claim (both about home tricks against dengue). One of the two came from a matching bug (one word counted twice), fixed afterwards. Batch 4 then covered 11 uncovered claims across sets 1 to 6, all now answered with the right fact; every remaining uncovered claim in all six sets is held back. Set 6 is no longer clean. Batch 5 covered 7 more (6 in set 6, 1 in set 3), all answered with the right fact; its harder near-miss forwards raised the Hindi cutoff, so 2 Hindi claims are now held back. Across the six sets: 80 right answers (was 75), still 0 uncovered claims answered | `node eval/run_real.ts` | Fact-checkers' summaries, not the original forwards; Hindi and English only. See `results/RESULTS_REAL.md`. |
| Plain Claude versus Claude inside FwdMD on the same real claims | Not run yet: needs a logged-in Claude Code (`claude -p`) | `cd eval && python3 head_to_head.py --smoke`, then without `--smoke` | Compares ratings, held-back answers, whether plain Claude's cited link loads, and reply language. Writes `results/RESULTS_HEAD_TO_HEAD.md`. |
| When quick mode flags correct advice, does the reply still avoid calling it false? | Most correct advice is now held back before wording matters: 2 of 19 expansion near-misses, 2 of 20 batch-1 near-misses, 4 of 13 batch-2 near-misses, 1 of 12 batch-3 near-misses, 2 of 3 batch-4 near-misses and 8 of 20 fresh correct-advice forwards still get a FALSE or MISLEADING verdict (8 and 14 for the first and the fresh set with word support alone at 10%), and 6 of those 19 get the softer reply, while 57 of 60 batch-1 myths, 38 of 39 batch-2 myths, 27 of 27 batch-3 myths, 9 of 9 batch-4 myths, 16 of 20 fresh myths and 100 of 117 older myths are still answered | `Rscript eval/polarity/train_polarity.R` then `node eval/polarity/run_wording.ts` | Direction checker trained in base R; see `polarity/RESULTS_POLARITY.md` and `polarity/RESULTS_WORDING.md`. AI-written, not native-reviewed. |
| On forwards written after the December 2026 retrain, how often does quick mode give the right fact, hold back, or give a wrong one? | Fresh set 2, 40 myths (10 each in Hindi, Bengali, Hinglish, English). First clean run: 16 right fact, 22 held back, 2 wrong fact; 2 of 20 correct statements told they are false (the checker before the retrain: 15, 23, 2 and 5). After the everyday-words change: 40 right, 0 held back, 0 wrong; 3 of 20 correct statements told they are false | `node eval/run_fresh2.ts` | The first run was clean (written after the retrain was frozen, labels committed before the run). Its misses were then used to pick the new words, so the second run is optimistic. AI-written, not native-reviewed. See `RESULTS_FRESH2.md`. |
| Does the AI path pick the right verdict in Hindi, Bengali and Hinglish? | 60/60 (Claude via Claude Code, and Gemini free tier) | [claude_cli/RESULTS_MULTILINGUAL_CLAUDE_CLI.md](claude_cli/RESULTS_MULTILINGUAL_CLAUDE_CLI.md), [gemini/RESULTS_MULTILINGUAL_GEMINI.md](gemini/RESULTS_MULTILINGUAL_GEMINI.md) | A pipeline sanity check: every forward matches a pack entry. |
| Does it stay quiet on claims the pack doesn't cover? | 0/36 false alarms (Claude), 1/36 (Gemini) | [claude_cli/stress.json](claude_cli/stress.json), [gemini/RESULTS_STRESS_GEMINI.md](gemini/RESULTS_STRESS_GEMINI.md) | The abstention test. 36 forwards is small. |
| How does the model do on a public health fact-check benchmark? | 81.0% accuracy, 67.7 macro-F1 on 200 PUBHEALTH claims | [RESULTS.md](RESULTS.md), intervals in [RESULTS_INTERVALS.md](RESULTS_INTERVALS.md) | English only, not WhatsApp forwards. |

## Layout

```
eval/
  README.md                  this page
  RESULTS.md, RESULTS_INTERVALS.md, results.json   PUBHEALTH benchmark (the /evaluation page reads results.json)
  forwards_*.json            test forwards: multilingual (60), heldout (30), heldout2 (30), expansion (57), expansion_near (19), batch1 (60), batch1_near (20), batch2 (39), batch2_near (13), batch3 (27), batch3_near (12), batch4 (9), batch4_near (3), batch5 (18), batch5_near (4), stress (36), real (34), real2 (22), real3 (23), real4 (11, Hindi), real5 (29) and real6 (35) from published fact-checks
  results/offline/           quick-mode results on the main and held-out sets
  results/offline/ablations/ the same runs without aliases (v1) or without the phonetic key (nophon)
  claude_cli/                Claude runs through Claude Code (no API credit)
  gemini/                    Gemini free-tier stand-in runs
  run_*.py, run_offline.ts   the scripts that produce all of the above
```

## Reproduce

```bash
node eval/run_offline.ts                    # quick mode on the 60-forward set, no key, no network
node eval/run_offline.ts --set heldout2     # a held-out set (CI runs this on every push)
node eval/run_offline.ts --no-aliases       # ablation, written to results/offline/ablations/
python eval/run_multilingual_gemini.py      # AI path on Gemini's free tier, needs GEMINI_API_KEY
python eval/run_multilingual_cli.py --smoke # AI path on Claude through the claude CLI
```

## Known limits

- All test forwards were written by an AI assistant to match pack entries. None are real WhatsApp forwards yet, and native-speaker review is still open ([../docs/NATIVE_REVIEW.md](../docs/NATIVE_REVIEW.md)).
- The pack holds only FALSE and MISLEADING entries, so TRUE verdicts are barely tested.
- Sample sizes are small. Intervals are shown wherever there is room for them.

## Myth radar

`Rscript eval/radar/simulate_radar.R` measures how often the radar's "rising" alert fires by chance and how fast it catches a real jump, with the same noise the live page adds. Results: `radar/RESULTS_RADAR.md`. It also writes `radar/parity.json`, which `tests/radar.test.ts` uses to check the TypeScript detector gives the same verdicts as R.
