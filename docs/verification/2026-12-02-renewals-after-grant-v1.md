# Independent check of the renewals after grant, version 1

Date: 2026-12-02. Rules: `up.renewal`, `ep.renewal.de`, `.fr`, `.gb`, `.nl`, `.it`, `.es`, `.ch`, `us.maintenance` (all version 1), and `renewalSchedule`. Checker: a separate agent that did not write the rules. It fetched the key texts again with curl, derived the cases by hand with the Python `datetime` module for the weekdays, and read the code. No attorney took part. `reviewedBy` stays `null` for each rule.

## Law

The checker fetched again: [Rule 13 UPR](https://www.epo.org/en/legal/up-upc/2022/upr_13.html), Rule 14 UPR, the [PatKostG](https://www.gesetze-im-internet.de/patkostg/BJNR365610001.html), the [Patents Rules 2007, Part 3](https://www.legislation.gov.uk/uksi/2007/3291/part/3), the [Patents (Fees) Rules 2007, Schedule 2](https://www.legislation.gov.uk/uksi/2007/3292/schedule/2), S.I. 2026/183, s. 25 Patents Act 1977, the [Ley 24/2015](https://www.boe.es/buscar/act.php?id=BOE-A-2015-8328), the RD 316/2017, [37 CFR 1.362](https://www.ecfr.gov/current/title-37/chapter-I/subchapter-A/part-1/subpart-B/subject-group-ECFR335b8caa4be3dd2/section-1.362), [Article 141 EPC](https://www.epo.org/en/legal/epc/2020/a141.html), [Guidelines A-X, 5.2.4](https://www.epo.org/en/legal/guidelines-epc/2026/a_x_5_2_4.html), MoPP section 25 and the EPO tables "National law relating to the EPC", VI.A, for the seven states. It took the CPI, Rijksoctrooiwet, PatV and UP Guidelines quotes from the pages that the research step saved.

The switch at grant agrees with Guidelines A-X, 5.2.4 ("it is not the due date but the beginning of the respective patent year that is decisive"). The first national years agree with the EPO tables: DE 3, FR 2, GB 5, NL 4, IT 5, ES 3, CH 4. The surcharges agree with their texts: DE EUR 50, CH CHF 50, IT EUR 100, NL and FR 50 %, ES 25 % then 50 %, the Unitary Patent 50 %, and the GB month bands with the change on 2026-04-01 (the transition of S.I. 2026/183, rule 34(1), covers only the renewal fee, so a band takes the amount in force on the day of payment).

## Dates

The checker derived all 18 cases of `cases/schedule.json` and the first cases of each rule file. All agreed. No date of the rules is later than the law; each first day of payment is the law or later.

## Findings and what the branch did

| Finding | Action |
|---|---|
| The first day of a Unitary Patent fee could be before the request for unitary effect, and even before the mention of grant (filing 2024-06-10, mention 2025-05-14: year 2 from 2025-03-31). UP Guidelines 3.9 make a payment valid on or after the request. | Fixed. New optional fact `unitaryEffect.requestedOn`; without it the first day is the notification of the registration, with an open-question note. New golden cases. |
| GB, a mention on an anniversary gave no UK fee for the next year (the literal text of rule 37(4)(a)(ii)). MoPP 25.08 says the fees are due for each year after the year of the mention. The safe reading misses no fee. | Fixed. The library gives that year's fee by case A, with an open-question note. |

## Open questions

The checker found that the EPO table VI.A for France defers a due date on a closed day to the next working day, and that art. R. 618-3 CPI ends a period in months on the same day number as its start event. Both agree with the library's earlier, safe day. It found no text that settles the other open questions of the README.

## Tests

`npm test`: all tests pass, coverage 100 %. `node scripts/mutation-check.mjs`: every mutation killed.
