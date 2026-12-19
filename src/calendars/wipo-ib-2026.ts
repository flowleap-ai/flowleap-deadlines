import { parseLocalDate } from '../date.ts';
import type { Calendar } from '../types.ts';

/**
 * Official non-working days of the WIPO International Bureau (Geneva) in 2026 other than Saturdays
 * and Sundays, from WIPO Information Notice No. 11/2025 (and Madrid Information Notice No. 40/2025)
 * and Official Notices (PCT Gazette).
 */
export const wipoIb2026: Calendar = {
  office: 'WIPO-IB',
  year: 2026,
  source: { cite: 'WIPO Information Notice No. 11/2025; Official Notices (PCT Gazette)', url: 'https://www.wipo.int/pct/en/gazette/' },
  closedDays: (
    [
      ['2026-01-01', "New Year's Day"],
      ['2026-04-03', 'Good Friday'],
      ['2026-04-06', 'Easter Monday'],
      ['2026-05-14', 'Ascension Day'],
      ['2026-05-25', 'Whit Monday'],
      ['2026-07-31', 'Swiss National Day (observed)'],
      ['2026-12-25', 'Christmas Day'],
      ['2026-12-31', "New Year's Eve"],
    ] as const
  ).map(([date, name]) => ({ date: parseLocalDate(date), name })),
};
