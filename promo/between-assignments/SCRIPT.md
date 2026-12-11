# Between assignments: brief and script

Jose's ask (2026-12-10), after a Reddit video in which a model answers "make a motion graphics
video", refuses to stop, and burns through its usage meter: "something like that but for the
Interpreter Hub". This file is the plan and the words; a fresh chat can work from it alone.

## Decisions (Jose, 2026-12-10)

- **Story:** an interpreter asks the Hub one word between assignments. The Hub answers in a
  second, then won't stop, while the time to the next assignment runs out. (Picked on a button.)
- **No Dr. Smiley.** Two rounds with him were turned down: he made it a different kind of video.
  It is abstract: shapes, type and light, the Hub as the voice (the cyan dot).
- **Wide**, 1920 x 1080 at 30 fps, like the Reddit video. Not upright.
- **The finish is the point.** The first cut (flat cards) and the second (Smiley in a glass
  ball) both "looked cheap next to theirs". The bar is their video, side by side.
- **Not shot for shot.** He was offered "follow their video shot for shot" and did not pick it.
  It borrows their kinds of shot (a ring that carries the video, a tunnel, a flight, a wall, a
  kaleidoscope, a cut to black), with the Hub's own things in them.
- **"Keep refining until it's something similar to the Reddit video."** Rounds 4 to 6 below.
- **After round 5:** picture "closer, not there yet" (no moments named); sound "try generated
  music". Round 6 and the Sound section below.
- **After round 6 (2026-12-10):** "Exaggerate everything", "make sure the spelling is accurate",
  "add elements of the app like the city" (the campus on CoreCHI Practice) "and the 3D body",
  "make it impressive", and "you can make the video long if needed". And "Yes" to one generated
  music take at the price he was shown. Round 7 below.

## What it is

92 seconds (2,753 frames), written in code. The picture is drawn by code from the app's own
things: its false friends, its 3D Body (the anatomy the 3D Body tool shows) and its campus (filmed
from the campus's own page). Nothing is shot with a camera and nothing comes from a picture model.
There are two soundtracks for the same picture: one generated music take with the video's own
effects over it, and the music written in code (Sound, below).

| File (`promo/src/`) | What it holds |
|---|---|
| `between/timeline.ts` | Every beat (`T`, in frames), every spoken line (`TERMINAL`, `SAY`, `LAST`), the clock's costs, the knocks (`HITS`), and the numbers each scene is drawn from at a given frame. Change the video's timing here. |
| `between/glsl.ts` | The shaders: the gradient room and the glass ring, the tunnel, the word flight, the name in lights, the dust (the name, the heart, its burst, the city of lit windows), the 3D Body, the campus film's frame, the air over the avenue, the signs, the wall and kaleidoscope, the finishing pass. |
| `between/stage.ts` | Runs the shaders: buffers, motion blur, bloom, one frame at a time. Also where the tunnel's words are laid out (`FLIGHT`: 26 pairs that never cross). |
| `between/shapes.ts` | The shapes the dust takes: the heart and the city (towers, windows, the road and its heartbeat line, where the signs hang). The seeded dice. |
| `between/anatomy.ts` | The 3D Body's numbers: where the heart is, the camera that looks at the body, where a point of the body falls in the picture (a label's line ends there). |
| `between/data.ts` | Fetches what the video draws from the app (the body, the campus film) when a shot first needs it. |
| `between/friends.ts` | 42 false friends copied from `falsefriends/list.js`, for the tunnel, the city's shop signs and the wall. |
| `between/sound.ts` | The soundtrack, made from arithmetic and timed off `timeline.ts`: the effects, and the music unless a music track is handed to it. |
| `BetweenAssignments.tsx` | The words over the picture: terminal, list, lockups, the body's chart and counter, the campus's badges and clock of the day, the clock, captions, pager, end card. |

| Tool (`promo/between-assignments/`) | What it does |
|---|---|
| `make-body.cjs` | Packs the 3D Body for the video: the 2,234 pieces the tool shows (`atlas/models/`) and the 30 structures the Hub has a checked Spanish name for (`atlas/hub-catalogue.json`). Writes `public/between/body.bin` and `body.json`. |
| `film-campus.cjs` | Films the campus: one frame for each of the campus section's 312 video frames, drawn by the campus's own page and posed from the timeline (camera, hour, how far each building is built). Writes `public/between/campus/` and `track.json`, which says where each roof is so the badges and fireworks hang on it. |
| `fit-bed.py` | Cuts a music track to the video's beat, bar by bar. |
| `render-parts.cjs` | Draws the video in 19 pieces, three at a time, and joins them with the sound (`npm run between:parts`). |
| `stills.cjs`, `sheet.py` | Single frames, and one labelled page of them. |

