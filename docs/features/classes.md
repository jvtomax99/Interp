# Classes

Status: **plan OK'd (#302), step 1 next.** Jose moved it ahead of the
kept-on-the-phone saves on 2026-12-01 ("Start now, new chat"). Source
material for the LVAD class: `classes-lvad-source/` beside this note.

## What it does

A **Classes** area in the Hub. A class is a short, bilingual study unit
on one clinical topic, so an interpreter learns what the thing *is* as well
as how to say it. The first class is **LVAD teaching** (the 26-slide study
deck Jose had made on 2026-12-01 for an LVAD teaching assignment on the
cardiac surgery step-down).

A class has:
- **Lessons**, read one at a time on a phone held upright: a title in
  English and Spanish, the explanation in English and Spanish, and a
  picture or diagram where it helps.
- **Narration** on each lesson, English then Spanish, from a Listen
  button. Nothing plays by itself.
- **Vocabulary** (every technical word with its Spanish: submerged,
  *sumergido*; watts, *vatios*), each with a speaker button. These words
  join the team glossary, so Term Review and the Daily Drill can use them.
- **A self-check** at the end: a few questions with answers revealed on a
  tap, written and checked like the CoreCHI seed questions.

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

Our edge over all three: the explanation, the Spanish and the practice live
in the same place the team already looks up words, and every class word
becomes a glossary term the whole team shares.

## The plan (plain words)

One pull request per step, each with its checks and screenshots.

1. **The class format and the LVAD class.** A class is a folder in the
   repo (`classes/lvad/`): one text file with every lesson in English and
   Spanish, the vocabulary and the self-check, plus the pictures and the
   narration clips. The 26-slide deck becomes lessons laid out for an
   upright phone, not shrunk slides.
2. **The Classes screen and the lesson viewer.** A Classes entry (a Home
   quick tile and a row in More). The list shows each class with its
   length. Inside: one lesson per screen, swipe or Next/Back, a progress
   bar, the Listen button, the vocabulary with speakers.
3. **Vocabulary into the glossary.** The class words are added once to the
   Cardiac domain (a migration with its own flag, as the rules require),
   marked as coming from the class, so Term Review picks them up.
4. **The self-check**, at the end of the class, answers on a tap, the
   result kept on that phone only.
5. **Works with no signal.** A class you've opened stays on the phone;
   a "Keep for offline" button saves its narration too.
6. **The User Guide**: a "Classes" answer and a "New lately" card.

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

An interpreter opens Classes, picks LVAD teaching, reads and hears the
lessons in English and Spanish on a phone, takes the self-check, finds the
class words in the glossary and Term Review, and can reopen the class with
no signal.
