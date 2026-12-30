import type { Result } from './result.ts';

/** An exact amount of euro cents. Never use `number` for money. */
export type Cents = bigint;

export type AmountProblem = 'missing' | 'negative' | 'not-an-amount' | 'too-many-decimals';

const CENTS_PER_EURO = 100n;
const AMOUNT_PATTERN = /^€?(?<euros>\d+|\d{1,3}(?:,\d{3})+)(?:\.(?<decimals>\d+))?$/;

export function subtractCents(amount: Cents, deduction: Cents): Cents {
  return amount - deduction;
}

/** Reads a typed amount such as `1234.5` or `€1,234.50`. Negative amounts are refused. */
export function parseEuros(text: string): Result<Cents, AmountProblem> {
  const amount = text.trim();
  if (amount === '') return { ok: false, problem: 'missing' };

  const isNegative = amount.startsWith('-');
  const match = AMOUNT_PATTERN.exec(isNegative ? amount.slice(1) : amount);
  if (!match?.groups?.euros) return { ok: false, problem: 'not-an-amount' };
  if (isNegative) return { ok: false, problem: 'negative' };

  const { euros, decimals = '' } = match.groups;
  if (decimals.length > 2) return { ok: false, problem: 'too-many-decimals' };
  return { ok: true, value: BigInt(euros.replaceAll(',', '') + decimals.padEnd(2, '0')) };
}

export function formatEuros(cents: Cents): string {
  const sign = cents < 0n ? '-' : '';
  const absoluteCents = cents < 0n ? -cents : cents;
  const euros = (absoluteCents / CENTS_PER_EURO).toLocaleString('en-IE');
  const remainder = (absoluteCents % CENTS_PER_EURO).toString().padStart(2, '0');
  return `${sign}€${euros}.${remainder}`;
}
