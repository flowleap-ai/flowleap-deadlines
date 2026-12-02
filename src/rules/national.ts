import { addDays, addMonths, endOfMonth } from '../date.ts';
import { anniversary, defineRenewalRule, invalidEpFacts, weekendNote, yearOfMention } from '../renewal.ts';
import type { LocalDate, NationalState, Note, RenewalFacts, RenewalRule, RenewalStep, RuleId, Source, Surcharge } from '../types.ts';

const LAST_YEAR = 20;

/** A date and the legal source that gives it. */
export type Cited = { readonly date: LocalDate; readonly cite: string };

/** The end of grace, the day from which it counts, its source and its notes. */
export type Grace = Cited & { readonly from: LocalDate; readonly notes: readonly Note[] };

/**
 * The first national fee of a state with its own rule for the first renewal after grant (Patents Rules
 * 2007, rule 37(4) for GB): its year, due date, earliest day and the steps that give them.
 */
export type FirstFee = {
  readonly year: number;
  readonly due: LocalDate;
  readonly earliest: LocalDate;
  readonly trace: readonly RenewalStep[];
  readonly notes: readonly Note[];
};

/** The law of renewals of one state for a European patent after grant, as data and small functions. */
export type NationalLaw = {
  readonly id: string;
  readonly version: number;
  readonly state: NationalState;
  readonly effectiveFrom: LocalDate;
  readonly legalSource: readonly Source[];
  /** The legal source of the national fees of a European patent after grant. */
  readonly basis: string;
  /** Whether the state takes a fee for `year`, whose due date is `due`. */
  owed(year: number, due: LocalDate): boolean;
  /** The source of the due date: the last day of the month of the anniversary. */
  readonly dueCite: string;
  /** The earliest day of valid payment. */
  earliest(due: LocalDate, mention: LocalDate): Cited;
  /** The last day without a surcharge after the due date, or `null` when every later payment has one. */
  free(due: LocalDate): Cited | null;
  /** The end of the period of Article 141(2) EPC for a fee that falls due within two months of the mention. */
  art141(mention: LocalDate): Cited;
  /**
   * The end of grace, and the day from which it counts; `art141End` is the end of the Article 141(2) period
   * when it applies to the fee.
   */
  grace(due: LocalDate, art141End: LocalDate | null): Grace;
  /** The surcharges from the day after `last` to `graceEnd`. */
  surcharges(due: LocalDate, last: LocalDate, graceEnd: LocalDate): readonly Surcharge[];
  /** The national rule that extends a period that ends on a closed day. */
  readonly closedDay: string;
  /** A special first fee, or `null` when the first fee follows the general rules. */
  firstFee?(filingDate: LocalDate, mention: LocalDate, yearOfMention: number): FirstFee | null;
};

/**
 * Makes the renewal rule of a state for a European patent validated there. The state takes the fees for the
 * years after the patent year in which the mention of grant is published (Article 141(1) EPC), from the first
 * year its law charges, to year 20. The library has no calendar of a national office: it keeps each date of
 * the law and gives a `closed-day` note when the date is a Saturday or a Sunday.
 */
