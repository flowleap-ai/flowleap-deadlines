import type { Rule } from '../types.ts';
/** § 41 Abs. 1 PatG: 12-month Paris Convention priority year from the earliest foreign filing. */
export declare const dpmaPatg41PriorityYearV1: Rule;
/** § 40 Abs. 1 PatG: 12-month German internal priority (Innere Priorität) from an earlier DE filing. */
export declare const dpmaPatg40InternalPriorityV1: Rule;
/** § 44 Abs. 2 PatG: 7-year period from the German filing date to file a request for examination. */
export declare const dpmaPatg44ExamRequestV1: Rule;
/** § 45 PatG: examiner-set office action reply period (2–8 months, extendable from unrolled base). */
export declare const dpmaPatg45OfficeActionV1: Rule;
/** § 59 Abs. 1 PatG: 9-month opposition period from publication of grant in the Patentblatt. */
export declare const dpmaPatg59OppositionV1: Rule;
/** § 73 Abs. 2 PatG: 1-month appeal period to the Bundespatentgericht (BPatG) from decision service. */
export declare const dpmaPatg73AppealBpatgV1: Rule;
/**
 * Art. III § 4 / § 31 IntPatÜG: 31-month German national phase entry from the priority or PCT
 * filing date (extended from 30 to 31 months effective 1 May 2022 under 2. PatModG).
 */
export declare const dpmaIntpatueg31DeNationalPhaseV1: Rule;
/** § 5 Abs. 1 Satz 3 GebrMG: utility model branch-off within 2 months after the end of the triggering month. */
export declare const dpmaGebrmg5UtilityModelBranchoffV1: Rule;
/** The 8 v1 DPMA prosecution rules. */
export declare const dpmaProsecutionRules: readonly Rule[];
