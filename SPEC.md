# SPEC: HUMC Interpreter Hub

Drafted from the code and docs on 2026-11-10. Gaps marked TO FILL for Jose.

Sources: `CLAUDE.md`, `AGENTS.md`, `docs/PLAN.md`. Detail: `docs/features/`.

## What it is and who it's for

A Spanish/English medical-interpreting tool, an installable web app (PWA),
live at https://interp-six.vercel.app.

**Real users: the interpreter team at Hackensack University Medical Center
(Hackensack Meridian Health)**, about 41 phones in the team (`AGENTS.md`,
"Who this is for", 2026-11-07), split into North and South regions. Jose Vazquez,
staff medical interpreter, owns and directs it. Owners and admins run team
access and titles.

What the team needs:
- Find the right term fast, one-handed, on a phone, between assignments.
- Prep for an appointment with a doctor they don't know.
- Study for the CoreCHI exam and keep skills sharp (traps, sound-alikes,
  memory for consecutive interpreting).
- Share what the team knows: terms, doctor tips, chat, CE events.
- Keep working on weak hospital Wi-Fi or no signal.
- TO FILL: what the team says it needs most. Check big plans with them.

## Features

Each "Done when" is drafted from what the code does today. TO FILL: Jose
confirms or rewrites them.

**Glossary (domains and terms).** Domains as colour tiles, subgroups,
slang, search without accents, add, fix, history, recently deleted,
attachments, CSV export and import, print. One Firestore doc per term.
- Done when: an interpreter finds a term in a few taps, hears it out loud,
  and a fix they save shows on every teammate's phone.

**Translate.** Short text in, a Claude rendering out (`api/translate.js`).
- Done when: a user gets a usable rendering of a short text and sees when
  not to rely on it.

**Look up a term.** A trusted-source search for one term
(`api/term-lookup.js`), cached; entries checked before saving
(`api/term-check.js`).
- Done when: a user gets a sourced explanation of a term not yet in the
  glossary.

**Check link.** A Check button beside a term's Source link (Add / Edit
term, and each Link Directory row) that says whether the address still
opens (`api/link-check.js`, `docs/features/link-check.md`). It never says
a page is safe, stores nothing and never changes a link by itself.
- Done when: an interpreter taps Check and within a few seconds reads
  Opens, Moved (with the new address), Not found or Couldn't tell.

**Doctor Prep and Doctor Directory.** Research on a doctor's specialty
terms (`api/doctor-research.js`), the directory by region and place, a
doctor's page with tabs, team tips, photos, duplicate merge, appointment
prep and appointment mode.
- Done when: before an appointment with an unknown doctor, a user opens a
  page with that doctor's likely terms and the team's tips.

**Ask the Hub (Dr. Smiley).** Questions answered from the glossary and
approved team notes (`api/ask.js`), follow-ups, actions, a memory kept on
the phone, corrections and feedback; Dr. Smiley's face, moods and rank.
- Done when: a user asks a question and gets an answer built from the
  team's own entries, with sources, and can correct it.

**Term Review and knowledge brain.** Spaced review of your terms, checked
Spanish, your own record; a live brain of what you know.
- Done when: a user finishes a review session and sees which terms to
  repeat and their brain grow.

**CoreCHI Practice.** 100 seed questions plus team questions, quizzes,
score trend, Focus next, badges, the HUMC campus that grows with practice.
- Done when: a user finishes a practice quiz, sees their score and what to
  study next.

**Daily Drill.** Three short rounds a day on Home.
- Done when: a user finishes the three rounds and sees their streak.

**False Friends.** 101 entries, Study and Drill, risk filter.
- Done when: a user drills traps and sees which ones they missed.

**Sound-Alikes.** 45 sets, Study with a speaker on every word, Drill by ear.
- Done when: a user hears a sentence and picks the right rendering.
  TO FILL: Jose checks the Spanish (each set marked unchecked until then).

