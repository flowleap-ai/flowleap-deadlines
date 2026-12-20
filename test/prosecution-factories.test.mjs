import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CalendarMissing,
  REMEDIES_BY_RULE,
  allCalendars,
  calendarHorizon,
  calendars,
  defineDpmaPeriodRule,
  defineEpoPeriodRule,
  definePctPeriodRule,
  dpmaMunich2025,
  dpmaMunich2026,
  dpmaMunich2027,
  dpmaMunich2028,
  dpmaProsecutionRules,
  epoCalendars,
  epoProsecutionRules,
  extendProsecutionRule,
  hasCalendarHorizon,
  parseEventCode,
  parseLocalDate,
  pctProsecutionRules,
  remediesFor,
  rollClosure,
  rollOnOfficeCalendar,
  ruleById,
  rules,
  rulesFor,
  wipoIb2025,
  wipoIb2026,
  wipoIb2027,
} from '../src/index.ts';
import { closureRollStep } from '../src/calendars.ts';
import { weekday } from '../src/date.ts';

const day = parseLocalDate;

test('DPMA-MUNICH calendars roll Bavaria/Munich holidays and strictly ignore non-Bavarian and non-statutory days', () => {
  // Bavarian / Munich statutory holidays roll forward
  assert.equal(rollClosure('DPMA-MUNICH', day('2025-01-06'), allCalendars), '2025-01-07'); // Epiphany
  assert.equal(rollClosure('DPMA-MUNICH', day('2025-08-15'), allCalendars), '2025-08-18'); // Assumption Day (Fri -> Mon)
  assert.equal(rollClosure('DPMA-MUNICH', day('2025-12-25'), allCalendars), '2025-12-29'); // Christmas + Boxing Day + weekend
  assert.equal(rollClosure('DPMA-MUNICH', day('2026-06-04'), allCalendars), '2026-06-05'); // Corpus Christi
  assert.equal(rollClosure('DPMA-MUNICH', day('2027-11-01'), allCalendars), '2027-11-02'); // All Saints' Day
  assert.equal(rollClosure('DPMA-MUNICH', day('2028-08-15'), allCalendars), '2028-08-16'); // Assumption Day 2028

  // Non-Bavarian state holidays MUST NOT close DPMA Munich
  assert.equal(rollClosure('DPMA-MUNICH', day('2027-03-08'), allCalendars), '2027-03-08'); // Berlin Women's Day (closes EPO, not DPMA Munich)
  assert.equal(rollClosure('EPO', day('2027-03-08'), allCalendars), '2027-03-09');
  assert.equal(rollClosure('DPMA-MUNICH', day('2027-09-20'), allCalendars), '2027-09-20'); // Thuringia World Children's Day
  assert.equal(rollClosure('DPMA-MUNICH', day('2028-09-20'), allCalendars), '2028-09-20'); // Thuringia World Children's Day
  assert.equal(rollClosure('DPMA-MUNICH', day('2025-10-31'), allCalendars), '2025-10-31'); // Reformation Day
  assert.equal(rollClosure('DPMA-MUNICH', day('2028-10-31'), allCalendars), '2028-10-31'); // Reformation Day

  // Dec 24 & Dec 31 are not statutory holidays under Art. 1 BayFTG / § 193 BGB (unlike EPO)
  assert.equal(rollClosure('DPMA-MUNICH', day('2025-12-24'), allCalendars), '2025-12-24');
  assert.equal(rollClosure('DPMA-MUNICH', day('2025-12-31'), allCalendars), '2025-12-31');

  const step = closureRollStep('DPMA-MUNICH', day('2025-08-15'), allCalendars);
  assert.equal(step.to, '2025-08-18');
  assert.match(step.cite, /^§ 193 BGB; § 222 Abs\. 2 ZPO; Art\. 1 BayFTG/);
});

