// My Day's alerts, the server half (api/my-day.js) and the phone's sealing
// (mydSeal in features/my-day.js), with Google's timer (Cloud Tasks, api/_timer.js),
// Firestore and the push service faked: no network. docs/features/my-day.md.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
const ROOT = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const W = await import(ROOT + '/api/_webpush.js');
const { default: handler, feedCalendar, practiceCalendar } = await import(ROOT + '/api/my-day.js');
const { forgetTimer } = await import(ROOT + '/api/_timer.js');
const { forgetServiceToken } = await import(ROOT + '/api/_service-login.js');
let fails = 0; const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (!c && d !== undefined ? ' ' + JSON.stringify(d).slice(0, 500) : '')); if (!c) fails++; };
console.warn = console.error = () => {};
const KEYS = { ...W.newVapidKeys(), subject: 'mailto:test@example.com' };
process.env.VAPID_PUBLIC_KEY = KEYS.publicKey; process.env.VAPID_PRIVATE_KEY = KEYS.privateKey; process.env.VAPID_SUBJECT = KEYS.subject;
delete process.env.HUB_URL;
const SA = JSON.stringify({ type: 'service_account', project_id: 'hub-test', client_email: 'hub@hub-test.iam.gserviceaccount.com', private_key: crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }) });
process.env.FIREBASE_SERVICE_ACCOUNT = SA;

// A phone, and the way it opens a push: written from RFC 8291 on its own.
const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys(); const auth = crypto.randomBytes(16);
const sub = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: ecdh.getPublicKey('base64url'), auth: auth.toString('base64url') } };
const open = body => {
  const salt = body.subarray(0, 16), as = body.subarray(21, 86), sealed = body.subarray(86), h = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
  const ikm = h(h(auth, ecdh.computeSecret(as)), Buffer.concat([Buffer.from('WebPush: info\0'), ecdh.getPublicKey(), as, Buffer.from([1])])), prk = h(salt, ikm);
  const d = crypto.createDecipheriv('aes-128-gcm', h(prk, 'Content-Encoding: aes128gcm\0\x01').subarray(0, 16), h(prk, 'Content-Encoding: nonce\0\x01').subarray(0, 12));
  d.setAuthTag(sealed.subarray(-16));
  const plain = Buffer.concat([d.update(sealed.subarray(0, -16)), d.final()]);
  let end = plain.length - 1; while (plain[end] === 0) end--;
  return { rs: body.readUInt32BE(16), idlen: body[20], mark: plain[end], text: plain.subarray(0, end).toString() };
};
// The phone's own code, run as the browser would.
const src = fs.readFileSync(ROOT + '/features/my-day.js', 'utf8');
const box = { crypto: crypto.webcrypto, TextEncoder, Uint8Array, Math, JSON, btoa, setInterval() {}, window: { addEventListener() {} }, document: { addEventListener() {} },
  pushKeyBytes: s => Uint8Array.from(Buffer.from(s, 'base64url')) };
vm.runInNewContext(src + ';this.seal = mydSeal; this.alertAt = mydAlertAt;', box);

