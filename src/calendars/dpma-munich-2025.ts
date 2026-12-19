import { parseLocalDate } from '../date.ts';
import type { Calendar } from '../types.ts';

/**
 * Statutory closing days of the German Patent and Trade Mark Office (DPMA) at its Munich headquarters
 * in 2025, other than Saturdays and Sundays (German federal and Bavaria/Munich holidays under Art. 1
 * BayFTG; § 193 BGB; § 222 Abs. 2 ZPO). Non-Bavarian state holidays (e.g. Berlin 8 March, Thuringia
 * 20 September, Reformation Day 31 October) do not close Munich.
 */
export const dpmaMunich2025: Calendar = {
  office: 'DPMA-MUNICH',
  year: 2025,
  source: { cite: 'Art. 1 BayFTG (DPMA Munich)', url: 'https://www.gesetze-bayern.de/Content/Document/BayFTG-1' },
  closedDays: (
    [
      ['2025-01-01', "New Year's Day"],
      ['2025-01-06', 'Epiphany'],
      ['2025-04-18', 'Good Friday'],
      ['2025-04-21', 'Easter Monday'],
      ['2025-05-01', 'Labour Day'],
      ['2025-05-29', 'Ascension Day'],
      ['2025-06-09', 'Whit Monday'],
      ['2025-06-19', 'Corpus Christi'],
      ['2025-08-15', 'Assumption Day'],
      ['2025-10-03', 'Day of German Unity'],
      ['2025-12-25', 'Christmas Day'],
      ['2025-12-26', 'Boxing Day'],
    ] as const
  ).map(([date, name]) => ({ date: parseLocalDate(date), name })),
};
