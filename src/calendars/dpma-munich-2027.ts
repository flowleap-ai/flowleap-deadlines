import { parseLocalDate } from '../date.ts';
import type { Calendar } from '../types.ts';

/**
 * Statutory closing days of the German Patent and Trade Mark Office (DPMA) at its Munich headquarters
 * in 2027, other than Saturdays and Sundays (Art. 1 BayFTG; § 193 BGB; § 222 Abs. 2 ZPO). Labour Day
 * (1 May), Assumption Day (15 Aug), Day of German Unity (3 Oct), Christmas Day (25 Dec) and Boxing
 * Day (26 Dec) fall on weekends in 2027.
 */
export const dpmaMunich2027: Calendar = {
  office: 'DPMA-MUNICH',
  year: 2027,
  source: { cite: 'Art. 1 BayFTG (DPMA Munich)', url: 'https://www.gesetze-bayern.de/Content/Document/BayFTG-1' },
  closedDays: (
    [
      ['2027-01-01', "New Year's Day"],
      ['2027-01-06', 'Epiphany'],
      ['2027-03-26', 'Good Friday'],
      ['2027-03-29', 'Easter Monday'],
      ['2027-05-06', 'Ascension Day'],
      ['2027-05-17', 'Whit Monday'],
      ['2027-05-27', 'Corpus Christi'],
      ['2027-11-01', "All Saints' Day"],
    ] as const
  ).map(([date, name]) => ({ date: parseLocalDate(date), name })),
};
