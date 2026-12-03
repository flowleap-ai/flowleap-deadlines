import type { Calendar, Calendars, LocalDate, OfficeCode, TraceStep } from './types.ts';
export declare class CalendarMissing extends Error {
    readonly office: OfficeCode;
    readonly year: number;
    constructor(office: OfficeCode, year: number);
}
/** Throws when two calendars cover the same office and year, or a closed day is outside its year. */
export declare function calendars(list: readonly Calendar[]): Calendars;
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
 * Rule 134(1) EPC: a period that expires on a day on which a filing office is closed extends to the
 * next day on which all filing offices are open. Saturdays and Sundays are closed days. Throws
 * `CalendarMissing` when a year on the way has no calendar.
 */
export declare function rollClosure(office: OfficeCode, date: LocalDate, calendars: Calendars): LocalDate;
/**
 * The trace step of `rollClosure`; it cites each calendar that the roll read. Over watched calendars
 * (`watchMissing`), a roll that meets a year with no calendar stops at its first day and records it: a
 * closure only moves a day later, so the day it gives is the earliest day that may be the last in time.
 */
export declare function closureRollStep(office: OfficeCode, from: LocalDate, calendars: Calendars): TraceStep & {
    readonly op: 'closure-roll';
};
