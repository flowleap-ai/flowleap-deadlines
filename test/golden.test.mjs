import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { epoCalendars, parseEventCode, parseLocalDate, renewalRules, rules } from '../src/index.ts';

const casesDir = new URL('../cases/', import.meta.url);
const files = readdirSync(casesDir).filter((name) => name.endsWith('.json'));

test('every rule version has a golden case file', () => {
  const expected = [...rules, ...renewalRules].map((rule) => `${rule.id}.v${rule.version}.json`).sort();
  assert.deepEqual(files.sort(), expected);
});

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
        assert.deepEqual(
          schedule.years.map((year) => year.year),
          Array.from({ length: 18 }, (_, index) => index + 3),
        );
        for (const [number, expected] of Object.entries(expect.years)) {
          const year = schedule.years.find((candidate) => candidate.year === Number(number));
          assert.equal(year.payTo, 'EPO');
          assert.deepEqual(year.rule, { id, version });
          if (expected.error !== undefined) {
            assert.equal(year.ok, false, `year ${number}`);
            assert.equal(year.error, expected.error, `year ${number}`);
            assert.match(year.detail, /\S/);
            continue;
          }
          assert.equal(year.ok, true, `year ${number}: ${year.detail}`);
          const { earliestPayment, due, lastDayWithoutSurcharge, graceEnd, notes } = year;
          assert.deepEqual(
            { earliestPayment, due, lastDayWithoutSurcharge, graceEnd, notes: notes.map((note) => note.kind) },
            expected,
            `year ${number}`,
          );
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
        },
        epoCalendars,
      );
      if (expect.ok) {
        assert.deepEqual(computation, expect);
      } else {
        assert.equal(computation.ok, false);
        assert.equal(computation.error, expect.error);
        assert.match(computation.detail, /\S/);
      }
    });
  }
}
