# FlowLeap deadlines

The rules engine that computes patent office deadlines for the FlowLeap Firm Record. Each rule is a small pure function with its legal sources. Each computation gives a due date and a trace that lists every step with its legal citation. No model and no service code computes a date: they call this library.

The library is TypeScript compiled to ESM JavaScript in `dist/`, with type declarations. It has no runtime dependencies. It runs on Node 22 or later.

> **No attorney has signed off a rule version yet.** Every rule and every renewal rule has `reviewedBy: null`. Do not use a due date from this library as the only source for a real deadline. A person must check each date.

## Install

The repository commits `dist/`, so the install does not build. Pin a commit:

```bash
npm install github:flowleap-ai/flowleap-deadlines#<commit>
```

## Use

```js
import { epoCalendars, parseEventCode, parseLocalDate, renewalSchedule, rulesFor } from 'flowleap-deadlines';

const event = parseEventCode('EPO:R71(3)');
for (const rule of rulesFor(event)) {
  const computation = rule.compute({ event, documentDate: parseLocalDate('2025-08-24'), receivedAt: null }, epoCalendars);
  // { ok: true, due: '2026-01-02', trace: [...], notes: [], remedies: [] }
}

const a94 = parseEventCode('EPO:A94(3)');
for (const rule of rulesFor(a94)) {
  // The communication sets the period. Read it from the letter and give it in whole months.
  rule.compute({ event: a94, documentDate: parseLocalDate('2026-06-09'), receivedAt: null, periodMonths: 4 }, epoCalendars);
  // { ok: true, due: '2026-10-09', ... }
}

const schedule = renewalSchedule(
  { office: 'EP', filingDate: parseLocalDate('2021-03-10'), grant: { mentionDate: parseLocalDate('2025-11-12') }, validations: ['DE', 'GB'] },
  epoCalendars,
);
// { ok: true, years: [
//   ..., { ok: true, year: 5, right: 'EP', payTo: 'EPO', due: '2025-03-31', ... },
//   { ok: true, year: 6, right: 'DE', payTo: 'DE', earliestPayment: '2025-11-12', due: '2026-03-31',
//     lastDayWithoutSurcharge: '2026-05-31', graceEnd: '2026-09-30', surcharges: [...], trace: [...], notes: [...] },
//   { ok: true, year: 6, right: 'GB', payTo: 'GB', ... }, ...] }
```

Parse each external value at your boundary. `parseLocalDate` accepts only a real date written `YYYY-MM-DD`. `parseEventCode` accepts only `<OFFICE>:<code>`. Both throw `RangeError` for other text. `compute` parses its input again, because a JavaScript caller can pass a value that was never parsed, and refuses it with `invalid-input`.

`rulesFor(event)` gives the rule versions that the event triggers. An empty list means that no rule knows the event code. Your service must refuse that event loudly. It must not record it without a deadline.

`rule.setPeriod` tells whether the office sets the period of the rule in the document. When it is `null`, the law fixes the period and `compute` ignores `periodMonths`. When it is `{ minMonths, maxMonths, cite }`, `compute` needs `periodMonths`, the whole months that the document sets, and refuses a value outside that range. Your service must read the period from the document. It must not use a usual value.

`rules` lists every rule version. Old versions stay in the list, so you can recompute a stored deadline with the rule id and version that made it.

## The computation

A computation has one of two forms:

- `{ ok: true, due, trace, notes, remedies }`. `due` is the last day of the period. `trace` lists the steps. `notes` lists facts that a person must check. `remedies` lists the rule ids of the remedies when the period is missed. It is empty in version 1 because the library has no remedy rule yet. The law has a remedy: further processing under Article 121 EPC and Rule 135 EPC (Guidelines C-V, 3 and E-VIII, 2).
- `{ ok: false, error, detail }`. The library computes no date. `detail` tells a person what is missing.

Each trace step has `op`, `from`, `to` and `cite`:

| `op` | Step | Source |
|---|---|---|
| `delivery` | The document is deemed delivered on the date it bears. Rule 126(2) EPC applies to notification by post and Rule 127(2) EPC to electronic notification; both have the same text. | Rule 126(2) EPC; Rule 127(2) EPC; OJ EPO 2023, A29 |
| `start` | The computation starts on the day after the delivery. | Rule 131(2) EPC |
| `add-period` | The period ends in the later month on the day with the same number. When the office sets the period, the citation gives the months from `periodMonths`, for example `4 months set in the communication`. | The rule of the period; Rule 131(4) EPC |
| `month-end` | The later month has no day with that number, so the period ends on the last day of that month. This step replaces `add-period`. | The rule of the period; Rule 131(4) EPC |
| `later-of` | The period ends on the later of two days. `from` is the earlier day and `to` is the later day. | The rule of the period |
| `earlier-of` | The period ends on the earlier of two days, for example its own end and a limit in years. `from` is the later day and `to` is the earlier day. | The rule of the period |
| `day-before` | The last day is the day before an event. No closed day moves it. | The rule of the period |
| `closure-roll` | A period that ends on a closed day ends on the next day on which all filing offices are open. `from` and `to` are the same when the day is open. The citation names each calendar that the step read. | Rule 134(1) EPC; the OJ notice of each calendar |

The library computes the earliest safe date. When a law gives a later date that depends on a fact that the library cannot prove, the library gives a note and does not change the date. In version 1 of each rule this is the late receipt of Rule 126(2) and Rule 127(2) EPC: when `receivedAt` is more than seven days after the document date, the note gives the number of extra days and the later date before Rule 134(1) EPC. The extra days count from the end of the period before Rule 134(1) EPC, not from the due date after the closure roll (Guidelines E-II, 2.3). A `receivedAt` before the document date changes nothing: the date that the document bears is the deemed receipt (OJ EPO 2023, A29, section II).

## Fail loud

The library never guesses a date. It refuses with a named error:

