import type { Calendars, Computation, EventCode, LocalDate, Note, Rule, RuleId, RuleRef, SetPeriod, Source, TriggerInput } from '../types.ts';
type BaseSpec = {
    readonly id: RuleId;
    readonly version: number;
    readonly trigger: readonly EventCode[];
    readonly effectiveFrom: LocalDate;
    readonly effectiveTo: LocalDate | null;
    readonly reviewedBy: Rule['reviewedBy'];
    readonly legalSource: readonly Source[];
    /** Legal basis for the length of the period, e.g. `Rule 71(3) EPC` or `§ 59 Abs. 1 PatG`. */
    readonly periodCite: string;
    readonly remedies?: readonly RuleId[];
    /** Static informational notes always included on successful computation (e.g. R.36 pendency caveat). */
    readonly staticNotes?: readonly Note[];
    /**
     * When `true`, a missing office calendar returns the earliest safe unrolled date with a
     * `calendar-missing` note instead of refusing. Use for long periods (e.g. 12m/31m/7y).
     */
    readonly provisionalOnMissingCalendar?: boolean;
    /**
     * Whether `extendProsecutionRule` may extend this period. Defaults to `true` for office-set
     * periods (`setPeriod`) and `false` for fixed statutory periods (e.g. R.71(3), Art. 87, Art. 99).
     */
    readonly extendable?: boolean;
    /** The version that replaces this one because its reading of the law was wrong. */
    readonly replacedBy?: RuleRef;
};
type FixedOrSetPeriod = {
    readonly months: number;
    readonly setPeriod?: undefined;
} | {
    readonly months?: undefined;
    readonly setPeriod: SetPeriod;
};
export type EpoPeriodRuleSpec = BaseSpec & FixedOrSetPeriod & {
    /**
     * Whether Rule 126(2)/127(2) EPC notification delivery and the >7-day late-receipt safeguard
     * note apply. Defaults to `true`. Set `false` for publication- or priority-anchored periods. A
     * list names the trigger events that are notifications, for a rule with events of the two kinds.
     */
    readonly delivery?: boolean | readonly EventCode[];
};
type DpmaPeriodSpec = {
    readonly months: number;
    readonly years?: undefined;
    readonly setPeriod?: undefined;
} | {
    readonly years: number;
    readonly months?: undefined;
    readonly setPeriod?: undefined;
} | {
    readonly setPeriod: SetPeriod;
    readonly months?: undefined;
    readonly years?: undefined;
};
export type DpmaPeriodRuleSpec = BaseSpec & DpmaPeriodSpec & {
    /**
     * When `true`, the period runs from the end of the calendar month of `documentDate` and ends on
     * the last day of the target month (e.g. § 5 Abs. 1 Satz 3 GebrMG). Defaults to `false`.
     */
    readonly endOfMonth?: boolean;
    /**
     * A limit in years from `secondaryDate` (`from` names that date): the period ends on the earlier
     * of its own end and the end of the limit. The trigger is refused without `secondaryDate`. The
     * limit is not moved past a closed day, because it is not settled if § 193 BGB moves it.
     */
    readonly limit?: {
        readonly years: number;
        readonly cite: string;
        readonly from: string;
    };
};
export type PctLaterOf = {
    /** Months added to `documentDate` (primary anchor, e.g. ISR transmittal date). */
    readonly primaryMonths: number;
    readonly primaryCite: string;
    /** Months added to `secondaryDate` (secondary anchor, e.g. earliest priority date). */
    readonly secondaryMonths: number;
    readonly secondaryCite: string;
};
export type PctPeriodRuleSpec = BaseSpec & ({
    readonly months: number;
    readonly laterOf?: undefined;
} | {
    readonly months?: undefined;
    readonly laterOf: PctLaterOf;
}) & {
    /**
     * `'none'`: the day is not moved past a closed day. Use it when the document does not go to the
     * International Bureau: Rule 80.5 PCT then reads the closed days of an office that the library
     * does not know. Without it, the day moves on the calendar of the International Bureau.
     */
    readonly closure?: 'none';
    /** The citation of the `start` step, when it is not the one of version 1. */
    readonly startCite?: string;
};
/**
 * Recomputes a prosecution rule with `addMonths` added to its base statutory or stated period
 * BEFORE rolling over weekends and office closing days. This guarantees, for example, that
 * `Oct 31 + 4m` (rolled from Feb 28 to Mar 2) extended by `+2m` lands on `Apr 30`, never `May 2`.
 */
export declare function extendProsecutionRule(rule: Rule, originalInput: TriggerInput, addMonthsCount: number, calendars: Calendars): Computation;
/**
 * Defines an EPO prosecution period rule under Rules 126(2)/127(2), 131(2)/(4), and 134(1) EPC.
 */
export declare function defineEpoPeriodRule(spec: EpoPeriodRuleSpec): Rule;
/**
 * Defines a DPMA (Munich) prosecution period rule under §§ 187, 188, 193 BGB and § 222 ZPO.
 */
export declare function defineDpmaPeriodRule(spec: DpmaPeriodRuleSpec): Rule;
/**
 * Defines a PCT (WIPO International Bureau) prosecution period rule under PCT Rules 80.1–80.5.
 * Supports either a fixed single-anchor period (`months`) or a dual-anchor `"whichever is later"`
 * period (`laterOf`, comparing `documentDate + primaryMonths` against `secondaryDate + secondaryMonths`).
 */
export declare function definePctPeriodRule(spec: PctPeriodRuleSpec): Rule;
export {};
