import { addDays, addMonths, parseLocalDate, weekday, yearOf } from './date.ts';
import type { Calendar, CalendarHorizon, Calendars, LocalDate, OfficeCode, TraceStep } from './types.ts';

/** Legal basis cited when rolling an expiring period past closed days of each office. */
export const CLOSURE_RULE_CITE: Record<OfficeCode, string> = {
  EPO: 'Rule 134(1) EPC',
  'DPMA-MUNICH': '§ 193 BGB; § 222 Abs. 2 ZPO',
  'WIPO-IB': 'Rule 80.5 PCT',
};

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

/** Sorted calendar years loaded for each office in a `Calendars` collection built by `calendars()`. */
const LOADED_YEARS = new WeakMap<Calendars, ReadonlyMap<OfficeCode, readonly number[]>>();

/** Throws when two calendars cover the same office and year, or a closed day is outside its year. */
export function calendars(list: readonly Calendar[]): Calendars {
  const byKey = new Map<string, Calendar>();
  const yearsByOffice = new Map<OfficeCode, number[]>();
  for (const calendar of list) {
    const key = `${calendar.office}:${calendar.year}`;
    if (byKey.has(key)) throw new Error(`two calendars for ${key}`);
    const stray = calendar.closedDays.find((day) => yearOf(day.date) !== calendar.year);
    if (stray !== undefined) throw new Error(`calendar ${key} lists ${stray.date}, a day of another year`);
    byKey.set(key, calendar);
    const years = yearsByOffice.get(calendar.office);
    if (years === undefined) yearsByOffice.set(calendar.office, [calendar.year]);
    else years.push(calendar.year);
  }
  for (const years of yearsByOffice.values()) years.sort((a, b) => a - b);
  const collection: Calendars = {
    calendar(office, year) {
      const calendar = byKey.get(`${office}:${year}`);
      if (calendar === undefined) throw new CalendarMissing(office, year);
      return calendar;
    },
  };
  LOADED_YEARS.set(collection, yearsByOffice);
  return collection;
}

/** The loaded year span for `office`, or `null` when no calendar for `office` is loaded. */
export function calendarHorizon(office: OfficeCode, calendars: Calendars): CalendarHorizon | null {
  const years = LOADED_YEARS.get(calendars)?.get(office);
  if (years === undefined) return null;
  const minYear = years[0]!;
  const maxYear = years[years.length - 1]!;
  return { office, minYear, maxYear, lastDate: parseLocalDate(`${maxYear}-12-31`) };
}

/** Whether `calendars` covers `office` contiguously from `asOf` through at least `minMonths` after `asOf`. */
export function hasCalendarHorizon(office: OfficeCode, asOf: LocalDate, minMonths: number, calendars: Calendars): boolean {
  const endYear = yearOf(addMonths(asOf, minMonths));
  for (let year = yearOf(asOf); year <= endYear; year++) {
    try {
      calendars.calendar(office, year);
    } catch {
      return false;
    }
  }
  return true;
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
 * Moves `date` forward (default) to the next open day of `office`, or backward to the previous open
 * day (for working-day reminders / Vorfristen). Saturdays, Sundays and listed office closing days
 * are closed. Throws `CalendarMissing` when a year on the way has no calendar.
 */
export function rollOnOfficeCalendar(
  office: OfficeCode,
  date: LocalDate,
  calendars: Calendars,
  direction: 'forward' | 'backward' = 'forward',
): LocalDate {
  const { to, missing } = roll(office, date, calendars, direction === 'backward' ? -1 : 1);
  if (missing !== null) throw missing;
  return to;
}

/**
 * Extends a period expiring on a day on which `office` is closed to the next open day. Saturdays
 * and Sundays are closed days. Throws `CalendarMissing` when a year on the way has no calendar.
 */
export function rollClosure(office: OfficeCode, date: LocalDate, calendars: Calendars): LocalDate {
  return rollOnOfficeCalendar(office, date, calendars, 'forward');
}

/**
 * The trace step of `rollClosure`; it cites the office's closure rule and each calendar that the
 * roll read. Over watched calendars (`watchMissing`), a roll that meets a year with no calendar
 * stops at its first day and records it: a closure only moves a day later, so the day it gives is
 * the earliest day that may be the last in time.
 */
export function closureRollStep(office: OfficeCode, from: LocalDate, calendars: Calendars): TraceStep & { readonly op: 'closure-roll' } {
  const { to, missing } = roll(office, from, calendars, 1);
  const sources = [];
  for (let year = yearOf(from); year < yearOf(to); year++) sources.push(calendars.calendar(office, year).source.cite);
  if (missing === null) sources.push(calendars.calendar(office, yearOf(to)).source.cite);
  else {
    const record = WATCHED.get(calendars);
    if (record === undefined) throw missing;
    record.push({ office, year: missing.year, to });
    sources.push(`no ${office} calendar of ${missing.year} is loaded: the day may be later`);
  }
  return { op: 'closure-roll', from, to, cite: [CLOSURE_RULE_CITE[office], ...sources].join('; ') };
}

/** Rolls `date` by `step` days (+1 forward or -1 backward) up to an open day or a missing calendar year. */
function roll(
  office: OfficeCode,
  date: LocalDate,
  calendars: Calendars,
  step: 1 | -1,
): { readonly to: LocalDate; readonly missing: CalendarMissing | null } {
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
    day = addDays(day, step);
  }
}

function isClosed(office: OfficeCode, date: LocalDate, calendars: Calendars): boolean {
  const { closedDays } = calendars.calendar(office, yearOf(date));
  const day = weekday(date);
  return day === 0 || day === 6 || closedDays.some((closed) => closed.date === date);
}
