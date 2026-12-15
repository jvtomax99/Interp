// My Day (docs/features/my-day.md).
// Turns the words that were found in a screenshot into cases. It knows where each word stood, so a table keeps its rows.
// Only a time, a length, a known unit and a known place come out of here. All other words are counted and dropped.
import { UNIT_NAMES, findNames, hasId, hasRoom, mend, placeOf, wordsOf } from "./guard.js";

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
export function timesIn(text) {
  return [...text.matchAll(CLOCK)].map((m) => ({ h: +(m[2] ?? m[6]), m: +(m[3] ?? "0").replace(/o/gi, "0"), half: (m[4] ?? m[7] ?? "").toLowerCase() || null, zero: /^0\d$/.test(m[2] ?? ""), at: m.index + (m[1] ?? m[5]).length, to: m.index + m[0].length }));
}
// With no AM or PM, 1 to 6 is the afternoon, unless the picture writes its times the 24-hour way (06:30, 14:00).
const toMinutes = (t, half = t.half) => (half ? (t.h % 12) + (half === "p" ? 12 : 0) : !t.day24 && t.h >= 1 && t.h <= 6 ? t.h + 12 : t.h) * 60 + t.m;
// "ED", "ER" and "OR" are units only in capitals: Ed is a name, and or is a word.
const codes = (t) => t.split(/\s+/).filter((w) => !/^(?:ed|er|or)$/i.test(w.replace(/[^a-z]/gi, "")) || w === w.toUpperCase()).join(" ");
// A longer unit name is surer than a short code beside it ("ED RAMIREZ ONCOLOGY").
const unitOf = (hits) => (hits.find((h) => h.long) ?? hits[0])?.name;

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
  for (const m of text.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/g)) add(+(m[3] ?? 0), m[1] - 1, +m[2]);
  for (const m of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) add(+m[1], m[2] - 1, +m[3]);
  for (const m of text.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/gi)) add(+(m[3] ?? 0), MONTHS.indexOf(m[1].toLowerCase()), +m[2]);
  return found.size === 1 ? [...found][0] : null;
}

