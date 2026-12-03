// The renewal schedule of a European patent application (Article 86, Rule 51 EPC). The examples of the
// Guidelines are from 2008 to 2020, years without a shipped calendar. These tests use calendars that close
// only Saturdays and Sundays, and check that no example date falls on a day that the EPO closed for
// another reason. The divisional example of A-IV, 1.4.3 (2008 to 2012) is before 1 April 2018; it moves
// 28 years later, which keeps every weekday of the Gregorian calendar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CalendarMissing, calendars, epoCalendars, parseLocalDate, renewalRules } from '../src/index.ts';
import { defineRenewalRule } from '../src/renewal.ts';

const [rule] = renewalRules;
const weekends = calendars(
  Array.from({ length: 60 }, (_, index) => ({
    office: 'EPO',
    year: 2000 + index,
    closedDays: [],
    source: { cite: `test calendar ${2000 + index}, weekends only`, url: 'https://example.invalid' },
  })),
);

const year = (facts, number, cal = weekends) => {
  const schedule = rule.schedule(facts, cal);
  assert.equal(schedule.ok, true, schedule.detail);
  return schedule.years.find((candidate) => candidate.year === number);
};
const dates = ({ earliestPayment, due, lastDayWithoutSurcharge, graceEnd }) => ({ earliestPayment, due, lastDayWithoutSurcharge, graceEnd });