test('WIPO-IB calendars roll official Geneva closures (2025–2027) and cite Rule 80.5 PCT', () => {
  assert.equal(rollClosure('WIPO-IB', day('2025-08-01'), allCalendars), '2025-08-04'); // Swiss National Day (Fri -> Mon)
  assert.equal(rollClosure('WIPO-IB', day('2026-07-31'), allCalendars), '2026-08-03'); // Swiss National Day observed (Fri -> Mon)
  assert.equal(rollClosure('WIPO-IB', day('2027-08-02'), allCalendars), '2027-08-03'); // Swiss National Day observed (Mon -> Tue)
  assert.equal(rollClosure('WIPO-IB', day('2027-12-24'), allCalendars), '2027-12-27'); // Christmas Eve observed; Dec 27 is open
  assert.equal(rollClosure('WIPO-IB', day('2025-01-06'), allCalendars), '2025-01-06'); // Epiphany is not a WIPO IB closure

  // Year-end roll across 2026 and 2027 cites both notices
  const crossYear = closureRollStep('WIPO-IB', day('2026-12-31'), allCalendars);
  assert.equal(crossYear.to, '2027-01-04');
  assert.match(crossYear.cite, /^Rule 80\.5 PCT; .*11\/2025.*; .*11\/2026/);
});

test('shipped DPMA-MUNICH and WIPO-IB calendars list only weekdays (matching EPO convention)', () => {
  for (const cal of [dpmaMunich2025, dpmaMunich2026, dpmaMunich2027, dpmaMunich2028, wipoIb2025, wipoIb2026, wipoIb2027]) {
    for (const closed of cal.closedDays) {
      const dow = weekday(closed.date);
      assert.ok(dow !== 0 && dow !== 6, `${cal.office} ${cal.year}: ${closed.date} (${closed.name}) is a weekend`);
    }
  }
});

test('rollOnOfficeCalendar rolls forward (default) and backward (for Vorfrist working-day reminders)', () => {
  // Default direction is forward
  assert.equal(rollOnOfficeCalendar('EPO', day('2025-12-24'), allCalendars), '2026-01-02');
  assert.equal(rollOnOfficeCalendar('EPO', day('2025-07-03'), allCalendars, 'backward'), '2025-07-03');

  // Backward across EPO year-end closure (Jan 1 -> Dec 23)
  assert.equal(rollOnOfficeCalendar('EPO', day('2026-01-01'), allCalendars, 'backward'), '2025-12-23');
  // Backward across DPMA Easter weekend (Easter Monday -> Maundy Thursday)
  assert.equal(rollOnOfficeCalendar('DPMA-MUNICH', day('2026-04-06'), allCalendars, 'backward'), '2026-04-02');
  // Backward across WIPO Swiss National Day weekend (Sun Aug 2 -> Thu Jul 30)
  assert.equal(rollOnOfficeCalendar('WIPO-IB', day('2026-08-02'), allCalendars, 'backward'), '2026-07-30');

  // Backward crossing into missing year throws CalendarMissing
  assert.throws(
    () => rollOnOfficeCalendar('EPO', day('2025-01-01'), allCalendars, 'backward'),
    (error) => error instanceof CalendarMissing && error.office === 'EPO' && error.year === 2024,
  );
});

test('calendarHorizon and hasCalendarHorizon enforce >= 6 months coverage from 2026-12-17 for every shipped office', () => {
  assert.deepEqual(calendarHorizon('EPO', allCalendars), { office: 'EPO', minYear: 2025, maxYear: 2027, lastDate: '2027-12-31' });
  assert.deepEqual(calendarHorizon('DPMA-MUNICH', allCalendars), { office: 'DPMA-MUNICH', minYear: 2025, maxYear: 2028, lastDate: '2028-12-31' });
  assert.deepEqual(calendarHorizon('WIPO-IB', allCalendars), { office: 'WIPO-IB', minYear: 2025, maxYear: 2027, lastDate: '2027-12-31' });

  // Unsorted input calendars report minYear..maxYear, and a gap in the middle fails hasCalendarHorizon
  const gapped = calendars([dpmaMunich2028, dpmaMunich2025]);
  assert.deepEqual(calendarHorizon('DPMA-MUNICH', gapped), { office: 'DPMA-MUNICH', minYear: 2025, maxYear: 2028, lastDate: '2028-12-31' });
  assert.equal(hasCalendarHorizon('DPMA-MUNICH', day('2026-12-17'), 6, gapped), false);

  // Every shipped office meets the 6-month horizon guard from 2026-12-17
  const asOf = day('2026-12-17');
  for (const office of ['EPO', 'DPMA-MUNICH', 'WIPO-IB']) {
    assert.equal(hasCalendarHorizon(office, asOf, 6, allCalendars), true, `${office} must have >= 6 months horizon`);
  }

  // Shortfall and unloaded office detection
  assert.equal(hasCalendarHorizon('EPO', day('2027-07-01'), 6, allCalendars), false);
  assert.equal(calendarHorizon('DPMA-MUNICH', epoCalendars), null);
  assert.equal(hasCalendarHorizon('DPMA-MUNICH', asOf, 6, epoCalendars), false);
});

