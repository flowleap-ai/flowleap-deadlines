import { addMonths, endOfMonth } from './date.ts';
import { anniversary, invalidEpFacts, yearOfMention } from './renewal.ts';
import { epRenewalApplicationV1 } from './rules/ep-renewal-application.v1.ts';
import { epRenewalChV1 } from './rules/ep-renewal-ch.v1.ts';
import { epRenewalDeV1 } from './rules/ep-renewal-de.v1.ts';
import { epRenewalEsV1 } from './rules/ep-renewal-es.v1.ts';
import { epRenewalFrV1 } from './rules/ep-renewal-fr.v1.ts';
import { epRenewalGbV1 } from './rules/ep-renewal-gb.v1.ts';
import { epRenewalItV1 } from './rules/ep-renewal-it.v1.ts';
import { epRenewalNlV1 } from './rules/ep-renewal-nl.v1.ts';
import { upRenewalV1 } from './rules/up-renewal.v1.ts';
import { usMaintenanceV1 } from './rules/us-maintenance.v1.ts';
import type { Calendars, LocalDate, Matter, NationalState, RenewalFacts, RenewalRule, RenewalSchedule, RenewalYear } from './types.ts';

/** The rule version of each state of version 1. */
export const nationalRules: Readonly<Record<NationalState, RenewalRule>> = {
  DE: epRenewalDeV1,
  FR: epRenewalFrV1,
  GB: epRenewalGbV1,
  NL: epRenewalNlV1,
  IT: epRenewalItV1,
  ES: epRenewalEsV1,
  CH: epRenewalChV1,
};

/** The states in which a registered unitary effect replaces the national effect (Article 4(2) Regulation (EU) No 1257/2012). */
const UNITARY_STATES: readonly NationalState[] = ['DE', 'FR', 'IT', 'NL'];

/**
 * The renewal schedule of a matter: every year with the office that takes its fee. For a European matter, the
 * EPO takes the fees of the application up to the patent year in which the mention of grant is published
 * (Article 86(2) EPC); then each validated state takes the later years (Article 141(1) EPC), or the EPO for a
 * Unitary Patent (Rule 13(1) UPR). A withdrawal or a lapse ends the years of its right after its day. The years
 * are in the order of their due dates.
 */
export function renewalSchedule(matter: Matter, calendars: Calendars): RenewalSchedule {
  if (typeof matter !== 'object' || matter === null) return refuse(`matter: not an object: ${String(matter)}`);
  if (matter.office === 'US') {
    const schedule = usMaintenanceV1.schedule(matter, calendars);
    if (!schedule.ok) return schedule;
    const lapse = matter.lapse?.date;
    return { ok: true, years: schedule.years.filter((year) => lapse === undefined || dueOf(year, null, matter.grantDate) <= lapse) };
  }
  if (matter.office !== 'EP') return refuse(`office: not EP or US: ${String((matter as { office: unknown }).office)}`);
  const problem = invalidEpFacts(matter) ?? combination(matter);
  if (problem !== null) return refuse(problem);
  const application = epRenewalApplicationV1.schedule(matter, calendars);
  if (!application.ok) return application;
  const { filingDate, grant, unitaryEffect, validations, withdrawal, lapses } = matter;
  const last = grant ? (yearOfMention(filingDate, grant.mentionDate) as number) : 20;
  const years: RenewalYear[] = application.years.filter(
    (year) => year.year <= last && (!withdrawal || dueOf(year, filingDate, null) <= withdrawal.date),
  );
  const parts: RenewalRule[] = [...(unitaryEffect ? [upRenewalV1] : []), ...(validations ?? []).map((state) => nationalRules[state])];
  for (const rule of parts) years.push(...(rule.schedule(matter, calendars) as { years: readonly RenewalYear[] }).years);
  const kept = years.filter((year) => !(lapses ?? []).some((lapse) => lapse.right === year.right && dueOf(year, filingDate, null) > lapse.date));
  const sorted = kept.map((year) => ({ year, due: dueOf(year, filingDate, null) })).sort((a, b) => a.due.localeCompare(b.due));
  return { ok: true, years: sorted.map(({ year }) => year) };
}

/** The due date of a year, or for a refused year the plain due date that the year counts from. */
function dueOf(year: RenewalYear, filingDate: LocalDate | null, grantDate: LocalDate | null): LocalDate {
  if (year.ok) return year.due;
  if (filingDate !== null) return endOfMonth(anniversary(filingDate, year.year - 1), 0);
  return addMonths(grantDate as LocalDate, 12 * (year.year - 1) + 6);
}

/** The problems of the combination of the European facts, or `null`. */
function combination(facts: RenewalFacts): string | null {
  const { filingDate, divisional, grant, unitaryEffect, validations, withdrawal, lapses } = facts;
  if (grant) {
    const year = yearOfMention(filingDate, grant.mentionDate);
    if (year === null || grant.mentionDate <= filingDate || (divisional && grant.mentionDate <= divisional.filedOn)) {
      return `grant.mentionDate ${grant.mentionDate} must be after the filing of the application and within the 20 years`;
    }
    if (filingDate.slice(5) === '02-29' && grant.mentionDate.slice(5) === '03-01' && anniversary(filingDate, year - 1).slice(5) === '02-28') {
      return `grant.mentionDate ${grant.mentionDate}: the filing date is 29 February, and the texts do not say whether the patent year ends on 28 February or on 1 March of a year without 29 February (Guidelines A-X, 5.2.4). A person must decide which office takes the next fee.`;
    }
    if (withdrawal) return 'withdrawal: a granted European patent is not withdrawn; give a lapse in each state';
  }
  if (!grant && (unitaryEffect || (validations && validations.length > 0))) return 'unitaryEffect and validations need the mention of grant';
  if (unitaryEffect && grant && unitaryEffect.notifiedOn < grant.mentionDate) {
    return `unitaryEffect.notifiedOn ${unitaryEffect.notifiedOn} must not be before the mention of grant ${grant.mentionDate}`;
  }
  const states = validations ?? [];
  if (new Set(states).size !== states.length) return `validations: a state is listed twice: ${states.join(', ')}`;
  const replaced = states.filter((state) => UNITARY_STATES.includes(state));
  if (unitaryEffect && replaced.length > 0) {
    return `validations ${replaced.join(', ')}: a registered unitary effect replaces the European patent in these states (Article 4(2) Regulation (EU) No 1257/2012)`;
  }
  for (const lapse of lapses ?? []) {
    if (lapse.right === 'UP' ? !unitaryEffect : !states.includes(lapse.right)) return `lapses: ${lapse.right} is not a right of this patent`;
  }
  return null;
}

function refuse(detail: string): RenewalSchedule {
  return { ok: false, error: 'invalid-input', detail };
}
