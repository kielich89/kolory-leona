/* Szuka zdań, których nie ma w nagraniach lektora: udaje iPada, otwiera ekrany i poziomy, stuka losowo (też źle)
   i wypisuje każde polskie zdanie, które musiałby przeczytać głos urządzenia. Zegar gry chodzi 8 razy szybciej.
     node tools/test/glos.js                      wszystkie tryby, kilka stron obok siebie
     node tools/test/glos.js listen,english       tylko wybrane tryby
     node tools/test/glos.js --name=Zosia --girl  inne imię i forma żeńska
     node tools/test/glos.js --secs=2             dłużej na każdym poziomie (domyślnie 0.6 s) */
const { chromium } = require('playwright');
const URL0 = process.env.LEON_URL || 'http://localhost:8000/', args = process.argv.slice(2), opt = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const name = opt('name', 'Leon'), girl = args.includes('--girl'), secs = +opt('secs', 0.6), voice = opt('voice', 'ola'), only = (args.find((x) => !x.startsWith('--')) || '').split(',').filter(Boolean), PAGES = 4;

async function open(b) {
  const c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage();
  await p.addInitScript(({ name, girl, voice }) => {
    const st = window.setTimeout.bind(window); window.__wait = (ms) => new Promise((r) => st(r, ms)); window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / 8, ...a);
    speechSynthesis.speak = (u) => st(() => { if (u.onstart) u.onstart(); if (u.onend) u.onend(); }, 10);
    AudioBufferSourceNode.prototype.start = function () { st(() => this.onended && this.onended(), 15); };
    localStorage.clear(); localStorage.setItem('leon-ustawienia', JSON.stringify({ name, girl, maxNum: 20, sessionMin: 20, gripShown: true, plVoice: voice, enVoice: 'pl', diff: { paint: 3, write: 3, think: 3 } }));
  }, { name, girl, voice });
  await p.goto(URL0); await p.touchscreen.tap(600, 5); await p.waitForFunction(() => window.Leon && Leon.recorded.state() > 1000, null, { timeout: 20000 });
  await p.evaluate(() => {
    const R = Leon.recorded, find = R.find; window.__miss = {}; window.__said = 0;
    R.find = (t) => { const r = find(t); __said++; if (!r && t) R.sentences(t).forEach((s) => { if (!find(s)) __miss[s] = t; }); return r; };
  });
  return p;
}
/* menu, kafle z tematami, oba światy, galeria, ekrany wygranej i podsumowanie dnia */
const screens = (p) => p.evaluate(async () => {
  const L = Leon, wait = __wait, button = (t) => [...document.querySelectorAll('button')].find((x) => x.textContent.includes(t));
  for (const m of MODES) {
    L.showMenu(); [...document.querySelectorAll('.mode-card')].find((x) => x.textContent.includes(m.name)).click(); await wait(20);
    for (let i = document.querySelectorAll('.topic-card').length; i--;) { L.showLevels(m.id); document.querySelectorAll('.topic-card')[i].click(); await wait(10); }
    if (m.id !== 'english') for (const bonus of [true, false]) { L.play(m.id, 0); L.finish(m.id, 0, { kind: { trace: 'trace', digits: 'write', letters: 'write', listen: 'listen', count: 'count' }[m.id] || 'careful', bonus }); await wait(10); }
  }
  for (const all of [false, true]) {
    if (all) for (const m of ['tap', 'paint']) LEVELS[m].forEach((lv, i) => L.award(m, i, { bonus: true }));
    for (const w of ['garaz', 'dolina']) { L.world.show(w); await wait(60); if (all) document.querySelectorAll('.w-item').forEach((x) => x.click()); document.querySelector('.ear').click(); }
  }
  for (const solo of [true, false]) { await L.gallery.add({ img: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', name: 'x', solo }); L.showMenu(); button('Moje obrazki').click(); await wait(150); document.querySelector('.pic-card').click(); await wait(50); }
  for (const [levels, stars] of [[0, 0], [1, 0], [1, 1], [5, 12], [22, 64], [40, 120], [99, 280]]) { L.save('leon-dzis', { date: L.today(), levels, stars, pictures: 0 }); L.showParent(); button('Podsumowanie dnia').click(); }
});
/* losowe stukanie w jednym poziomie; na drogach i literach także przejazd po śladzie */
const tapLevel = (p, m, i) => p.evaluate(async ([m, i, secs]) => {
  const wait = __wait, any = (a) => a[Math.floor(Math.random() * a.length)], end = Date.now() + secs * 1000;
  const send = (t, e, x, y) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, buttons: t === 'pointerup' ? 0 : 1, clientX: x, clientY: y }));
  let traced = null; Leon.play(m, i);
  while (Date.now() < end) {
    const svg = document.querySelector('svg.trace');
    if (svg && svg !== traced && !document.querySelector('.solo')) {
      traced = svg; await wait(60);
      for (const path of document.querySelectorAll('.trails path')) {
        const M = svg.getScreenCTM(), at = (l) => { const q = path.getPointAtLength(l); return new DOMPoint(q.x, q.y).matrixTransform(M); }, T = path.getTotalLength(); let q = at(0);
        send('pointerdown', svg, q.x, q.y); for (let l = 0; l <= T; l += 8) { q = at(l); send('pointermove', svg, q.x, q.y); } send('pointerup', svg, q.x, q.y); await wait(50);
      }
    }
    const all = [...document.querySelectorAll('.screen button, .screen .part, .screen .tile, .screen .cell, .overlay button')].filter((e) => !e.closest('.bar-left') && !/Menu|Jeszcze raz|Dalej/.test(e.textContent) && !/Pełny ekran/.test(e.getAttribute('aria-label') || ''));
    const good = all.filter((e) => e.dataset.good), e = good.length && Math.random() < 0.45 ? any(good) : any(all);
    if (e) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; send('pointerdown', e, x, y); send('pointerup', e, x, y); e.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y })); }
    await wait(80);
  }
}, [m, i, secs]);

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), miss = {}, bad = []; let said = 0, n = 0;
  const pages = await Promise.all(Array.from({ length: PAGES }, () => open(b))), levels = await pages[0].evaluate(() => MODES.flatMap((m) => LEVELS[m.id].map((l, i) => [m.id, i])));
  const todo = levels.filter(([m]) => !only.length || only.includes(m));
  if (!only.length) await screens(pages[0]);
  await Promise.all(pages.map(async (p) => {
    while (todo.length) { const [m, i] = todo.pop(); n++; try { await tapLevel(p, m, i); } catch (e) { bad.push(`${m} ${i}: ${e.message.split('\n')[0]}`); } }
    Object.assign(miss, await p.evaluate(() => __miss)); said += await p.evaluate(() => __said);
  }));
  await b.close();
  Object.entries(miss).forEach(([s, t]) => console.log(`BRAK  ${s}${s === t ? '' : `   (w: ${t})`}`)); bad.forEach((x) => console.log('BŁĄD ', x));
  console.log(`${n} poziomów, ${said} wypowiedzi, zdań bez nagrania: ${Object.keys(miss).length}`); process.exitCode = Object.keys(miss).length || bad.length ? 1 : 0;
})();
