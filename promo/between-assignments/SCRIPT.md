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
- **After round 7 (2026-12-11):** the soundtrack is the generated take, and the part to push
  further is the opening and the list, where 23 seconds went by before the Hub said "No.". (Both
  picked on buttons.) Round 8 below.
- **After round 8 (2026-12-11):** tighten the two slow spots left next to theirs, the drawn
  heart and the campus, about five seconds in all. (Picked on a button.) Round 9 below.
- **After round 9 (2026-12-11):** a second cut near 60 seconds, kept beside the 81-second one so
  he can compare the two. (Picked on a button.) Round 10 below.

## What it is

Two lengths, written in code: 81 seconds (2,441 frames), and a 60-second cut of the same
picture (1,817 frames; "The 60-second cut", below). The picture is drawn by code from the app's own
things: its false friends, its 3D Body (the anatomy the 3D Body tool shows) and its campus (filmed
from the campus's own page). Nothing is shot with a camera and nothing comes from a picture model.
The soundtrack is one generated music take with the video's own effects over it, Jose's pick
after round 7. The music written in code is the second version of the same picture, and what
the video plays when the take's file is not there (Sound, below).

| File (`promo/src/`) | What it holds |
|---|---|
| `between/timeline.ts` | Every beat (`T`, in frames), every spoken line (`TERMINAL`, `SAY`, `LAST`), the clock's costs, the knocks (`HITS`), and the numbers each scene is drawn from at a given frame. Change the video's timing here. At its end, the two cuts: `LONG`, and `SHORT`, the 60-second one, as pieces of the long cut and their speeds. |
| `between/glsl.ts` | The shaders: the gradient room and the glass ring, the tunnel, the word flight, the name in lights, the dust (the name, the heart, its burst, the city of lit windows), the 3D Body, the campus film's frame, the air over the avenue, the signs, the wall and kaleidoscope, the finishing pass. |
| `between/stage.ts` | Runs the shaders: buffers, motion blur, bloom, one frame at a time. Also where the tunnel's words are laid out (`FLIGHT`: 26 pairs that never cross). |
| `between/shapes.ts` | The shapes the dust takes: the heart and the city (towers, windows, the road and its heartbeat line, where the signs hang). The seeded dice. |
| `between/anatomy.ts` | The 3D Body's numbers: where the heart is, the camera that looks at the body, where a point of the body falls in the picture (a label's line ends there). |
| `between/data.ts` | Fetches what the video draws from the app (the body, the campus film) when a shot first needs it. |
| `between/friends.ts` | 42 false friends copied from `falsefriends/list.js`, for the tunnel, the city's shop signs and the wall. |
| `between/sound.ts` | The soundtrack, made from arithmetic and timed off `timeline.ts`: the effects, and the music unless a music track is handed to it. |
| `BetweenAssignments.tsx` | The words over the picture: terminal, list, lockups, the body's chart and counter, the campus's badges and clock of the day, the clock, captions, pager, end card. One component draws either cut; `Root.tsx` lists both (`BetweenAssignments`, `BetweenAssignments60`). |

