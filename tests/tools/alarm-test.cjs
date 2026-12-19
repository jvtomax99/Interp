/* Calendar alert test (docs/features/my-day.md, "The alert showed but never rang").
 * Writes tests/tools/alarm-test.ics: one short event every 5 minutes, in waking hours, for a few days,
 * each with an alert 5 minutes before, written one of five ways. Subscribed to on an iPhone, the letters
 * that ring say which way of writing an alarm Calendar honours:
 *   A  as the live feed writes it today (New York times, DISPLAY, the alarm's own UID and X-WR-ALARMUID)
 *   B  the plain alarm (DISPLAY, DESCRIPTION, TRIGGER), as the feed wrote it on 2026-12-16
 *   C  a sound alarm as Calendar on a Mac writes one (AUDIO, ATTACH Chord)
 *   D  an alarm at a fixed clock time instead of "5 minutes before"
 *   E  the plain alarm on an event in UTC, with no time zone block in play
 * The file never changes once written, and it carries no refresh hint, unlike the live feed.
 *   node tests/tools/alarm-test.cjs [days=3]
 */
const fs = require('fs'), path = require('path');
const TZ = 'America/New_York', DAYS = Number(process.argv[2]) || 3, STEP = 5, LEAD = 5;
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const parts = ms => Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
const ny = ms => { const p = parts(ms); return `${p.year}${p.month}${p.day}T${p.hour}${p.minute}${p.second}`; };
const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const made = Date.now(), first = Math.ceil((made + 10 * 60000) / (STEP * 60000)) * STEP * 60000;
const WAYS = {
  A: (id) => ['ACTION:DISPLAY', `UID:alarmtest-alarm-${id}@interp-six.vercel.app`, `X-WR-ALARMUID:alarmtest-alarm-${id}@interp-six.vercel.app`, 'DESCRIPTION:Test A', `TRIGGER:-PT${LEAD}M`],
  B: () => ['ACTION:DISPLAY', 'DESCRIPTION:Test B', `TRIGGER:-PT${LEAD}M`],
  C: () => ['ACTION:AUDIO', `TRIGGER:-PT${LEAD}M`, 'ATTACH;VALUE=URI:Chord'],
  D: (id, at) => ['ACTION:DISPLAY', 'DESCRIPTION:Test D', `TRIGGER;VALUE=DATE-TIME:${z(at - LEAD * 60000)}`],
  E: () => ['ACTION:DISPLAY', 'DESCRIPTION:Test E', `TRIGGER:-PT${LEAD}M`],
};
const letters = Object.keys(WAYS);
const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Interpreter Hub//Alarm test//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
  'X-WR-CALNAME:Alarm test', 'X-WR-CALDESC:A test of Calendar alerts. Remove it when done.', `X-WR-TIMEZONE:${TZ}`,
  'BEGIN:VTIMEZONE', `TZID:${TZ}`,
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0400', 'TZNAME:EDT', 'DTSTART:20070311T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0500', 'TZNAME:EST', 'DTSTART:20071104T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD',
  'END:VTIMEZONE'];
let n = 0, last = 0;
for (let at = first; at < made + DAYS * 24 * 3600000; at += STEP * 60000) {
  const hour = Number(parts(at).hour);
  if (hour < 7 || hour >= 22) continue;             // nothing rings at night if the calendar is left on
  const k = letters[n % letters.length], id = `${k}${z(at)}`, end = at + STEP * 60000;
  const when = k === 'E' ? [`DTSTART:${z(at)}`, `DTEND:${z(end)}`] : [`DTSTART;TZID=${TZ}:${ny(at)}`, `DTEND;TZID=${TZ}:${ny(end)}`];
  lines.push('BEGIN:VEVENT', `UID:alarmtest-${id}@interp-six.vercel.app`, `DTSTAMP:${z(made)}`, ...when, `SUMMARY:Test ${k}`,
    'DESCRIPTION:A test of Calendar alerts. Not a case.', 'BEGIN:VALARM', ...WAYS[k](id, at), 'END:VALARM', 'END:VEVENT');
  n++; last = at;
}
lines.push('END:VCALENDAR');
const long = lines.filter(l => Buffer.byteLength(l) > 75);
if (long.length) throw new Error('a line is over 75 bytes: ' + long[0]);
fs.writeFileSync(path.join(__dirname, 'alarm-test.ics'), lines.join('\r\n') + '\r\n');
console.log(`${n} events, first at ${ny(first)}, last at ${ny(last)} (New York), alerts ${LEAD} min before`);