// words: [{ text, x0, y0, x1, y1 }]. today: the start of today. fallback: the day to use when the picture names none.
// height: the picture's height, in the same pixels as the words.
export function readSchedule(words, { today, fallback = today, buildings = [], units = [], height }) {
  const clean = words.filter((w) => w.text.trim()), tall = middle(clean.map((w) => w.y1 - w.y0)) || 1;
  const lines = linesOf(clean), all = lines.map((l) => piecesOf(l, tall).map((p) => p.text).join("   "));
  const day = dayIn(all.join("\n"), today) ?? fallback;

  // A table cell can put AM or PM on the line under its time ("01:00" over "PM"). Without it, 01:00 reads as 1 at night.
  const HALF = /^([ap])\.?m\.?$/i;
  const halfUnder = (p) => clean.find((w) => HALF.test(w.text) && w.y0 >= p.y1 - tall * 0.3 && w.y0 - p.y1 < tall * 1.2 && w.x0 < p.x1 + tall && w.x1 > p.x0 - tall);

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
  // The phone's own clock, at the top of a screenshot ("4:57" beside the signal bars), is not a case. Only the top
  // time, with no AM or PM, no word of 4 letters or more beside it but a day or a month (the signal bars can read as
  // "ull"), and either every case below has an AM or PM, or it stands in the top 7% of the picture.
  const first = starts[0], rest = starts.slice(1).flatMap((s) => s.times), pictureTop = !!first && first.y1 < (height ?? Math.max(...clean.map((w) => w.y1))) * 0.07;
  if (rest.length && (pictureTop || rest.every((t) => t.half)) && first.times.every((t) => !t.half) && !first.text.replace(CLOCK, " ").split(/[^a-z]+/i).some((w) => w.length > 3 && !/^(?:mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/i.test(w))) starts.shift();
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
  // A line of nothing but a dash or a symbol (a thin "-" beside "AUDIOLOGY") is not a line of its own here.
  const real = lines.filter((l) => l.words.some((w) => /[a-z0-9]/i.test(w.text)));
  const reach = (from, step) => { let edge = from; for (const l of step < 0 ? [...real].reverse() : real) { if (step < 0 ? l.y1 <= edge + 1 : l.y0 >= edge - 1) { if ((step < 0 ? edge - l.y1 : l.y0 - edge) >= room) break; edge = step < 0 ? l.y0 : l.y1; } } return edge; };
  const top = reach(starts[0].y0, -1) - 1, bottom = reach(starts[starts.length - 1].y1, 1) + 1;

  // A table with a "Duration" heading gives the length as a bare number in that column (60, 45). 1 to 8 under
  // "Duration" are hours; under "Hours", always. Only a number of 1 to 3 digits, under that heading, is used.
  const heads = clean.filter((w) => /^(?:duration|length|mins?|minutes|hours?|hrs?)\.?:?$/i.test(w.text));
  const columnLength = (from, to) => {
    for (const w of clean) {
      if (mid(w) <= from || mid(w) >= to || !/^\d{1,3}$/.test(w.text)) continue;
      const head = heads.find((h) => h.y1 <= w.y0 && w.x0 < h.x1 + tall && w.x1 > h.x0 - tall);
      if (!head) continue;
      const n = +w.text, hours = /^h/i.test(head.text) || (/^(?:duration|length)/i.test(head.text) && n <= 8);
      const mins = hours ? n * 60 : /^(?:duration|length)/i.test(head.text) && n < 10 ? 0 : n;
      if (mins >= 5 && mins <= 720) return { mins, text: w.text };
    }
    return null;
  };

  // The provider: the one kind of name that comes out (Jose, 2026-12-15, told that it can't be checked like a unit).
  // Only from under a heading that says Provider, APN, Physician, Doctor or Attending, inside that column's edges:
  // from the heading's left edge to the next heading on its right, and never if that touches the Patient column.
  // Letters only, at most 4 words. Everything else in the picture still never comes out.
  const PROVIDER = /^(?:provider|apn|physician|doctor|attending|clinician)s?$/i;
  const headBand = (h) => clean.filter((w) => w.y1 <= starts[0].y0 && Math.abs(mid(w) - mid(h)) < tall * 3);
  // A heading's cell is its words joined as in a row ("Provider or APN" over "Name"); the next heading starts the next column.
  const columnOf = (h) => {
    const pieces = lines.filter((l) => l.y1 <= starts[0].y0 && Math.abs(mid(l) - mid(h)) < tall * 3).flatMap((l) => piecesOf(l, tall));
    const cell = { x0: h.x0, x1: h.x1 };
    for (let grew = true; grew; ) {
      grew = false;
      for (const p of pieces) if (p.x0 < cell.x1 && p.x1 > cell.x0 && (p.x0 < cell.x0 || p.x1 > cell.x1)) { cell.x0 = Math.min(cell.x0, p.x0); cell.x1 = Math.max(cell.x1, p.x1); grew = true; }
    }
    const right = Math.min(Infinity, ...pieces.filter((p) => p.x0 >= cell.x1).map((p) => p.x0));
    return { x0: cell.x0 - tall * 0.6, x1: right - tall * 0.3 };
  };
  const providerHead = clean.find((w) => w.y1 <= starts[0].y0 && PROVIDER.test(w.text.replace(/[^a-z]/gi, "")));
  const patients = clean.filter((w) => w.y1 <= starts[0].y0 && /^patients?$/i.test(w.text.replace(/[^a-z]/gi, ""))).map(columnOf);
  let providerColumn = providerHead ? columnOf(providerHead) : null;
  if (providerColumn && (!Number.isFinite(providerColumn.x1) || patients.some((c) => Math.min(c.x1, providerColumn.x1) - Math.max(c.x0, providerColumn.x0) > tall))) providerColumn = null;
  const providerIn = (from, to) => {
    if (!providerColumn) return "";
    const heading = new Set(headBand(providerHead));
    const words = clean.filter((w) => !heading.has(w) && mid(w) > from && mid(w) < to && w.x0 >= providerColumn.x0 && w.x1 <= providerColumn.x1 + tall * 0.3)
      .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0).map((w) => w.text.replace(/[,;:]+$/, ""));
    if (!words.length || words.length > 4 || words.some((w) => !/^[a-záéíóúüñ][a-záéíóúüñ.'-]*$/i.test(w) || hasId(w))) return "";
    return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ").slice(0, 40);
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
    const unit = unitOf(row.flatMap((w) => findNames(w, [...units.map((u) => [u]), ...UNIT_NAMES]).map((h) => ({ ...h, long: w.slice(h.from, h.to).join("").length > 3 })))) ?? "";
    const place = row.map((w) => placeOf(w, buildings)).filter(Boolean).filter((p, i, list) => list.indexOf(p) === i).join(" ").slice(0, 60);

    // A number beside a known place that could be a room: left out, and said, so that the person can add a suite.
    const number = safe.some((t) => { const w = t.replace(CLOCK, " ").replace(LONG, " "); return placeOf(wordsOf(w), buildings) && hasRoom(w); });

    const [a, b] = s.times, long = safe.map((t) => LONG.exec(t.replace(CLOCK, " "))).find(Boolean), column = long ? null : columnLength(from, to);
    let start = toMinutes(a), mins = 60, sure = false;
    if (long) { mins = minutesOf(long); sure = true; } else if (column) { mins = column.mins; sure = true; }
    if (b) {
      if (!a.half && b.half) { const same = toMinutes(a, b.half); start = same < toMinutes(b) ? same : toMinutes(a, b.half === "p" ? "a" : "p"); }
      const span = (toMinutes(b) - start + 1440) % 1440;
      if ((s.linked || !sure) && span >= 5 && span <= 600) { mins = span; sure = true; }
    }
    const provider = providerIn(from, to);
    const kept = new Set([unit, place, provider, column?.text, "am", "pm"].flatMap(wordsOf));
    dropped += inside.map((p) => p.text.replace(CLOCK, " ").replace(LONG, " ")).flatMap(wordsOf).filter((w) => w.length > 1 && !kept.has(w)).length;
    const d = new Date(day);
    return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(start / 60), start % 60).getTime(), mins: Math.min(720, Math.max(5, mins)), sure, unit, place, provider, number };
  });
  const seen = new Set();
  return { day, dropped, cases: cases.filter((c) => { const key = c.at + c.unit + c.place; return !seen.has(key) && seen.add(key); }).sort((a, b) => a.at - b.at) };
}
