import { addDays, addMonths, parseLocalDate } from '../date.js';
import { defineRenewalRule, weekendNote } from '../renewal.js';
const CFR = 'https://www.ecfr.gov/current/title-37/chapter-I/subchapter-A/part-1/subpart-B/subject-group-ECFR335b8caa4be3dd2/section-1.362';
const WEEKEND = '37 CFR 1.362(f) and 35 U.S.C. 21(b) (the expiry does not move, MPEP 2506)';
function problem(facts) {
    if (typeof facts !== 'object' || facts === null)
        return `facts: not an object: ${String(facts)}`;
    const problems = [];
    try {
        parseLocalDate(facts.grantDate);
    }
    catch (error) {
        problems.push(`grantDate: ${String(error)}`);
    }
    if (facts.lapse !== undefined && facts.lapse !== null) {
        try {
            parseLocalDate(facts.lapse.date);
        }
        catch (error) {
            problems.push(`lapse.date: ${String(error)}`);
        }
    }
    return problems.length === 0 ? null : problems.join('; ');
}
/**
 * 35 U.S.C. 41(b) and 37 CFR 1.362: the three maintenance fees of a US utility patent, counted from the date
 * of grant. The fee may be paid from 3, 7 and 11 years after grant (1.362(d); MPEP 2506: not in advance); it is
 * due 3.5, 7.5 and 11.5 years after grant (MPEP 2504); with the surcharge of 37 CFR 1.20(h) it may be paid
 * through the 4th, 8th and 12th anniversary of the grant (1.362(e)); else the patent expires at the end of
 * that anniversary (1.362(g)). `year` is 4, 8 or 12: the year after grant from which the fee keeps the patent
 * in force. Design and plant patents and patents filed before 1980-12-12 need no fee; the caller gives only a
 * utility patent that needs them.
 */
export const usMaintenanceV1 = defineRenewalRule({
    id: 'us.maintenance',
    version: 1,
    office: 'USPTO',
    payTo: 'USPTO',
    right: 'US',
    effectiveFrom: parseLocalDate('2018-01-16'),
    effectiveTo: null,
    effectiveBy: 'due',
    reviewedBy: null,
    legalSource: [
        { cite: '35 U.S.C. 41', url: 'https://www.law.cornell.edu/uscode/text/35/41' },
        { cite: '35 U.S.C. 21', url: 'https://www.law.cornell.edu/uscode/text/35/21' },
        { cite: '37 CFR 1.362', url: CFR },
        { cite: '37 CFR 1.20', url: 'https://www.ecfr.gov/current/title-37/section-1.20' },
        { cite: 'MPEP 2504', url: 'https://www.uspto.gov/web/offices/pac/mpep/s2504.html' },
        { cite: 'MPEP 2506', url: 'https://www.uspto.gov/web/offices/pac/mpep/s2506.html' },
        { cite: 'MPEP 2575', url: 'https://www.uspto.gov/web/offices/pac/mpep/s2575.html' },
    ],
    check: problem,
    years: () => [4, 8, 12],
    year({ grantDate }, year) {
        const after = year - 1;
        const notes = [];
        let open = addMonths(grantDate, 12 * after);
        if (open.slice(5) !== grantDate.slice(5)) {
            const later = addDays(open, 1);
            notes.push({
                kind: 'open-question',
                cite: '37 CFR 1.362(d); MPEP 2506',
                text: `The window opens ${after} years after the grant of ${grantDate}, a day that ${open.slice(0, 4)} does not have. No official text says which day applies. The library takes the later day, ${later}.`,
            });
            open = later;
        }
        const due = addMonths(grantDate, 12 * after + 6);
        if (due.slice(8) !== grantDate.slice(8)) {
            notes.push({
                kind: 'open-question',
                cite: 'MPEP 2504; MPEP 2506',
                text: `The due date is ${after} years and 6 months after the grant of ${grantDate}, a day that the month does not have. No official text says which day applies. The library takes the last day of the month, ${due}.`,
            });
        }
        const graceEnd = addMonths(grantDate, 12 * year);
        for (const note of [weekendNote(due, 'The due date', WEEKEND), weekendNote(graceEnd, 'The end of grace', WEEKEND)]) {
            if (note !== null)
                notes.push(note);
        }
        return {
            earliestPayment: open,
            due,
            lastDayWithoutSurcharge: due,
            graceEnd,
            surcharges: [{ from: addDays(due, 1), to: graceEnd, amount: { kind: 'fee-schedule' }, cite: '37 CFR 1.362(e); 37 CFR 1.20(h), by entity status' }],
            trace: [
                { op: 'earliest', from: grantDate, to: open, cite: `37 CFR 1.362(d): from ${after} years after grant; MPEP 2506: not in advance` },
                { op: 'due', from: grantDate, to: due, cite: `37 CFR 1.362(d); MPEP 2504: ${after} years and 6 months after grant, the last day without the surcharge` },
                {
                    op: 'grace',
                    from: due,
                    to: graceEnd,
                    cite: `35 U.S.C. 41(b)(2); 37 CFR 1.362(e): through the day of the ${year}th anniversary of the grant; else the patent expires at the end of that day (37 CFR 1.362(g))`,
                },
            ],
            notes,
        };
    },
});
