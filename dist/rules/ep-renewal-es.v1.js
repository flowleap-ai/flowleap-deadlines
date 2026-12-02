import { addDays, endOfMonth, parseLocalDate } from '../date.js';
import { defineNationalRule, epcArt141 } from './national.js';
const LEY = 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-8328';
const CITE_SURCHARGE = 'art. 185(1) Ley 24/2015 de Patentes';
/**
 * Spain: the renewal fees of a European patent paid to the OEPM (art. 161 Ley 24/2015). Due on the last day of
 * the month of the anniversary (art. 184(2)); no payment before it (OEPM); without the surcharge within the
 * three calendar months after the due date (art. 184(3); art. 68(1) Real Decreto 316/2017); then 25 % in the
 * next three months and 50 % in the three after them (art. 185(1)); else the patent lapses (art. 108).
 */
export const epRenewalEsV1 = defineNationalRule({
    id: 'ep.renewal.es',
    version: 1,
    state: 'ES',
    effectiveFrom: parseLocalDate('2026-01-01'),
    legalSource: [
        { cite: 'Ley 24/2015 de Patentes, art. 108, 161, 184, 185', url: LEY },
        { cite: 'Real Decreto 316/2017, art. 68', url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2017-3550' },
        { cite: 'Ley 39/2015, art. 30', url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565' },
        { cite: 'OEPM, Instrucciones pago tasas (2021-04-23)', url: 'https://www.oepm.es/export/sites/oepm/comun/documentos_relacionados/Tasas/Instrucciones_pago_tasas.pdf' },
        { cite: 'National law relating to the EPC, VI.A, Spain (2026)', url: 'https://www.epo.org/en/legal/national-law/2026/via/es.html' },
        { cite: 'Article 141 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a141.html' },
    ],
    basis: 'art. 161 Ley 24/2015 de Patentes',
    owed: (year) => year >= 3,
    dueCite: 'art. 184(2) Ley 24/2015: the last day of the month of the anniversary of the date of filing',
    earliest: (due) => ({
        date: addDays(due, 1),
        cite: 'Ley 24/2015, preamble, and OEPM: no payment before the due date; National law relating to the EPC, VI.A, Spain, 2(c): the day after the due date (the library takes the later day)',
    }),
    free: (due) => ({ date: endOfMonth(due, 3), cite: 'art. 184(3) Ley 24/2015; art. 68(1) Real Decreto 316/2017: within the three calendar months after the due date' }),
    art141: epcArt141,
    grace: (due) => ({
        from: endOfMonth(due, 3),
        date: endOfMonth(due, 9),
        cite: 'art. 185(1) Ley 24/2015: six months after the three months, with the surcharge; else the patent lapses (art. 108). Art. 184(3) also allows a regularisation with an extra fee until the next due date; the library keeps the end of the six months',
        notes: [],
    }),
    surcharges: (due) => [
        { from: addDays(endOfMonth(due, 3), 1), to: endOfMonth(due, 6), amount: { kind: 'percent-of-fee', percent: 25 }, cite: `${CITE_SURCHARGE}: 25 % within the first three months` },
        { from: addDays(endOfMonth(due, 6), 1), to: endOfMonth(due, 9), amount: { kind: 'percent-of-fee', percent: 50 }, cite: `${CITE_SURCHARGE}: 50 % within the next three months` },
    ],
    closedDay: 'art. 30(5) Ley 39/2015 and Disposición adicional segunda, 3, Ley 24/2015',
});
