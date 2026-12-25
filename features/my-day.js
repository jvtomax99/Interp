/* My Day (docs/features/my-day.md): the interpreter's own list of today's
   cases, with an alert before each one. Screen 'myday', and a card on Home.

   The rules that must hold:
   - The list lives on this phone (ih_myDay), never in what Dr. Smiley is
     sent. Two exceptions: Subscribe keeps unit, place, times and each case's
     note on the server for the person's calendar (api/my-day.js,
     my-day-feeds), until Stop; and signed in with an email, the cases
     (provider and note included, Jose 2026-12-16) and the taught words go to
     that account (features/account-sync.js), so every phone signed in as them
     has the same list. Only those: alert settings, the calendar link and the
     rest stay on each phone.
   - Nothing typed in the unit or place is saved before myday/guard.js has
     looked at it; if that file can't be loaded, nothing is saved. The
     provider is checked for numbers only. The note is not checked at all
     (Jose's choice, 2026-12-16, after being told the risk).
   - A screenshot is read here (myday/scan.js), never sent.
   - An alert's words are sealed here (mydSeal) before they leave the phone.

   Loaded before index.html's script, so it only declares things. */
const MYD_MIN = 60000, MYD_HOUR = 60 * MYD_MIN;
const MYD_KEY = 'ih_myDay', MYD_ALERTS_KEY = 'ih_myDayAlerts';
const MYD_LENGTHS = [15, 30, 45, 60, 90, 120], MYD_LEADS = [5, 10, 15, 30];
/* A case's own note (Jose, 2026-12-16): free text, shown on its row and in the subscribed calendar's Details.
   Unchecked by his choice, after being told it is where a patient's details would be typed; never in an alert,
   the Lock Screen or Calendar's alarm. Line breaks kept, at most two in a row; api/my-day.js caps it the same. */