test('defineEpoPeriodRule supports non-delivery long periods with remedies and provisional calendar-missing fallback', () => {
  const euroPctRule = defineEpoPeriodRule({
    id: 'test.ep.euro-pct',
    version: 1,
    trigger: [parseEventCode('EPO:PCT-ENTRY')],
    effectiveFrom: day('2020-01-01'),
    effectiveTo: null,
    reviewedBy: null,
    months: 31,
    delivery: false,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 159(1) EPC',
    remedies: ['ep.r135.further-processing'],
    legalSource: [{ cite: 'Rule 159 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r159.html' }],
  });

  // Within loaded calendar: no delivery step, ignores late receivedAt, includes remedies
  const loaded = euroPctRule.compute(
    { event: parseEventCode('EPO:PCT-ENTRY'), documentDate: day('2024-06-15'), receivedAt: day('2024-07-10') },
    allCalendars,
  );
  assert.equal(loaded.ok, true);
  assert.equal(loaded.unrolledDue, '2027-01-15');
  assert.equal(loaded.due, '2027-01-15');
  assert.equal(loaded.trace.some((step) => step.op === 'delivery'), false);
  assert.deepEqual(loaded.notes, []);
  assert.deepEqual(loaded.remedies, ['ep.r135.further-processing']);

  // Beyond loaded calendar (crosses 2027 year-end closure into missing 2028): returns earliest safe date + calendar-missing note
  const crossing = euroPctRule.compute(
    { event: parseEventCode('EPO:PCT-ENTRY'), documentDate: day('2025-05-24'), receivedAt: null },
    allCalendars,
  );
  assert.equal(crossing.ok, true);
  assert.equal(crossing.unrolledDue, '2027-12-24');
  assert.equal(crossing.due, '2028-01-01');
  assert.equal(crossing.notes.length, 1);
  assert.deepEqual(crossing.notes[0], {
    kind: 'calendar-missing',
    cite: 'Rule 134(1) EPC',
    office: 'EPO',
    years: [2028],
    dates: ['due'],
    text: 'No EPO calendar of closed days for 2028 is loaded. The due date (2028-01-01) may be later, when EPO is closed. The date given is the earliest that the calendar can give, so action by it is in time.',
  });
});

