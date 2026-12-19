import { parseLocalDate } from '../date.ts';
import type { Calendar } from '../types.ts';

/**
 * Official non-working days of the WIPO International Bureau (Geneva) in 2027 other than Saturdays
 * and Sundays, from WIPO Information Notice No. 11/2026 (and Madrid Information Notice No. 46/2026)
 * and Official Notices (PCT Gazette).
 */
export const wipoIb2027: Calendar = {
  office: 'WIPO-IB',
  year: 2027,
  source: { cite: 'WIPO Information Notice No. 11/2026; Official Notices (PCT Gazette)', url: 'https://www.wipo.int/pct/en/gazette/' },
  closedDays: (
    [
      ['2027-01-01', "New Year's Day"],
      ['2027-03-26', 'Good Friday'],
      ['2027-03-29', 'Easter Monday'],
      ['2027-05-06', 'Ascension Day'],
      ['2027-05-17', 'Whit Monday'],
      ['2027-08-02', 'Swiss National Day (observed)'],
      ['2027-12-24', 'Christmas Eve (observed)'],
      ['2027-12-31', "New Year's Eve"],
    ] as const
  ).map(([date, name]) => ({ date: parseLocalDate(date), name })),
};