const MYD_NOTE = 500;
const mydNoteText = v => String(v || '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MYD_NOTE).trim();
// "Your day on the Lock Screen" (first "Your day each morning"): minutes after midnight, any time the person picks; 6:30 AM until then.
const mydMorningMin = s => Number.isInteger(s.morningAt) && s.morningAt >= 0 && s.morningAt < 1440 ? s.morningAt : 390;
const MYD_KEEP = 14 * 24 * MYD_HOUR;              // older cases are dropped
const MYD_GONE_KEEP = 45 * 24 * MYD_HOUR;         // a deleted case is remembered this long after the delete, and until it would have aged out, so another phone doesn't bring it back
const MYD_AHEAD = 29 * 24 * MYD_HOUR;             // how far ahead the server takes an alert (api/my-day.js)
const MYD = { s: null, view: null, unfold: null, edit: null, mins: 60, run: 0, server: undefined, synced: false, busy: false, again: false, next: 0 };

/* ---------- What is kept on this phone ---------- */
function mydRead(key, fallback){ try{ return Object.assign({}, fallback, JSON.parse(localStorage.getItem(key) || '{}')); }catch(e){ return Object.assign({}, fallback); } }
function mydWrite(key, value){ try{ localStorage.setItem(key, JSON.stringify(value)); return true; }catch(e){ return false; } }
// Read again whenever what is stored changed: another tab of the Hub may have written it.
function mydState(){
  let raw = null; try{ raw = localStorage.getItem(MYD_KEY); }catch(e){}
  if(!MYD.s || raw !== MYD.raw){
    MYD.raw = raw;
    // learned: units and buildings this person added, { kind: 'unit' | 'place', name }
    const s = mydRead(MYD_KEY, { cases: [], learned: [], lead: 10, buzz: 1, alerts: true, used: false, hideCard: false, start: false, morning: false, morningAt: 390, calendarReady: false, gone: {}, casesCleared: 0, learnedCleared: 0, feedToken: '', feedSig: '', feedAt: 0, feedBehind: false, feedDrop: '', calAlert: 0, lockShow: 'day', morningAuto: true, lockDay: '' });
    s.cases = (Array.isArray(s.cases) ? s.cases : []).filter(c => c && c.id && Number.isFinite(c.at) && Number.isFinite(c.mins));
    s.learned = Array.isArray(s.learned) ? s.learned : [];
    s.gone = s.gone && typeof s.gone === 'object' && !Array.isArray(s.gone) ? s.gone : {};
    MYD.s = s;
  }
  return MYD.s;
}
function mydSave(){
  const s = mydState();
  s.cases = s.cases.filter(c => c.at > Date.now() - MYD_KEEP).sort((a, b) => a.at - b.at);
  mydStamp(s);
  if(s.cases.length) s.used = true;
  if(!mydKeep()) showToast('This phone won’t save My Day. Its storage may be full.');
  mydRefresh();
  mydSyncAlerts();
  mydFeedSoon();
}
function mydKeep(){
  const good = mydWrite(MYD_KEY, MYD.s);
  if(good) MYD.raw = JSON.stringify(MYD.s);
  return good;
}
/* On every phone signed in as you (account-sync's join, ACCT_SYNC_MERGE.ih_myDay):
   each change carries its time. Compared with what was stored before, a new or
   changed case gets ed (edited at), an unchanged one keeps its own; one that's
   gone, other than by age, goes into gone as [deleted at, its time], so a phone
   that still has it doesn't bring it back. */
function mydStamp(s){
  let prev = [];
  try{ const p = JSON.parse(MYD.raw || '{}'); prev = p && Array.isArray(p.cases) ? p.cases : []; }catch(e){}
  const now = Date.now(), was = new Map(prev.filter(c => c && c.id).map(c => [c.id, c]));
  const plain = c => { const { ed, ...rest } = c; return JSON.stringify(rest); };
  s.cases = s.cases.map(c => {
    const p = was.get(c.id); was.delete(c.id);
    if(!p || plain(p) !== plain(c)) return Object.assign({}, c, { ed: now });
    return p.ed && c.ed !== p.ed ? Object.assign({}, c, { ed: p.ed }) : c;
  });
  was.forEach((c, id) => { if(c.at > now - MYD_KEEP) s.gone[id] = [now, c.at]; });
  Object.keys(s.gone).forEach(id => { const g = mydGoneOf(s.gone[id]); if(!(g[0] > now - MYD_GONE_KEEP || g[1] > now - MYD_KEEP)) delete s.gone[id]; });
}
const mydGoneOf = g => Array.isArray(g) ? [+g[0] || 0, +g[1] || 0] : [+g || 0, 0];
const mydSynced = () => typeof accountNow === 'function' && !!accountNow();
function mydId(){ return [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''); }
function mydLearned(kind){ return mydState().learned.filter(l => !kind || l.kind === kind).map(l => l.name); }

/* ---------- The rules of a day ---------- */
const mydEnd = c => c.at + c.mins * MYD_MIN;
// done: true is checked by hand, false is "it did not happen", null leaves it to the clock.
const mydOver = (c, now) => c.done === true || mydEnd(c) <= now;
const mydDone = (c, now) => c.done !== false && mydOver(c, now);
const mydToggled = (c, now) => !mydDone(c, now) ? (mydEnd(c) <= now ? null : true) : mydEnd(c) <= now ? false : null;
function mydDayOf(ms){ const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
function mydAddDays(day, n){ const d = new Date(day); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); }
const mydOn = (cases, day) => cases.filter(c => mydDayOf(c.at) === day).sort((a, b) => a.at - b.at);
const mydNext = (cases, now) => cases.filter(c => !mydOver(c, now)).sort((a, b) => a.at - b.at)[0] || null;
const mydLen = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`;
function mydCount(ms){
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), two = n => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
// "Don Imus Fl 3" is the building "Don Imus", and "92 Second St, Room 210" is "Second St". A place with no building ("Fl 1") gives "".
const mydPlaceName = place => String(place || '').replace(/\b(?:fl|floor|suite|ste|level)\b.*$|\b(?:room|rm|bed)\s*\d.*$/i, '').replace(/[\s,;]+$/, '').replace(/\s*\b\d\w*\s*$/, '').replace(/^\s*\d\w*\s+/, '').trim();
const mydBuilding = place => mydPlaceName(place).toLowerCase();
// What stands before a case: free time (with its minutes), a tight move (with the building to get to), or a clash.
function mydNote(c, list, now){
  if(mydOver(c, now)) return mydDone(c, now) ? null : { text: 'Not done' };
  // The earlier case that ends last, which is not always the one that started last. Of two that start together,
  // the first in the list is the earlier one, so their clash is said once, between the two.
  const me = list.findIndex(x => x.id === c.id);
  const before = list.filter((x, i) => x.done !== true && (x.at < c.at || (x.at === c.at && i < me))).sort((a, b) => mydEnd(a) - mydEnd(b)).pop();
  if(!before || c.at <= now) return null;
  const free = Math.round((c.at - mydEnd(before)) / MYD_MIN), a = mydBuilding(before.place), b = mydBuilding(c.place);
  if(free < 0) return { text: 'Overlaps', warn: true, clash: true };
  if(free >= 15) return { text: `${mydLen(free)} gap`, free };
  return a && b && a !== b ? { text: free ? `${free} min gap` : 'No gap', warn: true, to: mydPlaceName(c.place) } : null;
}
// A new screenshot replaces what the last one put on that day. Cases added by hand, checked or over stay;
// one at the same time keeps what was typed, and the picture fills in only what is empty.
function mydMerge(cases, fresh, day, now){
  const old = mydOn(cases, day), used = new Set();
  const next = fresh.map(f => {
    const was = old.find(c => c.at === f.at && !used.has(c.id));
    if(was) used.add(was.id);
    if(was && !was.shot) return Object.assign({}, was, { unit: was.unit || f.unit, place: was.place || f.place, provider: was.provider || f.provider || '' });
    return Object.assign({}, f, { id: was ? was.id : mydId(), done: was ? mydMark(Object.assign({}, f, { done: was.done }), now) : null, shot: true }, was && was.note ? { note: was.note } : {});
  });
  return [...cases.filter(c => !used.has(c.id) && !(c.shot && mydDayOf(c.at) === day && !mydOver(c, now))), ...next];
}

/* ---------- Words and dates ---------- */
const mydClock = ms => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const mydDate = ms => new Date(ms).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
function mydDayName(day){
  const today = mydDayOf(Date.now());
  return day === today ? 'Today' : day === mydAddDays(today, 1) ? 'Tomorrow' : day === mydAddDays(today, -1) ? 'Yesterday' : mydDate(day);
}
const mydMany = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
function mydDateValue(ms){ const d = new Date(ms), two = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; }
function mydTimeValue(ms){ const d = new Date(ms), two = n => String(n).padStart(2, '0'); return `${two(d.getHours())}:${two(d.getMinutes())}`; }
function mydFrom(date, time){ const [y, m, d] = date.split('-').map(Number), [h, n] = (time || '0:0').split(':').map(Number); return new Date(y, m - 1, d, h, n).getTime(); }

const MYD_IC = {
  camera: '<path d="M4 8h3.5L9 5.500h6L16.5 8H20a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.2"/>',
  bell: '<path d="M7 10.500a5 5 0 0110 0c0 4 1.6 5 1.6 5H5.400S7 14.5 7 10.500zM10.2 18.500h3.600M3.5 8.500a8 8 0 012.6-4M20.5 8.500a8 8 0 00-2.6-4"/>',
  belloff: '<path d="M7 10.500a5 5 0 0110 0c0 4 1.6 5 1.6 5H5.400S7 14.5 7 10.500zM10.2 18.500h3.600M4.5 4.500l15 15"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', left: '<path d="M14.5 6l-6 6 6 6"/>', right: '<path d="M9.5 6l6 6-6 6"/>', down: '<path d="M6 9.500l6 6 6-6"/>',
  check: '<path d="M5 12.500l4.5 4.500L19 7.5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 12.500v5M9.500 15h5"/>',
  pin: '<path d="M12 21s-7-6.200-7-11a7 7 0 0114 0c0 4.800-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7"/>',
  go: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.600v.1"/>',
  phone: '<rect x="6.5" y="2.500" width="11" height="19" rx="2.500"/><path d="M10.5 5.500h3M9.500 11h5M9.500 14h3.500"/>'
};
const mydIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MYD_IC[k]}</svg>`;

/* Notifications on this phone, as My Day needs them: a push subscription and
   the permission. For the first seconds of a launch the subscription isn't
   read yet (MYD.synced), which is not the same as off. */
function mydPush(){
  const st = pushState();
  return st === 'off' && Notification.permission === 'granted' && (PUSH.sub || !MYD.synced) ? 'on' : st;
}

/* ---------- The screen ---------- */
function mydShown(now){
  const next = mydNext(mydState().cases, now), today = mydDayOf(now);
  return MYD.view !== null ? MYD.view : next ? Math.max(today, mydDayOf(next.at)) : today;
}
function mydRing(c, done){
  return `<button type="button" class="myd-ring${done ? ' is-on' : ''}" onclick="mydToggle('${escapeAttr(c.id)}')" aria-pressed="${done}" aria-label="Done, ${escapeAttr(c.unit || 'case')} at ${mydClock(c.at)}"><i>${done ? mydIcon('check') : ''}</i></button>`;
}
// The next case, on My Day and on Home: a white panel like the hospital's own sign
// (Jose's pick, 2026-12-16). A running case shows the time left, large, over a bar.
// "9:00 – 10:00 AM": the first AM or PM is left out when both are the same.
function mydFromTo(from, to){
  const a = mydClock(from), b = mydClock(to);
  return `${a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a} – ${b}`;
}
const mydSpan = c => mydFromTo(c.at, mydEnd(c));
const mydPart = (c, now) => Math.min(100, Math.max(0, (now - c.at) / (mydEnd(c) - c.at) * 100)).toFixed(2);
function mydSign(now, home){
  const cases = mydState().cases, next = mydNext(cases, now), today = mydDayOf(now);
  const tag = home ? '<b>My Day</b>' : '', mark = '<span class="myd-mark" aria-hidden="true"></span>';
  if(!next){
    const did = mydOn(cases, today).filter(c => mydDone(c, now));
    const open = home ? `<button type="button" class="myd-open" onclick="setCategory('myday')">` : '<div class="myd-open">', shut = home ? '</button>' : '</div>';
    return `<div class="myd-sign is-empty">${mark}${open}<span class="myd-top"><span class="myd-state">${tag}${did.length ? 'All done today' : 'Next case'}</span></span>
      <strong>${did.length ? mydMany(did.length, 'case') : 'None yet'}</strong>${did.length ? `<span class="myd-unit">${mydLen(did.reduce((n, c) => n + c.mins, 0))} of interpreting</span>` : ''}${shut}</div>`;
  }
  const live = now >= next.at, soon = !live && next.at - now <= 12 * MYD_HOUR, until = live ? mydEnd(next) : next.at;
  const state = live ? 'In session' : soon ? (mydDayOf(next.at) === today ? 'Up next' : 'Tomorrow') : mydDayName(mydDayOf(next.at));
  const count = live || soon ? mydCount(until - now) : '';
  const day = mydOn(cases, mydDayOf(next.at)).filter(c => !mydOver(c, now)), after = day.find(c => c.id !== next.id);
  return `<div class="myd-sign${live ? ' is-live' : ''}">${mark}
    <button type="button" class="myd-open" onclick="${home ? `setCategory('myday')` : `mydOpenCase('${escapeAttr(next.id)}')`}">
      <span class="myd-top"><span class="myd-state">${live ? '<i class="myd-dot"></i>' : ''}${tag}${state}</span> <span class="myd-span">${live || soon ? mydSpan(next) : mydLen(next.mins)}</span></span>
      <strong>${count ? `<span class="myd-until${count.length > 5 ? ' is-long' : ''}" data-until="${until}">${count}</span> <small>${live ? 'left' : 'to start'}</small>` : mydClock(next.at)}</strong>
      <span class="myd-unit">${escapeHtml(next.unit || 'Case')}</span>
      <span class="myd-meta">${mydIcon('pin')}${escapeHtml(next.place || 'No place yet')}</span>${next.provider ? `
      <span class="myd-meta">${mydIcon('person')}${escapeHtml(next.provider)}</span>` : ''}${!home && next.note ? `
      <span class="myd-casenote">${escapeHtml(next.note.replace(/\s+/g, ' '))}</span>` : ''}${live ? `
      <span class="myd-prog" data-from="${next.at}" data-until="${until}"><i style="width:${mydPart(next, now)}%"></i></span>
      <span class="myd-ends"><span>${mydClock(next.at).slice(0, -3)}</span><span>${mydClock(until)}</span></span>` : ''}${home ? `
      <span class="myd-after"><i>${mydIcon('go')}</i>${after ? `<b>Next</b> <span>${mydClock(after.at)} · ${escapeHtml(after.unit || 'Case')}</span>` : '<span>Last case of the day</span>'} <em>${day.length} left</em></span>` : ''}
    </button>
    <div class="myd-side"><button type="button" class="myd-ring myd-done" onclick="mydToggle('${escapeAttr(next.id)}')" aria-pressed="false" aria-label="Done, ${escapeAttr(next.unit || 'case')} at ${mydClock(next.at)}"><i></i><span>Done</span></button>${live ? `<button type="button" class="myd-more" onclick="mydExtend('${escapeAttr(next.id)}')" aria-label="Add 15 minutes">+15</button>` : ''}</div>
  </div>`;
}
// One case on the day's line: its time, its words, and its check, which sits on the line itself.
function mydRow(c, now, o){
  const over = mydOver(c, now), off = over && !mydDone(c, now);
  const tag = o.live ? '<i class="myd-tag is-live">Now</i>' : o.next ? '<i class="myd-tag">Next</i>' : off ? '<i class="myd-tag is-off">Not done</i>' : '';
  return `<li class="myd-row${over ? ' is-over' : ''}${o.live ? ' is-live' : o.next ? ' is-next' : ''}${o.past ? ' is-past' : ''}">
    <button type="button" class="myd-open" onclick="mydOpenCase('${escapeAttr(c.id)}')"><span class="myd-t">${mydClock(c.at)}<small>${mydLen(c.mins)}</small></span>
      <span class="myd-u">${escapeHtml(c.unit || 'Case')}${tag}<small><span>${escapeHtml(c.place || 'No place yet')}</span>${c.provider ? ` · <span>${escapeHtml(c.provider)}</span>` : ''}</small>${c.note ? `<small class="myd-casenote">${escapeHtml(c.note.replace(/\s+/g, ' '))}</small>` : ''}</span></button>${mydRing(c, mydDone(c, now))}</li>`;
}
// The day in clock order (2026-12-17). Finished cases stay in their place. On today, two or more at the start
// of the day that began and are over fold into one line while a case is still ahead; a case checked ahead of
// its time keeps its place. On today a "Now" line stands above the first case that has not begun; while a
// case runs there is no line, that case says "Now".
function mydTimeline(list, now, day){
  const today = mydDayOf(now), next = mydNext(mydState().cases, now), out = [];
  const ahead = list.filter(c => !mydOver(c, now)), running = ahead.some(c => now >= c.at);
  let lead = 0; while(lead < list.length && list[lead].at <= now && mydOver(list[lead], now)) lead++;
  const fold = day === today && lead > 1 && ahead.length > 0, shut = fold && MYD.unfold !== day;
  if(fold){
    const did = list.slice(0, lead);
    out.push(`<li class="myd-fold is-past"><button type="button" class="myd-foldbtn" aria-expanded="${!shut}" onclick="mydFold(${day})"><i aria-hidden="true">${mydIcon('check')}</i><span>${shut ? `<b>${did.length} ${did.every(c => mydDone(c, now)) ? 'done' : 'earlier'}</b> <small>${mydFromTo(did[0].at, Math.max(...did.map(mydEnd))).replace(/ (?=[AP]M|–)/g, '\u00a0')}</small>` : '<b>Hide earlier cases</b>'}</span>${mydIcon('down')}</button></li>`);
  }
  // What stands between two cases (mydNote) is drawn right above the second one. Free time and a tight move
  // go above any cases checked off by hand that stand directly before it, the finished start of the day
  // aside: those take no more time, so the free time runs past them, and "3h gap" under a 5:00 case it does
  // not count would read wrong. On today, "Now" stands in the free time before the next case, in its place.
  const above = {};
  ahead.forEach(c => {
    const note = mydNote(c, list, now);
    if(!note || (day === today && !running && c === ahead[0] && !note.warn)) return;
    let i = list.indexOf(c);
    if(!note.clash) while(i > lead && list[i - 1].done === true) i--;
    above[list[i].id] = `<li class="myd-gap${note.warn ? ' is-warn' : note.free >= 60 ? ' is-long' : ''}"><em>${note.text}${note.to ? ` · to ${escapeHtml(note.to)}` : note.free >= 60 ? ` · until ${mydClock(c.at)}` : ''}</em></li>`;
  });
  let marked = day !== today || running || !ahead.length;
  list.forEach((c, i) => {
    if(shut && i < lead) return;
    const over = mydOver(c, now), live = !over && now >= c.at;
    if(!marked && c.at > now){ marked = true; out.push(`<li class="myd-nowline"><time>${mydClock(now)}</time><i aria-hidden="true"></i><span>Now</span></li>`); }
    if(above[c.id]) out.push(above[c.id]);
    out.push(mydRow(c, now, { live, next: !live && !!next && next.id === c.id, past: over && (day < today || i < lead) }));
  });
  return out.join('');
}
// The week the shown day is in, Sunday to Saturday: a dot under a day with cases, green once they are all over.
function mydWeek(day, now){
  const s = mydState(), today = mydDayOf(now), first = mydAddDays(day, -new Date(day).getDay());
  return `<div class="myd-week" role="group" aria-label="The week">${[0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = mydAddDays(first, i), list = mydOn(s.cases, d), date = new Date(d);
    return `<button type="button" class="myd-day${list.length ? ' has-cases' : ''}${list.length && list.every(c => mydOver(c, now)) ? ' is-done' : ''}${d === today ? ' is-today' : ''}" aria-pressed="${d === day}" onclick="mydGoDay(${d})" aria-label="${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${list.length ? mydMany(list.length, 'case') : 'no cases'}"><small>${date.toLocaleDateString('en-US', { weekday: 'short' })}</small><b>${date.getDate()}</b><i></i></button>`;
  }).join('')}</div>`;
}
// The day's sums, under its title, in two parts: the hours, and when the day ends. Left out: a case that is
// over and did not happen. (One marked so and then made longer is running again, and counts.) "Done by" is
// the end of the last case still to finish: one checked off ahead of its time no longer holds the day open.
// When every case is checked off before the last one's time, only the hours are said: "ended 6:00 PM" at
// noon would not be true.
function mydSum(list, now){
  const held = list.filter(c => !mydOver(c, now) || mydDone(c, now));
  if(!held.length) return [];
  const left = held.filter(c => !mydOver(c, now)), last = Math.max(...(left.length ? left : held).map(mydEnd));
  return [`${mydLen(held.reduce((n, c) => n + c.mins, 0))} of interpreting`].concat(left.length ? `done by ${mydClock(last)}` : last > now ? [] : `ended ${mydClock(last)}`);
}
// Why there may be no alert. Silent when all is well, or when the person switched them off.
function mydNotice(){
  const s = mydState(), st = mydPush();
  const box = (title, text, run) => `<button type="button" class="myd-notice" onclick="${run}"><b>${title}</b><span>${text}</span></button>`;
  // First, since an alert that should be gone can still ring.
  if(st === 'on' && MYD.server !== false && mydAlerts().behind && !MYD.busy) return box('Alerts are behind', 'Your last change hasn’t reached the server. Tap to try again.', 'mydSyncAlerts(true)');
  if(!s.cases.some(c => c.at > Date.now()) || !s.alerts) return '';
  if(MYD.server === false || st === 'server') return box('Alerts aren’t set up yet', 'Your list works. The Hub’s owner has one setting left to add.', 'mydOpenAlerts()');
  if(st === 'install') return box('Put the Hub on your Home Screen', 'iPhone only allows alerts from there. Tap for the steps.', 'mydOpenAlerts()');
  if(st !== 'on') return box('Alerts are off', 'Tap to get one before each case.', 'mydOpenAlerts()');
  return '';
}
function mydBody(){
  const now = Date.now(), s = mydState(), day = mydShown(now), today = mydDayOf(now), list = mydOn(s.cases, day);
  const left = list.filter(c => !mydOver(c, now) && c.at > now).length, sum = mydSum(list, now);
  const title = `<span>${mydDayName(day)}${list.length ? ',' : ''}</span>${!list.length ? '' : ` <span>${left && left < list.length ? `${left} of ${list.length} left` : mydMany(list.length, 'case')}</span>`}`;
  const on = s.alerts && MYD.server !== false && mydPush() === 'on';
  mydBoundary(now);
  return `${mydNotice()}${mydSign(now, false)}
    <div class="myd-list"><div class="myd-head"><h2 tabindex="-1">${title}</h2>${day === today ? '' : `<button type="button" class="myd-today" onclick="mydGoDay(${today})"><span>Today</span></button>`}
      <button type="button" class="myd-turn" onclick="mydTurn(-1)" aria-label="Day before">${mydIcon('left')}</button><button type="button" class="myd-turn" onclick="mydTurn(1)" aria-label="Next day">${mydIcon('right')}</button></div>${sum.length ? `
      <p class="myd-sum">${sum.map((x, i) => `<span>${i ? '<i> · </i>' : ''}${x}</span>`).join('')}</p>` : ''}
      ${mydWeek(day, now)}
      ${list.length ? `<ul>${mydTimeline(list, now, day)}</ul>` : `<div class="myd-none"><img src="pins/events.webp" alt="" aria-hidden="true" draggable="false"><p><b>No cases on this day</b>Send a screenshot of your assignments, or tap + to add a case.</p></div>`}
      ${list.length ? `<button type="button" class="myd-cal" onclick="mydCalendar()">${mydIcon('cal')}<span>${mydFeedOn(mydState()) ? 'Your calendar' : 'Add to Calendar'}</span></button>` : ''}</div>
    <div class="myd-bar"><button type="button" class="myd-send" onclick="mydOpenShot()">${mydIcon('camera')}<span>Send screenshot to<br>set up schedule</span></button>
      <button type="button" class="myd-bell${on ? '' : ' is-off'}" onclick="mydOpenAlerts()" aria-label="${on ? `Alerts are on, ${s.lead} minutes before` : 'Alerts are off'}">${mydIcon(on ? 'bell' : 'belloff')}</button>
      <button type="button" class="myd-plus" onclick="mydOpenCase()" aria-label="Add case">${mydIcon('plus')}</button></div>
    <button type="button" class="ta-switchrow myd-start" role="switch" aria-checked="${s.start ? 'true' : 'false'}" onclick="mydSetStart(this.getAttribute('aria-checked') !== 'true')"><span><b>Open the Hub here</b><br><small>On days you have cases</small></span>
      <span class="ta-switch is-calm" aria-checked="${s.start ? 'true' : 'false'}" aria-hidden="true"></span></button>
    <p class="myd-note">Your own reminders, ${mydSynced() ? 'on every phone signed in as you' : 'on this phone only'}. Not the official HMH schedule.</p>`;
}
function renderMyDay(){
  if(MYD.server === undefined) mydServer();
  return `<div class="section-head"><h1>My Day</h1><span class="sub">${mydDate(Date.now())}</span><button type="button" class="myd-info" onclick="mydWatch()" aria-label="How My Day works: watch the video, 1 and a half minutes">${mydIcon('info')}</button></div><div class="myd" id="myd">${mydBody()}</div>`;
}
// The (i) beside the title: the video "My Day, explained" (media/my-day.mp4, made in promo/my-day/), which is the
// guide's answer 'myday-video'. It opens over My Day and starts with its sound, which the tap allows.
function mydWatch(){
  const t = GUIDE_TOPICS.find(x => x.id === 'myday-video');
  if(!t) return;
  guideOpenSheet(t);
  const vid = document.querySelector('#guideSheet .gd-video video');
  if(vid){ const p = vid.play(); if(p && p.catch) p.catch(() => {}); }
}
// Home: the next case, the end of a day, or (until it is used or closed) one line that says it exists.
function mydHomeHtml(){
  const s = mydState(), now = Date.now(), next = mydNext(s.cases, now);
  mydBoundary(now);
  if((next && next.at - now < 7 * 24 * MYD_HOUR) || mydOn(s.cases, mydDayOf(now)).some(c => mydDone(c, now))) return `<section class="home-sec myd myd-home" id="mydHome" aria-label="My Day">${mydSign(now, true)}</section>`;
  if(!s.used && s.hideCard) return '<section id="mydHome" hidden></section>';
  return `<section class="home-sec myd myd-home" id="mydHome" aria-label="My Day"><div class="myd-slim"><button type="button" class="myd-open" onclick="setCategory('myday')"><b>My Day</b><span>${s.used ? 'No cases yet today' : 'Today’s cases, with an alert before each one'}</span></button>${s.used ? '' : `<button type="button" class="myd-turn" onclick="mydHideCard()" aria-label="Hide this">${mydIcon('close')}</button>`}</div></section>`;
}
// "Open the Hub here": the Hub starts on My Day, but only on a day with cases,
// so a day off still opens on Home. Read once at launch (index.html's Init).
function mydStartsHere(){ const s = mydState(); return !!s.start && mydOn(s.cases, mydDayOf(Date.now())).length > 0; }
function mydSetStart(on){
  mydState().start = on; mydKeep() || showToast('This phone won’t save My Day. Its storage may be full.');
  mydRefresh();
  showToast(on ? 'The Hub will open on My Day on days you have cases.' : 'The Hub will open on Home.');
}
function mydHideCard(){ mydState().hideCard = true; mydKeep(); mydRefresh(); showToast('Hidden. My Day is under More.'); }

// Drawn again in place: the page keeps its scroll, and the keyboard stays on the control it was on. That
// control is found again by where it is (the sign, the head, the week, the cases), which button it is (its
// first class) and what it does (its onclick), not by counting buttons: the list's buttons come and go as
// cases fold, and "Today" stands before the arrows only on another day. When nothing like it is left (its
// case ended, the list moved on to another day), the keyboard never goes to the button that now stands
// where it stood, which may check another case: a control that was on the sign hands over to the sign's own
// button, anything else to `rest` (on My Day the list's title, which says what is shown now).
function mydRedraw(el, draw, rest){
  const where = b => { const a = b.closest('.myd-sign, .myd-head, .myd-week, .myd-list ul'); return a ? a.className.split(' ')[0] || 'cases' : ''; };
  const kind = b => b.className.split(' ')[0];
  const was = document.activeElement, held = !!was && was.tagName === 'BUTTON' && el.contains(was);
  const place = held ? where(was) : '', which = held ? kind(was) : '', does = held ? was.getAttribute('onclick') : null;
  const drawn = draw();
  if(!held || !drawn) return;
  const all = [...drawn.querySelectorAll('button')], same = x => !!does && x.getAttribute('onclick') === does;
  const b = all.find(x => same(x) && where(x) === place && kind(x) === which)                       // the control itself
    || (place === 'myd-sign' && all.find(x => where(x) === place && kind(x) === which))             // the sign moved on to the next case: its same button
    || (place === 'cases' && drawn.querySelector('.myd-foldbtn'))                                     // its case went into the fold
    || all.find(same)                                                                               // "Today" is gone on today: that day in the week does the same
    || (place === 'myd-sign' && drawn.querySelector('.myd-sign button.myd-open'))                     // +15 after its case: the sign's own button
    || drawn.querySelector(rest);                                                                     // nothing like it is left
  if(b) b.focus({ preventScroll: true });
}
function mydRefresh(){
  const el = document.getElementById('myd'), home = document.getElementById('mydHome');
  if(el) mydRedraw(el, () => { el.innerHTML = mydBody(); return el; }, '.myd-head h2');
  if(home) mydRedraw(home, () => { home.outerHTML = mydHomeHtml(); return document.getElementById('mydHome'); }, 'button.myd-open');
}
// The next moment the drawing changes by itself: the minute, or a case starting or ending.
function mydBoundary(now){
  MYD.next = Math.min(now + MYD_MIN - now % MYD_MIN, ...mydState().cases.flatMap(c => [c.at, mydEnd(c)]).filter(t => t > now));
}
// The countdown moves each second, and only while it is on screen.
function mydTick(){
  if(document.hidden || typeof activeCategory === 'undefined' || (activeCategory !== 'myday' && activeCategory !== 'home')) return;
  const now = Date.now();
  if(now >= MYD.next) return mydRefresh();
  // Every sign on screen: Home's and My Day's can both be in the page.
  document.querySelectorAll('.myd-until').forEach(el => { el.textContent = mydCount(el.dataset.until - now); el.classList.toggle('is-long', el.textContent.length > 5); });
  document.querySelectorAll('.myd-prog').forEach(el => { const a = +el.dataset.from, b = +el.dataset.until; el.firstElementChild.style.width = Math.min(100, Math.max(0, (now - a) / (b - a) * 100)).toFixed(2) + '%'; });
}
setInterval(mydTick, 1000);

function mydTurn(n){ MYD.view = mydAddDays(mydShown(Date.now()), n); mydRefresh(); }
function mydGoDay(day){ MYD.view = day; mydRefresh(); }
function mydFold(day){ MYD.unfold = MYD.unfold === day ? null : day; mydRefresh(); }
function mydChange(id, fn){ const s = mydState(); s.cases = s.cases.map(c => c.id === id ? Object.assign({}, c, fn(c)) : c); mydSave(); }
function mydToggle(id){ mydChange(id, c => ({ done: mydToggled(c, Date.now()) })); }
// A case marked "Not done" and then given a later end is going to happen after all: the clock decides again,
// and the calendar gets it back (mydFeedCases leaves out what is marked Not done). Still over, the mark stays.
const mydMark = (c, now) => c.done === false && mydEnd(c) > now ? null : c.done;
function mydExtend(id){ mydChange(id, c => { const longer = Object.assign({}, c, { mins: Math.min(720, c.mins + 15) }); return { mins: longer.mins, done: mydMark(longer, Date.now()) }; }); }

/* ---------- The sheet (one, for a case, a screenshot and the alerts) ---------- */
function mydSheet(kind, title, html){
  const ov = document.getElementById('mydOverlay');
  ov.dataset.kind = kind;
  document.getElementById('mydSheetTitle').textContent = title;
  document.getElementById('mydSheetBody').innerHTML = html;
  if(!ov.classList.contains('show')){ ov.classList.add('show'); ov.querySelector('.modal').scrollTop = 0; document.getElementById('mydSheetTitle').focus({ preventScroll: true }); }
}
const mydSheetIs = kind => { const ov = document.getElementById('mydOverlay'); return ov.classList.contains('show') && ov.dataset.kind === kind; };
function mydClose(){
  document.getElementById('mydOverlay').classList.remove('show');
  document.getElementById('mydSheetBody').innerHTML = '';   // nothing of a screenshot stays in the page
  MYD.run++;
  if(MYD.stop){ MYD.stop.abort(); MYD.stop = null; }
}
const mydStopText = text => { const p = document.getElementById('mydStop'); if(p){ p.textContent = text; if(text) p.scrollIntoView({ block: 'nearest' }); } };
const mydChips = (items, on, run) => items.map(i => `<button type="button" class="myd-chip" aria-pressed="${i.value === on}" data-value="${escapeAttr(String(i.value))}" onclick="${run}">${escapeHtml(i.label)}</button>`).join('');

/* ---- A case, by hand ---- */
function mydOpenCase(id){
  const s = mydState(), c = s.cases.find(x => x.id === id) || null, now = Date.now(), day = mydShown(now);
  const nine = new Date(day).setHours(9, 0, 0, 0);
  const free = Math.ceil(Math.max(nine, day === mydDayOf(now) ? now : 0, ...mydOn(s.cases, day).map(mydEnd)) / (15 * MYD_MIN)) * 15 * MYD_MIN;
  const at = c ? c.at : mydDayOf(free) === day ? free : nine;
  MYD.edit = c ? c.id : null; MYD.mins = c ? c.mins : 60;
  mydSheet('case', c ? 'Edit case' : 'New case', `
    <div class="myd-two"><div class="field"><label for="fMydDay">Day</label><input id="fMydDay" type="date" required value="${mydDateValue(at)}"></div>
      <div class="field"><label for="fMydTime">Starts</label><input id="fMydTime" type="time" required value="${mydTimeValue(at)}"></div></div>
    <div class="field"><label id="mydLenLabel">Length</label><div class="myd-chips" id="mydLengths" role="group" aria-labelledby="mydLenLabel"></div></div>
    <div class="field"><label for="fMydUnit">Unit</label><input id="fMydUnit" type="text" maxlength="40" autocomplete="off" autocapitalize="words" placeholder="Phys Rehab" value="${escapeAttr(c ? c.unit : '')}"><div class="myd-chips is-row" id="mydUnits"></div></div>
    <div class="field"><label for="fMydPlace">Where</label><input id="fMydPlace" type="text" maxlength="60" autocomplete="off" autocapitalize="words" placeholder="Building, floor or suite" value="${escapeAttr(c ? c.place : '')}"><div class="myd-chips is-row" id="mydPlaces"></div></div>
    <div class="field"><label for="fMydProvider">Provider</label><input id="fMydProvider" type="text" maxlength="40" autocomplete="off" autocapitalize="words" placeholder="Doctor or APN" value="${escapeAttr(c ? c.provider || '' : '')}"></div>
    <div class="field"><label for="fMydNote">Notes</label><textarea id="fMydNote" class="myd-note-box" rows="3" maxlength="${MYD_NOTE}" autocapitalize="sentences" placeholder="Anything you want to remember">${escapeHtml(c ? c.note || '' : '')}</textarea><p class="myd-soft myd-note-hint">Shows in your calendar too. Leave patient details out.</p></div>
    <p class="myd-stop" id="mydStop" role="alert"></p>
    <div class="modal-actions">${c ? '<button type="button" class="btn btn-ghost myd-delete" onclick="mydRemove()">Delete</button>' : '<button type="button" class="btn btn-ghost" onclick="mydClose()">Cancel</button>'}
      <button type="button" class="btn btn-primary" id="mydSaveCase" onclick="mydSaveCase()">Save case</button></div>`);
  mydDrawLengths();
  const recent = f => [...new Set(s.cases.slice().reverse().map(x => x[f]).filter(Boolean))];
  const common = ['Oncology', 'Palliative', 'Pediatrics', 'GI', 'Emergency', 'ICU', 'Cardiology', 'Surgery', 'Maternity', 'Phys Rehab', 'Clinic'];
  const put = (box, items, field) => { document.getElementById(box).innerHTML = mydChips(items.map(v => ({ value: v, label: v })), document.getElementById(field).value, `mydPick(this,'${field}')`); };
  put('mydUnits', [...new Set([...recent('unit'), ...common])].slice(0, 14), 'fMydUnit');
  put('mydPlaces', recent('place').slice(0, 8), 'fMydPlace');
}
function mydDrawLengths(){
  document.getElementById('mydLengths').innerHTML = mydChips([...new Set([...MYD_LENGTHS, MYD.mins])].sort((a, b) => a - b).map(m => ({ value: m, label: mydLen(m) })), MYD.mins, 'MYD.mins=+this.dataset.value;mydDrawLengths()');
}
function mydPick(b, field){
  document.getElementById(field).value = b.dataset.value;
  for(const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b);
}
async function mydSaveCase(){
  const day = document.getElementById('fMydDay').value, time = document.getElementById('fMydTime').value, unit = document.getElementById('fMydUnit'), place = document.getElementById('fMydPlace');
  mydStopText('');
  if(!day || !time) return mydStopText('Pick a day and a start time.');
  // A saved case's place, unchanged, was accepted before (a room read from the email, 2026-12-18): not asked again.
  const was = (mydState().cases.find(c => c.id === MYD.edit) || {}).place || '';
  for(const [input, kind] of [[unit, 'unit'], [place, 'place']]){ const stop = await mydCheck(input, kind, kind === 'place' ? was : ''); if(stop) return mydStopText(stop); }
  const provider = document.getElementById('fMydProvider'), noProvider = mydProviderCheck(provider);
  if(noProvider){ provider.focus(); return mydStopText(noProvider); }
  if(!mydSheetIs('case')) return;
  const s = mydState(), old = s.cases.find(c => c.id === MYD.edit), at = mydFrom(day, time), note = mydNoteText(document.getElementById('fMydNote').value);
  const item = Object.assign({}, old, { id: old ? old.id : mydId(), at, mins: MYD.mins, unit: unit.value, place: place.value, provider: provider.value, note, done: old && old.at === at ? old.done : null });
  item.done = mydMark(item, Date.now());
  s.cases = [...s.cases.filter(c => c.id !== item.id), item];
  MYD.view = mydDayOf(at);
  mydClose(); mydSave();
}
function mydRemove(){
  if(!confirm('Delete this case?')) return;
  const s = mydState(); s.cases = s.cases.filter(c => c.id !== MYD.edit);
  mydClose(); mydSave();
}

/* ---- Patient details stay out ----
   Gives '' when the field may be saved (its text is tidied in place), or what to tell the person. */
let mydGuard = null;
/* The provider is a name, so it can't be checked against known words the way a unit or a place is (Jose chose to
   have it, 2026-12-15). Only what could never be a provider's name is refused: a number of any kind. */
function mydProviderCheck(input){
  const text = input.value.trim().replace(/\s+/g, ' ');
  input.value = text;
  return /\d/.test(text) ? 'A provider’s name has no numbers in it. Leave record numbers and rooms out.' : '';
}
// A place read from the email's Location column is asked about like a typed one: three reviews found layouts that
// put a patient's name in that column, so a word the Hub doesn't know yet is the person's call, once (then learned).
// kept: the place as it was read from the email's Room # column or saved before. Unchanged, its room number is kept
// without the question (Jose, 2026-12-18: "Always keep it"); edited, it is asked about like a typed one.
async function mydCheck(input, kind, kept = ''){
  try{ mydGuard = mydGuard || await import('../myday/guard.js'); }
  catch(e){ return 'The check for patient details didn’t load, so nothing was saved. Try again with a connection.'; }
  const g = mydGuard, text = input.value.trim().replace(/\s+/g, ' ');
  if(g.hasId(text)){ input.value = ''; return 'Record numbers, birth dates and phone numbers can’t be saved here.'; }
  // A number that could be a room is asked about, not refused (Jose, 2026-12-17: "many places have numbers on it.
  // Interpreters know the rules"). Closed any other way than "It's part of the place", the number goes.
  if(g.hasRoom(text, mydLearned('place')) && !(kept && text === kept.trim().replace(/\s+/g, ' '))){
    if(await mydAsk(text, 'room') !== 'place'){ input.value = g.takeOutRoom(text); return 'The room number was taken out. Check the rest, then save.'; }
    const name = g.numberedPlace(text), s = mydState();
    if(name && !mydLearned('place').includes(name)){ s.learned.push({ kind: 'place', name, at: Date.now() }); mydKeep(); }
  }
  const odd = g.unknownWords(text, mydLearned());
  if(!odd.length){ input.value = text; return ''; }
  const shown = text.split(' ').filter(w => g.unknownWords(w, mydLearned()).some(u => odd.includes(u)));
  if(await mydAsk((shown.length ? shown : odd).join(' ')) === 'place'){
    const name = g.nameOfPlace(text), s = mydState();
    if(name && !mydLearned(kind).includes(name)){ s.learned.push({ kind, name, at: Date.now() }); mydKeep(); }
    input.value = text;
    return '';
  }
  input.value = g.takeOut(text, odd);
  return 'The name was taken out. Check the rest, then save.';
}
// Closed in any other way than the two buttons (Back, a tap outside), it counts as a name, or a room.
const MYD_ASK = {
  name: { title: w => `Is “${w}” a patient’s name?`, text: 'Patient names can’t be saved in the Hub.', out: 'It’s a name, take it out', keep: 'It’s a unit or building' },
  room: { title: w => `Is there a room number in “${w}”?`, text: 'Patient room and bed numbers can’t be saved in the Hub. A floor, a suite or a building’s number is fine.', out: 'It’s a room, take it out', keep: 'It’s part of the place' },
};
function mydAsk(words, kind = 'name'){
  const ov = document.getElementById('mydAskOverlay'), say = MYD_ASK[kind];
  document.getElementById('mydAskTitle').textContent = say.title(words);
  document.getElementById('mydAskText').textContent = say.text;
  document.getElementById('mydAskName').textContent = say.out;
  document.getElementById('mydAskKeep').textContent = say.keep;
  ov.classList.add('show');
  document.getElementById('mydAskName').focus({ preventScroll: true });
  return new Promise(done => {
    let answer = 'name';
    MYD.answer = a => { answer = a; ov.classList.remove('show'); };
    const watch = new MutationObserver(() => { if(!ov.classList.contains('show')){ watch.disconnect(); done(answer); } });
    watch.observe(ov, { attributes: true, attributeFilter: ['class'] });
  });
}

/* ---- A day from a screenshot ---- */
function mydOpenShot(message){
  MYD.run++;
  mydSheet('shot', 'Set up schedule', `${message ? `<p class="myd-stop" role="alert">${escapeHtml(message)}</p>` : ''}
    <p class="myd-soft">Your phone reads the picture by itself. It is never sent anywhere, and record numbers and every name but the provider’s are left out.</p>
    <button type="button" class="btn btn-primary myd-wide" onclick="document.getElementById('fMydShot').click()">Choose the screenshot</button>
    <button type="button" class="btn btn-ghost myd-wide" onclick="mydPaste()">Paste a copied one</button>
    <p class="myd-soft">To keep the picture out of your Photos: after the screenshot, tap it, then Done, then Copy and Delete. Then paste it here.</p>`);
}
async function mydPaste(){
  try{
    for(const item of await navigator.clipboard.read()){ const type = item.types.find(t => t.startsWith('image/')); if(type) return mydReadShot(await item.getType(type)); }
    mydOpenShot('There is no picture to paste. Copy your screenshot first.');
  }catch(e){ mydOpenShot('Nothing was pasted. Copy your screenshot, then tap Paste again.'); }
}
function mydShotPicked(e){ const file = e.target.files[0]; e.target.value = ''; if(file) mydReadShot(file); }
async function mydReadShot(file){
  if(MYD.stop) MYD.stop.abort();
  const stop = MYD.stop = new AbortController();
  const run = ++MYD.run, mine = () => run === MYD.run && mydSheetIs('shot');
  mydSheet('shot', 'Set up schedule', '<p class="myd-soft" role="status">Reading your schedule on this phone. The first time takes a little longer.</p><progress class="myd-progress" max="1" aria-label="Reading"></progress>');
  let scan, read;
  try{ [scan, read] = await Promise.all([import('../myday/scan.js'), import('../myday/read.js')]); }
  catch(e){ if(mine()) mydOpenShot('The reader didn’t load. Try again with a connection, or add the cases with +.'); return; }
  try{
    const words = await scan.wordsIn(file, p => { const bar = document.querySelector('.myd-progress'); if(bar && mine()) bar.value = p; }, stop.signal);
    if(!mine()) return;
    const now = Date.now(), found = read.readSchedule(words, { today: mydDayOf(now), fallback: mydShown(now), buildings: mydLearned('place'), units: mydLearned('unit'), height: words.height });
    if(!found.cases.length) return mydOpenShot('No times found in that picture. Make sure the whole schedule shows, then try again.');
    mydDrawHits(found);
  }catch(e){ console.warn('my day: the picture was not read:', e && e.message); if(mine()) mydOpenShot('That picture couldn’t be read. Check your connection and try again, or add the cases with +.'); }
}
function mydDrawHits(found){
  const lengths = h => [...new Set([...MYD_LENGTHS, h.mins])].sort((a, b) => a - b).map(m => `<option value="${m}"${m === h.mins ? ' selected' : ''}>${mydLen(m)}${m === h.mins && !h.sure ? '?' : ''}</option>`).join('');
  mydSheet('shot', `${mydMany(found.cases.length, 'case')} found`, `
    <p class="myd-safe">${mydIcon('check')}<span>Read on your phone.${found.dropped ? ' Record numbers, patient names and other words were left out.' : ''}${mydTakenNote(found.cases)} Check each case before you save.</span></p>
    ${found.cases.some(h => !h.sure) ? '<p class="myd-soft">A length with a ? was not in the picture, so it is set to 1 hour.</p>' : ''}
    <div class="field"><label for="fMydShotDay">Day</label><input id="fMydShotDay" type="date" required value="${mydDateValue(found.day)}"></div>
    ${found.cases.map((h, i) => `<fieldset class="myd-hit"><legend>Case ${i + 1}</legend>
      <div class="myd-line"><input type="checkbox" checked aria-label="Add this case" onchange="mydCountHits()"><input type="time" required value="${mydTimeValue(h.at)}" aria-label="Starts"><select aria-label="Length">${lengths(h)}</select></div>
      <div class="myd-line"><input type="text" name="unit" maxlength="40" value="${escapeAttr(h.unit)}" placeholder="Unit?" aria-label="Unit" autocomplete="off" autocapitalize="words"><input type="text" name="provider" maxlength="40" value="${escapeAttr(h.provider || '')}" placeholder="Provider?" aria-label="Provider" autocomplete="off" autocapitalize="words"></div>
      <div class="myd-line"><input type="text" name="place" maxlength="60" value="${escapeAttr(h.place)}" data-read="${escapeAttr(h.place)}" placeholder="Where?" aria-label="Where" autocomplete="off" autocapitalize="words"></div>
      ${h.number ? '<p class="myd-soft">A number was left out, since it could be a patient’s room. If it’s part of the place, add it back.</p>' : ''}${h.record ? '<p class="myd-soft">A record number was left out of the place.</p>' : ''}</fieldset>`).join('')}
    <p class="myd-stop" id="mydStop" role="alert"></p>
    <div class="modal-actions"><button type="button" class="btn btn-ghost" onclick="mydClose()">Cancel</button><button type="button" class="btn btn-primary" id="mydSaveShot" onclick="mydSaveShot()"></button></div>`);
  document.getElementById('mydOverlay').querySelector('.modal').scrollTop = 0;
  mydCountHits();
}
// What is kept as written (the provider, the place, and since 2026-12-18 the unit split from it), with the reminder.
function mydTakenNote(hits){
  const kept = [hits.some(h => h.provider) && 'provider', hits.some(h => h.unitRead) && 'unit', hits.some(h => h.placeRead) && 'place'].filter(Boolean);
  if(!kept.length) return '';
  const list = kept.length > 1 ? kept.slice(0, -1).join(', the ') + ' and the ' + kept[kept.length - 1] : kept[0];
  return kept.length > 1 ? ` The ${list} are taken from the email as written: make sure none is a patient’s name.` : ` The ${list} is taken from the email as written: make sure it isn’t a patient’s name.`;
}
const mydPicked = () => [...document.querySelectorAll('.myd-hit')].filter(h => h.querySelector('[type=checkbox]').checked);
function mydCountHits(){ const b = document.getElementById('mydSaveShot'), n = mydPicked().length; b.textContent = n ? `Save ${mydMany(n, 'case')}` : 'Save'; b.disabled = !n; }
async function mydSaveShot(){
  const rows = mydPicked(), date = document.getElementById('fMydShotDay').value;
  mydStopText('');
  if(!date || rows.some(r => !r.querySelector('[type=time]').value)) return mydStopText('Each case needs a day and a start time.');
  for(const r of rows) for(const kind of ['unit', 'place']){
    const input = r.querySelector(`[name=${kind}]`), stop = await mydCheck(input, kind, kind === 'place' ? input.dataset.read : '');
    if(stop){ mydStopText(stop); input.focus(); return; }
  }
  for(const r of rows){ const input = r.querySelector('[name=provider]'), stop = mydProviderCheck(input); if(stop){ mydStopText(stop); input.focus(); return; } }
  if(!mydSheetIs('shot')) return;
  const day = mydFrom(date), s = mydState();
  const fresh = rows.map(r => ({ at: mydFrom(date, r.querySelector('[type=time]').value), mins: +r.querySelector('select').value, unit: r.querySelector('[name=unit]').value, provider: r.querySelector('[name=provider]').value, place: r.querySelector('[name=place]').value }));
  s.cases = mydMerge(s.cases, fresh, day, Date.now());
  MYD.view = day;
  mydClose(); mydSave();
  showToast(`${mydMany(fresh.length, 'case')} saved.`);
}

/* ---------- Alerts ----------
   The phone asks the server to bring back a sealed message before each case
   (api/my-day.js). What was asked for is kept in ih_myDayAlerts:
     set:    { caseId: { sig, phone, at, label, sent, says } }  at: when the case starts; says: the facts in it
     cancel: [{ label, at, after, says }]                 not cancelled yet; after: once this one's replacement is set
     behind: the last change hasn't reached the server
   The label is a long random name the phone makes and stores BEFORE it asks,
   so an alert whose answer never came back can still be cancelled. Only who
   knows a label can cancel it. */
function mydAlerts(){ return mydRead(MYD_ALERTS_KEY, { set: {}, cancel: [], behind: false }); }
async function mydServer(){
  if(MYD.asking) return MYD.asking;
  return MYD.asking = (async () => {
    try{
      const r = await fetch('./api/my-day', { cache: 'no-store' }), j = r.ok ? await r.json() : null;
      if(j && typeof j.ready === 'boolean'){ const was = MYD.server; MYD.server = j.ready; MYD.step = j.step || ''; if(was !== j.ready) mydRefresh(); }
    }catch(e){ /* offline: asked again next time */ }
    MYD.asking = null;
    return MYD.server;
  })();
}
// keep: the Hub is being left, so the request must outlive the page (keepalive carries at most 64 KB).
async function mydPost(body, keep){
  await hubAuthReady;
  const text = JSON.stringify(body);
  const r = await fetch('./api/my-day', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, await hubAuthHeaders()), body: text, keepalive: !!keep && text.length < 60000 });
  const j = await r.json().catch(() => ({}));
  if(!r.ok) throw Object.assign(new Error(j.error || r.status), { code: j.error, left: j.left });
  return j;
}
/* The message, sealed to this phone's own push key (RFC 8291 over RFC 8188,
   one record), so the servers that carry it can't read the unit or the place.
   The same as encryptPayload in api/_webpush.js, padded to one size so that
   its length says nothing either. */
