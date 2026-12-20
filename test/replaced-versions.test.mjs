import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allCalendars, calendars, extendProsecutionRule, parseEventCode, parseLocalDate, ruleById, rules, rulesFor } from '../src/index.ts';
import { addDays } from '../src/date.ts';

const day = parseLocalDate;
const names = (list) => list.map((rule) => `${rule.id} v${rule.version}`);

// docs/verification/2026-12-19-f58-prosecution-pack-v1.md: version 1 of these rules can give a day
// later than the true last day.
const REPLACED = [
  'ep.r70-2.confirm-proceed',
  'ep.r70a.eesr-reply',
  'ep.r36.divisional-window',
  'pct.a8.priority-year',
  'pct.ch2.demand',
  'pct.a22-39.national-phase',
  'dpma.gebrmg-5.utility-model-branchoff',
];

test('version 1 of each of the seven rules names version 2 as its replacement, and no other rule is replaced', () => {
  for (const id of REPLACED) assert.deepEqual(ruleById(id, 1).replacedBy, { id, version: 2 });
  assert.deepEqual(rules.filter((rule) => rule.replacedBy !== null).map((rule) => rule.id).sort(), [...REPLACED].sort());
  for (const id of REPLACED) assert.equal(ruleById(id, 2).replacedBy, null);
});

test('ruleById gives version 2 by default and version 1 on request', () => {
  for (const id of REPLACED) {
    assert.equal(ruleById(id).version, 2);
    assert.equal(ruleById(id, 1).version, 1);
  }
});

test('rulesFor gives no replaced version', () => {
  const events = new Set(rules.flatMap((rule) => rule.trigger));
  for (const event of events) assert.ok(rulesFor(event).every((rule) => rule.replacedBy === null), event);
  assert.deepEqual(rulesFor(parseEventCode('EPO:R70a')), []);
  assert.deepEqual(rulesFor(parseEventCode('EPO:R70(2)')), []);
  assert.deepEqual(names(rulesFor(parseEventCode('EPO:ESR-PUB'))), [
    'ep.r70-1.exam-request v1',
    'ep.r70-2.confirm-proceed v2',
    'ep.r70a.eesr-reply v2',
  ]);
  assert.deepEqual(names(rulesFor(parseEventCode('EPO:R70(2)-EURO-PCT'))), ['ep.r70-2.confirm-proceed v2', 'ep.r70a.eesr-reply v2']);
  assert.deepEqual(names(rulesFor(parseEventCode('EPO:GRANT'))), ['ep.a99.opposition v1', 'ep.r36.divisional-window v2']);
  assert.deepEqual(names(rulesFor(parseEventCode('PCT:PRIORITY'))), ['pct.a8.priority-year v2', 'pct.a22-39.national-phase v2']);
  assert.deepEqual(names(rulesFor(parseEventCode('DPMA:BRANCHOFF-TRIGGER'))), ['dpma.gebrmg-5.utility-model-branchoff v2']);
});

test('a replaced version still computes its old day, so that a stored deadline can be recomputed', () => {
  const event = parseEventCode('PCT:PRIORITY');
  const input = { event, documentDate: day('2025-07-31'), receivedAt: null };
  // 31 July 2026 is a closed day of the International Bureau, and an open day of the EPO and the DPMA.
  assert.equal(ruleById('pct.a8.priority-year', 1).compute(input, allCalendars).due, '2026-08-03');
  assert.equal(ruleById('pct.a8.priority-year', 2).compute(input, allCalendars).due, '2026-07-31');
});

test('version 2 of a PCT rule never gives a later day than version 1, and needs no calendar', () => {
  const none = calendars([]);
  const cases = [
    ['pct.a8.priority-year', 'PCT:PRIORITY', () => undefined],
    ['pct.a22-39.national-phase', 'PCT:PRIORITY', () => undefined],
    ['pct.ch2.demand', 'PCT:ISR', (date) => addDays(date, -400)],
  ];
  for (const [id, code, secondary] of cases) {
    const event = parseEventCode(code);
    let moved = 0;
    for (let date = day('2024-06-01'); date <= day('2025-06-30'); date = addDays(date, 1)) {
      const input = { event, documentDate: date, receivedAt: null, secondaryDate: secondary(date) };
      const one = ruleById(id, 1).compute(input, allCalendars);
      const two = ruleById(id, 2).compute(input, none);
      assert.equal(two.ok, true, `${id} ${date}`);
      assert.equal(two.due, one.unrolledDue, `${id} ${date}`);
      assert.ok(two.due <= one.due, `${id} ${date}`);
      assert.equal(two.trace.some((step) => step.op === 'closure-roll'), false);
      if (two.due < one.due) moved += 1;
    }
    assert.ok(moved > 0, `${id}: version 1 moved no day in the range`);
  }
});

test('version 2 of the branch-off rule never gives a later day than version 1', () => {
  const event = parseEventCode('DPMA:BRANCHOFF-TRIGGER');
  let limited = 0;
  for (let date = day('2025-01-01'); date <= day('2026-12-31'); date = addDays(date, 1)) {
    for (const filing of ['2015-06-15', '2016-03-10', '2021-01-01']) {
      const input = { event, documentDate: date, receivedAt: null, secondaryDate: day(filing) };
      const one = ruleById('dpma.gebrmg-5.utility-model-branchoff', 1).compute(input, allCalendars);
      const two = ruleById('dpma.gebrmg-5.utility-model-branchoff', 2).compute(input, allCalendars);
      assert.ok(two.due <= one.due, `${date} ${filing}`);
      if (two.due < one.due) {
        limited += 1;
        assert.equal(two.notes[0].kind, 'open-question');
      } else {
        assert.deepEqual(two.notes, []);
      }
    }
  }
  assert.ok(limited > 0);
});

test('the last day for a divisional application is always before the mention of grant', () => {
  const event = parseEventCode('EPO:GRANT');
  const rule = ruleById('ep.r36.divisional-window');
  for (let date = day('2026-01-07'); date <= day('2026-12-30'); date = addDays(date, 7)) {
    const computation = rule.compute({ event, documentDate: date, receivedAt: null }, calendars([]));
    assert.equal(computation.due, addDays(date, -1));
    assert.deepEqual(computation.remedies, []);
  }
});

test('a version 2 period that the law fixes cannot be extended', () => {
  const rule = ruleById('dpma.gebrmg-5.utility-model-branchoff');
  const input = { event: parseEventCode('DPMA:BRANCHOFF-TRIGGER'), documentDate: day('2026-02-10'), receivedAt: null, secondaryDate: day('2020-05-04') };
  const extended = extendProsecutionRule(rule, input, 2, allCalendars);
  assert.equal(extended.ok, false);
  assert.match(extended.detail, /does not support month extensions/);
});
