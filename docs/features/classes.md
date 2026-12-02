# Classes

Status: **steps 1 to 3 live (#303, #304, #305); step 4, the self-check,
in its pull request.** Jose moved it ahead of the
kept-on-the-phone saves on 2026-12-01 ("Start now, new chat"). Source
material for the LVAD class, `classes-lvad-source/` beside this note: the
deck's text and diagrams (`slides_build.py`), the narration
(`narration_scripts.py`), the 27-term spreadsheet (`lvad-terms.csv`), the
deck's look (`deck.css`) and the rendered slides (`slides/`,
`render_slides.py`). Medical content is general LVAD knowledge, not HUMC's
teaching material: where programs differ it says "many programs" or "the
team sets it".

## What it does

A **Classes** library in the Hub: Jose's slide decks, stored as **mini
classes** an interpreter can open, watch and hear, and come back to.
More classes will be added over time; the first is **LVAD teaching** (the
26-slide study deck made on 2026-12-01 for an LVAD teaching assignment on
the cardiac surgery step-down).

**The player (Jose's pick, 2026-12-01: "Slide + readable text").** One
slide at a time:
- **The slide exactly as designed** (a picture of it), full width.
  Turning the phone sideways fills the screen with the slide.
- **A Listen button**: that slide's narration, English then Spanish.
  Nothing plays by itself.
- **The slide's English and Spanish text underneath, at normal reading
  size**, because a wide slide on a phone held upright shrinks its own
  text to about 10px.
- Next and Back, swipe, and a progress bar.

Each class also carries its **vocabulary** (every technical word with its
Spanish: submerged, *sumergido*; watts, *vatios*), which joins the team
glossary so Term Review and the Daily Drill can use it, and its
**self-check** questions, answers revealed on a tap.

## Who it's for

The interpreter team (41 phones). Most read it between assignments, on a
phone, one-handed, sometimes on weak hospital Wi-Fi. Jose (owner) decides
which classes go in.

## What it does NOT do in this version

- **No editor in the app.** Jose asks Claude for a class; Claude writes it
  as files in the repo; it ships with the next update like the False
  Friends list. An owner editor is "Later".
- **No assignments, due dates, certificates or CE credit.** It is a study
  tool, not the hospital's training system.
- **No scores shown to anyone else**, no leaderboard, no claim of mastery.
  Where you are in a class and your self-check result stay on your phone.
- **No questions or renderings made up by AI in the app.** Only the
  class's own written, checked material is shown (the Daily Drill's rule).
- **No video.** Pictures, diagrams and narration only.
- **No patient information**, as everywhere in the Hub. A class is about a
  topic, never a patient.

## How similar tools do it, and where ours can be better

- **SC Training (formerly EdApp)**, a mobile microlearning app: short
  lessons, narration from an uploaded MP3 or text-to-speech, a quiz maker,
  spaced repetition, and lessons downloaded for offline use one at a time.
  *Copy:* short lessons, narration, offline. *Better:* no second app or
  login, it's free, and the words feed the team's own glossary.
- **Articulate Rise 360**, a course builder: lessons are stacks of blocks
  (text, image, audio, knowledge checks, flashcards) that adapt to any
  screen. *Copy:* a lesson as a stack of simple blocks, a quick check
  inside the class. *Better:* no authoring licence; bilingual side by side
  is built in rather than two separate courses.
- **Quizlet**, study sets: every term spoken aloud, Learn and Test modes,
  spaced repetition; offline study is a paid feature. *Copy:* a speaker on
  every word. *Better:* spaced practice already exists here (Term Review),
  and offline costs nothing.

Our edge over all three: the slides, the narration in both languages and
the practice live in the same place the team already looks up words, and
every class word becomes a glossary term the whole team shares.

## The plan (plain words)

One pull request per step, each with its checks and screenshots.

1. **The class format and the LVAD class.** A class is a folder in the
   repo, `classes/<id>/`: one text file (title, and per slide: the
   picture, the narration clip, the English and Spanish text), plus the
   slide pictures and the narration clips; the vocabulary and the
   self-check in the same file. A list file names every class, so adding
   a class is adding a folder and a line.
2. **The Classes library and the player.** A Classes entry (a Home quick
   tile and a row in More). The library shows each class as a card with
   its first slide, title and length. The player is described above.
3. **Vocabulary into the glossary.** A class's words are added once to the
   right domain (for LVAD, Cardiac; a migration with its own flag, as the
   rules require), marked as coming from the class, so Term Review picks
   them up. Check first for words already imported by spreadsheet.
4. **The self-check**, at the end of the class, answers on a tap, the
   result kept on that phone only.
5. **Works with no signal.** A class you've opened stays on the phone; a
   "Keep for offline" button saves its pictures and narration too.
6. **The User Guide**: a "Classes" answer and a "New lately" card.

## The class format (step 1)

Everything about a class is in its folder, `classes/<id>/`, and the app
reads only files: no database, no new rules.

```
classes/
  list.json              ["lvad"]: one line per class, in library order
  lvad/
    class.json           everything to read: slides, vocabulary, self-check
    slides/01-cover.webp the slide pictures, 1920 x 1080, in order
    audio/cover.d7a1d119.mp3      one narration clip per slide
```

