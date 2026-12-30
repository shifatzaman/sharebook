import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';

const DEFAULT_PORT = '3000';
const siteDir = fileURLToPath(new URL('../../web/dist', import.meta.url));

const server = createServer(createApp(siteDir));
server.listen(Number(process.env.PORT || DEFAULT_PORT));

// As the container's first process, Node ignores SIGTERM unless it is handled.
process.on('SIGTERM', () => server.close());
