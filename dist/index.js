import { calendars } from './calendars.js';
import { dpmaMunich2025 } from './calendars/dpma-munich-2025.js';
import { dpmaMunich2026 } from './calendars/dpma-munich-2026.js';
import { dpmaMunich2027 } from './calendars/dpma-munich-2027.js';
import { dpmaMunich2028 } from './calendars/dpma-munich-2028.js';
import { epo2025 } from './calendars/epo-2025.js';
import { epo2026 } from './calendars/epo-2026.js';
import { epo2027 } from './calendars/epo-2027.js';
import { wipoIb2025 } from './calendars/wipo-ib-2025.js';
import { wipoIb2026 } from './calendars/wipo-ib-2026.js';
import { wipoIb2027 } from './calendars/wipo-ib-2027.js';
import { dpmaProsecutionRules } from './rules/dpma-prosecution.v1.js';
import { dpmaProsecutionRulesV2 } from './rules/dpma-prosecution.v2.js';
import { epA94_3ExaminationCommunicationV1 } from './rules/ep-a94-3-examination-communication.v1.js';
import { epR71_3GrantCommunicationV1 } from './rules/ep-r71-3-grant-communication.v1.js';
import { epRenewalApplicationV1 } from './rules/ep-renewal-application.v1.js';
import { epoProsecutionRules } from './rules/epo-prosecution.v1.js';
import { epoProsecutionRulesV2 } from './rules/epo-prosecution.v2.js';
import { pctProsecutionRules } from './rules/pct-prosecution.v1.js';
import { pctProsecutionRulesV2 } from './rules/pct-prosecution.v2.js';
import { upRenewalV1 } from './rules/up-renewal.v1.js';
import { usMaintenanceV1 } from './rules/us-maintenance.v1.js';
import { nationalRules } from './schedule.js';
export { CalendarMissing, calendarHorizon, calendars, hasCalendarHorizon, rollClosure, rollOnOfficeCalendar, } from './calendars.js';
export { addMonths, endOfMonth, parseLocalDate, startDay } from './date.js';
export { parseEventCode } from './rule.js';
export { defineDpmaPeriodRule, defineEpoPeriodRule, definePctPeriodRule, extendProsecutionRule, } from './rules/factories.js';
export { dpmaMunich2025, dpmaMunich2026, dpmaMunich2027, dpmaMunich2028, epo2025, epo2026, epo2027, wipoIb2025, wipoIb2026, wipoIb2027, };
/** Every rule version of the library. Old versions stay, so a stored deadline can be recomputed. */
export const rules = [
    epR71_3GrantCommunicationV1,
    epA94_3ExaminationCommunicationV1,
    ...epoProsecutionRules,
    ...dpmaProsecutionRules,
    ...pctProsecutionRules,
    ...epoProsecutionRulesV2,
    ...dpmaProsecutionRulesV2,
    ...pctProsecutionRulesV2,
];
export { dpmaProsecutionRules, epoProsecutionRules, pctProsecutionRules };
export { dpmaProsecutionRulesV2, epoProsecutionRulesV2, pctProsecutionRulesV2 };
/**
 * Overdue statutory remedy rule IDs indexed by prosecution rule ID.
 * Includes the original v1 EPO rules whose immutable v1 computation output remains unchanged, as well
 * as all newer rules that also surface these remedies directly on `Computation.remedies`.
 */
export const REMEDIES_BY_RULE = Object.freeze({
    'ep.r71-3.grant-communication': Object.freeze(['ep.r135.further-processing']),
    'ep.a94-3.examination-communication': Object.freeze(['ep.r135.further-processing']),
    'ep.r70-1.exam-request': Object.freeze(['ep.r135.further-processing']),
    'ep.r70-2.confirm-proceed': Object.freeze(['ep.r135.further-processing']),
    'ep.r70a.eesr-reply': Object.freeze(['ep.r135.further-processing']),
    'ep.r161-162.euro-pct-reply': Object.freeze(['ep.r135.further-processing']),
    'ep.r159.euro-pct-entry': Object.freeze(['ep.r135.further-processing']),
    'ep.a87.priority-year': Object.freeze(['ep.a122.re-establishment']),
    'ep.a108.appeal-notice': Object.freeze(['ep.a122.re-establishment']),
    'ep.a108.appeal-grounds': Object.freeze(['ep.a122.re-establishment']),
    'ep.r135.further-processing': Object.freeze(['ep.a122.re-establishment']),
    'dpma.patg-41.priority-year': Object.freeze(['dpma.patg-123.re-establishment']),
    'dpma.patg-44.exam-request': Object.freeze(['dpma.patg-123.re-establishment']),
    'dpma.patg-45.office-action': Object.freeze(['dpma.patg-123a.further-processing']),
    'dpma.patg-73.appeal-bpatg': Object.freeze(['dpma.patg-123.re-establishment']),
    'dpma.intpatueg-31.de-national-phase': Object.freeze(['dpma.patg-123.re-establishment']),
});
/** Overdue statutory remedy rule IDs applicable when a period computed by `ruleId` is missed. */
export function remediesFor(ruleId) {
    return REMEDIES_BY_RULE[ruleId] ?? [];
}
/** Finds a prosecution rule by id, optionally pinned to a specific version (defaults to the latest version). */
export function ruleById(id, version) {
    const matches = rules.filter((rule) => rule.id === id && (version === undefined || rule.version === version));
    return matches.at(-1);
}
export { nationalRules, renewalSchedule } from './schedule.js';
/**
 * Every renewal rule version of the library: a rule that gives the renewal years of a matter. Old versions
 * stay. Use `renewalSchedule` for a matter: it joins the rules at grant.
 */
export const renewalRules = [
    epRenewalApplicationV1,
    upRenewalV1,
    ...Object.values(nationalRules),
    usMaintenanceV1,
];
/** The shipped EPO calendars: 2025, 2026 and 2027. Kept for backwards compatibility. */
export const epoCalendars = calendars([epo2025, epo2026, epo2027]);
/** Every shipped office calendar: EPO (2025–2027), DPMA-MUNICH (2025–2028), and WIPO-IB (2025–2027). */
export const allCalendars = calendars([
    epo2025,
    epo2026,
    epo2027,
    dpmaMunich2025,
    dpmaMunich2026,
    dpmaMunich2027,
    dpmaMunich2028,
    wipoIb2025,
    wipoIb2026,
    wipoIb2027,
]);
/**
 * The current rule versions that `event` triggers. An empty list means that no rule knows the event.
 * A version that a later version replaced (`replacedBy`) is not in the list; `ruleById` with its
 * version number still gives it.
 */
export function rulesFor(event) {
    return rules.filter((rule) => rule.replacedBy === null && rule.trigger.includes(event));
}
