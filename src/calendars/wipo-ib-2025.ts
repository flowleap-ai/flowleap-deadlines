import { parseLocalDate } from '../date.ts';
import type { Calendar } from '../types.ts';

/**
 * Official non-working days of the WIPO International Bureau (Geneva) in 2025 other than Saturdays
 * and Sundays, from WIPO Information Notice No. 14/2024 (and Madrid Information Notice No. 2024/22)
 * and Official Notices (PCT Gazette).
 */
export const wipoIb2025: Calendar = {
  office: 'WIPO-IB',
  year: 2025,
  source: { cite: 'WIPO Information Notice No. 14/2024; Official Notices (PCT Gazette)', url: 'https://www.wipo.int/pct/en/gazette/' },
  closedDays: (
    [
      ['2025-01-01', "New Year's Day"],
      ['2025-04-18', 'Good Friday'],
      ['2025-04-21', 'Easter Monday'],
      ['2025-05-29', 'Ascension Day'],
      ['2025-06-09', 'Whit Monday'],
      ['2025-08-01', 'Swiss National Day'],
      ['2025-12-25', 'Christmas Day'],
      ['2025-12-31', "New Year's Eve"],
    ] as const
  ).map(([date, name]) => ({ date: parseLocalDate(date), name })),
};
