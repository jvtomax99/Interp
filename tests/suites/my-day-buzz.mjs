// My Day's 1 to 4 buzzes (sw.js, 'push'; docs/features/my-day.md), in the service
// worker's own code with the phone faked: an iPhone, which takes no pattern,
// and Chrome, which does. No browser. What a real iPhone feels like is not
// something this can say.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import vm from 'node:vm';
const ROOT = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(ROOT + '/sw.js', 'utf8');
let fails = 0; const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (!c && d !== undefined ? ' ' + JSON.stringify(d).slice(0, 500) : '')); if (!c) fails++; };

function phone({ pattern = false, stuck = false } = {}) {
  const on = {}, shown = [], waits = []; let list = [], open = false, badge = null, during = null;
  class Notification {} if (pattern) Notification.prototype.vibrate = null;
  const self = { location: { origin: 'https://hub.test' }, addEventListener: (k, f) => { on[k] = f; }, navigator: { setAppBadge: async n => { badge = n; }, clearAppBadge: async () => { badge = 0; } },
    clients: { matchAll: async () => open ? [{ visibilityState: 'visible', focus() {}, postMessage() {} }] : [], openWindow: async () => {} },
    registration: { getNotifications: async () => list.slice(),
      showNotification: async (title, o) => { const n = { title, ...o, close() { if (!stuck) list = list.filter(x => x !== n); } }; shown.push(n); list.push(n); } } };
  vm.runInNewContext(SRC, { self, Notification, caches: {}, URL, Set, Promise, Date, JSON, console, setTimeout: (f, ms) => { waits.push(ms); if (during) during(waits.length); setImmediate(f); } });
  const fire = async (kind, e) => { let p; on[kind]({ ...e, waitUntil: x => { p = x; } }); await p; };
  return { shown, waits, get list() { return list; }, get badge() { return badge; }, set open(v) { open = v; }, set during(f) { during = f; },
    push: d => fire('push', { data: { json: () => d } }), tap: n => fire('notificationclick', { notification: n }) };
}
const alert = { title: '1:00 PM Phys Rehab', body: 'Sanzari, 1h. Starts in 10 min', section: 'myday', tag: 'case-1', buzz: 4 };

console.log('== iPhone');
let p = phone(); await p.push(alert);
ok(p.shown.length === 4 && p.waits.join() === '2000,2000,2000', 'the alert comes 4 times, 2 seconds apart', [p.shown.length, p.waits]);
ok(new Set(p.shown.map(n => n.tag)).size === 4 && p.shown.every(n => n.title === alert.title && n.body === alert.body), 'each the same words under a tag of its own', p.shown.map(n => n.tag));
ok(p.list.length === 1 && p.badge === 1, 'one is left, and the icon counts 1', [p.list.length, p.badge]);
await p.push({ ...alert, tag: 'case-2' }); ok(p.list.length === 2, 'another case’s alert is left alone', p.list.map(n => n.tag));
for (const n of [1, 2, 3]) { p = phone(); await p.push({ ...alert, buzz: n }); ok(p.shown.length === n && p.list.length === 1, n + ' picked: ' + n, p.shown.length); }
p = phone({ stuck: true }); await p.push(alert); ok(p.shown.length === 4, 'a phone that won’t close the extras still gets its 4');

console.log('== Stopping it');
p = phone(); p.during = n => { if (n === 2) p.tap(p.list[p.list.length - 1]); }; await p.push(alert);
ok(p.shown.length === 2, 'tapped after the second: no more', p.shown.length);
p.during = null; await p.push(alert); ok(p.shown.length === 6, 'and the next alert has its 4 again', p.shown.length);
p = phone(); p.open = true; await p.push(alert); ok(p.shown.length === 1, 'with the Hub open in front of you, once');

