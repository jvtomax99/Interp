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
  ball) both "looked cheap next to theirs". The bar is their video, frame for frame.

## What it is

About 55 seconds, written in code: `promo/src/BetweenAssignments.tsx` (Remotion) for the words
and the timing, `promo/src/between/stage.ts` for the picture (one WebGL shader).

One object carries the whole video, as their orange ring does: **the ring**. It is the loading
spinner in the terminal; the camera dives into it and it becomes a ring, a disc, a
gradient-filled disc, a glass ball, a glass ring turning in space.

- **For:** the interpreter team first; it also reads to a stranger, so it can be posted.
- **Where it goes:** `promo/` only. The app keeps its 1-minute tour; no User Guide change.

## Not in this version

- No voice. Every line is typed on screen.
- No upright cut.
- Nothing inside the app: no button, no screen, no stored data.
- No bought pictures, models or music. Everything is drawn by code.

## Rules it keeps

- Every Spanish word and its meaning comes from `falsefriends/list.js` as written.
- No patient information, real or invented. The pager says where, never who.
- The interpreter is never the butt of the joke. The Hub is: it can't stop.

## Script

`>` is the interpreter typing. `•` is the Hub.

**Part 1, built (0 to 27 s): the reasonable part.**

| Time | Screen | Words |
|---|---|---|
| 0 to 5 s | A terminal window on black. | `> intoxicado = intoxicated?` / `• Poisoned. Not drunk.` / `> perfect, thanks` |
| 5 to 6 s | A small spinner starts after his line. | `• While you're here…` |
| 6 to 8 s | The camera dives into the spinner. It closes into a ring. | |
| 8 to 10 s | A list on the left; the clock in the corner starts at 4:00. | WHILE YOU'RE HERE / *Four more that don't mean what they look like:* |
| 10 to 13 s | The word over the ring, struck through, rolls over to its meaning. The ring fills to a disc. | EMBARAZADA, looks like "embarrassed" / PREGNANT. |
| 13 to 17 s | Same. The disc fills with the gradient. | CONSTIPADO / CONGESTED. |
| 17 to 20 s | The gradient floods the room. The disc is a glass ball; the word slides behind it and bends. The list becomes frosted glass. | ONCE / ELEVEN. |
| 20 to 24 s | The ball opens into a glass ring and tumbles. | SANO / HEALTHY. |
| 24 to 27 s | | `• That's the list.` / `> perfect, thanks` / `• No.` |

**Part 2, not built (27 to 55 s): the excess.** `• Watch this.` Each part of the app, far too
big, each taking time off the clock, the interpreter's lines getting shorter:

| Screen | Words | Clock |
|---|---|---|
| The glass ring becomes a tunnel of the glossary's colour tiles. | `> i have three minutes` | 3:00, "the glossary" |
| The tunnel's dust settles into a term, then a doctor's card: Doctor Prep. | `> i asked ONE word` | 2:15, "Doctor Prep" |
| The dust becomes a spine, turning: the 3D body. | `> is that a skeleton` / `• Anatomy.` | 1:20, "3D Body" |
| The Daily Drill, answered at speed. | `> they're paging me` | 0:40, "the Daily Drill" |
| Everything at once. The clock turns red. | `> please stop` | 0:05 |
| He gets as far as | `• And now, the grand fina` | 0:00 |
| The pager slams over everything. | `ER. Now.` | |
| Black. | `Anyway.` | |
| Title: Interpreter Hub. A box ticks itself: "One word, checked." | `> again, but faster` / `• Poisoned. Go.` | |

## To settle with Jose

- Whether part 1 now reaches the bar. Nothing in part 2 is built until it does.
- Sound: none yet (he skipped the question).

## Rounds so far

1. Upright, Dr. Smiley, flat cards. "Not even close."
2. Upright, Smiley in a glass ball, dust words. "Still not like the Reddit video": looks cheap,
   lose the cartoon, make it wide.
3. This one: wide, no Smiley, the ring. To Jose 2026-12-10.