const member = ['e30', Buffer.from(JSON.stringify({ user_id: 'ana', exp: 9e9 })).toString('base64url'), 'sig'].join('.');
let owner = 'ana', used = 0; const L1 = '1'.repeat(32), L2 = '2'.repeat(32);
const F = { docs: new Map(), times: new Map(), n: 0, deleted: [], down: false };
const queue = new Map(); const pushes = []; let pushStatus = 201, locked = false;
// The Google project: is the API on, may we use it, is the queue there, does it answer.
const G = { api: true, role: true, queue: false, down: 0, made: 0, asked: 0, scopes: new Set() }; const recent = new Set();
const Q = 'projects/hub-test/locations/us-central1/queues/hub-my-day';
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  const J = (s, b) => new Response(JSON.stringify(b), { status: s });
  if (url === 'https://oauth2.googleapis.com/token') {
    const scope = JSON.parse(Buffer.from(new URLSearchParams(o.body).get('assertion').split('.')[1], 'base64url')).scope; G.scopes.add(scope);
    return J(200, { access_token: 'token for ' + scope, expires_in: 3600 });
  }
  if (url.startsWith('https://cloudtasks.googleapis.com/v2/')) {
    const p = url.split('/v2/')[1]; G.asked++;
    if (o.headers.Authorization !== 'Bearer token for https://www.googleapis.com/auth/cloud-tasks') return J(401, { error: {} });
    if (G.down) return J(G.down, { error: { message: 'down' } });
    if (!G.api) return J(403, { error: { status: 'PERMISSION_DENIED', details: [{ reason: 'SERVICE_DISABLED' }] } });
    if (!G.role) return J(403, { error: { status: 'PERMISSION_DENIED', details: [{ reason: 'IAM_PERMISSION_DENIED' }] } });
    if (p === Q && o.method === 'GET') return G.queue ? J(200, { name: Q }) : J(404, { error: {} });
    if (p === Q.slice(0, -'/hub-my-day'.length) && o.method === 'POST') { if (JSON.parse(o.body).name !== Q) return J(400, {}); G.queue = true; G.made++; return J(200, {}); }
    if (!G.queue) return J(404, { error: {} });
    if (p === Q + '/tasks' && o.method === 'POST') {
      const t = JSON.parse(o.body).task, name = t.name.split('/tasks/')[1];
      if (queue.has(name) || recent.has(name)) return J(409, { error: { status: 'ALREADY_EXISTS' } });
      queue.set(name, { to: t.httpRequest.url, at: Date.parse(t.scheduleTime), method: t.httpRequest.httpMethod, type: t.httpRequest.headers['Content-Type'], body: Buffer.from(t.httpRequest.body, 'base64').toString() });
      return J(200, { name: t.name });
    }
    if (p.startsWith(Q + '/tasks/') && o.method === 'DELETE') { const name = p.split('/tasks/')[1]; recent.add(name); return queue.delete(name) ? J(200, {}) : J(404, { error: {} }); }
    return J(400, { error: {} });
  }
  if (url === sub.endpoint) { pushes.push({ headers: o.headers, body: Buffer.from(o.body) }); return new Response('', { status: pushStatus }); }
  if (url.includes('documents:commit')) return J(200, { writeResults: [{ transformResults: [{ integerValue: String(used += +JSON.parse(o.body).writes[0].updateTransforms[0].increment.integerValue) }] }] });
  if (url.includes('/hub-access/settings')) return locked ? J(200, { fields: { practice: { booleanValue: false } } }) : J(404, {});
  if (url.includes('/push-subs/')) {
    const id = crypto.createHash('sha256').update(sub.endpoint).digest('hex').slice(0, 40);
    return url.endsWith('/' + id) && /^Bearer e30\./.test(o.headers.Authorization) ? J(200, { fields: { uid: { stringValue: owner }, endpoint: { stringValue: sub.endpoint } } }) : J(404, {});
  }
  if (url.includes('/my-day-feeds/')) {
    if (o.headers.Authorization !== 'Bearer token for https://www.googleapis.com/auth/datastore') return J(403, {});
    if (F.down) return J(503, {});
    const [id, q = ''] = url.split('/my-day-feeds/')[1].split('?');
    if (o.method === 'DELETE' && q && decodeURIComponent(q.split('=')[1] || '') !== String(F.times.get(id))) return J(400, { error: { status: 'FAILED_PRECONDITION' } });
    if (o.method === 'PATCH') { F.docs.set(id, JSON.parse(o.body).fields); F.times.set(id, 't' + (++F.n)); return J(200, {}); }
    if (o.method === 'DELETE') { F.deleted.push(id); return F.docs.delete(id) ? J(200, {}) : J(404, {}); }
    return F.docs.has(id) ? J(200, { fields: F.docs.get(id), updateTime: F.times.get(id) }) : J(404, { error: {} });
  }
  if (url.includes('/hub-members/')) return o.headers.Authorization === 'Bearer ' + member ? J(200, { fields: {} }) : J(403, {});
  throw new Error('unexpected ' + url);
};
const call = async (method, body, headers = {}, more = {}) => { const out = { headers: {} }; const res = { status(c) { out.code = c; return this; }, json(o) { out.body = o; return this; }, send(t) { out.text = t; return this; }, setHeader(k, v) { out.headers[k.toLowerCase()] = v; } }; await handler({ method, body, headers, ...more }, res); return out; };
const real = Date.now; const at = t => { Date.now = () => t; };
const T0 = Date.UTC(2026, 11, 15, 17, 0), MIN = 60000; at(T0);
const message = { title: '1:00 PM Phys Rehab', body: 'Sanzari Suite 202, 1h. Starts in 10 min', section: 'myday', tag: 'case-1' };

