import type { Rule } from '../types.ts';
/**
 * Rule 70(2) EPC: the applicant who requested examination before the search report confirms the wish to
 * proceed. Six months from the Bulletin mention of the search report; for a Euro-PCT application with a
 * supplementary European search, six months from the notification of the communication.
 */
export declare const epR70_2ConfirmProceedV2: Rule;
/**
 * Rule 70a EPC: the reply to the search opinion. The period of Rule 70a(1) is the period of Rule 70(1):
 * six months from the Bulletin mention of the search report. For a Euro-PCT application with a
 * supplementary European search, six months from the notification of the communication (Rule 70a(2)).
 */
export declare const epR70aEesrReplyV2: Rule;
/**
 * Rule 36(1) EPC: a divisional application can be filed while the earlier application is pending. The
 * last day is the day before the Bulletin mentions the grant. The document date is the date of that
 * mention. No closed day moves the last day, and the law has no remedy.
 */
export declare const epR36DivisionalWindowV2: Rule;
/** Version 2 of three EPO prosecution rules. */
export declare const epoProsecutionRulesV2: readonly Rule[];