**Dichos.** 20 Spanish sayings (from a teammate's video), each with its
meaning, the English to say and, for a trap, the English pairing that sounds
right and means something else. Four groups, Study, Drill with the trap as
the lure.
- Done when: an interpreter finds a dicho in a few taps, sees the safe
  rendering and the trap to avoid, and drills them ten at a time, every
  trap in every mixed drill as the lure. Doctors say: the same for 23
  English idioms clinicians use, rendered into Spanish, the word-for-word
  Spanish as the trap. Every saying and clinic line plays in a recorded
  natural voice (Mexican Spanish, US English), the phone's own voice only
  when a recording can't load.
  TO FILL: a staff interpreter checks each entry (marked unchecked until then).

**Memory trainer.** 60 practice lines in chunks, speakers beside the ring,
a voice and mic check, auto-marking.
- Done when: a user plays a round, repeats each chunk and gets a score.

**Team Chat.** Channels by region, pins, mentions, attachments, admin and
supervisor tags, announcements, Recent Updates.
- Done when: a message reaches the team and a mention reaches one person.

**Notifications.** Web Push to a closed phone for chat and owners' sends,
the bell and Notifications screen.
- Done when: a user turns them on and a chat message reaches their locked
  phone.

**My Day** (`docs/features/my-day.md`). A personal list of today's cases, on
that phone, or on every phone signed in with the same email (then the cases
are kept in that account; its unit, place, times and notes also go to the
server if the person subscribes a calendar to it): the next one counting down, the gaps between them, a day
filled in from a screenshot the phone reads itself, and an alert before each
case. Not the official HMH schedule, and no patient details (a case's note
is the one field nothing checks: Jose's choice, 2026-12-16; a room number
may be kept in the place: Jose's choice, 2026-12-18).
- Done when (2026-12-18, the agency email's columns): a screenshot of the
  agency email gives each case its unit and place from LS Location split in
  two ("Cancer Center - 92 Second St": unit Cancer Center, place 92 Second
  St; "6 St John - Inpatient Psychiatry": unit Inpatient Psychiatry, place
  6 St John), with the Location / Room # Details column added to the place
  ("92 Second St, Room 210"); record numbers are still left out, and that
  read room saves without "Is there a room number?" (a typed or edited one
  is still asked).
- Done when (the day in clock order, 2026-12-17): My Day lists every case of
  the shown day in clock order, each with its check on one line; on today a
  Now line stands above the first case that has not begun, the free time or a
  tight move ("No gap · to Sanzari") stands between two cases, and two or
  more finished cases at the start fold into one line that a tap opens (while
  a case is still ahead; a case checked ahead of its time keeps its place); a
  tap on a day of the week row shows that day and Today comes back; the day's
  sums stand under the title ("done by" the end of the last case still to
  finish); when the list is drawn again the keyboard stays on the control it
  was on, and if that control is gone it goes to the sign's own button or the
  list's title, never to another case's check.
- Done when (2026-12-16, the video): a tap on the (i) beside My Day's title
  plays the video that explains My Day, over My Day, with sound, and closing
  it is back on My Day.
- Done when (2026-12-16, notes): a note typed on a case shows on My Day under
  that case, and after Subscribe in that event's Details in Calendar above the
  "Not the official HMH schedule" line, with its line breaks; it is in no alert,
  Lock Screen notification or Calendar alarm.
- Done when (the sign, 2026-12-16): during a case the card on Home shows a
  green dot, "In session", the time left as its big number, a bar half way
  along at the half-way point, Done and +15 beside the number without
  covering it on a 320px phone, and a bottom row naming the next case.
- Done when (Open the Hub here, 2026-12-15): with the switch on, the Hub
  starts on My Day on a day with cases and on Home on a day without, and a
  notification or guide link still opens its own screen.
- Done when: an interpreter turns a screenshot of their schedule into today's
  cases without any patient detail being kept or sent, and a notification
  reaches their locked phone 10 minutes before a case.
- Done when (2026-12-15, Jose's agency email): a phone screenshot of the
  agency's assignment email gives every case its right time (AM or PM under
  the time), its length from the Duration column, its unit, place and
  provider, and no case for the phone's own clock.
- Done when (2026-12-16, Jose's second email): each case's place is the
  email's Location columns as written ("Reuten Clinic Outpatient Pediatric
  Oncology"), with no room or record number, its unit the most specific one,
  and the day read when the date is over two lines.
- Done when (2026-12-17, numbers in a place): a place with a number in it
  ("Cardiac Surgery - 1 Link 312") saves after one "Is there a room number?"
  question answered "It's part of the place", and isn't asked again; "It's a
  room" saves it without the number; a record number is still refused.
- Done when (2026-12-16, Lock Screen): with "Your day on the Lock Screen" (first "Your day each morning")
  on, a locked iPhone shows that day's cases in one notification at the
  time they pick, matching the list after any change; and on iPhone, after a
  one-time Shortcut, one tap of "Add to Calendar" puts every case to come in
  Calendar, replacing what it sent before, with nothing sent to a server.
- Done when (2026-12-16, provider in the calendar): a case with a provider
  shows in Calendar as "Unit · Provider", by Subscribe and by the Shortcut;
  the Hub's own alerts and Lock Screen list still leave the provider out.
- Done when (2026-12-16, calendar that updates itself): on iPhone, one tap of
  "Subscribe" puts a "My Day" calendar in Calendar, and a case added,
  changed or deleted in the Hub shows there without opening the Hub again
  (when is iPhone's choice), with nothing on the server but unit, place,
  times and notes (notes since 2026-12-16) under a private link the person can renew or stop. (It replaced
  the one-day calendar file other devices downloaded; the Shortcut stays on
  iPhone as the choice that keeps nothing on the server.)
- Done when (2026-12-16, Calendar alert): on the bell's Alerts screen or "Your calendar", a person picks
  Off, 5, 10, 15 or 30 min, and Calendar itself alerts before each case;
  the guide says how to make it a buzz only and get it through a Focus.
- Done when (2026-12-16, kept up to date): with "Your day on the Lock Screen"
  on, the notification is replaced quietly after each case ends with what's
  left, showing the whole day or only the next case as that person picked, and
  says the day is done after the last case.
- Done when (2026-12-16, every phone): a case added, changed or deleted on one
  phone signed in with an email shows the same on a second phone signed in
  with that email the next time it's opened, a deleted case never comes back,
  and the second phone's calendar link and alert settings are untouched.

**Training and Events.** A daily check of CE feeds (`api/check-events.js`).
- Done when: a new CE event shows in the app within a day of being posted.

**Classes (being built: steps 1 to 4 of 6, the class files, the player, the words into the glossary, the self-check).** A library of mini classes: Jose's slide
decks, watched and heard slide by slide, each slide with its English and
Spanish text readable below it; vocabulary that joins the glossary; a
self-check. First class: LVAD teaching; more to come. `docs/features/classes.md`.
- Done when: an interpreter opens Classes, picks LVAD teaching, watches and
  hears each slide with its English and Spanish text readable on a phone, takes the self-check,
  finds the class words in the glossary and Term Review, and can reopen the
  class with no signal.

**Team access and email sign-in.** Team code, members only, regions;
email code sign-in, one account on every phone, practice and settings
synced, titles by account.
- Done when: a new teammate joins with the code, signs in by email on a
  second phone and finds their practice there.

**Nothing lost by a teammate's phone.** Every delete of a term, doctor,
provider or attachment leaves a copy in Recently deleted; you remove your own
posts, owner phones remove anyone's (`docs/features/deleted-items.md`).
- Done when: a teammate's phone can't remove anyone else's posts or empty the
  bin, even from outside the app, and every deleted term, doctor, provider
  and attachment can be restored.

**Kept-on-the-phone saves** (`docs/features/kept-on-phone-saves.md`; four
steps, Jose's OK 2026-11-26; steps 1 and 2 built: a doctor, a tip and a
doctor's team term; providers, events, chat delete and stalled uploads
planned).
- Done when: with no signal, or on Wi-Fi that is connected but dead, saving
  a doctor, a tip, a team term, a provider or an event, or deleting a chat
  message, answers within 12 seconds, shows on this phone, is counted by
  the unsent badge, and reaches the team when the Hub is next open with a
  signal; a file that can't upload says so within about 20 seconds; and a
  phone holding an old copy never erases a teammate's team term (step 1).
- Not in this version: keeping files on the phone; queueing the domain
  list, doctor merges, CSV imports or Team access; a warning when a
  teammate changed the same doctor meanwhile; sending while the Hub is
  closed.

**3D Body.** Human Atlas in a walled-off frame, 30 bilingual cards.
- Done when: a user taps a body part and reads its card in both languages.

**Documents.** A reference library of blank hospital forms, read page by
page in the photo viewer (zoom, swipe). Only the owner adds (a PDF or
photos, ticked as blank) or removes one. First one: HMH's Spanish advance
directive. `docs/features/documents.md`.
- Done when: a teammate's phone opens More, Documents, taps the advance
  directive and reads all 6 pages with pinch zoom inside the app; only the
  owner sees Add and Remove; a stranger's phone gets nothing.

**User Guide and Code of Ethics.** Questions in plain words, search,
Show me, New lately, the Hub's video (the two-minute tour with Valentina, an AI-made guide,
behind Home's Watch card); the Code of Ethics for reference.
- Done when: every visible feature has an answer a user can find by
  searching their own words.
- Done when (the tour, 2026-12-18; its guide is Valentina, an invented
  AI-made person, since Fabiola asked for her face and voice to come out): a joined phone taps the
  Watch card on Home and the tour plays with sound from the Hub's own
  storage; the film, its still and its portrait are in no file of the
  public repository or the deployed app; with no film in storage the older
  3D film plays in its place, and the card then names that film and no
  guide.

**Home, opening and look.** Hello banner, rails, the Badge in opening,
tool banners, idea credits, HUMC Brain, dark mode, offline with a saved
copy.
- Done when: the app opens on a phone to a usable Home in a few seconds,
  even offline. TO FILL: Jose's target time.
- Done when: a pasted link to the Hub shows a card with its name, a line
  about it and a picture; a wrong address shows the Hub's own "Page not
  found" with a way Home; and a browser tab names the screen it is on.
- Done when: on the opening, tapping the logo or the line under the name
  ("Tap the logo: what the Hub is about · 1 min") plays the 1-minute film
  over it with sound while a tap anywhere else still enters; Enter the Hub
  goes straight to Home and the X goes back; it downloads only on that tap;
  and a phone not in the team is told why instead of a blank
  (`docs/features/hub-tour.md`).

**Screen morph.** A domain tile's pin and name travel into the banner of
the page that opens; the Back button sends them home (2026-11-14, Jose's
pick from the visual options). Step 2: a doctor card's photo and name
travel into the doctor's page, and its back arrow sends them home.
- Done when: tapping a domain tile and then Back shows the pin leave and
  return to its tile on an iPhone, and Back still retraces every step.
- Done when: tapping a doctor card and then the page's back arrow shows the
  photo and name leave and return to the card on an iPhone, with the
  page's own slide-up never playing on top of the flight.

**Check link (planned, not built; plan OK'd 2026-11-25).** A Check button
beside a term's source link, in Add / Edit term and on each Link Directory
row: the Hub's server (`api/link-check.js`) tries to open the address and
answers Opens, Moved, Not found or Couldn't tell, with the page's title.
It never says a page is safe, saves nothing and never changes a link by
itself. `docs/features/link-check.md`.
- Done when: an interpreter taps Check beside a source link and is told
  within about 10 seconds whether it opens, has moved, is not found, or
  could not be checked, with no claim that it is safe.

## Not in v1

From `AGENTS.md` "Not building" (proposed 2026-10-29, Jose's OK
2026-11-11). A request that crosses one is flagged before any work.
- **No patient information, ever.** No names, record numbers, dates of
  birth, room numbers or anything that identifies a patient, anywhere
  (Firestore, the phone, Team Chat, AI requests). One exception (Jose,
  2026-12-18): a room number in a My Day case's place.
- **Not a replacement for the hospital's official interpreting systems,**
  its scheduling or its records. A study and prep tool beside them.
- **No app-store app.** It stays an installable web app.
- TO FILL: Jose confirms this list and adds anything else he won't build.

## Later

From `docs/PLAN.md` "Later" (each waits on its trigger) and open ideas:
- Glossary changes-only sync, if Firestore reads near 50K a day.
- Startup: draw less at first, if Jose finds opening slow.
- Reduced motion: a short fade for the name instead of nothing.
- Dr. Smiley's three face frames with a white edge: trim them.
- Training and Events: a limit on its listener, with a new badge rule.
- Type leftovers: 8 inline px font sizes, old 400-weight headings.
- Doctor list ideas: compact rows, search that finds a doctor's terms and
  short forms (Jose picks; mock up first).
- Opening extras offered, not picked; tool banner extras in
  `docs/features/tool-banners.md`.
- Dichos: teammates add the dichos they hear on the floor (needs Firestore).
- Documents: an offline copy of a form; typed text and search inside it;
  the English version side by side for sight translation practice; Home's
  search finding a form by title; teammates suggesting a form for the
  owner to approve.
- TO FILL: Jose's own saved ideas.

## Phases

The build order lives in `docs/PLAN.md` ("Next (in order)"), not here, so
it can't go stale in two places (Jose, 2026-11-10). A phase counts as
checked off when it moves to `docs/PLAN-done.md`.

