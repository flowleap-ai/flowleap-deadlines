import { parseLocalDate } from '../date.js';
import { parseEventCode } from '../rule.js';
import { defineDpmaPeriodRule } from './factories.js';
const PATG_BASE_FROM = parseLocalDate('2000-01-01');
const PATG_59_NINE_MONTHS_FROM = parseLocalDate('2014-04-01');
const INTPATUEG_31M_FROM = parseLocalDate('2022-05-01');
const REMEDY_DPMA_RE_ESTABLISHMENT = 'dpma.patg-123.re-establishment';
const REMEDY_DPMA_FURTHER_PROCESSING = 'dpma.patg-123a.further-processing';
const DPMA_BASE_SOURCES = [
    { cite: '§ 187 BGB', url: 'https://www.gesetze-im-internet.de/bgb/__187.html' },
    { cite: '§ 188 BGB', url: 'https://www.gesetze-im-internet.de/bgb/__188.html' },
    { cite: '§ 193 BGB', url: 'https://www.gesetze-im-internet.de/bgb/__193.html' },
    { cite: '§ 222 ZPO', url: 'https://www.gesetze-im-internet.de/zpo/__222.html' },
    { cite: '§ 99 PatG', url: 'https://www.gesetze-im-internet.de/patg/__99.html' },
];
const PATG_123_SOURCE = { cite: '§ 123 PatG', url: 'https://www.gesetze-im-internet.de/patg/__123.html' };
/** § 41 Abs. 1 PatG: 12-month Paris Convention priority year from the earliest foreign filing. */
export const dpmaPatg41PriorityYearV1 = defineDpmaPeriodRule({
    id: 'dpma.patg-41.priority-year',
    version: 1,
    trigger: [parseEventCode('DPMA:PRIORITY')],
    effectiveFrom: PATG_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 12,
    provisionalOnMissingCalendar: true,
    periodCite: '§ 41 Abs. 1 PatG',
    remedies: [REMEDY_DPMA_RE_ESTABLISHMENT],
    legalSource: [
        { cite: '§ 41 PatG', url: 'https://www.gesetze-im-internet.de/patg/__41.html' },
        PATG_123_SOURCE,
        ...DPMA_BASE_SOURCES,
    ],
});
/** § 40 Abs. 1 PatG: 12-month German internal priority (Innere Priorität) from an earlier DE filing. */
export const dpmaPatg40InternalPriorityV1 = defineDpmaPeriodRule({
    id: 'dpma.patg-40.internal-priority',
    version: 1,
    trigger: [parseEventCode('DPMA:DE-FILING')],
    effectiveFrom: PATG_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 12,
    provisionalOnMissingCalendar: true,
    periodCite: '§ 40 Abs. 1 PatG',
    legalSource: [
        { cite: '§ 40 PatG', url: 'https://www.gesetze-im-internet.de/patg/__40.html' },
        ...DPMA_BASE_SOURCES,
    ],
});
/** § 44 Abs. 2 PatG: 7-year period from the German filing date to file a request for examination. */
export const dpmaPatg44ExamRequestV1 = defineDpmaPeriodRule({
    id: 'dpma.patg-44.exam-request',
    version: 1,
    trigger: [parseEventCode('DPMA:DE-FILING')],
    effectiveFrom: PATG_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    years: 7,
    provisionalOnMissingCalendar: true,
    periodCite: '§ 44 Abs. 2 PatG',
    remedies: [REMEDY_DPMA_RE_ESTABLISHMENT],
    legalSource: [
        { cite: '§ 44 PatG', url: 'https://www.gesetze-im-internet.de/patg/__44.html' },
        PATG_123_SOURCE,
        ...DPMA_BASE_SOURCES,
    ],
});
/** § 45 PatG: examiner-set office action reply period (2–8 months, extendable from unrolled base). */
export const dpmaPatg45OfficeActionV1 = defineDpmaPeriodRule({
    id: 'dpma.patg-45.office-action',
    version: 1,
    trigger: [parseEventCode('DPMA:OA')],
    effectiveFrom: PATG_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    setPeriod: { minMonths: 2, maxMonths: 8, cite: '§ 45 PatG' },
    provisionalOnMissingCalendar: true,
    periodCite: '§ 45 PatG',
    remedies: [REMEDY_DPMA_FURTHER_PROCESSING],
    legalSource: [
        { cite: '§ 45 PatG', url: 'https://www.gesetze-im-internet.de/patg/__45.html' },
        { cite: '§ 123a PatG', url: 'https://www.gesetze-im-internet.de/patg/__123a.html' },
        ...DPMA_BASE_SOURCES,
    ],
});
/** § 59 Abs. 1 PatG: 9-month opposition period from publication of grant in the Patentblatt. */
export const dpmaPatg59OppositionV1 = defineDpmaPeriodRule({
    id: 'dpma.patg-59.opposition',
    version: 1,
    trigger: [parseEventCode('DPMA:GRANT')],
    effectiveFrom: PATG_59_NINE_MONTHS_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 9,
    provisionalOnMissingCalendar: true,
    periodCite: '§ 59 Abs. 1 PatG',
    legalSource: [
        { cite: '§ 59 PatG', url: 'https://www.gesetze-im-internet.de/patg/__59.html' },
        ...DPMA_BASE_SOURCES,
    ],
});
/** § 73 Abs. 2 PatG: 1-month appeal period to the Bundespatentgericht (BPatG) from decision service. */
export const dpmaPatg73AppealBpatgV1 = defineDpmaPeriodRule({
    id: 'dpma.patg-73.appeal-bpatg',
    version: 1,
    trigger: [parseEventCode('DPMA:DECISION')],
    effectiveFrom: PATG_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 1,
    provisionalOnMissingCalendar: true,
    periodCite: '§ 73 Abs. 2 PatG',
    remedies: [REMEDY_DPMA_RE_ESTABLISHMENT],
    legalSource: [
        { cite: '§ 73 PatG', url: 'https://www.gesetze-im-internet.de/patg/__73.html' },
        PATG_123_SOURCE,
        ...DPMA_BASE_SOURCES,
    ],
});
/**
 * Art. III § 4 / § 31 IntPatÜG: 31-month German national phase entry from the priority or PCT
 * filing date (extended from 30 to 31 months effective 1 May 2022 under 2. PatModG).
 */
