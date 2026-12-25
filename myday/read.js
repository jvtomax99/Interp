// My Day (docs/features/my-day.md).
// Turns the words that were found in a screenshot into cases. It knows where each word stood, so a table keeps its rows.
// A time, a length, a unit, a place and the provider come out of here. A table's own columns (the provider, the LS
// Location) are kept as the email writes them; anywhere else only a known unit or place is. Other words are counted and dropped.
import { BUILDINGS, UNIT_NAMES, findNames, hasId, hasRoom, mend, placeOf, unknownWords, wordsOf } from "./guard.js";

const DAY = 24 * 60 * 60000;
const mid = (w) => (w.y0 + w.y1) / 2;
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;

// Words on one line, left to right. A wide gap starts a new piece, as between the columns of a table.
function linesOf(words) {
  const lines = [];
  for (const w of [...words].sort((a, b) => mid(a) - mid(b))) {
    const line = lines.find((l) => mid(w) > l.y0 && mid(w) < l.y1 && mid(l) > w.y0 && mid(l) < w.y1);
    if (line) { line.words.push(w); line.y0 = Math.min(line.y0, w.y0); line.y1 = Math.max(line.y1, w.y1); } else lines.push({ words: [w], y0: w.y0, y1: w.y1 });
  }
  for (const l of lines) l.words.sort((a, b) => a.x0 - b.x0);
  return lines.sort((a, b) => a.y0 - b.y0);
}
function piecesOf(line, tall) {
  const pieces = [];
  for (const w of line.words) {
    const last = pieces[pieces.length - 1];
    if (last && w.x0 - last.x1 < tall * 1.1) { last.text += " " + w.text; last.x1 = w.x1; last.y0 = Math.min(last.y0, w.y0); last.y1 = Math.max(last.y1, w.y1); } else pieces.push({ text: w.text, x0: w.x0, x1: w.x1, y0: w.y0, y1: w.y1 });
  }
  return pieces;
}

