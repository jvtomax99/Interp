# Handoff: My Day's new list is waiting for Jose's "push"

Written 2026-12-17 by the chat that built it. Delete this file once #336 is
merged and live and the cleanup offer below has been made.

## Paste this into a new chat

```
Read HANDOFF.md first, then AGENTS.md, docs/PLAN.md and the map at the top of
docs/ARCHITECTURE.md. My Day's new list (the day in clock order) is pull
request #336. Check whether it is merged and live, tell me in two short
parts where things stand, then ask me what comes next, your pick first.
```

## The goal, and the exact next step

Jose asked "Make my day more useful and beautiful". From four pictures of a
mock-up he picked **"Only the new look"**: every case on one line down the
card in clock order, a Now line, the free time between cases, a week row, the
day's sums. No link from a case to its briefing in this version. It is built,
reviewed by two separate helpers and in pull request **#336** (branch
`claude/vigilant-bohr-xakwce`).

In this order:

1. **#336.** Look at it first (`gh api repos/jvtomax99/Interp/pulls/336`).
   - Still open: it waits only on Jose's "push". Ask with buttons, "Push
     (Recommended)" then "Not yet". On "Push", merge it yourself with the
     head SHA pinned, wait for the "Bump version" commit on `main`, read
     Vercel's status on that commit, then tell him it is live with its
     `BUILD_ID` and notify his phone.
   - Merged: confirm the bump commit's deploy completed, if the last chat did
     not already say so.
   - To undo after a merge: revert the merge. Nothing stored changes shape.
2. **The cleanup audit is overdue** (pick: offer it now). `docs/CLEANUP.md`
   says the last one was 2026-12-16, after #322; a dozen pull requests have merged
   since. Offer `docs/cleanup-audit.md` with buttons "Run it now" (the pick),
   "Next session", "Skip this time".
3. Then what Jose asks for. If he asks what is next for My Day, the pick is
   the briefing from a case (under Later in `docs/PLAN.md`): it needs its
   spec and his OK first, and it was left out of this version on purpose.

## Merged, open, waiting

- **#336, open:** My Day, the day in clock order. The full set of checks
  passed on its final code (79 of 79 suites, 4,221 checks; three suites that
  have nothing to do with My Day stumbled once each under load and passed
  when run again alone; they are under Later in `docs/PLAN.md`). Not checked on a real iPhone or in
  Safari: the test browser is Chromium.
- Nothing else of this chat is open. No check-ins are pending.

## Questions for Jose (none blocks #336)

- **The red "No gap" words** on their pink well measure 4.19:1 in the light
  theme, under the 4.5:1 the rest of the card holds. It is the Hub's own
  pair (`--danger` on `--danger-soft`, 23 places), so a slightly darker red
  changes all 23. Pick: do it, as its own small change with before and after
  pictures. Under Later.
- **The My Day video** (the (i) beside the title) shows the earlier list in
  its first scene. Re-film that scene, or leave it? Under Waiting on Jose.
- **`AGENTS.md` says the full set of checks takes about 8 minutes.** In a
  cloud session it takes 20 to 30. The line can change only with his OK.

## Decisions in this chat (all in `SPEC.md` and `docs/features/my-day.md`)

- Only the new look. The briefing link is Later.
- The hour strip is gone: the list says the same with words on it.
- A finished case stays in its place. Two or more finished cases at the
  start of today fold into one line, only while a case is still ahead.
- When the list is drawn again the keyboard stays on the control it was on.
  A control that is gone hands it to the sign's own button or the list's
  title, never to another case's check.
- No new stored data. Nothing to paste in Firebase.

## Learned here

Everything is in `docs/FACTS.md`, "My Day's list in clock order
(2026-12-17)". The three a new chat will want first:

- Run the full set as three shares at once, each in the background with a
  2-hour limit (in `tests/`: `node run.cjs --shard=1/3`, `2/3`, `3/3`): 20 to
  30 minutes. One run in one go is cut off at 30 minutes without a result.
  Run a failure from a share again alone before believing it.
- Do not run `npm install` in `tests/` in a cloud session: its Playwright
  does not match the machine's browser (`docs/FACTS.md`, search
  "Playwright").
- A check that a thing "shows" proves little: two reviewers and one picture
  each found a bug that 190 passing checks had missed. Take a fix out again
  and see its check fail.

## Files to look at first

- `features/my-day.js`: `mydBody`, `mydTimeline`, `mydNote`, `mydSum`,
  `mydWeek`, `mydRedraw`, `mydRefresh`.
- `app.css`, the My Day block (search `.myd-head`).
- `docs/features/my-day.md`, section "The day in clock order".
- `tests/suites/my-day.cjs` (the browser) and `tests/suites/my-day-order.mjs`
  (no browser; the rules written out a second time).
- `docs/PLAN.md`, Later and Waiting on Jose.
