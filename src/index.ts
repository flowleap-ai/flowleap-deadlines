import { calendars } from './calendars.ts';
import { epo2025 } from './calendars/epo-2025.ts';
import { epo2026 } from './calendars/epo-2026.ts';
import { epo2027 } from './calendars/epo-2027.ts';
import { epA94_3ExaminationCommunicationV1 } from './rules/ep-a94-3-examination-communication.v1.ts';
import { epR71_3GrantCommunicationV1 } from './rules/ep-r71-3-grant-communication.v1.ts';
import { epRenewalApplicationV1 } from './rules/ep-renewal-application.v1.ts';
import type { Calendars, EventCode, RenewalRule, Rule } from './types.ts';

export type * from './types.ts';
export { CalendarMissing, calendars, rollClosure } from './calendars.ts';
export { addMonths, endOfMonth, parseLocalDate, startDay } from './date.ts';
export { parseEventCode } from './rule.ts';
export { epo2025, epo2026, epo2027 };

/** Every rule version of the library. Old versions stay, so a stored deadline can be recomputed. */
export const rules: readonly Rule[] = [epR71_3GrantCommunicationV1, epA94_3ExaminationCommunicationV1];

/** Every renewal rule version of the library: a rule that gives the renewal years of a matter. Old versions stay. */
export const renewalRules: readonly RenewalRule[] = [epRenewalApplicationV1];

/** The shipped calendars: EPO 2025, EPO 2026 and EPO 2027. */
export const epoCalendars: Calendars = calendars([epo2025, epo2026, epo2027]);

/** The rule versions that `event` triggers. An empty list means that no rule knows the event. */
export function rulesFor(event: EventCode): readonly Rule[] {
  return rules.filter((rule) => rule.trigger.includes(event));
}
