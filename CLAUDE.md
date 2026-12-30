# ShareBook

Irish CGT calculator that runs entirely in the browser. Hosted on Railway, not AWS.

Read docs/CODE_STYLE.md before writing code.

- What to build: docs/SPEC.md. Design: docs/ARCHITECTURE.md. Slices and status: docs/PLAN.md.
- `old_docs/SPEC.md` holds Appendices A to C (parser, form maths, form fill). It is not in git, so it exists only on the owner's machine. docs/SPEC.md wins where they differ.

## Commands

- Install: `npm ci` (Node 24, see `.nvmrc`)
- Run: `npm run dev`
- Check everything: `npm run check`
- One test file: `npx vitest run <path>`
- Other browsers: `npm run build && npm run e2e -- --project=firefox` (or `webkit`)

## Surprises

- The CGT rate changed from 33% to 31% on 7 October 2026. The original spec knows only 33%.
- On the CG1, Line 28(e) excludes surcharges, and page 6 boxes (d) and (e) stay blank. The original spec says otherwise.
- TypeScript stays on 6.0 until typescript-eslint supports 7.
- ECB rates ship as one file on purpose: per-currency requests would reveal what the user trades.
- Playwright's WebKit does not start on macOS 14. CI covers it; locally, use the Playwright Linux image.

## Never

- Use amounts or dates from Appendix D of `old_docs/SPEC.md`: they come from a real return and this repository is public. Use docs/TEST_VECTORS.md.
- Put a real PPSN, statement or tax return in the repository, a test or a log. The example PPSN in `old_docs/SPEC.md` may be real: do not copy it.
- Add a request that carries user data, a third-party script, analytics or browser storage.