test('defineDpmaPeriodRule handles fixed months, years with provisional fallback, setPeriod, and § 5 GebrMG endOfMonth', () => {
  // 1. Fixed months (§ 59 PatG opposition: 9 months)
  const opposition = defineDpmaPeriodRule({
    id: 'test.dpma.opposition',
    version: 1,
    trigger: [parseEventCode('DPMA:GRANT')],
    effectiveFrom: day('2020-01-01'),
    effectiveTo: null,
    reviewedBy: null,
    months: 9,
    periodCite: '§ 59 Abs. 1 PatG',
    legalSource: [],
  });
  const opp = opposition.compute({ event: parseEventCode('DPMA:GRANT'), documentDate: day('2026-08-15'), receivedAt: null }, allCalendars);
  assert.equal(opp.ok, true);
  assert.equal(opp.unrolledDue, '2027-05-15'); // Saturday
  assert.equal(opp.due, '2027-05-18'); // Skips Sunday + Whit Monday (May 17)
  assert.equal(opp.trace[0].cite, '§ 187 Abs. 1 BGB');
  assert.match(opp.trace[2].cite, /^§ 193 BGB; § 222 Abs\. 2 ZPO/);

  // Month-end clamping (§ 188 Abs. 3 BGB) in non-leap and leap year (2028)
  const fourMonths = defineDpmaPeriodRule({
    id: 'test.dpma.4m',
    version: 1,
    trigger: [parseEventCode('DPMA:OA')],
    effectiveFrom: day('2020-01-01'),
    effectiveTo: null,
    reviewedBy: null,
    setPeriod: { minMonths: 2, maxMonths: 8, cite: '§ 45 PatG' },
    periodCite: '§ 45 PatG',
    legalSource: [],
  });
  const nonLeap = fourMonths.compute({ event: parseEventCode('DPMA:OA'), documentDate: day('2025-10-31'), receivedAt: null, periodMonths: 4 }, allCalendars);
  assert.equal(nonLeap.ok, true);
  assert.equal(nonLeap.unrolledDue, '2026-02-28');
  assert.equal(nonLeap.due, '2026-03-02');
  assert.equal(nonLeap.trace[1].op, 'month-end');
  assert.match(nonLeap.trace[1].cite, /§ 188 Abs\. 3 BGB/);

  const leap = fourMonths.compute({ event: parseEventCode('DPMA:OA'), documentDate: day('2027-10-31'), receivedAt: null, periodMonths: 4 }, allCalendars);
  assert.equal(leap.ok, true);
  assert.equal(leap.unrolledDue, '2028-02-29');
  assert.equal(leap.due, '2028-02-29');

  // Short-period DPMA rule refuses missing calendar (2029)
  const missing2029 = fourMonths.compute({ event: parseEventCode('DPMA:OA'), documentDate: day('2028-11-15'), receivedAt: null, periodMonths: 4 }, allCalendars);
  assert.equal(missing2029.ok, false);
  assert.equal(missing2029.error, 'calendar-missing');

  // 2. Fixed years with provisional fallback (§ 44 PatG: 7 years from filing)
  const examReq = defineDpmaPeriodRule({
    id: 'test.dpma.exam-request',
    version: 1,
    trigger: [parseEventCode('DPMA:FILING')],
    effectiveFrom: day('2020-01-01'),
    effectiveTo: null,
    reviewedBy: null,
    years: 7,
    provisionalOnMissingCalendar: true,
    periodCite: '§ 44 Abs. 2 PatG',
    remedies: ['dpma.patg-123.restitutio'],
    legalSource: [],
  });
  const farFuture = examReq.compute({ event: parseEventCode('DPMA:FILING'), documentDate: day('2026-05-15'), receivedAt: null }, allCalendars);
  assert.equal(farFuture.ok, true);
  assert.equal(farFuture.unrolledDue, '2033-05-15');
  assert.equal(farFuture.due, '2033-05-15');
  assert.equal(farFuture.notes.length, 1);
  assert.equal(farFuture.notes[0].kind, 'calendar-missing');
  assert.equal(farFuture.notes[0].office, 'DPMA-MUNICH');
  assert.deepEqual(farFuture.notes[0].years, [2033]);
  assert.deepEqual(farFuture.notes[0].dates, ['due']);
  assert.deepEqual(farFuture.remedies, ['dpma.patg-123.restitutio']);

  // 3. endOfMonth (§ 5 Abs. 1 Satz 3 GebrMG: 2 months after end of month)
  const branchoff = defineDpmaPeriodRule({
    id: 'test.dpma.gebrmg-5',
    version: 1,
    trigger: [parseEventCode('DPMA:OA')],
    effectiveFrom: day('2020-01-01'),
    effectiveTo: null,
    reviewedBy: null,
    months: 2,
    endOfMonth: true,
    periodCite: '§ 5 Abs. 1 Satz 3 GebrMG',
    legalSource: [],
  });
  // Feb 10 + end-of-month (Feb 28) + 2 full calendar months = Apr 30 (NOT Apr 28!)
  const feb = branchoff.compute({ event: parseEventCode('DPMA:OA'), documentDate: day('2026-02-10'), receivedAt: null }, allCalendars);
  assert.equal(feb.ok, true);
  assert.equal(feb.unrolledDue, '2026-04-30');
  assert.equal(feb.due, '2026-04-30');
  assert.deepEqual(feb.trace.map((s) => s.op), ['month-end', 'start', 'add-period', 'closure-roll']);

  // Dec 10, 2027 -> end of Dec -> +2m = Feb 29, 2028 (leap year)
  const leapBranch = branchoff.compute({ event: parseEventCode('DPMA:OA'), documentDate: day('2027-12-10'), receivedAt: null }, allCalendars);
  assert.equal(leapBranch.ok, true);
  assert.equal(leapBranch.unrolledDue, '2028-02-29');
  assert.equal(leapBranch.due, '2028-02-29');

  // Jun 15, 2025 -> end of Jun -> +2m = Aug 31, 2025 (Sun) -> Sep 1, 2025 (Mon)
  const weekendBranch = branchoff.compute({ event: parseEventCode('DPMA:OA'), documentDate: day('2025-06-15'), receivedAt: null }, allCalendars);
  assert.equal(weekendBranch.ok, true);
  assert.equal(weekendBranch.unrolledDue, '2025-08-31');
  assert.equal(weekendBranch.due, '2025-09-01');
});

