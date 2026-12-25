# Cleanup list

Last audit: 2026-12-25, after phase "Six fixes from the Later list" (#346). The ones before: 2026-12-17, after "My Day: the day in clock order" (#336); 2026-12-16, after "My Day: your day on the Lock Screen, kept up to date" (#322); 2026-11-11, after "the notes trim" (#264, #265), the first on record.

**The 2026-12-25 audit** ran the same way, over what changed from #337 to
#346: the script scan of every name (10,571 definitions, 3,993 of them
top-level), every class in `app.css` (1,890) and `home-polish.css` (189),
`depcheck` in `tests/` and `promo/`, the changed code read by hand, and a
helper reading `myday/` and the test files. It also closes the gap the last
two named: names used only once inside their own function are now looked for
in `index.html`, `features/`, `api/`, `myday/` and `home-polish.js` (two
found, item 29). New: items 29 to 36, and additions to 12 and 13. The older items
were looked up by name and are still there (4, 5, 13 to 15, 17, 20, 21, 24
to 28); the repeated-code ones (6 to 12, 22, 23) were not compared again. Checked and clean: `mergeDoctorsInDatabase`,
`DD_SENDING`, `whileBusy`, `busyButton`, `BUSY_TAPS`, `mydMark`, `room.left`
and the Watch card's code (no leftovers); `home-polish.css` has no unused
class; every new file is named somewhere; the 32 classes the scan could not
find are built from pieces, except item 28's. `media/hub-promo.*` looks
replaced but is not: it plays when the tour can't be fetched. Flagged and
left on purpose: half of the floor pattern in `hasRoom` (`myday/guard.js:85`)
can't match any more, but it is part of the patient-room check and harmless.
No repeated database or AI calls turned up, so nothing went to `SPEC.md`,
"Later". Not checked: names used only by other unused names.

**The 2026-12-17 audit** ran the same way, a day and about a dozen pull
requests after the last (nearly all of them My Day): the script scan of
every name (4,171 function and top-level constant names this time; the
scan counts only those, so the number is lower than 8,310), every class in
`app.css` (1,886) and `home-polish.css` (182), `depcheck` in `tests/` and
`promo/`, and a helper reading the files that changed (`features/my-day.js`,
`features/account-sync.js`, `api/my-day.js`, `myday/`, `promo/my-day/`).
New: items 24 to 28, and an addition to item 12. Checked and clean: all 71
`.myd-` classes are drawn; no function in `features/my-day.js` is over 100
lines (longest: `mydSyncOnce`, 65); no new file nothing names; no function
name declared twice at the top level; the 27 classes the scan could not
find are all built from pieces (`is-${icon}`, `em-${role}`, `dm-${tone}`,
`sev-${sev}`, `lc-${w.kind}`, `is-b${k}`) except the one in item 28.
`depcheck` in `promo/` calls `@fontsource-variable/inter` unused: it is
where `public/fonts/inter-latin-wght-normal.woff2` was copied from
(`promo/README.md`), so it stays as the record. Not checked: `api/my-day.js`
and `features/account-sync.js` for unused code nested inside a function.

**The 2026-12-16 audit** ran the same way (the script scan of every name, 8,310 definitions; `depcheck` in `tests/` and `promo/`; a helper for files nothing loads, repeated helpers in the newer files and functions over 150 lines) and found the code mostly clean: 4 names used only where they are made, 3 of them kept for the checks on purpose (`drAnimDebug`, `drPerfSeed`, `MORE_ELSEWHERE`); no new file nothing loads; no function over 150 lines in `features/` or `api/` (longest: `makeHandler` in `api/sign-in.js`, 148). New: items 21 to 23, and additions to 6 and 15. Item 16 was dropped: `promo/src` has been the Remotion video since 2026-12-14 (`BetweenAssignments`).

The audit itself changed nothing; what was cleaned afterwards is under
"Done" at the end. Line numbers are as measured at the audit: `index.html`'s
are about 40 lower now, `app.css`'s up to 214 lower. Made by running
`docs/cleanup-audit.md`. An item is taken off this list when it is done, and the numbers stay
as they were, so a gap is a finished item.

