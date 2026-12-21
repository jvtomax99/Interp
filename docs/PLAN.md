# PLAN — what's next

The working list. At the start a session reads `AGENTS.md` (Claude: `CLAUDE.md` too),
`HANDOFF.md` (if there is one), the short map at the top of
`docs/ARCHITECTURE.md` and this file, and nothing else. Two files
hold the rest, for looking things up, never for reading whole:

- `docs/PLAN-done.md`: every finished phase, newest first. "Checked off"
  means a phase is there.
- `docs/FACTS.md`: what past chats measured or settled, so nobody
  re-checks. Search it (`grep -n -i "tab bar" docs/FACTS.md`) for the
  screen or file you are about to touch, before measuring or retrying
  anything.

Don't reread old chats: anything worth keeping is written in these three.
Code comments and older notes that cite a finished phase "in
`docs/PLAN.md`" (S1 to S9, F1, F2, M0, K1, item 2c, "Facts") mean
`docs/PLAN-done.md` and `docs/FACTS.md`.

## How a session runs

1. Fetch `main`. Read the files above, then only the code the phase
   touches (banner comments in `index.html` to navigate), its note in
   `docs/features/` if it has one, and what `docs/FACTS.md` says about it.
2. Take the top phase under **Next**. One phase, or one group of related
   changes. Nothing else.
3. Plan it in a few lines; if it needs Jose (a decision, a console check),
   ask first and stop.
4. Do it. Check it: `node --check`, the four checks in `AGENTS.md` for
   `index.html`, `cd tests && node run.cjs`.
5. In the same branch: take the phase out of **Next** and put it at the top
   of `docs/PLAN-done.md` (one line, PR link); add what
   you learned to `docs/FACTS.md`; add new work you found under **Next**,
   **Waiting on Jose** or **Later**. A bug you found and did not fix goes
   under **Later**, never only inside a finished phase's entry.
6. Cleanup check: read "Last audit" at the top of `docs/CLEANUP.md`. If 3
   phases have been finished since then, or it's been over 30 days, or the
   file is missing, offer `docs/cleanup-audit.md` with buttons: "Run it
   now" (the pick), "Next session", "Skip this time". If
   `cleanup-audit.md` is missing, ask Jose for the prompt and save it
   there.
7. Push the branch, open a pull request, report to Jose in 2-4 lines.
   He says "push" (or "merge") when a green PR should go live: that means
   merge it into `main`, which deploys. Nothing merges without him. Never
   delete anything he hasn't approved.
8. Next phase: in the same chat until a new-session trigger hits.

