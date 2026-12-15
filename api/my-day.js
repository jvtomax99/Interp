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
import { vapidKeys, sendSealed, isPushEndpoint } from './_webpush.js';

const MAX_ITEMS = 40;
const PER_DAY = 120;                      // alerts one phone may set in a day; a full day is about 7
const LABEL = /^[0-9a-f]{32}$/;
const PHONES = `https://firestore.googleapis.com/v1/projects/${process.env.FIREBASE_PROJECT_ID || 'language-specialist'}/databases/(default)/documents/push-subs/`;
const MAX_AHEAD = 29.5 * 24 * 3600 * 1000;   // Google holds a task for 30 days at most
const LATE = 5 * 60 * 1000;              // after the start plus this, an alert is no use
const SITE = () => String(process.env.HUB_URL || 'https://interp-six.vercel.app').replace(/\/+$/, '');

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

  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    if (!keys) return res.status(200).json({ ready: false, step: 'push' });
    const t = await timerState();
    // Google didn't answer: not the same as not set up, so the app asks again.
    if (!t) return res.status(503).json({ error: 'timer' });
    return res.status(200).json(t.ready ? { ready: true } : { ready: false, step: t.step });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!keys) return res.status(503).json({ error: 'not_set_up' });
  const body = bodyOf(req);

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
      const claims = claimsOf(token);
      if (!await underDailyLimit(`${claims.user_id || claims.sub}_myday`, { limit: PER_DAY, by: items.length })) return res.status(429).json({ error: 'daily_limit', message: 'This phone has set too many alerts today. They work again tomorrow.' });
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