console.log('== Sealed on the phone');
const sealed = await box.seal(sub, message), raw = Buffer.from(sealed, 'base64url'), opened = open(raw);
ok(JSON.stringify(JSON.parse(opened.text)) === JSON.stringify(message), 'only the phone can open it, and reads what was written', opened);
ok(opened.rs === 4096 && opened.idlen === 65 && opened.mark === 2, 'one record, marked as the last one', opened);
ok((await box.seal(sub, { ...message, body: 'x' })).length === sealed.length, 'a short and a long message have the same size');
ok(!raw.toString('latin1').includes('Sanzari') && !sealed.includes('Sanzari'), 'the place can’t be read in it');
const c = { at: T0 + 20 * MIN };
ok(box.alertAt(c, 10, T0).lead === 10 && box.alertAt(c, 30, T0).lead === 15 && box.alertAt({ at: T0 + 3 * MIN }, 10, T0) === null, 'added late, it takes the next shorter time that fits; too late, none');

console.log('== Set');
const item = { label: L1, at: T0 + 50 * MIN, until: T0 + 60 * MIN, sealed };
ok((await call('GET')).body.ready === true && G.made === 1, 'says it is set up, and the first ask made the queue');
const asked = G.asked; await call('GET'); await call('GET'); ok(G.asked === asked, 'asked again at once, it remembers');
const r1 = await call('POST', { kind: 'set', endpoint: sub.endpoint, items: [item] });
const [held] = [...queue.values()];
ok(r1.code === 200 && r1.body.set.join() === L1 && queue.has(L1) && r1.body.failed.length === 0, 'held under the label the phone made', r1);
ok(held.to === 'https://interp-six.vercel.app/api/my-day' && held.at === item.at && held.method === 'POST' && held.type === 'application/json', 'Google brings it back to the Hub at that minute', held);
ok(!JSON.stringify([...queue.values()]).match(/Sanzari|Rehab/), 'what Google holds has no unit and no place');
const bad = await call('POST', { kind: 'set', endpoint: sub.endpoint, items: [{ ...item, at: T0 + 30 * 864e5, until: T0 + 30 * 864e5 }, { ...item, sealed: 'Sanzari Suite 202' }, { ...item, until: item.at - 1 }, null, { ...item, label: 'a,b' }, { ...item, label: [L1] }] });
ok(bad.body.set.length === 0 && bad.body.failed.length === 6 && queue.size === 1, 'too far ahead, not sealed, ends before it starts, no real label: refused', bad);
ok((await call('POST', { kind: 'set', endpoint: 'https://evil.example.com/x', items: [item] })).code === 400, 'only real push services');
ok((await call('POST', { kind: 'set', endpoint: sub.endpoint, items: [item] })).body.set.join() === L1 && queue.size === 1, 'asked twice (an answer that got lost), it is one alert');
G.down = 500; const down = await call('POST', { kind: 'set', endpoint: sub.endpoint, items: [{ ...item, label: '9'.repeat(32) }] }); G.down = 0;
ok(down.body.failed.length === 1 && !down.body.set.length, 'Google down: said as failed, so the phone tries again', down);

console.log('== Due');
const due = JSON.parse(held.body);
at(item.at - 5 * MIN); ok((await call('POST', due)).code === 403 && !pushes.length, 'not before its time');
at(item.at + 2000);
ok((await call('POST', { ...due, endpoint: 'https://web.push.apple.com/other' })).code === 403 && (await call('POST', { ...due, sig: undefined })).code === 403 && (await call('POST', { ...due, until: due.until + 9e7 })).code === 403 && !pushes.length, 'changed in any way, it is refused');
const sent = await call('POST', due);
ok(sent.code === 200 && sent.body.ok && pushes.length === 1 && JSON.parse(open(pushes[0].body).text).title === message.title, 'at its time the phone gets it', sent);
ok(/^vapid /.test(pushes[0].headers.Authorization) && pushes[0].headers['Content-Encoding'] === 'aes128gcm' && +pushes[0].headers.TTL <= 600, 'signed as the Hub, and dropped once the case has started', pushes[0].headers);
pushStatus = 503; ok((await call('POST', due)).code === 502, 'the push service is busy: Google is asked to try again');
pushStatus = 410; ok((await call('POST', due)).code === 200, 'a phone that is gone: no retry'); pushStatus = 201;
at(due.until + 20 * MIN); const k = pushes.length; ok((await call('POST', due)).body.skipped === 'late' && pushes.length === k, 'long after the case began: nothing is sent');
at(T0);

