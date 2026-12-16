// My Day's privacy check and its schedule reader (myday/guard.js, myday/read.js;
// docs/features/my-day.md). No browser. Every name and number here is made up.
process.env.TZ = 'America/New_York';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const ROOT = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
// The app has no package.json, so its browser modules are read as text.
const load = async f => fs.readFileSync(path.join(ROOT, 'myday', f), 'utf8');
const url = s => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
const guardUrl = url(await load('guard.js'));
const { hasId, hasRoom, mend, nameOfPlace, placeOf, takeOut, unknownWords, wordsOf } = await import(guardUrl);
const { dayIn, readSchedule } = await import(url((await load('read.js')).replace('"./guard.js"', JSON.stringify(guardUrl))));
let fails = 0; const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (!c && d !== undefined ? ' ' + JSON.stringify(d).slice(0, 600) : '')); if (!c) fails++; };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m, a);

console.log('== Typed names are asked about, units and places are not');
const fine = ['Phys Rehab', 'Don Imus Fl 3', 'Med Plaza Suite 200', '1st floor', 'Sanzari Suite 202', 'West 4B', '4 West', 'Building B', 'Labor and Delivery', 'L&D', 'X-Ray', 'Women’s Health', 'John Theurer Fl 4', ''];
eq(fine.filter(s => unknownWords(s).length), [], 'units, buildings and floors pass');
eq(unknownWords('Maria Delgado'), ['maria', 'delgado'], 'a first and a last name');
eq(unknownWords('Clinic, Mr. Ortega'), ['mr', 'ortega'], 'a name after a unit');
eq(unknownWords('José Núñez'), ['josé', 'núñez'], 'a name with accents');
eq(unknownWords('John'), ['john'], 'John alone, though John Theurer is a building');
ok(unknownWords('J. S.').length > 0 && unknownWords('GI, K').length > 0, 'initials');
eq(nameOfPlace('Hill Tower Fl 3'), 'Hill Tower', 'a building is learned without its floor');
ok(!unknownWords('Hill Tower Fl 5', ['Hill Tower']).length && unknownWords('Hill', ['Hill Tower']).length === 1, 'and then known, only as a whole');

ok(['Ed Ray Hall', 'Ray West', 'Baby West', 'April West', 'West', 'Clinic, Ray'].every(s => unknownWords(s).length), 'a name made of words that are also places or units');
eq(['ED', 'X-Ray', 'Mother Baby', 'Heart and Vascular', 'West Wing', 'North Tower'].filter(s => unknownWords(s).length), [], 'and those units and places still pass');
eq(takeOut('Clinic Maria West 5', unknownWords('Clinic Maria West 5')), 'Clinic West 5', 'taking the name out leaves the place');

console.log('== Never allowed, with no way round');
const ids = ['30481726', 'MRN', 'mrn: 88', '3/14/1987', 'Date of Birth', 'DOB', 'MRN1234', 'mrn88', '304 81 726', 'A1234567', '555-201-4433', '201 555 0143'];
eq(ids.filter(s => !hasId(s)), [], 'record numbers, birth dates, phone numbers');
const rooms = ['Room 412', 'Rm 4', 'room 12B', 'Bed 2', 'Bed A', 'Tower 4402', 'Sanzari 202', '412', 'ICU 1204', 'Pavilion 512',
  '5 West 12', '4 Main 12', 'West 5 12', 'ICU 12', 'Fl 4402', 'Fl 3 12', 'Rm402', 'Bed12', 'W4402', 'T402', '5PE12', 'Room B12', 'Sanzari 3B14', '12 Bed'];
eq(rooms.filter(s => !hasRoom(s)), [], 'room and bed numbers, and a bare number that could be one');
eq(fine.concat('5 West', 'West 5', 'Tower 2', 'Fl3', 'Ste202', 'Bldg 2 Fl 3', 'Emergency Room', 'Operating Room', 'Recovery Room').filter(s => hasId(s) || hasRoom(s)), [], 'floors, suites and unit names are not stopped');