One object carries the first half, as their orange ring does: **the ring**. It is the loading
spinner in the terminal; the camera dives into it and it becomes a ring, a disc, a
gradient-filled disc, a glass ball, a glass ring. Then the camera goes through it. The second
half is the Hub showing off what it holds: the heart, the body, the campus, the glossary.

- **For:** the interpreter team first; it also reads to a stranger, so it can be posted.
- **Where it goes:** `promo/` only. The app keeps its 1-minute tour; no User Guide change.

## Not in this version

- No voice. Every line is typed on screen.
- No upright cut.
- Nothing inside the app: no button, no screen, no stored data.
- No bought pictures or models, and nothing from a picture model. The anatomy is BodyParts3D's,
  which the app already carries; the campus is the app's own.
- No count of the false friends on screen: the list has about a hundred, the video uses 42. The
  two counts it does show are the app's own: 2,234 parts in the 3D Body, 30 of them named in
  Spanish.

## Rules it keeps

- Every Spanish word and its meaning comes from `falsefriends/list.js` as written. A body part's
  Spanish name comes only from `atlas/hub-catalogue.json` (through `body.json`); none is typed
  into the video, and the chart stops the render if it is asked for a structure the catalogue
  does not hold.
- No patient information, real or invented. The pager says where, never who.
- The interpreter is never the butt of the joke. The Hub is: it can't stop.
- The credits stay on screen while their material does: "3D Body data: BodyParts3D, © The
  Database Center for Life Science, CC BY 4.0" through the body (the licence asks for it), and
  "Map © OpenStreetMap contributors" over the campus.
- Spelling: every worded string is read at the source (the lines, the labels, the 42 false
  friends, the 30 names in both languages) and again in full-size frames before a cut goes to
  Jose. No word is left half-hidden or crossed by another so that it reads as misspelled.

## Script, as built

`>` is the interpreter typing. `•` is the Hub. Times are seconds; the beats are in `T`.

