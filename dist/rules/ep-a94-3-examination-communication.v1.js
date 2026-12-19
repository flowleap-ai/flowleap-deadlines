import { parseLocalDate } from '../date.js';
import { parseEventCode } from '../rule.js';
import { defineEpoPeriodRule } from './factories.js';
/**
 * Article 94(3) EPC with Rule 71(1) EPC: the communication of the examining division invites the
 * applicant to reply within a period that the communication specifies. Rule 132(2) EPC limits that
 * period to two to four months, in certain circumstances up to six months. The caller reads the
 * period from the communication and gives it as `periodMonths`.
 */
export const epA94_3ExaminationCommunicationV1 = defineEpoPeriodRule({
    id: 'ep.a94-3.examination-communication',
    version: 1,
    trigger: [parseEventCode('EPO:A94(3)')],
    effectiveFrom: parseLocalDate('2023-11-01'),
    effectiveTo: null,
    reviewedBy: null,
    setPeriod: { minMonths: 2, maxMonths: 6, cite: 'Rule 132(2) EPC' },
    periodCite: 'Article 94(3) EPC; Rule 71(1) EPC',
    legalSource: [
        { cite: 'Article 94 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a94.html' },
        { cite: 'Rule 71 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r71.html' },
        { cite: 'Rule 126 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r126.html' },
        { cite: 'Rule 127 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r127.html' },
        { cite: 'Rule 131 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r131.html' },
        { cite: 'Rule 132 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r132.html' },
        { cite: 'Rule 134 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r134.html' },
        { cite: 'OJ EPO 2022, A101', url: 'https://www.epo.org/en/legal/official-journal/2022/11/a101' },
        { cite: 'OJ EPO 2023, A29', url: 'https://www.epo.org/en/legal/official-journal/2023/03/a29' },
        { cite: 'Guidelines E-VIII, 1.2', url: 'https://www.epo.org/en/legal/guidelines-epc/2026/e_viii_1_2.html' },
    ],
});
