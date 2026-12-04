import { addDays, weekday, yearOf } from './date.ts';
import type { Calendar, Calendars, LocalDate, OfficeCode, TraceStep } from './types.ts';

export class CalendarMissing extends Error {
  readonly office: OfficeCode;
  readonly year: number;

  constructor(office: OfficeCode, year: number) {
    super(`no ${office} calendar of closing days for ${year} is loaded`);
    this.name = 'CalendarMissing';
    this.office = office;
    this.year = year;
  }
}

/** Throws when two calendars cover the same office and year, or a closed day is outside its year. */
export function calendars(list: readonly Calendar[]): Calendars {
  const byKey = new Map<string, Calendar>();
  for (const calendar of list) {
    const key = `${calendar.office}:${calendar.year}`;
    if (byKey.has(key)) throw new Error(`two calendars for ${key}`);
    const stray = calendar.closedDays.find((day) => yearOf(day.date) !== calendar.year);
    if (stray !== undefined) throw new Error(`calendar ${key} lists ${stray.date}, a day of another year`);
    byKey.set(key, calendar);
  }
  return {
    calendar(office, year) {
      const calendar = byKey.get(`${office}:${year}`);
      if (calendar === undefined) throw new CalendarMissing(office, year);
      return calendar;
    },
  };
}

/**
 * A calendar year that a roll needed and did not find, and the day at which the roll stopped: the first
 * day whose year has no calendar. The true day is that day or later.
 */
export type MissingCalendar = {
  readonly office: OfficeCode;
  readonly year: number;
  readonly to: LocalDate;
};

/** The calendars that a renewal rule reads, and the missing years that each roll over them met. */
const WATCHED = new WeakMap<Calendars, MissingCalendar[]>();

/**
 * Calendars whose rolls stop at a missing year instead of throwing, and the list where each such roll is
 * recorded. It is not a stand-in calendar: `calendar` still throws `CalendarMissing` for a missing year.
 */
export function watchMissing(calendars: Calendars): { readonly calendars: Calendars; readonly missing: readonly MissingCalendar[] } {
  const missing: MissingCalendar[] = [];
  const watched: Calendars = { calendar: (office, year) => calendars.calendar(office, year) };
  WATCHED.set(watched, missing);
  return { calendars: watched, missing };
}

/**
 * Rule 134(1) EPC: a period that expires on a day on which a filing office is closed extends to the
 * next day on which all filing offices are open. Saturdays and Sundays are closed days. Throws
 * `CalendarMissing` when a year on the way has no calendar.
 */
export function rollClosure(office: OfficeCode, date: LocalDate, calendars: Calendars): LocalDate {
  const { to, missing } = roll(office, date, calendars);
  if (missing !== null) throw missing;
  return to;
}

/**
 * The trace step of `rollClosure`; it cites each calendar that the roll read. Over watched calendars
 * (`watchMissing`), a roll that meets a year with no calendar stops at its first day and records it: a
 * closure only moves a day later, so the day it gives is the earliest day that may be the last in time.
 */
export function closureRollStep(office: OfficeCode, from: LocalDate, calendars: Calendars): TraceStep & { readonly op: 'closure-roll' } {
  const { to, missing } = roll(office, from, calendars);
  const sources = [];
  for (let year = yearOf(from); year < yearOf(to); year++) sources.push(calendars.calendar(office, year).source.cite);
  if (missing === null) sources.push(calendars.calendar(office, yearOf(to)).source.cite);
  else {
    const record = WATCHED.get(calendars);
    if (record === undefined) throw missing;
    record.push({ office, year: missing.year, to });
    sources.push(`no ${office} calendar of ${missing.year} is loaded: the day may be later`);
  }
  return { op: 'closure-roll', from, to, cite: ['Rule 134(1) EPC', ...sources].join('; ') };
}

/** The roll of Rule 134(1) EPC up to the first open day, or up to the first day whose year has no calendar. */
function roll(office: OfficeCode, date: LocalDate, calendars: Calendars): { readonly to: LocalDate; readonly missing: CalendarMissing | null } {
  let day = date;
  for (;;) {
    let closed: boolean;
    try {
      closed = isClosed(office, day, calendars);
    } catch (error) {
      if (!(error instanceof CalendarMissing)) throw error;
      return { to: day, missing: error };
    }
    if (!closed) return { to: day, missing: null };
    day = addDays(day, 1);
  }
}

function isClosed(office: OfficeCode, date: LocalDate, calendars: Calendars): boolean {
  const { closedDays } = calendars.calendar(office, yearOf(date));
  const day = weekday(date);
  return day === 0 || day === 6 || closedDays.some((closed) => closed.date === date);
}