**How it was made, and its limits.**
- `npx knip` and `npx depcheck` were run in `tests/` and `promo/`. The app
  has no import lines (plain `<script>` tags, no build), so both tools
  called nearly every file unused: 81 files in `tests/`, 57 in `promo/`.
  That is noise, not a finding. The one real hit is item 14.
- The app itself was scanned by script: every function and top-level
  constant in `index.html`, `features/`, `home-polish.js`, `pin-icons.js`,
  `sw.js` and `api/` counted across the whole repo; every class name in
  `app.css` and `home-polish.css` looked up in the code; every picture,
  clip and sound looked up by file name and by key.
- Each item below was then checked by hand against the ways a scanner
  misses use: a name inside an `onclick="..."`, a class or file name built
  from pieces (`'is-' + state`, `city/${key}-paint${n}.webp`), the service
  worker's list, the tests.
- Not found by this method: code used only by other unused code (the second pass, after
  items 1 to 3 were removed, is still to run), and unused functions
  nested inside another function.
- Not looked for in depth: database or API calls made twice. None turned
  up, so nothing was added to `SPEC.md`, "Later".
- Checked and clean: every picture, clip and sound in `pins/`, `city/`,
  `drsmiley/`, `opening/`, `figures/` and `media/` is used; all 110 paths
  in `sw.js`'s list exist; every suite in `tests/suites/` has its line in
  `run.cjs`; `home-polish.css` has no unused class; no function name is
  declared twice at the top level.

## Unused code

4. **Unused code in the 3D campus page** (`campus3d/index.html`): `ROOF`
   (line 262), `bollard` (630), `bayDoors` (651), `BACK_LEAF` (1071), each
   seen once. That file is written by `city/live/gen.py`, so the fix
   belongs in the generator, not the page. Improves: little. Risk:
   **medium** (a generated file; needs a rebuild and a look at the scene).

## Repeated code (worth folding into one)

5. **The provider sheet and the doctor sheet carry the same photo code
   twice.** `handlePhotoSelect` (`index.html:15647`) and
   `handleDDPhotoSelect` (`features/doctor-sheets.js:259`) differ only in
   their ids and variable names (checked with a diff);
   `removePendingPhoto` / `removeDDPendingPhoto` and `renderPhotoPreview` /
   `renderDDPhotoPreview` the same. The name sheet's
   `handleMyPhotoSelected` is different code (square crop) and stays.
   Improves: one place to fix a photo bug instead of two. Risk: **medium**
   (both sheets need a real photo picked in a test afterwards).

6. **Reading and saving a setting is written out by hand about 40 times**
   (`try{ JSON.parse(localStorage.getItem(KEY) || '[]') }catch(e){}` and
   its saving twin: `index.html:802`, 1140, 1366, 1487, 2717, 5523, 6032,
   11226, 12850, 15804, 16438, 17554 and more). `features/account.js:27`
   already has the two helpers (`acctRead`, `acctWrite`) but keeps them to
   itself. Improves: about 80 lines; one place that handles a full or
   blocked storage. Risk: **medium** because of the number of places, each
   low alone. A helper's report; three places read by hand. Since then My Day
   added its own pair, `mydRead` / `mydWrite` (`features/my-day.js:23`); its
   read also fills in defaults, so a shared helper would take a fallback.

7. **Three toasts repeat one timer** (`showToast` `index.html:5343`,
   `showUndoToast` 2606, `showOutboxActionToast` 7878), and **four "time
   ago" wordings** (`relativeTime` 10684, `pushAgo` 4672, `teamAccessAgo`
   16169, inline in `reviewWhy` 5546). The wordings differ on purpose in
   places ("active today"), so only the arithmetic would be shared.
   Improves: small. Risk: **low** for the toasts, **medium** for the times
   (visible wording). A helper's report; `showToast` read by hand.

8. **Five ways to make text safe for HTML**: `escapeHtml` and `escapeAttr`
   (`index.html:6855`), `acctEsc` (`features/account.js:29`), a local
   `esc` in `features/opening.js:106` and in `home-polish.js:753`. They
   differ on `'` and on empty values. `home-polish.js` loads before
   `index.html`'s script, so its copy may be there for that reason.
   Improves: one behaviour instead of three. Risk: **medium** (escaping is
   a safety matter; needs a check per caller). A helper's report.