console.log('== Cancel');
await call('POST', { kind: 'set', endpoint: sub.endpoint, items: [{ ...item, label: L2 }] });
const none = [];
for (const labels of [undefined, [], [''], ['x'], 'all', [null], ['1'.repeat(31)], [L1 + ',']]) none.push((await call('POST', { kind: 'cancel', labels })).code);
ok(none.every(c => c === 400) && queue.size === 2, 'an empty or odd label is refused', none);
ok((await call('POST', { kind: 'cancel', labels: [L1] })).body.done.join() === L1 && queue.size === 1 && queue.has(L2), 'by its label it is gone, and only it');
ok((await call('POST', { kind: 'cancel', labels: [L1] })).code === 200, 'gone already counts as done');
G.down = 503; ok((await call('POST', { kind: 'cancel', labels: ['4'.repeat(32)] })).code === 502, 'Google refuses: said so, and the phone asks again'); G.down = 0;

console.log('== A locked Hub');
locked = true; at(T0 + 2 * MIN);
const set = { kind: 'set', endpoint: sub.endpoint, items: [{ ...item, label: '5'.repeat(32) }] };
ok((await call('POST', set)).code === 401 && (await call('POST', { kind: 'cancel', labels: [L2] })).code === 401 && queue.size === 1, 'a stranger can set and cancel nothing');
const mate = await call('POST', set, { authorization: 'Bearer ' + member });
ok(mate.code === 200 && mate.body.set.length === 1, 'a teammate can, to their own phone', mate);
owner = 'ben'; const size = queue.size;
ok((await call('POST', set, { authorization: 'Bearer ' + member })).code === 403 && queue.size === size, 'and never to a teammate’s phone'); owner = 'ana';
ok((await call('POST', { ...set, endpoint: 'https://web.push.apple.com/unknown' }, { authorization: 'Bearer ' + member })).code === 403, 'or to one that never signed up');
used = 119; const over = await call('POST', { ...set, items: [1, 2].map(x => ({ ...item, label: String(x + 5).repeat(32) })) }, { authorization: 'Bearer ' + member });
ok(over.code === 429 && over.body.left === 1 && queue.size === size, 'one phone can’t set more than 120 in a day, and it is told how many still fit', over);
ok(used === 119 && (await call('POST', { ...set, items: [{ ...item, label: '7'.repeat(32) }] }, { authorization: 'Bearer ' + member })).code === 200 && used === 120, 'what was refused doesn’t count: one more still fits', used); used = 0; queue.delete('7'.repeat(32));
at(item.at); const before = pushes.length;
ok((await call('POST', JSON.parse([...queue.values()].pop().body))).code === 200 && pushes.length === before + 1, 'and Google’s timer, which has no sign-in, gets through on our signature');
locked = false; at(T0 + 10 * MIN);

console.log('== Not set up');
const fresh = async () => { forgetTimer(); forgetServiceToken(); const g = await call('GET'), p = await call('POST', { kind: 'set', endpoint: sub.endpoint, items: [{ ...item, label: '8'.repeat(32) }] }); return [g.body.ready, g.body.step, p.code, p.body.error].join(' '); };
G.api = false; const a = await fresh(); G.api = true; G.role = false; const b = await fresh(); G.role = true;
ok(a === 'false api 503 not_set_up' && b === 'false role 503 not_set_up', 'says which of the two steps is missing: the API, or the role', [a, b]);
delete process.env.FIREBASE_SERVICE_ACCOUNT; const l = await fresh(); process.env.FIREBASE_SERVICE_ACCOUNT = SA;
ok(l === 'false login 503 not_set_up', 'or the key itself', l);
G.down = 503; forgetTimer(); const gone = await call('GET'); G.down = 0;
ok(gone.code === 503 && gone.body.ready === undefined, 'Google not answering is not called "not set up"', gone);
G.api = false; forgetTimer(); await call('GET'); G.api = true; at(T0 + 11 * MIN); ok((await call('GET')).body.ready === true, 'once it is turned on, it is noticed within a minute');
ok([...G.scopes].includes('https://www.googleapis.com/auth/cloud-tasks') && ![...G.scopes].some(x => /cloud-platform/.test(x)), 'the sign-in is for the timer alone, not the whole Google project', [...G.scopes]);
ok((await call('POST', { kind: 'nope' })).code === 400 && (await call('PUT')).code === 405, 'anything else is refused');
console.log('== The calendar that updates itself');
const B = T0 + 20 * MIN; at(B); locked = true;
const TOK = crypto.randomBytes(32).toString('base64url'), M = { authorization: 'Bearer ' + member };
const feedGet = (t, method = 'GET') => call(method, undefined, {}, { url: '/api/my-day?feed=' + t, query: { feed: t } });
const cases = [
  { id: 'a1b2c3d4e5f60718', at: T0 + 60 * MIN, mins: 60, unit: 'Phys Rehab', place: 'Sanzari Suite 202', provider: 'Dr. Onorati', name: 'x', note: '  Bring the tablet;  family meeting, 2nd floor\r\n\r\n\r\n\n Check in at desk\u0007 \\ok  ' },
  { id: '0011223344556677', at: T0 + 26 * 60 * MIN, mins: 90, unit: 'Pediatría', place: 'Clínica de Hematología y Oncología Pediátrica, Edificio Sanzari, Piso 2, Suite 202', provider: 'Bed 4412' },
  { id: 'not an id!', at: T0, mins: 30, unit: 'bad' }, { id: 'ffffffffffffffff', at: T0 + 500 * 24 * 60 * MIN, mins: 30, unit: 'too far' },
  { id: 'eeeeeeeeeeeeeeee', at: T0 + 2 * MIN, mins: 30, unit: 'Line\r\nBREAK:x', place: 'a;b,c\\d', note: 'x'.repeat(900) }];
