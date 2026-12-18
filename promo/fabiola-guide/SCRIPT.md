# The Hub, explained by Fabiola (draft 6, not approved)

Asked for by Jose on 2026-12-17: a guide video of Fabiola, the administrator,
explaining the app, with her on camera made by Kling 4.5 on Higgsfield.
Jose said she agreed to an AI-made video of her. The voice was a stand-in
at first (his choice, 2026-12-17); later that day he cloned her own voice
in ElevenLabs and said she agreed to it being used, so it is hers now. The same day he asked that it cover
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
- Not in this version: a Spanish cut, a wide cut.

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
| 0 | F | Hi, I'm Valentina! Welcome to the Interpreter Hub. Let me show you how it helps you every day. |
| 1 | F | Let's start with finding the right word. |
| 1a | App: Glossary | Our glossary is sorted by specialty. Search without accents, tap to hear a term out loud, and when you add or fix one, every teammate's phone gets it. |
| 1b | App: Look up a term, Translate | Not in the glossary yet? Look up a term searches trusted sources, and Translate gives you a quick rendering of a short text, and tells you when not to rely on it. |
| 2 | F | Not sure about something? Ask Dr. Smiley. |
| 2a | App: Ask the Hub | He answers from our own terms and approved team notes, shows where the answer came from, and you can correct him. |
| 3 | F | Before a new doctor's appointment, open Doctor Prep. |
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

## One voice for the whole video (settled 2026-12-17)

