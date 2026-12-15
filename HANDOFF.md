# Handoff: the "Between assignments" video (2026-12-12)

**Paste this into a new chat:**

> Read `HANDOFF.md` at the repo root on branch `claude/nice-euler-578dnm`, then `promo/between-assignments/SCRIPT.md`. Give me the two-part summary and confirm the next step with me before you do anything.

## What this is

A comedy video for the interpreter team, written in code in `promo/`. Nothing in the app changes
and nothing deploys (`promo/` is left out of the deploy and of the version bump). Jose's ask: a
video like the Reddit one ("make a motion graphics video", the model won't stop), but about the
Interpreter Hub.

`promo/between-assignments/SCRIPT.md` is the whole brief and the only place to look: his
decisions in his words, the script, which file holds what, how every part is built and
measured, the open questions ("To settle with Jose") and all twenty-one rounds.

## Where it stands

- Branch `claude/nice-euler-578dnm`, pushed. No pull request: Jose has not asked for one.
- Round 11 went to Jose on 2026-12-11: the shorter cut, 67.5 seconds, with new lettering, black
  bars, a lens finish, rebuilt sound effects, and two new scenes he asked for (Dr. Smiley, the
  HUMC Brain).
- Round 12 went to Jose on 2026-12-12: the same short cut with sound effects made by
  ElevenLabs' model (15 made, 14 used, 78 of his credits), the picture untouched. With it, a
  before-and-after reel and a zip of the 15 sounds to keep. He kept the made sounds
  (`promo/out/between-assignments-60-round12.mp4`).
- He then asked for it to be "even more exciting" and picked "A faster start". Round 13 went to
  him on 2026-12-12: the short cut, now 61.6 seconds, opens on a two-second flash of four of its
  biggest moments, and the terminal and the list play faster, so "No." lands at 12.2 seconds
  instead of 18.1. From "No." on it is round 12, picture and sound
  (`promo/out/between-assignments-60-round13.mp4`).
- He then asked for "something creative" and picked "A post-credits gag". Round 14 went to him
  the same day: after the end card goes black, the Hub types "One more: actualmente is curr" and
  the pager cuts him off ("Emergency Department. Still."). The short cut runs 65.1 seconds
  (`promo/out/between-assignments-60-round14.mp4`).
- He said the start and the end felt unfinished and picked "Title in, logo out". Round 15 went to
  him the same day: the flash lands on the title "Between assignments", and after the pager's
  "Still." the Interpreter Hub wordmark lands with a last chord and fades out. 68.4 seconds
  (`promo/out/between-assignments-60-round15.mp4`).
- He asked again for "even more exciting". Measured first: the middle was already flat out, the
  still stretches were the terminal and list and the ending. He picked "Tense up the slow parts".
  Round 16: the opening is a ticking countdown (the clock up from the first line, ticking faster
  with the words, a build that stops dead before "No."), the middle punches in on the beat over
  the name, the heart and the 30 names. While it was drawn he said "The ending needs work" and
  picked "Too many endings": now one ending, the pager, "Anyway.", the end card with the Hub's
  one more typed under "Poisoned." and cut off by the pager, then the name once (it was on the
  end card too). 10.5 seconds from the cut to black to the end, not the 8 the button said, because
  all three jokes stayed. 63.5 seconds. Went to him on 2026-12-13
  (`promo/out/between-assignments-60-round16.mp4` is the current short cut).
- He said "The ending needs work" again and picked "Dark and empty". Round 17: the ending sits on
  out-of-focus lights in the city's colours from the pager's going to the end, no black after
  the pager or around "Anyway.", the end card big and in the middle, the second pager higher so
  the cut-off line reads under it. Sound unchanged. 63.5 seconds
  (`promo/out/between-assignments-60-round17.mp4` is the current short cut).
- He asked whether Kling 4.5 could finish it. One 5-credit Kling draft (Higgsfield) of the
  interpreter running for the ED doors was cut in as a preview; he then wanted it "Dr. smiley
  related" and picked "Smiley signs off". Round 18: on the cut to the name Dr. Smiley rises into
  his ring beside it, blinks and smiles, drawn from his own faces. No credits; the Kling draft is
  in `promo/out/kling/` and not used (`promo/out/between-assignments-60-round18.mp4`).
- He wanted it "doctor smiley related" and about interpreting, and picked "She gets it right".
  Round 19: "Still." cuts to a 5-second Kling shot of the interpreter in the ED (finished at
  1080p; 17.5 credits spent on it, 47.5 left), the mother's intoxicado line and her right
  rendering as subtitles from the app's list, then Dr. Smiley signs off. 68.5 seconds
  (`promo/out/between-assignments-60-round19.mp4` is current). The shot is bought: it stays in
  `promo/out/kling/final2/` and `promo/public/between/kling/` (ignored), never committed; a new
  chat's machine does not have it.
- He said "No make it dr smiley and the cchi sim related not realistic" and picked "The sim
  city's ER". Round 20: "Still." cuts to the CoreCHI Practice card's city at night, the camera
  swinging down to the hospital's ER court as the city's ambulance pulls in; Dr. Smiley pops up
  over the ER, the mother's line and YOUR rendering come as speech bubbles, and his badge flies
  into the sign-off ring. Drawn from the app's campus, no credits; the Kling shot is not used.
  69.0 seconds (`promo/out/between-assignments-60-round20.mp4`).
- He said "Make it cooler and more cinematic. Use kling 4.5" and picked "Kling swoop, then
  ours". Round 21: the ER opens with a 4-second Kling swoop made from two of the campus's own
  frames (low behind the ambulance in Atlantic Street, up into the high view of the court),
  then our court film carries on from its last frame; a film look over both (widescreen bars,
  a miniature's focus that keeps the skybridge's real name unreadable, glowing lights). He saw
  the 480p draft (5 credits) in a preview, then OKed the 1080p finish (12.5): 30 credits left.
  71.9 seconds (`promo/out/between-assignments-60-round21.mp4` is current). The swoop is bought:
  `promo/out/kling/swoop/swoop-1080.mp4` and `promo/public/between/swoop/` (ignored), never
  committed; it is in his Higgsfield library as job 77a92ef6.
- The long cut (88.9 seconds since round 16) has the same ending in its code and has not been drawn since round
  9. Its music has to be laid out again first (`SCRIPT.md`, "Build it").

## Next step

Round 21 is kept (Jose, 2026-12-15: "Keep it"), so the ending is locked. No open request on the video. Ask what he wants before doing anything
else; the open questions are in `SCRIPT.md`, "To settle with Jose". Anything that spends credits
needs his OK with the price first.

## What a new chat's machine does not have

Everything under `promo/out/` and eight things under `promo/public/between/` are made, not kept
in the repo. Before anything can be drawn:

1. `cd promo && npm install`, and `cd tests && npm install` (the films use the checks' browser).
2. `node between-assignments/make-body.cjs`, `node between-assignments/film-campus.cjs` (about
   12 minutes) and `node between-assignments/film-brain.cjs` (42 seconds), from `promo/`.
3. **The music take.** `promo/out/music/take7.mp3` is not in the repo (it is public) and cannot
   be fetched again from ElevenLabs by its id: tried on 2026-12-11, their answer was "No song
   found". Jose was sent the file on 2026-12-11 and asked to keep it. Ask him to attach it, and
   save it as `promo/out/music/take7.mp3`. Without it the video still builds, with the music
   written in code. Making a new take costs his credits (the first was 710) and needs his OK
   with the price first.
4. **The made sound effects.** `promo/out/sfx/raw/*.mp3` are not in the repo either (their terms
   forbid handing the raw files out). Jose was sent them on 2026-12-12 as
   `between-assignments-round12-sound-effects.zip`. Ask him to attach it, unzip the mp3s into
   `promo/out/sfx/raw/`, and run `python3 between-assignments/sfx.py out/sfx/raw out/sfx` from
   `promo/`. Without them the video builds with the coded effects, exactly as round 11.
5. **The ER (round 21).** From `promo/`: `node between-assignments/film-campus.cjs --shot=er`
   (the court film, one browser, about 10 minutes with the warm-up; same tools as the campus
   film in step 2). Then the swoop's frames: download the 1080p swoop from Jose's Higgsfield
   library (job 77a92ef6) into a new folder, `promo/out/kling/swoop/swoop-1080.mp4`, and run
   `ffmpeg -i out/kling/swoop/swoop-1080.mp4 -frames:v 120 -start_number 0 -vf
   scale=1920:1080:flags=lanczos -q:v 2 public/between/swoop/s%04d.jpg` from `promo/`. Piece 19
   cannot be drawn without both. (Round 19's Kling shot and round 20's `er/` film are not used.)
6. Lay the take out and draw the short cut (commands in `SCRIPT.md`, "Build it", "The 60-second
   cut"): 19 pieces, about 21 minutes on 4 cores. With the made effects, add `--sfx=out/sfx`.

## Rules that are easy to break here

- No patient information, real or invented. The pager says where, never who.
- Every Spanish word comes from the app's own checked lists; a body part's name only from
  `atlas/hub-catalogue.json`. Nothing is typed in by hand.
- The brain's line "not patient data, not a medical image" stays on screen with it, and the two
  credits (BodyParts3D, OpenStreetMap) with their material.
- Nothing bought or generated goes into the repo. Anything that spends Jose's credits needs his
  OK with the price, and a generation call is never repeated to retry it.
- Read every worded frame at full size before a cut goes to him. Round 11's reading found three
  things half-size stills had not shown (`SCRIPT.md`, round 11).
- Do not change the files the video is built from while pieces are being drawn: each piece
  builds its own copy of the code when it starts.
