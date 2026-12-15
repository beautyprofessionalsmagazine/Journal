// Loopback-only static server for this handoff's reference.
// Serves only this folder plus the self-hosted fonts, site images and GSAP build it references;
// every other repository path (.env, source, etc.) returns 404.
// Usage (from the repo root): node docs/design/handoffs/about-story/serve.mjs [port]
//   → http://127.0.0.1:4651/docs/design/handoffs/about-story/reference.html
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
const allowed = ['/docs/design/handoffs/about-story/', '/node_modules/gsap/dist/', '/public/fonts/', '/public/images/'];
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const port = Number(process.argv[2] || process.env.PORT || 4651);

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') { res.writeHead(302, { Location: '/docs/design/handoffs/about-story/reference.html' }); return res.end(); }
    path = normalize(path);
    if (!allowed.some((p) => path.startsWith(p)) || path.split(sep).some((s) => s.startsWith('.'))) throw 404;
    let file = join(root, path);
    if (!file.startsWith(root + sep)) throw 404;
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`About handoff reference: http://127.0.0.1:${port}/docs/design/handoffs/about-story/reference.html`));
