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
const { default: handler } = await import(ROOT + '/api/my-day.js');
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
  if (url.includes('/hub-members/')) return o.headers.Authorization === 'Bearer ' + member ? J(200, { fields: {} }) : J(403, {});
  throw new Error('unexpected ' + url);
};
const call = async (method, body, headers = {}) => { const out = {}; const res = { status(c) { out.code = c; return this; }, json(o) { out.body = o; return this; }, setHeader() {} }; await handler({ method, body, headers }, res); return out; };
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
used = 119; ok((await call('POST', { ...set, items: [1, 2].map(x => ({ ...item, label: String(x + 5).repeat(32) })) }, { authorization: 'Bearer ' + member })).code === 429 && queue.size === size, 'one phone can’t set more than 120 in a day'); used = 0;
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
Date.now = real;
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
