import { parseEuros, type AmountProblem } from '@sharebook/engine';
import { useId } from 'react';

const PROBLEM_MESSAGES: Record<Exclude<AmountProblem, 'missing'>, string> = {
  negative: 'Enter an amount of zero or more.',
  'not-an-amount': 'Enter an amount such as 1,234.56.',
  'too-many-decimals': 'Use at most two decimal places.',
};

interface AmountFieldProps {
  label: string;
  text: string;
  onChange: (text: string) => void;
}

export function AmountField({ label, text, onChange }: AmountFieldProps) {
  const inputId = useId();
  const problemId = useId();
  const problemMessage = describeProblem(text);

  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={problemMessage !== undefined}
        aria-describedby={problemMessage && problemId}
      />
      {problemMessage && (
        <p id={problemId} className="problem">
          {problemMessage}
        </p>
      )}
    </div>
  );
}

/** An empty field is not worth a message until the user has typed something. */
function describeProblem(text: string): string | undefined {
  const amount = parseEuros(text);
  if (amount.ok || amount.problem === 'missing') return undefined;
  return PROBLEM_MESSAGES[amount.problem];
}
