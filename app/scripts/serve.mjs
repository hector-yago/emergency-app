// Servidor estático mínimo y sin dependencias para evaluar la PWA en local.
// Escucha solo en 127.0.0.1 (no expone la app a la red). Uso: node scripts/serve.mjs [puerto]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../dist/app/browser', import.meta.url)));
const port = Number(process.argv[2] ?? 4300);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
};

async function resolveFile(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split('?')[0])).replace(/^([/\\])+/, '');
  const file = resolve(join(root, clean));
  if (file !== root && !file.startsWith(root + sep)) return null; // evita salir de la carpeta
  try {
    const s = await stat(file);
    if (s.isFile()) return file;
  } catch { /* se sirve index.html */ }
  return join(root, 'index.html');
}

createServer(async (req, res) => {
  try {
    const file = await resolveFile(req.url ?? '/');
    if (!file) { res.writeHead(403).end('Prohibido'); return; }
    const body = await readFile(file);
    const headers = { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' };
    // El service worker y su configuración no deben cachearse para que las actualizaciones lleguen.
    if (/ngsw(-worker)?\.js$|ngsw\.json$/.test(file)) headers['Cache-Control'] = 'no-cache';
    res.writeHead(200, headers).end(body);
  } catch (e) {
    res.writeHead(500).end('Error interno');
  }
}).listen(port, '127.0.0.1', () => console.log(`Emergency App en http://localhost:${port}/ (Ctrl+C para parar)`));