test('definePctPeriodRule handles fixed periods and dual-anchor laterOf rules on WIPO-IB calendar', () => {
  // 1. Single-anchor fixed period (12m priority year with provisional fallback)
  const priority = definePctPeriodRule({
    id: 'test.pct.priority',
    version: 1,
    trigger: [parseEventCode('PCT:PRIORITY')],
    effectiveFrom: day('2020-01-01'),
    effectiveTo: null,
    reviewedBy: null,
    months: 12,
    provisionalOnMissingCalendar: true,
    periodCite: 'Article 8 PCT; Article 4C Paris Convention',
    legalSource: [],
  });
  const priRoll = priority.compute({ event: parseEventCode('PCT:PRIORITY'), documentDate: day('2025-07-31'), receivedAt: null }, allCalendars);
  assert.equal(priRoll.ok, true);
  assert.equal(priRoll.unrolledDue, '2026-07-31'); // Swiss National Day observed at WIPO IB
  assert.equal(priRoll.due, '2026-08-03'); // Monday
  assert.deepEqual(priRoll.notes, []);

  // Provisional fallback into 2028
  const pri2028 = priority.compute({ event: parseEventCode('PCT:PRIORITY'), documentDate: day('2027-06-15'), receivedAt: null }, allCalendars);
  assert.equal(pri2028.ok, true);
  assert.equal(pri2028.due, '2028-06-15');
  assert.equal(pri2028.notes[0].kind, 'calendar-missing');
  assert.equal(pri2028.notes[0].office, 'WIPO-IB');
  assert.equal(pri2028.notes[0].cite, 'Rule 80.5 PCT');

  // 2. Dual-anchor laterOf (PCT Art. 19: max(ISR + 2m, Priority + 16m))
  const art19 = definePctPeriodRule({
    id: 'test.pct.art19',
    version: 1,
    trigger: [parseEventCode('PCT:ISR')],
    effectiveFrom: day('2020-01-01'),
    effectiveTo: null,
    reviewedBy: null,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 46.1 PCT',
    laterOf: {
      primaryMonths: 2,
      primaryCite: 'Rule 46.1 PCT (2 months from ISR transmittal)',
      secondaryMonths: 16,
      secondaryCite: 'Rule 46.1 PCT (16 months from priority date)',
    },
    legalSource: [],
  });

  // Primary branch wins (ISR + 2m = 2026-08-01 Sat > Priority + 16m = 2026-05-15) -> rolls to Mon 2026-08-03
  const primaryWins = art19.compute(
    { event: parseEventCode('PCT:ISR'), documentDate: day('2026-06-01'), receivedAt: null, secondaryDate: day('2025-01-15') },
    allCalendars,
  );
  assert.equal(primaryWins.ok, true);
  assert.equal(primaryWins.unrolledDue, '2026-08-01');
  assert.equal(primaryWins.due, '2026-08-03');
  assert.deepEqual(primaryWins.trace.map((s) => s.op), ['start', 'add-period', 'add-period', 'later-of', 'closure-roll']);
  assert.deepEqual([primaryWins.trace[3].from, primaryWins.trace[3].to], ['2026-05-15', '2026-08-01']);

  // Secondary branch wins (Priority 2025-01-31 + 16m = 2026-05-31 Sun > ISR + 2m = 2025-12-01) -> rolls to Mon 2026-06-01
  const secondaryWins = art19.compute(
    { event: parseEventCode('PCT:ISR'), documentDate: day('2025-10-01'), receivedAt: null, secondaryDate: day('2025-01-31') },
    allCalendars,
  );
  assert.equal(secondaryWins.ok, true);
  assert.equal(secondaryWins.unrolledDue, '2026-05-31');
  assert.equal(secondaryWins.due, '2026-06-01');
  assert.deepEqual([secondaryWins.trace[3].from, secondaryWins.trace[3].to], ['2025-12-01', '2026-05-31']);

  // Missing or invalid secondaryDate is refused cleanly
  const missingSec = art19.compute({ event: parseEventCode('PCT:ISR'), documentDate: day('2026-06-01'), receivedAt: null }, allCalendars);
  assert.equal(missingSec.ok, false);
  assert.equal(missingSec.error, 'invalid-input');
  assert.match(missingSec.detail, /requires secondaryDate/);

  const badSec = art19.compute(
    { event: parseEventCode('PCT:ISR'), documentDate: day('2026-06-01'), receivedAt: null, secondaryDate: '2025-02-29' },
    allCalendars,
  );
  assert.equal(badSec.ok, false);
  assert.equal(badSec.error, 'invalid-input');
  assert.match(badSec.detail, /^secondaryDate: RangeError:/);

  // laterOf into 2028 with provisional fallback attaches calendar-missing note
  const art19Future = art19.compute(
    { event: parseEventCode('PCT:ISR'), documentDate: day('2027-12-01'), receivedAt: null, secondaryDate: day('2027-01-01') },
    allCalendars,
  );
  assert.equal(art19Future.ok, true);
  assert.equal(art19Future.due, '2028-05-01');
  assert.equal(art19Future.notes[0].kind, 'calendar-missing');
});