`class.json`, the fields:

- `format` (1), `id` (the folder name), `title` and `summary` (`en`, `es`),
  `domain` (the glossary domain its words join: "Cardiac"), `made` (date).
- `checked`: `null` until someone who knows the topic has read it, then
  `{"by": "VAD coordinator", "date": "2027-01-10"}`. `null` shows the class
  as **unchecked**. `checkNote` says what still needs checking.
- `slideShape` ([16, 9]) and `voices` (the engine and voices the clips were
  read with, written by the recording tool).
- `slides`, in order. Each: `id`, `picture`, `audio`, `seconds`, `tone`
  ("light" or "dark", for the player around it), `eyebrow`, `title`
  (`en`, `es`), `text` (what is read under the picture: a list of
  `{en, es}` paragraphs, or `{head: {en, es}, en, es}` for a card with a
  heading), `words` (optional `[english, spanish]` pairs shown on the
  slide), `note` (optional, `{en, es}`: a footnote such as "Example
  values"), `say` (the narration script, `en`, `es`) and
  `spanishFirst` (the clip reads Spanish first: "Questions that come up").
- `vocabulary`: every technical word on the slides, `{en, es}`, plus `def`
  and `note` where there is one; `csv: true` marks the 27 that are also in
  `lvad-terms.csv` (the spreadsheet import), so step 3 can skip any already
  in the glossary; `glossary: false` marks an everyday word kept for study
  (leafy greens, wall outlet) that step 3 does not add to the glossary.
- `selfCheck`: `{q: {en, es}, a: {en, es}}`.

**The clips.** `tests/tools/class-narration.py <id>` reads each slide's
`say`, records English, a short pause, then Spanish, and writes the clip
and its length back into `class.json`. A clip is named for its slide
(`audio/quiz.d0e09efc.mp3`), never its position, so moving a slide
re-records nothing; the name carries a hash of its words and voices, so changed words or a new voice give a new file and no
phone keeps an old clip; words edited without re-recording fail the check
(`tests/suites/classes-format.mjs`). The LVAD clips are Kokoro (`af_heart`,
`ef_dora` as Latin American), 2026-12-01. **ElevenLabs later:** Jose's
pick (2026-12-01) was Kokoro now and a swap to ElevenLabs (Bella for
English, a Latin American voice such as Veronica for Spanish) once his
credits refill on 2026-12-12: about 13,100 characters, and the starter
plan had 4,698 left. The tool needs an ElevenLabs branch for that; the key
reaches the speech endpoint from a cloud session (its reply carries the
audio, so nothing has to be downloaded from a link).

**The pictures.** The LVAD ones were rendered by the deck chat
(`classes-lvad-source/render_slides.py`: the deck's own fonts, its icons
and connector lines redrawn, the quiz answers hidden) as 1920 x 1080 PNG,
then saved as WebP at quality 82 and full size (1.7 MB for all 26; 1280
wide would save only 0.6 MB and goes soft when the phone is turned
sideways). For a new class, the deck's own export (Share, Export, slides
as pictures) is the first choice.

**The check** (`classes-format.mjs`, no browser) holds every listed class
to this: each slide's picture and clip on disk, both languages everywhere,
vocabulary and self-check whole, nothing unused left in the folder, each
picture under 450 KB and the class under 20 MB, nothing that looks like
patient information.

## The library and the player (step 2)

`features/classes.js`, two screens on the history stack: `classes` (the
library) and `class` (the player). Ways in: a study card on Home (first in
the rail), a row in More under Study, the tool tile. The icon is
`DOMAIN_ICONS.layers` until Jose wants a drawn pin.

- **Library:** a card per class in `list.json`: its first slide, the
  English and Spanish title, "26 slides · 14 min", an amber **Unchecked**
  chip while `checked` is null, and **Continue: slide N** once you've been
  in it.