test('the renewal rule is a renewal schedule of the EPO, with its sources, and no attorney sign-off', () => {
  assert.equal(rule.kind, 'renewal-schedule');
  assert.equal(rule.id, 'ep.renewal.application');
  assert.equal(rule.version, 1);
  assert.equal(rule.office, 'EPO');
  assert.equal(rule.reviewedBy, null);
  assert.equal(rule.effectiveFrom, '2018-04-01');
  for (const source of rule.legalSource) assert.match(source.url, /^https:\/\/www\.epo\.org\/en\//, source.cite);
  assert.deepEqual(
    renewalRules.map((candidate) => candidate.reviewedBy),
    renewalRules.map(() => null),
  );
});

test('Guidelines A-X, 5.2.4, Example A: filing 15.11.2016; Rule 51(1) EPC, six months for the 3rd year and three months for the 4th', () => {
  assert.deepEqual(dates(year({ filingDate: '2016-11-15' }, 3)), {
    earliestPayment: '2018-05-31',
    due: '2018-11-30',
    lastDayWithoutSurcharge: '2018-11-30',
    graceEnd: '2019-05-31',
  });
  const fourth = year({ filingDate: '2016-11-15' }, 4);
  assert.equal(fourth.earliestPayment, '2019-08-31');
  assert.equal(fourth.due, '2019-11-30');
});

test('Guidelines A-X, 5.2.4, Example B: Euro-PCT, priority 15.07.2016, filing 14.07.2017, the 31 months end before the due date', () => {
  const facts = { filingDate: '2017-07-14', euroPct: { priorityDate: '2016-07-15' } };
  const third = year(facts, 3);
  assert.equal(third.earliestPayment, '2019-01-31');
  assert.equal(third.due, '2019-07-31');
  assert.ok(!third.trace.some((step) => step.op === 'euro-pct-deferral'));
  const fourth = year(facts, 4);
  assert.equal(fourth.earliestPayment, '2020-04-30');
  assert.equal(fourth.due, '2020-07-31');
});

test('Guidelines A-X, 5.2.4: Euro-PCT deferral, priority 20.04.2016, filing 17.10.2016; Rule 51(2) EPC counts from the deferred due date (J 1/89)', () => {
  const third = year({ filingDate: '2016-10-17', euroPct: { priorityDate: '2016-04-20' } }, 3);
  assert.equal(third.due, '2018-11-20');
  assert.equal(third.lastDayWithoutSurcharge, '2018-11-20');
  assert.equal(third.graceEnd, '2019-05-20');
  assert.deepEqual(
    third.trace.map((step) => [step.op, step.from, step.to]),
    [
      ['anniversary', '2016-10-17', '2018-10-17'],
      ['due', '2018-10-17', '2018-10-31'],
      ['earliest', '2018-10-31', '2018-04-30'],
      ['euro-pct-deferral', '2018-10-31', '2018-11-20'],
      ['closure-roll', '2018-11-20', '2018-11-20'],
      ['earliest', '2018-11-20', '2018-05-20'],
      ['grace', '2018-11-20', '2019-05-20'],
      ['closure-roll', '2019-05-20', '2019-05-20'],
    ],
  );
  assert.deepEqual(
    third.notes.map((note) => note.kind),
    ['open-question'],
  );
});

test('Guidelines A-X, 5.2.4: filing 02.07.2017; grace of the 3rd year to 31.01.2020 (Rule 51(2) EPC; J 4/91, reasons 2.7)', () => {
  assert.deepEqual(dates(year({ filingDate: '2017-07-02' }, 3)), {
    earliestPayment: '2019-01-31',
    due: '2019-07-31',
    lastDayWithoutSurcharge: '2019-07-31',
    graceEnd: '2020-01-31',
  });
  const fourth = year({ filingDate: '2017-07-02' }, 4);
  assert.equal(fourth.earliestPayment, '2020-04-30');
  assert.equal(fourth.due, '2020-07-31');
});

test('Guidelines A-X, 5.2.4, Example 1: filing 21.01.2017; the 3rd year due 31.01.2019, the 4th 31.01.2020, earliest 31.10.2019', () => {
  assert.equal(year({ filingDate: '2017-01-21' }, 3).due, '2019-01-31');
  const fourth = year({ filingDate: '2017-01-21' }, 4);
  assert.equal(fourth.earliestPayment, '2019-10-31');
  assert.equal(fourth.due, '2020-01-31');
});

test('Guidelines A-IV, 1.4.3, moved 28 years: parent 25.03.2036, divisional 11.01.2039 (Rule 51(3) EPC)', () => {
  const facts = { filingDate: '2036-03-25', divisional: { filedOn: '2039-01-11' } };
  // The example: 3rd year due on the filing 11.01, four months to 11.05, grace to 11.07; 4th year due 31.03, grace 30.09.
  assert.deepEqual(dates(year(facts, 3)), {
    earliestPayment: '2039-01-11',
    due: '2039-01-11',
    lastDayWithoutSurcharge: '2039-05-11',
    graceEnd: '2039-07-11',
  });
  assert.deepEqual(dates(year(facts, 4)), {
    earliestPayment: '2039-01-11',
    due: '2039-03-31',
    lastDayWithoutSurcharge: '2039-05-11',
    graceEnd: '2039-09-30',
  });
  assert.deepEqual(
    year(facts, 3).trace.map((step) => step.op),
    ['anniversary', 'due', 'earliest', 'divisional', 'earliest', 'window', 'closure-roll', 'grace', 'closure-roll'],
  );
});

test('each trace step cites its article or rule', () => {
  const third = year({ filingDate: '2023-06-15' }, 3, epoCalendars);
  assert.deepEqual(third.trace, [
    { op: 'anniversary', from: '2023-06-15', to: '2025-06-15', cite: 'Article 86(1) EPC: year 3 counts from the date of filing and starts after anniversary 2' },
    { op: 'due', from: '2025-06-15', to: '2025-06-30', cite: 'Rule 51(1) EPC, first sentence: the last day of the month containing the anniversary' },
    {
      op: 'earliest',
      from: '2025-06-30',
      to: '2024-12-31',
      cite: 'Rule 51(1) EPC, second sentence: not more than six months before the due date; Guidelines A-X, 5.2.4, Example A',
    },
    {
      op: 'grace',
      from: '2025-06-30',
      to: '2025-12-31',
      cite: 'Rule 51(2) EPC: six months from the due date, to the last day of the sixth month; J 4/91, headnote 1; Guidelines A-X, 5.2.4',
    },
    { op: 'closure-roll', from: '2025-12-31', to: '2026-01-02', cite: 'Rule 134(1) EPC; OJ EPO 2024, A91; OJ EPO 2025, A40; Guidelines A-X, 5.2.4' },
  ]);
  assert.deepEqual(third.surcharges, [
    {
      from: '2025-07-01',
      to: '2026-01-02',
      amount: { kind: 'percent-of-fee', percent: 50 },
      cite: 'Rule 51(2) EPC; Article 2(1), item 5, RFees: 50 % of the belated renewal fee',
    },
  ]);
  assert.match(year({ filingDate: '2023-06-15' }, 4, epoCalendars).trace[2].cite, /^Rule 51\(1\) EPC, third sentence: not more than three months/);
});

test('the schedule lists years 3 to 20 and no other (Article 86(1), Article 63(1) EPC)', () => {
  const schedule = rule.schedule({ filingDate: '2023-06-15' }, weekends);
  assert.deepEqual(
    schedule.years.map((candidate) => candidate.year),
    Array.from({ length: 18 }, (_, index) => index + 3),
  );
  const last = schedule.years.at(-1);
  assert.equal(last.due, '2042-06-30');
  assert.equal(last.earliestPayment, '2042-03-31');
});

test('a 29 February filing has its anniversaries in February', () => {
  assert.equal(year({ filingDate: '2024-02-29' }, 3).due, '2026-02-28');
  assert.equal(year({ filingDate: '2024-02-29' }, 5).due, '2028-02-29');
});

test('a closed due date gives a note and keeps the due date as the last day without the additional fee', () => {
  const third = year({ filingDate: '2023-05-02' }, 3, epoCalendars);
  assert.equal(third.lastDayWithoutSurcharge, '2025-05-31');
  assert.deepEqual(third.notes, [
    {
      kind: 'closed-due-date',
      cite: 'Rule 134(1) EPC; Guidelines A-X, 5.2.4; J 4/91, headnote 2',
      text: 'The due date 2025-05-31 is a day on which an EPO filing office is closed. By Rule 134(1) EPC a payment on 2025-06-02 without the additional fee may be in time. The library keeps 2025-05-31 as the last day without the additional fee.',
    },
  ]);
  assert.equal(third.surcharges[0].from, '2025-06-01');
});

test('re-establishment (b): a fee already due on the loss of rights, with its grace running, gets six months from the notification', () => {
  const third = year({ filingDate: '2023-03-20', reEstablishment: { lossOfRights: '2025-05-15', notifiedOn: '2025-07-01' } }, 3, epoCalendars);
  assert.deepEqual(third.trace.at(-2), {
    op: 're-establishment',
    from: '2025-07-01',
    to: '2026-01-01',
    cite: 'Rule 51(4)(b) EPC: a fee already due on the loss of rights, whose six months of grace had not expired, may be paid within six months of the notification of the decision with the additional fee; Rule 131(4) EPC',
  });
});

test('re-establishment: a fee due on the day of the loss of rights gets Rule 51(4)(b) and an open question', () => {
  // Filing 15.03.2021: the 5th year is due 31.03.2025, the day of the loss of rights.
  const fifth = year({ filingDate: '2021-03-15', reEstablishment: { lossOfRights: '2025-03-31', notifiedOn: '2025-06-02' } }, 5);
  assert.equal(fifth.due, '2025-03-31');
  assert.equal(fifth.lastDayWithoutSurcharge, '2025-03-31');
  assert.equal(fifth.graceEnd, '2025-12-02');
  assert.deepEqual(
    fifth.notes.map((note) => note.kind),
    ['open-question'],
  );
  assert.match(fifth.notes[0].text, /Rule 51\(4\)\(a\) and Rule 51\(4\)\(b\) EPC both name that day/);
});

test('re-establishment: a fee whose grace ended before the loss of rights does not change', () => {
  // Filing 10.01.2022: the 3rd year is due 31.01.2024, grace to 31.07.2024. Loss of rights 2025-02-03.
  const facts = { filingDate: '2022-01-10', reEstablishment: { lossOfRights: '2025-02-03', notifiedOn: '2025-05-05' } };
  assert.deepEqual(dates(year(facts, 3)), dates(year({ filingDate: '2022-01-10' }, 3)));
  // The 4th year, due 31.01.2025, is in its grace on the loss of rights: Rule 51(4)(b).
  assert.equal(year(facts, 4).graceEnd, '2025-11-05');
});

test('re-establishment (a) after the window of a divisional application gives the later window', () => {
  // Parent 10.01.2021, divisional 2025-01-20: the 5th year, due 31.01.2025, is in its window to 2025-05-20.
  // Loss 2025-01-25, notification 2025-02-03: Rule 51(4)(a) EPC, due on 2025-02-03, window to 2025-06-03.
  const fifth = year({ filingDate: '2021-01-10', divisional: { filedOn: '2025-01-20' }, reEstablishment: { lossOfRights: '2025-01-25', notifiedOn: '2025-02-03' } }, 5);
  assert.equal(fifth.due, '2025-02-03');
  assert.equal(fifth.lastDayWithoutSurcharge, '2025-06-03');
  assert.equal(fifth.trace.filter((step) => step.op === 'window').length, 2);
  // The 4th year was a back fee of the divisional, due 2025-01-20, window to 2025-05-20, grace to 2025-07-20 (Sunday), 2025-07-21.
  // Loss 2025-05-21 is in that grace: Rule 51(4)(b) EPC, six months from 2025-05-22 is 2025-11-22, a Saturday: 2025-11-24.
  const fourth = year({ filingDate: '2021-01-10', divisional: { filedOn: '2025-01-20' }, reEstablishment: { lossOfRights: '2025-05-21', notifiedOn: '2025-05-22' } }, 4);
  assert.equal(fourth.lastDayWithoutSurcharge, '2025-05-20');
  assert.equal(fourth.graceEnd, '2025-11-24');
});

test('a second window that ends on the same day adds no step', () => {
  // Parent 10.02.2021, divisional 2025-01-31: the 5th year, due 28.02.2025, is in the window to 2025-05-31 (Saturday), 2025-06-02.
  // Loss 2025-01-31, notification 2025-02-01: its four months end on 2025-06-01 (Sunday), also 2025-06-02.
  const facts = { filingDate: '2021-02-10', divisional: { filedOn: '2025-01-31' }, reEstablishment: { lossOfRights: '2025-01-31', notifiedOn: '2025-02-01' } };
  const fifth = year(facts, 5);
  assert.equal(fifth.lastDayWithoutSurcharge, '2025-06-02');
  assert.equal(fifth.trace.filter((step) => step.op === 'window').length, 1);
});

test('a re-establishment window reached only by Rule 134(1) EPC gives an open question', () => {
  // Filing 05.12.2022. Notification 2025-08-30: four months to 2025-12-30, closed to 2026-01-02. The 4th year is due 2025-12-31.
  const fourth = year({ filingDate: '2022-12-05', reEstablishment: { lossOfRights: '2025-08-01', notifiedOn: '2025-08-30' } }, 4, epoCalendars);
  assert.equal(fourth.lastDayWithoutSurcharge, '2025-12-31');
  assert.deepEqual(
    fourth.notes.map((note) => [note.kind, note.cite]),
    [
      ['open-question', 'Rule 51(4)(a) EPC; Rule 134(1) EPC'],
      ['closed-due-date', 'Rule 134(1) EPC; Guidelines A-X, 5.2.4; J 4/91, headnote 2'],
    ],
  );
});

test('a Euro-PCT application without a deferral of a later year is plain', () => {
  const facts = { filingDate: '2023-09-05', euroPct: { priorityDate: null } };
  assert.deepEqual(dates(year(facts, 5)), dates(year({ filingDate: '2023-09-05' }, 5)));
});

test('a year that needs a calendar that is not loaded keeps the days of the loaded calendars, and names the year', () => {
  // Grace 2027-12-31 is closed (OJ EPO 2026, A30); the roll stops at 2028-01-01, the first day with no calendar.
  const fifth = year({ filingDate: '2023-06-15' }, 5, epoCalendars);
  assert.deepEqual(dates(fifth), { earliestPayment: '2027-03-31', due: '2027-06-30', lastDayWithoutSurcharge: '2027-06-30', graceEnd: '2028-01-01' });
  assert.deepEqual(
    fifth.notes.map((note) => [note.kind, note.years, note.dates]),
    [['calendar-missing', [2028], ['graceEnd']]],
  );
  const effective = rule.schedule({ filingDate: '2015-06-15' }, epoCalendars).years[1];
  assert.equal(
    effective.detail,
    'ep.renewal.application v1 applies to a year whose earliest day of payment is from 2018-04-01 to no end date; year 4 has 2018-03-31',
  );
});

test('the schedule refuses facts that a JavaScript caller did not parse, and never gives a year for them', () => {
  const refused = (facts, pattern) => {
    const schedule = rule.schedule(facts, weekends);
    assert.equal(schedule.ok, false, JSON.stringify(facts));
    assert.equal(schedule.error, 'invalid-input');
    assert.match(schedule.detail, pattern, JSON.stringify(facts));
    assert.equal(schedule.years, undefined);
  };
  refused(null, /^facts: not an object/);
  refused('2023-01-10', /^facts: not an object/);
  refused({}, /^filingDate: RangeError/);
  refused({ filingDate: '2023-1-10' }, /^filingDate: RangeError/);
  refused({ filingDate: '2023-01-10', euroPct: true }, /^euroPct: not an object or null/);
  refused({ filingDate: '2023-01-10', euroPct: {} }, /^euroPct\.priorityDate: RangeError/);
  refused({ filingDate: '2023-01-10', divisional: { filedOn: null } }, /^divisional\.filedOn: RangeError/);
  refused({ filingDate: '2023-01-10', reEstablishment: { lossOfRights: '2025-01-01' } }, /^reEstablishment\.notifiedOn: RangeError/);
  refused({ filingDate: 'x', divisional: { filedOn: 'y' } }, /^filingDate: .*; divisional\.filedOn: /);
  refused({ filingDate: '2023-01-10', divisional: { filedOn: '2043-01-10' } }, /within its 20 years/);
  refused({ filingDate: '2023-01-10', reEstablishment: { lossOfRights: '2023-01-09', notifiedOn: '2025-01-01' } }, /^reEstablishment: /);
  refused({ filingDate: '2023-01-10', divisional: { filedOn: '2025-01-10' }, reEstablishment: { lossOfRights: '2025-01-09', notifiedOn: '2025-02-01' } }, /the filing 2025-01-10 of the application/);
  for (const facts of [
    { filingDate: '2023-01-10', euroPct: null, divisional: null, reEstablishment: null },
    { filingDate: '2023-01-10', euroPct: { priorityDate: '2023-01-10' } },
    { filingDate: '2023-01-10', divisional: { filedOn: '2043-01-09' } },
  ]) {
    assert.equal(rule.schedule(facts, weekends).ok, true, JSON.stringify(facts));
  }
});

const definition = {
  id: 'test.renewal',
  version: 1,
  office: 'EPO',
  payTo: 'EPO',
  right: 'EP',
  effectiveFrom: parseLocalDate('2025-01-01'),
  effectiveTo: parseLocalDate('2025-12-31'),
  effectiveBy: 'earliestPayment',
  reviewedBy: null,
  legalSource: [],
  check: () => null,
  years: () => [1, 2],
  effectiveDay: (_facts, number) => (number === 1 ? parseLocalDate('2025-12-31') : parseLocalDate('2026-01-01')),
  year: (facts, number) => {
    const earliestPayment = number === 1 ? parseLocalDate('2025-12-31') : parseLocalDate('2026-01-01');
    return { earliestPayment, due: facts.filingDate, lastDayWithoutSurcharge: facts.filingDate, graceEnd: facts.filingDate, surcharges: [], trace: [], notes: [] };
  },
};

test('a renewal rule with an end date refuses a year after it', () => {
  const schedule = defineRenewalRule(definition).schedule({ filingDate: '2025-06-01' }, weekends);
  assert.deepEqual(
    schedule.years.map((candidate) => [candidate.year, candidate.ok, candidate.error]),
    [
      [1, true, undefined],
      [2, false, 'rule-not-effective'],
    ],
  );
  assert.match(schedule.years[1].detail, /from 2025-01-01 to 2025-12-31; year 2 has 2026-01-01/);
});

test('a renewal rule passes on an error that is not a missing calendar', () => {
  const failing = defineRenewalRule({
    ...definition,
    year: () => {
      throw new TypeError('defect in the rule');
    },
  });
  assert.throws(() => failing.schedule({ filingDate: '2025-06-01' }, weekends), TypeError);
  const missing = defineRenewalRule({
    ...definition,
    year: () => {
      throw new CalendarMissing('EPO', 2030);
    },
  });
  // A year that cannot be computed: the earliest day without the events decides whether it is effective.
  assert.deepEqual(
    missing.schedule({ filingDate: '2025-06-01' }, weekends).years.map((candidate) => candidate.error),
    ['calendar-missing', 'rule-not-effective'],
  );
});