async function mydSeal(sub, message){
  const te = new TextEncoder(), S = crypto.subtle, join = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for(const x of a){ out.set(x, i); i += x.length; } return out; };
  const phone = pushKeyBytes(sub.keys.p256dh), auth = pushKeyBytes(sub.keys.auth), salt = crypto.getRandomValues(new Uint8Array(16));
  const pair = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const mine = new Uint8Array(await S.exportKey('raw', pair.publicKey));
  const shared = await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', phone, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, pair.privateKey, 256);
  const hkdf = async (key, salty, info, bits) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: salty, info }, await S.importKey('raw', key, 'HKDF', false, ['deriveBits']), bits));
  const ikm = await hkdf(shared, auth, join(te.encode('WebPush: info\0'), phone, mine), 256);
  const key = await hkdf(ikm, salt, te.encode('Content-Encoding: aes128gcm\0'), 128), nonce = await hkdf(ikm, salt, te.encode('Content-Encoding: nonce\0'), 96);
  const plain = te.encode(JSON.stringify(message)), padded = new Uint8Array(Math.max(400, plain.length + 1));
  padded.set(plain); padded[plain.length] = 2;
  const sealed = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv: nonce }, await S.importKey('raw', key, 'AES-GCM', false, ['encrypt']), padded));
  const out = join(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, sealed);
  return btoa(String.fromCharCode(...out)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// When to alert: the chosen minutes before, or for a case added later than that, the next shorter one that still fits.
function mydAlertAt(c, lead, now){
  const m = [lead, ...MYD_LEADS.slice().reverse().filter(x => x < lead)].find(x => c.at - x * MYD_MIN > now + 30000);
  return m ? { at: c.at - m * MYD_MIN, lead: m } : null;
}
// How many times an alert buzzes, 1 to 4, for this phone's own cases only (sw.js, 'push'). 1 says nothing.
const mydBuzzes = () => [2, 3, 4].includes(mydState().buzz) ? mydState().buzz : 1;
const mydBuzz = () => mydBuzzes() > 1 ? { buzz: mydBuzzes() } : {};
function mydMessage(c, lead){
  return { title: `${mydClock(c.at)} ${c.unit || 'Case'}`, body: `${c.place ? c.place + ', ' : ''}${mydLen(c.mins)}. Starts in ${lead} min`, section: 'myday', tag: 'case-' + c.id, ...mydBuzz() };
}
// "Your day on the Lock Screen": one notification at the chosen time on each day with cases, then the same
// notification brought up to date, quietly, each time a case ends. Show: the whole day, or the next case only.
// Sealed like the alerts; the server may hold one for an hour at most (api/my-day.js), so the morning one counts
// as late after 55 min, an update after 15 (a later update would have replaced it by then).
const MYD_MORNING_LATE = 55 * MYD_MIN, MYD_UPDATE_LATE = 15 * MYD_MIN;
// Updates are set for today and tomorrow only: a day of 7 cases is 7 of them, and the server takes 120 a day
// from one phone. Later days get theirs when the Hub is opened closer to the day; their morning one is set already.
const MYD_UPDATE_DAYS = 2;
function mydMorningAt(day, s){ const d = new Date(day); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, mydMorningMin(s)).getTime(); }
const mydMorningList = (cases, day) => mydOn(cases.filter(c => c.done !== true), day);
const mydLockShow = s => s.lockShow === 'next' ? 'next' : 'day';
// When: each morning at the chosen time, or only when the person taps "Show it now". Tapped, that day's
// updates follow (lockDay); another day stays quiet until it is tapped too.
const mydLockAuto = s => s.morningAuto !== false;
const mydLockToday = (s, day) => mydLockAuto(s) || s.lockDay === mydDateValue(day);
// When the notification is brought up to date: as each case ends, after the morning time. Every case of the
// day counts, a case checked off early by hand too, or the notification would keep showing it as next.
const mydUpdateTimes = (cases, day, s) => [...new Set(cases.map(mydEnd))].filter(t => t > mydMorningAt(day, s)).sort((a, b) => a - b);
// The words at a moment, from the day's cases. A case checked off by hand is not listed but counts as done;
// one marked "Not done" is not counted. The whole day in the morning lists every case, started or not (it is
// the day's list); the next case, and every update, count only the cases not started yet.
function mydLockMessage(cases, day, at, show, update){
  const list = cases.filter(c => c.done !== true), date = mydDateValue(day), left = update || show === 'next' ? list.filter(c => c.at >= at) : list;
  const base = { section: 'myday', tag: 'day-' + date, day: date, ...(update ? { quiet: true } : {}) };
  if(!left.length) return { ...base, title: 'Your day is done', body: `${mydMany(cases.filter(c => c.done !== false).length, 'case')} today. Nothing left.` };
  if(show === 'next'){
    const c = left[0], more = left.length - 1;
    return { ...base, title: `Next: ${mydClock(c.at)} ${c.unit || 'Case'}`, body: `${c.place ? c.place + ', ' : ''}${mydLen(c.mins)}. ${more ? `Then ${more} more today.` : 'Last case today.'}` };
  }
  // A place is written only when it changes (Jose's Lock Screen, 2026-12-16: eight cases at one long clinic
  // name showed two before iPhone cut it off), so more of the day fits at a glance.
  let was = '';
  const lines = left.map(c => { const p = c.place && c.place !== was ? ', ' + c.place : ''; was = c.place || was; return `${mydClock(c.at)} ${c.unit || 'Case'}${p}`; });
  return { ...base, title: `Today: ${mydMany(left.length, 'case')}${update ? ' left' : ''}`, body: lines.join('\n') };
}
// When the next Lock Screen list comes: the first day with cases whose time is still over 30 seconds away,
// the same rule mydSyncOnce sets it by. Words for the sheet and the toast.
function mydMorningNext(s, now){
  if(!mydLockAuto(s)) return 'It comes when you tap Show it now, then updates quietly after each case that day.';
  const days = [...new Set(s.cases.filter(c => c.done !== true).map(c => mydDayOf(c.at)))].sort((a, b) => a - b);
  const day = days.find(d => mydMorningAt(d, s) > now + 30000), today = mydDayOf(now), clock = mydClock(mydMorningAt(today, s));
  if(day === undefined) return `It comes at ${clock} on days you have cases.`;
  const when = day === today ? 'today' : day === mydAddDays(today, 1) ? 'tomorrow' : new Date(day).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const passed = day !== today && days.includes(today) ? ` (today’s ${clock} has passed)` : '';
  return `Next one: ${when} at ${clock}${passed}.`;
}
function mydMorningMessage(list, day, s = mydState()){ return mydLockMessage(list, day, mydMorningAt(day, s), mydLockShow(s), false); }
const mydUpdateMessage = (list, day, at, s = mydState()) => mydLockMessage(list, day, at, mydLockShow(s), true);
// Brings the server in line with the list. One at a time; a change during one runs it again.
async function mydSyncAlerts(asked){
  if(MYD.busy){ MYD.again = true; return; }
  const s = mydState(), kept = mydAlerts();
  if(!s.cases.length && !Object.keys(kept.set).length && !kept.cancel.length) return;
  MYD.busy = true;
  // One tab at a time, where the browser can say so.
  const alone = fn => navigator.locks ? navigator.locks.request('ih-my-day', fn) : fn();
  try{
    do{ MYD.again = false; await alone(mydSyncOnce); } while(MYD.again);
    if(asked && !mydAlerts().behind) showToast('Alerts are up to date.');
  }catch(e){
    if(e && e.code === 'not_set_up') MYD.server = false;
    else{ const a = mydAlerts(); a.behind = true; mydWrite(MYD_ALERTS_KEY, a); if(asked) showToast(navigator.onLine === false ? 'You’re offline. Alerts catch up once you’re connected.'
      : e && e.code === 'daily_limit' ? (e.today ? 'This phone has changed too many alerts today, so a case today has no alert from the Hub. The rest catch up tomorrow when you open it.' : 'This phone has changed too many alerts today. The rest catch up tomorrow when you open the Hub.') : 'The alerts didn’t go through. Try again in a minute.'); }
  }finally{ MYD.busy = false; mydRefresh(); if(mydSheetIs('alerts') && !(document.activeElement && document.activeElement.id === 'fMydMorning')) mydOpenAlerts(); }
}
async function mydSub(){
  if(Notification.permission !== 'granted') return null;
  let sub = PUSH.sub;
  if(!sub){ const reg = await pushRegistration(); try{ sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null; }catch(e){} }
  return sub ? (sub.toJSON ? sub.toJSON() : sub) : null;
}
async function mydSyncOnce(){
  const sub = pushSupported() ? await mydSub() : null;
  const s = mydState(), now = Date.now(), a = mydAlerts(), phone = sub ? await pushDocId(sub.endpoint) : '';
  const want = new Map(), lock = new Map();      // lock: what the Lock Screen notification says, by id
  const says = new Map(), facts = c => [c.at, c.mins, c.unit, c.place];
  if(s.alerts) for(const c of s.cases) if(c.done !== true && c.at > now && c.at < now + MYD_AHEAD) says.set(c.id, JSON.stringify(facts(c))), want.set(c.id, JSON.stringify([c.at, c.mins, c.unit, c.place, s.lead].concat(mydBuzzes() > 1 ? mydBuzzes() : [])));
  // The Lock Screen list: its fingerprint is its own words, so any change to them seals it again.
  if(s.morning) for(const day of new Set(s.cases.map(c => mydDayOf(c.at)))){
    const at = mydMorningAt(day, s), all = mydOn(s.cases, day);
    // due: when it was meant to come, so the phone keeps the latest if two arrive out of order (sw.js).
    const put = (id, from, until, msg) => { msg = { ...msg, due: from }; want.set(id, JSON.stringify([from, msg])); says.set(id, JSON.stringify(all.map(c => [...facts(c), c.done]))); lock.set(id, { at: from, until, msg }); };
    if(mydLockAuto(s) && mydMorningList(s.cases, day).length && at > now + 30000 && at < now + MYD_AHEAD) put('day-' + day, at, at + MYD_MORNING_LATE, mydMorningMessage(all, day, s));
    if(mydLockToday(s, day) && day < mydAddDays(mydDayOf(now), MYD_UPDATE_DAYS)) for(const t of mydUpdateTimes(all, day, s))
      if(t > now + 30000) put(`upd-${day}-${t}`, t, t + MYD_UPDATE_LATE, mydUpdateMessage(all, day, t, s));
  }
  // With no subscription nothing can be set, and it may only be unread yet:
  // note that there is a difference, and never cancel on a guess.
  if(!sub && (s.alerts || s.morning)){
    const differs = [...want].some(([id, sig]) => !a.set[id] || a.set[id].sig !== sig) || Object.entries(a.set).some(([id, x]) => x.at > now && x.label && !want.has(id) && !(x.send && x.send <= now + 30000));
    if(differs && !a.behind){ a.behind = true; mydWrite(MYD_ALERTS_KEY, a); }
    return;
  }
  for(const [id, x] of Object.entries(a.set)){
    // A Lock Screen list due within 30 seconds, or already sent, is left alone until it is late: a cancel now could stop it.
    if(x.send && x.send <= now + 30000 && x.at > now && x.sent) continue;
    // Kept: the same case, on this phone's address, and the server said yes (or it starts too soon for one).
    // (An older Hub kept no facts with its alerts. This one still says what it should, so today's are its facts.)
    if(want.get(id) === x.sig && x.phone === phone && (x.sent || !x.label)){ x.says = says.get(id); continue; }
    if(x.label && x.at > now) a.cancel.push(Object.assign({ label: x.label, at: x.at }, x.sent && x.phone === phone && x.says ? { after: id, says: x.says } : {}));
    delete a.set[id];
  }
  a.cancel = a.cancel.filter(x => x.at > now);
  // Only a setting changed (minutes before, buzzes, Show, the morning time) and what the old one says is still
  // true: it stays until its replacement is set, so a refusal can't leave the day with neither.
  const waits = x => !!x.after && want.has(x.after) && says.get(x.after) === x.says && !(a.set[x.after] && a.set[x.after].sent);
  const items = [], cases = new Set();           // cases: the labels of the alerts before a case, not the Lock Screen's
  for(const [id, sig] of want){
    if(a.set[id]) continue;
    if(lock.has(id)){
      const x = lock.get(id), label = mydId() + mydId();
      a.set[id] = { sig, phone, at: x.until, send: x.at, label, says: says.get(id) };
      items.push({ label, at: x.at, until: x.until, sealed: await mydSeal(sub, x.msg) });
      continue;
    }
    const c = s.cases.find(x => x.id === id), when = mydAlertAt(c, s.lead, now);
    a.set[id] = { sig, phone, at: c.at, says: says.get(id) };
    if(!when) continue;                          // starts too soon for an alert
    const label = mydId() + mydId();             // all the server ever gets to know a case by
    a.set[id].label = label; cases.add(label);
    items.push({ label, at: when.at, until: c.at, sealed: await mydSeal(sub, mydMessage(c, when.lead)) });
  }
  a.behind = !!(a.cancel.length || items.length);
  mydWrite(MYD_ALERTS_KEY, a);                   // before the calls: the next launch knows what was asked
  if(!a.behind) return;
  if(MYD.server !== true) await mydServer();
  if(MYD.server === false) throw Object.assign(new Error('not set up'), { code: 'not_set_up' });
  const cancel = async () => {
    for(let due; (due = a.cancel.filter(x => !waits(x))).length;){
      const part = due.slice(0, 40).map(x => x.label);
      await mydPost({ kind: 'cancel', labels: part });
      a.cancel = a.cancel.filter(x => !part.includes(x.label)); mydWrite(MYD_ALERTS_KEY, a);
    }
  };
  await cancel();
  // If the server's daily count runs out: first what is due today or tomorrow with nothing set, then the soonest. A
  // changed setting's old alert still stands, so its replacement can wait; so can the far mornings.
  const stands = x => a.cancel.some(c => c.after && waits(c) && a.set[c.after].label === x.label);
  const bare = new Set(items.filter(x => !stands(x)).map(x => x.label)), soon = mydAddDays(mydDayOf(now), 2);
  const first = x => bare.has(x.label) && x.at < soon ? 0 : 1;
  items.sort((x, y) => first(x) - first(y) || x.at - y.at);
  let failed = 0, stopped = null, i = 0, n = 40;
  while(i < items.length && !stopped){
    const part = items.slice(i, i + n);
    try{
      const r = await mydPost({ kind: 'set', endpoint: sub.endpoint, items: part });
      for(const x of Object.values(a.set)) if(r.set.includes(x.label)) x.sent = true;
      failed += r.failed.length;
      mydWrite(MYD_ALERTS_KEY, a);
      i += part.length;
    }catch(e){
      // Refused whole because it is more than the day has left: ask again for the ones that fit.
      n = e.code === 'daily_limit' ? Math.min(e.left || 0, part.length - 1) : 0;
      if(n < 1) stopped = Object.assign(e, { today: items.slice(i).some(x => cases.has(x.label) && bare.has(x.label) && x.at < mydAddDays(mydDayOf(now), 1)) });
    }
  }
  await cancel();
  if(stopped) throw stopped;
  a.behind = failed > 0; mydWrite(MYD_ALERTS_KEY, a);
}
// On launch (after this phone's push sign-up), when the signal is back, and when the Hub is opened again.
function mydWake(){
  if(MYD.server !== true && activeCategory === 'myday') mydServer();   // it may have been set up since
  if(MYD.view !== null && MYD.view < mydDayOf(Date.now())) MYD.view = null; mydRefresh(); mydSyncAlerts(); mydFeedSoon();
}
window.addEventListener('online', () => { if(typeof hubAuthReady !== 'undefined'){ mydSyncAlerts(); mydFeedSoon(); } });
// Another tab changed the list.
window.addEventListener('storage', e => { if(e.key === MYD_KEY && typeof hubAuthReady !== 'undefined') mydRefresh(); });
document.addEventListener('visibilitychange', () => { if(typeof hubAuthReady === 'undefined') return; if(document.hidden) mydFeedLeaving(); else mydWake(); });
window.addEventListener('pagehide', () => { if(typeof hubAuthReady !== 'undefined') mydFeedLeaving(); });