export function defineNationalRule(law: NationalLaw): RenewalRule {
  const mentionOf = (facts: RenewalFacts) => (facts.grant as { mentionDate: LocalDate }).mentionDate;
  const first = (facts: RenewalFacts) => {
    const mention = mentionOf(facts);
    const year = yearOfMention(facts.filingDate, mention) as number;
    return law.firstFee?.(facts.filingDate, mention, year) ?? null;
  };
  const plainDue = (facts: RenewalFacts, year: number) => endOfMonth(anniversary(facts.filingDate, year - 1), 0);
  return defineRenewalRule<RenewalFacts>({
    id: law.id as RuleId,
    version: law.version,
    office: law.state,
    payTo: law.state,
    right: law.state,
    effectiveFrom: law.effectiveFrom,
    effectiveTo: null,
    effectiveBy: 'due',
    reviewedBy: null,
    legalSource: law.legalSource,
    check(facts) {
      const invalid = invalidEpFacts(facts);
      if (invalid !== null) return invalid;
      if (!facts.grant) return `${law.id}: the fees of ${law.state} start after the mention of grant; the facts have no grant`;
      if (yearOfMention(facts.filingDate, facts.grant.mentionDate) === null || facts.grant.mentionDate <= facts.filingDate) {
        return `grant.mentionDate ${facts.grant.mentionDate} must be after the filing date ${facts.filingDate} and within the 20 years`;
      }
      return null;
    },
    years(facts) {
      const special = first(facts);
      const from = special === null ? (yearOfMention(facts.filingDate, mentionOf(facts)) as number) + 1 : special.year;
      const years: number[] = [];
      for (let year = from; year <= LAST_YEAR; year++) if (special?.year === year || law.owed(year, plainDue(facts, year))) years.push(year);
      return years;
    },
    year(facts, year) {
      const mention = mentionOf(facts);
      const special = first(facts);
      const trace: RenewalStep[] = [];
      const notes: Note[] = [];
      let due: LocalDate;
      let earliest: LocalDate;
      if (special?.year === year) {
        ({ due, earliest } = special);
        trace.push(...special.trace);
        notes.push(...special.notes);
      } else {
        const start = anniversary(facts.filingDate, year - 1);
        due = endOfMonth(start, 0);
        trace.push(
          { op: 'grant', from: mention, to: start, cite: `Article 141(1) EPC; ${law.basis}: year ${year} follows the patent year of the mention of grant` },
          { op: 'due', from: start, to: due, cite: law.dueCite },
        );
        const prepay = law.earliest(due, mention);
        earliest = prepay.date;
        trace.push({ op: 'earliest', from: due, to: earliest, cite: prepay.cite });
      }
      if (earliest < mention) {
        trace.push({ op: 'earliest', from: earliest, to: mention, cite: `Article 141(1) EPC: the fees of ${law.state} start with the mention of grant; the library takes no earlier day` });
        earliest = mention;
      }
      let last = due;
      const free = law.free(due);
      if (free !== null) {
        trace.push({ op: 'free-period', from: due, to: free.date, cite: free.cite });
        last = free.date;
      }
      let art141End: LocalDate | null = null;
      if (due <= addMonths(mention, 2)) {
        const window = law.art141(mention);
        art141End = window.date;
        trace.push({ op: 'art-141-2', from: mention, to: window.date, cite: window.cite });
        if (window.date > last) last = window.date;
      }
      const grace = law.grace(due, art141End);
      trace.push({ op: 'grace', from: grace.from, to: grace.date, cite: grace.cite });
      notes.push(...grace.notes);
      for (const note of [
        weekendNote(last, 'The last day without a surcharge', law.closedDay),
        weekendNote(grace.date, 'The end of grace', law.closedDay),
      ]) {
        if (note !== null) notes.push(note);
      }
      return {
        earliestPayment: earliest,
        due,
        lastDayWithoutSurcharge: last,
        graceEnd: grace.date,
        surcharges: law.surcharges(due, last, grace.date),
        trace,
        notes,
      };
    },
  });
}

/** One surcharge from the day after `last` to `graceEnd`. */
export function oneSurcharge(last: LocalDate, graceEnd: LocalDate, amount: Surcharge['amount'], cite: string): readonly Surcharge[] {
  return [{ from: addDays(last, 1), to: graceEnd, amount, cite }];
}

/** Article 141(2) EPC: two months from the publication of the mention of grant, without a national surcharge. */
export function epcArt141(mention: LocalDate): Cited {
  return { date: addMonths(mention, 2), cite: 'Article 141(2) EPC: a fee that falls due within two months of the mention of grant is validly paid within that period, without an additional fee' };
}

/**
 * Six months of grace whose end the official texts do not settle for a due date at the end of a short month:
 * the same day number (`addMonths`) or the last day of the sixth month. The library takes the earlier day and
 * gives a note when the two readings differ.
 */
export function sixMonthsSafe(from: LocalDate, cite: string, rule: string): Grace {
  const sameDay = addMonths(from, 6);
  const monthEnd = endOfMonth(from, 6);
  const notes: Note[] =
    sameDay === monthEnd || from !== endOfMonth(from, 0)
      ? []
      : [
          {
            kind: 'open-question',
            cite: rule,
            text: `The six months of grace from ${from} end on ${sameDay} (the same day number) or on ${monthEnd} (the last day of the sixth month). The texts do not settle it. The library takes ${sameDay}.`,
          },
        ];
  return { from, date: sameDay, cite, notes };
}
