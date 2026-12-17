// My Day, the order of a day's lines (features/my-day.js: mydTimeline, mydNote,
// mydSum; docs/features/my-day.md, "The day in clock order"). The file's own code
// runs here with the page faked, on days written out by hand and then on
// thousands of made-up ones. Each made-up day must keep the rules one by one, and
// must be, line for line, what those rules give when written out a second time
// here (byRule), from the feature note's words and none of the app's code. No
// browser: what the lines look like is tests/suites/my-day.cjs. Every name is
// invented.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import vm from 'node:vm';
process.env.TZ = 'America/New_York';
const ROOT = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(ROOT + '/features/my-day.js', 'utf8');
let fails = 0; const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (!c && d !== undefined ? ' ' + JSON.stringify(d).slice(0, 900) : '')); if (!c) fails++; };

// The page, as far as the file needs one to be read: nothing stored, nothing on screen.
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const box = { console, setInterval: () => 0, setTimeout, clearTimeout, localStorage: { getItem: () => null, setItem() {} },
  document: { hidden: true, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} },
  escapeHtml: esc, escapeAttr: esc, crypto: globalThis.crypto, Notification: { permission: 'default' }, navigator: {}, location: { protocol: 'https:', host: 'hub.test' }, addEventListener() {} };
box.window = box;
vm.createContext(box);
vm.runInContext(SRC + '\n;globalThis.__myd = { mydTimeline, mydNote, mydSum, mydOn, mydDayOf, mydOver, MYD, mydState };', box);
const M = box.__myd;

// One line of the list as "kind: its words".
const lines = html => html.split('</li>').map(x => x.trim()).filter(Boolean).map(li => /class="myd-(\w+)/.exec(li)[1] + ': ' + li.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim());
// The same line with the marks that say how it is drawn: "row+over+past: 9:00 AM 1h U0 Sanzari".
const marked = html => html.split('</li>').map(x => x.trim()).filter(Boolean).map(li => { const cls = /class="([^"]*)"/.exec(li)[1].split(/\s+/);
  return cls[0].slice(4) + cls.slice(1).map(c => '+' + c.replace(/^is-/, '')).join('') + ': ' + lines(li + '</li>')[0].replace(/^\w+: /, ''); });
