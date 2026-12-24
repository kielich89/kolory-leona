// Sprawdza otwieranie gry z pamięci urządzenia: błąd serwera, wiszące Wi-Fi, brak internetu, aktualizacja udana i nieudana.
// Ma własny serwer na porcie 8123. Użycie: node tools/test/offline.js
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const root = path.join(__dirname, '../..'), URL0 = 'http://localhost:8123/';
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' };
let mode = 'ok';
const newSw = () => fs.readFileSync(path.join(root, 'sw.js'), 'utf8').replace(/leon-v\d+/, 'leon-v999');
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0], send = (code, type, body) => { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); r.end(body); };
  if (mode === 'hang') return;
  if (mode === '503') { send(503, 'text/html', '<h1>503</h1>'); return; }
  if (u === '/sw.js' && mode !== 'ok') { send(200, 'text/javascript', newSw()); return; }
  if (u === '/css/style.css' && mode === 'halfbad') { send(503, 'text/plain', ''); return; }
  const f = path.join(root, u === '/' ? 'index.html' : u);
  if (!fs.existsSync(f)) { send(404, 'text/plain', ''); return; }
  send(200, TYPES[f.split('.').pop()] || 'text/plain', fs.readFileSync(f));
});
(async () => {
  await new Promise((r) => server.listen(8123, r));
  const b = await chromium.launch(); let bad = 0;
  const check = (name, ok, info) => { if (!ok) bad++; console.log(ok ? 'OK  ' : 'BŁĄD', name, info || ''); };
  const inFooter = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8').match(/GAME_VERSION = (\d+)/)[1], inSw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/leon-v(\d+)/)[1];
  check('numer w stopce zgodny z sw.js', inFooter === inSw, `${inFooter} / ${inSw}`);
  for (const m of ['503', 'hang', 'halfbad', 'update']) {
    mode = 'ok';
    const c = await b.newContext(), p = await c.newPage(); await p.addInitScript(() => { try { localStorage.setItem('leon-ustawienia', '{"name":"Leon"}'); } catch (e) { /* pusta strona */ } });
    const opens = async () => { try { await p.goto(URL0, { timeout: 5000, waitUntil: 'domcontentloaded' }); return await p.locator('.menu h1').isVisible(); } catch (e) { return false; } };
    await p.goto(URL0);
    await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await navigator.serviceWorker.ready; });
    const v0 = (await p.evaluate(() => caches.keys())).join();
    mode = m;
    check(`${m}: gra się otwiera`, await opens());
    if (m === 'halfbad' || m === 'update') {
      await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()).catch(() => {})); await wait(1500);
      const v = (await p.evaluate(() => caches.keys())).join(), want = m === 'update' ? 'leon-v999' : v0;
      check(`${m}: wersja w pamięci`, m === 'update' ? v === want : (await p.evaluate(() => caches.open('leon-v999').then((x) => x.keys()).then((k) => k.length))) === 0 && v.includes(v0), v);
    }
    await c.setOffline(true);
    check(`${m}: potem bez internetu`, await opens());
    await c.close();
  }
  await b.close(); server.close(); server.closeAllConnections();
  console.log(bad ? `Błędy: ${bad}` : 'Wszystko działa'); process.exit(bad ? 1 : 0);
})();
