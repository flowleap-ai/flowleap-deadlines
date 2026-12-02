# Independent check of ep.renewal.application v1

Date: 2026-12-02. Checker: a separate agent that did not write the rule. It read the diff, fetched the EPO pages itself, and derived the dates by hand, with the weekdays from the Python `datetime` module and its own oracle, not with the code. No attorney took part. `reviewedBy` stays `null`.

## Law

The checker read [Rule 51](https://www.epo.org/en/legal/epc/2020/r51.html), Rules 131, 134, 142 and 159, Articles 76, 86 and 141 EPC, [Article 2 RFees](https://www.epo.org/en/legal/epc/2020/f2.html), [OJ EPO 2018, A2](https://www.epo.org/en/legal/official-journal/2018/01/a2.html), [Guidelines A-X, 5.2.4](https://www.epo.org/en/legal/guidelines-epc/2026/a_x_5_2_4.html), A-X, 5.1.1, [A-IV, 1.4.3](https://www.epo.org/en/legal/guidelines-epc/2026/a_iv_1_4_3.html), A-IV, 1.1.1, [J 4/91](https://www.epo.org/en/boards-of-appeal/decisions/j910004ep1) and J 1/89.

The rule agrees with every example of Guidelines A-X, 5.2.4 (the earliest day counts from the last day of a month to the last day of a month; the deferred Euro-PCT grace ends 20.05.2019) and with the example of A-IV, 1.4.3 (11.05, 11.07 and 30.09.2011).

## Dates

The checker derived all golden cases of the first draft by hand. All agreed. No date of the rule is later than the law allows: in each open question, the rule takes the earlier or stricter reading.

## Findings and what the branch did

| Finding | Action |
|---|---|
| A divisional of a parent filed before 2018 got `rule-not-effective` for its back fees, which fall due on the filing of the divisional and are paid now. Input: parent 2015-03-10, divisional 2025-08-20. | Fixed. The earliest day of the computed year decides whether version 1 applies. New golden case. |
| A loss of rights on the last day of grace gave no note. | Fixed. Open-question note and a golden case. |
| An interruption (Rule 142(4) EPC) is not handled and the README did not say so. | The README says so. |
| Open question 4 can end up to three days earlier, not one (due 2025-02-28: grace 2025-08-28, not 2025-08-31). | Corrected in the note and the README. |

## Open questions

The checker found no text that settles any of the six open questions of the README. Guidelines A-X, 5.1.1 defines a due date as the first day of valid payment, not as the end of a period; this supports the library's choice to keep the due date when it is a closed day. For the earliest day after a Euro-PCT deferral, A-X, 5.2.4 says the fee "has fallen due earlier under Rule 51(1)", which points to the earlier day; the library takes the later, safe day.

## Tests

`npm test`: all tests pass, coverage 100 %. `node scripts/mutation-check.mjs`: every mutation killed.
