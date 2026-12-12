# FwdMD

**A health fact-checker for the forwards your family sends you.** Paste a WhatsApp forward, or share it straight from
WhatsApp, in English, Hindi, Bengali or Hinglish. FwdMD checks it against trusted public-health sources (WHO, the NHS, India's health
ministry) and published fact-checks, and writes a kind reply you can send back in the same language and script.

Built for a real problem: health misinformation travels in regional languages, inside family groups, where a stiff
fact-check gets ignored and a correction from a stranger is worse.

Not medical advice.

**[Try it live](https://fwdmd-brown.vercel.app)** · [2-minute demo video](https://youtu.be/bs4H5ZtRZgM) · [One-pager](docs/one_pager.pdf) · [Evaluation](eval/README.md)

![CI](https://github.com/dhairyamittal8/fwdmd/actions/workflows/ci.yml/badge.svg)

## At a glance

| | |
|---|---|
| **Languages** | English, Hindi, Bengali, Hinglish, answered in the same language and script |
| **Channels** | Web app, Android share menu (PWA), Telegram bot, WhatsApp webhook |
| **Grounding** | 173 curated entries from public-health organizations and published fact-checkers. Quick mode can return “unverified” when evidence is insufficient. |
| **Quick-mode evaluation** | On [199 real claims](eval/results/real.json), FwdMD returned the right fact for 157, held back on 38 and matched the wrong evidence on 4. Some sets informed tuning or evidence selection. See the [evaluation notes](eval/README.md). |
| **Cost to run** | Free: Vercel Hobby, Gemini free tier, or no AI key at all |
| **Stack** | Next.js 15, React 19, TypeScript, Tailwind, zod; Python for evaluation |

## How a forward is checked

```mermaid
flowchart LR
  A[Forward from web, share menu, Telegram or WhatsApp] --> B["/api/check"]
  B --> C{AI available?}
  C -- yes --> D[Claude, then Gemini free tier<br/>forward + evidence pack<br/>structured JSON]
  C -- no --> E[Offline matcher<br/>keywords + cross-script phonetic key]
  D --> F[Server checks<br/>source must be in the pack<br/>source must match the claim<br/>verdict direction guard]
  E --> F
  F --> G[Verdict per claim, or UNVERIFIED]
  G --> H[Kind reply in the same language and script]
```

## What makes it different

- **It cannot make up a fact.** The model may only rate a claim using entries in a curated evidence pack. Every cited
  id is checked against the pack, and a rated claim left without a real source is demoted to "unverified"
  (`lib/sanitize.ts`). Abstaining is the correct answer for anything the pack doesn't cover.
- **It works with no key and no money.** A deterministic multilingual matcher (`lib/offline.ts`) runs when no AI key is
  set or the AI is down. A cross-script phonetic key treats `पपीते`, `পেঁপে` and `papita` as one word.
- **It meets people where they are.** Web app, installable PWA with "Share to FwdMD" on Android, a Telegram bot and a
  WhatsApp webhook. Nothing is stored; there are per-user rate limits and a red-flag check for "stop your medicine" forwards.
- **It shows which myths are spreading, without watching anyone.** The optional [myth radar](/radar) counts rated myths
  per language per day (no text, hash, phone or IP), adds differential-privacy noise (epsilon 1) and flags sudden rises.
  An R simulation measures its false alarms and detection speed (`eval/radar/RESULTS_RADAR.md`).
- **It reports its own weaknesses.** The evals below include the failures and what they do not show.

## Ways to use it

| Where | Cost | Setup |
|---|---|---|
| Web app | free | `npm run dev`, or deploy to Vercel's free tier |
| Android share sheet | free | open the deployed site in Chrome, "Install app"; then Share any message to FwdMD (needs a deployed https site; not tested on a physical device yet) |
| Telegram bot | free | [docs/TELEGRAM.md](docs/TELEGRAM.md), about 5 minutes |
| WhatsApp bot | free window for user-started chats, needs Meta business setup | [docs/WHATSAPP.md](docs/WHATSAPP.md) |

## Run it

```bash
npm install
cp .env.example .env.local   # then pick one option below
npm run dev                  # http://localhost:3000
npm test                     # 76 tests, no network
```

Pick how answers are produced. The app tries each configured provider in order (Claude, then Gemini), skips one that just failed for a few minutes, and finally falls back to quick mode, so a bad key or an empty balance never takes the site down:

| Option | Set in `.env.local` | Cost | Notes |
|---|---|---|---|
| Claude (best quality, screenshots) | `ANTHROPIC_API_KEY` | paid API | production model; `CLAUDE_MODEL` optional |
| Gemini free tier | `GEMINI_API_KEY` (free at aistudio.google.com/apikey) | free, rate limited | text and screenshots; on the free tier Google may use prompts to improve its products, see `/privacy` |
| Quick mode | nothing | free | text only, answers from the pack with no AI |

If every AI call fails (credit, outage, rate limit), text forwards fall back to quick mode instead of erroring; screenshots return a clear message. Identical forwards within a few hours are answered from a small in-memory cache keyed by a hash of the text, which saves free-tier quota.

## Optional free features

| Feature | Turn it on with | Free tier |
|---|---|---|
| Myth radar (`/radar`) and a shared answer cache | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or Vercel's Upstash integration, which sets `KV_REST_API_*`) | Upstash free database |
| Voice notes on the Telegram and WhatsApp bots | `GEMINI_API_KEY` | Google AI Studio free key |
| Speak a forward, read the reply aloud (web) | nothing: uses the browser's own speech features | free |
| Check page, menu, footer and privacy page in Hindi or Bengali, bigger text (web) | nothing: picks the phone's language, with a switch on the page; both choices are saved on the phone only | free |

## Deploy (free)

1. Push to GitHub and import the repo in Vercel (free Hobby tier). Next.js is detected automatically.
2. Add env vars from the table above (and the Telegram or WhatsApp ones if you use them).
3. Run `npm run build` locally once first; CI does the same on every push.

The per-IP and per-sender rate limits are in-memory, so they are best effort per server instance. For heavier public
traffic, put them in a shared store.

## Free quick mode (no key, no cost)

If `ANTHROPIC_API_KEY` is missing, or the AI call fails (out of credit, outage, rate limit), `/api/check` answers text forwards with
`lib/offline.ts`: deterministic multilingual keyword retrieval over the evidence pack plus `data/offline-aliases.json`
(extra Hindi / Bengali / Hinglish words). It only ever answers from `data/evidence.json`, never rates a claim on a single
shared word, and abstains (UNVERIFIED) when nothing clearly matches. Screenshots still need the AI.

Matching uses keywords plus a cross-script **phonetic key** (Hindi, Bengali and romanised Hinglish map to one consonant
skeleton, so `पपीते`, `পেঁপে` and `papita` count as one concept). Measured with `node eval/run_offline.ts` (no cost,
deterministic). "Top-1" is how often the correct evidence entry is shown first:

| Forwards (n) | Pack keywords only | + `offline-aliases.json` |
|---|---:|---:|
| Held-out set 1 (30, written after aliases froze) | 50.0% | 86.7% [73.3, 96.7] |
| Held-out set 2 (30, written before the phonetic key) | 46.7% | 100.0% [100.0, 100.0] |

Set 1: all 4 misses were abstentions (UNVERIFIED), none a wrong rating. Set 2 now has no misses. The last column includes
the everyday words added to every entry in December 2026 ("BP ki goli", "नकसीर", "পেটে কৃমি" and the like). Those words were
chosen while looking at fresh set 2's misses, and both held-out sets were already in the repo, so the gain over the
earlier 83.3% and 90.0% is optimistic. All 12 plain and 6 hard negatives
(claims that share one word with an entry, or touch nothing) abstain. The phonetic key is a small gain (about +3 points on
set 2, one forward, inside the noise); the aliases do most of the work. The aliases were written while looking at the
60-forward main set, so its 98.3% is optimistic and only the held-out rows are trustworthy. Forwards are AI-written and not
native-reviewed. Tables, misses and caveats: [`eval/results/offline/`](eval/results/offline/), with ablations in its `ablations/` folder. This says nothing about how Claude or any other
model scores on the same forwards; that comparison needs API credit (`eval/run_multilingual.py`).

Word overlap can't tell "papaya leaf cures dengue" from "papaya leaf does not cure dengue", so quick mode also runs a
small direction checker (`lib/polarity.ts`, a logistic regression trained in base R by `eval/polarity/train_polarity.R`
and retrained in CI). Certified abstention uses it too: quick mode's confidence is its word support times the checker's
probability that the forward pushes a myth, certified at the same 5% limit as the AI path. On held-out halves of the
calibration forwards this keeps 93% of myth catches at 5%, against 74% for word support alone (with the fact-lean
step described below). The checker is trained on
one myth and one correct-advice forward for each of the first 111 pack entries, in Hindi, Bengali, Hinglish and English. On a fresh set of 20
correct-advice forwards written after an earlier version of the model was frozen, quick mode flags 7 and gives 2 of them the
softer reply, and it still answers 16 of 20 fresh myths. On fresh set 2 (40 myths and 20 correct statements, written after
the December retrain and committed before it ran), it first answered 16 myths with the right fact and 2 with a wrong one,
held back on 22, and told 2 correct statements they are false. Most of the 22 were matching gaps: the forwards used
everyday words the pack didn't have. After those words were added it answers all 40 and tells 3 correct statements they
are false, but that set was used to find the gaps, so it no longer counts as a clean test: [`eval/RESULTS_FRESH2.md`](eval/RESULTS_FRESH2.md). When a flagged forward reads like correct advice, the reply names the
myth and gives the fact instead of saying "this message is false". Details: [`eval/polarity/`](eval/polarity/) and
[`eval/conformal/`](eval/conformal/).

Quick mode's reply is written as a "truth sandwich" (Debunking Handbook 2020): a warm opener, the fact first, the
myth named once with a clear "Myth:" label and the source's verdict, then the advice to see a doctor. Hindi, Bengali and
Hinglish forwards get the whole answer in their own language and script: `data/evidence-i18n.json` holds a Hindi, a
Bengali and a Hinglish (Roman Hindi) version of every entry's myth and fact, and `lib/localize.ts` swaps them in after the verdict is decided, so the reply someone sends back
to the family group is one they can read. A test checks that every number (doses, days, ages) matches the English. The
translations are AI-written and waiting for native review ([`docs/NATIVE_REVIEW.md`](docs/NATIVE_REVIEW.md)). English
forwards get the English pack text. The AI path writes its claim card in English (so the grounding checks can compare
it with the pack), so for a Hindi, Bengali or Hinglish forward `localizeAiCard` swaps in the cited entry's translated
fact, and for a FALSE or MISLEADING claim its translated myth too. The AI's own reply is already in the forward's language.

Each evidence entry also lists what its myth is about (dengue, diabetes, hookah, and so on), and quick mode only uses an
entry when the forward names one of those. The newest clean test was 29 real viral claims (Hindi and English) taken from
published fact-checks, labelled and committed before quick mode ran on them. Quick mode answered none of them with a fact
that didn't fit, answered 8 of the 18 the pack covered with the right fact, and held back on all 11 it didn't cover.
Thirteen entries were then added for myths that set showed missing (dengue spreading by touch, fogging, the danger after
dengue fever, TB outside the lungs, asthma inhalers, vitiligo, anaemia, worms and more), so it now covers 27 of the 29
and quick mode answers 17 of them, still with no wrong answers. Hindi stays the weak side. Holding back is safe because
AI mode answers the rest. A third batch of nine (COVID vaccines and sudden deaths, a spoon in the mouth during a seizure,
chickenpox, piles cures, HIV cures, TV and dim light, knuckle cracking, cough syrup for babies, glasses) brings the pack
to 108. Retraining the direction checker on every entry then brought two Hindi claims in set 4 back (cancer and glasses
cures), while one English set-5 claim (asthma and exercise) is now held back and one (Aparajita tea for diabetes) answered.
The newest clean test is set 6: 35 more real claims (29 English, 6 Hindi), collected after everyday words were added to
every entry and labelled before quick mode ran. Of the 15 the pack covers, quick mode answers 9 with the right fact and holds
back on 6, with no wrong answers. Of the 20 it doesn't cover, it holds back on 18 and answers 2 with a fact that doesn't fit:
a clove-studded lemon that keeps dengue mosquitoes away gets the dengue breeding-water fact, and coconut oil as an
antibiotic against dengue gets the fact that antibiotics don't cure viral illness. Both facts are true but neither answers
the claim. The second one showed a matching bug: "antibiotic" and "एंटीबायोटिक" are one letter apart once reduced to
consonants, so one word in the forward counted twice. Fixing that removed the off-target answer (set 6 now has 1), and set 6
is no longer a clean test. The other one pointed at a gap the real sets kept showing: home tricks against dengue mosquitoes,
home cures for COVID-19 and overnight cures for colds turned up in five of the six sets with no entry to answer them. A fourth
batch adds those three (WHO's dengue fact sheet, WHO's COVID-19 mythbusters, the NHS page on colds), bringing the pack to 111.
Quick mode now answers all 11 of those earlier real claims with the right fact, the dengue entry is only used when the forward
mentions dengue or mosquitoes (so a coconut-oil cancer claim doesn't pull it in), and across the six real sets no uncovered
claim gets an answer any more. Because these entries were chosen from the real sets, those 11 claims are tuned results, not
clean ones. A fifth batch adds six more myths the real sets kept showing: autism being curable or outgrown (NHS), thalassaemia
being contagious (NHS), charcoal or purple toothpaste whitening teeth (Oral Health Foundation), garlic-salt pastes curing
toothache (NHS), alcohol keeping you warm (Drinkaware) and aluminium causing Alzheimer's (Dementia Australia), bringing the
pack to 117. Quick mode answers all 7 real claims these cover with the right fact. Its new test forwards include 4 correct
statements on the same topics (such as getting a thalassaemia carrier test before marriage), and quick mode wrongly flags 2
of them. Those raise the certified cutoffs a little, so 2 Hindi claims it used to answer (black pepper against COVID-19,
papaya seeds for the liver) are now held back. Across the six real sets it now answers 80 claims with the right fact, up
from 75, and still answers no uncovered claim. Adding batch-5 rows to the direction checker's training data made every
measure worse (cross-validation picked a different penalty), so the checker was left as it was.
A seventh set of 21 real claims (Hindi and English), collected after batch 5 and labelled before the run, was the next
clean test. Quick mode answered 5 of its 10 covered claims with the right fact and 1 with an entry outside its label (a
steam claim that also cited the hot-water entry), held back 10 of its 11 uncovered claims and answered 1, a WHO
milk-adulteration cancer claim, with two cancer entries that don't fit. That came from one word, cancer, matching both its
English and Hindi spelling keys and passing the two-word rule on its own. A word now counts once for that rule: the claim
is held back, and no uncovered claim in the seven sets gets an answer. One earlier claim answered only through that double
count (onion tea for diabetes, set 1) is now held back too, so the seven sets give 84 right answers.
A sixth batch adds four myths the seven real sets kept showing, each from a page we read: one remedy curing every disease
(US FDA's health-fraud warning signs), home pastes dissolving lumps and lipomas (NHS), detox drinks and cleanses (Queensland
Health) and sunscreen being harmful (Cancer Research UK), bringing the pack to 121. Quick mode answers 9 of the 10 real
claims these cover with the right fact; the tenth (lime curing "70 diseases") is held back. Its new test forwards include 4
correct statements on the same topics, and quick mode wrongly flags 2 of them (a warning about cure-all claims, and advice
to use SPF 30 sunscreen); a correct statement in the stress set ("sunscreen lowers skin cancer risk") is flagged too. Those
raise the certified cutoffs, so 3 claims it used to answer are now held back (goat's milk for dengue, diet curing cancer,
coconut oil against dengue). Across the seven sets it now answers 90 claims with the right fact, up from 84, with no new
wrong answers and still none for an uncovered claim. Adding the batch also exposed a matching bug: an anchor with a number
in it ("70 बीमारियाँ") lost the number in its sound-alike form and matched any बीमारियों, so a thyroid claim also cited
the cure-all entry. Such anchors now need the number.
An eighth set of 24 real claims (20 English, 4 Hindi), collected after batch 6, checked against the first seven by source
and by claim, and labelled before the run, was the next clean test. Quick mode answered 8 of its 17 covered claims with the
right fact, held back the other 9 and held back all 7 uncovered claims: no wrong answers. Most of the 9 were held back
because the claim shares only one word with its entry (a green juice that "lets you stop BP medicine" matches only "BP").
Some of those one-word misses came from an entry naming an ingredient in only one language (धनिया but not coriander). Keyword parity (`data/keyword-parity.json`, applied by `scripts/keyword_parity.py`) now gives every entry the English, Hinglish, Hindi and Bengali name of each of 45 ingredients, organs and illnesses it already names in one of them: 138 words across 41 entries. It answers 3 more real claims with the right fact (2 in set 8, 1 in set 1), 101 across the eight sets, with no new wrong answers. Generic symptoms such as cough are left out: adding cough sent a cold-and-cough claim to the antibiotics entry. Set 8 helped pick this change, so it is no longer a clean test. The Hindi and Bengali words are not native-reviewed. Earlier sets were used to tune the pack, so their scores are optimistic. Details: [`eval/results/RESULTS_REAL.md`](eval/results/RESULTS_REAL.md).
A seventh batch adds six myths that were still uncovered in the real sets, each from a page we read: the Health Ministry ordering cigarette-style warnings on samosa and jalebi (PIB, which called the reports baseless), P-500 paracetamol carrying the Machupo virus (BOOM), lemon juice making skin fair and spot-free (NSW Health on citrus burns in sunlight), home mixes turning grey hair black (American Academy of Dermatology), tonics making adults taller (Society for Endocrinology) and home cures for impotence (NHS), bringing the pack to 127. Quick mode answers all 6 real claims these cover with the right fact, and its 18 new test forwards all find the right entry first (17 answered after certified abstention; a Bengali P-500 forward is held back). One first version anchored the lemon entry on skin words, which made an uncovered set-8 claim (nutmeg for dark spots) cite it; the entry now needs a lemon word, and that claim is held back again. 1 of its 6 correct test statements (wash off lemon juice before going in the sun) is still flagged. Across the eight sets quick mode now answers 108 claims with the right fact (was 101), with no new wrong answers and none for an uncovered claim. The catch rate at the certified 5% risk is 93.3% (was 91.8%).

An eighth batch adds six more myths that were still uncovered in the real sets, each from a page we read: WiFi radiation harming health (UK Health Security Agency, which finds no consistent evidence of harm and exposure well below international limits), magnetic earrings for weight loss (NewsMeter), the government warning of Ebola in cold drinks (BOOM and PIB Fact Check, which called it fake), colour-blind people seeing only black and white (US National Eye Institute), death from a cold drink after mango (NewsMeter) and lifelong TB protection from BCG (a Lancet Global Health study: protection in young children, none in adults), bringing the pack to 133. Quick mode answers all 6 real claims these cover with the right fact, and its 18 new test forwards all find the right entry first and are all answered. 3 of its 6 correct test statements (for example, BCG at birth protects young children) are still flagged, because a forward that names the topic and sounds like advice is hard to tell from the myth without reading it. Across the eight sets quick mode now answers 113 claims with the right fact (was 108), with no new wrong answers and none for an uncovered claim. The larger calibration set raised the Hindi cutoff, so the catch rate at the certified 5% risk is 92.5% (was 93.3%) and a few earlier forwards are now held back.

A ninth batch adds six more uncovered myths, each from a page we read: touching shop and ATM receipts causing cancer (NewsMeter: no convincing proof; washing hands helps), giloy in place of fever medicine (THIP Media: weak evidence and reports of liver injury), fish prasadam curing asthma (THIP Media), papaya seeds for sperm count, the liver or a sore throat (The Quint), daily cow urine for health (THIP Media, citing a 2022 IVRI study that found disease-causing bacteria in it) and autism affecting only boys (NewsMeter), bringing the pack to 139. Quick mode answers all 7 real claims these cover with the right fact. The papaya entry also fits a set-4 claim about papaya seeds with lemon for the liver, written from the same fact-check, so that claim lists it too. Its 18 new test forwards all find the right entry first; 15 are answered after certified abstention and 3 are held back. 2 of its 6 correct test statements (washing hands after handling receipts; girls get autism too) are still flagged, and those near-misses raised the certified cutoff, so 7 earlier right answers on real claims are now held back. Across the eight sets quick mode now answers 115 claims with the right fact (was 113), with no new wrong answers and none for an uncovered claim. The catch rate at the certified 5% risk is 90.5% (was 92.5%); on forwards written before each batch's own keywords it is 86.0% (was 85.5%).

Near-misses kept costing right answers: correct advice on a myth's topic shares its words, so every batch's correct test
statements pushed the certified cutoff up and held back more real claims. Quick mode's confidence now also counts how
far a forward's words follow the cited entry's fact rather than its myth, in the forward's own language: the number of
its words found in the fact minus the number found in the myth. Correct advice echoes the fact (49 of 54 near-miss
statements lean that way, against 98 of 328 myth forwards), so confidence is divided by 1 plus that lean
(`lib/certify.ts` `quickConfidence`, used by both the app and the calibration). At the same certified 5% risk the cutoffs
fall (All 4.91 to 1.40) and the catch rate rises from 87.5% to 94.0% (82.6% to 92.7% on held-out halves). Those figures
use a corrected catch rate: the old table counted stress claims that later batches covered as catches without counting
them as myths, which is how it once showed 100.3%; the 90.5% above is on the old count. The lean was chosen after looking
at these calibration forwards, so the cleaner check is the real-claims sets, which played no part in choosing it: right
answers go from 115 to 132, wrong answers from 3 to 4 (a set-5 claim that papaya seeds dissolve kidney stones is now
answered with the papaya-seed entry first), and still no uncovered claim is answered. Across all test forwards, myths
still flagged after certified abstention go from 304 to 331 of 356, and correct statements still flagged go from 23 to
20 of 145.

A tenth batch adds six more uncovered myths, each from a page we read: iron tablets treating thalassemia (NewsMeter, with a
haematologist: iron supplements help only iron-deficiency anaemia), long-term cetirizine causing dementia and stopping
dreams (NewsMeter: misleading, it has almost no anticholinergic effect), sweet fruits on an empty stomach preventing sugar
spikes in diabetes (Medical Dialogues: no evidence, and they can raise sugar faster), lauki replacing blood thinners
(Medical Dialogues: stopping them can cause clots, heart attacks or strokes), honey with rock salt ending alcohol
addiction (NewsMeter: the study shared was about hangovers in mice) and black pepper for cholera and syphilis (Medical
Dialogues), bringing the pack to 145. Quick mode answers all 6 real claims these cover with the right fact, and its 18
new test forwards all find the right entry first and are all answered after certified abstention. 1 of its 6 correct
test statements is still flagged. The first version of the black pepper entry needed a pepper word, and because black
pepper appears in many home remedies it made 5 real claims about diabetes, thyroid, arthritis and PCOD cite it (wrong
answers 4 to 9). It now needs a cholera or syphilis word, as the other home-cure entries need their illness, and those 5
are back to the right entry. That fix was made after seeing the real-claims results, so sets 2, 5, 7 and 8 have now been
used to shape the pack too. Across the eight sets quick mode now answers 137 claims with the right fact (was 132), with
4 wrong answers (unchanged) and none for an uncovered claim. The catch rate at the certified 5% risk is 93.8% (was
94.0%); on held-out halves 91.4% (was 92.7%).

An eleventh batch adds six more, each from a page we read: the WHO warning that 87% of Indians will get cancer from
adulterated milk (PIB Fact Check: the WHO issued no such advisory, and the post shares an edited article), calling 104
for a government Blood on Call delivery (PIB Fact Check: no such scheme; 104 is a health helpline in several states),
magnesium deficiency as the number one cause of high blood pressure (Medical Dialogues: it may contribute, but salt,
weight, inactivity and other causes matter), the soleus push-up cutting blood sugar by 30 mg/dL in an hour (Medical
Dialogues: the effect is gradual), onion, garlic, ginger and lemon clearing blocked airways (Medical Dialogues) and jamun
wood making water safe to drink (THIP Media: boil, filter, chlorinate or use UV instead), bringing the pack to 151. Quick
mode answers all 6 real claims these cover with the right fact. Its 18 new test forwards all find the right entry first;
17 are answered after certified abstention and a Hinglish magnesium forward is held back. 1 of its 6 correct test
statements (boil or filter dirty water) is still flagged. Learning from the black pepper entry, the jamun entry needs a
purifying word rather than "jamun", which already appears in diabetes remedies. The airway entry first also accepted
lung words, and that made a set-5 claim that TB affects only the lungs cite it second; it now needs an airway word (with
the Roman and a second Bengali spelling added), and that claim is right again. That change was made after seeing the
real-claims results. Across the eight sets quick mode now answers 143 claims with the right fact (was 137), with 4 wrong
answers (unchanged) and none for an uncovered claim. The catch rate at the certified 5% risk is 93.5% (was 93.8%); on
held-out halves 91.7% (was 91.4%).

A twelfth batch adds six more, each from a page we read: celery juice reversing receding gums (Medical Dialogues: gums
do not grow back through diet; grafting is the proven repair), flavoured oxygen at oxygen bars removing pollution from
the body (NewsMeter: a healthy person's blood is already nearly full of oxygen, and oxygen cannot wash particles out of
the lungs), daily eye wash cups flushing out dust and pollution (NewsMeter: tears and blinking already do this, and tap
water can carry infection), amla curing hormonal imbalance (Medical Dialogues), the FDA admitting that cancer treatment
causes cancer (NewsMeter: its notice was about one blood-cancer therapy, CAR-T, and did not restrict it) and a nutmeg
paste curing dark spots (THIP Media), bringing the pack to 157. Quick mode answers all 6 real claims these cover with
the right fact. 17 of its 18 new test forwards find the right entry first and are answered; the miss is a Hindi celery
forward that says "खिसके हुए मसूड़े" where the frozen anchor reads "मसूड़े खिसक", so it stays unverified. None of its 6
correct test statements is flagged. Following the black pepper lesson, the amla entry needs a hormone word and the
nutmeg entry needs a nutmeg word, because amla and dark spots both appear in other remedies. Across the eight sets quick
mode now answers 149 claims with the right fact (was 143), with 4 wrong answers (unchanged) and none for an uncovered
claim. The catch rate at the certified 5% risk is 93.1% (was 93.5%); on held-out halves 92.2% (was 91.7%).

A thirteenth batch adds four more, each from a page we read: roasted ajwain, jeera and elaichi working as a painkiller
(THIP Media: no good human study shows it, and relief from gas is not pain relief), water from a vijaysar wood glass
controlling IBS (THIP Media: human studies of vijaysar are about blood sugar), methi water giving glowing skin in seven
days (THIP Media) and 14,000 women in Hingoli having cancer (The Quint: about 14,500 women showed cancer-like symptoms in
screening, and 12 cancers were confirmed), bringing the pack to 161. Of the 4 real claims these cover, quick mode
answers the vijaysar and methi claims with the right fact and holds back the painkiller and Hingoli claims under
certified abstention; nothing was changed after that run. All 12 of its new test forwards find the right entry first
and are answered. 1 of its 4 correct test statements (get a breast lump or a mouth ulcer that won't heal checked for
cancer) is flagged, and it cites the burns entry, which comes from an older entry's keywords, not this batch. The methi
entry needs a methi word, and its keywords are only skin words, so a methi claim about sugar or cholesterol still goes
to the diabetes or cholesterol entry and a lemon glow claim stays with the lemon entry. Those anchors were chosen with
test sentences, one of which was the wording of the set-6 methi claim, so that claim is not a clean test. The IBS entry
needs an IBS word rather than "vijaysar", which also appears in diabetes remedies. Across the eight sets quick mode now
answers 151 claims with the right fact (was 149), with 4 wrong answers (unchanged) and none for an uncovered claim. The
catch rate at the certified 5% risk is 93.3% (was 93.1%); on held-out halves 92.3% (was 92.2%).

Hindi and Bengali keywords are matched on a stem, so that पपीता and पपीते are one word. That stem used to match
anywhere, even inside a longer word: the burns entry's जल (burn) matched जल्दी (quickly), which is in many forwards, and
a correct statement about getting a lump or mouth ulcer checked "जल्दी" for cancer was flagged as the burns myth (found
through batch 13's test statements). A stem now has to start a word and cannot run into a conjunct (a virama after it).
Nothing else changed. Across the eight real-claims sets quick mode now answers 154 claims with the right fact (was 151;
a Hindi black pepper and COVID claim, a kachnar and cancer claim and the roasted ajwain painkiller claim are no longer
held back), with
4 wrong answers (unchanged) and none for an uncovered claim. On fresh set 2, 3 of 20 correct statements are flagged
(was 4). The catch rate at the certified 5% risk is 93.5% (was 93.3%); on held-out halves 92.7% (was 92.3%); the Hindi
cutoff fell from 1.75 to 1.52. Every batch's top-1 result is unchanged.

A few short stems still start everyday words with another meaning: আম (mango) starts আমার (my), রস (juice) starts রসুন
(garlic), পরে (after) starts পরিষ্কার (clean), and कमी (lack) starts कमजोर (weak). `lib/offline.ts` now keeps a short list
of such words for each of 12 short keywords, and the keyword does not match them. Longer keywords are not affected, so
আমলকি (amla) still matches. This changed no measured result (every batch, the real-claims sets, the fresh sets and the
certified cutoffs are the same); it only stops these everyday words from adding a stray keyword to a forward.

A fourteenth batch adds four more, each from a page we read: a homemade mouthwash of baking soda, salt, lemon and warm
water ending bad breath in a day (THIP Media: it only covers the smell for a while, and lemon's acid can wear down
enamel), ash of burnt neem and guava leaves curing a fungal infection between the fingers overnight (THIP Media: burning
destroys the plant compounds; antifungal creams for 4 to 6 weeks treat it), a deepfake video saying an Indian scientist
made "Herbal Diabdex" that cures diabetes (THIP Media: the scientist says the video is fake, and type 2 diabetes can go
into remission but has no cure), and onion with honey raising immunity by 200% (NewsMeter: no evidence, and onion can
cause bloating), bringing the pack to 165. 11 of its 12 new test forwards find the right entry first and are answered;
the miss is a Hindi onion-honey forward ("प्याज़ के रस में शहद"), which is held back rather than answered wrongly. Before
certified abstention the matcher links 4 of its 5 correct test statements to an entry (for example "see a dentist if bad
breath keeps coming back" to the mouthwash entry); after it, none of the 5 is flagged. A fifth entry, desi ghee and
garlic on an empty stomach preventing cancer (THIP Media), was tried and dropped: anchored on garlic, it took a held-out
Hindi and a Bengali garlic-and-COVID forward and a real claim about carrots, onions, garlic and cancer; anchored on
ghee, it took a real claim about ghee, turmeric and pepper for PCOD. Its 3 test forwards were removed with it. With the
four kept, every older test set, the real-claims sets (154 right, 4 wrong, 0 uncovered answered) and fresh set 2 are
unchanged; the catch rate at the certified 5% risk is 93.5% (unchanged), 92.8% on held-out halves (was 92.7%).

A fifteenth batch adds five more everyday beliefs, each from a page we read: drinking water while standing weakening the
bones and knees (NewsMeter: no medical evidence), foods like saffron milk in pregnancy making the baby fair (THIP Media:
skin colour comes from genes), mustard oil heated with neem curing psoriasis (Medical Dialogues: psoriasis has no
permanent cure and mustard oil can irritate skin), curd in winter or at night causing a cold (The Week: colds come from
viruses), and papaya in pregnancy causing a miscarriage (THIP Media: ripe papaya in moderation is considered safe;
unripe papaya is best avoided), bringing the pack to 170. All 15 of its new test forwards find the right entry first and
are answered; 1 of its 6 correct test statements is still flagged. The papaya entry needs a papaya word: pregnancy words
sound alike to the matcher (गर्भवती, गर्भपात, गर्भावस्था), so an entry anchored on them also took a pregnancy diet
claim. A sixth entry, copper-vessel water curing arthritis and preventing strokes (THIP Media), was dropped after the run
because it took a real claim about copper water and curry leaves for anaemia; its 3 test forwards were removed. With the
five kept, the extra calibration forwards lowered the Hindi cutoff from 1.52 to 1.39, so across the eight real-claims
sets quick mode now answers 157 claims with the right fact (was 154), with 4 wrong answers (unchanged) and none for an
uncovered claim. The catch rate at the certified 5% risk is 94.2% (was 93.5%); on held-out halves 93.4% (was 92.8%).

A sixteenth batch adds three more, each from a page we read: cold water after a meal causing cancer (THIP Media: cancer
specialists reject it; it rates the whole post half true, since warm water does help digestion), eggs raising body heat
so they should be avoided in summer (The Week: no data shows this; cook eggs fully), and a viral report that Karnataka
found 7,000 HIV-positive college students and made testing mandatory (NewsMeter: the number is a misreading of everyone
aged 18 to 35 on treatment since 2004, and HIV testing cannot be made mandatory), bringing the pack to 173. All 9 of its
new test forwards find the right entry first and are answered; none of its 4 correct test statements is flagged. A
fourth entry, Vicks on the soles of the feet curing a cough (Medical Dialogues), was dropped after the run because its
"soles of the feet" anchor took an older Bengali test forward about onion in socks for fever; its 3 test forwards were
removed. Every older test set and the real-claims count are unchanged (157 right, 4 wrong, none for an uncovered
claim). The catch rate at the certified 5% risk is 94.3%; on held-out halves 93.6%.

## WhatsApp

`app/api/whatsapp/route.ts` is a WhatsApp Cloud API webhook (signature-verified, rate-limited, nothing stored). Setup and
local testing are in [docs/WHATSAPP.md](docs/WHATSAPP.md).

## Telegram

`app/api/telegram/route.ts` is a Telegram bot webhook (secret-token verified, private chats only, rate-limited, nothing
stored). Setup is in [docs/TELEGRAM.md](docs/TELEGRAM.md).

## AI-mode multilingual eval (stand-in model)

`eval/run_multilingual_gemini.py` replays the production prompt, schema and grounding logic against Google's `gemini-3.5-flash-lite` (free tier), because the Claude run needs API credit. **This is not the production Claude model.**

On 60 forwards (20 each Hindi, Bengali, Hinglish): 60/60 correct verdicts, 0 of 64 cited ids outside the evidence pack. Full report: `eval/gemini/RESULTS_MULTILINGUAL_GEMINI.md`.

Read this as a sanity check, not a benchmark. The forwards were written to match pack entries, every one is covered by the pack, and gold is only FALSE or MISLEADING, so it tests matching and grounding, not abstention on uncovered claims and not TRUE claims. A ceiling score here says the pipeline works; it does not say the model is accurate on real WhatsApp traffic. The offline held-out sets above are the harder test. To run the Claude version, use `eval/run_multilingual.py` with an Anthropic key that has credit.

### Claude eval without API credit
`eval/run_multilingual_cli.py` runs the same 60 forwards (or `--stress` for the abstention test) through the `claude` CLI on a normal claude.ai subscription, so no API credit is needed. Start with `--smoke`: it prints the cost the CLI reports and stops if it is non-zero. This is a real Claude model but reached through Claude Code, not the Messages API the app calls, and the report says so. Results go to `eval/claude_cli/`.

**Result (2026-12-10, Claude Sonnet 5.5 via Claude Code, 60 forwards):** 60/60 correct verdicts (Hindi 20/20, Bengali 20/20, Hinglish 20/20), the target entry cited every time, 0 invalid evidence ids, 0 errors. With only 60 items the 95% Wilson lower bound is about 94%. Read it as a sanity check, not a benchmark: every forward was written to match a pack entry and gold is only FALSE or MISLEADING, so it says nothing about abstention or TRUE claims (see the stress test) and nothing about real WhatsApp traffic. It used the eval harness's own grounding, which does not include the newer relevance and polarity guards, and the `cost_usd` in the report is the CLI's list-price accounting, not a charge.

**Stress test (Claude Sonnet 5.5 via Claude Code, 36 forwards that are not pack myths):** 0/36 false alarms, before and after grounding. None of the 16 uncovered claims borrowed an entry (all UNVERIFIED). 10 true statements and 10 near-misses: 7 of the 20 were rated TRUE and 13 UNVERIFIED. Caveat: some of those TRUE ratings cite a loosely related entry (for example plain "drink water and rest" for dengue citing the papaya-leaf entry), and this harness uses the older grounding without the relevance check, so the live app abstains on more of them. Not re-measured with the relevance check. 36 forwards is small; it is evidence, not a guarantee.

### Abstention stress test (same stand-in model)

36 AI-written forwards that are not pack myths (10 true statements, 16 dubious claims the pack does not cover, 10 near-misses sharing keywords with pack entries). Result: 35 of 36 were not flagged; none of the 26 true or uncovered forwards borrowed an unrelated entry. The one false alarm was a near-miss: "complete the full TB course, do not stop midway" (correct advice) was rated FALSE against `tb-stop-early`, so the model flipped the entry's polarity. Three correct forwards were rated TRUE, citing the myth they counter. 7 of 10 true statements came back UNVERIFIED. Report: `eval/gemini/RESULTS_STRESS_GEMINI.md`. Small n, AI-written, not a Claude result, and one failure is one sample. A "direction matters" line was then added to the prompt (correct advice that an entry's myth contradicts should be rated TRUE). Re-running this test with it, the same TB forward was still rated FALSE (35 of 36 again), so the prompt line did not fix it on this model. Open problem: a stronger fix is probably a structured field ("agrees_with_myth") or a TRUE entry for the correct advice, then re-measure.

## How it works

- `POST /api/check` (`app/api/check/route.ts`) sends the forward (and optional screenshot) plus the whole evidence pack (`data/evidence.json`) to Claude with a zod structured-output schema.
- The server drops any cited evidence id that isn't in the pack and downgrades a TRUE/FALSE/MISLEADING claim with no valid evidence to UNVERIFIED (`lib/sanitize.ts`).
- One retry on a schema failure, then a friendly error.
- **Optional shared cache:** set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (free Upstash Redis, or Vercel's Upstash integration) and answers are shared across serverless instances for 6 hours (`lib/kv.ts`). Results only, keyed by a hash. Off by default; any failure falls back to the in-memory cache.
- **Relevance check:** a cited entry must also share real vocabulary with the claim (the offline matcher's own score bar, `isSupported` in the route). Otherwise the citation is dropped and the claim becomes UNVERIFIED. On the 69 citations in the saved Gemini eval outputs this dropped 2, both correct drops (for example a generic "drink water, rest, see a doctor" claim that had borrowed the papaya-leaf entry).
- **Polarity guard:** each claim carries a `stance` (repeats the myth / agrees with the facts / other). Correct advice that the model rated FALSE is flipped to TRUE, and a claim it says repeats the myth can never be TRUE. This is covered by unit tests; it has not been re-run against Claude, and the Gemini TB stress case was not re-measured after this change.
- No database, no auth, nothing stored.

## Checks

```bash
npm run typecheck && npm run lint
npm test                      # sanitize, offline matcher, Gemini adapter, WhatsApp, Telegram, share helpers
node eval/run_offline.ts      # offline matcher evaluation, no key needed
npm run build
```

Evidence URLs marked `"url_confidence": "check"` are listed in [docs/evidence_to_verify.md](docs/evidence_to_verify.md).

## Live demo, video and docs

- Live app: https://fwdmd-brown.vercel.app
- Demo video: https://youtu.be/bs4H5ZtRZgM
- One-pager: [docs/one_pager.pdf](docs/one_pager.pdf) · Evaluation guide: [eval/README.md](eval/README.md) · PUBHEALTH benchmark: [eval/RESULTS.md](eval/RESULTS.md)

## Timeline, credits and AI assistance

- **Built:** solo by Dhairya Mittal. The app code and evidence pack were created on November 14, 2026. The PUBHEALTH evaluation script was prepared in a separate session shortly before and was run on November 14. See the git history for exact dates.
- **AI in the product:** Claude (Anthropic API), or Google Gemini's free tier when configured, extracts claims, assigns verdicts against the evidence pack, and writes the reply. Screenshot reading uses Claude's vision.
- **AI coding assistance:** Claude Code was used to scaffold and write much of the code, the evaluation harness and the docs. I directed the design, specified the safety rules (evidence-only grounding, abstention, red flags), and tested and reviewed the outputs.
- **Third-party libraries:** Next.js, React, Tailwind CSS, shadcn/ui, zod, @anthropic-ai/sdk; Python: datasets, pandas, scikit-learn, matplotlib.
- **Data:** PUBHEALTH (Kotonya & Toni 2020, via Hugging Face `ImperialCollegeLondon/health_fact`) for evaluation only. Evidence-pack facts are paraphrased from public pages (WHO, the NHS, MoHFW, NCDC, PIB and published fact-checks), which are linked per entry.
- **Demo video narration** is an AI text-to-speech voice (Piper).
