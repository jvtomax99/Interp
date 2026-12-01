# HANDOFF, 2026-12-01 (after the LVAD deck and Classes plan chat)

## Paste this into a new chat

Read HANDOFF.md on the branch classes-step1, then build step 1 of Classes (docs/features/classes.md): the class format and the LVAD class, on that branch.

## The goal and the exact next step

Jose wants **Classes** in the Hub now, ahead of kept-on-the-phone saves
step 3 (2026-12-01: "Start now, new chat"). The plan is OK'd and merged
(#302, `docs/features/classes.md`); read it first.

**What Jose wants (2026-12-01, his words):** "a section where these
slides can be stored ... like mini classes that an Interp can refer to and
watch and hear the slides. I plan on making more in the future." His pick
for the player: **the slide exactly as designed, a Listen button, and the
slide's English and Spanish text underneath at normal size** (a wide slide
on an upright phone shrinks its text to about 10px). Sideways fills the
screen with the slide.

**Step 1: the class format and the LVAD class.** Write the format into
`docs/features/classes.md` (it already sketches it: `classes/<id>/`, one
text file per class, slide pictures, narration clips, a list file of
classes) and build `classes/lvad/`. **The 26 slide pictures are ready**
in `docs/features/classes-lvad-source/slides/` (1920x1080 PNG, numbered in
deck order, rendered 2026-12-01 with the deck's real fonts, icons and
connector lines by `render_slides.py`; the quiz slide's answers are
hidden, as on the deck). Use those; only ask Jose for the deck's own
export if one looks wrong. Shrink them for phones (WebP, about 1280 wide)
before they go in `classes/lvad/`. Then steps 2 to 6, one pull
request each.

## The source material (in `docs/features/classes-lvad-source/`)

The LVAD study deck was built as a Claude Slides artifact
("LVAD Teaching: What to Expect as the Interpreter",
https://claude.ai/artifact/2RZAjtNW6fRuYGaN84pNpk, 26 slides). Its text
lives here so no one has to copy it off the deck:
- `slides_build.py`: every slide's English and Spanish text, the heart,
  rotor and system diagrams (inline SVG), the readout tiles, the
  urine-colour swatches, the 24-term glossary and the 6-question
  self-check. Its `S[...]` strings are the content; ignore the deck
  plumbing.
- `narration_scripts.py`: the narration, English then Spanish, per slide.
- `narration_gen.py`: how the clips were made. Voice engine: Kokoro
  (`pip install kokoro-onnx soundfile`, model and voices from the
  kokoro-onnx GitHub release `model-files-v1.0`, about 350 MB), English
  voice `af_heart`, Spanish voice `ef_dora` with `lang="es-419"`. It is an
  install outside the project: ask Jose first (`AGENTS.md`, Installs; he
  said "Install" for it on 2026-12-01 in the deck chat). The clips were
  never heard by Claude: Jose checks the voices.
- `lvad-terms.csv`: the 27 LVAD terms made for the glossary's spreadsheet
  import (domain column "Cardiac"; the live domain was renamed from
  "Heart Failure & Cardiac"). Jose may already have imported them: check
  the Cardiac domain before step 3 adds words, or they'll be doubled.
- `deck.css`: the deck's look, for reference only. The Hub's own tokens
  (`DESIGN.md`) win.

ElevenLabs cannot be used for narration from a cloud session: its audio
links are blocked by the network rules (one test clip cost 255 credits
and could not be downloaded).

## Content checks still open

- The medical content is general LVAD knowledge, not HUMC's teaching
  material. Mark the class unchecked until the VAD coordinator (or another
  clinician) has read it. Places where programs differ are worded "many
  programs" or "the team sets it": aspirin, dressing-change frequency,
  registering with the electric company, example readout values.
- No patient information anywhere: the class came from an assignment, but
  nothing about that patient is in it, and nothing may be.

## What is merged, what is open

- Merged: #302, the Classes plan (docs only, no deploy).
- Open: this branch, `classes-step1`, with this note, the source
  material and the plan's new order.
- Paused: kept-on-the-phone saves step 3 (providers, events, chat
  delete) and step 4; `docs/PLAN.md` item 5 now, unchanged otherwise.

## Open questions for Jose (from before, still open)

- **Ask the team before saves step 3:** a chat message deleted with no
  signal is hidden on that phone but teammates still see it until the
  phone reconnects. Acceptable with a plain message?
- **Make the repository private?** "Not yet" (2026-11-25). Relevant now:
  classes ship as files in a public repo, so a class may only hold
  general teaching.
- **Read the reworded False Friends and Code of Ethics lines?** "Not yet"
  (2026-11-25).
