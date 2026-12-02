import { endOfMonth, parseLocalDate } from '../date.js';
import { defineNationalRule, epcArt141, oneSurcharge } from './national.js';
const NEW_LAW = parseLocalDate('2027-03-01');
/**
 * Switzerland and Liechtenstein: the renewal fees of a European patent paid to the IGE (Art. 118a PatV of
 * 1977; Art. 140 PatV of 2026 from 2027-01-01). Due on the last day of the month of the date of filing; paid
 * at the earliest two months before; without the surcharge to the last day of the third month after the due
 * date, with the surcharge of CHF 50 to the last day of the sixth month. The first fee is for the 4th year;
 * a fee for the 3rd year is owed when it falls due on or after 2027-03-01 (Art. 11b(2) GebV-IGE).
 */
export const epRenewalChV1 = defineNationalRule({
    id: 'ep.renewal.ch',
    version: 1,
    state: 'CH',
    effectiveFrom: parseLocalDate('2026-01-01'),
    legalSource: [
        { cite: 'Patentgesetz (PatG), SR 232.14', url: 'https://www.fedlex.admin.ch/eli/cc/1955/871_893_899/de' },
        { cite: 'Patentverordnung of 1977 (PatV), SR 232.141, to 2026-12-31', url: 'https://www.fedlex.admin.ch/eli/cc/1977/2027_2027_2027/de' },
        { cite: 'Patentverordnung of 2026-05-20 (PatV), SR 232.141, from 2027-01-01', url: 'https://www.fedlex.admin.ch/eli/cc/2026/291/de' },
        { cite: 'GebV-IGE, SR 232.148', url: 'https://www.fedlex.admin.ch/eli/cc/2016/777/de' },
        { cite: 'VwVG Art. 20, SR 172.021', url: 'https://www.fedlex.admin.ch/eli/cc/1969/737_757_755/de' },
        { cite: 'IGE, Patentrecht 2027', url: 'https://www.ige.ch/de/etwas-schuetzen/patente/anmeldung-in-der-schweiz/patentrecht-2027' },
        { cite: 'National law relating to the EPC, VI.A, Switzerland (2026)', url: 'https://www.epo.org/en/legal/national-law/2026/via/ch.html' },
        { cite: 'Article 141 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a141.html' },
    ],
    basis: 'Art. 118a PatV (1977); Art. 140 PatV (2026)',
    owed: (year, due) => year >= 4 || (year === 3 && due >= NEW_LAW),
    dueCite: 'Art. 18(2) PatV (1977); Art. 14(3) PatV (2026): the last day of the month in which the date of filing lies',
    earliest: (due) => ({ date: endOfMonth(due, -2), cite: 'Art. 18c(1) PatV (1977); Art. 16 PatV (2026): at the earliest two months before the due date' }),
    free: (due) => ({ date: endOfMonth(due, 3), cite: 'Art. 18(3) PatV (1977); Art. 14(4) PatV (2026): without the surcharge to the last day of the third month after the due date' }),
    art141: epcArt141,
    grace: (due) => ({
        from: due,
        date: endOfMonth(due, 6),
        cite: 'Art. 18(3) PatV (1977); Art. 14(4) PatV (2026): at the latest on the last day of the sixth month after the due date; else the patent lapses with effect from the due date (Art. 15(1)(b) PatG; Art. 18b(2) PatV (1977); Art. 18(2) PatV (2026))',
        notes: [],
    }),
    surcharges: (_due, last, graceEnd) => oneSurcharge(last, graceEnd, { kind: 'fixed', currency: 'CHF', amount: 50 }, 'GebV-IGE, annex, Zuschlag (code 2550): CHF 50'),
    closedDay: 'Art. 20(3) VwVG',
});
