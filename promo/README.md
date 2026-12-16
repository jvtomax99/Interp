# promo: the Hub's videos, written in code

[Remotion](https://www.remotion.dev) 4 project. Not part of the app: the
deploy skips this folder (`.vercelignore`), and nothing in `index.html`
loads it. Finished videos go to `media/` by hand.

```
cd promo
npm install
npm run studio      # preview in the browser, scrub the timeline
npm run render      # writes out/hub-title.mp4
```

In a cloud session, point it at the preinstalled Chromium instead of
letting it download one (the folder's number changes; this finds it):

```
export REMOTION_BROWSER=$(ls /opt/pw-browsers/chromium_headless_shell-*/chrome-*/chrome-headless-shell | head -1)
npm run render
```

`src/Root.tsx` lists the videos (compositions); `src/HubTitle.tsx` is a
3-second starter title card in the app's colours, 1280 x 720 at 30 fps
like `media/hub-promo.mp4`.

## My Day, explained

`src/MyDay.tsx` is a 95-second wide video that explains My Day to the team:
the sign, a schedule from a screenshot, the notifications, the calendar
and what stays private. Its phone screens are the app itself, filmed by
`my-day/film.cjs` with the checks' Playwright; its sound is written in code
(`my-day/sound.cjs`). What it claims, and how to make it, is in
`my-day/SCRIPT.md`.

```
node my-day/film.cjs && node my-day/sound.cjs
npx remotion render MyDay out/my-day.mp4 --concurrency=4 --crf=18
```

## Between assignments

`src/BetweenAssignments.tsx` is "Between assignments", a wide (1920 x 1080)
comedy video for the team: an interpreter asks the Hub one word and the Hub
won't stop. It comes in two lengths: 88.9 seconds, and a shorter cut of
63.5 (the files call that one the 60-second cut). Round 13 opened the short
cut on a two-second flash of what is coming and played the typing faster;
round 14 put a gag after the end card of both; round 15 landed the flash on
a title and ended both on the name, with a last chord; round 16 made the short
cut's opening a ticking countdown, punched in on the beat where the middle went
still, and made the ending one ending (the gag on the end card, the name
once); round 17 lit the ending, the end card big over drifting lights; round 18 has
Dr. Smiley sign off beside the name; round 19 cut from the last pager to a
filmed ED (made by Kling); round 20 cuts instead to the app's own campus at
night, the ambulance pulling in to the ER, Dr. Smiley over it and the end
card's false friend rendered right in speech bubbles, his badge flying into
the sign-off; round 21 opens that ER with a Kling swoop up the street behind the
ambulance, in widescreen with a miniature's focus. Only the shorter one has been drawn
with the newest look; the long cut's last drawn file is an older, 81-second
one. The plan, the words, Jose's decisions and a table of which file holds
what are in `between-assignments/SCRIPT.md`.

```
node between-assignments/make-body.cjs      # once: the app's 3D Body, packed for the video
node between-assignments/film-campus.cjs    # once: the app's campus, filmed (about 12 minutes)
node between-assignments/film-brain.cjs     # once: the app's HUMC Brain, filmed, and Dr. Smiley's drawings (42 seconds)
npm run between:render     # makes the sound, then writes out/between-assignments.mp4
npm run between:parts      # the same file, drawn in 21 pieces, three at a time, and joined
npm run between:sound      # only the sound: public/between/sound.wav
npm run between:parts -- --cut=60 --bed=out/music/bed67.wav --bed-from=544
                           # the shorter cut, in 17 pieces: out/between-assignments-60.mp4
npm run between:sound60    # only its sound: public/between/sound60.wav
```

- The picture is WebGL shaders in `src/between/` (`glsl.ts`, run by
  `stage.ts`); the words and the clock are page elements over it. Every
  beat is a frame number in `src/between/timeline.ts`.
- The 60-second cut is an edit of the long one, not a second video. `SHORT`
  at the end of `timeline.ts` lists the pieces of the long cut it plays and
  the speed of each, and the composition `BetweenAssignments60` draws them
  with the same code, so a change to a scene changes both. Only its lines
  and its clock's charges are its own. It has no written music after "No.",
  so it wants a fitted music track (`--bed`). `--borrow` takes its opening
  and ending from the long cut's drawn pieces, which are the same frames;
  do not use it until the long cut has been drawn again, because those
  pieces still have the old lettering. `SCRIPT.md`, "The 60-second cut",
  has what it leaves out, what goes faster and how its music is laid out.
- Four of its sections are drawn from the app itself, and what they load
  is made, not kept (`.gitignore`). `make-body.cjs` packs the 3D Body's
  2,234 pieces from `atlas/models/` into `public/between/body.bin` (49 MB)
  with the 30 Spanish names from `atlas/hub-catalogue.json`.
  `film-campus.cjs` films the campus with the campus's own page, one frame
  for each of the section's 208 video frames, into
  `public/between/campus/`; its header lists what it needs (Python, the
  checks' Playwright, three.js beside the campus's tools). Run it again
  after changing the campus's camera or hours in the timeline.
  `film-brain.cjs` films the HUMC Brain the same way, with the brain's own
  page and data (`brain/index.html`, `brain/data.json`), 104 frames into
  `public/between/brain/`, and stops if the page's counts are not the ones
  the video shows (95 parts, 806 connections, 1,330 named pieces). It also
  copies Dr. Smiley's four drawings from `drsmiley/` to
  `public/between/smiley/`; the video puts him together from them the way
  the app does. It needs only the checks' Playwright. Run it again after
  changing the brain section's camera or length, or when `brain/data.json`
  changes.
- The sound is written in code too (`src/between/sound.ts`) and reads the
  same timeline, so after changing a beat run `between:sound` again. The
  WAV is made, not kept: `.gitignore` leaves it out, and `between:render`
  makes it first. Run `between:sound` once before `npm run studio`.
- The sound is two layers, effects and music. A music track made somewhere
  else can replace the written music: fit it to the video's beat with
  `between-assignments/fit-bed.py` (Python with numpy; ffmpeg for anything
  that is not a WAV), then hand it to the sound with how loud it is and
  the frame it comes in at:

```
python3 between-assignments/fit-bed.py track.mp3 out/bed.wav
node out/sound.cjs public/between/sound.wav 1 out/bed.wav 1 544
```

  `fit-bed.py --cut` lays a track out bar by bar where its shape does not
  match the video's (`--help` has the form). `BETWEEN_ONLY=music node
  out/sound.cjs out/music.wav` writes the written music by itself. A
  bought or generated track stays out of the repo (it is public): keep it
  in `out/`, which is ignored, and credit it below.
- In a cloud session the picture is drawn by the processor (about 2
  seconds a frame at full size where the dust or the body is) and one
  browser uses about one core. So use `between:parts` there
  (`between-assignments/render-parts.cjs`): it cuts the video into 21
  pieces on the timeline's beats, draws three at a time, keeps them in
  `out/pieces/` and joins them with no second encode: 23 minutes
  on 4 cores (1,365 seconds, measured 2026-12-11 on a 92-second cut,
  before the lens finish of round 11, which costs more a frame; the
  shorter cut's 2,025 frames took 21 minutes, 1,287 seconds).
  After a change, `-- --only=8,9` draws those pieces again and reuses the
  rest; `-- --join` only lays new sound under them; `-- --list` prints the
  pieces; `-- --bed=out/bed.wav --bed-from=544` lays a fitted music track
  under the effects; `-- --name=other.mp4` writes the join under another
  name.
- A half-size draft takes 7 minutes that way (406 seconds, measured
  2026-12-11 on the 92-second cut). `--scale` must give whole pixels: 0.5
  does, 0.6667 does not:

```
npm run between:parts -- --scale=0.5
```

- To check a change without drawing the video, draw single frames
  (`between-assignments/stills.cjs`) and put them on one labelled page
  (`between-assignments/sheet.py`, Python with Pillow):

```
node between-assignments/stills.cjs /tmp/look 0.5 960 984 1008
python3 between-assignments/sheet.py /tmp/look.jpg 3 480 /tmp/look 960 984 1008
node between-assignments/stills.cjs /tmp/look60 0.5 --cut=60 908 960      # the 60-second cut's frames
```

Credits for what the video shows and plays:

- **The 3D Body's anatomy:** BodyParts3D 4.0, © The Database Center for
  Life Science, CC BY 4.0 (`atlas/ATTRIBUTION.md`). The licence asks for
  the credit, so the video shows it while the body is on screen.
- **The map under the campus:** © OpenStreetMap contributors, shown over
  the campus.
- **Dr. Smiley and the HUMC Brain:** the app's own. His drawings are
  `drsmiley/*.webp`; the brain is drawn by `brain/index.html` from
  `brain/data.json`, with the app's own copy of three.js r128 (MIT,
  `brain/three.LICENSE`), which only that page uses while it is filmed.
  The brain is a drawing of the app's code, and the video says so while it
  is on screen: "not patient data, not a medical image".
- **The generated music take** (the soundtrack Jose picked): made
  2026-12-11 with ElevenLabs' music model on Jose's own Starter plan, for
  710 of his credits. No credit line is asked for. It is not in the repo;
  `between-assignments/SCRIPT.md`, "Sound", has how it was asked for, how
  it is cut to the picture and what their terms allow. The second
  soundtrack is written in code and owes nothing to anyone; it is what
  plays when the take's file is not there.
- **The made sound effects** (round 12): fifteen made 2026-12-12 with
  ElevenLabs' sound effects model on Jose's own Starter plan, for 78 of his
  credits; fourteen are used. Their terms (ElevenCreative Terms, Exhibit 4,
  updated 2026-10-09) allow them in a video, ask for no credit line, and do
  not allow the raw files to be handed out on their own, so they are not in
  the repo; `between-assignments/SCRIPT.md`, "The made sound effects", has
  the rest. Without them the coded effects play.

`public/` holds what the videos load. "My Day, explained" uses the app's own face, Inter (`@fontsource-variable/inter` 5.2.8, SIL Open Font Licence 1.1, `public/fonts/inter-OFL.txt`). The other fonts are Big Shoulders (the big
words and labels), Fraunces (the name, and the Hub's voice) and Geist Mono
(what the interpreter types, and the small print): one variable file each,
two for Fraunces (upright and italic), from the npm packages
`@fontsource-variable/big-shoulders`, `@fontsource-variable/fraunces` and
`@fontsource-variable/geist-mono`, all 5.3.1 and all under the SIL Open
Font Licence 1.1. Each licence's text is beside its font in
`public/fonts/` (`*-OFL.txt`).

Licence (`node_modules/remotion/LICENSE.md`): free for individuals,
non-profits and companies of up to three people; other for-profit
companies need a paid company licence.
