import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from './app.ts';

const SECURITY_HEADERS = {
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; " +
    "worker-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; " +
    "form-action 'none'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'strict-transport-security': 'max-age=31536000',
};
const HTML = '<!doctype html><title>Test</title>';
const SCRIPT = 'console.log("test")';
/** Too big for the socket buffers, so an aborted download stops part-way through the file. */
const LARGE_FILE_BYTES = 20_000_000;

let siteDir: string;
let server: Server;

beforeAll(async () => {
  siteDir = mkdtempSync(join(tmpdir(), 'sharebook-server-'));
  mkdirSync(join(siteDir, 'assets'));
  writeFileSync(join(siteDir, 'index.html'), HTML);
  writeFileSync(join(siteDir, 'assets/app-abc123.js'), SCRIPT);
  writeFileSync(join(siteDir, 'assets/app-abc123.js.gz'), gzipSync(SCRIPT));
  writeFileSync(join(siteDir, 'assets/large.bin'), Buffer.alloc(LARGE_FILE_BYTES));
  server = createServer(createApp(siteDir));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  rmSync(siteDir, { recursive: true });
});

interface Reply {
  status: number | undefined;
  headers: IncomingHttpHeaders;
  body: Buffer;
}

/** Uses node:http because fetch would normalise paths and decompress bodies. */
function send(method: string, path: string, headers: Record<string, string> = {}): Promise<Reply> {
  const { port } = server.address() as AddressInfo;
  return new Promise((resolve, reject) => {
    const outgoing = request({ port, host: '127.0.0.1', method, path, headers }, (response) => {
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => chunks.push(chunk));
      response.on('end', () => {
        resolve({
          status: response.statusCode,
          headers: response.headers,
          body: Buffer.concat(chunks),
        });
      });
    });
    outgoing.on('error', reject);
    outgoing.end();
  });
}

describe('security headers', () => {
  it.each([
    ['GET', '/', 200],
    ['GET', '/assets/app-abc123.js', 200],
    ['GET', '/healthz', 200],
    ['GET', '/missing', 404],
    ['GET', '/assets/missing.js', 404],
    ['POST', '/', 405],
  ])('%s %s answers %i with every header', async (method, path, status) => {
    const reply = await send(method, path);
    expect(reply.status).toBe(status);
    expect(reply.headers).toMatchObject(SECURITY_HEADERS);
  });
});

describe('caching', () => {
  it.each([
    ['/', 'no-store'],
    ['/missing', 'no-store'],
    ['/assets/missing.js', 'no-store'],
    ['/assets/app-abc123.js', 'public, max-age=31536000, immutable'],
  ])('%s is sent with %s', async (path, cacheControl) => {
    expect((await send('GET', path)).headers['cache-control']).toBe(cacheControl);
  });
});

describe('methods', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'])('%s is refused', async (method) => {
    for (const path of ['/', '/healthz', '/missing']) {
      const reply = await send(method, path);
      expect(reply.status).toBe(405);
      expect(reply.headers.allow).toBe('GET, HEAD');
    }
  });

  it('HEAD answers without a body', async () => {
    const reply = await send('HEAD', '/');
    expect(reply.status).toBe(200);
    expect(reply.body).toHaveLength(0);
  });
});

function abortDownload(path: string): Promise<void> {
  const { port } = server.address() as AddressInfo;
  return new Promise((resolve) => {
    const outgoing = request({ port, host: '127.0.0.1', path }, (response) => {
      response.once('data', () => outgoing.destroy());
      response.once('close', resolve);
      response.on('error', () => undefined);
    });
    outgoing.end();
  });
}

const countOpenFiles = () => readdirSync('/dev/fd').length;

describe('files', () => {
  it('closes the file when a download is aborted', async () => {
    const abortedDownloads = 30;
    const openFilesBefore = countOpenFiles();
    for (let i = 0; i < abortedDownloads; i++) await abortDownload('/assets/large.bin');
    await vi.waitFor(() => {
      expect(countOpenFiles()).toBeLessThan(openFilesBefore + abortedDownloads / 2);
    });
  });

  it('serves the page', async () => {
    const reply = await send('GET', '/');
    expect(reply.headers['content-type']).toMatch(/^text\/html/);
    expect(reply.body.toString()).toBe(HTML);
  });

  it('sends the compressed copy to browsers that accept it', async () => {
    const reply = await send('GET', '/assets/app-abc123.js', { 'accept-encoding': 'gzip' });
    expect(reply.headers['content-encoding']).toBe('gzip');
    expect(gunzipSync(reply.body).toString()).toBe(SCRIPT);
  });

  it.each(['/../package.json', '/%2e%2e/package.json', '/%', '//', '/.env'])(
    '%s is not found',
    async (path) => {
      expect((await send('GET', path)).status).toBe(404);
    },
  );

  it.each(['bytes=5-2', 'bytes=0-1', 'bytes=99999-', 'nonsense'])(
    'ignores the range %j and sends the whole file',
    async (range) => {
      const reply = await send('GET', '/', { range });
      expect(reply.status).toBe(200);
      expect(reply.body.toString()).toBe(HTML);
    },
  );
});
