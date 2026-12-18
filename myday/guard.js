/* My Day (docs/features/my-day.md): keeps patient details out. It works from a
   list of words that ARE allowed, since no list of names could ever be
   complete: anything that is not here never leaves a screenshot, and typed, it
   is asked about first. Never turn it into a list of blocked names, and never
   show or save the words it drops. Loaded by features/my-day.js when My Day
   opens; checked by tests/suites/my-day-privacy.mjs. */

// Each unit: the name that the app shows, then other ways that a schedule can write it.
export const UNIT_NAMES = [
  ["Audiology"], ["Oncology", "medical oncology", "hematology oncology", "hem onc", "heme onc"], ["Radiation Oncology", "rad onc"], ["Infusion", "infusion center"],
  ["Palliative", "palliative care", "palliative medicine"], ["Hospice"], ["Pediatrics", "pediatric", "peds"], ["Peds Surgery", "pediatric surgery", "peds surg"],
  ["Peds Oncology", "pediatric oncology", "peds onc"], ["Peds Cardiology", "pediatric cardiology"], ["Peds Neurology", "pediatric neurology"], ["Peds GI", "pediatric gastroenterology", "pediatric gi"], ["Peds Nephrology", "pediatric nephrology", "peds nephrology"], ["Peds Endocrinology", "pediatric endocrinology", "peds endo"],
  ["GI", "gastroenterology", "gastro"], ["Endoscopy", "endo"], ["Emergency", "emergency department", "emergency room", "ed", "er"], ["ICU", "intensive care", "intensive care unit"], ["NICU"], ["PICU"], ["CCU"], ["PACU", "recovery room"],
  ["Cardiology"], ["Cardiac Rehab", "card rehab", "cardiac rehabilitation", "cardiopulmonary rehab"], ["Cath Lab", "cardiac catheterization"], ["Vascular", "vascular surgery"],
  ["Surgery", "general surgery", "or", "operating room"], ["Same Day Surgery", "ambulatory surgery", "pre op", "preop"], ["Pre Admission Testing", "preadmission testing", "pre admission"], ["Plastic Surgery"], ["Neurosurgery"], ["Transplant"],
  ["Maternity", "labor and delivery", "labor delivery", "l d", "postpartum", "mother baby"], ["OB/GYN", "ob gyn", "obgyn", "obstetrics", "gynecology", "women's health", "womens health"], ["Maternal Fetal Medicine", "mfm", "perinatal"], ["Fertility"],
  ["Phys Rehab", "physical rehab", "physical rehabilitation", "rehabilitation", "rehab", "physical medicine"], ["Physical Therapy", "phys therapy"], ["Occupational Therapy", "occ therapy"], ["Speech Therapy", "speech language pathology", "speech pathology"],
  ["Child Development", "child dev", "developmental pediatrics"], ["Psychiatry", "behavioral health", "mental health", "psychology"], ["Social Work"], ["Nutrition", "dietitian"], ["Genetics", "genetic counseling"],
  ["Neurology"], ["Orthopedics", "orthopaedics", "ortho"], ["Urology"], ["Nephrology"], ["Dialysis"], ["Pulmonary", "pulmonology"], ["Sleep Lab", "sleep center"], ["Endocrinology", "diabetes", "diabetes education"], ["Rheumatology"],
  ["Dermatology"], ["Allergy", "allergy immunology", "immunology"], ["Infectious Disease"], ["Ophthalmology", "eye clinic"], ["ENT", "otolaryngology"], ["Dental", "dentistry", "oral surgery"], ["Podiatry"], ["Wound Care"], ["Pain Management", "pain medicine"], ["Anesthesia", "anesthesiology"],
  ["Radiology", "imaging", "diagnostic imaging"], ["MRI"], ["CT Scan", "ct", "cat scan"], ["Ultrasound", "sonogram"], ["X-Ray", "x ray", "xray"], ["Mammography", "breast imaging", "breast center"], ["Nuclear Medicine", "pet ct", "pet scan"], ["Lab", "laboratory", "blood draw", "phlebotomy"],
  ["Primary Care", "family medicine", "internal medicine"], ["Geriatrics"], ["Urgent Care"], ["Med Surg", "medical surgical"], ["Telemetry"], ["Stroke"], ["Registration", "admitting", "admissions"], ["Pharmacy"], ["Clinic"], ["Telehealth", "video visit", "phone call"],
];
export const UNITS = ["Oncology", "Palliative", "Pediatrics", "GI", "Emergency", "ICU", "Cardiology", "Surgery", "Maternity", "Phys Rehab", "Clinic", "Telehealth"];

