# ShareBook: Irish CGT calculator (release 1)

Imported from [old_docs/SPEC.md](../old_docs/SPEC.md) ("the source"). Its Appendices A to C remain the detailed design for the parser, form maths and form fill. It is kept on the owner's machine only. Where the two differ, this file wins. The owner confirmed the rules added during import on 2026-12-30.

## Problem and users

People in Ireland who sell shares must work out Capital Gains Tax (CGT) themselves and submit a signed Form CG1, by post or by upload in ROS or myAccount. Brokers do not apply Irish matching rules, and copying figures onto the form is error-prone.

Users: Irish-resident individuals holding shares directly, filing alone or with a spouse. No sign-up. Some have Revolut Profit and Loss PDFs; others only have their own records.

## Goals (measurable)

- G1: From a Revolut P&L PDF or typed trades, produce the year's CGT figures and, for 2025, a filled CG1 ready to sign.
- G2: All vectors in [TEST_VECTORS.md](TEST_VECTORS.md) pass exactly.
- G3: No trade, name, address or PPSN ever leaves the browser.

## Non-goals

Never: placing trades, holding money, linking broker logins, filing with Revenue, exit tax on ETFs and funds, income tax returns, buy or sell recommendations.

Not in release 1 (kept for later, see "Later releases"): accounts, database, saved ledger, reminders, market prices, AI assistant, sale preview, live exemption tracker, transfers between accounts, broker parsers other than Revolut, free-form text input, rights issues, full calculation of the buy-back loss restriction.

## Requirements

### R1 Upload Revolut statements (must)
The user uploads one or more Revolut P&L PDFs per person. They are parsed in the browser as in Appendix A.
Accept: Given a statement whose parsed euro sums are within €0.05 of its Total row, when it is parsed, then every sale is listed and a "matches statement total" badge shows. Given a larger difference, then an amber mismatch warning shows the four differences.
Edge cases: a row without euro values is marked "needs euro values" and blocks the result until typed; the same file uploaded twice is refused with a message; if the same sale row (acquired, sold, ISIN, quantity and euro amounts) appears in two of one person's files, the result is blocked until the user removes a file or confirms they are separate sales; repeats inside one file are kept; a PDF that is not a Revolut P&L, or is password-protected, gives an error naming the file and no figures; dividends appear only in an information box and never enter the CGT figures.

### R2 Type trades in a form (must)
For each person the user can add, edit and remove rows: kind, date, symbol and optional ISIN, plus these fields by kind:

- Buy, sell, RSU vest: quantity, total amount, currency; optional fees (same currency, default 0) and optional exchange rate, in units of the currency per 1 euro, as the ECB quotes it.
- Split: only the ratio, as two whole numbers, new then old: 10-for-1 is `10:1`, a 1-for-3 reverse split is `1:3`. Calculated exactly, never as a rounded decimal. It applies before any trade on the same date.

An RSU vest uses the market value taxed as income as its cost and the vest date as its acquisition date. Sell-to-cover is entered as a normal sale.
Accept: Given a buy of 10 at €1,000 with €1 fee and a later sale of 10 at €1,500 with €2 fee, when calculated, then the net gain is €497.00 (buy fees are added to cost). Given 10 shares bought for €1,000, when a `10:1` split is entered, then the holding is 100 shares costing €1,000. Given 300 shares, when a `1:3` split is entered, then the holding is exactly 100 shares at the same total cost.
Same security: rows match if they share an ISIN, or share a symbol where at least one has no ISIN. Matches chain: if A matches B and B matches C, all three are one security. If a symbol without an ISIN could mean two different ISINs, the result is blocked until the user adds the ISIN. This rule applies everywhere securities are compared.
Edge cases: missing field, zero or negative quantity, future date, or unknown currency marks the field with a reason and blocks the result; up to 10 decimal places in quantity.

### R3 Paste a table (must)
The user can paste rows from a spreadsheet or CSV with the R2 columns, including split ratio and exchange rate. A copyable header row and example are shown.
Accept: Given 50 pasted rows of which 2 are invalid, when pasted, then a preview shows all 50, marks the 2 with reasons, and nothing is added until the user confirms with no invalid rows left.
Edge cases: tab- or comma-separated; dates only as YYYY-MM-DD or DD/MM/YYYY, never guessed as US order; `1,234.56` accepted when tab-separated or quoted; identical rows are kept, with a duplicate warning.

