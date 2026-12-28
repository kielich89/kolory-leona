/* Błędy znalezione w audycie z grudnia 2026: każdy test odtwarza jeden z nich (serwer na porcie 8000).
   Lektor jest udawany, ale mówi tak długo jak prawdziwy, więc widać ucięte i spóźnione wypowiedzi.
   Użycie: node tools/test/regresje.js [początek nazwy testu...] */
const { chromium } = require('playwright');
const URL0 = process.env.LEON_URL || 'http://localhost:8000/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const only = process.argv.slice(2);

const MOCK = () => {
  const log = window.__say = []; let q = [], cur = null;
  class Utterance { constructor(t) { this.text = t; this.lang = ''; this.rate = 1; } }
  const run = () => {
    if (cur || !q.length) return;
    const me = cur = q.shift(); me.rec = { lang: me.lang, text: me.text, end: null }; log.push(me.rec);
    if (me.onstart) me.onstart({});
    me.tm = setTimeout(() => { me.rec.end = 'full'; cur = null; if (me.onend) me.onend({}); run(); }, 250 + me.text.length * 65 / (me.rate || 1));
  };
  const synth = {
    getVoices: () => [{ name: 'Zosia', lang: 'pl-PL', localService: true }, { name: 'Samantha', lang: 'en-US', localService: true }],
    speak(u) { q.push(u); setTimeout(run, 0); },
    cancel() { q = []; if (cur) { const m = cur; cur = null; clearTimeout(m.tm); m.rec.end = 'cut'; setTimeout(() => m.onerror && m.onerror({ error: 'interrupted' }), 0); } },
    addEventListener() {}, get speaking() { return !!cur; }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true }); window.SpeechSynthesisUtterance = Utterance;
};
const said = (p) => p.evaluate(() => window.__say.splice(0));
const tap = async (p, sel, i = 0) => { const b = await p.locator(sel).nth(i).boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
const play = (p, m, id) => p.evaluate(([m, id]) => Leon.play(m, LEVELS[m].findIndex((l) => l.id === id)), [m, id]);
const store = async (p, o) => { await p.evaluate((o) => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), o); await p.reload(); await wait(300); };
const progress = (p) => p.evaluate(() => document.querySelector('.progress').getAttribute('aria-label'));
const selected = (p) => p.evaluate(() => [...document.querySelectorAll('.tray .color')].findIndex((b) => b.classList.contains('sel')));
const need = (ok, msg) => { if (!ok) throw new Error(msg); };

/* lekcja angielskiego nie zacina się po stuknięciu tuż po dobrej odpowiedzi */
const lesson = (what) => async (p) => {
  await play(p, 'english', 'en-colors-1');
  for (let k = 0; k < 4; k++) { await p.waitForSelector('.en-next:not([disabled])', { timeout: 15000 }); await tap(p, '.en-next'); await wait(150); }
  await p.waitForSelector('.en-cards [data-good]'); await wait(300);
  const a = await progress(p); await tap(p, '.en-cards [data-good]'); await wait(250); await tap(p, what); await wait(4000);
  need(await progress(p) !== a, 'lekcja stoi na ' + a);
};
/* prowadzi palec po punktach w układzie trasy (1000 × 600) i oddaje postęp w procentach */
const drive = async (p, pts) => {
  const c = await p.evaluate(() => { const m = document.querySelector('svg.trace').getScreenCTM(); return [m.a, m.e, m.f]; });
  const at = ([x, y]) => [x * c[0] + c[1], y * c[0] + c[2]];
  await p.mouse.move(...at(pts[0])); await p.mouse.down(); for (const q of pts.slice(1)) { await p.mouse.move(...at(q)); await wait(5); }
  await wait(500); const r = parseInt((await progress(p)).replace(/\D/g, ''), 10); await p.mouse.up(); return r;
};
const line = (a, b, n = 120) => Array.from({ length: n + 1 }, (x, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
const twoFingers = async (p, sel, palm) => {
  const c = await p.context().newCDPSession(p), b = await p.locator(sel).first().boundingBox();
  const A = { x: palm[0], y: palm[1], id: 1 }, B = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }, send = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [A]); await wait(80); await send('touchStart', [A, B]); await wait(60); await send('touchEnd', [A]); await wait(250); await send('touchEnd', []); await wait(250);
};
const strokeFree = async (p) => { const b = await p.locator('canvas.paint').boundingBox(); await p.mouse.move(b.x + 100, b.y + 100); await p.mouse.down(); await p.mouse.move(b.x + 400, b.y + 200, { steps: 5 }); await p.mouse.up(); };

