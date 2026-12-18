# The User Guide (Guide 2.0)

Moved out of `CLAUDE.md` so sessions read it only when they touch this.
Code is in `index.html` unless a file is named. The front page, its
search and the install steps (`renderUserGuide`, `guideHomeHtml`,
`setupGuideSearch`, `GUIDE_INSTALL_STEPS`) are in
`features/guide-front.js` (since 2026-10-24); the answers are
`guide/topics.js`. Keep this in step with the code.

**The User Guide (Guide 2.0).** The answers are one list, `GUIDE_TOPICS`
(with `GUIDE_SECTIONS`, in `guide/topics.js` since 2026-10-21: plain data,
loaded by a `<script src>` just before `index.html`'s script, so every
reader below finds it by name as before);
Dr. Smiley (`askRetrieve`) and global search read it, so it has to match the
app. The guide screen is search-first: the box filters answers (every word
required, words in the question count most), and its last row hands the
same words to Ask (`guideAsk`, patient-detail warning still applies). Topic
tiles open in place (`guideSection`, not navigation). An answer opens in a
sheet (`guideOpenSheet`, an `.overlay`, so Back closes it); some draw their
steps with small copies of the real controls (`GUIDE_STEPS`, keep in step
with the text). "Show me" (`guideShowMe`, `GUIDE_COACH`) dims the app and
lights the real button; it is not an `.overlay`, so the tab bar and the
dock stay visible, and Back/Escape close it. One Dr. Smiley at a time: the
guide's is in the search box; for a dock "Show me" it steps aside
(`body.gd-coaching`, then `smileyRider.sync()`, since the rider's observer
doesn't see body classes) and the tip has no face. "Copy link" gives
`?guide=<id>`, opened at startup. The first-week list and "New" badges are
on this phone only (`ih_firstWeek`, `ih_guideSeen`).

**The Hub's video: the tour with Valentina** (answer `promo`, first in
"Getting started"; since 2026-12-18, Jose: "replace the user guide video on
the hello banner with this new video"). 2 min 12 s, tall, made in
`promo/fabiola-guide/` (its `SCRIPT.md` has the words, the look, the consent
and the costs). **Valentina is an invented, AI-made guide, not a
real person**, and the guide says so. The first cut (live for some hours on
2026-12-18) showed Fabiola, AI-made with her agreement; she then asked for
her face to come out ("people will get jealous"), and Jose chose a new
face, a new voice and the name. **The film is not in the repo or the
deployed app**: it is made of bought Kling clips and ElevenLabs music, and
the repo is public. Three files sit in the Hub's Firebase storage under `tour/`, which
`storage.rules` already lets joined phones read, uploaded in the console
(never from the app): `guide-2.mp4` (720 x 1280),
`guide-2-poster.jpg` (its still) and `guide-2-thumb.jpg` (the Watch
card's portrait). The first cut's files were `hub-guide*`; the app no
longer asks for them, and they are deleted from storage. The copies to upload are made into
`promo/out/fabiola/upload/` (not kept in the repo).

The answer's `<video data-store>` has no address in the text; tags are
stripped for search and Ask, so it doesn't pollute them. `promoSource`
(`index.html`) asks storage for the address after `hubAuthReady`
(`promoStoreUrl`, 12 s limit; the answer is remembered for the run, a "no"
for 5 minutes) when the answer opens. Home asks as it paints, so by the
time Watch is tapped the answer is usually known and the address is set
inside the tap (an iPhone starts sound only from a tap). If the address
came but the film won't load, the older film takes over once (`error`). If storage can't give it (not uploaded, offline, not joined)
the older one-minute 3D film plays in its place (`media/hub-promo.mp4`,
`media/hub-promo.jpg`, from `promo/hub-blend/`). `sw.js` lets Firebase
pass, so the tour is never in the offline copy. About 1 GB of download if
all 41 phones watch it once.

`promoPlayer` gives it our own controls (play, time, seek, sound, full
screen; the phone's are off because the iPhone's full-screen player hides
its X while playing, Jose: "no X to exit"). Full screen (`.is-theatre`) is
the same element fixed over the page (never moved in the page, so playback
is never interrupted), with an X that never hides; Back, Escape, the X or
the end leave it, and closing the sheet pauses the video. It marks it
watched (`ih_tourSeen`; `ih_promoSeen` was the older film's, and having
watched that one doesn't count) at the end or past 15 s, and only when the
tour itself is what played (`data-film`), not the older film standing in. `watchPromo()` opens the
answer over Home (no navigation, Back closes it) and starts it with sound,
which the tap allows: Home has already asked for the address
(`promoThumb`), so the film can start on the tap; if the phone holds it
back, Play is on the picture.

**The Watch card** is `addPromoBtn` in `home-polish.js`, styled in
`home-polish.css` ("Watch" on the hello banner). Jose's pick of six
sketches, 2026-12-18 ("come up with suggestions to how to make the watch
button look better"; before it, a story bubble with a turning ring,
2026-10-19): a dark glass card like a video message, 211 x 80 on a phone.
Her portrait (54 x 66, white edge) with a small white play disc in its
corner, so her face stays clear, "A TOUR OF THE
HUB" in the banner's light blue, "with Valentina", a voice line of 16 bars
that moves like sound, and 2:12. It names the guide and that length only
once the portrait has come from storage (the picture's `load`,
`addPromoBtn`); until then, and whenever the older film will play, it shows
the Hub's own picture, "Watch the film" and 0:55. The bars move while the banner is on
screen (paused with the petals when it isn't), are still for reduced
motion, and hold still once the video is watched (`.is-seen`); the card
itself always stays (Jose, 2026-10-19: he watched it and the bubble
vanished). The portrait comes from storage; its address is kept on the
phone (`ih_guideThumb2`; the first cut's `ih_guideThumb` is removed) so Home paints it at once the next time, and the
Hub's own picture (`media/hub-promo-thumb.webp`) stands in until the first
answer and whenever storage can't give it. Bottom-right of the banner, its
right edge on Search's, 11px above it, in the band beside the Hackensack
sign (never over it). Under 380px it is smaller ("HUB TOUR", a 44 x 54
portrait) and under 340px the bars go, so it stays clear of the sign down
to 320px (measured: it starts at 148px there, the sign ends near 137px).

The addresses storage gives are links with a token in them: getting one
needs a joined phone, but the link itself opens for whoever has it. That
is how every photo in the Hub already works.
