# Changelog

## Unreleased

- **The horizon alarm.** `scripts/horizon-check.mjs` fails when the shipped calendars of an office end too soon: 8 months for the EPO and the WIPO International Bureau, 12 months for the DPMA in Munich. A weekly workflow runs it and opens one issue. No computed date changes.

## 0.2.0 (2026-12-03)

- **A missing calendar gives the earliest day in time, with a note.** A renewal year that needs a calendar of closed days that is not loaded is no longer refused with `calendar-missing`. It keeps the days that need no calendar (the earliest day of payment and the due date), and a roll of Rule 134(1) EPC stops at the first day of the year with no calendar. A closure only moves a day later, so each day given is the earliest of the days that the full calendar could give. The year gets a note of the new kind `calendar-missing` with the office, the missing calendar years and the days that may be later (`lastDayWithoutSurcharge`, `graceEnd`). The library never fills a stand-in calendar.
- A period rule (`ep.r71-3`, `ep.a94-3`) and `rollClosure` still refuse a missing calendar, as before.
- Every year that 0.1.0 computed is the same in 0.2.0, field for field (`test/calendar-missing.test.mjs`).

## 0.1.0

- The rules R.71(3) and A.94(3) EPC, the EPO calendars of 2025 to 2027, and the renewal schedules of a European application, the Unitary Patent, DE, FR, GB, NL, IT, ES, CH and the US maintenance fees.
