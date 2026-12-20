import { CLOSURE_RULE_CITE, closureRollStep, watchMissing } from '../calendars.js';
import { addDays, addMonths, daysBetween, endOfMonth, startDay } from '../date.js';
import { defineRule, runDue } from '../rule.js';
const EPO_DELIVERY_GRACE_DAYS = 7;
const EXTENDERS = new WeakMap();
/**
 * Recomputes a prosecution rule with `addMonths` added to its base statutory or stated period
 * BEFORE rolling over weekends and office closing days. This guarantees, for example, that
 * `Oct 31 + 4m` (rolled from Feb 28 to Mar 2) extended by `+2m` lands on `Apr 30`, never `May 2`.
 */
export function extendProsecutionRule(rule, originalInput, addMonthsCount, calendars) {
    if (typeof addMonthsCount !== 'number' || !Number.isInteger(addMonthsCount) || addMonthsCount < 1) {
        return {
            ok: false,
            error: 'invalid-input',
            detail: `addMonths: not a positive whole number of months: ${typeof addMonthsCount} ${String(addMonthsCount)}`,
        };
    }
    const base = rule.compute(originalInput, calendars);
    if (!base.ok)
        return base;
    const extender = EXTENDERS.get(rule);
    if (extender === undefined) {
        return {
            ok: false,
            error: 'invalid-input',
            detail: `${rule.id} v${rule.version} does not support month extensions`,
        };
    }
    return runDue(() => extender(originalInput, addMonthsCount, calendars));
}
/**
 * Defines an EPO prosecution period rule under Rules 126(2)/127(2), 131(2)/(4), and 134(1) EPC.
 */
export function defineEpoPeriodRule(spec) {
    const delivery = spec.delivery ?? true;
    const provisional = spec.provisionalOnMissingCalendar ?? false;
    const remedies = spec.remedies ?? [];
    const compute = (input, calendars, months, extension) => {
        const { documentDate, receivedAt } = input;
        const delivered = typeof delivery === 'boolean' ? delivery : delivery.includes(input.event);
        const expiry = addMonths(documentDate, months);
        const { roll, missingNote } = rollWithProvisional('EPO', expiry, calendars, provisional);
        const periodText = formatPeriodCite(spec.periodCite, spec.setPeriod, months, extension, 'Rule 131(4) EPC');
        const trace = [];
        if (delivered) {
            trace.push({ op: 'delivery', from: documentDate, to: documentDate, cite: 'Rule 126(2) EPC; Rule 127(2) EPC; OJ EPO 2023, A29' });
        }
        trace.push({ op: 'start', from: documentDate, to: startDay(documentDate), cite: 'Rule 131(2) EPC' }, monthStep(documentDate, expiry, periodText, ', last day of the month'), roll);
        let lateNote = null;
        if (delivered && receivedAt !== null) {
            const lateDays = daysBetween(documentDate, receivedAt);
            if (lateDays > EPO_DELIVERY_GRACE_DAYS) {
                const extra = lateDays - EPO_DELIVERY_GRACE_DAYS;
                lateNote = {
                    kind: 'late-receipt',
                    cite: 'Rule 126(2) EPC; Rule 127(2) EPC',
                    text: `The document reached the addressee on ${receivedAt}, ${lateDays} days after the date it bears. If the EPO establishes this, the period ends ${daysLabel(extra)} after ${expiry}, on ${addDays(expiry, extra)}, and Rule 134(1) EPC then applies to that day. The due date does not include this extension.`,
                };
            }
        }
        const notes = buildNotes(spec.staticNotes, lateNote, missingNote);
        return { due: roll.to, unrolledDue: expiry, trace, notes, remedies };
    };
    return buildExtendableRule(spec, 'EPO', spec.setPeriod === undefined ? spec.months : spec.setPeriod, compute);
}
/**
 * Defines a DPMA (Munich) prosecution period rule under §§ 187, 188, 193 BGB and § 222 ZPO.
 */