ok((await call('POST', { kind: 'feed', token: TOK, cases })).code === 401 && F.docs.size === 0, 'a stranger can’t keep a list');
const kept = await call('POST', { kind: 'feed', token: TOK, cases }, M);
const doc = [...F.docs.entries()][0], stored = doc && JSON.parse(doc[1].cases.stringValue);
ok(kept.code === 200 && kept.body.kept === 3 && F.docs.size === 1, 'a teammate keeps their list; bad ids and cases over 400 days ahead are dropped', kept);
ok(doc && /^[0-9a-f]{64}$/.test(doc[0]) && !doc[0].includes(TOK) && !JSON.stringify(doc).includes(TOK), 'the server keeps only a hash of the private link, never the link', doc && doc[0]);
ok(stored && stored.every(c => Object.keys(c).join() === 'id,at,mins,unit,place,provider,note') && stored.find(c => c.id === 'a1b2c3d4e5f60718').provider === 'Dr. Onorati' && !/4412|"name"/.test(JSON.stringify(stored)) && stored.find(c => c.id === '0011223344556677').provider === '', 'only id, time, length, unit, place, provider and the note are kept, nothing else a phone sends; a provider with a number in it is dropped', stored);
const noteOf = id => (stored.find(c => c.id === id) || {}).note;
ok(stored && noteOf('a1b2c3d4e5f60718') === 'Bring the tablet; family meeting, 2nd floor\n\nCheck in at desk \\ok' && noteOf('0011223344556677') === '' && noteOf('eeeeeeeeeeeeeeee').length === 500, 'the note keeps its line breaks (two at most), loses stray spaces and control characters, and stops at 500', stored && stored.map(c => c.note.slice(0, 80)));
ok((await call('POST', { kind: 'feed', token: 'short', cases }, M)).code === 400 && (await call('POST', { kind: 'feed', token: TOK, cases: 'x' }, M)).code === 400, 'a malformed link or list is refused');
const cal = await feedGet(TOK), text = cal.text || '', te = new TextEncoder();
ok(cal.code === 200 && /^text\/calendar/.test(cal.headers['content-type']) && /no-store/.test(cal.headers['cache-control']) && /^BEGIN:VCALENDAR\r\n/.test(text) && /END:VCALENDAR\r\n$/.test(text), 'the link, with no sign-in, answers a calendar that isn’t cached', cal.headers);
ok((text.match(/BEGIN:VEVENT/g) || []).length === 3 && /X-WR-CALNAME:My Day/.test(text) && /REFRESH-INTERVAL;VALUE=DURATION:PT15M/.test(text), 'three events, a calendar named My Day, asking for a check every 15 minutes');
ok(/UID:myday-a1b2c3d4e5f60718@interp-six\.vercel\.app\r\nDTSTAMP:20261215T172000Z\r\nDTSTART;TZID=America\/New_York:20261215T130000\r\nDTEND;TZID=America\/New_York:20261215T140000\r\nSUMMARY:Phys Rehab · Dr. Onorati\r\nLOCATION:Sanzari Suite 202/.test(text), 'each case: the same id each time (so an edit replaces it), New York times (no extra GMT line on iPhone), unit with its provider, and place', text.slice(0, 900));
ok((text.match(/Onorati/g) || []).length === 1 && !/VALARM/.test(text) && /Not the official HMH schedule/.test(text.replace(/\r\n /g, '')), 'the provider in the title and nowhere else, no alarm of its own, says it is not the official schedule');
{ const at = Date.UTC(2026, 6, 4, 13, 30), mid = Date.UTC(2026, 11, 18, 4, 30), cal2 = feedCalendar([{ id: 'x', at, mins: 45, unit: 'GI', place: '' }, { id: 'y', at: mid, mins: 30, unit: 'ED', place: '' }], at);
  ok(/DTSTART;TZID=America\/New_York:20260704T093000\r\nDTEND;TZID=America\/New_York:20260704T101500\r\n/.test(cal2) && /DTSTART;TZID=America\/New_York:20261217T233000\r\n/.test(cal2) && /BEGIN:VTIMEZONE\r\nTZID:America\/New_York\r\n[\s\S]*TZOFFSETTO:-0400[\s\S]*BYMONTH=3;BYDAY=2SU[\s\S]*TZOFFSETTO:-0500[\s\S]*BYMONTH=11;BYDAY=1SU[\s\S]*END:VTIMEZONE\r\n/.test(cal2) && !/DTSTART:\d/.test(cal2.split('END:VTIMEZONE')[1]) && /X-WR-TIMEZONE:America\/New_York/.test(cal2), 'summer time is 4 hours behind UTC, a late case lands on the right day, and the calendar carries New York’s daylight-time rules', cal2.slice(0, 1400)); }
{ const first = Date.UTC(2026, 10, 1, 5, 30), second = Date.UTC(2026, 10, 1, 6, 30), cal3 = feedCalendar([{ id: 'x', at: first, mins: 20, unit: 'A', place: '' }, { id: 'y', at: second, mins: 20, unit: 'B', place: '' }, { id: 'w', at: Date.UTC(2026, 10, 1, 7, 30), mins: 20, unit: 'C', place: '' }], first);
  ok(/DTSTART:20261101T053000Z\r\nDTEND:20261101T055000Z\r\n/.test(cal3) && /DTSTART:20261101T063000Z\r\n/.test(cal3) && /DTSTART;TZID=America\/New_York:20261101T023000\r\n/.test(cal3), 'the hour that happens twice when the clocks go back goes in UTC, so neither 1:30 is misread; 2:30 is New York time again', cal3.split('END:VTIMEZONE')[1]); }
