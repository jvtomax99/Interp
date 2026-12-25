# FACTS — so nobody re-checks

What past chats measured, tried or settled. Moved out of `docs/PLAN.md` on
2026-11-10 so a chat no longer loads it at the start. Don't read it whole:
search it for the screen, file or word you are about to touch
(`grep -n -i "tab bar" docs/FACTS.md`), before measuring or retrying
anything. Add what you learn here, newest near the top, with the date.

**The rules emulator (2026-11-18).**
- `tests/rules/` holds its own packages (firebase-tools, rules-unit-testing),
  so the everyday `tests/` install stays small. The emulator refuses a rules
  file outside its project folder: the test loads the rules itself.
- In the Storage emulator an overwrite of an existing file is checked as a
  `create`, not an `update`: `allow update: if false` alone did not stop it;
  `resource == null` on create does.
- IPv6 isn't available in the cloud machine: the emulators bind 127.0.0.1
  (`tests/rules/firebase.json`); the ::1 warnings are harmless.

**Security pass (2026-11-15).**
- Rows used to load as `{ id: d.id, ...d.data() }`, so a field named `id`
  replaced the document's id. Load with `hubRows(snap)` (the document's id
  wins, a row with a bad id is dropped); a new collection listener uses it too.
- HTML-escaping does not protect a value inside a JS string in an `onclick`:
  `&#39;` turns back into a quote before the code runs. Pass values to inline
  handlers with `jsArg(x)`, never `'${x}'` or `JSON.stringify(x).replace(...)`.
- Firestore document ids may hold `"`, `'`, `<`, `>`: only `/` is refused.
- The new suite needs the browser already installed: a `tests/node_modules`
  playwright newer than it says "run npx playwright install"; delete
  `tests/node_modules/playwright*` and the harness falls back to the global one.
- A full `node run.cjs` takes over 20 minutes in the cloud. `feel.cjs`'s
  "Home at rest" hitch varies run to run (150.7 then 109.3 ms/s against 120).

**Screen morph and the repo scan (2026-11-14).**
- View Transitions, measured in the cloud Chromium: a named element is
  drawn above the page and photographed without its backdrop, so naming
  the tab bar or the domain search row (glass) dims them, and naming the
  banner hides the search row over its edge. Two elements with one name:
  "Snapshot capture failed", the whole transition dropped. The browser
  calls the update a frame late, so a tile tap then Back in the same
  instant ran Back first until `morphFlush` (`docs/features/screen-morph.md`).
- To photograph a transition mid-way: pause every animation whose
  `effect.pseudoElement` starts with `::view-transition` and set
  `currentTime` in milliseconds (a share of each animation's own length
  misleads: they differ).
- Repo scan (stars and licences read from GitHub that day). Worth adding,
  none started: leeoniya/uFuzzy (glossary search has no typo tolerance,
  `foldText` then exact match), open-spaced-repetition/ts-fsrs (Term
  Review steps are fixed, `REVIEW_INTERVALS`), dequelabs/axe-core (not in
  `tests/package.json`), huggingface/transformers.js with Whisper plus
  ricky0123/vad (auto-mark in the installed app; unproven on an iPhone).
  Maybe: tijnjh/ios-haptics. Looked at and dropped: Fuse, MiniSearch,
  Dexie, Workbox, Piper, Kokoro, LibreTranslate, canvas-confetti, uPlot,
  GSAP. No vetted English/Spanish medical glossary exists as a repo;
  PlanTL-GOB-ES/AbreMES-DB (abbreviations, 2019, Spain) only as a source
  to check against. `atlas/` is on human-atlas's latest commit. The app
  has no error reporting.

**The rule files shortened (2026-11-11).** `AGENTS.md` now holds every
shared rule once; `CLAUDE.md` only what is Claude's alone; the handoff
rules live only in `docs/PLAN.md`. Jose's picks that day: the list of
rules first, and "one short copy in the repo" for what his claude.ai
preferences also say. The dates and the "why" stories that left the rule
lines are kept here.

