# HANDOFF, 2026-12-01 (after Classes step 1)

## Paste this into a new chat

Read HANDOFF.md on the branch classes-step2, then plan step 2 of Classes (docs/features/classes.md): the library and the player. Show me the plan before any code.

## The goal and the exact next step

Classes: Jose's slide decks as mini classes, six steps, one pull request
each, his "push" between steps (his rule, 2026-12-01: after each step,
phone-size screenshots, a short try-this list, then push buttons; don't
start the next step until he pushes).

**Step 1 is live** (#303, b1201.1805): `classes/list.json` and
`classes/lvad/` (26 slides, text in both languages, 68 words, self-check,
26 Kokoro clips). The format is in `docs/features/classes.md`, "The class
format"; the check is `tests/suites/classes-format.mjs`.

**Step 2, next: the library and the player.** A new screen, so a plan he
OKs first (plan mode): a Classes entry (a Home quick tile and a row in
More), the library (a card per class: first slide, title, length, an
"Unchecked" mark while `checked` is null), and the player as he picked it:
one slide at a time, the picture full width (sideways fills the screen),
a Listen button (that slide's clip; nothing autoplays), the slide's
English and Spanish text under it at normal reading size, Next and Back,
swipe, a progress bar. Probably a new `features/classes.js` (the three
lists in `docs/split-index.md`), styles in `app.css` under "Classes".
Read `DESIGN.md` and `docs/design-rules.md` first. The Dichos player
(`features/dichos.js`, Web Audio, clips kept over deploys by `sw.js`) is
the pattern for playing clips.

## What is merged, what is open

- Merged and live: #302 (plan), #303 (step 1).
- Open: this branch, `classes-step2`, with this note and the done-list
  entry for step 1. No pull request yet.
- Paused: kept-on-the-phone saves, `docs/PLAN.md` item 5.

## Open questions and pending

- **ElevenLabs swap after 2026-12-12**: Jose's pick was Kokoro now, then
  re-record with ElevenLabs (Bella, and Veronica for Latin American
  Spanish) once his credits refill: about 13,100 characters. The tool
  needs an ElevenLabs branch; `docs/FACTS.md`, "Classes", has what works.
- Jose hasn't said how the Kokoro sample clips sound.
- The class is unchecked until the VAD coordinator reads it.
- The older questions are in `docs/PLAN.md`, "Waiting on Jose".

## Files to look at first

`docs/features/classes.md`, `classes/lvad/class.json` (skim one slide),
`features/dichos.js` (clip playback), `docs/split-index.md` (new file lists).