ok(/SUMMARY:GI\r\n/.test(feedCalendar([{ id: 'x', at: T0, mins: 30, unit: 'GI', place: '', provider: '' }], T0)), 'a case with no provider is its unit alone');
ok(text.split('\r\n').every(l => te.encode(l).length <= 75) && text.replace(/\r\n /g, '').includes('LOCATION:Clínica de Hematología y Oncología Pediátrica\\, Edificio Sanzari\\, Piso 2\\, Suite 202'), 'accented letters: every line 75 bytes or less, and it unfolds to the place as written');
ok(/SUMMARY:Line BREAK:x\r\n/.test(text) && text.includes('LOCATION:a\\;b\\,c\\\\d') && /SUMMARY:ICU\\; 4th\r\n/.test(feedCalendar([{ id: 'x', at: T0, mins: 30, unit: 'ICU; 4th', place: '' }], T0)) && !/\r\nBREAK:x/.test(text), 'a line break typed in a field can’t start a line of its own; ; , and \\ are escaped');
{ const flat = text.replace(/\r\n /g, '');
  ok(flat.includes('DESCRIPTION:Bring the tablet\\; family meeting\\, 2nd floor\\n\\nCheck in at desk \\\\ok\\n\\nYour own reminder from the Interpreter Hub. Not the official HMH schedule.\r\n'), 'the note is the event’s Details, line breaks as \\n, ; , and \\ escaped, the reminder line after it', flat.slice(0, 1200));
  ok(flat.includes('SUMMARY:Pediatría\r\nLOCATION:Clínica de Hematología y Oncología Pediátrica\\, Edificio Sanzari\\, Piso 2\\, Suite 202\r\nDESCRIPTION:Your own reminder from the Interpreter Hub. Not the official HMH schedule.\r\n'), 'a case with no note keeps the Details it had');
  ok(flat.includes('DESCRIPTION:' + 'x'.repeat(500) + '\\n\\nYour own') && !flat.includes('x'.repeat(501)), 'a long note stops at 500 letters'); }
