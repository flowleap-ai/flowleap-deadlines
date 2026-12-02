import { closureRollStep } from '../calendars.js';
import { addDays, addMonths, endOfMonth, parseLocalDate } from '../date.js';
import { defineRenewalRule, invalidEpFacts } from '../renewal.js';
const FIRST_YEAR = 3;
const LAST_YEAR = 20;
const GRACE_MONTHS = 6;
const WINDOW_MONTHS = 4;
const EURO_PCT_MONTHS = 31;
const SURCHARGE_PERCENT = 50;
/** The ordinal anniversary of the date of filing that starts renewal year `year`, by Rule 131(3) EPC. */
function anniversary(filingDate, year) {
    return addMonths(filingDate, 12 * (year - 1));
}
/** Rule 51(1) EPC, first sentence: the last day of the month containing the anniversary. */
function plainDue(filingDate, year) {
    return endOfMonth(anniversary(filingDate, year), 0);
}
/**
 * Rule 51(1) EPC, second and third sentences: not more than six months (3rd year) or three months (later
 * years) before the due date. The Guidelines count from the last day of a month to the last day of a
 * month: due 30.11.2018, earliest 31.05.2018 (A-X, 5.2.4, Example A).
 */
function prepaymentMonths(year) {
    return year === FIRST_YEAR ? 6 : 3;
}
function plainEarliest(filingDate, year) {
    return endOfMonth(plainDue(filingDate, year), -prepaymentMonths(year));
}
/**
 * Article 86 and Rule 51 EPC: the renewal fees of a European patent application, paid to the EPO, from the
 * 3rd year to the 20th year (Article 63(1) EPC). Each year gives the earliest day of payment, the due date,
 * the last day without the additional fee, the end of the six months of grace, and the additional fee of
 * 50 % (Rule 51(2) EPC; Article 2(1), item 5, RFees). A divisional application (Rule 51(3) EPC), a Euro-PCT
 * application (Rule 159(1)(g) EPC) and re-establishment of rights (Rule 51(4) EPC) change the years as
 * their rules say. Version 1 does not know the grant: Article 86(2) EPC ends the fees to the EPO with the
 * year in which the mention of grant is published.
 */