// Buildings that the app knows from the start. The person adds others once, and they stay on that phone.
export const BUILDINGS = [
  ["Don Imus", "don imus pediatric center"], ["Sanzari", "joseph m sanzari", "joseph sanzari", "sanzari children's hospital", "sanzari childrens hospital"], ["Med Plaza", "medical plaza"],
  ["John Theurer", "john theurer cancer center", "jtcc", "theurer"], ["Helena Theurer", "helena theurer pavilion"], ["Gabrellian", "gabrellian pavilion"], ["Heart and Vascular"],
  ["Main Building", "main hospital"], ["Main Lobby"], ["Lobby"], ["Cancer Center"], ["Children's Hospital", "childrens hospital"], ["Outpatient Center"],
  // A number in a building's own name is no room (Jose, 2026-12-17: "1 Link is the building"). "St John" and
  // "92 Second St" are as the agency's email writes them ("6 ST JOHN - INPATIENT PSYCHIATRY", "CANCER CENTER - 92 SECOND ST").
  ["1 Link", "one link", "1link"], ["St John", "saint john"], ["92 Second St", "92 second street"], ["30 Prospect Ave", "30 prospect avenue"],
];
// These count only with a number or another place word beside them, since they can also be a last name.
const SIDES = ["north", "south", "east", "west", "main"];
const PLACE_WORDS = "floor fl flr level lvl suite ste unit wing tower pavilion pav building bldg plaza center ctr hospital clinic office entrance elevator desk reception waiting area hall station ground basement lower upper annex garden street ave avenue road parking room rm bed".split(" ");
const SMALL = "and of the for at in on to with near by a an no new follow up visit consult consultation exam session group class surg phys med peds card dev occ inpatient outpatient spanish interpreter interpreting".split(" ");

