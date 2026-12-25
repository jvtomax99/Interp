/* My Day's alerts (docs/features/my-day.md): one notification to the phone
 * that asked for it, at the time it named.
 *
 *   GET                        { ready, step } whether alerts are set up here, and
 *                              if not, what is missing (api/_timer.js)
 *   POST { kind:'set', endpoint, items:[{ label, at, until, sealed }] }
 *                              label: a long random name the phone made, the
 *                              only thing that can cancel it later.
 *                              at and until in ms: when to alert, when the
 *                              case starts. sealed: the notification, already
 *                              encrypted by the phone to its own push key
 *                              (RFC 8291, base64url). This server and Google
 *                              carry it and cannot read it. Answers
 *                              { set:[label], failed:[label] }.
 *   POST { kind:'cancel', labels:[label] }
 *   POST { kind:'due', ... }   Google bringing one back at its time. Our own
 *                              signature says that we wrote it, so nothing
 *                              else can make the Hub send a push.
 *
 * The calendar that updates itself (2026-12-16, docs/features/my-day.md):
 *   POST { kind:'feed', token, alert, cases:[{ id, at, mins, unit, place, provider, note }] }
 *                              alert: 0, 5, 10, 15 or 30 minutes before each case
 *                              that Calendar itself alerts (0: never).
 *                              keeps this person's list for their calendar.
 *   POST { kind:'feed-stop', token }   deletes it; the address stops working.
 *   GET ?feed=token            the list as a calendar (iCalendar), for
 *                              iPhone's Calendar and others to subscribe to.
 *                              Calendar apps can't sign in, so the long random
 *                              token is the key: the server keeps only its
 *                              SHA-256, in my-day-feeds/{hash}, which the
 *                              database refuses to every phone (firestore.rules).
 *                              Unit, place, times, the person's own note
 *                              (free text, unchecked: Jose's choice of
 *                              2026-12-16) and the provider, in the event's
 *                              title (his choice the same day, after being
 *                              told a name can't be checked). A provider
 *                              with a number in it is dropped, as the phone
 *                              refuses one.
 *   GET ?practice=20261222T2300Z   temporary (2026-12-21): eight made-up events that
 *                              write their alert eight ways, to find which one an
 *                              iPhone rings (practiceCalendar). Reads and keeps nothing.
 *
 * The timer is Google Cloud Tasks (api/_timer.js), in the Hub's own Firebase
 * project: Vercel's free plan runs a timed job only once a day.
 *
 * Only to your own phone: the endpoint has to be the one this member signed up
 * with (push-subs/{id}.uid), or one teammate could write to another's lock
 * screen in the Hub's name.
 */

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { allowTeam, claimsOf, readToken, underDailyLimit } from './_hub-access.js';
import { timerState, timerSet, timerCancel } from './_timer.js';
import { serviceToken } from './_service-login.js';
import { vapidKeys, sendSealed, isPushEndpoint } from './_webpush.js';

const MAX_ITEMS = 40;
const PER_DAY = 120;                      // alerts one phone may set in a day; a full day is about 7
const LABEL = /^[0-9a-f]{32}$/;
const PHONES = `https://firestore.googleapis.com/v1/projects/${process.env.FIREBASE_PROJECT_ID || 'language-specialist'}/databases/(default)/documents/push-subs/`;
const MAX_AHEAD = 29.5 * 24 * 3600 * 1000;   // Google holds a task for 30 days at most
const LATE = 5 * 60 * 1000;              // after the start plus this, an alert is no use
const SITE = () => String(process.env.HUB_URL || 'https://interp-six.vercel.app').replace(/\/+$/, '');

// The calendar feed. 32 random bytes, base64url, made on the phone.
const FEED_TOKEN = /^[A-Za-z0-9_-]{43}$/;
const FEED_ID = /^[A-Za-z0-9_-]{1,40}$/;        // mydId makes 16 hex letters; older lists, others
const FEED_MAX = 300;                           // cases in one list; a busy year is far under
const FEED_BACK = 2 * 24 * 3600 * 1000;         // yesterday's cases stay in the calendar
const FEED_AHEAD = 400 * 24 * 3600 * 1000;
const FEED_KEEP = 45 * 24 * 3600 * 1000;        // a list not updated for this long is deleted
const FEED_ALERTS = [0, 5, 10, 15, 30];          // minutes before a case Calendar rings; 0 is none
const FEED_PER_DAY = 400;                       // uploads one person may make in a day
const FEEDS = () => `https://firestore.googleapis.com/v1/projects/${process.env.FIREBASE_PROJECT_ID || 'language-specialist'}/databases/(default)/documents/my-day-feeds/`;
const feedDoc = token => FEEDS() + createHash('sha256').update('interpreter-hub my-day feed v1 ' + token).digest('hex');
const feedText = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// A note keeps its line breaks (at most two in a row); every other control character becomes a space.
const FEED_NOTE = 500;
const feedNote = v => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ')
  .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, FEED_NOTE).trim();

