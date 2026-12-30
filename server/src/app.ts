import type { RequestListener, ServerResponse } from 'node:http';
import sirv from 'sirv';

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  // 'none' rather than 'self': a failed submit handler must not put a PPSN in a URL.
  "form-action 'none'",
].join('; ');

const DEFAULT_HEADERS = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Strict-Transport-Security': 'max-age=31536000',
  'Cache-Control': 'no-store',
};

/** Vite puts a content hash in every file name in this folder, so a cached copy is never stale. */
const HASHED_ASSETS_PATH = '/assets/';

/** Reads the list of files once, at start-up, and throws if the folder is missing. */
export function createApp(siteDir: string): RequestListener {
  const serveFile = sirv(siteDir, { brotli: true, gzip: true, setHeaders: cacheHashedAssets });

  return (request, response) => {
    response.setHeaders(new Map(Object.entries(DEFAULT_HEADERS)));

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      sendText(response, 405, 'Method not allowed');
      return;
    }
    if (request.url === '/healthz') {
      sendText(response, 200, 'ok');
      return;
    }

    // sirv throws on an inverted range such as `bytes=5-2`, which would stop the server.
    delete request.headers.range;
    closeFileWithResponse(response);
    serveFile(request, response, () => sendText(response, 404, 'Page not found'));
  };
}

/** sirv pipes the file without closing it when the visitor disconnects part-way. */
function closeFileWithResponse(response: ServerResponse): void {
  response.once('pipe', (file) => {
    file.once('error', () => response.destroy());
    response.once('close', () => file.destroy());
  });
}

function cacheHashedAssets(response: ServerResponse, path: string): void {
  if (path.startsWith(HASHED_ASSETS_PATH)) {
    response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
}

function sendText(response: ServerResponse, status: number, text: string): void {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }).end(text);
}