### R4 Match typed sales to purchases (must)
Per person and security: shares sold within four weeks of being acquired are matched to those acquisitions first, latest first; the rest is matched oldest first (FIFO) across buys and RSU vests together. Splits change quantity and unit cost, not total cost. Persons never share lots, losses or exemptions.
Accept: Given buys of 1,000 on 2026-01-02 and 2,000 on 2026-04-01, when 2,000 are sold on 2026-04-14, then all 2,000 match the April lot. Given buys of 1,000 at €1, 200 at €1.50 and 500 at €2, all over four weeks old, when 1,500 are sold, then the cost is €1,900.
Edge cases: row order never changes the result; selling more than is held blocks the result and names the security, date and shortfall, and suggests leaving out the ISIN on all rows of that share if it changed, for example after a reverse split; four weeks means 28 days or fewer; a buy and sale on one date count as buy first, and same-day acquisitions form one lot at average cost; typed sales of one security on one date are one disposal, with one net gain or loss across all its matched lots, so sales of 10 for €1,900 and 10 for €1,100 against lots costing €1,000 and €2,000 give a net of €0, no gain and no loss; cost left over from rounding stays with the last shares of the lot, so total matched cost equals total acquired cost.

### R5 Use the broker's cost for uploaded sales (must)
Uploaded sales use the cost and dates printed by Revolut, because the statement does not show unsold or other shares.
Accept: Given an uploaded statement, when the user has not confirmed "Apart from the shares sold on this statement, I held no shares of these companies at the time of each sale, at Revolut or elsewhere", then the result is labelled "may be wrong" with the reason and a pointer to typing the full history instead.
Edge cases: rows of one security sold on one date are netted as one disposal, as in R4; if the statement itself shows a different matching order from R4 (a sale that used one lot while another listed lot should have gone first), the "may be wrong" label stays even after confirmation; if one person has the same security (rule in R2) in both an upload and typed trades, the result is blocked until one is removed.

### R6 Convert to euro (must)
A typed trade in another currency is converted at the ECB reference rate for its own date, from a rates file shipped with the site. The user can overwrite the rate.
Accept: Given a USD trade on a Saturday, when no rate exists for that date, then the last earlier published rate is used and its date shown.
Edge cases: a trade dated after the last rate in the file, or in a currency the ECB does not list, requires a typed rate; the date of the latest bundled rate is visible.

### R7 Calculate the tax (must)
Per person and household, as in Appendix B, for the chosen tax year. Losses, including those brought forward, are used before the €1,270 exemption. The rate depends on the disposal date: 33% up to 6 October 2026, 31% from 7 October 2026. This replaces the single 33% rate in the source.
Accept: The TEST_VECTORS.md figures for both persons and the household match exactly. Given gains of €10,000 on 2026-06-01 and €1,000 on 2026-11-01 and nothing else, when calculated, then tax is 33% × 8,730 + 31% × 1,000 = €3,190.90.
Edge cases: losses and exemption are set against the earliest disposals' gains first, so 33% gains before 31% gains and January to November before December, and the screen says this is an assumption to confirm with Revenue; the user types prior-year losses; sales outside the chosen year are left out of it and counted on screen; tax years other than 2025 and 2026 are refused.

### R8 Payment dates, interest and surcharge (must)
Show due dates (15 December for January to November disposals; 31 January for December ones), late-payment interest and late-filing surcharge, as in Appendix B. The user enters, for each person, payments of tax (date and amount, excluding interest and surcharge) and one household filing date, default today. If spouses paid together, the user splits the payment between them.
Accept: Given tax of €708.20 due 2025-12-15 and paid 2026-08-20, then interest is €38.46 for 248 days. Given a 2025 return filed on 2026-12-31, then the surcharge is 5% of the tax; on 2027-01-01, 10%, within the caps in Appendix B.
Edge cases: a payment above the tax due shows a reminder to leave out interest; payments apply to the earliest due date first; the interest rate is shown with "check the current rate on revenue.ie".

### R9 Explain every figure (must)
Each disposal can be opened to show the lots used, dates, quantities, cost, proceeds, fees, exchange rates and the rule that chose them. Uploaded sales show "cost from broker".
Accept: Given any disposal, when opened, then its listed parts add up to the net shown.

### R10 Warn about buy-backs (must)
When a sale at a loss is followed by an acquisition of the same security within four weeks, warn that Revenue restricts the loss. The figures are not adjusted.
Accept: Given a sale at a €1,000 loss on 2026-03-14 and a purchase of the same number on 2026-04-01, then the warning names the security, both dates and the loss, and says the tax shown may be too low.
Edge cases: also check acquisition dates visible in uploads; always say that an upload cannot reveal every repurchase.

