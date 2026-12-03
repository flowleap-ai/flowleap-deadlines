// A renewal year that needs a calendar of closed days that is not loaded (version 0.2.0). The year keeps
// the days that need no calendar, and a roll of Rule 134(1) EPC stops at the first day of a year with no
// calendar. A closure only moves a day later, so each day given is the earliest of the days that the full
// calendar could give: a payment by it is in time. A note of the kind `calendar-missing` names the office,
// the missing years and the days that may be later. The library never fills a stand-in calendar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { calendars, epo2025, epo2026, epo2027, epoCalendars, parseLocalDate, renewalSchedule, rollClosure } from '../src/index.ts';
import { closureRollStep } from '../src/calendars.ts';
import { defineRenewalRule } from '../src/renewal.ts';

const one = (matter, right, number, cal = epoCalendars) => {
  const schedule = renewalSchedule(matter, cal);
  assert.equal(schedule.ok, true, schedule.detail);
  return schedule.years.find((year) => year.right === right && year.year === number);
};
const dates = ({ earliestPayment, due, lastDayWithoutSurcharge, graceEnd }) => ({ earliestPayment, due, lastDayWithoutSurcharge, graceEnd });

test('an EP year after the last calendar gives the due date of Rule 51(1) EPC and the note', () => {
  // Filing 2026-05-10; year 5 starts after the 4th anniversary, 2030-05-10: due 2030-05-31 (Fri), earliest
  // three months before, 2030-02-28; the grace ends on the last day of the 6th month, 2030-11-30 (Sat), which
  // Rule 134(1) EPC moves later, but no calendar of 2030 is loaded.
  const year = one({ office: 'EP', filingDate: parseLocalDate('2026-05-10') }, 'EP', 5);
  assert.equal(year.ok, true);
  assert.deepEqual(dates(year), { earliestPayment: '2030-02-28', due: '2030-05-31', lastDayWithoutSurcharge: '2030-05-31', graceEnd: '2030-11-30' });
  assert.deepEqual(year.notes, [
    {
      kind: 'calendar-missing',
      cite: 'Rule 134(1) EPC',
      office: 'EPO',
      years: [2030],
      dates: ['lastDayWithoutSurcharge', 'graceEnd'],
      text: 'No EPO calendar of closed days for 2030 is loaded. The last day without the surcharge (2030-05-31) and the end of grace (2030-11-30) may be later, when an EPO filing office is closed. The days given are the earliest that the calendar can give, so a payment by them is in time.',
    },
  ]);
  const roll = year.trace.at(-1);
  assert.deepEqual([roll.op, roll.from, roll.to], ['closure-roll', '2030-11-30', '2030-11-30']);
  assert.match(roll.cite, /^Rule 134\(1\) EPC; no EPO calendar of 2030 is loaded: the day may be later/);
});

test('a Unitary Patent year after the last calendar gives its dates and the note; its due date stays, its last day may be later', () => {
  // Filing 2020-04-15, mention 2025-02-12, unitary effect notified 2025-03-10. Year 10: due on the last day of
  // the month of the anniversary, 2029-04-30 (Rule 13(2) UPR); earliest three months before, 2029-01-31; the
  // grace to the last day of the 6th month, 2029-10-31. Rule 20(2)(g) UPR and UP Guidelines 3.8: the due date
  // stays and the last day of payment moves when the EPO is closed; no calendar of 2029 is loaded.
  const matter = {
    office: 'EP',
    filingDate: parseLocalDate('2020-04-15'),
    grant: { mentionDate: parseLocalDate('2025-02-12') },
    unitaryEffect: { notifiedOn: parseLocalDate('2025-03-10') },
  };
  const year = one(matter, 'UP', 10);
  assert.equal(year.ok, true);
  assert.deepEqual(dates(year), { earliestPayment: '2029-01-31', due: '2029-04-30', lastDayWithoutSurcharge: '2029-04-30', graceEnd: '2029-10-31' });
  const note = year.notes.find((candidate) => candidate.kind === 'calendar-missing');
  assert.deepEqual([note.office, note.years, note.dates], ['EPO', [2029], ['lastDayWithoutSurcharge', 'graceEnd']]);
});