export const dpmaIntpatueg31DeNationalPhaseV1 = defineDpmaPeriodRule({
    id: 'dpma.intpatueg-31.de-national-phase',
    version: 1,
    trigger: [parseEventCode('DPMA:PCT-ENTRY')],
    effectiveFrom: INTPATUEG_31M_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 31,
    provisionalOnMissingCalendar: true,
    periodCite: 'Art. III § 4 / § 31 IntPatÜG',
    remedies: [REMEDY_DPMA_RE_ESTABLISHMENT],
    legalSource: [
        { cite: 'Art. III § 4 IntPatÜG', url: 'https://www.gesetze-im-internet.de/intpat_g/art_3___4.html' },
        PATG_123_SOURCE,
        ...DPMA_BASE_SOURCES,
    ],
});
/** § 5 Abs. 1 Satz 3 GebrMG: utility model branch-off within 2 months after the end of the triggering month. */
export const dpmaGebrmg5UtilityModelBranchoffV1 = defineDpmaPeriodRule({
    id: 'dpma.gebrmg-5.utility-model-branchoff',
    version: 1,
    replacedBy: { id: 'dpma.gebrmg-5.utility-model-branchoff', version: 2 },
    trigger: [parseEventCode('DPMA:BRANCHOFF-TRIGGER')],
    effectiveFrom: PATG_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 2,
    endOfMonth: true,
    provisionalOnMissingCalendar: true,
    periodCite: '§ 5 Abs. 1 Satz 3 GebrMG',
    legalSource: [
        { cite: '§ 5 GebrMG', url: 'https://www.gesetze-im-internet.de/gebrmg/__5.html' },
        ...DPMA_BASE_SOURCES,
    ],
});
/** The 8 v1 DPMA prosecution rules. */
export const dpmaProsecutionRules = [
    dpmaPatg41PriorityYearV1,
    dpmaPatg40InternalPriorityV1,
    dpmaPatg44ExamRequestV1,
    dpmaPatg45OfficeActionV1,
    dpmaPatg59OppositionV1,
    dpmaPatg73AppealBpatgV1,
    dpmaIntpatueg31DeNationalPhaseV1,
    dpmaGebrmg5UtilityModelBranchoffV1,
];
