// Applies one likely bug at a time to src/, runs the tests, and restores the file. Every mutation must
// make the tests fail. Run: node scripts/mutation-check.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const MUTATIONS = [
  ['src/date.ts', 'Math.min(day, lastDay)', 'day', 'R.131(4): no last-day-of-month clamp'],
  ['src/date.ts', 'Math.min(day, lastDay)', 'lastDay', 'R.131(4): always the last day of the month'],
  ['src/date.ts', 'month - 1 + months', 'month + months', 'R.131(4): one month too many'],
  ['src/date.ts', 'return addDays(event, 1);', 'return event;', 'R.131(2): start on the event day'],
  ['src/date.ts', 'days * MS_PER_DAY', '(days + 1) * MS_PER_DAY', 'addDays off by one'],
  ['src/calendars.ts', 'day === 0 || day === 6 || ', '', 'R.134(1): weekends open'],
  ['src/calendars.ts', 'day === 0 || day === 6', 'day === 0', 'R.134(1): Saturday open'],
  ['src/calendars.ts', 'day === 0 || day === 6', 'day === 6', 'R.134(1): Sunday open'],
  ['src/calendars.ts', ' || closedDays.some((closed) => closed.date === date)', '', 'R.134(1): calendar ignored'],
  ['src/calendars.ts', 'if (!closed) return { to: day, missing: null };', 'if (!closed || day !== date) return { to: day, missing: null };', 'R.134(1): roll one day only'],
  ['src/calendars.ts', '  if (missing === null) sources.push(calendars.calendar(office, yearOf(to)).source.cite);\n', '', 'trace: last calendar not cited'],
  ['src/calendars.ts', 'return { to: day, missing: error };', 'return { to: addDays(day, 1), missing: error };', 'missing calendar: a day later than the loaded calendars give'],
  ['src/calendars.ts', '    record.push({ office, year: missing.year, to });\n', '', 'missing calendar: the roll not recorded'],
  ['src/calendars.ts', 'if (record === undefined) throw missing;', "if (record === undefined) return { op: 'closure-roll', from, to, cite: '' };", 'missing calendar: a period rule gets a day'],
  ['src/calendars.ts', 'yearOf(date));\n  const day', 'yearOf(date) - 1);\n  const day', 'calendar of the wrong year'],
  ['src/calendars/epo-2025.ts', "      ['2025-05-05', 'Liberation Day'],\n", '', 'calendar: one-office day dropped (2025)'],
  ['src/calendars/epo-2026.ts', "      ['2026-04-27', \"King's Day\"],\n", '', 'calendar: one-office day dropped (2026)'],
  ['src/calendars/epo-2026.ts', "      ['2026-01-01', \"New Year's Day\"],\n", '', 'calendar: New Year dropped'],
  ['src/calendars/epo-2027.ts', "      ['2027-03-08', \"International Women's Day\"],\n", '', 'calendar: one-office day dropped (2027)'],
  ['src/calendars/epo-2027.ts', "['2027-11-01', \"All Saints' Day\"]", "['2027-11-02', \"All Saints' Day\"]", 'calendar: wrong day (2027)'],
  ['src/calendars/epo-2025.ts', "['2025-12-29', 'Bridging day']", "['2025-12-22', 'Bridging day']", 'calendar: wrong day'],
  ['src/rules/ep-r71-3-grant-communication.v1.ts', 'const PERIOD_MONTHS = 4;', 'const PERIOD_MONTHS = 2;', 'R.71(3): wrong period'],
  ['src/rules/ep-r71-3-grant-communication.v1.ts', 'const DELIVERY_GRACE_DAYS = 7;', 'const DELIVERY_GRACE_DAYS = 10;', 'R.126(2): ten-day rule'],
  ['src/rules/ep-r71-3-grant-communication.v1.ts', 'lateDays > DELIVERY_GRACE_DAYS', 'lateDays >= DELIVERY_GRACE_DAYS', 'R.126(2): note at exactly seven days'],
  ['src/rules/ep-r71-3-grant-communication.v1.ts', 'return { due: roll.to,', 'return { due: expiry,', 'due without the R.134(1) roll'],
  ['src/rules/ep-r71-3-grant-communication.v1.ts', "parseLocalDate('2023-11-01')", "parseLocalDate('2023-11-02')", 'effectiveFrom one day late'],
  ['src/rules/ep-r71-3-grant-communication.v1.ts', "parseLocalDate('2023-11-01')", "parseLocalDate('2023-10-31')", 'effectiveFrom one day early'],
  ['src/rules/ep-a94-3-examination-communication.v1.ts', 'minMonths: 2,', 'minMonths: 1,', 'R.132(2): one month allowed'],
  ['src/rules/ep-a94-3-examination-communication.v1.ts', 'maxMonths: 6,', 'maxMonths: 7,', 'R.132(2): seven months allowed'],
  ['src/rules/ep-a94-3-examination-communication.v1.ts', 'maxMonths: 6,', 'maxMonths: 4,', 'R.132(2): six months refused'],
  ['src/rules/ep-a94-3-examination-communication.v1.ts', 'addMonths(documentDate, periodMonths)', 'addMonths(documentDate, 4)', 'A.94(3): period of the communication ignored'],
  ['src/rules/ep-a94-3-examination-communication.v1.ts', 'const DELIVERY_GRACE_DAYS = 7;', 'const DELIVERY_GRACE_DAYS = 10;', 'A.94(3): ten-day rule'],
  ['src/rules/ep-a94-3-examination-communication.v1.ts', 'return { due: roll.to,', 'return { due: expiry,', 'A.94(3): due without the R.134(1) roll'],
  ['src/rules/ep-a94-3-examination-communication.v1.ts', "parseLocalDate('2023-11-01')", "parseLocalDate('2023-11-02')", 'A.94(3): effectiveFrom one day late'],
  ['src/rule.ts', 'value < range.minMonths || value > range.maxMonths', 'value > range.maxMonths', 'period below the range accepted'],
  ['src/rule.ts', "if (value === undefined || value === null) {", "if (value === undefined) {", 'null period not refused as missing'],
  ['src/rule.ts', "typeof value !== 'number' || !Number.isInteger(value)", "typeof value !== 'number'", 'fractional period accepted'],
  ['src/rule.ts', "if (invalid !== null) return refuse('invalid-input', invalid);", '', 'unparsed input accepted'],
  ['src/rule.ts', 'input.documentDate < rule.effectiveFrom', 'input.documentDate <= rule.effectiveFrom', 'effectiveFrom excluded'],
  ['src/rule.ts', "if (error instanceof CalendarMissing) return refuse('calendar-missing', error.message);", "if (error instanceof CalendarMissing) return { ok: true, due: input.documentDate, trace: [], notes: [], remedies: [] };", 'missing calendar gives a date'],
  ['src/rules/ep-renewal-application.v1.ts', 'return year === FIRST_YEAR ? 6 : 3;', 'return year === FIRST_YEAR ? 5 : 3;', 'R.51(1): wrong earliest day of the 3rd year'],
  ['src/rules/ep-renewal-application.v1.ts', 'return year === FIRST_YEAR ? 6 : 3;', 'return year === FIRST_YEAR ? 6 : 4;', 'R.51(1): wrong earliest day of later years'],
  ['src/rules/ep-renewal-application.v1.ts', 'return year === FIRST_YEAR ? 6 : 3;', 'return 6;', 'R.51(1): six months of prepayment for every year'],
  ['src/rules/ep-renewal-application.v1.ts', 'return endOfMonth(plainDue(filingDate, year), -prepaymentMonths(year));', 'return addMonths(plainDue(filingDate, year), -prepaymentMonths(year));', 'R.51(1): earliest day not at a month end'],
  ['src/rules/ep-renewal-application.v1.ts', 'return endOfMonth(anniversary(filingDate, year), 0);', 'return anniversary(filingDate, year);', 'R.51(1): due on the anniversary'],
  ['src/rules/ep-renewal-application.v1.ts', 'return addMonths(filingDate, 12 * (year - 1));', 'return addMonths(filingDate, 12 * year);', 'Art.86(1): one year off'],
  ['src/rules/ep-renewal-application.v1.ts', 'const GRACE_MONTHS = 6;', 'const GRACE_MONTHS = 7;', 'R.51(2): wrong end of grace'],
  ['src/rules/ep-renewal-application.v1.ts', 'to: endOfMonth(this.due, GRACE_MONTHS),', 'to: addMonths(this.due, GRACE_MONTHS),', 'R.51(2), J 4/91: grace not to a month end'],
  ['src/rules/ep-renewal-application.v1.ts', 'graceEnd: roll.to,', 'graceEnd: this.grace.to,', 'R.134(1): grace without the roll'],
  ['src/rules/ep-renewal-application.v1.ts', 'const SURCHARGE_PERCENT = 50;', 'const SURCHARGE_PERCENT = 40;', 'RFees Art. 2(1), item 5: wrong additional fee'],
  ['src/rules/ep-renewal-application.v1.ts', 'from: addDays(this.last, 1),', 'from: this.last,', 'surcharge from the last day without it'],
  ['src/rules/ep-renewal-application.v1.ts', 'if (this.lastIsDueDate) this.closedDueDateNote();', '', 'no note for a closed due date'],
  ['src/rules/ep-renewal-application.v1.ts', 'const EURO_PCT_MONTHS = 31;', 'const EURO_PCT_MONTHS = 30;', 'R.159(1): wrong Euro-PCT period'],
  ['src/rules/ep-renewal-application.v1.ts', 'if (end <= this.due) return;', 'return;', 'A-X, 5.2.4: no Euro-PCT deferral'],
  ['src/rules/ep-renewal-application.v1.ts', 'this.euroPct(euroPct.priorityDate ?? this.facts.filingDate)', 'this.euroPct(this.facts.filingDate)', 'R.159(1): priority date ignored'],
  ['src/rules/ep-renewal-application.v1.ts', "      to: addMonths(end, GRACE_MONTHS),\n      cite: 'Rule 51(2) EPC: six months from the deferred due date", "      to: endOfMonth(end, GRACE_MONTHS),\n      cite: 'Rule 51(2) EPC: six months from the deferred due date", 'J 1/89: deferred grace to a month end'],
  ['src/rules/ep-renewal-application.v1.ts', 'const WINDOW_MONTHS = 4;', 'const WINDOW_MONTHS = 3;', 'R.51(3) and (4): wrong window'],
  ['src/rules/ep-renewal-application.v1.ts', 'if (this.due <= filedOn) {', 'if (this.due < filedOn) {', 'R.51(3): a fee due on the filing day is not a back fee'],
  ['src/rules/ep-renewal-application.v1.ts', "        to: addMonths(filedOn, GRACE_MONTHS),", "        to: endOfMonth(filedOn, GRACE_MONTHS),", 'R.51(3): back-fee grace to a month end'],
  ['src/rules/ep-renewal-application.v1.ts', '    if (this.earliest < filedOn) {', '    if (false) {', 'R.51(3): earliest day before the divisional exists'],
  ['src/rules/ep-renewal-application.v1.ts', 'if (loss < this.due && this.due <= notified) {', 'if (loss <= this.due && this.due <= notified) {', 'R.51(4): the loss day under (a)'],
  ['src/rules/ep-renewal-application.v1.ts', '      if (loss < graceEnd) {', '      if (false) {', 'R.51(4)(b) ignored'],
  ['src/rules/ep-renewal-application.v1.ts', '    if (this.due <= window) {', '    if (this.due < window) {', 'window end excluded'],
  ['src/rules/ep-renewal-application.v1.ts', '    if (this.due <= extended) {', '    if (false) {', 'no note when only R.134(1) reaches the due date'],
  ['src/rules/ep-renewal-application.v1.ts', "effectiveFrom: parseLocalDate('2018-04-01'),", "effectiveFrom: parseLocalDate('2018-03-31'),", 'renewal: effectiveFrom one day early'],
  ['src/renewal.ts', "if (problem !== null) return { ok: false, error: 'invalid-input', detail: problem };", '', 'renewal: unparsed facts accepted'],
  ['src/renewal.ts', "return { ok: false, year, right, payTo, rule: ref, error: 'calendar-missing', detail: `year ${year}: ${error.message}` };", 'return { ok: true, year };', 'renewal: missing calendar gives a year'],
  ['src/renewal.ts', 'const day = dates[rule.effectiveBy];\n          if (outside(day)) return notEffective(day);', 'const day = dates[rule.effectiveBy];', 'renewal: computed earliest day not checked'],
  ['src/renewal.ts', 'if (day !== undefined && outside(day)) return notEffective(day);', '', 'renewal: uncomputed year not checked'],
  ['src/renewal.ts', 'if (first === undefined) return dates;', 'return dates;', 'missing calendar: no note'],
  ['src/renewal.ts', 'const moved = MOVABLE.filter(', 'const moved = [].filter(', 'missing calendar: the days that may be later not named'],
  ['src/renewal.ts', 'const years = [...new Set(missing.map((roll) => roll.year))]', 'const years = [...new Set(missing.map((roll) => roll.year + 1))]', 'missing calendar: the wrong year named'],
  ['src/date.ts', 'Date.UTC(year, month + months, 0)', 'Date.UTC(year, month + months, 1)', 'endOfMonth: first day of the next month'],
  ["src/renewal.ts", "if (mentionDate <= anniversary(filingDate, year)) return year;", "if (mentionDate < anniversary(filingDate, year)) return year;", "Guidelines A-X 5.2.4: a mention on the anniversary in the next year"],
  ["src/schedule.ts", "(year) => year.year <= last &&", "(year) => year.year < last &&", "Art. 86(2): the year of the mention not paid to the EPO"],
  ["src/schedule.ts", "if (unitaryEffect && replaced.length > 0) {", "if (false) {", "Reg. 1257/2012 Art. 4(2): UP and DE accepted"],
  ["src/schedule.ts", "dueOf(year, filingDate, null) > lapse.date", "dueOf(year, filingDate, null) >= lapse.date", "lapse: the year due on the lapse day dropped"],
  ["src/rules/national.ts", "if (due <= addMonths(mention, 2)) {", "if (false) {", "Art. 141(2) EPC ignored"],
  ["src/rules/national.ts", "if (earliest < mention) {", "if (false) {", "national fee payable before the mention of grant"],
  ["src/rules/ep-renewal-de.v1.ts", "date: endOfMonth(due, 2)", "date: endOfMonth(due, 3)", "DE § 7(1): wrong period without surcharge"],
  ["src/rules/ep-renewal-de.v1.ts", "date: endOfMonth(due, 6)", "date: endOfMonth(due, 7)", "DE § 7(1): wrong end of grace"],
  ["src/rules/ep-renewal-de.v1.ts", "date: endOfMonth(due, -12)", "date: endOfMonth(due, -11)", "DE § 5(2): wrong earliest day"],
  ["src/rules/ep-renewal-de.v1.ts", "owed: (year) => year >= 3,", "owed: (year) => year >= 4,", "DE § 17 PatG: no 3rd-year fee"],
  ["src/rules/ep-renewal-ch.v1.ts", " || (year === 3 && due >= NEW_LAW)", "", "CH: 3rd-year fee from 2027-03-01 ignored"],
  ["src/rules/ep-renewal-ch.v1.ts", "date: endOfMonth(due, -2)", "date: endOfMonth(due, -3)", "CH: wrong earliest day"],
  ["src/rules/ep-renewal-ch.v1.ts", "date: endOfMonth(due, 3)", "date: endOfMonth(due, 2)", "CH: wrong period without surcharge"],
  ["src/rules/ep-renewal-gb.v1.ts", "if (mention <= addMonths(fourth, -3)) return null;", "if (mention <= fourth) return null;", "GB r. 37(4): three months before the 4th anniversary ignored"],
  ["src/rules/ep-renewal-gb.v1.ts", "const isA = caseA > caseB;", "const isA = caseA < caseB;", "GB r. 37(4): the earlier date, not the later"],
  ["src/rules/ep-renewal-gb.v1.ts", "const table = from < FEES_CHANGE ?", "const table = from <= FEES_CHANGE ?", "GB fees: the old table on 1 April 2026"],
  ["src/rules/ep-renewal-gb.v1.ts", "return addDays(endOfMonth(due, -3), 1);", "return addDays(endOfMonth(due, -4), 1);", "GB r. 38(2): wrong renewal period"],
  ["src/rules/ep-renewal-gb.v1.ts", "owed: (year) => year >= 5,", "owed: (year) => year >= 4,", "GB r. 37(2): fee before the 4th anniversary"],
  ["src/rules/ep-renewal-nl.v1.ts", "date: endOfMonth(addMonths(mention, 2), 0),", "date: addMonths(mention, 2),", "NL art. 61(2): no month end for the first fee"],
  ["src/rules/ep-renewal-nl.v1.ts", "owed: (year) => year >= 4,", "owed: (year) => year >= 3,", "NL: fee before the 4th year"],
  ["src/rules/national.ts", "  return { from, date: sameDay, cite, notes };", "  return { from, date: monthEnd, cite, notes };", "six months: the later reading"],
  ["src/rules/ep-renewal-fr.v1.ts", "    art141End === null", "    true", "FR R. 614-16: grace not from the Art. 141(2) period"],
  ["src/rules/ep-renewal-it.v1.ts", "owed: (year) => year >= 5,", "owed: (year) => year >= 4,", "IT: fee before the 5th year"],
  ["src/rules/ep-renewal-it.v1.ts", "amount: 100 }", "amount: 50 }", "IT: wrong late fee"],
  ["src/rules/ep-renewal-es.v1.ts", "date: endOfMonth(due, 9),", "date: endOfMonth(due, 8),", "ES art. 185: wrong end of grace"],
  ["src/rules/ep-renewal-es.v1.ts", "date: addDays(due, 1),", "date: due,", "ES: payment on the due date"],
  ["src/rules/ep-renewal-es.v1.ts", "percent: 25 }", "percent: 50 }", "ES art. 185: wrong first surcharge"],
  ["src/rules/up-renewal.v1.ts", "let earliest = endOfMonth(plain, -3);", "let earliest = endOfMonth(plain, -6);", "UP Rule 13(2): wrong earliest day"],
  ["src/rules/up-renewal.v1.ts", "if (plain <= notified) {", "if (plain < notified) {", "UP Rule 13(5): the notification day excluded"],
  ["src/rules/up-renewal.v1.ts", "const window = addMonths(notified, 3);", "const window = addMonths(notified, 2);", "UP Rule 13(4): wrong window"],
  ["src/rules/up-renewal.v1.ts", "graceEnd: end.to,", "graceEnd: grace.to,", "UP: grace without Rule 134(1)"],
  ["src/rules/up-renewal.v1.ts", "trace.push({ ...roll, cite: `${roll.cite}; Rule 20(2)(g) UPR; ${UP_GUIDELINES} 3.8: the due date stays, the last day of payment moves` });\n      last = roll.to;", "trace.push({ ...roll, cite: `${roll.cite}; Rule 20(2)(g) UPR; ${UP_GUIDELINES} 3.8: the due date stays, the last day of payment moves` });\n      last = plain;", "UP Guidelines 3.8: a closed due date not moved"],
  ["src/rules/us-maintenance.v1.ts", "const due = addMonths(grantDate, 12 * after + 6);", "const due = addMonths(grantDate, 12 * after + 5);", "US 1.362(d): wrong due date"],
  ["src/rules/us-maintenance.v1.ts", "const graceEnd = addMonths(grantDate, 12 * year);", "const graceEnd = addMonths(grantDate, 12 * year - 1);", "US 1.362(e): wrong end of grace"],
  ["src/rules/us-maintenance.v1.ts", "      open = later;", "", "US: window opening on 28 February"],
  ["src/rules/up-renewal.v1.ts", "if (earliest < floor) {", "if (false) {", "UP Guidelines 3.9: payment before the request"],
  ["src/rules/up-renewal.v1.ts", "const floor = requested ?? notified;", "const floor = notified;", "UP: the request date ignored"],
  ["src/rules/ep-renewal-gb.v1.ts", "const caseB = anniversary(filingDate, yearOfMention);", "const caseB = anniversary(filingDate, onAnniversary ? yearOfMention + 1 : yearOfMention);", "GB: a mention on an anniversary skips a year"],
];

const survivors = [];
for (const [file, from, to, name] of MUTATIONS) {
  const original = readFileSync(file, 'utf8');
  if (!original.includes(from)) throw new Error(`mutation "${name}" does not apply to ${file}`);
  writeFileSync(file, original.replace(from, to));
  let killed = false;
  try {
    execFileSync(process.execPath, ['--test', ...(process.env.TESTS ?? 'test/engine.test.mjs test/golden.test.mjs test/oracle.test.mjs test/renewal.test.mjs test/schedule.test.mjs test/calendar-missing.test.mjs').split(' ')], { stdio: 'ignore' });
  } catch {
    killed = true;
  } finally {
    writeFileSync(file, original);
  }
  console.log(`${killed ? 'killed  ' : 'SURVIVED'} ${name}`);
  if (!killed) survivors.push(name);
}
if (survivors.length > 0) {
  console.error(`${survivors.length} mutation(s) survived`);
  process.exit(1);
}
