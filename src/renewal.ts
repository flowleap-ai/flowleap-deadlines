import { CalendarMissing } from './calendars.ts';
import { parseLocalDate } from './date.ts';
import type { Calendars, LocalDate, Note, RenewalFacts, RenewalOffice, RenewalRule, RenewalStep, RenewalYear, Surcharge } from './types.ts';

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
export function defineRenewalRule(definition: RenewalRuleDefinition): RenewalRule {
  const { payTo, check, years, effectiveDay, year: compute, ...rule } = definition;
  const ref = { id: rule.id, version: rule.version };
  const name = `${rule.id} v${rule.version}`;
  return {
    kind: 'renewal-schedule',
    ...rule,
    schedule(facts, calendars) {
      const problem = invalidFacts(facts) ?? check(facts);
      if (problem !== null) return { ok: false, error: 'invalid-input', detail: problem };
      return {
        ok: true,
        years: years(facts).map((year): RenewalYear => {
          const notEffective = (day: LocalDate): RenewalYear => ({
            ok: false,
            year,
            payTo,
            rule: ref,
            error: 'rule-not-effective',
            detail: `${name} applies to a year whose earliest day of payment is from ${rule.effectiveFrom} to ${rule.effectiveTo ?? 'no end date'}; year ${year} has ${day}`,
          });
          const outside = (day: LocalDate) => day < rule.effectiveFrom || (rule.effectiveTo !== null && day > rule.effectiveTo);
          let dates: YearDates;
          try {
            dates = compute(facts, year, calendars);
          } catch (error) {
            if (!(error instanceof CalendarMissing)) throw error;
            const day = effectiveDay(facts, year);
            if (outside(day)) return notEffective(day);
            return { ok: false, year, payTo, rule: ref, error: 'calendar-missing', detail: `year ${year}: ${error.message}` };
          }
          if (outside(dates.earliestPayment)) return notEffective(dates.earliestPayment);
          return { ok: true, year, payTo, rule: ref, ...dates };
        }),
      };
    },
  };
}

/** The problems of the facts that a parse function refuses, or `null`. */
function invalidFacts(facts: RenewalFacts): string | null {
  if (typeof facts !== 'object' || facts === null) return `facts: not an object: ${String(facts)}`;
  const problems: string[] = [];
  const date = (field: string, value: unknown) => {
    try {
      parseLocalDate(value as string);
    } catch (error) {
      problems.push(`${field}: ${String(error)}`);
    }
  };
  const part = (field: string, value: unknown, dates: readonly string[], nullable: readonly string[] = []) => {
    if (value === undefined || value === null) return;
    if (typeof value !== 'object') {
      problems.push(`${field}: not an object or null: ${String(value)}`);
      return;
    }
    for (const key of dates) {
      const inner = (value as Record<string, unknown>)[key];
      if (!(nullable.includes(key) && inner === null)) date(`${field}.${key}`, inner);
    }
  };
  date('filingDate', facts.filingDate);
  part('euroPct', facts.euroPct, ['priorityDate'], ['priorityDate']);
  part('divisional', facts.divisional, ['filedOn']);
  part('reEstablishment', facts.reEstablishment, ['lossOfRights', 'notifiedOn']);
  return problems.length === 0 ? null : problems.join('; ');
}
