import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  allCalendars,
  calendarHorizon,
  epoCalendars,
  extendProsecutionRule,
  parseEventCode,
  parseLocalDate,
  remediesFor,
  renewalRules,
  renewalSchedule,
  rollOnOfficeCalendar,
  ruleById,
  rules,
  rulesFor,
} from 'flowleap-deadlines';

test('the built package computes a due date through its exports', () => {
  const [rule] = rulesFor(parseEventCode('EPO:R71(3)'));
  const computation = rule.compute(
    { event: parseEventCode('EPO:R71(3)'), documentDate: parseLocalDate('2025-08-24'), receivedAt: null },
    epoCalendars,
  );
  assert.equal(computation.due, '2026-01-02');
});

test('the built package computes an Art. 94(3) due date from the period in the communication', () => {
  const event = parseEventCode('EPO:A94(3)');
  const [rule] = rulesFor(event);
  const computation = rule.compute({ event, documentDate: parseLocalDate('2026-06-09'), receivedAt: null, periodMonths: 4 }, epoCalendars);
  assert.equal(computation.due, '2026-10-09');
  assert.equal(rule.compute({ event, documentDate: parseLocalDate('2026-06-09'), receivedAt: null }, epoCalendars).error, 'period-missing');
});

test('the built package gives the renewal schedule of an EP application', () => {
  const [rule] = renewalRules;
  const schedule = rule.schedule({ filingDate: parseLocalDate('2023-06-15') }, epoCalendars);
  const third = schedule.years[0];
  assert.deepEqual([third.year, third.earliestPayment, third.due, third.graceEnd], [3, '2024-12-31', '2025-06-30', '2026-01-02']);
});

test('the built package joins the renewals at grant', () => {
  const schedule = renewalSchedule(
    { office: 'EP', filingDate: parseLocalDate('2021-03-10'), grant: { mentionDate: parseLocalDate('2025-11-12') }, validations: ['DE'] },
    epoCalendars,
  );
  const de = schedule.years.find((year) => year.right === 'DE');
  assert.deepEqual([de.year, de.payTo, de.due, de.lastDayWithoutSurcharge, de.graceEnd], [6, 'DE', '2026-03-31', '2026-05-31', '2026-09-30']);
});

test('the built package exposes multi-office calendars, horizon, rolling, and unrolled-base extensions', () => {
  assert.equal(calendarHorizon('DPMA-MUNICH', allCalendars)?.maxYear, 2028);
  assert.equal(calendarHorizon('WIPO-IB', allCalendars)?.maxYear, 2027);
  assert.equal(rollOnOfficeCalendar('DPMA-MUNICH', parseLocalDate('2025-08-15'), allCalendars), '2025-08-18');
  assert.equal(rollOnOfficeCalendar('EPO', parseLocalDate('2026-01-01'), allCalendars, 'backward'), '2025-12-23');
  const [a94] = rulesFor(parseEventCode('EPO:A94(3)'));
  const ext = extendProsecutionRule(
    a94,
    { event: parseEventCode('EPO:A94(3)'), documentDate: parseLocalDate('2025-10-31'), receivedAt: null, periodMonths: 4 },
    2,
    allCalendars,
  );
  assert.equal(ext.ok, true);
  assert.equal(ext.unrolledDue, '2026-04-30');
  assert.equal(ext.due, '2026-04-30');
  assert.equal(rules.length, 25);
  assert.equal(ruleById('dpma.intpatueg-31.de-national-phase')?.office, 'DPMA-MUNICH');
  assert.deepEqual(remediesFor('ep.r71-3.grant-communication'), ['ep.r135.further-processing']);
});
