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
npm run between:parts      # the same file, rendered as three parts at once and joined
npm run between:sound      # only the sound: public/between/sound.wav
```

- The picture is WebGL shaders in `src/between/` (`glsl.ts`, run by
  `stage.ts`); the words and the clock are page elements over it. Every
  beat is a frame number in `src/between/timeline.ts`.
- The sound is written in code too (`src/between/sound.ts`) and reads the
  same timeline, so after changing a beat run `between:sound` again. The
  WAV is made, not kept: `.gitignore` leaves it out, and `between:render`
  makes it first. Run `between:sound` once before `npm run studio`.
- In a cloud session the picture is drawn by the processor (up to 3.4
  seconds a frame at full size) and one browser uses about one core. So
  use `between:parts` there (`between-assignments/render-parts.cjs`): three
  browsers, each on its own stretch of the video, then one join with no
  second encode. Measured on 4 cores: 20 minutes, where the three parts'
  own times add up to 43. The cut points were evened out after that run,
  which should save a few more minutes; that has not been timed.
- A half-size draft takes about 7 minutes the plain way (`--scale` must
  give whole pixels: 0.5 does, 0.6667 does not):

```
npm run between:render -- --scale=0.5
```

`public/` holds what the videos load. The fonts are Inter Tight, Instrument
Serif and JetBrains Mono, all under the SIL Open Font Licence, copied from
`hub-blend/fonts/`; Instrument Serif's upright cut came from the npm package
`@fontsource/instrument-serif` 5.3.1 (same licence, text in
`whats-new/fonts/OFL.txt`).

Licence (`node_modules/remotion/LICENSE.md`): free for individuals,
non-profits and companies of up to three people; other for-profit
companies need a paid company licence.
