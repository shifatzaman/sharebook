import { parseEuros } from '@sharebook/engine';
import { useState } from 'react';
import { AmountField } from './AmountField.tsx';
import { SampleForm } from './cg1/SampleForm.tsx';
import { GainResult } from './GainResult.tsx';

export function HomePage() {
  const [saleText, setSaleText] = useState('');
  const [costText, setCostText] = useState('');

  return (
    <main>
      <h1>ShareBook</h1>
      <p>Work out the gain or loss on a share sale. What you type stays in your browser.</p>
      <AmountField label="Sale amount in euro" text={saleText} onChange={setSaleText} />
      <AmountField label="Cost in euro" text={costText} onChange={setCostText} />
      <GainResult sale={parseEuros(saleText)} cost={parseEuros(costText)} />
      <SampleForm />
    </main>
  );
}