const D = new Date(2026, 11, 15).getTime(), H = 36e5;   // a Tuesday, no clock change near it
// A day: [hour, minutes, unit, place, done]. Drawn at "hour", with the start of today folded or opened.
function draw(hour, rows, open = false, day = D) {
  const cases = rows.map((r, i) => ({ id: 'k' + i, at: D + r[0] * H, mins: r[1], unit: r[2], place: r[3] === undefined ? 'Sanzari' : r[3], done: r[4] === undefined ? null : r[4] }));
  M.mydState().cases = cases; M.MYD.unfold = open ? day : null;
  const now = D + hour * H, list = M.mydOn(cases, day);
  return { cases, list, now, lines: lines(M.mydTimeline(list, now, day)), sum: M.mydSum(list, now) };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('== Days written out');
let d = draw(12 + 32 / 60, [[9, 60, 'Audiology', 'Don Imus Fl 1'], [13, 60, 'Phys Rehab', 'Sanzari Suite 202'], [14, 60, 'Oncology', 'John Theurer Fl 4'], [17, 45, 'GI', 'Fl 1', true], [18, 60, 'Phys Rehab', 'Sanzari']]);
ok(same(d.lines, ['row: 9:00 AM 1h Audiology Don Imus Fl 1', 'nowline: 12:32 PM Now', 'row: 1:00 PM 1h Phys Rehab Next Sanzari Suite 202', 'gap: No gap · to John Theurer', 'row: 2:00 PM 1h Oncology John Theurer Fl 4', 'gap: 3h gap · until 6:00 PM', 'row: 5:00 PM 45 min GI Fl 1', 'row: 6:00 PM 1h Phys Rehab Sanzari']),
  'a case checked ahead of its time takes no time: the free time is drawn above it, from the case it is counted from', d.lines);
ok(same(d.sum, ['4h 45m of interpreting', 'done by 7:00 PM']), 'the sums: the hours, and when the last case ends', d.sum);
d = draw(8, [[9, 60, 'A'], [13, 60, 'B'], [13, 60, 'C']]);
ok(same(d.lines, ['nowline: 8:00 AM Now', 'row: 9:00 AM 1h A Next Sanzari', 'gap: 3h gap · until 1:00 PM', 'row: 1:00 PM 1h B Sanzari', 'gap: Overlaps', 'row: 1:00 PM 1h C Sanzari']),
  'two cases that start together: one Overlaps, between the two, and the free time before them stays free time', d.lines);
ok(M.mydNote(d.list[1], d.list, d.now).text === '3h gap' && M.mydNote(d.list[2], d.list, d.now).text === 'Overlaps', 'of the two, only the second is said to overlap', [M.mydNote(d.list[1], d.list, d.now), M.mydNote(d.list[2], d.list, d.now)]);
d = draw(8, [[13, 60, 'B'], [13, 60, 'C']]);
ok(same(d.lines, ['nowline: 8:00 AM Now', 'row: 1:00 PM 1h B Next Sanzari', 'gap: Overlaps', 'row: 1:00 PM 1h C Sanzari']), 'when that pair opens the day, the list does not start with Overlaps', d.lines);
d = draw(8, [[9, 60, 'A', 'Sanzari', true], [10, 60, 'B']]);
ok(same(d.lines, ['nowline: 8:00 AM Now', 'row: 9:00 AM 1h A Sanzari', 'row: 10:00 AM 1h B Next Sanzari']), 'a case checked before its time stays under the Now line', d.lines);
d = draw(8, [[9, 180, 'A'], [9.5, 30, 'B'], [12.5, 60, 'C']]);
ok(same(d.lines, ['nowline: 8:00 AM Now', 'row: 9:00 AM 3h A Next Sanzari', 'gap: Overlaps', 'row: 9:30 AM 30 min B Sanzari', 'gap: 30 min gap', 'row: 12:30 PM 1h C Sanzari']), 'a long case with a short one inside it: the clash above the short one, the free time above the case after both', d.lines);
const busy = [[8, 60, 'A'], [9.25, 60, 'B', 'Don Imus'], [13, 60, 'C'], [14, 60, 'D', 'John Theurer'], [15.25, 45, 'E']];
d = draw(13.5, busy);
ok(same(d.lines, ['fold: 2 done 8:00 – 10:15 AM', 'row: 1:00 PM 1h C Now Sanzari', 'gap: No gap · to John Theurer', 'row: 2:00 PM 1h D John Theurer', 'gap: 15 min gap', 'row: 3:15 PM 45 min E Sanzari']), 'a case running: the finished start folded, no Now line, that case says Now', d.lines);
d = draw(13.5, busy, true);
ok(d.lines[0] === 'fold: Hide earlier cases' && d.lines.length === 8 && d.lines[1] === 'row: 8:00 AM 1h A Sanzari', 'the fold, opened: every case in its place', d.lines);
d = draw(12.5, [[8, 60, 'A'], [9.25, 60, 'B', 'Don Imus'], [13, 60, 'C', 'Sanzari', true], [15, 60, 'D']]);
ok(same(d.lines, ['fold: 2 done 8:00 – 10:15 AM', 'nowline: 12:30 PM Now', 'row: 1:00 PM 1h C Sanzari', 'row: 3:00 PM 1h D Next Sanzari']), 'the fold takes only cases that began: one checked ahead of its time is not folded', d.lines);
d = draw(12, [[8, 60, 'A'], [9.25, 60, 'B', 'Don Imus'], [17, 60, 'C', 'Sanzari', true]]);
ok(d.lines.length === 3 && d.lines.every(l => l.startsWith('row: ')) && same(d.sum, ['3h of interpreting']), 'every case checked off before the day is over: no fold, no Now line, and no end is given that has not come', [d.lines, d.sum]);
d = draw(12 + 26 / 60, [[11, 85, 'A'], [12.5, 60, 'B', 'John Theurer Fl 4']]);
ok(same(d.lines, ['row: 11:00 AM 1h 25m A Sanzari', 'nowline: 12:26 PM Now', 'gap: 5 min gap · to John Theurer', 'row: 12:30 PM 1h B Next John Theurer Fl 4']), 'a tight move to the next case stands under the Now line, above that case', d.lines);
d = draw(12.5, [[9, 60, 'A'], [11, 120, 'B', 'Sanzari', false], [14, 60, 'C']]);
ok(d.lines[1] === 'row: 11:00 AM 2h B Now Sanzari' && same(d.sum, ['4h of interpreting', 'done by 3:00 PM']), 'a case marked Not done and then made longer runs again, and its hours count', [d.lines, d.sum]);
d = draw(21, [[9, 60, 'A'], [11, 60, 'B', 'Sanzari', false], [14, 60, 'C']]);
ok(d.lines.length === 3 && same(d.sum, ['2h of interpreting', 'ended 3:00 PM']), 'the day over: a case that did not happen is left out of the hours', [d.lines, d.sum]);
d = draw(12, [[24 + 9, 60, 'A'], [24 + 11, 30, 'B']], false, D + 24 * H);
ok(same(d.lines, ['row: 9:00 AM 1h A Next Sanzari', 'gap: 1h gap · until 11:00 AM', 'row: 11:00 AM 30 min B Sanzari']), 'another day: no Now line and no fold', d.lines);

d = draw(17 + 10 / 60, [[16.5, 60, 'X'], [17, 45, 'A', 'Sanzari', true], [18, 60, 'B']]);
ok(same(d.lines, ['row: 4:30 PM 1h X Now Sanzari', 'gap: 30 min gap', 'row: 5:00 PM 45 min A Sanzari', 'row: 6:00 PM 1h B Sanzari']), 'a case checked off while an earlier one still runs takes no more time: the free time after the running case stands above it', d.lines);
d = draw(12, [[13, 120, 'X'], [14, 30, 'A', 'Sanzari', true], [14.5, 60, 'B']]);
ok(same(d.lines, ['nowline: 12:00 PM Now', 'row: 1:00 PM 2h X Next Sanzari', 'row: 2:00 PM 30 min A Sanzari', 'gap: Overlaps', 'row: 2:30 PM 1h B Sanzari']), 'a clash stays directly above the case that overlaps, under a checked case before it: above that one it would name the wrong case', d.lines);
const three = [[9, 60, 'A'], [14, 60, 'B'], [17, 60, 'C', 'Sanzari', true]];
ok(same([12, 15, 18].map(h => draw(h, three).sum), [['3h of interpreting', 'done by 3:00 PM'], ['3h of interpreting'], ['3h of interpreting', 'ended 6:00 PM']]), 'the last case checked ahead of its time: "done by" is the end of the last case still to finish; then no end until that case’s time has come', [12, 15, 18].map(h => draw(h, three).sum));
ok(draw(11.5, [[8, 60, 'A'], [9.25, 60, 'B'], [13, 60, 'C']]).lines[0] === 'fold: 2 done 8:00 – 10:15 AM' && draw(11.5, [[8, 60, 'A'], [13, 60, 'C']]).lines[0] === 'row: 8:00 AM 1h A Sanzari', 'two finished cases at the start fold, one does not', [draw(11.5, [[8, 60, 'A'], [9.25, 60, 'B'], [13, 60, 'C']]).lines, draw(11.5, [[8, 60, 'A'], [13, 60, 'C']]).lines]);

const tight = [[11, 85, 'P'], [11.5, 30, 'Q', 'Sanzari', true], [12.5, 60, 'C', 'John Theurer Fl 4']];
d = draw(12 + 26 / 60, tight);
ok(same(d.lines, ['fold: 2 done 11:00 AM – 12:25 PM', 'nowline: 12:26 PM Now', 'gap: 5 min gap · to John Theurer', 'row: 12:30 PM 1h C Next John Theurer Fl 4']), 'a tight move after a finished start that ends in a hand-checked case stays above its case: it is not drawn up inside the fold, where it would be lost', d.lines);
d = draw(12 + 26 / 60, tight, true);
ok(same(d.lines.slice(1), ['row: 11:00 AM 1h 25m P Sanzari', 'row: 11:30 AM 30 min Q Sanzari', 'nowline: 12:26 PM Now', 'gap: 5 min gap · to John Theurer', 'row: 12:30 PM 1h C Next John Theurer Fl 4']), 'and with the fold opened it still stands under the Now line', d.lines);
d = draw(24 + 10 / 60, [[9, 60, 'A'], [10, 60, 'B'], [23.5, 60, 'C']]);
ok(same(d.lines, ['row: 9:00 AM 1h A Sanzari', 'row: 10:00 AM 1h B Sanzari', 'row: 11:30 PM 1h C Now Sanzari']), 'yesterday, with its last case still running past midnight: every case shown, no fold on another day', d.lines);

// The rules written out a second time, from the feature note's words: what the list must hold, line for line. A day is
// its cases in clock order (two that start together keep the order they were added in).
const MIN = 60000, endOf = c => c.at + c.mins * MIN;
const clock = ms => { const t = new Date(ms), h = t.getHours(); return ((h + 11) % 12 + 1) + ':' + String(t.getMinutes()).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
const span = m => m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '');
const fromTo = (a, b) => (clock(a).slice(-2) === clock(b).slice(-2) ? clock(a).slice(0, -3) : clock(a)) + ' – ' + clock(b);
const BUILDING = { 'Sanzari Suite 202': 'Sanzari', 'John Theurer Fl 4': 'John Theurer', 'Don Imus Fl 1': 'Don Imus', 'Heart and Vascular': 'Heart and Vascular', 'Fl 1': '', '': '' };   // the places of the made-up days
function byRule(cases, now, day, open) {
  const dayOf = ms => new Date(ms).setHours(0, 0, 0, 0), today = dayOf(now);
  const list = cases.filter(c => dayOf(c.at) === day).sort((a, b) => a.at - b.at);
  const over = c => c.done === true || endOf(c) <= now;   // checked off by hand, or its time has passed
  const todo = list.filter(c => !over(c)), running = todo.some(c => c.at <= now), next = cases.filter(c => !over(c)).sort((a, b) => a.at - b.at)[0];
  // The finished start of the day: the cases at the top that began and are over. Two or more fold, on today, while a case is still to come.
  let start = 0; while (start < list.length && list[start].at <= now && over(list[start])) start++;
  const fold = day === today && start >= 2 && todo.length > 0, shut = fold && !open;
  // What stands above a case that has not begun, counted from the cases before it that were not checked off by hand.
  const above = new Map(), said = { clashUnderChecked: 0, hop: 0, hopBegun: 0, heldAtStart: 0, tie: 0, tight: 0, clash: 0 };
  list.forEach((c, k) => { if (over(c) || c.at <= now) return;
    const counted = list.slice(0, k).filter(x => x.done !== true); if (!counted.length) return;
    const last = counted.reduce((a, x) => endOf(x) >= endOf(a) ? x : a), free = Math.round((c.at - endOf(last)) / MIN);
    let line, at = k;
    if (free < 0) { line = 'gap+warn: Overlaps'; said.clash++; if (k > start && list[k - 1].done === true) said.clashUnderChecked++; }   // directly above the case that overlaps
    else { if (free >= 15) { if (day === today && !running && c === todo[0]) return;   // the Now line stands in this free time
        line = (free >= 60 ? 'gap+long: ' : 'gap: ') + span(free) + ' gap' + (free >= 60 ? ' · until ' + clock(c.at) : ''); }
      else { const a = BUILDING[last.place], b = BUILDING[c.place]; if (!a || !b || a === b) return; line = 'gap+warn: ' + (free ? free + ' min gap' : 'No gap') + ' · to ' + b; said.tight++; }
      while (at > start && list[at - 1].done === true) at--;   // above the hand-checked cases right before it, the finished start aside
      if (at < k) { said.hop++; if (list.slice(at, k).some(x => x.at <= now)) said.hopBegun++; }
      if (at === start && at > 0 && list[at - 1].done === true) said.heldAtStart++; }
    if (k && list[k - 1].at === c.at) said.tie++;
    above.set(list[at], line); });
  const out = [];
  if (fold) out.push('fold+past: ' + (shut ? start + (list.slice(0, start).every(c => c.done !== false) ? ' done ' : ' earlier ') + fromTo(list[0].at, Math.max(...list.slice(0, start).map(endOf))) : 'Hide earlier cases'));
  let nowDrawn = !(day === today && todo.length && !running);
  list.forEach((c, k) => { if (shut && k < start) return;
    if (!nowDrawn && c.at > now) { nowDrawn = true; out.push('nowline: ' + clock(now) + ' Now'); }
    if (above.has(c)) out.push(above.get(c));
    const live = !over(c) && c.at <= now, isNext = !live && next === c;
    out.push('row' + (over(c) ? '+over' : '') + (live ? '+live' : isNext ? '+next' : '') + (over(c) && (day < today || k < start) ? '+past' : '') + ': ' + clock(c.at) + ' ' + span(c.mins) + ' ' + c.unit
      + (live ? ' Now' : isNext ? ' Next' : over(c) && c.done === false ? ' Not done' : '') + ' ' + (c.place || 'No place yet')); });
  const held = list.filter(c => !over(c) || c.done !== false), left = held.filter(c => !over(c)), end = held.length ? Math.max(...(left.length ? left : held).map(endOf)) : 0;
  const sum = !held.length ? [] : [span(held.reduce((n, c) => n + c.mins, 0)) + ' of interpreting'].concat(left.length ? 'done by ' + clock(end) : end > now ? [] : 'ended ' + clock(end));
  return { lines: out, sum, start, fold, said };
}

// The rules every day must keep, however its cases fall. Returns what a day breaks.
function broken(hour, rows, open, shift) {
  const day = D, now = D + hour * H - shift * 24 * H;   // shift 1: the day shown is tomorrow; -1: yesterday
  const cases = rows.map((r, i) => ({ id: 'k' + i, at: D + r[0] * H, mins: r[1], unit: 'U' + i, place: r[2], done: r[3] }));
  M.mydState().cases = cases; M.MYD.unfold = open ? day : null;
  const list = M.mydOn(cases, day), html = M.mydTimeline(list, now, day), L = lines(html), sum = M.mydSum(list, now), out = [];
  const kinds = L.map(l => l.split(':')[0]), rowsOf = n => kinds.slice(0, n).filter(k => k === 'row').length, drawn = kinds.filter(k => k === 'row').length;
  const today = M.mydDayOf(now) === day, fold = kinds[0] === 'fold', shut = fold && !/Hide earlier/.test(L[0]), shown = list.slice(list.length - drawn);
  const ahead = list.filter(c => !M.mydOver(c, now)), running = ahead.some(c => now >= c.at);
  let start = 0; while (start < list.length && list[start].at <= now && (list[start].done === true || list[start].at + list[start].mins * 60000 <= now)) start++;   // the finished start of the day
  const loose = c => c.done === true && list.indexOf(c) >= start;   // checked off by hand, outside that start: it takes no more time
  const counted = c => list.filter(x => x.done !== true && list.indexOf(x) < list.indexOf(c)), lastEnd = c => Math.max(...counted(c).map(x => x.at + x.mins * 60000));
  // 1. Every case once, in clock order; only a shut fold hides any, and only from the start.
  if (L.filter(l => l.startsWith('row:')).map(l => /U(\d+)/.exec(l)[1]).join() !== shown.map(c => c.id.slice(1)).join() || (drawn < list.length) !== shut) out.push('cases missing or out of order');
  // 2. A fold whenever, and only when, it is today, two or more cases at the start began and are over, and a case is still ahead. First, and over that start alone.
  if (fold !== (today && start >= 2 && ahead.length > 0) || kinds.lastIndexOf('fold') > 0 || (shut && list.length - drawn !== start)) out.push('a fold missing, extra or of the wrong cases');
  // 3. One Now line: on today, while a case is ahead and none runs; above the first case shown that has not begun.
  const nows = kinds.filter(k => k === 'nowline').length;
  if (nows !== (today && ahead.length && !running ? 1 : 0)) out.push('the Now line is missing or extra');
  if (nows) { const r = rowsOf(kinds.indexOf('nowline')); if (shown.slice(0, r).some(c => c.at > now) || !shown[r] || shown[r].at <= now) out.push('the Now line is in the wrong place'); }
  // 4. What stands between two cases never opens or ends the list, and never touches another such line, the Now line below it or the fold.
  kinds.forEach((k, i) => { if (k === 'gap' && (i === 0 || i === kinds.length - 1 || ['gap', 'nowline', 'fold'].includes(kinds[i + 1]))) out.push('a gap line out of place'); });
  // 5. Free time and a tight move say the true minutes, from the end of the last counted case to the start of the next case below that takes time,
  //    and stand above every hand-checked case between the two: the case right above such a line is never one of those.
  L.forEach((l, i) => { const m = /^gap: (?:(No) gap|(?:(\d+)h)? ?(?:(\d+)m)? ?(?:(\d+) min)? ?gap)/.exec(l); if (!m) return;
    const mins = m[1] ? 0 : (+m[2] || 0) * 60 + (+m[3] || 0) + (+m[4] || 0), r = rowsOf(i), below = shown.slice(r).find(c => !loose(c));
    if (!below || !counted(below).length || Math.round((below.at - lastEnd(below)) / 60000) !== mins) out.push('a gap that is not the time between its two cases: ' + l);
    if (r && loose(shown[r - 1])) out.push('a gap under a checked case it does not count: ' + l); });
  // 6. A clash stands directly above the very case that overlaps: one that begins before an earlier, unchecked case ends. Every such case has one.
  const clashes = list.filter(c => !M.mydOver(c, now) && c.at > now && counted(c).length && c.at < lastEnd(c)), under = [];
  L.forEach((l, i) => { if (l === 'gap: Overlaps') under.push(kinds[i + 1] === 'row' ? shown[rowsOf(i)] : null); });
  if (under.length !== clashes.length || under.some((c, i) => c !== clashes[i])) out.push('Overlaps missing, extra or above the wrong case');
  // 7. And the whole list, with each line's marks, and the sums, are what the rules written a second time give.
  const want = byRule(cases, now, day, open), got = marked(html);
  if (!same(got, want.lines)) { const i = got.findIndex((l, n) => l !== want.lines[n]); out.push('line ' + (i < 0 ? got.length : i) + ' is "' + (got[i < 0 ? got.length : i] || 'missing') + '", the rules give "' + (want.lines[i < 0 ? got.length : i] || 'nothing') + '"'); }
  if (!same([...sum], want.sum)) out.push('the sums are ' + JSON.stringify(sum) + ', the rules give ' + JSON.stringify(want.sum));
  return { broke: out.length ? out : null, want, hour, shift, open, lines: L, cases: list.map(c => [(c.at - D) / H, c.mins, c.place, c.done]) };
}
console.log('== Made-up days');
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(rnd() * a.length)];
const places = ['Sanzari Suite 202', 'John Theurer Fl 4', 'Don Imus Fl 1', 'Fl 1', '', 'Heart and Vascular'];
const DAYS = 8000, bad = [], seen = { fold: 0, foldOfTwo: 0, nowline: 0, gap: 0, tight: 0, clash: 0, clashUnderChecked: 0, hop: 0, hopBegun: 0, heldAtStart: 0, tie: 0 };
for (let t = 0; t < DAYS; t++) {
  const rows = Array.from({ length: 1 + Math.floor(rnd() * 7) }, () => [pick([7, 8, 9, 9, 9.5, 10, 11, 12, 12.5, 13, 13, 14, 15, 15.25, 17, 18]), pick([15, 30, 45, 60, 60, 90, 180]), pick(places), pick([null, null, null, null, true, true, false])]);
  const hour = pick([6, 8, 9, 9.75, 10.5, 12, 12.53, 13.5, 14.2, 16, 18.5, 23]), shift = pick([0, 0, 0, 0, -1, 1]);
  // One day in ten also holds what chance seldom gives: a case running, one after it checked off by hand though its start has passed, and a later one.
  if (t % 10 === 0) rows.push([hour - .5, pick([60, 90]), pick(places), null], [hour - .25, 30, pick(places), true], [hour + pick([.75, 1, 2]), 60, pick(places), null]);
  // And one in ten: a finished start that ends in a hand-checked case, with a tight move to the next case minutes away.
  if (t % 10 === 5) rows.push([hour - 1, 55, pick(places), null], [hour - .5, 15, pick(places), true], [hour + 5 / 60, 60, pick(places), null]);
  for (const open of [false, true]) { let b;
    try { b = broken(hour, rows, open, shift); } catch (e) { b = { broke: ['threw: ' + e.message], hour, rows }; }
    if (b.broke) { delete b.want; bad.push(b); }
    else if (!open) { const w = b.want; if (w.fold) { seen.fold++; if (w.start === 2) seen.foldOfTwo++; } for (const l of w.lines) { if (l.startsWith('nowline')) seen.nowline++; if (l.startsWith('gap')) seen.gap++; }
      for (const k of ['tight', 'clash', 'clashUnderChecked', 'hop', 'hopBegun', 'heldAtStart', 'tie']) seen[k] += w.said[k]; } }
}
ok(!bad.length, DAYS + ' made-up days, each drawn with its start folded and opened, keep the rules and are line for line what the rules written a second time give', bad.slice(0, 3));
ok(Object.values(seen).every(n => n >= 50), 'and those days held plenty of each: folds (of two cases too), Now lines, gaps, tight moves, clashes (under a checked case too), gaps above a checked case (one whose start has passed too), gaps held under the finished start, cases that start together', seen);
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