const empty = await feedGet(crypto.randomBytes(32).toString('base64url')), junk = await feedGet('../../etc');
ok(empty.code === 200 && !/VEVENT/.test(empty.text) && junk.code === 200 && !/VEVENT/.test(junk.text), 'an unknown or made-up link gives an empty calendar: no hint whether it ever existed');
ok((await feedGet(TOK, 'HEAD')).text === '', 'a HEAD gets the headers only');
const n0 = F.docs.size; await call('POST', { kind: 'feed', token: TOK, cases: cases.slice(1, 2) }, M);
ok(F.docs.size === n0 && ((await feedGet(TOK)).text.match(/BEGIN:VEVENT/g) || []).length === 1, 'a new list replaces the old one');
F.down = true; const dn = await feedGet(TOK); F.down = false;
ok(dn.code === 503, 'the database not answering is an error, not an empty calendar (Calendar keeps what it had)', dn.code);
await call('POST', { kind: 'feed', token: TOK, alert: 10, cases }, M); const rung = (await feedGet(TOK)).text;
const unf = rung.replace(/\r\n /g, '');
ok((unf.match(/BEGIN:VALARM\r\nACTION:DISPLAY\r\n/g) || []).length === 3 && (unf.match(/TRIGGER:-PT10M\r\nEND:VALARM\r\nEND:VEVENT/g) || []).length === 3 && unf.includes('DESCRIPTION:Phys Rehab\\, Sanzari Suite 202\r\nTRIGGER') && (unf.match(/BEGIN:VALARM[^]*?END:VALARM/g) || []).every(a => !/Bring the tablet|xxxx/.test(a)), 'a Calendar alert the person picked: one per case, 10 minutes before, naming unit and place, never the note', unf.slice(0, 1400));
const alarmIds = (unf.match(/BEGIN:VALARM[^]*?END:VALARM/g) || []).map(a => [(a.match(/\r\nUID:(\S+)\r\n/) || [])[1], (a.match(/\r\nX-WR-ALARMUID:(\S+)\r\n/) || [])[1]]);
await call('POST', { kind: 'feed', token: TOK, alert: 10, cases }, M);
const again = ((await feedGet(TOK)).text.replace(/\r\n /g, '').match(/BEGIN:VALARM[^]*?END:VALARM/g) || []).map(a => (a.match(/\r\nUID:(\S+)\r\n/) || [])[1]);
ok(alarmIds.length === 3 && alarmIds.every(([u, x]) => u && u === x && /^myday-alarm-/.test(u)) && new Set(alarmIds.map(([u]) => u)).size === 3 && JSON.stringify(again) === JSON.stringify(alarmIds.map(([u]) => u)), 'each alarm has its own ID, Apple-style (UID and X-WR-ALARMUID), the same on every send, so a refresh keeps the same alarm', JSON.stringify([alarmIds, again]));
await call('POST', { kind: 'feed', token: TOK, alert: 7, cases }, M);
ok(!/VALARM/.test((await feedGet(TOK)).text), 'any other number means no alert');
used = 400; ok((await call('POST', { kind: 'feed', token: TOK, cases }, M)).code === 429, 'one person can’t send more than 400 lists in a day'); used = 0;
ok((await call('POST', { kind: 'feed-stop', token: TOK }, M)).code === 200 && F.docs.size === 0 && !/VEVENT/.test((await feedGet(TOK)).text), 'Stop deletes the list, and the link gives nothing after');
ok((await call('POST', { kind: 'feed-stop', token: TOK }, M)).code === 200, 'stopping twice is fine');
await call('POST', { kind: 'feed', token: TOK, cases }, M); at(B + 46 * 24 * 60 * MIN);
const old = await feedGet(TOK);
ok(!/VEVENT/.test(old.text) && F.docs.size === 0, 'a list untouched for 45 days is deleted the next time it is read');
at(B); await call('POST', { kind: 'feed', token: TOK, cases }, M); at(B + 46 * 24 * 60 * MIN);
{ const real = globalThis.fetch; globalThis.fetch = async (u, o = {}) => { if (String(u).includes('/my-day-feeds/') && o.method === 'DELETE') { at(B + 46 * 24 * 60 * MIN); await handler({ method: 'POST', headers: M, body: { kind: 'feed', token: TOK, cases } }, { status() { return this; }, json() { return this; }, setHeader() {} }); } return real(u, o); };
  await feedGet(TOK); globalThis.fetch = real; }
