import type { Calendars, LocalDate, Note, RenewalFacts, RenewalOffice, RenewalRight, RenewalRule, RenewalStep, Surcharge } from './types.ts';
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
 * `check` gives a problem of the facts that the rule refuses, or `null`; it must also refuse a value that
 * a parse function refuses, because a JavaScript caller can pass any value. `years` lists the renewal years
 * of the facts. `year` computes one year. A roll of Rule 134(1) EPC (`closureRollStep`) over a missing
 * calendar stops at the first day of that year and adds a `calendar-missing` note to the year; a rule that
 * reads a calendar in another way may throw `CalendarMissing`, which refuses the year alone. The deciding day
 * of a computed year (`effectiveBy`) decides whether the rule version applies to it. When a year cannot be
 * computed, `effectiveDay` gives the day that decides: a day that the events can only move later.
 */
export type RenewalRuleDefinition<Facts> = Omit<RenewalRule<Facts>, 'kind' | 'schedule'> & {
    readonly payTo: RenewalOffice;
    readonly right: RenewalRight | 'US';
    check(facts: Facts): string | null;
    years(facts: Facts): readonly number[];
    effectiveDay?(facts: Facts, year: number): LocalDate;
    year(facts: Facts, year: number, calendars: Calendars): YearDates;
};
/**
 * Makes a renewal rule whose `schedule` refuses facts that its check refuses. A year outside the rule's
 * effective range is refused alone; the other years of the schedule stay. A year that meets a calendar
 * that is not loaded keeps the days of the loaded calendars, with a note.
 */
export declare function defineRenewalRule<Facts>(definition: RenewalRuleDefinition<Facts>): RenewalRule<Facts>;
/** The problems of European facts that a parse function refuses, or `null`. */
export declare function invalidEpFacts(facts: RenewalFacts): string | null;
/** The anniversary of the date of filing that ends patent year `year`, by Rule 131(3) EPC. */
export declare function anniversary(filingDate: LocalDate, year: number): LocalDate;
/**
 * The patent year in which the mention of grant is published (Article 86(2), Article 141(1) EPC). The first
 * patent year runs from the date of filing to its first anniversary; each later year starts on the day after
 * an anniversary and ends on the next anniversary (Guidelines A-X, 5.2.4). A mention on an anniversary is in
 * the year that ends on it. `null` when the mention is not within the 20 years.
 */
export declare function yearOfMention(filingDate: LocalDate, mentionDate: LocalDate): number | null;
/**
 * A `closed-day` note when `day` is a Saturday or a Sunday. The law of the office (`rule`) extends a period
 * that ends on such a day; the library has no calendar of the office and keeps the day.
 */
export declare function weekendNote(day: LocalDate, what: string, rule: string): Note | null;
