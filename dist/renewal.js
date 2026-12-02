import { CalendarMissing } from './calendars.js';
import { parseLocalDate } from './date.js';
/**
 * Makes a renewal rule whose `schedule` refuses facts that the parse functions refuse (a caller in
 * JavaScript can pass any value) and facts that the rule's own check refuses. A year outside the rule's
 * effective range, or a year that needs a calendar that is not loaded, is refused alone; the other years
 * of the schedule stay.
 */
export function defineRenewalRule(definition) {
    const { payTo, check, years, effectiveDay, year: compute, ...rule } = definition;
    const ref = { id: rule.id, version: rule.version };
    const name = `${rule.id} v${rule.version}`;
    return {
        kind: 'renewal-schedule',
        ...rule,
        schedule(facts, calendars) {
            const problem = invalidFacts(facts) ?? check(facts);
            if (problem !== null)
                return { ok: false, error: 'invalid-input', detail: problem };
            return {
                ok: true,
                years: years(facts).map((year) => {
                    const notEffective = (day) => ({
                        ok: false,
                        year,
                        payTo,
                        rule: ref,
                        error: 'rule-not-effective',
                        detail: `${name} applies to a year whose earliest day of payment is from ${rule.effectiveFrom} to ${rule.effectiveTo ?? 'no end date'}; year ${year} has ${day}`,
                    });
                    const outside = (day) => day < rule.effectiveFrom || (rule.effectiveTo !== null && day > rule.effectiveTo);
                    let dates;
                    try {
                        dates = compute(facts, year, calendars);
                    }
                    catch (error) {
                        if (!(error instanceof CalendarMissing))
                            throw error;
                        const day = effectiveDay(facts, year);
                        if (outside(day))
                            return notEffective(day);
                        return { ok: false, year, payTo, rule: ref, error: 'calendar-missing', detail: `year ${year}: ${error.message}` };
                    }
                    if (outside(dates.earliestPayment))
                        return notEffective(dates.earliestPayment);
                    return { ok: true, year, payTo, rule: ref, ...dates };
                }),
            };
        },
    };
}
/** The problems of the facts that a parse function refuses, or `null`. */
function invalidFacts(facts) {
    if (typeof facts !== 'object' || facts === null)
        return `facts: not an object: ${String(facts)}`;
    const problems = [];
    const date = (field, value) => {
        try {
            parseLocalDate(value);
        }
        catch (error) {
            problems.push(`${field}: ${String(error)}`);
        }
    };
    const part = (field, value, dates, nullable = []) => {
        if (value === undefined || value === null)
            return;
        if (typeof value !== 'object') {
            problems.push(`${field}: not an object or null: ${String(value)}`);
            return;
        }
        for (const key of dates) {
            const inner = value[key];
            if (!(nullable.includes(key) && inner === null))
                date(`${field}.${key}`, inner);
        }
    };
    date('filingDate', facts.filingDate);
    part('euroPct', facts.euroPct, ['priorityDate'], ['priorityDate']);
    part('divisional', facts.divisional, ['filedOn']);
    part('reEstablishment', facts.reEstablishment, ['lossOfRights', 'notifiedOn']);
    return problems.length === 0 ? null : problems.join('; ');
}
