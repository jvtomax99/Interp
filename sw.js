/* Interpreter Hub service worker
 *
 * Purpose: make the app installable and usable when the connection drops
 * (hospital basements, older wings, elevators).
 *
 * CACHING STRATEGY — this matters:
 *
 * The app page itself uses NETWORK-FIRST. A naive cache-first service worker
 * would mean that every time a new index.html is pushed to GitHub, the team
 * keeps seeing the old version indefinitely. Network-first means the newest
 * version always wins when online. But never at the cost of a white screen:
 * when the whole page hasn't arrived within PAGE_WAIT, the saved copy opens
 * instead, with its own code from the cache (see the fetch handler).
 *
 * Icons and other static files use CACHE-FIRST, since they rarely change and
 * are re-fetched whenever the cache version below is bumped.
 *
 * Firebase traffic (Firestore, Cloud Storage, gstatic) is never intercepted —
 * it is cross-origin and realtime, and caching it would serve stale glossary
 * data or break the live chat listener.
 * IMPORTANT: CACHE_VERSION must change on every deploy that matters. It does
 * by itself: .github/workflows/bump-version.yml moves it after each push to
 * main that changes the app, so never edit the line by hand. Browsers only
 * re-check this file for changes occasionally (less often on an installed
 * PWA that's suspended/resumed rather than freshly loaded), so an unchanged
 * version string here means an unchanged precache — a stale, possibly very
 * old index.html can sit cached indefinitely and get served if the app ever
 * relaunches without a network connection (a real risk in a hospital, per
 * the scenario this cache exists for in the first place).
 */

/* How long the app's page may take to arrive whole before the saved copy
 * opens instead (Jose, 2026-11-08: 3 s of white on every open on hospital
 * Wi-Fi, from his screen recording). Measured with tests/tools/slow-open.cjs. */
