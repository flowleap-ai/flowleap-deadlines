import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { allCalendars, epoCalendars, parseEventCode, parseLocalDate, renewalRules, renewalSchedule, rules } from '../src/index.ts';

const casesDir = new URL('../cases/', import.meta.url);
const SCHEDULE = 'schedule.json';
const files = readdirSync(casesDir).filter((name) => name.endsWith('.json') && name !== SCHEDULE);

test('every rule version has a golden case file', () => {
  const expected = [...rules, ...renewalRules].map((rule) => `${rule.id}.v${rule.version}.json`).sort();
  assert.deepEqual(files.sort(), expected);
});

const amountText = (amount) =>
  amount.kind === 'percent-of-fee' ? `${amount.percent}%` : amount.kind === 'fixed' ? `${amount.currency} ${amount.amount}` : amount.kind;

/** Compares one year with its hand-derived expectation: the dates, the kinds of the notes, and the surcharges when given. */
function checkYear(year, expected, where) {
  if (expected.error !== undefined) {
    assert.equal(year.ok, false, where);
    assert.equal(year.error, expected.error, where);
    assert.match(year.detail, /\S/);
    return;
  }
  assert.equal(year.ok, true, `${where}: ${year.detail}`);
  const { earliestPayment, due, lastDayWithoutSurcharge, graceEnd, notes } = year;
  const { surcharges, ...dates } = expected;
  assert.deepEqual({ earliestPayment, due, lastDayWithoutSurcharge, graceEnd, notes: notes.map((note) => note.kind) }, dates, where);
  if (surcharges !== undefined) {
    assert.deepEqual(
      year.surcharges.map(({ from, to, amount }) => [from, to, amountText(amount)]),
      surcharges,
      where,
    );
  }
  for (const step of year.trace) assert.match(step.cite, /\S/, `${where}: a trace step without a citation`);
}

{
  const { cases } = JSON.parse(readFileSync(new URL(SCHEDULE, casesDir), 'utf8'));
  for (const { name, matter, expect } of cases) {
    test(`renewalSchedule: ${name}`, () => {
      const schedule = renewalSchedule(matter, epoCalendars);
      if (!expect.ok) {
        assert.equal(schedule.ok, false);
        assert.equal(schedule.error, expect.error);
        assert.match(schedule.detail, /\S/);
        return;
      }
      assert.equal(schedule.ok, true, schedule.detail);
      const keys = schedule.years.map((year) => `${year.right} ${year.year}`);
      if (expect.order !== undefined) assert.deepEqual(keys.slice(0, expect.order.length), expect.order);
      if (expect.count !== undefined) assert.equal(keys.length, expect.count);
      for (const [key, expected] of Object.entries(expect.years ?? {})) {
        const year = schedule.years.find((candidate) => `${candidate.right} ${candidate.year}` === key);
        assert.notEqual(year, undefined, `${key} is missing`);
        checkYear(year, expected, key);
      }
    });
  }
}

for (const file of files) {
  const { rule: id, version, cases } = JSON.parse(readFileSync(new URL(file, casesDir), 'utf8'));
  const rule = rules.find((candidate) => candidate.id === id && candidate.version === version);
  const renewalRule = renewalRules.find((candidate) => candidate.id === id && candidate.version === version);

  if (renewalRule !== undefined) {
    for (const { name, facts, expect } of cases) {
      test(`${id} v${version}: ${name}`, () => {
        const schedule = renewalRule.schedule(facts, epoCalendars);
        if (!expect.ok) {
          assert.equal(schedule.ok, false);
          assert.equal(schedule.error, expect.error);
          assert.match(schedule.detail, /\S/);
          return;
        }
        assert.equal(schedule.ok, true, schedule.detail);
        const numbers = schedule.years.map((year) => year.year);
        if (id === 'ep.renewal.application') assert.deepEqual(numbers, Array.from({ length: 18 }, (_, index) => index + 3));
        if (expect.count !== undefined) assert.equal(numbers.length, expect.count);
        if (expect.first !== undefined) assert.equal(numbers[0], expect.first);
        for (const [number, expected] of Object.entries(expect.years)) {
          const year = schedule.years.find((candidate) => candidate.year === Number(number));
          assert.notEqual(year, undefined, `year ${number} is missing`);
          assert.equal(year.payTo, renewalRule.office);
          assert.deepEqual(year.rule, { id, version });
          checkYear(year, expected, `year ${number}`);
        }
      });
    }
    continue;
  }

  for (const { name, input, expect } of cases) {
    test(`${id} v${version}: ${name}`, () => {
      const computation = rule.compute(
        {
          event: parseEventCode(input.event),
          documentDate: parseLocalDate(input.documentDate),
          receivedAt: input.receivedAt === null ? null : parseLocalDate(input.receivedAt),
          periodMonths: input.periodMonths,
          secondaryDate:
            input.secondaryDate === undefined || input.secondaryDate === null
              ? input.secondaryDate
              : parseLocalDate(input.secondaryDate),
        },
        allCalendars,
      );
      if (expect.ok) {
        if (expect.unrolledDue !== undefined) {
          assert.deepEqual(computation, expect);
        } else {
          const { unrolledDue, ...rest } = computation;
          assert.deepEqual(rest, expect);
          const rollStep = computation.trace.find((step) => step.op === 'closure-roll');
          assert.equal(unrolledDue, rollStep ? rollStep.from : computation.due);
        }
      } else {
        assert.equal(computation.ok, false);
        assert.equal(computation.error, expect.error);
        assert.match(computation.detail, /\S/);
      }
    });
  }
}
