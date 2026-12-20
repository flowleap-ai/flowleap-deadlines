import { parseLocalDate } from '../date.js';
import { parseEventCode } from '../rule.js';
import { definePctPeriodRule } from './factories.js';
// Version 2 of three PCT rules. Version 1 moved a closed day on the calendar of the International Bureau,
// but these documents go to another office, and Rule 80.5 PCT reads the closed days of that office
// (docs/verification/2026-12-19-f58-prosecution-pack-v1.md). Version 2 does not move the day and says
// so in a note: the day is the earliest of the days that an office can give. Version 1 stays, marked
// `replacedBy`.
const PCT_BASE_FROM = parseLocalDate('2000-01-01');
const PCT_30M_FROM = parseLocalDate('2002-04-01');
const PCT_R54BIS_FROM = parseLocalDate('2004-01-01');
const PCT_R80_SOURCE = { cite: 'Rule 80 PCT', url: 'https://www.wipo.int/pct/en/texts/rules/r80.html' };
const START_CITE = 'Rule 80.2 PCT';
/** Article 4C Paris Convention and Rule 2.4 PCT: the priority period of twelve months for an international application. */
export const pctA8PriorityYearV2 = definePctPeriodRule({
    id: 'pct.a8.priority-year',
    version: 2,
    trigger: [parseEventCode('PCT:PRIORITY')],
    effectiveFrom: PCT_BASE_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 12,
    closure: 'none',
    startCite: START_CITE,
    periodCite: 'Article 4C(1) Paris Convention; Rule 2.4(a) PCT',
    staticNotes: [
        {
            kind: 'info',
            cite: 'Rule 2.4(b) PCT; Rule 80.5 PCT; Article 4C(3) Paris Convention',
            text: 'The day given is the last day of the twelve months, with no extension for a closed day. When the receiving Office is not open on that day, the period ends on its next open day. The library does not know the receiving Office and does not move the day.',
        },
    ],
    legalSource: [
        { cite: 'Article 4C Paris Convention', url: 'https://www.wipo.int/wipolex/en/text/288514' },
        { cite: 'Rule 2 PCT', url: 'https://www.wipo.int/pct/en/texts/rules/r2.html' },
        { cite: 'Article 8 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a8.html' },
        PCT_R80_SOURCE,
    ],
});
/**
 * Article 31 PCT and Rule 54bis.1(a) PCT: the demand for international preliminary examination, by the
 * later of 3 months from the transmittal of the search report and written opinion (`documentDate`) and
 * 22 months from the priority date (`secondaryDate`). The demand goes to the competent Authority.
 */
export const pctCh2DemandV2 = definePctPeriodRule({
    id: 'pct.ch2.demand',
    version: 2,
    trigger: [parseEventCode('PCT:ISR')],
    effectiveFrom: PCT_R54BIS_FROM,
    effectiveTo: null,
    reviewedBy: null,
    closure: 'none',
    startCite: START_CITE,
    periodCite: 'Article 31 PCT; Rule 54bis.1(a) PCT',
    laterOf: {
        primaryMonths: 3,
        primaryCite: 'Rule 54bis.1(a)(i) PCT (3 months from the transmittal of the international search report, or of the declaration of Article 17(2)(a), and of the written opinion)',
        secondaryMonths: 22,
        secondaryCite: 'Rule 54bis.1(a)(ii) PCT (22 months from the priority date)',
    },
    staticNotes: [
        {
            kind: 'info',
            cite: 'Article 31(6)(a) PCT; Rule 80.5 PCT; Rule 54bis.1(b) PCT',
            text: 'The day given has no extension for a closed day. When the competent International Preliminary Examining Authority is not open on that day, the period ends on its next open day. The library does not know the Authority and does not move the day. A demand made after the period is considered as if it had not been submitted.',
        },
    ],
    legalSource: [
        { cite: 'Article 31 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a31.html' },
        { cite: 'Rule 54bis PCT', url: 'https://www.wipo.int/pct/en/texts/rules/r54bis.html' },
        PCT_R80_SOURCE,
    ],
});
/** Articles 22(1) and 39(1)(a) PCT: the 30 months from the priority date for the entry into the national phase. */
export const pctA22_39NationalPhaseV2 = definePctPeriodRule({
    id: 'pct.a22-39.national-phase',
    version: 2,
    trigger: [parseEventCode('PCT:PRIORITY')],
    effectiveFrom: PCT_30M_FROM,
    effectiveTo: null,
    reviewedBy: null,
    months: 30,
    closure: 'none',
    startCite: START_CITE,
    periodCite: 'Articles 22(1) and 39(1)(a) PCT',
    staticNotes: [
        {
            kind: 'info',
            cite: 'Rule 80.5 PCT',
            text: 'The day given is the last day of the 30 months, with no extension for a closed day. When a designated or elected Office is not open on that day, the period ends on its next open day. The library does not know the Office and does not move the day.',
        },
        {
            kind: 'info',
            cite: 'Article 22(3) PCT; Article 39(1)(b) PCT; Rule 159(1) EPC; Art. III § 4 Abs. 2 IntPatÜbkG',
            text: 'A national law can fix a later time limit. The EPO (Rule 159(1) EPC) and the DPMA (Art. III § 4 Abs. 2 IntPatÜbkG) give 31 months.',
        },
        {
            kind: 'info',
            cite: "Article 22(1) PCT, Editor's Note; Article 39(1)(a) PCT; WIPO, Reservations, Declarations, Notifications and Incompatibilities",
            text: 'The time limit of 20 months that was in force until 31 March 2002 still applies for a designated Office that has not withdrawn its notification of incompatibility, unless the applicant elected that State before the end of the 19th month. On 3 September 2026 the list of WIPO named Luxembourg and the United Republic of Tanzania. For the national Office of such a State the day given here is too late.',
        },
    ],
    legalSource: [
        { cite: 'Article 22 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a22.html' },
        { cite: 'Article 39 PCT', url: 'https://www.wipo.int/pct/en/texts/articles/a39.html' },
        { cite: 'WIPO, Reservations, Declarations, Notifications and Incompatibilities', url: 'https://www.wipo.int/en/web/pct-system/texts/reservations/res_incomp' },
        { cite: 'Rule 159 EPC', url: 'https://www.epo.org/en/legal/epc/2020/r159.html' },
        { cite: 'Art. III § 4 IntPatÜbkG', url: 'https://www.gesetze-im-internet.de/intpat_bkg/art_iii__4.html' },
        PCT_R80_SOURCE,
    ],
});
/** Version 2 of three PCT prosecution rules. */
export const pctProsecutionRulesV2 = [pctA8PriorityYearV2, pctCh2DemandV2, pctA22_39NationalPhaseV2];
