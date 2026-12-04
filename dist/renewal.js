import { CalendarMissing, watchMissing } from './calendars.js';
import { addMonths, parseLocalDate, weekday } from './date.js';
/**
 * Makes a renewal rule whose `schedule` refuses facts that its check refuses. A year outside the rule's
 * effective range is refused alone; the other years of the schedule stay. A year that meets a calendar
 * that is not loaded keeps the days of the loaded calendars, with a note.
 */
export function defineRenewalRule(definition) {
    const { payTo, right, check, years, effectiveDay, year: compute, ...rule } = definition;
    const ref = { id: rule.id, version: rule.version };
    const name = `${rule.id} v${rule.version}`;
    const deciding = rule.effectiveBy === 'due' ? 'due date' : 'earliest day of payment';
    return {
        kind: 'renewal-schedule',
        ...rule,
        schedule(facts, calendars) {
            const problem = check(facts);
            if (problem !== null)
                return { ok: false, error: 'invalid-input', detail: problem };
            return {
                ok: true,
                years: years(facts).map((year) => {
                    const notEffective = (day) => ({
                        ok: false,
                        year,
                        right,
                        payTo,
                        rule: ref,
                        error: 'rule-not-effective',
                        detail: `${name} applies to a year whose ${deciding} is from ${rule.effectiveFrom} to ${rule.effectiveTo ?? 'no end date'}; year ${year} has ${day}`,
                    });
                    const outside = (day) => day < rule.effectiveFrom || (rule.effectiveTo !== null && day > rule.effectiveTo);
                    let dates;
                    try {
                        const watched = watchMissing(calendars);
                        dates = withMissingNote(compute(facts, year, watched.calendars), watched.missing);
                    }
                    catch (error) {
                        if (!(error instanceof CalendarMissing))
                            throw error;
                        const day = effectiveDay?.(facts, year);
                        if (day !== undefined && outside(day))
                            return notEffective(day);
                        return { ok: false, year, right, payTo, rule: ref, error: 'calendar-missing', detail: `year ${year}: ${error.message}` };
                    }
                    const day = dates[rule.effectiveBy];
                    if (outside(day))
                        return notEffective(day);
                    return { ok: true, year, right, payTo, rule: ref, ...dates };
                }),
            };
        },
    };
}
const MOVABLE = ['lastDayWithoutSurcharge', 'graceEnd'];
const capital = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
const DATE_NAMES = { lastDayWithoutSurcharge: 'the last day without the surcharge', graceEnd: 'the end of grace' };
/**
 * The note of a year that met a missing calendar. A day of the year that a roll left at a missing year
 * may be later; the other days need no calendar. A roll that only decided between two readings names no
 * day: the library took the earlier one.
 */
function withMissingNote(dates, missing) {
    const [first] = missing;
    if (first === undefined)
        return dates;
    const years = [...new Set(missing.map((roll) => roll.year))].sort((a, b) => a - b);
    const moved = MOVABLE.filter((name) => missing.some((roll) => roll.to === dates[name]));
    const later = moved.length === 0 ? 'A day that decides between two readings may be a closed day; the library takes the earlier reading.' : `${capital(moved.map((name) => `${DATE_NAMES[name]} (${dates[name]})`).join(' and '))} may be later, when an ${first.office} filing office is closed.`;
    const note = {
        kind: 'calendar-missing',
        cite: 'Rule 134(1) EPC',
        office: first.office,
        years,
        dates: moved,
        text: `No ${first.office} calendar of closed days for ${years.join(' and ')} is loaded. ${later} The days given are the earliest that the calendar can give, so a payment by them is in time.`,
    };
    return { ...dates, notes: [...dates.notes, note] };
}
const STATES = ['DE', 'FR', 'GB', 'NL', 'IT', 'ES', 'CH'];
/** The problems of European facts that a parse function refuses, or `null`. */
export function invalidEpFacts(facts) {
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
    const part = (field, value, dates, nullable = [], optional = []) => {
        if (value === undefined || value === null)
            return;
        if (typeof value !== 'object') {
            problems.push(`${field}: not an object or null: ${String(value)}`);
            return;
        }
        for (const key of dates) {
            const inner = value[key];
            if (!(nullable.includes(key) && inner === null) && !(optional.includes(key) && (inner === undefined || inner === null)))
                date(`${field}.${key}`, inner);
        }
    };
    date('filingDate', facts.filingDate);
    part('euroPct', facts.euroPct, ['priorityDate'], ['priorityDate']);
    part('divisional', facts.divisional, ['filedOn']);
    part('reEstablishment', facts.reEstablishment, ['lossOfRights', 'notifiedOn']);
    part('grant', facts.grant, ['mentionDate']);
    part('unitaryEffect', facts.unitaryEffect, ['notifiedOn', 'requestedOn'], [], ['requestedOn']);
    part('withdrawal', facts.withdrawal, ['date']);
    const list = (field, value, each) => {
        if (value === undefined || value === null)
            return;
        if (!Array.isArray(value)) {
            problems.push(`${field}: not a list or null: ${String(value)}`);
            return;
        }
        value.forEach((item, index) => each(item, `${field}[${index}]`));
    };
    list('validations', facts.validations, (state, at) => {
        if (!STATES.includes(state))
            problems.push(`${at}: not a state of version 1 (${STATES.join(', ')}): ${String(state)}`);
    });
    list('lapses', facts.lapses, (lapse, at) => {
        if (typeof lapse !== 'object' || lapse === null) {
            problems.push(`${at}: not an object: ${String(lapse)}`);
            return;
        }
        const { right, date: day } = lapse;
        if (right !== 'UP' && !STATES.includes(right))
            problems.push(`${at}.right: not UP or a state of version 1: ${String(right)}`);
        date(`${at}.date`, day);
    });
    return problems.length === 0 ? null : problems.join('; ');
}
/** The anniversary of the date of filing that ends patent year `year`, by Rule 131(3) EPC. */
export function anniversary(filingDate, year) {
    return addMonths(filingDate, 12 * year);
}
/**
 * The patent year in which the mention of grant is published (Article 86(2), Article 141(1) EPC). The first
 * patent year runs from the date of filing to its first anniversary; each later year starts on the day after
 * an anniversary and ends on the next anniversary (Guidelines A-X, 5.2.4). A mention on an anniversary is in
 * the year that ends on it. `null` when the mention is not within the 20 years.
 */
export function yearOfMention(filingDate, mentionDate) {
    for (let year = 1; year <= 20; year++)
        if (mentionDate <= anniversary(filingDate, year))
            return year;
    return null;
}
/**
 * A `closed-day` note when `day` is a Saturday or a Sunday. The law of the office (`rule`) extends a period
 * that ends on such a day; the library has no calendar of the office and keeps the day.
 */
export function weekendNote(day, what, rule) {
    const dayOfWeek = weekday(day);
    if (dayOfWeek !== 0 && dayOfWeek !== 6)
        return null;
    return {
        kind: 'closed-day',
        cite: rule,
        text: `${what} ${day} is a ${dayOfWeek === 6 ? 'Saturday' : 'Sunday'}. ${rule} extends a period that ends on such a day to the next working day. The library has no calendar of this office and keeps ${day}.`,
    };
}
