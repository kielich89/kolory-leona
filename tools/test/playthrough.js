/* Automatyczne przejście poziomów w Playwright (tylko dla rozwoju, gra tego nie ładuje).
   Uruchom serwer w katalogu gry: python3 -m http.server 8000
   Potem: node tools/test/playthrough.js [tryb ...] [--all] [--size=1180x820]
   Każdy poziom ma się skończyć ekranem wygranej, bez błędów w konsoli. */
const { chromium } = require('playwright');
const URL = process.env.LEON_URL || 'http://localhost:8000/';
const args = process.argv.slice(2);
const ALL = args.includes('--all');
const sizeArg = (args.find((a) => a.startsWith('--size=')) || '--size=1180x820').slice(7).split('x').map(Number);
const only = args.filter((a) => !a.startsWith('--'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function tapAt(p, x, y) { await p.touchscreen.tap(x, y); }
async function tapSel(p, sel, i = 0) {
  const box = await p.locator(sel).nth(i).boundingBox();
  if (!box) throw new Error('brak elementu ' + sel + ' #' + i);
  await tapAt(p, box.x + box.width / 2, box.y + box.height / 2);
}
const pickColor = (p, i) => tapSel(p, '.tray .color', i);
const won = (p) => p.locator('.overlay .win h2').count().then((n) => n > 0);

/* punkt, w którym dany element jest naprawdę na wierzchu */
async function visiblePoint(p, sel) {
  return p.evaluate((sel) => {
    const n = document.querySelector(sel); const r = n.getBoundingClientRect();
    for (let s = 12; s <= 60; s += 12) for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) {
      const x = r.left + (a + 0.5) * r.width / s, y = r.top + (b + 0.5) * r.height / s;
      if (document.elementFromPoint(x, y) === n) return [x, y];
    }
    return null;
  }, sel);
}

const PLAY = {
  async mosaic(p, i) {
    const m = await p.evaluate((i) => { const lv = LEVELS.mosaic[i]; return { rows: lv.mosaic.rows, mirror: !!lv.mirror }; }, i);
    const cols = m.rows[0].length, half = Math.ceil(cols / 2), t = m.rows.join('').split('').map(Number);
    const visible = () => p.$$eval('.tile:not(.off)', (a) => a.map((x) => +x.dataset.i));
    // szybkie przeciągnięcie przez pierwszy widoczny wiersz (tylko 2 zdarzenia ruchu): pasujące kafelki muszą się pomalować
    const vis0 = await visible(), row0 = vis0.filter((j) => Math.floor(j / cols) === Math.floor(vis0[0] / cols) && !(m.mirror && j % cols < half));
    const rowStart = row0[0], rowEnd = row0[row0.length - 1], c0 = t[rowStart];
    await pickColor(p, c0);
    const a = await p.locator(`.tile[data-i="${rowStart}"]`).boundingBox(), z = await p.locator(`.tile[data-i="${rowEnd}"]`).boundingBox();
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down();
    await p.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 2 }); await p.mouse.up();
    const need = row0.filter((j) => t[j] === c0).length;
    const got = await p.evaluate((ids) => ids.filter((j) => document.querySelector(`.tile[data-i="${j}"]`).classList.contains('done')).length, row0);
    if (got !== need) throw new Error(`przeciąganie pomalowało ${got} z ${need} kafelków`);
    // duże mozaiki: kawałek po kawałku (następny kawałek pojawia się sam)
    for (let guard = 0; guard < 20 && !(await won(p)); guard++) {
      const todo = await p.$$eval('.tile:not(.off):not(.done)', (a) => a.map((x) => +x.dataset.i));
      const byColor = {}; todo.forEach((j) => (byColor[t[j]] = byColor[t[j]] || []).push(j));
      for (const c of Object.keys(byColor)) {
        await pickColor(p, +c);
        for (const j of byColor[c]) { if (await won(p)) return; await tapSel(p, `.tile[data-i="${j}"]`); }
      }
      await wait(900);
    }
  },
  async tap(p, i) {
    const info = await p.evaluate((i) => { const sc = SCHEMES[LEVELS.tap[i].scheme]; return { map: sc.map, colors: sc.colors }; }, i);
    if (await p.locator('.wide-btn', { hasText: 'Zapamiętałem' }).count()) await tapSel(p, '.wide-btn');
    const ks = await p.$$eval('.stage .part', (a) => a.map((x) => x.dataset.k));
    for (const k of ks) {
      await pickColor(p, info.colors.indexOf(info.map[k]));
      const pt = await visiblePoint(p, `.stage .part[data-k="${k}"]`); if (!pt) throw new Error('niewidoczna część ' + k);
      await tapAt(p, pt[0], pt[1]);
    }
  },
  async paint(p) {
    await tapSel(p, '.tools .tool', 2); // gruby pędzel
    const parts = await p.evaluate(() => { const L = window.__leonParts; return L.parts.map((q, n) => ({ n, auto: q.auto, ci: L.colors.indexOf(q.key) })); });
    for (const q of parts.filter((x) => !x.auto)) {
      await pickColor(p, q.ci);
      const segs = await p.evaluate((n) => {
        const L = window.__leonParts, q = L.parts[n], cv = document.querySelector('canvas.paintcv'), r = cv.getBoundingClientRect();
        const LH = q.mask.length / L.LW, sx = r.width / L.LW, sy = r.height / LH, out = [];
        // osobne kawałki w rzędzie (np. dwa uszy) malujemy osobnymi pociągnięciami, bo pędzel nie przeskakuje przez inne części
        for (let y = 0; y < LH; y += 2) {
          const runs = []; let x0 = -1;
          for (let x = 0; x <= L.LW; x++) { const on = x < L.LW && q.mask[y * L.LW + x]; if (on && x0 < 0) x0 = x; if (!on && x0 >= 0) { if (x - x0 > 1 || !runs.length) runs.push([x0, x - 1]); x0 = -1; } }
          runs.forEach(([a, b]) => out.push([r.left + (a + 0.5) * sx, r.left + (b + 0.5) * sx, r.top + (y + 0.5) * sy, runs.length > 1]));
        }
        return out;
      }, q.n);
      // ruch zygzakiem w jednym pociągnięciu, potem drugie przejście
      for (let pass = 0; pass < 2; pass++) {
        if (await p.evaluate((n) => window.__leonParts.parts[n].done, q.n)) break;
        await p.mouse.move(segs[0][0], segs[0][2]); await p.mouse.down();
        for (const [a, b, y, lift] of segs) {
          if (lift && await p.evaluate(() => !!document.querySelector('.overlay .win'))) break; // już wygrane: nie klikamy w przyciski nakładki
          if (lift) { await p.mouse.up(); await p.mouse.move(a, y); await p.mouse.down(); } else await p.mouse.move(a, y, { steps: 2 });
          await p.mouse.move(b, y, { steps: 6 });
        }
        await p.mouse.up(); await wait(60);
      }
    }
  },
  async free(p) {
    const r = await p.locator('canvas.paint').boundingBox();
    await p.mouse.move(r.x + 40, r.y + 40); await p.mouse.down(); await p.mouse.move(r.x + r.width - 40, r.y + r.height - 40, { steps: 20 }); await p.mouse.up();
    await tapSel(p, '.wide-btn');
  },
  async trace(p) {
    const n = await p.locator('.trails path').count();
    for (let s = 0; s < n; s++) {
      const pts = await p.evaluate((s) => {
        const path = document.querySelectorAll('.trails path')[s], svg = path.ownerSVGElement, m = svg.getScreenCTM(), tot = path.getTotalLength(), a = [];
        for (let l = 0; l <= tot; l += 12) { const q = path.getPointAtLength(l), d = new DOMPoint(q.x, q.y).matrixTransform(m); a.push([d.x, d.y]); }
        const e = path.getPointAtLength(tot), d = new DOMPoint(e.x, e.y).matrixTransform(m); a.push([d.x, d.y]); return a;
      }, s);
      await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down();
      for (const q of pts) await p.mouse.move(q[0], q[1]);
      await p.mouse.up(); await wait(50);
    }
  },
  async digits(p) { await PLAY.trace(p); await PLAY.solo(p); },
  async letters(p) { await PLAY.trace(p); await PLAY.solo(p); },
  async solo(p) { // „Teraz sam”: jedna kreska na pustej kartce i „Gotowe!”
    await p.waitForSelector('.solo'); const b = await p.locator('.solo').boundingBox();
    await p.mouse.move(b.x + b.width * .4, b.y + b.height * .3); await p.mouse.down(); await p.mouse.move(b.x + b.width * .6, b.y + b.height * .7, { steps: 8 }); await p.mouse.up();
    await tapSel(p, '.solo-ok');
  },
  async listen(p, i) {
    const lv = await p.evaluate((i) => LEVELS.listen[i], i);
    const base = ['red', 'yellow', 'blue', 'white', 'black'];
    if (lv.kind === 'sound') {
      const words = await p.evaluate(() => WORDS);
      for (const r of lv.rounds) {
        await wait(200);
        let targets;
        if (lv.odd) {
          const n = {}; r.cards.forEach((id) => { n[words[id][1]] = (n[words[id][1]] || 0) + 1; });
          targets = [{ c: r.c, ids: r.cards.filter((id) => n[words[id][1]] === 1) }];
        } else targets = (r.t || [r]).map((t) => ({ c: t.c, ids: r.cards.filter((id) => words[id][1] === t.s) }));
        for (const t of targets) {
          await pickColor(p, lv.palette.indexOf(t.c));
          for (const id of t.ids) await tapSel(p, `.card[aria-label="${words[id][0]}"]`);
        }
        await wait(1600);
      }
      return;
    }
    if (lv.kind === 'syll') {
      const n = await p.evaluate((ws) => ws.map((id) => WORDS[id][2].split('-').length), lv.words);
      for (const k of n) {
        await wait(300);
        await tapSel(p, '.syl-choice', k - 1);
        await p.waitForFunction(() => !document.querySelector('.syl-block') || document.querySelector('.overlay .win'), null, { timeout: 15000 }).catch(() => {});
      }
      return;
    }
    if (lv.kind === 'guess') {
      for (const r of lv.rounds) {
        await wait(300);
        if (r.r) {
          const need = await p.evaluate((c) => recipe(c), r.r);
          for (const c of need) await pickColor(p, base.indexOf(c));
        } else {
          const name = await p.evaluate((r) => C[mixAll([r.a, r.b])][1], r);
          await tapSel(p, `.choices .blob[aria-label="${name}"]`);
        }
        await wait(2500);
      }
      return;
    }
    if (lv.kind === 'lab') {
      for (const t of lv.targets) {
        const need = await p.evaluate((c) => recipe(c), t);
        await tapSel(p, '.cup .wide-btn');
        for (const c of need) await pickColor(p, base.indexOf(c));
        await wait(200);
      }
      return;
    }
    const tasks = await p.evaluate((i) => { const lv = LEVELS.listen[i], base = SCHEMES[lv.scheme], pic = PICTURES[base.pic];
      const autoK = new Set(Leon.analyze(pic).parts.filter((q) => q.auto).map((q) => q.k));
      return lv.tasks.filter((t) => !autoK.has(t.p) && pic.parts.some((q) => q.k === t.p)); }, i);
    for (const t of tasks) {
      await wait(800);
      if (lv.kind === 'mix') {
        const pair = await p.evaluate((c) => recipe(c), t.c);
        await tapSel(p, '.cup .wide-btn');
        for (const c of pair) await pickColor(p, base.indexOf(c));
      } else await pickColor(p, lv.palette.indexOf(t.c));
      const pt = await visiblePoint(p, `.stage .part[data-k="${t.p}"]`); if (!pt) throw new Error('niewidoczna część ' + t.p);
      await tapAt(p, pt[0], pt[1]);
    }
  },
  /* Rytmy i liczenie: robi zawsze to, co teraz widać na ekranie; dobre odpowiedzi mają data-good */
  async count(p, i) {
    // ekran może się zmienić między sprawdzeniem a stuknięciem (gra sama przechodzi dalej): wtedy patrzymy jeszcze raz
    const tapSel = async (p, sel, n = 0) => { const box = await p.locator(sel).nth(n).boundingBox({ timeout: 1000 }).catch(() => null); if (box) await tapAt(p, box.x + box.width / 2, box.y + box.height / 2); };
    const lv = await p.evaluate((i) => LEVELS.count[i], i), has = (s) => p.locator(s).count();
    let dragged = false, own = [], quiet = 0; const end = Date.now() + 150000;
    while (Date.now() < end) {
      if (await won(p)) return;
      const before = await p.evaluate(() => document.querySelector('.stage').innerHTML.length + document.querySelector('.prompt').textContent);
      if (await has('.pick-car .choice')) await tapSel(p, '.pick-car .choice', i % 4);
      else if (await has('.wheel.ready')) await tapSel(p, '.wheel');
      else if (await has('.rc.next')) await tapSel(p, '.rc.next');
      else if (await has('[data-good]:not(.good)') && !(await has('.num-tile.good'))) await tapSel(p, '[data-good]');
      else if (lv.board === 'park' && await has('.big-ok')) {
        const txt = await p.locator('.prompt').textContent(), n = await has('.lot .car-btn');
        if (/Zaparkuj/.test(txt) && !n) {
          const want = await p.evaluate((txt) => {
            const cars = [...document.querySelectorAll('.road-area .car-btn')], colOf = (b) => b.querySelector('path').getAttribute('fill').toLowerCase(), m = txt.match(/Zaparkuj (\d+) /);
            const colWord = Object.keys(C_AUTA).find((c) => C_AUTA[c].some((w) => txt.includes(' ' + w + ' ')));
            const ok = (b) => (!colWord || colOf(b) === C[colWord][0].toLowerCase()) && (m || (txt.includes('duże') ? b.classList.contains('big') : b.classList.contains('small')));
            const idx = cars.map((b, j) => ok(b) ? j : -1).filter((j) => j >= 0); return m ? idx.slice(0, +m[1]) : idx;
          }, txt);
          // pierwsze auto przeciągnięte palcem na parking, reszta stuknięciami (od końca, bo indeksy na drodze się przesuwają)
          for (let k = want.length - 1; k >= 0; k--) {
            if (!dragged) {
              dragged = true; const c = await p.locator('.road-area .car-btn').nth(want[k]).boundingBox(), l = await p.locator('.lot').boundingBox();
              await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.down(); await p.mouse.move(l.x + l.width / 2, l.y + l.height / 2, { steps: 12 }); await p.mouse.up(); await wait(480);
            } else { await wait(330); /* auta na drodze się przesuwają */ await tapSel(p, '.road-area .car-btn', want[k]); }
          }
          await tapSel(p, '.big-ok');
        }
      } else if (lv.board === 'plus' && await has('.road-area .car-btn')) await tapSel(p, '.road-area .car-btn');
      else if (lv.board === 'minus' && await has('.lot .car-btn') && !(await has('.num-tile')) && /Wypuść/.test(await p.locator('.prompt').textContent())) await tapSel(p, '.lot .car-btn');
      else if (await has('.cell.now')) {
        const gaps = await has('.cell.gap'), n = await has('.choice');
        if (lv.find === 'own') { if (gaps === 6) own = [0, 1, 0]; await tapSel(p, '.choice', own[(6 - gaps) % 3]); } else for (let c = 0; c < n && (await has('.cell.gap')) === gaps && (await has('.choice')); c++) { await tapSel(p, '.choice', c); await wait(1000); await p.mouse.click(5, 5); if ((await has('.cell.gap')) === gaps) { const b = await p.locator('.stage').boundingBox(); await p.touchscreen.tap(b.x + 6, b.y + 6); await wait(120); } }
      } else if (await has('.dino-btn')) {
        const c = await p.$$eval('.dcol', (a) => a.map((d) => d.querySelectorAll('.leaves .leaf-btn').length));
        if (await has('.pile .leaf-btn')) await tapSel(p, '.dino-btn', c[0] <= c[1] ? 0 : 1);
        else if (await has('.big-ok')) { for (let k = Math.abs(c[0] - c[1]); k > 0; k--) await tapSel(p, '.dino-btn', c[0] < c[1] ? 0 : 1); await tapSel(p, '.big-ok'); await wait(1500); }
      }
      await wait(120);
      quiet = before === await p.evaluate(() => { const s = document.querySelector('.stage'); return s ? s.innerHTML.length + document.querySelector('.prompt').textContent : ''; }) ? quiet + 1 : 0;
      if (quiet > 120) throw new Error('nic się nie dzieje: ' + before.slice(-60));
    }
  },
  /* angielski: kolejne kroki lekcji; poprawne odpowiedzi mają data-good, malowanie ma svg[data-c] */
  async english(p) {
    for (let g = 0; g < 80 && !(await won(p)); g++) {
      const kind = await p.evaluate(() => {
        if (document.querySelector('.en-next:not([disabled])')) return 'next';
        if (document.querySelector('.en-countbox')) return 'count';
        if (document.querySelector('.stage svg[data-c]')) return 'paint';
        if (document.querySelector('[data-good]:not(.en-good)')) return 'good';
        return 'wait';
      });
      if (kind === 'next') await tapSel(p, '.en-next');
      else if (kind === 'good') await tapSel(p, '[data-good]:not(.en-good)');
      else if (kind === 'paint') {
        await pickColor(p, await p.evaluate(() => +document.querySelector('.stage svg[data-c]').dataset.c));
        const pt = await visiblePoint(p, '.part.en-target');
        if (pt) await tapAt(p, pt[0], pt[1]);
        await wait(700);
      } else if (kind === 'count') {
        const k = await p.evaluate(() => +document.querySelector('.en-countbox').dataset.n);
        if ((await p.locator('.en-garage .en-mini-car').count()) < k) await tapSel(p, '.en-lot .en-mini-car'); else await wait(1200);
      } else await wait(250);
      await wait(150);
    }
  }
};

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: sizeArg[0], height: sizeArg[1] }, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto(URL);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('leon-ustawienia', JSON.stringify({ voice: false, gripShown: true, sessionMin: 0, maxNum: 20 })); });
  await p.reload(); await wait(300);
  const modes = only.length ? only : await p.evaluate(() => MODES.map((m) => m.id));
  let fails = 0, okN = 0;
  for (const m of modes) {
    const n = await p.evaluate((m) => LEVELS[m].length, m);
    const list = ALL ? [...Array(n).keys()] : [...new Set([0, 1, Math.floor(n / 2), n - 1])];
    const ids = (args.find((x) => x.startsWith('--ids=')) || '').slice(6).split(',').filter(Boolean); // np. --ids=p-tw-1f40a,p-tw-1f43b
    if (ids.length) { const all = await p.evaluate((m) => LEVELS[m].map((l) => l.id), m); list.splice(0, list.length, ...all.map((id, j) => ids.includes(id) ? j : -1).filter((j) => j >= 0)); }
    for (const i of list) {
      const before = errs.length, t0 = Date.now();
      await p.evaluate(([m, i]) => Leon.play(m, i), [m, i]); await wait(250);
      let note = '';
      try { await PLAY[m](p, i); await p.waitForSelector('.overlay .win h2', { timeout: m === 'digits' || m === 'letters' || m === 'english' ? 15000 : 6000 }); }
      catch (e) { note = e.message.split('\n')[0]; }
      const stars = await p.locator('.overlay .win .stars span[style*="ffb800"]').count();
      const ok = !note && errs.length === before;
      ok ? okN++ : fails++;
      const name = await p.evaluate(([m, i]) => LEVELS[m][i].name || LEVELS[m][i].id, [m, i]);
      console.log(`${ok ? 'OK  ' : 'FAIL'} ${m} #${i} ${name} gwiazdki=${stars} ${((Date.now() - t0) / 1000).toFixed(1)}s ${note} ${errs.slice(before).join(' | ')}`);
      if (!ok) await p.screenshot({ path: `/tmp/leon-fail-${m}-${i}.png` });
    }
  }
  console.log(`\nWynik: ${okN} OK, ${fails} błędów`);
  await b.close(); process.exit(fails ? 1 : 0);
})();
