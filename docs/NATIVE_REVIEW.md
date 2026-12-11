# Native-speaker review (Hindi and Bengali)

Everything Hindi and Bengali in FwdMD was written with AI help and has not been reviewed by a native speaker. That is the
biggest credibility gap left. `native-review.csv` holds the 40 Hindi/Bengali eval forwards and the fixed reply templates
the app uses. Open it in Google Sheets or Excel, send it to a Hindi and a Bengali speaker (about 20 minutes each), and
ask them to mark each row Y/N and fix anything unnatural, wrong, or that a real forward would never say.

When it comes back, apply the fixes to `eval/run_multilingual.py` (forwards) and `lib/offline.ts` (templates), re-run
`npm test` and `eval/run_offline.ts`, and record the review here (reviewer first name or initials, date, number of changes).

Since December 2026 quick mode also shows a Hindi, a Bengali and a Hinglish (Roman Hindi) version of every evidence
entry's myth and fact (`data/evidence-i18n.json`, 139 entries each). These are the most-read text in the app, because they
become the reply people send back to their family groups, so they are the first thing to review. A reviewer only needs
to check that each fact says the same as the English one beside it in `data/evidence.json` and reads naturally. Numbers
are already checked by `tests/localize.test.ts`.

The check page's own words (buttons, warnings, the held-back note and verdict labels such as गलत and বিভ্রান্তিকর) are in
`lib/ui-strings.ts`, in Hindi and Bengali. They are short; check that each says the same as the English beside it and
uses words an older relative would know. `tests/ui-strings.test.ts` checks that none is missing.

The menu, the skip link, the footer warning and the whole privacy page are in `lib/site-strings.ts`. The privacy page
matters most: someone who reads only Hindi or Bengali decides from it whether to paste a family message, so check that
each line promises exactly what the English does, no more. `tests/site-strings.test.ts` checks that nothing is missing
and the numbers (6 hours, 60 days) match.

How it works is in `lib/how-strings.ts`. It explains the two modes, the safety design and certified abstention, so check
that the Hindi and Bengali promise no more than the English (for example that nothing is stored, or that the 5% limit
is a guarantee on any forward). `tests/how-strings.test.ts` checks the shape, the script and the numbers.

The myth radar page is in `lib/radar-strings.ts`; its myths come from the same translations as the replies. Its privacy
lines matter most, so check that they promise exactly what the English does.

Evaluation opens with a plain summary in `lib/eval-strings.ts`, filled with the real-claim totals; check that the Hindi
and Bengali do not make the 5-in-100 limit or the results sound stronger than the English. The detailed results under it
are still English only, and a line in the chosen language says so. `tests/eval-strings.test.ts` checks the shape, the
script and the numbers.

Reviews so far: none.