// Only what the calendar needs, checked: a phone can't store anything else here.
// A provider is a name: never one with a number in it (the phone refuses those too).
const feedWho = v => { const t = feedText(v, 60); return /\d/.test(t) ? '' : t; };
function feedCases(list, now) {
  if (!Array.isArray(list)) return null;
  const out = [];
  for (const c of list.slice(0, FEED_MAX)) {
    if (!c || typeof c !== 'object' || !FEED_ID.test(c.id) || !Number.isFinite(c.at) || !Number.isInteger(c.mins)) continue;
    if (c.at < now - FEED_BACK || c.at > now + FEED_AHEAD || c.mins < 5 || c.mins > 720) continue;
    out.push({ id: c.id, at: Math.round(c.at), mins: c.mins, unit: feedText(c.unit, 80), place: feedText(c.place, 160), provider: feedWho(c.provider), note: feedNote(c.note) });
  }
  return out.sort((a, b) => a.at - b.at);
}

// The hospital's own time. A case in UTC made iPhone add a second line, "4 PM – 5 PM (GMT)", to every
// event (Jose, 2026-12-17), so events carry New York time with its rules (US daylight time since 2007).
const FEED_TZ = 'America/New_York';
const FEED_VTIMEZONE = ['BEGIN:VTIMEZONE', `TZID:${FEED_TZ}`,
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0400', 'TZNAME:EDT', 'DTSTART:20070311T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0500', 'TZNAME:EST', 'DTSTART:20071104T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD',
  'END:VTIMEZONE'];
const feedLocal = new Intl.DateTimeFormat('en-US', { timeZone: FEED_TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const ny = ms => { const p = Object.fromEntries(feedLocal.formatToParts(new Date(ms)).map(x => [x.type, x.value])); return `${p.year}${p.month}${p.day}T${p.hour}${p.minute}${p.second}`; };
// 1:00 to 1:59 AM on the night the clocks go back happens twice; a calendar can't tell which is meant,
// so that hour alone goes in UTC (and shows the GMT line). Every other time is New York's.
const feedWhen = (name, ms) => { const w = ny(ms); return w === ny(ms - 3600000) || w === ny(ms + 3600000) ? `${name}:${new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}` : `${name};TZID=${FEED_TZ}:${w}`; };

const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const fold = line => {
  const out = []; let cur = '', size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; size = 0; }
    cur += ch; size += n;
  }
  out.push(cur);
  return out.join('\r\n ');
};

