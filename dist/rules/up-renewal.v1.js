import { closureRollStep } from '../calendars.js';
import { addDays, addMonths, endOfMonth, parseLocalDate } from '../date.js';
import { anniversary, defineRenewalRule, invalidEpFacts, yearOfMention } from '../renewal.js';
const UPR = 'https://www.epo.org/en/legal/up-upc/2022/upr_13.html';
const UP_GUIDELINES = 'Unitary Patent Guidelines (April 2026)';
function plainDue(filingDate, year) {
    return endOfMonth(anniversary(filingDate, year - 1), 0);
}
/**
 * Rules 13 and 14 UPR: the renewal fees of a European patent with unitary effect, paid to the EPO for the
 * years after the year of the mention of grant (Rule 13(1) UPR). Due on the last day of the month of the
 * anniversary; paid at the earliest three months before (Rule 13(2) UPR); a due date on a closed day moves the
 * last day of payment to the next open day (Rule 20(2)(g) UPR, Rule 134(1) EPC; Unitary Patent Guidelines
 * 3.8); six months of grace with 50 % (Rule 13(3) UPR; Article 2(1), item 2, RFeesUPP); else the Unitary
 * Patent lapses with effect from the due date (Rule 14(1)(b) and (2) UPR). Rule 13(4) and (5) UPR give the
 * fees near the registration of unitary effect.
 */