// What the owner still has to do, by what the server found missing (api/_timer.js).
const MYD_STEPS = {
  api: 'Step 1 of 2 is left: in the Google console, turn on the Cloud Tasks API. Then close this and tap the bell again. It can take a few minutes.',
  role: 'Step 1 is done. Step 2 of 2: in the Google console, under IAM, give the Hub’s service account the role Cloud Tasks Admin. Then close this and tap the bell again. It can take a few minutes.',
  login: 'The Hub’s server has no Google service account key (FIREBASE_SERVICE_ACCOUNT in Vercel), so it can’t use the timer.',
  push: 'The Hub’s server is missing its notification keys (VAPID in Vercel).'
};
function mydOpenAlerts(note){
  const s = mydState(), st = mydPush();
  if(MYD.server !== true) mydServer().then(r => { if(r !== undefined && mydSheetIs('alerts') && r !== MYD.drawn) mydOpenAlerts(); });
  MYD.drawn = MYD.server;
  const leads = `<div class="field"><label id="mydLeadLabel">Before each case</label><div class="myd-chips myd-fit" role="group" aria-labelledby="mydLeadLabel">${mydChips(MYD_LEADS.map(m => ({ value: m, label: `${m} min` })), s.lead, 'mydSetLead(+this.dataset.value)')}</div></div>`;
  const buzz = `<div class="field"><label id="mydBuzzLabel">Buzzes per alert</label><div class="myd-chips myd-fit" role="group" aria-labelledby="mydBuzzLabel">${mydChips([1, 2, 3, 4].map(n => ({ value: n, label: String(n) })), mydBuzzes(), 'mydSetBuzz(+this.dataset.value)')}</div></div>`;
  const p = text => `<p class="myd-soft">${text}</p>`;
  // Three cards, one for each thing that can remind you, each saying who sends it (Jose, 2026-12-16:
  // "a clear distinction between the app notification and the calendar notification").
  const head = (icon, title, line, sw) => `<span class="myd-ac-ico is-${icon}">${mydIcon(icon)}</span><span class="myd-ac-t"><b>${title}</b><small>${line}</small></span>${sw === undefined ? '' : `<span class="ta-switch is-calm" aria-checked="${sw ? 'true' : 'false'}" aria-hidden="true"></span>`}`;
  const row = (label, run, id, go) => `<button type="button" class="myd-ac-row${go ? ' is-go' : ''}"${id ? ` id="${id}"` : ''} onclick="${run}">${label}</button>`;
  const card = (cls, top, inner) => `<section class="myd-ac ${cls}">${top}${inner}</section>`;
  const hubLine = 'A notification from the Hub itself, with the case details';
  const hubHead = on => on === undefined ? `<div class="myd-ac-head">${head('bell', 'Hub alert', hubLine)}</div>`
    : `<button type="button" class="myd-ac-head myd-hub-switch" role="switch" aria-checked="${on}" onclick="mydSetAlerts(this.getAttribute('aria-checked') !== 'true')">${head('bell', 'Hub alert', hubLine, on)}</button>`;
  const hubOn = st === 'on' && MYD.server !== false && s.alerts;
  let hub, lock = false;
  if(MYD.server === false || st === 'server') hub = hubHead() + p(isHubOwner() && MYD_STEPS[MYD.step] || 'Your list works now, but alerts need one more setting on the Hub’s server. Until the owner adds it, nothing will ring.') + leads;
  else if(st === 'install') hub = hubHead() + p('iPhone only lets the Hub send alerts once it’s on your Home Screen.') + '<ol class="myd-steps"><li>In Safari, tap Share</li><li>Tap Add to Home Screen, then Add</li><li>Open the Hub from your Home Screen, then My Day, and tap the bell</li></ol>';
  else if(st === 'unsupported') hub = hubHead() + p('This browser can’t show alerts with the Hub closed. Try Chrome, Edge or Safari, or the Home Screen app.');
  else if(st === 'blocked') hub = hubHead() + p(pushIsIos() ? 'The Hub’s notifications are blocked. In iPhone Settings, open Notifications, then Interpreter Hub, and turn on Allow Notifications.' : 'The Hub’s notifications are blocked in this browser’s site settings. Allow them there.');
  else if(st === 'off') hub = hubHead() + p('An alert on your Lock Screen before each case, with the Hub closed. This turns on the Hub’s notifications for this phone, so Team Chat and training come too. You can switch those off under More, Notifications.') + leads + '<button type="button" class="btn btn-primary myd-wide" onclick="mydTurnOn()">Turn on alerts</button>';
  else if(!s.alerts){ hub = hubHead(false) + p('Off on this phone.'); lock = true; }
  else { hub = hubHead(true) + leads + buzz + row('Send a test alert', 'mydTest()', 'mydTestBtn'); lock = true; }
  // The calendar's own alert is chosen here too: this is where people look for it.
  const clash = hubOn && mydFeedOn(s) && s.calAlert === s.lead;
  const cal = card('myd-bell-cal', `<div class="myd-ac-head">${head('cal', 'Calendar alert', 'Rung by your phone’s Calendar app, so it can come through a Focus')}</div>`,
    mydFeedOn(s) ? `<div class="field"><label id="mydBellCalLabel">Minutes before each case</label><div class="myd-chips myd-fit" role="group" aria-labelledby="mydBellCalLabel">${mydCalAlertChips(s, true)}</div></div>
    ${clash ? `<p class="myd-clash" role="status">Both ring ${s.lead} min before, so you get two alerts at once. Pick Off, or another time.</p>` : ''}${row('Your calendar', 'mydOpenCalendar()', '', true)}`
    : `<p class="myd-soft">Off until your cases are in your phone’s Calendar.</p>${row('Add to Calendar', 'mydOpenCalendar()', '', true)}`);
  const show = `<div class="field myd-lock-show"><label id="mydShowLabel">Show</label><div class="myd-chips myd-fit" role="group" aria-labelledby="mydShowLabel">${mydChips([{ value: 'day', label: 'Whole day' }, { value: 'next', label: 'Next case only' }], mydLockShow(s), 'mydSetLockShow(this.dataset.value)')}</div></div>`;
  const morning = card('myd-lock', `<button type="button" class="myd-ac-head myd-morning" role="switch" aria-checked="${s.morning ? 'true' : 'false'}" onclick="mydSetMorning(this.getAttribute('aria-checked') !== 'true')">${head('phone', 'Your day on the Lock Screen', 'One list of your cases, updated quietly after each one', !!s.morning)}</button>`,
    s.morning ? `<div class="field myd-lock-when"><label id="mydWhenLabel">When</label><div class="myd-chips myd-fit" role="group" aria-labelledby="mydWhenLabel">${mydChips([{ value: 'auto', label: 'Each morning' }, { value: 'tap', label: 'Only when I tap' }], mydLockAuto(s) ? 'auto' : 'tap', 'mydSetLockWhen(this.dataset.value)')}</div>${mydLockAuto(s) ? '' : `<p class="field-hint">${escapeHtml(mydMorningNext(s, Date.now()))}</p>`}</div>${mydLockAuto(s) ? `<div class="field myd-morning-at"><label for="fMydMorning">Send it at</label><input id="fMydMorning" type="time" value="${mydTimeValue(new Date(2026, 0, 1, 0, mydMorningMin(s)).getTime())}" onchange="mydSetMorningAt(this.value)"><p class="field-hint" id="mydMorningNext">${escapeHtml(mydMorningNext(s, Date.now()))}</p></div>` : ''}${show}${row('Show it now', 'mydLockNow()', 'mydLockNowBtn')}` : '');
  mydSheet('alerts', 'Alerts', `${note ? `<p class="myd-safe" role="status"><span>${escapeHtml(note)}</span></p>` : ''}${card('myd-hub', '', hub)}${cal}${lock ? morning : ''}<button type="button" class="myd-erase" onclick="mydErase()">Delete all my cases</button>`);
}
function mydSetMorning(on){ mydState().morning = on; mydSave(); mydOpenAlerts(); }
// A picker can report several times while it is turned: the time is kept once it settles,
// since each new time seals every day's list again.
function mydSetMorningAt(value){
  clearTimeout(MYD.morningWait);
  const [h, m] = String(value || '').split(':').map(Number);
  if(!Number.isInteger(h) || !Number.isInteger(m)) return;          // a cleared picker keeps the time it had
  MYD.morningWait = setTimeout(() => {
    if(mydState().morningAt === h * 60 + m) return;
    mydState().morningAt = h * 60 + m; mydSave();
    const next = mydMorningNext(mydState(), Date.now()), hint = document.getElementById('mydMorningNext');
    if(hint) hint.textContent = next;
    showToast(next);
  }, 800);
}
function mydSetLockWhen(v){ mydState().morningAuto = v !== 'tap'; mydSave(); mydOpenAlerts(); }
function mydSetLockShow(v){ mydState().lockShow = v === 'next' ? 'next' : 'day'; mydSave(); mydOpenAlerts(); }
function mydSetBuzz(n){ mydState().buzz = n; mydSave(); mydOpenAlerts(); }
function mydSetLead(m){ mydState().lead = m; mydSave(); mydOpenAlerts(); }
function mydSetAlerts(on){ mydState().alerts = on; mydSave(); mydOpenAlerts(); }
// Read again after the wait: a sync that lands meanwhile writes ih_myDay, and mydSave would read that instead.
async function mydTurnOn(){ mydState().alerts = true; await pushTurnOn(); mydState().alerts = true; mydSave(); if(mydSheetIs('alerts')) mydOpenAlerts(); }
// The whole way: sealed here, held by the timer, sent back to this phone.
async function mydTest(){
  const b = document.getElementById('mydTestBtn'); if(b) b.disabled = true;
  let note = 'The test didn’t go out. Try again in a minute.';
  try{
    const sub = PUSH.sub.toJSON ? PUSH.sub.toJSON() : PUSH.sub, at = Date.now() + 15000;
    const r = await mydPost({ kind: 'set', endpoint: sub.endpoint, items: [{ label: mydId() + mydId(), at, until: at + 5 * MYD_MIN, sealed: await mydSeal(sub, { title: 'My Day test', body: 'This is how your alerts will look.', section: 'myday', tag: 'case-test', ...mydBuzz() }) }] });
    if(r.set.length) note = 'Sent. Lock your phone now: it arrives in about 15 seconds.';
  }catch(e){ if(navigator.onLine === false) note = 'You’re offline. Try again with a connection.'; }
  if(mydSheetIs('alerts')) mydOpenAlerts(note);
}
// "Show it now": today's Lock Screen notification as it stands, through the same sealed way, right away and
// with its sound (Jose: "send it to the lock screen without a timer"). Later updates replace it; with
// "Only when I tap", the tap is what starts that day's updates (lockDay).
async function mydLockNow(){
  const s = mydState(), now = Date.now(), day = mydDayOf(now), b = document.getElementById('mydLockNowBtn');
  if(!mydMorningList(s.cases, day).length){ showToast('No cases today, so there’s nothing to show. Add a case for today first.'); return; }
  if(b) b.disabled = true;
  let note = 'It didn’t go out. Try again in a minute.';
  try{
    const sub = await mydSub(), at = now + 1000;
    const { quiet, ...msg } = mydLockMessage(mydOn(s.cases, day), day, now, mydLockShow(s), now >= mydMorningAt(day, s));
    if(sub){
      const r = await mydPost({ kind: 'set', endpoint: sub.endpoint, items: [{ label: mydId() + mydId(), at, until: at + 5 * MYD_MIN, sealed: await mydSeal(sub, { ...msg, due: now }) }] });
      if(r.set.length){ note = 'Sent. It’s on your Lock Screen in a few seconds, and stays up to date after each case.'; mydState().lockDay = mydDateValue(day); mydSave(); }
    }
  }catch(e){ if(navigator.onLine === false) note = 'You’re offline. Try again with a connection.'; }
  // A toast, not the sheet's note: the sync that follows redraws the sheet.
  if(b) b.disabled = false;
  showToast(note);
}
/* ---------- The calendar that updates itself (2026-12-16) ----------
   Subscribe once: the Hub keeps this person's list (unit, place, times, note; done:
   false left out) on the server under a private link, and Calendar apps fetch it on their
   own schedule (api/my-day.js, ?feed=). The link is a 32-byte random token made
   here; the server keeps only its hash. After each change the list goes up again,
   a few seconds later, and again on opening if it didn't arrive or is a week old
   (the server deletes a list untouched for 45 days). */