| Time | Screen | Words |
|---|---|---|
| 0 to 5 | A terminal window on black. | `> intoxicado = intoxicated?` / `• Poisoned. Not drunk.` / `> perfect, thanks` / `• While you're here…` |
| 5 to 7 | The camera dives into the spinner after his line. It closes into a ring. | |
| 7 to 9 | A list on the left; the clock in the corner starts at 4:00 and runs in real time. | WHILE YOU'RE HERE / *Four more that don't mean what they look like:* |
| 9 to 21 | Four words, one every three seconds. Each turns over to its meaning, with a knock, and its row is ticked; each costs 6 seconds. The ring fills to a disc, the disc fills with colour, the colour floods the room, the disc becomes a glass ball, the ball opens into a glass ring. | EMBARAZADA ISN'T EMBARRASSED, MEANS PREGNANT / CONSTIPADO ISN'T CONSTIPATED, MEANS CONGESTED / ONCE MEANS ELEVEN / SANO ISN'T SANE, MEANS HEALTHY |
| 21 to 23 | The room starts to turn round the ring. | `• That's the list.` / `> perfect, thanks` / `• No.` |
| 23 to 27 | The swirl winds up and the camera goes through the ring. The colour drains to a spiral of sand. | `• Watch this.` |
| 27 to 30 | A tunnel of false friends, each word with its meaning, slowly enough to read, then floored. | clock: "false friends, as a tunnel", 20 s |
| 30 to 34 | The Hub's name in lights, a light crossing it. | Interpreter *Hub* / clock: "its own name in lights", 10 s |
| 34 to 39 | The name blows away as sand and gathers into a heart: solid, lit from one side, turning, beating every two beats of the music. | `> is that a heart?` / `• Corazón. In 3D.` / clock: "corazón, in 3D", 10 s |
| 39 to 41 | On the bar line the heart bursts into sparks. | `• Too cute.` |
| 41 to 42 | The heart from the app's 3D Body, turning, with its name on a line. | `• The real one.` / CORAZÓN, and under it what it is made of: its pieces and triangles, counted from the data / clock: "the real heart", 10 s |
| 42 to 46 | The body grows out of the heart, one system after another: arteries, veins, bones, organs, nerves, muscles, skin. A counter runs up to 2,234 parts and ticks each system off as it finishes. | `• It comes with a body.` / `> I have two minutes` / THE 3D BODY · PARTS / clock: "the 3D Body: 2,234 parts", 20 s |
| 46 to 51 | The chart: a band of light scans down the body, then 30 parts get their labels, one every quarter of a beat, down both sides, each with a line to its part. | `• 30 parts, named in Spanish.` / `> that's 30 more words` / the 30 names, each in Spanish with the English beside it / clock: "30 names, in Spanish", 12 s |
| 51 to 54 | With the hardest knock of the video the body comes apart into four figures side by side. | `• Exploded view.` / `> put it back` / MUSCLES · SKELETON · ORGANS · HEART AND VESSELS / clock: "an exploded view", 8 s |
| 54 to 56 | The four close back into one body, which gathers into light. | `• Fine.` |
| 56 to 65 | The app's campus from CoreCHI Practice, the camera swinging round its front. A whole day passes in nine seconds: dawn, morning, afternoon, night, with a clock of the day. The five buildings (US Systems, Culture, Ethics, Terminology, Encounter) go up as it passes; at night each gets its gold "Finished" ribbon, one a beat, with fireworks. | `• Now, your campus.` / `• It grows as you practice.` / `> I really have to go` / `• Almost there.` / `• There.` / YOUR CAMPUS · CoreCHI Practice / clock: "your campus, a whole day", 15 s |
| 65 to 67 | The camera drops to the street and runs up the drive past its row of lamps; the last lamp's light fills the picture. | |
| 67 to 74 | The glossary as a city, on the music's drop. The camera flies down the avenue, one block a beat, banking: towers of lit windows in the domain colours, the domains' names in lights, false friends as shop signs, a heartbeat line down the road that flashes with each beat, a light at the far end. | `> you could have just said poisoned` / `• I did.` / clock: "the glossary, as a city", 12 s |
| 74 to 77 | The light is a wall of word cards, seen at an angle, that turn over. Three times, two beats apart, the wall steps back and there are more of them. | `> I asked for ONE word` / `• Have them all.` / clock: "false friends, as a wall", 12 s |
| 77 to 81 | The wall opens into a kaleidoscope. A light starts to write the name across it. The clock runs to 0:00. | `> please stop` / `• And now, the grand finale:` / clock: "a kaleidoscope", 6 s |
| 81 to 82 | The picture breaks up and cuts to black. Silence. | |
| 82 to 85 | The pager. | PAGER · INTERPRETER NEEDED / Emergency Department. Now. |
| 85 to 86 | Black. | *Anyway.* |
| 86 to 92 | The end card. A box ticks itself, with confetti. | Interpreter *Hub* / SPANISH · ENGLISH · MEDICAL INTERPRETING / intoxicado is poisoned, not drunk / `> again, but shorter` / `• Poisoned.` |

**The clock.** It starts at 4:00, runs in real time and is charged for every stunt: 159 seconds
of charges over 71 seconds of running, so it is nearly out when the finale takes the rest.

**The beat.** One beat is 13 frames (138.46 a minute) and a bar is four. Bar lines fall every 52
frames from frame 24, and from "No." on every big moment sits on one: "No." (700), through the
ring (752), the tunnel (804), the name (908), the sand (1012), the burst (1168), the real heart
(1220), the body (1272), its chart (1376), the exploded view (1532), the campus (1688), the dive
(1948), the city (2000), the wall (2208), the kaleidoscope (2312), the name again (2364). The
four words are 7 beats apart. A music track at that tempo therefore falls on the cuts without
the video being touched.

**The knocks.** Each big moment jolts the picture (`HITS` in `timeline.ts`: how far it shakes,
how hard it punches in, for how many frames). The words that belong to the picture (the list,
the lockups, the body's labels, the campus's badges) move with it; the terminal, the clock, the
captions, the pager and the end card hold still, so there is always something to read.

## Sound

`between/sound.ts` makes two layers and mixes them:

- **Effects**, always: key clicks under every typed letter, two or three soft notes when the Hub
  speaks (14 short tunes for its 14 lines after "No."), a tick for each list row, air and hits on
  the moves, the heartbeat (every two beats, with the picture), a note for each of the body's
  30 labels, bells for the campus's sunrise and for each finished building, fireworks, a block
  of the city going by on each beat, the chopped break-up, true silence, the pager's beeps, a
  calm chord for the end card.
