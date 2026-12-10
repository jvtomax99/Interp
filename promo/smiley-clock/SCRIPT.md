# Smiley vs the clock: brief and script

Jose's ask (2026-12-10), after a Reddit video in which a model answers "make a motion graphics
video", refuses to stop, and burns through its usage meter: "something like that but for the
Interpreter Hub". He picked this story on a button. This file is the plan and the words; a
fresh chat can work from it alone.

## What it is

A 50 to 55 second comedy video, written in code (`promo/src/SmileyClock.tsx`, Remotion). An
interpreter asks Dr. Smiley one small question between assignments. He answers in a second,
then refuses to stop and shows off the whole app while the time to the next assignment runs
out.

- **For:** the interpreter team first (the joke is theirs: four minutes between assignments).
  It also reads to a stranger, so it can be posted.
- **Frame:** one cut, upright, 1080 x 1920 at 30 fps (drafts at 540 x 960). The team watches on
  phones and the last video is upright too.
- **Where it goes:** `promo/` only. The app keeps its 1-minute tour; no User Guide change.

## Not in this version

- No voice. Every line is typed on screen.
- No wide (16:9) cut.
- Nothing inside the app: no button, no screen, no stored data.
- No bought pictures, models or music. Everything is drawn by code, plus Dr. Smiley's own
  frames (`drsmiley/`) and screens captured from the app.

## Rules it keeps

- Every Spanish word and its meaning comes from `falsefriends/list.js` as written. Nothing is
  made up for a joke.
- No patient information, real or invented: no names, rooms, ages or cases. The pager says
  where, never who.
- Dr. Smiley uses only his drawn face frames, a tilt and a lift. The camera may move in on him;
  he is not stretched.
- The interpreter is never the butt of the joke. Smiley is: he is the one who can't stop.

## How the Reddit video works, and where ours differs

| Theirs | Ours |
|---|---|
| The meter is weekly usage, capped at 50% | The meter is a clock: NEXT ASSIGNMENT 4:00 |
| Each cliché redone bigger adds to the meter | Each part of the app he shows takes time off the clock |
| One object carried through (a ring) | Dr. Smiley's head and the clock chip, on screen the whole time |
| One hard cut in 55 seconds | Same aim: the screens grow out of each other, no cuts |
| Ends cut off: "You've hit your Fable limit." | Ends cut off by the pager |
| Last line: the cheaper model says hi | Last line: he can be brief after all |

Where ours can be better: the middle of theirs turns to mush (a city, 144 tiny videos). Ours
stays readable on a phone: one idea on screen at a time, big type.

## Script

`>` is the interpreter typing (grey, lower case, in a hurry). `•` is Dr. Smiley. The clock
reads what is left; the tag is what it shows as it drops.

| Time | Screen | Words | Clock |
|---|---|---|---|
| 0 to 3 s | Dark screen. A typing bar. Smiley small, calm. | `> intoxicado = intoxicated?` | none |
| 3 to 5 s | His answer card, labelled False Friends. He smiles. | `• Poisoned. Not drunk.` | none |
| 5 to 7 s | | `> perfect, thanks` | none |
| 7 to 8 s | He looks doubtful. | `• No.` | none |
| 8 to 10 s | He winks. The camera moves in. The clock drops into the corner and starts. | `• Watch this.` | 4:00 |
| 10 to 15 s | False Friends cards fan out of the answer card: constipado / congested, embarazada / pregnant, once / eleven. | `> i have four minutes` | 3:40, "False Friends" |
| 15 to 21 s | The cards shrink into tiles: the glossary's colour tiles fill the screen, then one opens into a wall of terms. | `• 1,000 more.` (real count, read from the app before the final) | 3:05, "the glossary" |
| 21 to 27 s | A term lifts off the wall and becomes a doctor's card: Doctor Prep, a specialty briefing. | `> i asked ONE word` | 2:20, "Doctor Prep" |
| 27 to 33 s | The card's spine becomes a spine: the 3D body turns, slowly, for no reason. | `> is that a skeleton` then `• Anatomy.` | 1:30, "3D Body" |
| 33 to 39 s | The body breaks into the Daily Drill: three cards, answered at speed. | `> they're paging me` | 0:45, "the Daily Drill" |
| 39 to 44 s | Everything so far at once, spinning round him. The clock turns red. | `> please stop` | 0:10 |
| 44 to 46 s | He gets as far as | `• And now, the grand fina` | 0:00 |
| 46 to 48 s | The pager slams over everything. | `ER. Now.` | 0:00 |
| 48 to 50 s | Black. One word. | `Anyway.` | none |
| 50 to 53 s | Title: Interpreter Hub. A box ticks itself: "One word, checked." | | none |
| 53 to 55 s | | `> again, but faster` then `• Poisoned. Go.` | none |

## To settle with Jose

- The words above (he approves them before the rest is built).
- Music: none yet. A code-written track like the Reddit one, or silence with a few sounds.
- The glossary count and which specialty the Doctor Prep card shows.

## Steps

1. Script (this file) and a 12-second look test of the opening. **Done 2026-12-10**, to Jose.
2. His notes on the words and the look.
3. The middle (10 to 44 s), one part at a time, each grown out of the last.
4. The ending, then sound.
5. Rounds of notes, spent on the joins between parts.
6. Final at 1080 x 1920.
