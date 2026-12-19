# Independent check of the F58 prosecution pack (23 rules, 7 calendars)

Date: 2026-12-19. Checker: four separate agents that did not write the rules, one each for the EPO rules, the DPMA rules, the PCT rules and the calendars. Each agent read the source, fetched the official texts itself, and derived the dates by hand, not with the code. A fifth pass repeated the main findings against the repository (the calendar results below) and the law pages (the two IntPatÜbkG addresses). No attorney took part. `reviewedBy` stays `null` on each rule.

Scope: commit `bf70879` on `main` (`0ab0f05`): `src/rules/epo-prosecution.v1.ts`, `src/rules/dpma-prosecution.v1.ts`, `src/rules/pct-prosecution.v1.ts`, `src/rules/factories.ts`, the calendars `dpma-munich-2025` to `-2028` and `wipo-ib-2025` to `-2027`, and the case files of the 23 rules.

Result: 10 rules agree with the texts. 7 rules can give a date that is later than the true last day, which is the fault that the library must never have. 6 rules have a fault of remedy, range, citation or effective date that gives no late date. No consumer pins this commit.

## 1. Rules that can give a late date, and two remedies that can mislead

| Rule | Fault | Text | Correction |
|---|---|---|---|
| `ep.r70a.eesr-reply` | Counts 6 months from a notification, with the delivery step. The period of Rule 70a(1) is the period of Rule 70(1), which counts from the mention of the search report in the Bulletin. The communication comes about one week after the mention, so the date is about one week late. | [Rule 70a EPC](https://www.epo.org/en/legal/epc/2020/r70a.html): "within the period referred to in Rule 70, paragraph 1"; [Guidelines C-II, 3.3](https://www.epo.org/en/legal/guidelines-epc/2026/c_ii_3_3.html): the communication "is issued shortly after the mention ... (in general, this is approximately one week later)" | Count from the Bulletin date, `delivery: false`. Keep the notification anchor only for the Rule 70(2)/70a(2) communication after a supplementary European search ([Guidelines A-XIV, 5.2](https://www.epo.org/en/legal/guidelines-epc/2026/a_xiv_5_2.html)). |
| `ep.r70-2.confirm-proceed` | The same fault for a Euro-direct application. The rule is correct only for a Euro-PCT application with a supplementary search. | [Guidelines C-II, 1.1](https://www.epo.org/en/legal/guidelines-epc/2026/c_ii_1_1.html): "This six-month period is calculated from the mention of the European search report's publication in the European Patent Bulletin."; [C-II, 1.2](https://www.epo.org/en/legal/guidelines-epc/2026/c_ii_1_2.html): Euro-PCT, "within six months of that communication's notification" | Two anchors: the Bulletin date (Euro-direct) and the notification (Euro-PCT). |
| `ep.r36.divisional-window` | Gives a `due` 4 months after the Rule 71(3) communication. The true last day is the day before the mention of grant, which can be earlier when the applicant approves early. Rule 134 does not apply and no remedy exists. | [Guidelines A-IV, 1.1.1](https://www.epo.org/en/legal/guidelines-epc/2026/a_iv_1_1_1.html): "An application is pending up to (but not on) the date that the European Patent Bulletin mentions the grant of the patent. Rule 134 does not apply in this case."; "the provisions on re-establishment of rights and further processing do not apply to the filing of divisional applications" | Do not give this as a period rule. A reminder is not a computed last day. |
| `pct.a22-39.national-phase` | (a) 30 months for all offices, with no note that Luxembourg and the United Republic of Tanzania keep 20 months under Chapter I. (b) The roll uses the calendar of the International Bureau, but no national phase document goes to the International Bureau. Case 2 (2024-07-01, expected 2027-01-04) has a roll with no legal basis. | [Article 22 PCT](https://www.wipo.int/pct/en/texts/articles/a22.html), Editor's Note; [WIPO reservations](https://www.wipo.int/en/web/pct-system/texts/reservations/res_incomp); [Rule 80.5 PCT](https://www.wipo.int/pct/en/texts/rules/r80.html): "any document or fee must reach a national Office or intergovernmental organization" | Give the 30-month day with no roll, as the floor, with a note for the two states and a note that each office applies its own closed days. |
| `pct.ch2.demand` | The roll uses the International Bureau calendar. The demand goes to the International Preliminary Examining Authority. Case 2 (expected 2027-08-03) is one day late for the EPO as that authority: the EPO calendar of this package gives 2027-08-02 as an open day. A late demand is considered not submitted. | [Article 31(6)(a) PCT](https://www.wipo.int/pct/en/texts/articles/a31.html); [Rule 54bis.1(b) PCT](https://www.wipo.int/pct/en/texts/rules/r54bis.html) | No roll, or a roll on the calendar of the authority that the caller names. |
| `pct.a8.priority-year` | The roll uses the International Bureau calendar. The office is the receiving office. Case 2 (2025-07-31, expected 2026-08-03) is three days late for the EPO or the DPMA as receiving office: the two calendars of this package give 2026-07-31 as an open day. | [Rule 2.4(b) PCT](https://www.wipo.int/pct/en/texts/rules/r2.html); Paris Convention Art. 4C(3) | No roll, or a roll on the calendar of the receiving office that the caller names. |
| `dpma.gebrmg-5.utility-model-branchoff` | The limit of ten years from the filing date of the patent application is not in the rule, and the rule has no input for that date. When the patent ends late in its life, the date is after the true last day. | [§ 5 Abs. 1 Satz 3 GebrMG](https://www.gesetze-im-internet.de/gebrmg/__5.html): "jedoch längstens bis zum Ablauf des zehnten Jahres nach dem Anmeldetag der Patentanmeldung" | The earlier of the month-end date and the filing date plus ten years. |
| `ep.a108.appeal-notice`, `dpma.patg-73.appeal-bpatg` (remedy only) | Each names re-establishment with no condition. It is not open to an opponent for the notice of appeal (EPO), and not for the appeal of an opponent against the maintenance of the patent (DPMA). The date is correct; the remedy can mislead. | [Guidelines E-VIII, 3.1.2](https://www.epo.org/en/legal/guidelines-epc/2026/e_viii_3_1_2.html), G 1/86; [§ 123 Abs. 1 Satz 2 Nr. 2 PatG](https://www.gesetze-im-internet.de/patg/__123.html) | A note on the party. |

Checked in the repository on 2026-12-19 with `rollClosure` and the shipped calendars: 2026-07-31 is open for `EPO` and `DPMA-MUNICH` and rolls to 2026-08-03 for `WIPO-IB`; 2027-08-02 is open for `EPO` and rolls to 2027-08-03 for `WIPO-IB`.

## 2. Faults that give no late date

| Item | Fault | Text | Effect |
|---|---|---|---|
| DPMA calendars 2025, 2027, 2028 | The legal holidays of the Jena and Berlin sites are missing. A holiday at one site of the DPMA extends a period, at whichever site the act is done. Missing weekdays: 2025-10-31, 2027-03-08, 2027-09-20, 2028-03-08, 2028-09-20, 2028-10-31, and 2025-05-08 (Berlin, one time; from secondary sources only). The comment of `dpma-munich-2025.ts` and the two cases named "does NOT roll DPMA Munich" state the opposite of the law. `ep-renewal-de.v1.ts` of this package already cites § 18a DPMAV. | [§ 18a DPMAV](https://www.gesetze-im-internet.de/dpmav_2004/__18a.html): "an mindestens einer der Dienststellen des Deutschen Patent- und Markenamts geltenden gesetzlichen Feiertag"; [DPMA, opening hours](https://www.dpma.de/dpma/kontakt/oeffnungszeiten/index.html) | The date is one day early. The office code `DPMA-MUNICH` names the wrong thing: the calendar is of the DPMA, all sites. |
| `dpma.patg-45.office-action` | The range of 2 to 8 months has no source. § 45 PatG gives no range. The texts give one month as the minimum, four months as usual, and up to twelve months in one case. | [§ 18 Abs. 1 DPMAV](https://www.gesetze-im-internet.de/dpmav_2004/__18.html); [Prüfungsrichtlinien of 2 March 2026](https://www.dpma.de/fileadmin/user_upload/Dokumente/Formulare/Deutsch/patent/p2796.pdf), 2.5 | The rule refuses valid periods of 1 month and of 9 to 12 months. The case "period outside 2-8 month range is refused" holds the wrong range. |
| `dpma.intpatueg-31.de-national-phase` | "§ 31 IntPatÜG" does not exist. The source address in `legalSource` returns 404 (checked 2026-12-19). `effectiveFrom` tests the priority date against 2022-05-01, but the DPMA applies 31 months to each application whose 30 months had not ended on 2022-04-30. The case "date before 1 May 2022 ... is refused" is not the law. | [Art. III § 4 Abs. 2 IntPatÜbkG](https://www.gesetze-im-internet.de/intpat_bkg/art_iii__4.html) (returns 200); DPMA Mitteilung Nr. 3/22 | A refusal for old files, and a dead link. The same wrong citation is in the note of `pct.a22-39.national-phase`. |
| `dpma.patg-41.priority-year` | § 41 Abs. 1 PatG holds the 16 months of the declaration, not the 12 months of priority. | Paris Convention Art. 4C(1), (2) | Citation only. |
| `dpma.patg-59.opposition` | `effectiveFrom` 2014-04-01 tests the publication date. The nine months apply to grants published from about January 2014. Read in a copy only, not in a primary text. | § 59 Abs. 1 PatG | A refusal for old files. |
| DPMA base sources | § 99 PatG is about the Patentgericht, not the DPMA. `effectiveFrom` 2000-01-01 is not a date of the law. | [§ 99 PatG](https://www.gesetze-im-internet.de/patg/__99.html) | Citation only. |
| WIPO calendars | Each day is correct (see part 4). The notices cited are those of the Hague and Madrid systems, and the address is the start page of the PCT Gazette. The PCT sources are PCT Newsletter 12/2024 and 12/2025. | [PCT Newsletter 12/2024](https://www.wipo.int/documents/d/pct-system/newsletters-en-2024-pct_news_2024_12.pdf), [12/2025](https://www.wipo.int/documents/d/pct-system/newsletters-en-2025-pct_news_2025_12.pdf) | Citation only. |
| PCT factory | The `start` step cites Rule 80.1 PCT (periods in years). Rule 80.2 applies to months. `legalSource` of the priority rule does not have Rule 2.4 PCT. | [Rule 80 PCT](https://www.wipo.int/pct/en/texts/rules/r80.html) | Citation only. |
| Remedies | `ep.a122.re-establishment`, `dpma.patg-123.re-establishment` and `dpma.patg-123a.further-processing` are names with no rule. No rule computes the two months of Rule 136(1) EPC. | — | `ruleById` gives nothing for a named remedy. |

## 3. Rules that agree

For each rule the agent confirmed the length, the start event, the delivery step, the effective date and the remedy, and derived two golden cases by hand.

| Rule | Text | Cases by hand |
|---|---|---|
| `ep.r70-1.exam-request` | Rule 70(1) EPC; Guidelines A-VI, 2.3 | 2025-09-19; 2026-03-02 |
| `ep.r161-162.euro-pct-reply` | Rules 161, 162(2) EPC; Guidelines A-XIV, 2.1 | 2025-11-12; 2026-04-07 |
| `ep.r159.euro-pct-entry` | Rule 159(1) EPC; Guidelines A-XII, 3.2 | 2026-01-15; 2026-01-07 |
| `ep.a87.priority-year` | Art. 87(1), Art. 121(4), Rule 136(1) EPC; Guidelines A-III, 6.6 | 2026-03-10; 2025-02-28 |
| `ep.a99.opposition` | Art. 99(1) EPC; no remedy for an opponent (Guidelines D-III, 1) | 2025-11-12; 2026-05-26 |
| `ep.a108.appeal-notice` | Art. 108 EPC (date; see part 1 for the remedy) | 2026-04-10; 2025-05-06 |
| `ep.a108.appeal-grounds` | Art. 108 EPC | 2026-06-10; 2026-06-05 |
| `ep.r135.further-processing` | Rule 135(1) EPC; Guidelines E-VIII, 3.1.1 | 2026-07-13; 2026-05-15 |
| `dpma.patg-40.internal-priority` | § 40 Abs. 1 PatG; no re-establishment (§ 123 Abs. 1 Satz 2 Nr. 3) | 2026-06-10; 2026-01-07 |
| `dpma.patg-44.exam-request` | § 44 Abs. 2 PatG | 2027-03-01; 2028-11-02 |
| `dpma.patg-59.opposition` | § 59 Abs. 1 PatG (date; see part 2 for the effective date) | 2026-02-12; 2027-05-18 |
| `dpma.patg-73.appeal-bpatg` | § 73 Abs. 2 PatG (date; see part 1 for the remedy) | 2026-07-10; 2026-03-02 |
| `pct.a19.amendments` | Rule 46.1, 46.2 PCT: the amendments go to the International Bureau | 2026-08-03; 2026-06-01 |

Shared computation: Rule 131(2) and (4) and Rule 134(1) EPC, Rule 126(2) and 127(2) EPC with OJ EPO 2022, A101 and 2023, A29, §§ 187 and 188 BGB, and Rule 80.2 PCT agree with `addMonths`, `startDay` and the roll. `extendProsecutionRule` refuses each fixed period and extends only a period that the office sets. A count from the document date is the true day or an earlier day for DPMA service (§ 127 PatG, § 4 Abs. 2 VwZG) and for Rule 80.6 PCT.

## 4. Calendars

| Calendar | Result | Source |
|---|---|---|
| `wipo-ib-2025` | The eight days agree. | PCT Newsletter 12/2024 |
| `wipo-ib-2026` | The eight days agree, with 31 July 2026 (Swiss National Day, observed). | PCT Newsletter 12/2025 |
| `wipo-ib-2027` | The eight days agree with the Hague notice No. 11/2026 and the Madrid notice No. 46/2026. The PCT list of the full year was not read. | [Hague No. 11/2026](https://www.wipo.int/documents/d/hague-system/information-notices-en-2026-non-working-days-in-2027.pdf) |
| `dpma-munich-2025` to `-2028` | Each Bavarian day agrees with a hand count from Art. 1 BayFTG and the Easter dates, with Assumption Day for Munich. 2026 and 2027 agree with the table of the DPMA. No listed day is wrong. The days of Jena and Berlin are missing (part 2). | [BayFTG](https://www.gesetze-bayern.de/Content/Document/BayFTG-1); [DPMA](https://www.dpma.de/dpma/kontakt/oeffnungszeiten/index.html) |

No calendar lists a day that is not a closed day.

## 5. Not read

- The usual time from the approval of the text to the mention of grant.
- The date of the Euro-direct Rule 70(2) invitation relative to the Bulletin date.
- The PCT list of the closed days of the International Bureau for all of 2027 (PCT Newsletter 12/2026).
- The holiday laws of Berlin and Thuringia, and the Berlin holiday of 2025-05-08.
- The commencement text of § 18a DPMAV (1 May 2022, from a secondary source) and of the four-day rule of § 4 Abs. 2 VwZG.
- Re-establishment for the branch-off period and for the 31 months of the DPMA.
- The DPMA statement of January 2014 on the nine months, in a primary text.
- The PCT Applicant's Guide.

## 6. What a correction needs

A released rule version does not change. Each rule of part 1 and part 2 needs a version 2, and version 1 gets an `effectiveTo` or is marked as replaced. The golden cases that hold a wrong reading need new cases in the version 2 files, derived from the texts above: the two "does NOT roll DPMA Munich" cases, "period outside 2-8 month range is refused", "date before 1 May 2022 ... is refused", case 2 of `pct.a8.priority-year`, of `pct.ch2.demand` and of `pct.a22-39.national-phase`.
