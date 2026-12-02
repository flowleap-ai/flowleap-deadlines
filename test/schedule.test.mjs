// renewalSchedule and the rules after grant: the refusals of facts that a JavaScript caller did not parse,
// and the facts that each rule needs. The dates are in the golden cases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { epoCalendars, nationalRules, renewalRules, renewalSchedule } from '../src/index.ts';

const refused = (result, pattern) => {
  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.error, 'invalid-input');
  assert.match(result.detail, pattern);
  assert.equal(result.years, undefined);
};
const ep = (facts) => renewalSchedule({ office: 'EP', filingDate: '2021-03-10', ...facts }, epoCalendars);
const granted = { grant: { mentionDate: '2025-11-12' } };

test('renewalSchedule refuses a matter that is not an object or has another office', () => {
  refused(renewalSchedule(null, epoCalendars), /^matter: not an object/);
  refused(renewalSchedule('EP', epoCalendars), /^matter: not an object/);
  refused(renewalSchedule({ office: 'JP', filingDate: '2021-03-10' }, epoCalendars), /^office: not EP or US: JP/);
});

test('renewalSchedule refuses the new European facts that a caller did not parse', () => {
  refused(ep({ grant: { mentionDate: '2025-13-01' } }), /^grant\.mentionDate: RangeError/);
  refused(ep({ ...granted, unitaryEffect: { notifiedOn: null } }), /^unitaryEffect\.notifiedOn: RangeError/);
  refused(ep({ ...granted, unitaryEffect: { notifiedOn: '2025-12-01', requestedOn: '2025-11' } }), /^unitaryEffect\.requestedOn: RangeError/);
  assert.equal(ep({ ...granted, unitaryEffect: { notifiedOn: '2025-12-01', requestedOn: null } }).ok, true);
  refused(ep({ withdrawal: { date: 'soon' } }), /^withdrawal\.date: RangeError/);
  refused(ep({ ...granted, validations: 'DE' }), /^validations: not a list or null/);
  refused(ep({ ...granted, validations: ['DE', 'PL'] }), /^validations\[1\]: not a state of version 1/);
  refused(ep({ ...granted, validations: ['DE'], lapses: [null] }), /^lapses\[0\]: not an object/);
  refused(ep({ ...granted, validations: ['DE'], lapses: [{ right: 'EP', date: '2027-01-01' }] }), /^lapses\[0\]\.right: not UP or a state/);
  refused(ep({ ...granted, validations: ['DE'], lapses: [{ right: 'DE', date: '2027-02-30' }] }), /^lapses\[0\]\.date: RangeError/);
  refused(ep({ grant: { mentionDate: '2021-03-10' } }), /must be after the filing of the application/);
  refused(ep({ grant: { mentionDate: '2041-03-11' } }), /must be after the filing of the application/);
});

test('renewalSchedule accepts empty or null lists', () => {
  for (const facts of [{ validations: [], lapses: null }, { ...granted, validations: [], lapses: [] }, { ...granted, validations: null }]) {
    assert.equal(ep(facts).ok, true, JSON.stringify(facts));
  }
  assert.equal(ep({ ...granted, validations: [] }).years.length, 3);
});

test('renewalSchedule refuses US facts that a caller did not parse, and keeps a refused year until its lapse', () => {
  refused(renewalSchedule({ office: 'US', grantDate: '2022-08-31', lapse: { date: '2027' } }, epoCalendars), /^lapse\.date: RangeError/);
  const us = renewalRules.find((rule) => rule.id === 'us.maintenance');
  refused(us.schedule(null, epoCalendars), /^facts: not an object/);
  const schedule = renewalSchedule({ office: 'US', grantDate: '2010-08-27', lapse: { date: '2016-01-01' } }, epoCalendars);
  assert.deepEqual(
    schedule.years.map((year) => [year.year, year.ok ? year.due : year.error]),
    [[4, 'rule-not-effective']],
  );
  assert.equal(renewalSchedule({ office: 'US', grantDate: '2022-08-31', lapse: null }, epoCalendars).years.length, 3);
});

test('a national rule and the Unitary Patent rule need a mention of grant within the 20 years', () => {
  for (const rule of [nationalRules.DE, nationalRules.GB]) {
    refused(rule.schedule({ filingDate: '2021-03-10' }, epoCalendars), /start after the mention of grant/);
    refused(rule.schedule({ filingDate: '2021-03-10', grant: { mentionDate: '2041-03-11' } }, epoCalendars), /within the 20 years/);
    refused(rule.schedule({ filingDate: '2021-03-10', grant: { mentionDate: '2021-03-10' } }, epoCalendars), /within the 20 years/);
    refused(rule.schedule({ filingDate: '2021-13-10', grant: { mentionDate: '2025-11-12' } }, epoCalendars), /^filingDate: RangeError/);
  }
  const up = renewalRules.find((rule) => rule.id === 'up.renewal');
  refused(up.schedule({ filingDate: '2021-03-10', grant: { mentionDate: '2041-03-11' }, unitaryEffect: { notifiedOn: '2041-04-01' } }, epoCalendars), /within the 20 years/);
  refused(up.schedule({ filingDate: 'x' }, epoCalendars), /^filingDate: RangeError/);
  assert.equal(up.schedule({ filingDate: '2021-03-10', grant: { mentionDate: '2041-03-10' }, unitaryEffect: { notifiedOn: '2041-04-01' } }, epoCalendars).years.length, 0);
});

test('every rule after grant has no attorney sign-off, sources with URLs, and the office that takes its fee', () => {
  for (const rule of renewalRules) {
    assert.equal(rule.reviewedBy, null, rule.id);
    assert.ok(rule.legalSource.length > 0, rule.id);
    for (const source of rule.legalSource) assert.match(source.url, /^https:\/\//, `${rule.id}: ${source.cite}`);
  }
  assert.deepEqual(Object.keys(nationalRules), ['DE', 'FR', 'GB', 'NL', 'IT', 'ES', 'CH']);
  for (const [state, rule] of Object.entries(nationalRules)) assert.equal(rule.office, state);
});

test('a lapse of the Unitary Patent ends its years, and a granted divisional counts from the parent', () => {
  const up = ep({ ...granted, unitaryEffect: { notifiedOn: '2025-12-01' }, lapses: [{ right: 'UP', date: '2027-03-31' }] });
  assert.deepEqual(
    up.years.filter((year) => year.right === 'UP').map((year) => year.year),
    [6, 7],
  );
  const divisional = ep({ divisional: { filedOn: '2024-05-02' }, ...granted, validations: ['DE'] });
  assert.deepEqual(
    divisional.years.map((year) => `${year.right} ${year.year}`).slice(0, 4),
    ['EP 3', 'EP 4', 'EP 5', 'DE 6'],
  );
});

test('renewalSchedule passes on a refusal of the application rule', () => {
  refused(ep({ euroPct: { priorityDate: null }, divisional: { filedOn: '2024-05-02' } }), /^euroPct and divisional/);
});