console.log('== Reading letters that are a little wrong');
eq(['audiology', 'cardiology', 'neurology', 'urology', 'nephrology', 'radiology', 'oncology'].filter(w => mend([w])[0] !== w), [], 'one unit never turns into another');
eq(mend(['pediatrlcs']), ['pediatrics'], 'one wrong letter is mended');
eq(placeOf(wordsOf('Garcia Don Imus Floor 3 Maria')), 'Don Imus Fl 3', 'a place is built from known pieces alone');
eq([placeOf(wordsOf('April West')), placeOf(wordsOf('West 5')), placeOf(wordsOf('4 West')), placeOf(wordsOf('1:30 West')), placeOf(wordsOf('Sanzari 202'))], ['', 'West 5', '4 West', '', 'Sanzari'], 'West as a name, a unit, beside a time; a bare number is left out');

// Text on a page: each entry is [column, line, text]; a letter is 10 wide and 20 tall.
const today = new Date(2026, 11, 15).getTime();
const page = entries => entries.flatMap(([x, y, text]) => { let at = x * 10; return text.split(' ').map(w => { const b = { text: w, x0: at, x1: at + w.length * 10, y0: y * 10, y1: y * 10 + 20 }; at = b.x1 + 8; return b; }); });
const read = (entries, more) => readSchedule(page(entries), { today, ...more });
const brief = r => r.cases.map(c => [new Date(c.at).toTimeString().slice(0, 5), c.mins, c.unit, c.place]);
const rows = [['9:00 AM', 'Delgado, Maria', '30481726', 'Audiology', 'Don Imus Floor 1'], ['10:30 AM', 'West, April', '8827341', 'Urology', 'Suite 200'], ['1:00 PM', 'Ortega Kevin', '55120934', 'Purple Team', 'Hill Tower 5']];
const want = [['09:00', 60, 'Audiology', 'Don Imus Fl 1'], ['10:30', 60, 'Urology', 'Suite 200'], ['13:00', 60, '', '']];
const clean = (r, m) => { const said = JSON.stringify(r).toLowerCase(); eq(['delgado', 'maria', 'april', 'ortega', 'kevin', '30481726', '8827341', '55120934', 'purple'].filter(b => said.includes(b)), [], m); };

console.log('== A schedule, from the words in a picture');
{
  const r = read([[0, 0, 'Wednesday, December 16, 2026'], ...rows.flatMap(([t, n, k, u, p], i) => [[0, 6 + i * 8, t], [14, 6 + i * 8, n], [14, 9 + i * 8, k], [40, 6 + i * 8, u], [60, 6 + i * 8, p]])]);
  eq(brief(r), want, 'a table'); ok(r.day === new Date(2026, 11, 16).getTime() && r.dropped > 0, 'its day, and that words were left out'); clean(r, 'no name or number comes out of it');
  const c = read(rows.flatMap(([t, n, k, u, p], i) => [[0, i * 18, `${n} ${k}`], [0, 3 + i * 18, t], [0, 6 + i * 18, u], [0, 9 + i * 18, p]]));
  eq(brief(c), want, 'cards, the time under the patient'); clean(c, 'no name or number comes out of them');
  eq(brief(read([[0, 0, '9:00 AM -'], [0, 3, '10:30 AM'], [20, 0, 'Clinic'], [0, 12, '2:00 PM'], [20, 12, 'Oncology 45 min']])), [['09:00', 90, 'Clinic', ''], ['14:00', 45, 'Oncology', '']], 'start over end, and a length');
  eq(brief(read([[0, 0, '11:00 - 12:30 PM Surgery']])), [['11:00', 90, 'Surgery', '']], 'a range over noon');
  eq(read([[0, 0, '1:00 PM'], [20, 0, 'Hill Tower Fl 5']], { buildings: ['Hill Tower'] }).cases[0].place, 'Hill Tower Fl 5', 'a building the person taught the Hub');
  const n = read([[0, 0, '1:00 PM'], [20, 0, 'Sanzari 202'], [0, 12, '3:00 PM'], [20, 12, 'Sanzari Suite 202']]).cases;
  eq(n.map(x => [x.place, x.number]), [['Sanzari', true], ['Sanzari Suite 202', false]], 'a bare number is left out, and said');
  eq([dayIn('DOB 12/16/1990', today), dayIn('Wed, Dec 16   DOB 12/18/1990', today), dayIn('Jan 2', today)], [null, new Date(2026, 11, 16).getTime(), new Date(2027, 0, 2).getTime()], 'a birth date is never taken for the day');
  eq(brief(read([[0, 0, '06:30 - 07:30 Surgery'], [0, 12, '14:00 - 15:00 Oncology']])), [['06:30', 60, 'Surgery', ''], ['14:00', 60, 'Oncology', '']], 'a 24-hour clock keeps its mornings');
  eq(brief(read([[0, 0, '2:00 - 3:00 Oncology']]))[0][0], '14:00', 'and 2:00 with nothing beside it is the afternoon');
  eq([['9:00 AM Ed Ramirez Oncology', 'Oncology'], ['9:00 AM ED RAMIREZ ONCOLOGY', 'Oncology'], ['9:00 AM phone or video Pediatrics', 'Pediatrics'], ['9:00 AM ED', 'Emergency']].filter(([t, u]) => read([[0, 0, t]]).cases[0].unit !== u), [], 'Ed the name and or the word are not units; ED alone is');
  eq(read([[0, 0, '1:00 PM'], [20, 0, '5 West 12']]).cases[0].place, '5 West', 'a bed after a unit is left out');
  eq(read([[0, 0, 'Hello Maria']]).cases, [], 'no times, no cases');
}

