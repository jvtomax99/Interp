# HANDOFF: Classes step 5, works with no signal

Written 2026-12-02 by the chat that shipped Classes steps 3 and 4. Branch
`classes-step5` (from `main` at b1202.1454). Delete this file in the step 5
pull request.

## Where Classes stands

- Live: step 1 (format, LVAD class), step 2 (player), step 3 (words into
  the glossary, #305, b1202.1209), step 4 (self-check, #307, b1202.1454).
- Jose's rule for Classes: one pull request per step. Each step: plan
  shown to him before any code, then phone-size screenshots, a short
  "try this" list, a phone notification, Push / Not yet buttons. Don't
  start the next step until he pushes.
- Code: `features/classes.js` (library, player, Words screen
  `class-words`, self-check `class-check`), styles in `app.css` section
  "Classes", checks `tests/suites/classes.cjs`, `class-words.mjs`,
  `classes-format.mjs`. Note: `docs/features/classes.md`.

## Step 5 (docs/features/classes.md, "Build order" 5 and "Offline so far")

"A class you've opened stays on the phone; a 'Keep for offline' button
saves its pictures and narration too."

What is already there: `sw.js` keeps every slide and clip you've seen over
deploys (comment near line 176, the `classes/<id>/slides` and `audio`
carry-over), and `class.json` is network-first with the app's code so it
never points at a clip a newer deploy renamed. Missing: saving a whole
class without opening every slide, showing it is saved, and removing it.

Things to settle in the plan (ask Jose with buttons):
- Size: the LVAD class is several MB (classes-format.mjs caps a class at
  20 MB). Say the number on the button so nobody fills a phone by surprise.
- Where the button sits (library card and/or the player) and how "saved"
  shows; a way to remove it.
- Which cache holds it: the per-deploy `CACHE_VERSION` cache is wiped each
  deploy, then carried over; a separate named cache may be simpler. Check
  storage quota on iPhone Safari (installed PWA) before promising.
- `class.json` must also be available offline (network-first falls back
  to the cache).
- Before the plan: look at how 2 or 3 similar tools do offline lessons
  (the note already compares a few) and say where ours is better.

## Also pending

- Delete `migrateClassWords` (and its call at the end of `loadData()`)
  once `classWordsLvad` reads true in the live database. Jose has to
  check it in the Firebase console; it is locked to the team.
- Step 6: final User Guide pass and a "New lately" card for Classes.
- Narration swap to ElevenLabs after 2026-12-12.
- Cleanup check (docs/PLAN.md step 6): last audit 2026-11-11; count the
  phases finished since then in `docs/PLAN-done.md` and offer the audit
  if 3 or more.

## Running checks in a cloud session

Playwright needs the preinstalled Chromium: a preload that sets
`executablePath` to `/opt/pw-browsers/chromium` (or the
`chromium-*/chrome-linux64/chrome` under it), passed with
`NODE_OPTIONS=--require <preload>`. Never `playwright install`. Full suite
`cd tests && node run.cjs` takes well over 30 minutes here: run it in the
background with a long timeout, or on a test-runner helper.
