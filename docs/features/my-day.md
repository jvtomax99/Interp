# My Day

Status: **version 1, in its pull request (2026-12-15).** Jose's ask: the
look and the job of his own iPhone widget ("Next Assignment"), inside the Hub,
with a notification before each case. Plan OK'd the same day ("Yes"), the look
picked from two previews (B, "Hub look", not A, the dark widget card), and
"The whole team" from day one.

## What it does

A personal list of today's cases: when, how long, which unit, where.

- **The sign**: the next case, on a white panel made like the hospital's own
  sign in the Home banner (Jose's pick, 2026-12-16, from mockups: layout
  "Countdown first", then "The sign" over green, navy, a logo-blue sweep and
  the banner photo). Navy lettering, the mosaic mark faint in the corner.
  The big number is the countdown: time left while a case runs (**In
  session**, a pulsing green dot, a bar in the logo's blues from start to
  end), time to start for a case within 12 hours (**Up next**, **Tomorrow**),
  or the start time for one further off. Unit, place and provider each get a
  line. **Done** and, while it runs, **+15** sit beside the number; under
  390px Done is its circle alone, under 360px the times at the top right
  give way to the bar's two ends. Green is only the dot now: the panel does
  not change colour, so waiting and running differ by label, dot and bar.
- **The day in clock order** (2026-12-17, section below): the title with the
  day's sums, the week, then every case on one line down the card. Between
  two cases: the free time, **No gap** with the building to get to when two
  back-to-back cases are in different buildings, **Overlaps**.
- **A case checks itself off** when its time is up. A tap on that check says it
  did not happen ("Not done").
- **Send screenshot to set up schedule**: the phone reads the picture itself
  and fills in the day; the person checks each case before saving. It reads
  the agency's assignment email as a phone shows it (2026-12-15, from Jose's
  screenshot): AM or PM on the line under the time, the length from the
  **Duration** column, a place spread over several lines, and it leaves out
  the phone's own clock at the top of the screenshot (`myday/read.js`), and
  any time above the table's Time heading row (2026-12-17: with the sender's
  name close under the clock, the clock was kept as a case and every column
  under the headings was lost). Lines that overlap by a pixel or two still
  count as one row's top and bottom lines (the same email lost its first
  row's "Cancer Center" and its last row's "Inpatient Psychiatry"). The
  LS Location splits into the unit and the place (2026-12-18, below), and
  the Room # column is added to the place ("92 Second St, Room 210"). A
  phone screenshot is doubled and its grey text darkened before it is read
  (`myday/scan.js`), since that email's letters are about 10 pixels tall.
- **An alert before each case** (5, 10, 15 or 30 minutes), with the Hub closed.
- **Home**: a card with the next case. Tapping it opens My Day. Its bottom
  row, written like a row of the sign, names the case after it (**Next**, or
  "Last case of the day") and how many are left that day.

- **The (i) beside the title** (2026-12-16; Jose: "a (i) simple in where
  interp can click on to see this video somewhere on my day"). It opens the
  video "My Day, explained" over My Day, in the Hub's own player (the guide's
  answer `myday-video`, `mydWatch`), and starts it with sound. See "The
  video" below.

## Who it's for

Any interpreter on the team. Each phone has its own list; nobody sees
another's, the owner included.

## Two of the Hub's "Not building" lines, and Jose's answer

He OK'd both on 2026-12-15, handled this way:

- **Not a replacement for the hospital's scheduling.** The screen says so at
  the bottom: "Your own reminders. Not the official HMH schedule."
- **No patient information, ever.** See the next part.

## Patient details: how they stay out

- **The screenshot is read on the phone** (`myday/scan.js`, Tesseract, served
  from `myday/ocr/`). The picture and its text go to no server and no AI, and
  are not kept.
- **It works from words that ARE allowed** (`myday/guard.js`: units, buildings,
  floors, suites), never from a list of names to block: such a list could
  never be complete. Everything else in the picture is dropped, and the person
  is told only that words were left out, not which.
- **The one exception: the provider** (Jose, 2026-12-15, after being told the
  risk). A provider is a person's name, so it can't be checked against known
  words. It is taken only from under a heading that says Provider, APN,
  Physician, Doctor or Attending, inside that column's edges (the heading's
  cell to the next heading), never if that column overlaps the Patient
  column, letters only, at most 4 words (`myday/read.js`). The sheet tells
  the person to check it isn't a patient's name. Typed, only a number is
  refused (`mydProviderCheck`). It stays in `ih_myDay` on that phone and is
  left out of the alerts. The risk that stays: if the agency's table ever
  moves a patient's name under the Provider heading, it would be kept.
