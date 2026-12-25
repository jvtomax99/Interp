# The doctor's page

Since 2026-10-14 (D1 of the Doctors redesign, `docs/PLAN.md`). Jose's
approved mockup: `docs/mockups/doctors/page.png` (HTML beside it). Code in
`index.html`: banner "Doctor page" (`renderDoctorDirDetail` and its
helpers), CSS block "Doctor page" after the `ds-mode-seg` rules. Checked by
`tests/suites/doctor-page.cjs`.

**Where it lives.** Still `#doctorDirDetailOverlay` / `#doctorDirDetailModal`
(classes `dp-overlay`, `dp-page`), so Back, Escape and navigation close it
like any sheet, and the term sheet and photo viewer open over it. Full
screen up to 760px wide (the page itself scrolls); above that a 640px sheet
(the overlay scrolls). Top bar and bottom bar are `position:sticky` in
whichever of the two scrolls.

**The screen behind it.** While the page is open, `#app` (the screen it
was opened from, usually Doctor Directory: its title and cards, and the
tab bar) is `inert`: a screen reader finds one title and nothing behind
the page takes focus. `syncAppBehind()` in `index.html` decides it, for
the page and the team-code lock together, so neither closing hands the
app back while the other is up; the dialogs' watcher ("Dialogs", the
observer per panel) calls it before focus moves in, and again before
focus goes back to the card. A sheet opened from the page (tips, edit)
gives focus back to the page when it closes. The top bar (Back) sits
outside `#app` and stays in reach. `small-picks.cjs`.

**What it shows.**
- Header: the photo (tap = photo viewer), else the specialty's pin in a soft
  tile with the initials badge. Pin: `specialtyPinKey(specialty, place)`,
  the `SPECIALTY_PINS` list (regex to pin key), fallback the place's pin
  (`groupIconKeyFor`). D3 reuses it for the list. Name 22/650; the dot and
  the tint come from `specialtyColor()`.
- Bento: navy tile = every term (research + team terms), one bar per tab
  (false friends pink, team terms white); no research = "Research this
  doctor". Where = place pin, place name (up to 3 lines), floor. Team tip =
  the first tip (up to 3 lines), who wrote it and the count; tap = the Team
  tips sheet. Jose tried layout B (one-line Where, tip strip, no navy tile)
  on 2026-10-20 and kept this one for its look; it was made compact
  instead: hero tile 64px, the short empty-tip text, the tab's description
  and the trust line in one block. Measured at 393x759 (typical: 7 terms,
  10-word definitions, no tip): first term at 503px (was 562), row 149px
  (was 171), 1 full row above the glass bar (was 0). Worst (37 terms,
  25-word definitions, long name, tip, place): 0 rows, the first term's
  text at 564px shows above the bar (was 576px).
- Tabs (`ds-mode-seg dp-tabs`, scrolls sideways): one per research tier
  (`researchTiers`), then Team terms (`customTerms`). Old flat research
  (`terms` with no `tiers`) is one "Terms" tab plus the "Older research"
  prompt. The active tab is `activeResearchTier.detail`. The tabs are
  sticky 62px down, right under the top bar.
- Rows: English 17/650, Spanish 17/550 navy, definition 15 ink-soft (14 until 2026-11-03);
  EN / ES buttons (`speakText`, en-US / es-US), 34px to see and 44px to hit
  (`::after`), 12px apart so the hit areas never touch. Under them the
  glossary pill (`.dp-gl`, 30px, 44px to hit, 14px below ES): "+ Glossary"
  or a quiet "✓ Glossary". Research tabs: "From Doctor Prep, not checked by
  the team." above the rows (`.dp-trust`, Jose 2026-10-20); not on Team
  terms. Team terms keep a foot line: Remove and who added it.
  Add all N new, the target domain, Research again, source and who updated.
- Glass bar: Start appointment (`doctorPagePrep` sets `PREP` from the
  doctor's specialty, then `startAppt`; with this doctor already running it
  just goes back to it; with another, it asks first),
  Flashcards (the briefing deck, `setCategory('prep')`; `openPrep` if no
  domain matches), Add tip (the Team tips sheet, over the page).
- Edit (pencil, top right) closes the page, opens the doctor's sheet, and `closeDoctorDirModal` reopens the page (`doctorPageReturnTo`).