const PAGE_WAIT = 1000;
// Pages that opened from the saved copy (their client ids), so their code
// comes from the same saved version, never newer code under an older page.
const fromSaved = new Set();
const CACHE_VERSION = 'interpreter-hub-v439-b1218.1434';
const PRECACHE = [
  './',
  './index.html',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  // The hello wave spirals this out of the hand, so it has to survive a
  // cold offline start like the rest of the chrome.
  './hmh-mark.png',
  // The same mark, trimmed so it centres: the Ask tag on the smiley uses it.
  './hmh-mark-square.png',
  // The memory trainer's lines, so it works offline from the start.
  './memory/lines.json',
  './figures/doctor.webp',
  './figures/nurse.webp',
  './figures/visitor.webp',
  // Dr. Smiley (drSmileyArt in index.html): his picture and the strip of
  // frames his face moves through. On Home, the dock, Ask the Hub and the
  // lock screen, so they must work offline from the start.
  './drsmiley/base.webp',
  './drsmiley/face.webp',
  './drsmiley/brow-l.webp',
  './drsmiley/brow-r.webp',
  // His rank outfits (smileyAccessory in index.html).
  './drsmiley/hat-cap.webp',
  './drsmiley/hat-mirror.webp',
  './drsmiley/hat-grad.webp',
  './pin-icons.js',
  './app.css',
  './guide/topics.js',
  './practice/questions.js',
  './falsefriends/list.js',
  './soundalikes/list.js',
  './dichos/list.js',
  './features/translate.js',
  './features/3d-body.js',
  './features/term-lookup.js',
  './features/voice-check.js',
  './features/smiley-performances.js',
  './features/smiley-engine.js',
  './features/campus.js',
  './features/false-friends.js',
  './features/sound-alikes.js',
  './features/dichos.js',
  './features/classes.js',
  './features/knowledge-brain.js',
  './features/guide-front.js',
  './features/doctor-sheets.js',
  './features/csv.js',
  './features/duplicate-doctors.js',
  './features/backfill.js',
  './features/ask-hub.js',
  './features/credits.js',
  './features/tool-banners.js',
  './features/opening.js',
  './features/account.js',
  './features/account-sync.js',
  './features/photo-adjust.js',
  './features/link-check.js',
  './features/my-day.js',
  // What keeps patient details out of My Day, and the code that reads a
  // schedule. The reader's own files (myday/ocr7/, 7 MB) are saved on first use.
  './myday/guard.js',
  './myday/read.js',
  './myday/scan.js',
  './features/documents.js',
  './home-polish.css',
  './home-polish.js',
  // Icon artwork, pre-cut (see pin-icons.js). About 0.9 MB in all; the
  // sheets these replaced were 9 MB and were cut up again on every launch.
  './pins/home.webp',
  './pins/search.webp',
  './pins/more.webp',
  './pins/all-tools.webp',
  './pins/procedures.webp',
  './pins/tips.webp',
  './pins/templates.webp',
  './pins/contacts.webp',
  './pins/favorites.webp',
  './pins/self-care.webp',
  './pins/locations.webp',
  './pins/infection-control.webp',
  './pins/globe.webp',
  './pins/notes.webp',
  './pins/education.webp',
  './pins/trash.webp',
  './pins/genetics.webp',
  './pins/oncology.webp',
  './pins/hematology.webp',
  './pins/leukemia.webp',
  './pins/cardiology.webp',
  './pins/heart-failure.webp',
  './pins/pediatrics.webp',
  './pins/ent.webp',
  './pins/urology.webp',
  './pins/endocrinology.webp',
  './pins/nephrology.webp',
  './pins/neurology.webp',
  './pins/developmental.webp',
  './pins/pulmonology.webp',
  './pins/orthopedics.webp',
  './pins/infusion.webp',
  './pins/laboratory.webp',
  './pins/pharmacy.webp',
  './pins/medical-terminology.webp',
  './pins/resources.webp',
  './pins/doctor-prep.webp',
  './pins/doctor-directory.webp',
  './pins/providers.webp',
  './pins/find-doctor.webp',
  './pins/medifind.webp',
  './pins/translate.webp',
  './pins/chat.webp',
  './pins/directory.webp',
  './pins/userguide.webp',
  './pins/updates.webp',
  './pins/practice.webp',
  './pins/review.webp',
  './pins/ethics.webp',
  './pins/events.webp',
  './pins/emergency.webp',
  './pins/wave.webp',
  './pins/infectious-disease.webp',
  './pins/dermatology.webp',
  './pins/ophthalmology.webp',
  './pins/surgery-anesthesia.webp',
  './pins/anatomy.webp',
  './manifest.webmanifest',
  // The opening's pavilion (features/opening.js): its still and the loop
  // iPhones play. Kept from the last version's cache on install (below), so
  // a deploy doesn't fetch the 0.7 MB clip again; a new clip gets a new name.
  './opening/pavilion-1.webp',
  './opening/pavilion-1.mp4',
  // Its morning and evening stills; their loops are saved the first time each plays.
  './opening/pavilion-morning-1.webp',
  './opening/pavilion-evening-1.webp',
  // Its music (0.34 MB), carried over the same way.
  './opening/music-1.m4a'
];
// Kept over from the last version's cache: everything in opening/, so no
// deploy fetches a loop again (a new clip gets a new name), and the Dichos
// recordings heard so far (dichos/audio/), so they still play with no signal
// after a deploy (a re-recorded line gets a new name, features/dichos.js),
// and the Classes slides and narration seen so far (classes/<id>/slides and
// audio; a re-recorded clip gets a new name, tests/tools/class-narration.py).
// So are My Day's reader files (myday/ocr7/): 7 MB, and a new version gets a new folder.
// A class's text (class.json) is network-first with the app's code below, so
// it never points at a clip that a newer deploy renamed.
const carryOpening = async cache => {
  for (const k of await caches.keys()) {
    if (k === CACHE_VERSION) continue;
    const old = await caches.open(k);
    for (const req of await old.keys()) {
      if (/^\/(?:opening|myday\/ocr\d+|dichos\/audio|classes\/[\w-]+\/(?:audio|slides))\//.test(new URL(req.url).pathname) && !(await cache.match(req))) {
        const hit = await old.match(req); if (hit) await cache.put(req, hit);
      }
    }
  }
};

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      // Individual failures shouldn't abort the whole install.
      .then(cache => Promise.allSettled(PRECACHE.map(url => url.startsWith('./opening/')
        ? caches.match(url).then(hit => hit ? cache.put(url, hit) : cache.add(url))
        : cache.add(url))).then(() => carryOpening(cache).catch(() => {})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/* A push from the server (api/push.js): Team Chat, new training, a message
 * from the team's owners. Arrives with the app closed. Every push must show a
 * notification (iPhone stops delivering to apps that don't), so even an
 * unreadable one shows something. The app icon's badge counts what's waiting.
 *
 * My Day's alerts alone can buzz 2 to 4 times (d.buzz, the person's own choice,
 * docs/features/my-day.md). Where the browser takes a pattern (Chrome), it is
 * one notification with one. iPhone takes none, so there the alert is shown
 * again every 2 seconds and the one before it is closed. Each has a tag of its
 * own: an iPhone may not buzz for one that replaces another. */
const BUZZ_GAP = 2000;
const answered = new Set();   // alerts tapped while they were still buzzing
const pause = ms => new Promise(r => setTimeout(r, ms));
async function buzzAgain(title, options, times) {
  for (let n = 2; n <= times; n++) {
    await pause(BUZZ_GAP);
    // Tapped, or the Hub is open in front of them: they know.
    if (answered.has(options.tag)) break;
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (open.some(c => c.visibilityState === 'visible')) break;
    const tag = `${options.tag}~${n}`;
    await self.registration.showNotification(title, { ...options, tag });
    for (const x of await self.registration.getNotifications()) if (x.tag !== tag && x.tag.split('~')[0] === options.tag) x.close();
  }
  answered.delete(options.tag);
}
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  const title = d.title || 'Interpreter Hub';
  const options = {
    body: [d.where, d.body].filter(Boolean).join('\n') || 'Something new on the Hub',
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    timestamp: Date.now(),
    data: { section: d.section || 'chat' }
  };
  /* My Day's "Your day on the Lock Screen": one notification a day, replaced
   * through the day. An update comes quiet (d.quiet: no sound, no buzz). iPhone
   * doesn't replace a notification by its tag, so the one before is closed here,
   * found by its day once the new one is up (never zero on screen), and so are
   * earlier days'. One that arrives after a later one (d.due, when it was meant
   * to come; a phone that was offline) is shown quietly and closed at once: a
   * push has to show something, but it never covers the newer one. */
  const day = d.section === 'myday' && typeof d.day === 'string' ? d.day : '';
  const due = day && Number.isFinite(d.due) ? d.due : 0;
  const stamp = day ? Date.now() + '.' + Math.random() : '';
  const later = n => n.data.day > day || (n.data.day === day && (n.data.due || 0) > due);
  let stale = false;
  if (day) options.data = { ...options.data, day, stamp, due };
  if (day && d.quiet) { options.silent = true; options.renotify = false; }
  const times = d.section === 'myday' && d.tag && [2, 3, 4].includes(d.buzz) ? d.buzz : 1;
  const pattern = times > 1 && 'vibrate' in Notification.prototype;
  if (pattern) options.vibrate = Array.from({ length: times * 2 - 1 }, (_, i) => i % 2 ? 200 : 400);
  const mine = () => self.registration.getNotifications().then(list => list.filter(n => n.data && typeof n.data.day === 'string'));
  const checkStale = () => !day ? null : mine().then(list => {
    stale = list.some(later);
    if (stale) Object.assign(options, { silent: true, renotify: false, tag: options.tag + '~late' });
  });
  const closeOlder = () => !day ? null : mine().then(list => {
    for (const n of list) if (stale ? n.data.stamp === stamp : n.data.stamp !== stamp && n.data.day <= day) n.close();
  });
  event.waitUntil(
    Promise.resolve(checkStale())
      .then(() => self.registration.showNotification(title, options))
      .then(closeOlder)
      .then(() => { if (times > 1 && !pattern) return buzzAgain(title, options, times); })
      .then(() => self.registration.getNotifications())
      .then(list => { if (self.navigator && self.navigator.setAppBadge) return self.navigator.setAppBadge(list.length); })
      .catch(() => {})
  );
});

