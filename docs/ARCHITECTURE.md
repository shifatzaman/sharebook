# Architecture (release 1)

A static single-page app. All parsing, calculation and form filling happen in the browser. A small Node server only serves files and sets headers. There is no database, and the server has no endpoint that accepts data.

```mermaid
flowchart LR
  subgraph Browser
    PDF[Revolut PDF] --> ST[statement: extract and parse]
    FORM[Typed rows / pasted table] --> TR[trades: validate and convert to EUR]
    ST --> D[Disposals]
    TR --> M[engine: match lots] --> D
    D --> Y[engine: tax year]
    Y --> UI[Results, explanations, warnings]
    Y --> CG[cg1: overlay and preview] --> OUT[Filled PDF download]
  end
  S[Node static server on Railway] -- app, blank CG1, layout, ECB rates --> Browser
```

## Components

| Path | Responsibility | May depend on |
|---|---|---|
| `engine/` | Pure CGT rules: money, quantities, matching, tax years, dates, interest, surcharge, form lines, warnings. No I/O, no clock, no DOM. | nothing |
| `web/src/statement/` | `extractLines` (pdf.js, I/O) and `parseRevolut` (pure: lines in, rows, dividends, totals and problems out) | engine types |
| `web/src/trades/` | Trade form, paste parser, CSV download, validation | engine, rates |
| `web/src/rates/` | Load the bundled ECB file, look up a rate by currency and date | engine types |
| `web/src/results/` | Tax figures, explanations, warnings, payments | engine |
| `web/src/cg1/` | Turn form lines into overlay instructions (pure), draw them with pdf-lib, preview with pdf.js | engine |
| `server/` | Serve `web/dist` with security headers; `/healthz` | nothing in `web` |
| `scripts/` | Compress the built site; refresh the ECB rates file | nothing |

npm workspaces: `engine`, `web`, `server`. One container is deployed.

## Data model (in memory only)

- `Cents`: `bigint`. `Quantity`: exact fraction of two `bigint`s, so a 1:3 split stays exact. Dates are `YYYY-MM-DD` strings, never `Date` objects, to avoid time-zone shifts.
- `Trade`: id, person (`self` or `spouse`), kind, date, security (symbol, optional ISIN; grouped only by `groupBySecurity` in `engine`, rule in R2), then quantity, amount, fees, currency and rate, or a split ratio.
- `Disposal`: person, security, date, proceeds, fees, net, source (`matched` or `broker`), and `parts`: the lots used, each with acquisition date, quantity, cost, rule (`four-week`, `fifo` or `broker`) and the ids of its acquisition trades. The disposal also holds the ids of its sale trades. Explanations look up original amounts, currency, rate, rate date and fees through these ids. Uploads and typed trades both end as `Disposal`, so everything after that point is shared.
- `RateBand`: from, to, rate, payment due date. 2025 has two bands, split at 1 December. 2026 has three: 33% to 6 October, 31% to 30 November, 31% for December.
- `YearResult`: per person, the form lines, losses, exemption, and tax per band in exact cents and in whole euro.

## Main interfaces

```ts
matchTrades(trades: Trade[]): Result<Disposal[], TradeProblem[]>
calculateYear(input: { year: 2025 | 2026; disposals: Disposal[]; priorLosses: PerPerson<Cents> }): HouseholdYear
calculateCharges(input: { year: HouseholdYear; payments: PerPerson<Payment[]>; filingDate: IsoDate; today: IsoDate }): Charges
parseRevolut(pages: TextLine[][]): ParsedStatement
planOverlay(layout: FormLayout, lines: FormLines, details: FilerDetails): Result<DrawInstruction[], ExportProblem[]>
```

`FormLines` holds the whole-euro lines of the CG1. S8 fills it from `HouseholdYear` and `Charges`; `planOverlay` works out only the page 7 balance.

Expected problems (bad row, sale without shares, text the font lacks) are returned as values, so the screen can show them next to the input. Exceptions are for bugs only, and a top-level error screen catches them without showing user data.

## Protecting unsaved work

