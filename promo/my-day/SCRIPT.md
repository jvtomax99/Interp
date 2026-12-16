# My Day, explained

A 95-second video, 30 fps, in two cuts of the same scenes and sound: wide
(1920 x 1080, `MyDay`) for a meeting screen, and tall (1080 x 1920,
`MyDayTall`) for a phone held upright, which is the one the app plays from
the (i) on My Day (`media/my-day.mp4`, at 720 x 1280). The tall cut shows
only the titles of the points; the narrator says the rest. It walks Jose's peers and his
boss through My Day (`docs/features/my-day.md`). Asked for on 2026-12-16:
the notifications, the sync, setting up from a screenshot of the assignment
email, patient names and record numbers taken out with the provider kept,
and Subscribe doing the rest.

## What it is, and is not

- **Every phone screen is the app itself**, photographed by
  `my-day/film.cjs`: it boots the Hub as the checks do, draws a made-up
  assignment email, lets the phone read it for real, saves the four cases,
  and photographs My Day, the sheets, Alerts and Calendar. The words on the
  drawn Lock Screen and Calendar come from the app's own functions
  (`mydMessage`, `mydLockMessage`, the calendar's "Unit · Provider" title),
  written to `public/myday/data.json`.
- **Drawn in the video:** the email, the Lock Screen and the Calendar day.
  In the email the patient's name, record number and birth date are grey
  bars, never words, even invented ones: a viewer can't tell an invented
  name from a real one. The film script stops if anything from those three
  columns is on the "cases found" sheet.
- **Two sounds, one picture.** Captions and music alone, or with a narrator
  (Jose picked "Add a narrator", 2026-12-16). See "The narrator".
- **The sound is written in code** (`my-day/sound.cjs`): a pad, a plucked
  line, and effects on the picture's beats. It owes nothing to anyone.

## What it says, scene by scene

| # | Scene | Frames | The claim, and where it is true |
|---|---|---|---|
| 0 | Title | 140 | "Your cases, your alerts, your calendar. Always with you." |
| 1 | The sign | 380 | The countdown, unit, place, provider; gaps and "No gap"; a case checks itself off; In session with Done and +15. |
| 2 | Screenshot | 760 | Read on the phone, sent to no server or AI, not kept; names, record numbers, birth dates and rooms left out; the provider kept from under its heading; the person checks before saving. |
| 3 | Notifications | 500 | The morning list on the Lock Screen, updated quietly; an alert 5, 10, 15 or 30 minutes before, 1 to 4 buzzes, with the Hub closed; sealed on the phone; the provider never in an alert. |
| 4 | Calendar | 500 | Subscribe once; a changed case follows by itself, "often within the hour" (iPhone decides when); a private link, Stop deletes it. |
| 5 | Account and privacy | 330 | Signed in with your email, the cases are on every phone you use; not signed in, they stay on that phone; teammates never see them; patient details refused; the calendar only after Subscribe. |
| 6 | End | 240 | Home and More; "Your own reminders. Not the official HMH schedule." |

## The narrator

Seven clips, one per scene, made 2026-12-16 with ElevenLabs' text to speech
(`eleven_multilingual_v2`) on Jose's own plan, in the library voice
"Steven - Warm Explainer & Narrator" (`8Ilp640GtgxrL0NkxiUv`), one take
each, 1,124 characters in all, and line 5 made a second time (129 more) the same day, when My Day began to follow a signed-in email (#334). Bought, so the clips stay in
`out/myday-voice/` (`0title.mp3` to `6end.mp3`) and are not in the repo;
`my-day/voice.py` holds the words and where each sentence starts, cuts the
clips at their pauses and lays them over the music, which steps down while
he speaks. Nobody has listened to it here: a cloud session can't hear.

0. This is My Day. Your cases, on your own phone.
1. The sign on top counts down to your next case, with the unit, the place and the provider. Under it is your whole day, with a warning when back-to-back cases are in different buildings.
2. To set it up, send a screenshot of your assignment email. Your phone reads the picture by itself. It goes to no server, and no A.I. Patient names, record numbers and birth dates are left out. The provider's name is kept. You check each case, tap save, and your day is in.
3. Then it keeps you on time. Each morning, your day is on your Lock Screen. Before every case you get an alert, five to thirty minutes ahead, even with the Hub closed. Alerts are sealed on your phone, so the server can't read them.
4. Want it in your calendar? Tap Subscribe, once. Your cases appear in your phone's Calendar. And when you add, move or delete a case in the Hub, the calendar follows by itself.
5. Sign in with your email, and your day follows you to every phone you use. Teammates never see it. And no patient information, ever.
6. My Day. It's on Home, and under More. Your own reminders, not the official H M H schedule.

## The account

Jose asked for "how it syncs up with your account". When the video was first
drawn that was not true (the list stayed on one phone); the same day My Day
began to follow a signed-in email to every phone (#334,
`docs/features/my-day.md`, "On every phone signed in as you"). Scene 5 and
the narrator's line 5 were redone to say so: signed in, the cases are on
every phone you use; not signed in, they stay on that phone; teammates never
see them.

## Not proven on a real phone, and so worded softly or left out

How fast iPhone shows a change (the video says "often within the hour",
the app's own words); the 2 to 4 buzzes on iPhone (shown as a setting,
not demonstrated).

## Making it

```
cd tests && npm install && cd ../promo && npm install
node my-day/film.cjs       # the app's screens and words, into public/myday/ (about a minute)
node my-day/sound.cjs      # public/myday/sound.wav
npx remotion render MyDay out/my-day.mp4 --concurrency=4 --crf=18
python3 my-day/voice.py    # with the clips in out/myday-voice/: public/myday/sound-voice.wav
npx remotion render MyDay out/my-day-narrated.mp4 --props='{"sound":"voice"}' --concurrency=4 --crf=18
npx remotion render MyDayTall out/my-day-tall.mp4 --concurrency=4 --crf=18     # the tall cut, narrated
ffmpeg -i out/my-day-tall.mp4 -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart ../media/my-day.mp4
ffmpeg -ss 4.2 -i out/my-day-tall.mp4 -frames:v 1 -vf scale=720:1280 -q:v 4 ../media/my-day.jpg
node my-day/stills.cjs /tmp/look 0.5 800 2120    # single frames, to check a change (--tall for the tall cut)
```

In a cloud session set `REMOTION_BROWSER` first (README). Scene lengths are
`MYDAY_SCENES` in `src/MyDay.tsx`; `my-day/sound.cjs` has the same list,
change both together. `public/myday/` and `out/` are made, not kept.
