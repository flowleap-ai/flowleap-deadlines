import { parseLocalDate } from '../date.ts';
import type { Calendar } from '../types.ts';

/**
 * Statutory closing days of the German Patent and Trade Mark Office (DPMA) at its Munich headquarters
 * in 2028, other than Saturdays and Sundays (Art. 1 BayFTG; § 193 BGB; § 222 Abs. 2 ZPO). New Year's
 * Day (1 Jan) falls on a Saturday in 2028.
 */
export const dpmaMunich2028: Calendar = {
  office: 'DPMA-MUNICH',
  year: 2028,
  source: { cite: 'Art. 1 BayFTG (DPMA Munich)', url: 'https://www.gesetze-bayern.de/Content/Document/BayFTG-1' },
  closedDays: (
    [
      ['2028-01-06', 'Epiphany'],
      ['2028-04-14', 'Good Friday'],
      ['2028-04-17', 'Easter Monday'],
      ['2028-05-01', 'Labour Day'],
      ['2028-05-25', 'Ascension Day'],
      ['2028-06-05', 'Whit Monday'],
      ['2028-06-15', 'Corpus Christi'],
      ['2028-08-15', 'Assumption Day'],
      ['2028-10-03', 'Day of German Unity'],
      ['2028-11-01', "All Saints' Day"],
      ['2028-12-25', 'Christmas Day'],
      ['2028-12-26', 'Boxing Day'],
    ] as const
  ).map(([date, name]) => ({ date: parseLocalDate(date), name })),
};
