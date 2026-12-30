import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { recordForbiddenRequests } from './request-rules.ts';

const NARROW_SCREEN = { width: 400, height: 800 };
const WCAG_22_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

interface SiteRules {
  /** Requests the test provokes on purpose. Anything else but a GET for a site file fails it. */
  expectedForbiddenRequests: string[];
  siteRules: void;
}

/** Applies the privacy, accessibility and narrow-screen checks to every test that uses it. */
export const test = base.extend<SiteRules>({
  expectedForbiddenRequests: [[], { option: true }],
  siteRules: [
    async ({ page, context, baseURL, expectedForbiddenRequests }, use) => {
      if (!baseURL) throw new Error('playwright.config.ts sets no baseURL');
      const forbiddenRequests = await recordForbiddenRequests(context, baseURL);

      await use();

      await expectNothingStored(page, context);
      await expectAccessible(page);
      await expectFitsNarrowScreen(page);
      await expect
        .poll(() => forbiddenRequests, { message: 'requests other than GETs for site files' })
        .toEqual(expectedForbiddenRequests);
    },
    { auto: true },
  ],
});

async function expectNothingStored(page: Page, context: BrowserContext): Promise<void> {
  const stored = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    databases: await indexedDB.databases(),
    caches: await caches.keys(),
  }));
  expect(stored, 'browser storage').toEqual({ local: [], session: [], databases: [], caches: [] });
  expect(await context.cookies(), 'cookies').toEqual([]);
}

async function expectAccessible(page: Page): Promise<void> {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA_TAGS).analyze();
    expect(violations, `accessibility in the ${colorScheme} theme`).toEqual([]);
  }
}

async function expectFitsNarrowScreen(page: Page): Promise<void> {
  await page.setViewportSize(NARROW_SCREEN);
  const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(contentWidth, 'content width on a 400px screen').toBeLessThanOrEqual(NARROW_SCREEN.width);
}

export { expect };
