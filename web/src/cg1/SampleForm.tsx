import { useState } from 'react';
import { downloadPdf } from './downloadPdf.ts';

const LICENCE_URL =
  'https://www.revenue.ie/en/corporate/using-revenue/reuse-of-public-sector-information/public-sector-information-licence.pdf';

export function SampleForm() {
  const [status, setStatus] = useState<'idle' | 'preparing' | 'failed'>('idle');
  const isPreparing = status === 'preparing';

  async function downloadSample() {
    if (isPreparing) return;
    setStatus('preparing');
    try {
      // Loaded on demand, because pdf-lib is larger than the rest of the page.
      const { createSampleForm } = await import('./createSampleForm.ts');
      downloadPdf(await createSampleForm(), 'sample-cg1-2025.pdf');
      setStatus('idle');
    } catch (error) {
      console.error(error);
      setStatus('failed');
    }
  }

  return (
    <section>
      <h2>See a sample form</h2>
      <p>
        Download Form CG1 for 2025, filled in for a made-up household. The figures and the person
        are invented, so do not send it to Revenue.
      </p>
      <button type="button" aria-disabled={isPreparing} onClick={() => void downloadSample()}>
        {isPreparing ? 'Preparing the sample…' : 'See a sample'}
      </button>
      {status === 'failed' && (
        <p role="alert" className="problem">
          The sample could not be prepared. Check your connection and try again, or reload the page.
        </p>
      )}
      <p className="credit">
        Form CG1: Information provided courtesy of the Revenue Commissioners under a{' '}
        <a href={LICENCE_URL} target="_blank" rel="noreferrer">
          Creative Commons Attribution 4.0 International (CC BY 4.0) licence
        </a>
        . ShareBook adds the sample entries. It is not connected with Revenue or endorsed by it.
      </p>
    </section>
  );
}
