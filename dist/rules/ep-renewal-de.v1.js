import { endOfMonth, parseLocalDate } from '../date.js';
import { defineNationalRule, epcArt141, oneSurcharge } from './national.js';
const PATKOSTG = 'https://www.gesetze-im-internet.de/patkostg/BJNR365610001.html';
/**
 * Germany: the renewal fees of a European patent paid to the DPMA (Art. II § 7(1) IntPatÜbkG, § 17 PatG).
 * Due on the last day of the month of the anniversary (§ 3(2) PatKostG); paid at the earliest one year before
 * (§ 5(2) PatKostG); without the surcharge to the end of the second month after the due date, with the
 * surcharge of EUR 50 to the end of the sixth month (§ 7(1) PatKostG); else the patent lapses (§ 20(1) No. 2 PatG).
 */
export const epRenewalDeV1 = defineNationalRule({
    id: 'ep.renewal.de',
    version: 1,
    state: 'DE',
    effectiveFrom: parseLocalDate('2026-01-01'),
    legalSource: [
        { cite: 'Art. II § 7 IntPatÜbkG', url: 'https://www.gesetze-im-internet.de/intpat_bkg/BJNR206499976.html' },
        { cite: '§ 17, § 20 PatG', url: 'https://www.gesetze-im-internet.de/patg/BJNR201170936.html' },
        { cite: '§§ 3, 5, 7 PatKostG and Gebührenverzeichnis', url: PATKOSTG },
        { cite: '§ 193 BGB', url: 'https://www.gesetze-im-internet.de/bgb/__193.html' },
        { cite: '§ 18a DPMAV', url: 'https://www.gesetze-im-internet.de/dpmav_2004/__18a.html' },
        { cite: 'DPMA, Gebühren für Patente', url: 'https://www.dpma.de/service/gebuehren/gebuehren-fuer-patente' },
        { cite: 'National law relating to the EPC, VI.A, Germany (2026)', url: 'https://www.epo.org/en/legal/national-law/2026/via/de.html' },
        { cite: 'Article 141 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a141.html' },
    ],
    basis: 'Art. II § 7(1) IntPatÜbkG; § 17 PatG',
    owed: (year) => year >= 3,
    dueCite: '§ 3(2) PatKostG: the last day of the month whose name is the month of the date of filing',
    earliest: (due) => ({ date: endOfMonth(due, -12), cite: '§ 5(2) PatKostG: at the earliest one year before the due date' }),
    free: (due) => ({ date: endOfMonth(due, 2), cite: '§ 7(1) PatKostG, first sentence: to the end of the second month after the due date' }),
    art141: epcArt141,
    grace: (due) => ({
        from: due,
        date: endOfMonth(due, 6),
        cite: '§ 7(1) PatKostG, second sentence: with the surcharge to the end of the sixth month after the due date; else the patent lapses (§ 20(1) No. 2 PatG)',
        notes: [],
    }),
    surcharges: (_due, last, graceEnd) => oneSurcharge(last, graceEnd, { kind: 'fixed', currency: 'EUR', amount: 50 }, 'Gebührenverzeichnis zu § 2(1) PatKostG, Verspätungszuschlag (§ 7(1), second sentence): EUR 50'),
    closedDay: '§ 193 BGB and § 18a DPMAV',
});
