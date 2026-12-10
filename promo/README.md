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
letting it download one:

```
REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell npm run render
```

`src/Root.tsx` lists the videos (compositions); `src/HubTitle.tsx` is a
3-second starter title card in the app's colours, 1280 x 720 at 30 fps
like `media/hub-promo.mp4`.

`src/SmileyClock.tsx` is "Smiley vs the clock", a comedy video for the
team, upright 1080 x 1920 (plan and words: `smiley-clock/SCRIPT.md`). So
far it is the first 22 seconds. Its picture is drawn with WebGL
(`src/smiley-clock/stage.ts`); the words and the clock are page elements
over it. A half-size draft takes about 35 seconds:

```
npx remotion render SmileyClock out/smiley-clock-look.mp4 --scale=0.5
```

`public/` holds what the videos load: copies of Dr. Smiley's frames
(`../drsmiley/`) and the fonts from `hub-blend/fonts/`. If his art changes
in the app, copy it again.

Licence (`node_modules/remotion/LICENSE.md`): free for individuals,
non-profits and companies of up to three people; other for-profit
companies need a paid company licence.
