import { parseLocalDate } from '../date.js';
import { parseEventCode } from '../rule.js';
import { defineEpoPeriodRule } from './factories.js';
const EPC_2000 = parseLocalDate('2007-12-13');
const EPO_DELIVERY_2023 = parseLocalDate('2023-11-01');
const REMEDY_FURTHER_PROCESSING = 'ep.r135.further-processing';
const REMEDY_RE_ESTABLISHMENT = 'ep.a122.re-establishment';
const EPC_BASE_SOURCES = [
    { cite: 'Rule 131 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r131.html' },
    { cite: 'Rule 134 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r134.html' },
];
const EPC_DELIVERY_SOURCES = [
    { cite: 'Rule 126 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r126.html' },
    { cite: 'Rule 127 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r127.html' },
    ...EPC_BASE_SOURCES,
    { cite: 'OJ EPO 2022, A101', url: 'https://www.epo.org/en/legal/official-journal/2022/11/a101' },
    { cite: 'OJ EPO 2023, A29', url: 'https://www.epo.org/en/legal/official-journal/2023/03/a29' },
];
const R135_SOURCE = { cite: 'Rule 135 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r135.html' };
const A122_SOURCE = { cite: 'Article 122 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a122.html' };
/** Rule 70(1) EPC: request for examination within 6 months of publication of the European search report. */
export const epR70_1ExamRequestV1 = defineEpoPeriodRule({
    id: 'ep.r70-1.exam-request',
    version: 1,
    trigger: [parseEventCode('EPO:ESR-PUB')],
    effectiveFrom: EPC_2000,
    effectiveTo: null,
    reviewedBy: null,
    months: 6,
    delivery: false,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 70(1) EPC',
    remedies: [REMEDY_FURTHER_PROCESSING],
    legalSource: [
        { cite: 'Rule 70 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r70.html' },
        { cite: 'Article 94 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a94.html' },
        R135_SOURCE,
        ...EPC_BASE_SOURCES,
    ],
});
/** Rule 70(2) EPC: confirm desire to proceed with the application within 6 months of the invitation. */
export const epR70_2ConfirmProceedV1 = defineEpoPeriodRule({
    id: 'ep.r70-2.confirm-proceed',
    version: 1,
    replacedBy: { id: 'ep.r70-2.confirm-proceed', version: 2 },
    trigger: [parseEventCode('EPO:R70(2)')],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 6,
    delivery: true,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 70(2) EPC',
    remedies: [REMEDY_FURTHER_PROCESSING],
    legalSource: [
        { cite: 'Rule 70 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r70.html' },
        R135_SOURCE,
        ...EPC_DELIVERY_SOURCES,
    ],
});
/** Rule 70a EPC: reply to the extended European search report / search opinion within 6 months. */
export const epR70aEesrReplyV1 = defineEpoPeriodRule({
    id: 'ep.r70a.eesr-reply',
    version: 1,
    replacedBy: { id: 'ep.r70a.eesr-reply', version: 2 },
    trigger: [parseEventCode('EPO:R70a')],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 6,
    delivery: true,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 70a EPC',
    remedies: [REMEDY_FURTHER_PROCESSING],
    legalSource: [
        { cite: 'Rule 70a EPC', url: 'https://www.epo.org/en/legal/epc/2020/r70a.html' },
        { cite: 'Rule 70 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r70.html' },
        R135_SOURCE,
        ...EPC_DELIVERY_SOURCES,
    ],
});
/** Rules 161 & 162 EPC: Euro-PCT amendment, comment, and claims-fee communication (6 months). */
export const epR161_162EuroPctReplyV1 = defineEpoPeriodRule({
    id: 'ep.r161-162.euro-pct-reply',
    version: 1,
    trigger: [parseEventCode('EPO:R161-162')],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 6,
    delivery: true,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rules 161 & 162 EPC',
    remedies: [REMEDY_FURTHER_PROCESSING],
    legalSource: [
        { cite: 'Rule 161 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r161.html' },
        { cite: 'Rule 162 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r162.html' },
        R135_SOURCE,
        ...EPC_DELIVERY_SOURCES,
    ],
});
/** Rule 159(1) EPC: entry into the European regional phase within 31 months of the priority or filing date. */
export const epR159EuroPctEntryV1 = defineEpoPeriodRule({
    id: 'ep.r159.euro-pct-entry',
    version: 1,
    trigger: [parseEventCode('EPO:PCT-ENTRY')],
    effectiveFrom: EPC_2000,
    effectiveTo: null,
    reviewedBy: null,
    months: 31,
    delivery: false,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 159(1) EPC',
    remedies: [REMEDY_FURTHER_PROCESSING],
    legalSource: [
        { cite: 'Rule 159 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r159.html' },
        R135_SOURCE,
        ...EPC_BASE_SOURCES,
    ],
});
/** Article 87(1) EPC: 12-month priority year from the earliest priority or filing date. */
export const epA87PriorityYearV1 = defineEpoPeriodRule({
    id: 'ep.a87.priority-year',
    version: 1,
    trigger: [parseEventCode('EPO:PRIORITY')],
    effectiveFrom: EPC_2000,
    effectiveTo: null,
    reviewedBy: null,
    months: 12,
    delivery: false,
    provisionalOnMissingCalendar: true,
    periodCite: 'Article 87(1) EPC',
    remedies: [REMEDY_RE_ESTABLISHMENT],
    legalSource: [
        { cite: 'Article 87 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a87.html' },
        A122_SOURCE,
        ...EPC_BASE_SOURCES,
    ],
});
/** Article 99(1) EPC: 9-month opposition period from publication of the mention of grant in the EP Bulletin. */
export const epA99OppositionV1 = defineEpoPeriodRule({
    id: 'ep.a99.opposition',
    version: 1,
    trigger: [parseEventCode('EPO:GRANT')],
    effectiveFrom: EPC_2000,
    effectiveTo: null,
    reviewedBy: null,
    months: 9,
    delivery: false,
    provisionalOnMissingCalendar: true,
    periodCite: 'Article 99(1) EPC',
    legalSource: [
        { cite: 'Article 99 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a99.html' },
        { cite: 'Rule 76 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r76.html' },
        ...EPC_BASE_SOURCES,
    ],
});
/** Article 108 EPC: notice of appeal and appeal fee within 2 months of notification of the decision. */
export const epA108AppealNoticeV1 = defineEpoPeriodRule({
    id: 'ep.a108.appeal-notice',
    version: 1,
    trigger: [parseEventCode('EPO:DECISION')],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 2,
    delivery: true,
    provisionalOnMissingCalendar: true,
    periodCite: 'Article 108 EPC',
    remedies: [REMEDY_RE_ESTABLISHMENT],
    legalSource: [
        { cite: 'Article 108 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a108.html' },
        A122_SOURCE,
        ...EPC_DELIVERY_SOURCES,
    ],
});
/** Article 108 EPC: statement setting out the grounds of appeal within 4 months of notification of the decision. */
export const epA108AppealGroundsV1 = defineEpoPeriodRule({
    id: 'ep.a108.appeal-grounds',
    version: 1,
    trigger: [parseEventCode('EPO:DECISION')],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 4,
    delivery: true,
    provisionalOnMissingCalendar: true,
    periodCite: 'Article 108 EPC',
    remedies: [REMEDY_RE_ESTABLISHMENT],
    legalSource: [
        { cite: 'Article 108 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a108.html' },
        A122_SOURCE,
        ...EPC_DELIVERY_SOURCES,
    ],
});
/** Rule 135(1) EPC: request for further processing within 2 months of a Rule 112(1) loss-of-rights notice. */
export const epR135FurtherProcessingV1 = defineEpoPeriodRule({
    id: 'ep.r135.further-processing',
    version: 1,
    trigger: [parseEventCode('EPO:R112(1)')],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 2,
    delivery: true,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 135(1) EPC',
    remedies: [REMEDY_RE_ESTABLISHMENT],
    legalSource: [
        R135_SOURCE,
        { cite: 'Article 121 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a121.html' },
        { cite: 'Rule 112 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r112.html' },
        A122_SOURCE,
        ...EPC_DELIVERY_SOURCES,
    ],
});
/**
 * Rule 36(1) EPC: operational 4-month divisional-filing window reminder anchored on the Rule 71(3)
 * communication. Legally, a divisional application may be filed while the earlier EP application is
 * still pending, up to the day before publication of the mention of grant in the EP Bulletin.
 */
