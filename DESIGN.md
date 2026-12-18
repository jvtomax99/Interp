# Interpreter Hub — Design Reference
> A calm hospital-blue glass app for one-handed use between assignments: soft color-mesh ground, white cards that lift when pressed, navy and cyan from the Hackensack Meridian logo, Inter everywhere.

**Theme:** light and dark (`html[data-theme="dark"]`)

Read this before any visual change, whatever tool you are. It is the
reference for values; `AGENTS.md` holds the rules for where a change goes
(Home's look in `home-polish.css`, everything else in `app.css`), and
the history behind a value is written beside it here (it used to be in
`CLAUDE.md`, where a copy of the tokens went stale). The values here are
measured from the code; when one changes, change it here in the same commit.

The Hub is an installable web app used mostly on phones, in a hospital,
often with one hand. Surfaces are cool and crisp, built on the Hackensack
Meridian blues: a soft color-mesh background, white cards with a bright top
edge and a navy-tinted shadow, and real backdrop blur only on the fixed
chrome (header, tab bar, search, sheets). Jose's bar is "high end",
"dynamic", "alive": new screens inherit this system, they never invent a
second one.

## Colors

Tokens on `:root` at the top of `app.css`; the dark theme redefines the
same names.

| Name | Light | Dark | Role |
|---|---|---|---|
| `--bg` | `#F4F6FA` | `#0E1420` | Page ground under the color mesh |
| `--bg-hi` | `#FAFBFD` | `#141B29` | Raised ground, wells |
| `--paper` | `#FFFFFF` | `#1A2233` | Cards, sheets, inputs |
| `--ink` | `#151C2C` | `#EBEFF7` | Headings and body text; never pure black |
| `--ink-soft` | `#5A6478` | `#AEB7C9` | Secondary text, counts, meta |
| `--ink-faint` | `#6B7489` | `#8C97AD` | Hints, placeholders, the quietest labels. 4.7:1 on paper, 5.4:1 on dark paper (was #98A1B3 / #707C93, 2.6:1 and 3.8:1: under WCAG's 4.5:1 for text; darkened 2026-11-04, the feel audit's phase 5, Jose's pick) |
| `--line` | `#E2E7F0` | `#2B354A` | Borders and rules |
| `--line-soft` | `#EEF1F7` | `#232C3E` | Inner dividers |
| `--accent` | `#0F5FA6` | `#4C9FE0` | An SVG fill (icons, marks). Not a button or link color: as a background it appears on exactly one element |
| `--accent-2` | `#2E8BD0` | `#6BB4EA` | Focus rings, small highlights |
| `--accent-soft` | `#E8F1FA` | `#1B3350` | Tinted wells behind accent marks |
| `--navy` | `#252E6D` | `#7C93E8` | The brand navy: sidebar, Dr. Smiley's card, the strong button |
| `--cyan` | `#01B8E6` | `#4FD8F5` | The logo's cyan: small live marks |
| `--danger` | `#C2485C` | `#E17B8C` | Errors, risk, delete |
| `--danger-soft` | `#FBECEF` | `#3A2029` | Behind danger text |
| `--good` | `#2B7354` | `#6FC79C` | Correct, done, saved (was #2F7D5B, 4.4:1 on its soft tint; 5.0 since 2026-11-04) |
| `--good-soft` | `#E7F5EE` | `#16302A` | Behind good text |
| `--warn` | `#8A6420` | `#E3BC6A` | Amber, caution: Check link's "Moved", Classes' "Unchecked" (a token since 2026-12-01, its third use) |
| `--warn-soft` | `#FBEEDC` | `#3A2F17` | Behind warn text |

Domain colors (one per glossary domain) feed the icons through `--ic-fill`
and `--ic-line`. Every neutral is blue-shifted; there is no pure gray.

- The offline badge (`.tg-sync.is-offline`) still writes the light pair by hand, in both themes; moving it onto `--warn` would change its dark look, so it waits for Jose's OK.
- **Classes' Listen button** (`.cls-listen`) is the primary gradient; in the dark theme it keeps the light theme's pair (`#2E8BD0` to `#0F5FA6`), since the dark accents leave white text at 2.4:1.

## Typography

### Inter: the interface
All interface text, headings included. Loaded from Google Fonts as the
variable font, weights 100 to 700 only (`index.html`, the fonts `<link>`):
anything asked above 700 renders as 700.
- **Weights:** 400, 500 (body text, set on `body`), 550 (medium), 650 (strong). No others; `tests/suites/type-tokens.cjs` fails on any other.
- **Bold inside text:** `b`, `strong` and bare `h1`-`h6`, `th` are 650 (an element rule in `app.css`), not the browser's 700, or 900 from "bolder" inside a 650 parent.
- **Heading levels: one title per screen** (Jose's pick, 2026-11-25). A screen's title is its one `h1`, the headings straight under it are `h2`, cards under a section `h3`: never skip a level. The tag says the level and a class or its container says the look, so a retag never changes the size (the styles select both tags: `.section-head :is(h1,h2)`, `.home-sec-head :is(h2,h3)`). A screen with no visible title of its own (Link Directory, 3D Body) carries `<h1 class="sr-only">`. Pop-up sheets keep their own title (`h2` or `h3`). `tests/suites/heading-levels.cjs` holds it.
- **Letter spacing goes with the size.** One token per band of sizes, never a value picked per element:

| Token | Value | Sizes |
|---|---|---|
| `--tr-sm` | `0` | 11 to 13px |
| `--tr-body` | `-.015em` | 14 to 16px |
| `--tr-head` | `-.02em` | 17 to 18px |
| `--tr-title` | `-.025em` | 19 to 23px |
| `--tr-big` | `-.03em` | 24px and up |
| `--tr-caps` | `.06em` | ALL-CAPS labels, any size |

The values are what the Hub already used most at each size (measured
2026-11-03). Inter's own guide (its v3 "dynamic metrics" formula, `tracking
= -0.0223 + 0.185 × e^(-0.1745 × size)` em) asks for about .01em less
tightening at every size; the Hub has always set a little tighter, and
keeps it.

### IBM Plex Serif: quoted human speech only
Ask the Hub answers, review lines. Nowhere else.

### IBM Plex Mono: codes and machine labels
Team codes, small machine labels. Its own letter spacing; outside the token rule.

### The Home hello banner: the one exception
Jose's pick, "style 8": the name in Parisienne, the quote in Lora italic,
the author in small Inter capitals behind a short rule. Block "Hello banner
lettering" at the end of `home-polish.css`. These two faces appear nowhere
else, and the banner's own weights and spacing are outside the token rule.
The words sit over two soft local shadings, never a card.

How it is built (`home-polish.js`): `keepQuoteEnd` keeps the quote from
ending on a lone last word; `fitWave` shrinks a name too wide for its line
(Dr. Smiley never moves or resizes for a name). On the first hello after
the app opens, the name is written by a small navy ball of light (`namePen`,
Jose's pick "look A"). The pen path is worked out on the phone from the
letters themselves (`penPathOf`: a canvas on the page, then `penTrace` in a
worker: thinning, a left-to-right walk, accents and i-dots last) and kept
per name in `ih_penPath`. The real name waits invisible (`.is-penning`, at
most 6 s before the writing starts, and a wall-clock cap on the writing
itself) under an SVG copy that is revealed behind the ball. Reduced motion,
Still, a hidden page or any failure: the name is simply there.

### The Watch card on the hello banner
Jose's pick of six sketches, 2026-12-18: a dark glass card like a video
message, bottom-right of the banner in the band beside the sign, never over
it. Navy glass (`rgba(24,34,92,.82)` to `rgba(12,18,52,.66)`, blur 14px, a
white hairline at 24%), corners `--r-lg`; the portrait 54 x 66 with a 2px
white edge, corners `--r-md`, a 22px white play disc in its corner so the
face stays clear. "A TOUR OF THE HUB" in `#7FE3FF` (`--fs-cap2`, 650,
`--tr-caps`), "with Valentina" (`--fs-call`, 650; "Watch the film" and
the Hub's own picture while the older film stands in), then 16 bars in
`#7FE3FF` to `#2E8BD0` that rise and fall (0.9 s) and the length. 211 x 80
on a 393px phone. Under 380px it is smaller ("HUB TOUR", a 44 x 54
portrait); under 340px the bars go and the length stays. The bars are the
only thing that moves: paused off screen, still for reduced motion and once
the video is watched. Block '"Watch" on the hello banner' in
`home-polish.css`.

### The opening's badge: the other exception
The opening (`features/opening.js`, block "Opening (Badge in)" in
`app.css`) draws Jose's real staff badge: its lettering keeps the badge's
own sizes (8 to 23px), Georgia italic for the title and the HMH lettering,
and the lockup "*Interpreter* Hub" in Cormorant Garamond (italic 500,
upright 600). Its `.op-*` rules are outside the token rule like the hello
banner; Cormorant appears nowhere else. The words around it ("Tap your
badge to begin", "Welcome in") are Inter on the tokens. So is the 1-minute
film's line under the name and its player (`.op-tour*`, `.op-tv*`). The
logo carries no circle or badge: a light crosses it, cut to the mark's
shape (white at .9, left to right in about 1.4 s every 6 s, off in Still,
with reduced motion and after the badge tap). The stage rises by the home
bar's height less 4 px (`--op-sb`) so nothing sits under the bar. The
player is not on the stage, it is real pixels on the type, spacing and
radius tokens, white on `rgba(6,9,22,.86)` with a 20px blur, frosted pills
for its buttons and a white pill for Enter the Hub.

### Type scale

**Every size is one of these ten steps** (Apple's iPhone type scale, which the Hub's look is built on); `tests/suites/type-tokens.cjs` fails on any other, except display sizes of 36px and up (the Home hello name, big numerals). Nothing is under 11px, Apple's smallest. Tokens `--fs-*` in the "Visual refinement" block of `app.css`. "Weights seen": the most common, measured on 17 screens, phone and desktop (2026-11-03); 17px and up is always 650.

| Role | Token | Size | Weights seen | Spacing |
|---|---|---|---|---|
| caption 2 | `--fs-cap2` | 11px | 550, 650 | `--tr-sm` |
| caption | `--fs-cap` | 12px | 650, 500 | `--tr-sm` |
| footnote | `--fs-foot` | 13px | 650, 500 | `--tr-sm` |
| subhead | `--fs-sub` | 15px | 650, 500 | `--tr-body` |
| callout | `--fs-call` | 16px | 650, 500 | `--tr-body` |
| headline | `--fs-head` | 17px | 650 | `--tr-head` |
| title 3 | `--fs-t3` | 20px | 650 | `--tr-title` |
| title 2 | `--fs-t2` | 22px | 650 | `--tr-title` |
| title 1 | `--fs-t1` | 28px | 650 | `--tr-big` |
| large title | `--fs-large` | 34px | (not on those screens) | `--tr-big` |

**Inputs are never under 16px** (iOS zooms the page in on anything smaller).

## Spacing and layout

- **Spacing scale:** `--sp-1` 6px, `--sp-2` 9px, `--sp-3` 13px, `--sp-4` 17px, `--sp-5` 26px.
- **Icons:** rows and tab bar 24px (`--ic-row`), list rows 28 (`--ic-list`), tiles and cards 32 (`--ic-tile`), banner 44 (`--ic-hero`).
- **Card rails:** 4 columns, 13px gap, content left-aligned. Centering only for the four `.qa-tile` buttons.
- **Sidebar and tab bar switch at 900px.** Desktop: dark navy sidebar. Phone: a floating capsule tab bar with a pill indicator.
- **Tap targets:** 44 × 44px at least. A gap you can see is not a gap a finger respects; check with `document.elementFromPoint`. A control may be drawn smaller when its tap area is still 44: the top bar's round buttons on a phone are 36px circles with a 44px tap area (`::before`, 8px apart; `home-polish.css`, held by `topbar-name.cjs`).

### Border radius

- **Five sizes, and nothing between them:** `--r-xs` 6px (tags, small chips), `--r-sm` 10px (buttons, inputs, icon squares), `--r-md` 14px (cards, tiles), `--r-lg` 20px (big cards, banners), `--r-xl` 26px (sheets, the largest panels). Defined once, in `:root` at the top of `app.css`.
- **Written by hand only:** `0`, circles (`50%`), pills (`999px`) and hairlines of 1 to 3px (progress bars, ticks, carets). `tests/suites/corner-scale.cjs` fails on any other value, in the stylesheets, in the page's code or measured on screen.
- **A rounded child inside a rounded parent takes the smaller radius:** the briefing's glass bar `.dp-bar` `--r-xl` (7px padding) holds `.dp-go` and `.dp-rb` at `--r-lg`; the Translate capsule `.tr-langs` `--r-md` holds its pickers at `--r-sm`. No equal parent and child pair exists (a child flush with its parent's edge shares the corner).
- **A shape that is a pill is written `999px`,** never a number that happens to be half its height (the opening's badge reader, the "Ask" tag, the cached-result refresh chip). A box that is a pill on one line and a rounded box when it grows (Dr. Smiley's message box) takes `--r-xl`. `pin-icons.js` draws its own art and is outside the scale.

## Elevation

**The finish.** Every raised surface gets exactly this, not a custom shadow (38 elements shared the string when the live site was measured):

```css
box-shadow:
  0 1px 0 0 inset rgba(255,255,255,0.82),
  0 1px 2px        rgba(20,43,67,0.06),
  0 8px 20px -12px rgba(22,55,90,0.22);
```

- `--sh-1`, `--sh-2`, `--sh-3`: layered navy-tinted shadows for lifted, floating and modal surfaces.
- Shadows and borders tint navy in the light theme, never `rgba(0,0,0,x)`. The dark theme's `--sh-*` are black (`rgba(0,0,0,x)`); why is not recorded.

## Surfaces

- **Glass:** `--glass-bg` `rgba(255,255,255,0.72)`, `--glass-blur` `saturate(180%) blur(20px)`. Real blur only on the fixed chrome: header, tab bar, search, sheets. Scrolling cards fake it with translucency and a bright top edge (`--glass-edge`), because blurring dozens of moving cards costs more than it shows.
- **Color mesh:** the soft background behind everything.
- **Paper:** cards and sheets.

- **My Day's (i) (2026-12-16):** at the right end of the title's rule, a line icon at `--ic-row` in `--accent`, no ground of its own, in a 44px tap target; pressed, the icon shrinks to 82% like the day arrows. It plays the video that explains My Day.
- **The sign (My Day's card, 2026-12-16):** paper to `--bg-hi`, a cyan glow in the top right corner, the finish shadow with a 1px `--line` edge, lettering in `--navy`, the label in `--accent`, `hmh-mark.png` at 7% in the corner (in the dark theme turned white, at 5%). The countdown is a display numeral, 46px (40px under 360px wide; `--fs-large` once it shows hours). Its bar runs `--cyan` to `--accent-2` to `--navy`. The **+15** button is the navy gradient (`#313C8C` to `#252E6D`, one step lighter in the dark theme so it stands off the panel). `--good` appears once, as the live dot.
- **My Day's list (the day in clock order, 2026-12-17):** a paper card (`--r-lg`, `--sh-1`) with the title, one line of sums in `--fs-foot` `--ink-soft`, the week, then the day. **The title** keeps 11px above and below its words (22px lines), so on one line it sits in the 44px of the arrows beside it and on two the arrows stay level with the first; the sums are always 6px under its last line. The title and the sums each break between their two parts, never inside one. Three lengths on `.myd-list` place everything else: the time column (`--myd-t`, 70px, right-aligned; "10:30 AM" is exactly that wide, so the time's own box is 4px wider, taken from the card's padding), the line's centre 28px past it (`--myd-x`), a case's words 56px past it (`--myd-in`). **A case's place** wraps like any words and its provider's name breaks whole, so the dot between them ends a line and never starts one. **The line** is 2px of `--line`, from the first check to the last; a finished stretch is `--good` at 45%, free time is dashed (4px on, 4px off), a tight move is `--danger` at 55%. **Each check** is the 24px ring in its 44px target, filled `--paper` with a 3px paper halo so the line stops at it; the next case's ring is `--navy` with a 6px `--accent-soft` halo, a running case's is `--good` with a `--good-soft` halo. **Tags** (Next, Now, Not done) are `--fs-cap2` 650 caps in an `--r-xs` well: `--accent` on `--accent-soft`, `--good` on `--good-soft`, `--ink-soft` on `--bg-hi` with a `--line` edge. **Now** is a 10px `--cyan` dot on the line with the sign's pulse (`mydPulse`), the time and the word in `--accent`, and a hairline fading from `--cyan`. **Between two cases**: `--fs-cap` 550 in `--ink-faint`; from an hour up a 999px pill on `--bg-hi`; a tight move or a clash is `--danger` 650 on `--danger-soft`. **The week** is seven columns across the card, each a 56px-tall target: the weekday in `--fs-cap2` caps, the date in a 30px circle, a 5px dot under a day with cases (`--accent-2`, `--good` once all are over). The shown day's circle is filled `--navy` with a `--paper` numeral; today has a 1.5px `--accent-2` ring. **Today** is a `--fs-foot` 650 pill, `--navy` on `--accent-soft`, in a 44px target. Pressed: a date shrinks to 88%, Today to 94%, the folded line and a case dim to 62%. The folded line's hours break only after the dash ("10:00 AM –", then "12:30 PM" on a 320px phone), never under its arrow. When the title takes the keyboard from a control that is gone it shows the card's ring (3px `--accent-2`, 2px away, `--r-sm`) round its words and nothing else: the title's box is only as wide as its words and its 11px above and below are a margin, so the ring is 32px tall on one line and 54px on two, 10px inside the card's top edge and clear of the sums. Beside Today, while the ring is on, Today takes 6px of the title's room, so on two lines the ring ends a pixel before the pill; the pill does not move. In the dark theme two wells fall under 4.5:1 with their own color, so Next is `--accent-2` and Today is `--ink` there. Green in this card always means finished or running. On a 320px phone the week takes the card's whole width and a day is 41px wide, the one control under 44px in one direction; Today gives up its side room there (its pill 5px 9px, no room round it) so the widest date stays on one line.

## Icons and imagery

- **Icons are duotone:** a large flat color block spilling past the outline on one side, not a tint tracing the shape. Domain color and light or dark through `--ic-fill` and `--ic-line`.
- **Pins:** pre-cut 192px images, `pins/<key>.webp` (`pin-icons.js` says which pin each domain and tool gets).
- **Dr. Smiley:** drawn art and his own animation engine; rules in `docs/features/dr-smiley.md`.
- **Photography:** the Home banner photo of the HUMC campus, framed per mode (the block "Hello banner photo" at the end of `home-polish.css`).

## Motion

- **A plain tap settles on `--spring0`,** Apple's spring with no bounce (`linear()`, falling back to `--ease`, `cubic-bezier(.2,.8,.2,1)`): press .368s, screen .588s, sheet .662s.
- **Overshoot only where it is the point:** the Practice buttons' `--spring-settle`, Dr. Smiley's acting. No new overshooting `cubic-bezier`; `tests/suites/springs.cjs` holds the kept list.
- **Touch press feedback:** `:hover` never fires on a phone. Presses use `:active` plus a JS `.is-pressed` class held about 260ms (the `LIFTS` list in `index.html`).
- **A tile that opens a page sends its pin and name into that page's banner** (Screen morph, `docs/features/screen-morph.md`): the screen value, .588s on `--spring0`, with the rest of the screen cross-fading .38s on `--ease`. Only the pair is lifted; bars and glass are never named.
- **Every animation has a `prefers-reduced-motion` guard;** every control keeps `:focus-visible`.
- **An entrance never fills forwards** (`animation-fill-mode: both` or `forwards`) on anything with a press or hover rule: the held last frame beats every normal rule, so the press glow dies with no error (the term and doctor cards, 2026-11-04). Use `backwards`; the last frame is the rest state anyway. The feel guard (`tests/suites/feel.cjs`) checks the cards.
- **Speed never costs the look:** make a visual cheaper, never smaller, shorter or stopped.

## Do's and Don'ts

### Do
- Use the tokens: `--fs-*` for size, `--tr-*` for letter spacing, `--sp-*` for spacing, `--r-*` for radius.
- Give every raised surface the finish shadow above.
- Use the lowest selector specificity that works, then check that press, focus and hover still fire (measure them).
- Check a new screen at phone width first (393px), then desktop.
- Update the User Guide (`guide/topics.js`) with every change someone can see.

### Don't
- Don't pick a letter spacing per element; take the token for the size.
- Don't use weights 600, 700 or 800. Use 650 for strong and 550 for medium.
- Don't use the accent blue as a button or link color.
- Don't use pure black or pure gray anywhere.
- Don't put Parisienne or Lora outside the Home hello banner, or the serif outside quoted speech.
- Don't set an input under 16px.
- Don't use `body:has(...)` for screen state (it restyled Home on every scroll); overlays set classes on `body`.
- Don't add a second design language. Cloudflare-, Vercel- or Stripe-style files are good for their format, not their look.

## Known gaps

- **Sizes set from script:** 8 inline `font-size` values in `index.html`, `features/csv.js` and `features/translate.js` are still plain pixels; the stylesheets are all on the scale (2026-11-03).
- **Spacing:** the look is tokenized (69 `:root` variables); the rhythm mostly is not. Padding, margin and gap use a token about 99 times against about 1,737 pixel values (measured 2026-10-20), 12 of them crowding into 6 to 17px: 9px (251 uses), 13px (195), 6px (191), 8px (77), 14px (74), 10px and 17px (69 each), then 12, 11, 16, 7 and 15. The scale 6 / 9 / 13 / 17 / 26 covers 42% of those uses as they stand. When you touch a component, move it onto the scale rather than adding to the tail.
- **Leftover serif-era headings** set at weight 400 (`.section-head :is(h1,h2)`, `.modal h3`); a later sans rule overrides most of them. Whether any should be 650 is Jose's call.

## The Home banner photo, per mode (moved here from `CLAUDE.md`, 2026-11-11)

- **The Home banner photo is set per mode** (the block "Hello banner photo:
  tuned per mode" at the end of `home-polish.css`). Jose's brief: tree
  prominent, at least half the Hackensack sign readable and never behind
  the fade, the words or Search, the pool where there's room. The sign is
  at the photo's bottom-left, under where the words sit, so it gets its own
  band: the banner's bottom padding, ending 8px above Search, with the photo
  pinned to the banner's bottom (a longer quote grows the banner instead of
  covering it). Phone: photo 545px wide (`--ph-w`). Computer: 873-1000px
  (`--dk-w`), a mirrored blur past its right edge. Change the band and the
  photo position together; both use the same fractions of the photo width.
