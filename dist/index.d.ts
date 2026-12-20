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
import { epoProsecutionRules } from './rules/epo-prosecution.v1.ts';
import { epoProsecutionRulesV2 } from './rules/epo-prosecution.v2.ts';
import { pctProsecutionRules } from './rules/pct-prosecution.v1.ts';
import { pctProsecutionRulesV2 } from './rules/pct-prosecution.v2.ts';
import type { Calendars, EventCode, RenewalRule, Rule, RuleId, UsPatentFacts } from './types.ts';
export type * from './types.ts';
export { CalendarMissing, calendarHorizon, calendars, hasCalendarHorizon, rollClosure, rollOnOfficeCalendar, } from './calendars.ts';
export { addMonths, endOfMonth, parseLocalDate, startDay } from './date.ts';
export { parseEventCode } from './rule.ts';
export { defineDpmaPeriodRule, defineEpoPeriodRule, definePctPeriodRule, extendProsecutionRule, } from './rules/factories.ts';
export type { DpmaPeriodRuleSpec, EpoPeriodRuleSpec, PctLaterOf, PctPeriodRuleSpec, } from './rules/factories.ts';
export { dpmaMunich2025, dpmaMunich2026, dpmaMunich2027, dpmaMunich2028, epo2025, epo2026, epo2027, wipoIb2025, wipoIb2026, wipoIb2027, };
/** Every rule version of the library. Old versions stay, so a stored deadline can be recomputed. */
export declare const rules: readonly Rule[];
export { dpmaProsecutionRules, epoProsecutionRules, pctProsecutionRules };
export { dpmaProsecutionRulesV2, epoProsecutionRulesV2, pctProsecutionRulesV2 };
/**
 * Overdue statutory remedy rule IDs indexed by prosecution rule ID.
 * Includes the original v1 EPO rules whose immutable v1 computation output remains unchanged, as well
 * as all newer rules that also surface these remedies directly on `Computation.remedies`.
 */
export declare const REMEDIES_BY_RULE: Readonly<Record<string, readonly RuleId[]>>;
/** Overdue statutory remedy rule IDs applicable when a period computed by `ruleId` is missed. */
export declare function remediesFor(ruleId: RuleId | string): readonly RuleId[];
/** Finds a prosecution rule by id, optionally pinned to a specific version (defaults to the latest version). */
export declare function ruleById(id: RuleId | string, version?: number): Rule | undefined;
export { nationalRules, renewalSchedule } from './schedule.ts';
/**
 * Every renewal rule version of the library: a rule that gives the renewal years of a matter. Old versions
 * stay. Use `renewalSchedule` for a matter: it joins the rules at grant.
 */
export declare const renewalRules: readonly (RenewalRule | RenewalRule<UsPatentFacts>)[];
/** The shipped EPO calendars: 2025, 2026 and 2027. Kept for backwards compatibility. */
export declare const epoCalendars: Calendars;
/** Every shipped office calendar: EPO (2025–2027), DPMA-MUNICH (2025–2028), and WIPO-IB (2025–2027). */
export declare const allCalendars: Calendars;
/**
 * The current rule versions that `event` triggers. An empty list means that no rule knows the event.
 * A version that a later version replaced (`replacedBy`) is not in the list; `ruleById` with its
 * version number still gives it.
 */
export declare function rulesFor(event: EventCode): readonly Rule[];
