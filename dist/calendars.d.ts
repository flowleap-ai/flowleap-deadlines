import type { Calendar, CalendarHorizon, Calendars, LocalDate, OfficeCode, TraceStep } from './types.ts';
/** Legal basis cited when rolling an expiring period past closed days of each office. */
export declare const CLOSURE_RULE_CITE: Record<OfficeCode, string>;
export declare class CalendarMissing extends Error {
    readonly office: OfficeCode;
    readonly year: number;
    constructor(office: OfficeCode, year: number);
}
/** Throws when two calendars cover the same office and year, or a closed day is outside its year. */
export declare function calendars(list: readonly Calendar[]): Calendars;
/** The loaded year span for `office`, or `null` when no calendar for `office` is loaded. */
export declare function calendarHorizon(office: OfficeCode, calendars: Calendars): CalendarHorizon | null;
/** Whether `calendars` covers `office` contiguously from `asOf` through at least `minMonths` after `asOf`. */
export declare function hasCalendarHorizon(office: OfficeCode, asOf: LocalDate, minMonths: number, calendars: Calendars): boolean;
/**
 * A calendar year that a roll needed and did not find, and the day at which the roll stopped: the first
 * day whose year has no calendar. The true day is that day or later.
 */
export type MissingCalendar = {
    readonly office: OfficeCode;
    readonly year: number;
    readonly to: LocalDate;
};
/**
 * Calendars whose rolls stop at a missing year instead of throwing, and the list where each such roll is
 * recorded. It is not a stand-in calendar: `calendar` still throws `CalendarMissing` for a missing year.
 */
export declare function watchMissing(calendars: Calendars): {
    readonly calendars: Calendars;
    readonly missing: readonly MissingCalendar[];
};
/**
 * Moves `date` forward (default) to the next open day of `office`, or backward to the previous open
 * day (for working-day reminders / Vorfristen). Saturdays, Sundays and listed office closing days
 * are closed. Throws `CalendarMissing` when a year on the way has no calendar.
 */
export declare function rollOnOfficeCalendar(office: OfficeCode, date: LocalDate, calendars: Calendars, direction?: 'forward' | 'backward'): LocalDate;
/**
 * Extends a period expiring on a day on which `office` is closed to the next open day. Saturdays
 * and Sundays are closed days. Throws `CalendarMissing` when a year on the way has no calendar.
 */
export declare function rollClosure(office: OfficeCode, date: LocalDate, calendars: Calendars): LocalDate;
/**
 * The trace step of `rollClosure`; it cites the office's closure rule and each calendar that the
 * roll read. Over watched calendars (`watchMissing`), a roll that meets a year with no calendar
 * stops at its first day and records it: a closure only moves a day later, so the day it gives is
 * the earliest day that may be the last in time.
 */
export declare function closureRollStep(office: OfficeCode, from: LocalDate, calendars: Calendars): TraceStep & {
    readonly op: 'closure-roll';
};
