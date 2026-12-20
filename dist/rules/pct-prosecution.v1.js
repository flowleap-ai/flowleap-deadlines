import { parseLocalDate } from '../date.js';
import { parseEventCode } from '../rule.js';
import { definePctPeriodRule } from './factories.js';
const PCT_BASE_FROM = parseLocalDate('2000-01-01');
const PCT_30M_FROM = parseLocalDate('2002-04-01');
const PCT_R54BIS_FROM = parseLocalDate('2004-01-01');
const PCT_R80_SOURCE = { cite: 'Rule 80 PCT', url: 'https://www.wipo.int/pct/en/texts/rules/r80.html' };
/** Article 8 PCT & Article 4C Paris Convention: 12-month priority year for filing a PCT application. */
export const pctA8PriorityYearV1 = definePctPeriodRule({
    id: 'pct.a8.priority-year',
    version: 1,
    replacedBy: { id: 'pct.a8.priority-year', version: 2 },
    trigger: [parseEventCode('PCT:PRIORITY')],
    effectiveFrom: PCT_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 12,
    provisionalOnMissingCalendar: true,
    periodCite: 'Article 8 PCT; Article 4C Paris Convention',
    legalSource: [
        { cite: 'Article 8 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a8.html' },
        { cite: 'Article 4C Paris Convention', url: 'https://www.wipo.int/wipolex/en/text/288514' },
        PCT_R80_SOURCE,
    ],
});
/**
 * Article 19 PCT & Rule 46.1 PCT: amendments to the claims expire on the later of 2 months from
 * transmittal of the international search report (`documentDate`) or 16 months from the priority
 * date (`secondaryDate`).
 */
export const pctA19AmendmentsV1 = definePctPeriodRule({
    id: 'pct.a19.amendments',
    version: 1,
    trigger: [parseEventCode('PCT:ISR')],
    effectiveFrom: PCT_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    provisionalOnMissingCalendar: true,
    periodCite: 'Article 19 PCT; Rule 46.1 PCT',
    laterOf: {
        primaryMonths: 2,
        primaryCite: 'Rule 46.1 PCT (2 months from transmittal of ISR)',
        secondaryMonths: 16,
        secondaryCite: 'Rule 46.1 PCT (16 months from priority date)',
    },
    legalSource: [
        { cite: 'Article 19 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a19.html' },
        { cite: 'Rule 46 PCT', url: 'https://www.wipo.int/pct/en/texts/rules/r46.html' },
        PCT_R80_SOURCE,
    ],
});
/**
 * Article 31 PCT & Rule 54bis.1(a) PCT: Chapter II demand for international preliminary examination
 * expires on the later of 3 months from transmittal of the ISR and written opinion (`documentDate`)
 * or 22 months from the priority date (`secondaryDate`).
 */
export const pctCh2DemandV1 = definePctPeriodRule({
    id: 'pct.ch2.demand',
    version: 1,
    replacedBy: { id: 'pct.ch2.demand', version: 2 },
    trigger: [parseEventCode('PCT:ISR')],
    effectiveFrom: PCT_R54BIS_FROM,
    effectiveTo: null,
    reviewedBy: null,
    provisionalOnMissingCalendar: true,
    periodCite: 'Article 31 PCT; Rule 54bis.1(a) PCT',
    laterOf: {
        primaryMonths: 3,
        primaryCite: 'Rule 54bis.1(a) PCT (3 months from transmittal of ISR and written opinion)',
        secondaryMonths: 22,
        secondaryCite: 'Rule 54bis.1(a) PCT (22 months from priority date)',
    },
    legalSource: [
        { cite: 'Article 31 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a31.html' },
        { cite: 'Rule 54bis PCT', url: 'https://www.wipo.int/pct/en/texts/rules/r54bis.html' },
        PCT_R80_SOURCE,
    ],
});
/** Articles 22(1) & 39(1)(a) PCT: general 30-month national/regional phase entry from priority date. */
export const pctA22_39NationalPhaseV1 = definePctPeriodRule({
    id: 'pct.a22-39.national-phase',
    version: 1,
    replacedBy: { id: 'pct.a22-39.national-phase', version: 2 },
    trigger: [parseEventCode('PCT:PRIORITY')],
    effectiveFrom: PCT_30M_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 30,
    provisionalOnMissingCalendar: true,
    periodCite: 'Articles 22(1) & 39(1)(a) PCT',
    staticNotes: [
        {
            kind: 'info',
            cite: 'Rule 159(1) EPC; Art. III § 4 / § 31 IntPatÜG',
            text: 'The general PCT national/regional phase time limit is 30 months from the priority date. Several offices allow 31 months, including the EPO (Rule 159(1) EPC) and the DPMA (Art. III § 4 / § 31 IntPatÜG).',
        },
    ],
    legalSource: [
        { cite: 'Article 22 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a22.html' },
        { cite: 'Article 39 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a39.html' },
        PCT_R80_SOURCE,
    ],
});
/** The 4 v1 PCT prosecution rules. */
export const pctProsecutionRules = [
    pctA8PriorityYearV1,
    pctA19AmendmentsV1,
    pctCh2DemandV1,
    pctA22_39NationalPhaseV1,
];