- When the calculator opens, it loads everything a session needs: rates, blank CG1, layout, pdf.js worker and export code. A failed load shows an error and a retry that does not reload the page. A deployment during the session therefore cannot break export.
- Pages switch inside the app without losing state. The server returns the app for direct links to known pages, and 404 for anything else.
- A `beforeunload` warning is active once data has been entered.

## Security and privacy

- The server handles GET and HEAD only, keeps no access log and sets the headers in section 5 of the original spec: CSP limited to `'self'` but `form-action 'none'`, so a failed submit handler cannot put a PPSN in a URL, no referrer, nosniff, HSTS, and `no-store` for HTML. Hashed assets are cached. Assets are compressed at build time, because `sirv` does not compress on the fly.
- All ECB rates load as one file. One file per currency would reveal in the server's request log what the user trades.
- PDFs are untrusted input: a current pdf.js, run in its worker, under a CSP without `unsafe-eval`. Extracted text is rendered only as React text. `dangerouslySetInnerHTML` is banned by lint.
- PPSN, name and address live only in the state of the export screen. Nothing is written to cookies or browser storage.
- Railway can still see visitors' IP addresses, which the privacy notice must say.

## Test strategy

- Engine: unit tests with the docs/TEST_VECTORS.md figures and Revenue's published examples; property tests (fast-check) for Q7.
- Statement: synthetic text lines for each shape in Appendix A, plus a synthetic PDF. Real statements are checked by the owner by hand, locally.
- CG1: fill the blank, extract text by position, compare with the box centres.
- End to end (Playwright): run against the built app on the real `server/`. One test records every request and fails on anything but same-origin GETs for known static paths (Q1). A shared fixture, set up in S1, applies this, an axe check and a 400px layout check to every end-to-end test. Chrome runs in `npm run check`; CI also runs Firefox and WebKit from S1 on.

## Hosting

Railway, EU region, one service built from a Dockerfile (Node 24). Staging first, production later. Deploys from `main` after CI passes.

## Versions (checked against the npm registry on 2026-12-30)

Node 24 LTS, TypeScript 6.0.3, React 19.3, Vite 8.4, Vitest 5.1, Playwright 1.66, ESLint 10 with typescript-eslint 8.79, Prettier 3.10, pdfjs-dist 6.5, pdf-lib 1.17.1, fast-check 5.0, sirv 3.0.

## Scaling

At an assumed 1,000 visits a month and 3 MB each, transfer is about 3 GB. Calculation runs on users' devices, so bandwidth is the first cost to grow. Act when monthly transfer cost becomes noticeable; a CDN in front is the first step.

## Decision log

| # | Choice | Reason | Rejected | Revisit when |
|---|---|---|---|---|
| D1 | Browser-only app | G3: data never leaves the device | Server-side calculation | Release 2 adds accounts |
| D2 | React and Vite | Owner's choice; suits editable tables and later screens | Svelte, plain TypeScript | - |
| D3 | Small Node server with `sirv` | Same server in tests and production, headers under our control | Caddy or nginx image | Release 2 replaces it with an API server |
| D4 | TypeScript 6.0, not 7 | typescript-eslint 8.79 supports versions below 6.1 only | TypeScript 7.1 without type-aware lint | typescript-eslint supports 7 |
| D5 | `bigint` cents and fractions, written in-house | About 60 lines; exact for splits | decimal.js, which rounds 1:3 | - |
| D6 | One bundled file with all ECB rates | Privacy, no third-party calls | ECB API at run time, one file per currency | File exceeds 1 MB compressed |
| D7 | Uploaded sales keep the broker's cost | A P&L does not show unsold lots | Rebuilding lots from the P&L | A full transaction export is supported |
| D8 | pdf-lib although last published in 2022 | Overlay on the real 2025 form tested: all boxes align | Rebuilding the form | An advisory appears, or the 2026 form fails to load |
| D9 | Blank CG1 and layout stored per year in `web/public/cg1/<year>/` | A new year is a data change plus tests | Coordinates in code | - |