export const epR36DivisionalWindowV1 = defineEpoPeriodRule({
    id: 'ep.r36.divisional-window',
    version: 1,
    replacedBy: { id: 'ep.r36.divisional-window', version: 2 },
    trigger: [parseEventCode('EPO:R71(3)')],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 4,
    delivery: true,
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 36(1) EPC',
    staticNotes: [
        {
            kind: 'info',
            cite: 'Rule 36(1) EPC; Article 76(1) EPC; G 1/09',
            text: 'Reminder anchored on the Rule 71(3) EPC communication. Legally, a divisional application may be filed while the earlier European patent application is pending, up to the day before publication of the mention of grant in the European Patent Bulletin.',
        },
    ],
    legalSource: [
        { cite: 'Rule 36 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r36.html' },
        { cite: 'Article 76 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a76.html' },
        { cite: 'Rule 71 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r71.html' },
        ...EPC_DELIVERY_SOURCES,
    ],
});
/** The 11 new v1 EPO prosecution rules (alongside `ep.r71-3.grant-communication` and `ep.a94-3.examination-communication`). */
export const epoProsecutionRules = [
    epR70_1ExamRequestV1,
    epR70_2ConfirmProceedV1,
    epR70aEesrReplyV1,
    epR161_162EuroPctReplyV1,
    epR159EuroPctEntryV1,
    epA87PriorityYearV1,
    epA99OppositionV1,
    epA108AppealNoticeV1,
    epA108AppealGroundsV1,
    epR135FurtherProcessingV1,
    epR36DivisionalWindowV1,
];