| Tool (`promo/between-assignments/`) | What it does |
|---|---|
| `make-body.cjs` | Packs the 3D Body for the video: the 2,234 pieces the tool shows (`atlas/models/`) and the 30 structures the Hub has a checked Spanish name for (`atlas/hub-catalogue.json`). Writes `public/between/body.bin` and `body.json`. |
| `film-campus.cjs` | Films the campus: one frame for each of the campus section's 208 video frames, drawn by the campus's own page and posed from the timeline (camera, hour, how far each building is built). Writes `public/between/campus/` and `track.json`, which says where each roof is so the badges and fireworks hang on it. |
| `fit-bed.py` | Cuts a music track to the video's beat, bar by bar. |
| `render-parts.cjs` | Draws the video in 19 pieces (the 60-second cut in 15), three at a time, and joins them with the sound (`npm run between:parts`). |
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
| 0 to 4 | A terminal window on black. | `> intoxicado = intoxicated?` / `• Poisoned. Not drunk.` / `> perfect, thanks` / `• While you're here…` |
| 4 to 6 | The camera dives into the spinner after his line. It closes into a ring. | |
| 6 to 7 | A list on the left, and a clock in the corner at 4:00. It starts to run with the first word, in real time. | WHILE YOU'RE HERE / *Four more that don't mean what they look like:* |
| 7 to 15 | Four words, each quicker than the last: 2.8 seconds, 2.3, 2 and 1.6. Each turns over to its meaning, with a knock that is harder every time, and its row is ticked; each costs 7 seconds. The ring fills to a disc, the disc fills with colour, the colour floods the room, the disc becomes a glass ball, the ball opens into a glass ring. | EMBARAZADA ISN'T EMBARRASSED, MEANS PREGNANT / CONSTIPADO ISN'T CONSTIPATED, MEANS CONGESTED / ONCE MEANS ELEVEN / SANO ISN'T SANE, MEANS HEALTHY |
| 15 to 18 | The list leaves and the room starts to turn round the ring. He types his thanks; the line is left whole for half a second and goes; for a sixth of a second there is nothing, and the music lets go. Then "No." is there, on the bar line, a size too big, and settles. | `• That's the list.` / `> perfect, thanks` / `• No.` |
| 18 to 22 | With a knock harder than any of the four, the swirl winds up and the camera goes through the ring. The colour drains to a spiral of sand. | `• Watch this.` |
| 22 to 25 | A tunnel of false friends, each word with its meaning, slowly enough to read, then floored. | clock: "false friends, as a tunnel", 20 s |
| 25 to 29 | The Hub's name in lights, a light crossing it. | Interpreter *Hub* / clock: "its own name in lights", 10 s |
| 29 to 32 | The name blows away as sand and gathers into a heart: solid, lit from one side, turning. He asks as it comes together; it beats twice, on the music. | `> is that a heart?` / `• Corazón. In 3D.` / clock: "corazón, in 3D", 10 s |
| 32 to 34 | On the bar line the heart bursts into sparks. | `• Too cute.` |
| 34 to 35 | The heart from the app's 3D Body, turning, with its name on a line. | `• The real one.` / CORAZÓN, and under it what it is made of: its pieces and triangles, counted from the data / clock: "the real heart", 10 s |
| 35 to 39 | The body grows out of the heart, one system after another: arteries, veins, bones, organs, nerves, muscles, skin. A counter runs up to 2,234 parts and ticks each system off as it finishes. | `• It comes with a body.` / `> I have two minutes` / THE 3D BODY · PARTS / clock: "the 3D Body: 2,234 parts", 20 s |
| 39 to 44 | The chart: a band of light scans down the body, then 30 parts get their labels, one every quarter of a beat, down both sides, each with a line to its part. | `• 30 parts, named in Spanish.` / `> that's 30 more words` / the 30 names, each in Spanish with the English beside it / clock: "30 names, in Spanish", 12 s |
| 44 to 47 | With the hardest knock of the video the body comes apart into four figures side by side. | `• Exploded view.` / `> put it back` / MUSCLES · SKELETON · ORGANS · HEART AND VESSELS / clock: "an exploded view", 8 s |
| 47 to 49 | The four close back into one body, which gathers into light. | `• Fine.` |
| 49 to 55 | The app's campus from CoreCHI Practice, the camera swinging round its front. A whole day passes in three seconds: dawn, morning, afternoon, dusk, with a clock of the day. The five buildings (US Systems, Culture, Ethics, Terminology, Encounter) go up two floors at a time as it passes; at night each gets its gold "Finished" ribbon, one a beat, with fireworks. | `• Your campus grows as you practice.` / `> I really have to go` / `• Almost there.` / `• There.` / YOUR CAMPUS · CoreCHI Practice / clock: "your campus, a whole day", 20 s |
| 55 to 56 | The camera drops to the street and runs up the drive past its row of lamps; the last lamp's light fills the picture. | |
| 56 to 63 | The glossary as a city, on the music's drop. The camera flies down the avenue, one block a beat, banking: towers of lit windows in the domain colours, the domains' names in lights, false friends as shop signs, a heartbeat line down the road that flashes with each beat, a light at the far end. | `> you could have just said poisoned` / `• I did.` / clock: "the glossary, as a city", 12 s |
| 63 to 67 | The light is a wall of word cards, seen at an angle, that turn over. Three times, two beats apart, the wall steps back and there are more of them. | `> I asked for ONE word` / `• Have them all.` / clock: "false friends, as a wall", 12 s |
| 67 to 71 | The wall opens into a kaleidoscope. A light starts to write the name across it. The clock runs to 0:00. | `> please stop` / `• And now, the grand finale:` / clock: "a kaleidoscope", 6 s |
| 71 to 72 | The picture breaks up and cuts to black. Silence. | |
| 72 to 75 | The pager. | PAGER · INTERPRETER NEEDED / Emergency Department. Now. |
| 75 to 76 | Black. | *Anyway.* |
| 76 to 81 | The end card. A box ticks itself, with confetti. | Interpreter *Hub* / SPANISH · ENGLISH · MEDICAL INTERPRETING / intoxicado is poisoned, not drunk / `> again, but shorter` / `• Poisoned.` |

