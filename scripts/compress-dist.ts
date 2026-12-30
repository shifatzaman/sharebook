import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const COMPRESSIBLE_EXTENSIONS = new Set(['.css', '.html', '.js', '.json', '.mjs', '.svg']);
const siteDir = fileURLToPath(new URL('../web/dist', import.meta.url));

const compressibleFiles = readdirSync(siteDir, { recursive: true, encoding: 'utf8' })
  .filter((path) => COMPRESSIBLE_EXTENSIONS.has(extname(path)))
  .map((path) => join(siteDir, path));

for (const path of compressibleFiles) {
  const original = readFileSync(path);
  writeFileSync(`${path}.br`, brotliCompressSync(original));
  writeFileSync(`${path}.gz`, gzipSync(original));
}
