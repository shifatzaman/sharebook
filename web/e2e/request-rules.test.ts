import { expect, test } from './fixtures.ts';

const OUTSIDE_URL = 'https://outside.invalid/collect';

test.describe('requests that break the privacy rule', () => {
  // Lets the outside request leave the page, so that it is recorded as sent and not as blocked.
  test.use({ bypassCSP: true });

  test.describe('to another site', () => {
    test.use({ expectedForbiddenRequests: [`GET ${OUTSIDE_URL}`] });

    test('are recorded by the shared fixture', async ({ page }) => {
      await page.route(OUTSIDE_URL, (route) => route.fulfill({ status: 204 }));
      await page.goto('/');
      await page.evaluate((url) => fetch(url, { mode: 'no-cors' }), OUTSIDE_URL);
    });
  });

  test.describe('to this site', () => {
    test.use({
      expectedForbiddenRequests: [
        'POST http://localhost:4517/',
        'GET http://localhost:4517/?amount=1500',
        'GET http://localhost:4517/unknown',
      ],
    });

    test('are recorded when they send data or ask for an unknown path', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(async () => {
        await fetch('/', { method: 'POST', body: 'amount=1500' });
        await fetch('/?amount=1500');
        await fetch('/unknown');
      });
    });
  });
});

test.describe('requests that the content security policy blocks', () => {
  test.use({ expectedForbiddenRequests: [`BLOCKED connect-src ${OUTSIDE_URL}`] });

  test('are recorded by the shared fixture', async ({ page }) => {
    await page.goto('/');
    const isBlocked = await page.evaluate(
      (url) =>
        fetch(url).then(
          () => false,
          () => true,
        ),
      OUTSIDE_URL,
    );
    expect(isBlocked).toBe(true);
  });
});
