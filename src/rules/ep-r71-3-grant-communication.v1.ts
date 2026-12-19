import { parseLocalDate } from '../date.ts';
import { parseEventCode } from '../rule.ts';
import type { RuleId } from '../types.ts';
import { defineEpoPeriodRule } from './factories.ts';

/**
 * Rule 71(3) EPC: the communication of the text intended for grant sets a period of four months to
 * pay the fee for grant and publishing and to file the translations of the claims.
 */
export const epR71_3GrantCommunicationV1 = defineEpoPeriodRule({
  id: 'ep.r71-3.grant-communication' as RuleId,
  version: 1,
  trigger: [parseEventCode('EPO:R71(3)')],
  effectiveFrom: parseLocalDate('2023-11-01'),
  effectiveTo: null,
  reviewedBy: null,
  months: 4,
  periodCite: 'Rule 71(3) EPC',
  legalSource: [
    { cite: 'Rule 71 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r71.html' },
    { cite: 'Rule 126 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r126.html' },
    { cite: 'Rule 127 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r127.html' },
    { cite: 'Rule 131 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r131.html' },
    { cite: 'Rule 134 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r134.html' },
    { cite: 'OJ EPO 2022, A101', url: 'https://www.epo.org/en/legal/official-journal/2022/11/a101' },
    { cite: 'OJ EPO 2023, A29', url: 'https://www.epo.org/en/legal/official-journal/2023/03/a29' },
  ],
});
