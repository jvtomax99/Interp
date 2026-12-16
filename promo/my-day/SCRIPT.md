# My Day, explained

A 95-second wide video (1920 x 1080, 30 fps) that walks Jose's peers and his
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
- **No voice.** Captions carry it. A narrator would be a made voice on
  Jose's ElevenLabs credits: his call, not yet asked for.
- **The sound is written in code** (`my-day/sound.cjs`): a pad, a plucked
  line, and effects on the picture's beats. It owes nothing to anyone.

## What it says, scene by scene

| # | Scene | Frames | The claim, and where it is true |
|---|---|---|---|
| 0 | Title | 140 | "Your cases, your alerts, your calendar. On your own phone." |
| 1 | The sign | 380 | The countdown, unit, place, provider; gaps and "No gap"; a case checks itself off; In session with Done and +15. |
| 2 | Screenshot | 760 | Read on the phone, sent to no server or AI, not kept; names, record numbers, birth dates and rooms left out; the provider kept from under its heading; the person checks before saving. |
| 3 | Notifications | 500 | The morning list on the Lock Screen, updated quietly; an alert 5, 10, 15 or 30 minutes before, 1 to 4 buzzes, with the Hub closed; sealed on the phone; the provider never in an alert. |
| 4 | Calendar | 500 | Subscribe once; a changed case follows by itself, "often within the hour" (iPhone decides when); a private link, Stop deletes it. |
| 5 | Privacy | 330 | The list lives on the phone; patient details refused; the server holds unit, place, provider and time only after Subscribe. |
| 6 | End | 240 | Home and More; "Your own reminders. Not the official HMH schedule." |

## One correction to the ask

Jose asked for "how it syncs up with your account". My Day does not: the
list stays on that phone and is never in `account-sync` (the feature note,
"The list lives on that phone"). What syncs is the phone's Calendar, after
Subscribe. The video says that, in scenes 4 and 5.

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
node my-day/stills.cjs /tmp/look 0.5 800 2120    # single frames, to check a change
```

In a cloud session set `REMOTION_BROWSER` first (README). Scene lengths are
`MYDAY_SCENES` in `src/MyDay.tsx`; `my-day/sound.cjs` has the same list,
change both together. `public/myday/` and `out/` are made, not kept.
