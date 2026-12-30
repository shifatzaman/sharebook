import type { Locator } from '@playwright/test';
import { expect, test } from './fixtures.ts';

async function expectVisibleFocus(field: Locator): Promise<void> {
  await expect(field).toBeFocused();
  await expect(field).toHaveCSS('outline-style', 'solid');
  await expect(field).toHaveCSS('outline-width', '3px');
}

test('a sale amount and cost typed by keyboard show the gain', async ({ page }) => {
  await page.goto('/');

  await page.keyboard.press('Tab');
  await expectVisibleFocus(page.getByLabel('Sale amount in euro'));
  await page.keyboard.type('1,500.00');
  await page.keyboard.press('Tab');
  await expectVisibleFocus(page.getByLabel('Cost in euro'));
  await page.keyboard.type('1003');

  await expect(page.getByRole('status')).toHaveText('Gain: €497.00');
});

test('a cost above the sale amount shows a loss', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Sale amount in euro').fill('100');
  await page.getByLabel('Cost in euro').fill('100.05');
  await expect(page.getByRole('status')).toHaveText('Loss: €0.05');
});

test('an invalid amount is explained and gives no result', async ({ page }) => {
  await page.goto('/');
  const saleAmount = page.getByLabel('Sale amount in euro');
  await saleAmount.fill('12,34');
  await page.getByLabel('Cost in euro').fill('5');

  await expect(saleAmount).toHaveAccessibleDescription('Enter an amount such as 1,234.56.');
  await expect(page.getByRole('status')).toHaveText('Enter both amounts to see the result.');
});