- **Player:** the slide picture (16:9), a progress bar, Back, **Listen**
  (with the clip's length), the count, Next; then the slide's text from
  `class.json` at 16px, each English line with its Spanish under it
  (`lang="es"`), its words as pairs and its note. The first slide of an
  unchecked class carries an amber notice. Swipe on the picture and the
  arrow keys move too; the next slide's picture loads in the background.
- **Listen** plays the slide's clip through Web Audio as Dichos does,
  woken inside the tap. It turns into **Stop**; moving to another slide or
  leaving the screen stops it. Nothing plays untapped. A clip that hasn't
  arrived in 12 seconds says "Couldn't load the narration" (no phone-voice
  stand-in: a minute of robot voice is worse than nothing).
- **Sideways on a phone** (landscape, height 540px or less) the slide fills
  the screen over the bars and the controls stand in a glass column in the
  margin beside it. Reading the text is for upright.
- **Where you are** stays on the phone (`ih_classPlace`, `{lvad: 8}`).
- **Offline so far:** `sw.js` keeps every slide and clip you've seen over
  deploys, and `class.json` is network-first with the app's code so it
  never points at a clip a newer deploy renamed. A whole class offline
  without opening every slide is step 5.
- **Checks:** `tests/suites/classes.cjs` (phone, dark, sideways, desktop).

**Adding a class later.** Jose asks Claude for a deck on a topic (as with
LVAD). Claude builds the deck, then makes the class folder from it: the
slide pictures (best from the deck's own export, "slides as pictures", which
draws its icons and connector lines exactly), the narration, the text and
the vocabulary. One pull request, Jose's "push", and it's in the library.

## Assumptions (check these)

- Classes ship inside the repo, not in the database. Simpler, no new
  database rules, works offline, costs nothing. The repo is public, so a
  class must hold nothing private: general medical teaching only. Fine
  for LVAD; say so if a future class should be team-only.
- The narration uses the same free voice engine as the LVAD deck. Jose
  checks the voices before a class goes to the team.
- A class is checked by someone who knows the topic (for LVAD, the VAD
  coordinator) before it goes out, and marked unchecked until then, like
  the False Friends.
- The words join the existing Cardiac domain, not a new "Classes" domain.

## Done when

An interpreter opens Classes, picks LVAD teaching, watches and hears each
slide with its English and Spanish text readable on a phone, takes the self-check, finds the
class words in the glossary and Term Review, and can reopen the class with
no signal.

## The words (step 3)

Jose's picks, 2026-12-01: skip a word the glossary already has in any
domain; the phone's own voice for the word list; the unchecked words go in
now, marked unchecked.

- **Into the glossary, once.** `migrateClassWords` (`features/classes.js`),
  awaited at the end of `loadData()` after the first paint. It reads its
  flag (`classWordsLvad` in `terminology-meta/migrations`); if unset, it
  reads `class.json` and the whole glossary fresh from the database, and
  adds the class's words to the domain whose **id** is `domainId`
  (`cardiac`; its name in the app is "Heart Failure & Cardiac", which is
  also why `lvad-terms.csv`'s "Cardiac" rows would not import by name).
- **Which words.** Every vocabulary word except `glossary: false` (9
  everyday ones): 59. Any of them already in the glossary is skipped and
  left as it is; what was skipped is kept beside the flag
  (`classWordsLvadSkipped`). Same word, anywhere in the glossary: the same
  English with capitals and accents ignored; the spelled-out form when the
  brackets are its initials ("Magnetic resonance imaging (MRI)" is
  "Magnetic resonance imaging"); initials of 3 letters or more ("MRI");
  either side of a slash ("Stroke / CVA" is "Stroke"). Only inside the
  class's own domain: the part outside other brackets ("Pump" in Cardiac
  is "Pump (LVAD)"; an insulin pump elsewhere is not) and 2-letter
  initials. An entry's own initials never count elsewhere, so "Protease
  inhibitor (PI)" never stops "Pulsatility index (PI)". Not matched, so
  added as a second card: plurals ("Drain"/"Drains") and synonyms
  ("Blood thinner").
- **Each word added** carries the class's English, Spanish (first letter
  capital), definition and note, source "Class: LVAD teaching (2026-12-01).
  Not yet checked by a clinician.", `fromClass: "lvad"`, edited by
  "Classes", and a fixed id (`class-lvad-pump-flow`), so two phones running
  it at once write the same documents, never doubles.
- **All or nothing.** The words and the flag go in one batch, online only,
  never through the outbox: a failure leaves nothing and tries again next
  launch. It never throws into `loadData()`.
- **Then delete it.** Once the flag reads true in the live database, remove
  `migrateClassWords` and its call (AGENTS.md, Migrations). A later class
  gets its own one-time update in its own step; a general one is "Later".
- **The Words screen** (`class-words`, on the history stack): "Words in
  this class" under the player's controls, and Words on the last slide.
  All 68 words (the everyday ones too: they are study words), English and
  Spanish at 16px, the definition where there is one, an EN and an ES
  speaker (44px, `speakText`, the phone's voice, as glossary cards), and
  **Glossary card** (`revealTerm`) for a word the glossary has. Back
  returns to the same slide.
- **Checks:** `tests/suites/class-words.mjs` (the update against a fake
  database) and the Words part of `tests/suites/classes.cjs`.

## The self-check (step 4)

`class-check`, a screen on the history stack. Ways in: **Check yourself**
under Words in this class, and on the last slide beside Words.

- The class's own written questions (`selfCheck`), one at a time, English
  then Spanish, never made up in the app. The answer is hidden until
  **Show answer**; then **I knew it** or **Not yet** (you judge yourself:
  nothing is typed, nothing is graded).
- At the end: how many you knew ("4 of 6"), the ones to look at again with
  their answers, **Go again** and **Done**. "Kept on this phone only."
- The result stays on that phone (`ih_classCheck`,
  `{ lvad: { knew, of, on } }`): not in Firestore, not in account sync,
  never shown to anyone else, never called mastery. The library card shows
  "Self-check: 4 of 6".
- Focus follows the keyboard only (a tap would leave a focus ring).
- **Checks:** the self-check part of `tests/suites/classes.cjs`.
