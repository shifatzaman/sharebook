# Plan (release 1)

Status: todo, review, built (committed by `go`, not yet approved), done.
`npm run check` runs format, lint, types, unit and Chrome end-to-end tests.

| ID | Slice | Covers | Depends on | Status |
|----|-------|--------|------------|--------|
| S1 | Walking skeleton | Q1, Q2, Q5, Q6 | - | done |
| S2 | Staging on Railway | - | S1 | done |
| S3 | Sample CG1 export | R11 | S1 | built |
| S4 | Read a Revolut statement | R1 | S1 | todo |
| S5 | 2025 tax for one person | R7, R13 | S4 | todo |
| S6 | Spouse and prior losses | R7 | S5 | todo |
| S7 | Payments, interest and surcharge | R8 | S6 | todo |
| S8 | Export your own CG1 | R11 | S3, S7 | todo |
| S9 | Page preview before download | R11 | S8 | todo |
| S10 | Type trades, FIFO matching | R2, R4, Q3 | S5 | todo |
| S11 | Four-week and same-day rules | R4, Q7 | S10 | todo |
| S12 | Stock splits | R2, R4 | S11 | todo |
| S13 | Explain every figure | R9 | S11 | todo |
| S14 | Broker-cost confirmation and conflicts | R5 | S10 | todo |
| S15 | Buy-back warnings | R10 | S11, S14 | todo |
| S16 | Foreign currency trades | R6, R9 | S13 | todo |
| S17 | Paste a table | R3 | S12, S16 | todo |
| S18 | Download typed trades | R14 | S17 | todo |
| S19 | 2026 figures | R7, R12 | S7, S11 | todo |
| S23 | 2026 CG1 export | R11, R12 | S9, S19 | todo |
| S20 | Public pages | R13 | S5 | todo |
| S21 | Launch checks | Q0, Q1, Q2, Q4, Q5, Q6 | S1 to S20, S23 | todo |
| S22 | Go live | - | S21 | todo |

### S1 Walking skeleton
Outcome: a home page served by the real server, with a sale amount and cost turned into a gain by the engine package.
Scope: workspaces, `engine` cents type, `web` page, `server`, Dockerfile, lint limits, `check`, GitHub Actions workflow with Chrome, Firefox and WebKit, shared end-to-end fixture (request recorder, axe, 400px), build-time compression, `.nvmrc`, `.env.example`.
Tests: cents subtraction and parsing; headers from section 5 of the original spec on HTML, assets and 404, with `form-action 'none'`; POST refused; the fixture fails on a deliberate outside request; `/healthz` is 200; the page shows a gain.
Done when: `npm run check` passes and the container answers `/healthz`.
Out of scope: deployment, PDF work.

### S2 Staging on Railway
Outcome: the skeleton opens at a private staging address in an EU region.
Scope: hosting set-up. The steps are kept on the owner's machine, not in git. The GitHub repository exists and is public. The owner creates the Railway project, enters credentials and deploys.
Tests: `/healthz`, headers and HTTPS redirect at the staging address.
Done when: those checks pass against staging.
Out of scope: production, custom domain.

### S3 Sample CG1 export
Outcome: a "see a sample" button downloads a CG1 filled with the TEST_VECTORS.md figures and a fake filer.
Scope: `web/src/cg1/`, blank form and layout under `web/public/cg1/2025/`, `.gitignore` exception for the blank.
Tests: expected digits at expected box centres, including late filing (28(e) 708, 28(f) 35, payable 35); page 6 boxes (d) and (e) blank; number too wide; unsupported character; Irish accents print; the blank has no personal data.
Done when: `npm run check` passes and the owner has looked at the sample.
Out of scope: user input, preview.

