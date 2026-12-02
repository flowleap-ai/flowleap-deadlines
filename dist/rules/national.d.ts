import type { LocalDate, NationalState, Note, RenewalRule, RenewalStep, Source, Surcharge } from '../types.ts';
/** A date and the legal source that gives it. */
export type Cited = {
    readonly date: LocalDate;
    readonly cite: string;
};
/** The end of grace, the day from which it counts, its source and its notes. */
export type Grace = Cited & {
    readonly from: LocalDate;
    readonly notes: readonly Note[];
};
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
export declare function defineNationalRule(law: NationalLaw): RenewalRule;
/** One surcharge from the day after `last` to `graceEnd`. */
export declare function oneSurcharge(last: LocalDate, graceEnd: LocalDate, amount: Surcharge['amount'], cite: string): readonly Surcharge[];
/** Article 141(2) EPC: two months from the publication of the mention of grant, without a national surcharge. */
export declare function epcArt141(mention: LocalDate): Cited;
/**
 * Six months of grace whose end the official texts do not settle for a due date at the end of a short month:
 * the same day number (`addMonths`) or the last day of the sixth month. The library takes the earlier day and
 * gives a note when the two readings differ.
 */
export declare function sixMonthsSafe(from: LocalDate, cite: string, rule: string): Grace;
