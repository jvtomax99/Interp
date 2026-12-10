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
65-second comedy video for the team: an interpreter asks the Hub one word
and the Hub won't stop. The plan, the words, Jose's decisions and a table
of which file holds what are in `between-assignments/SCRIPT.md`.

```
npm run between:render     # makes the sound, then writes out/between-assignments.mp4
npm run between:parts      # the same file, drawn in 13 pieces, three at a time, and joined
npm run between:sound      # only the sound: public/between/sound.wav
```

- The picture is WebGL shaders in `src/between/` (`glsl.ts`, run by
  `stage.ts`); the words and the clock are page elements over it. Every
  beat is a frame number in `src/between/timeline.ts`.
- The sound is written in code too (`src/between/sound.ts`) and reads the
  same timeline, so after changing a beat run `between:sound` again. The
  WAV is made, not kept: `.gitignore` leaves it out, and `between:render`
  makes it first. Run `between:sound` once before `npm run studio`.
- The sound is two layers, effects and music. A music track made somewhere
  else can replace the written music: fit it to the video's beat with
  `between-assignments/fit-bed.py` (Python with numpy; ffmpeg for anything
  that is not a WAV), then hand it to the sound:

```
python3 between-assignments/fit-bed.py track.mp3 out/bed.wav
node out/sound.cjs public/between/sound.wav 1 out/bed.wav
```

  `BETWEEN_ONLY=music node out/sound.cjs out/music.wav` writes the written
  music by itself. A bought or generated track stays out of the repo (it
  is public): keep it in `out/`, which is ignored, and credit it here.
- In a cloud session the picture is drawn by the processor (about 2
  seconds a frame at full size where the dust is) and one browser uses
  about one core. So use `between:parts` there
  (`between-assignments/render-parts.cjs`): it cuts the video into 13
  pieces on the timeline's beats, draws three at a time, keeps them in
  `out/pieces/` and joins them with no second encode: 18 minutes on 4
  cores (measured 2026-12-10), 14 of them the name in lights.
  After a change, `-- --only=8,9` draws those pieces again and reuses the
  rest; `-- --join` only lays new sound under them; `-- --list` prints the
  pieces.
- A half-size draft is much quicker (about 7 minutes the plain way in
  round 5, before the city was added; not timed since). `--scale` must
  give whole pixels: 0.5 does, 0.6667 does not:

```
npm run between:render -- --scale=0.5
```

- To check a change without drawing the video, draw single frames
  (`between-assignments/stills.cjs`) and put them on one labelled page
  (`between-assignments/sheet.py`, Python with Pillow):

```
node between-assignments/stills.cjs /tmp/look 0.5 1168 1192 1216
python3 between-assignments/sheet.py /tmp/look.jpg 3 480 /tmp/look 1168 1192 1216
```

`public/` holds what the videos load. The fonts are Inter Tight, Instrument
Serif and JetBrains Mono, all under the SIL Open Font Licence, copied from
`hub-blend/fonts/`; Instrument Serif's upright cut came from the npm package
`@fontsource/instrument-serif` 5.3.1 (same licence, text in
`whats-new/fonts/OFL.txt`).

Licence (`node_modules/remotion/LICENSE.md`): free for individuals,
non-profits and companies of up to three people; other for-profit
companies need a paid company licence.
