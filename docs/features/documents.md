# Documents (2026-12-10)

Status: **built, waiting for Jose's "push"** and for the new
`firestore.rules` to be pasted into the Firebase console.
Code: `features/documents.js`; the add sheet `#docAddOverlay` in
`index.html`; styles in `app.css` ("Documents"); the PDF reader in
`vendor/pdfjs/` (pdf.js 6.5.438 legacy build, Apache 2.0); checks in
`tests/suites/documents.cjs` and `tests/rules/rules.test.mjs`.

## What it is, who it's for

A reference library of **blank hospital forms**, read page by page inside
the app. For the interpreter team, on a phone between assignments, looking
at the exact wording of a form before or after a bedside sight translation.
First one: HMH's Spanish advance directive ("Declaración de voluntad
anticipada", form 12339S, 9-30-24, 6 pages). Jose picked "reference library
only" (2026-12-10) over sight translation practice, Ask Dr. Smiley about it
and read aloud.

## How others do it, and where ours differs

- Hospital policy libraries (PolicyStat, PolicyTech): only designated people
  publish, everyone reads ([UNM's PolicyStat guide](https://policy.unm.edu/policy-resources/policy-toolkit/policystat-navigation-guide.pdf)).
  Copied: only the owner adds or removes.
- Google Drive's app: in-app viewer, an "Available offline" switch per file
  ([Google help](https://support.google.com/drive/answer/2375012?hl=en-GB)).
  Offline is Later.
- iPhone Safari shows only page 1 of a PDF inside a page
  ([WebKit bug 253671](https://onbugs.webkit.org/show_bug.cgi?id=253671)),
  and opening the PDF leaves the installed app. So each page becomes a
  picture once, on the owner's phone, and readers only load pictures.
- Ours: one tap from More, no other app or account, the Hub's own photo
  viewer (pinch, double-tap, swipe to the next page), behind the team lock.

## What it does (version 1)

1. More, Reference, **Documents** (and a desktop sidebar row). A card per
   form: page 1 as a thumbnail, the title, language, page count. A to Z by
   title; the search box filters by title or language.
2. A tap opens the pages in the photo viewer (`openPhotoViewer`), "Page 2 of
   6", the dots below.
3. Owner only, **+ Add document** (top bar): one PDF or several photos (one
   per page), a title (filled from the file name), the language, and a
   required tick: "This is a blank form. No patient's name, record number,
   date of birth or signature is on it." Each page becomes a JPEG 1600 px
   wide (at most 4096 tall; photos never enlarged), quality 0.85, uploaded
   to `attachments/documents/<id>/p01.jpg` with the owner's `uid`, then the
   record goes through `queuedWrite()`. A page that hasn't uploaded in 90 s
   counts as stalled. On any failure the pages already up are deleted and
   the sheet stays open with the reason.
4. Owner only, **Remove** under a card, with a confirm: the record is
   deleted, its pages after it (`filesAfter`).

The list is read once a visit (at most once a minute), not by a listener at
startup: it changes a few times a year.

## What it does not do (version 1)

- Teammates can't upload (keeps filled-in patient forms out).
- No typed text, search inside a form, glossary highlights or English side
  by side (the scans are pictures; that needs checked text).
- No Dr. Smiley reading or explaining it, no read-aloud.
- No offline copy, folders, version history, Recently deleted copy, or the
  original PDF to download.
- Not in Home's search.

## Data

`hub-documents/{id}`: `title` (1 to 120 characters), `lang` (`es`, `en`,
`both`), `pages` (1 to 60 of `{url, path, w, h}`), `addedAt` (ms), `uid`.
Rules: the team reads; only the owner creates, updates or deletes, with
exactly those fields and `uid` its own. Storage needs no change (members
may upload photos under `attachments/`). The HMH form itself is **not in
the repo** (public repo, HMH's material): Jose adds it from his phone once
this is live.

## Measured (2026-12-10, local harness, Chromium)

Jose's 6-page CamScanner PDF (2.5 MB) became 6 pages of 1600 × 2079 to
2150 px, 245 to 487 KB each (2.4 MB in all), in about 1.1 s. Not run in
Safari's engine here (no WebKit in this container); Jose's first add from
his iPhone is that check.