test('extendProsecutionRule always recomputes from unrolled statutory base before closure roll', () => {
  const [a94] = rulesFor(parseEventCode('EPO:A94(3)'));
  const [r71] = rulesFor(parseEventCode('EPO:R71(3)'));

  // Classic malpractice bug guard: 2025-10-31 + 4m = Feb 28 (Sat) -> rolled to Mar 2 (Mon).
  // Extending by +2m MUST recompute 2025-10-31 + 6m = Apr 30 (Thu), NEVER Mar 2 + 2m = May 2!
  const a94Input2025 = { event: parseEventCode('EPO:A94(3)'), documentDate: day('2025-10-31'), receivedAt: null, periodMonths: 4 };
  const base2025 = a94.compute(a94Input2025, allCalendars);
  assert.equal(base2025.ok, true);
  assert.equal(base2025.unrolledDue, '2026-02-28');
  assert.equal(base2025.due, '2026-03-02');

  const ext2025 = extendProsecutionRule(a94, a94Input2025, 2, allCalendars);
  assert.equal(ext2025.ok, true);
  assert.equal(ext2025.unrolledDue, '2026-04-30');
  assert.equal(ext2025.due, '2026-04-30');
  assert.match(ext2025.trace[2].cite, /4 months \+ 2 months extension \(6 months\)/);

  // Same bug guard in 2026/2027: 2026-10-31 + 4m = Feb 28 (Sun) -> Mar 1 (Mon); +2m -> Apr 30 (Fri), NEVER May 1
  const a94Input2026 = { event: parseEventCode('EPO:A94(3)'), documentDate: day('2026-10-31'), receivedAt: null, periodMonths: 4 };
  assert.equal(a94.compute(a94Input2026, allCalendars).due, '2027-03-01');
  const ext2026 = extendProsecutionRule(a94, a94Input2026, 2, allCalendars);
  assert.equal(ext2026.ok, true);
  assert.equal(ext2026.unrolledDue, '2027-04-30');
  assert.equal(ext2026.due, '2027-04-30');

  // Variable rule extension beyond initial setPeriod.maxMonths (6m + 2m = 8m) succeeds
  const beyondMax = extendProsecutionRule(
    a94,
    { event: parseEventCode('EPO:A94(3)'), documentDate: day('2026-01-15'), receivedAt: null, periodMonths: 6 },
    2,
    allCalendars,
  );
  assert.equal(beyondMax.ok, true);
  assert.equal(beyondMax.unrolledDue, '2026-09-15');
  assert.equal(beyondMax.due, '2026-09-15');

  // Fixed statutory period (Rule 71(3) EPC) is non-extendable by default (Guidelines E-VIII, 1.6)
  const r71Refused = extendProsecutionRule(
    r71,
    { event: parseEventCode('EPO:R71(3)'), documentDate: day('2025-10-31'), receivedAt: null },
    2,
    allCalendars,
  );
  assert.equal(r71Refused.ok, false);
  assert.equal(r71Refused.error, 'invalid-input');
  assert.match(r71Refused.detail, /does not support month extensions/);

  // Explicit extendable fixed-period rule extends from unrolled base (Oct 31 + 4m + 2m -> Apr 30)
  const extFixed = defineEpoPeriodRule({
    id: 'test.ep.extendable-fixed',
    version: 1,
    trigger: [parseEventCode('EPO:EXT')],
    effectiveFrom: day('2023-11-01'),
    effectiveTo: null,
    reviewedBy: null,
    months: 4,
    extendable: true,
    periodCite: 'Rule 132(2) EPC',
    legalSource: [],
  });
  const fixedExt = extendProsecutionRule(
    extFixed,
    { event: parseEventCode('EPO:EXT'), documentDate: day('2025-10-31'), receivedAt: null },
    2,
    allCalendars,
  );
  assert.equal(fixedExt.ok, true);
  assert.equal(fixedExt.unrolledDue, '2026-04-30');
  assert.equal(fixedExt.due, '2026-04-30');
  assert.match(fixedExt.trace[2].cite, /extended by 2 months to 6 months/);

  // Extension pushing into a missing calendar year returns calendar-missing
  const into2028 = extendProsecutionRule(
    a94,
    { event: parseEventCode('EPO:A94(3)'), documentDate: day('2027-08-15'), receivedAt: null, periodMonths: 4 },
    2,
    allCalendars,
  );
  assert.equal(into2028.ok, false);
  assert.equal(into2028.error, 'calendar-missing');

  // Refusals: invalid addMonths, invalid base input, and non-extendable dual-anchor rule
  for (const bad of [0, -2, 1.5, '2']) {
    const res = extendProsecutionRule(a94, a94Input2025, bad, allCalendars);
    assert.equal(res.ok, false);
    assert.equal(res.error, 'invalid-input');
  }
  const missingPeriod = extendProsecutionRule(
    a94,
    { event: parseEventCode('EPO:A94(3)'), documentDate: day('2025-10-31'), receivedAt: null },
    2,
    allCalendars,
  );
  assert.equal(missingPeriod.ok, false);
  assert.equal(missingPeriod.error, 'period-missing');

  const dualRule = definePctPeriodRule({
    id: 'test.pct.dual',
    version: 1,
    trigger: [parseEventCode('PCT:ISR')],
    effectiveFrom: day('2020-01-01'),
    effectiveTo: null,
    reviewedBy: null,
    periodCite: 'Rule 46.1 PCT',
    laterOf: { primaryMonths: 2, primaryCite: 'ISR+2m', secondaryMonths: 16, secondaryCite: 'PRI+16m' },
    legalSource: [],
  });
  const dualExt = extendProsecutionRule(
    dualRule,
    { event: parseEventCode('PCT:ISR'), documentDate: day('2026-06-01'), receivedAt: null, secondaryDate: day('2025-01-15') },
    2,
    allCalendars,
  );
  assert.equal(dualExt.ok, false);
  assert.equal(dualExt.error, 'invalid-input');
  assert.match(dualExt.detail, /does not support month extensions/);
});

