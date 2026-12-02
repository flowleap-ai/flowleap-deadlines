import { addDays, addMonths, endOfMonth, parseLocalDate } from '../date.js';
import { anniversary } from '../renewal.js';
import { defineNationalRule, epcArt141 } from './national.js';
const FEES_CHANGE = parseLocalDate('2026-04-01');
/** Patents (Fees) Rules 2007, Schedule 2, Part 2: the additional fee for the 1st to 6th month, to 2026-03-31 and from 2026-04-01. */
const BANDS_TO_2026_03_31 = [0, 24, 48, 72, 96, 120];
const BANDS_FROM_2026_04_01 = [0, 32, 64, 96, 128, 160];
/** Patents Rules 2007, rules 37(2) and 38(2): the renewal period is three months ending with the due date. */
function periodStart(due) {
    return addDays(endOfMonth(due, -3), 1);
}
/**
 * The United Kingdom: the renewal fees of a European patent (UK) paid to the UKIPO (s. 25 and 77 Patents Act
 * 1977). Due on the last day of the month of the anniversary; paid in the three months that end on that day
 * (Patents Rules 2007, rules 37 and 38); after it, to the end of the sixth month with an additional fee for
 * each month (s. 25(4); Patents (Fees) Rules 2007, rule 5 and Schedule 2, Part 2). The first fee after grant
 * follows rule 37(4) when the mention of grant is in the three months before the 4th anniversary or later.
 */
export const epRenewalGbV1 = defineNationalRule({
    id: 'ep.renewal.gb',
    version: 1,
    state: 'GB',
    effectiveFrom: parseLocalDate('2026-01-01'),
    legalSource: [
        { cite: 'Patents Act 1977, s. 25, 77, 120', url: 'https://www.legislation.gov.uk/ukpga/1977/37/section/25' },
        { cite: 'Patents Rules 2007, rules 36 to 39', url: 'https://www.legislation.gov.uk/uksi/2007/3291/part/3' },
        { cite: 'Patents (Fees) Rules 2007, rule 5 and Schedule 2', url: 'https://www.legislation.gov.uk/uksi/2007/3292/schedule/2' },
        { cite: 'S.I. 2026/183 (fees from 2026-04-01)', url: 'https://www.legislation.gov.uk/uksi/2026/183/regulation/1' },
        { cite: 'Directions: hours of business and excluded days (2011)', url: 'https://www.gov.uk/government/publications/hours-of-business-and-excluded-days/directions-hours-of-business-and-excluded-days' },
        { cite: 'Manual of Patent Practice, section 25', url: 'https://www.gov.uk/guidance/manual-of-patent-practice-mopp/section-25-term-of-patent' },
        { cite: 'National law relating to the EPC, VI.A, United Kingdom (2026)', url: 'https://www.epo.org/en/legal/national-law/2026/via/uk.html' },
        { cite: 'Article 141 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a141.html' },
    ],
    basis: 's. 77(1) Patents Act 1977; Manual of Patent Practice 25.08',
    owed: (year) => year >= 5,
    dueCite: 'Patents Rules 2007, rules 37(2) and 38: the last day of the month in which the renewal date (the anniversary) falls',
    earliest: (due) => ({ date: periodStart(due), cite: 'Patents Rules 2007, rules 37(2)(b) and 38(2): the renewal period of three months ending with the due date' }),
    free: () => null,
    art141: epcArt141,
    grace: (due) => ({
        from: due,
        date: endOfMonth(due, 6),
        cite: 's. 25(4) Patents Act 1977: to the end of the sixth month after the month in which the renewal period ends; else the patent ceases at the end of the renewal date (rule 36(2) Patents Rules 2007)',
        notes: [],
    }),
    surcharges: (due) => BANDS_FROM_2026_04_01.map((_, index) => {
        const from = addDays(endOfMonth(due, index), 1);
        const table = from < FEES_CHANGE ? BANDS_TO_2026_03_31 : BANDS_FROM_2026_04_01;
        return {
            from,
            to: endOfMonth(due, index + 1),
            amount: { kind: 'fixed', currency: 'GBP', amount: table[index] },
            cite: `Patents (Fees) Rules 2007, rule 5 and Schedule 2, Part 2: month ${index + 1} after the renewal period${from < FEES_CHANGE ? '' : ' (S.I. 2026/183)'}`,
        };
    }),
    closedDay: 's. 120(2) Patents Act 1977 (excluded days)',
    firstFee(filingDate, mention, yearOfMention) {
        const fourth = anniversary(filingDate, 4);
        if (mention <= addMonths(fourth, -3))
            return null;
        const caseA = addMonths(mention, 3);
        // The next anniversary after the mention. On an anniversary the text names the following one, which leaves the
        // next year without a fee; MoPP 25.08 says the fees are due for each year after the year of the mention. The
        // library takes the anniversary of the mention, so that case A gives the fee of that year.
        const onAnniversary = mention === anniversary(filingDate, yearOfMention);
        const caseB = anniversary(filingDate, yearOfMention);
        const isA = caseA > caseB;
        const renewalDate = isA ? caseA : caseB;
        let relevant = 0;
        while (anniversary(filingDate, relevant + 1) <= renewalDate)
            relevant++;
        const due = endOfMonth(renewalDate, 0);
        const earliest = isA ? mention : periodStart(due);
        const trace = [
            {
                op: 'first-renewal',
                from: mention,
                to: renewalDate,
                cite: isA
                    ? 'Patents Rules 2007, rule 37(4)(a)(i) (case A): the last day of the three months after the mention of grant, later than the next anniversary'
                    : 'Patents Rules 2007, rule 37(4)(a)(ii) (case B): the next anniversary after the mention of grant, not earlier than the three months after it',
            },
            { op: 'due', from: renewalDate, to: due, cite: 'Patents Rules 2007, rule 37(4)(b): the renewal period ends with the last day of the month in which the first renewal date falls' },
            {
                op: 'earliest',
                from: due,
                to: earliest,
                cite: isA
                    ? 'Patents Rules 2007, rule 37(4)(b)(i): the renewal period begins with the mention of grant'
                    : 'Patents Rules 2007, rule 37(4)(b)(ii): three months ending with the due date',
            },
        ];
        const notes = [];
        if (onAnniversary) {
            notes.push({
                kind: 'open-question',
                cite: 'Patents Rules 2007, rule 37(4)(a)(ii); Manual of Patent Practice 25.08',
                text: `The mention of grant ${mention} is on an anniversary. Read word for word, rule 37(4)(a)(ii) names the next anniversary, and no fee would be due for year ${yearOfMention + 1}. MoPP 25.08 says the fees are due for each year after the year of the mention. The library gives the fee of year ${yearOfMention + 1} by case A, so that no fee is missed. An attorney must confirm.`,
            });
        }
        return { year: relevant + 1, due, earliest, trace, notes };
    },
});
