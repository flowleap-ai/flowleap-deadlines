declare const brand: unique symbol;
export type Branded<T, B extends string> = T & {
    readonly [brand]: B;
};
/** A calendar date without a time zone, `YYYY-MM-DD`. Make one with `parseLocalDate`. */
export type LocalDate = Branded<string, 'LocalDate'>;
/** The stable name of a rule, for example `ep.r71-3.grant-communication`. */
export type RuleId = Branded<string, 'RuleId'>;
/** An office event code, `<OFFICE>:<code>`, for example `EPO:R71(3)`. Make one with `parseEventCode`. */
export type EventCode = Branded<string, 'EventCode'>;
export type OfficeCode = 'EPO';
export type Source = {
    readonly cite: string;
    readonly url: string;
};
export type TriggerInput = {
    readonly event: EventCode;
    /** The date that the office document bears. */
    readonly documentDate: LocalDate;
    /** The date on which the document reached the addressee, when known. */
    readonly receivedAt: LocalDate | null;
    /**
     * The period in whole months that the office document sets. Only a rule with `setPeriod` reads it,
     * and refuses the trigger without it. A rule whose period the law fixes ignores it.
     */
    readonly periodMonths?: number;
};
export type TraceStep = {
    readonly op: 'delivery' | 'start' | 'add-period' | 'month-end' | 'closure-roll';
    readonly from: LocalDate;
    readonly to: LocalDate;
    readonly cite: string;
};
/**
 * A fact that a person must check. `late-receipt`: a later date that depends on a fact the library cannot
 * prove. `closed-due-date`: the due date is a closed day, and a later day may be in time. `open-question`:
 * the official texts do not settle the point; the library takes the earliest safe reading.
 */
export type Note = {
    readonly kind: 'late-receipt' | 'closed-due-date' | 'open-question';
    readonly text: string;
    readonly cite: string;
};
export type ComputationError = 'invalid-input' | 'calendar-missing' | 'unknown-event' | 'rule-not-effective' | 'period-missing' | 'period-out-of-range';
/** The whole months, ends included, that the law allows for a period that the office sets in the document. */
export type SetPeriod = {
    readonly minMonths: number;
    readonly maxMonths: number;
    readonly cite: string;
};
export type Computation = {
    readonly ok: true;
    readonly due: LocalDate;
    readonly trace: readonly TraceStep[];
    readonly notes: readonly Note[];
    readonly remedies: readonly RuleId[];
} | {
    readonly ok: false;
    readonly error: ComputationError;
    readonly detail: string;
};
export type Rule = {
    readonly id: RuleId;
    /** A change of the law or of its reading is a new version. Old versions stay. */
    readonly version: number;
    readonly legalSource: readonly Source[];
    /** The rule applies to a trigger whose document date is in this range, ends included. */
    readonly effectiveFrom: LocalDate;
    readonly effectiveTo: LocalDate | null;
    readonly office: OfficeCode;
    readonly trigger: readonly EventCode[];
    /** The allowed range of `periodMonths` when the office sets the period; `null` when the law fixes it. */
    readonly setPeriod: SetPeriod | null;
    /** `null` until a qualified attorney signs off this version. */
    readonly reviewedBy: {
        readonly attorney: string;
        readonly date: LocalDate;
    } | null;
    compute(input: TriggerInput, calendars: Calendars): Computation;
};
export type ClosedDay = {
    readonly date: LocalDate;
    readonly name: string;
};
/**
 * The days of one year on which at least one filing office of the office is closed, apart from
 * Saturdays and Sundays, copied from the office's published notice.
 */
export type Calendar = {
    readonly office: OfficeCode;
    readonly year: number;
    readonly closedDays: readonly ClosedDay[];
    readonly source: Source;
};
export type Calendars = {
    /** Throws `CalendarMissing` when no calendar for that office and year is loaded. */
    calendar(office: OfficeCode, year: number): Calendar;
};
/** The office that takes a renewal fee. */
export type RenewalOffice = 'EPO';
/**
 * The facts of one European patent application that a renewal schedule reads. Give only facts that the
 * file proves. A fact that is not known is absent or `null`.
 */
