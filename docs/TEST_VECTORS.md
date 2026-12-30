# Test vectors

A made-up household for tax year 2025, in euro. It replaces the figures in Appendix D of the original spec, which come from a real return and must not enter this public repository. It covers the same rules.

## Self

| Sold | Symbol | Cost | Proceeds | Fees | Net |
|---|---|---|---|---|---|
| 2025-03-10 | AAA | 1000.00 | 1500.00 | 2.00 | 498.00 |
| 2025-05-20 | BBB | 2000.10 | 4500.45 | 0.00 | 2500.35 |
| 2025-08-12 | CCC | 800.00 | 1100.25 | 1.15 | 299.10 |
| 2025-08-12 | CCC | 300.00 | 420.50 | 0.50 | 120.00 |
| 2025-10-02 | DDD | 90.00 | 89.60 | 1.00 | −1.40 |

Totals: cost 4,190.10, proceeds 7,610.80, fees 4.65. Gains 3,417.45, losses 1.40, net 3,416.05.
Lines: L10 = 3417, L11 = 1, L14 = 3416, L18 = 1270, L19 = 2146, 24(a) = 2146. Tax 708 (exact 708.20). All sales are before December, so tax is due 2025-12-15.

## Spouse

| Sold | Symbol | Cost | Proceeds | Fees | Net |
|---|---|---|---|---|---|
| 2025-06-05 | EEE | 200.00 | 255.80 | 1.10 | 54.70 |
| 2025-10-02 | DDD | 50.00 | 50.30 | 0.95 | −0.65 |

Lines: L10 = 55, L11 = 1, L14 = 54, L18 = 54 (only what is needed), L19 = 0. Tax 0.

## Household

- Section 1(a) and 1(l): 7,610.80 + 306.10 = 7,916.90, so 7917.
- 28(a) = 2146. 28(b) = 28(e) = 708.
- With €708.20 of tax paid: 28(h) = 708. Filed on time, the page 7 balance is 0. Filed on 2026-12-30, 28(f) = 35 and page 7 payable is 35.
- Interest on 708.20, due 2025-12-15 and paid 2026-08-20: 248 days, €38.46.

## Owner's own figures

The owner can keep real figures in files named `*.local.test.ts`. Git ignores them. They run in `npm run check` on the owner's machine only. Never copy their contents elsewhere.
