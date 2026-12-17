import { parseLocalDate } from '../date.ts';
import type { Calendar } from '../types.ts';

/**
 * Statutory closing days of the German Patent and Trade Mark Office (DPMA) at its Munich headquarters
 * in 2026, other than Saturdays and Sundays (Art. 1 BayFTG; § 193 BGB; § 222 Abs. 2 ZPO). Assumption
 * Day (15 Aug), Day of German Unity (3 Oct), All Saints' Day (1 Nov) and Boxing Day (26 Dec) fall on
 * weekends in 2026.
 */
export const dpmaMunich2026: Calendar = {
  office: 'DPMA-MUNICH',
  year: 2026,
  source: { cite: 'Art. 1 BayFTG (DPMA Munich)', url: 'https://www.gesetze-bayern.de/Content/Document/BayFTG-1' },
  closedDays: (
    [
      ['2026-01-01', "New Year's Day"],
      ['2026-01-06', 'Epiphany'],
      ['2026-04-03', 'Good Friday'],
      ['2026-04-06', 'Easter Monday'],
      ['2026-05-01', 'Labour Day'],
      ['2026-05-14', 'Ascension Day'],
      ['2026-05-25', 'Whit Monday'],
      ['2026-06-04', 'Corpus Christi'],
      ['2026-12-25', 'Christmas Day'],
    ] as const
  ).map(([date, name]) => ({ date: parseLocalDate(date), name })),
};
