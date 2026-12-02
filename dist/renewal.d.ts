import type { Calendars, LocalDate, Note, RenewalFacts, RenewalOffice, RenewalRule, RenewalStep, Surcharge } from './types.ts';
/** The dates of one computed renewal year, before the rule adds its name and its office. */
export type YearDates = {
    readonly earliestPayment: LocalDate;
    readonly due: LocalDate;
    readonly lastDayWithoutSurcharge: LocalDate;
    readonly graceEnd: LocalDate;
    readonly surcharges: readonly Surcharge[];
    readonly trace: readonly RenewalStep[];
    readonly notes: readonly Note[];
};
/**
 * `years` lists the renewal years of the facts. `year` computes one year and may throw `CalendarMissing`.
 * The earliest day of payment of a computed year decides whether the rule version applies to it. When a
 * year cannot be computed, `effectiveDay` gives the day that decides: the earliest day of payment without
 * the events, which can only move it later.
 * `check` gives a problem of the facts that the rule refuses, or `null`.
 */
export type RenewalRuleDefinition = Omit<RenewalRule, 'kind' | 'schedule'> & {
    readonly payTo: RenewalOffice;
    check(facts: RenewalFacts): string | null;
    years(facts: RenewalFacts): readonly number[];
    effectiveDay(facts: RenewalFacts, year: number): LocalDate;
    year(facts: RenewalFacts, year: number, calendars: Calendars): YearDates;
};
/**
 * Makes a renewal rule whose `schedule` refuses facts that the parse functions refuse (a caller in
 * JavaScript can pass any value) and facts that the rule's own check refuses. A year outside the rule's
 * effective range, or a year that needs a calendar that is not loaded, is refused alone; the other years
 * of the schedule stay.
 */
export declare function defineRenewalRule(definition: RenewalRuleDefinition): RenewalRule;