### S4 Read a Revolut statement
Outcome: upload a PDF and see its sales, dividends box and total badge.
Scope: `web/src/statement/`, upload screen, typed euro values for incomplete rows.
Tests: every line shape listed in Appendices A and D of the original spec, with made-up amounts; mismatch; missing euro line blocks; duplicate file; the same sale in two files blocks until resolved; repeats inside one file kept; wrong or encrypted PDF; several files; closing the page warns once a file is loaded; the pdf.js worker is loaded when the calculator opens; keyboard-only upload.
Done when: `npm run check` passes and the owner confirms that a real statement, opened locally, matches its total.
Out of scope: tax.

### S5 2025 tax for one person
Outcome: uploaded sales give gains, losses, exemption, tax and the notice.
Scope: `calculateYear`, bands for 2025, results screen.
Tests: TEST_VECTORS.md taxpayer; a net loss year; a gain under €1,270; December sales; sales from other years left out and counted.
Done when: `npm run check` passes.
Out of scope: spouse, prior losses.

### S6 Spouse and prior losses
Outcome: a second person and brought-forward losses, with household totals.
Scope: person switch, prior-loss inputs, lines 17 and 21 to 23.
Tests: TEST_VECTORS.md spouse and household; losses never cross persons; prior losses used before the exemption, part used, and none used.
Done when: `npm run check` passes.
Out of scope: payments.

### S7 Payments, interest and surcharge
Outcome: due dates, interest and surcharge from entered payments and filing date.
Scope: `calculateCharges`, payments form.
Tests: €38.46 for 248 days; surcharge on 2026-10-31, 11-01, 12-31 and 2027-01-01; caps; part payments over two due dates; overpayment reminder.
Done when: `npm run check` passes.
Out of scope: Local Property Tax surcharge.

### S8 Export your own CG1
Outcome: enter name, address, Eircode and PPSN, then download the form with your figures.
Scope: details form, PPSN check, link results to `planOverlay`, blank spouse column for one person.
Tests: TEST_VECTORS.md household; one person; valid and invalid PPSN; a name or address line wider than its box (the fourth main residence line is narrower, because the Eircode shares its row); the screen says that the Local Property Tax surcharge, 28(g), is not calculated; details never appear in a request, URL, storage or error message; export still works when the server stops after the calculator has opened; a failed load can be retried.
Done when: `npm run check` passes.
Out of scope: preview.

### S9 Page preview before download
Outcome: all 7 filled pages are shown, with the Line 14 − 17 − 18 = 19 check, before download is offered.
Scope: preview component using pdf.js.
Tests: seven pages render; cross-check values; changing a detail refreshes the preview.
Done when: `npm run check` passes.
Out of scope: editing on the form.

### S10 Type trades, FIFO matching
Outcome: someone with no documents types euro buys, RSU vests and sales, and gets their tax.
Scope: `engine` quantities, `groupBySecurity` and `matchTrades` (FIFO, with trade ids on parts and disposals), trade form.
Tests: Revenue's €1,900 example; the €497.00 case; one symbol with and without an ISIN; a symbol that could mean two ISINs is refused; a renamed share linked by ISIN stays one security; keyboard-only entry; overselling names security, date and shortfall; rounding remainder; invalid fields; persons kept apart.
Done when: `npm run check` passes.
Out of scope: four-week rule, splits, other currencies.

### S11 Four-week and same-day rules
Outcome: recent purchases are matched first, and same-day trades give one stable result.
Scope: `matchTrades`.
Tests: Revenue's 2,000-share example; day 28 and day 29; partly covered sale; same-day average cost; same-day netting to €0; property tests for Q7.
Done when: `npm run check` passes.
Out of scope: loss restriction.

### S12 Stock splits
Outcome: a split row adjusts earlier lots.
Scope: split fields, matching.
Tests: 10:1; 300 at 1:3 is exactly 100; split on a trade date; split inside a four-week window; zero in a ratio refused.
Done when: `npm run check` passes.
Out of scope: rights issues.

### S13 Explain every figure
Outcome: open any sale to see its lots, rule and sums.
Scope: explanation component.
Tests: parts add up to the net for matched and broker sales.
Done when: `npm run check` passes.
Out of scope: printing.