console.log('== Everything else');
for (const [what, d] of [['My Day with no number', { ...alert, buzz: undefined }], ['Team Chat', { title: 'Ana', body: 'Hi', section: 'chat', tag: 'chat-1' }], ['a chat message that asks for 4', { title: 'Ana', body: 'Hi', section: 'chat', tag: 'chat-1', buzz: 4 }], ['a number past 4', { ...alert, buzz: 400 }], ['not a number', { ...alert, buzz: '4' }]]) {
  p = phone(); await p.push(d); ok(p.shown.length === 1 && !p.shown[0].vibrate && !p.waits.length, what + ': once', p.shown.length);
}
console.log('== Chrome');
p = phone({ pattern: true }); await p.push(alert);
ok(p.shown.length === 1 && p.shown[0].vibrate.filter((x, i) => i % 2 === 0).length === 4, 'one notification, with a pattern of 4', p.shown[0]);
await p.push({ ...alert, tag: 'case-2', buzz: 2 }); ok(p.shown[1].vibrate.join() === '400,200,400', 'a pattern of 2', p.shown[1].vibrate);
await p.push({ title: 'Ana', body: 'Hi', section: 'chat', tag: 'chat-1' }); ok(!p.shown[2].vibrate, 'and none for Team Chat');
console.log('== Your day on the Lock Screen (one notification, kept up to date)');
const morning = { title: 'Today: 3 cases', body: '9:00 AM GI\n1:00 PM Phys Rehab\n3:00 PM Oncology', section: 'myday', tag: 'day-2026-12-16', day: '2026-12-16' };
const update = { title: 'Today: 2 cases left', body: '1:00 PM Phys Rehab\n3:00 PM Oncology', section: 'myday', tag: 'day-2026-12-16', day: '2026-12-16', quiet: true };
p = phone(); await p.push(alert); await p.push(morning);
const shownAs = t => p.shown.find(n => n.title === t);
ok(p.list.length === 2 && !shownAs('Today: 3 cases').silent && shownAs('Today: 3 cases').renotify === true, 'the morning one comes with its sound, beside a case alert', shownAs('Today: 3 cases'));
await p.push(update);
ok(p.list.length === 2 && p.list.some(n => n.title === 'Today: 2 cases left') && !p.list.some(n => n.title === 'Today: 3 cases'), 'an update replaces it, found by its day (iPhone ignores the tag); the case alert stays', p.list.map(n => n.title));
ok(shownAs('Today: 2 cases left').silent === true && shownAs('Today: 2 cases left').renotify === false && !shownAs('Today: 2 cases left').vibrate, 'the update is quiet', shownAs('Today: 2 cases left'));
await p.push({ ...update, title: 'Your day is done', body: '3 cases today. Nothing left.' });
ok(p.list.filter(n => n.data.day).length === 1 && p.list.at(-1).title === 'Your day is done', 'one at a time all day', p.list.map(n => n.title));
await p.push({ ...morning, day: '2026-12-15', tag: 'day-2026-12-15', title: 'Yesterday' }); ok(p.list.filter(n => n.data.day).length === 1 && p.list.at(-1).title === 'Your day is done', 'an earlier day\'s arriving late never covers today\'s', p.list.map(n => n.title));
p = phone(); await p.push({ ...update, due: 2 }); await p.push({ ...morning, due: 1 });
ok(p.list.length === 1 && p.list[0].title === 'Today: 2 cases left' && p.shown[1].silent === true, 'the morning one arriving after an update (a phone that was offline): shown quietly and closed, the update stays', [p.list.map(n => n.title), p.shown[1]]);
p = phone(); await p.push({ ...update, day: '2026-12-15', tag: 'day-2026-12-15', title: 'Your day is done' }); await p.push(alert); await p.push(morning);
ok(p.list.length === 2 && p.list.some(n => n.title === 'Today: 3 cases') && !p.list.some(n => n.title === 'Your day is done'), 'a new day closes yesterday\'s; the case alert stays', p.list.map(n => n.title));
p = phone({ pattern: true }); await p.push(morning); await p.push(update);
ok(p.list.length === 1 && p.shown[1].silent === true && !p.shown[1].vibrate, 'Chrome: replaced and quiet too', p.list.map(n => n.title));
p = phone(); await p.push({ title: 'Ana', body: 'Hi', section: 'chat', day: '2026-12-16', quiet: true }); await p.push({ title: 'Ben', body: 'Yo', section: 'chat', day: '2026-12-16', quiet: true });
ok(p.list.length === 2 && !p.shown.some(n => n.silent), 'only My Day can ask for that: chat messages are never quiet or closed', p.shown);
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