**The clock.** It starts at 4:00, runs in real time and is charged for every stunt: 168 seconds
of charges over 62 seconds of running, so it has 10 seconds left when the finale takes the rest.
A shorter cut runs for less, so the charges are added up again each time (round 9 put the five
seconds it took out onto the campus's charge).

**The beat.** One beat is 13 frames (138.46 a minute) and a bar is four. Bar lines fall every 52
frames from frame 24, and from "No." on every big moment sits on one: "No." (544), through the
ring (596), the tunnel (648), the name (752), the sand (856), the burst (960), the real heart
(1012), the body (1064), its chart (1168), the exploded view (1324), the campus (1480), the dive
(1636), the city (1688), the wall (1896), the kaleidoscope (2000), the name again (2052). A
music track at that tempo therefore falls on the cuts without the video being touched.

**The list speeds up.** The four words are not on that grid. They run 83, 69, 59 and 49 frames
(`SPAN` in `timeline.ts`), each quicker than the last. Everything inside a word (its letters,
its turn, its tick, the glass and the ring text) is timed through `wordAt(word, frame)`, which
fits a word written for 91 frames into the length it has; the letters rise faster by the same
measure, so each word still holds still to be read before and after it turns. The written music
under them takes a quarter of each word as its beat, so it climbs from 87 beats a minute to
147; everything after "No." is at 138.

**The turn.** "perfect, thanks", then "No.", is the line the whole video hangs on, and a shorter
opening must not hurry it. Theirs, timed frame by frame: the line is typed in 0.6 seconds, left
whole for 0.75, gone for 0.45, and then "No." is simply there. Ours: typed in 0.8 seconds
(frames 492 to 516), whole for half a second, faded by 539, nothing for five frames, and "No."
on 544. The held chord under his typing lets go as his line does: the sound falls 16 dB, and
"No." comes in 27 dB above that. A line marked `pop` in `SAY` is not eased in: it is whole on
its frame, at 1.7 times its size, and settles in a few frames. Only "No." has it.

**The heart and the campus, tightened.** Next to their video these were the two places ours
stood still. Their teapot gets two and a half seconds; our drawn heart had five, more than half
of them a finished heart turning. It has two bars now from the sweep to the burst (3.5 seconds):
the sand gathers in a bar instead of a bar and a quarter, he starts to ask while it is still
coming together, and the finished heart beats twice and bursts. The campus had
six bars and has four: the day goes by in two instead of four (the camera's swing round the
front is the same path at twice the speed, and the buildings go up two floors at a step), the
night and the run up the drive are as they were. Its two opening lines became one. The film is
made for the length it is shown at, so this took a new film, not a faster playing of the old one.

**The knocks.** Each big moment jolts the picture (`HITS` in `timeline.ts`: how far it shakes,
how hard it punches in, for how many frames). The four words knock harder one after another,
"No." harder than any of them, and the exploded view hardest of all. The words that belong to
the picture (the list, the lockups, the body's labels, the campus's badges) move with it; the
terminal, the clock, the captions, the pager and the end card hold still, so there is always
something to read.

## The 60-second cut

Round 10. Their show-off run, from the turn to the cut to black, is 24.5 seconds in 7 pieces.
The long cut's is 53 seconds in 14 (the ring, the tunnel, the name, the drawn heart, its burst,
the real heart, the body, its names, the exploded view, the body put back, the campus, the
city, the wall, the kaleidoscope). This cut's is 32.5 seconds in 11, and the whole video is 60.6
seconds (theirs: 55.4). The long cut stays as it is; this one is kept beside it.

