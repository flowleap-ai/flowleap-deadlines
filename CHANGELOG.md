# Changelog

## Unreleased

- **Version 2 of seven prosecution rules.** An independent check found that version 1 of `ep.r70-2.confirm-proceed`, `ep.r70a.eesr-reply`, `ep.r36.divisional-window`, `pct.a8.priority-year`, `pct.ch2.demand`, `pct.a22-39.national-phase` and `dpma.gebrmg-5.utility-model-branchoff` can give a day later than the true last day. Version 2 counts the two Rule 70 periods from the Bulletin mention, gives the day before the mention of grant for a divisional application, does not move a PCT day on the calendar of the International Bureau, and applies the limit of ten years to the branch-off.
- **`replacedBy`.** A rule has `replacedBy`: the version that replaces it because its reading of the law was wrong, or `null`. `rulesFor` does not give a replaced version. Version 1 of each of the seven rules computes as before.
- **New events and inputs.** Version 2 of the two Rule 70 rules triggers on `EPO:ESR-PUB` and `EPO:R70(2)-EURO-PCT`, not on `EPO:R70(2)` or `EPO:R70a`. Version 2 of the divisional rule triggers on `EPO:GRANT`. Version 2 of the branch-off rule needs the filing date of the patent application in `secondaryDate`.
- **New trace steps.** `earlier-of` and `day-before`.
- **The horizon alarm.** `scripts/horizon-check.mjs` fails when the shipped calendars of an office end too soon: 8 months for the EPO and the WIPO International Bureau, 12 months for the DPMA in Munich. A weekly workflow runs it and opens one issue. No computed date changes.

## 0.2.0 (2026-12-03)

- **A missing calendar gives the earliest day in time, with a note.** A renewal year that needs a calendar of closed days that is not loaded is no longer refused with `calendar-missing`. It keeps the days that need no calendar (the earliest day of payment and the due date), and a roll of Rule 134(1) EPC stops at the first day of the year with no calendar. A closure only moves a day later, so each day given is the earliest of the days that the full calendar could give. The year gets a note of the new kind `calendar-missing` with the office, the missing calendar years and the days that may be later (`lastDayWithoutSurcharge`, `graceEnd`). The library never fills a stand-in calendar.
- A period rule (`ep.r71-3`, `ep.a94-3`) and `rollClosure` still refuse a missing calendar, as before.
- Every year that 0.1.0 computed is the same in 0.2.0, field for field (`test/calendar-missing.test.mjs`).

## 0.1.0

- The rules R.71(3) and A.94(3) EPC, the EPO calendars of 2025 to 2027, and the renewal schedules of a European application, the Unitary Patent, DE, FR, GB, NL, IT, ES, CH and the US maintenance fees.
