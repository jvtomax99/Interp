# Handoff: the "Between assignments" video (2026-12-11)

**Paste this into a new chat:**

> Read `HANDOFF.md` at the repo root on branch `claude/nice-euler-578dnm`, then `promo/between-assignments/SCRIPT.md`. Give me the two-part summary and confirm the next step with me before you do anything.

## What this is

A comedy video for the interpreter team, written in code in `promo/`. Nothing in the app changes
and nothing deploys (`promo/` is left out of the deploy and of the version bump). Jose's ask: a
video like the Reddit one ("make a motion graphics video", the model won't stop), but about the
Interpreter Hub.

`promo/between-assignments/SCRIPT.md` is the whole brief and the only place to look: his
decisions in his words, the script, which file holds what, how every part is built and
measured, the open questions ("To settle with Jose") and all eleven rounds.

## Where it stands

- Branch `claude/nice-euler-578dnm`, pushed. No pull request: Jose has not asked for one.
- Round 11 went to Jose on 2026-12-11: the shorter cut, 67.5 seconds, with new lettering, black
  bars, a lens finish, rebuilt sound effects, and two new scenes he asked for (Dr. Smiley, the
  HUMC Brain). He had not answered when this was written.
- The long cut (88 seconds) has the same changes in its code and has not been drawn since round
  9. Its music has to be laid out again first (`SCRIPT.md`, "Build it").

## Next step

Whatever Jose answers to round 11. He was asked two things with buttons: what to do next on the
video (stop here and keep the code, trim to 60 seconds, drop Dr. Smiley and keep the brain, or
sound effects made by a model, which cost credits and need his OK with the price first), and
whether to carry on in the old chat or a new one. If he has not answered, ask again, the same
way.

## What a new chat's machine does not have

Everything under `promo/out/` and five things under `promo/public/between/` are made, not kept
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
4. Lay the take out and draw the short cut (commands in `SCRIPT.md`, "Build it", "The 60-second
   cut"): all 17 pieces took 21 minutes on 4 cores.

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
