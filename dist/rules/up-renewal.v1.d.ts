import type { RenewalFacts } from '../types.ts';
/**
 * Rules 13 and 14 UPR: the renewal fees of a European patent with unitary effect, paid to the EPO for the
 * years after the year of the mention of grant (Rule 13(1) UPR). Due on the last day of the month of the
 * anniversary; paid at the earliest three months before (Rule 13(2) UPR); a due date on a closed day moves the
 * last day of payment to the next open day (Rule 20(2)(g) UPR, Rule 134(1) EPC; Unitary Patent Guidelines
 * 3.8); six months of grace with 50 % (Rule 13(3) UPR; Article 2(1), item 2, RFeesUPP); else the Unitary
 * Patent lapses with effect from the due date (Rule 14(1)(b) and (2) UPR). Rule 13(4) and (5) UPR give the
 * fees near the registration of unitary effect.
 */
export declare const upRenewalV1: import("../types.ts").RenewalRule<RenewalFacts>;