| Error | Cause |
|---|---|
| `invalid-input` | An input value is not a real date `YYYY-MM-DD`, not an event code `<OFFICE>:<code>`, or missing. `receivedAt` must be a date or `null`. For a rule with `setPeriod`, `periodMonths` is not a whole number; `compute` checks `periodMonths` after the event and the effective dates, so a wrong event or an early document date gives those errors first. |
| `period-missing` | The rule has `setPeriod` and the input has no `periodMonths`, or it is `null`. |
| `period-out-of-range` | `periodMonths` is outside `setPeriod` of the rule, for example 1 or 7 months for an Art. 94(3) communication (Rule 132(2) EPC). |
| `calendar-missing` | The computation needs a calendar year that is not loaded, for example a due date in 2028. A renewal year is not refused for it: see "A missing calendar gives the earliest day in time". |
| `rule-not-effective` | The document date is before `effectiveFrom` or after `effectiveTo` of the rule version. |
| `unknown-event` | The event code is not a trigger of the rule. |

`calendars([...])` throws when two calendars have the same office and year, or when a calendar lists a day of another year. `rollClosure` throws `CalendarMissing` when it reaches a year without a calendar.

## Rules

| Rule | Version | Trigger | Period | Effective | Legal source |
|---|---|---|---|---|---|
| `ep.r71-3.grant-communication` | 1 | `EPO:R71(3)` | 4 months from the date the document bears, then Rule 134(1) | from 2023-11-01 | [R.71](https://www.epo.org/en/legal/epc/2020/r71.html), [R.126](https://www.epo.org/en/legal/epc/2020/r126.html), [R.127](https://www.epo.org/en/legal/epc/2020/r127.html), [R.131](https://www.epo.org/en/legal/epc/2020/r131.html), [R.134](https://www.epo.org/en/legal/epc/2020/r134.html), [OJ EPO 2022, A101](https://www.epo.org/en/legal/official-journal/2022/11/a101), [OJ EPO 2023, A29](https://www.epo.org/en/legal/official-journal/2023/03/a29) |
| `ep.a94-3.examination-communication` | 1 | `EPO:A94(3)` | `periodMonths` (2 to 6 months, set in the communication) from the date the document bears, then Rule 134(1) | from 2023-11-01 | [Art.94](https://www.epo.org/en/legal/epc/2020/a94.html), [R.71](https://www.epo.org/en/legal/epc/2020/r71.html), [R.126](https://www.epo.org/en/legal/epc/2020/r126.html), [R.127](https://www.epo.org/en/legal/epc/2020/r127.html), [R.131](https://www.epo.org/en/legal/epc/2020/r131.html), [R.132](https://www.epo.org/en/legal/epc/2020/r132.html), [R.134](https://www.epo.org/en/legal/epc/2020/r134.html), [OJ EPO 2022, A101](https://www.epo.org/en/legal/official-journal/2022/11/a101), [OJ EPO 2023, A29](https://www.epo.org/en/legal/official-journal/2023/03/a29), [Guidelines E-VIII, 1.2](https://www.epo.org/en/legal/guidelines-epc/2026/e_viii_1_2.html) |
| `ep.renewal.application` | 1 | the facts of the application (renewal schedule) | years 3 to 20: earliest day, due date, end of grace, 50 % additional fee | from 2018-04-01 (earliest day of the year) | [Art.63](https://www.epo.org/en/legal/epc/2020/a63.html), [Art.76](https://www.epo.org/en/legal/epc/2020/a76.html), [Art.86](https://www.epo.org/en/legal/epc/2020/a86.html), [Art.122](https://www.epo.org/en/legal/epc/2020/a122.html), [R.51](https://www.epo.org/en/legal/epc/2020/r51.html), [R.131](https://www.epo.org/en/legal/epc/2020/r131.html), [R.134](https://www.epo.org/en/legal/epc/2020/r134.html), [R.159](https://www.epo.org/en/legal/epc/2020/r159.html), [Art. 2 RFees](https://www.epo.org/en/legal/epc/2020/f2.html), [OJ EPO 2018, A2](https://www.epo.org/en/legal/official-journal/2018/01/a2.html), [Guidelines A-X, 5.2.4](https://www.epo.org/en/legal/guidelines-epc/2026/a_x_5_2_4.html), [Guidelines A-IV, 1.4.3](https://www.epo.org/en/legal/guidelines-epc/2026/a_iv_1_4_3.html), [J 4/91](https://www.epo.org/en/boards-of-appeal/decisions/j910004ep1) |
| `up.renewal`, `ep.renewal.de`, `.fr`, `.gb`, `.nl`, `.it`, `.es`, `.ch`, `us.maintenance` | 1 | the facts of the matter (renewal schedule) | the years after grant of each office: see "The offices after grant" | due date from 2026-01-01 (national), 2023-06-01 (UP), 2018-01-16 (US) | see the table of each office |

Both version 1 rules start on 1 November 2023 because the delivery rules of Rule 126(2) and Rule 127(2) EPC changed on that day. They apply to documents to be notified on or after that day (CA/D 10/22, Article 3, OJ EPO 2022, A101), and the date that the document bears decides (OJ EPO 2023, A29, section V). Version 1 does not compute remedies, a disruption under Rule 134(2) EPC, an extension under Rule 134(5) EPC, or an extension under the second sentence of Rule 134(1) EPC when the EPO's electronic filing services cannot receive documents. The EPO announces such an outage in a separate notice; a person must check for one.

The law does not fix the period of an Art. 94(3) communication. Rule 71(1) EPC says "within a period to be specified", and Rule 132(2) EPC limits a period that the EPO specifies to two to four months, in certain circumstances up to six months. The communication must state the period (Guidelines C-III, 4.2). In practice it is four months for substantive matters and two months for minor or formal deficiencies (Guidelines E-VIII, 1.2). `ep.a94-3.examination-communication` version 1 therefore takes the period as `periodMonths` and refuses a trigger without it. Version 1 does not compute an extension on request under Rule 132(2) EPC: the EPO tells the parties the new time limit, which counts from the start of the original period (Guidelines E-VIII, 1.6.1). `remedies` is empty, but the law has further processing for a missed reply (Article 121 EPC, Rule 135 EPC, Guidelines C-III, 4.2 and E-VIII, 2).

### Version 2 of seven prosecution rules

An independent check ([docs/verification/2026-12-19-f58-prosecution-pack-v1.md](docs/verification/2026-12-19-f58-prosecution-pack-v1.md)) found that version 1 of seven rules can give a day later than the true last day. Each has a version 2. Version 1 stays and computes as before, so that a stored deadline can be recomputed, but it has `replacedBy`, and `rulesFor` does not give it. `ruleById(id)` gives version 2; `ruleById(id, 1)` gives version 1.

| Rule | Version 2 trigger and input | What version 2 does |
|---|---|---|
| `ep.r70-2.confirm-proceed` | `EPO:ESR-PUB`: the Bulletin mention of the search report. `EPO:R70(2)-EURO-PCT`: the communication after a supplementary European search. | Six months from the Bulletin mention, with no delivery step. For the Euro-PCT communication, six months from the notification. The event `EPO:R70(2)` of version 1 is not a trigger. |
| `ep.r70a.eesr-reply` | The same two events. | The same two periods. The event `EPO:R70a` of version 1 is not a trigger: the communication under Rule 70a(1) EPC does not start the period. |
| `ep.r36.divisional-window` | `EPO:GRANT`: the date on which the Bulletin mentions the grant. | The day before that date. Rule 134 EPC does not move it and the law has no remedy. Version 1 counted four months from the Rule 71(3) communication. |
| `pct.a8.priority-year` | `PCT:PRIORITY` | Twelve months, not moved past a closed day. A note says that the receiving Office decides the closed days. |
| `pct.ch2.demand` | `PCT:ISR`, with the priority date in `secondaryDate` | The later of the two periods, not moved past a closed day. A note says that the examining Authority decides the closed days. |
| `pct.a22-39.national-phase` | `PCT:PRIORITY` | 30 months, not moved past a closed day. Notes: each Office decides its closed days; a national law can give more time; the 20 months still apply for the national Office of two States. |
| `dpma.gebrmg-5.utility-model-branchoff` | `DPMA:BRANCHOFF-TRIGGER`, with the filing date of the patent application in `secondaryDate` | The earlier of the two months after the end of the month and ten years from the filing date. The trigger is refused without the filing date. The limit is not moved past a closed day. |

Version 2 of a PCT rule reads no calendar. The day that it gives is the earliest of the days that an office can give under Rule 80.5 PCT.

## Renewal schedules

A renewal rule is a second kind of rule. It does not compute one period from one event. It gives every renewal year of a matter from its facts. `renewalRules` lists every renewal rule version; old versions stay.

Use `renewalSchedule(matter, calendars)` for a matter. It joins the rules at grant and gives every year with the office that takes its fee, in the order of the due dates. A matter is `{ office: 'EP', ...facts }` or `{ office: 'US', grantDate, lapse? }`. One rule alone (`rule.schedule(facts, calendars)`) gives only its own years: for example `ep.renewal.application` gives years 3 to 20 to the EPO and does not know the grant.

The facts of a European matter. Give only facts that the file proves:

| Fact | Meaning | Source |
|---|---|---|
| `filingDate` | The date of filing. For a divisional application, the date of filing of the earlier (root) application. For a Euro-PCT application, the international filing date. | Art. 80, Art. 76(1), Art. 153(2) EPC |
| `euroPct: { priorityDate }` | A Euro-PCT application, with its earliest priority date or `null`. | Rule 159(1) EPC |
| `divisional: { filedOn }` | A divisional application, with the day on which it was actually filed. | Rule 51(3) EPC |
| `reEstablishment: { lossOfRights, notifiedOn }` | Re-establishment of rights after a missed time limit: the day of the loss of rights and the date of notification of the decision. | Art. 122, Rule 51(4) EPC |
| `grant: { mentionDate }` | The publication of the mention of grant in the European Patent Bulletin. | Art. 97(3), Art. 86(2), Art. 141 EPC |
| `unitaryEffect: { notifiedOn, requestedOn? }` | Unitary effect is registered: the date of notification of the communication of Rule 7(1) UPR (EPO Form 7030), and the date of the request for unitary effect when known. A Unitary Patent fee is validly paid on or after the request; without `requestedOn` the library takes the notification as the first day, with a note. | Rule 6, Rule 7(1), Rule 13(4) and (5) UPR; UP Guidelines 3.9 |
| `validations: ['DE', ...]` | The states of version 1 (DE, FR, GB, NL, IT, ES, CH) in which the patent is validated, each once. | Art. 141(1) EPC |
| `withdrawal: { date }` | The application is refused, withdrawn or deemed withdrawn: no later fee. Not for a granted patent. | Art. 86(1) EPC |
| `lapses: [{ right, date }]` | The patent lapses in a state, or the Unitary Patent (`'UP'`) lapses: no later fee for that right. | the law of each right |

The facts of a US matter: `grantDate` (for a reissue patent, the grant of the original patent, 37 CFR 1.362(h)) and `lapse: { date }`. Give only a utility patent that needs maintenance fees: design and plant patents, and patents from applications filed before 1980-12-12, need none (35 U.S.C. 41(b); 37 CFR 1.362(a), (b)).

`renewalSchedule` refuses facts that do not fit together: a validation or unitary effect without grant, a state listed twice, a Unitary Patent with a validation in DE, FR, IT or NL (Art. 4(2) Regulation (EU) No 1257/2012), a lapse of a right that the patent does not have, a withdrawal of a granted patent, a mention of grant before the filing of a divisional, and a filing on 29 February with a mention on 1 March of a year without 29 February (see the open questions).
A schedule has one of two forms:

- `{ ok: true, years }`. Each year is `{ ok: true, year, right, payTo, rule, earliestPayment, due, lastDayWithoutSurcharge, graceEnd, surcharges, trace, notes }`, or `{ ok: false, year, right, payTo, rule, error, detail }` for a year that the library cannot compute. `right` is `'EP'` (the application), `'UP'` (the Unitary Patent), a state, or `'US'`. `payTo` is the office that takes the fee. `rule` names the rule id and version that made the year. A payment before `earliestPayment` is not valid. `graceEnd` is the last day of payment with the surcharge. Each surcharge gives the days it applies to, its amount (a share of the fee, a fixed amount that the law states, or `fee-schedule` when the amount depends on facts that the library does not hold, such as the US entity status) and its legal source. The library holds no renewal fee amount. For a US patent, `year` is 4, 8 or 12: the year after grant from which the fee keeps the patent in force.
- `{ ok: false, error: 'invalid-input', detail }`. The facts are not valid, for example a divisional application filed before its parent, or a Euro-PCT application that is also a divisional application.

A year is refused alone, with `rule-not-effective` when its deciding day (`rule.effectiveBy`: the earliest day of payment, or the due date) is outside the rule version. The other years stay.

**A missing calendar gives the earliest day in time, with a note.** A year that needs a calendar of closed days that is not loaded (for example the EPO calendar of 2028) keeps every day that needs no calendar: the earliest day of payment and the due date. A roll of Rule 134(1) EPC stops at the first day of the year with no calendar. A closure only moves a day later, so each day given is the earliest of the days that the full calendar could give: a payment by it is in time. The year gets a note `{ kind: 'calendar-missing', office, years, dates, text, cite }`: `years` are the missing calendar years and `dates` names the days that may be later (`lastDayWithoutSurcharge`, `graceEnd`). The due date of the EPO and of a Unitary Patent stays (Rule 51(1) EPC; Rule 20(2)(g) UPR and UP Guidelines 3.8: the last day of payment moves, not the due date). When FlowLeap ships that calendar, the same year can only get later days, and loses the note. The library never fills a stand-in calendar.

The trace steps of a renewal year:

| `op` | Step |
|---|---|
| `anniversary` | From the date of filing to the anniversary that starts the year (Art. 86(1) EPC). |
| `due` | The due date: the last day of the month containing the anniversary (Rule 51(1) EPC). |
| `earliest` | The earliest day of payment, or a later earliest day that an event gives. |
| `euro-pct-deferral` | The due date of the 3rd year moves to the end of the 31-month period (Rule 159(1)(g) EPC). |
| `divisional`, `re-establishment` | The due date or the grace that the event gives (Rule 51(3), Rule 51(4) EPC). |
| `window` | The four months without the additional fee (Rule 51(3), Rule 51(4)(a) EPC). |
| `grace` | The end of the six months of grace before Rule 134(1) EPC (Rule 51(2) EPC). |
| `closure-roll` | Rule 134(1) EPC, as for the other rules. |
| `grant` | The year follows the patent year in which the mention of grant is published (Art. 141(1) EPC, Rule 13(1) UPR). |
| `first-renewal` | The first UK renewal date after grant (Patents Rules 2007, rule 37(4)). |
| `art-141-2` | The two months after the mention of grant in which a national fee is paid without a surcharge (Art. 141(2) EPC; for NL to the end of that month). |
| `free-period` | The national time after the due date without a surcharge (for example DE: to the end of the second month). |
| `unitary-effect` | The due date moves to the notification of the registration of unitary effect (Rule 13(5) UPR). |

### `ep.renewal.application` version 1

The renewal fees of a European patent application, paid to the EPO, for years 3 to 20.

| Date | Rule | Source |
|---|---|---|
| Due date | The last day of the month containing the anniversary of the date of filing that starts the year: the 3rd year after the 2nd anniversary. | Art. 86(1), Rule 51(1) EPC, first sentence |
| Earliest day | 6 months before the due date for the 3rd year, 3 months for later years, from the last day of a month to the last day of a month: due 30.11.2018, earliest 31.05.2018. A payment before it is not valid. | Rule 51(1) EPC, second and third sentences; Guidelines A-X, 5.2.4, Example A |
| Last day without the additional fee | The due date. When the due date is a closed day, a note gives the next open day (see the open questions). | Rule 51(1) EPC |
| End of grace | The last day of the sixth month after the due date, then Rule 134(1) EPC. The six months start on the due date even when it is a closed day. | Rule 51(2) EPC; J 4/91; Guidelines A-X, 5.2.4 |
| Surcharge | 50 % of the belated renewal fee, from the day after the last day without it to the end of grace. | Rule 51(2) EPC; Art. 2(1), item 5, RFees |
| Euro-PCT | When the 3rd-year fee falls due before the end of the 31 months from the priority date (or the filing date), the due date is the end of the 31 months. Payment without the additional fee to that day after Rule 134(1) EPC; grace six months from the deferred due date (Rule 131(4) EPC). | Rule 159(1)(g) EPC; Guidelines A-X, 5.2.4; J 1/89 |
| Divisional | The years count from the date of filing of the earlier application. A fee already due when the divisional is filed falls due on its filing; it and a fee due within four months of the filing are paid within the four months without the additional fee. The grace of a fee already due is six months from the filing (Rule 131(4) EPC); of a later fee, six months from its own due date. No earliest day before the filing. | Art. 76(1), Rule 51(3) EPC; Guidelines A-IV, 1.4.3 |
| Re-establishment | (a) A fee that would have fallen due after the loss of rights, up to and including the notification of the decision, falls due on the notification; it and a fee due within four months of the notification are paid within the four months without the additional fee. (b) A fee already due on the loss of rights, whose grace had not expired, may be paid with the additional fee within six months of the notification. | Rule 51(4) EPC |

Version 1 applies to a year whose earliest day of payment, after the events, is on or after 1 April 2018: the amended Rule 51(1) EPC applies to a renewal fee paid on or after that day (CA/D 13/17, Art. 3, OJ EPO 2018, A2). So the back fees of a divisional of an old parent, which fall due on its filing, get their dates. Version 1 does not know the mention of grant (Art. 86(2) EPC), a new application under Art. 61(1)(b) EPC (Rule 51(6) EPC), a petition for review (Rule 51(5) EPC), an interruption of the proceedings (Rule 142(4) EPC: the time limits for renewal fees do not start again; Guidelines E-VIII, 1.4), or the reductions for micro-entities.

### Open questions for an attorney

The official texts do not settle these points. The library takes the earliest safe reading and gives a note of kind `open-question` or `closed-due-date`. An attorney must decide each one before version 1 is reviewed.

1. **A due date on a closed day.** Guidelines A-X, 5.2.4 and J 4/91 (headnote 2) say that the six months of grace start on the last day of the month "even if" Rule 134(1) EPC applies. Commentators say that a payment on the next open day is without the additional fee. No official text that we read says so in clear words. The library keeps the due date as the last day without the additional fee, and gives a `closed-due-date` note with the next open day.
2. **The earliest day after a Euro-PCT deferral.** Rule 51(1) EPC counts the six months of prepayment from the day the fee "falls due". The library counts them from the deferred due date (the later day), not from the due date of Rule 51(1).
3. **A 31-month period that ends on a closed day.** Rule 134(1) EPC extends the period. The texts do not say whether the grace then counts from the end of the 31 months or from the extended day. The library counts from the end of the 31 months.
4. **A divisional filed on the due date of a fee.** Is that fee "already due" on the filing (grace six months from the filing day) or "due within four months" (grace to the end of the sixth month)? The library takes "already due", whose grace can end up to three days earlier (due 2025-02-28: 2025-08-28, not 2025-08-31).
5. **A due date reached only by the extension of the four months.** When the four months of Rule 51(3) or Rule 51(4)(a) EPC end on a closed day and Rule 134(1) EPC extends them past the end of a month, the library does not treat a fee due on that month end as due "within four months".
6. **Re-establishment.** Rule 51(4)(a) EPC does not say from which day the fee may be validly paid; the library takes the day of the notification. A fee due on the day of the loss of rights fits both (a) and (b); the library applies (b), which has no time without the additional fee. When the loss of rights occurs on the last day of grace of a fee, the texts do not say whether its grace "has not yet expired"; the library does not apply (b) and gives a note.

### The switch at grant

The EPO takes the fees of the application up to the fee of the patent year in which the mention of grant is published (Art. 86(2) EPC). The first patent year runs from the date of filing to its first anniversary; each later year starts on the day after an anniversary and ends on the next one. The start of the patent year decides, not the due date: a mention on 2025-03-20 is in year 5 of a filing of 2021-03-10, so the EPO still takes year 5, due 2025-03-31. A mention on the anniversary itself is in the year that ends on it (Guidelines A-X, 5.2.4). Each validated state takes the later years (Art. 141(1) EPC), or the EPO for a Unitary Patent (Rule 13(1) UPR). A national fee that falls due within two months of the mention is validly paid in those two months without a national surcharge (Art. 141(2) EPC).

The library has no calendar of a national office. A national date is the date of the law; when it is a Saturday or a Sunday, a `closed-day` note names the national rule that may extend it. A national holiday gives no note. No national date is later than the law. Version 1 of each national rule applies to a year due on or after 2026-01-01: the national texts were read on 2026-12-02 and agree with the EPO table "National law relating to the EPC", VI.A, situation of January 2026.

### The offices after grant

| Rule | Right | Due date | Earliest day | Without surcharge | End of grace | Surcharge | Closed day | Sources |
|---|---|---|---|---|---|---|---|---|
| `up.renewal` v1 | Unitary Patent, years 2 to 20, to the EPO | last day of the month of the anniversary (Rule 13(2) UPR) | 3 months before, month end to month end | the due date, moved by Rule 134(1) EPC when closed (UP Guidelines 3.8); Rule 13(4) and (5) UPR near the registration | last day of the 6th month, then Rule 134(1) EPC (UP Guidelines 3.11) | 50 % (Art. 2(1), item 2, RFeesUPP) | Rule 20(2)(g) UPR, Rule 134 EPC | [Rule 13 UPR](https://www.epo.org/en/legal/up-upc/2022/upr_13.html), [Rule 14 UPR](https://www.epo.org/en/legal/up-upc/2022/upr_14.html), [Rule 20 UPR](https://www.epo.org/en/legal/up-upc/2022/upr_20.html), [RFeesUPP Art. 2](https://www.epo.org/en/legal/up-upc/2022/upf_2.html), [UP Guidelines 2026](https://link.epo.org/web/legal/guidelines-up/en-up-guidelines-2026-hyperlinked.pdf) |
| `ep.renewal.de` v1 | DE, from year 3, to the DPMA | last day of the month of the anniversary (§ 3(2) PatKostG) | 1 year before (§ 5(2) PatKostG) | end of the 2nd month after the due date (§ 7(1)) | end of the 6th month (§ 7(1)) | EUR 50 | § 193 BGB, § 18a DPMAV | [PatKostG](https://www.gesetze-im-internet.de/patkostg/BJNR365610001.html), [IntPatÜbkG](https://www.gesetze-im-internet.de/intpat_bkg/BJNR206499976.html), [DPMA](https://www.dpma.de/service/gebuehren/gebuehren-fuer-patente), [EPO VI.A DE](https://www.epo.org/en/legal/national-law/2026/via/de.html) |
| `ep.renewal.fr` v1 | FR, from year 2, to INPI | last day of the month of the anniversary (R. 613-46 CPI) | 1 year before | none | 6 months from the due date (L. 612-19, R. 613-47, R. 618-3 CPI); from the end of the Art. 141(2) period for a fee in it (R. 614-16 CPI) | 50 % | R. 618-3, R. 614-20 CPI | [CPI](https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006069414), [INPI](https://www.inpi.fr/realiser-demarches/propriete-intellectuelle/prolonger-validite-de-son-brevet-annuites), [EPO VI.A FR](https://www.epo.org/en/legal/national-law/2026/via/fr.html) |
| `ep.renewal.gb` v1 | GB, from year 5, to the UKIPO | last day of the month of the anniversary (rules 37, 38 PR); the first fee after a late grant by rule 37(4) PR | first day of the 3-month renewal period; for rule 37(4) case A, the mention | the due date | end of the 6th month after the due month (s. 25(4) PA) | each month: £0, then £24 to £120 (to 2026-03-31) or £32 to £160 (from 2026-04-01), by the day of payment | s. 120(2) PA | [PA 1977](https://www.legislation.gov.uk/ukpga/1977/37/section/25), [PR 2007](https://www.legislation.gov.uk/uksi/2007/3291/part/3), [PFR 2007 Sch. 2](https://www.legislation.gov.uk/uksi/2007/3292/schedule/2), [S.I. 2026/183](https://www.legislation.gov.uk/uksi/2026/183/regulation/1), [EPO VI.A GB](https://www.epo.org/en/legal/national-law/2026/via/uk.html) |
| `ep.renewal.nl` v1 | NL, from year 4, to Octrooicentrum Nederland | last day of the month of the date of filing (art. 61(2) ROW) | no legal limit: the mention | none; a first fee within two months of the mention to the end of that month (art. 61(2), 2nd sentence) | 6 calendar months (art. 62 ROW) | 50 % (art. 6(8) UB) | art. 16 ROW | [ROW](https://wetten.overheid.nl/BWBR0007118/2023-06-01), [UB](https://wetten.overheid.nl/BWBR0007246/2016-10-07), [OCNL](https://www.octrooicentrum.nl/octrooien/octrooi-beheren-en-handhaven/instandhoudingstaksen-octrooi-betalen), [EPO VI.A NL](https://www.epo.org/en/legal/national-law/2026/via/nl.html) |
| `ep.renewal.it` v1 | IT, from year 5, to UIBM | within the month of filing (art. 227(1) CPI) | no limit (art. 227(6)): the mention | none | 6 months (art. 227(4), (5) CPI) | EUR 100 | art. 3(1) D.M. 33/2010 | [CPI art. 227](https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-02-10;30~art227), [UIBM](https://uibm.mise.gov.it/index.php/it/brevetti/vita-di-un-brevetto/mantenere-un-brevetto), [EPO VI.A IT](https://www.epo.org/en/legal/national-law/2026/via/it.html) |
| `ep.renewal.es` v1 | ES, from year 3, to the OEPM | last day of the month of the anniversary (art. 184(2) Ley 24/2015) | the day after the due date | 3 calendar months (art. 184(3); art. 68(1) RD 316/2017) | 6 months after those 3 (art. 185(1)) | 25 % in the first 3 months, 50 % in the next 3 | art. 30(5) Ley 39/2015 | [Ley 24/2015](https://www.boe.es/buscar/act.php?id=BOE-A-2015-8328), [RD 316/2017](https://www.boe.es/buscar/act.php?id=BOE-A-2017-3550), [OEPM](https://www.oepm.es/export/sites/oepm/comun/documentos_relacionados/Tasas/Instrucciones_pago_tasas.pdf), [EPO VI.A ES](https://www.epo.org/en/legal/national-law/2026/via/es.html) |
| `ep.renewal.ch` v1 | CH and LI, from year 4 (year 3 when due on or after 2027-03-01), to the IGE | last day of the month of filing (Art. 18(2) PatV 1977; Art. 14(3) PatV 2026) | 2 months before | end of the 3rd month after the due date | end of the 6th month | CHF 50 | Art. 20(3) VwVG | [PatV 1977](https://www.fedlex.admin.ch/eli/cc/1977/2027_2027_2027/de), [PatV 2026](https://www.fedlex.admin.ch/eli/cc/2026/291/de), [GebV-IGE](https://www.fedlex.admin.ch/eli/cc/2016/777/de), [EPO VI.A CH](https://www.epo.org/en/legal/national-law/2026/via/ch.html) |
| `us.maintenance` v1 | US utility patent, 3 fees, to the USPTO | 3.5, 7.5 and 11.5 years after grant (MPEP 2504) | 3, 7 and 11 years after grant (37 CFR 1.362(d); not in advance, MPEP 2506) | the due date | the 4th, 8th and 12th anniversary of grant (1.362(e)); then the patent expires (1.362(g)) | `fee-schedule`: 37 CFR 1.20(h), by entity status | 1.362(f), 35 U.S.C. 21(b); the expiry does not move | [35 U.S.C. 41](https://www.law.cornell.edu/uscode/text/35/41), [37 CFR 1.362](https://www.ecfr.gov/current/title-37/chapter-I/subchapter-A/part-1/subpart-B/subject-group-ECFR335b8caa4be3dd2/section-1.362), [MPEP 2506](https://www.uspto.gov/web/offices/pac/mpep/s2506.html) |

Every national rule takes no earliest day before the mention of grant. Version 1 does not know: the national rules after a final refusal of unitary effect (Art. II § 15(3) IntPatÜbkG; art. R. 614-16 CPI, second paragraph), re-establishment and restoration in a state or for the Unitary Patent (Rule 13(6), Rule 22 UPR), the Spanish regularisation after the six months (art. 184(3) Ley 24/2015: the library keeps the end of the six months), a seizure or mortgage that delays a lapse (art. 109 Ley 24/2015), licence-of-right reductions, the 3-to-5 years fee of DE (No. 312 205), and the US patent term (term adjustment, terminal disclaimer).

### Open questions after grant

1. **No national calendars.** The EPO no longer publishes the closing days of the national offices (the last list with them is OJ EPO 2020, A9). The library keeps each national date and gives a `closed-day` note only for a Saturday or a Sunday. FlowLeap can add a calendar for an office from its own list (the DPMA, OCNL and the UK bank holidays publish one).
2. **A due date on a closed day in a state.** The national rules extend a period; the texts do not say in clear words that a due date is a period (DE, CH, NL). For FR, the EPO table VI.A says that the due date is deferred to the next working day. The library keeps the due date in each state, which is the earlier, safe day. For the Unitary Patent, UP Guidelines 3.8 say that the last day of payment moves; the library moves it.
3. **Six months from a due date at the end of a short month (NL, IT).** The same day number (28 August) or the last day of the sixth month (31 August)? The library takes the earlier day and gives an open-question note. For FR, art. R. 618-3 CPI ends a period in months on the same day number as its start event (the due date), which is the library's day; the library still gives the note, because the INPI counts "from the day after". DE, CH, GB, the Unitary Patent and ES count to the end of a month by their own text.
4. **Rule 13(5) UPR.** The texts do not say whether the six months of grace from the notification end on the same day number or at the end of the month, or from which day the three months of prepayment count. The library takes the earlier end and the later first day.
5. **GB: a mention on an anniversary.** Read word for word, rule 37(4)(a)(ii) PR names the next anniversary, so no UK fee would be due for the next year. MoPP 25.08 says that the fees are due for each year after the year of the mention. The library gives the fee of that year by case A, so that no fee is missed, and gives a note.
12. **The Unitary Patent: the request date.** A payment is valid on or after the request for unitary effect (UP Guidelines 3.9). Without `requestedOn` the library takes the notification of the registration as the first day, with a note.
6. **GB: the month bands after an excluded day.** When the due date is an excluded day, the texts do not say whether the six months and the month bands count from the due month or from the extended day. The library counts from the due month.
7. **ES: the earliest day.** The OEPM says "not before the due date"; the EPO table says "the day following the due date". The library takes the day after.
8. **IT: the amount of the late fee.** EUR 100 comes from the UIBM pages and the EPO table; the decree of 2 April 2007 was not read.
9. **FR: the French texts** were read through a fetch tool, because Legifrance refuses automated downloads; the INPI page and the EPO table agree with each date. An attorney should compare the quotes with Legifrance.
10. **US: a day that the month does not have.** For a grant on the 31st the due date takes the last day of the month (the earlier day); for a grant on 29 February the window opens on 1 March (the later day). No official text says which day applies.
11. **Filing on 29 February.** The texts do not say whether the patent year ends on 28 February or 1 March of a year without 29 February. `renewalSchedule` refuses a mention on 1 March of such a year.

## Calendars

Rule 134(1) EPC extends a period that ends on a day on which at least one EPO filing office (Munich, The Hague, Berlin) is closed. The library treats every Saturday and Sunday as a closed day. Each calendar lists the other closing days of one year, copied from the EPO notice for that year. A day on which only one filing office is closed is in the list.

| Calendar | Source | File |
|---|---|---|
| EPO 2025 | [OJ EPO 2024, A91](https://www.epo.org/en/legal/official-journal/2024/10/a91) | `src/calendars/epo-2025.ts` |
| EPO 2026 | [OJ EPO 2025, A40](https://www.epo.org/en/legal/official-journal/2025/06/a40) | `src/calendars/epo-2026.ts` |
| EPO 2027 | [OJ EPO 2026, A30](https://www.epo.org/en/legal/official-journal/2026/06/a30) | `src/calendars/epo-2027.ts` |

The EPO closure from 24 December 2025 to 1 January 2026 is in these two calendars. A period that ends in it ends on 2 January 2026, as the [EPO notice of 11 December 2025](https://www.epo.org/en/service-support/website-updates/epo-offices-closed-24-december-2025-1-january-2026) states.

### The horizon alarm

A calendar covers one year, and the office publishes it only some months before that year. A year with no calendar makes a period rule refuse the trigger, or give a provisional day with a `calendar-missing` note. The horizon alarm tells the maintainers before that occurs.

```bash
node scripts/horizon-check.mjs
```

The check prints the last day that the shipped calendars of each office cover. It ends with 1 when an office does not have the necessary months from today: 8 months for the EPO and the WIPO International Bureau, 12 months for the DPMA in Munich. `--as-of YYYY-MM-DD` gives the check a different day. The workflow `.github/workflows/horizon.yml` runs the check each Monday and opens one issue with the label `calendar-horizon` when it fails. GitHub stops a scheduled workflow after 60 days with no activity in the repository; start it again on the Actions page.

A service can make the same check at run time with `hasCalendarHorizon(office, asOf, months, calendars)`.

## Golden cases

`cases/<rule id>.v<version>.json` holds the golden cases of one rule version. Each case has the trigger input and the expected result: the due date, the trace and the notes, or the error. The test runner computes each case with the shipped calendars and compares. The tests fail when a rule version has no case file.

The cases of `ep.r71-3.grant-communication` version 1:

| Case | Document date | Due date |
|---|---|---|
| Plain period | 2025-09-30 | 2026-01-30 |
| Month end, 30 October | 2025-10-30 | 2026-03-02 (28 February is a Saturday) |
| Month end, 31 October | 2025-10-31 | 2026-03-02 (28 February is a Saturday) |
| Month end in a month of 30 days | 2025-12-31 | 2026-04-30 |
| Saturday | 2025-06-11 | 2025-10-13 |
| Closing day that is not a weekend (Ascension Day) | 2025-01-29 | 2025-05-30 |
| 24 December 2025, in the closure | 2025-08-24 | 2026-01-02 |
| 1 January 2026, in the closure | 2025-09-01 | 2026-01-02 |
| Receipt 11 days after the document date | 2025-03-03 | 2025-07-03, with a late-receipt note |
| Receipt 7 days after the document date | 2025-03-03 | 2025-07-03, no note |
| Document date before 1 November 2023 | 2023-10-31 | `rule-not-effective` |
| Due date in 2027 | 2026-09-15 | 2027-01-15 |
| 24 December 2026, the closure continues into 2027 | 2026-08-24 | 2027-01-04 |
| EP23771920, the R71(3) of the seed case `r71-3-en-open` | 2026-09-29 | 2027-01-29 |
| Run of closed days: Good Friday to Easter Monday 2027 | 2026-11-26 | 2027-03-30 |
| International Women's Day 2027 (Berlin only) | 2026-11-08 | 2027-03-09 |
| 24 December 2027, the closure continues into 2028 | 2027-08-24 | `calendar-missing` |
| Event `EPO:R161(1)` | 2025-03-03 | `unknown-event` |

The file has more cases for closed document dates, runs of closed days, days on which only one filing office is closed, the month-end boundaries, the seven-day boundary of late receipt, receipt before the document date, and closures that continue into a year without a calendar. `test/oracle.test.mjs` compares the rule with an independent oracle for every document date from 2023-09-01 to 2027-12-31. `node scripts/mutation-check.mjs` applies likely bugs to `src/` one at a time and fails when the tests do not catch one.

The cases of `ep.a94-3.examination-communication` version 1. Each case in the file has a `derivation` that gives the steps from the legal text:

| Case | Document date | Period | Due date |
|---|---|---|---|
| EP23755468, a real communication of the seed firm | 2026-06-09 | 4 months | 2026-10-09 |
| EP24166597, a real communication of the seed firm | 2026-09-18 | 4 months | 2027-01-18 |
| Two months | 2025-07-15 | 2 months | 2025-09-15 |
| Six months | 2025-09-30 | 6 months | 2026-03-30 |
| Month end, 31 May | 2026-05-31 | 4 months | 2026-09-30 |
| Month end, 31 October | 2025-10-31 | 4 months | 2026-03-02 (28 February is a Saturday) |
| Saturday | 2026-06-10 | 4 months | 2026-10-12 |
| Sunday | 2026-06-11 | 4 months | 2026-10-12 |
| Closing day (Ascension Day 2026) | 2026-01-14 | 4 months | 2026-05-15 |
| Good Friday to Easter Monday 2027 | 2027-01-26 | 2 months | 2027-03-30 |
| 24 December 2026, the closure continues into 2027 | 2026-06-24 | 6 months | 2027-01-04 |
| Receipt 11 days after the document date | 2026-06-09 | 4 months | 2026-10-09, with a late-receipt note |
| No period, or `null` | 2026-06-09 | none | `period-missing` |
| One month, zero months, seven months | 2026-06-09 | 1, 0, 7 | `period-out-of-range` |
| 4.5 months, or the text `"4"` | 2026-06-09 | 4.5, `"4"` | `invalid-input` |
| Document date before 1 November 2023 | 2023-10-31 | 4 months | `rule-not-effective` |
| Due date in 2028 | 2027-09-15 | 4 months | `calendar-missing` |

The file has more cases for three and five months, month ends with two and six months, a day on which only The Hague is closed, the seven-day boundary of late receipt, and a late receipt when the period ends on a Saturday. `test/oracle.test.mjs` compares the rule with the oracle for every document date from 2023-09-01 to 2027-12-31 and every period from 2 to 6 months.

The cases of `ep.renewal.application` version 1. Each case gives the years that it checks, with the earliest day, the due date, the last day without the additional fee, the end of grace and the kinds of the notes, derived by hand:

| Case | Facts | Result |
|---|---|---|
| Plain | filing 2023-06-15 | year 3: 2024-12-31, 2025-06-30, grace 2026-01-02 (closure); year 4: grace 2027-01-04; year 5: grace 2028-01-01 (2027-12-31 is closed, and 2028 has no calendar), with a `calendar-missing` note; year 20: the plain days, with the note |
| Closed due dates | filing 2023-05-02 | due 2025-05-31 (Sat) and 2026-05-31 (Sun) stay, with a note |
| Before 1 April 2018 | filing 2015-06-15 | years 3 and 4 `rule-not-effective` (earliest 2018-03-31), year 5 the plain days of 2019, with a `calendar-missing` note |
| Divisional, back fee and a fee in the four months | parent 2022-09-10, filed 2025-08-20 | year 3 due 2025-08-20, both without the additional fee to 2025-12-22 |
| Divisional, earliest day | parent 2023-01-10, filed 2024-09-01 | year 3 earliest 2024-09-01 |
| Divisional of a parent of 2015 | parent 2015-03-10, filed 2025-08-20 | years 3 to 11 due 2025-08-20, to 2025-12-22 |
| Divisional, only Rule 134(1) reaches the due date | parent 2022-12-05, filed 2025-08-30 | year 4 keeps 2025-12-31, with an open question |
| Divisional filed on a due date | parent 2023-04-10, filed 2025-04-30 | already due; grace 2025-10-30, with an open question |
| Divisional, due on the last day of the four months | parent 2022-09-12, filed 2025-05-30 | year 4 within the four months |
| Euro-PCT deferral | no priority, filing 2023-09-05 | due 2026-04-05, without the additional fee to 2026-04-07, grace 2026-10-05 |
| Euro-PCT, no deferral | priority 2023-01-10, filing 2024-01-08 | due 2026-01-31 |
| Re-establishment (a) | loss 2025-01-20, notified 2025-06-10 | year 3 due 2025-06-10, to 2025-10-10, grace 2025-12-10 |
| Re-establishment (b) | loss 2025-05-15, notified 2025-07-01 | year 3 grace 2026-01-02 |
| Re-establishment, a fee in the four months | loss 2025-07-01, notified 2025-08-05 | year 3 without the additional fee to 2025-12-05 |
| Re-establishment, loss on the last day of grace | loss 2025-09-30 | no change, with an open question |
| Invalid facts | five cases | `invalid-input` |

Each rule after grant has its own case file (`cases/up.renewal.v1.json`, `cases/ep.renewal.<state>.v1.json`, `cases/us.maintenance.v1.json`), with the first year after grant, Art. 141(2) EPC, the special rules of each state (GB rule 37(4) and the month bands across 1 April 2026, the NL month end, the FR grace after Art. 141(2), the CH 3rd-year fee from 2027-03-01, the ES surcharge bands), Rule 13(4) and (5) UPR, and the US windows. `cases/schedule.json` checks `renewalSchedule`: the switch at grant early in a patent year, on an anniversary and on the day after it, a Unitary Patent with three states, a withdrawal, a lapse, and each refused combination. `test/schedule.test.mjs` checks the refusals of unparsed facts.

`test/renewal.test.mjs` checks the examples of Guidelines A-X, 5.2.4 and A-IV, 1.4.3 with calendars that close only weekends (the A-IV example moves 28 years later, which keeps every weekday), each trace step and its citation, and the refusals. `test/oracle.test.mjs` compares each year with an oracle written from the text, for every filing date from 2016-01-01 to 2025-12-31.

## Add a rule version

1. Do not change a released rule version. A change of the law, or of our reading of it, is a new version.
2. Add the file `src/rules/<rule id>.v<version>.ts`. Make the rule with `defineRule`, or a renewal rule with `defineRenewalRule`. Give the legal sources with their URLs, `effectiveFrom`, `effectiveTo`, the triggers, and `reviewedBy`. When the office sets the period in the document, give `setPeriod` with the range that the law allows; `due` then gets the checked `periodMonths`. When the new version replaces an old one, set `effectiveTo` of the old version to the day before `effectiveFrom` of the new version.
3. Add the rule to `rules` (or `renewalRules`) in `src/index.ts`. When the new version corrects a wrong reading of the law, give the old version `replacedBy` with the id and the number of the new version: `rulesFor` then gives only the new version.
4. Write `cases/<rule id>.v<version>.json` first. Derive each expected date from the legal text, not from a run of the code.
5. Run `npm run build` and `npm test`. Commit `dist/` with the source.

## Add a calendar

1. Find the EPO notice of the closing days of the year in the Official Journal.
2. Copy each closing day other than Saturday and Sunday into `src/calendars/epo-<year>.ts`, with its name. Cite the notice and its URL in `source`.
3. Add the calendar to `epoCalendars` in `src/index.ts`, and add a golden case that needs it.
4. Run `node scripts/horizon-check.mjs`. It must end with 0.

## Develop

```bash
npm ci
npm run build
npm test
```

`npm test` runs the tests with `node --test` on the TypeScript source. It fails when line, branch or function coverage of `src/` is below 100 %. The package test imports the built `dist/`, so build first. CI runs the build and the tests on Node 22 and 24, and fails when `dist/` differs from the build of `src/`.

## Sources

The closing days and the legal citations come from the European Patent Office: the European Patent Convention, the Rules relating to Fees, the Guidelines for Examination in the EPO (April 2026 edition), the decision J 4/91 of the Legal Board of Appeal, OJ EPO 2018, A2, OJ EPO 2022, A101, OJ EPO 2023, A29, OJ EPO 2024, A91, OJ EPO 2025, A40, OJ EPO 2026, A30, and the EPO notice of 11 December 2025, all on [epo.org](https://www.epo.org). Source: European Patent Office.

## License

MIT. See [LICENSE](LICENSE).