**Specialty to domain** (`doctorDomainFor`): `SPECIALTY_DOMAINS` hints
first (specialty regex to domain-name regex, most specific first; Mental
Health is matched as `\bmental health` because "Develop-mental &
Neurology" contains "mental"), then `findBestDomainMatch`. No domain:
Flashcards opens the specialty picker, the appointment runs without one.
Add to glossary still uses `findBestDomainMatch` alone.

**The saved copy has no research.** `doctorDirToCache` leaves out
`researchResult`. Opening a doctor before the directory has loaded fetches
that one document (`doctorPageFetch`); a finished load redraws an open page;
offline the no-research card says the terms need a connection, never "Research
this doctor" (that costs an API call).

**Measured** (`docs/mockups/doctors/d1-review.md`): above the fold, axe,
speed, open questions for Jose (layout A or B, the "not checked" label).

**Redraws** go through `refreshDoctorDirDetail()` (keeps the scroll);
buttons pass a row number, `DP_ROWS` holds the rows on screen.

`initialsOf` now skips middle initials and trailing credentials
("Dr. Lori A. Leslie, MD" is LL); it is shared with chat avatars.

**Team tips** (D2, 2026-10-19; banner "Team tips (D2)"). `tips: [{id, text,
by, at, uid, editedAt?}]` on the doctor's document; `#doctorTipsOverlay`
(`openDoctorTips`, `renderDoctorTips`, `saveDoctorTip`, `deleteDoctorTip`).
- The old single `notes` shows as the first tip (`doctorTips`, by
  `updatedBy`, `id:'notes'`, `legacy`) until someone edits or deletes it;
  then it's written into `tips` and `notes` is deleted. No migration.
  Anyone may edit that one (the note was always open to everyone).
- Yours (`isMyTip`): the tip's `uid` is this phone's; a tip with no `uid`,
  your name. Others' tips show no Edit or Delete. Client-side only: the
  rules give `team()` the whole document, as before.
- Writes are one `arrayUnion` / `arrayRemove` each (`doctorTipWrite`), so
  two phones adding at once both keep theirs. `persistDoctorDirectoryEntry`
  saves with `mergeFields` minus `tips` and `notes`, so the sheet, Doctor
  Prep, team terms and merges never write a stale copy of them back (it
  also keeps research that a copy without it would have erased). `whole`
  (restore from Recently deleted) writes everything. Merging duplicates
  moves the others' tips and old notes onto the kept doctor.
- **A merge** (`mergeDoctorsInDatabase`, 2026-12-25) reads every copy fresh
  inside one transaction: the kept doctor, the bin copies and the deletes are
  saved together or not at all. It stops, changing nothing, when a copy is gone
  or its name or region is no longer what the person saw. With no answer in 12
  seconds it stops too; if the save was already on its way it says to check the
  list, and reads it again. When only the answer gets lost, the database's own
  code runs the work a second time: it finds the merge done and says so
  (`sent`). A team term is left out only when one already kept says all of it
  (same English, same Spanish and note, or nothing there).
  `doctor-merge.cjs` and the rules check hold it.
- **While a change is on its way** (2026-12-25) the button that sent it says
  Saving…, Removing…, Deleting… or Merging… and takes no second tap
  (`whileBusy`, `BUSY_TAPS`, `busyButton` in `index.html`), also after the page
  is drawn again or the sheet is closed and opened. Each change has its own
  key with the doctor in it (`tip:<doctor>:<tip>`), so nothing on one doctor
  waits for another. A doctor's sheet opened again before its save answers
  shows what was saved (`DD_SENDING`). An answer that comes late never closes
  a sheet opened since, or clears words that weren't the ones sent.
- Team terms (`customTerms`) follow the same rule since 2026-11-26
  (`doctorTermWrite`, one `arrayUnion` / `arrayRemove`; `mergeFields`
  leaves `customTerms` out too). Before, the sheet, a new term and a
  removed term each sent the phone's whole copy of the list, and the
  doctor list is read once per opening, so an old copy erased a
  teammate's later term. A merge now moves the others' team terms as
  well (it read a field named `terms` that no doctor has, so they went
  to Recently deleted with the duplicate). `team-terms.cjs` holds it.
- The doctor's edit sheet has no Notes box any more (Jose, 2026-10-19).
- Search, the list card and Ask the Hub read the tips (`doctorTipsText`).
- Back closes the top overlay (the last `.overlay.show`), so it closes the
  tips sheet before the page under it.

**The list** (D3, 2026-10-19; `docs/mockups/doctors/list.png`). In
`renderDoctorDirectory`: `doctorListCard` per doctor in `.dl-grid` (two
columns on a phone, `auto-fill` 200px on a computer), the standard finish.
- Card: the photo, else `specialtyPinKey` in a tile tinted by
  `specialtyColor`, the initials badge; name 17/650; specialty with its dot;
  the floor (`locationDetails`) or "No floor yet"; labels from
  `doctorListCounts`: terms (research + `customTerms`), traps (the
  falsefriends tier), tips (`doctorTips`, old note included). No research:
  "+ Prep terms" (`researchThisDoctorFromDirectory`, Doctor Prep filled in),
  shown only when `DOCTOR_DIR_STATE` is ok.
- The saved copy has no research, so `doctorDirToCache` keeps `_n:{terms,
  traps}` for the labels. `persistDoctorDirectoryEntry` drops `_n`.
- The whole card opens the page (role=button, Enter/Space). Edit is the
  page's pencil; Delete is in the doctor's sheet (`deleteDoctorFromSheet`,
  hidden when adding).
- **Arrangement** (2026-11-03, Jose's pick from the directory review): under
  the region chips, **Recent** (`doctorRecentHtml`): the last 5 doctors
  opened on this phone, newest first (`ih_recentDoctors`, 8 kept, written by
  `openDoctorDirDetail` via `noteRecentDoctor`); "Dr. " + last name, with the
  first initial when two share one; hidden while searching. Then **Sort**
  (`doctorSortMenuHtml`, `ih_doctorSort`, default Place): Place
  (`groupByLocation`, as before), Specialty (`doctorSpecialtyGroup`: the
  `SPECIALTY_GROUPS` list, specialty regex to a plain name and a pin, organ
  first so Pediatric Neurology is Neurology and Orthopedic Surgery is
  Orthopedics; then "Other specialties", "No specialty listed"; folds under
  scope `doctors-spec`), A to Z (`doctorLastName`: title, middle initials
  and credentials dropped, the last word; one heading per letter; the
  letter strip `doctorLettersHtml` on the right edge, tap or slide, only
  past 20 doctors and 3 letters, never while searching). Collapse all (`dl-fold`)
  ends the tools row, only when three or more groups fold. Group headings in the
  list are labels (`.dl-list .group-head`: no card, 17px name). The region
  question here is one line (`dl-mine`), not the full card. The specialty
  on a card breaks at its slash (`<wbr>`), never inside a word. Glossary
  domains were not used for Specialty: headings like "Peds ENT, Urology,
  Endocrinology & Nephrology" read badly in a directory. Checked by
  `tests/suites/doctor-list.cjs`.
- **Needs info** (2026-11-03, Jose's pick): cards no longer say "No floor
  yet" (no floor, no line). `doctorToolsHtml` puts "N need info" beside
  things to tidy; it counts the doctors in this view (region, search)
  missing a specific place (`NO_LOCATION_LABEL` or `HMH_NETWORK_LABEL`), a
  floor, or prep terms (`doctorMissing`; research judged only once the
  directory has loaded). Tapped (`setDoctorNeedsOnly`, per visit, not
  saved), the list shows only them, each card with "Missing: ..."
  (`doctorMissingHtml`) in place of the floor, a note on how to fill it in,
  no Recent, and "Show all doctors" to go back. Photos don't count: most
  doctors may never have one, so a count including them would cover nearly
  everyone.
- **Cleanup** (2026-11-03, Jose's pick "Mock up fixes 1-4", mockup OK'd
  in chat): the region tabs carry no numbers (a doctor with no place is in
  both North and South, so the three never added up); the title's one
  number is the list on screen, "25 doctors" or "17 need info". One row
  under the tabs (`doctorToolsHtml`): the Needs info chip (white with an
  amber dot; on, accent-soft "Needs info · N ✕", never navy: navy is for
  + Add), things to tidy, then "Sort: Place" (`doctorSortMenuHtml`, a
  native select laid over the words; the sort chips are gone) and Collapse
  all. The filter's note is one line, the pencil drawn. Every group folds,
  even a place with one doctor (`doctorGroupFolds`, Jose 2026-11-04; for a
  day groups of 1-2 had a static heading); in Specialty two or more of them merge (`mergeSmallDoctorGroups`) into
  "Other specialties". Places did too ("Other places") until 2026-11-04:
  Jose found Don Imus and 360 Essex gone from the list, so every place has
  its own heading again, and each folds like the rest. Left out:
  the topbar's three lines on phones, the search glyph, the panel behind
  search, data typos ("155 Polify Road", "Don IMUS").
- **Bold look** (2026-11-03, Jose's pick after the glossary and Home): list
  cards washed in the specialty's colour with a tinted shadow, the pin 72px
  tilted out of the card's top edge (a photo stays straight); the doctor's
  page opens on a colour hero (`.dp-hero`) in the specialty's colour, the
  name 28px in white, the specialty as a glass chip, the pin 104px tilted on
  the right. `--dp-vivid` is the specialty colour made deeper (oklch, where
  supported): the soft dot colours looked grey as a whole hero.
- Navy "+ Add" (`DOCTOR_ADD_BTN`) at the end of the section head; the
  topbar has no add button on this screen.
- Duplicates and old terminology: one "N things to tidy" button
  (`doctorTidyCount`: each duplicate group, plus 1 if any doctor is on the
  old terminology) opening `#doctorTidyOverlay` with the same banners. A
  running update shows on the list instead. The sheet redraws after a merge
  and closes when nothing is left. Finding and merging duplicates:
  `features/duplicate-doctors.js`; the old-terminology update:
  `features/backfill.js` (both moved out of `index.html` 2026-10-25).

On a computer the tier tabs don't fit their row (662px of tabs in 608px since
the sizes moved onto the scale, 632 before) and scroll sideways, as on a phone.
The tap check skips a tab that runs past the row's own edge.