- **Music**: a bar for each of the four words, a build down the tunnel, a chord for the name,
  a held note under the drawn heart, a line that climbs faster and faster while the body
  grows, a steady beat under the chart, a driving one for the exploded view, a lighter, plucked
  music for the campus's day that thins out at dusk, then the fast beat for the city (four
  bars), the wall (two) and the kaleidoscope. It is written in the same file, in D minor (the
  campus in D major), and sits on the bar lines above.

A music track made somewhere else can take the music's place. `between-assignments/fit-bed.py`
cuts it to the video first: it measures the track's tempo, plays it a fraction faster or slower
so a beat is exactly 13 frames, and puts its drop on the frame the flight begins. With `--cut`
it also lays the track out bar by bar (which of its bars play from which frame, a bar repeated
where the video needs longer, a weak ending left out). `node out/sound.cjs <out.wav> 1 <bed.wav>
<level> <from frame>` then plays the effects over that track; the written music plays until the
frame the track comes in, and a few written parts that belong to the picture play over it too
(the title's chord and run, the body's climbing line, the bells). The track steps down for the
real heart's entrance, up for the flight and the wall, and stops dead at the cut to black.

**The generated take (2026-12-11).** One take, made once, with Jose's "Yes":

- **Where from:** ElevenLabs' music model (`music_v2_5`), asked for a plan of ten sections on
  this video's bar lengths at 138 beats a minute in D minor, no voices: 56.8 seconds. The words
  of the request name no person, hospital or project. Their id for it is
  `jZyBq9SWRDpi47Oovgmy`.
- **What it cost:** 710 of his credits (his meter went from 39,104 to 39,814 of 40,000), against
  an estimate of 715. 186 were left; the month refills on 2026-12-12, 01:02 UTC. A take the
  full length of the video would be about 1,150.
- **Where it is:** `out/music/take7.mp3`, which the repo does not keep (it is public; `out/` is
  ignored). Without that file the video still builds, with the written music.
- **What it measured** (a cloud session cannot hear): 137.97 beats a minute, steady, so it is
  played 0.36% fast, a sixteenth of a semitone up. Around D throughout, turning major from its
  twelfth bar. Its bars: four of kick and bass with a rise, an impact, two near silent, a
  swell, its biggest hit, a heavy bar or two, eleven of groove at one level, the drop for four
  with more top, a peak, then five that trail away to nothing although it was asked not to
  fade.
- **How it is cut to the picture** (`--cut "700:0-6,1064:6~,1116:6-22~,2000:23-26,2208:23-27"`):
  it comes in on "No." with its four opening bars, so its impact is on the name in lights. Its
  near-silent bar is held three times under the drawn heart. Its swell starts on the burst and
  its biggest hit is the real heart. Its groove runs under the body, the chart, the exploded
  view and the campus, day and night. Its drop is the dive into the city. The drop's four bars
  play again from the wall, then its peak, cut dead at black. Its trailing end is not used.
- **Their terms** (music terms dated 2026-10-09, Starter plan): for an individual's use; all
  online and offline commercial use except film, TV, radio and studio games; no release on
  music streaming services; no credit line needed; the track may not be offered to others as a
  music library. A use by the hospital itself would need a bigger plan; the written music has
  no such limit.

Neither soundtrack was made by ear. What was measured: the mix with the take peaks at -1.1 dB
with 0.86% of samples rounded off by the limiter (the written one -1.2 dB, 0.74%). Section by
section the two are within 2 dB of each other from the tunnel to the finale; the take is
louder through the ring (4 dB) and through the break-up (7 dB), where the written music has
little playing. They are identical under the terminal, the list, the pager and the end card.
The take's joins show no step in level or in a spectrogram. Both are chopped with the picture
in the break-up and are digital silence from the cut to black until the pager. Which one
sounds better is Jose's call.

## Build it

```
cd promo
npm install
node between-assignments/make-body.cjs      # the 3D Body, from atlas/models/
node between-assignments/film-campus.cjs    # the campus film: 312 frames, about a quarter of an hour
npm run between:render     # makes the sound, then writes out/between-assignments.mp4
```

The body file and the campus film are made, not kept (`.gitignore`): the anatomy is already in
the repo under `atlas/models/`, and the film is drawn by the campus's own page. The film needs
what its header lists (Python, the checks' Playwright, three.js beside the campus's tools).
`npm run between:sound` alone rewrites `public/between/sound.wav` (not kept either); run it
after changing a beat, and before `npm run studio`.