*When Jose set each rule:* speed never costs the look, 2026-10-15 (he
reversed S1's stopped petals and one-shot heartline for it); evidence
before confidence, and a preview plus a phone notification for every
finished job, 2026-10-17; buttons for options, and "Archive this chat",
2026-10-18; always say your recommendation, 2026-10-19; plain words,
"working on it" and "done", the first handoff rule, and the Action that
moves the version lines, 2026-10-20; handoff buttons, 2026-10-23 and
2026-10-25; a phone notification for every "push", and the two-part
summary, 2026-10-24; spec first, research first, challenge him,
2026-10-29 ("Not building" proposed that day, his OK 2026-11-11); "push"
as a button, and a notification when something goes live, 2026-11-03;
settings ready to paste, ask then install, and deploys only on a bump,
2026-11-04; Dr. Smiley's memory stays on the phone, 2026-11-06; the Hub
locked, 2026-11-07; one pull request per phase, no commits to `main`,
`SPEC.md` and `docs/PLAN.md`, the report style (was "sacrifice grammar"
for everything), `builder` never writes code logic, 2026-11-10.

*Why, for rules that now stand without their story:*
- Two tools pushed to `main` with neither told about the other
  ("Claude (git) Clear the grey haze under the hero", "ChatGPT (git)
  Restore curved photo fade behind home search", "ChatGPT (git) Apply
  approved glass hello banner"). Work was reviewed against a copy eleven
  commits stale, and the press glow died: a `.is-pressed` rule in
  `index.html` lost to an `#content.is-home` rule in `home-polish.css`,
  found only by measuring six cards' computed shadows.
- Deploy only on a bump: each merge used to deploy, then its bump deployed
  the same app again seconds later, and that filled the free 10 GB of
  Deployment Storage. Branches (`claude/**`) are turned off in
  `vercel.json` (`git.deploymentEnabled`) for the same reason.
- Version lines by hand: when every pull request bumped them, every open
  one conflicted with every other on those lines. The bump landed about
  10 minutes after a merge on 2026-10-20, behind the merge's test runs.
- The Firebase SDK was four blocking `<script>` tags: 8 s of blank screen
  on slow Wi-Fi.
- `pin-icons.js` used to download 9 MB of sheets and cut every pin out on
  a canvas at each launch (about 2.7 s on a phone).
- Migrations `oncologySplit` and `slangGlossary` were deleted once their
  flags read `true` live (2026-10-14; their code is in git history).
- Nine User Guide answers had drifted before the same-commit rule.
- `:has()` rules on `body` were most of Home's style work while
  scrolling. `body.dock-mini .tabbar-btn > span:not(.x)` made every tab
  bar tuck restyle every span on the page (S7b).
- Between 761 and 900px the sidebar and the tab bar used to show together.
- `DESIGN.md` is the only copy of the design values because `CLAUDE.md`'s
  copy went stale (`--ink-faint` kept its old, too-pale value for a week).
- `index.html`'s split finished 2026-10-25 (`docs/split-index.md`, phase
  4): the CSS is `app.css` (2026-10-21), Translate moved first
  (2026-10-22), the guide data 2026-10-21; what is left stays inline by
  design. Subgroup tiles on All domains: 2026-11-03. The squash and
  stretch pick: E3, 2026-10-19. `YOUR_VALUE_HERE`: 2026-11-10. The
  docs-only skip of the checks, and the six shares: 2026-11-10.
- The tests' suites cover: events-watcher login, Daily Drill, User Guide,
  the end-to-end journey, Dr. Smiley's gaze and his five performances,
  Home at rest, in headless Chromium with Firebase and the AI endpoints
  stood in for (`tests/support/`). `.vercelignore` keeps `tests/` and
  `.github/` out of the deployed site.
- The events watcher's login, as `CLAUDE.md` recorded it:
  - **The events watcher (`api/check-events.js`) has its own login.**
    `api/_service-login.js` signs a JWT with the service account in
    `FIREBASE_SERVICE_ACCOUNT` (Vercel setting, the whole JSON key; role
    Cloud Datastore User), trades it for a one-hour token and sends that with
    every Firestore call, which the lock doesn't apply to. Without the key it
    goes in unsigned, as before (practice mode only). Each run's report says
    which ("login"), and a refused key stops the run with the reason; a run
    reported "service account" on 2026-11-07, 14:42 UTC, before the lock. Putting a
    shared secret inside the documents it writes was rejected as a
    credential leak.

**Team Chat titles always theirs (Jose, 2026-11-11).** Fabiola Grijalva is
always Administrator, Liz Lind / Elizabeth Lind always Supervisor of
Language Services, Jose Vazquez / Jose V always Developer.
The name titles now come first in `chatTitleFor` and `myHubTitle`, over a
title given on Team access and the owner-code tag; E3's "claim" (giving a
name's title to an account switched the name off for everyone else) is
gone. Accepted cost: anyone typing one of those names gets the title.
Checked by `chat-titles.cjs` and `account-identity.cjs`.

**The notes trim (2026-11-10).** `docs/PLAN.md` was split into the working
list, `docs/PLAN-done.md` and this file; `CLAUDE.md` lost its repeats and
its copy of the design values (now only in `DESIGN.md`). Decided the same
day and still standing: `CLAUDE.md` does not hand its shared rules over to
`AGENTS.md` (a mistake there changes how ChatGPT behaves, for a small
saving); every rule for working with Jose stays written in `CLAUDE.md`,
and only the per-feature function names are left to `AGENTS.md`'s table.
Notes opened only when needed (`docs/assets.md`, `docs/design-rules.md`,
`docs/features/*`) were not trimmed.

**Old rules settled (Jose, 2026-11-10)**, when his general rules were added to CLAUDE.md:

- New session: the token triggers ("New session triggers" in CLAUDE.md); a chat
  runs phases in a row until one hits.
- Handoff: root `HANDOFF.md`, deleted once its work is done.
- Spec: `SPEC.md` for what, `docs/PLAN.md` for order, this file for facts,
  `docs/features/` for each feature's detail.
- Reports: status updates short, explanations in full plain sentences.
- Installs: normal project packages without asking (mention them);
  programs, plugins, connectors and anything paid still ask first.
- Settings to paste: one box per field, YOUR_VALUE_HERE where a secret goes.
- `builder` (Sonnet): text edits only; code changes stay on the main model.
- Kept as is: a phone notification after every finished job and when
  something goes live; "Push" as a button that merges with the head SHA
  pinned; one clarifying question for an ambiguous request.

- **Type (measured 2026-11-03).** Body text is weight 500 (`body` in
  `app.css`), about 2,000 visible pieces; moving it is not a tidy. Google
  Fonts serves Inter 100-700 only (no opsz axis asked), so 750/800 render
  as 700. The browser's `b` is "bolder": 700 under 500, 900 under 650.
  Inter's dynamic-metrics page moved: rsms.me/inter/dynmetrics is gone,
  the v3 formula is in the repo at tag v3.19 (`docs/dynmetrics/index.html`):
  tracking = -0.0223 + 0.185·e^(-0.1745·px) em. The Hub sets ~.01em
  tighter than it at every size. Dark theme `--sh-*` are black, `rgba(0,0,0,x)`,
  unlike the navy rule; why is not written down anywhere.

- **Kept from the old Next list when it was tidied (2026-10-23).**
  Knowledge brain data (K1, 2026-10-21): the only per-term, per-person
  record is `term-reviews/{who__termId}` (box 0-5, reviewCount, misses,
  lastResult, lastAt, nextReviewAt; latest state only, no history), fed by
  Term Review, Daily Drill round 2 and Doctor Prep flashcards
  (`prepMark`). Quiz practice (`ih_practice_v1`) is per question by
  CoreCHI exam domain, not glossary domain; `quiz-history`, `ih_warmup`,
  `ih_memory` hold nothing per term. S4: if glossary taps need more,
  draw fewer than 120 cards up front, a visible change, so ask Jose
  first. Home styles in layers: the greeting name, quote, name row, text
  block and banner are each one block; left as they are on purpose: the
  photo drift and scrim (one rule per mode), section heads, tile names
  and card titles (one per breakpoint); fold those when someone touches
  them. Method: list every rule for the element with its media context
  (comments stripped), work out the winner per breakpoint, write one
  block, delete the rest, then prove computed styles and boxes identical
  at 11 widths x short/long name x light/dark x penning (`Math.random`
  pinned) and the pixels at phone and computer size; Jose signs off.
- **Flaky WebKit tests, fixed.** dock-tuck's "Dr. Smiley shrinks with the
  bar" read his size mid-breath (fixed 2026-10-19: the loops are held at their
  start while he is measured, and the read waits for his scale to rest).
  startup-work's "afterwards the name itself is shown" failed twice on
  2026-10-20 (runs 39394492541, 39397824186) on PRs that don't touch Home:
  the pen moves 64 ms a frame at most, so a CI browser drawing ~3 frames a
  second stretched a 4 s pen past the test's 20 s. Fixed the same day: the
  pen has a wall clock (`cap` in home-polish.js, max(12 s, 4 x its length))
  that shows the name whatever the frames do, and the test waits up to 40 s
  and prints how long it took. 2026-11-08 (#253's red run, 36.7 s): each hand-over
  (`adopt`, Home building a new greeting mid-writing) started that wall clock afresh;
  one deadline now carries over (`end` in `write`), checked with Home rebuilt every 3 s
  at 2 fps (34.3 s before, 12.1 s after). A WebKit red on an unrelated PR: re-run once,
  then read the log; it names the suite and the check. A WebKit job
  "cancelled" at its 20-minute limit while installing the browser (#129,
  and #131 twice, 2026-10-23) was still in `playwright install --with-deps
  webkit` (its log ends with that process killed at cleanup). Cause found
  2026-10-26 (#158, #160 both runs): apt pulling ~117 MB (181 packages,
  fonts and media codecs) from azure.archive.ubuntu.com at ~40 KB/s. Since
  then the job runs inside Playwright's image
  (`mcr.microsoft.com/playwright:v1.56.1-noble`), which has WebKit and its
  packages; **bump that tag with `playwright` in `tests/package.json`**.

- **Proving a CSS move with computed styles: sort the properties.**
  `getComputedStyle` lists custom properties in the order the sheets
  declared them, so moving a sheet (inline to a file) reorders the list
  and every element's fingerprint changes with no value changed
  (2026-10-21). And compare against a second run of the old version: chat
  timestamps, the tab bar's lens and Home text under a sheet differ
  between two runs of the same code.
- **The suites can't see network cost**: the harness answers every file
  from memory at once. `tests/tools/first-paint.cjs` serves real files
  over Chromium's throttled network (2026-10-21).
- **`brain/data.json` is a snapshot** of the census, not live: refresh it
  with `cd tests && node tools/brain-data.cjs` (`--check` tells). A section
  the tool doesn't list goes to the cortex; a renamed one is reported.
- **The test harness serves only `/`** for the app's own origin; a suite
  that opens another page of ours (`brain/`) routes it itself
  (`humc-brain.cjs`).
- **The census (`tests/tools/census.cjs`)** counts a use only by name: a
  `window[name]` lookup or a name built in a string is invisible to it,
  and it says nothing about run order. A banner put inside a function is
  not a section; the census prints "Banner inside code" for one at the
  left edge. Proving a comments-only change to `index.html`: tokenize the
  inline scripts with acorn (comments are skipped) and compare old and
  new, plus the markup with the scripts cut out (2026-10-21: 226,941
  tokens each, identical).
- Recording a smooth, sharp clip of an animation from the tests' Chromium:
  `recordVideo` and the CDP screencast give CSS-pixel frames (blurry), and
  screenshots in a loop run at about 4 fps. What works: CSS `zoom: 3` on
  the element (re-rendered sharp), then slow time: `page.clock.install()`,
  CDP `Animation.setPlaybackRate` 0, and for each frame a cropped
  screenshot, every animation's `currentTime` moved on 1/60 s and
  `page.clock.runFor(17)` (the engine's timers). Every beat is caught.
  Pinch zoom is refused by the app's viewport.
- **Then two chats did M2 at once, the same evening (2026-10-19).** #73 and
  `claude/m2-memory-trainer-alt` (dropped, Jose's call; the branch stays
  on the remote, unmerged). Both chats checked the remote branches before
  starting and found nothing: the check only catches a chat that has
  already pushed. **So: push the phase's branch (an empty commit is fine)
  the moment you take the phase**, before reading code, and look at
  `git ls-remote --heads origin 'claude/*'` right before that push.
- **Two chats did M1 at once (2026-10-19).** #69 (`memory/lines.json`,
  approved) and #70 (closed, a second set with its own review page) were
  built in parallel from the same PLAN. Before taking a phase: fetch
  `main`, then look at the open PRs and the remote `claude/*` branches
  (`git ls-remote --heads origin 'claude/*'`); a branch named for the phase
  means another chat has it. Remote `claude/*` branches can't be deleted
  from a cloud session (the proxy drops delete pushes); Jose deletes them
  on GitHub or they stay.
- **The live site can't be fetched from a cloud session** (2026-10-19): the
  proxy answers 403 for interp-six.vercel.app and Vercel's file API refuses.
  What works: `list_deployments` (Vercel tools) gives the production
  deployment's commit and state; that commit's `BUILD_ID` is the live one.
  On 2026-10-20 `list_deployments` refused too (403, team scope
  "language-services"). What still worked then: GitHub's status API through
  curl (`https://api.github.com/repos/jvtomax99/Interp/commits/<sha>/status`),
  where the context "Vercel" with "Deployment has completed" means that
  commit is live. For a real page check, Jose adds the host under the
  environment's Allowed domains.

- OpenStreetMap (Overpass) and most websites are blocked from cloud sessions
  (DNS fails in WebFetch, proxy refuses curl); only WebSearch works. The HUMC
  buildings were modelled from Jose's photos plus WebSearch facts.
- The tests' Chromium has no H.264 (`canPlayType` is empty), so no suite can
  play `media/hub-promo.mp4`; only an iPhone or desktop Chrome/Safari proves
  playback. The suites check the button, the sheet and the "watched" rule.
- `sw.js` must never cache video: `caches.match` ignores Range headers, and
  iPhones play `<video>` only through Range (206) responses. `media/` is
  passed straight to the network, like `atlas/`.

- The practice screen re-renders on any data arrival (`ensureLoaded` ->
  `scheduleRender`), so entrance motion there must survive a re-render:
  `data-motion`/`data-sig` + `playPracticeMotion` resume it.
- `dock-tuck` measured Dr. Smiley while `dsBreathe`/`dsDrift` (infinite, on
  `.dock-smiley-bob` around him) ran, so WebKit failed his scale check by
  ~0.003 depending on the breath's phase (#57-#60, 2026-10-19). `rects()`
  now holds those loops at 0 for the read, and `settle()` waits for his
  scale to reach rest (WebKit read him mid-grow after a tuck). Measure him that way elsewhere.
  His scroll sway too (2026-11-07, #248's red run): `smileySway` leans
  `.dock-smiley` with an inline `rotate` written each frame, and on CI's
  WebKit it outlasted `settle()`'s 3 s cap; a 0.17 degree lean read him
  70.29 px for 70.08, so the scale ratio missed by 0.0024 (allowed 0.002).
  `rects()` now takes the inline rotate off for the read and puts it back in
  the same task; `settle()` logs "still moving after 3 s" when it gives up.
  #245's red run was the page (or browser) dying while it loaded ("has
  been closed" on the first evaluate, nothing checked yet): the harness logs
  a page crash, and dock-tuck opens the page again once, a second death
  still fails.
- Dr. Smiley's frames lookU, halfL and lookUR show a thin hard white edge
  around one eye patch (seen over the original base too, so it predates
  the brows). A clean-up of those three frames is open (Later).
- Meshy AI (3D) was looked at for Dr. Smiley on 2026-10-19: its auto-rig is
  a body skeleton for full-body, two-legged textured models; no face rig
  was found in its docs, and api.meshy.ai is blocked from cloud sessions
  unless added to the environment's allowed domains.

- **S4 first look (2026-10-19, `tests/tools/tap-trace.cjs`, domain tile on
  Home, iPhone UA, 4x, bar tucked after 9 s on Home).** Handler 330-520 ms,
  tap to paint 770-1,130 ms on this session's slow machine. Forced layout
  inside the click, in order: `watchDomainDock` (topbar height, every
  render), `smileyElsewhere` in `smileyRider` `topBar` (`getClientRects`
  on the lock screen's face, hidden under `#accessLock[hidden]`; ~170 ms),
  `void b.offsetWidth` restarting `#tgSmiley`'s pop, then `dockMorph`'s
  FLIP reads when the tucked bar opens. Skipping `[hidden]` faces and
  restarting the pop by alternating two keyframe names removed the first
  two; `dockMorph` then paid the same layout. 5+5 alternated: tap to paint
  median 848 ms before, 928 after (noise). Reverted. Like S3b (3): the
  whole new screen's layout is paid once by whoever reads first; only less
  work per screen shortens a tap. The click's "wait" (200-420 ms) is mostly
  how headless Chromium stamps a tap; viewport and `touch-action` are fine.

- **S3b measurements (2026-10-19, `tests/tools/startup.cjs`, iPhone UA,
  4x, interleaved 5+5).** This session's machine is ~2x slower than S3's:
  the S3 merge (22a28b8) itself scored worst task ~1,000-1,240 ms here, so
  compare only runs from the same session. (1) The first idle tuck set
  `--mini-w` on `<body>`: 911 of 1,420 elements restyled (`tuck-trace.cjs`
  MODE=var), a 290-550 ms task ~7 s after opening in 5/5 runs; on the bar
  instead, 0/5 (commit eaf3395). (2) `dockAfterRender`'s style read costs
  nothing in Home's render: `fitWave0`'s range rect (home-polish.js) forces
  the whole style + layout first, so the lens-glide-as-Web-Animation idea
  saves nothing at startup. (3) Forced reads in Home's render, in order:
  `watchDomainDock` (topbar height), `fitWave0`, `heartline.place`, the
  rail dots' `refresh`, `smileyInView`; all are synchronous on purpose
  (Back's scroll restore needs the final height). Moving them all to the
  frame (a `layoutSoon` queue, `navigateBack` flushing it before
  `scrollTo`) cut the render task to 290-450 ms but made the next frame
  1,040-1,340 ms (it already carries paint, `heroPetals`, pins; plus a
  second full restyle from `--dock-top`'s first write on `<html>`), worse
  than the 720-890 ms before. Dropped. (4) Home at rest: 1,586 elements on
  the page, 669 in Home's content, 284 of those more than 1.5 screens down.

- Back to Home restores the scroll right after the render, so anything
  that changes Home's height must happen in the render, not in a later
  frame: the rail dots row is 7 px (`destination-labels` fails 1130 vs
  1137 when they come late). The same check missed once on main in this
  container, so a single miss alone isn't proof; twice on CI was.
- WebKit (CI and so iPhones): a Worker made from a blob URL needs that URL
  until it has loaded; revoking it right after `new Worker()` lost the
  worker silently. Its computed style also reports a running transform
  transition's end value, so test a glide with `getAnimations()`, not by
  sampling positions.
- A CPU profile bills a forced layout to the script line that read first,
  so "self time" of `place`, `addCardPetals`, `applyHeroDrift` and the like
  is really the whole new screen's style + layout (~150-250 ms at 4x after
  a Home render). Moving one read only moves the bill to the next reader;
  use `tests/tools/startup.cjs`, which names the line behind each forced
  layout. In Chromium `window.scrollY`, `document.fonts.ready` and
  `document.fonts.load` all force layout.
- Startup repaints of Home (returning visit, stand-ins): the cache paint,
  loadData's (identical, skipped by `lastHomeHtml`), then real changes:
  Dr. Smiley's rank (`data-lv`, team points aren't cached) and the
  activity feed ("No team activity yet" until it loads). So on every open
  his outfit and the feed swap in after the first paint. Caching both
  would remove a full repaint and the swap; it changes what the first
  frame shows (better, but visible): Jose's call.

- Home's tap cards open their screen at once on the click (22-56 ms to
  the next screen), so anything a tap shows on the card itself is only
  seen while the finger is down. Start such feedback on `pointerdown`,
  never on lift or click. A scroll that starts on a card sends
  `pointercancel` ~50 ms in (Chromium, 18 px steps).
- The burst rings ride on the pin's `[data-pin]` holder; not every card
  has one (Home: 16 of 20 domain cards, 14 of 15 quick cards, 3 of 4
  tiles). Pick a card with a holder when measuring the burst: on one
  without, the burst costs nothing measurable.

- Chrome keys a class change's restyle on the last part of each rule that
  uses the class: a class or id there limits it to those elements, a bare
  tag (`> span:not(.x)`, the `:not` doesn't count) means every element of
  that tag on the page. Rules on body classes that change while you use
  the app (`dock-mini`, `ov-open`, `gs-open`, `dm-open`) must end on a
  class; dock-tuck checks it. Safari's engine may not pay this the same
  way (unproven); the trace is Chromium's.
- To see what a class change restyles: `tests/tools/tuck-trace.cjs` (trace
  categories `devtools.timeline` and
  `disabled-by-default-devtools.timeline.invalidationTracking`; events
  `UpdateLayoutTree` elementCount, `StyleInvalidatorInvalidationTracking`
  with the selectors). Adapt it for any other toggle.

- 2026-10-18 `scroll.cjs` came out in a third band: ~20-30% late while
  scrolling for all 16 runs, between the good (~7-9%) and bad (35-45%)
  bands seen 2026-10-17. Interleaving still makes before/after fair;
  compare only within one session's runs.
- An observer of class and child changes on `body` sees ~240 callbacks in
  a scroll run (frame meter text, tuck, pin taps); with 3 querySelectors
  each, ~90 ms at 4x per ~35 s run. Cheap enough for state flags.

- Jose's iPhone (iOS 18.7, installed, 60 Hz), build b1017.1752: scrolling
  Home 12 s: 10.5% late frames, 85 ms/s, worst 57 ms, none over 100 ms.
  Home still 17 s: 1%, 7.4 ms/s. So Home's cost is scrolling, not rest.
- Same phone after part 1 (#47), build b1017.2034, one 31 s run (13 s
  scrolling): scrolling 8.6% late, 66.9 ms/s, worst 49 ms, none over
  100 ms (was 10.5%, 85, 57: about a fifth less, same direction as the lab's
  9.1 -> 6.7%). The still part, worked out from the totals (18 s): ~1.2%,
  ~7.4 ms/s, unchanged. One run each side, so the size is rough. On
  Apple's scale (frame-meter.md) 67 ms/s while scrolling is still far into
  "distracting" (10+).
- Same phone after S7a (#49), build b1018.0223, one 29 s run on Home (13 s
  scrolling): scrolling 9.5% late, 76.7 ms/s, worst 61 ms (part 1's run:
  8.6%, 66.9, 49; before part 1: 10.5%, 85, 57). So no gain from S7a seen
  on the phone; one run each side, run-to-run spread unknown. The still
  part, from the totals (16 s): ~3% late, ~29 ms/s, and the run's worst
  frame (124 ms, the first over 100 ms on this phone) was in it; earlier
  runs ~1%, 7.4 ms/s. Cause unknown; S7a adds little at rest (the
  observer). Needs a repeat before reading anything into it. Lab gains in
  Chromium's style engine have twice not shown clearly on the iPhone, so
  only the phone decides an S-step.
- Same phone after S7b + S7c (#50, #51), build b1018.1746, one 28 s run
  on Home (12 s scrolling): scrolling 8.2% late, 53.5 ms/s, worst 47 ms.
  Best of the four builds on all three (before part 1: 10.5%, 85, 57;
  part 1: 8.6%, 66.9, 49; S7a: 9.5%, 76.7, 61). From before part 1 to
  now: hitches while scrolling down by about 37%. Still far into Apple's
  "distracting" (10+ ms/s). The still part, from the totals (16 s): ~2.7%
  late, ~27 ms/s, and again the run's worst frame (120 ms) was in it.
  Second build in a row with that (S7a: ~3%, ~29 ms/s, 124 ms), so it is
  likely real and not from S7b/S7c; before S7a still was ~1%, 7.4 ms/s.
  Cause unknown (a timer, the greeting or the meter's own start are
  candidates; untested). One run each build, so the spread is still
  unknown: Jose asked for 2-3 runs per build.
- Build b1018.2012 (after S3), one 30 s run on Home, on a **different
  iPhone** (402x874; Jose's usual one reads 393x852): scrolling 11.3%
  late, 86.9 ms/s, worst 53 ms; still part (from the totals, 18 s) ~26
  ms/s, worst 141 ms. Not comparable with the runs on his phone.
- Jose's iPhone (393x852), build b1019.1228 (S7d), 3 runs of ~31-37 s on
  Home (14-22 s scrolling), not reopened between them (run 3 began 138 s
  after opening): scrolling 69.7 / 62.2 / 78.3 ms/s, 8.1 / 7.9 / 8.9%
  late, worst 50 / 40 / 51 ms; still part (from the totals) ~7.3 / ~3.3 /
  ~7.5 ms/s, nothing over 51 ms. So one build's scrolling spreads ~62-78
  ms/s: single runs per build (S7a 76.7, S7b+c 53.5) were within or near
  that noise. The still-Home stall seen on b1018.0223 and b1018.1746 (one
  run each, 120-124 ms) didn't recur. Untested guess: it comes with a run
  started soon after a fresh open (data arriving, the opening's tail).
- 2026-10-19, Home left still (`tests/tools/idle.cjs`, UA=chromium, 4x,
  SCROLL=1): after the opening (~5.5 s from load) and after a scroll, no
  main-thread task over 50 ms in 27 s except one minor GC; the idle tab bar
  tuck (4 s after the last touch, `dockIdleRestart`) ran with no long task.
  So the phone's still-part stall (~27 ms/s, 120 ms) doesn't show in
  Chromium. With a fresh start the opening is busy until ~5.5 s at 4x (name
  pen, greeting sequence, badge pendulum, a 105 ms idle tuck at 5.3 s
  whose time is mostly forced style), so a run started within a few
  seconds of opening carries the opening's tail.
- The phone's "still" number is total minus scrolling, so it holds the
  meter's start (More closing), frames over 200 ms after a scroll and the
  idle tuck. The only app change between the ~7 ms/s build (b1017.2034)
  and the ~29 ms/s one (b1018.0223) was S7a (the `overlayFlags` observer,
  plus part 1's per-frame scroll read taken back out). Unproven as cause.
- Home's jobs at rest (2026-10-19): greeting word (`innerHTML`, every
  2.8 s), heartline (every 5.2-6.5 s: forced layout, then a 4.2 s
  `stroke-dashoffset` draw, not a compositor property), Dr. Smiley's idle
  (every 1.2-3 s, steps every 38 ms, a `getComputedStyle`), time labels
  (30 s), time of day (60 s), the idle tab bar tuck (once, 4 s after the
  last touch). Two body observers react to inserts anywhere: `overlayFlags`
  (3 querySelectors) and `pin-icons.js`'s, which re-runs `applyExactPins`
  in the next frame; the meter's own pill text (2 a second) sets off both.
- `tests/tools/scroll.cjs` with UA=chromium reproduces the phone's scroll
  number (~10% late at 4x). With the iPhone user agent it does not: Home at
  rest is ~96% busy there (Chromium runs the iPhone's CSS petals on its main
  thread), the phone 1%. CDP `synthesizeScrollGesture` doesn't scroll Home;
  touch drags (`Input.dispatchTouchEvent`) do.
- In this app a style pass costs ~1.2 ms at 4x even for under 10 elements;
  `:has()` rules were ~45% of style time while scrolling (all removed:
  11 -> 6 s). The first scroll position read in a frame pays the frame's
  style work; later reads are cheap unless something was written between.
- `scroll.cjs` sometimes goes bad from load (~35% late overall, ~45% while
  scrolling, main thread less busy): seen on the old code and the new, in
  streaks (3 runs in a row once). The machine or headless Chromium, not the
  app change; leave such runs out and say so.
- The hitch thresholds (under 5 ms/s good, 5-10 noticed, 10+ distracting)
  are from WWDC20 "Eliminate animation hitches with XCTest" (transcript).

- The smoothness meter (S6) times page frames with requestAnimationFrame;
  Safari's Core Animation work isn't in it. Its numbers compare runs on one
  phone; they are not comparable to perf.cjs (Chromium, 4x CPU).

- Headless Chromium (our Safari stand-in) does not show compositor gains:
  any running animation, composited or not, gets main-thread frames (one
  WAAPI `translate` on a div: ~30 ms of main thread at 4x over 420 ms;
  `transform` 70-90 ms). Compare layout and paint counts, not total
  task time, for transform-only work. Per-frame style recalc in this app
  costs ~150 us per animated element at 4x (the big stylesheet), so the
  number of animated elements matters. To see what fails to composite:
  trace with `blink.animations` and read `compositeFailed` on "Animation"
  events (8192 unsupported property, 131072 no visible change).
- WebKit (CI): don't start a Web Animation part-way by setting
  `currentTime` before it has started; on a turn-around the tab bar's
  pieces were never cleaned up (its `finished` never settled). Put the
  start state in the first keyframe instead, and keep a timer fallback for
  cleanup. Headless WebKit on CI also renders rarely: read animated
  positions inside `requestAnimationFrame`, and time steps in the page,
  not with Playwright waits (its round trips are slow).
- `smileySway()` sets Dr. Smiley's dock button `transform-origin: 50% 92%`
  inline; any scale on him has to account for that pivot.

- `perf.cjs` used to measure itself: its animation collector (every 60 ms)
  cost ~10% of an idle Home at 4x. It now holds during the idle windows; the
  2026-10-15 baseline idle numbers include that overhead. Its first "idle
  Home" window (load + 9.5 s) still catches the hello's thought cloud at 4x,
  so "settled" (load + 22.5 s) is the rest number.
- A kept greeting put back on a repaint of Home restarts every CSS animation
  inside it. Anything one-shot in the greeting must end in a static class or
  be rebuilt from a clock.
- Jose (2026-10-15): the endless petals and the looping heartline are part of
  Home's look. Don't stop them for speed; make them cheaper instead. The
  endless petals run mostly on the compositor (trace: main thread ~14% at
  rest with them, ~0.5% without).
- A frame loop on the page (requestAnimationFrame drawing a canvas) costs
  far more than its own work: Chrome then produces a whole Home frame
  (style, paint, commit) every vsync. The petals' drawing is 0.14 ms a
  frame, yet a page loop took idle Home to 99% busy at 4x. A worker on an
  OffscreenCanvas hands frames to the compositor with no page frame: 24%.
- Comparing two versions frame by frame: freeze both at the same moment
  (CSS: pause each animation and set currentTime; the painter:
  `__homePetals.freeze`) and diff the pixels. A paused CSS animation with
  a negative delay shows nothing while currentTime < 0, so pick moments
  every petal has already reached. Run perf.cjs before/after interleaved
  (before, after, before, ...), not in blocks: the machine's load drifts.
- Breathing, drift, the halo's turn and the streak flame are compositor-only:
  Home at rest with them running is ~0.5% main-thread busy (trace).

- Add to glossary's domain matcher (`findBestDomainMatch`) misses
  Cardiology, Psychiatry, OB/GYN, ENT and more (word overlap only). The
  doctor page uses `doctorDomainFor` (hints first). Moving Add to glossary
  onto it is a small follow-up; it changes where new terms are filed.
- This container has no WebKit (and must not run `playwright install`); the
  `webkit` CI job runs the doctor page, dock-tuck and startup-work suites
  in it, inside Playwright's image (its tag follows `tests/package.json`). `BROWSER=webkit` in
  `tests/support/harness.cjs`.
- Test fixtures: doctors pushed straight into `DOCTOR_DIRECTORY` vanish when
  the directory listener reloads; also write them to `window.__DB`
  (`seed()` in `tests/suites/doctor-page.cjs`).

- Firebase plan: Blaze. Reads ~23K/day, cost ~$0.17/month (2026-10-13).
- `terminology-meta/migrations`: `oncologySplit`, `slangGlossary` done.
- CCC (`cultureandlanguage.net`) blocks the watcher: HTTP 403 from Vercel.
- Moisés's frozen Dr. Smiley / no pen = Still mode or iPhone Reduce
  Motion, by design. Not a bug.
- This cloud container can't reach the live site, Firebase or third-party
  sites, and the Vercel connector can't read team logs. Ask Jose for
  screenshots.
- Vercel Deployment Storage (free tier 10 GB) hit 75% on 2026-10-14: each
  deployment is ~38 MB (34 MB is `atlas/`) and every push to any branch
  made one. Fixed: retention policy (Settings, Build and Deployment) set to
  1 day for canceled, errored and pre-production, 1 week for production;
  `vercel.json` no longer deploys `claude/` branches, so a PR has no
  preview link. If it nears 100% again, check Usage before anything else.
  It hit 100% on 2026-11-04: each deployment ~54 MB (36 MB `atlas/`, 11 MB
  `media/`), about 10 deployments a day, and 208 still listed back to
  10-17, so the 1-week production setting above was not holding (not
  explained: the setting isn't readable from the Vercel connector). Of
  the last 100 only 44 were bumps; the rest repeated the same app or
  changed only docs. Fixed: `ignoreCommand` in `vercel.json`, only "Bump
  version" commits deploy. Not done: moving `atlas/` and `media/` out of
  the deployment (would take each one from 54 MB to about 10 MB).
- Dead CSS method (2026-10-14): a class counts as used if its name appears
  anywhere outside the stylesheet (`index.html` markup and scripts,
  `home-polish.js`, `pin-icons.js`). Names built in code (`em-${role}`,
  `dm-${tone}`, `'ds-fx-' + kind`, `is-${why.k}`, `is-b${n}`, `n${n}`,
  `sev-${sev}`) look dead to a plain search and are live: check prefixes.
  `id="domain-${cat.id}"` is an id, not a class. Proof = every element's
  computed style (and ::before/::after) identical before/after on every
  screen and sheet, phone and computer, light and dark.
- Feature write-ups: `docs/features/*.md`. Moving them was checked line by
  line (every non-blank line of the old `CLAUDE.md` is in the new one or a
  feature file).
- Springs (S5, 2026-10-20): Apple's model, WWDC23 "Animate with springs"
  (stiffness = (2π/duration)², damping ratio = 1 - bounce) and WWDC18
  "Designing Fluid Interfaces" (100% damping on a tap; 80% only when a
  gesture carries momentum). Bounce 0 as CSS: `linear(0, 0.094, 0.274,
  0.456, 0.609, 0.727, 0.813, 0.874, 0.916, 0.945, 0.964, 0.977, 0.985,
  0.99, 0.994, 0.996, 0.998, 0.998, 1)`, CSS duration = 1.47 x Apple's
  (press .25 s -> .368s, screen .4 -> .588s, sheet .45 -> .662s); a
  swipe-dismiss would be bounce 0.2 (.607s, 1.5% past). Chromium
  serializes it as `linear(0 0%, 0.094 5.56%, ...)`. Later, sheets only: a
  JS spring that keeps the finger's speed (CSS can't).
- Sonnet 5.5 recipe (from the claude-api skill's migration guide): same
  price as Sonnet 5; effort levels recalibrated, so set `output_config.effort`
  explicitly (`medium` for search-then-write, `low` for chat/extraction);
  thinking counts toward `max_tokens`; `thinking: {type:"disabled"}` and
  forced `tool_choice` are 400s; a decline is `stop_reason: "refusal"` (HTTP
  200, empty content). Server-side fallback only retries cyber/frontier_llm
  declines, useless for medical text, so it's not used. Opus 5.5: effort
  default is `medium` (not `high`), thinking can't be turned off.
- This container has no Anthropic key for the app, so before/after answers
  are compared by Jose on the live app after merge. Doctor Prep caches
  answers in `doctor-research-cache`: test with a doctor not looked up before.
  Term lookup caches per term for 90 days (`term-link-cache`): test with a
  term nobody has opened reading for.
- Regions decided by Jose (2026-10-14): North + South; a view, not a
  wall (all chats open to all); each phone picks (`ih_region`); Jose stays
  the only owner. South sites: the Shore hospitals, Raritan Bay, Carrier;
  JFK is North. Details: `docs/features/regions.md`.
- Weekly code report: Routine "Weekly code cleanup report", Mondays 11:51
  New York, report-only, phone notification.
- Cleanup audit, 2026-11-11 (`docs/CLEANUP.md`). `npx knip` and `npx
  depcheck` are no use on the app: with no import lines they call nearly
  every file unused (81 in `tests/`, 57 in `promo/`); their one real
  finding was a package `tests/tools/rules-e3.mjs` needs. What works: count
  every function, constant and class name across the repo by script, then
  check by hand for names inside `onclick="..."` and names built from
  pieces (`'is-' + state`, `'ds-fx-' + kind`, `'op-' + look`,
  `city/${key}-paint${n}.webp`). Checked clean then: every picture, clip
  and sound is used; all 110 paths in `sw.js`'s list exist; every suite is
  in `run.cjs`; `home-polish.css` has no unused class.
- `startup-work`'s rare red in GitHub's WebKit job is the page crashing,
  not a wrong result (2026-11-11, #266's first run): "Target page, context
  or browser has been closed [the page crashed]", 32.9 s after the pen
  appeared, the same 32 s as on `main` (a0d66e0) the day before. The six
  Chromium jobs passed and the one re-run of `webkit` passed with no
  change. Not known: why WebKit's page dies about 32 s into the hello.
- The WebKit "crash" on Home is a freeze, then WebKit's kill (2026-11-11,
  `tests/tools/webkit-crash.cjs`, runs 42940783637 and 42943466243 of the
  "WebKit crash probe" job). The page stops answering 1 to 6 s after it
  opens, memory flat (about 600 MB at 1x), and is killed 18 to 28 s later.
  In round two 27 of 300 opens froze with animations on; with Reduce
  Motion 0 of 80 over rounds one and two.
  Not the cause: the pen's worker, any worker, OffscreenCanvas, the pen
  (Dr. Smiley Still froze 8 of 60 with no pen), memory, or a stuck call
  (every traced call had returned). In that browser the page draws about
  5 frames a second at 3x and holds about 1.3 GB.
  Third round (run 42995104071): it follows the hello's canvas
  (`.home-wave-canvas`, `home-polish.js`). With every canvas hidden 0 of
  60 froze, though the script still drew into it; petals hidden 8 of 60,
  all CSS animations off 8, no filters or blur 10, Dr. Smiley's CSS
  animations off 1, unchanged 4 (each of 60). All three rounds, 880
  opens: 0 of 200 froze with no canvas on screen (Reduce Motion 140,
  canvases hidden 60), 62 of 680 with it (4 of 80, 27 of 300, 31 of 300). So the drawing code
  does not hang; this WebKit build (Linux, WPE) freezes putting a canvas
  that changes every frame on screen. That part of WebKit is different
  code on an iPhone, and Jose's phone test says iPhones don't do it: 0
  freezes in 30 full closes and opens (2026-11-11, Reduce Motion off). So
  the hello was left as it is, and `startup-work.cjs`'s first open now
  says when the browser froze and opens once more, in the WebKit job only
  (two freezes in a row
  still fail; a page that answers and shows the wrong thing still fails).
  Its later opens have no such retry: neither red run was there. To
  measure again: Actions, "WebKit crash probe", Run workflow.
- Keeping saved data (2026-11-15): `navigator.storage.persist()` is asked from `queuedWrite`, once per opening. Headless
  Chromium always answers no, so a test can only see that it was asked (spy on `navigator.storage.persist`), never a yes. The same
  browser link as below was needed again on 2026-11-15 before any suite would start.
- The cloud machine's Chromium and the tests' Playwright can disagree
  (2026-11-11): the machine had build 1243, `tests/` pins Playwright
  1.56.1, which looks for build 1194, and every browser suite failed to
  start ("Executable doesn't exist at
  /opt/pw-browsers/chromium_headless_shell-1194/..."). What worked, for
  that chat only: `mkdir -p /opt/pw-browsers/chromium_headless_shell-1194/chrome-linux && ln -sf /opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell /opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell`;
  the full suite then passed. Never `playwright install` here. A lasting
  fix is Jose's call (`docs/PLAN.md`, Waiting on Jose).

## My Day's list in clock order (2026-12-17)

- `mydRefresh` draws the card again with `innerHTML` and used to put the
  keyboard back by counting buttons. A button that comes and goes before
  others moves that count: pressing Enter on "Next day" landed the keyboard
  on "Day before" (Today had appeared), and when two finished cases folded
  at the minute's redraw, "Add to Calendar" became "Open the Hub here" and
  "+" lost the keyboard to the page. It now finds the control again by where
  it is, which button it is and what it does (its `onclick`). Naming the
  control only for a day change and a fold, the first fix, missed every
  redraw the clock makes.
- A control that is gone must not hand the keyboard to whatever now stands
  at its count either. That was left as the last resort, and a second
  reviewer ran it: with the keyboard on the check of the day's last case,
  the case ended, the list moved on to tomorrow, the keyboard sat on
  tomorrow's first check, and one Space checked it off. A gone control now
  hands over to something that cannot check a case: the sign's own button
  (for +15, which lives only while its case runs) or the list's title
  (`<h2 tabindex="-1">`, never a stop on the way, with the card's ring).
  Home's card is drawn again at the same moments and dropped the keyboard to
  the page each time; both go through `mydRedraw` now.
- A ring is drawn round an element's box, not round its words. The title was
  a 44px box (11px of padding above and below, so it lined up with the
  arrows) and as wide as its room (`flex:1`), so its ring stood a pixel out
  of the card, ran through the line of sums under it and, on two lines, cut
  into Today. Seen only in a picture; the check then read just "solid 3px".
  The room above and below is a margin now and the title is as wide as its
  words (the free room is its right margin). On two lines a box still fills
  its room (CSS cannot shrink a box to wrapped words), so while the ring is
  on, Today takes 6px of that room and the ring ends a pixel before the
  pill. With 6px less, the two widest dates of the year ("Wed, May 26,",
  108.8px, in 107.3px on a 320px phone) broke onto a third line: a title's
  part is `nowrap` now, so it runs 1.5px into the ring's 2px of air
  instead. A check that a ring "shows" has to measure where the ring is.
- A check that measures a control right after its sheet opens can catch the
  sheet still growing (`modalIn` ends at `scale(1)` from .98): on a busy
  machine a 44px chip read 43.6 and the check failed two runs in six. It
  waits for the animations on the chip and what holds it to end.
- In a cloud session (4 cores) the full set of checks takes 30 minutes and
  more in one go, not the 8 that `AGENTS.md` and `tests/README.md` say, and a
  background command is stopped after 30 minutes unless it is given a longer
  limit: the first full run of this change was cut off without a result.
  Three shares at once (`node run.cjs --shard=1/3`, `2/3` and `3/3`, each in
  the background with a 2-hour limit) run every suite exactly once
  (`shards.mjs` holds that) and finish in 20 to 30 minutes. Three browsers
  at once is a busy machine: in the last run of this change three suites
  that have nothing to do with it stumbled once each (`guide.cjs`,
  `credits.cjs`, `daily-drill.cjs`) and passed when run again alone
  (`node run.cjs guide credits daily-drill`). Run a failure from a share
  again alone before believing it, and say in the report that you did.
- "10:30 AM" at 15px, weight 650, is 70.02px wide in Inter (measured in the
  test browser; the first note here said 66px, which was an estimate written
  down as a measurement). That is the whole 70px column, so the time's box
  takes 4px more from the card's padding (`.myd-t`, `margin-left:-4px`).
- A line that says something about two cases has to stand between those two.
  `mydNote` counts free time from the last case that takes time, and leaves
  out every case checked off by hand (the live app's rule, older than this
  list); drawn directly above the later case, "3h gap · until 6:00 PM" stood
  under a checked 5:00 case. It is drawn above the hand-checked ones it runs
  past, the finished start of the day aside (`i > lead`). The first fix
  hopped only over cases checked ahead of their time, so the gap dropped
  back under a 5:00 case checked at 5:10 while a 4:30 case still ran. A
  clash does not hop: above a checked case it would name the wrong one. And
  `x.at <= c.at` made each of two
  cases that start together the other's "earlier" case: two "Overlaps", one
  of them above the first, where three free hours were.
- A separate reviewer found those by running the app on days the suite did
  not have (a pair starting together, a case checked ahead, a long case with
  a short one inside it). `tests/suites/my-day-order.mjs` now draws 8,000
  made-up days and holds each to the rules; it failed 12 of its 17 checks on
  the first build.
- Those rules were weaker than they read. The second reviewer changed the
  code one line at a time and the suite still passed with a clash allowed to
  hop, with the hop taken out, and with the fold starting at three cases. A
  rule that reads the app's own function for its truth cannot fail, and
  neither can one that another rule already implies; "8,000 days" was 4,000,
  each drawn twice. Now each of 8,000 days, drawn folded and opened, must
  also be, line for line and mark for mark, what the rules give when written
  out a second time in the suite (`byRule`), the arrangements chance seldom
  gives are planted one day in ten and counted, and 28 one-line changes of
  the logic each fail it (the script that makes them is not in the repo: to
  repeat it, change one condition of `mydTimeline`, `mydNote` or `mydSum`
  and run the suite).
- "Done by" read the last end of every case, so a case checked ahead of its
  time held the day open ("done by 6:00 PM" with the last real case ending
  at 3:00). It is the end of the last case still to finish.
- An `inline-block` round words that can be wider than their line takes the
  whole line, so what follows starts the next one: a long place left
  "· Shah" on a line of its own, at 393px too. Only the provider is boxed
  now (it breaks whole); the place wraps like any words.
- `white-space:nowrap` on the fold's hours ran "10:00 AM – 12:30 PM" 15px
  under its arrow on a 320px phone, which is also an iPhone SE or mini with
  the display zoomed. The hours break only after the dash now (no-break
  spaces before AM, PM and the dash).
- The widest date the day's title can show is "Wed, May 20," at 109.2px
  (17px, weight 650), found by measuring all 366. Beside Today and the two
  arrows the title has 113px on a 320px phone only with Today trimmed there.
- An absolutely placed `::before` takes taps for its element. The 2px line
  runs on under a check in a tall row, and a tap on it there did nothing
  until it got `pointer-events:none`.
- Seven days cannot be 44px each inside the card on a 320px phone (the card
  is 284px). There the week takes the card's whole width, 41px a day, 56px
  tall.
- The fold's hours are on a second line because "3 done · 8:00 – 11:30 AM"
  on one line broke at "AM" at 393px and worse below.
- A new item of the list is drawn with the same three lengths
  (`--myd-t`, `--myd-x`, `--myd-in` on `.myd-list`), or it leaves the line.

## My Day on every phone (2026-12-16)

- Account sync's fingerprint and join see `ih_myDay` only through
  `SYNC_VIEW` (cases, gone, learned, learnedCleared), so a phone-only field
  changing (feedSig, feedAt, lead) never triggers a sync or travels.
- The 2026-11-11 browser link (1194 to 1243) was needed again before any
  suite would start.

## The 2026-11-24 "does it look thrown together" audit

- Measured clean, so don't re-check without a reason: no sideways scroll
  on any of 28 screens at 320, 360, 390, 820, 1180, 844x390 and 1440 wide;
  no broken pictures; no picture without `alt`; all 361 functions named in
  `onclick=` and the other inline handlers exist once the app is up; no
  `href="#"` or empty links; one `console.log` in the app (the build line,
  on purpose); no TODO, placeholder or "coming soon" text.
- The only way to open a screen by address is `?open=`, and it accepts four
  names (`chat`, `events`, `notifications`, `updates`), so there is no
  in-app "unknown screen" a link can reach. `setCategory` with a made-up
  name draws an empty glossary ("Nothing here yet").
- The app follows only its own dark switch (`ih_theme`), never the phone's
  `prefers-color-scheme`; `404.html` does the same.
- The tab title is set in `render()` (`syncDocTitle`): a domain's own name,
  `SCREEN_TITLES` in `index.html`, then `ASK_SCREEN_NAMES` in
  `features/ask-hub.js`. A new screen needs a name in one of the two.
- Vercel serves a root `404.html` for unknown addresses on a site with no
  build step. Not confirmed on the live site from a cloud session (it is
  blocked): after the merge, open a made-up address on a phone.
- `campus3d/index.html` is generated (`docs/mockups/cchi-city/live/gen.py`),
  so its head was left alone; it has a title but no description or icon.

## Private repository (2026-12-02 and 03)

- Why the tests changed: GitHub's test time is free only on a public
  repository. A private one gets $12 a month on the free plan, $18 on Pro
  (Jose has Pro, $3.99 a month through Apple), at $0.006 a Linux minute:
  about 2,000 and 3,000 minutes. With the full set on every change, one
  change cost 141 billed minutes (#306: 70 on the pull request, 71 on
  `main`), and the 30 days to 2026-12-02 held at least 397 full runs,
  about 28,000 minutes (an estimate: each counted as #306's).
- Jose's rule: pay nothing. So (his OK, 2026-12-03) GitHub runs only the
  quick check on each change (`run.cjs --quick`: the 10 `.mjs` suites, 8 s
  of suites on the cloud machine, one job), and the full set weekly and by
  hand; every tool runs the full set before opening a pull request
  (`AGENTS.md`). Estimate, to measure after the first week: about 1,500
  minutes a month. The version bump takes 12 to 24 s a run.
- What a private repository does not change: the app and its address.
  Vercel's "commit author must be the owner" rule "does not apply to
  collaborators on personal Git accounts" (vercel.com/docs/git, "Deploying
  private Git repositories"), and this repository is on a personal
  account, so the robot's bump commit should still deploy. Confirm with the
  first change after the flip; flipping back to public undoes it.
- GitHub Pages is on: `jvtomax99.github.io/Interp/` serves the whole of
  `main`, notes included (`/AGENTS.md`, `/CLAUDE.md`, `/docs/PLAN.md`
  answered 200 on 2026-12-02). `.vercelignore` covers only Vercel. On Pro,
  Pages keeps publishing from a private repository, so it has to be
  switched off too.
- The steps, Jose's, after the test change is live: Settings, Pages,
  Source: None; then Settings, General, Danger Zone, Change visibility,
  Make private. No card on GitHub means extra minutes can't be charged;
  they stop until the 1st.
- Forks 0, stars 0, watchers 0 on 2026-12-02. Plain downloads leave no
  trace.

## The second "thrown together" pass (2026-12-02)

- Re-measured after Classes, 29 screens (Classes, the briefing and More
  added) at 320, 360, 393, 820, 844x390, 1024x600, 1440 and 2560 wide: no
  sideways scroll, no broken picture, none without `alt`, no doubled id, no
  page error, no stray "undefined" or "NaN" on screen, every tab title its
  own. The only failed requests were the test stand-in's own.
- On the live site (read through the Vercel connector, which a cloud
  session can use although the site itself is blocked): a made-up address
  gets `404.html` with a real 404, and `/AGENTS.md`, `/docs/PLAN.md` and
  `/tests/package.json` are not served (`.vercelignore` works).
- Fixed, `site-front.cjs` holds each: Dr. Smiley's "Ask" tag was in Arial
  on every phone screen (a `<button>` does not take the page's face; the
  tag now names `--sans`); a `console.info` left in `features/classes.js`;
  the manifest's `background_color` was the old cream `#F5F3EC`, now
  `--bg`; `index.html` opened a `<script>` before `<head>`, which pushed
  the charset past the first 1024 bytes; at 320 wide with Back showing the
  title read "Interpreter H" (76 of 108px), so at 340 and under the logo
  steps aside there.
- Left as they are: the two close buttons' cross (`.dd-detail-close`,
  `.folder-close`) is drawn by the browser's own face, a symbol either way;
  boxes on a computer (901px and up) are 13 to 15px, the 16px rule is the
  phone's; `campus3d/index.html` has no icon or description, but it is
  only shown inside the Hub and `robots.txt` keeps it out of search.
- Sizes as sent (gzip): `index.html` 331 KB of 1.05 MB, `app.css` 125 KB
  of 578 KB, `features/` and the lists about 900 KB before compression.

## Long dashes (2026-11-25)

- On-screen wording has none; `site-front.cjs` reads every string in the
  app's files (comments left out) and fails on a new one. Its short allow
  list is the code's own uses: the Home quotes ("quote" \u2014 author, split
  before drawing), the dash accepted when someone types "term \u2014 meaning",
  the lone dash shown for a missing Spanish term in Ask, the join in the
  history sent to `api/ask.js`, `brain/index.html`'s tidy-up of titles,
  the seed term "Duffy-null" (the live copy is in the database) and
  `HMH_NETWORK_LABEL` (saved doctor records may hold it word for word).
- A False Friend's `means` puts its short form before "; " or ": ". The
  appointment briefing, Appointment and Ask show only that part.
- Corner sizes (2026-11-25): before the scale, `app.css` and
  `home-polish.css` held 253 hand-typed corners in 27 px values next to
  three `--r-*` names already used 148 times (an earlier line here said no
  scale existed; it was wrong). All now sit on `--r-xs` 6, `--r-sm` 10,
  `--r-md` 14, `--r-lg` 20, `--r-xl` 26; no corner moved more than 5px
  (30 to 26). Dr. Smiley's face has no px corner in the stylesheets. Five
  shapes were pills typed as a number (half their height) and are now
  `999px`: `.op-reader`, `.op-ring`, `.op-lr`, `.dock-smiley-tag`,
  `.doc-research-cache-refresh`. The `.gs-*` classes are the global
  search, not the guide's steps. `corner-scale.cjs` measures ten screens
  but does not open the opening, the "Show me" spotlight, Ask or the
  briefing; those were checked by reading (review, 2026-11-25).
- Search hints (2026-11-25, phone 393 and 360 wide, 16px Inter): the room
  for a hint is 243px / 210px, and 111px / 78px on a domain or All domains
  (beside "+ Add"). Needed: "Search terms, definitions, Spanish
  equivalents…" 363px, "Search a word, a meaning, or a specialty…" 320,
  "Search doctors, specialties, locations…" 296, "Search providers,
  specialties, places…" 291, "Search Heart Failure & Cardiac" 232, "Search
  All domains" 145. All are clipped (`text-overflow:clip`), none fits.
  Fixed the same day (Jose's picks: the "two things" style, the same
  wording on a computer): the longest hint is now 206px ("Search a name or
  specialty"), a domain and All domains say only "Search" (54px; the
  domain's name stays in the label a screen reader hears), and search
  boxes end in "..." if one ever runs out. `search-hints.cjs` holds it. A
  new hint has about 24 characters to work with.
- The top bar's four round buttons (`tgBack`, `tgTheme`, `tgBell`,
  `tgAvatar`) are drawn 36 x 36 on a phone and tapped across 44 x 44
  (2026-11-25, Jose's pick over drawing them at 44: that made the bar 53px
  and cut "Interpreter Hub" to 88 of its 108px at 360 wide with Back
  showing). `.tg-brand` (the Home link) is 32 tall.
- Not fixed, found the same day: at 360 wide, inside a screen (Back
  showing) with a sync badge in the bar ("3 unsent" or offline),
  "Interpreter Hub" is cut: 84 of 108px before the tap-area change, 78
  after (the 2px wider gaps). At 393 wide it fits.
  Fixed 2026-11-25 (Jose's pick from two pictures): the badge there is
  already only a 23px dot (30px for a count) and the title was short by
  exactly that (85 of 108px measured that day, offline), so the badge could not shrink; at 380 wide and under,
  with Back showing and a badge that stays (`has-sync-held` on the bar:
  offline or a problem), the logo (`.tg-mark`) steps aside. Not while
  "Syncing" (about 3 seconds): the title would jump 44px on every save,
  so there it is still cut for those seconds. Back also shows on Home
  once there is somewhere to go back to, so the rule applies there too.

## Stress checks (2026-11-25)

- How to force each failure in the tests, and what was fair: `tests/tools/stress-fail.cjs`.
  `ctx.setOffline(true)` alone does not stop a routed request, so "offline"
  also aborts `/api/` and MyMemory; a database write that never answers is
  `window.__gate = () => new Promise(() => {})` (what Firestore does with no
  offline cache); the stand-in's `.add()` is not gated, so a new provider
  "saves" in any fault: test a refused write on a `.set()` path. An action
  fired from `page.evaluate` must not be awaited, or a hanging write hangs
  the tool.
- An inline `<span>` ignores `overflow`, `text-overflow` and so its
  `white-space:nowrap` just runs off the box: that was Home's activity
  line and the search panel's second line. Turning one into
  `inline-block` with `overflow:hidden` moves its row by 1 to 1.5px
  (the baseline changes); wrapping, or `inline-block` without
  `overflow`, moves nothing for text that fits (measured against the
  live version at 393, 360 and 1440).
- A "stays inside its card" check must not clamp to the card itself: a
  card with `overflow:hidden` then passes with the word cut off. And a
  searched word is split by its highlight, so measure the tail.
- Already good, no need to re-test: chat and terms offline (kept on the
  phone, the badge counts them), phone storage full, Ask the Hub's five
  failure messages, Translate (falls back to the machine translation),
  email sign-in, long text in chat, Ask, a doctor's card and page, the
  briefing, Recently deleted and the edit sheets.

## Kept-on-the-phone saves (2026-11-26)

- The doctor list and the provider list are read once per opening
  (`.get()`, no live listener); doctors are also kept on the phone
  (`ih_doctorDirectory`). So any save that sends a list or a whole
  record from the phone's copy can undo a teammate's later change.
- The outbox stores plain text, so it can't hold the database's "add
  to a list" marker as it is; an entry has to say "add this" and be
  turned into the marker when it is sent.
- A finished helper's report survives a machine restart in its
  transcript file even when it was never delivered: the last entry's
  `SubagentHandback` input holds it.
- Firebase's upload page documents `pause()`, `resume()` and `cancel()`
  and says nothing about retrying after a dropped connection.
- Step 2 (2026-11-26). A doctor edit kept in the outbox is 232 bytes when
  it holds only the changed fields, on a doctor with 50 KB of research
  (`doctor-outbox.cjs`); whole, 200 of them would not fit the phone's
  5 MB. Live records were not read.
- Providers and events are not kept on the phone (no saved copy; read in
  the code), so a cold open with no signal shows neither.
- Wi-Fi that is connected but dead sends no "online" event when it
  comes back: a flush that started while it was dead times out after
  12 s and nothing starts another. Found when a test hung; the outbox
  now retries every 30 s while changes wait and the phone says online.
- In a test, let the stand-in database answer again before
  `ctx.setOffline(false)`: the "online" event starts a flush at once.
- `set` with `mergeFields` creates a missing record, `update` refuses
  one ("not-found"). A late edit of a doctor deleted elsewhere is an
  `update` for that reason.

## Check link (2026-11-26)

- A test that clicks by a word (`text=Check`) takes the first match in
  the page, hidden or not: the new "Check link" button in the term form
  broke `daily-drill.cjs` on GitHub only after the pull request went up.
  Scope such a click to its sheet (`#warmupSheet >> text=Check`), and
  before adding a button, search `tests/` for its word.
- Node's `net.BlockList` judges an IPv4 address as its IPv6 spelling
  too (`::ffff:a.b.c.d`), so `::/8` in the same list refuses every IPv4
  address. `api/link-check.js` keeps two lists.
- `zlib`'s sync unpacking has no size limit unless `maxOutputLength` is
  given: 809 bytes of brotli unpacked to 512 MB.
- Vercel shows "Building" for a branch for a few seconds before the
  ignore step cancels it; the deployment list then reads CANCELED.
- The cloud machine restarted twice in this chat, each time while a
  button question was open; the answer still arrived. Branches pushed
  early lost nothing.

## Classes (2026-12-01)

- ElevenLabs from a cloud session: the key the proxy adds reaches the
  speech endpoint (`POST /v1/text-to-speech/<voice>` gets past auth; the
  reply carries the audio, so nothing is downloaded from a link), but it
  lacks `user_read` and `voices_read` (401 on subscription and voices).
  Use the ElevenLabs connector for the voice list and the credit balance:
  starter plan, 40,000 a month, refills on the 12th; 4,698 left on
  2026-12-01. Bella is `hpp4J3VqNfWAUOO0d1Us` (premade); a Latin American
  Spanish e-learning voice: Veronica, `UcpB3f4Ne4RRTJYYSYto`.
- Kokoro on this machine: about 30 s of work per slide clip; installs with
  `pip install kokoro-onnx soundfile` and the two model files from GitHub
  (github.com is reachable). Clips came out at 13 to 16 characters a second.
- Slide pictures: 26 at 1920 x 1080 WebP quality 82 are 1.64 MB; 1280 wide
  only saves 0.6 MB.
- A patient-details pattern needs a closing word boundary: without it
  `DOB` matches "dobutamine" and `MRN` matches "mRNA".
- The spreadsheet `lvad-terms.csv` says domain "Cardiac", but the app's
  domain is "Heart Failure & Cardiac" (id `cardiac`), and the CSV importer
  (`features/csv.js`) matches the name exactly: those rows would all be
  refused. Find a domain by id, not name.
- `window.speechSynthesis` can't be replaced in Chromium (a getter); a test
  stands in for it by overwriting `speechSynthesis.speak` and `.cancel`.
- The test harness's stand-in database runs `migrateClassWords` on boot, so
  in `classes.cjs` all 59 class words show as in the glossary.

## Documents (2026-12-10)

- iPhone Safari draws only the first page of a PDF in an iframe or embed
  (WebKit bug 253671), so Documents turns every page into a JPEG on the
  owner's phone with pdf.js and readers load pictures only.
- pdf.js 6.5.438's legacy build is two ES modules (`pdf.min.mjs` 538 KB,
  `pdf.worker.min.mjs` 1.3 MB); renamed `.js` in `vendor/pdfjs/` so Vercel
  (and its `nosniff` header) serve them as JavaScript. Loaded with
  `import()` against `document.baseURI`, not the feature file's folder. In
  6.x `PDFDocumentProxy` has no `destroy()`: destroy the loading task.
- `safeSrc()` drops a relative image URL: test fixtures need absolute ones
  (`https://interp.test/hero.jpg`).
- Desktop tool screens hide the sidebar: check a sidebar row from Home.
- Jose's 6-page CamScanner scan: 1.1 s to 6 JPEGs of 1600 px, 2.4 MB total.

## My Day (2026-12-15)

- Vercel's free plan runs a timed job once a day, so alerts at a set minute
  come from Google Cloud Tasks, in the Firebase project (already on Blaze, so
  no new account): a million operations a month free, 30 days ahead at most
  (its docs, read 2026-12-15). Check what the Hub already has before
  proposing a new service.
- The phone makes a task's name and stores it first, so it can cancel even
  when the answer is lost while the phone sleeps. Google answers 409 to a name
  it has, or had within 24 hours: never reuse one.
- `serviceToken(env, fetch, scope)` gives a token for one Google service; the
  default is Firestore.
- `push-subs` is readable by the whole team, endpoints and keys included, so
  any endpoint that sends to an address the caller names has to check that it
  is the caller's own.
- Reading Jose's agency email in a cloud session works with the app's own
  reader: serve the repo locally, `import('/myday/scan.js')` in Playwright,
  `wordsIn(blob)`, then `readSchedule` (2026-12-17). Never commit the
  screenshot or its words: they hold patients' names. The suite's copy
  (`my-day-privacy.mjs`, "third agency email") has every name and number
  swapped. On that email Tesseract's line boxes overlap by about 2 px (lines
  19 px apart, words 21 px tall), and the same picture can keep or lose the
  phone's clock between runs, depending on what is read just under it.
- A wrong My Day reading on Jose's phone can be an old copy of the app: run the reader from before the last fix
  (`git show <commit>^:myday/read.js` and `guard.js` into a folder, then `readSchedule` on the same words) and compare
  with his screenshot before changing anything (2026-12-18: it matched "Case, No place yet, Dr.feldman" exactly).
- Tesseract's `createWorker` never settles when a file fails to load; only its
  `errorHandler` says so. `myday/scan.js` races it against that and a timeout.
- `sw.js` used to keep a saved copy of `GET /api/*` and answer with it first;
  it no longer touches `/api/`.
- In a cloud session Playwright 1.56 wants browser build 1194 and the machine
  has 1243: a folder with that name whose `headless_shell` runs the installed
  one, and `PLAYWRIGHT_BROWSERS_PATH`, is enough.
- Web notifications on iPhone (MDN browser-compat-data 8.1.13, read 2026-12-16):
  no `tag`, `renotify`, `requireInteraction`, `actions` (buttons), `vibrate`,
  `image` or `timestamp`; `silent` from iOS 16.6; `title`, `body`, `data`,
  `close` and `getNotifications` from 16.4, Home Screen apps only. So a
  notification can't replace another by its tag there: close the old one by
  something in `data`. The 1 to 4 buzzes close their extras by `tag`, which
  that data says iPhone lacks: not proven either way until tried.
- My Day's screenshot reader (2026-12-15, Jose's agency email at 1179 px
  wide): the table's letters are about 10 px tall. At that size Tesseract
  drops or misreads short words ("FL" as "EB", "IMUS" missing, "1ST FL" as
  "1STFL" or "1ISTFL"). Doubling the picture with high-quality smoothing alone
  did not fix it; doubling plus darkening grey ((v - 90) * 1.6) read 7 of 7
  places. It costs about 1.6x the reading time. A screenshot's text never
  goes in the repo: the checks use a made-up copy of the email.
  On Jose's second email (2026-12-16) all 9 cases came out with the place as
  written and the right day; a place OCR reads with a stray number
  ("1ISTFL") is dropped by the room check and falls back to known pieces.
- Apple Shortcuts on Jose's iPhone (2026-12-16): Find Calendar Events with
  "Notes contains ..." or "Start Date is after (Current Date)" found nothing;
  "Start Date is in the next N days" plus "Calendar is <name>" works. Find
  stores the calendar by name, Add New Event by id plus name (read from the
  shared file: `https://www.icloud.com/shortcuts/api/records/<id>` gives a
  download URL for the plist). Deleting a Find line can reset the last one
  to "in the next 7 days" across every calendar. Remove Events asks before
  it deletes and lists the events. Shortcuts has no entry under Settings,
  Privacy, Calendars.
- The full check set took over 25 minutes in a cloud session on 2026-12-16 (40 of 78 suites), not 8: give
  it a background timeout of an hour or more, or run it in parts (`node run.cjs <suite> ...`). On 2026-12-17
  the default 30-minute background limit cut it off again at 62 of 78: read this line before starting it.
- Calendar subscriptions (2026-12-16, read from Apple's and vendors' pages):
  Apple publishes no refresh interval for a subscribed calendar on iPhone;
  vendors say it follows Settings, Calendar, Accounts, Fetch New Data, and
  When I Work says "several minutes to several hours". RFC 7986's
  REFRESH-INTERVAL is a suggestion; X-PUBLISHED-TTL is Microsoft's; which
  of them iPhone honours is unknown. Google Calendar is said to refresh in
  8 to 24 hours. The feed lives inside `api/my-day.js` rather than a new
  file: 10 `api/*.js` functions are in use, and Vercel's Hobby plan has had a
  12-function cap (not re-checked on 2026-12-16).
- **The checks on GitHub's machine** (2026-12-25). The weekly full run of
  2026-12-21 failed six checks that pass here. Causes, each reproduced:
  (1) Chromium there snaps letters to whole pixels (`--font-render-hinting=full`
  here gives GitHub's numbers to the decimal: "10:30 AM" 2.8px to spare, not
  the 3 and more a phone has). `support/harness.cjs` now launches with `none`.
  (2) Its Chromium can't play H.264, so the tour's MP4 fails and the older film
  takes its place; the guide's check serves a small WebM (`support/film.webm`).
  (3) The screenshot reader gets "Details" right there and wrong here, so one
  place reads "Sanzari Bldg, Suite 202"; both are accepted.
- `rest(page, selector)` in `support/harness.cjs` waits until an element has
  stopped moving. Use it before measuring anything that comes in with an
  animation: a fixed wait is too short on a busy machine.
- **The rules check runs in a cloud session** (2026-12-25): Java is there and
  the emulators download (`cd tests/rules && npm install && npm test`).
- **Firestore's rules inside a transaction** (tested against the emulator,
  2026-12-25): a delete is allowed when its bin copy is written in the same
  transaction, but a bin copy that is already there may be overwritten only
  while its item still exists *after* the write. A merge that finds an old
  copy in the bin therefore refreshes it first, in a write of its own.