**It is an edit of the long cut, not a second video.** `SHORT` in `timeline.ts` is a list of
pieces of the long cut, each with the speed it plays at; a piece can also go evenly from one
speed to another, so nothing lurches in the middle of a move. The composition
`BetweenAssignments60` asks the same picture code, at each of its own frames, for the moment of
the long cut that falls there. So a change to a scene changes both cuts, and there is no second
copy of anything to keep in step. Two things are written again for this cut, because they are
read in real time: its lines (`SAY60`) and its clock's charges (`COSTS60`). The timeline stops
the build if one of this cut's big moments is off a bar line, if its clock is not between 8 and
13 seconds as the finale begins, or if a line begins before the one ahead of it has gone.

| Seconds | What | Next to the long cut |
|---|---|---|
| 0 to 18.1 | The terminal, the list, "No." | The same frames. |
| 18.1 to 20.7 | The wind-up, then through the ring. | The wind-up as it was. The flight through the ring and the spiral of sand three times as fast, easing to normal: half a bar instead of one. |
| 20.7 to 23.3 | The tunnel of false friends. | Its first words at normal speed, then faster and faster, up to double: a bar and a half instead of two. |
| 23.3 to 25.1 | The name in lights. | One bar instead of two: the light crosses it at a little over double speed and eases back to normal as the name starts to go. |
| 25.1 to 30.3 | The drawn heart, and its burst. | The same frames. |
| | *Left out:* the real heart's own bar. | "The real one.", the CORAZÓN tag and its counts go. The real heart stays: it comes out of the sparks as before, and the body grows from it at once. |
| 30.3 to 32 | The body grows; the counter runs to 2,234. | At double speed: one bar instead of two. |
| 32 to 35.5 | The 30 names. | At double speed while they are written in, easing to normal for the last of them; the finished chart is left up for a second. Two bars instead of three. |
| | *Left out:* the exploded view. | With "put it back", the four figures closing and the body gathering into light: three bars. The cut from the chart to the campus is on the campus's own white flash. |
| 35.5 to 40.7 | The campus. | The day at double speed again (one bar: the whole day in under two seconds). The night, its fireworks and the run up the drive as they were. |
| 40.7 to 44.1 | The glossary as a city. | At double speed: two bars instead of four. |
| 44.1 to 45.9 | The wall. | At double speed: one bar, a step back on each beat. |
| 45.9 to 50.6 | The kaleidoscope, the finale, the break-up. | The same frames. |
| 50.6 to 60.6 | Black, the pager, "Anyway.", the end card. | The same frames. |

**Its lines.** The three up to "No." are the long cut's. After it, 16 of the long cut's 22:
`• Watch this.` / `> is that a heart?` / `• Corazón. In 3D.` / `• Too cute.` / `• It comes with a
body.` / `• 30 parts, named in Spanish.` / `> that's 30 more words` / `• Your campus grows as you
practice.` / `• Almost there.` / `• There.` / `> you could have just said poisoned` / `• I did.`
/ `> I asked for ONE word` / `• Have them all.` / `> please stop` / `• And now, the grand
finale:`. The six that are not in it: "The real one.", "I have two minutes", "Exploded view.",
"put it back", "Fine." and "I really have to go". His lines are typed faster here where the
picture leaves them less room (a line in `SAY` can carry its own `rate`); each still stands
whole for 7 to 14 frames before it starts to go.