9. **Two picture shrinkers share their scaffolding**
   (`compressAvatarToBlob` `index.html:1307`, `compressImageToBlob` 3399:
   same read, load and save steps, different sizing). Improves: about 20
   lines. Risk: **low**. A helper's report.

10. **False Friends and Sound-Alikes are two copies of one screen shape**
    (`ffSearch` / `saSearch`, `answerFF` / `answerSA`, `nextFF` /
    `nextSA`, `ffMatches` / `saMatches`, the Study layout). Sound-Alikes
    adds audio, so they are close, not identical; the two Drill functions
    were not compared. Improves: a fix lands on both. Risk: **medium**.
    A helper's report.

11. **Icons drawn twice with a different line weight**: `ICON_CHECK` and
    `ICON_CHECK_WHITE` (`index.html:6922-6923`), `ICON_BELL` and
    `ICON_BELL_SM` (6906, 6914), `ICON_X_TC` (6930) and a local `ICON_X`
    (17850). Improves: little. Risk: **low**, but a line weight is a look:
    measure before and after. A helper's report.

12. **The server files repeat their setup** (`api/`): the Firebase project
    and key constants in four files (`_hub-access.js:19`,
    `_push-team.js:22`, `check-events.js:43`, `sign-in.js:32`); a Firestore
    wrapper written four ways; the "is the Claude key set" block in five
    endpoints; the "wrong method" answer in seven; stripping code fences
    from an answer in four (`_routine.js:106`, `term-check.js:157`,
    `translate.js:139`, `doctor-research.js:139`); two base64url helpers
    and two text clippers. Improves: one place to change a project setting
    or an error message. Risk: **medium** (the endpoints spend money and
    hold the sign-in check; their suites cover them).
    A helper's report. Added 2026-12-17: the `Authorization: Bearer` header
    is written out ten times (`api/my-day.js:126`, `:132`, `:154`, `:189`
    and six more across `_timer.js`, `_push-team.js`, `check-events.js`,
    `sign-in.js`, `_hub-access.js`). Added 2026-12-25: `api/my-day.js`
    spells out the Firebase project's address twice more (`PHONES`, `FEEDS`),
    and `feedWhen` (`:107`) writes out by hand what `z`, two lines below it,
    already does.

## Too long

13. **`renderContent` is about 520 lines** (`index.html:8337`): it draws
    Team Chat's shell, the print view, the domain tiles and every term
    card in one function. The next longest are 130 to 160 lines
    (`renderChatMessages` 14198, `render` 7429, `renderPractice` 9522,
    `renderHome` 12461, `submitAsk` in `features/ask-hub.js:502`).
    Improves: a change to term cards no longer means reading the chat
    code. Risk: **high** (the most used screen; back navigation and the
    scroll restore run through it). Not cleanup: a refactor for
    `docs/refactor.md` if Jose asks. Measured 2026-12-25: 542 lines
    (`index.html:8961`); `render` is 173, `renderChatMessages` 157,
    `renderHome` 151. Two long ones are item 35.

## Files and tools

