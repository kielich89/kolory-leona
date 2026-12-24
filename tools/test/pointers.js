/* Rysik, myszka, wstecz: node tools/test/pointers.js (serwer na porcie 8000). Wszystkie wartości ink po rysiku/gumce/prawym przycisku mają być 0. */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto((process.env.LEON_URL || 'http://localhost:8000/')); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('leon-ustawienia', JSON.stringify({ voice: false, gripShown: true, sessionMin: 0 })); }); await p.reload(); await p.waitForTimeout(300);
  const R = {};
  // wolne malowanie, pusta kartka
  await p.evaluate(() => Leon.play('free', LEVELS.free.findIndex((l) => l.blank))); await p.waitForTimeout(300);
  const fire = (type, x, y, o) => p.evaluate(([type, x, y, o]) => { const cv = document.querySelector('canvas.paint'), r = cv.getBoundingClientRect();
    cv.dispatchEvent(new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: r.left + r.width * x, clientY: r.top + r.height * y, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, pressure: 0.5 }, o))); }, [type, x, y, o]);
  const ink = (x, y) => p.evaluate(([x, y]) => { const cv = document.querySelector('canvas.paint'); return cv.getContext('2d').getImageData(Math.round(cv.width * x), Math.round(cv.height * y), 1, 1).data[3]; }, [x, y]);
  // dłoń (touch) zaczyna, rysik przejmuje: ślad dłoni znika
  await fire('pointerdown', 0.2, 0.8, { pointerId: 7 }); await fire('pointermove', 0.3, 0.8, { pointerId: 7 });
  R.palmInkBefore = await ink(0.25, 0.8);
  await fire('pointerdown', 0.5, 0.2, { pointerId: 9, pointerType: 'pen' }); await fire('pointermove', 0.7, 0.2, { pointerId: 9, pointerType: 'pen' }); await fire('pointerup', 0.7, 0.2, { pointerId: 9, pointerType: 'pen', buttons: 0 });
  R.palmInkAfterPen = await ink(0.25, 0.8); R.penInk = await ink(0.6, 0.2);
  await fire('pointerup', 0.3, 0.8, { pointerId: 7, buttons: 0 });
  // dotyk zaraz po rysiku jest ignorowany
  await fire('pointerdown', 0.2, 0.5, { pointerId: 11 }); await fire('pointermove', 0.3, 0.5, { pointerId: 11 }); await fire('pointerup', 0.3, 0.5, { pointerId: 11, buttons: 0 });
  R.touchRightAfterPen = await ink(0.25, 0.5);
  // gumka na końcu rysika
  await fire('pointerdown', 0.5, 0.2, { pointerId: 12, pointerType: 'pen', button: 5, buttons: 32 }); await fire('pointermove', 0.7, 0.2, { pointerId: 12, pointerType: 'pen', button: -1, buttons: 32 }); await fire('pointerup', 0.7, 0.2, { pointerId: 12, pointerType: 'pen', buttons: 0 });
  R.afterEraserTip = await ink(0.6, 0.2);
  // prawy przycisk myszy nie maluje
  await p.waitForTimeout(1600);
  await fire('pointerdown', 0.2, 0.3, { pointerId: 20, pointerType: 'mouse', button: 2, buttons: 2 }); await fire('pointermove', 0.3, 0.3, { pointerId: 20, pointerType: 'mouse', buttons: 2 }); await fire('pointerup', 0.3, 0.3, { pointerId: 20, pointerType: 'mouse', button: 2, buttons: 0 });
  R.rightClick = await ink(0.25, 0.3);
  // lewy przycisk maluje, kółko podglądu przy najechaniu
  await fire('pointermove', 0.4, 0.4, { pointerId: 21, pointerType: 'mouse', buttons: 0 });
  R.ringVisible = await p.evaluate(() => getComputedStyle(document.querySelector('.hover-ring')).display);
  await fire('pointerdown', 0.2, 0.4, { pointerId: 21, pointerType: 'mouse' }); await fire('pointermove', 0.3, 0.4, { pointerId: 21, pointerType: 'mouse' }); await fire('pointerup', 0.3, 0.4, { pointerId: 21, pointerType: 'mouse', buttons: 0 });
  R.leftClick = await ink(0.25, 0.4);
  // wstecz systemu: gra -> lista poziomów -> tematy -> menu
  await p.evaluate(() => Leon.play('tap', 0)); await p.waitForTimeout(200);
  await p.goBack().catch(() => {}); await p.waitForTimeout(300); R.afterBack1 = await p.locator('.levels').count() ? 'lista' : (await p.locator('.menu').count() ? 'menu' : 'gra');
  await p.goBack().catch(() => {}); await p.waitForTimeout(300); R.afterBack2 = await p.locator('.topic-card').count() ? 'tematy' : 'inne';
  await p.goBack().catch(() => {}); await p.waitForTimeout(300); R.afterBack3 = await p.locator('.menu').count() ? 'menu' : 'inne';
  await p.evaluate(() => Leon.showLevels('tap')); await p.keyboard.press('Escape'); await p.waitForTimeout(200); R.esc = await p.locator('.menu').count() ? 'menu' : 'inne';
  R.errors = errs;
  console.log(JSON.stringify(R, null, 1)); await b.close();
})();
