import {
  formatEuros,
  subtractCents,
  type AmountProblem,
  type Cents,
  type Result,
} from '@sharebook/engine';

interface GainResultProps {
  sale: Result<Cents, AmountProblem>;
  cost: Result<Cents, AmountProblem>;
}

export function GainResult({ sale, cost }: GainResultProps) {
  return (
    <output>
      {sale.ok && cost.ok
        ? describeGain(subtractCents(sale.value, cost.value))
        : 'Enter both amounts to see the result.'}
    </output>
  );
}

function describeGain(gain: Cents): string {
  return gain < 0n ? `Loss: ${formatEuros(-gain)}` : `Gain: ${formatEuros(gain)}`;
}
