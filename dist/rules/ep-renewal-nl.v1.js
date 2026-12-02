import { addMonths, endOfMonth, parseLocalDate } from '../date.js';
import { defineNationalRule, oneSurcharge, sixMonthsSafe } from './national.js';
const ROW = 'https://wetten.overheid.nl/BWBR0007118/2023-06-01';
/**
 * The Netherlands: the renewal fees of a European patent paid to Octrooicentrum Nederland (art. 61(2)
 * Rijksoctrooiwet 1995), from the 4th year. Due on the last day of the month in which the date of filing
 * falls; no time without the surcharge; six calendar months of grace with 50 % (art. 61(3), 62 ROW; art. 6(8)
 * Uitvoeringsbesluit). A first fee that falls due within two months of the mention of grant may be paid on
 * the last day of the month in which those two months end (art. 61(2), second sentence, ROW).
 */
export const epRenewalNlV1 = defineNationalRule({
    id: 'ep.renewal.nl',
    version: 1,
    state: 'NL',
    effectiveFrom: parseLocalDate('2026-01-01'),
    legalSource: [
        { cite: 'Rijksoctrooiwet 1995, art. 16, 61, 62', url: ROW },
        { cite: 'Uitvoeringsbesluit Rijksoctrooiwet 1995, art. 6', url: 'https://wetten.overheid.nl/BWBR0007246/2016-10-07' },
        { cite: 'Octrooicentrum Nederland, Instandhoudingstaksen octrooi betalen', url: 'https://www.octrooicentrum.nl/octrooien/octrooi-beheren-en-handhaven/instandhoudingstaksen-octrooi-betalen' },
        { cite: 'National law relating to the EPC, VI.A, Netherlands (2026)', url: 'https://www.epo.org/en/legal/national-law/2026/via/nl.html' },
        { cite: 'Article 141 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a141.html' },
    ],
    basis: 'art. 61(2) Rijksoctrooiwet 1995',
    owed: (year) => year >= 4,
    dueCite: 'art. 61(2) Rijksoctrooiwet 1995: the last day of the month in which the date of filing falls',
    earliest: (_due, mention) => ({ date: mention, cite: 'National law relating to the EPC, VI.A, Netherlands, 2(c): no legal limit; the library takes the mention of grant' }),
    free: () => null,
    art141: (mention) => ({
        date: endOfMonth(addMonths(mention, 2), 0),
        cite: 'art. 61(2), second sentence, Rijksoctrooiwet 1995; Article 141(2) EPC: the last day of the month in which the two months after the mention of grant end',
    }),
    grace: (due) => sixMonthsSafe(due, 'art. 62 Rijksoctrooiwet 1995: within six calendar months after the due date; else the patent lapses as of the due date (Octrooicentrum Nederland)', 'art. 62 Rijksoctrooiwet 1995'),
    surcharges: (_due, last, graceEnd) => oneSurcharge(last, graceEnd, { kind: 'percent-of-fee', percent: 50 }, 'art. 61(3) Rijksoctrooiwet 1995; art. 6(8) Uitvoeringsbesluit: 50 % of the fee of the year'),
    closedDay: 'art. 16 Rijksoctrooiwet 1995',
});
