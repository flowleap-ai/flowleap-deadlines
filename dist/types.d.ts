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
export type OfficeCode = 'EPO' | 'DPMA-MUNICH' | 'WIPO-IB';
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
    /**
     * A second anchor date for rules whose period ends on the later of two dates (for example PCT
     * Article 19 amendments or Chapter II demand). Rules with a single anchor ignore it.
     */
    readonly secondaryDate?: LocalDate | null;
};
export type TraceStep = {
    readonly op: 'delivery' | 'start' | 'add-period' | 'month-end' | 'later-of' | 'earlier-of' | 'day-before' | 'closure-roll';
    readonly from: LocalDate;
    readonly to: LocalDate;
    readonly cite: string;
};
/**
 * A fact that a person must check. `late-receipt`: a later date that depends on a fact the library cannot
 * prove. `closed-due-date`: the due date is a closed day, and a later day may be in time. `open-question`:
 * the official texts do not settle the point; the library takes the earliest safe reading. `closed-day`: the
 * day is a Saturday or a Sunday, the law of a national office extends a period that ends on it, and the
 * library has no calendar of that office, so it keeps the day. `info`: statutory scope or caveat that applies
 * alongside the computed date (for example, divisional pendency or 31-month designated-office exceptions).
 */
export type Note = {
    readonly kind: 'late-receipt' | 'closed-due-date' | 'open-question' | 'closed-day' | 'info';
    readonly text: string;
    readonly cite: string;
} | CalendarMissingNote;
/**
 * `calendar-missing`: a renewal year needed a calendar of closed days that is not loaded. The year keeps
 * the days that need no calendar; a day that Rule 134(1) EPC would move past a closed day stays where the
 * known calendars leave it. A closure only moves a day later, so each day given is the earliest of the
 * days the full calendar could give: a payment by it is in time. `dates` names the days that may be later.
 */
export type CalendarMissingNote = {
    readonly kind: 'calendar-missing';
    readonly text: string;
    readonly cite: string;
    readonly office: OfficeCode;
    /** The calendar years that are missing, in order. */
    readonly years: readonly number[];
    readonly dates: readonly ('due' | 'lastDayWithoutSurcharge' | 'graceEnd')[];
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
    /** The statutory expiry date before rolling over weekends and office closing days. */
    readonly unrolledDue: LocalDate;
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
    /**
     * The version that replaces this one because its reading of the law was wrong; `null` for a current
     * version. A replaced version stays, and computes as before, so that a stored deadline can be
     * recomputed. `rulesFor` does not give it.
     */
    readonly replacedBy: RuleRef | null;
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
/** The inclusive year span covered by loaded calendars for one office. */
export type CalendarHorizon = {
    readonly office: OfficeCode;
    readonly minYear: number;
    readonly maxYear: number;
    readonly lastDate: LocalDate;
};
/** A state of version 1 in which a European patent is validated: its national office takes the fees after grant. */
export type NationalState = 'DE' | 'FR' | 'GB' | 'NL' | 'IT' | 'ES' | 'CH';
/** The office that takes a renewal fee. The EPO takes the fees of an application and of a Unitary Patent. */
export type RenewalOffice = 'EPO' | NationalState | 'USPTO';
/** The right whose renewal a year keeps: the application, the Unitary Patent, or a European patent in one state. */
export type RenewalRight = 'EP' | 'UP' | NationalState;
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
    /** The date of publication of the mention of grant in the European Patent Bulletin (Article 97(3) EPC). */
    readonly grant?: {
        readonly mentionDate: LocalDate;
    } | null;
    /**
     * Unitary effect is registered: the date of notification of the communication of Rule 7(1) UPR (EPO Form
     * 7030) that gives the date of registration (Rule 13(4) and (5) UPR).
     */
    readonly unitaryEffect?: {
        readonly notifiedOn: LocalDate;
        /** The date of the request for unitary effect, when known (Rule 6 UPR; Unitary Patent Guidelines 3.9). */
        readonly requestedOn?: LocalDate | null;
    } | null;
    /** The states in which the European patent is validated, each once. */
    readonly validations?: readonly NationalState[] | null;
    /** The application is refused, withdrawn or deemed withdrawn on this day: no later fee falls due. */
    readonly withdrawal?: {
        readonly date: LocalDate;
    } | null;
    /** The European patent lapses in a state, or the Unitary Patent lapses, on this day: no later fee falls due there. */
    readonly lapses?: readonly {
        readonly right: 'UP' | NationalState;
        readonly date: LocalDate;
    }[] | null;
};
/** The facts of a US utility patent that its maintenance fees read. */
export type UsPatentFacts = {
    /** The date of grant (issue date). For a reissue patent, the date of grant of the original patent (37 CFR 1.362(h)). */
    readonly grantDate: LocalDate;
    /** The patent expired or lapsed on this day: no later fee falls due. */
    readonly lapse?: {
        readonly date: LocalDate;
    } | null;
};
/** The facts of one matter: a European application or patent, or a US utility patent. */
export type Matter = ({
    readonly office: 'EP';
} & RenewalFacts) | ({
    readonly office: 'US';
} & UsPatentFacts);
export type RenewalStep = {
    readonly op: 'anniversary' | 'due' | 'earliest' | 'grace' | 'closure-roll' | 'euro-pct-deferral' | 'divisional' | 're-establishment' | 'window' | 'grant' | 'first-renewal' | 'art-141-2' | 'free-period' | 'unitary-effect';
    readonly from: LocalDate;
    readonly to: LocalDate;
    readonly cite: string;
};
/**
 * A surcharge: a share of the renewal fee of the year, a fixed amount that the law states, or the amount of
 * a fee schedule that depends on facts the library does not hold (for example the entity status). The
 * library holds no renewal fee amount.
 */
export type SurchargeAmount = {
    readonly kind: 'percent-of-fee';
    readonly percent: number;
} | {
    readonly kind: 'fixed';
    readonly currency: 'EUR' | 'GBP' | 'CHF';
    readonly amount: number;
} | {
    readonly kind: 'fee-schedule';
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
/**
 * One renewal year. `year` counts from the date of filing: the 3rd year is the first with a fee. For a US
 * patent, `year` is the year after grant from which the fee keeps the patent in force: 4, 8 or 12.
 */
export type RenewalYear = {
    readonly ok: true;
    readonly year: number;
    readonly right: RenewalRight | 'US';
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
    readonly right: RenewalRight | 'US';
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
export type RenewalRule<Facts = RenewalFacts> = {
    readonly kind: 'renewal-schedule';
    readonly id: RuleId;
    /** A change of the law or of its reading is a new version. Old versions stay. */
    readonly version: number;
    readonly office: RenewalOffice;
    readonly legalSource: readonly Source[];
    /** The rule applies to a year whose deciding day (`effectiveBy`) is in this range, ends included. */
    readonly effectiveFrom: LocalDate;
    readonly effectiveTo: LocalDate | null;
    /** The day of a year that decides whether the version applies: its earliest day of payment, or its due date. */
    readonly effectiveBy: 'earliestPayment' | 'due';
    /** `null` until a qualified attorney signs off this version. */
    readonly reviewedBy: {
        readonly attorney: string;
        readonly date: LocalDate;
    } | null;
    schedule(facts: Facts, calendars: Calendars): RenewalSchedule;
};
export {};
