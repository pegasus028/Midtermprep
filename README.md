# Midterm Prep (Mikii · Gateway to the World B2, Units 5 & 6)

Live: https://pegasus028.github.io/Midtermprep/

Two 21-question practice tests modelled on the school mock test (17 Dec 2026):
four sections ('Financial Advice' Grammar, Vocabulary Review, Conditionals,
Mixed Midterm Challenge) and its five question types, plus a strategy guide
with a decision tree for each type.

- `data.js` question bank (keys reviewed by Fable 5.2, 18 Dec 2026)
- `app.js` runner, scoring (localStorage), live AI marking
- Written answers are marked by AI through the Fine Tuning Apps Script backend
  (action `aiMark`, key held server-side). If it can't answer, a rule checker
  marks the answer and the badge says so.

## Idioms Workout (added 18 Dec 2026)

A third set, `idi` in `data.js`: 21 situation-based items on the Unit 5 money
idioms and Unit 6 health idioms (15 multiple choice, 1 choose-two, 4 rewrites,
1 three-sentence task; 25 points), plus an Idiom bank page (`MP_IDIOMS`).
Keys are spread A-D with a per-item `salt` (4/3/4/4) and the longest option is
the key in 4 of 15 items.

## Modal Verbs Workout (added 18 Dec 2026)

A fourth set, `mod` in `data.js`: 17 items / 20 points on Unit 5 modals
(obligation, prohibition, advice, past forms, speculation and deduction):
10 multiple choice, 1 choose-two, 5 rewrites, 1 three-sentence task.
Keys spread A-D (3/2/3/2) with per-item `salt`.
## Conditionals Workout (added 18 Dec 2026)

A further set, `con`, in its own file `data-cond.js` (loaded after `data.js`):
18 situation-based items on the Unit 6 grammar (zero to third conditionals;
unless / provided that / as long as / in case; wish / if only): 10 multiple
choice, 1 choose-two, 6 rewrites, 1 three-sentence task; 21 points. Its options
are already in their final order (keys A2 B2 C3 D3; the shuffle in `data.js`
does not run on this file) and the longest option is the key in 1 of 10 items.