Kling writes a new voice for each clip: the six drafts and the intro
measured from 186 to 302 Hz in middle pitch. So `voice.py` changes the
speech of every clip to one stand-in voice with ElevenLabs (her timing is
kept, so her lips still match) and reads the app's lines in the same
voice. Jose first picked a stand-in from two samples ("Kate 1", Latin
American accent; those takes are kept in `out/fabiola/voice-kate/`). The
voice is now **"Fabiola", her own, cloned by Jose** (asked on a button
whether she agreed to her voice speaking here: "Yes, she agreed to the
voice"). The clone sometimes opens a line with "Eh," or misreads a word,
so `voice.py` keeps a take only when the words heard match the line, and
"dichos" has to be written "deetchos" for it to say it the Spanish way.
Each result is transcribed, so `public/fabiola/voice.json` records the
words actually said. Nobody has checked the voice by ear but Jose.

Line 3's first take lost its first syllable ("For an appointment"); it was
retaken with shorter words on 2026-12-18 (see Cost).

## How it is made

```
node fabiola-guide/film.cjs        # the app's screens, into public/fabiola/
python3 fabiola-guide/voice.py     # one voice, into out/fabiola/voice/ and public/fabiola/
sh fabiola-guide/hero.sh           # the four hero clips and Dr. Smiley's corner loop, into public/fabiola/media/
npx remotion render src/fabiola-index.ts FabiolaGuide out/fabiola/guide.mp4
```

`src/FabiolaGuide.tsx` is the video; its timeline is worked out from the
voice, so a line is as long as it takes to say. `src/fabiola-index.ts`
renders it alone, without the other videos' made files. Her clips
(`out/fabiola/*.mp4`) are bought and stay out of the repo.

What the app's screens show is the checks' sample glossary and their
stand-in server answers (the Translate result, Doctor Prep's terms). The
doctor is invented ("Dr. Elena Marín"), the My Day cases are invented, and
the Documents pages are a drawn blank form. The 3D Body, the campus and
every other screen are the app's own.

## The look (third video draft, 2026-12-17)

Jose on the first two video drafts: her parts are good, the rest was
dull. So the app's parts now take after the app's promo
(`media/hub-promo.mp4`): a dark stage, a white line over a cyan-boxed
line, each screen swinging in as a phone and its piece pulled out of the
glass as a glowing card, the promo's music and effects. Four moments are
**hero shots made by Kling 4.5**, each grown from one of the app's own
pictures as its first frame: Dr. Smiley waving (he also lives in a
porthole in the corner), the 3D body coming apart down to the heart, the
brain lighting up, the campus turning to night. They show the idea of the
feature, not its exact screen: the real body comes apart differently, and
Kling's Dr. Smiley moves in ways the app's drawn frames do not.

## The movie cut (fourth video draft, 2026-12-17)

Jose on the third: the best yet, now "more like a movie", more Dr.
Smiley, as exciting as the Hub's tour film (`docs/features/hub-tour.md`),
her parts kept. What makes the tour exciting is a story with stakes, so:

- **A cold open before her hello** (7.6 s, no voice): an ambulance to the
  emergency entrance, the mother's line from the tour ("Mi hijo está
  intoxicado."), "Poisoned. Not Drunk.", "One word changes everything."
  It is the tour's own made-up line: no patient, no name.
- **Dr. Smiley is her co-star.** A Kling scene of him opens most chapters
  (detective's magnifying glass, a bright idea, the heart, a graduation
  cap, a phone full of messages) and he takes a bow in the credits.
- **Credits** over the campus at night with fireworks: featuring Dr. Smiley
  as himself, made for our team. No card for Fabiola: Jose, 2026-12-17, took
  it out (she is the administrator in the app only, not at the hospital).
- Three flythroughs are cut from the tour film itself (it holds bought
  footage, so the cuts stay out of the repo with the rest).

The numbers on screen are ones the code holds (101 False Friends, 45
Sound-Alikes, 145 CoreCHI questions). The glossary's size is not claimed:
the screens show the checks' sample glossary, not the team's.

## The sound (2026-12-17, after "the music is bland" and "her voice needs fine tuning")

- **The score is written for this video**: ElevenLabs' music model
  (`music_v2_5`), one take, a plan of ten parts on the video's own
  timeline at 112 beats a minute in D (tense cold open, a rise, a warm
  theme on her hello, a groove, a playful part for Dr. Smiley, a swell for
  the 3D Body, a driving peak, a warm part for the team, piano alone under
  "One rule", a finale). Their id for it: `4G9j24IUQlBuhXb3ZCu3`. It is
  in `out/fabiola/music/` with the request that made it (`req.json`), and
  not in the repo. Their terms, as read for the tour film
  (`between-assignments/SCRIPT.md`): an individual's use on the Starter
  plan; a use by the hospital itself would need a bigger plan.
- **Cut to the picture** by `hero.sh`: it starts 0.74 s in so its burst is
  on her hello, and one bar of the finale plays twice so the last chord
  rings under the name. It dips under her whenever she speaks.
- **Her voice**: Kling's draft sound is cleaned to the bare voice before it
  is changed to hers, and every line gets one finish (`master` in
  `voice.py`). The takes before this are in `out/fabiola/voice-clone-v1/`.
- None of it was made by ear: a cloud session cannot hear. What was
  measured is in the chat of that day; how it sounds is Jose's to judge.

Not done yet: the wide cut.

## In the app (2026-12-18)

Jose: "replace the user guide video on the hello banner with this new
video". It is the Hub's video now, behind Home's Watch card and the guide
answer `promo` (`docs/features/user-guide.md`). It is not in the repo: three
files go into the Hub's Firebase storage, folder `tour`, by hand in the
console. They are made from `out/fabiola/guide-full-quality.mp4` into
`out/fabiola/upload/`:

```
ffmpeg -i guide-full-quality.mp4 -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -crf 25 -maxrate 1400k -bufsize 2800k -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart upload/hub-guide.mp4
ffmpeg -ss 11.3 -i guide-full-quality.mp4 -frames:v 1 -vf scale=720:1280 -q:v 4 upload/hub-guide-poster.jpg
ffmpeg -ss 11.3 -i guide-full-quality.mp4 -frames:v 1 -vf crop=540:660:270:290,scale=216:264 -q:v 4 upload/hub-guide-thumb.jpg
```

Still Jose's to settle before anyone outside the team sees it: the
ElevenLabs music plan (Starter covers his own use) and the HMH rule on the
sign (it is cropped out of her scenes).

## Cost, as quoted on 2026-12-17

Kling 4.5 Preview on Higgsfield: 10 credits for a 480p draft of 10 seconds,
27.5 to finish that draft at 1080p. A 5 second draft is 5 credits. Spent so far: 127.5 (the
intro's six drafts, one blocked and refunded, the finished intro, and the
six chapter drafts, quoted 35 and charged 40), then 20 for the four hero drafts and 40 for
the movie cut's eight. About 52.5 left. Full quality for everything in the cut (her seven
clips and fourteen five-second shots) is roughly 300, so it needs a top-up of about 250,
or a choice of which shots get it.

**Full quality, done 2026-12-18** (Jose: "Finish it in full quality", then a
top-up to 307.5). Quoted: 15 to finish one of her 5 second clips, 12.5 for a
hero shot. All of her seven lines and all twelve hero shots are now 1072 by
1888 (`out/fabiola/lineN-final.mp4`, `out/fabiola/hero/<name>-final.mp4`;
`voice.py` uses a final in place of its draft, `sh fabiola-guide/hero.sh
final` does the same for the shots). 45 credits the first day, 227.5 the
second; 80 left. A finished clip's speech is not timed exactly like its
draft's (line 1 starts 0.18 s later), so each one's voice was made again
from its own sound. The three cuts from the tour film stay as they were,
and the video itself is rendered at its full 1080 by 1920.

Line 3 was retaken first (5 credits), with the shorter words planned for
it: "Before a new doctor's appointment, open Doctor Prep." The old take
said "For an appointment". The new one was heard back word for word.

## The guide is Valentina, not Fabiola (2026-12-18)

The first cut went live with Fabiola on screen and her cloned voice, with
her agreement. The same day she asked for her face to come out ("people
will get jealous to have her face"), and Jose chose: an invented woman
(face A of four, none a real person), a new voice, the name Valentina, and
the first cut taken down at once. "F" in the table above now means
Valentina on camera; everything else in the film is unchanged.

- **Her face**: Seedream 5.5 on Higgsfield, from the film's own starting
  picture ("replace the woman with a different, fictional woman"), then two
  close-ups and one sharp waist-up still of her (`out/fabiola/valentina/
  start-still.png`). No eye make-up reference: the violet-blue liner was
  Fabiola's own.
- **Her clips**: the hello and line 1 from reference pictures, as before.
  Line 2 made that way drifted (lighter dress and hair), so lines 2 to 7
  each start from the one still (`start_image`), which keeps her the same
  from clip to clip. Line 5 was retaken: its first take said "Between two
  assignments".
- **Her voice**: "Laura", a bilingual Latina voice from ElevenLabs'
  library (`FGLJyeekUzxl8M3CTG9M`), through the same `voice.py`.
  Read fresh, her narration came out 47% longer (117 s against 80) and
  the cuts dragged (Jose: "not as smooth in transitions as the original"),
  so the lines over the app are now the new voice laid over the first
  cut's reading (speech to speech): the same timing, her sound.
- **The app's screens** were filmed again under the name Valentina
  (`film.cjs`), so Home greets her and not Fabiola.
- **In the app**: the files are `tour/guide-2.mp4`, `guide-2-poster.jpg`
  and `guide-2-thumb.jpg`; the first cut's `hub-guide*` files are deleted
  from storage and nothing asks for them.
- **Cost**: 7.5 credits for six pictures, 1.5 for the still, 65 for the
  drafts (eight clips and three retakes). Full quality for the eight is
  about 145 more.
