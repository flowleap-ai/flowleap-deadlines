import { parseLocalDate } from '../date.js';
import { defineNationalRule, epcArt141, oneSurcharge, sixMonthsSafe } from './national.js';
const CPI = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-02-10;30';
/**
 * Italy: the renewal fees of a European patent paid to UIBM (art. 227(8) Codice della proprietà industriale),
 * from the 5th year. Due in advance within the month of the date of filing (art. 227(1) CPI; art. 38(1) D.M.
 * 33/2010); no limit on early payment (art. 227(6) CPI); six months of grace with the late fee of EUR 100
 * (art. 227(4) CPI; UIBM); else the patent lapses (art. 75 CPI).
 */
export const epRenewalItV1 = defineNationalRule({
    id: 'ep.renewal.it',
    version: 1,
    state: 'IT',
    effectiveFrom: parseLocalDate('2026-01-01'),
    legalSource: [
        { cite: 'Codice della proprietà industriale, art. 75, 227', url: `${CPI}~art227` },
        { cite: 'Regolamento di attuazione, D.M. 13 gennaio 2010, n. 33, art. 3, 38', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:ministero.sviluppo.economico:decreto:2010-01-13;33~art38' },
        { cite: 'UIBM, Mantenere un brevetto', url: 'https://uibm.mise.gov.it/index.php/it/brevetti/vita-di-un-brevetto/mantenere-un-brevetto' },
        { cite: 'National law relating to the EPC, VI.A, Italy (2026)', url: 'https://www.epo.org/en/legal/national-law/2026/via/it.html' },
        { cite: 'Article 141 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a141.html' },
    ],
    basis: 'art. 227(8) Codice della proprietà industriale',
    owed: (year) => year >= 5,
    dueCite: 'art. 227(1) CPI; art. 38(1) D.M. 33/2010: within the month that corresponds to the month of filing',
    earliest: (_due, mention) => ({ date: mention, cite: 'art. 227(6) CPI: several annual fees may be paid in advance; the library takes the mention of grant' }),
    free: () => null,
    art141: epcArt141,
    grace: (due) => sixMonthsSafe(due, 'art. 227(4) and (5) CPI: in the six months after the due date with the late fee; else the patent lapses (art. 75 CPI)', 'art. 227(4) CPI'),
    surcharges: (_due, last, graceEnd) => oneSurcharge(last, graceEnd, { kind: 'fixed', currency: 'EUR', amount: 100 }, 'art. 227(4) CPI; diritto di mora EUR 100 (UIBM; National law relating to the EPC, VI.A, Italy)'),
    closedDay: 'art. 3(1) D.M. 33/2010',
});
