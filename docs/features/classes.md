# Classes

Status: **plan OK'd (#302), step 1 next.** Jose moved it ahead of the
kept-on-the-phone saves on 2026-12-01 ("Start now, new chat"). Source
material for the LVAD class: `classes-lvad-source/` beside this note.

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
   repo, `classes/<id>/`: one text file (title, length, and per slide: the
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
