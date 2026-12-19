import type { Rule } from '../types.ts';
/** Article 8 PCT & Article 4C Paris Convention: 12-month priority year for filing a PCT application. */
export declare const pctA8PriorityYearV1: Rule;
/**
 * Article 19 PCT & Rule 46.1 PCT: amendments to the claims expire on the later of 2 months from
 * transmittal of the international search report (`documentDate`) or 16 months from the priority
 * date (`secondaryDate`).
 */
export declare const pctA19AmendmentsV1: Rule;
/**
 * Article 31 PCT & Rule 54bis.1(a) PCT: Chapter II demand for international preliminary examination
 * expires on the later of 3 months from transmittal of the ISR and written opinion (`documentDate`)
 * or 22 months from the priority date (`secondaryDate`).
 */
export declare const pctCh2DemandV1: Rule;
/** Articles 22(1) & 39(1)(a) PCT: general 30-month national/regional phase entry from priority date. */
export declare const pctA22_39NationalPhaseV1: Rule;
/** The 4 v1 PCT prosecution rules. */
export declare const pctProsecutionRules: readonly Rule[];