**Its clock.** The same until "No." (3:20). After that it has 21 seconds less to run down by
itself and two stunts fewer to charge for, so the nine that are left cost more: the tunnel 25
seconds, the name 15, the drawn heart 15, the body 25, the names 15, the campus 25, the city
20, the wall 15, the kaleidoscope 5. That is 160 seconds (the long cut's eleven: 140). It reads
0:10 when the finale takes the rest, as the long cut's does, and it goes under 0:20 with the
wall's charge.

**The two cuts in it** that the long cut does not have are both covered by a flash that was
there already: sparks, the real heart, the body's first frame (the body's own flash); the
finished chart, the campus (the campus's own). Neither needed anything drawn for it.

**What it was offered as, and what it is.** Jose's button said: drop the exploded view and the
wall, trim four other pieces. The wall stayed, at double speed, because "I asked for ONE word" /
"Have them all." is the last joke before the finale and the kaleidoscope opens out of that wall.
The real heart's own bar went instead, and more pieces were made faster than four.

## Sound

`between/sound.ts` makes two layers and mixes them:

- **Effects**, always: key clicks under every typed letter, two or three soft notes when the Hub
  speaks (13 short tunes for its 13 lines after "No."), a tick for each list row, air and hits on
  the moves, the heartbeat (every two beats, with the picture), a note for each of the body's
  30 labels, bells for the campus's sunrise and for each finished building, fireworks, a block
  of the city going by on each beat, the chopped break-up, true silence, the pager's beeps, a
  calm chord for the end card.
- **Music**: a bar for each of the four words, each bar quicker than the last, a chord held
  under his thanks that lets go before "No.", a build down the tunnel, a chord for the name, a
  held note under the drawn heart, a line that climbs faster and faster while the body grows,
  a steady beat under the chart, a driving one for the exploded view, a lighter, plucked music
  for the campus's day (two bars, the second thinning out to dusk), then the fast beat for the city (four bars),
  the wall (two) and the kaleidoscope. It is written in the same file, in D minor (the campus
  in D major), and from "No." on it sits on the bar lines above.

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
- **How it is cut to the picture** (`--cut "544:0-6,908:6-16~,1480:19-22,1688:23-26,1896:23-27"`):
  it comes in on "No." with its four opening bars, so its impact is on the name in lights. Its
  near-silent bar is held twice under the drawn heart (three times, before round 9). Its swell
  starts on the burst and its biggest hit is the real heart. Its groove runs under the body, the
  chart, the exploded view and the campus, day and night; the shorter campus has no room for
  two of those bars (17 and 18 of the take), and the join is on the campus's first frame, under
  its own impact. The groove's bars are as good as one bar repeated (measured: the same notes
  to within a few parts in a hundred, the same level to within a decibel), so which two go is
  not heard as a change of tune. Its drop is the dive into the city. The drop's four bars play
  again from the wall, then its peak, cut dead at black. Its trailing end is not used.
- **Their terms** (music terms dated 2026-10-09, Starter plan): for an individual's use; all
  online and offline commercial use except film, TV, radio and studio games; no release on
  music streaming services; no credit line needed; the track may not be offered to others as a
  music library. A use by the hospital itself would need a bigger plan; the written music has
  no such limit.

Neither soundtrack was made by ear. What was measured (round 9): the mix with the take peaks at
-1.1 dB with 1.00% of samples rounded off by the limiter (the written one -1.1 dB, 0.86%).
Section by section the two are within 2 dB of each other from the tunnel to the finale; the
take is louder through the ring (4 dB) and through the break-up (8 dB), where the written music
has little playing. They are the same, sample for sample, until "No.", and equal under the
pager and the end card. The take's joins show no step in level or in a spectrogram (round 8);
round 9's new join, on the campus's first frame, was read 10 ms at a time beside the take's own
bar lines and is like them: low before the line, the kick after it, and no more top end in the
20 ms round the line than the take's own line into its drop has. Both are
chopped with the picture in the break-up and are digital silence from the cut to black until
the pager. Jose was sent both after round 7 and kept the take.

**The 60-second cut's sound** (`BETWEEN_CUT=60` in the environment; `npm run between:sound60`).
Nothing is written twice. Every sound is still placed by the long cut's frame, and `at` moves it
to where that moment falls in this cut; a sound whose moment was left out is not made, and one
that lasts through a stretch playing at double speed is half as long. One part is written on
this cut's own beat instead: the line that climbs while the body grows (four beats here, eight
in the long cut), because a tune played twice as fast is another tune.

- **Its music.** The written music has no place in it after "No.": written to the long cut's
  bars, it would come out in pieces. So this cut wants the take, laid out again for it
  (`--cut "544:1-8,960:12-13,1064:19-27"`). The take plays straight through from its second bar
  for eight bars: its impact is on the name in lights, its two near-silent bars are under the
  drawn heart, its swell is the burst, and its biggest hit is the frame the body starts to
  grow. Then the two bars where its beat comes in, under the names. Then nine bars straight to
  the cut to black, which puts the louder first beats it has in every other bar on the campus's
  nightfall, the city, the wall and the finale, and its peak under the break-up, where the long
  cut has it too. Two joins, and no bar is played twice (the long cut plays five twice). The
  take's brighter bars begin a bar into the city, not on its first frame; if that ever wants
  changing, `544:1-8,960:12-13,1064:20-24,1324:24-27` puts them on it, at the price of one bar
  played twice. `--gain 0.4020` is the gain the long cut's fitting printed, so the take is as
  loud in one cut as in the other.