- **The second exception: the place, as the email writes it** (Jose,
  2026-12-16: "Can it just extract the locations?", after the reader turned
  "Reuten Clinic" into nothing because it isn't a known building). Under a
  heading whose word is Location (LS Location, Location / Room # Details),
  inside that column's edges, the words are kept as written. The heading
  must stand in a table's heading row with a Time heading (not a "Date"
  label: the email's opening lines have one); every word in its cell must
  be a known heading word (Location, LS, Room, Details, Clinic, Dept... or a
  single letter the reading left), never a list of words to refuse, which
  two reviews showed can't be complete ("Recipient", "Paciente"); and a
  heading alone on its line counts only over words of its own on the
  heading row ("/ Room # Details"), never as a title over a column. A
  heading word the reading gets wrong ("Details" as "DELETE") loses that
  column's text, which is the safe way to fail. The Provider heading is held
  to the same three rules (its words: Provider, APN, Name, Physician...).
  Kept text is title-cased,
  a lone dash between two parts read as a comma and dropped at either end
  (2026-12-17), at most 60 characters. A column with a record number,
  birth date or phone number is dropped whole and the sheet says a number was
  left out. **The split** (Jose, 2026-12-18, from his phone's screenshot of
  the email, picked over "whole LS Location as unit" and "keep Oncology"):
  the place's parts (at a dash or comma, or at a known building's name when
  the reading lost the dash) go to the unit when they name a known unit
  ("Inpatient Psychiatry", "5 West Pediatrics"; "Clinic" alone doesn't
  count), or, with none, beside a street address ("92 Second St"), the part
  of known words with no number ("Cancer Center"). So a building with a
  floor ("Med Plaza - 2nd Fl") and a name ("Maria Gomez - 92 Second St")
  never become the unit (the review's finds, kept in `my-day-privacy.mjs`).
  The rest is the place. A unit read this way is asked about on save like the
  place, and the sheet's reminder names it. Neither
  rule fits, and it stays as before: the place whole, the unit from known
  names in it, a Cancer Center case with no unit filed as Oncology. The
  column whose heading says Room, Rm, Details or Suite is added to the place,
  a number with no floor or suite word as "Room 210/220". A record number in
  either column drops it, and the sheet says "A record number was left out
  of the place". A column's words end at a
  second heading row (a table further down) and at a line with words under
  the first or Time column ("Comments: ..."); only lines below the heading
  row count; a word runs on past the heading's edge only if the Hub knows it
  ("Floor 1", "& Rehabilitation"), and the provider never runs on.
- **A place read this way is still checked like a typed one** (2026-12-16).
  At first it skipped "Is it a patient's name?"; three reviews then found
  layouts that put a patient's name in the column, each one fixed and kept
  as a check in `my-day-privacy.mjs`, but guards on the layout can't be
  proven complete. So a word the Hub doesn't know yet ("Reuten") is asked
  about once; "It's a unit or building" learns it, and the next email's
  Reuten cases go straight through. The provider has no such question (his
  2026-12-15 choice): the same layout guards apply to it.
- **A date over two lines** ("December" over "16, 2026") is read as one,
  only with a whole month name over a day and a year. A month and its day
  must be one or two spaces apart otherwise, so "JANETH" over "5 West", or
  "KOWALSKI, JAN" in the cell beside "5 West", is no date.
- **A room from the email is kept** (Jose, 2026-12-18, "Always keep it",
  told that the agency's Room # column can hold an inpatient's room and that it
  would then sync to his account and calendar). The reader keeps the Room #
  column ("Room 210"), and saving a place exactly as it was read, or a saved
  case's place unchanged, skips the room question below (`mydCheck`'s
  `kept`). Edited or typed, a number is asked about as below.
- **Typing**: record numbers, birth dates and phone numbers are refused, with
  no way round. A number that could be a room or bed is **asked about, not
  refused** (Jose, 2026-12-17: "Allow people to be able to put numbers,
  because many places have numbers on it. Interpreters knows the rules",
  after being told the risk and picking "ask, don't block"): "Is there a room
  number in ...?", with "It's a room, take it out" (`takeOutRoom`: room words
  and numbers go, a floor's and a suite's stay; closing the question any
  other way does the same) and "It's part of the place" (the whole place is
  learned with its number, `numberedPlace`, so it isn't asked again). The
  risk that stays: an interpreter who taps "part of the place" for a real
  room saves it, and it syncs with the case. It works from the numbers that
  are allowed without a question (a floor, a suite, one small unit number
  such as West 5); any other number could be a room. Since 2026-12-17 (a teammate's "Cardiac Surgery -
  1 Link" was refused; Jose: "1 Link is the building"), a number inside a
  known building's own name ("1 Link", "92 Second St", "30 Prospect Ave" in
  `BUILDINGS`) and one small number before a known or taught building, its
  floor ("6 St John", "3 Hill Tower"), are allowed too; a number after a
  building ("Sanzari 202", "1 Link 412") or a second one ("5 6 St John") is
  still a room. A taught building never keeps a number (`nameOfPlace`), so
  only the built-in list can hold a numbered name. Any word the app does not know, and a word that is
  also a name (Ray, Hall, West on its own), asks
  "Is this a patient's name?"; "It's a unit or building" teaches the phone
  that word. The app cannot know if that answer is true.
- **The list lives on that phone** (`ih_myDay`), never sent with a question
  to Dr. Smiley. Two exceptions the person chooses: Subscribe keeps unit,
  place, times and the note on the server for their calendar until Stop
  (section 2b), and signing in with an email puts the cases in that account,
  provider and note included ("On every phone signed in as you", below).
- **Another exception: a case's note, unchecked** (Jose, 2026-12-16; see
  "Notes on a case").
- **Alerts are sealed on the phone.** The phone encrypts each notification to
  its own push key, so Vercel and Google carry the time but cannot read the
  unit or the place.

## How the alerts work

1. The phone seals the notification (`mdSeal`, RFC 8291, the same sealing as
   `api/_webpush.js`) and posts it with the time to `api/my-day.js`.
2. `api/my-day.js` (members only, to the member's own phone only, 120 alerts a
   day) signs the sealed message with a key made from
   `VAPID_PRIVATE_KEY` and hands it to **Google Cloud Tasks** (`api/_timer.js`), in the
   Hub's own Firebase project, to bring back at that time. Vercel's free plan
   runs a timed job once a day, which can't do this.
3. Google posts it back. Our own signature must match and the time must be
   right, or it is refused. Then it goes out with the Hub's usual push keys.
4. The phone names each alert with a long random label and stores it before it
   asks (`ih_myDayAlerts`), so a moved, deleted or checked-off case is
   cancelled even if the answer got lost, and nobody else can cancel it.

Google holds a task for 30 days at most, so later cases get their alert the
next time the Hub is opened closer to the day. The first million operations a
month are free; 41 phones with 7 cases every day would use about 26,000.

Version 1 went live with QStash (Upstash) as the timer, never switched on. Jose
asked the same day for a way without another service, and picked this one
(2026-12-15). Vercel Queues was looked at too: in beta, and no clear way to
cancel one message.

**Setting it up (once, Jose), in the Google console, project
`language-specialist`:**

1. Turn on the **Cloud Tasks API**.
2. IAM: give the Hub's service account (the row with the role Cloud Datastore
   User) the role **Cloud Tasks Admin**.

No new key: the server signs in with `FIREBASE_SERVICE_ACCOUNT`, asking only
for Cloud Tasks. The queue (`hub-my-day`, us-central1) makes itself. Until
both are done My Day works and says alerts aren't set up yet, and an owner's
bell says which of the two is missing.

**1 to 4 buzzes (Jose, 2026-12-15: "Can we do 4 buzz?", then "Give the
options of 1-4").** Buzzes per alert, under the bell: 1 unless changed, on that
phone and for My Day's alerts only. It travels inside the sealed message (`buzz`), and `sw.js` does
it: Chrome takes a vibration pattern; iPhone takes none (caniuse, read that
day), so the alert is shown that many times, 2 seconds apart, closing the one before.
It stops when the alert is tapped or the Hub is open. Not proven until he tries
it: that iPhone buzzes for each, and that the extra ones go away.

The first alert to a locked iPhone arrived on 2026-12-15 (Jose: "It works").

## The Alerts screen: one card for each source (2026-12-16)

Jose, from his iPhone's screenshots: "It's a little chaotic and disorganized
... Make a clear distinction between the app notification and the calendar
notification." Three things were drawn the same way (a grey label over a row
of pills), with five full-width buttons stacked under them. He picked, from
two mockups, three cards over one tab per source.

