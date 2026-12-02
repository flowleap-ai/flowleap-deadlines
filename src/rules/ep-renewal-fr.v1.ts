import { endOfMonth, parseLocalDate } from '../date.ts';
import { defineNationalRule, epcArt141, oneSurcharge, sixMonthsSafe } from './national.ts';

const CPI = 'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006069414';

/**
 * France: the renewal fees of a European patent paid to INPI (art. R. 614-16 CPI with Article 141 EPC). Due
 * on the last day of the month of the anniversary (art. R. 613-46 CPI); not accepted more than one year
 * before; no time without the surcharge; six months of grace with 50 % (art. L. 612-19, R. 613-47 CPI). For a
 * fee in the period of Article 141(2) EPC, the six months start at the end of that period (art. R. 614-16 CPI).
 */
export const epRenewalFrV1 = defineNationalRule({
  id: 'ep.renewal.fr',
  version: 1,
  state: 'FR',
  effectiveFrom: parseLocalDate('2026-01-01'),
  legalSource: [
    { cite: 'Code de la propriété intellectuelle, art. L. 612-19, L. 613-22, R. 613-46, R. 613-47, R. 614-16, R. 614-20, R. 618-3', url: CPI },
    { cite: 'Arrêté du 24 avril 2008 relatif aux redevances de procédures perçues par l’INPI, annexe', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000018699220' },
    { cite: 'INPI, Prolonger la validité de son brevet : les annuités', url: 'https://www.inpi.fr/realiser-demarches/propriete-intellectuelle/prolonger-validite-de-son-brevet-annuites' },
    { cite: 'National law relating to the EPC, VI.A, France (2026)', url: 'https://www.epo.org/en/legal/national-law/2026/via/fr.html' },
    { cite: 'Article 141 EPC', url: 'https://www.epo.org/en/legal/epc/2020/a141.html' },
  ],
  basis: 'art. R. 614-16 CPI',
  owed: (year) => year >= 2,
  dueCite: 'art. R. 613-46 CPI: the last day of the month of the anniversary of the date of filing',
  earliest: (due) => ({ date: endOfMonth(due, -12), cite: 'art. R. 613-46 CPI: not accepted more than one year before the due date' }),
  free: () => null,
  art141: epcArt141,
  grace: (due, art141End) =>
    art141End === null
      ? sixMonthsSafe(
          due,
          'art. L. 612-19 and R. 613-47 CPI: six months counted from the day after the due date (art. R. 618-3 CPI); else the owner loses the rights with effect from the due date (art. L. 613-22 CPI)',
          'art. R. 613-47 and R. 618-3 CPI',
        )
      : sixMonthsSafe(
          art141End,
          'art. R. 614-16 CPI: six further months from the end of the period of Article 141(2) EPC; else the owner loses the rights (art. L. 613-22 CPI)',
          'art. R. 614-16 and R. 618-3 CPI',
        ),
  surcharges: (_due, last, graceEnd) =>
    oneSurcharge(last, graceEnd, { kind: 'percent-of-fee', percent: 50 }, 'Arrêté du 24 avril 2008, annexe, section 6: 50 % of the fee due'),
  closedDay: 'art. R. 618-3 and R. 614-20 CPI',
});
