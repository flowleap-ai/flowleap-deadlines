import type { RenewalFacts } from '../types.ts';
/**
 * Article 86 and Rule 51 EPC: the renewal fees of a European patent application, paid to the EPO, from the
 * 3rd year to the 20th year (Article 63(1) EPC). Each year gives the earliest day of payment, the due date,
 * the last day without the additional fee, the end of the six months of grace, and the additional fee of
 * 50 % (Rule 51(2) EPC; Article 2(1), item 5, RFees). A divisional application (Rule 51(3) EPC), a Euro-PCT
 * application (Rule 159(1)(g) EPC) and re-establishment of rights (Rule 51(4) EPC) change the years as
 * their rules say. Version 1 does not know the grant: Article 86(2) EPC ends the fees to the EPO with the
 * year in which the mention of grant is published.
 */
export declare const epRenewalApplicationV1: import("../types.ts").RenewalRule<RenewalFacts>;
