// The horizon alarm. Each office calendar lists the closed days of one year, and a year with no calendar
// makes a period rule refuse or give a provisional day. This check fails when the shipped calendars of an
// office end too soon, so that a person adds the next year before a deadline needs it.
// Run: node scripts/horizon-check.mjs [--as-of YYYY-MM-DD]
import { pathToFileURL } from 'node:url';
import { allCalendars, calendarHorizon, hasCalendarHorizon, parseLocalDate } from '../dist/index.js';

/**
 * The months of calendar that each office must have from today. The EPO and the WIPO International
 * Bureau publish the closed days of a year in about the middle of the year before it. The longest period
 * that refuses a missing calendar is six months (Art. 94(3) EPC), so eight months give two months to add
 * the calendar before the first refusal. The closed days of the DPMA in Munich come from the law, so the
 * next year can be added at any time.
 */
export const REQUIRED_MONTHS = Object.freeze({
  EPO: 8,
  'WIPO-IB': 8,
  'DPMA-MUNICH': 12,
});

/**
 * One line of the report for each office: the last day that its calendars cover, and `ok: false` when
 * they do not cover each year from `asOf` to `months` months after it.
 */
export function horizonReport(asOf, calendars = allCalendars, required = REQUIRED_MONTHS) {
  return Object.entries(required).map(([office, months]) => {
    const horizon = calendarHorizon(office, calendars);
    const ok = hasCalendarHorizon(office, asOf, months, calendars);
    return { office, months, lastDate: horizon === null ? null : horizon.lastDate, ok };
  });
}

/** The text of one report line. */
export function describe({ office, months, lastDate, ok }) {
  const covered = lastDate === null ? 'no calendar is loaded' : `the calendars end on ${lastDate}`;
  return ok
    ? `ok     ${office}: ${covered}; ${months} months are necessary`
    : `ALARM  ${office}: ${covered}; ${months} months are necessary. Add the calendar of the next year (README, "Add a calendar").`;
}

function asOfArgument(argv) {
  const index = argv.indexOf('--as-of');
  if (index === -1) return parseLocalDate(new Date().toISOString().slice(0, 10));
  return parseLocalDate(String(argv[index + 1]));
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const asOf = asOfArgument(process.argv.slice(2));
  const report = horizonReport(asOf);
  console.log(`Calendar horizon as of ${asOf}`);
  for (const line of report) console.log(describe(line));
  if (report.some((line) => !line.ok)) process.exitCode = 1;
}
