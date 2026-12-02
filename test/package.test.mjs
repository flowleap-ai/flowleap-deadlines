import { test } from 'node:test';
import assert from 'node:assert/strict';
import { epoCalendars, parseEventCode, parseLocalDate, renewalRules, renewalSchedule, rulesFor } from 'flowleap-deadlines';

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
