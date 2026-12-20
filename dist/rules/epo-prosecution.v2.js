import { addDays, parseLocalDate } from '../date.js';
import { defineRule, parseEventCode } from '../rule.js';
import { defineEpoPeriodRule } from './factories.js';
// Version 2 of three EPO rules. Version 1 could give a day later than the true last day
// (docs/verification/2026-12-19-f58-prosecution-pack-v1.md). Version 1 stays, marked `replacedBy`.
const EPO_DELIVERY_2023 = parseLocalDate('2023-11-01');
/**
 * The current Rule 36(1) EPC applies to a divisional application filed on or after 1 April 2014 (CA/D 15/13,
 * Article 2, OJ EPO 2013, 501). The last day is the day before the mention, so the first mention is 2 April 2014.
 */
const R36_PENDING_ONLY = parseLocalDate('2014-04-02');
const REMEDY_FURTHER_PROCESSING = 'ep.r135.further-processing';
/** The mention of the publication of the European search report in the European Patent Bulletin. */
const BULLETIN_MENTION = parseEventCode('EPO:ESR-PUB');
/** The communication under Rules 70(2) and 70a(2) EPC after a supplementary European search (Euro-PCT). */
const EURO_PCT_COMMUNICATION = parseEventCode('EPO:R70(2)-EURO-PCT');
const GUIDELINES = 'https://www.epo.org/en/legal/guidelines-epc/2026';
const SHARED_SOURCES = [
    { cite: 'Rule 70 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r70.html' },
    { cite: 'Rule 135 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r135.html' },
    { cite: 'Rule 126 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r126.html' },
    { cite: 'Rule 127 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r127.html' },
    { cite: 'Rule 131 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r131.html' },
    { cite: 'Rule 134 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r134.html' },
    { cite: 'OJ EPO 2022, A101', url: 'https://www.epo.org/en/legal/official-journal/2022/11/a101' },
    { cite: 'OJ EPO 2023, A29', url: 'https://www.epo.org/en/legal/official-journal/2023/03/a29' },
    { cite: 'Guidelines C-II, 1.1', url: `${GUIDELINES}/c_ii_1_1.html` },
    { cite: 'Guidelines C-II, 1.2', url: `${GUIDELINES}/c_ii_1_2.html` },
];
/**
 * Rule 70(2) EPC: the applicant who requested examination before the search report confirms the wish to
 * proceed. Six months from the Bulletin mention of the search report; for a Euro-PCT application with a
 * supplementary European search, six months from the notification of the communication.
 */
export const epR70_2ConfirmProceedV2 = defineEpoPeriodRule({
    id: 'ep.r70-2.confirm-proceed',
    version: 2,
    trigger: [BULLETIN_MENTION, EURO_PCT_COMMUNICATION],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 6,
    delivery: [EURO_PCT_COMMUNICATION],
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 70(2) EPC',
    remedies: [REMEDY_FURTHER_PROCESSING],
    staticNotes: [
        {
            kind: 'info',
            cite: 'Rule 70(2) EPC; Guidelines C-II, 1.1; Guidelines C-II, 1.2',
            text: 'For a European application that is not a Euro-PCT application, the six months count from the mention of the publication of the European search report in the European Patent Bulletin (event EPO:ESR-PUB), not from the invitation. Only for a Euro-PCT application with a supplementary European search do they count from the notification of the communication under Rule 70(2) EPC (event EPO:R70(2)-EURO-PCT). Do not use the event EPO:ESR-PUB for a Euro-PCT application.',
        },
    ],
    legalSource: SHARED_SOURCES,
});
/**
 * Rule 70a EPC: the reply to the search opinion. The period of Rule 70a(1) is the period of Rule 70(1):
 * six months from the Bulletin mention of the search report. For a Euro-PCT application with a
 * supplementary European search, six months from the notification of the communication (Rule 70a(2)).
 */