export type RenewalFacts = {
    /**
     * The date of filing of the European patent application (Article 80 EPC). For a divisional application,
     * the date of filing of the earlier application, or of the root application in a sequence (Article 76(1)
     * EPC). For a Euro-PCT application, the international filing date (Article 153(2) EPC).
     */
    readonly filingDate: LocalDate;
    /** A Euro-PCT application: the earliest priority date, or `null` when it claims no priority (Rule 159(1) EPC). */
    readonly euroPct?: {
        readonly priorityDate: LocalDate | null;
    } | null;
    /** A divisional application: the day on which it was actually filed (Rule 51(3) EPC). */
    readonly divisional?: {
        readonly filedOn: LocalDate;
    } | null;
    /**
     * Re-establishment of rights under Article 122 EPC after a refusal or a deemed withdrawal for a missed
     * time limit (Rule 51(4) EPC): the day on which the loss of rights occurred, and the date of the
     * notification of the decision that re-establishes the rights.
     */
    readonly reEstablishment?: {
        readonly lossOfRights: LocalDate;
        readonly notifiedOn: LocalDate;
    } | null;
};
export type RenewalStep = {
    readonly op: 'anniversary' | 'due' | 'earliest' | 'grace' | 'closure-roll' | 'euro-pct-deferral' | 'divisional' | 're-establishment' | 'window';
    readonly from: LocalDate;
    readonly to: LocalDate;
    readonly cite: string;
};
/** A surcharge as a share of the renewal fee of the year. The library holds no fee amount. */
export type SurchargeAmount = {
    readonly kind: 'percent-of-fee';
    readonly percent: number;
};
/** The surcharge for a payment from `from` to `to`, ends included. */
export type Surcharge = {
    readonly from: LocalDate;
    readonly to: LocalDate;
    readonly amount: SurchargeAmount;
    readonly cite: string;
};
export type RuleRef = {
    readonly id: RuleId;
    readonly version: number;
};
export type RenewalYearError = 'calendar-missing' | 'rule-not-effective';
/** One renewal year. `year` counts from the date of filing: the 3rd year is the first with a fee. */
export type RenewalYear = {
    readonly ok: true;
    readonly year: number;
    readonly payTo: RenewalOffice;
    readonly rule: RuleRef;
    /** The first day on which a payment is valid. A payment before it is not valid. */
    readonly earliestPayment: LocalDate;
    /** The day on which the fee falls due. */
    readonly due: LocalDate;
    /** The last day of payment without a surcharge. */
    readonly lastDayWithoutSurcharge: LocalDate;
    /** The last day of payment with the surcharge. After it, the legal consequence ensues. */
    readonly graceEnd: LocalDate;
    readonly surcharges: readonly Surcharge[];
    readonly trace: readonly RenewalStep[];
    readonly notes: readonly Note[];
} | {
    readonly ok: false;
    readonly year: number;
    readonly payTo: RenewalOffice;
    readonly rule: RuleRef;
    readonly error: RenewalYearError;
    readonly detail: string;
};
export type RenewalSchedule = {
    readonly ok: true;
    readonly years: readonly RenewalYear[];
} | {
    readonly ok: false;
    readonly error: 'invalid-input';
    readonly detail: string;
};
/** A rule that gives the renewal years of a matter, not one period from one event. */
export type RenewalRule = {
    readonly kind: 'renewal-schedule';
    readonly id: RuleId;
    /** A change of the law or of its reading is a new version. Old versions stay. */
    readonly version: number;
    readonly office: RenewalOffice;
    readonly legalSource: readonly Source[];
    /** The rule applies to a year whose earliest day of payment under the rule is in this range, ends included. */
    readonly effectiveFrom: LocalDate;
    readonly effectiveTo: LocalDate | null;
    /** `null` until a qualified attorney signs off this version. */
    readonly reviewedBy: {
        readonly attorney: string;
        readonly date: LocalDate;
    } | null;
    schedule(facts: RenewalFacts, calendars: Calendars): RenewalSchedule;
};
export {};