export const upRenewalV1 = defineRenewalRule({
    id: 'up.renewal',
    version: 1,
    office: 'EPO',
    payTo: 'EPO',
    right: 'UP',
    effectiveFrom: parseLocalDate('2023-06-01'),
    effectiveTo: null,
    effectiveBy: 'due',
    reviewedBy: null,
    legalSource: [
        { cite: 'Rule 13 UPR', url: UPR },
        { cite: 'Rule 14 UPR', url: 'https://www.epo.org/en/legal/up-upc/2022/upr_14.html' },
        { cite: 'Rule 7 UPR', url: 'https://www.epo.org/en/legal/up-upc/2022/upr_7.html' },
        { cite: 'Rule 20 UPR', url: 'https://www.epo.org/en/legal/up-upc/2022/upr_20.html' },
        { cite: 'Article 2 RFeesUPP', url: 'https://www.epo.org/en/legal/up-upc/2022/upf_2.html' },
        { cite: 'Article 11 Regulation (EU) No 1257/2012', url: 'https://www.epo.org/en/legal/up-upc/2022/eu20121257_11.html' },
        { cite: UP_GUIDELINES, url: 'https://link.epo.org/web/legal/guidelines-up/en-up-guidelines-2026-hyperlinked.pdf' },
        { cite: 'Rule 131 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r131.html' },
        { cite: 'Rule 134 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r134.html' },
        { cite: 'Guidelines A-X, 5.2.4', url: 'https://www.epo.org/en/legal/guidelines-epc/2026/a_x_5_2_4.html' },
    ],
    check(facts) {
        const invalid = invalidEpFacts(facts);
        if (invalid !== null)
            return invalid;
        if (!facts.grant || !facts.unitaryEffect)
            return 'up.renewal: the facts need the mention of grant and the notification of the registration of unitary effect';
        if (yearOfMention(facts.filingDate, facts.grant.mentionDate) === null || facts.grant.mentionDate <= facts.filingDate) {
            return `grant.mentionDate ${facts.grant.mentionDate} must be after the filing date ${facts.filingDate} and within the 20 years`;
        }
        if (facts.unitaryEffect.notifiedOn < facts.grant.mentionDate) {
            return `unitaryEffect.notifiedOn ${facts.unitaryEffect.notifiedOn} must not be before the mention of grant ${facts.grant.mentionDate}`;
        }
        const requested = facts.unitaryEffect.requestedOn;
        if (requested && requested > facts.unitaryEffect.notifiedOn) {
            return `unitaryEffect.requestedOn ${requested} must not be after the notification of the registration ${facts.unitaryEffect.notifiedOn}`;
        }
        return null;
    },
    years(facts) {
        const from = Math.max(yearOfMention(facts.filingDate, facts.grant.mentionDate) + 1, 2);
        return Array.from({ length: Math.max(21 - from, 0) }, (_, index) => from + index);
    },
    effectiveDay(facts, year) {
        return plainDue(facts.filingDate, year);
    },
    year(facts, year, calendars) {
        const mention = facts.grant.mentionDate;
        const notified = facts.unitaryEffect.notifiedOn;
        const start = anniversary(facts.filingDate, year - 1);
        const plain = endOfMonth(start, 0);
        const notes = [];
        const trace = [
            { op: 'grant', from: mention, to: start, cite: `Rule 13(1) UPR: year ${year} follows the patent year of the mention of grant; Guidelines A-X, 5.2.4` },
            { op: 'due', from: start, to: plain, cite: 'Rule 13(2) UPR, first sentence: the last day of the month containing the anniversary' },
        ];
        let due = plain;
        let earliest = endOfMonth(plain, -3);
        trace.push({ op: 'earliest', from: plain, to: earliest, cite: 'Rule 13(2) UPR, second sentence: not more than three months before the due date, counted as in Guidelines A-X, 5.2.4, Example A' });
        let last;
        let grace;
        const window = addMonths(notified, 3);
        if (plain <= notified) {
            due = notified;
            trace.push({
                op: 'unitary-effect',
                from: plain,
                to: notified,
                cite: 'Rule 13(5) UPR: a fee that would have fallen due from the mention of grant up to the notification of the communication of Rule 7(1) UPR falls due on that notification',
            });
            const later = addMonths(notified, -3);
            if (later > earliest) {
                trace.push({ op: 'earliest', from: earliest, to: later, cite: 'Rule 13(2) UPR, counted from the due date of Rule 13(5) UPR' });
                earliest = later;
            }
            notes.push({
                kind: 'open-question',
                cite: 'Rule 13(2) and (5) UPR',
                text: `The texts do not say whether the three months of prepayment count from the due date of Rule 13(2) UPR or from the due date of Rule 13(5) UPR. The library takes the later first day, ${earliest}.`,
            }, {
                kind: 'open-question',
                cite: `Rule 13(3) and (5) UPR; ${UP_GUIDELINES} 3.14.2`,
                text: `The six months of grace from ${notified} end on ${addMonths(notified, 6)} (the same day number) or on ${endOfMonth(notified, 6)} (the last day of the sixth month). The texts do not settle it. The library takes ${addMonths(notified, 6)}.`,
            });
            const roll = closureRollStep('EPO', window, calendars);
            trace.push({ op: 'window', from: notified, to: window, cite: 'Rule 13(5) UPR, second sentence: within three months of the notification without the additional fee; Rule 131(4) EPC' }, roll);
            last = roll.to;
            grace = { op: 'grace', from: notified, to: addMonths(notified, 6), cite: `Rule 13(3) UPR: six months from the due date; ${UP_GUIDELINES} 3.14.2; Rule 131(4) EPC` };
        }
        else {
            const roll = closureRollStep('EPO', plain, calendars);
            trace.push({ ...roll, cite: `${roll.cite}; Rule 20(2)(g) UPR; ${UP_GUIDELINES} 3.8: the due date stays, the last day of payment moves` });
            last = roll.to;
            if (plain <= window) {
                const extended = closureRollStep('EPO', window, calendars);
                if (extended.to > last) {
                    trace.push({ op: 'window', from: notified, to: window, cite: 'Rule 13(4) UPR: a fee that falls due within three months of the notification may be paid within them without the additional fee; Rule 131(4) EPC' }, extended);
                    last = extended.to;
                }
            }
            grace = {
                op: 'grace',
                from: plain,
                to: endOfMonth(plain, 6),
                cite: `Rule 13(3) UPR: six months from the due date, to the last day of the sixth month (${UP_GUIDELINES} 3.11); else the Unitary Patent lapses with effect from the due date (Rule 14(1)(b) and (2) UPR)`,
            };
        }
        const requested = facts.unitaryEffect.requestedOn ?? null;
        const floor = requested ?? notified;
        if (earliest < floor) {
            trace.push({
                op: 'earliest',
                from: earliest,
                to: floor,
                cite: `${UP_GUIDELINES} 3.9: a payment is valid on or after the date of the request for unitary effect${requested === null ? '; the library takes the notification of the registration' : ''}`,
            });
            earliest = floor;
            if (requested === null) {
                notes.push({
                    kind: 'open-question',
                    cite: `${UP_GUIDELINES} 3.9`,
                    text: `A payment is valid on or after the request for unitary effect. The facts do not give the date of the request, so the library takes the notification of the registration, ${notified}. Give unitaryEffect.requestedOn for the earlier day.`,
                });
            }
        }
        const end = closureRollStep('EPO', grace.to, calendars);
        trace.push(grace, { ...end, cite: `${end.cite}; Rule 20(2)(g) UPR; ${UP_GUIDELINES} 3.11` });
        return {
            earliestPayment: earliest,
            due,
            lastDayWithoutSurcharge: last,
            graceEnd: end.to,
            surcharges: [
                {
                    from: addDays(last, 1),
                    to: end.to,
                    amount: { kind: 'percent-of-fee', percent: 50 },
                    cite: 'Rule 13(3) UPR; Article 2(1), item 2, RFeesUPP: 50 % of the belated renewal fee',
                },
            ],
            trace,
            notes,
        };
    },
});