14. **`tests/tools/rules-e3.mjs` needs a package the tests don't list**
    (`@firebase/rules-unit-testing`; `depcheck`'s one real finding). Its
    header says how to install it by hand, and two feature notes name it.
    Either add it to `tests/package.json` or leave the header as the
    instruction. Risk: **low**.

15. **Two test tools nothing mentions**: `tests/tools/promo-shots.cjs` (16
    lines) and `tests/tools/smiley-clip.cjs` (52
    lines; its header's path is right when run from inside `tests/`, so
    item 18's third point was dropped). Also `tests/support/fonts/urls.txt`. Sixteen more tools
    are named only in notes (`tests/README.md`, `docs/PLAN-done.md`):
    one-time measuring scripts, kept as the record of how a number was
    taken, so they stay. Also nothing names `promo/hub-blend/tools/typeface.cjs`
    but its own header: a one-time font converter whose fonts are already in
    `promo/hub-blend/fonts/` (2026-12-16 audit). Risk: **low**.

17. **Pin source art at the repo root** (9.8 MB, never served):
    `pin-icons-source-hd-upload.png`, `medical-pins.png.PNG`,
    `specialty-pins.png.PNG`, and `pin-icons-sheet.webp` (390 KB), which
    `.vercelignore` says the app uses but `pin-icons.js:6` says is no
    longer drawn; only that last one is deployed. Kept on purpose as
    Jose's originals. Option: move them to `docs/art/pin-sheets/` (which
    holds five more sheets) and stop serving the `.webp`. Risk: **low**;
    Jose's call.

## Found 2026-12-16

21. **`ICON_REVIEW` is never drawn** (`index.html:7315`): one SVG constant,
    named nowhere else, and no icon name is built from pieces
    (`grep "ICON_' +"` finds none). Improves: one line. Risk: **low**.

22. **One accent-folding line written twice, word for word**: `clsFold`
    (`features/classes.js:319`, Classes' words) and `rvLoose`
    (`index.html:5849`, Term Review's answers) both strip accents, lower the
    case and keep only letters and digits. Two near copies keep other
    characters on purpose (`titleKey` `index.html:14634`, `features/credits.js:61`)
    and stay. Improves: an answer and a class word are compared the same way
    for good. Risk: **low** (Term Review's judging runs through it; its
    suite covers it).

23. **Today's date as 2026-12-16 written twice**: `mydDateValue`
    (`features/my-day.js:104`) and the `iso` in `homeDateForNow`
    (`index.html:12546`). Improves: little. Risk: **low**.

## Found 2026-12-17

24. **`mydB` is never called** (`features/my-day.js:990`): a one-line
    helper that wraps text in bold, left behind when the Alerts screen was
    redrawn in three cards (#330). Named nowhere else in the repo, and no
    name is built from pieces around it. Improves: one line. Risk: **low**.

25. **A countdown clock ("4:07") is written six times**: `ppTime`
    (`index.html:6522`), `drillClock` (`index.html:17449`) and `opTourTime`
    (`features/opening.js:633`) are the same line; `formatClock`
    (`index.html:10419`), `clsClock` (`features/classes.js:59`) and
    `mydCount` (`features/my-day.js:102`, which also shows hours) are near
    copies that round differently (down, nearest, up). Improves: one place
    for how a timer reads; the rounding differences are on purpose in at
    least `mydCount` (a countdown never shows 0:00 early), so fold only the
    three that match. Risk: **low** for those three.

26. **"Two digits" is written three times inside one file**:
    `two = n => String(n).padStart(2, '0')` in `mydCount`, `mydDateValue`
    and `mydTimeValue` (`features/my-day.js:103`, `:143`, `:144`).
    Improves: two lines; goes with item 23. Risk: **low**.

27. **The time of day ("9:05 AM") is written three times, not quite the
    same**: `mydClock` (`features/my-day.js:136`, always US English),
    `syncClock` (`features/account-sync.js:339`) and `chatClock`
    (`index.html:14497`), the last two in the phone's own language. The day
    label ("Thu, Dec 17") is likewise in `mydDate` (`features/my-day.js:137`)
    and `chatDayLabel` (`index.html:14493`). Improves: times read the same
    way on every screen. Risk: **medium**: on a phone set to Spanish, Chat
    and My Day show times differently today, so making them one changes
    what someone sees. Jose's call which way.

28. **`.dl-floor.is-none` is never set** (`app.css:6862`): the one style
    left in from item 3 "to measure first". Measured now: the only place
    that draws `dl-floor` (`index.html:13734`) never adds `is-none`. Its
    partner `.prep-fc.is-b2` is used (`index.html:18174`, the second card
    behind the flashcard) and stays. Improves: one line. Risk: **low**.

## Found 2026-12-25

29. **Two values worked out and never used**: `custom` in
    `renderDoctorDirDetail` (`index.html:14363`) and `vh` in `place`
    (`index.html:18754`). Each is named once in its function. Improves: two
    small leftovers gone. Risk: **low**.

30. **`UNITS` is never used** (`myday/guard.js:24`): a list of twelve unit
    names that nothing imports; `UNIT_NAMES` is the live one. Improves: nobody
    edits the wrong list when a unit is added. Risk: **low**.

31. **The practice calendar: waiting on Jose, not safe to remove yet**
    (`api/my-day.js`: `practiceCalendar`, `PRACTICE_LATE`, its lines in
    `handler` and in the header; its block in
    `tests/suites/my-day-server.mjs:234`). Temporary since #345. It goes once
    Jose has said which test alerts rang on his Lock Screen and the answer is
    in `docs/features/my-day.md`, "Still silent". Improves: about 45 lines and
    one public address fewer. Risk: **low** after his answer; before it, the
    test is lost.

32. **Getting a film's address from storage is written twice**:
    `promoStoreUrl` (`index.html:6550`, the Watch card) and `opTourLoad`
    (`features/opening.js:710`, the opening's film): the same 12-second limit,
    wait for sign-in, "no storage" case and request. The first also remembers
    a failure for 5 minutes; the second must not, since it has a Try again
    button. Improves: one place to fix a film that won't load. Risk:
    **medium** (sound on the first tap depends on the timing; needs an
    iPhone).

33. **The screenshot reader repeats two lists** (`myday/read.js`): the unit
    names joined together four times (`:104`, `:117`, `:257`, `:326`) and the
    pattern for days and months twice (`:105`, `:117`). Improves: a fix to
    either reaches every use. Risk: **low** (`my-day-privacy` and `my-day`
    cover it).

34. **A comment about privacy that is no longer true** (`myday/read.js:3`):
    "Only a time, a length, a known unit and a known place come out of here."
    The provider, and the unit and place as the email writes them, come out
    too, by Jose's picks. Improves: the next person to touch the reader isn't
    told it is stricter than it is. Risk: **low** (a comment).

35. **Two more very long functions**: `readSchedule` (`myday/read.js:64`, 289
    lines, 221 at #336) and `playGreeting` (`home-polish.js:307`, 259
    lines). Improves: the next change to reading a schedule is easier to get
    right. Risk: **high** for both (the first decides what is kept from a
    patient schedule, the second is the hello's motion). Like item 13, a
    refactor for `docs/refactor.md` if Jose asks, not cleanup.

36. **Leftovers in the test support files.** `tests/support/harness.cjs`:
    the `api: 'down'` and `'slow'` modes no check asks for (one has two
    identical answers, `:71`), four page notes nothing reads (`__console`,
    `__crashed`, `__failed`, `__bootMs`), and `devices` and `API_OK` exported
    for nobody. `tests/support/firebase-stub.js`: `ES` and `EN` (`:10`,
    `:14`), `__SEEDED_TERMS`, `__READ_LOG` and `__PENDING`, which nothing
    sets, so its "still waiting to be saved" answer is always no. Improves:
    easier to see what the checks really cover. Risk: **low** (never reaches
    the app; the full set must pass after).

## Rules

20. **`firestore.rules:175` (153 at the first audit) still allows `terminology-hub`**, the old
    single-document glossary that nothing reads or writes. A rule, not
    data: the documents stay whatever is decided. Removing the line closes
    a door nobody uses; it needs Jose to publish the rules. Risk: **low**.

## Seen on the way, not cleanup

- `api/check-events.js:217` checks the caller's secret only when
  `CRON_SECRET` is set (`if (secret && ...)`). If that setting is missing
  in Vercel, anyone can start the events watcher. Whether it is set can't
  be read from the repo: Jose can look in Vercel, Settings, Environment
  Variables.

## Done

- 2026-12-16: item 16 dropped, not done: `promo/src` is in use again (the Remotion video).
- 2026-11-11: items 1, 2, 3, 18 and 19 (Jose's pick, "Clean up the
  low-risk ones"). Out: nine unused pieces of script, two settings read and
  never used, 214 lines of styles nothing draws (the old doctor
  cards, the old study-goal and "ready" card, the heartbeat strip and its
  three animations, eight singles), a wrong line count and a wrong comment,
  ten `export`s nobody imported. Left in from item 3, to measure first:
  `.dl-floor.is-none` and `.prep-fc.is-b2`.