Full size is slow in a cloud session: the picture is drawn by the processor, 8 passes a frame
for motion blur, about 2 seconds a frame where the dust or the body is. So use
`npm run between:parts` there. It cuts the video into 19 pieces on the timeline's beats, draws
three at a time, keeps them in `out/pieces/`, and joins them with the sound: 23 minutes on 4 cores
at full size (1,365 seconds, measured 2026-12-11), or 7 minutes for a half-size draft (406
seconds). The slow pieces are the name in lights (about 6 seconds a frame: its rays are drawn 8
times a frame) and the city (about 3). After a change,
draw only what it touched:

```
npm run between:parts -- --list         # the pieces and their frames
npm run between:parts -- --only=8,9     # those again, the rest reused, then the join
npm run between:parts -- --join         # new sound only, no drawing (seconds)
npm run between:parts -- --scale=0.5    # a half-size draft
```

The two soundtracks, from the same drawn pieces:

```
python3 between-assignments/fit-bed.py out/music/take7.mp3 out/music/bed7.wav --cut "700:0-6,1064:6~,1116:6-22~,2000:23-26,2208:23-27"
npm run between:parts -- --bed=out/music/bed7.wav --bed-from=700                  # the take: out/between-assignments.mp4
npm run between:parts -- --join --name=between-assignments-written-score.mp4      # the written music
```

To look at a change before drawing any of that, draw single frames and put them on one page
(about 2 seconds a frame at half size; the second tool needs Python with Pillow):

```
node between-assignments/stills.cjs /tmp/look 0.5 1168 1180 1192 1204 1216
python3 between-assignments/sheet.py /tmp/look.jpg 5 480 /tmp/look 1168 1180 1192 1204 1216
```

A still shows a frame, not how it moves: watch the piece at speed before calling it right.

## To settle with Jose

- Which soundtrack he keeps: the generated take or the written music.
- Whether another take is worth his credits once the month refills (a full-length one, so no
  bar has to be repeated).
- The campus shows the hospital's name on its sign and banners, as the app does. If the video
  is posted outside the team, whether the camera should keep off them.
- Whether it goes to `media/` or is posted anywhere.

## Rounds so far

1. Upright, Dr. Smiley, flat cards. "Not even close."
2. Upright, Smiley in a glass ball, dust words. "Still not like the Reddit video": looks cheap,
   lose the cartoon, make it wide.
3. Wide, no Smiley, the ring: the first 27 seconds. "Keep refining until it's something similar
   to the Reddit video."
4. The whole 65 seconds: thicker glass, the swirl and the dive, the sand spiral, the tunnel, the
   name, the heart, the brain and the flight through the room, the wall, the kaleidoscope, the
   break-up, the pager, the end card.
5. After watching round 4 frame by frame, next to theirs: the heart bursts instead of fading,
   the brain gets a second on its own, the flight is fuller (light in the room, twice the words,
   nothing flaring white as it passes the camera), a longer black before the pager, and the
   soundtrack. To Jose 2026-12-10.
6. "Closer, not there yet", no moments named, so round 5 was watched next to theirs again. The
   brain and its room (a cloud of sparks next to their city) became the glossary as a city; the
   heart became a solid, lit thing that beats on the music; the wall is seen at an angle and its
   cards have depth and gloss; from "No." on every cut sits on a bar line. A clock label that
   ran into "PAGER ON" (it did in round 5 too) has room now. Sound: split into effects and
   music, so a generated track can take the music's place, with `fit-bed.py` to cut one to the
   video. To Jose 2026-12-10, with the cost of one generated take.
7. "Exaggerate everything", "add elements of the app like the city and the 3D body", "make it
   impressive", and it may run long: 92 seconds. The drawn heart bursts ("Too cute.") and the
   real one from the app's 3D Body takes its place; the whole body grows out of it, 2,234 parts
   counted up; 30 of them are named in Spanish from the catalogue; it comes apart into muscles,
   skeleton, organs, and heart and vessels, and goes back. Then the app's campus: a day and a
   night over it in nine seconds, its five buildings finished one by one with fireworks, and a
   run up its drive into a lamp's light, which opens on the glossary city. The brain and the old city entrance of
   round 6 made way for these. Every big moment knocks the picture harder and the picture's
   words move with it; the tunnel's words fly in pairs that never cross; the clock's charges
   were added up again for the longer run. Sound: one generated take (710 credits) cut bar by
   bar to the picture, and the written music carried through the new sections as the second
   version. To Jose 2026-12-11, with both.