/* The page asks the worker that just took control which build it belongs
 * to (index.html, "Install / offline support"): it reloads only when its own
 * build is another one, so a page served from the cache catches up and a
 * page fetched fresh is left alone. */
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'version?' && event.source) {
    event.source.postMessage({ type: 'sw-version', version: CACHE_VERSION });
  }
});

/* Tapping a notification should bring the already-open app forward rather
 * than opening a second copy of it; with the app closed it opens on the
 * notification's screen (?open=, read at startup in index.html). */
self.addEventListener('notificationclick', event => {
  event.notification.close();
  if ((event.notification.data || {}).section === 'myday') answered.add(String(event.notification.tag || '').split('~')[0]);
  const section = (event.notification.data && event.notification.data.section) || 'chat';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'open-section', section });
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow('./?open=' + encodeURIComponent(section));
    }).then(() => self.registration.getNotifications())
      .then(list => { if (self.navigator && self.navigator.setAppBadge) return list.length ? self.navigator.setAppBadge(list.length) : self.navigator.clearAppBadge(); })
      .catch(() => {})
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;

  // Only handle GETs. Never touch Firestore/Storage writes or realtime streams.
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // let all cross-origin pass through
  // Answers from the Hub's own server are never a saved copy: the first one
  // would keep coming back after it changed ("notifications aren't set up yet").
  if (url.pathname.startsWith('/api/')) return;
  // 3D Body (atlas/) is walled off and caches itself through the browser
  // (vercel.json). Its 33 MB of models must never go through the cache below,
  // which would fetch every one of them again in the background on each visit.
  if (url.pathname.startsWith('/atlas/')) return;
  // Videos (media/) stream from the network in pieces (Range requests, which
  // iPhones need to play and skip). The cache below would hand back the whole
  // 8 MB file instead, so they never go through it.
  if (url.pathname.startsWith('/media/')) return;
  // The opening's loop (opening/): small, so saved whole and played from the
  // saved copy, offline too; the pieces an iPhone asks for (Range) are cut
  // from it here. Never re-fetched in the background: a new clip has a new name.
  if (/^\/opening\/[\w-]+\.(?:mp4|webm)$/.test(url.pathname)) {
    event.respondWith((async () => {
      const key = url.origin + url.pathname;
      let hit = await caches.match(key);
      if (!hit) {
        const res = await fetch(key);
        if (!res || res.status !== 200) return res;
        try { await (await caches.open(CACHE_VERSION)).put(key, res.clone()); } catch (e) {}
        hit = res;
      }
      const range = req.headers.get('range');
      const m = range && /bytes=(\d*)-(\d*)/.exec(range);
      if (!m) return hit;
      const buf = await hit.arrayBuffer(), size = buf.byteLength;
      let start = m[1] ? +m[1] : 0, end = m[2] ? Math.min(+m[2], size - 1) : size - 1;
      if (!m[1] && m[2]) { start = Math.max(0, size - +m[2]); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      return new Response(buf.slice(start, end + 1), { status: 206, headers: {
        'Content-Type': hit.headers.get('Content-Type') || (url.pathname.endsWith('.webm') ? 'video/webm' : 'video/mp4'),
        'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
    })());
    return;
  }

  // My Day's reader (myday/ocr7/, 7 MB): saved the first time it is used, then
  // never fetched again. A new version gets a new folder name.
  if (/^\/myday\/ocr\d+\//.test(url.pathname)) {
    event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.status === 200) { const copy = res.clone(); event.waitUntil(caches.open(CACHE_VERSION).then(c => c.put(req, copy)).catch(() => {})); }
      return res;
    })));
    return;
  }

  const isDocument = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');

  /* The app's page: network-first, but never a long white screen. The whole
   * page has PAGE_WAIT to arrive (not just its first bytes: a slow network
   * often answers at once, then trickles the body). Past that, with a saved
   * copy, the saved copy opens, its code comes from the cache too
   * (fromSaved), and the late page is not written back, so the cache keeps a
   * page and code of one version until the next worker replaces them both.
   * A newer version then shows the next time the app is left and reopened
   * (index.html, "Install / offline support": it never reloads in use). */
  if (isDocument && (url.pathname === '/' || url.pathname === '/index.html')) {
    event.respondWith((async () => {
      let late = false;
      const fresh = fetch(req).then(async res => {
        if (!res || res.status !== 200 || res.type !== 'basic') return res;
        const page = new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
        if (!late) { const copy = page.clone(); caches.open(CACHE_VERSION).then(c => c.put(req, copy)).catch(() => {}); }
        return page;
      });
      fresh.catch(() => {});
      const saved = (await caches.match(req, { ignoreSearch: true })) || (await caches.match('./index.html'));
      if (!saved) return fresh;   // a first visit: nothing saved to open instead
      try {
        return await Promise.race([fresh, new Promise((_, no) => setTimeout(() => no(new Error('slow')), PAGE_WAIT))]);
      } catch (e) {
        late = true;
        if (event.resultingClientId) fromSaved.add(event.resultingClientId);
        return saved;
      }
    })());
    return;
  }

  if (isDocument) {
    // Network-first: always prefer the freshest deployed version.
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || (url.pathname.startsWith('/campus3d/')
          // the campus in 3D never opened online yet: say so in its frame, as the brain does
          ? new Response('<p style="font:16px system-ui;color:#151C2C;background:#c3def6;margin:0;padding:24px;min-height:100vh">Open the campus in 3D once with a connection; after that it works offline.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
          : url.pathname.startsWith('/brain/')
          // The HUMC Brain never opened online yet: say so in its frame,
          // rather than loading the whole app inside it.
          ? new Response('<p style="font:16px system-ui;color:#A4B0CC;background:#02040B;margin:0;padding:24px;min-height:100vh">Open the HUMC Brain once with a connection; after that it works offline.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
          : caches.match('./index.html'))))
    );
    return;
  }

  /* The app's own code beside the page (its styles in app.css, the
   * guide's answers, the practice bank, False Friends, the
   * features moved out to features/, Home behaviour and its styles, the pins wiring): network-first like the
   * page, so a deploy's page and its code always arrive together. As stale-while-revalidate these were
   * one open behind: the first open after a deploy ran the new page with the
   * old Home code. Offline, or the network taking over 3 s: the saved copy. */
  const appCode = /\/(?:app\.css|guide\/topics\.js|practice\/questions\.js|falsefriends\/list\.js|soundalikes\/list\.js|dichos\/list\.js|classes\/(?:list|[\w-]+\/class)\.json|features\/[\w-]+\.js|myday\/(?:guard|read|scan)\.js|home-polish\.(?:js|css)|pin-icons\.js)$/.test(url.pathname);
  // A page that opened from the saved copy runs the saved code beside it.
  if (appCode && fromSaved.has(event.clientId)) {
    event.respondWith(caches.match(req).then(hit => hit || fetch(req)));
    return;
  }
  if (appCode) {
    event.respondWith((async () => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
      network.catch(() => {});
      try {
        return await Promise.race([network, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 3000))]);
      } catch (e) {
        const hit = await caches.match(req);
        return hit || network;
      }
    })());
    return;
  }

  /* Static assets: stale-while-revalidate.
   *
   * This used to be pure cache-first, which meant a replaced image (the hero
   * photo, a logo) kept serving the old file forever unless CACHE_VERSION was
   * bumped — and that's easy to forget on a deploy. Now the cached copy is
   * returned immediately (so it's still instant, and still works offline) while
   * a fresh copy is fetched in the background for next time. Worst case an
   * updated image is one load behind instead of permanently stale. */
  event.respondWith(
    caches.match(req).then(hit => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});