export function defineDpmaPeriodRule(spec) {
    const fromEndOfMonth = spec.endOfMonth ?? false;
    const provisional = spec.provisionalOnMissingCalendar ?? false;
    const remedies = spec.remedies ?? [];
    const fixedOrSet = spec.setPeriod !== undefined ? spec.setPeriod : spec.years !== undefined ? spec.years * 12 : spec.months;
    const { limit } = spec;
    const compute = (input, calendars, months, extension) => {
        const { documentDate, secondaryDate } = input;
        if (limit !== undefined && (secondaryDate === undefined || secondaryDate === null)) {
            return refuseInput(`${spec.id} v${spec.version} requires secondaryDate (${limit.from})`);
        }
        if (limit !== undefined && secondaryDate > documentDate) {
            return refuseInput(`${spec.id} v${spec.version}: secondaryDate (${limit.from}) ${secondaryDate} is after the document date ${documentDate}`);
        }
        let expiry;
        const trace = [];
        if (fromEndOfMonth) {
            const monthEndAnchor = endOfMonth(documentDate, 0);
            expiry = endOfMonth(documentDate, months);
            const cite = formatPeriodCite(spec.periodCite, spec.setPeriod, months, extension, '§ 188 Abs. 2 Alt. 2 BGB');
            trace.push({ op: 'month-end', from: documentDate, to: monthEndAnchor, cite: `${spec.periodCite}, end of the month` }, { op: 'start', from: monthEndAnchor, to: startDay(monthEndAnchor), cite: '§ 187 Abs. 2 Satz 1 BGB' }, { op: 'add-period', from: monthEndAnchor, to: expiry, cite });
        }
        else {
            expiry = addMonths(documentDate, months);
            const cite = formatPeriodCite(spec.periodCite, spec.setPeriod, months, extension, '§ 188 Abs. 2 BGB');
            trace.push({ op: 'start', from: documentDate, to: startDay(documentDate), cite: '§ 187 Abs. 1 BGB' }, monthStep(documentDate, expiry, cite, '; § 188 Abs. 3 BGB'));
        }
        const { roll, missingNote } = rollWithProvisional('DPMA-MUNICH', expiry, calendars, provisional);
        trace.push(roll);
        if (limit === undefined) {
            return { due: roll.to, unrolledDue: expiry, trace, notes: buildNotes(spec.staticNotes, missingNote), remedies };
        }
        const end = addMonths(secondaryDate, limit.years * 12);
        const limited = end < roll.to;
        trace.push(monthStep(secondaryDate, end, limit.cite, '; § 188 Abs. 3 BGB'), { op: 'earlier-of', from: limited ? roll.to : end, to: limited ? end : roll.to, cite: `${spec.periodCite}: the earlier day` });
        const limitNote = limited
            ? {
                kind: 'open-question',
                cite: limit.cite,
                text: `The limit of ${limit.years} years from ${limit.from} ends on ${end}, before the end of the period (${roll.to}). It is not settled if a closed day moves this limit (§ 193 BGB); the library does not move it. The day given is the earlier day.`,
            }
            : null;
        const notes = buildNotes(spec.staticNotes, limitNote, missingNote);
        return { due: limited ? end : roll.to, unrolledDue: limited ? end : expiry, trace, notes, remedies };
    };
    return buildExtendableRule(spec, 'DPMA-MUNICH', fixedOrSet, compute);
}
/**
 * Defines a PCT (WIPO International Bureau) prosecution period rule under PCT Rules 80.1–80.5.
 * Supports either a fixed single-anchor period (`months`) or a dual-anchor `"whichever is later"`
 * period (`laterOf`, comparing `documentDate + primaryMonths` against `secondaryDate + secondaryMonths`).
 */