const T = {
  'angielski: stuknięcie Maxa po dobrej odpowiedzi': lesson('.en-max'),
  'angielski: stuknięcie ucha po dobrej odpowiedzi': lesson('.ear'),
  'angielski: stuknięcie złej karty po dobrej odpowiedzi': lesson('.en-cards .card:not([data-good])'),
  'wygrana: nie wyskakuje po wyjściu, gwiazdki zostają': async (p) => {
    for (const m of ['tap', 'listen', 'count']) {
      await p.evaluate((m) => { Leon.play(m, 0); Leon.finishSoon(400, m, 0, { kind: 'careful', bonus: true }); }, m); await wait(150);
      await p.evaluate(() => Leon.showMenu()); await wait(600);
      need(await p.locator('.overlay').count() === 0, m + ': ekran wygranej w menu');
      need(await p.evaluate((m) => Leon.stars(LEVELS[m][0].id), m) === 3, m + ': brak gwiazdek');
    }
  },
  'głos: pochwała Maxa milknie po „Dalej”': async (p) => {
    await store(p, { 'leon-postepy': { 'en-hello-1': 3 } }); await play(p, 'tap', 't-auto1'); await wait(200);
    await p.evaluate(() => Leon.finish('tap', 1, { kind: 'careful', bonus: true })); await wait(400); await said(p);
    await p.locator('.win-btns button').first().click(); await wait(5000);
    need(!(await said(p)).some((x) => x.lang === 'en-US'), 'Max odzywa się w następnym poziomie');
  },
  'głos: cisza po wyjściu do menu': async (p) => {
    await play(p, 'tap', 't-stego2'); await wait(600); await tap(p, '.bar-left .icon-btn'); await wait(200); await tap(p, '.bar-left .icon-btn'); await wait(200); await tap(p, '.bar-left .icon-btn'); await wait(200); await said(p); await wait(1500);
    need((await said(p)).length === 0 && !await p.evaluate(() => speechSynthesis.speaking), 'lektor mówi w menu');
  },
  'głos: „który nie pasuje” całe i powtarzane uchem': async (p) => {
    await play(p, 'listen', 's-odd-1'); await wait(12000); const a = await said(p);
    need(a[0].end === 'full' && a.length === 5, 'polecenie ucięte albo brak nazw: ' + JSON.stringify(a));
    await tap(p, '.ear'); await wait(400); need((await said(p)).some((x) => x.text === a[0].text), 'ucho nie powtarza polecenia');
  },
  'głos: angielskie kolory tylko w malowaniu': async (p) => {
    const w = {}; ['red', 'blue', 'yellow', 'green'].forEach((k) => { w[k] = { b: 1, due: 0, n: 1 }; });
    await store(p, { 'leon-angielski': { w, open: {} } });
    for (const [m, id, i] of [['letters', 'r-litera-L', 4], ['digits', 'r-cyfra-1', 4], ['listen', 's-gloska-1', 0], ['listen', 's-auto', 0]]) {
      await play(p, m, id); await wait(200); await said(p); await tap(p, '.tray .color', i); await wait(500);
      const s = await said(p); need(s.length && s.every((x) => x.lang === 'pl-PL'), id + ': ' + JSON.stringify(s));
    }
    await play(p, 'free', 'f-pusta'); await wait(200); await said(p); await tap(p, '.tray .color', 0); await wait(500);
    need((await said(p)).some((x) => x.lang === 'en-US'), 'w malowaniu brakuje angielskich nazw');
  },
  'głos: polecenie po okienku o rysiku': async (p) => {
    await store(p, { 'leon-ustawienia': { gripShown: false } }); await play(p, 'paint', 'p-auto1'); await wait(400); await said(p); await p.locator('.overlay .primary').click(); await wait(400);
    need((await said(p)).some((x) => /^Zamaluj palcem/.test(x.text)), 'brak polecenia');
  },
  'głos: ucho po schowaniu wzoru': async (p) => {
    await play(p, 'tap', 't-stego2'); await wait(200); await p.locator('.pv .wide-btn').click(); await wait(200); await said(p); await tap(p, '.ear'); await wait(300);
    need((await said(p)).some((x) => /z pamięci/.test(x.text)), 'ucho każe zapamiętywać');
  },
  'głos: lektora wyłącza tylko rodzic': async (p) => {
    need(await p.locator('#voice').count() === 0, 'wyłącznik w menu');
    await store(p, { 'leon-ustawienia': { voice: false } }); await tap(p, '#voice'); await wait(300);
    need(await p.evaluate(() => Leon.settings.voice) && await p.locator('#voice').count() === 0, 'nie da się włączyć lektora z menu');
  },
  'trasa: pętli nie da się przeskoczyć': async (p) => {
    for (const [id, a, b] of [['r-petle', [60, 420], [940, 420]], ['r-falbanka', [60, 210], [860, 210]]]) {
      await play(p, 'trace', id); await wait(200); const r = await drive(p, line(a, b)); need(r < 60, `${id}: ${r}% prostą kreską`);
    }
    await play(p, 'digits', 'r-cyfra-8'); await wait(200);
    const g = await p.evaluate(() => { const e = document.querySelector('.trails path'), L = e.getTotalLength(), a = []; for (let l = 0; l <= L; l += 6) { const q = e.getPointAtLength(l); a.push([q.x, q.y]); } return a; });
    const cross = g.findIndex((q) => q[1] > 298), back = g.length - 1 - [...g].reverse().findIndex((q) => q[1] > 298);
    const r = await drive(p, g.slice(0, cross + 1).concat(g.slice(back))); need(r < 60, `ósemka bez dołu: ${r}%`);
  },
  'trasa: drżący i szybki palec dojeżdża do mety': async (p) => {
    await store(p, { 'leon-ustawienia': { voice: false, sessionMin: 0, maxNum: 20 } });
    const bad = await p.evaluate(async () => {
      const out = [];
      for (const mode of ['trace', 'digits', 'letters']) for (let L = 0; L < LEVELS[mode].length; L++) for (const [step, jit] of [[0.25, 0.45], [1.2, 0.3]]) {
        Leon.play(mode, L); const lv = LEVELS[mode][L], W = lv.w, svg = document.querySelector('svg.trace');
        let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5;
        for (const q of svg.querySelectorAll('.trails path')) {
          const tot = q.getTotalLength(), m = svg.getScreenCTM(), /* kartka przesuwa się, gdy polecenie zmienia liczbę linijek */ ev = (t, l, j) => { const a = q.getPointAtLength(l), d = new DOMPoint(a.x + rnd() * 2 * j * W, a.y + rnd() * 2 * j * W).matrixTransform(m); svg.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', button: 0, buttons: 1, clientX: d.x, clientY: d.y })); };
          ev('pointerdown', 0, 0.2); for (let l = 0; l < tot; l += step * W) ev('pointermove', l, jit); ev('pointermove', tot, 0.2); ev('pointerup', tot, 0.2);
        }
        if (!/100%/.test(document.querySelector('.progress').getAttribute('aria-label'))) out.push(lv.id + ' krok ' + step);
        await new Promise((r) => setTimeout(r, 2));
      }
      return out;
    });
    need(!bad.length, bad.join(', '));
  },
  'imiona: każde imię z listy da się napisać i mieści się na kartce': async (p) => {
    await store(p, { 'leon-ustawienia': { voice: false, sessionMin: 0 } });
    const bad = await p.evaluate(async () => {
      const out = [], names = Object.keys(PISMO).filter((k) => /^\p{Lu}/u.test(k) || 'vxq'.includes(k)); if (names.length < 300) out.push('imion tylko ' + names.length);
      for (const n of names) {
        const at = LEVELS.letters.push(Object.assign({ id: 'test-' + n, name: n, topic: 'Moje imię', word: n, say: n, theme: 'czysty' }, writeSchool(n))) - 1; Leon.play('letters', at);
        const lv = LEVELS.letters[at], svg = document.querySelector('svg.trace'), b = svg.querySelector('.trails').getBBox(), h = lv.w / 2;
        if (b.x < h || b.y < h || b.x + b.width > 1000 - h || b.y + b.height > 600 - h) out.push('poza kartką ' + n);
        for (const q of svg.querySelectorAll('.trails path')) {
          const tot = q.getTotalLength(), m = svg.getScreenCTM(), ev = (t, l) => { const a = q.getPointAtLength(l), d = new DOMPoint(a.x, a.y).matrixTransform(m); svg.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', button: 0, buttons: 1, clientX: d.x, clientY: d.y })); };
          ev('pointerdown', 0); for (let l = 0; l < tot; l += 0.5 * lv.w) ev('pointermove', l); ev('pointermove', tot); ev('pointerup', tot);
        }
        if (!/100%/.test(document.querySelector('.progress').getAttribute('aria-label'))) out.push(n);
        LEVELS.letters.pop(); await new Promise((r) => setTimeout(r, 1));
      }
      return out;
    });
    need(!bad.length, bad.join(', '));
  },
  'litery: wielkie i małe pismem szkolnym mieszczą się na kartce': async (p) => {
    const bad = await p.evaluate(() => {
      const out = [], has = (t) => LEVELS.letters.filter((l) => l.topic === t).map((l) => l.name.charAt(0)).join('');
      for (const ch of 'abcdefghijklłmnoprstuwyz') if (!has('Małe litery').includes(ch)) out.push('brak ' + ch);
      for (const ch of 'ąćęńóśźż') if (!has('Polskie znaki').includes(ch)) out.push('brak ' + ch);
      for (const ch of 'ABCDEFGHIJKLŁMNOPRSTUWZ') if (!has('Wielkie litery').includes(ch)) out.push('brak ' + ch);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 1000 600'); document.body.append(svg);
      for (const l of [...LEVELS.letters, ...LEVELS.digits]) {
        svg.innerHTML = l.paths.map((d) => `<path d="${d}"/>`).join(''); const b = svg.getBBox(), h = l.w / 2;
        if (b.x < h || b.y < h || b.x + b.width > 1000 - h || b.y + b.height > 600 - h) out.push('poza kartką ' + l.id);
        if (l.label && l.word.charAt(l.mark) !== l.name.charAt(0)) out.push('zła czerwona litera ' + l.id);
        if (!(l.lines.base > 0 && l.lines.base < 600)) out.push('linia ' + l.id);
      }
      svg.remove(); return out;
    });
    need(!bad.length, bad.join(', '));
  },
  'dotyk: przyciski działają, gdy dłoń leży na ekranie': async (p) => {
    await play(p, 'tap', 't-auto1'); await wait(300); await twoFingers(p, '.tray .color:nth-child(3)', [600, 790]); need(await selected(p) === 2, 'farba');
    await twoFingers(p, '.bar-left .icon-btn', [600, 790]); need(await p.locator('.levels').count() === 1, 'strzałka wstecz');
    await play(p, 'tap', 't-auto1'); await p.evaluate(() => Leon.finish('tap', 1, { kind: 'careful', bonus: true })); await wait(300);
    await twoFingers(p, '.win-btns button', [60, 790]); need(await p.locator('.overlay').count() === 0, '„Dalej”');
  },
  'dotyk: zsunięty palec i dłoń przy rysiku nie zmieniają farby': async (p) => {
    await play(p, 'tap', 't-auto1'); await wait(300); const c = await p.context().newCDPSession(p), b = await p.locator('.tray .color').nth(4).boundingBox();
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + 20, y: b.y + 20 }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 600, y: 400 }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(200);
    need(await selected(p) === 0, 'zsunięcie wybrało farbę');
    await p.evaluate(() => document.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'pen', bubbles: true }))); await tap(p, '.tray .color', 3); await wait(200);
    need(await selected(p) === 0, 'dłoń zmieniła farbę'); await wait(900); await tap(p, '.tray .color', 3); await wait(200); need(await selected(p) === 3, 'palec nie wybiera farby');
  },
  'dotyk: rysik (S Pen) wybiera farby i odpowiedzi': async (p) => {
    // Chrome na Androidzie wysyła dla rysika zdarzenia „pen” i zaraz po nich zwykłe zdarzenia dotyku
    const pen = (sel, n) => p.evaluate(([sel, n]) => {
      const b = document.querySelectorAll(sel)[n], r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const P = (type, o) => b.dispatchEvent(new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, pointerType: 'pen', pointerId: 5, isPrimary: true, clientX: x, clientY: y, button: 0, buttons: 1, pressure: 0.4 }, o)));
      const T = (type, list) => b.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: list, targetTouches: list, changedTouches: [new Touch({ identifier: 1, target: b, clientX: x, clientY: y })] }));
      P('pointermove', { buttons: 0, button: -1, pressure: 0 }); P('pointerdown'); const free = T('touchstart', [new Touch({ identifier: 1, target: b, clientX: x, clientY: y })]);
      P('pointerup', { buttons: 0, pressure: 0 }); const free2 = T('touchend', []); if (free && free2) b.click(); // przeglądarka klika sama tylko wtedy, gdy nikt nie zablokował dotyku
    }, [sel, n]);
    await play(p, 'tap', 't-auto1'); await wait(300);
    for (const n of [3, 1]) { await pen('.tray .color', n); await wait(60); need(await selected(p) === n, 'rysik nie wybiera farby ' + n); }
    await play(p, 'free', 'f-pusta'); await wait(300); await pen('.tray .color', 4); need(await selected(p) === 4, 'farba w wolnym malowaniu');
    const id = await p.evaluate(() => LEVELS.count.find((l) => l.kind === 'park' || l.board === 'park' || /park/.test(l.id)).id); await play(p, 'count', id); await wait(400);
    await pen('.car-btn', 0); await wait(300); need(await p.locator('.lot .car-btn').count() === 1, 'rysik nie parkuje auta');
  },
  'rysunki: wyjście strzałką zapisuje, pusta kartka nie': async (p) => {
    const count = async () => { await p.evaluate(() => Leon.showMenu()); await wait(200); await p.locator('#gal').click(); await wait(400); return p.locator('.pic-card').count(); };
    await play(p, 'free', 'f-pusta'); await wait(300); await p.locator('.wide-btn').click(); await wait(300); need(await p.locator('.overlay').count() === 0, 'pusta kartka pochwalona');
    await tap(p, '.bar-left .icon-btn'); await wait(300); need(await count() === 0, 'pusta kartka w galerii');
    await play(p, 'free', 'f-pusta'); await wait(300); await strokeFree(p); await tap(p, '.bar-left .icon-btn'); await wait(300); need(await count() === 1, 'rysunek przepadł');
    await play(p, 'free', 'f-pusta'); await wait(300); await strokeFree(p); await p.locator('.wide-btn').click(); await p.waitForSelector('.overlay .win'); need(await count() === 2, 'rysunek zapisany podwójnie albo wcale');
    await p.locator('.pic-card').first().click(); await wait(200); need(await p.getByText('Usuń').count() === 0, 'dziecko może usunąć obrazek');
  },
  'ekrany: lista wraca w to samo miejsce, „Menu” prowadzi do menu': async (p) => {
    await p.evaluate(() => Leon.showLevels('tap', 'Jedzenie')); await wait(300); await p.evaluate(() => { document.querySelector('.levels').scrollTop = 300; }); await wait(100);
    await play(p, 'tap', 't-tw-1f33d'); await wait(200); await tap(p, '.bar-left .icon-btn'); await wait(300); need(await p.evaluate(() => document.querySelector('.levels').scrollTop) === 300, 'lista od początku');
    await play(p, 'tap', 't-auto1'); await p.evaluate(() => Leon.finish('tap', 1, { kind: 'careful', bonus: true })); await p.getByRole('button', { name: 'Menu' }).click(); await wait(200); need(await p.locator('.menu').count() === 1, '„Menu” nie prowadzi do menu');
  },
  'ekrany: liczenie po pomyłce można przerwać': async (p) => {
    await store(p, { 'leon-ustawienia': { maxNum: 20 } }); const id = await p.evaluate(() => LEVELS.count.find((l) => l.board === 'feed' && l.max > 10).id);
    await play(p, 'count', id); await wait(300); await p.locator('.dino-btn:not([data-good])').click(); await wait(1200);
    await tap(p, '.stage'); await wait(500); await p.locator('.dino-btn[data-good]').click(); await wait(500);
    need(/^\D*1 /.test(await progress(p)), 'trzeba czekać do końca liczenia: ' + await progress(p));
  },
  'ekrany: panel kawałków, liczba aut i podobne farby': async (p) => {
    await play(p, 'mosaic', await p.evaluate(() => LEVELS.mosaic[0].id)); await wait(200); need(!await p.locator('.band-nav').isVisible(), 'panel „Kawałek 1 z 1”');
    await play(p, 'count', 'l-park10'); await wait(300); const want = +(await p.locator('.prompt').textContent()).match(/\d+/)[0];
    const same = await p.evaluate(() => { const c = [...document.querySelectorAll('.road-area .car-btn')], n = {}; c.forEach((b) => { n[b._car.c] = (n[b._car.c] || 0) + 1; }); const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; c.filter((b) => b._car.c === k).forEach((b) => b.click()); return n[k]; });
    await p.locator('.big-ok').click(); await wait(600); await p.locator('.big-ok').click(); await wait(300);
    if (same - want > 1) need(!/Jedno/.test(await p.locator('.prompt').textContent()), 'zła liczba aut do wyprowadzenia');
    need(await p.evaluate(() => SCHEMES['tw-1f6f7'].colors.length) === 5, 'dwa takie same brązy w sankach');
  },
  'liczenie: zgadywanie nie daje trzeciej gwiazdki, a gra i tak się kończy': async (p) => {
    // dwa razy zgaduje źle, potem odpowiada dobrze
    await store(p, { 'leon-ustawienia': { voice: false } }); await play(p, 'count', 'l-garaz6'); const end = Date.now() + 90000; let bad = 0;
    while (Date.now() < end && !await p.locator('.overlay .win').count()) {
      if (await p.locator('.num-tile[data-good]:not(.good)').count()) await p.evaluate((wrong) => [...document.querySelectorAll('.num-tile')].find((x) => wrong !== !!x.dataset.good).click(), bad++ < 2);
      await wait(1100); await p.locator('.stage').click({ position: { x: 8, y: 8 } }).catch(() => {}); await wait(300);
    }
    need(await p.locator('.overlay .win').count() === 1, 'poziom się nie kończy'); need(await p.evaluate(() => Leon.stars('l-garaz6')) === 2, 'gwiazdki: ' + await p.evaluate(() => Leon.stars('l-garaz6')));
  },
  'liczenie: szybkie stukanie auta parkuje je raz': async (p) => {
    await play(p, 'count', 'l-przyjechaly'); await wait(400); const n = await p.locator('.car-btn').count(), lot = await p.locator('.lot .car-btn').count();
    await p.evaluate(() => document.querySelectorAll('.road-area .car-btn').forEach((b) => { b.click(); b.click(); b.click(); })); await wait(900);
    need(await p.locator('.car-btn').count() === n && await p.locator('.lot .car-btn').count() === n && n > lot, 'auta: ' + n);
  },
  'liczenie: „do 20” odsłania liczby powyżej 10 na każdym poziomie, a „Łatwiejsze” prowadzi do widocznego kroku': async (p) => {
    const BIG = 'Policz do 15,Tor do 15,Tor do 20,Liście do 20';
    for (const d of [1, 2, 3]) for (const n of [10, 20]) {
      await store(p, { 'leon-ustawienia': { voice: false, maxNum: n, diff: { paint: 3, write: 3, think: d } } });
      const on = await p.evaluate(() => LEVELS.count.filter((l) => Leon.levelOn('count', l)).map((l) => [l.name, l.big])), big = on.filter((x) => x[1]).map((x) => x[0]).join();
      need(big === (n === 20 ? BIG : ''), `poziom ${d}, do ${n}: ${big}`); need(on.length - (n === 20 ? 4 : 0) === [10, 24, 31][d - 1], `poziom ${d}: ${on.length} poziomów`);
    }
    await store(p, { 'leon-ustawienia': { voice: false, maxNum: 20, diff: { paint: 1, write: 1, think: 1 } } }); await play(p, 'count', await p.evaluate(() => LEVELS.count.find((l) => l.name === 'Liście do 20').id));
    const end = Date.now() + 90000; let bad = 0;
    while (Date.now() < end && !await p.locator('.overlay .win').count()) {
      if (await p.locator('.dino-btn[data-good]').count()) await p.evaluate((wrong) => [...document.querySelectorAll('.dino-btn')].find((x) => wrong !== !!x.dataset.good).click(), bad++ < 5);
      else if (await p.locator('.big-ok').count()) {
        const c = await p.evaluate(() => [...document.querySelectorAll('.dcol')].map((e) => e.querySelectorAll('.leaves .leaf-btn').length));
        for (let k = Math.abs(c[0] - c[1]); k > 0; k--) await p.locator('.dino-btn').nth(c[0] < c[1] ? 0 : 1).click(); await p.locator('.big-ok').click();
      }
      await wait(1100); await p.locator('.stage').click({ position: { x: 8, y: 8 } }).catch(() => {}); await wait(300);
    }
    await p.getByRole('button', { name: 'Łatwiejsze' }).click(); await wait(300);
    need(await p.evaluate(() => { const l = LEVELS.count.find((x) => x.id === Leon.load('leon-ostatni', {}).id); return Leon.levelOn('count', l) && l.name === 'Więcej czy mniej?'; }), '„Łatwiejsze” otwiera ukryty krok');
  },
  'liczenie: po wyjściu z wyścigu, garażu i parady nic się nie odzywa': async (p) => {
    for (const [id, sel] of [['l-tor10', '.pick-car .choice'], ['l-garaz6', null], ['l-parada-ab', '.choice'], ['l-odjechaly', '.lot .car-btn']]) {
      await play(p, 'count', id); await wait(700); if (sel) await p.locator(sel).first().click({ force: true }); await wait(500);
      if (id === 'l-tor10') { await p.locator('.wheel').click({ force: true }); await wait(300); }
      await p.evaluate(() => Leon.showMenu()); await said(p); await wait(2600); const s = await said(p); need(!s.length, id + ': ' + JSON.stringify(s));
    }
  },
  'głos: nagrany lektor mówi zamiast głosu urządzenia, a brakujące zdanie czyta urządzenie': async (p) => {
    await store(p, { 'leon-ustawienia': { plVoice: 'ola' } });
    await p.evaluate(() => { const N = AudioBufferSourceNode.prototype, st = N.start, sp = N.stop; window.__rec = []; N.start = function (...a) { if (this.buffer && this.buffer.duration > 0.2) window.__rec.push(this); return st.apply(this, a); }; N.stop = function (...a) { this.__cut = true; return sp.apply(this, a); }; });
    await p.mouse.click(5, 5); await p.waitForFunction(() => Leon.recorded.state() > 1000, null, { timeout: 15000 });
    const rec = () => p.evaluate(() => window.__rec.splice(0).map((n) => !!n.__cut)); await said(p);
    await p.evaluate(() => Leon.speak('Brawo, Leon! Wybierz swoje auto!')); await wait(5000);
    let r = await rec(); need(r.length === 2 && !r.includes(true) && !(await said(p)).length, 'dwa zdania po kolei: ' + JSON.stringify(r));
    await p.evaluate(() => Leon.speak('Tego zdania nikt nie nagrał.')); await wait(200); need((await said(p)).length === 1 && !(await rec()).length, 'brak głosu zastępczego');
    // inne imię: gra nagranie bez imienia; forma żeńska też jest nagrana
    need(await p.evaluate(() => ['Brawo, Zosia! Wygrałaś wyścig!', 'Napisałaś to sama, Zosia!', 'Zaparkowałaś dwa.'].every((t) => Leon.recorded.find(t))), 'brak nagrań dla dziewczynki');
    // nowa wypowiedź ucina poprzednią, wyjście z ekranu ucisza wszystko
    await p.evaluate(() => Leon.speak('Zakręć kołem!')); await wait(300); await p.evaluate(() => Leon.speak('Jedź! Stukaj kolejne pola.')); await wait(300); await p.evaluate(() => Leon.showMenu()); await wait(2500);
    r = await rec(); need(r.length === 2 && r[0] && r[1], 'głosy nakładają się: ' + JSON.stringify(r));
    // liczenie na głos: każde słowo ma swój element, potem dalszy ciąg
    const n = await p.evaluate(() => new Promise((ok) => { const at = []; Leon.speakList(['jeden', 'dwa', 'trzy'], (i) => at.push(i), () => ok(at.join())); })); need(n === '0,1,2', 'liczenie: ' + n);
    // głos Maxa zostaje z urządzenia
    await rec(); await said(p); await p.evaluate(() => new Promise((ok) => { Leon.speakSeq(['Jedno auto.', { en: 'One car!' }], { done: ok }); })); const s = await said(p); need(s.length === 1 && s[0].lang === 'en-US' && (await rec()).length === 1, 'Max: ' + JSON.stringify(s));
  },
  'głos: „Sam dobierz” nie pobiera nagrań poza iPadem i iPhonem': async (p) => {
    const got = []; p.on('request', (r) => { if (r.url().includes('/glos/')) got.push(r.url()); }); await p.reload(); await p.mouse.click(5, 5); await wait(600);
    need(!got.length && !await p.evaluate(() => Leon.recorded.wanted()), 'pobrano: ' + got.join());
  },
  'menu: „Graj dalej” idzie do następnego nieukończonego': async (p) => {
    await store(p, { 'leon-ostatni': { mode: 'tap', id: 't-auto1' }, 'leon-postepy': { 't-auto1': 3 } });
    const want = await p.evaluate(() => { const i = LEVELS.tap.findIndex((l) => l.id === 't-auto1'); return LEVELS.tap[i + 1].id; });
    await p.locator('.continue').click(); await wait(200); need(await p.evaluate(() => JSON.parse(localStorage.getItem('leon-ostatni')).id) === want, 'ten sam ukończony poziom');
  },
  'menu: nazwy trybu, tematu i poziomu są mówione': async (p) => {
    await said(p); await tap(p, '.mode-card', 1); await wait(150); await p.locator('.topic-card').nth(2).click(); await wait(150); await p.locator('.level-card').first().click(); await wait(150);
    const s = (await said(p)).map((x) => x.text); need(s.length === 3 && s[0] === 'Stuknij i pomaluj' && /\. (Pomaluj|Zapamiętaj)/.test(s[2]), JSON.stringify(s));
  },
  'zapis: niedokończona mozaika, obrazek i malowanie czekają': async (p) => {
    const pct = async () => parseInt((await progress(p)).replace(/\D*(\d+).*/, '$1'), 10);
    const id = await p.evaluate(() => LEVELS.mosaic[0].id);
    await play(p, 'mosaic', id); await wait(300); const c = await p.evaluate(() => { const r = LEVELS.mosaic[0].mosaic.rows.join(''); return [r.indexOf('0'), r.indexOf('1')]; });
    await tap(p, '.tile', c[0]); await tap(p, '.tray .color', 1); await tap(p, '.tile', c[1]); await wait(100); await p.evaluate(() => Leon.showLevels('mosaic')); need(await p.locator('.in-progress').count() === 1, 'brak znaczka na liście');
    await play(p, 'mosaic', id); await wait(200); need(await pct() === 2, 'mozaika od nowa');
    await play(p, 'tap', 't-auto1'); await wait(200); await p.locator('.part[data-k="body"]').click({ position: await p.evaluate(() => { const e = document.querySelector('.part[data-k="body"]'), r = e.getBoundingClientRect(); for (let y = 0.1; y < 1; y += 0.1) for (let x = 0.1; x < 1; x += 0.1) if (document.elementFromPoint(r.x + r.width * x, r.y + r.height * y) === e) return { x: r.width * x, y: r.height * y }; return null; }) }); await wait(200); await p.evaluate(() => Leon.showMenu()); await play(p, 'tap', 't-auto1'); await wait(200);
    need(await pct() === 1 && await p.locator('.part[data-k="body"]').getAttribute('fill') !== '#ffffff', 'obrazek od nowa');
    await p.evaluate(() => Leon.draft.set('p-auto1', ['body'], 0)); await play(p, 'paint', 'p-auto1'); await wait(200); need(await pct() > 5, 'malowanie od nowa');
  },
  'wygrana: obrazek ożywa w swoich kolorach': async (p) => {
    for (const [m, id, k] of [['tap', 't-auto1', 'right'], ['paint', 'p-stego2', 'stomp'], ['tap', 't-tw-1f680', 'fly']]) {
      await play(p, m, id); await p.evaluate(([m, id]) => Leon.finish(m, LEVELS[m].findIndex((l) => l.id === id), { kind: 'careful', bonus: true }), [m, id]); need(await p.locator('.live-' + k + ' .live-in svg').count() === 1, id);
      for (const [w, h] of [[1180, 820], [1024, 600], [915, 412], [412, 915]]) {
        await p.setViewportSize({ width: w, height: h }); await wait(450); const r = await p.locator('.win').evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth; }); need(r, `${id}: okno wygranej nie mieści się w ${w}×${h}`);
      }
      await p.setViewportSize({ width: 1180, height: 820 });
    }
  },
  'rysunki: dokończenie zmienia ten sam obrazek, nowe pieczątki': async (p) => {
    await play(p, 'free', 'f-pusta'); await wait(300); await strokeFree(p); await tap(p, '.bar-left .icon-btn'); await wait(400);
    await p.evaluate(() => Leon.showMenu()); await p.locator('#gal').click(); await wait(400); const before = await p.locator('.pic-card img').getAttribute('src');
    await p.locator('.pic-card').click(); await p.getByRole('button', { name: 'Dokończ' }).click(); await wait(500);
    need(await p.evaluate(() => { const c = document.querySelector('canvas.paint'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v); }), 'rysunek nie wrócił na kartkę');
    const b = await p.locator('canvas.paint').boundingBox(); for (const [i, t] of ['auto', 'dino'].entries()) { await p.locator(`[data-t="${t}"]`).click(); await p.mouse.click(b.x + 200 + i * 250, b.y + 350); }
    await p.screenshot({ path: '/tmp/leon-pieczatki.png' });
    await tap(p, '.bar-left .icon-btn'); await wait(400); await p.evaluate(() => Leon.showMenu()); await p.locator('#gal').click(); await wait(400);
    need(await p.locator('.pic-card').count() === 1 && await p.locator('.pic-card img').getAttribute('src') !== before, 'powstał drugi obrazek albo zmiany przepadły');
  },
  'panel rodzica: czas, przerwane i podpowiedzi': async (p) => {
    await play(p, 'tap', 't-auto1'); await wait(200); await tap(p, '.tray .color', 1); await tap(p, '.tray .color', 2); await wait(1200); await p.evaluate(() => Leon.showMenu());
    await play(p, 'tap', 't-stego1'); await p.evaluate(() => Leon.finishSoon(10, 'tap', LEVELS.tap.findIndex((l) => l.id === 't-stego1'), { kind: 'careful', bonus: false, mistakes: 4 })); await wait(100); await p.evaluate(() => Leon.showParent());
    const t = await p.locator('.stats').innerText(), h = await p.locator('.phelp').innerText();
    need(/Stuknij i pomaluj.*1\s+1/s.test(t) && /Stegozaur \(1 z 1/.test(h), t + ' | ' + h);
  },
  'świat: pomalowane auto przyjeżdża do garażu': async (p) => {
    const i = await p.evaluate(() => { const i = LEVELS.tap.findIndex((l) => l.id === 't-tw-1f693'); Leon.play('tap', i); return i; });
    await said(p); await p.evaluate((i) => Leon.finish('tap', i, { kind: 'careful', bonus: true }), i); await wait(100);
    need((await said(p)).some((x) => /Teraz do garażu!/.test(x.text)), 'lektor nie zaprasza do garażu');
    await tap(p, '.w-door'); await wait(300);
    need(await p.locator('.overlay').count() === 0 && await p.locator('.w-come').count() === 1, 'auto nie wjeżdża');
    await wait(3400); const s = (await said(p)).map((x) => x.text);
    need(await p.locator('.w-come').count() === 0 && await p.locator('[data-pic="tw-1f693"].wait').count() === 0 && await p.locator('.w-item.wait').count() === 13, 'auto nie stoi w garażu');
    need(s.includes('Radiowóz jest już w garażu!'), JSON.stringify(s));
    await tap(p, '[data-pic="tw-1f693"]'); await wait(200); need(await p.evaluate(() => document.querySelector('[data-pic="tw-1f693"] .w-pic').getAnimations().length) === 1, 'auto nie jedzie po stuknięciu');
    // wyjście w trakcie przyjazdu nic nie zostawia
    await p.evaluate(() => { Leon.showWorld('garaz', 'tw-1f693'); Leon.showMenu(); }); await said(p); await wait(3400); need(await p.locator('.world').count() === 0 && !(await said(p)).length, 'świat odzywa się w menu');
  },
  'świat: biały obrazek otwiera malowanie i wraca do świata': async (p) => {
    await tap(p, '.world-card'); await wait(200); need(await p.locator('.w-item.hint').count() === 1 && await p.locator('.w-item').count() === 14, 'brak podpowiedzi przy pierwszej wizycie');
    await tap(p, '[data-w="dolina"]'); await wait(200); await tap(p, '[data-pic="tw-1f996"]'); await wait(200); await tap(p, '[data-way="tap"]'); await wait(200);
    need(await p.locator('.stage svg .part').count() > 0, 'malowanie się nie otworzyło'); await tap(p, '.bar-left .icon-btn'); await wait(200);
    need(await p.locator('[data-pic="tw-1f996"].wait').count() === 1, 'strzałka nie wraca do doliny');
    // zwykłe wejście z listy wraca na listę, nie do świata
    await play(p, 'tap', 't-auto1'); await wait(150); await tap(p, '.bar-left .icon-btn'); await wait(150); need(await p.locator('.levels').count() === 1, 'strzałka nie wraca na listę');
    // kolory z ostatniego malowania; wyczyszczenie gwiazdek opróżnia świat
    await p.evaluate(() => { for (const id of ['p-auto1', 'p-auto2']) Leon.award('paint', LEVELS.paint.findIndex((l) => l.id === id), {}); Leon.showWorld('garaz'); });
    const want = await p.evaluate(() => Leon.hex(SCHEMES.auto2.map.body)); need(await p.locator(`[data-pic="auto"] path[fill="${want}"]`).count() > 0, 'nie te kolory');
    // tryby malowania wyłączone przez rodzica: nie ma wejścia
    await store(p, { 'leon-ustawienia': { modesOff: ['tap', 'paint'] } }); need(await p.locator('.world-card').count() === 0, 'karta mimo wyłączonych trybów');
  },
  'świat: maluje w ostatnio używanym trybie, a za pierwszym razem pyta': async (p) => {
    const open = async (place, pic) => { await p.evaluate((x) => Leon.showWorld(x), place); await wait(120); await said(p); await tap(p, `[data-pic="${pic}"]`); await wait(200); };
    const where = () => p.evaluate(() => (document.querySelector('.w-ask') ? 'pytanie' : document.querySelector('.world') ? 'świat' : JSON.parse(localStorage.getItem('leon-ostatni')).id));
    const is = async (want, what) => { const got = await where(); need(got === want, `${what}: jest ${got}, a miało być ${want}`); };
    // każdy mieszkaniec świata ma poziom w obu trybach
    const lacks = await p.evaluate(() => ['garaz', 'dolina'].flatMap((w) => { Leon.showWorld(w); return [...document.querySelectorAll('.w-item')].map((e) => e.dataset.pic); }).filter((k) => !['tap', 'paint'].every((m) => LEVELS[m].some((l) => l.scheme && SCHEMES[l.scheme].pic === k))));
    need(!lacks.length, 'brak poziomu w jednym z trybów: ' + lacks);
    // rodzic ukrył „Maluj palcem”: rysunek otwiera się bez pytania i nie liczy się jako wybór, także po „Jeszcze raz”
    await store(p, { 'leon-ustawienia': { modesOff: ['paint'] } }); await open('garaz', 'tw-1f68c'); await is('t-tw-1f68c', 'jedyny tryb'); await play(p, 'tap', 't-tw-1f68c');
    await store(p, { 'leon-ustawienia': {} });
    await open('dolina', 'tw-1f996'); await is('pytanie', 'pierwsze malowanie'); await wait(6500);
    const s = (await said(p)).map((x) => x.text); need(['W jaki sposób chcesz malować?', 'Stuknij i pomaluj', 'Maluj palcem'].every((x, i) => s[i] === x), JSON.stringify(s));
    await p.touchscreen.tap(8, 400); await wait(150); await is('świat', 'stuknięcie obok');
    await tap(p, '[data-pic="tw-1f996"]'); await wait(200); await tap(p, '[data-way="paint"]'); await wait(200); await is('p-tw-1f996', 'wybór palca');
    await open('garaz', 'tw-1f693'); await is('p-tw-1f693', 'po malowaniu palcem');
    await open('garaz', 'wyscigowka'); await is('p-race1', 'wyścigówka palcem');
    for (const k of ['tw-1f68c', 'tw-1f69c', 'tw-1f682']) { await open('garaz', k); await is('p-' + k, k); }
    // tryb wybrany z menu; inne zabawy go nie zmieniają, a wybór przetrwa ponowne otwarcie gry
    await play(p, 'tap', 't-stego1'); await play(p, 'mosaic', await p.evaluate(() => LEVELS.mosaic[0].id)); await p.reload(); await wait(400);
    await open('garaz', 'tw-1f693'); await is('t-tw-1f693', 'po „Stuknij i pomaluj”');
    // zapis sprzed wersji 41: liczy się ostatnio grany poziom
    await p.evaluate(() => { localStorage.removeItem('leon-malowanie'); localStorage.setItem('leon-ostatni', '{"mode":"paint","id":"p-auto1"}'); }); await p.reload(); await wait(400);
    await open('garaz', 'tw-1f693'); await is('p-tw-1f693', 'zapis ze starszej wersji'); await play(p, 'tap', 't-stego1');
    // ostatni tryb wyłączony przez rodzica: zostaje drugi
    await store(p, { 'leon-ustawienia': { modesOff: ['tap'] } }); await open('garaz', 'tw-1f693'); await is('p-tw-1f693', 'wyłączony tryb');
  },
  'świat: wszystko widać w całości na każdym ekranie': async (p) => {
    for (const [w, h] of [[1180, 820], [1024, 768], [1280, 800], [1024, 600], [800, 1280], [915, 412], [412, 915], [360, 640], [640, 360]]) {
      await p.setViewportSize({ width: w, height: h });
      for (const place of ['garaz', 'dolina']) {
        await p.evaluate((x) => Leon.showWorld(x), place); await wait(80);
        const off = await p.evaluate(() => {
          const R = (e) => e.getBoundingClientRect(), bar = [...document.querySelectorAll('.bar button')].map(R), out = [];
          document.querySelectorAll('.w-item').forEach((e) => {
            const r = R(e.querySelector('.w-pic')), t = R(e), id = e.dataset.pic, top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) out.push(id + ' ucięte');
            if (Math.min(t.width, t.height) < 60) out.push(id + ' za małe pole dotyku');
            if (bar.some((q) => q.left < r.right - 6 && q.right > r.left + 6 && q.top < r.bottom - 6 && q.bottom > r.top + 6)) out.push(id + ' pod przyciskiem');
            if (!top || top.closest('.w-item') !== e) out.push(id + ' zasłonięte');
          }); return out;
        });
        need(!off.length, `${place} ${w}×${h}: ${off.join(', ')}`);
      }
    }
  },
  '„Teraz sam”: pusta kartka, zapis i pominięcie': async (p) => {
    const trace = async (id) => { await play(p, 'digits', id); await wait(200); await p.evaluate(() => { // cały ślad prawdziwymi zdarzeniami wskaźnika
      const svg = document.querySelector('svg.trace'), m = svg.getScreenCTM(); const send = (t, q) => { const d = new DOMPoint(q.x, q.y).matrixTransform(m); svg.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: d.x, clientY: d.y })); };
      document.querySelectorAll('.trails path').forEach((q) => { const T = q.getTotalLength(); send('pointerdown', q.getPointAtLength(0)); for (let l = 8; l <= T + 8; l += 8) send('pointermove', q.getPointAtLength(l)); send('pointerup', q.getPointAtLength(T)); });
    }); await p.waitForSelector('.solo', { timeout: 4000 }); };
    const stroke = async (x) => { const b = await p.locator('.solo').boundingBox(); await p.mouse.move(b.x + b.width * x, b.y + 80); await p.mouse.down(); await p.mouse.move(b.x + b.width * x, b.y + 260, { steps: 6 }); await p.mouse.up(); };
    const saved = () => p.evaluate(() => Leon.gallery.all().then((a) => a.filter((r) => r.solo).length));
    await said(p); await trace('r-cyfra-1'); await wait(200); need((await said(p)).some((x) => /^Teraz sam!/.test(x.text)), 'brak polecenia');
    need(await p.locator('.solo-ok').innerText() === 'Dalej', 'nie da się pominąć'); await stroke(.4); await stroke(.6); need(await p.locator('.solo .ink path').count() === 2, 'nie pisze');
    await p.locator('.solo-btns .tool').click(); need(await p.locator('.solo .ink path').count() === 1, 'cofnij nie działa');
    await p.locator('.solo-ok').click(); await p.waitForSelector('.win', { timeout: 20000 }); need(await p.locator('.paper-tip').count() === 1 && await saved() === 1, 'brak zapisu albo zachęty do kartki');
    need((await said(p)).every((x) => !/^[A-ZĄĆĘŁŃÓŚŹŻ]\.?$/i.test(x.text)), 'goła litera');
    // pominięcie: nic się nie zapisuje, a gwiazdki są
    await trace('r-cyfra-0'); await p.locator('.solo-ok').click(); await p.waitForSelector('.win', { timeout: 15000 }); need(await saved() === 1 && await p.locator('.paper-tip').count() === 0, 'pusta kartka zapisana');
    // wyjście w trakcie pisania: gwiazdki i kartka zostają
    await trace('r-cyfra-7'); await stroke(.5); await p.evaluate(() => Leon.showMenu()); await wait(400); need(await saved() === 2 && await p.evaluate(() => Leon.stars('r-cyfra-7')) >= 2, 'wyjście gubi pismo');
    await p.locator('#gal').click(); await wait(300); need(await p.locator('h2.topic').innerText() === 'Moje pisanie', 'brak działu w galerii');
  },
  '„Teraz sam”: rysik przejmuje od dłoni': async (p) => {
    await play(p, 'letters', 'r-litera-L'); await wait(100);
    await p.evaluate(() => { const svg = document.querySelector('svg.trace'), m = svg.getScreenCTM(); document.querySelectorAll('.trails path').forEach((q) => { const T = q.getTotalLength(); const send = (t, l) => { const z = q.getPointAtLength(l), d = new DOMPoint(z.x, z.y).matrixTransform(m); svg.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: d.x, clientY: d.y })); }; send('pointerdown', 0); for (let l = 8; l <= T + 8; l += 8) send('pointermove', l); send('pointerup', T); }); });
    await p.waitForSelector('.solo', { timeout: 4000 });
    const n = await p.evaluate(() => { const s = document.querySelector('.solo'), b = s.getBoundingClientRect(), send = (t, id, type, x, y) => s.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, pointerType: type, button: 0, buttons: 1, clientX: b.x + x, clientY: b.y + y }));
      send('pointerdown', 5, 'touch', 300, 300); send('pointermove', 5, 'touch', 320, 320); send('pointerdown', 6, 'pen', 100, 60); send('pointermove', 6, 'pen', 100, 200); send('pointermove', 5, 'touch', 400, 330); send('pointerup', 6, 'pen', 100, 200); send('pointerdown', 7, 'touch', 350, 300); return document.querySelectorAll('.solo .ink path').length; });
    need(n === 1, 'zostało kresek: ' + n);
  },
  'głos taty: nagranie, zapis i plik': async (p) => {
    const count = () => p.locator('.dad-chip.on').count(), text = (s) => p.locator(s).innerText();
    await p.evaluate(() => Leon.showParent()); need(await count() === 0, 'są nagrania na starcie');
    await p.getByRole('button', { name: 'Zacznij nagrywać' }).click(); need(await text('.dad-say') === 'aaa', 'zła pierwsza głoska');
    const rec = async () => { await p.locator('.dad-mic').click(); await p.waitForFunction(() => /Mów/.test(document.querySelector('.dad-msg').textContent), null, { timeout: 8000 }); await wait(1500); await p.locator('.dad-mic').click(); await p.waitForFunction(() => /Posłuchaj\./.test(document.querySelector('.dad-msg').textContent), null, { timeout: 8000 }); };
    await rec(); await p.locator('.dad-ok').click(); await wait(300); need(await text('.dad-say') === 'eee', 'nie przechodzi dalej');
    await p.locator('.dad-ok').click(); need(await text('.dad-say') === 'iii', 'nie da się pominąć');
    await rec(); await p.locator('.dad-close').click(); need(await p.locator('.dad-rec').count() === 1, 'gubi niezapisane nagranie bez pytania'); await p.locator('.dad-close').click();
    need(await count() === 1, 'zapisane: ' + await count());
    const [ms, loud] = await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('leon-tata'); r.onsuccess = () => { const q = r.result.transaction('nagrania').objectStore('nagrania').get('g-a'); q.onsuccess = () => { const a = new Int16Array(q.result.pcm); res([Leon.dad.ms('g-a'), Math.max(...a.map(Math.abs))]); }; }; }));
    need(ms > 60 && ms < 1700 && loud > 4000 && loud < 32768, `nagranie ${ms} ms, głośność ${loud}`);
    const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => { navigator.canShare = undefined; [...document.querySelectorAll('button')].find((b) => b.textContent === 'Zapisz do pliku').click(); })]); const file = await d.path();
    await p.reload(); await wait(300); await p.evaluate(() => Leon.showParent()); await wait(200); need(await count() === 1, 'nagranie nie przetrwało');
    await p.getByText('Wyczyść wszystko i zacznij').click(); await p.getByText('Tak, usuń wszystko').click(); await p.waitForSelector('#kid-name'); await p.evaluate(() => Leon.showParent()); await wait(200); need(await count() === 0, 'wyczyszczenie gry zostawia nagrania');
    await p.locator('input[type=file]').setInputFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('{"a":1}') }); await wait(200); need(/nie da się/.test(await text('.dialog-text')), 'przyjmuje obcy plik'); await p.locator('.win-btns button').click();
    await p.locator('input[type=file]').setInputFiles(file); await wait(300); need(await count() === 1 && /Wczytane nagrania: 1/.test(await text('.dialog-text')), 'nie wczytuje pliku');
  },
  'głos taty: brak zgody na mikrofon': async (p) => {
    await p.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('nie', 'NotAllowedError')); Leon.showParent(); });
    await p.getByRole('button', { name: 'Zacznij nagrywać' }).click(); await p.locator('.dad-mic').click(); await wait(300);
    need(/zgody na mikrofon/.test(await p.locator('.dad-msg').innerText()) && await p.locator('.dad-mic').isEnabled(), 'brak wyjaśnienia');
  },
  'głos taty: głoski i pochwały w grze': async (p) => {
    // bez nagrań polecenia są takie jak dotąd
    await play(p, 'listen', 's-gloska-1').catch(() => {}); await said(p);
    const id = await p.evaluate(() => LEVELS.listen.find((l) => l.kind === 'sound' && !l.odd && l.rounds[0].s).id), two = await p.evaluate(() => LEVELS.listen.find((l) => l.kind === 'sound' && l.rounds[0].t).id);
    await play(p, 'listen', id); await wait(300); need(/^Znajdź obrazki/.test((await said(p)).at(-1).text), 'zmienione polecenie bez nagrań');
    // nagrania: krótki ton dla każdej głoski i pochwały
    await p.evaluate(() => { const a = new Int16Array(9600).map((x, i) => Math.sin(i / 10) * 9000); let s = ''; new Uint8Array(a.buffer).forEach((b) => { s += String.fromCharCode(b); });
      const all = [...'aeiouyąęmnńlłrjszśźżfwhpbtdkgcć'].map((c) => ['g-' + c, c]).concat([['p-1', 'Brawo, Leon!'], ['p-2', 'Zosia, jestem z ciebie dumny!']]);
      window.__file = JSON.stringify({ rodzaj: 'glos-taty', rate: 32000, nagrania: all.map(([id, text]) => ({ id, text, pcm: btoa(s) })) }); Leon.showParent(); });
    await p.locator('input[type=file]').setInputFiles({ name: 'g.txt', mimeType: 'text/plain', buffer: Buffer.from(await p.evaluate(() => window.__file)) }); await wait(400);
    need(await p.locator('.dad-chip.on').count() === 32, 'wczytane: ' + await p.locator('.dad-chip.on').count()); // pochwała z innym imieniem się nie liczy
    await p.evaluate(() => { const f = Leon.dad.play; Leon.dad.play = (id, end) => { window.__say.push({ text: '#' + id }); f(id, end); }; });
    const seq = async () => (await said(p)).map((x) => x.text);
    const s = await p.evaluate((id) => LEVELS.listen.find((l) => l.id === id).rounds[0].s, id);
    await said(p); await play(p, 'listen', id); await wait(1500); let q = await seq(); need(q[0] === '#g-' + s && /^Znajdź obrazki/.test(q[1]), 'polecenie: ' + q);
    await play(p, 'listen', id); await wait(100); await p.locator('.ear').click(); await wait(1200); q = await seq(); need(q.filter((x) => x[0] === '#').length === 2 && /^Znajdź/.test(q.at(-1)), 'powtórka: ' + q);
    await play(p, 'listen', two); await wait(9500); q = await seq(); need(q.length === 4 && q[0][0] === '#' && q[2][0] === '#' && /^A te/.test(q[3]), 'dwie głoski: ' + q);
    // litera: po napisaniu głoska, potem słowo; także litera ze środka słowa i ó = u
    for (const [lv, g] of [['l-gloska-M', 'm'], ['l-mala-i', 'i'], ['l-znak-ó', 'u'], ['r-litera-E', 'e']]) {
      await play(p, 'letters', lv); await wait(100);
      await p.evaluate(async () => { const n = document.querySelectorAll('.trails path').length; for (let s = 0; s < n; s++) { const svg = document.querySelector('svg.trace'), q = document.querySelectorAll('.trails path')[s], T = q.getTotalLength(), m = svg.getScreenCTM(); const send = (t, l) => { const z = q.getPointAtLength(l), d = new DOMPoint(z.x, z.y).matrixTransform(m); svg.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: d.x, clientY: d.y })); }; send('pointerdown', 0); for (let l = 6; l <= T; l += 6) send('pointermove', l); send('pointermove', T); send('pointerup', T); await new Promise((r) => setTimeout(r, 60)); } });
      await p.waitForSelector('.solo', { timeout: 5000 }); await said(p); await p.locator('.solo-ok').click(); await p.waitForSelector('.win', { timeout: 15000 }); q = await seq();
      need(q[0] === '#g-' + g, lv + ': ' + q);
    }
    // pochwała taty co trzecią wygraną; po wyjściu cisza
    const wins = []; for (let k = 0; k < 4; k++) { await p.evaluate(() => { Leon.play('tap', 0); Leon.finish('tap', 0, { kind: 'careful', bonus: true }); }); await wait(900); wins.push((await seq()).some((x) => x === '#p-1')); }
    need(wins.filter(Boolean).length >= 1 && wins.filter(Boolean).length <= 2, 'pochwały: ' + wins);
    await play(p, 'listen', id); await p.evaluate(() => Leon.showMenu()); await said(p); await wait(1200); need(!(await said(p)).length, 'głos po wyjściu');
    await p.evaluate(() => { Leon.settings.dad = false; }); await play(p, 'listen', id); await wait(300); need((await seq()).every((x) => x[0] !== '#'), 'wyłączone nagrania się odzywają');
  },
  'start: nowa gra pyta o imię i poziom, a potem mówi do dziecka po imieniu': async (p) => {
    await p.evaluate(() => localStorage.clear()); await p.reload(); await wait(300); await said(p);
    const msg = () => p.locator('.setup-msg').textContent(), go = async () => { await p.locator('.setup-go').click(); await wait(100); };
    await go(); need(/imię/.test(await msg()), 'brak prośby o imię');
    await p.locator('#kid-name').fill('  <b>łucja 2'); await p.locator('.setup .ear').click(); await wait(100); need((await said(p)).some((x) => x.text === 'Cześć, Błucja!'), 'imię nieoczyszczone');
    await p.locator('#kid-name').fill('łucja'); await go(); need(/lektor/.test(await msg()), 'brak prośby o formę'); await p.getByRole('button', { name: 'Zrobiłaś' }).click();
    await go(); need(/poziom/.test(await msg()), 'brak prośby o poziom'); await p.locator('.setup-card').first().click(); await p.locator('.setup-area').nth(2).getByText('Trudny').click(); await go();
    await p.waitForSelector('#hello'); need(await p.locator('#hello').textContent() === 'Cześć, Łucja!' && !/Leon/.test(await p.locator('.screen').textContent()), 'menu bez imienia');
    const r = await p.evaluate(() => ({ s: Leon.settings, my: LEVELS.letters.filter((l) => l.topic === 'Moje imię').map((l) => l.name), all: JSON.stringify([PRAISE, LETTERS]), n: MODES.map((m) => [m.id, LEVELS[m.id].filter((l) => Leon.levelDiff(m.id, l) <= Leon.settings.diff[AREA[m.id]]).length]) }));
    need(r.my.join() === 'Litera Ł,Litera u,Litera c,Litera j,Litera a,Łucja', 'litery imienia: ' + r.my); need(!/Leon|łeś/.test(r.all), 'zostało „Leon” albo forma męska');
    need(r.s.maxNum === 20 && r.s.memSec === 20 && r.s.diff.paint === 1, 'zły poziom ' + JSON.stringify(r.s)); need(r.n.every(([, n]) => n >= 4), 'za mało poziomów: ' + r.n.join(' '));
    await p.evaluate(() => Leon.finish('tap', 0, { kind: 'careful', bonus: true })); await wait(200); need(/Łucja/.test(await p.locator('.win h2').textContent()), 'pochwała bez imienia');
  },
  'start: zmiana imienia zostawia gwiazdki, a wyczyszczenie wszystkiego wraca na początek': async (p) => {
    await store(p, { 'leon-postepy': { 't-auto1': 3 } }); need(await p.locator('#hello').textContent() === 'Cześć, Leon!', 'stara gra pyta o imię');
    need(await p.evaluate(() => MODES.every((m) => LEVELS[m.id].every((l) => Leon.levelDiff(m.id, l) <= 3)) && Object.values(Leon.settings.diff).join('') === '333' && Leon.settings.maxNum === 10), 'Leon stracił poziomy');
    await p.evaluate(() => Leon.showSetup(true)); need(await p.locator('#kid-name').inputValue() === 'Leon', 'puste imię w edycji');
    await p.locator('#kid-name').fill('Kuba'); await p.locator('.setup-go').click(); await p.waitForFunction(() => document.querySelector('#hello') && /Kuba/.test(document.querySelector('#hello').textContent));
    need(await p.evaluate(() => Leon.stars('t-auto1') === 3 && Leon.settings.maxNum === 10), 'zmiana imienia ruszyła postępy');
    await p.evaluate(() => Leon.gallery.add({ img: 'data:,', name: 'x' })); await p.evaluate(() => Leon.showParent()); await p.getByText('Wyczyść wszystko i zacznij').click(); await p.getByText('Tak, usuń wszystko').click();
    await p.waitForSelector('#kid-name'); need(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('leon-')).length) === 0, 'zostały dane'); need(await p.evaluate(() => Leon.gallery.all().then((a) => a.length)) === 0, 'zostały obrazki');
  },
  'malowanie: rysik nie zatrzymuje rysowania': async (p) => {
    // 60 zdarzeń po 4 punkty, jak z Apple Pencil: w trakcie nie wolno czytać pikseli, a farba ma być widać tylko w swojej części
    await play(p, 'paint', 'p-auto1'); await wait(300);
    const r = await p.evaluate(async () => {
      const cv = document.querySelector('.paintcv'), L = window.__leonParts, q = L.parts.filter((x) => !x.auto).sort((a, b) => b.area - a.area)[0], b = cv.getBoundingClientRect();
      document.querySelectorAll('.tray .color')[L.colors.indexOf(q.key)].click(); cv.setPointerCapture = () => {};
      const n = q.mask.findIndex((v, i) => v && q.mask[i + 2] && q.mask[i + 2 * L.LW]), k = b.width / L.LW, x0 = n % L.LW + 1, y0 = Math.floor(n / L.LW) + 1;
      const ev = (t, i, c) => new PointerEvent(t, { pointerId: 7, pointerType: 'pen', pressure: 0.5, buttons: 1, bubbles: true, cancelable: true, clientX: b.left + (x0 + i * 0.25) * k, clientY: b.top + (y0 + i * 0.1) * k, coalescedEvents: c || [] });
      const P = CanvasRenderingContext2D.prototype, read = P.getImageData, copy = P.drawImage; let reads = 0, copies = 0;
      P.getImageData = function (...a) { reads++; return read.apply(this, a); }; P.drawImage = function (...a) { copies++; return copy.apply(this, a); };
      cv.dispatchEvent(ev('pointerdown', 0)); let frames = 0;
      for (let f = 0; f < 60; f++) { await new Promise(requestAnimationFrame); frames++; cv.dispatchEvent(ev('pointermove', f * 4 + 3, [0, 1, 2, 3].map((i) => ev('pointermove', f * 4 + i)))); }
      cv.dispatchEvent(ev('pointerup', 239)); await new Promise((ok) => setTimeout(ok, 200)); P.getImageData = read; P.drawImage = copy;
      return { reads, perFrame: copies / frames, ratio: q.ratio, others: L.parts.some((x) => x !== q && x.ratio > 0 && x.key !== q.key) };
    });
    need(r.reads === 0, 'odczyt pikseli w trakcie: ' + r.reads); need(r.perFrame < 7, 'kopii na klatkę: ' + r.perFrame);
    need(r.ratio > 0.05 && !r.others, 'farba: ' + JSON.stringify(r));
  },
  'ekrany: telefon w pionie mieści się': async (p) => {
    await p.setViewportSize({ width: 412, height: 915 });
    for (const [m, id] of [['listen', 's-lab-4'], ['listen', 's-dwie-1'], ['mosaic', 'm-straz'], ['free', 'f-pusta'], ['tap', 't-tw-1f6a2'], ['count', 'l-parada-abc']]) {
      await play(p, m, id); await wait(250);
      const off = await p.evaluate(() => [...document.querySelectorAll('button, .panel, .cup-row')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className));
      need(!off.length, id + ': poza ekranem ' + off.join(', '));
    }
  }
};

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }), // udawany mikrofon: pika co sekundę
     names = Object.keys(T).filter((n) => !only.length || only.some((o) => n.startsWith(o))); let bad = 0;
  const one = async (n) => {
    const c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); await p.addInitScript(MOCK); await p.goto(URL0); await store(p, { 'leon-ustawienia': { gripShown: true } });
    let err = ''; try { await T[n](p); if (errs.length) err = errs.join(' | '); } catch (e) { err = e.message.split('\n')[0]; }
    if (err) bad++; console.log(err ? 'BŁĄD' : 'OK  ', n, err); await c.close();
  };
  await Promise.all([0, 1, 2].map(async () => { while (names.length) await one(names.shift()); })); // trzy testy naraz
  await b.close(); console.log(bad ? `Błędy: ${bad}` : 'Wszystko działa'); process.exit(bad ? 1 : 0);
})();
