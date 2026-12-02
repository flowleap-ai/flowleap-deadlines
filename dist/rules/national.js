import { addDays, addMonths, endOfMonth } from '../date.js';
import { anniversary, defineRenewalRule, invalidEpFacts, weekendNote, yearOfMention } from '../renewal.js';
const LAST_YEAR = 20;
/**
 * Makes the renewal rule of a state for a European patent validated there. The state takes the fees for the
 * years after the patent year in which the mention of grant is published (Article 141(1) EPC), from the first
 * year its law charges, to year 20. The library has no calendar of a national office: it keeps each date of
 * the law and gives a `closed-day` note when the date is a Saturday or a Sunday.
 */
export function defineNationalRule(law) {
    const mentionOf = (facts) => facts.grant.mentionDate;
    const first = (facts) => {
        const mention = mentionOf(facts);
        const year = yearOfMention(facts.filingDate, mention);
        return law.firstFee?.(facts.filingDate, mention, year) ?? null;
    };
    const plainDue = (facts, year) => endOfMonth(anniversary(facts.filingDate, year - 1), 0);
    return defineRenewalRule({
        id: law.id,
        version: law.version,
        office: law.state,
        payTo: law.state,
        right: law.state,
        effectiveFrom: law.effectiveFrom,
        effectiveTo: null,
        effectiveBy: 'due',
        reviewedBy: null,
        legalSource: law.legalSource,
        check(facts) {
            const invalid = invalidEpFacts(facts);
            if (invalid !== null)
                return invalid;
            if (!facts.grant)
                return `${law.id}: the fees of ${law.state} start after the mention of grant; the facts have no grant`;
            if (yearOfMention(facts.filingDate, facts.grant.mentionDate) === null || facts.grant.mentionDate <= facts.filingDate) {
                return `grant.mentionDate ${facts.grant.mentionDate} must be after the filing date ${facts.filingDate} and within the 20 years`;
            }
            return null;
        },
        years(facts) {
            const special = first(facts);
            const from = special === null ? yearOfMention(facts.filingDate, mentionOf(facts)) + 1 : special.year;
            const years = [];
            for (let year = from; year <= LAST_YEAR; year++)
                if (special?.year === year || law.owed(year, plainDue(facts, year)))
                    years.push(year);
            return years;
        },
        year(facts, year) {
            const mention = mentionOf(facts);
            const special = first(facts);
            const trace = [];
            const notes = [];
            let due;
            let earliest;
            if (special?.year === year) {
                ({ due, earliest } = special);
                trace.push(...special.trace);
                notes.push(...special.notes);
            }
            else {
                const start = anniversary(facts.filingDate, year - 1);
                due = endOfMonth(start, 0);
                trace.push({ op: 'grant', from: mention, to: start, cite: `Article 141(1) EPC; ${law.basis}: year ${year} follows the patent year of the mention of grant` }, { op: 'due', from: start, to: due, cite: law.dueCite });
                const prepay = law.earliest(due, mention);
                earliest = prepay.date;
                trace.push({ op: 'earliest', from: due, to: earliest, cite: prepay.cite });
            }
            if (earliest < mention) {
                trace.push({ op: 'earliest', from: earliest, to: mention, cite: `Article 141(1) EPC: the fees of ${law.state} start with the mention of grant; the library takes no earlier day` });
                earliest = mention;
            }
            let last = due;
            const free = law.free(due);
            if (free !== null) {
                trace.push({ op: 'free-period', from: due, to: free.date, cite: free.cite });
                last = free.date;
            }
            let art141End = null;
            if (due <= addMonths(mention, 2)) {
                const window = law.art141(mention);
                art141End = window.date;
                trace.push({ op: 'art-141-2', from: mention, to: window.date, cite: window.cite });
                if (window.date > last)
                    last = window.date;
            }
            const grace = law.grace(due, art141End);
            trace.push({ op: 'grace', from: grace.from, to: grace.date, cite: grace.cite });
            notes.push(...grace.notes);
            for (const note of [
                weekendNote(last, 'The last day without a surcharge', law.closedDay),
                weekendNote(grace.date, 'The end of grace', law.closedDay),
            ]) {
                if (note !== null)
                    notes.push(note);
            }
            return {
                earliestPayment: earliest,
                due,
                lastDayWithoutSurcharge: last,
                graceEnd: grace.date,
                surcharges: law.surcharges(due, last, grace.date),
                trace,
                notes,
            };
        },
    });
}
/** One surcharge from the day after `last` to `graceEnd`. */
export function oneSurcharge(last, graceEnd, amount, cite) {
    return [{ from: addDays(last, 1), to: graceEnd, amount, cite }];
}
/** Article 141(2) EPC: two months from the publication of the mention of grant, without a national surcharge. */
export function epcArt141(mention) {
    return { date: addMonths(mention, 2), cite: 'Article 141(2) EPC: a fee that falls due within two months of the mention of grant is validly paid within that period, without an additional fee' };
}
/**
 * Six months of grace whose end the official texts do not settle for a due date at the end of a short month:
 * the same day number (`addMonths`) or the last day of the sixth month. The library takes the earlier day and
 * gives a note when the two readings differ.
 */
export function sixMonthsSafe(from, cite, rule) {
    const sameDay = addMonths(from, 6);
    const monthEnd = endOfMonth(from, 6);
    const notes = sameDay === monthEnd || from !== endOfMonth(from, 0)
        ? []
        : [
            {
                kind: 'open-question',
                cite: rule,
                text: `The six months of grace from ${from} end on ${sameDay} (the same day number) or on ${monthEnd} (the last day of the sixth month). The texts do not settle it. The library takes ${sameDay}.`,
            },
        ];
    return { from, date: sameDay, cite, notes };
}