console.log('== An agency email: AM or PM under the time, a Duration column, the phone clock on top');
{
  // As the agency's email draws it on a phone: each cell over several lines, a lone dash, a floor read as one word.
  // The Provider column stands right beside the Patient column, the hardest case for keeping them apart.
  const row = (y, time, half, mins, name, provider, where, record, more = []) => [[0, y + 2, 'December'], [0, y + 4, '15, 2026'], [12, y + 2, time], [12, y + 4, half], [20, y + 3, mins], [32, y + 2, name], ...provider.map((t, k) => [48, y + 2 + k * 2, t]), ...where.map((t, k) => [62, y + k * 2, t]), [94, y + 3, record], ...more];
  const head = [[0, 18, 'Date'], [12, 18, 'Time'], [20, 18, 'Duration'], [32, 18, 'Patient'], [32, 20, 'Name'], [48, 18, 'Provider or'], [48, 20, 'APN Name'], [62, 18, 'LS Location'], [80, 18, 'Location /'], [80, 20, 'Room #'], [94, 18, 'Medical Record #']];
  const body = [...row(24, '09:00', 'AM', '60', 'DELGADO MARIA', ['PAULA RIVERS'], ['AUDIOLOGY', '-', 'DON IMUS', 'BUILDING, 1ST', 'FL'], '30481726'),
    ...row(36, '01:00', 'PM', '60', 'FERRER LUCIA', ['TOMAS', 'ALBA'], ['PHYSICAL', 'MEDICINE &', 'REHABILITATION', '- SANZARI BLDG'], '55120934', [[80, 39, 'Suite 202']]),
    ...row(48, '05:00', 'PM', '45', 'WEST APRIL', ['NORA LUNDY'], ['INSTITUTE FOR', 'CHILD', 'DEVELOPMENT -', '1STFL'], '66120933', [[110, 51, '11/11/2021']])];
  const mail = [[0, 0, '4:57'], [80, 0, 'ull'], [0, 8, 'Dear Interpreter Pat Example,'], ...head, ...body];
  // The place is the Location columns as written (Jose, 2026-12-16), lone dashes left out.
  const want = [['09:00', 60, 'Audiology', 'Audiology Don Imus Building, 1st Fl'], ['13:00', 60, 'Phys Rehab', 'Physical Medicine & Rehabilitation Sanzari Bldg, Suite 202'], ['17:00', 45, 'Child Development', 'Institute For Child Development 1st Fl']];
  const r = read(mail, { height: 1000 });
  eq(brief(r), want, 'PM under 01:00 is the afternoon, 60 and 45 under Duration are the lengths, the clock is no case');
  ok(r.cases.every(c => c.placeRead), 'each place is marked as read from the Location column, so saving it asks no name question');
  eq(r.cases.map(c => c.provider), ['Paula Rivers', 'Tomas Alba', 'Nora Lundy'], 'the provider comes from under its heading, over two lines too, and not from the Patient column beside it');
  eq(read([[0, 0, 'Time'], [12, 0, 'Provider'], [30, 0, 'Unit'], [0, 4, '9:00 AM'], [12, 4, 'Maria Delgado'], [30, 4, 'Oncology']]).cases[0].provider, 'Maria Delgado', 'whatever stands under Provider is taken: the reader cannot tell it from a patient\'s name');
  eq([read([[0, 0, 'Time'], [12, 0, 'Patient'], [12, 2, 'Provider'], [30, 0, 'Unit'], [0, 4, '9:00 AM'], [12, 4, 'Maria Delgado'], [30, 4, 'Oncology']]).cases[0].provider,
    read([[0, 0, 'Time'], [12, 0, 'Name'], [30, 0, 'Unit'], [0, 4, '9:00 AM'], [12, 4, 'Maria Delgado'], [30, 4, 'Oncology']]).cases[0].provider,
    read([[0, 0, 'Time'], [12, 0, 'Provider'], [30, 0, 'Unit'], [0, 4, '9:00 AM'], [12, 4, 'Delgado 30481726'], [30, 4, 'Oncology']]).cases[0].provider,
    read([[0, 4, '9:00 AM Dr. Ortega Oncology']]).cases[0].provider,
    read([[0, 0, 'Time'], [12, 0, 'Patient'], [26, 0, 'Provider'], [44, 0, 'Unit'], [0, 4, '9:00 AM'], [12, 4, 'Maria Delgado Ferrer'], [44, 4, 'Oncology']]).cases[0].provider],
    ['', '', '', '', ''], 'no provider when its heading is also Patient, with no Provider heading, with a number in it, with no column, or when a name runs on from the Patient column');
  // Found in review: centred headings over left-aligned cells, a range across noon, a room beside an empty Duration,
  // and real first cases near the top that are not the phone's clock.
  const r2 = (e, more) => brief(read(e, more)).map(c => c.slice(0, 2));
  eq(read([[0, 0, 'Time'], [12, 0, 'Provider'], [42, 0, 'Patient'], [70, 0, 'Unit'], [0, 4, '9:00 AM'], [10, 4, 'Paula Rivers'], [31, 4, 'Ana Li'], [62, 4, 'Oncology']]).cases[0].provider, 'Paula Rivers', 'centred headings: the provider, and not the patient beside it');
  eq(r2([[0, 0, '11:00 -'], [0, 2, '1:00 PM'], [0, 4, 'Oncology']]), [['11:00', 120]], 'in "11:00 -" over "1:00 PM" the PM is 1:00\'s, not 11:00\'s');
  eq(r2([[0, 0, 'Time'], [10, 0, 'Duration'], [20, 0, 'Room'], [30, 0, 'Unit'], [0, 4, '9:00 AM'], [20, 4, '12'], [30, 4, 'Oncology']]), [['09:00', 60]], 'a room number beside an empty Duration is not a length');
  eq([r2([[0, 0, '9:00'], [0, 2, 'Oncology'], [0, 30, '2:00'], [0, 32, 'GI']], { height: 2000 }), r2([[0, 0, '9:00 -'], [0, 2, '10:00'], [0, 4, 'Oncology'], [0, 30, '14:00 -'], [0, 32, '15:00'], [0, 34, 'GI']], { height: 2000 }),
    r2([[0, 0, '08:00'], [0, 2, 'Oncology'], [0, 30, '14:00'], [0, 32, 'GI']], { height: 2000 }), r2([[0, 20, '9:00 ICU'], [0, 30, '1:00 PM GI'], [0, 40, '2:00 PM ED']])].map(x => x[0][0]), ['09:00', '09:00', '08:00', '09:00'], 'a first case at the top of a cropped picture is not taken for the clock');
  eq([read([[12, 0, 'Please call the doctor if late'], [0, 6, '9:00 AM'], [12, 6, 'Maria Delgado'], [30, 6, 'Oncology']]).cases[0].provider,
    read([[0, 0, 'Arrive 15 minutes early'], [0, 4, '9:00 AM'], [8, 4, '20'], [30, 4, 'Oncology'], [0, 8, '1:00 PM'], [30, 8, 'GI']]).cases[0].mins],
    ['', 60], '"doctor" or "minutes" in a sentence above the schedule is no heading');
  // Jose's second email (2026-12-16): the day written "December" over "16, 2026", a clinic the Hub doesn't know.
  const head2 = [[0, 0, 'Date'], [12, 0, 'Time'], [22, 0, 'Duration'], [34, 0, 'LS Location'], [52, 0, 'Location /'], [52, 2, 'Room #'], [66, 0, 'Medical Record #']];
  const r3 = read([...head2, [0, 4, 'December'], [0, 6, '16, 2026'], [12, 4, '08:00'], [12, 6, 'AM'], [22, 5, '180'], [34, 4, 'REUTEN CLINIC'], [34, 6, '- OUTPATIENT'], [34, 8, 'PEDIATRIC'], [34, 10, 'ONCOLOGY'], [66, 5, '105716904'],
    [0, 14, 'December'], [0, 16, '16, 2026'], [12, 14, '03:00'], [12, 16, 'PM'], [22, 15, '60'], [34, 14, 'PEDIATRIC'], [34, 16, 'NEPHROLOGY -'], [34, 18, 'DON IMUS 3RD'], [34, 20, 'FL'], [52, 15, 'Rm 412'], [66, 15, '100094199']]);
  eq([r3.day === new Date(2026, 11, 16).getTime(), ...brief(r3)], [true, ['08:00', 180, 'Peds Oncology', 'Reuten Clinic Outpatient Pediatric Oncology'], ['15:00', 60, 'Peds Nephrology', 'Pediatric Nephrology Don Imus 3rd Fl']],
    'the day under "December", 180 is 3 hours, the most specific unit, the location as written');
  eq(r3.cases.map(c => c.number), [false, true], 'a room number in a Location column is left out, and said');
  ok(!/105716904|100094199|412/.test(JSON.stringify(r3)), 'no record or room number comes out');
  // The reviewer's ways for a patient's name to pass as a place or a provider (2026-12-16): none may.
  const tabled = (head, cells) => read([[0, 0, 'Time'], [34, 0, 'Unit'], ...head, [0, 6, '9:00 AM'], [34, 6, 'GI'], ...cells]);
  let leaks = [
    read([[14, 0, 'Location'], [0, 3, 'Time'], [14, 3, 'Patient'], [34, 3, 'Unit'], [0, 8, '9:00 AM'], [14, 8, 'Maria Delgado'], [34, 8, 'GI']]),
    read([[10, 0, 'Assignment Location'], [0, 3, 'Time'], [14, 3, 'Patient'], [34, 3, 'Unit'], [0, 8, '9:00 AM'], [14, 8, 'Maria Delgado'], [34, 8, 'GI']]),
    read([[10, 0, 'Your location'], [0, 3, 'Time'], [14, 3, 'Name'], [34, 3, 'Unit'], [0, 8, '9:00 AM'], [14, 8, 'Maria Delgado'], [34, 8, 'GI']]),
    read([[10, 0, 'Your Doctor'], [0, 3, 'Time'], [14, 3, 'Name'], [34, 3, 'Unit'], [0, 8, '9:00 AM'], [14, 8, 'Maria Delgado'], [34, 8, 'GI']]),
    tabled([[14, 0, 'Patient Name /'], [14, 2, 'Location']], [[14, 6, 'DELGADO MARIA'], [14, 8, 'AUDIOLOGY']]),
    tabled([[14, 0, 'Patient Location']], [[14, 6, 'DELGADO MARIA']]),
    tabled([[14, 0, 'Patient / Location']], [[14, 6, 'DELGADO MARIA']]),
    tabled([[14, 0, 'Location'], [14, 2, 'Patient']], [[14, 6, 'DON IMUS'], [14, 8, 'MARIA DELGADO']]),
    read([[0, 0, 'Location'], [30, 0, 'Hackensack Meridian'], [0, 6, 'DELGADO MARIA'], [60, 6, '9:00 AM'], [0, 12, 'ORTEGA KEVIN'], [60, 12, '1:00 PM']]),
    // Second round: a title over a column with no heading, person words no list would hold, a 2-letter heading,
    // an email's opening "Date" and "Location" labels, a Provider label over cards.
    ...['Location', 'Provider'].map(t => read([[14, 0, t], [0, 3, 'Time'], [34, 3, 'Unit'], [50, 3, 'Notes'], [0, 8, '9:00 AM'], [14, 8, 'MARIA DELGADO'], [34, 8, 'GI']])),
    ...['/ Consumer', '& Paciente', 'Nm'].map(t => tabled([[14, 0, 'Location'], [14, 2, t]], [[14, 6, 'AUDIOLOGY'], [14, 8, 'MARIA DELGADO']])),
    tabled([[14, 0, 'Recipient Location']], [[14, 6, 'MARIA DELGADO']]),
    read([[0, 0, 'Date'], [16, 0, 'December 16, 2026'], [50, 0, 'Spanish'], [0, 2, 'Location'], [16, 2, 'Hackensack Meridian'], [0, 8, 'DELGADO MARIA'], [60, 8, '9:00 AM'], [0, 14, 'ORTEGA KEVIN'], [60, 14, '1:00 PM']]),
    read([[0, 0, 'Provider'], [16, 0, 'Paula Rivers'], [0, 6, 'DELGADO MARIA'], [60, 6, '9:00 AM'], [0, 12, 'ORTEGA KEVIN'], [60, 12, '1:00 PM']])];
  // Third round: a second table lower down with its own Patient column, a comments line under the last row, a
  // "Patient:" line above the headings, a long place running on into the Patient cell beside it.
  for (const t of ['Location', 'Provider']) leaks.push(
    read([[0, 0, 'Time'], [14, 0, t], [40, 0, 'Unit'], [0, 4, '9:00 AM'], [14, 4, 'AUDIOLOGY'], [40, 4, 'GI'], [0, 10, 'Cancelled'], [0, 14, 'Time'], [14, 14, 'Patient'], [40, 14, 'Unit'], [0, 18, '1:00 PM'], [14, 18, 'MARIA DELGADO'], [40, 18, 'GI']]),
    read([[0, 0, 'Time'], [14, 0, t], [40, 0, 'Unit'], [0, 4, '9:00 AM'], [14, 4, 'AUDIOLOGY'], [40, 4, 'GI'], [0, 6, 'Comments:'], [14, 6, 'pt MARIA DELGADO uses']]),
    read([[0, 0, 'Patient:'], [14, 0, 'MARIA DELGADO'], [0, 4, 'Spanish'], [0, 8, 'Time'], [14, 8, t], [40, 8, 'Unit'], [0, 12, '9:00 AM'], [14, 12, 'AUDIOLOGY'], [40, 12, 'GI']]),
    read([[0, 0, 'Time'], [14, 0, t], [44, 0, 'Patient'], [70, 0, 'Unit'], [0, 4, '9:00 AM'], [10, 4, t === 'Location' ? 'AUDIOLOGY CLINIC' : 'PAULA RIVERS'], [27.5, 4, 'MARIA DELGADO'], [70, 4, 'GI']]));
  leaks.push(read([...mail, [0, 58, 'Comments:'], [62, 58, 'pt MARIA DELGADO wheelchair'], [48, 60, 'MARIA DELGADO']]));
  eq(leaks.map(r => r.cases.filter(c => /maria|delgado|kevin|ortega/i.test(c.place + ' ' + c.provider + ' ' + c.unit)).length), leaks.map(() => 0),
    'a title, a Patient heading or a label over cards never makes a name the place or the provider');
  eq(read([[0, 0, 'December 16, 2026'], [0, 4, '9:00 AM'], [12, 4, 'JANETH'], [12, 6, '5 West']]).day, new Date(2026, 11, 16).getTime(), 'a first name over "5 West" is no date');
  eq(read([[0, 0, 'December 16, 2026'], [0, 4, '9:00 AM'], [12, 4, 'KOWALSKI, JAN'], [30, 4, '5 West']]).day, new Date(2026, 11, 16).getTime(), '"JAN" in the cell beside "5 West" is no date either');
  eq(read([[0, 0, '9:00 AM'], [12, 0, 'GI 1/2 hr']]).day, today, '"1/2 hr" is half an hour, not January 2nd');
  const tallHead = [{ text: 'Time', x0: 0, x1: 40, y0: 0, y1: 30 }, { text: 'Patient', x0: 60, x1: 110, y0: 5, y1: 20 }, { text: 'Provider', x0: 120, x1: 200, y0: 5, y1: 20 }, { text: '9:00', x0: 0, x1: 40, y0: 22, y1: 42 }, { text: 'AM', x0: 48, x1: 68, y0: 22, y1: 42 }, { text: 'Rivers', x0: 120, x1: 180, y0: 22, y1: 42 }];
  let threw = null; try { readSchedule(tallHead, { today }); } catch (e) { threw = e.message; }
  eq(threw, null, 'a heading line that runs into the first time does not stop the picture being read');
  ok(r.cases.every(c => c.sure), 'and no length is left as a guess');
  const said = JSON.stringify(r).toLowerCase(); eq(['delgado', 'maria', 'ferrer', 'lucia', 'april', '30481726', '55120934', '66120933', '2021'].filter(b => said.includes(b)), [], 'no patient\'s name or number comes out of it');
  eq(brief(read([[0, 0, 'Time'], [12, 0, 'Duration'], [0, 4, '9:00 AM'], [12, 4, '180'], [24, 4, 'Oncology'], [0, 10, '1:00 PM'], [12, 10, '120'], [24, 10, 'GI']])).map(c => c[1]), [180, 120], '180 under Duration is 3 hours, 120 is 2');
  eq(brief(read(mail)), want, 'the clock is left out without the picture\'s height too, since every case has an AM or PM');
  eq(brief(read([[0, 0, '4:57'], [0, 30, '9:00 Oncology'], [0, 40, '2:00 GI']], { height: 1000 })).map(c => c[0]), ['09:00', '14:00'], 'a clock with no AM or PM anywhere: left out at the very top of the picture');
  eq(brief(read([[0, 30, '9:00'], [0, 32, 'Oncology'], [0, 40, '2:00'], [0, 42, 'GI']], { height: 1000 })).map(c => c[0]), ['09:00', '14:00'], 'and a first case lower down is kept');
  eq(brief(read([[0, 0, '9:00 Oncology'], [0, 10, '2:00 GI']], { height: 200 })).map(c => c[0]), ['09:00', '14:00'], 'a first case at the top with a unit beside it is kept');
  eq(brief(read([[0, 0, 'Time'], [12, 0, 'Duration'], [0, 4, '9:00 AM'], [12, 4, '2'], [24, 4, 'Oncology'], [0, 10, '1:00 PM'], [12, 10, '90'], [24, 10, 'GI']])).map(c => c[1]), [120, 90], '2 under Duration is hours, 90 is minutes');
  eq([wordsOf('1STFL'), wordsOf('FL3'), wordsOf('Ste202'), wordsOf('Rm402')], [['1st', 'fl'], ['fl', '3'], ['ste', '202'], ['rm402']], 'a floor or suite read as one word is split; a room is not');
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
