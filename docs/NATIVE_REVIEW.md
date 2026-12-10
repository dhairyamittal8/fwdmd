# Native-speaker review (Hindi and Bengali)

Everything Hindi and Bengali in FwdMD was written with AI help and has not been reviewed by a native speaker. That is the
biggest credibility gap left. `native-review.csv` holds the 40 Hindi/Bengali eval forwards and the fixed reply templates
the app uses. Open it in Google Sheets or Excel, send it to a Hindi and a Bengali speaker (about 20 minutes each), and
ask them to mark each row Y/N and fix anything unnatural, wrong, or that a real forward would never say.

When it comes back, apply the fixes to `eval/run_multilingual.py` (forwards) and `lib/offline.ts` (templates), re-run
`npm test` and `eval/run_offline.ts`, and record the review here (reviewer first name or initials, date, number of changes).

Reviews so far: none.