const CLOCK = /(^|[^\d:#/-])([01]?\d|2[0-3])\s?[:.;]\s?([0-5oO][\doO])\s*(?:([apAP])\s?\.?\s?[mM]\b\.?)?|(^|[^\d:#/-])(1[0-2]|[1-9])\s?([apAP])\s?\.?\s?[mM]\b/g;
const LONG = /(?:^|[^\d])(\d(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b\.?(?:\s*(\d{1,2})\s*(?:minutes?|mins?|m)\b)?|(?:^|[^\d])(\d{1,3})\s*(?:minutes?|mins?)\b/i;
const minutesOf = (m) => (m[3] ? +m[3] : Math.round(+m[1] * 60) + +(m[2] ?? 0));
// A word of 4 letters or more that isn't a day or a month ("Monday", "December").
const hasLongWord = (text) => text.replace(CLOCK, " ").split(/[^a-z]+/i).some((w) => w.length > 3 && !/^(?:mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/i.test(w));
function timesIn(text) {
  return [...text.matchAll(CLOCK)].map((m) => ({ h: +(m[2] ?? m[6]), m: +(m[3] ?? "0").replace(/o/gi, "0"), half: (m[4] ?? m[7] ?? "").toLowerCase() || null, zero: /^0\d$/.test(m[2] ?? ""), at: m.index + (m[1] ?? m[5]).length, to: m.index + m[0].length }));
}
// With no AM or PM, 1 to 6 is the afternoon, unless the picture writes its times the 24-hour way (06:30, 14:00).
const toMinutes = (t, half = t.half) => (half ? (t.h % 12) + (half === "p" ? 12 : 0) : !t.day24 && t.h >= 1 && t.h <= 6 ? t.h + 12 : t.h) * 60 + t.m;
// "ED", "ER" and "OR" are units only in capitals: Ed is a name, and or is a word.
const codes = (t) => t.split(/\s+/).filter((w) => !/^(?:ed|er|or)$/i.test(w.replace(/[^a-z]/gi, "")) || w === w.toUpperCase()).join(" ");
// A longer unit name is surer than a short code beside it ("ED RAMIREZ ONCOLOGY").
// The most specific wins: "Pediatric Oncology" over "Clinic" in "Reuten Clinic - Outpatient Pediatric Oncology". Then a
// longer name over a code ("ED"), then the first.
const unitOf = (hits) => [...hits].sort((a, b) => b.to - b.from - (a.to - a.from) || b.long - a.long)[0]?.name;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
// The day that the schedule is for. A birth date is never near today, so it cannot be taken for it.
export function dayIn(text, today) {
  const t = new Date(today), found = new Set();
  const add = (y, m, d) => {
    for (const year of y ? [y < 100 ? 2000 + y : y] : [t.getFullYear(), t.getFullYear() + 1]) {
      const day = new Date(year, m, d);
      if (day.getMonth() === m && day.getTime() >= today - 2 * DAY && day.getTime() <= today + 45 * DAY) found.add(day.getTime());
    }
  };
  for (const m of text.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b(?!\s*(?:h|hrs?|hours?)\b)/g)) add(+(m[3] ?? 0), m[1] - 1, +m[2]);
  for (const m of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) add(+m[1], m[2] - 1, +m[3]);
  // A whole month name and its day, one or two spaces apart: "JANETH" over "5 West", or "KOWALSKI, JAN" in the cell
  // beside "5 West" (cells are three spaces apart), is no January 5th.
  for (const m of text.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:uary|ruary|ch|il|e|y|ust|t|tember|ober|ember)?\.? {1,2}(\d{1,2})(?:st|nd|rd|th)?(?:,? {1,2}(\d{4}))?\b/gi)) add(+(m[3] ?? 0), MONTHS.indexOf(m[1].toLowerCase()), +m[2]);
  return found.size === 1 ? [...found][0] : null;
}

// words: [{ text, x0, y0, x1, y1 }]. today: the start of today. fallback: the day to use when the picture names none.
// height: the picture's height, in the same pixels as the words.
export function readSchedule(words, { today, fallback = today, buildings = [], units = [], height }) {
  const clean = words.filter((w) => w.text.trim()), tall = middle(clean.map((w) => w.y1 - w.y0)) || 1;
  const unitNames = [...units.map((u) => [u]), ...UNIT_NAMES];   // the person's own first
  const lines = linesOf(clean), all = lines.map((l) => piecesOf(l, tall).map((p) => p.text).join("   "));
  // A table can write "December" over "16, 2026": the month is read with what stands right under it.
  // A date over two lines ("December" over "16, 2026"): a whole month name, a day and a year under it, nothing else,
  // so a first name like Janeth or May over "5 West" is never a date.
  const stacked = clean.filter((w) => /^(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?,?$/i.test(w.text)).map((w) => [w.text, ...clean
    .filter((v) => v.y0 >= w.y1 - tall * 0.3 && v.y0 - w.y1 < tall * 1.2 && v.x0 < w.x1 + tall && v.x1 > w.x0 - tall).sort((a, b) => a.x0 - b.x0).slice(0, 2).map((v) => v.text)])
    .filter((t) => t.length === 3 && /^\d{1,2},?$/.test(t[1]) && /^(?:19|20)\d\d\.?$/.test(t[2])).map((t) => t.join(" "));
  const day = dayIn([...all, ...stacked].join("\n"), today) ?? fallback;

  // A table cell can put AM or PM on the line under its time ("01:00" over "PM"). Without it, 01:00 reads as 1 at night.
  // Only an AM or PM that stands alone, on a line with no time of its own: in "11:00 -" over "1:00 PM" the PM is 1:00's.
  const HALF = /^([ap])\.?m\.?$/i, lineOf = new Map(lines.flatMap((l) => l.words.map((w) => [w, l])));
  const alone = (w) => { const l = lineOf.get(w), own = piecesOf(l, tall).find((p) => p.x0 <= w.x0 && p.x1 >= w.x1); return !!own && HALF.test(own.text.trim()) && !timesIn(l.words.map((x) => x.text).join(" ")).length; };
  const halfUnder = (p) => clean.find((w) => HALF.test(w.text) && w.y0 >= p.y1 - tall * 0.3 && w.y0 - p.y1 < tall * 1.2 && w.x0 < p.x1 + tall && w.x1 > p.x0 - tall && alone(w));

  // Each line with a start time begins a row. "9:00 AM -" over "10:00 AM" is one range, not two rows.
  const starts = [];
  lines.forEach((l, i) => {
    const pieces = piecesOf(l, tall), joined = pieces.map((p) => p.text).join("   "), times = timesIn(joined);
    if (!times.length) return;
    let at = 0;
    for (const p of pieces) {
      for (const t of times) if (!t.half && t.at >= at && t.at < at + p.text.length) { const w = halfUnder(p); if (w) t.half = HALF.exec(w.text)[1].toLowerCase(); }
      at += p.text.length + 3;
    }
    const before = starts[starts.length - 1];
    if (before && before.times.length === 1 && i === before.i + 1 && l.y0 - before.y1 < tall * 1.2 && (before.open || /^\s*(?:-|–|—|to|until)\s*\d/i.test(joined))) { before.times.push(times[0]); before.linked = true; before.y1 = l.y1; before.i = i; return; }
    const between = times[1] ? joined.slice(times[0].to, times[1].at) : "";
    starts.push({ i, y0: l.y0, y1: l.y1, text: joined, times: times.slice(0, 2), linked: !!times[1] && /^\s*(?:-|–|—|~|to|until|thru)\s*$/i.test(between), open: pieces.some((p) => timesIn(p.text).length && /(?:-|–|—|\bto)\s*$/i.test(p.text)) });
  });
  // The phone's own clock, at the top of a screenshot ("4:57" beside the signal bars), is not a case. Only when all
  // of these hold: the top line of the picture, with a wide empty band under it; one time, no AM or PM, no range; no
  // unit, place or word of 4 letters or more beside it but a day or a month (the signal bars can read as "ull"); and
  // either every case below has an AM or PM, or it stands in the top 7% of the picture.
  const first = starts[0], rest = starts.slice(1).flatMap((s) => s.times), real = lines.filter((l) => l.words.some((w) => /[a-z0-9]/i.test(w.text)));
  if (first && rest.length && first.times.length === 1 && !first.half && !first.linked && !first.open && !first.times[0].half) {
    const pictureTop = first.y1 < (height ?? Math.max(...clean.map((w) => w.y1))) * 0.07, line = lines[first.i], words = wordsOf(first.text.replace(CLOCK, " "));
    const above = real.some((l) => l !== line && l.y1 <= first.y0), below = Math.min(Infinity, ...real.filter((l) => l !== line && l.y0 >= first.y1 - 1).map((l) => l.y0 - first.y1));
    const known = findNames(words, unitNames).length || placeOf(words, buildings);
    const longWord = hasLongWord(first.text);
    if (!above && below >= tall * 2.5 && !known && !longWord && (pictureTop || rest.every((t) => t.half))) starts.shift();
  }
  // A time above a table's heading row is no row of it: the phone's clock when the rule above keeps it (the sender's
  // name close under it, 2026-12-17), or the email's "3:13 PM" beside the sender. The topmost Time heading, on a line of
  // 3 cells or more that is no row, with more rows under it than times over it.
  // Only a time with no word of 4 letters or more, no unit and no place beside it ("3:58" and the signal bars),
  // never a table's own row, so the rows of a table scrolled half off the top are kept.
  const HEAD_WORD = /^(?:time|times|start|starts|date|patients?|names?|locations?|providers?|duration|language|units?|dept|department|file|site)$/i;
  const tableTop = clean.filter((w) => /^(?:time|times|start|starts)$/i.test(w.text.replace(/[^a-z]/gi, "")) && !starts.some((s) => lines[s.i] === lineOf.get(w))
    && piecesOf(lineOf.get(w), tall).filter((p) => p.text.trim().split(/\s+/).length <= 3 && p.text.trim().split(/\s+/).some((t) => HEAD_WORD.test(t.replace(/[^a-z]/gi, "")))).length >= 3).sort((a, b) => a.y0 - b.y0)[0];
  if (tableTop) {
    const alone = (s) => s.y1 <= tableTop.y0 && !hasLongWord(s.text) && !findNames(wordsOf(s.text.replace(CLOCK, " ")), unitNames).length && !placeOf(wordsOf(s.text.replace(CLOCK, " ")), buildings);
    const over = starts.filter((s) => s.y1 <= tableTop.y0);
    if (over.length && over.every(alone) && over.length < starts.length - over.length) starts.splice(0, over.length);
  }
  if (!starts.length) return { day, cases: [], dropped: 0 };
  const every = starts.flatMap((s) => s.times), day24 = every.every((t) => !t.half) && every.some((t) => t.zero || t.h > 12);
  for (const t of every) t.day24 = day24;

  // Between two rows the cut goes through the widest empty band, so it works for text above, beside or under the time.
  const cuts = [], gaps = [];
  for (let k = 0; k + 1 < starts.length; k++) {
    const a = starts[k], b = starts[k + 1], band = lines.filter((l) => mid(l) >= (a.y0 + a.y1) / 2 && mid(l) <= (b.y0 + b.y1) / 2);
    let best = { size: -1, at: (a.y1 + b.y0) / 2 }, edge = band[0]?.y1 ?? a.y1;
    for (const l of band.slice(1)) { if (l.y0 - edge > best.size + 0.5) best = { size: l.y0 - edge, at: (l.y0 + edge) / 2 }; edge = Math.max(edge, l.y1); }
    cuts.push(best.at); gaps.push(best.size);
  }
  const room = Math.max(tall * 0.9, gaps.length ? Math.min(...gaps) * 0.95 : tall * 1.6);
  // A line of nothing but a dash or a symbol (a thin "-" beside "AUDIOLOGY") is not a line of its own here (real, above).
  // Lines set close can overlap by a pixel or two (the agency email's first and last rows lost "INPATIENT PSYCHIATRY"
  // that way, 2026-12-17): a line still counts as the next one while its middle is past the edge.
  const reach = (from, step) => { let edge = from; for (const l of step < 0 ? [...real].reverse() : real) { if (step < 0 ? mid(l) < edge && l.y0 < edge - 1 : mid(l) > edge && l.y1 > edge + 1) { if ((step < 0 ? edge - l.y1 : l.y0 - edge) >= room) break; edge = step < 0 ? Math.min(edge, l.y0) : Math.max(edge, l.y1); } } return edge; };
  const top = reach(starts[0].y0, -1) - 1, bottom = reach(starts[starts.length - 1].y1, 1) + 1;

  // Table headings. Each heading's cell is its words joined as in a row ("Provider or APN" over "Name"). A word belongs
  // to a heading only if it stands under that heading's cell and under no other heading's cell, and the run of words it
  // is part of does not start under another heading: a centred heading or a long name from the next column then never
  // hands it a neighbour's value.
  // A heading stands in a row of headings, as a short label: "doctor" in a sentence above the schedule is no heading.
  const rowStarts = new Set(starts.map((s) => lines[s.i]));
  // (A heading set higher than the others, like "Location" over "/ Room #", counts when its band holds 3 headings.)
  const isHeading = (h) => { const ps = piecesOf(lineOf.get(h), tall), mine = ps.find((p) => p.x0 <= h.x0 && p.x1 >= h.x1); return !!mine && mine.text.trim().split(/\s+/).length <= 4 && (ps.length >= 2 || headCells(h).cells.length >= 3); };
  const headLines = (h) => lines.filter((l) => l === lineOf.get(h) || (!rowStarts.has(l) && mid(l) < starts[0].y0 && Math.abs(mid(l) - mid(h)) < tall * 3));
  const headCells = (h) => {
    const cells = [];
    for (const p of headLines(h).flatMap((l) => piecesOf(l, tall))) {
      const touching = cells.filter((c) => p.x0 < c.x1 && p.x1 > c.x0), cell = { x0: Math.min(p.x0, ...touching.map((c) => c.x0)), x1: Math.max(p.x1, ...touching.map((c) => c.x1)) };
      for (const c of touching) cells.splice(cells.indexOf(c), 1);
      cells.push(cell);
    }
    return { cells, own: cells.find((c) => h.x0 >= c.x0 && h.x1 <= c.x1) };
  };
  // goOn: false for a name (the provider), which never runs on past its own heading.
  const under = (h, goOn = true) => {
    const { cells, own } = headCells(h), skip = new Set(headLines(h)), below = Math.max(...headLines(h).map((l) => l.y1));
    if (!own) return () => [];
    // A run of words starts under the heading itself; the rest of the run may go on into the empty space before the
    // next heading ("REHABILITATION" under a narrow "LS Location"), never under another heading.
    const hits = (w) => cells.filter((c) => w.x0 < c.x1 && w.x1 > c.x0), next = Math.min(Infinity, ...cells.filter((c) => c.x0 >= own.x1).map((c) => c.x0));
    const starts = (w) => { const h = hits(w); return h.length === 1 && h[0] === own; };
    // ...and only with words the Hub knows ("Floor 1", "& Rehabilitation", "Bldg"), so a name that starts just past a
    // short place ("AUDIOLOGY CLINIC" then "MARIA DELGADO" under centred headings) is not taken in.
    const goesOn = (w) => starts(w) || (goOn && !hits(w).length && w.x0 >= own.x1 && w.x1 <= next && !unknownWords(w.text, [...buildings, ...units]).length);
    // Only below the heading row: a "Patient: ..." line above it is never in a column.
    return (from, to) => lines.filter((l) => !skip.has(l) && mid(l) > Math.max(from, below) && mid(l) < to).flatMap((l) => {
      const runs = [];
      for (const w of l.words) { const r = runs[runs.length - 1]; if (r && w.x0 - r[r.length - 1].x1 < tall * 1.1) r.push(w); else runs.push([w]); }
      return runs.filter((r) => starts(r[0])).flatMap((r) => { const out = []; for (const w of r) { if (!goesOn(w)) break; out.push(w); } return out; });
    });
  };

  // A "Duration" heading gives the length as a bare number in its column (60, 45). 1 to 8 under "Duration" are hours;
  // under "Hours", always. Only a number of 1 to 3 digits, alone in that column, is used.
  const lengthHead = clean.find((w) => mid(w) < starts[0].y0 && !rowStarts.has(lineOf.get(w)) && isHeading(w) && /^(?:duration|length|mins?|minutes|hours?|hrs?)\.?:?$/i.test(w.text));
  const lengthCells = lengthHead ? under(lengthHead) : null;
  const columnLength = (from, to) => {
    const p = lengthCells?.(from, to).find((w) => /^\d{1,3}$/.test(w.text.trim()) && w.x0 < lengthHead.x1 + tall * 0.5 && w.x1 > lengthHead.x0 - tall * 0.5);
    if (!p) return null;
    const n = +p.text.trim(), hours = /^h/i.test(lengthHead.text) || (/^(?:duration|length)/i.test(lengthHead.text) && n <= 8);
    const mins = hours ? n * 60 : /^(?:duration|length)/i.test(lengthHead.text) && n < 10 ? 0 : n;
    return mins >= 5 && mins <= 720 ? { mins, text: p.text.trim() } : null;
  };

  // The provider: the one kind of name that comes out (Jose, 2026-12-15, told that it can't be checked like a unit).
  // Only from under a heading that says Provider, APN, Physician, Doctor or Attending, under that heading alone, and
  // never if that heading's cell is also the Patient heading. Letters only, at most 4 words. Everything else in the
  // picture still never comes out.
  const PROVIDER = /^(?:provider|apn|physician|doctor|attending|clinician)s?$/i, bare = (w) => w.text.replace(/[^a-z]/gi, "");
  // Every word in a heading's cell, over the lines of the heading row ("Provider or APN" over "Name").
  const cellWords = (h) => { const { own } = headCells(h); return own ? headLines(h).flatMap((l) => l.words).filter((w) => w.x0 < own.x1 && w.x1 > own.x0).map(bare).filter(Boolean) : null; };
  // Allowed words only, never a list of words to refuse (that could never be complete): a heading cell counts when
  // every word in it is a heading word of its kind, or a single letter left by the reading ("R" of "Room").
  // "Patient Location", "Your location", "Location" over "Recipient" are no column of ours. A misread heading word
  // ("Details" read as "DELETE") loses that column's text, never lets anything through.
  const PROVIDER_CELL = /^(?:providers?|apns?|physicians?|doctors?|attendings?|clinicians?|or|and|names?|dr|referring|treating|np|pa|md)$/i;
  const LOCATION_CELL = /^(?:ls|locations?|rooms?|rm|details?|or|and|clinics?|site|dept|department|unit|building|bldg|floor|fl|suite|ste|address)$/i;
  const onlyWords = (h, ok) => { const ws = cellWords(h); return !!ws && ws.every((w) => w.length === 1 || ok.test(w)); };
  // A heading alone on its line ("Location" set higher) counts only over words of its own on the heading row
  // ("/ Room # Details", or what the reading left of them: "R"), never as a title over a column with no heading.
  const goesOnFrom = (h) => {
    const line = lineOf.get(h);
    if (piecesOf(line, tall).length >= 2) return true;
    const { own } = headCells(h), more = headLines(h).filter((l) => l !== line).flatMap((l) => piecesOf(l, tall)).filter((p) => p.x0 < own.x1 && p.x1 > own.x0);
    return more.length > 0 && more.every((p) => /^[/#&(+-]|^(?:or|and)\b|^[a-z]$/i.test(p.text.trim()));
  };
  // A real table has a Time heading in the same row: a "Location" label over a list of cards, or under a "Date"
  // label in the email's opening lines, is not a column.
  const TIME_HEAD = /^(?:time|times|start|starts)$/i;
  const inTable = (h) => headCells(h).cells.length >= 3 && headLines(h).some((l) => l.words.some((w) => w !== h && TIME_HEAD.test(bare(w))));
  const providerHead = clean.find((w) => mid(w) < starts[0].y0 && !rowStarts.has(lineOf.get(w)) && isHeading(w) && PROVIDER.test(bare(w)));
  let providerCells = providerHead ? under(providerHead, false) : null;
  if (providerHead) {
    const { own } = headCells(providerHead);
    if (!own || !inTable(providerHead) || !onlyWords(providerHead, PROVIDER_CELL) || !goesOnFrom(providerHead) || clean.some((w) => mid(w) < starts[0].y0 && /^patients?$/i.test(bare(w)) && w.x0 < own.x1 && w.x1 > own.x0 && Math.abs(mid(w) - mid(providerHead)) < tall * 3)) providerCells = null;
  }
  // The location as the schedule writes it (Jose, 2026-12-16: "Can it just extract the locations?"): every column
  // under a heading with the word Location ("LS Location", "Location / Room # Details"), the same way as the provider.
  // A column with a record number, birth date or phone number in it is left out, and said; a room number is kept.
  const locationHeads = [];
  for (const w of clean) {
    if (!(mid(w) < starts[0].y0 && !rowStarts.has(lineOf.get(w)) && /^location$/i.test(bare(w)) && isHeading(w) && inTable(w) && onlyWords(w, LOCATION_CELL) && goesOnFrom(w))) continue;
    const { own } = headCells(w);
    if (own && !locationHeads.some((h) => headCells(h).own?.x0 === own.x0)) locationHeads.push(w);
  }
  const locationCells = locationHeads.sort((a, b) => a.x0 - b.x0).map((h) => under(h));
  // A case's columns end at a second heading row (a table further down, with its own Patient column) and at a line
  // with words under the first or the Time column that are no part of a date or time ("Comments: ..." under the
  // last row). Cases under a second heading row get nothing from these columns.
  const anyHead = locationHeads[0] ?? providerHead, HEADWORD = /^(?:time|patients?|names?|locations?|providers?|duration|date|units?|dept)$/i;
  const secondHead = anyHead && lines.find((l) => mid(l) > starts[0].y1 && !rowStarts.has(l) && piecesOf(l, tall).some((p) => HEADWORD.test(p.text.replace(/[^a-z]/gi, ""))));
  const edgeCells = anyHead ? (() => { const { cells } = headCells(anyHead), t = headLines(anyHead).flatMap((l) => l.words).find((w) => TIME_HEAD.test(bare(w)));
    return [cells.reduce((a, c) => (c.x0 < a.x0 ? c : a), cells[0]), t && cells.find((c) => t.x0 >= c.x0 && t.x1 <= c.x1)].filter(Boolean); })() : [];
  const MONTH_WORD = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?$/i, ONE_CLOCK = new RegExp(CLOCK.source);
  const columnsOf = (k, from, to) => {
    if (secondHead && mid(secondHead) < starts[k].y0) return null;
    const startLine = lines[starts[k].i], end = lines.find((l) => mid(l) > startLine.y1 && mid(l) < to && (l === secondHead || l.words.some((w) => edgeCells.some((c) => w.x0 < c.x1 && w.x1 > c.x0) && /[a-z]/i.test(w.text) && !HALF.test(w.text) && !MONTH_WORD.test(w.text) && !ONE_CLOCK.test(" " + w.text))));
    return [from, end ? end.y0 : to];
  };
  // Words read in their lines' order, left to right; a small mark ("-") read as a line of its own still sits on the line
  // that it overlaps.
  // (Each word gets a band: a word within 0.6 of a line's height of the band's first word joins it.)
  const bandOf = new Map(); { let band = 0, top = -Infinity; for (const w of [...clean].sort((a, b) => mid(a) - mid(b))) { if (mid(w) - top > tall * 0.6) { band++; top = mid(w); } bandOf.set(w, band); } }
  const reading = (a, b) => bandOf.get(a) - bandOf.get(b) || a.x0 - b.x0;
  const titled = (t) => t.replace(/\b(\d{1,2}(?:st|nd|rd|th))(fl|flr|floor)\b/gi, "$1 $2").split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  // Which Location column holds the room: its heading says Room, Rm, Details or Suite ("Location / Room # Details").
  const ROOM_CELL = /^(?:rooms?|rm|details?|suite|ste)$/i, roomColumn = locationHeads.map((h) => (cellWords(h) ?? []).some((w) => ROOM_CELL.test(w)));
  // At most n letters, cut at a word, never ending on "and", "of" or a comma.
  const cut = (t, n) => { if (t.length <= n) return t; const c = t.slice(0, n + 1).replace(/\s+\S*$/, ""); return (c.length > n ? c.slice(0, n) : c).replace(/(?:[\s,]+(?:and|of|for|the|&))+$/i, "").replace(/[\s,;:-]+$/, ""); };
  // A street address ("92 Second St"), and a part made of words the Hub knows (no name can be one).
  const STREET = /^\d{1,5}\s+[a-z].*\b(?:st|street|ave|avenue|rd|road|blvd|boulevard|pl|place|dr|drive|ln|lane|way)\.?$/i, known = (t) => !unknownWords(t, [...buildings, ...units]).length;
  // A part of the place that names a unit ("Inpatient Psychiatry", "Audiology"); "Clinic" alone is too general to say so.
  const namesUnit = (t) => findNames(mend(wordsOf(codes(t)), [...buildings, ...units]), unitNames).some((h) => h.name !== "Clinic");
  // A known building at the start or the end of a part, with a unit in the rest, is a part of its own: the reading can
  // lose the dash between them ("6 ST JOHN" then "INPATIENT PSYCHIATRY", its dash just past the column's edge).
  const BUILDING_WORDS = [...buildings, ...BUILDINGS.flat()].map(wordsOf).filter((w) => w.length);
  const atBuilding = (part) => {
    const tokens = part.split(/\s+/), keys = tokens.map((t) => wordsOf(t).join(" "));
    const fits = (at, own) => own.every((w, k) => keys[at + k] === w);
    for (const own of BUILDING_WORDS) {
      const lead = /^[1-9]\d?$/.test(keys[0]) && fits(1, own) ? own.length + 1 : fits(0, own) ? own.length : 0;
      if (lead && lead < tokens.length && namesUnit(tokens.slice(lead).join(" "))) return [tokens.slice(0, lead).join(" "), tokens.slice(lead).join(" ")];
      // A street address at the end of known words: "CANCER CENTER" and "92 SECOND ST" with the dash lost.
      const street = tokens.length - own.length, rest = tokens.slice(0, street).join(" ");
      if (street > 0 && fits(street, own) && STREET.test(tokens.slice(street).join(" ")) && !/\d/.test(rest) && known(rest)) return [rest, tokens.slice(street).join(" ")];
      // At the end, with a word for the building after it ("Audiology Don Imus Building").
      for (let more = 0; more <= 1; more++) {
        const tail = tokens.length - own.length - more, floor = /^[1-9]\d?$/.test(keys[tail - 1]) ? 1 : 0;
        if (more && !/^(?:building|bldg|pavilion|pav|tower|wing|center|ctr|hospital)$/.test(keys[tokens.length - 1])) continue;
        if (tail > floor && fits(tail, own) && namesUnit(tokens.slice(0, tail - floor).join(" "))) return [tokens.slice(0, tail - floor).join(" "), tokens.slice(tail - floor).join(" ")];
      }
    }
    return [part];
  };
  const locationIn = (from, to) => {
    let record = false;
    // A lone dash between two parts of 2 words or more on either side is a comma ("Cancer Center - 92 Second St");
    // between two single words ("X - RAY", "OB - GYN") and at either end it goes.
    const dashed = (ws) => { const segs = [[]]; for (const t of ws) { if (/^[-–—]+$/.test(t)) segs.push([]); else segs[segs.length - 1].push(t.replace(/^[-–—]+/, "")); }
      return segs.filter((g) => g.length).reduce((out, g, k, all) => out + (k ? (all[k - 1].length > 1 || g.length > 1 ? ", " : " ") : "") + g.join(" "), ""); };
    // Room numbers are kept (Jose, 2026-12-18: "Always keep it", told that a patient's room can stand there); record
    // numbers, birth dates and phone numbers still drop the whole column, and the sheet says so.
    const texts = locationCells.map((cells, c) => ({ room: roomColumn[c], text: dashed(cells(from, to).sort(reading).map((w) => w.text).filter(Boolean)).replace(/\s+([,.;])/g, "$1").replace(/^[\s,;:-]+|[\s,;:-]+$/g, "").replace(/,+/g, ",").trim() }))
      .filter((t) => { if (!t.text) return false; if (hasId(t.text)) { record = true; return false; } return (t.room ? /[a-z0-9]/i : /[a-z]/i).test(t.text) && t.text.split(/\s+/).length <= 12; });
    const parts = texts.filter((t) => !t.room).flatMap((t) => t.text.split(/\s*,\s*/)).filter(Boolean).flatMap(atBuilding);
    // "210" or "210/220" under Room # is written "Room 210/220"; "1st Fl" or "Suite 202" stays as it is.
    const rooms = texts.filter((t) => t.room).map((t) => (/^\d/.test(t.text) && !/\b(?:\d*(?:st|nd|rd|th)|fl|floor|flr|suite|ste|room|rm|bed|level)\b/i.test(t.text) ? "Room " + t.text.replace(/\s*\/\s*/g, "/") : t.text));
    // The place splits in two (Jose, 2026-12-18): the part that names the unit is the case's unit, the building and
    // the street are where. The unit is the part naming a known unit ("6 St John - Inpatient Psychiatry", "5 West
    // Pediatrics - Don Imus"); with none, beside a street address, the part of known words with no number in it
    // ("Cancer Center - 92 Second St"; never "Med Plaza - 2nd Fl", a building, or a name). Otherwise it stays whole.
    let named = parts.filter((t) => namesUnit(t) && !STREET.test(t));
    if (!named.length || named.length === parts.length) named = parts.some((t) => STREET.test(t)) ? parts.filter((t) => !/\d/.test(t) && known(t)) : [];
    if (named.length === parts.length) named = [];
    // "Outpatient" or "Inpatient" on its own goes with the unit ("Pediatric Surgery - Outpatient, Don Imus 3rd Fl").
    if (named.length) named = parts.filter((t) => named.includes(t) || /^(?:in|out)patient$/i.test(t));
    const where = [...parts.filter((t) => !named.includes(t)), ...rooms];
    return { text: cut(titled(parts.concat(rooms).join(", ")), 60), unit: cut(titled(named.join(", ")), 40), where: cut(titled(where.join(", ")), 60), record };
  };

  const providerIn = (from, to) => {
    const words = (providerCells?.(from, to) ?? []).sort(reading).map((w) => w.text.replace(/[,;:]+$/, "")).filter(Boolean);
    if (!words.length || words.length > 4 || words.some((w) => !/^[a-záéíóúüñ][a-záéíóúüñ.'-]*$/i.test(w) || hasId(w))) return "";
    // "DR.SMITH" is "Dr. Smith", "DIAZ-SANCHEZ" is "Diaz-Sanchez".
    return words.map((w) => w.toLowerCase().replace(/(^|[.'-])([a-záéíóúüñ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\.(?=\S)/g, ". ")).join(" ").slice(0, 40);
  };

  let dropped = 0;
  const cases = starts.map((s, k) => {
    const from = k ? cuts[k - 1] : top, to = k < cuts.length ? cuts[k] : bottom;
    const inside = lines.filter((l) => mid(l) > from && mid(l) < to).flatMap((l) => piecesOf(l, tall));
    // Pieces that stand under each other are one cell.
    const cells = [];
    for (const p of inside) {
      const cell = cells.find((c) => Math.min(c.x1, p.x1) - Math.max(c.x0, p.x0) > 0.3 * Math.min(c.x1 - c.x0, p.x1 - p.x0));
      if (cell) { cell.text += " " + p.text; cell.x0 = Math.min(cell.x0, p.x0); cell.x1 = Math.max(cell.x1, p.x1); } else cells.push({ ...p });
    }
    cells.sort((a, b) => a.x0 - b.x0);
    // ID numbers are gone before anything else looks at the text.
    const safe = cells.map((c) => c.text.split(/\s+/).filter((w) => !hasId(w)).join(" "));
    const row = safe.map((t) => mend(wordsOf(codes(t)), [...buildings, ...units]));
    const cols = columnsOf(k, from, to), location = cols ? locationIn(...cols) : { text: "", unit: "", where: "", record: false }, unitIn = (list) => unitOf(list.flatMap((w) => findNames(w, unitNames).map((h) => ({ ...h, long: w.slice(h.from, h.to).join("").length > 3 }))));
    // The unit comes from the location first, so "Physical Therapy" in a note beside it doesn't win over "Audiology".
    // A case at the Cancer Center with no unit written is Oncology (2026-12-17: the agency writes only the building).
    const unit = location.unit || ((location.text ? unitIn([mend(wordsOf(codes(location.text)), [...buildings, ...units])]) : undefined) ?? unitIn(row) ?? ([location.text, ...row.map((w) => w.join(" "))].some((t) => /\bcancer center\b/i.test(t)) ? "Oncology" : ""));
    const place = location.where || row.map((w, i) => placeOf(w, buildings, safe[i])).filter(Boolean).filter((p, i, list) => list.indexOf(p) === i).join(" ").slice(0, 60);

    // A number beside a known place, with no Location column read: left out, and said. A record number in a Location
    // column drops that column, and is said too (record).
    const number = !location.text && (safe.some((t) => { const w = t.replace(CLOCK, " ").replace(LONG, " "); return placeOf(wordsOf(w), buildings) && hasRoom(w, buildings); }));

    const [a, b] = s.times, long = safe.map((t) => LONG.exec(t.replace(CLOCK, " "))).find(Boolean), column = long ? null : columnLength(from, to);
    let start = toMinutes(a), mins = 60, sure = false;
    if (long) { mins = minutesOf(long); sure = true; } else if (column) { mins = column.mins; sure = true; }
    if (b) {
      if (!a.half && b.half) { const same = toMinutes(a, b.half); start = same < toMinutes(b) ? same : toMinutes(a, b.half === "p" ? "a" : "p"); }
      const span = (toMinutes(b) - start + 1440) % 1440;
      if ((s.linked || !sure) && span >= 5 && span <= 600) { mins = span; sure = true; }
    }
    const provider = cols ? providerIn(...cols) : "";
    const kept = new Set([unit, place, provider, column?.text, "am", "pm"].flatMap(wordsOf));
    dropped += inside.map((p) => p.text.replace(CLOCK, " ").replace(LONG, " ")).flatMap(wordsOf).filter((w) => w.length > 1 && !kept.has(w)).length;
    const d = new Date(day);
    return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(start / 60), start % 60).getTime(), mins: Math.min(720, Math.max(5, mins)), sure, unit, place, provider, number, record: location.record, placeRead: !!location.text, unitRead: !!location.unit };
  });
  const seen = new Set();
  return { day, dropped, cases: cases.filter((c) => { const key = c.at + c.unit + c.place; return !seen.has(key) && seen.add(key); }).sort((a, b) => a.at - b.at) };
}