export const epR70aEesrReplyV2 = defineEpoPeriodRule({
    id: 'ep.r70a.eesr-reply',
    version: 2,
    trigger: [BULLETIN_MENTION, EURO_PCT_COMMUNICATION],
    effectiveFrom: EPO_DELIVERY_2023,
    effectiveTo: null,
    reviewedBy: null,
    months: 6,
    delivery: [EURO_PCT_COMMUNICATION],
    provisionalOnMissingCalendar: true,
    periodCite: 'Rule 70a EPC; Rule 70 EPC',
    remedies: [REMEDY_FURTHER_PROCESSING],
    staticNotes: [
        {
            kind: 'info',
            cite: 'Rule 70a(1) EPC; Rule 70a(2) EPC; Guidelines C-II, 3.3; Guidelines A-XIV, 5.2',
            text: 'For a European application that is not a Euro-PCT application, the period of Rule 70a(1) EPC is the period of Rule 70(1) EPC: six months from the mention of the publication of the European search report in the European Patent Bulletin (event EPO:ESR-PUB). The communication under Rule 69(1) and Rule 70a(1) EPC comes later and does not start the period. Only for a Euro-PCT application with a supplementary European search do the six months count from the notification of the communication under Rules 70(2) and 70a(2) EPC (event EPO:R70(2)-EURO-PCT). Do not use the event EPO:ESR-PUB for a Euro-PCT application.',
        },
    ],
    legalSource: [
        { cite: 'Rule 70a EPC', url: 'https://www.epo.org/en/legal/epc/2020/r70a.html' },
        ...SHARED_SOURCES,
        { cite: 'Guidelines C-II, 3.3', url: `${GUIDELINES}/c_ii_3_3.html` },
        { cite: 'Guidelines A-XIV, 5.2', url: `${GUIDELINES}/a_xiv_5_2.html` },
    ],
});
const R36_NOTE = {
    kind: 'info',
    cite: 'Rule 36(1) EPC; Guidelines A-IV, 1.1.1',
    text: 'The document date is the date on which the European Patent Bulletin mentions the grant. A divisional application filed on that date or later is not valid. Rule 134 EPC does not move the day, and further processing and re-establishment of rights are not available. The pendency ends earlier when the application is refused, withdrawn or deemed to be withdrawn, and a divisional application cannot be filed while the proceedings are stayed under Rule 14(1) EPC.',
};
/**
 * Rule 36(1) EPC: a divisional application can be filed while the earlier application is pending. The
 * last day is the day before the Bulletin mentions the grant. The document date is the date of that
 * mention. No closed day moves the last day, and the law has no remedy.
 */
export const epR36DivisionalWindowV2 = defineRule({
    id: 'ep.r36.divisional-window',
    version: 2,
    office: 'EPO',
    trigger: [parseEventCode('EPO:GRANT')],
    effectiveFrom: R36_PENDING_ONLY,
    effectiveTo: null,
    reviewedBy: null,
    legalSource: [
        { cite: 'Rule 36 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r36.html' },
        { cite: 'Article 76 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a76.html' },
        { cite: 'Guidelines A-IV, 1.1.1', url: `${GUIDELINES}/a_iv_1_1_1.html` },
        { cite: 'OJ EPO 2013, 501 (CA/D 15/13)', url: 'https://www.epo.org/en/legal/official-journal/2013/11/p501' },
    ],
    due({ documentDate }) {
        const last = addDays(documentDate, -1);
        return {
            due: last,
            trace: [
                {
                    op: 'day-before',
                    from: documentDate,
                    to: last,
                    cite: 'Rule 36(1) EPC; Guidelines A-IV, 1.1.1: the application is pending up to, but not on, the date of the mention of the grant',
                },
            ],
            notes: [R36_NOTE],
            remedies: [],
        };
    },
});
/** Version 2 of three EPO prosecution rules. */
export const epoProsecutionRulesV2 = [epR70_2ConfirmProceedV2, epR70aEesrReplyV2, epR36DivisionalWindowV2];
