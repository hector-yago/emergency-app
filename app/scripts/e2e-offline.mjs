// e2e sin dependencias: sirve dist/app/browser, abre Edge/Chrome sin cabeza por CDP,
// espera al service worker, corta la red y comprueba que la app arranca sin conexión.
// Uso: node scripts/e2e-offline.mjs   (antes: npm run build)
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../dist/app/browser', import.meta.url)));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
const BROWSERS = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
const browserPath = BROWSERS.find((p) => existsSync(p));
if (!browserPath) { console.error('No se encontró Edge/Chrome (BROWSER_PATH).'); process.exit(2); }
if (!existsSync(join(root, 'index.html'))) { console.error('Falta dist/app/browser: ejecuta npm run build.'); process.exit(2); }

const server = createServer(async (req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  let file = resolve(join(root, path));
  try { if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) file = join(root, 'index.html'); } catch { file = join(root, 'index.html'); }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(await readFile(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://localhost:${server.address().port}/`;

const profile = mkdtempSync(join(tmpdir(), 'e2e-offline-'));
const browser = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('El navegador no arrancó')), 20000);
  browser.stderr.on('data', (d) => { const m = /DevTools listening on (ws:\/\/\S+)/.exec(String(d)); if (m) { clearTimeout(t); res(m[1]); } });
});

let id = 0; const pending = new Map();
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); });
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id; pending.set(i, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)));
  ws.send(JSON.stringify({ id: i, method, params, sessionId }));
});

let failed = false;
const check = (ok, msg) => { console.log(`${ok ? 'OK ' : 'FALLO'} ${msg}`); if (!ok) failed = true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  const evaluate = async (expression) => (await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  await s('Page.enable'); await s('Network.enable');

  await s('Page.navigate', { url: base });
  for (let i = 0; i < 40 && !(await evaluate('document.querySelector("app-root")?.textContent.trim().length > 0')); i++) await sleep(500);
  check(await evaluate('document.querySelector("app-root")?.textContent.trim().length > 0'), 'la app arranca con red');

  // El registro del service worker espera a que la app esté estable (≤ 30 s).
  let active = false;
  for (let i = 0; i < 80 && !active; i++) { active = await evaluate('navigator.serviceWorker.getRegistration().then(r => !!r?.active)'); if (!active) await sleep(500); }
  check(active, 'el service worker queda activo');
  await sleep(3000); // deja que ngsw termine de precargar el shell

  await s('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await s('Page.reload', { ignoreCache: true });
  await sleep(2500);
  for (let i = 0; i < 20 && !(await evaluate('document.querySelector("app-root")?.textContent.trim().length > 0')); i++) await sleep(500);
  check(await evaluate('document.querySelector("app-root")?.textContent.trim().length > 0'), 'la app arranca sin red tras recargar');
  check(await evaluate('navigator.onLine === false'), 'el navegador está sin conexión');
} catch (e) {
  console.error('FALLO', e.message); failed = true;
} finally {
  try { ws.close(); } catch { /* ya cerrado */ }
  browser.kill(); server.close();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* el navegador aún suelta ficheros */ }
}
process.exit(failed ? 1 : 0);
