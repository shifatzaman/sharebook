# Code style

Code should explain itself to someone new to the project. Where this file is silent, follow the language's standard style guide and the code around you.

## Limits (enforced by the linter)

| Measure | Limit |
|---|---|
| Function length | 50 lines; aim for under 30 |
| File length | 400 lines; aim for under 250 |
| Cyclomatic complexity | 10 |
| Nesting depth | 3 |
| Parameters | 4; beyond that, pass an object or split the function |

Tests, generated code, migrations and data tables are exempt from the length limits. Any other exception needs a lint-disable on that one line, with the reason.

A limit is a prompt to look for a better boundary. Do not split code into pieces that only make sense together, or move lines elsewhere just to pass.

## Names

- Say what it is or does, in the words the spec uses: `overdueInvoices`, not `data2` or `list`.
- Functions are verbs (`sendReminder`); booleans read as statements (`isPaid`, `hasAccess`).
- Include the unit when it matters: `timeoutMs`, `priceCents`.
- Avoid vague names such as `data`, `info`, `temp`, `manager`, `helper` and `utils` when a precise one exists.
- One word per concept: do not mix `fetch`, `get` and `load` for the same thing.
- Short names are fine in tiny scopes, such as a loop index.
- If a good name is hard to find, the code probably does more than one thing.

## Functions and files

- One function does one thing, at one level of detail.
- Handle invalid cases first and return early instead of nesting.
- Separate decisions from side effects, so that logic can be tested without a database or network.
- No flag parameters that switch between two behaviours; write two functions.
- One file has one responsibility. Group by feature rather than by technical type unless the framework expects otherwise.
- Replace unexplained numbers and strings with named constants.

## Comments

- Do not describe what the code does. Rename or extract until it is clear.
- Do comment why: a business rule, a workaround with a link, a surprising constraint, a deliberate trade-off.
- Document public interfaces where callers need more than the signature: units, errors, side effects.
- No commented-out code, change history or section banners. A TODO names an issue or a slice.

## Simplicity

- Build what the current slice needs, not what might be needed later.
- Tolerate duplication twice; extract on the third time, and only if the copies change for the same reason.
- Prefer the standard library, then an existing dependency, then a new one.
- Delete unused code.

## Errors

- Never swallow an error. Handle it, or let it reach a place that can.
- Messages say what failed and with which input, without secrets or personal data.
- Validate at the edges of the system; trust validated data inside.

## Project conventions

- Prettier formats; ESLint with typescript-eslint (type-aware) lints. TypeScript is `strict` with `noUncheckedIndexedAccess`.
- ESLint enforces the limits above: `max-lines-per-function` 50, `max-lines` 400, `complexity` 10, `max-depth` 3, `max-params` 4. React components may have 80 lines. The first two are off in tests.
- `engine/` imports nothing outside itself and never reads the clock; the caller passes dates in. A lint rule enforces both.
- Money is `bigint` cents. `number` is never used for money, quantities or exchange rates.
- Dates are `YYYY-MM-DD` strings. Do not build `Date` objects for calendar days.
- Return expected problems as values; throw only for bugs.
- Function components and hooks only. No calculation inside components.
- No `any`, `dangerouslySetInnerHTML`, `localStorage`, `sessionStorage` or cookies.
- Tests sit next to the file as `name.test.ts`; end-to-end tests are in `web/e2e/`.
- Name tax constants with their year or date range, and link to the Revenue page they come from.
- File to imitate: `engine/src/cents.ts`, once S1 is built.

---
Informed by Google's [engineering practices](https://google.github.io/eng-practices/) and [style guides](https://google.github.io/styleguide/).
