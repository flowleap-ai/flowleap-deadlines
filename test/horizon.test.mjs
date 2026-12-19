import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { calendars, epo2025, epo2026, epo2027, parseLocalDate } from 'flowleap-deadlines';
import { REQUIRED_MONTHS, describe, horizonReport } from '../scripts/horizon-check.mjs';

const script = fileURLToPath(new URL('../scripts/horizon-check.mjs', import.meta.url));
const epoOnly = { EPO: 8 };
const epoTo2027 = calendars([epo2025, epo2026, epo2027]);

test('the horizon is ok while the calendars cover the necessary months', () => {
  // 30 April 2027 plus 8 months is 30 December 2027, a day of the last calendar.
  assert.deepEqual(horizonReport(parseLocalDate('2027-04-30'), epoTo2027, epoOnly), [
    { office: 'EPO', months: 8, lastDate: '2027-12-31', ok: true },
  ]);
});

test('the alarm starts on the first day whose necessary months reach a year with no calendar', () => {
  // 1 May 2027 plus 8 months is 1 January 2028, and no EPO calendar of 2028 is loaded.
  assert.deepEqual(horizonReport(parseLocalDate('2027-05-01'), epoTo2027, epoOnly), [
    { office: 'EPO', months: 8, lastDate: '2027-12-31', ok: false },
  ]);
});

test('a gap between two calendars gives the alarm', () => {
  const gap = calendars([epo2025, epo2027]);
  assert.equal(horizonReport(parseLocalDate('2025-11-01'), gap, epoOnly)[0].ok, false);
});

test('an office with no calendar gives the alarm', () => {
  assert.deepEqual(horizonReport(parseLocalDate('2026-01-01'), epoTo2027, { 'WIPO-IB': 8 }), [
    { office: 'WIPO-IB', months: 8, lastDate: null, ok: false },
  ]);
});

test('the report has one line for each office of the shipped calendars', () => {
  const report = horizonReport(parseLocalDate('2026-01-01'));
  assert.deepEqual(report.map((line) => line.office), Object.keys(REQUIRED_MONTHS));
  assert.ok(report.every((line) => line.ok));
});

test('each line names the office, the last day and the necessary months', () => {
  assert.equal(
    describe({ office: 'EPO', months: 8, lastDate: '2027-12-31', ok: true }),
    'ok     EPO: the calendars end on 2027-12-31; 8 months are necessary',
  );
  assert.match(describe({ office: 'EPO', months: 8, lastDate: '2027-12-31', ok: false }), /^ALARM  EPO: the calendars end on 2027-12-31; 8 months/);
  assert.match(describe({ office: 'WIPO-IB', months: 8, lastDate: null, ok: false }), /^ALARM  WIPO-IB: no calendar is loaded/);
});

test('the command ends with 0 when each office is covered', () => {
  const out = execFileSync(process.execPath, [script, '--as-of', '2026-12-19'], { encoding: 'utf8' });
  assert.match(out, /^Calendar horizon as of 2026-12-19\n/);
  assert.doesNotMatch(out, /ALARM/);
});

test('the command ends with 1 and names the office when a calendar ends too soon', () => {
  const run = spawnSync(process.execPath, [script, '--as-of', '2027-05-01'], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /ALARM  EPO/);
  assert.match(run.stdout, /ALARM  WIPO-IB/);
  assert.match(run.stdout, /ok     DPMA-MUNICH/);
});

test('the command refuses a date that is not a calendar date', () => {
  const run = spawnSync(process.execPath, [script, '--as-of', '2027-02-30'], { encoding: 'utf8' });
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /no such calendar date/);
});
