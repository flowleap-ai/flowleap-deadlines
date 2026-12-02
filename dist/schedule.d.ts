import type { Calendars, Matter, NationalState, RenewalRule, RenewalSchedule } from './types.ts';
/** The rule version of each state of version 1. */
export declare const nationalRules: Readonly<Record<NationalState, RenewalRule>>;
/**
 * The renewal schedule of a matter: every year with the office that takes its fee. For a European matter, the
 * EPO takes the fees of the application up to the patent year in which the mention of grant is published
 * (Article 86(2) EPC); then each validated state takes the later years (Article 141(1) EPC), or the EPO for a
 * Unitary Patent (Rule 13(1) UPR). A withdrawal or a lapse ends the years of its right after its day. The years
 * are in the order of their due dates.
 */
export declare function renewalSchedule(matter: Matter, calendars: Calendars): RenewalSchedule;