// iCalendar (RFC 5545): New York times (DTSTAMP in UTC, as the RFC asks), lines folded at 75 bytes, never inside a letter.
export function feedCalendar(cases, updated, alert = 0) {
  const esc = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Interpreter Hub//My Day//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:My Day', 'X-WR-CALDESC:Your cases from the Interpreter Hub. Not the official HMH schedule.',
    `X-WR-TIMEZONE:${FEED_TZ}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M', ...FEED_VTIMEZONE];
  for (const c of cases) lines.push('BEGIN:VEVENT', `UID:myday-${c.id}@interp-six.vercel.app`, `DTSTAMP:${z(updated)}`,
    feedWhen('DTSTART', c.at), feedWhen('DTEND', c.at + c.mins * 60000), `SUMMARY:${esc((c.unit || 'Case') + (c.provider ? ' · ' + c.provider : ''))}`,
    ...(c.place ? [`LOCATION:${esc(c.place)}`] : []), `DESCRIPTION:${c.note ? esc(c.note) + '\\n\\n' : ''}Your own reminder from the Interpreter Hub. Not the official HMH schedule.`,
    // The person's own choice (Your calendar): Calendar rings, or buzzes, with the phone's own Calendar sound.
    // Each alarm keeps one ID across refreshes, written as Apple's Calendar writes its own (UID and
    // X-WR-ALARMUID), so a re-read every 15 minutes is the same alarm, not a new one (2026-12-17, not proven).
    ...(alert ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `UID:myday-alarm-${c.id}@interp-six.vercel.app`, `X-WR-ALARMUID:myday-alarm-${c.id}@interp-six.vercel.app`, `DESCRIPTION:${esc(c.unit || 'Case')}${c.place ? '\\, ' + esc(c.place) : ''}`, `TRIGGER:-PT${alert}M`, 'END:VALARM'] : []), 'END:VEVENT');
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/* Temporary (2026-12-21): Jose's iPhone shows a My Day event's Alert line and never rings it, with Event
 * Alerts on and the subscription not in iCloud. One practice calendar, eight events 5 minutes apart, each
 * alerting 5 minutes before, each different from today's feed in one way, so one sitting says which matters.
 * Made up from the time in the address: no case, no person, nothing read or kept.
 * Delete this, its line in the handler and its checks once the answer is in docs/features/my-day.md. */
const PRACTICE_LATE = 90 * 60 * 1000;
export function practiceCalendar(stamp, now) {
  const m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)Z$/.exec(stamp), start = m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]) : NaN;
  if (!Number.isFinite(start)) return feedCalendar([], now);
  const cases = Array.from({ length: 8 }, (_, i) => ({ id: `practice-${stamp}-${i + 1}`, at: start + i * 300000, mins: 5, unit: `Test ${i + 1} of 8`, place: 'Practice only', provider: '', note: '' }));
  const noIds = e => e.replace(/^(?:UID:myday-alarm-|X-WR-ALARMUID:).*\r\n/gm, '');
  const utc = (e, c) => e.replace(/^DTSTART.*$/m, `DTSTART:${z(c.at)}`).replace(/^DTEND.*$/m, `DTEND:${z(c.at + c.mins * 60000)}`);
  const ways = [
    e => e,                                                                          // 1 as the real feed is today
    e => noIds(e),                                                                   // 2 the alarm without IDs (before 2026-12-17)
    e => noIds(e).replace('ACTION:DISPLAY', 'ACTION:AUDIO\r\nATTACH;VALUE=URI:Chord').replace(/^DESCRIPTION:Test .*\r\n/m, ''),   // 3 a sound alarm
    (e, c) => noIds(e).replace('TRIGGER:-PT5M', `TRIGGER;VALUE=DATE-TIME:${z(c.at - 300000)}`),   // 4 a clock time, not "5 minutes before"
    (e, c) => utc(e, c),                                                             // 5 the event in UTC, not New York time
    e => e.replace(/^DTSTAMP:.*$/m, `DTSTAMP:${z(now)}\r\nLAST-MODIFIED:${z(now)}`),   // 6 looks changed on every read
    (e, c) => noIds(utc(e, c)).replace(/^LOCATION:.*\r\n/m, '').replace(/^DESCRIPTION:Your own .*\r\n/m, '').replace(/^DESCRIPTION:Test .*$/m, 'DESCRIPTION:Reminder'),   // 7 the plainest
    e => now >= start - PRACTICE_LATE ? e : ''                                       // 8 as today, but added after subscribing
  ];
  let i = 0;
  return feedCalendar(cases, start - 24 * 3600 * 1000, 5).replace(/\r\n /g, '').replace('X-WR-CALNAME:My Day', 'X-WR-CALNAME:My Day practice')
    .replace(/BEGIN:VEVENT[^]*?END:VEVENT\r\n/g, e => ways[i](e, cases[i++])).split('\r\n').map(fold).join('\r\n');
}

async function feedServe(req, res) {
  const token = String(req.query?.feed ?? new URL(req.url, 'http://x').searchParams.get('feed') ?? '');
  const now = Date.now();
  let cases = [], updated = now, alert = 0;
  if (FEED_TOKEN.test(token)) {
    const auth = await serviceToken().catch(() => null);
    if (!auth) return res.status(503).send('not set up');
    const r = await fetch(feedDoc(token), { headers: { Authorization: `Bearer ${auth}` } }).catch(() => null);
    if (!r || (!r.ok && r.status !== 404)) return res.status(503).send('try again');     // the calendar app keeps what it had
    if (r.ok) {
      const d = await r.json(), f = d.fields || {};
      updated = Number(f.updated?.integerValue) || 0;
      // Only if nobody saved it since this read: a phone reopened after 45 days sends it again at once.
      if (now - updated > FEED_KEEP) { await fetch(feedDoc(token) + '?currentDocument.updateTime=' + encodeURIComponent(d.updateTime || ''), { method: 'DELETE', headers: { Authorization: `Bearer ${auth}` } }).catch(() => {}); updated = now; }
      else {
        try { cases = feedCases(JSON.parse(f.cases?.stringValue || '[]'), now) || []; } catch (e) { cases = []; }
        alert = FEED_ALERTS.includes(Number(f.alert?.integerValue)) ? Number(f.alert.integerValue) : 0;
      }
    }
  }
  // An unknown or stopped address looks like an empty calendar: no hint whether it ever existed.
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="my-day.ics"');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  return res.status(200).send(req.method === 'HEAD' ? '' : feedCalendar(cases, updated, alert));
}

async function feedKeep(req, res, body) {
  const token = String(body.token || '');
  if (!FEED_TOKEN.test(token)) return res.status(400).json({ error: 'token' });
  const caller = readToken(req), claims = caller && claimsOf(caller);
  if (claims && !await underDailyLimit(`${claims.user_id || claims.sub}_mydayfeed`, { limit: FEED_PER_DAY })) return res.status(429).json({ error: 'daily_limit', message: 'Your calendar has been updated too many times today. It catches up tomorrow.' });
  const auth = await serviceToken().catch(() => null);
  if (!auth) return res.status(503).json({ error: 'not_set_up', message: 'The calendar isn’t set up on the server yet.' });
  const headers = { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' };
  if (body.kind === 'feed-stop') {
    const r = await fetch(feedDoc(token), { method: 'DELETE', headers }).catch(() => null);
    return r && (r.ok || r.status === 404) ? res.status(200).json({ stopped: true }) : res.status(502).json({ error: 'feed' });
  }
  const now = Date.now(), cases = feedCases(body.cases, now);
  if (!cases) return res.status(400).json({ error: 'cases' });
  const alert = FEED_ALERTS.includes(body.alert) ? body.alert : 0;
  const r = await fetch(feedDoc(token), { method: 'PATCH', headers,
    body: JSON.stringify({ fields: { cases: { stringValue: JSON.stringify(cases) }, alert: { integerValue: String(alert) }, updated: { integerValue: String(now) } } }) }).catch(() => null);
  return r && r.ok ? res.status(200).json({ kept: cases.length }) : res.status(502).json({ error: 'feed' });
}

// The signature's key is made from the push key, so there is no second secret to set up.
function sign(keys, ...parts) {
  const key = createHmac('sha256', Buffer.from(keys.privateKey, 'base64url')).update('interpreter-hub my-day v1').digest();
  return createHmac('sha256', key).update(JSON.stringify(parts)).digest('base64url');
}
function same(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && timingSafeEqual(x, y);
}

function bodyOf(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}') || {}; } catch (e) { return {}; }
}

// Is this the caller's own phone? Read with the caller's own sign-in, so
// Firestore checks the token. In practice mode there may be no sign-in at all.
async function ownPhone(token, endpoint) {
  const uid = (c => c && (c.user_id || c.sub))(claimsOf(token));
  if (!uid) return false;
  const id = createHash('sha256').update(endpoint).digest('hex').slice(0, 40);
  try {
    const r = await fetch(PHONES + id, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return false;
    const f = (await r.json()).fields || {};
    return f.uid?.stringValue === uid && f.endpoint?.stringValue === endpoint;
  } catch (e) { return false; }
}

// A few at a time: a day is under ten cases.
async function each(list, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) await fn(list[i++]); }));
}

export default async function handler(req, res) {
  let keys = null;
  try { keys = vapidKeys(); } catch (e) { console.error('my-day:', e.message); }

  if ((req.method === 'GET' || req.method === 'HEAD') && (req.query?.feed != null || /[?&]feed=/.test(req.url || ''))) return feedServe(req, res);
  const practice = req.method === 'GET' || req.method === 'HEAD' ? req.query?.practice ?? new URL(req.url || '/', 'http://x').searchParams.get('practice') : null;
  if (practice != null) {
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    return res.status(200).send(req.method === 'HEAD' ? '' : practiceCalendar(String(practice), Date.now()));
  }
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    if (!keys) return res.status(200).json({ ready: false, step: 'push' });
    const t = await timerState();
    // Google didn't answer: not the same as not set up, so the app asks again.
    if (!t) return res.status(503).json({ error: 'timer' });
    return res.status(200).json(t.ready ? { ready: true } : { ready: false, step: t.step });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = bodyOf(req);
  // The calendar needs no push keys and no timer.
  if (body.kind === 'feed' || body.kind === 'feed-stop') return (await allowTeam(req, res, { free: true })) ? feedKeep(req, res, body) : undefined;
  if (!keys) return res.status(503).json({ error: 'not_set_up' });

  if (body.kind === 'due') {
    const { endpoint, sealed, at, until } = body;
    if (!same(body.sig, sign(keys, 'due', endpoint, sealed, at, until))) return res.status(403).json({ error: 'signature' });
    // A copy kept by anyone can't be replayed later, or sent early.
    const now = Date.now();
    if (now < at - 90 * 1000) return res.status(403).json({ error: 'early' });
    if (now > until + LATE) return res.status(200).json({ ok: true, skipped: 'late' });
    const r = await sendSealed(endpoint, Buffer.from(sealed, 'base64url'), keys, { ttl: Math.max(60, Math.round((until - now) / 1000)) });
    if (r.ok || r.gone) return res.status(200).json({ ok: r.ok, gone: !!r.gone });
    console.warn(`my-day: push refused (${new URL(endpoint).hostname}): ${r.status} ${r.error || ''}`);
    return res.status(502).json({ error: 'push', status: r.status });     // Google tries again
  }

  if (!await allowTeam(req, res, { free: true })) return;
  const timer = await timerState();
  if (!timer) return res.status(502).json({ error: 'timer' });
  if (!timer.ready) return res.status(503).json({ error: 'not_set_up', step: timer.step, message: 'Alerts are not set up on the server yet.' });

  if (body.kind === 'set') {
    const endpoint = String(body.endpoint || '');
    if (endpoint.length > 1024 || !isPushEndpoint(endpoint)) return res.status(400).json({ error: 'endpoint' });
    const items = Array.isArray(body.items) ? body.items.slice(0, MAX_ITEMS) : [];
    const token = readToken(req);
    if (token) {
      if (!await ownPhone(token, endpoint)) return res.status(403).json({ error: 'not_your_phone', message: 'This phone isn’t signed up for notifications yet.' });
      const claims = claimsOf(token), room = {};
      if (!await underDailyLimit(`${claims.user_id || claims.sub}_myday`, { limit: PER_DAY, by: items.length, room })) return res.status(429).json({ error: 'daily_limit', left: room.left, message: 'This phone has set too many alerts today. They work again tomorrow.' });
    }
    const set = [], failed = [], now = Date.now();
    await each(items, 6, async (item) => {
      const { label, at, until, sealed } = item || {};
      const good = typeof label === 'string' && LABEL.test(label) && Number.isFinite(at) && Number.isFinite(until) && at > now - 60 * 1000 && at < now + MAX_AHEAD && until >= at && until < at + 3600 * 1000
        && typeof sealed === 'string' && /^[A-Za-z0-9_-]{120,4000}$/.test(sealed);
      if (!good) { failed.push(label); return; }
      const body = JSON.stringify({ kind: 'due', endpoint, sealed, at, until, sig: sign(keys, 'due', endpoint, sealed, at, until) });
      (await timerSet(label, at, `${SITE()}/api/my-day`, body) ? set : failed).push(label);
    });
    return res.status(200).json({ set, failed });
  }

  if (body.kind === 'cancel') {
    const labels = (Array.isArray(body.labels) ? body.labels.slice(0, MAX_ITEMS) : []).filter(l => typeof l === 'string' && LABEL.test(l));
    if (!labels.length) return res.status(400).json({ error: 'labels' });
    let left = 0;
    await each(labels, 6, async (label) => { if (!await timerCancel(label)) left++; });
    // All or nothing: the phone asks for the same ones again, and one that is gone already counts as done.
    return left ? res.status(502).json({ error: 'cancel' }) : res.status(200).json({ done: labels });
  }

  return res.status(400).json({ error: 'kind' });
}