test('v1 25-rule prosecution pack registry, ruleById, remediesFor, and DPMA office-action extension', () => {
  // Exact rule inventory: 13 EPO (2 legacy + 11 new) + 8 DPMA + 4 PCT = 25
  assert.equal(rules.length, 32);
  assert.equal(epoProsecutionRules.length, 11);
  assert.equal(dpmaProsecutionRules.length, 8);
  assert.equal(pctProsecutionRules.length, 4);
  assert.equal(rules.filter((r) => r.office === 'EPO').length, 16);
  assert.equal(rules.filter((r) => r.office === 'DPMA-MUNICH').length, 9);
  assert.equal(rules.filter((r) => r.office === 'WIPO-IB').length, 7);

  // Unique (id, version) and official https legalSource URLs on every rule
  const keys = new Set(rules.map((r) => `${r.id}@${r.version}`));
  assert.equal(keys.size, 32);
  for (const rule of rules) {
    assert.ok(rule.legalSource.length > 0, `${rule.id} missing legalSource`);
    for (const src of rule.legalSource) {
      assert.match(src.cite, /\S/, `${rule.id} empty source cite`);
      assert.match(src.url, /^https:\/\//, `${rule.id} non-https source url: ${src.url}`);
    }
  }

  // ruleById lookup (latest, pinned version, missing id, missing version)
  assert.equal(ruleById('ep.r71-3.grant-communication')?.id, 'ep.r71-3.grant-communication');
  assert.equal(ruleById('dpma.patg-59.opposition', 1)?.office, 'DPMA-MUNICH');
  assert.equal(ruleById('pct.ch2.demand')?.office, 'WIPO-IB');
  assert.equal(ruleById('dpma.patg-59.opposition', 2), undefined);
  assert.equal(ruleById('unknown.rule'), undefined);

  // remediesFor covers legacy v1 EPO rules (without mutating their v1 output) and matches all 23 new rules
  assert.deepEqual(remediesFor('ep.r71-3.grant-communication'), ['ep.r135.further-processing']);
  assert.deepEqual(remediesFor('ep.a94-3.examination-communication'), ['ep.r135.further-processing']);
  assert.deepEqual(remediesFor('ep.a99.opposition'), []);
  assert.deepEqual(remediesFor('unknown.rule'), []);
  assert.ok(Object.isFrozen(REMEDIES_BY_RULE));

  // Verify every new rule's computed remedies align with remediesFor(rule.id)
  const sampleDate = day('2025-06-10');
  for (const rule of [...epoProsecutionRules, ...dpmaProsecutionRules, ...pctProsecutionRules]) {
    const input = {
      event: rule.trigger[0],
      documentDate: sampleDate,
      receivedAt: null,
      periodMonths: rule.setPeriod ? rule.setPeriod.minMonths : undefined,
      secondaryDate: rule.trigger[0] === 'PCT:ISR' ? day('2024-06-10') : undefined,
    };
    const res = rule.compute(input, allCalendars);
    assert.equal(res.ok, true, `${rule.id}: ${res.ok ? '' : res.detail}`);
    assert.deepEqual(res.remedies, remediesFor(rule.id), `${rule.id} remedies mismatch`);
  }

  // DPMA § 45 PatG office action extends from unrolled base (Oct 31 + 4m = Feb 28 Sat -> Mar 2; +2m -> Apr 30, never May 2)
  const dpmaOa = ruleById('dpma.patg-45.office-action');
  const oaInput = { event: parseEventCode('DPMA:OA'), documentDate: day('2025-10-31'), receivedAt: null, periodMonths: 4 };
  assert.equal(dpmaOa.compute(oaInput, allCalendars).due, '2026-03-02');
  const oaExt = extendProsecutionRule(dpmaOa, oaInput, 2, allCalendars);
  assert.equal(oaExt.ok, true);
  assert.equal(oaExt.unrolledDue, '2026-04-30');
  assert.equal(oaExt.due, '2026-04-30');

  // PCT:PRIORITY triggers both priority year (12m) and national phase (30m)
  assert.deepEqual(
    rulesFor(parseEventCode('PCT:PRIORITY')).map((r) => r.id),
    ['pct.a8.priority-year', 'pct.a22-39.national-phase'],
  );
});
