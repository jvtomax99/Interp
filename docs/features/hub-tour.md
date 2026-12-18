# The 1-minute film on the opening (tap the logo)

Jose, 2026-12-16: "giving people the option to see the video if they click
on the logo on the bottom left side of the start menu and having it say
something like click to see what this app is about". **Status: built
2026-12-16** (`features/opening.js`, block "The tour"; styles "Opening: the
tour" in `app.css`). The mockups he picked from are described in the plan
below; the screenshots went to him in the chat.

## What it does

- **On the opening** (at Tap to enter and at Tap your badge to begin): a
  light that passes over the logo, cut to the mark's own shape (left to
  right in about 1.4 s, then the logo rests; every 6 s), and one line under
  HUMC LANGUAGE SERVICES: *Tap the logo: what the Hub is
  about · 1 min*. It fades in with the name and is there every time (Jose
  chose "the hint doesn't fade" over a hint that goes once watched). It
  leaves with Tap your badge to begin once the badge is tapped; from then on
  the logo is only the logo and the light stops. Still mode and reduced
  motion show the plain logo. No circle and no badge: Jose, 2026-12-16, "I
  don't want the logo to have a white circle around... I want it to look
  elegant"; of a light passing, the logo's glow breathing and the plain
  logo, he picked the light (it is the opening's own sheen across the name,
  and a light moving over a thing is the old phone cue for "touch here").
- **The home bar.** On a phone with one (the installed app on an iPhone
  runs full height, under it), the whole opening rises by the bar's height
  less 4 px (`--op-sb`, from `env(safe-area-inset-bottom)`), so the line
  under the name ends above it: on a 393 x 852 phone the line went from
  821-844 (under the bar, which starts at 818) to 791-814. Elsewhere it is
  0 and nothing moves.
- **Tapping the logo (a 60 px circle on the stage, 54 px on his phone) or
  the line** opens the player over the opening. Anywhere else still enters,
  as before. The circle sits 24 px below the area that enters (measured,
  393 x 759, his phone's space for the app).
- **"1 min"** everywhere rounds the 1:12 film down, as a length label;
  the player's own clock shows 1:12.
- **The player:** an X, "Interpreter Hub · 1 min", "What the Hub is about",
  the film in a rounded 16:9 frame with its title picture
  (`opening/tour-poster.webp`, drawn by the promo's own code, no paid
  footage) until it plays, a thin progress line and the time, **Sound on /
  Sound off**, **Full screen** (the phone's own player; on an iPhone you
  turn the phone sideways for the wide picture), the hint "Full screen, then turn your phone
  sideways", and a white **Enter the Hub** button (straight into Home, as a
  tap before the badge arrives). Tap the picture to pause or play; at the
  end, **Watch again**.
- **Sound** starts with the tap (the tap allows it). With the opening's
  Sound off in More it starts muted. The opening's music fades while it
  plays and comes back after; its background loop holds under the blur.
- **The X or Escape** goes back to the opening. Where the tap on the logo
  also woke the phone's sound (Chrome does; an iPhone may not), the opening
  then goes on as after Tap to enter: the badge drops in with the music.
- **More**, Opening card: **Watch the 1-minute tour** opens the same player
  over the app (no Enter the Hub there), so it can be watched with the
  opening off, or shown to someone.
- **When it can't play:** "The tour needs a connection. Try again when
  you're online." with Try again; on a phone the storage refuses, "The tour
  plays once this phone has joined the team."; before the file is uploaded,
  "The tour isn't uploaded yet."; a held-back start shows a Play button.

**Who it is for.** Everyone on the team, mainly new teammates, and whoever
Jose hands his phone to.

## Not in this version

- No dragging along the progress line (the phone's own full-screen player
  has that).
- No vertical cut of the film (a new round of video work).
- No subtitles or Spanish version. No count of who watched it.
- Nothing kept offline: it downloads only when someone taps.

## Where the film lives

The promo's 60-second cut ("Between assignments", 1:12,
`promo/between-assignments/SCRIPT.md`), as a 720p phone copy of about
20 MB, in the Hub's Firebase storage at `tour/hub-tour.mp4`. It holds paid
footage (Kling) and paid sounds (ElevenLabs), so it is not in this public
repo. `storage.rules`: joined phones (and practice mode) read `tour/`;
nothing writes it from the app. Jose uploads it in the console (Storage,
folder `tour`, file `hub-tour.mp4`). The app asks for its address only on
the tap, after `hubAuthReady`, and keeps it for the rest of that run only.
`sw.js` lets Firebase pass, so it is never in the offline copy. About
0.8 GB if all 41 phones watch it once.

(Since 2026-12-18 the Guide's video is the tour with Valentina, kept in the
same `tour/` folder of storage: `docs/features/user-guide.md`. What
follows is as decided on 2026-12-16.)

**Not the Guide's 1-minute video.** The Hub already had one: the 3D film
`media/hub-promo.mp4` behind Home's Watch bubble and the Guide answer
`promo`, in its own player (`promoPlayer`, `index.html`, with a seek bar and
a full screen of its own because the iPhone's player hides its X). Asked
whether the new film should replace it and use that player, Jose chose to
keep this one as built (2026-12-16): two films, two players. The Guide
answers say which is which.

## What the stores do (checked 2026-12-16)

- Apple's App Store app previews (developer.apple.com/app-store/app-previews):
  play by themselves, muted, up to 30 s, a poster frame when autoplay is off.
- Google Play's preview video (support.google.com/googleplay/android-developer/answer/9866151):
  a play button over a cover picture; may play muted by itself, only the
  first 30 s by itself.
- Copied: a cover picture before it plays, a clear Play button when the
  phone holds it back. Better for the Hub: nothing downloads or plays unless
  someone asks, sound on because they chose it, always one tap from the Hub.
  Their 30 s limit is a warning: ours is 1:12, so Enter the Hub stays on
  screen throughout.

## Not proven until Jose's iPhone and the upload

- That sound starts on the first tap. A `play()` inside the tap, before the
  address arrives, is meant to carry the tap's permission to the later
  `play()`; if the iPhone holds it, the Play button shows (covered by a
  check).
- That Firebase's file link answers requests for part of the file (iPhone
  needs that to play and skip). Check with `curl -r 0-99` once uploaded.
- That Full screen works from the installed app and comes back.

## Checks

`tests/suites/opening.cjs`, "the tour": the line and badge at Tap to enter;
`elementFromPoint` on the logo, the line and just above the circle; the
circle's size and its gap to Tap to enter; nothing asked for before the
tap; the player over the opening, playing with sound, the opening resting
under it; Escape, the line, the X, Enter the Hub; a refused phone's message;
the logo after the badge tap; held back (Play, then plays), Watch again;
More's button, muted with Sound off, its X back to More. The test stand-in
for Firebase storage is `getDownloadURL` in `tests/support/firebase-stub.js`
(`window.__DOWNLOADS`).
