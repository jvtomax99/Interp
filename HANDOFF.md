# HANDOFF, 2026-12-01 (after Classes steps 1 and 2)

## Paste this into a new chat

Read HANDOFF.md on the branch classes-step3, then plan step 3 of Classes (docs/features/classes.md): the class's words into the glossary. Show me the plan before any code.

## The goal and the exact next step

Classes: Jose's slide decks as mini classes, six steps, one pull request
each, his "push" between steps. His rule (2026-12-01): after each step,
phone-size screenshots, a short try-this list, then push buttons; don't
start the next step until he pushes.

**Live:** step 1 (#303, the class files) and step 2 (#304, the library and
the player). The LVAD class: `classes/lvad/class.json`, 26 slides, 68
vocabulary words, 6 self-check questions, 26 Kokoro clips.

**Step 3, next: the words into the glossary.** A plan Jose OKs first (a
new kind of stored data: a migration). What the note says: the class's
words join the Cardiac domain once, a migration gated on its own flag in
`terminology-meta/migrations` (`AGENTS.md`, "Migrations"), marked as coming
from the class, so Term Review picks them up. Things to settle in the plan:
- **Duplicates:** Jose may already have imported `lvad-terms.csv` (27
  words; `csv: true` in class.json). The live database is locked to the
  team, so a cloud session can't read it: the migration itself should skip
  any word whose English (and Spanish) already exists in Cardiac, case and
  accents folded. Say which words would be added and which skipped.
- **Which words:** `glossary: false` marks 9 everyday ones (leafy greens,
  wall outlet...) that stay out of the glossary.
- **The class's word list on screen** with a speaker per word (Jose's
  request, deferred to this step): recorded clips (Kokoro, the same tool)
  or the phone's voice. Recommend one.
- Writes go through `queuedWrite()`; the migration runs inside
  `hubAuthReady.then(...)`.

## What is open

- This branch, `classes-step3`: the `AGENTS.md` feature list now names
  `classes` (Jose OK'd it 2026-12-01), step 2 in the done list, this note.
  No pull request yet.
- **ElevenLabs swap after 2026-12-12** (Jose's pick): re-record with Bella
  and Veronica (Latin American), about 13,100 characters;
  `tests/tools/class-narration.py` needs an ElevenLabs branch; what works is
  in `docs/FACTS.md`, "Classes". Then the two cache leftovers in
  `docs/PLAN.md` Later.
- Not tried on a real iPhone yet. Jose hasn't said how the Kokoro voices
  sound. The class is unchecked until the VAD coordinator reads it.
- Older questions: `docs/PLAN.md`, "Waiting on Jose".

## Running checks in a cloud session

`tests/` pins its own Playwright, whose browser isn't installed here. Run
suites with a preload that adds
`executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'`
to `chromium.launch` (`node -r <preload> suites/x.cjs`); never
`playwright install`.

## Files to look at first

`docs/features/classes.md`, `classes/lvad/class.json` (the `vocabulary`
array), `features/classes.js`, the Migrations rules in `AGENTS.md`.
