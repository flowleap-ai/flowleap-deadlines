import type { UsPatentFacts } from '../types.ts';
/**
 * 35 U.S.C. 41(b) and 37 CFR 1.362: the three maintenance fees of a US utility patent, counted from the date
 * of grant. The fee may be paid from 3, 7 and 11 years after grant (1.362(d); MPEP 2506: not in advance); it is
 * due 3.5, 7.5 and 11.5 years after grant (MPEP 2504); with the surcharge of 37 CFR 1.20(h) it may be paid
 * through the 4th, 8th and 12th anniversary of the grant (1.362(e)); else the patent expires at the end of
 * that anniversary (1.362(g)). `year` is 4, 8 or 12: the year after grant from which the fee keeps the patent
 * in force. Design and plant patents and patents filed before 1980-12-12 need no fee; the caller gives only a
 * utility patent that needs them.
 */
export declare const usMaintenanceV1: import("../types.ts").RenewalRule<UsPatentFacts>;
