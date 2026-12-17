# The Hub, explained by Fabiola (draft 2, not approved)

Asked for by Jose on 2026-12-17: a guide video of Fabiola, the administrator,
explaining the app, with her on camera made by Kling 4.5 on Higgsfield.
Jose said she agreed to an AI-made video of her. The voice is a stand-in
(his choice, 2026-12-17), not hers. The same day he asked that it cover
**every feature**, the 3D Body and the CoreCHI campus included, so this
draft grew from six features to all of them.

**Status: draft.** The words are not final until Jose approves them.

## What it is, and is not

- About two and a half minutes, tall (1080 x 1920) first for phones.
- Fabiola is on camera for the opening, one short line at the start of
  each chapter, and the close: seven clips, about a minute in all.
- **Every app screen is the app itself**, filmed with the checks'
  Playwright the way `my-day/film.cjs` does. Nothing about the app is
  drawn by the video model.
- No patient information anywhere. No hospital sign or logo in her scenes:
  the first try with the sign in view was blocked by Higgsfield's filter,
  and `hub-blend/BRIEF.md` already says a photo with the HMH sign or mark
  needs HMH marketing's OK before it is posted publicly.
- Not in this version: her own voice, a Spanish cut, a place inside the
  app that plays it.

## Her look (settled 2026-12-17, after six drafts)

Hair down, long and wavy. The long blue and green floral dress. Red
lipstick, and violet-blue winged eyeliner and mascara. The place is the
app's own Home photo (`hero.jpg`: the cherry tree, the lamp post, the
glass building), cropped so the sign is out. She walks in and talks with
her hands; the camera never comes closer than chest-up.

The finished intro is `out/fabiola/intro-final.mp4` (1072 x 1888, 10.8 s,
Higgsfield job `04f42415-01d8-4973-b61c-7b60268de80d`; its draft was
`166a1c18-687c-4680-be1c-6882ef63004a`). `out/` is not in the repo.

## The words (each claim is a "Done when" line in `SPEC.md`)

F = Fabiola on camera. App = the app filmed, her voice over it.

| # | Who | Line |
|---|---|---|
| 0 | F | Hi, I'm Fabiola! Welcome to the Interpreter Hub. Let me show you how it helps you every day. |
| 1 | F | Let's start with finding the right word. |
| 1a | App: Glossary | Our glossary is sorted by specialty. Search without accents, tap to hear a term out loud, and when you add or fix one, every teammate's phone gets it. |
| 1b | App: Look up a term, Translate | Not in the glossary yet? Look up a term searches trusted sources, and Translate gives you a quick rendering of a short text, and tells you when not to rely on it. |
| 2 | F | Not sure about something? Ask Dr. Smiley. |
| 2a | App: Ask the Hub | He answers from our own terms and approved team notes, shows where the answer came from, and you can correct him. |
| 3 | F | Before an appointment with a doctor you don't know, open Doctor Prep. |
| 3a | App: Doctor Directory, a doctor's page | Find the doctor by region and place. You get their likely terms, and the tips your teammates left. |
| 4 | F | Sometimes you need to see it. |
| 4a | App: 3D Body | In the 3D Body, tap a body part and read its name in English and Spanish. |
| 4b | App: Documents, Classes | Documents holds blank hospital forms, like the Spanish advance directive. And Classes are mini lessons you watch and hear slide by slide, in both languages. |
| 5 | F | Between assignments, keep your skills sharp. |
| 5a | App: Daily Drill, Term Review, knowledge brain | The Daily Drill is three short rounds a day. Term Review brings back the terms you need to repeat, and your knowledge brain grows as you learn. |
| 5b | App: False Friends, Sound-Alikes, Dichos, Memory trainer | Practice false friends, sound-alikes by ear, dichos and what doctors say, and train your memory for consecutive interpreting. |
| 5c | App: CoreCHI Practice, the campus | Studying for the CoreCHI exam? Take practice quizzes, see what to study next, and watch your own hospital campus grow as you practice. |
| 6 | F | And the Hub keeps our team together. |
| 6a | App: Team Chat, Notifications, Training and Events | Team Chat has a channel for each region, with mentions and announcements that reach your phone even when it is locked. Training and Events shows new continuing education as it is posted. |
| 6b | App: My Day | And My Day keeps your own cases on your phone, with an alert before each one. They are your reminders, not the official schedule. |
| 7 | F | One rule: no patient information, ever. Any question, open the User Guide or ask Dr. Smiley. See you in the Hub! |

About 330 words, roughly two and a half minutes.

Left out on purpose, because nobody opens them as a feature: Check link,
team access and sign-in, deleted items, kept-on-the-phone saves, the
opening badge. Say so if one of them should be in.

## One voice for the whole video (not solved yet)

Kling writes a new voice for each clip, so her seven clips will not sound
like one person, and the app scenes need the same voice with no picture of
her. The plan, not yet tried: pick one stand-in voice, read all the app
lines in it, and change the voice of her seven clips to it (Higgsfield's
`voice_change`). Until that is tested, "one voice" is unproven.

## Cost, as quoted on 2026-12-17

Kling 4.5 Preview on Higgsfield: 10 credits for a 480p draft of 10 seconds,
27.5 to finish that draft at 1080p. Spent so far: 87.5 (six drafts, one
blocked and refunded, and the finished intro). 152.5 left. Her six
remaining clips are shorter, about 5 seconds each; quote them before
making them.
