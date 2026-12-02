import { calendars } from './calendars.js';
import { epo2025 } from './calendars/epo-2025.js';
import { epo2026 } from './calendars/epo-2026.js';
import { epo2027 } from './calendars/epo-2027.js';
import { epA94_3ExaminationCommunicationV1 } from './rules/ep-a94-3-examination-communication.v1.js';
import { epR71_3GrantCommunicationV1 } from './rules/ep-r71-3-grant-communication.v1.js';
import { epRenewalApplicationV1 } from './rules/ep-renewal-application.v1.js';
import { upRenewalV1 } from './rules/up-renewal.v1.js';
import { usMaintenanceV1 } from './rules/us-maintenance.v1.js';
import { nationalRules } from './schedule.js';
export { CalendarMissing, calendars, rollClosure } from './calendars.js';
export { addMonths, endOfMonth, parseLocalDate, startDay } from './date.js';
export { parseEventCode } from './rule.js';
export { epo2025, epo2026, epo2027 };
/** Every rule version of the library. Old versions stay, so a stored deadline can be recomputed. */
export const rules = [epR71_3GrantCommunicationV1, epA94_3ExaminationCommunicationV1];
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
/** The shipped calendars: EPO 2025, EPO 2026 and EPO 2027. */
export const epoCalendars = calendars([epo2025, epo2026, epo2027]);
/** The rule versions that `event` triggers. An empty list means that no rule knows the event. */
export function rulesFor(event) {
    return rules.filter((rule) => rule.trigger.includes(event));
}