ok(F.docs.size === 1, 'but a list saved again between that read and the delete is kept');
at(B); delete process.env.VAPID_PRIVATE_KEY; const nk = await call('POST', { kind: 'feed', token: TOK, cases }, M); process.env.VAPID_PRIVATE_KEY = KEYS.privateKey;
ok(nk.code === 200, 'the calendar works without the notification keys or the timer', nk);
delete process.env.FIREBASE_SERVICE_ACCOUNT; forgetServiceToken(); const nl = await call('POST', { kind: 'feed', token: TOK, cases }, M), ng = await feedGet(TOK); process.env.FIREBASE_SERVICE_ACCOUNT = SA;
ok(nl.code === 503 && nl.body.error === 'not_set_up' && ng.code === 503, 'with no server key: says so, and never an empty calendar', [nl, ng.code]);
// The temporary practice calendar (2026-12-21): eight ways to write an alert.
{ const S = '20261222T2300Z', t0 = Date.UTC(2026, 11, 22, 23), get = async (q, method = 'GET') => { const r = { h: {}, status(c) { r.code = c; return r; }, setHeader(k, v) { r.h[k.toLowerCase()] = v; }, send(b) { r.text = b; return r; }, json(b) { r.body = b; return r; } }; await handler({ method, query: { practice: q }, url: '/api/my-day?practice=' + q, headers: {} }, r); return r; };
  const before = practiceCalendar(S, t0 - 180 * MIN), during = practiceCalendar(S, t0 - 60 * MIN), ev = t => t.replace(/\r\n /g, '').match(/BEGIN:VEVENT[^]*?END:VEVENT\r\n/g) || [];
  const e = ev(during), real1 = ev(feedCalendar([{ id: `practice-${S}-1`, at: t0, mins: 5, unit: 'Test 1 of 8', place: 'Practice only', provider: '', note: '' }], t0 - 24 * 60 * MIN, 5));
  ok(ev(before).length === 7 && e.length === 8 && !/Test 8/.test(before), 'practice: seven events at first, the eighth joins 90 minutes before the first', [ev(before).length, e.length]);
  ok(e.every((x, i) => x.includes(`SUMMARY:Test ${i + 1} of 8\r\n`) && (x.match(/BEGIN:VALARM/g) || []).length === 1 && /END:VALARM\r\nEND:VEVENT\r\n$/.test(x)), 'practice: numbered in order, one alert each');
  ok(e[0] === real1[0] && e[7] && e[7].replace(/-8@/g, '-1@').replace('Test 8', 'Test 1').replace('Test 8', 'Test 1').replace('183500', '180000').replace('184000', '180500') === e[0], 'practice: 1 and 8 are written exactly as the real feed writes them', [e[0], real1[0]]);
  ok(!/ALARMUID|UID:myday-alarm/.test(e[1] + e[2] + e[3] + e[6]) && /ACTION:AUDIO\r\nATTACH;VALUE=URI:Chord\r\nTRIGGER:-PT5M/.test(e[2]) && /TRIGGER;VALUE=DATE-TIME:20261222T231000Z/.test(e[3]) && /DTSTART:20261222T232000Z\r\nDTEND:20261222T232500Z/.test(e[4]) && /LAST-MODIFIED:20261222T220000Z/.test(e[5]) && !/LOCATION|Your own/.test(e[6]) && /DESCRIPTION:Reminder/.test(e[6]), 'practice: 2 to 7 each differ as listed', e);
  ok(ev(practiceCalendar(S, t0)).every((x, i) => i === 5 || x === e[i]), 'practice: read again, only 6 looks changed');
  ok(during.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75) && /X-WR-CALNAME:My Day practice\r\n/.test(during), 'practice: lines folded, a name of its own');
  const n = F.docs.size, g = await get(S), bad = await get('hello');
  ok(g.code === 200 && /^text\/calendar/.test(g.h['content-type']) && /no-store/.test(g.h['cache-control']) && bad.code === 200 && !/VEVENT/.test(bad.text) && (await get(S, 'HEAD')).text === '' && F.docs.size === n, 'practice: answers a calendar, a bad time gives an empty one, nothing kept', [g.code, bad.code]); }
locked = false;
Date.now = real;
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
