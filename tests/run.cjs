/* Runs every suite, one after another, and fails if any check fails.

     cd tests && node run.cjs            all suites
     node run.cjs daily-drill guide      just these
     node run.cjs --quick                only the suites that need no browser
                                         (what GitHub runs on every change)
     node run.cjs --shard=2/6            the 2nd of 6 even shares (GitHub runs
                                         the shares side by side, one machine each)
     node run.cjs --shard=2/6 --list     only name that share's suites

   A suite fails when it prints a FAIL line, exits with an error, or prints
   no PASS line at all (it didn't get far enough to check anything).
   Screenshots land in tests/out/ (not kept in git). */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SUITES = [
  ['events-login.mjs',    'Events watcher login (no browser)'],
  ['shards.mjs',          'Shares (no browser): every file in suites/ is listed here, and GitHub\'s shares together run each suite exactly once'],
  ['classes-format.mjs',  'Classes, the format (no browser): every listed class whole, each slide with its picture, clip and both languages, vocabulary and self-check, nothing unused, light enough, no patient details'],
  ['class-words.mjs',     'Classes, the words into the glossary (no browser): the one-time update adds the right words to the class\'s domain, skips any already in the glossary, sets its flag in the same batch, never twice, no doubles, nothing offline'],
  ['deploy-rule.mjs',     'Deploy rule (no browser): only the bump commit deploys, its title matches, nothing the bump skips is deployed'],
  ['sign-in.mjs',         'Email sign-in (no browser): who may ask, the code and its limits, the ticket, the owner keeps the Hub, the mail conversation'],
  ['daily-limit.mjs',     'The daily AI ceiling (no browser): one phone\'s count, the refusal past it, a new day, never blocking when the count can\'t be kept'],
  ['link-check.mjs',      'Check link, the server (no browser, no real internet): opens, moved, not found, couldn\'t tell; private addresses refused, also through a redirect; team only, counted in the daily ceiling'],
  ['push.mjs',            'Notifications (no browser): sealed and signed pushes, who hears about a chat message, owner sends, gone phones'],
  ['my-day-privacy.mjs',  'My Day, the privacy check and the schedule reader (no browser): names asked about, record numbers and rooms refused, only known units and places come out'],
  ['my-day-server.mjs',   'My Day, the alerts\' server half (no browser): sealed on the phone, held by Google Cloud Tasks, sent at its time, which set-up step is missing, only to your own phone, cancelled only by its label, a locked Hub'],
  ['my-day-buzz.mjs',     'My Day, the 1 to 4 buzzes in the service worker (no browser): iPhone and Chrome, one left, stops when tapped, every other notification once'],
  ['my-day-order.mjs',    'My Day, the order of a day\'s lines (no browser): clock order, the fold, the Now line, gaps between the right two cases, clashes, the sums; days written out, and 8,000 made-up ones held to the rules and to the rules written out a second time'],
  ['more-sheet.cjs',      'More, grouped: Study, Doctors, Reference, You; no tabs or domain list; every tool placed; numbers that need you; the settings sheet'],
  ['notifications-screen.cjs', 'More → Notifications: install first on iPhone, off/blocked/on, switches, owners\' Send to the team, ?open= from a notification'],
  ['api-helper.mjs',      'Claude helper (no browser): Term lookup end to end, the retry without a schema, refusals, the routine backup'],
  ['daily-drill.cjs',     'Daily Drill: rounds, levels, score, Home card'],
  ['guide.cjs',           'User Guide: search, answers, Show me'],
  ['destination-labels.cjs', 'Doctor tools: labels, entrances, Back, guide targets'],
  ['doctor-page.cjs',     'Doctor page: header, bento, tabs, terms aloud, glass bar'],
  ['team-terms.cjs',      'Team terms: added and removed one at a time, never sent whole from an old copy'],
  ['doctor-outbox.cjs',   'Kept on the phone: a doctor, a tip and a team term saved with no signal are kept small, shown, counted and sent later beside a teammate\'s changes'],
  ['doctor-merge.cjs',    'Joining duplicate doctors: one transaction from fresh copies; late tips and terms kept, an old bin copy, refused, changed elsewhere, dead Wi-Fi, double taps'],
  ['doctor-list.cjs',     'Doctor list: Recent, Sort by Place / Specialty / A-Z, letter strip'],
  ['provider-where.cjs',  'Provider Pictures: the Where picker, unit, saved record, card'],
  ['journey.cjs',         'End-to-end journey: Ask, briefing, review, offline'],
  ['smiley-gaze.cjs',     'Dr. Smiley: eyes, lean, moods'],
  ['smiley-brows.cjs',    'Dr. Smiley: brows follow, hold, settle'],
  ['smiley-gestures.cjs', 'Dr. Smiley: the five performances'],
  ['smiley-squash.cjs',   'Dr. Smiley: squash and stretch on the spring, Lively only'],
  ['smiley-quiz.cjs',     'Dr. Smiley in a quiz: bounce, wince, streaks, in the dock'],
  ['home-rest.cjs',       'Home decor: petals and heartline loop, badge settles'],
  ['humc-brain.cjs',      'Two brains: his head opens the code brain, the Practice tile your knowledge brain (lit by your record; Practise, Open the card), never linked; one tap still opens Ask; Back and X close it'],
  ['chat-titles.cjs',     'Team Chat titles: Admin by phone, Supervisor by name'],
  ['chat-faces.cjs',      'Team Chat faces follow the account, never a typed name'],
  ['chat-keyboard.cjs',   'Team Chat while typing: the box sits on the keyboard'],
  ['dock-tuck.cjs',       'Tab bar tuck: transform only, same at rest, turns around'],
  ['frame-meter.cjs',     'Smoothness meter: More, timer, stalls, results, saved runs'],
  ['site-front.cjs',      'The front door: link-preview card, canonical address, robots and sitemap, the 404 page, notes not served, a title per screen, Doctor Prep at 16px'],
  ['sound-alikes.cjs',    'Sound-Alikes: Home and tile, a speaker on every word, es-US voice, search, the drill heard not read, the lure counted'],
  ['my-day.cjs',          'My Day: Home card, a case by hand with names and numbers kept out, a made-up screenshot read on the phone, gaps, checks, +15 min, alerts set, moved, cancelled and caught up'],
  ['documents.cjs',       'Documents: More row, cards (thumbnail, language, pages) that take their own tap and open the pages in the photo viewer; search; owner-only Add and Remove; not ticked blank is refused; a real PDF becomes JPEG pages and a record'],
  ['classes.cjs',         'Classes: Home card, More row and tile open the library; first slide, length, Unchecked; Next, Back, keys and swipe; nothing plays untapped; Listen plays the slide\'s clip, Stop and moving on stop it; reading-size text, Spanish marked; 44px taps; sideways fills the screen; Continue; Back retraces'],
  ['dichos.cjs',          'Dichos: the list graded and whole, Home and tile, four groups, es-US speakers, search, the drill offers the trap and counts it'],
  ['voice-check.cjs',     'Voice and mic check: voices, record, speech to text, copy, mic released'],
  ['memory-trainer.cjs',  'Memory trainer: way in, a round with the words hidden, chunks, longer/shorter, notes, flags, leaving'],
  ['pin-burst.cjs',       'Pin burst: plays on a tap, stops when a scroll takes the touch'],
  ['spring-press.cjs',    'Springy press: Practice buttons squash, spring past, settle; flame flickers'],
  ['springs.cjs',         'S5 springs: plain taps settle with no overshoot (tab bar, section panel), the kept list'],
  ['type-tokens.cjs',     'Type tidy: sizes from the ten --fs-* steps, letter spacing from the --tr-* tokens (matching the size), Inter weights 400/500/550/650 (stylesheets read, eight screens measured)'],
  ['corner-scale.cjs',    'Corner scale: every corner is one of the five --r-* sizes, 6 10 14 20 26 (stylesheets and page code read, ten screens measured, phone and desktop)'],
  ['campus-pick.cjs',     'Campus: named badges, tap to pick, card, second tap starts'],
  ['campus-life.cjs',     'Campus life 2: the ambulance and its doors, the lot car, sitters, the flock, pauses, reduced motion'],
  ['glossary-cv.cjs',     'Glossary taps: off-screen cards skip layout; same pixels; Back, a jump and a redraw land where they should'],
  ['campus-depth.cjs',    'Campus depth: sky, town and campus layers; scroll and drag slide the back ones, spring home, never pick'],
  ['campus-3d.cjs',      'Campus in 3D: the button, full screen, your progress by message, See it finished, Practise, the X'],
  ['campus-alive.cjs',    'Campus alive: people about, cranes until painted, lit windows, the paint rising after practice'],
  ['startup-work.cjs',    'Startup: name pen in a worker, no repeat repaint, Home measured before paint'],
  ['glossary-hero.cjs',   'Bold glossary: the colour hero, a long name never breaking a word, ••• tappable, the glass search sticking, cards in the domain colour'],
  ['topbar-name.cjs',     'Top bar: the hospital\'s full name on a computer, "Hackensack UMC" on one line on a phone, bar 45px'],
  ['search-hints.cjs',    'Search hints: every search box\'s hint fits its box at 393 and 360 wide and would end in "..."'],
  ['heading-levels.cjs',  'Heading levels: every screen has one title (h1), first, and no level skipped under it'],
  ['small-picks.cjs',     'Small picks: no dead search bar on False Friends and Recent Updates; a doctor\'s page hides the screen behind it from a screen reader'],
  ['link-check.cjs',      'Check link, in the app: the button in Add / Edit term and on Link Directory rows, the four answers, offline, the tap target, "Use the new address" fills the box and saves nothing'],
  ['stress.cjs',          'Stress: a 45-letter word and a 60-character name stay inside their cards, and each forced failure says something useful'],
  ['opening.cjs',         'The opening (Badge in): a fresh start plays it over a drawn Home, a tap before the badge skips, the tap scans green into Home, nothing left over, not with ?open=, off, the update reload or a computer, Still, More\'s card'],
  ['lanyard-pins.cjs',    'Pins on your lanyard: one per badge, in order, all on screen above the clasp, a new one clicks on and is remembered, a skip keeps its moment, none without badges, Still, the list matches BADGES'],
  ['account.cjs',         'Your account (email sign-in, the phone): email, then the code, a wrong code, the code box after a restart, signed in as the account, the name follows, sign out back to the team, not joined yet'],
  ['account-identity.cjs','Your account, phase E3: Term Review follows the account (the name\'s record joins once, later answer wins, sign out goes back), titles given to an account (typing the name no longer earns it, no run under someone else\'s title), the owner\'s Title picker'],
  ['account-sync.cjs',    'Your account, what follows you (phase E2): the joins rule by rule, two phones merging through the account, syncing again changes nothing, a local setting kept, signed out stops syncing'],
  ['photo-adjust.cjs',    'Adjust your photo: opens after you pick one, drag and zoom with the photo always covering the frame, the two previews, Save keeps exactly the square, Cancel and Escape keep the old one'],
  ['credits.cjs',         'Idea credits: the tag under a credited title, the card (tap or double-tap), the owner\'s Give credit, Edit, Remove, a refused save taken back'],
  ['tool-banners.cjs',   'Tool banners: Translate, Term Review, Ask and Doctor Directory under a colour banner with their pin (one-line title, no spill, the count above the search, + Add and Ask\'s links on it, his face in a conversation, a credit\'s tag), the pin flying from Home and nothing left behind, none under reduced motion or from the tab bar, Back'],
  ['delete-safety.cjs',   'Nothing lost by a teammate\'s phone: a delete leaves its copy in the bin first (offline too), attachments restore, Delete and Clear only where allowed'],
  ['hidden-values.cjs',   'Hidden values: a doctored id, colour, size or address from the database is checked before it is drawn, and never runs'],
  ['load-order.cjs',      'Load order: a resize, a key, a message before index.html\'s script raise no error'],
  ['deploy-open.cjs',     'The first open after a deploy: no reload, the hello once; a page older than the worker reloads once, in the background'],
  ['slow-open.cjs',       'Slow Wi-Fi: the saved copy opens past a second, with its own code; a new version waits for the background'],
  ['screen-morph.cjs',    'Screen morph: a tile\'s pin and name travel into the banner and back; taps keep their order; Back swipe and Reduce Motion stay plain'],
  ['feel.cjs',            'The feel guard: no empty flash or jump on data, press feedback, contrast, a scroll that searches nothing, his face on its clock, Home at rest'],
];
/* Shares for GitHub: suite i goes to one of n shares, the same answer on
   every machine. Longest suites first, each to the share with the least
   time so far; the seconds come from shard-times.json (a full run on
   GitHub, 2026-11-10), a suite not in it counts as the median. */