// A reader can glue a floor together ("1STFL", "FL3"): it is split back into its two words.
const GLUED = /^(\d{1,2}(?:st|nd|rd|th))(fl|flr|floor)$|^(fl|flr|floor|ste|suite)(\d{1,4}[a-z]?)$/;
export const wordsOf = (s) => String(s ?? "").toLowerCase().replace(/[’`]/g, "'").split(/[^a-z0-9'áéíóúüñ]+/i).filter(Boolean).flatMap((w) => { const m = GLUED.exec(w); return m ? m.slice(1).filter(Boolean) : [w]; });
const KNOWN = new Set([...UNIT_NAMES.flat().flatMap(wordsOf), ...SIDES, ...PLACE_WORDS, ...SMALL]);

// Record numbers, birth dates, phone numbers: never allowed, with no way around it.
// A hospital place never needs 5 digits in a row.
const ID = [/\d(?:[\s.\-]?\d){4,}/, /\b[a-z]{1,3}[\s-]?\d{5,}/i, /\b(?:mrn|dob|ssn|csn)(?![a-z])/i, /\b(?:m\.r\.n|d\.o\.b)\b/i, /\b(?:medical record|date of birth|birth ?date|social security|patient(?:'s)? (?:name|id|number))\b/i, /\b\d{1,2}[/-]\d{1,2}[/-](?:\d{2}|\d{4})\b/];
export const hasId = (s) => ID.some((r) => r.test(String(s ?? "")));

// A patient's room or bed, which can say who the patient is. Typed, it is asked about (2026-12-17); read from the
// agency email's Room # column it is kept (Jose, 2026-12-18: "Always keep it"). It works from the numbers
// that ARE allowed: a floor of 1 or 2 digits, a suite, and one small unit number beside a side or a building word
// ("West 5", "5 West", "Tower 2"). A number inside a building's own name ("1 Link", "92 Second St") and one small number
// before a building, its floor ("6 St John"), are allowed too: the buildings that the app knows, and those the person
// taught it (learned). Any other text with a digit in it could be a room ("Tower 4402", "W4402", "5 West 12", "Sanzari 202").
const FLOOR = { floor: "Fl", fl: "Fl", flr: "Fl", level: "Level", lvl: "Level" };
const LABEL = { ...FLOOR, suite: "Suite", ste: "Suite" };
const NUMBER = /^\d{1,4}[a-z]?$/;
const SMALL_NUMBER = /^\d{1,2}[a-z]?$/;
const BESIDE = new Set([...SIDES, "tower", "pavilion", "pav", "building", "bldg", "wing", "unit"]);
const ROOM = /^(?:rooms?|rms?|beds?|bay|cubicle|pod|stall)$/;
const numberFits = (label, n) => (FLOOR[label] ? SMALL_NUMBER : NUMBER).test(n ?? "");
// Where the names of known buildings stand in the words: every word of them, and the first.
function buildingsIn(words, learned) {
  const inside = new Set(), first = new Set();
  for (const name of [...learned, ...BUILDINGS.flat()]) {
    const own = wordsOf(name);
    for (let i = 0; own.length && i + own.length <= words.length; i++) if (own.every((w, k) => words[i + k] === w)) { first.add(i); own.forEach((_, k) => inside.add(i + k)); }
  }
  return { inside, first };
}
// A floor before a building is digits alone, never after a room word, a number word or another building ("Rm 12
// Sanzari", "No. 12 Sanzari", "Med Plaza 12 Sanzari"); with "#" anywhere before a number, never ("#12 Sanzari").
const NUMBERED = /(?:#|\bno\.?|\bnums?\.?|\bnumber)\s*\d/i;
const floorBefore = (words, i, first, inside, raw) => /^[1-9]\d?$/.test(words[i] ?? "") && first.has(i + 1) && !inside.has(i - 1) && !NUMBERED.test(raw)
  && !/\d/.test(words[i - 1] ?? "") && !LABEL[words[i - 1]] && !ROOM.test(words[i - 1] ?? "") && !/^(?:no|num|nums|number)$/.test(words[i - 1] ?? "");
export const hasRoom = (s, learned = []) => {
  const words = wordsOf(s), digit = (w) => /\d/.test(w ?? ""), known = buildingsIn(words, learned);
  return words.some((w, i) => {
    const before = words[i - 1] ?? "", after = words[i + 1] ?? "";
    if (known.inside.has(i)) return false;
    if (ROOM.test(w)) return digit(after) || /^[a-z]$/.test(after) || digit(before);
    if (!digit(w)) return false;
    if (/^\d{1,2}(?:st|nd|rd|th)$/.test(w)) return !FLOOR[after];
    if (/^(?:fl|floor|flr|level|lvl)\d{1,2}$|^(?:ste|suite)\d{1,4}[a-z]?$/.test(w)) return false;
    if (LABEL[before]) return !numberFits(before, w);
    // A floor before a building ("6 St John"), never a second number ("5 6 St John").
    if (floorBefore(words, i, known.first, known.inside, s)) return false;
    // One small number beside "West" or "Tower". A second one ("5 West 12") is the room.
    if (!SMALL_NUMBER.test(w)) return true;
    if (BESIDE.has(before)) return digit(words[i - 2]) && !LABEL[words[i - 3]];
    return !SIDES.includes(after);
  });
};

// When the person says a number was a room (Jose, 2026-12-17: numbers are asked about, not refused): the room words
// and every number go, except a floor's or a suite's ("Sanzari Fl 2 Room 412" is "Sanzari Fl 2").
export const takeOutRoom = (s) => {
  const words = String(s ?? "").trim().split(/\s+/), key = (w) => wordsOf(w)[0] ?? "";
  let out = words.filter((w, i) => !ROOM.test(key(w)) && !(/\d/.test(w) && !LABEL[key(words[i - 1])] && !(/^\d{1,2}(?:st|nd|rd|th)$/i.test(key(w)) && FLOOR[key(words[i + 1])]) && !/^(?:fl|floor|flr|level|lvl)\d{1,2}$|^(?:ste|suite)\d{1,4}[a-z]?$/i.test(w.replace(/[^a-z0-9]/gi, ""))));
  if (hasRoom(out.join(" "))) out = out.filter((w) => !/\d/.test(w));
  return out.join(" ").replace(/^[\s,;:-]+|[\s,;:-]+$/g, "").replace(/\s+([,;])/g, "$1");
};
// A number that the person said is part of the place is remembered with the whole place ("Tower 412").
export const numberedPlace = (s) => String(s ?? "").trim().replace(/\s+/g, " ").replace(/[,;.]+$/, "").slice(0, 60);

// "Building B" and "Entrance C" are places. A letter anywhere else can be an initial, so it is asked about.
const LETTERED = new Set(["building", "bldg", "wing", "tower", "unit", "entrance", "elevator", "pavilion", "floor", "fl", "suite", "ste"]);

// Words that stand in a unit or a place, and are names too ("X-Ray" and Ray, "West 5" and April West). They pass only
// inside a known name of two words or more, or a side with a number or a place word beside it.
const DOUBLE = new Set([...SIDES.filter((w) => w !== "main"), "hall", "garden", "ray", "baby", "mother", "heart", "street", "park"]);
const sidePasses = (words, i) => SIDES.includes(words[i]) && [words[i - 1], words[i + 1]].some((w) => w && (/^\d{1,2}[a-z]?$/.test(w) || (PLACE_WORDS.includes(w) && !DOUBLE.has(w))));

// The words that the app does not know. A name is always among them, unless the person said that it is a place.
// "John Theurer" is a building, so it passes as a whole. "John" on its own does not.
export const unknownWords = (s, learned = []) => {
  const words = wordsOf(s), fine = new Set();
  for (const name of [...learned, ...BUILDINGS.flat(), ...UNIT_NAMES.flat().filter((n) => wordsOf(n).length > 1)]) {
    const own = wordsOf(name);
    for (let i = 0; own.length && i + own.length <= words.length; i++) if (own.every((w, k) => words[i + k] === w)) own.forEach((_, k) => fine.add(i + k));
  }
  const odd = words.filter((w, i) => !fine.has(i) && (DOUBLE.has(w) ? !sidePasses(words, i) : !KNOWN.has(w) && !/^(?:[a-z]+)?\d{1,4}[a-z]?$/.test(w) && !/^\d{1,2}(?:st|nd|rd|th)$/.test(w) && !(w.length === 1 && LETTERED.has(words[i - 1]))));
  // "Ed" alone is the emergency department. Beside a word that is not known, it is a name.
  if (odd.length) words.forEach((w, i) => { if (w === "ed" && !fine.has(i)) odd.push(w); });
  return [...new Set(odd)];
};
// The text without the words that were a name.
export const takeOut = (s, odd) => String(s).split(/\s+/).filter((w) => !wordsOf(w).some((x) => odd.includes(x))).join(" ");
// What to remember when the person says that a text is a place: "Hill Tower" from "Hill Tower Fl 3".
export const nameOfPlace = (s) => String(s).split(/\s+/).filter((w) => { const k = wordsOf(w)[0] ?? ""; return k && !LABEL[k] && !ROOM.test(k) && !/^\d/.test(k); }).join(" ").replace(/[,;.]+$/, "");

// ---- Finding units and places in words that a computer read, where a letter can be wrong
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const READABLE = new Set([...KNOWN, ...BUILDINGS.flat().flatMap(wordsOf)]);
// Mends 1 wrong letter in a long word, if just 1 known word is that close. A word that is right is never touched:
// "audiology" must not turn into "cardiology". In doubt the word stays as it is, and the person sees an empty field.
export function mend(words, learned = []) {
  const all = new Set([...READABLE, ...learned.flatMap(wordsOf)]);
  return words.map((w) => {
    if (all.has(w) || w.length < 5 || /\d/.test(w)) return w;
    const close = [...all].filter((k) => k.length >= 5 && Math.abs(k.length - w.length) <= 1 && distance(w, k) === 1);
    return close.length === 1 ? close[0] : w;
  });
}
// Every place where a known name stands in the words: the longest first, and none inside another.
export function findNames(words, names) {
  const phrases = names.flatMap((all) => all.map((p) => ({ name: all[0], words: wordsOf(p) }))).sort((a, b) => b.words.length - a.words.length || b.words.join("").length - a.words.join("").length);
  const taken = new Set(), hits = [];
  for (const p of phrases) for (let i = 0; i + p.words.length <= words.length; i++) {
    if (p.words.some((w, k) => taken.has(i + k) || words[i + k] !== w)) continue;
    p.words.forEach((_, k) => taken.add(i + k));
    hits.push({ name: p.name, from: i, to: i + p.words.length });
  }
  return hits.sort((a, b) => a.from - b.from);
}

// Builds a place from known pieces alone, such as "Don Imus Fl 3". Anything else in the words is left behind.
// raw: the text that the words came from, when there is one ("#12 Sanzari": the "#" is gone from the words).
export function placeOf(words, learned = [], raw = "") {
  const parts = [], used = new Set(), add = (s, ...at) => { if (!parts.some((p) => p.s === s)) parts.push({ s, at: at[0] }); at.forEach((i) => used.add(i)); };
  for (const h of findNames(words, [...learned.map((l) => [l]), ...BUILDINGS])) {
    // A bare number after a building is left out: it could be a patient's room. One small number before it is its
    // floor ("6 St John"), unless it is part of something else ("1:30", "Fl 3").
    const floor = words[h.from - 1], at = Array.from({ length: h.to - h.from }, (_, k) => h.from + k);
    if (!/\d/.test(h.name) && !used.has(h.from - 1) && floorBefore(words, h.from - 1, new Set([h.from]), new Set(), raw)) add(`${floor} ${h.name}`, h.from - 1, ...at);
    else add(h.name, ...at);
  }
  words.forEach((w, i) => {
    if (used.has(i)) return;
    const n = words[i + 1], label = LABEL[w], th = /^(\d{1,2})(?:st|nd|rd|th)$/.exec(w);
    if (label && numberFits(w, n) && !used.has(i + 1)) add(`${label} ${n.toUpperCase()}`, i, i + 1);
    else if (th && n && /^(floor|fl|flr)$/.test(n)) add(`Fl ${th[1]}`, i, i + 1);
    else if (/^[1-9]\d?$/.test(w) && SIDES.includes(n) && !/\d/.test(words[i - 1] ?? "") && !used.has(i + 1)) add(`${w} ${n[0].toUpperCase()}${n.slice(1)}`, i, i + 1);
    else if (SIDES.includes(w) && n && !/^\d/.test(words[i + 2] ?? "") && (SMALL_NUMBER.test(n) || ["wing", "tower", "pavilion", "building", "bldg", "lobby", "entrance"].includes(n)) && !used.has(i + 1)) add(`${w[0].toUpperCase()}${w.slice(1)} ${n[0].toUpperCase()}${n.slice(1)}`, i, i + 1);
  });
  return parts.map((p) => p.s).join(" ").slice(0, 60);
}