- **Hub alert** (blue bell), **Calendar alert** (red calendar), **Your day on
  the Lock Screen** (navy phone): each card has its icon, name, one line on
  who sends it, its own choices and, along its foot, its own action (Send a
  test alert, Your calendar or Add to Calendar, Show it now).
- The Hub card's switch replaces "Turn off alerts for my cases". "Delete all
  my cases" is a quiet red line under the cards: it isn't an alert setting.
- The Calendar card's pills read Off, 5, 10, 15, 30 under "Minutes before
  each case", so all five fit on one line (the Your calendar sheet keeps
  "5 min").
- **Two at once.** With the Hub's alerts on, the calendar subscribed and both
  set to the same minute, the Calendar card says the phone will get two
  alerts at once (Jose's own phone had both at 10). It only warns; nothing is
  changed for him.
- Tabs were turned down: shorter, but the Calendar and Lock Screen settings
  would hide behind them, and a teammate moving fast would never find the
  double buzz.

## The provider in the calendar (2026-12-16)

Jose: "On the calendar, it doesn't show the name of the providers." It was
left out on purpose: a name can't be checked against known words, so a
patient's name misread under the Provider heading would reach the server and
Calendar. Told that, he picked "Add it to the calendar" over "everywhere"
and "leave it out" (the same risk he took for notes).

- An event's title is "Unit · Provider" when the case has one, by Subscribe
  (`SUMMARY`, `api/my-day.js`) and by the Shortcut (`mydCalendarLines`).
- The server drops a provider with a number in it (`feedWho`), as the phone's
  sheet refuses one, and keeps 60 letters at most.
- The Hub's own alerts and the Lock Screen list still leave it out. Calendar's
  own alert (the "Your calendar" choice) shows the event's title, so with
  that on, the provider can show on a locked phone: his calendar, his choice.
- The private-link text on the Subscribe sheet and the guide name the
  provider among what the server keeps.

## Open the Hub here (2026-12-15)

Jose asked for My Day as a Home Screen widget, like his own "Next Assignment"
one. A web app can't make one on iPhone or Android (Apple's widgets come only
from an App Store app's WidgetKit extension), and an app-store app is on the
Hub's "Not building" list. He picked the closest thing instead:

- A switch at the bottom of My Day, **Open the Hub here**, "On days you have
  cases". On, the Hub starts on My Day when today has at least one case
  (`mydStartsHere`, read once in index.html's Init); otherwise it starts on
  Home. Stored as `start` in `ih_myDay`, on that phone only.
- A tapped notification or a guide link (`?open=`, `?guide=`) still wins.
- Only on a fresh start. A Hub that was still open in the background comes
  back where it was left: jumping screens on return could throw away a half
  typed message.
- Notion's "Open on start" and Todoist's "Home view" open on one chosen
  screen every day. Ours opens on My Day only on a working day, so a day off
  still starts on Home.

## Your day on the Lock Screen (2026-12-16)

Jose: "Having to open the hub to see the schedule is annoying." A Hub widget
is impossible (see above). He picked, from four options, a morning list plus
an optional "Add to Calendar" ("I like calendar but more as an option to
add"). Plan OK'd the same day ("Build it"). Left for later: Reminders through an Apple Shortcut, and his Claude
widget reading My Day (needs a copy of the cases online).

**1. Morning list.** A switch under the bell's settings, "Your day each
morning", with **Send it at**, a time picker: any time of day, 6:30 AM until changed
(Jose, 2026-12-16: "give the option to when to send the notification"; it
first had five fixed times, 6:00 to 8:00).
On a day with cases, at that time, one notification lists the day:
title "Today: 3 cases", body one line a case ("3:00 PM Phys Rehab, Sanzari").
A tap opens My Day. No day, no notification.

- Built on the case alerts, nothing new on the server: `mydSyncOnce` adds one
  wanted item per day with cases (`day-<ms>`), its fingerprint the day's
  list, so adding, moving or deleting a case seals that morning's list again
  and cancels the old one. It is never stale while the change was made in
  this Hub: the list only changes in the Hub.
- Sealed on the phone like the alerts: the server sees a time only. The
  provider is left out, as in the alerts. One buzz, whatever the case alerts
  use. Its `tag` is per day, so a re-sent one replaces the old one.
- A case already started or done by the morning time is still listed (it is
  the day's list); a case added after the morning time gets no list that day.
- `until` is the morning time plus 55 minutes (`MYD_MORNING_LATE`):
  api/my-day.js takes an `until` at most an hour after `at`, so a list held
  up longer than that is dropped as late, not sent at noon.
- Review (2026-12-16) fixes: a list due within 30 seconds, or sent and not
  yet late, is never cancelled by a sync (`send` in its entry), or opening
  the Hub at 6:29:45 cancelled 6:30's list; a new time is kept once the
  picker settles (800 ms), since it seals every day again; the sheet isn't
  redrawn while the picker has focus. iPhone shows about 4 lines of a
  notification until it is held open.
- Off unless turned on, on each phone. Works with the case alerts off too.
- Code: `mydMorningAt`, `mydMorningList`, `mydMorningMessage`, the `day-`
  entries in `mydSyncOnce`; the switch and the picker in `mydOpenAlerts`, `mydSetMorningAt` (a cleared
  picker keeps the old time).

**2. Add to Calendar.** A button under My Day's day list, on a day with cases.

- **iPhone (2026-12-16, after Jose's first try):** the share sheet offers no
  Calendar for a calendar file (his screenshot: AirDrop, Messages, Mail,
  Save to Files), and guides disagree on whether Files shows "Add All". He
  asked for "a better and easier way" and picked, from four, a one-tap Apple
  Shortcut. The Hub opens `shortcuts://run-shortcut?name=Hub%20to%20Calendar&input=text&text=...`
  (Apple's documented form, support.apple.com/guide/shortcuts/apd624386f42/ios)
  with one JSON line per case still to come, on every day: `title` (unit),
  `start`, `end` ("December 16, 2026 3:00 PM"), `place`. The title carries the
  provider when there is one ("Peds Oncology · Robles", see "The provider in
  the calendar"). Nothing checked off. The Shortcut finds the events in the next 365 days in the
  Interpreter Hub calendar, removes them, then adds one event per line there
  (see below for why a calendar of its own). So a tap is a full resend: edits and deleted cases are followed.
  The text goes from the Hub to the Shortcuts app on the phone; no server.
- The first tap shows the steps; "It's set up. Send my cases" remembers that
  (`calendarReady` in `ih_myDay`) and sends. Since 2b, the Shortcut is
  "Use a Shortcut instead" on the Add to Calendar sheet.
- **What Jose's iPhone taught (2026-12-16, same day):** the Shortcut, built
  with the Shortcuts app's own "describe a shortcut" help and fixed by hand,
  added the events, but its Find never matched them, so every tap doubled the
  calendar. "Notes contains Added by the Interpreter Hub" found nothing;
  "Start Date is after (Current Date)" with "Calendar is Interpreter Hub"
  found nothing either (calendar permission was not it: Shortcuts isn't
  even on that Settings list). "Start Date is in the next 365 days" plus
  "Calendar is Interpreter Hub" found the 14 copies, and two taps in a row
  gave each case once. So the events go in a calendar of their own, named
  `MYD_CALENDAR`, "Interpreter Hub". Removing a Find line in the editor
  resets the last one left to "in the next 7 days" across every calendar:
  add a line first, never run it with one line.
- **Shared by link** (`MYD_SHORTCUT_LINK`, Jose's iCloud link). The sheet's
  three steps: add a calendar named Interpreter Hub, Get the Shortcut, Send
  my cases. Read from the shared file: Find stores the calendar by its name
  (so on another phone it matches their Interpreter Hub calendar, and none
  if they have none); Add New Event stores Jose's calendar's id and its
  name, and it is not proven whether another phone falls back to the name or
  to its default calendar. If it is the default, that teammate gets
  doubles on every tap; then add an import question for the calendar.
  iPhone asks before each delete and lists the events, which is the safety
  net: the guide says to check they're Hub cases. One teammate tries it
  before the team is told.
- Other phones and computers got the shown day as a downloaded calendar file
  (`mydIcs`) until 2b replaced it with the subscription everywhere.
- **Proven on Jose's iPhone (2026-12-16):** the Home Screen Hub opens the
  Shortcuts app by its link; Shortcuts reads "December 16, 2026 3:00 PM" as
  a date; a second tap gives each case once. Remove Events asks before it
  deletes. The Shortcuts app stays open after; there is no way back to a
  Home Screen app, so the person swipes back. **Not proven:** a teammate's
  phone (see "Shared by link").
- The Interpreter Hub calendar lives in the account the person makes it in
  (iCloud by default) and holds the unit, place and time; the guide says so.

**2b. The calendar that updates itself (2026-12-16, same day).** Jose:
"others will use this as well so it has to be automatic and easy." The
Shortcut updates only on a tap, a web app can't start a Shortcut by itself,
and a Shortcut can't read the Hub's cases. He picked a calendar
subscription knowing the trade: the server now keeps each person's list
readable (unit, place, times), where My Day had kept it sealed.

- **What others do:** Google Calendar's "secret address in iCal format"
  ("only you should know" it, with Reset); When I Work and Sling give a
  link per person and say the calendar app decides when to update, "from
  several minutes to several hours". Ours: one tap from the app, only the
  person's own cases, Stop truly deletes, an untouched list goes in 45 days.
- **Phone** (`features/my-day.js`, "The calendar that updates itself"):
  "Add to Calendar" (under the day, and under the bell) opens one sheet.
  **Subscribe** makes a 32-byte random token (`feedToken` in `ih_myDay`),
  sends the list, then opens `webcal://<host>/api/my-day?feed=<token>`
  (Android: Google Calendar's `?cid=` page). **Copy the link** with the
  Calendar app's own steps if nothing opens. On: "Your calendar", last sent,
  Subscribe again, Make a new private link (stops the old one), Stop the
  calendar (deletes it on the server). Each change sends the whole list
  1 s later, once (`mydFeedSoon`, `mydFeedSync`), or at once when the Hub
  is left before then (`mydFeedLeaving`, on hiding the page, as a keepalive
  request: iPhone freezes a Home Screen app and its timers when you switch
  away, so a change made just before checking Calendar used to wait until
  the Hub was opened again; Jose, 2026-12-17, "takes a while to sync"); a case marked "didn't
  happen" is left out; opening the Hub sends it again only if it changed,
  failed, or is a week old (`feedSig`, `feedBehind`, `feedAt`).
- **Server** (`api/my-day.js`): `POST {kind:'feed'|'feed-stop', token,
  cases}` behind the team lock (and 400 a day); `GET ?feed=` with no
  sign-in, since Calendar apps can't sign in. Kept in
  `my-day-feeds/{sha256 of the token}` with the service login; the rules
  refuse every phone. Only id, time, length, unit, place, provider and the note are stored, 300
  cases, two days back to 400 ahead. The feed is iCalendar: New York times with their daylight-time rules (UTC until 2026-12-17, when iPhone's extra "4 PM – 5 PM (GMT)" line on every event showed in Jose's screenshot; the hour that happens twice when the clocks go back stays UTC, since a calendar can't tell which is meant),
  75-byte lines, the calendar named "My Day", REFRESH-INTERVAL and
  X-PUBLISHED-TTL of 15 minutes (a hint; whether iPhone honours it is not
  known), the "Not the official HMH schedule" note, no alarm.
  An unknown token gets an empty calendar; a database error gets a 503, so
  Calendar keeps what it had. The push keys and the timer aren't needed.
- **The Shortcut stays** as "Use a Shortcut instead" (iPhone) for anyone who
  wants the server to keep nothing. Using both shows every case twice; the
  sheet says so to someone who had the Shortcut. The plan had it as an
  "update right now" button beside the subscription, which would double
  every case in two calendars, so it's an alternative instead.
- **Races closed (independent review):** Stop and a new link cancel the
  waiting upload, wait for one under way, and forget the link on the phone
  before asking the server to delete it (`mydFeedForget`); a delete that
  doesn't arrive waits in `feedDrop`. A tap of Subscribe waits for an upload
  under way rather than failing. The 45-day delete only happens if nobody
  saved the list since it was read (a Firestore precondition).
- **Known, accepted:** the feed address has no rate limit of its own (a
  wrong token reads nothing; a right one is that person's); the token is in
  the address, so Vercel's request logs may hold it; a calendar with no
  cases has no events, which Apple accepts.
- **Calendar alert (2026-12-16, same evening).** Jose: interpreters miss
  the Hub's alerts because a Focus silences them, or one short buzz goes
  unnoticed; he wants "the option of loud alarm or haptic". A web app's
  notification can't be Time Sensitive; Calendar's can. So "Your calendar"
  and the bell's Alerts screen (where Jose looked for it first) both have a
  **Calendar alert** choice (Off, 5, 10, 15, 30 min; `calAlert`, sent
  as `alert`): each event carries a VALARM that many minutes before. Buzz
  only is iPhone's own setting (Sounds and Haptics, Calendar Alerts, None);
  through a Focus, Calendar's Time Sensitive; the subscription's Event
  Alerts must be on (Jose's iPhone, 2026-12-16; older iPhones call it Remove
  Alerts, off). Default Off, so nobody gets two alerts unasked.
- **The alert showed but never rang (2026-12-17).** Jose's iPhone: the My Day
  event showed its Alert line, an ordinary event of his rang, the My Day one
  didn't. No Apple document says why. Each alarm now carries its own ID, the
  same on every send, written as Apple's Calendar writes its own (`UID` and
  `X-WR-ALARMUID` in the VALARM), in case the 15-minute re-read made it a new
  alarm each time. Not proven: a practice case on his phone decides it. A
  **loud alarm** needs the Clock app: a web app can't set one; an automatic
  Shortcut reading the My Day calendar might. Jose tests that first.
- **Still silent (2026-12-21).** The alarm IDs did not fix it: Jose picked
  "shows an Alert line, but nothing pops up or rings". On his iPhone My Day's
  Event Alerts is on (his screenshot) and the subscription is not under
  iCloud (his answer). The screenshot also shows the phone on Silent, so an
  alert there makes no sound: judge by the Lock Screen. Apple's pages explain
  none of it. Next, a **temporary practice calendar**,
  `GET /api/my-day?practice=<UTC time, 20261222T2300Z>` (`practiceCalendar`):
  eight made-up events 5 minutes apart, each alerting 5 minutes before,
  each written differently: 1 as today, 2 no alarm IDs, 3 a sound alarm, 4 a
  clock time instead of "5 minutes before", 5 the event in UTC, 6 looks
  changed on every read, 7 the plainest, 8 as today but added 90 minutes
  before the first (subscribe earlier than that). An ordinary event the same
  hour is the control. Some ring: write the real feed that way. All but 8:
  events added after subscribing don't ring. None: iPhone isn't ringing this
  subscription at all, so the Calendar alert can't be promised. Delete it once
  the answer is written here.
- **What the practice calendar showed (2026-12-21), and the Shortcut picked.**
  Subscribed on the phone, not in iCloud. First run (5 PM): nothing showed,
  his own ordinary event included, so it proves nothing. Second run (8 PM):
  his own event alerted; Test 1 did not, but it may have been added after its
  alert was due. He did not report on Tests 2 to 8. Calendar's notification
  settings are all on (his screenshots), and he has no Apple Watch. Jose then
  chose: "Let's do the shortcut instead", since it makes ordinary events.
  Read from the shared copy: its Add New Event has Alert set to None, so it
  never set one. He changes that on his iPhone and tries a practice case
  first. If it alerts: his new iCloud link goes in `MYD_SHORTCUT_LINK`, the
  Shortcut is offered while subscribed too (today only after Stop the
  calendar), the Alerts screen and the guide stop promising the
  subscription's alert, and the practice code goes. The cost: it updates only
  on a tap, so a moved or deleted case keeps its old alert until the next one.
- **iCloud or the phone (2026-12-17).** iOS 26's Add Subscription
  Calendar sheet asks for an Account, iCloud by default. Apple's pages don't
  say how often either refreshes. With iCloud, Apple's servers fetch the
  feed and the phone can't make them hurry; on the phone, it fetches the
  feed itself. Advised the phone for speed; Jose times a change to compare.
- **Not proven, Jose tries it first:** that the Home Screen Hub hands a
  webcal link to Calendar's "Subscribe" question; how long iPhone takes to
  show a change; whether Google Calendar's `?cid=` page subscribes from a
  phone. That time decides whether the Shortcut goes.
- **Who can read a list:** anyone holding that person's link, and the
  Firebase project's owner. Not teammates. The privacy check that refuses
  names and record numbers (rooms since 2026-12-18 are allowed) runs before a case is saved, so the list
  holds what My Day shows.

**3. Kept up to date, the whole day or the next case (2026-12-16).** Jose: "the option ... to see the whole schedule or the next case.
Again, I want the user to have the option to do this." He picked "Silent update
after each case" over a swap at each case alert (needs case alerts on) and a
morning-only style (where "next case" would always be the first).

- The switch is renamed **Your day on the Lock Screen** (`s.morning`, the same
  setting, so a phone that had it on keeps it). Under it, **Show**: **Whole day**
  or **Next case only** (`s.lockShow`, `'day'` until changed, on that phone).
- The morning notification still comes at **Send it at**, with its sound. Then
  at each case's end (after the morning time) the same notification is replaced,
  quietly, with what's left: Whole day "Today: 2 cases left" and one line a case
  still ahead; Next case "Next: 2:00 PM Oncology", "John Theurer Fl 4, 1h. Then 1
  more today." (or "Last case today."). After the last one: "Your day is done",
  "4 cases today. Nothing left." A case counts as ahead until it starts.
- Each update is one more sealed item through the same timer (`upd-<day>-<ms>`
  in `mydSyncOnce`, until 15 minutes after, `MYD_UPDATE_LATE`); its fingerprint
  is its own words, so a change seals again only the ones that read differently.
- **Today and tomorrow only** (`MYD_UPDATE_DAYS`): the server takes 120 items a
  day from a phone, and a week of 7 cases a day with edits would pass that.
  Later days get theirs when the Hub is opened closer to the day; their morning
  one is set up to 29 days ahead as before.
- **How the worker replaces it** (`sw.js`, `push`): MDN's compatibility data
  (v8.1.13, read 2026-12-16) says iPhone has no `tag`, `renotify`,
  `requireInteraction` or `actions`, and has `silent` from iOS 16.6, `data`,
  `getNotifications` and `close` from 16.4. So the message carries `day` and
  `quiet`; the worker shows the new one (`silent`, no `renotify` when quiet),
  then closes the older ones with that `data.day`. Chrome replaces by tag
  anyway. Only a My Day message can ask for this.
- **The cold review (2026-12-16) fixes:** a case checked off early by hand keeps
  its update time and counts as done (it had dropped out, so "Next" could stay on
  a finished case all afternoon); a new day closes earlier days' notifications;
  each message carries `due` (when it was meant to come), and one that arrives
  after a later one (a phone that was offline) is shown quietly and closed at
  once, since a push must show something; "Alerts are behind" no longer shows for
  a Lock Screen item already on its way.
- **Left, its risk known:** the server's 120 a day. Switching Show seals again
  every morning one up to 29 days ahead (their words differ), about 30 on a busy
  month, and a phone that had the old setting seals its mornings once more on
  its first sync. Hitting 120 cancels the old ones before the new are refused, so
  that day's Lock Screen items and alerts are gone until the next day. In
  **Later** (`docs/PLAN.md`).
- **Not proven until Jose's iPhone shows it**: that the old one goes away, and
  that an update makes no sound.
- **After Jose's first try (2026-12-16):** he picked the minute he was in
  (6:46 at 6:46) and nothing came: a time under 30 seconds away is booked for
  the next day, and the toast said only "will come at 6:46 AM". Now the line
  under the picker and the toast say when the next one really comes
  (`mydMorningNext`: "Next one: tomorrow at 6:46 AM (today's 6:46 AM has
  passed)."). **Show it now** (`mydLockNow`) sends today's notification as it
  stands, with its sound, in about 15 seconds, the same sealed way as "Send a
  test alert"; it carries `due` = now, so the next update replaces it. And the
  picker ran past the sheet's right edge on his iPhone: My Day's date and time
  boxes now take the plain look at the field's width (`app.css`, measured in
  Chrome; iPhone not proven).
- **Compact lines** (Jose's Lock Screen, 2026-12-16: 8 cases at "Reuten Clinic
  Outpatient Pediatric Oncology" showed 2 before iPhone cut it off; "Compact
  lines"). In Whole day, a case's place is written only when it differs from
  the last place written; the rest is time and unit.
- **When: Each morning or Only when I tap** (Jose, 2026-12-16: "I want the
  ability to just send it to the lock screen without a timer"; he picked a
  choice over dropping the time). `s.morningAuto` (true until changed). Only
  when I tap: no morning one is set and the picker is hidden; **Show it now**
  (now right away, not after 15 seconds) puts today's on the Lock Screen and
  stores the day (`s.lockDay`), which starts that day's quiet updates; another
  day stays quiet until tapped (`mydLockToday`). The tap's answer is a toast:
  the sync that follows redraws the sheet.
- **Not in this version**: a button on the notification to switch between the
  two (iPhone allows none on a web app's notifications), a notification that
  can't be swiped away, and Apple's Live Activities (App Store apps only).
- Code: `mydLockMessage`, `mydMorningMessage`, `mydUpdateMessage`,
  `mydUpdateTimes`, `mydLockShow`, `mydSetLockShow`.

**What others do.** Android's own notifications buzz "only the first time the
notification appears and not for later updates" when asked (`setOnlyAlertOnce`,
developer.android.com/develop/ui/views/notifications/build-notification), and an
expanded list shows "only the first six" lines (developer.android.com/develop/ui/views/notifications/expanded).
Ours copies both: quiet updates, and the next case first. When I Work gives each worker a calendar link the phone
checks on its own schedule ("several minutes to several hours", their help
page, help.wheniwork.com/articles/calendar-sync-iphoneipad); that needs the
schedule online at an address, which My Day never puts there. Google
Calendar's "Daily agenda" is an email at a fixed early hour. Ours: the list
on the Lock Screen, at the person's time, and nothing readable online.

**Not in this version:** a calendar link that updates itself, Reminders,
the Claude widget, a list for tomorrow sent the night before.

## On every phone signed in as you (2026-12-16)

Jose: "I want my day to sync up within profiles so that every phone with the
same email can get the same schedule sync." It was under "Not in this
version", and the rule was "never in `account-sync`"; he chose it now, and
chose to sync the provider too after being told the risk, and later the
free-text note ("Sync notes too", over keeping it on each phone): if the agency's
table ever puts a patient's name under the Provider heading and the reader
keeps it, or a patient detail is typed in a note, it sits in his account's
record in Firestore
(`account-sync/{account}`, readable only by that account), not only on one
phone. (The calendar feed has carried the provider too since the same day,
his pick, #332.)

- **For:** anyone signed in with their email (Your account) on two devices,
  or moving to a new phone. A phone not signed in works as before.
- **What travels:** each case (time, length, unit, place, provider, note,
  done or "didn't happen"), the cases deleted, and the words taught with "It's a unit
  or building", so the second phone doesn't ask again. **What stays on each
  phone:** alert settings (lead, buzzes, Lock Screen list and time), "Open
  the Hub here", the calendar link, the Shortcut, the hidden Home card. Each
  phone books its own alerts for the shared cases if its alerts are on.
- **How** (`features/account-sync.js`, `SYNC_VIEW` and
  `ACCT_SYNC_MERGE.ih_myDay`): the same account sync as practice and
  settings, one more field; nothing to paste in the console (the rule allows
  40 fields). `ih_myDay` is synced through a view, so only the part above
  leaves the phone and an arriving copy keeps the phone's own fields. When it
  syncs: opening the Hub, coming back to it, and every 2 minutes after a
  change; Sync now on More's account card.
- **Edits and deletes carry a time** (`mydStamp`, called by `mydSave`): a
  new or changed case gets `ed` (an unchanged one keeps its own); a deleted
  one goes into `gone` as [deleted at, its own time], kept 45 days after the
  delete and until 14 days after the case's day, so a case months ahead can't
  come back. The join: per case, the later edit wins; a case deleted at or
  after its last edit stays deleted (one edited after the delete comes back).
  "Delete all my cases" stamps `casesCleared` and `learnedCleared`, so every
  case and taught word from before it goes on every phone, including one
  another phone added that this one hadn't seen yet. The same word taught on
  both phones keeps the later one. Same answer whichever phone joins, and
  joining again changes nothing.
- **Settings changed across a wait** (turning alerts on waits for the
  permission; "Show it now" for the server): the change is made again after
  the wait, since a sync landing meanwhile rewrites `ih_myDay`.
- **After cases arrive** (`syncRefresh`): My Day and Home's card redraw, the
  phone's alerts are booked again, and its calendar is sent if it has one.
- **Wording:** "Your own reminders, on every phone signed in as you" at the
  bottom of My Day, and Delete all asks about every phone.
- **Known, accepted:** no live link between two phones open at once (as for
  the rest of the account); a phone that hasn't opened since a case was
  deleted elsewhere still buzzes for it, because its alert was booked from
  its own copy; phone clocks set far apart could pick the wrong "later" edit.
- **Others:** Things 3's sync tells an open device "instantly" and says
  conflicts "resolve automatically" to "a shared consensus"
  (culturedcode.com/things/cloud); Structured needs "the same email address"
  on all devices and has a "Sync now" button
  (help.structured.app/en/articles/1684610); Apple Reminders needs "the same
  Apple Account on each device" (support.apple.com/guide/icloud/mmbf52194b5a).
  None of the three says what happens to a deleted item or to reminders on
  each device; ours says both. Instant updates like Things' would need a live
  database link on every phone: Later, if the wait bothers anyone.

## Notes on a case (2026-12-16)

Jose, from his iPhone's view of a My Day event: "a detail section for Interp to
be able to write whatever they want and for it to show on the detail section of
the calendar."

- **His decision, after the risk.** He was told it crosses "No patient
  information, ever": a free-text box is the first place a patient's name, room
  or record number gets typed, and with a subscribed calendar it is kept on the
  server (`my-day-feeds`) and sits in Calendar. Offered: a note with the place
  field's check (numbers refused, unknown capitalised words asked about), a
  note kept on the phone only, or a pick list. He chose **"Free text, no
  check"**. So nothing checks a note; one line under the box says "Shows in
  your calendar too. Leave patient details out." (a reminder, not a check).
- **Phone** (`features/my-day.js`): **Notes** under Provider in the case sheet,
  a box of 500 letters at most, line breaks kept (two at most in a row), spaces
  tidied (`mydNoteText`, `MYD_NOTE`). Saved as `note` in `ih_myDay`. On My Day
  the next case's sign shows it on one line, cut with "...", and so does a
  case's row in the list (`.myd-casenote`); not on Home's card. A case read
  again from a screenshot at the same time keeps its note (`mydMerge`); a
  screenshot case that a new screenshot moves or leaves out is replaced, note
  and all, as its other details always were (found by the review, left as is). Not read from a
  screenshot.
- **Calendar** (`api/my-day.js`): `feedCases` keeps `note` (`feedNote`, the same
  tidying, 500); `feedCalendar` puts it first in DESCRIPTION, line breaks as
  `\n`, then a blank line and the "Not the official HMH schedule" line. A case
  without a note keeps the Details it had.
- **Never:** in the Hub's alerts, the Lock Screen notification, Calendar's alarm
  text (VALARM is unit and place), the Shortcut (Jose's Shortcut would need a
  change to use it; Later), Dr. Smiley. It does go to `account-sync` when
  signed in with an email (Jose, 2026-12-16, asked after the risk: "Sync
  notes too"; "On every phone signed in as you").
- **What others do:** not compared this time (the look-up was stopped before
  it reported).

## The video (2026-12-16)

A minute and a half (95 s) that explains My Day, made in code in
`promo/my-day/` (its `SCRIPT.md` has every claim and how it is made). Two
cuts of one video: a wide one for a meeting screen (not in the app), and a
tall one (720 x 1280, 5 MB, `media/my-day.mp4`, still `media/my-day.jpg`)
that the app plays, since the Hub is used on a phone held upright and the
player's frame is tall.

- **Where:** the (i) at the right of My Day's title (`.myd-info`, 44px to
  tap, drawn at `--ic-row`, in `--accent`), and the guide's answer "Is there
  a video that explains My Day?", with a "New lately" card.
- **The player** is the one the 1-minute video uses (`promoPlayer`): play,
  seek, sound, full screen with an X. Only the Hub's own video (the tour
  with Fabiola) stills Home's Watch card; this one doesn't.
- **What's in it:** the app's own screens with invented cases; the email's
  patient columns are grey bars, never words. A made narrator (ElevenLabs,
  on Jose's plan; allowed in a video, the raw clips are not in the repo).
- **It says what "On every phone signed in as you" says**: signed in with
  your email the cases are on every phone you use, not signed in they stay
  on that phone, and teammates never see them. (Its first draft, made the
  same day before #334, said "lives on your phone".)
- **Kept current by hand.** A change to My Day that the video shows wrong
  means drawing it again (`promo/my-day/SCRIPT.md`, "Making it").
- `media/` is never cached by `sw.js`, so the video needs a connection.
- **What others do:** not compared; it reuses the Hub's own video answer.

## The day in clock order (2026-12-17)

Jose: "Make my day more useful and beautiful". From four pictures of a
mock-up he picked the new look (the timeline, the week and the day's sums)
and left out a link from a case to the Hub's briefing (it is under Later in
`docs/PLAN.md`).

**What it does.** Under the sign, one card holds the day:

- **The title and the day's sums**: "Today, 3 of 7 left", and under it "6h of
  interpreting · done by 4:45 PM" ("ended" once every case is over). A case
  that is over and did not happen is left out of the sums; one marked Not
  done and then made longer is running again, and counts. "Done by" is the
  end of the last case still to finish: one checked off ahead of its time
  does not hold the day open. When every case is checked off before the last
  one's time, only the hours are said: "ended 6:00 PM" at noon would not be
  true. Beside Today a long title takes two
  lines; it breaks between its two parts ("Wed, Dec 23," and "4 cases"),
  never inside one, and the sums keep their 6px under its last line.
- **The week**: seven days, Sunday to Saturday, of the week the shown day is
  in. A dot under a day with cases (green once all of them are over), a ring
  round today, the shown day filled navy. A tap shows that day. The two
  arrows still step one day; **Today** appears beside them on any other day
  and comes back.
- **The timeline**: every case of the day in clock order, the next one
  included (it is on the sign too), each with its check on one line down the
  card. Before, finished cases dropped to the bottom and the next case was
  left out, so the list was never the day in order.
  - Finished cases stay in their place, in grey with a green check. On
    today, when two or more at the start of the day began and are over, and
    a case is still ahead, they fold into one line ("3 done · 8:00 – 11:30
    AM", or "3 earlier" when one of them is marked Not done); a tap opens
    and shuts it (`MYD.unfold`, in memory only). Its hours break only after
    the dash, so on a 320px phone "10:00 AM –" and "12:30 PM" take two lines
    instead of running under the arrow. Another day, and today once
    nothing is ahead, shows every case. A case checked ahead of its time
    keeps its place: it is never folded.
  - **Now**: on today, a line with the time above the first case that has
    not begun (one checked ahead of its time included, so "9:00 ✓" never
    stands above "8:00 Now"). While a case runs there is no line: that case
    says **Now** and its ring is green. The next case says **Next**.
  - **Between two cases**: the free time ("15 min gap"; from an hour up, "1h
    30m gap · until 1:00 PM"), a tight move in red with the building to get
    to ("No gap · to Sanzari"), **Overlaps**. The rules are the ones the list
    had (`mydNote`): free time from 15 minutes, a tight move only between
    two different buildings. A Now line takes the place of the free time it
    stands in. Each is drawn right above the second case. Free time and a
    tight move go above any cases checked off by hand that stand directly
    before it, the finished start of the day aside: those take no more time
    (`mydNote` does not count them), so the free time runs past them, and
    "3h gap · until 6:00 PM" under a checked 5:00 case would read wrong.
    That holds for a case checked ahead of its time and for one checked off
    while an earlier case still runs. A clash stays directly above the case
    that overlaps. Of two cases that start together only the second is said
    to overlap, so the clash is said once, between the two.
  - **A case's words**: the place wraps like any words and the provider's
    name breaks whole, so the dot between them can end a line and never
    starts one.
- **A day with nothing on it** says so, with the two ways to fill it.

**Who it's for.** The interpreter between two assignments, one hand on the
phone: where am I in the day, what is next, how long do I have to get there.

**It does not**, in this version: swipe between weeks, move a case by
dragging it, show walking times or a map, or link a case to the Hub's
briefing. Alerts, the Lock Screen list, the calendar, the screenshot reader
and Home's card are untouched. The hour strip that stood between the sign and
the list is gone: the timeline says the same thing with words on it.

**What it costs.** The card is taller, since each gap has its own line: about
a third more to scroll on a full morning. The check moved from the right edge
to the line. The next case shows twice.

**How others do it** (their own help pages, read 2026-12-17). Structured: a
row of dates to tap, swiped by the week
(help.structured.app/en/articles/380546). Google Calendar: a Schedule list by
day and, on Android, "Jump to today"
(support.google.com/calendar/answer/6110849). Fantastical: colour dots on the
days that have events (flexibits.com/fantastical-ios/help/calendar-views).
The week row and Today are theirs. None of those pages says how gaps,
finished items or the current time are drawn, so the timeline is ours and the
least proven part.

**Made of.** `mydBody`, `mydSum`, `mydWeek`, `mydTimeline`, `mydRow`,
`mydFold`, `mydGoDay` (`features/my-day.js`); what stands between two cases
is still `mydNote`. Three lengths on `.myd-list` place the line (`app.css`).
Every redraw (a tap, a day change, the minute) keeps the keyboard on the
control it was on (`mydRefresh`, through `mydRedraw`), found again by where
it is (the sign, the head, the week, the cases), which button it is and what
it does, not by counting buttons: the list's buttons come and go as cases
fold, and Today comes and goes before the arrows. When that control is gone:
on the sign, the sign's same button (Done, now the next case's); in the
list, the fold its case went into; Today, that day in the week. When nothing
like it is left (+15 after its case; a case's check after the list moved on
to another day), the keyboard goes to the sign's own button or to the list's
title (`tabindex="-1"`, with the card's ring round its words: the title's box
is as wide as its words and 22px a line, its room above, below and to the
right is margin), never to the button that now
stands where the old one stood: that one may check another case. Home's card
keeps the keyboard the same way (it used to drop it to the page at every
redraw).

**Checked by** `tests/suites/my-day.cjs` (the browser: the look, the taps,
the keyboard, the widths) and `tests/suites/my-day-order.mjs` (no browser, so
it runs on every change: the order of the lines on days written out by hand
and on 8,000 made-up ones, each drawn folded and opened; every one must keep
the rules and be, line for line, what the rules give when written out a
second time in the suite). Fourteen of the fixes (the keyboard's hand-over,
the free time's place, the sums, the fold's hours, the place and its dot, the
title's ring) were each taken out again to see their check fail, and 28
one-line changes of the logic each fail the second suite.

**Measured (2026-12-17, test browser).** A day of the week row is 50px wide
by 56 on a 393px phone, 45px on a 360px one, and 41px on a 320px one, where
the row takes the card's whole width: the one control under 44px in one
direction. The widest time, "10:30 AM", is 70.02px wide, as wide as its 70px
column, so the time's box takes 4px more from the card's padding and the
time stays 16px clear of its check. The widest date the title can show, "Wed,
May 20,", is 109.2px; beside Today and the arrows the title has 174px on a
393px phone, 141px on a 360px one, and 113px on a 320px one, where Today
gives up its side room for it. With the keyboard's ring on the title,
Today takes 6px of that room (so the ring ends 1px before the pill): the ring
is then 10px inside the card's top edge, 8px inside its left edge and 1px
above the sums' line, 32px tall on one line and 54px on two. The two widest
dates of the coming year ("Wed, May 26,", 108.8px) are then 1.5px wider than
the 107.3px left on a 320px phone and run that far into the ring's 2px of
air; they do not break. Every check, the Now dot and the fold's check sit on the line to
within half a pixel at 393px, 360px, 320px and on a desktop, light and dark.
Text on its ground is 4.5:1 or more everywhere but one: the red of a tight
move on its pink well is 4.19:1 in the light theme. That pair is the Hub's
own (`--danger` on `--danger-soft`, 23 places); it is under Later in
`docs/PLAN.md`, since changing the color changes all of them.

## Others we looked at (2026-12-15)

Interpreter apps in the App Store (AMN Interpreter Scheduler, FluentWorks)
show only the jobs their own agency sends. Structured, a day planner, has the
timeline this borrows, and lists customised notifications under its paid plan.
None knows units, buildings or a tight move between two of them.

## Not in this version

The iPhone widget reading My Day (it would need a readable copy online; Jose
decides after the alerts are proven; "Open the Hub here" stands in for now), cases shared with another person, an instant update between two phones open at once, repeating
cases, walking times, a swipe between weeks, moving a case by dragging it, a
link from a case to the Hub's briefing (offered 2026-12-17, not picked), a
link to the hospital's scheduling system, and patient or room details, which
will never be added.