function shares(n) {
  let secs = {};
  try { secs = JSON.parse(fs.readFileSync(path.join(__dirname, 'shard-times.json'), 'utf8')); } catch (e) {}
  const known = Object.values(secs).sort((a, b) => a - b), mid = known.length ? known[known.length >> 1] : 30;
  const w = f => (f in secs ? secs[f] : mid);
  const bins = Array.from({ length: n }, () => ({ t: 0, files: [] }));
  const order = SUITES.map(([f]) => f).sort((a, b) => w(b) - w(a) || (a < b ? -1 : 1));
  for (const f of order) { const b = bins.reduce((m, x) => (x.t < m.t ? x : m), bins[0]); b.t += w(f); b.files.push(f); }
  return bins.map(b => b.files);
}
/* The quick set: the suites that need no browser (the .mjs files). GitHub
   runs only these on every change, in about two minutes, so a private
   repository stays inside the free plan's minutes; the full set runs in
   the session before a change is opened, and on GitHub once a week
   (docs/FACTS.md, "Private repository"; 2026-12-03). */
const QUICK = SUITES.map(([f]) => f).filter(f => f.endsWith('.mjs'));
module.exports = { SUITES, shares, QUICK };
if (require.main !== module) return;

const args = process.argv.slice(2);
const only = args.filter(a => !a.startsWith('--'));
let pick = only.length ? SUITES.filter(([f]) => only.some(o => f.startsWith(o))) : SUITES;
if (args.includes('--quick')) pick = pick.filter(([f]) => QUICK.includes(f));
const shard = (args.find(a => a.startsWith('--shard=')) || '').match(/^--shard=(\d+)\/(\d+)$/);
if (args.some(a => a.startsWith('--shard')) && !(shard && +shard[2] >= 1 && +shard[1] >= 1 && +shard[1] <= +shard[2])) { console.error('--shard=K/N, with K from 1 to N'); process.exit(2); }
if (shard) { const mine = shares(+shard[2])[+shard[1] - 1]; pick = pick.filter(([f]) => mine.includes(f)); console.log(`Share ${shard[1]} of ${shard[2]}: ${pick.length} of ${SUITES.length} suites`); }
if (args.includes('--list')) { pick.forEach(([f]) => console.log(f)); return; }
fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });

const summary = [];
for (const [file, what] of pick) {
  const t0 = Date.now();
  console.log(`\n=== ${file} · ${what}`);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'suites', file)], { cwd: __dirname, encoding: 'utf8', timeout: 15 * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  fs.writeFileSync(path.join(__dirname, 'out', file + '.log'), out);
  const lines = out.split('\n');
  const pass = lines.filter(l => /^\s*PASS\b/.test(l)).length;
  const fail = lines.filter(l => /^\s*FAIL\b/.test(l));
  const ok = r.status === 0 && !fail.length && pass > 0;
  fail.slice(0, 20).forEach(l => console.log(l));
  if (!ok && !fail.length) console.log(out.split('\n').slice(-25).join('\n'));
  const secs = Math.round((Date.now() - t0) / 1000);
  console.log(`${ok ? '✓' : '✗'} ${file}: ${pass} passed, ${fail.length} failed${r.status ? `, exit ${r.status}` : ''}${r.signal ? `, ${r.signal}` : ''} (${secs}s)`);
  summary.push([ok, file, pass, fail.length]);
}
console.log('\n' + summary.map(([ok, f, p, n]) => `${ok ? '✓' : '✗'} ${f.padEnd(22)} ${p} passed${n ? `, ${n} failed` : ''}`).join('\n'));
const bad = summary.filter(s => !s[0]).length;
console.log(bad ? `\n${bad} suite(s) failed.` : '\nAll suites passed.');
process.exitCode = bad ? 1 : 0;