### S14 Broker-cost confirmation and conflicts
Outcome: uploaded results stay labelled "may be wrong" until confirmed, and mixed sources are blocked.
Scope: confirmation, order check on uploaded rows, conflict check, same-day netting of rows.
Tests: label before and after confirming; label kept when the order differs from R4; same ISIN; same symbol without ISIN.
Done when: `npm run check` passes.
Out of scope: rebuilding lots.

### S15 Buy-back warnings
Outcome: a loss followed by a repurchase within four weeks shows a warning.
Scope: `findBuyBacks` in `engine`, warning display.
Tests: Revenue's March and April example; day 28 and 29; a gain gives no warning; part repurchase; upload caveat.
Done when: `npm run check` passes.
Out of scope: adjusting the tax.

### S16 Foreign currency trades
Outcome: a dollar trade fills in the ECB rate for its date.
Scope: `scripts/update-rates`, rates file, `web/src/rates/`, rate field.
Tests: weekday, Saturday and holiday; date after the last rate; unlisted currency; overwritten rate kept; rounding to cents; the explanation of a dollar sale shows both rates, their dates, the original amounts and fees.
Done when: `npm run check` passes.
Out of scope: automatic refresh.

### S17 Paste a table
Outcome: paste rows, check the preview, add them.
Scope: paste parser and preview.
Tests: 50 rows with 2 invalid; tabs, commas and quotes; both date formats; thousands separators; duplicate warning; splits and rates; keyboard-only use.
Done when: `npm run check` passes.
Out of scope: column mapping.

### S18 Download typed trades
Outcome: save typed trades as a CSV and paste it back later.
Scope: CSV writer.
Tests: round trip gives an identical result, for all kinds and typed rates; cells starting with `=`, `+`, `-` or `@` cannot run as spreadsheet formulas.
Done when: `npm run check` passes.
Out of scope: saving in the browser.

### S19 2026 figures
Outcome: choose 2026 and see tax at both rates, with no form export.
Scope: 2026 bands, year switch.
Tests: €3,190.90 example; 6 and 7 October; losses across bands; December; export unavailable until S23; other years refused.
Done when: `npm run check` passes.
Out of scope: 2026 form (S23).

### S23 2026 CG1 export
Outcome: choose 2026 and download the 2026 form filled with your figures.
Scope: blank 2026 form (published by Revenue on 2026-12-10, SHA-1 6f34d6e539f9fade2b87d95293f10a598161b5c5; the owner has a copy) and its layout under `web/public/cg1/2026/`; lines 24(a), 24(b) and 25(a) for 2026.
Tests: digits in their boxes on the 2026 form; sales on 6 October go to 24(a) at 33%, on 7 October to 24(b) at 31%, in December to 25(a) at 31%; neither year's figures can fill the other year's form.
Done when: `npm run check` passes and the owner has looked at a 2026 sample.
Out of scope: development land and the other special reliefs.

### S20 Public pages
Outcome: home, privacy notice, terms and limits are in place.
Scope: pages and links. The owner supplies the contact address.
Tests: opening a page and returning keeps entered data; direct links work; every page is reachable by keyboard; the notice shows on results and export; limits from section 16 of the original spec are listed.
Done when: `npm run check` passes and the owner approves the text.
Out of scope: legal advice.

### S21 Launch checks
Outcome: evidence that the quality requirements hold.
Scope: tests and small fixes only; a larger problem becomes a new slice.
Tests: full run with only same-origin static GETs; axe on every screen in both themes; 400px; keyboard-only run; 1,000 trades within 5 seconds; Firefox and WebKit.
Done when: `npm run check` and the full browser run pass in CI.
Out of scope: production deployment.

### S22 Go live
Outcome: the public can use ShareBook at its own address.
Scope: release steps, kept on the owner's machine and not in git, with production service, domain, checks, rollback, and a monthly ECB rates refresh by the owner. The owner deploys.
Tests: `/healthz`, headers, HTTPS and one sample export on production; a rollback tried on staging.
Done when: the owner confirms those checks.
Out of scope: release 2.
