import { parseLocalDate } from '../date.ts';
import { parseEventCode } from '../rule.ts';
import type { Rule, RuleId } from '../types.ts';
import { defineDpmaPeriodRule } from './factories.ts';

// Version 2 of one DPMA rule. Version 1 did not have the limit of ten years, so it could give a day
// later than the true last day (docs/verification/2026-12-19-f58-prosecution-pack-v1.md). Version 1
// stays, marked `replacedBy`.

const PATG_BASE_FROM = parseLocalDate('2000-01-01');

/**
 * § 5 Abs. 1 Satz 3 GebrMG: the branch-off of a utility model, by the end of two months after the end of
 * the month in which the patent application was settled or the opposition proceedings ended
 * (`documentDate`), but no later than ten years after the filing date of the patent application
 * (`secondaryDate`).
 */
export const dpmaGebrmg5UtilityModelBranchoffV2 = defineDpmaPeriodRule({
  id: 'dpma.gebrmg-5.utility-model-branchoff' as RuleId,
  version: 2,
  trigger: [parseEventCode('DPMA:BRANCHOFF-TRIGGER')],
  effectiveFrom: PATG_BASE_FROM,
  effectiveTo: null,
  reviewedBy: null,
  months: 2,
  endOfMonth: true,
  provisionalOnMissingCalendar: true,
  periodCite: '§ 5 Abs. 1 Satz 3 GebrMG',
  limit: {
    years: 10,
    cite: '§ 5 Abs. 1 Satz 3 GebrMG: ten years from the filing date of the patent application; § 187 Abs. 1 BGB; § 188 Abs. 2 Alt. 1 BGB',
    from: 'the filing date of the patent application',
  },
  legalSource: [
    { cite: '§ 5 GebrMG', url: 'https://www.gesetze-im-internet.de/gebrmg/__5.html' },
    { cite: '§ 187 BGB', url: 'https://www.gesetze-im-internet.de/bgb/__187.html' },
    { cite: '§ 188 BGB', url: 'https://www.gesetze-im-internet.de/bgb/__188.html' },
    { cite: '§ 193 BGB', url: 'https://www.gesetze-im-internet.de/bgb/__193.html' },
    { cite: '§ 222 ZPO', url: 'https://www.gesetze-im-internet.de/zpo/__222.html' },
  ],
});

/** Version 2 of one DPMA prosecution rule. */
export const dpmaProsecutionRulesV2: readonly Rule[] = [dpmaGebrmg5UtilityModelBranchoffV2];