### R11 Fill the CG1 for 2025 and 2026 (must)
Fill Revenue's blank form for the chosen year as an overlay, as in Appendix C, after previewing every page. Name, address, Eircode and PPSN are typed at this step. Line 28(h) is the household total of the R8 payments, rounded, and is not typed again.
Accept: Given the TEST_VECTORS.md household with €708.20 of tax paid and a filing date on or before 2026-10-31, when exported, then the expected digits are found at the expected box centres, Section 1 shows 7917, and page 7 balance is 0. Given the same household filing on 2026-12-30, then 28(e) is 708, 28(f) is 35 and page 7 payable is 35. The preview shows Line 14 − Line 17 − Line 18 = Line 19.
Corrections to Appendix C, from Revenue's 2025 form and helpsheet: 28(e) excludes surcharges, and the page 7 balance is (e) + (f) + (g) − (h); page 6 boxes (d) and (e) belong to the Expression of Doubt and stay blank.
Edge cases: the Local Property Tax surcharge, 28(g), is not calculated, and the screen says so; a number wider than its boxes, or a character the font cannot print, stops the export with a message; the PPSN format and check letter are validated; Lines 17, 21 to 23 and 25(a) are written when not zero; signatures stay blank.

### R12 Use the 2026 form's own lines (must)
Revenue published the 2026 form on 2026-12-10. Net gains go to line 24(a) at 33% for disposals up to 6 October 2026, line 24(b) at 31% for 7 October to 30 November, and line 25(a) at 31% for December.
Accept: Given 2026 sales in all three periods, when exported, then each net gain is on its own line of the 2026 form. Figures for one year can never fill the other year's form. Until the 2026 export is built, 2026 shows figures and dates only.

### R13 Notices and public pages (must)
Home, calculator, privacy notice and terms. State the limits in section 16 of the source, that this is not tax or investment advice, and that the calculations have not been checked by an accountant.
Accept: Given any result or export step, then a notice says that and asks the user to check every figure before signing.

### R14 Keep my typed trades (could)
The user can download typed trades as a CSV that R3 accepts.
Accept: Given downloaded trades, when pasted back, then the result is identical.

## Quality requirements

- Q0 No lost work: the browser warns before the page is closed or reloaded once data has been entered; opening another page of the site keeps it; a new deployment during a session does not break export.
- Q1 Privacy: during a full run, including export, the browser makes only GET requests for same-origin static files, with no user data in any URL. No cookies, analytics or browser storage. Checked by an automated browser test.
- Q2 Security: every response carries the headers in section 5 of the source, with `form-action 'none'` instead of `'self'` so that no form can ever send data; text from PDFs and pasted input is never run or rendered as HTML.
- Q3 Money: integer cents, exact decimal quantities, no floating-point arithmetic on money.
- Q4 Speed: a 20-page statement or 1,000 typed trades gives a result within 5 seconds on a 2020 or later laptop.
- Q5 Accessibility: usable at 400px wide, by keyboard alone, with visible focus and a label on every field; light and dark themes; no WCAG 2.2 AA failures in an automated check.
- Q6 Browsers: current versions of Chrome, Safari, Firefox and Edge.
- Q7 Matching: property tests show quantity sold equals quantity matched, matched cost never exceeds acquired cost, and row order does not matter.

## Constraints

- Hosted on Railway in an EU region; public GitHub repository; HTTPS; protected `main` with CI (lint, type-check, tests, dependency audit).
- TypeScript on Node 20 or later. The CGT engine is a separate package with no I/O, so later releases can reuse it.
- `pdfjs-dist` and `pdf-lib`, served from the site, at versions with no known high-severity advisory. The source pins `pdfjs-dist@3.11.174`, which is affected by CVE-2024-4367 (a crafted PDF can run code; fixed in 4.2.67), so that pin is dropped. No CDN scripts.
- The repository is public. Tests use made-up data only: no real trade amounts, statements, returns or PPSNs.
- Needs Revenue's blank 2025 CG1 and `cg1-2025-layout.json`. Both are in the owner's Downloads folder and must be copied into the project.

## Assumptions

- Release 1 needs no database, so the database, migration, session and backup parts of the source apply from release 2.
- The disposal date is the trade date.
- Buy-side fees printed by Revolut are already in its cost basis.
- The owner accepts launching without an accountant's check; the source had required one.

## Open questions

- O1: How should losses and the exemption be shared between the 33% and 31% periods of 2026? The 2026 form gives each rate its own line but does not say. R7 states the working assumption.
- O2: Domain name, and contact address for the privacy notice and terms. Needed before launch, not before building.

## Later releases

Scope and design stay in the source. They get requirement IDs here when they start.

- Release 2: accounts, ledger, imports, tax screens, sale preview, reminders (sections 3 to 8 and 11).
- Release 3: market prices and AI assistant (sections 2, 9 and 10), after legal advice on the advice boundary.

## References

- [Revenue: Form CG1](https://www.revenue.ie/en/gains-gifts-and-inheritance/documents/formcg1.pdf) and its helpsheet (the link serves the latest year, 2026 since December 2026)
- [Revenue: selling or disposing of shares](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/selling-or-disposing-of-shares.aspx)
- [Revenue: how to calculate CGT](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/how-to-calculate-cgt.aspx) (rate change)
- [Revenue: pay and file CGT](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx)