**A chat hands over with `HANDOFF.md` at the repo root** (Jose, 2026-11-10;
the first rule, 2026-10-20: "Whenever a chat gets extremely heavy and
expensive, hand me a handoff.md to start in a new chat. It's to be able to
use you for long period of time"). This is the only copy of the handoff rules; `AGENTS.md` and `CLAUDE.md`
point here.

**New-session triggers** (tokens or share of context, whichever comes
first; a new session costs 20k to 40k to catch up; a tool without a token
count uses its best estimate):

- Under 150k or 50%: keep going.
- 150k to 300k, or 50% to 75%: finish the step, then hand off.
- Over 300k or 75%: hand off now, even mid-task.
- Over 100k and the next task is unrelated: hand off.
- Over 100k and Jose says he's been away over an hour: hand off.

A finished job alone is no reason.

When a trigger hits:

1. Write everything worth keeping into the notes, as in step 5.
2. Overwrite `HANDOFF.md` (short, pointing to what exists): at the top the
   exact message to paste into a new chat; the goal and the exact next
   step, with the pick; what is merged, which PRs are open and what each
   waits on, pending check-ins; open questions for Jose; this chat's
   decisions (also added to `SPEC.md`) and what it learned that isn't in
   the notes yet; the files to look at first.
   Commit and push it, and send it to Jose with `SendUserFile`.
3. Ask once with `AskUserQuestion` (buttons, never only text to paste;
   Jose, 2026-10-23 and 2026-10-25): **"Start a new session"** first as
   the pick, **"Keep going"** second, the question carrying a short
   summary (what is being worked on now and its goal). A new chat is made
   only when he picks it. On "Keep going", don't ask again until the next
   trigger; past 75%, warn him once and write `HANDOFF.md` anyway
   (auto-compact is off, so a full session just stops). Where
   the buttons are missing, one plain line instead. On "Start a new
   session", start it yourself (`create_session`, same repository, titled
   with its focus in plain words, "Campus code to its own file"; Jose,
   2026-10-24): its first message is the whole of `HANDOFF.md` plus a
   short summary of this chat, and Jose gets its link. Where
   `create_session` is missing, give him the exact message to paste.
   (These two buttons, Jose's of 2026-11-10, replace the older pair "I
   start it for you" / "I'll paste it myself": one question, not two.)
4. The same reply gives Jose a fresh summary in two parts, a few plain
   lines each, never a big block of text (Jose, 2026-10-24): what is being
   worked on now and its goal, and what was worked on before (this chat's
   changes and where each stands).
5. Leave nothing half-done: an open PR is fine (the handoff names it), an
   uncommitted change is not. Cancel this chat's check-ins; the new chat
   re-arms what it needs. Then say "Archive this chat".

The new chat reads `HANDOFF.md` first, opens with the same two-part
summary, says in 2-3 lines what it will do, confirms the next step with
Jose and waits for his go. `HANDOFF.md` is deleted once its work is done
(the phase in `docs/PLAN-done.md`, or its pull request opened).
`docs/handoff.md` is older notes (last written 2026-11-07), left as it is.

**When a chat is done, say "Archive this chat"** (Jose, 2026-10-18: he
wants to stay organized). A chat is done when nothing in it is still
waiting: its PRs are merged or closed, no question to Jose is open, no
check-in is pending, and everything worth keeping is in the notes. Say it
once, at the end of that reply, with a one-line reason ("PR #52 merged,
nothing open"). A chat left for a new one is done too: say both. Not when
a phase finishes but the next phase continues here.

## Next (in order)

1. **Database rules, change 2 of 2: written and tested, waiting for Jose to
   paste them** (2026-11-18; `docs/features/deleted-items.md`, "The rules").
   Once its pull request is merged, Jose copies the rules live in the Firebase
   console into a note (the undo), then pastes `firestore.rules` and
   `storage.rules`. After that: a teammate's phone tries the everyday actions
   (send, edit and delete its own message, react, add, delete and restore a
   term), and this item moves to `docs/PLAN-done.md`.

2. **Consistency pass** (Jose, 2026-11-25: "All", after the 2026-11-24
   audit). The visible tells left. Corners and the button shadow are done
   (the corner-scale pull request, 2026-11-25: five `--r-*` sizes, Jose
   OK'd them from three before and after screens; `corner-scale.cjs`
   holds them). The top bar's round buttons are done too (2026-11-25:
   still drawn 36px, tapped across 44, Jose's pick from before and after
   screens; `topbar-name.cjs` holds it). So are the search hints
   (2026-11-25: shorter "two things" wording that fits a 360-wide phone,
   the same on a computer, his picks; `search-hints.cjs`). So are the
   heading levels (2026-11-25: one title per screen, his pick; every
   screen's title is its `h1`, no level skipped, nothing moved on 39
   phone screens; `heading-levels.cjs`, the rule is in `DESIGN.md`).
   The small things found on the way are picked, done and live (Jose,
   2026-11-25; #294, build b1126.0026, undo: revert #294; `small-picks.cjs` and `topbar-name.cjs` hold them): at 360
   wide, inside a screen with a badge that stays (offline, unsent
   changes), the logo steps aside so "Interpreter Hub" is whole (the
   badge was already only a dot, so it could not shrink; not during the
   few seconds of "Syncing", where the title would jump on every save);
   False Friends and Recent Updates lost the glossary search bar that
   searched nothing there; while a doctor's page is open the screen
   behind it is `inert`, so a screen reader finds one title. A Term
   Review session stays without a banner (his pick: the card is the
   screen). Asked the same day: buy a name to replace
   `interp-six.vercel.app`? "Not now" (41 phones would re-install).
   The stress checks:
   - While there, on every screen: a 60-character doctor name, a very long
     term, a long chat message with no spaces; each failure forced (offline,
     AI down, storage refused) and its message read.
     Found 2026-11-25 (`tests/tools/stress.cjs` and `stress-fail.cjs`, phone
     393 and 360 wide; Jose has the screenshots, nothing fixed yet).
     Long text, a 45-letter word with no space: it runs off the card on
     Home's Recent Team Activity and on Recent Updates, runs under the
     "..." button and off the screen on a term card, and is cut with no
     "..." in the search panel; a 60-character name runs under the edit
     and delete buttons on a Provider Pictures card. Fine: chat, Ask the
     Hub, a doctor's card and page, the briefing, Recently deleted, the
     edit sheets. Failures: Save doctor offline does nothing and says
     nothing (a bare write, `persistDoctorDirectoryEntry`; providers,
     chat delete and term attachments are written the same way, the
     provider case read in the code only); Doctor Prep shows the raw
     words "daily_limit" and "members_only"; a refused term or doctor
     save shows the developer's sentence about Firestore rules and
     "[permission-denied]"; a refused chat message says "Check your
     connection"; a failed photo upload shows the raw error text (term
     attachment, provider photo); Term lookup calls the daily limit
     "usually temporary"; deleting a chat message offline says nothing.
     Good as they are: chat and terms offline (saved on the phone, the
     badge counts them), phone storage full, Ask the Hub's five messages,
     Translate, sign-in. Not tested: "my photo" when the upload fails.
     Fixed and live the same day (#292, build b1125.2244; `stress.cjs`
     holds all twelve; undo: revert #292): the five cards wrap the long text; the seven
     failures say what happened in plain words. Left for later, Jose's
     call: doctors, providers and chat deletes still need a connection
     (they now say so, as do a doctor's tip and team term, an event, a
     file on a term and removing an update); putting them in the outbox
     like terms is a data change with its own plan. Until then, on
     Wi-Fi that is connected but dead (the phone still says it is
     online) those saves still wait with no message: they have no
     timeout, and one can't be added safely to a write that may still
     go through later (found by the cold review, not fixed).
     Jose, 2026-11-25: write that plan (no code) once Check link is
     live; he decides then.
3. **Check link: live and confirmed by Jose** (#295, build b1126.0110;
   2026-11-26: "Both answers were right" on a working link and a dead
   one). Left: he shows the team the working button. If the short
   address beside Check on a phone's row bothers them, Check moves to its
   own line (rows about 50px taller).
4. **Classes: plan OK'd (#302), building now, ahead of the saves**
   (Jose, 2026-12-01: "Inside the Hub", then "Start now, new chat").
   Step 1 (the format and the LVAD class: `classes/`) is live (#303,
   b1201.1805). Step 2, the library and the player, is live (#304).
   Step 3, the words into the glossary and the Words list, is live
   (#305, b1202.1209). Step 4, the self-check, is in its pull request.
   **Step 5, works with no signal, is next.** Now that step 3 is live: once `classWordsLvad` reads true in `terminology-meta/migrations`,
   delete `migrateClassWords` and its call in `loadData()`. The User Guide answer came with step 2 (every
   visible change carries its guide), so step 6 is a final guide pass.
   Open: re-record the narration with ElevenLabs after his credits refill
   on 2026-12-12 (Kokoro for now, his pick).
   Bilingual study units, first one LVAD teaching, shipped as files in the
   repo. Six steps, one pull request each: format and the LVAD class, the
   screen and viewer, words into the glossary, the self-check, offline,
   the User Guide. `docs/features/classes.md` has the plan, what it does
   not do, the three tools compared and the assumptions to check.
5. **Kept-on-the-phone saves: the plan is OK'd, four steps, one change
   each; paused for Classes, 2026-12-01** (`docs/features/kept-on-phone-saves.md`; Jose, 2026-11-26:
   "All four steps"). Step 1, team terms added and removed one at a
   time (a live bug: an old copy erased a teammate's term), is live
   (#297, build b1126.1318; undo: revert #297). Step 2 is built (a
   doctor, a tip and a doctor's team term are kept with no signal;
   `docs/PLAN-done.md`). Next: step 3,
   providers, events and chat delete (the wording for a delete that
   teammates still see until the phone reconnects is in the plan, risk
   2; worth asking the team). Measured in step 2: providers and events
   are not kept on the phone, so they don't show on a cold open with no
   signal; step 3 helps them when the signal drops mid-visit or the
   Wi-Fi is dead. `filesAfter` is ready for the chat delete. Then step
   4, an upload that stalls says so. Files themselves stay "needs a
   connection".
6. **Smaller files: a plan for Jose to OK, no code first** (same ask).
   `index.html` is 1.0 MB and `app.css` 556 KB, sent as written, comments
   and all. Shrinking them needs a build step, which this project has
   avoided on purpose (`AGENTS.md`, Deploying: "There is no build step"),
   and touches the version bump, the offline worker's file list and the
   tests' harness. Write what would be built and how, the numbers before
   (transfer size, time to Home on slow Wi-Fi from `slow-open.cjs`), the
   assumptions, and what can go wrong; he decides.

Waiting on Jose's pick: the repo scan's other picks (`docs/FACTS.md`).

Nothing else is queued. The cleanup audit ran on 2026-11-11: its list is
`docs/CLEANUP.md` (20 items; the low-risk ones, 1 to 3, 18 and 19, were cleaned the same
day, the rest wait for Jose's pick).

The feel audit, the `index.html` split, the campus
(2a to 2c), email sign-in (E1 to E3) and regions (R4) are finished
(`docs/PLAN-done.md`; their old entries from this list are kept there under
"Moved out of Next, 2026-11-10"). Ask Jose what's next,
with buttons.

## Waiting on Jose (nothing to build until he does)

- **The My Day video shows the earlier list** (2026-12-17). Its first scene
  was filmed before the day was put in clock order. The silent picture can
  be drawn again from the app (`promo/my-day/`, `film.cjs`); the narrated
  cut needs his narrator's clips, which are not in the repo. Until then the
  guide's answer says the list in it looks a little different. His call:
  redraw it, or leave it until the list settles.

- **The 1-minute film on the opening (2026-12-16, `docs/features/hub-tour.md`):**
  before its pull request is merged (merging is going live on every phone),
  paste `storage.rules` into the Firebase console (Storage, Rules, Publish:
  the new `tour/` part) and upload the phone copy as `tour/hub-tour.mp4`
  (Storage, folder `tour`). Without the rules every joined phone is told it
  hasn't joined; without the file, "The tour isn't uploaded yet." Then three
  checks on his iPhone: sound on the first tap, Full screen, and (curl) that
  the link answers part-of-file requests.
- **My Day (2026-12-15, `docs/features/my-day.md`):** alerts work on his
  locked iPhone, and his real schedule screenshot reads right (#315).
  Still his to try: the 2 to 4 buzzes.
  **The Calendar app's alert doesn't ring (2026-12-21):** he runs the
  practice calendar once and says which numbers showed on the Lock Screen
  (`docs/features/my-day.md`, "Still silent"). Then fix the feed, or say
  plainly on the Alerts screen what it can't do, and delete the practice code.
- **Documents (2026-12-10, `docs/features/documents.md`):** after its
  pull request is merged, paste `firestore.rules` into the Firebase console
  (the new `hub-documents` line; until then the screen stays empty), then
  add the advance directive from his iPhone with + Add document. That first
  add is also the only test of the PDF step in Safari.
- **Three open questions, carried from the 2026-12-01 handoff:** (1) ask
  the team before saves step 3: a chat message deleted with no signal is
  hidden on that phone, but teammates still see it until the phone
  reconnects; acceptable with a plain message? (2) Make the repository
  private? "Not yet" (2026-11-25); it matters more now that classes ship
  as files in the public repo, so a class may only hold general teaching.
  (3) Read the reworded False Friends and Code of Ethics lines? "Not yet"
  (2026-11-25).
- **Classes, LVAD:** the VAD coordinator (or another clinician) reads the
  class; until then it shows as unchecked (`checked` in
  `classes/lvad/class.json`). Jose also checks the Kokoro voices by ear.

- **Security audit, 2026-11-15: the rest of what it found** (the two serious
  holes were fixed, `docs/PLAN-done.md`). Each needs Jose's pick; the first
  two need a plan he OKs, because tightening them can lock teammates out.
  1. *(Planned and OK'd, 2026-11-15: change 1 shipped as the app side, change
     2 is Next item 1.)* *The database trusts every member completely.* `firestore.rules` lets
     any joined phone delete or rewrite every term, doctor, provider and
     the deleted-items bin, edit or delete anyone's chat message, and post
     under any author name (omit `uid`). The app hides those buttons; the
     rules don't refuse them. `storage.rules` accepts any file type and size
     under `attachments/`.
  2. *No per-person cap on the AI endpoints* (`api/_hub-access.js` only
     checks membership): one leaked team code is an open Anthropic bill.
     Also set a monthly spend limit in the Anthropic console.
  3. *Smaller:* no security headers on the main app (`vercel.json` sets them
     only for `atlas/`); sign-in says whether an email is on the team
     (404 `no_account`); restrict the public Firebase web key to the Hub's
     address in Google Cloud; the Firebase SDK loads without an integrity
     hash; `hub-invites` codes can be guessed with no throttle (32^8).
  Not checked from the cloud: the rules actually published in the Firebase
  console (the repo file is a copy).
  Also from the reviewer, not fixed: photo addresses (providers, doctors,
  chat) can point at any https site, so every phone that shows one loads
  it and that site sees the phone's IP address; the per-phone code limit is
  per sign-in, and fresh anonymous sign-ins get round it (the 3 codes an
  hour per address still holds, so at most 15 guesses an hour per account).

- **Feel audit:** five phone screenshots (Ask and Team access with the
  keyboard up; a doctor's page, the doctor list's A-Z strip, a toast) and
  his frame-meter numbers.
- **The hello's canvas draw** is the opening's floor now: his call (the
  options are in `docs/feel-audit.md`).
- **The opening, Badge in:** his OK (live since b1105.2126). Ideas offered
  2026-11-05, not picked: a quick second open later the same day; drag the
  badge onto the reader with better sounds. Later, if he asks: tilting the
  phone to swing the badge, playing on a computer. Not checked: how
  smoothly Dr. Smiley's full-body clip plays on a real phone.
  `docs/features/opening.md`.
- **Tool banners:** his OK. The later ideas (thinking trace, card stack,
  practice certificate, Meshy equipment drill, spinning pins) are listed in
  `docs/features/tool-banners.md`.
- **Practice scenes** (the doctor, nurse and visitor as the memory
  trainer's speakers): built on `claude/practice-scenes` (#197).
  `docs/features/practice-scenes.md`.
- **M5, auto-marking (#91):** one memory-trainer round with Auto-mark on,
  and one with Record me on too.
- **D1c, the doctors redesign** (`docs/mockups/doctors/d1-review.md`): the
  real-data replay (he sends `doctors.json`, steps in the review); the
  5-minute interpreter test on iPhones (Spanish voice on ES included).
- **K2, Term Review privacy (#117):** publish `firestore.rules` in the
  Firebase console. Probably done: every rule was published on 2026-11-07
  when the Hub locked. Nobody has ticked this line off; ask him once.
- **Sound-Alikes:** check the Spanish (`esChecked`).
  `docs/features/sound-alikes.md`.
- **OB/GYN shows the cardiology heart** as its pin: asked whether that's
  meant, no answer on record.
- **Liz's title:** give it on Team access once she signs in by email.
- **`SPEC.md`:** the lines marked TO FILL.
- **Branch protection on `main`** (his call): the job to name is "App
  checks result"; it needs an exception for the bump-version Action.
- **Doctor list, next ideas** (the 2026-11-03 review; he picks): compact
  rows instead of two-column cards (mock up first: it reverses D3's
  cards), and search that also finds a doctor's terms and short forms (GI,
  cardio, peds).
- **`CRON_SECRET` in Vercel** (asked 2026-11-11, no answer yet): the
  events watcher checks its caller's secret only when that setting exists
  (`api/check-events.js`, `if (secret && ...)`), so without it anyone can
  start a run. Look under Settings, Environment Variables; if it is
  missing, add it.
- **The tests' browser on the cloud machine** (2026-11-11): the machine's
  Chromium moved ahead of the Playwright the tests pin, so each chat has
  to point the tests at it by hand (`docs/FACTS.md`). His pick: a line in
  the environment's setup script, or moving `tests/` and the WebKit
  image to the Playwright that matches.
- **After South joins:** look at Firestore reads (Usage page) a week
  later. More people means more reads at every launch; the 50K/day trigger
  under Later may come from this alone.

**Smoothness is parked** (Jose, 2026-10-26: scrolling Home feels fine).
No more scroll work unless he notices a hitch; then ask what moves badly:
the page, or something on top of it like Dr. Smiley's lean or the tab bar.
The S-steps and their numbers are in `docs/PLAN-done.md`.

## Later (only when the trigger happens)

- **My Day: a briefing from a case** (offered 2026-12-17 with the new list;
  Jose picked the look only). A row on the sign that opens the Hub's own
  briefing (`renderPrep`: words to have ready, traps, the doctor's page) for
  the case's unit, naming a doctor only when the provider matches exactly
  one in the team's directory. A mock-up matched 10 of 16 units to their
  glossary domain, found none for 5 (they would get the specialty picker)
  and got 1 wrong (Child Development went to Mental Health). Trigger: he
  asks for it.
- **The Hub's red on its pink well is 4.19:1** (measured 2026-12-17 on My
  Day's "No gap" pill, light theme): `--danger` `#C2485C` on `--danger-soft`
  `#FBECEF`, used in 23 places in `app.css`. The feel audit lifted `--good`
  for the same reason (4.4 to 5.0). Fix: a slightly darker `--danger`, which
  changes every one of them, so it needs Jose's OK and `DESIGN.md`. Trigger:
  he OKs it, or the next colour pass.
- **My Day: a case marked Not done and then made longer** runs again on the
  sign and in the list, and counts in the sums, but the calendar feed still
  leaves it out (`mydFeedCases` drops every `done: false`; found 2026-12-17
  by the second review of the new list, older than it). Likely fix: changing
  a case's time clears the mark, so the clock decides again. Trigger: the
  next change to the case sheet or the calendar.
- **My Day on a 320px phone: a long line of sums** ends its first line with
  the dot ("12h 45m of interpreting ·", then "done by 12:45 PM"; seen
  2026-12-17). Trigger: the next change to that line.
- **My Day on a 320px phone: "Send screenshot to set up schedule" breaks
  onto three lines** (seen 2026-12-17, older than the new list). Trigger: a
  teammate on a small phone, or the next change to that bar.
- **Three checks stumble on a busy machine** (2026-12-17, once each in a
  full run as three shares at once; each passed when its suite ran alone):
  `guide.cjs`, "Home: Watch sits in the banner" (it read the button 90px
  tall, before Home had settled); `credits.cjs`, "tag takes taps over a 44px
  height"; `daily-drill.cjs`, a picture of an element that would not hold
  still, which ended the suite after 238 passes. Fix: each waits for rest
  before it measures, as My Day's "Only when I tap" check now does.
  Trigger: the next failure of one of them, or the next test clean-up.

- **campus-3d's "Now: back on your own clock" can fail at a minute's turn**
  (2026-12-16, once in a full run, passed on rerun): it reads the screen's
  clock, then the real one, and 10:00 vs 10:01 fails. Fix: accept the minute
  before as well, or read both in one moment. Trigger: it fails again.
- **My Day on two phones: instant updates** (2026-12-16). Today a second
  phone catches up when it's opened, comes back, or every 2 minutes after a
  change, and a phone not opened since a case was deleted elsewhere still
  buzzes for it once. A live database link on each phone would fix both, at
  the cost of battery and reads. Trigger: Jose or a teammate finds the wait
  or the stray buzz annoying.
- **My Day: the server's 120 a day** (found 2026-12-16 by the cold review of
  "Your day on the Lock Screen"). Switching Show or the morning time seals
  every morning list again (up to 29 days ahead), and `mydSyncOnce` sends the
  cancels before the new items, so a refused batch (429) leaves that day with
  neither until the next UTC day; refused tries count toward the limit too.
  Trigger: anyone sees "The alerts didn't go through" after changing settings.
  Fix then: send new items before cancelling, or seal far mornings later.
- **My Day and the iPhone widget**: the widget can't read cases that stay on
  the phone, so this needs a readable copy online. Jose decides once the
  alerts are proven. A widget from the Hub itself is impossible (Apple
  allows them only from App Store apps); the stand-in is My Day's "Open the
  Hub here" switch (2026-12-15), with "Your day on the Lock Screen" (first "Your day each morning") and "Add to
  Calendar" since 2026-12-16; since the subscription (2026-12-16, 2b) the
  phone's own Calendar widgets show the cases. Open: Jose times how long
  iPhone takes to show a change; that decides whether the Shortcut goes.
  Also later: Reminders through an Apple Shortcut (`docs/features/my-day.md`).
- **Documents extras** (`docs/features/documents.md`, "does not do"):
  offline copy, typed text and search inside a form, English side by side,
  Home's search, teammates suggesting a form. Trigger: Jose asks.

- **Classes, two cache leftovers** (review of step 2, 2026-12-01). Slide
  pictures carry no hash in their names, so after a deck is re-exported the
  first view of each slide can show the old picture beside the new text;
  and clips carried over deploys are never dropped, so each re-recording
  leaves the old ones (about 6 MB a class) in the phone's cache. Dichos
  has the same second one. Trigger: the first re-export or the ElevenLabs
  re-recording (2026-12-12): give pictures a hash like the clips, and drop
  carried clips no class points at.

- **Dichos, next versions** (`docs/features/dichos.md`, "Not in this
  version"). Trigger: the team has used the 20 and asks for more.
  1. *Teammates add the dichos they hear on the floor.* Needs a Firestore
     collection, a `firestore.rules` line Jose pastes, and the outbox for
     saves. The teammate's message ("las que nos hemos topado") points here.
  2. *A staff interpreter checks the 20 dichos and the 23 doctors'
     idioms*, and `esChecked` flips per entry. Then checked entries could
     join the Daily Drill (it takes only checked material).
  3. *A listening drill* (hear the line, don't read it), like Sound-Alikes.

- **Left by the 2026-11-24 audit, for Jose** (the rest moved to Next).
  1. *The address is Vercel's free one* (`interp-six.vercel.app`). A name of
     his own costs about $12 to $20 a year and is his to buy. The address
     is then changed in five places: `index.html`'s head (canonical,
     `og:url`, both image tags), `robots.txt` and `sitemap.xml`
     (`site-front.cjs` checks they agree). Not checked yet: whether the
     email sign-in (Firebase's allowed domains) and the notification
     links also name the old address.
  2. *The repository is public and says an AI wrote the code*
     (`CLAUDE.md`, `AGENTS.md`, the commit trailers). Making it private
     is a setting only he can change; he was given the steps on
     2026-11-25.
  3. *Long dashes still shown, on purpose:* terms the team typed into the
     glossary, and `HMH_NETWORK_LABEL`, which saved doctor records may hold
     word for word. The AI's answers are asked not to use them
     (`PLAIN_PUNCTUATION` in `api/_routine.js`); that lowers how often,
     it can't promise none.

- **A merge of duplicate doctors can still be half kept for later**
  (cold review of step 2, 2026-11-26; older code). With no signal it
  now refuses, but if the Wi-Fi dies in the middle, the bin copy and the
  duplicate's delete time out after 12 s and wait in the outbox
  (`trashItem`, `queuedDelete`), and the toast still says "Merged". Sent
  late, the delete removes a tip a teammate added to the duplicate
  meanwhile. Fix: send those two directly for a merge, and say what was
  and wasn't done. Also: Doctor Prep's save after a search writes past
  a waiting edit of the same doctor (the waiting edit then wins on the
  fields it carries).
- **No sign of work during the 12 seconds on dead Wi-Fi** for Delete
  tip, Remove team term and the doctor sheet's Save (only the tip's
  Save button is disabled). A second tap queues the same change again,
  which is harmless. A busy state on those three buttons would fix it.
- **Merging duplicate doctors bins the duplicate from this phone's copy**
  (found by the cold review, 2026-11-26; older than the team-terms fix).
  A tip or team term a teammate added to the duplicate after this phone
  opened is in neither the doctor kept nor the bin copy. Also: the merge
  drops same-English team terms against this phone's copy only, so
  "bolus" added to the kept doctor by a teammate meanwhile and "Bolus"
  on the duplicate both stay. Fix: read both doctors fresh from the
  database before a merge. Trigger: step 2 of kept-on-the-phone saves
  touches the merge, or Jose asks.

- **`campus-3d.cjs` fails by season, on main too** (found 2026-11-18). "8:00
  am: the sun is left of the middle" reads the real date; by mid-November
  the 8 am sun sits at x -19 against a limit of -20, so every pull request
  goes red on that one check until spring. Pinning the date failed both
  ways tried: `page.clock.setFixedTime` mid-run freezes the sun's own
  animation, and `page.clock.install` before boot stops the app's timers.
  The fix belongs in the campus code: let the slider take a date, or compare
  against the sun's real azimuth for the date instead of a pixel limit.
  Trigger: next change to the campus, or Jose asks.

- **The domain list can be swapped for a same-length one** (found by the
  rules review, 2026-11-18). Rules can't compare two lists item by item; a
  member could replace every domain at once. Options for Jose: Google's
  daily backups (needs the paid plan), or a write-once history of the list
  that each save must add to. Trigger: Jose picks one, or it happens.

- **Found in Jose's slow Wi-Fi recording (2026-11-08), not fixed.**
  Trigger: he sees one again, or asks. An apparent restart on CoreCHI
  Practice while the campus loads (likely memory); the tab bar over the
  opening for about 1 s; Team Chat's messages vanishing about 1.2 s when
  the box is tapped.
- **Not measured on his iPhone yet:** the slow Wi-Fi fix (its numbers are
  from the cloud machine), the campus's new trees and leaves in the
  3D view (2026-11-07 and 11-08).
- **Team Chat's thread tuck reads `scrollTop` in the scroll event** (from
  S7). Cheap while layout is clean; measure in Team Chat before touching.
- **Back to a scrolled Home opens the tab bar, then tucks it again** (two
  morphs, about 20 ms at 4x, never seen). Skipping the open was tried and
  dropped (`docs/PLAN-done.md`, "Smoothness: parked"); fixing it changes
  whether the bar ends open, so it needs Jose.

- **Notes that have drifted from the code** (found 2026-11-10 by a sweep
  of every note; a helper's report, the lines marked "checked" re-run by
  hand). Trigger: the next time a chat touches that note, or Jose asks for
  the notes pass.
  - `docs/ARCHITECTURE.md`, Full file map: 11 line counts off by more than
    10% (checked three: `features/opening.js` 291 there, 655 now; `sw.js`
    220, 409; `features/campus.js` 157, 359); `pins/` given as 41 files
    (57), `city/` as about 130 (150). Either re-measure by script or drop
    the counts.
  - `tests/README.md`: 24 of the 55 suites in `run.cjs` have no row in its
    table (the account, campus, opening, feel and tool-banner suites among
    them); "about 8 minutes" and "about 40 minutes" both appear.
  - `docs/features/`: names no longer in the code (checked:
    `DOCTOR_ADD_BTN` in `doctor-page.md`, `IDLE_TUCK` in `tab-bar.md`,
    `.cp-litsel` in `practice-dashboard.md`, now `.cp-paintsel`; reported:
    `.cp-lit`, `.cp-litw`, `.cp-bay` there, `.is-tool` in
    `tool-banners.md`, `http_ece` in `notifications.md`, `pavilion-2` and
    `music-2` in `opening.md`); status lines that say a shipped feature is
    still waiting (`campus-celebration.md` line 5, "Waiting for his go";
    `opening.md`, "How it will be built"; `tool-banners.md`, "as planned").
  - `docs/split-index.md` opens with "1.86 MB, 31,738 lines" and reads as
    if phase 3 were under way; `docs/feel-audit.md` still says "Next,
    Jose's call" for the hello's canvas with no decision recorded.
  - `promo/hub-blend/SHOTS-60s.md` says the music is not done;
    `BRIEF-60s.md`, later, says it is.
- **Leftovers from the type work (2026-11-03).** Trigger: the next look
  pass. 8 inline `font-size` px in script (`index.html`, `features/csv.js`,
  `features/translate.js`); the serif-era headings at 400 (`DESIGN.md`,
  Known gaps, Jose's call).

- **Startup, draw less at first (from S3b).** Trigger: Jose finds opening
  the app slow on his phone. Home's first draw is the worst startup task
  (~720-890 ms at 4x on the S3b machine): script ~half, style + layout of
  the new Home ~half, both over 200 ms. Draw what's on the first screen
  first, the rails more than 1.5 screens down (284 of Home's 669 elements)
  a frame later; projected ~1/3 off, not under 200 ms. Don't retry moving
  the layout reads to the frame (`docs/FACTS.md`, "S3b measurements"). Other leads,
  unmeasured as fixes: `watchDomainDock` writes `--dock-top` on `<html>`
  every render (a new value restyles the page); the name pen's `tick`
  reads two rects per frame (20-45 ms frames at 4x during the opening).

- **Glossary changes-only sync.** Each cold start reads every term (~1,700
  reads; persistence is off on purpose, iPhone crashes). Do it only if
  Firestore reads near 50K/day (Usage page). Was 23K on 2026-10-13.
- **Reduced motion, softer.** With Reduce Motion / Still, the name has no
  pen. Option: a short fade instead. Jose's call.
- **Dr. Smiley's three frames with a white edge** (lookU, halfL, lookUR;
  see `docs/FACTS.md`). Trim the eye patch's edge in `face.webp`. When Jose wants it.
- **Training & Events listener has no limit.** Fine while small; a cap
  breaks the unread badge (it counts events), so it needs a new badge rule.