export function definePctPeriodRule(spec) {
    const provisional = spec.provisionalOnMissingCalendar ?? false;
    const remedies = spec.remedies ?? [];
    if (spec.laterOf !== undefined) {
        const { laterOf } = spec;
        const name = `${spec.id} v${spec.version}`;
        return defineRule({
            ...ruleMetadata(spec, 'WIPO-IB'),
            due({ documentDate, secondaryDate }, calendars) {
                if (secondaryDate === undefined || secondaryDate === null) {
                    return {
                        ok: false,
                        error: 'invalid-input',
                        detail: `${name} requires secondaryDate (${laterOf.secondaryCite})`,
                    };
                }
                const primaryExpiry = addMonths(documentDate, laterOf.primaryMonths);
                const secondaryExpiry = addMonths(secondaryDate, laterOf.secondaryMonths);
                const primaryWins = primaryExpiry >= secondaryExpiry;
                const expiry = primaryWins ? primaryExpiry : secondaryExpiry;
                const earlier = primaryWins ? secondaryExpiry : primaryExpiry;
                const closure = pctClosure(spec.closure, expiry, calendars, provisional);
                const trace = [
                    { op: 'start', from: documentDate, to: startDay(documentDate), cite: spec.startCite ?? 'Rule 80.1 PCT; Rule 80.2 PCT' },
                    monthStep(documentDate, primaryExpiry, `${laterOf.primaryCite}; Rule 80.2 PCT`, ', last day of the month'),
                    monthStep(secondaryDate, secondaryExpiry, `${laterOf.secondaryCite}; Rule 80.2 PCT`, ', last day of the month'),
                    { op: 'later-of', from: earlier, to: expiry, cite: `${spec.periodCite}: whichever expires later` },
                    ...closure.steps,
                ];
                const notes = buildNotes(spec.staticNotes, closure.missingNote);
                return { due: closure.due, unrolledDue: expiry, trace, notes, remedies };
            },
        });
    }
    const compute = (input, calendars, months, extension) => {
        const { documentDate } = input;
        const expiry = addMonths(documentDate, months);
        const closure = pctClosure(spec.closure, expiry, calendars, provisional);
        const cite = formatPeriodCite(spec.periodCite, undefined, months, extension, 'Rule 80.2 PCT');
        const trace = [
            { op: 'start', from: documentDate, to: startDay(documentDate), cite: spec.startCite ?? 'Rule 80.1 PCT' },
            monthStep(documentDate, expiry, cite, ', last day of the month'),
            ...closure.steps,
        ];
        const notes = buildNotes(spec.staticNotes, closure.missingNote);
        return { due: closure.due, unrolledDue: expiry, trace, notes, remedies };
    };
    return buildExtendableRule(spec, 'WIPO-IB', spec.months, compute);
}
/** The closure step of a PCT period: none for `'none'`, else the roll on the calendar of the International Bureau. */
function pctClosure(closure, expiry, calendars, provisional) {
    if (closure === 'none')
        return { steps: [], due: expiry, missingNote: null };
    const { roll, missingNote } = rollWithProvisional('WIPO-IB', expiry, calendars, provisional);
    return { steps: [roll], due: roll.to, missingNote };
}
function refuseInput(detail) {
    return { ok: false, error: 'invalid-input', detail };
}
function buildExtendableRule(spec, office, period, compute) {
    const meta = ruleMetadata(spec, office);
    if (typeof period === 'number') {
        const rule = defineRule({ ...meta, due: (input, calendars) => compute(input, calendars, period, null) });
        if (spec.extendable === true) {
            EXTENDERS.set(rule, (input, addMonthsCount, calendars) => compute(input, calendars, period + addMonthsCount, { baseMonths: period, addMonths: addMonthsCount }));
        }
        return rule;
    }
    const rule = defineRule({
        ...meta,
        setPeriod: period,
        due: (input, calendars, periodMonths) => compute(input, calendars, periodMonths, null),
    });
    EXTENDERS.set(rule, (input, addMonthsCount, calendars) => {
        const baseMonths = input.periodMonths;
        return compute(input, calendars, baseMonths + addMonthsCount, { baseMonths, addMonths: addMonthsCount });
    });
    return rule;
}
function ruleMetadata(spec, office) {
    return {
        id: spec.id,
        version: spec.version,
        office,
        trigger: spec.trigger,
        effectiveFrom: spec.effectiveFrom,
        effectiveTo: spec.effectiveTo,
        reviewedBy: spec.reviewedBy,
        legalSource: spec.legalSource,
        ...(spec.replacedBy === undefined ? {} : { replacedBy: spec.replacedBy }),
    };
}
function formatPeriodCite(periodCite, setPeriod, totalMonths, extension, calcRuleCite) {
    if (setPeriod !== undefined) {
        const detail = extension === null
            ? `${totalMonths} months set in the communication`
            : `${extension.baseMonths} months + ${extension.addMonths} months extension (${totalMonths} months)`;
        const head = setPeriod.cite === periodCite ? periodCite : `${periodCite}; ${setPeriod.cite}`;
        return `${head}, ${detail}; ${calcRuleCite}`;
    }
    if (extension !== null) {
        return `${periodCite}; extended by ${extension.addMonths} months to ${totalMonths} months; ${calcRuleCite}`;
    }
    return `${periodCite}; ${calcRuleCite}`;
}
function monthStep(from, to, cite, clampSuffix) {
    return to.slice(8) !== from.slice(8)
        ? { op: 'month-end', from, to, cite: `${cite}${clampSuffix}` }
        : { op: 'add-period', from, to, cite };
}
function rollWithProvisional(office, expiry, calendars, provisional) {
    if (!provisional) {
        return { roll: closureRollStep(office, expiry, calendars), missingNote: null };
    }
    const watched = watchMissing(calendars);
    const roll = closureRollStep(office, expiry, watched.calendars);
    const [miss] = watched.missing;
    if (miss === undefined)
        return { roll, missingNote: null };
    return {
        roll,
        missingNote: {
            kind: 'calendar-missing',
            cite: CLOSURE_RULE_CITE[office],
            office,
            years: [miss.year],
            dates: ['due'],
            text: `No ${office} calendar of closed days for ${miss.year} is loaded. The due date (${roll.to}) may be later, when ${office} is closed. The date given is the earliest that the calendar can give, so action by it is in time.`,
        },
    };
}
function buildNotes(staticNotes, ...dynamic) {
    const notes = [];
    for (const note of dynamic) {
        if (note !== null)
            notes.push(note);
    }
    if (staticNotes !== undefined)
        notes.push(...staticNotes);
    return notes;
}
function daysLabel(count) {
    return count === 1 ? '1 day' : `${count} days`;
}
