# Dichos

Approved by Jose 2026-11-30 (he picked "its own screen with a drill" over a
section inside the glossary's Slang domain). The idea came from a teammate
who sent a TikTok (@gringlesfacil, "Dichos en español, phrases in English")
and asked for "otra sección con las equivalencias de frases con las que nos
hemos topado". The first 20 entries are that video's.

A patient says a dicho mid-session and the interpreter needs the meaning in
about a second. The video pairs each dicho with an English saying. Most
pairings hold, but some don't, and in a session a wrong pairing changes what
the patient said: *Ojos que no ven, corazón que no siente* said about test
results means "I'd rather not know", and the video's *Out of sight, out of
mind* means "I'll forget". So the screen teaches the meaning first and grades
the match, rather than copying the pairs.

## Who it is for

The interpreter team, on a phone, between assignments. Same pattern as
Sound-Alikes (read, then drill), in the look of CoreCHI Practice.

## What it does (first version)

- **Data**: `dichos/list.js`, `DICHOS`, plain data, 20 entries. Each has the
  dicho (`es`), its plain meaning (`means`), the rendering to use (`say`),
  the nearest English saying (`en`), a grade (`match`: `same`, `close`,
  `trap`, `none`), the tempting wrong English saying (`trap`), other right
  renderings (`alsoOk`), a note (`careful`), `register` (`crude` for *Estás
  meando fuera del tiesto*), a clinic line and its rendering (`heard`,
  `heardEn`), `kin` (entries too close in meaning to lure each other in the
  drill), `rae` (DLE entries) and `esChecked: false` on every entry until a
  staff interpreter has checked it; the card says "Not yet checked" until then.
- **Screen**: `features/dichos.js` (`renderDichos`). It reuses Sound-Alikes'
  and False Friends' classes; the few of its own are the "Dichos" block in
  `app.css`.
  - **Front page** (`renderDCHome`): CoreCHI's blue card with the best trap
    to hear (Ojos que no ven, its speaker, "Not 'Out of sight, out of
    mind.' It means..."), the four groups' counts as chips, **Drill** and
    **Study the list**. Then **Your groups**: Traps, Close but careful, No
    English saying, Same in English, each with its count, two samples,
    **List** and **Practise**. Traps first: they are the reason the screen
    exists.
  - **The list**: a card per dicho with the meaning beside a speaker, a
    green **Say** line, **Also works**, the nearest English saying when it
    differs from Say, a red struck-through **Don't say** line for a trap,
    the note, the clinic line (its own speaker, the dicho picked out) and a
    **Crude** tag where it applies. Filter chips per group, and search.
- **Drill**: up to ten questions (all of a smaller group). A mixed drill
  always holds every trap, then random others. It shows the
  patient's line with the dicho picked out, plus a speaker, and asks which
  rendering keeps what the patient meant. There are four options: the right
  one, the entry's own trap when it has one, and other dichos' renderings,
  never a `kin` entry's or another rendering that is also right. The tag
  says "Dicho", never the group, so a mixed drill doesn't give a trap away.
  Results count how often a trap caught you and show the missed cards.
  Nothing is stored.
- **Voice**: `saSpeak` from Sound-Alikes (es-US, a Latin American voice).
- **Wiring**: a tool tile after Sound-Alikes (`getToolTiles`, a new
  `DOMAIN_ICONS.quote`, colour `#C2763A`), first on Home's study rail, More
  under Study, global search (group "Dichos"), the screen title map,
  precached in `sw.js`, a User Guide answer (`dichos`) and a New lately card.
  A global search hit opens the list on that dicho (`dcOpenOne`, from
  `gsGo`), whatever mode the screen was left in.
- **Checks**: `tests/suites/dichos.cjs`.
- **Credit**: Jose gives the teammate the "idea" tag with the existing Give
  credit sheet (double-tap the title). No code needed.

## Not in this version

- Team members adding their own dichos. It needs Firestore and rules, and
  is the first thing for Later, since the teammate's message points that way.
- English idioms doctors say to patients ("we're not out of the woods yet",
  "the ball's in your court"). A strong second list for Later.
- Adding the dichos to Term Review, the Daily Drill, Ask the Hub or the
  memory trainer.
- Saved scores or progress, or recorded human audio.
- Speech stopping when you leave the screen, and Back from the list or a
  drill landing on the Dichos front page. Both are as in Sound-Alikes; a fix
  belongs to both screens at once.
- More dichos than the video's 20 unless Jose approves them.

## How similar tools do it (2026-11-30)

- **Centro Virtual Cervantes, Refranero multilingüe**: a reference that
  gives each Spanish proverb's meaning, use and equivalents in several
  languages. It has no drill and isn't built for a phone. Its old address
  (cvc.cervantes.es/lengua/refranero/) answered from the build session, but
  its list pages returned "not found", so no entry could be read and none is
  cited.
- **SpanishDict** saying lists and translations: each gives a dicho with one
  English match and no flag when the match is loose. For *Ojos que no ven*
  its results show both "Out of sight, out of mind" and "What you don't know
  can't hurt you"
  ([SpanishDict](https://www.spanishdict.com/translate/Ojos%20que%20no%20ven%2C%20coraz%C3%B3n%20que%20no%20siente.)).
- **The video itself**, and flashcard idiom decks built the same way: one
  English saying per dicho, which bakes in the loose pairings.

Where ours is better: the four-way grade (same, close, trap, no saying),
the meaning first, and the trap used as the drill's lure, which trains the
actual mistake rather than recall of a pair.

## Sources and what is unproven

- *Mear fuera del tiesto*: the DLE defines it as "salirse de la cuestión,
  decir algo que no viene al caso" (`dle.rae.es/tiesto`, seen as a search
  result; the site itself refused the build session with 403).
- *El hábito no hace al monje*: English has "the cowl does not make the
  monk", and "clothes don't make the man" is the usual idiom
  ([Wiktionary](https://en.wiktionary.com/wiki/the_cowl_does_not_make_the_monk),
  [SpanishDict](https://www.spanishdict.com/translate/El%20h%C3%A1bito%20no%20hace%20al%20monje.)).
- *Donde hubo fuego*: "Old flames die hard" is the usual idiom; the video's
  "An old flame never dies" is kept as Also works. Unsourced.
- *Cuando no hay solomo*: the cold review suggested "Cuando no hay lomo, de
  todo como" may be the more common wording. Unverified: for the staff
  interpreter to check.
- Everything else (the meanings, renderings, notes and every clinic line) was
  written for this list and is unchecked until a staff interpreter flips
  `esChecked`. The clinic lines are invented and hold no patient details.
