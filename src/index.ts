import { calendars } from './calendars.ts';
import { dpmaMunich2025 } from './calendars/dpma-munich-2025.ts';
import { dpmaMunich2026 } from './calendars/dpma-munich-2026.ts';
import { dpmaMunich2027 } from './calendars/dpma-munich-2027.ts';
import { dpmaMunich2028 } from './calendars/dpma-munich-2028.ts';
import { epo2025 } from './calendars/epo-2025.ts';
import { epo2026 } from './calendars/epo-2026.ts';
import { epo2027 } from './calendars/epo-2027.ts';
import { wipoIb2025 } from './calendars/wipo-ib-2025.ts';
import { wipoIb2026 } from './calendars/wipo-ib-2026.ts';
import { wipoIb2027 } from './calendars/wipo-ib-2027.ts';
import { dpmaProsecutionRules } from './rules/dpma-prosecution.v1.ts';
import { dpmaProsecutionRulesV2 } from './rules/dpma-prosecution.v2.ts';
import { epA94_3ExaminationCommunicationV1 } from './rules/ep-a94-3-examination-communication.v1.ts';
import { epR71_3GrantCommunicationV1 } from './rules/ep-r71-3-grant-communication.v1.ts';
import { epRenewalApplicationV1 } from './rules/ep-renewal-application.v1.ts';
import { epoProsecutionRules } from './rules/epo-prosecution.v1.ts';
import { epoProsecutionRulesV2 } from './rules/epo-prosecution.v2.ts';
import { pctProsecutionRules } from './rules/pct-prosecution.v1.ts';
import { pctProsecutionRulesV2 } from './rules/pct-prosecution.v2.ts';
import { upRenewalV1 } from './rules/up-renewal.v1.ts';
import { usMaintenanceV1 } from './rules/us-maintenance.v1.ts';
import { nationalRules } from './schedule.ts';
import type { Calendars, EventCode, RenewalRule, Rule, RuleId, UsPatentFacts } from './types.ts';

export type * from './types.ts';
export {
  CalendarMissing,
  calendarHorizon,
  calendars,
  hasCalendarHorizon,
  rollClosure,
  rollOnOfficeCalendar,
} from './calendars.ts';
export { addMonths, endOfMonth, parseLocalDate, startDay } from './date.ts';
export { parseEventCode } from './rule.ts';
export {
  defineDpmaPeriodRule,
  defineEpoPeriodRule,
  definePctPeriodRule,
  extendProsecutionRule,
} from './rules/factories.ts';
export type {
  DpmaPeriodRuleSpec,
  EpoPeriodRuleSpec,
  PctLaterOf,
  PctPeriodRuleSpec,
} from './rules/factories.ts';
export {
  dpmaMunich2025,
  dpmaMunich2026,
  dpmaMunich2027,
  dpmaMunich2028,
  epo2025,
  epo2026,
  epo2027,
  wipoIb2025,
  wipoIb2026,
  wipoIb2027,
};

/** Every rule version of the library. Old versions stay, so a stored deadline can be recomputed. */
export const rules: readonly Rule[] = [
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
export const REMEDIES_BY_RULE: Readonly<Record<string, readonly RuleId[]>> = Object.freeze({
  'ep.r71-3.grant-communication': Object.freeze(['ep.r135.further-processing' as RuleId]),
  'ep.a94-3.examination-communication': Object.freeze(['ep.r135.further-processing' as RuleId]),
  'ep.r70-1.exam-request': Object.freeze(['ep.r135.further-processing' as RuleId]),
  'ep.r70-2.confirm-proceed': Object.freeze(['ep.r135.further-processing' as RuleId]),
  'ep.r70a.eesr-reply': Object.freeze(['ep.r135.further-processing' as RuleId]),
  'ep.r161-162.euro-pct-reply': Object.freeze(['ep.r135.further-processing' as RuleId]),
  'ep.r159.euro-pct-entry': Object.freeze(['ep.r135.further-processing' as RuleId]),
  'ep.a87.priority-year': Object.freeze(['ep.a122.re-establishment' as RuleId]),
  'ep.a108.appeal-notice': Object.freeze(['ep.a122.re-establishment' as RuleId]),
  'ep.a108.appeal-grounds': Object.freeze(['ep.a122.re-establishment' as RuleId]),
  'ep.r135.further-processing': Object.freeze(['ep.a122.re-establishment' as RuleId]),
  'dpma.patg-41.priority-year': Object.freeze(['dpma.patg-123.re-establishment' as RuleId]),
  'dpma.patg-44.exam-request': Object.freeze(['dpma.patg-123.re-establishment' as RuleId]),
  'dpma.patg-45.office-action': Object.freeze(['dpma.patg-123a.further-processing' as RuleId]),
  'dpma.patg-73.appeal-bpatg': Object.freeze(['dpma.patg-123.re-establishment' as RuleId]),
  'dpma.intpatueg-31.de-national-phase': Object.freeze(['dpma.patg-123.re-establishment' as RuleId]),
});

/** Overdue statutory remedy rule IDs applicable when a period computed by `ruleId` is missed. */
export function remediesFor(ruleId: RuleId | string): readonly RuleId[] {
  return REMEDIES_BY_RULE[ruleId] ?? [];
}

/** Finds a prosecution rule by id, optionally pinned to a specific version (defaults to the latest version). */
export function ruleById(id: RuleId | string, version?: number): Rule | undefined {
  const matches = rules.filter((rule) => rule.id === id && (version === undefined || rule.version === version));
  return matches.at(-1);
}

export { nationalRules, renewalSchedule } from './schedule.ts';

/**
 * Every renewal rule version of the library: a rule that gives the renewal years of a matter. Old versions
 * stay. Use `renewalSchedule` for a matter: it joins the rules at grant.
 */
export const renewalRules: readonly (RenewalRule | RenewalRule<UsPatentFacts>)[] = [
  epRenewalApplicationV1,
  upRenewalV1,
  ...Object.values(nationalRules),
  usMaintenanceV1,
];

/** The shipped EPO calendars: 2025, 2026 and 2027. Kept for backwards compatibility. */
export const epoCalendars: Calendars = calendars([epo2025, epo2026, epo2027]);

/** Every shipped office calendar: EPO (2025–2027), DPMA-MUNICH (2025–2028), and WIPO-IB (2025–2027). */
export const allCalendars: Calendars = calendars([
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
export function rulesFor(event: EventCode): readonly Rule[] {
  return rules.filter((rule) => rule.replacedBy === null && rule.trigger.includes(event));
}
