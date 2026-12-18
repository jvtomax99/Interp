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
const { hasId, hasRoom, mend, nameOfPlace, numberedPlace, placeOf, takeOut, takeOutRoom, unknownWords, wordsOf } = await import(guardUrl);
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
  // The place is the Location columns as written (Jose, 2026-12-16), a lone dash between two parts read as a comma.
  // Since 2026-12-18 (Jose: "Split LS Location") the part that names a unit is the unit, the rest is where.
  const want = [['09:00', 60, 'Audiology', 'Don Imus Building, 1st Fl'], ['13:00', 60, 'Physical Medicine & Rehabilitation', 'Sanzari Bldg, Suite 202'], ['17:00', 45, 'Institute For Child Development', '1st Fl']];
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
  eq([r3.day === new Date(2026, 11, 16).getTime(), ...brief(r3)], [true, ['08:00', 180, 'Outpatient Pediatric Oncology', 'Reuten Clinic'], ['15:00', 60, 'Pediatric Nephrology', 'Don Imus 3rd Fl, Rm 412']],
    'the day under "December", 180 is 3 hours, the part naming a unit is the unit ("Clinic" alone is not), the room kept');
  eq(r3.cases.map(c => c.number), [false, false], 'a room number in the Room column is kept (Jose, 2026-12-18: "Always keep it")');
  ok(!/105716904|100094199/.test(JSON.stringify(r3)), 'no record number comes out');
  const r4 = read([...head2, [0, 4, 'December'], [0, 6, '16, 2026'], [12, 4, '08:00'], [12, 6, 'AM'], [22, 5, '60'], [34, 4, 'AUDIOLOGY'], [52, 4, '105716904'], [66, 4, '100094199']]);
  eq(r4.cases.map(c => [c.unit, c.place, c.number, c.record]), [['Audiology', 'Audiology', false, true]], 'a record number in the Room column still drops that column, and is said');
  // Found in review (2026-12-18): a building, a floor or a name is never made the unit; a unit with a floor number is.
  const lsRead = (list) => read([[0, 0, 'Time'], [12, 0, 'Patient Name'], [34, 0, 'LS Location'], [52, 0, 'Location /'], [52, 2, 'Room #'], ...list.flatMap(([ls, rm], k) => [[0, 6 + k * 10, `9:${10 + k * 5} AM`], [12, 6 + k * 10, 'ANA EXAMPLE'], ...ls.map((t, j) => [34, 6 + k * 10 + j * 2, t]), ...(rm ? [[52, 6 + k * 10, rm]] : [])])]);
  eq(brief(lsRead([[['MED PLAZA -', '2ND FL']], [['SANZARI BLDG', '- 2ND FL']], [['5 WEST', 'PEDIATRICS -', 'DON IMUS']], [['MARIA GOMEZ', '- 92 SECOND', 'ST']], [['CANCER', 'CENTER 92', 'SECOND ST'], '210 B'], [['AUDIOLOGY'], '1ST FL']])).map(c => [c[2], c[3]]),
    [['', 'Med Plaza, 2nd Fl'], ['', 'Sanzari Bldg, 2nd Fl'], ['5 West Pediatrics', 'Don Imus'], ['', 'Maria Gomez, 92 Second St'], ['Cancer Center', '92 Second St, Room 210 B'], ['Audiology', 'Audiology, 1st Fl']],
    'a building or floor stays the place, a name is never the unit, a lost dash before a street splits, a room with a letter');
  ok(!/105716904|100094199/.test(JSON.stringify(r4)), 'and never comes out');
  // When the reading loses the dash, a known building still splits off; "Outpatient" alone stays with the unit.
  const r5 = read([[0, 0, 'Time'], [12, 0, 'Patient Name'], [34, 0, 'LS Location'], [52, 0, 'Language'], [0, 4, '9:00 AM'], [12, 4, 'ANA EXAMPLE'], [34, 4, 'AUDIOLOGY'], [34, 6, 'DON IMUS'], [34, 8, 'BUILDING, 1ST'], [34, 10, 'FL'],
    [0, 16, '10:00 AM'], [12, 16, 'PAT EXAMPLE'], [34, 16, 'PEDIATRIC'], [34, 18, 'SURGERY -'], [34, 20, 'OUTPATIENT,'], [34, 22, 'DON IMUS 3RD'], [34, 24, 'FL'],
    [0, 30, '11:00 AM'], [12, 30, 'LEE EXAMPLE'], [34, 30, '6 ST JOHN'], [34, 32, 'INPATIENT'], [34, 34, 'PSYCHIATRY']]);
  eq(brief(r5).map(c => [c[2], c[3]]), [['Audiology', 'Don Imus Building, 1st Fl'], ['Pediatric Surgery, Outpatient', 'Don Imus 3rd Fl'], ['Inpatient Psychiatry', '6 St John']], 'a building splits off with its dash lost, and Outpatient stays with the unit');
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
console.log('== A number in a building\'s name, and the third agency email (2026-12-17)');
{
  // Jose: "1 Link is the building", and a teammate's "Cardiac Surgery - 1 Link" was refused as a room.
  eq(['1 Link', 'Cardiac Surgery - 1 Link', '1-Link', 'One Link Fl 3', '6 St John', '6 St John - Inpatient Psychiatry', 'Cancer Center - 92 Second St', '30 Prospect Ave'].filter(s => hasId(s) || hasRoom(s) || unknownWords(s).length), [], 'a number in a building\'s own name, or a floor before a building, is no room');
  ok(!hasRoom('3 Hill Tower', ['Hill Tower']) && hasRoom('3 Hill Tower'), 'a floor before a building the phone was taught, and not before an unknown word');
  eq(['1 Link 412', 'St John 412', '6 St John 12', '5 6 St John', '4402 St John', '92 Second St 4', 'Hill Tower 412', '12 Sanzari 3'].filter(s => !hasRoom(s, ['Hill Tower'])), [], 'a number after a building, or a second one, is still a room');
  // Found in review: a room or bed written before a building, or a number with a letter, is no floor.
  eq(['#12 Sanzari', 'No. 12 Sanzari', 'Rm 12 Sanzari', 'Bed 4 Don Imus', '12A Sanzari', '4B Don Imus', '2B 1 Link', 'Med Plaza 12 Sanzari', 'Pediatrics - 4B Sanzari'].filter(s => !hasRoom(s)), [], 'a room or bed before a building, a number with a letter, a number between two buildings');
  eq([placeOf(wordsOf('Rm 12 Sanzari')), placeOf(wordsOf('Bed 4 Don Imus')), placeOf(wordsOf('#12 Sanzari'), [], '#12 Sanzari')], ['Sanzari', 'Don Imus', 'Sanzari'], 'and a place read from a picture leaves that number out');
  eq([placeOf(wordsOf('6 St John Psychiatry')), placeOf(wordsOf('Fl 3 Sanzari')), placeOf(wordsOf('1:30 Sanzari'))], ['6 St John', 'Sanzari Fl 3', 'Sanzari'], 'a floor before a building is kept with it, a time or a floor label is not');
  eq(unknownWords('John'), ['john'], 'John alone is still asked about');
  // A number the person says is a room goes; a floor's or a suite's stays (2026-12-17: asked, not refused).
  eq(['Sanzari Room 412', 'Sanzari Fl 2 Room 412', 'Tower 4402', 'Don Imus 3rd Fl Bed 12', 'Suite 202, 412', '5 West 12'].map(takeOutRoom), ['Sanzari', 'Sanzari Fl 2', 'Tower', 'Don Imus 3rd Fl', 'Suite 202', 'West'], 'taking a room out keeps the floor and the suite');
  ok(!hasRoom('Tower 412', [numberedPlace('Tower 412.')]) && hasRoom('Tower 413', [numberedPlace('Tower 412')]), 'a number kept as part of the place is known with that place, and only that number');
  // The words that the phone's reader found in Jose's screenshot, with every patient's name, provider and file number
  // made up. Its lines overlap by 2 pixels, the phone's clock has the sender's name close under it, and the first and
  // last rows start and end on a line of their own ("CANCER" over the time, "PSYCHIATRY" under it).
  const words = Object.assign([["all",1354,107,1447,170],["©",1478,107,1566,173],["3:58",215,110,387,172],["\\",410,107,473,176],["AGENCY",386,202,640,251],["Solutions",661,202,957,251],["LE",1678,235,1752,250],["J",1746,231,1757,260],["®@",1252,196,1344,311],["€",1463,212,1546,276],["~",115,185,308,349],["tome",386,381,533,421],["4",610,348,692,430],["©",1394,341,1490,428],["[XX",1663,380,1740,399],["J",1732,376,1744,410],["CAUTION:",104,557,492,618],["This",516,557,665,619],["email",689,557,873,619],["originated",900,557,1252,632],["from",1277,557,1436,619],["outside",1462,557,1723,619],["the",1745,557,1851,619],["DO",129,659,244,721],["NOT",270,659,436,721],["CLICK",460,659,701,721],["ON",723,659,840,721],["LINKS",868,659,1099,721],["or",1122,676,1191,721],["OPEN",1214,659,1432,721],["ATTACHM",1457,659,1846,721],["you",673,778,798,837],["know",827,762,1013,823],["and",1037,762,1164,823],["trust",1188,767,1348,823],["the",1372,762,1485,823],["sender.",1510,762,1763,823],["Dear",120,1393,288,1450],["Interpreter",311,1393,665,1465],["Pat",685,1393,858,1450],["Example,",891,1393,1195,1465],["These",116,1486,324,1543],["are",353,1500,458,1543],["your",485,1500,632,1558],["assigned",657,1486,958,1558],["appointments:",987,1486,1462,1558],["Location",1555,1674,1659,1695],["File",130,1732,172,1753],["#",183,1733,198,1753],["Date",268,1732,325,1753],["Time",424,1732,485,1753],["Language",524,1732,649,1759],["Duration",679,1732,783,1753],["Patient",813,1732,899,1753],["Name",912,1732,985,1753],["LS",1134,1731,1165,1753],["Location",1178,1732,1283,1753],["Provider",1342,1713,1446,1734],["or",1456,1718,1480,1734],["/",1553,1713,1561,1734],["Room",1572,1713,1644,1734],["Brief",1689,1694,1746,1715],["Factual",1690,1732,1780,1753],["Site",1022,1751,1068,1772],["APN",1341,1751,1396,1772],["Name",1410,1751,1482,1772],["#",1553,1752,1567,1772],["Details",1555,1790,1639,1811],["Description",1690,1771,1830,1797],["9000001",130,1893,233,1913],["December",268,1873,397,1894],["08:00",425,1874,494,1894],["Spanish",524,1891,624,1918],["120",680,1893,723,1913],["PEREZ",812,1891,931,1913],["ANA",813,1854,901,1875],["HUMC",1022,1891,1104,1913],["CANCER",1133,1853,1251,1875],["CENTER",1133,1891,1248,1913],["-",1261,1904,1267,1906],["92",1279,1893,1308,1913],["NOLAN",1341,1891,1435,1913],["210/220",1554,1893,1655,1913],["18,",268,1912,303,1933],["2026",316,1912,377,1932],["AM",425,1911,465,1932],["LUNA",813,1931,921,1951],["SECOND",1133,1930,1254,1952],["ST",1266,1930,1300,1952],["PABLO",812,1995,958,2017],["CANCER",1133,1995,1252,2017],["9000002",130,2035,238,2055],["18,",268,2054,303,2074],["2026",316,2054,377,2074],["December",268,2015,398,2036],["AM",425,2053,465,2074],["08:30",425,2016,494,2036],["Spanish",524,2034,624,2060],["120",679,2035,723,2055],["RIOS",812,2034,950,2055],["HUMC",1022,2034,1104,2055],["CENTER",1133,2034,1249,2055],["-",1261,2045,1267,2048],["92",1279,2035,1308,2055],["DR.HALPERN",1341,2034,1524,2054],["210",1554,2035,1599,2055],["SOTO",813,2072,993,2093],["SECOND",1133,2072,1254,2094],["ST",1266,2072,1301,2094],["December",268,2156,398,2177],["09:00",425,2156,494,2177],["ELENA",813,2156,938,2176],["CANCER",1133,2136,1252,2157],["9000003",130,2175,238,2196],["18,",268,2195,303,2215],["2026",316,2195,377,2215],["AM",425,2194,465,2215],["Spanish",524,2175,624,2201],["120",679,2175,723,2196],["VEGA",812,2194,915,2215],["HUMC",1022,2175,1104,2196],["SECOND",1133,2213,1254,2235],["ST",1266,2213,1300,2234],["CENTER",1133,2175,1249,2196],["-",1261,2186,1267,2189],["92",1279,2175,1308,2196],["DR.OKA",1341,2175,1415,2195],["210",1554,2176,1599,2196],["9000004",130,2316,238,2337],["December",268,2297,398,2318],["11:10",427,2297,492,2318],["Spanish",524,2316,624,2342],["120",679,2316,723,2337],["ANA",813,2316,901,2336],["ROSA",813,2277,938,2298],["HUMC",1022,2316,1104,2337],["CANCER",1133,2277,1252,2298],["CENTER",1133,2316,1249,2337],["-",1261,2327,1267,2330],["92",1279,2316,1308,2337],["DR.OKA",1341,2316,1415,2336],["210",1554,2316,1599,2337],["18,",268,2335,303,2356],["2026",316,2335,377,2356],["AM",425,2335,465,2356],["MORA",813,2354,960,2375],["SECOND",1133,2354,1254,2375],["ST",1266,2354,1300,2375],["IRIS",813,2418,940,2439],["6",1133,2419,1147,2439],["ST",1158,2418,1193,2439],["JOHN",1202,2418,1278,2439],["-",1290,2430,1297,2432],["9000005",130,2457,238,2478],["18,",268,2476,303,2497],["2026",316,2476,377,2497],["December",268,2438,398,2459],["04:00",425,2438,494,2459],["PM",426,2476,465,2497],["Spanish",524,2456,624,2483],["240",677,2457,723,2478],["CRUZ-",813,2457,884,2477],["HUMC",1022,2456,1104,2478],["INPATIENT",1135,2457,1277,2477],["BRANDT",1342,2456,1461,2478],["LEON",812,2495,947,2516],["PSYCHIATRY",1134,2495,1312,2516]].map(([text, x0, y0, x1, y1]) => ({ text, x0, y0, x1, y1 })), { height: 5112 });
  const r = readSchedule(words, { today: new Date(2026, 11, 17).getTime(), height: 5112 });
  // Jose, 2026-12-18: LS Location splits into the unit ("Cancer Center", "Inpatient Psychiatry") and where ("92 Second
  // St", "6 St John", whose dash the reading loses), and the Room # column is kept.
  eq(r.cases.map(c => [new Date(c.at).toTimeString().slice(0, 5), c.mins, c.unit, c.place, c.provider, c.number]), [
    ['08:00', 120, 'Cancer Center', '92 Second St, Room 210/220', 'Nolan', false], ['08:30', 120, 'Cancer Center', '92 Second St, Room 210', 'Dr. Halpern', false],
    ['09:00', 120, 'Cancer Center', '92 Second St, Room 210', 'Dr. Oka', false], ['11:10', 120, 'Cancer Center', '92 Second St, Room 210', 'Dr. Oka', false],
    ['16:00', 240, 'Inpatient Psychiatry', '6 St John', 'Brandt', false]], 'every row whole, LS Location split into unit and where, the room kept, no clock');
  // Found in review: a table scrolled half off the top keeps its rows above the next table's headings, and a line with
  // "time" in it under a card is no heading row.
  const twoTables = read([[0, 0, '8:00 AM'], [14, 0, 'Spanish'], [30, 0, 'Audiology'], [0, 4, '9:00 AM'], [14, 4, 'Spanish'], [30, 4, 'Oncology'],
    [0, 10, 'Time'], [14, 10, 'Language'], [30, 10, 'Unit'], [0, 14, '1:00 PM'], [14, 14, 'Spanish'], [30, 14, 'GI'], [0, 18, '2:00 PM'], [14, 18, 'Spanish'], [30, 18, 'ICU'], [0, 22, '3:00 PM'], [14, 22, 'Spanish'], [30, 22, 'ED']]);
  eq(brief(twoTables).map(c => c[0]), ['08:00', '09:00', '13:00', '14:00', '15:00'], 'rows over a second table\'s headings are kept');
  eq(brief(read([[0, 0, '9:00 AM'], [0, 2, 'Oncology'], [0, 6, 'Note'], [14, 6, 'first time'], [30, 6, 'Spanish'], [0, 10, '1:00 PM'], [0, 12, 'GI'], [0, 16, '2:00 PM'], [0, 18, 'ICU']])).map(c => c[0]), ['09:00', '13:00', '14:00'], '"first time" in a note is no heading row');
  eq(brief(read([[0, 0, 'Time'], [12, 0, 'Location'], [40, 0, 'Patient'], [0, 4, '9:00 AM'], [12, 4, 'X - RAY'], [40, 4, 'Ana Example'], [0, 8, '1:00 PM'], [12, 8, 'OB - GYN'], [40, 8, 'Pat Example']])).map(c => c[3]), ['X Ray', 'Ob Gyn'], 'a dash between two single words is no comma');
  const said = JSON.stringify(r).toLowerCase();
  eq(['ana', 'perez', 'luna', 'pablo', 'rios', 'soto', 'elena', 'vega', 'rosa', 'mora', 'iris', 'cruz', 'leon', '9000'].filter(b => new RegExp('\\b' + b).test(said)), [], 'no patient\'s name or file number comes out of it');
}
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