- **The dice.** Everything left to chance in the sound (a key's pitch, the hiss in a rush of
  air, which bells ring in the burst and in the confetti) is rolled with one set of seeded dice,
  in the order the score asks. This cut's middle asks for fewer rolls, which would leave every
  sound made after it rolled differently from the long cut's: the same sounds, other details. So
  at two places (before the last typed lines, which are made early, and before the pager) this
  cut picks the dice up where the long cut has them (`step` in `sound.ts`). It finds that out by
  running the same file once more as the long cut with `BETWEEN_DICE` set, which makes no sound
  file and only counts rolls: 6 seconds.
- **Measured** (round 10; not by ear). Up to "No." and from the cut to black to the end, no
  sample differs from the long cut's sound (870,400 and 476,800 samples, both channels). The
  mix peaks at -1.1 dB with 1.02% of samples rounded off by the limiter (the long cut's: -1.1
  dB, 1.00%). Where the same scene plays, each section is within 2 dB of the long cut's; the
  body (1.7 dB up) and the names (1.2) differ most, the same sounds coming twice as close
  together. The two joins were read 10 ms at a time beside the take's own bar lines: each is a
  stretch at low level, then the take's own downbeat, and the bar after each join is the take's bar
  with nothing changed in it.

## Build it

```
cd promo
npm install
node between-assignments/make-body.cjs      # the 3D Body, from atlas/models/
node between-assignments/film-campus.cjs    # the campus film: 208 frames, about 12 minutes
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
at full size (1,365 seconds, measured 2026-12-11 on round 7's 92-second cut), or 7 minutes for a
half-size draft (406 seconds). The slow pieces are the name in lights (about 6 seconds a frame: its rays are drawn 8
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
python3 between-assignments/fit-bed.py out/music/take7.mp3 out/music/bed9.wav --cut "544:0-6,908:6-16~,1480:19-22,1688:23-26,1896:23-27"
npm run between:parts -- --bed=out/music/bed9.wav --bed-from=544                  # the take: out/between-assignments.mp4
npm run between:parts -- --join --name=between-assignments-written-score.mp4      # the written music
```

**After changing the opening's length**, the fifteen pieces from the tunnel on can be kept. Three
things are counted from "No." so that every later frame comes out as it was first drawn: the
picture's own clock (`KEPT` in `timeline.ts`: the shaders' time and each knock's dice), the
swirl's wind-up (`WIND`), and the clock in the corner, which has to read 3:20 at "No." whatever
the opening does (its start and the four words' costs are set for that). So: keep "No." on a bar
line (frame 24 + 52 x n), give the kept pieces' files their new frame numbers (each number less
the frames taken out), cut the take again with the new frames in `--cut`, and draw only the
first four pieces:

```
npm run between:parts -- --only=1,2,3,4 --bed=out/music/bed9.wav --bed-from=544      # 5 minutes
```

Round 8 did this (156 frames out). Before trusting it, draw a few full-size stills of later
frames and compare them with the old video's frames 156 later: they should differ by no more
than the video's compression.

**After changing the length of anything later**, nothing protects what follows: every frame
after the change has a new number, and the shaders' time, the knocks and the clock go by the
number. So the pieces before the change are kept and every piece from it on is drawn again.
Take out whole bars (52 frames), so the big moments stay on bar lines; add the clock's charges
up again; cut the take again; and if the campus's own length, camera or hours changed, film it
again first. Round 9 did this (a bar out of the drawn heart, two out of the campus): the first
six pieces kept, thirteen drawn again, 19 minutes.

```
node between-assignments/film-campus.cjs                                                # if the campus changed
npm run between:parts -- --only=7,8,9,10,11,12,13,14,15,16,17,18,19 --bed=out/music/bed9.wav --bed-from=544
```

**The 60-second cut** is drawn the same way, in 15 pieces of its own (kept apart, in
`out/pieces/short-scale-1/`):

```
python3 between-assignments/fit-bed.py out/music/take7.mp3 out/music/bed60.wav --frames 1817 --fly 1220 --gain 0.4020 --cut "544:1-8,960:12-13,1064:19-27"
npm run between:parts -- --cut=60 --bed=out/music/bed60.wav --bed-from=544 --borrow      # out/between-assignments-60.mp4
```

