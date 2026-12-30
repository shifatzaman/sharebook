import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { BrowserContext, Page, Request } from '@playwright/test';

const siteDir = fileURLToPath(new URL('../dist', import.meta.url));

/**
 * Collects every request that is not a plain GET for a file of the site (docs/SPEC.md, Q1),
 * including attempts that the content security policy blocks before they become requests.
 */
export async function recordForbiddenRequests(
  context: BrowserContext,
  siteOrigin: string,
): Promise<string[]> {
  const allowedUrls = listSiteUrls(siteOrigin);
  const forbiddenRequests: string[] = [];

  context.on('request', (request) => {
    if (!isAllowed(request, allowedUrls)) {
      forbiddenRequests.push(`${request.method()} ${request.url()}`);
    }
  });
  const recordWebSockets = (page: Page) => {
    page.on('websocket', (socket) => forbiddenRequests.push(`WEBSOCKET ${socket.url()}`));
  };
  context.pages().forEach(recordWebSockets);
  context.on('page', recordWebSockets);

  await context.exposeFunction('recordBlockedAttempt', (attempt: string) => {
    forbiddenRequests.push(`BLOCKED ${attempt}`);
  });
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (violation) => {
      const { recordBlockedAttempt } = window as unknown as {
        recordBlockedAttempt: (attempt: string) => void;
      };
      recordBlockedAttempt(`${violation.effectiveDirective} ${violation.blockedURI}`);
    });
  });
  return forbiddenRequests;
}

function isAllowed(request: Request, allowedUrls: Set<string>): boolean {
  const isInsideBrowser = /^(blob|data):/.test(request.url());
  return isInsideBrowser || (request.method() === 'GET' && allowedUrls.has(request.url()));
}

function listSiteUrls(siteOrigin: string): Set<string> {
  const paths = readdirSync(siteDir, { recursive: true, encoding: 'utf8' });
  return new Set(['', ...paths].map((path) => `${siteOrigin}/${path}`));
}
