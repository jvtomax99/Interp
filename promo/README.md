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

## Between assignments

`src/BetweenAssignments.tsx` is "Between assignments", a wide (1920 x 1080),
81-second comedy video for the team: an interpreter asks the Hub one word
and the Hub won't stop. There is a 60-second cut of it as well. The plan,
the words, Jose's decisions and a table of which file holds what are in
`between-assignments/SCRIPT.md`.

```
node between-assignments/make-body.cjs      # once: the app's 3D Body, packed for the video
node between-assignments/film-campus.cjs    # once: the app's campus, filmed (about 12 minutes)
npm run between:render     # makes the sound, then writes out/between-assignments.mp4
npm run between:parts      # the same file, drawn in 19 pieces, three at a time, and joined
npm run between:sound      # only the sound: public/between/sound.wav
npm run between:parts -- --cut=60 --bed=out/music/bed60.wav --bed-from=544 --borrow
                           # the 60-second cut: out/between-assignments-60.mp4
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
  so it wants a fitted music track (`--bed`); `--borrow` takes its opening
  and ending from the long cut's drawn pieces, which are the same frames
  (11 pieces are left to draw: about 14 minutes on 4 cores).
  `SCRIPT.md`, "The 60-second cut", has what it leaves out, what goes
  faster and how its music is laid out.
- Two of its sections are drawn from the app itself, and both are made,
  not kept (`.gitignore`). `make-body.cjs` packs the 3D Body's 2,234
  pieces from `atlas/models/` into `public/between/body.bin` (49 MB) with
  the 30 Spanish names from `atlas/hub-catalogue.json`. `film-campus.cjs`
  films the campus with the campus's own page, one frame for each of the
  section's 208 video frames, into `public/between/campus/`; its header
  lists what it needs (Python, the checks' Playwright, three.js beside the
  campus's tools). Run it again after changing the campus's camera or
  hours in the timeline.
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
  (`between-assignments/render-parts.cjs`): it cuts the video into 19
  pieces on the timeline's beats, draws three at a time, keeps them in
  `out/pieces/` and joins them with no second encode: 23 minutes
  on 4 cores (1,365 seconds, measured 2026-12-11 on the 92-second cut;
  the 81-second one has 312 fewer frames).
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
- **The generated music take** (the soundtrack Jose picked): made
  2026-12-11 with ElevenLabs' music model on Jose's own Starter plan, for
  710 of his credits. No credit line is asked for. It is not in the repo;
  `between-assignments/SCRIPT.md`, "Sound", has how it was asked for, how
  it is cut to the picture and what their terms allow. The second
  soundtrack is written in code and owes nothing to anyone; it is what
  plays when the take's file is not there.

`public/` holds what the videos load. The fonts are Inter Tight, Instrument
Serif and JetBrains Mono, all under the SIL Open Font Licence, copied from
`hub-blend/fonts/`; Instrument Serif's upright cut came from the npm package
`@fontsource/instrument-serif` 5.3.1 (same licence, text in
`whats-new/fonts/OFL.txt`).

Licence (`node_modules/remotion/LICENSE.md`): free for individuals,
non-profits and companies of up to three people; other for-profit
companies need a paid company licence.
