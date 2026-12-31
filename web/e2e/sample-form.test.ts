import { readFile } from 'node:fs/promises';
import type { Download, Page } from '@playwright/test';
import { SAMPLE_FILER } from '../src/cg1/sample.ts';
import { readOverlay } from '../test/readPdf.ts';
import { expect, test } from './fixtures.ts';

async function readDownload(download: Download) {
  return readOverlay(new Uint8Array(await readFile(await download.path())));
}

const sampleButton = (page: Page) => page.getByRole('button', { name: 'See a sample' });

test('the sample button downloads a filled CG1, by keyboard alone', async ({ page }) => {
  await page.goto('/');
  await sampleButton(page).focus();
  const downloadStarted = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  const download = await downloadStarted;

  expect(download.suggestedFilename()).toBe('sample-cg1-2025.pdf');
  const overlay = await readDownload(download);
  expect(overlay.map((piece) => piece.text)).toContain(SAMPLE_FILER.name);
  const section1 = overlay.filter(
    (piece) => piece.page === 1 && Math.abs(piece.baseline - 84.9) < 1,
  );
  expect(section1.map((piece) => piece.text).join('')).toBe('7917');
  await expect(sampleButton(page)).toBeVisible();
});

test('the form is credited to Revenue with a link to the licence', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Information provided courtesy of')).toContainText(
    'Information provided courtesy of the Revenue Commissioners under a ' +
      'Creative Commons Attribution 4.0 International (CC BY 4.0) licence',
  );
  await expect(page.getByRole('link', { name: /CC BY 4\.0/ })).toHaveAttribute(
    'href',
    /^https:\/\/www\.revenue\.ie\/.*public-sector-information-licence\.pdf$/,
  );
});

test('a failed load is explained and can be retried', async ({ page }) => {
  await page.goto('/');
  await page.route('**/cg1/2025/form.pdf', (route) => route.fulfill({ status: 503 }));
  await sampleButton(page).click();
  await expect(page.getByRole('alert')).toContainText('try again');

  await page.unroute('**/cg1/2025/form.pdf');
  const downloadStarted = page.waitForEvent('download');
  await sampleButton(page).click();
  await downloadStarted;
  await expect(page.getByRole('alert')).toHaveCount(0);
});
