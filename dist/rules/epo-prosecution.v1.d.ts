import type { Rule } from '../types.ts';
/** Rule 70(1) EPC: request for examination within 6 months of publication of the European search report. */
export declare const epR70_1ExamRequestV1: Rule;
/** Rule 70(2) EPC: confirm desire to proceed with the application within 6 months of the invitation. */
export declare const epR70_2ConfirmProceedV1: Rule;
/** Rule 70a EPC: reply to the extended European search report / search opinion within 6 months. */
export declare const epR70aEesrReplyV1: Rule;
/** Rules 161 & 162 EPC: Euro-PCT amendment, comment, and claims-fee communication (6 months). */
export declare const epR161_162EuroPctReplyV1: Rule;
/** Rule 159(1) EPC: entry into the European regional phase within 31 months of the priority or filing date. */
export declare const epR159EuroPctEntryV1: Rule;
/** Article 87(1) EPC: 12-month priority year from the earliest priority or filing date. */
export declare const epA87PriorityYearV1: Rule;
/** Article 99(1) EPC: 9-month opposition period from publication of the mention of grant in the EP Bulletin. */
export declare const epA99OppositionV1: Rule;
/** Article 108 EPC: notice of appeal and appeal fee within 2 months of notification of the decision. */
export declare const epA108AppealNoticeV1: Rule;
/** Article 108 EPC: statement setting out the grounds of appeal within 4 months of notification of the decision. */
export declare const epA108AppealGroundsV1: Rule;
/** Rule 135(1) EPC: request for further processing within 2 months of a Rule 112(1) loss-of-rights notice. */
export declare const epR135FurtherProcessingV1: Rule;
/**
 * Rule 36(1) EPC: operational 4-month divisional-filing window reminder anchored on the Rule 71(3)
 * communication. Legally, a divisional application may be filed while the earlier EP application is
 * still pending, up to the day before publication of the mention of grant in the EP Bulletin.
 */
export declare const epR36DivisionalWindowV1: Rule;
/** The 11 new v1 EPO prosecution rules (alongside `ep.r71-3.grant-communication` and `ep.a94-3.examination-communication`). */
export declare const epoProsecutionRules: readonly Rule[];