export const epRenewalApplicationV1 = defineRenewalRule({
    id: 'ep.renewal.application',
    version: 1,
    office: 'EPO',
    payTo: 'EPO',
    right: 'EP',
    effectiveFrom: parseLocalDate('2018-04-01'),
    effectiveTo: null,
    effectiveBy: 'earliestPayment',
    reviewedBy: null,
    legalSource: [
        { cite: 'Article 63 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a63.html' },
        { cite: 'Article 76 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a76.html' },
        { cite: 'Article 86 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a86.html' },
        { cite: 'Article 122 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a122.html' },
        { cite: 'Rule 51 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r51.html' },
        { cite: 'Rule 131 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r131.html' },
        { cite: 'Rule 134 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r134.html' },
        { cite: 'Rule 159 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r159.html' },
        { cite: 'Article 2 RFees', url: 'https://www.epo.org/en/legal/epc/2020/f2.html' },
        { cite: 'OJ EPO 2018, A2', url: 'https://www.epo.org/en/legal/official-journal/2018/01/a2.html' },
        { cite: 'Guidelines A-X, 5.2.4', url: 'https://www.epo.org/en/legal/guidelines-epc/2026/a_x_5_2_4.html' },
        { cite: 'Guidelines A-IV, 1.4.3', url: 'https://www.epo.org/en/legal/guidelines-epc/2026/a_iv_1_4_3.html' },
        { cite: 'J 4/91', url: 'https://www.epo.org/en/boards-of-appeal/decisions/j910004ep1' },
    ],
    check(facts) {
        const invalid = invalidEpFacts(facts);
        if (invalid !== null)
            return invalid;
        const { filingDate, euroPct, divisional, reEstablishment } = facts;
        if (euroPct && divisional)
            return 'euroPct and divisional: a divisional application is a European application, not a Euro-PCT application (Article 76(1) EPC)';
        if (euroPct && euroPct.priorityDate !== null && euroPct.priorityDate > filingDate) {
            return `euroPct.priorityDate ${euroPct.priorityDate} is after the filing date ${filingDate}`;
        }
        if (divisional && (divisional.filedOn <= filingDate || divisional.filedOn >= anniversary(filingDate, LAST_YEAR + 1))) {
            return `divisional.filedOn ${divisional.filedOn} must be after the filing date ${filingDate} of the earlier application and within its 20 years (Article 63(1) EPC)`;
        }
        if (reEstablishment) {
            const { lossOfRights, notifiedOn } = reEstablishment;
            const filed = divisional ? divisional.filedOn : filingDate;
            if (lossOfRights < filed || notifiedOn <= lossOfRights) {
                return `reEstablishment: the loss of rights ${lossOfRights} must be on or after the filing ${filed} of the application, and the notification ${notifiedOn} after the loss of rights`;
            }
        }
        return null;
    },
    years() {
        return Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);
    },
    effectiveDay({ filingDate }, year) {
        return plainEarliest(filingDate, year);
    },
    year(facts, year, calendars) {
        return new Year(facts, year, calendars).dates();
    },
});
/** One renewal year as it is computed: the plain dates of Rule 51(1) and (2) EPC, then each event. */
class Year {
    trace = [];
    notes = [];
    due;
    earliest;
    /** The last day without the additional fee, and whether it is the bare due date of Rule 51(1) EPC. */
    last;
    lastIsDueDate = true;
    grace;
    facts;
    year;
    calendars;
    constructor(facts, year, calendars) {
        this.facts = facts;
        this.year = year;
        this.calendars = calendars;
        const { filingDate } = facts;
        const start = anniversary(filingDate, year);
        this.due = plainDue(filingDate, year);
        this.earliest = plainEarliest(filingDate, year);
        this.last = this.due;
        this.trace.push({ op: 'anniversary', from: filingDate, to: start, cite: `Article 86(1) EPC: year ${year} counts from the date of filing and starts after anniversary ${year - 1}` }, { op: 'due', from: start, to: this.due, cite: 'Rule 51(1) EPC, first sentence: the last day of the month containing the anniversary' }, {
            op: 'earliest',
            from: this.due,
            to: this.earliest,
            cite: year === FIRST_YEAR
                ? 'Rule 51(1) EPC, second sentence: not more than six months before the due date; Guidelines A-X, 5.2.4, Example A'
                : 'Rule 51(1) EPC, third sentence: not more than three months before the due date; Guidelines A-X, 5.2.4, Example A',
        });
        this.grace = {
            op: 'grace',
            from: this.due,
            to: endOfMonth(this.due, GRACE_MONTHS),
            cite: 'Rule 51(2) EPC: six months from the due date, to the last day of the sixth month; J 4/91, headnote 1; Guidelines A-X, 5.2.4',
        };
    }
    dates() {
        const { euroPct, divisional, reEstablishment } = this.facts;
        if (euroPct && this.year === FIRST_YEAR)
            this.euroPct(euroPct.priorityDate ?? this.facts.filingDate);
        if (divisional)
            this.divisional(divisional.filedOn);
        if (reEstablishment)
            this.reEstablishment(reEstablishment.lossOfRights, reEstablishment.notifiedOn);
        if (this.lastIsDueDate)
            this.closedDueDateNote();
        const roll = closureRollStep('EPO', this.grace.to, this.calendars);
        this.trace.push(this.grace, { ...roll, cite: `${roll.cite}; Guidelines A-X, 5.2.4` });
        return {
            earliestPayment: this.earliest,
            due: this.due,
            lastDayWithoutSurcharge: this.last,
            graceEnd: roll.to,
            surcharges: [
                {
                    from: addDays(this.last, 1),
                    to: roll.to,
                    amount: { kind: 'percent-of-fee', percent: SURCHARGE_PERCENT },
                    cite: 'Rule 51(2) EPC; Article 2(1), item 5, RFees: 50 % of the belated renewal fee',
                },
            ],
            trace: this.trace,
            notes: this.notes,
        };
    }
    /**
     * Rule 159(1)(g) EPC and Guidelines A-X, 5.2.4: when the 3rd-year fee would fall due before the end of
     * the 31-month period, the due date is deferred to the last day of that period, and the six months of
     * Rule 51(2) EPC count from that day (J 1/89).
     */
    euroPct(start) {
        const end = addMonths(start, EURO_PCT_MONTHS);
        if (end <= this.due)
            return;
        this.trace.push({
            op: 'euro-pct-deferral',
            from: this.due,
            to: end,
            cite: 'Rule 159(1)(g) EPC; Guidelines A-X, 5.2.4: the due date is deferred to the last day of the 31-month period of Rule 159(1) EPC; Rule 131(4) EPC',
        });
        this.due = end;
        const roll = closureRollStep('EPO', end, this.calendars);
        this.trace.push(roll);
        this.last = roll.to;
        this.lastIsDueDate = false;
        const earliest = addMonths(end, -prepaymentMonths(this.year));
        this.trace.push({ op: 'earliest', from: end, to: earliest, cite: 'Rule 51(1) EPC, second sentence, counted from the deferred due date; Rule 131(4) EPC' });
        this.earliest = earliest;
        this.notes.push({
            kind: 'open-question',
            cite: 'Rule 51(1) EPC; Rule 159(1)(g) EPC; Guidelines A-X, 5.2.4',
            text: `The texts do not say whether the six months of prepayment count from the due date of Rule 51(1) EPC or from the deferred due date. The library takes the later first day, ${earliest}.`,
        });
        if (roll.to !== end) {
            this.notes.push({
                kind: 'open-question',
                cite: 'Rule 51(2) EPC; Rule 134(1) EPC; Guidelines A-X, 5.2.4; J 1/89',
                text: `The 31-month period ends on ${end}, a closed day, and Rule 134(1) EPC extends it to ${roll.to}. The texts do not say whether the six months of grace then count from ${end} or from ${roll.to}. The library counts from ${end}, the earlier end.`,
            });
        }
        this.grace = {
            op: 'grace',
            from: end,
            to: addMonths(end, GRACE_MONTHS),
            cite: 'Rule 51(2) EPC: six months from the deferred due date; Rule 131(4) EPC; Guidelines A-X, 5.2.4; J 1/89',
        };
    }
    /**
     * Rule 51(3) EPC: the fees already due on the earlier application fall due on the filing of the
     * divisional application; these fees and a fee that falls due within four months of the filing are
     * paid within that period without the additional fee; Rule 51(2) EPC applies (Guidelines A-IV, 1.4.3).
     */
    divisional(filedOn) {
        const window = addMonths(filedOn, WINDOW_MONTHS);
        const windowCite = 'Rule 51(3) EPC, second sentence: within four months of the filing of the divisional application; Rule 131(4) EPC';
        if (this.due <= filedOn) {
            if (this.due === filedOn) {
                this.notes.push({
                    kind: 'open-question',
                    cite: 'Rule 51(3) EPC',
                    text: `The fee falls due under Rule 51(1) EPC on ${filedOn}, the day on which the divisional application is filed. The texts do not say whether it is "already due" on that day. The library treats it as already due; its six months of grace then count from ${filedOn} by Rule 131(4) EPC, which can end up to three days earlier than the end of the sixth month.`,
                });
            }
            this.trace.push({
                op: 'divisional',
                from: this.due,
                to: filedOn,
                cite: 'Rule 51(3) EPC, first sentence: a fee already due on the earlier application falls due on the filing of the divisional application; Guidelines A-IV, 1.4.3',
            });
            this.due = filedOn;
            this.trace.push({ op: 'earliest', from: this.earliest, to: filedOn, cite: 'Rule 51(3) EPC: the fee falls due on the filing of the divisional application' });
            this.earliest = filedOn;
            this.extend(window, windowCite);
            this.grace = {
                op: 'grace',
                from: filedOn,
                to: addMonths(filedOn, GRACE_MONTHS),
                cite: 'Rule 51(3) EPC, third sentence; Rule 51(2) EPC: six months from the due date; Rule 131(4) EPC; Guidelines A-IV, 1.4.3',
            };
            return;
        }
        this.within(window, windowCite, 'Rule 51(3) EPC');
        if (this.earliest < filedOn) {
            this.trace.push({ op: 'earliest', from: this.earliest, to: filedOn, cite: 'Rule 51(3) EPC: the divisional application exists from the day on which it is filed' });
            this.earliest = filedOn;
        }
    }
    /**
     * Rule 51(4) EPC: after re-establishment, (a) a fee that would have fallen due from the loss of rights up
     * to the notification of the decision falls due on the notification, and it and a fee due within four
     * months of the notification are paid within that period without the additional fee; (b) a fee that was
     * already due on the loss of rights, with its six months of grace still running, may be paid within six
     * months of the notification with the additional fee.
     */
    reEstablishment(loss, notified) {
        const window = addMonths(notified, WINDOW_MONTHS);
        const windowCite = 'Rule 51(4)(a) EPC, second sentence: within four months of the notification of the decision; Rule 131(4) EPC';
        if (loss < this.due && this.due <= notified) {
            this.trace.push({
                op: 're-establishment',
                from: this.due,
                to: notified,
                cite: 'Rule 51(4)(a) EPC: a fee that would have fallen due from the loss of rights up to the notification of the decision falls due on the date of the notification',
            });
            this.due = notified;
            // The earliest day is before the notification: the fee would have fallen due after the loss of rights.
            this.trace.push({ op: 'earliest', from: this.earliest, to: notified, cite: 'Rule 51(4)(a) EPC: the fee falls due on the date of the notification' });
            this.earliest = notified;
            this.notes.push({
                kind: 'open-question',
                cite: 'Rule 51(4)(a) EPC',
                text: `Rule 51(4)(a) EPC does not say from which day this fee may be validly paid. The library takes the day on which it falls due, ${notified}.`,
            });
            this.extend(window, windowCite);
            this.grace = {
                op: 'grace',
                from: notified,
                to: addMonths(notified, GRACE_MONTHS),
                cite: 'Rule 51(4)(a) EPC, third sentence; Rule 51(2) EPC: six months from the due date; Rule 131(4) EPC',
            };
            return;
        }
        if (this.due <= loss) {
            const graceEnd = closureRollStep('EPO', this.grace.to, this.calendars).to;
            if (loss < graceEnd) {
                if (this.due === loss) {
                    this.notes.push({
                        kind: 'open-question',
                        cite: 'Rule 51(4)(a) and (b) EPC',
                        text: `The fee falls due on ${loss}, the day of the loss of rights. Rule 51(4)(a) and Rule 51(4)(b) EPC both name that day. The library applies Rule 51(4)(b), which gives no time without the additional fee.`,
                    });
                }
                this.grace = {
                    op: 're-establishment',
                    from: notified,
                    to: addMonths(notified, GRACE_MONTHS),
                    cite: 'Rule 51(4)(b) EPC: a fee already due on the loss of rights, whose six months of grace had not expired, may be paid within six months of the notification of the decision with the additional fee; Rule 131(4) EPC',
                };
            }
            else if (loss === graceEnd) {
                this.notes.push({
                    kind: 'open-question',
                    cite: 'Rule 51(4)(b) EPC',
                    text: `The loss of rights occurs on ${loss}, the last day of the grace of this fee. The texts do not say whether its grace "has not yet expired" on that day. The library does not apply Rule 51(4)(b) EPC and keeps the end of grace ${graceEnd}.`,
                });
            }
            return;
        }
        this.within(window, windowCite, 'Rule 51(4)(a) EPC');
    }
    /**
     * A fee that falls due within the four months of a window is paid within the window without the
     * additional fee. When only the extension of the window by Rule 134(1) EPC reaches the due date, the
     * texts do not settle the point, and the library keeps the earlier day.
     */
    within(window, cite, rule) {
        if (this.due <= window) {
            this.extend(window, cite);
            return;
        }
        const extended = closureRollStep('EPO', window, this.calendars).to;
        if (this.due <= extended) {
            this.notes.push({
                kind: 'open-question',
                cite: `${rule}; Rule 134(1) EPC`,
                text: `The four months end on ${window}, and Rule 134(1) EPC extends them to ${extended}. The fee falls due on ${this.due}, after ${window}. The texts do not say whether such a fee falls due "within four months". The library does not apply the window to it.`,
            });
        }
    }
    /** The window becomes the last day without the additional fee when it ends later. */
    extend(window, cite) {
        const roll = closureRollStep('EPO', window, this.calendars);
        if (!this.lastIsDueDate && roll.to <= this.last)
            return;
        this.trace.push({ op: 'window', from: this.due, to: window, cite }, roll);
        this.last = roll.to;
        this.lastIsDueDate = false;
    }
    /**
     * The EPO counts the six months of grace from the last day of the month even when Rule 134(1) EPC applies
     * to it (Guidelines A-X, 5.2.4; J 4/91, headnote 2). No text that we read says in clear words that a fee
     * paid on the next open day is paid without the additional fee, so the library keeps the due date.
     */
    closedDueDateNote() {
        const next = closureRollStep('EPO', this.due, this.calendars).to;
        if (next === this.due)
            return;
        this.notes.push({
            kind: 'closed-due-date',
            cite: 'Rule 134(1) EPC; Guidelines A-X, 5.2.4; J 4/91, headnote 2',
            text: `The due date ${this.due} is a day on which an EPO filing office is closed. By Rule 134(1) EPC a payment on ${next} without the additional fee may be in time. The library keeps ${this.due} as the last day without the additional fee.`,
        });
    }
}