const MYD_FEED_TOKEN = /^[A-Za-z0-9_-]{43}$/;
const mydFeedOn = s => MYD_FEED_TOKEN.test(s.feedToken || '');
function mydFeedNewToken(){ return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function mydFeedLink(s, scheme){ return `${scheme || location.protocol}//${location.host}/api/my-day?feed=${s.feedToken}`; }
const mydFeedCases = s => s.cases.filter(c => c.done !== false).map(c => ({ id: c.id, at: c.at, mins: c.mins, unit: c.unit || '', place: c.place || '', provider: c.provider || '', note: c.note || '' }));
function mydFeedSoon(){
  clearTimeout(MYD.feedWait); MYD.feedWait = 0;
  const s = mydState();
  if(mydFeedOn(s) || s.feedDrop) MYD.feedWait = setTimeout(() => { MYD.feedWait = 0; mydFeedSync(); }, 1000);
}
// Leaving the Hub (to check Calendar, say) freezes it, timer and all, until it's opened again:
// a change still waiting to go up goes now, with a request that outlives the page.
function mydFeedLeaving(){
  if(!MYD.feedWait) return;
  clearTimeout(MYD.feedWait); MYD.feedWait = 0;
  mydFeedSync(false, true);
}
const mydFeedIdle = async () => { while(MYD.feedBusy) await new Promise(r => setTimeout(r, 100)); };
async function mydFeedSync(force, leaving){
  if(force) await mydFeedIdle();          // a tap waits for the upload under way, rather than failing
  const s = mydState();
  if(!mydFeedOn(s)) return mydFeedDrop();
  const token = s.feedToken, cases = mydFeedCases(s), alert = [5, 10, 15, 30].includes(s.calAlert) ? s.calAlert : 0, sig = JSON.stringify([alert, cases]), now = Date.now();
  if(s.feedDrop) mydFeedDrop();
  if(!force && sig === s.feedSig && !s.feedBehind && now - (s.feedAt || 0) < 7 * 24 * 3600 * 1000) return true;
  if(MYD.feedBusy){ MYD.feedAgain = true; return false; }
  MYD.feedBusy = true;
  let good = false;
  try{ await mydPost({ kind: 'feed', token, alert, cases }, leaving); good = true; }catch(e){}
  finally{ MYD.feedBusy = false; }
  const t = mydState();
  if(t.feedToken === token){
    if(good){ t.feedSig = sig; t.feedAt = now; t.feedBehind = false; } else t.feedBehind = true;
    mydKeep();
  }
  if(MYD.feedAgain){ MYD.feedAgain = false; mydFeedSoon(); }
  if(mydSheetIs('calendar')) mydOpenCalendar();
  return good;
}
function mydGo(url){ location.href = url; }
// iPhone, Mac and Outlook open a webcal link as "subscribe"; Android has no app for it, so Google Calendar's own page.
function mydFeedOpen(s){
  const webcal = mydFeedLink(s, 'webcal:');
  mydGo(/Android/i.test(navigator.userAgent) ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` : webcal);
}
async function mydSubscribe(btn){
  const s = mydState();
  if(!mydFeedOn(s)){ s.feedToken = mydFeedNewToken(); s.feedSig = ''; s.feedAt = 0; mydKeep(); }
  if(btn) btn.disabled = true;
  const good = await mydFeedSync(true);
  if(btn) btn.disabled = false;
  mydRefresh();
  if(!good) return showToast(navigator.onLine === false ? 'You’re offline. Subscribe once you’re connected.' : 'The Hub’s server didn’t answer. Try again in a minute.');
  mydFeedOpen(mydState());
}
function mydCalendar(){ mydOpenCalendar(); }
function mydOpenCalendar(){
  const s = mydState(), b = t => `<b>${t}</b>`, ios = typeof pushIsIos === 'function' && pushIsIos();
  const android = /Android/i.test(navigator.userAgent);
  const app = ios ? 'iPhone checks for changes on its own schedule, often within the hour' : android ? 'Google Calendar checks for changes on its own schedule, which can take several hours' : 'Your calendar app checks for changes on its own schedule, from minutes to hours';
  const copy = `<button type="button" class="btn btn-ghost myd-wide" onclick="mydFeedCopy(this)">Copy the link</button>`;
  const steps = `<p class="myd-soft">If nothing opens: tap ${b('Copy the link')}. ${ios ? `In the ${b('Calendar')} app, tap ${b('Calendars')}, then ${b('Add Calendar')}, then ${b('Add Subscription Calendar')}. Paste the link and tap ${b('Subscribe')}.`
    : `In your calendar, add a calendar from a link (in Google Calendar on a computer: ${b('Other calendars')}, ${b('+')}, ${b('From URL')}) and paste it.`}</p>`;
  const privacy = `<p class="field-hint">The link is private: anyone who has it can see the unit, place, provider, time and note of your cases, never more. The Hub’s server keeps that list for your calendar; ${b('Stop the calendar')} deletes it.</p>`;
  if(!mydFeedOn(s)){
    const shortcut = !ios ? '' : s.calendarReady
      ? `<button type="button" class="btn btn-ghost myd-wide" onclick="mydShortcutSend()">Send with my Shortcut instead</button>`
      : `<button type="button" class="btn btn-ghost myd-wide" onclick="mydOpenCalendarSetup()">Use a Shortcut instead</button>`;
    return mydSheet('calendar', 'Add to Calendar', `<p class="myd-soft">Subscribe once, and your cases go to a calendar called ${b('My Day')} by themselves. Add, change or delete a case here and the calendar follows, its widgets too. ${app}.</p>
      <button type="button" class="btn btn-primary myd-wide" onclick="mydSubscribe(this)">Subscribe</button>${steps}${copy}${privacy}${shortcut}`);
  }
  const when = s.feedAt ? `Last sent to the server at ${mydClock(s.feedAt)}${mydDayOf(s.feedAt) === mydDayOf(Date.now()) ? '' : ', ' + new Date(s.feedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.` : '';
  const state = s.feedBehind ? `<p class="myd-stop" role="status">Your last change hasn’t reached the server yet. It tries again when you’re online.</p><button type="button" class="btn btn-primary myd-wide" onclick="mydFeedSync(true)">Try again</button>`
    : `<p class="field-hint">${when}</p>`;
  const twice = s.calendarReady ? `<p class="myd-soft">You used the Shortcut before: in Calendar, delete the ${b('Interpreter Hub')} calendar, or each case shows twice.</p>` : '';
  const alerts = `<div class="field myd-cal-alert"><label id="mydCalAlertLabel">Calendar alert</label><div class="myd-chips" role="group" aria-labelledby="mydCalAlertLabel">${mydCalAlertChips(s)}</div>
    <p class="field-hint">Calendar itself alerts you before each case, with your phone’s own Calendar sound.${ios ? ` For a buzz only: Settings, ${b('Sounds &amp; Haptics')}, ${b('Calendar Alerts')}, ${b('None')}. To get through a Focus: Settings, ${b('Notifications')}, ${b('Calendar')}, turn on ${b('Time Sensitive')}. In Calendar, ${b('My Day')}’s ${b('Event Alerts')} must be on (older iPhones: ${b('Remove Alerts')} off).` : ''}${s.alerts ? ' With the Hub’s alerts on too, you get both.' : ''} A case added at the last minute rings once your phone has picked it up.</p></div>`;
  mydSheet('calendar', 'Your calendar', `<p class="myd-soft">Your cases go to your ${b('My Day')} calendar by themselves. ${app}.</p>${state}${twice}${alerts}
    <button type="button" class="btn btn-ghost myd-wide" onclick="mydSubscribe(this)">Subscribe again</button>${copy}${privacy}
    <button type="button" class="btn btn-ghost myd-wide" onclick="mydFeedNewLink(this)">Make a new private link</button>
    <button type="button" class="btn btn-ghost myd-wide myd-delete" onclick="mydFeedStop(this)">Stop the calendar</button>`);
}
function mydFeedCopy(btn){
  const s = mydState();
  if(!mydFeedOn(s)){ s.feedToken = mydFeedNewToken(); s.feedSig = ''; s.feedAt = 0; mydKeep(); }
  mydFeedSync(true).then(good => { if(!good) showToast('The Hub’s server didn’t answer. The link works once your cases reach it.'); });
  copyText(btn, mydFeedLink(mydState()));
}
// Stop and a new link forget the old link here first, after any upload under way, so nothing can
// save it again after the server deletes it. A delete that doesn't arrive waits in feedDrop and goes
// with the next upload, or when the Hub is opened.
async function mydFeedDrop(){
  const s = mydState(), token = s.feedDrop;
  if(!token) return true;
  try{ await mydPost({ kind: 'feed-stop', token }); }catch(e){ return false; }
  const t = mydState(); if(t.feedDrop === token){ t.feedDrop = ''; mydKeep(); }
  return true;
}
async function mydFeedForget(btn){
  clearTimeout(MYD.feedWait); MYD.feedWait = 0;
  if(btn) btn.disabled = true;
  await mydFeedIdle();
  const s = mydState();
  if(mydFeedOn(s)) s.feedDrop = s.feedToken;
  s.feedToken = ''; s.feedSig = ''; s.feedAt = 0; s.feedBehind = false; mydKeep();
  const good = await mydFeedDrop();
  if(btn) btn.disabled = false;
  mydRefresh(); mydOpenCalendar();
  return good;
}
// Short labels on the Alerts screen, where the field says "Minutes", so all five fit on one line.
function mydCalAlertChips(s, short){
  return mydChips([0, 5, 10, 15, 30].map(m => ({ value: m, label: m ? (short ? String(m) : `${m} min`) : 'Off' })), [5, 10, 15, 30].includes(s.calAlert) ? s.calAlert : 0, 'mydSetCalAlert(+this.dataset.value)');
}
function mydB(t){ return `<b>${t}</b>`; }
function mydSetCalAlert(m){
  const s = mydState(); s.calAlert = [5, 10, 15, 30].includes(m) ? m : 0; mydKeep();
  mydFeedSync(true);
  if(mydSheetIs('alerts')) mydOpenAlerts(); else mydOpenCalendar();
}
async function mydFeedStop(btn){
  if(!confirm('Stop the calendar? Your list is deleted from the Hub’s server and the My Day calendar empties. Then remove it in Calendar.')) return;
  showToast(await mydFeedForget(btn) ? 'Stopped. In Calendar, remove the My Day calendar.' : 'Stopped here. The server’s copy is deleted once you’re connected.');
}
async function mydFeedNewLink(btn){
  if(!confirm('Make a new private link? The old one stops working. Then subscribe again, and remove the old My Day calendar in Calendar.')) return;
  showToast(await mydFeedForget(btn) ? 'The old link is off. Tap Subscribe for the new one.' : 'The old link goes off once you’re connected. Tap Subscribe for the new one.');
}

/* The Shortcut, for anyone who'd rather not keep a list on the server (2026-12-16).
   Calendar takes no file from a web app on iPhone, so the Hub hands every case still to
   come to an Apple Shortcut, "Hub to Calendar" (Jose's, shared by iCloud link). It finds
   the events in the next 365 days in the calendar named MYD_CALENDAR, removes them and
   adds these. Its Find matches the calendar by name; Notes and "Start Date is after
   Current Date" filters found nothing on Jose's iPhone. Updates only on a tap. */
const MYD_SHORTCUT = 'Hub to Calendar', MYD_CALENDAR = 'Interpreter Hub';
const MYD_SHORTCUT_LINK = 'https://www.icloud.com/shortcuts/e76030bc40ac4b8fb6eb807f6985993c';
function mydCalendarLines(cases, now){
  const when = ms => `${new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} ${mydClock(ms)}`;
  const clean = t => String(t || '').replace(/\s+/g, ' ').trim();
  return cases.filter(c => c.at > now && c.done !== true).sort((a, b) => a.at - b.at)
    .map(c => JSON.stringify({ title: (clean(c.unit) || 'Case') + (clean(c.provider) ? ' · ' + clean(c.provider) : ''), start: when(c.at), end: when(mydEnd(c)), place: clean(c.place) }));
}
function mydShortcutSend(){
  const s = mydState();
  if(!s.calendarReady) return mydOpenCalendarSetup();
  const lines = mydCalendarLines(s.cases, Date.now());
  if(!lines.length) return showToast('No cases coming up to send.');
  return mydGo(`shortcuts://run-shortcut?name=${encodeURIComponent(MYD_SHORTCUT)}&input=text&text=${encodeURIComponent(lines.join('\n'))}`);
}
function mydOpenCalendarSetup(){
  const s = mydState(), b = t => `<b>${t}</b>`;
  mydSheet('calendar', 'Add to Calendar', `<p class="myd-soft">iPhone only takes calendar events from an app, so the Hub hands your cases to a Shortcut that puts them in a calendar of their own. Set it up once. After that, one tap sends every case coming up and replaces what it sent before.</p>
    <ol class="myd-steps">
      <li>Open the ${b('Calendar')} app, tap ${b('Calendars')}, then ${b('Add Calendar')}. Name it ${b(MYD_CALENDAR)}, spelled just like that</li>
      <li>Tap ${b('Get the Shortcut')} below, then ${b('Add Shortcut')}. Keep its name, ${b(MYD_SHORTCUT)}</li>
      <li>Come back here and tap ${b('Send my cases')}. From the second time on, iPhone asks before the Shortcut deletes the old copies: check they’re your Hub cases and tap ${b('Delete')}</li></ol>
    <a class="btn btn-ghost myd-wide" href="${escapeAttr(MYD_SHORTCUT_LINK)}" target="_blank" rel="noopener">Get the Shortcut</a>
    <button type="button" class="btn btn-primary myd-wide" onclick="mydCalendarDone()">${s.calendarReady ? 'Send my cases' : 'It’s set up. Send my cases'}</button>`);
}
function mydCalendarDone(){ mydState().calendarReady = true; mydKeep(); mydClose(); mydShortcutSend(); }
function mydErase(){
  if(!confirm(mydSynced() ? 'Delete all your cases from every phone signed in as you, and cancel their alerts?' : 'Delete all your cases from this phone and cancel their alerts?')) return;
  const s = mydState(); s.cases = []; s.learned = []; s.casesCleared = s.learnedCleared = Date.now(); MYD.view = null;
  mydClose(); mydSave();
  showToast('Your cases were deleted.');
}