With `--borrow` its first three pieces and its last are the long cut's own files (they are the
same frames), if the long cut has been drawn at that size, so 11 are drawn: 975 frames, about
14 minutes on 4 cores (2,534 seconds of drawing between three browsers, measured 2026-12-11).
`--list`, `--only`, `--join` and `--scale` work as they do for the long cut, and `stills.cjs` takes `--cut=60` anywhere after the scale. `npm run
between:sound60` writes `public/between/sound60.wav` (the effects, and no music after "No."),
which `npm run studio` needs for the short composition.

That the borrowed pieces are the same picture was checked once by drawing them with the short
composition as well. The terminal and the second half of the list came out as the long cut's
files, byte for byte. The other two differed in a few pixels a frame, on thin things that turn
(the confetti, the list's rows): no more than the long composition differs from itself when the
same 71 frames of the end card are drawn twice (66 of them not identical, 38 dB at worst). So
two drawings of a frame are not expected to match to the pixel wherever page elements turn or
slide. Where only the shaders move, they have matched every time they were compared.

After a change to a scene, both cuts have changed: draw the long cut's pieces it touched, then
the short cut's pieces that show that scene (`--cut=60 --list` names them). The short cut's
pieces are written with the timeline's own names (`T.build`, `T.campus + 2 * BAR`), so they
follow a beat that moves; if that takes one of its big moments off a bar line the build stops
and says which, and its speeds want setting again.

To look at a change before drawing any of that, draw single frames and put them on one page
(about 2 seconds a frame at half size; the second tool needs Python with Pillow):

```
node between-assignments/stills.cjs /tmp/look 0.5 960 972 984 996 1008
python3 between-assignments/sheet.py /tmp/look.jpg 5 480 /tmp/look 960 972 984 996 1008
```

A still shows a frame, not how it moves: watch the piece at speed before calling it right.

## To settle with Jose

- Whether another take is worth his credits once the month refills (a full-length one, so no
  bar has to be repeated).
- The campus shows the hospital's name on its sign and banners, as the app does. If the video
  is posted outside the team, whether the camera should keep off them.
- Whether it goes to `media/` or is posted anywhere.
- Which cut is the one to show: 81 seconds, 60, or both (the long one for the team, the short
  one to post).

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
8. He kept the generated take, and picked the opening and the list as the part to push: 23
   seconds went by before "No.". It is 18 now, and the video 87. The terminal and the dive are
   tighter. The four words speed up (2.8 seconds, then 2.3, 2 and 1.6) with the written music
   speeding up under them; each knocks harder than the last and costs 7 seconds of the clock,
   and "No." knocks harder than any of them. Theirs was watched again at the turn, frame by
   frame, and the first shortened cut had it wrong: "perfect, thanks" began to fade while its
   last letter was still being typed. Now the finished line is left to be read, then there is
   a beat of nothing, then "No." is there ("The turn", above). Everything from the tunnel on is
   frame for frame what round 7 drew: those fifteen pieces were kept, and the take was cut
   again to the new frames. To Jose 2026-12-11.
9. He picked the two slow spots that were left: the drawn heart and the campus. A bar came out
   of the heart and two out of the campus, 5.2 seconds, so it is 81 seconds. The heart: the sand
   gathers faster, his question is typed while it comes together, the light that swept the name
   away goes out instead of hanging beside the new heart, two heartbeats and it bursts. The
   campus: filmed again for four bars, the day in two of them at twice the pace, the buildings
   going up two floors at a step, one opening line instead of two; its night, fireworks and the
   run up the drive are unchanged. The clock's charges were added up again (it still has 10
   seconds when the finale takes them). The first six pieces of round 8 were kept and thirteen
   drawn again; the take was cut again, with two of its groove bars left out. To Jose
   2026-12-11.
10. He picked a second, shorter cut to compare with: 60.6 seconds, beside the 81. It is an edit
   of the long cut ("The 60-second cut", above). The real heart's own bar and the exploded view
   are left out. The flight through the ring, the tunnel, the name, the body's growth, the
   names, the campus's day, the city and the wall go by faster, most of them at double speed.
   The opening, the drawn heart, the campus's night, the kaleidoscope and everything after it
   are frame for frame the long cut's. Six lines went with what was left out, and the clock's
   charges were added up again. The take is laid out again for it: two joins, no bar played
   twice. Its sound is the long cut's, sample for sample, up to "No." and from the cut to
   black on. The long cut itself was not touched: both its soundtracks build byte for byte as
   round 9's, and 19 stills of it drawn before and after this work are the same to the pixel.
   To Jose 2026-12-11.