/** Every filing day from 2016 to 2027, in four kinds of matter: plain, granted in seven states, a Unitary Patent, a US patent. */
function* matters() {
  const iso = (d) => d.toISOString().slice(0, 10);
  const plus = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000);
  for (let d = new Date(Date.UTC(2016, 0, 1)); d <= new Date(Date.UTC(2027, 11, 31)); d = new Date(d.getTime() + 86_400_000)) {
    const filing = iso(d);
    const mention = iso(plus(filing, 4 * 365 + 100));
    yield { office: 'EP', filingDate: parseLocalDate(filing) };
    yield { office: 'EP', filingDate: parseLocalDate(filing), grant: { mentionDate: parseLocalDate(mention) }, validations: ['DE', 'FR', 'GB', 'NL', 'IT', 'ES', 'CH'] };
    yield { office: 'EP', filingDate: parseLocalDate(filing), grant: { mentionDate: parseLocalDate(mention) }, unitaryEffect: { notifiedOn: parseLocalDate(iso(plus(mention, 30))) }, validations: ['GB', 'ES', 'CH'] };
    yield { office: 'US', grantDate: parseLocalDate(filing) };
  }
}
const missingNote = (year) => year.notes.find((note) => note.kind === 'calendar-missing');

test('a year whose calendars are loaded gives the same answer as version 0.1.0', () => {
  // The fingerprint of every year that version 0.1.0 (4be2afb) computed for these matters: 633,880 years. A
  // year that meets no missing calendar has no note, and must be the same, field for field.
  const hash = createHash('sha256');
  let count = 0;
  for (const matter of matters()) {
    for (const year of renewalSchedule(matter, epoCalendars).years) {
      if (year.ok && missingNote(year) === undefined) {
        hash.update(JSON.stringify(year));
        count++;
      }
    }
  }
  assert.deepEqual([count, hash.digest('hex')], [633880, 'b4637a7f0c079e0a6014e2ccabd4d76a4a8adc01503831cd7b82d44a0a6d53bd']);
});

test('a missing calendar never gives a day later than the full calendar, and notes each day that it moves', () => {
  // The calendars of 2025 to 2027 are loaded; each of them in turn is left out. Each day of a year must be on
  // or before the day with every calendar: a later day could be too late. The earliest day of payment and the
  // due date need no calendar and stay. A day that differs is named in the note.
  let compared = 0;
  let moved = 0;
  for (const left of [2025, 2026, 2027]) {
    const partial = calendars([epo2025, epo2026, epo2027].filter((calendar) => calendar.year !== left));
    for (const matter of matters()) {
      const full = renewalSchedule(matter, epoCalendars).years;
      const part = renewalSchedule(matter, partial).years;
      part.forEach((year, index) => {
        const whole = full[index];
        if (!year.ok || !whole.ok) return;
        const where = `${JSON.stringify(matter)}, ${year.right} ${year.year}, without ${left}`;
        assert.deepEqual([year.earliestPayment, year.due], [whole.earliestPayment, whole.due], where);
        for (const name of ['lastDayWithoutSurcharge', 'graceEnd']) {
          assert.ok(year[name] <= whole[name], `${where}: ${name} ${year[name]} is after ${whole[name]}`);
          if (year[name] !== whole[name]) {
            assert.ok(missingNote(year)?.dates.includes(name), `${where}: ${name} moved without a note`);
            moved++;
          }
        }
        compared++;
      });
    }
  }
  assert.ok(compared > 500_000 && moved > 1000, `${compared} years compared, ${moved} days moved`);
});

test('a roll that only decides between two readings names no day', () => {
  const rule = defineRenewalRule({
    id: 'test.decision',
    version: 1,
    office: 'EPO',
    payTo: 'EPO',
    right: 'EP',
    effectiveFrom: parseLocalDate('2020-01-01'),
    effectiveTo: null,
    effectiveBy: 'due',
    reviewedBy: null,
    legalSource: [],
    check: () => null,
    years: () => [3],
    year: (facts, _number, cal) => {
      closureRollStep('EPO', parseLocalDate('2030-03-02'), cal);
      const day = facts.filingDate;
      return { earliestPayment: day, due: day, lastDayWithoutSurcharge: day, graceEnd: day, surcharges: [], trace: [], notes: [] };
    },
  });
  const [year] = rule.schedule({ filingDate: parseLocalDate('2026-06-01') }, epoCalendars).years;
  assert.deepEqual(year.notes, [
    {
      kind: 'calendar-missing',
      cite: 'Rule 134(1) EPC',
      office: 'EPO',
      years: [2030],
      dates: [],
      text: 'No EPO calendar of closed days for 2030 is loaded. A day that decides between two readings may be a closed day; the library takes the earlier reading. The days given are the earliest that the calendar can give, so a payment by them is in time.',
    },
  ]);
});

test('a roll outside a renewal schedule still refuses a missing calendar, and passes on another error', () => {
  assert.throws(() => closureRollStep('EPO', parseLocalDate('2028-03-01'), epoCalendars), { name: 'CalendarMissing' });
  const broken = { calendar: () => { throw new TypeError('defect in the calendars'); } };
  assert.throws(() => rollClosure('EPO', parseLocalDate('2026-03-01'), broken), TypeError);
});
