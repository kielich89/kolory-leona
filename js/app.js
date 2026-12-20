/* Kolory Leona: logika gry. Bez zewnętrznych bibliotek. */
(() => {
  'use strict';
  const app = document.getElementById('app');
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const hex = (c) => c[0] === '#' ? c : C[c][0];
  const cname = (c) => c[0] === '#' ? 'kolor' : C[c][1];
  const inkFor = (h) => { const r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1f2733' : '#ffffff'; };

  /* ---------- zapis postępów ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* tryb prywatny */ } };
  const progress = load('leon-postepy', {});
  const settings = load('leon-ustawienia', { voice: true });

  /* ---------- dźwięk i lektor ---------- */
  let actx = null;
  function tone(freq, dur, type, delay, vol) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + (delay || 0);
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* brak dźwięku */ }
  }
  const sfx = {
    ok: () => { tone(660, 0.1); tone(880, 0.14, 'sine', 0.08); },
    bad: () => tone(170, 0.2, 'triangle', 0, 0.2),
    pick: () => tone(520, 0.05, 'sine', 0, 0.08),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', i * 0.13))
  };
  function speak(text) {
    if (!settings.voice || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'pl-PL'; u.rate = 0.95;
      const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith('pl'));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* brak lektora */ }
  }

  /* ---------- ikony ---------- */
  const svgIcon = (inner, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const IC = {
    fsOn: svgIcon('<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>'),
    fsOff: svgIcon('<path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/>'),
    home: svgIcon('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
    back: svgIcon('<path d="M15 5l-7 7 7 7"/>'),
    eraser: svgIcon('<path d="M4 15l9-9 7 7-6 6H8z"/><path d="M9 20h11"/>'),
    undo: svgIcon('<path d="M8 5L3 10l5 5"/><path d="M3 10h11a6 6 0 0 1 0 12h-3"/>'),
    trash: svgIcon('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>'),
    star: svgIcon('<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z"/>', true),
    paw: svgIcon('<ellipse cx="12" cy="16" rx="6" ry="5"/><circle cx="5" cy="9" r="2.6"/><circle cx="12" cy="6" r="2.8"/><circle cx="19" cy="9" r="2.6"/>', true),
    heart: svgIcon('<path d="M12 21C5 15 2 11.5 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3.500-3 7-10 13z"/>', true),
    grid: svgIcon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', true),
    tap: svgIcon('<path d="M9 11V5a2 2 0 0 1 4 0v6"/><path d="M13 10a2 2 0 0 1 4 0v2a2 2 0 0 1 3 1v3a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-3-5a1.800 1.800 0 0 1 3-2l1 1"/>'),
    brush: svgIcon('<path d="M14 4l6 6-8 8H6v-6z"/><path d="M3 21c2 0 3-1 3-3"/>'),
    palette: svgIcon('<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 2-2s-.5-2 1-2h2a4 4 0 0 0 4-4c0-4.500-4-8-9-8z"/><circle cx="7.500" cy="11" r="1"/><circle cx="11" cy="7.500" r="1"/><circle cx="15.500" cy="8.500" r="1"/>')
  };
  const starsHTML = (n, max) => { let s = '<span class="stars">'; for (let i = 0; i < (max || 3); i++) s += `<span style="color:${i < n ? '#ffb800' : '#cfd4dc'}">${IC.star}</span>`; return s + '</span>'; };

  /* ---------- obrazki ---------- */
  function pictureSVG(scheme, opts) {
    const o = opts || {}, pic = PICTURES[scheme.pic], [vw, vh] = pic.vb, ink = o.ink || '#2b2b2b';
    let s = `<svg class="${o.cls || ''}" viewBox="-6 -6 ${vw + 12} ${vh + 12}" role="img" aria-label="${pic.name}"><g stroke="${ink}" stroke-width="${o.sw || 8}" stroke-linejoin="round">`;
    pic.parts.forEach((p) => {
      const pre = p.fixed || (o.auto && o.auto.has(p.k)), fill = o.blank && !pre ? '#ffffff' : hex(scheme.map[p.k]);
      s += `<path ${o.blank && !pre ? `class="part" data-k="${p.k}"` : 'style="pointer-events:none"'} d="${p.d}" fill="${fill}"${p.rule ? ` fill-rule="${p.rule}"` : ''}/>`;
    });
    s += '</g>';
    pic.decor.forEach((d) => { s += `<circle cx="${d[0]}" cy="${d[1]}" r="${d[2]}" fill="${ink}" style="pointer-events:none"/>`; });
    return s + '</svg>';
  }
  function miniGrid(m) {
    const cols = m.rows[0].length;
    return `<div class="mini-grid" style="grid-template-columns:repeat(${cols},1fr)">` + m.rows.join('').split('').map((ch) => `<i style="background:${hex(m.colors[+ch])}"></i>`).join('') + '</div>';
  }
  /* Analiza obrazka w małej rozdzielczości: która część jest gdzie widoczna. */
  function analyze(pic) {
    const [vw, vh] = pic.vb, LW = 160, LH = Math.round(LW * vh / vw), k = LW / vw;
    const low = document.createElement('canvas'); low.width = LW; low.height = LH; const g = low.getContext('2d', { willReadFrequently: true });
    const parts = pic.parts.map((p) => ({ k: p.k, path: new Path2D(p.d), rule: p.rule || 'nonzero', fixed: !!p.fixed }));
    parts.forEach((p, i) => {
      g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, vw, vh); g.fillStyle = '#000'; g.fill(p.path, p.rule);
      g.globalCompositeOperation = 'destination-out'; for (let j = i + 1; j < parts.length; j++) g.fill(parts[j].path, parts[j].rule);
      g.globalCompositeOperation = 'source-over';
      const d = g.getImageData(0, 0, LW, LH).data; p.mask = new Uint8Array(LW * LH); p.area = 0; let x0 = LW, y0 = LH, x1 = 0, y1 = 0;
      for (let n = 0; n < LW * LH; n++) if (d[n * 4 + 3] > 127) { p.mask[n] = 1; p.area++; const x = n % LW, y = (n / LW) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      p.box = [x0 / k - 4, y0 / k - 4, (x1 + 1) / k + 4, (y1 + 1) / k + 4]; let core = 0; for (let n = LW; n < LW * LH - LW; n++) if (p.mask[n] && p.mask[n - 1] && p.mask[n + 1] && p.mask[n - LW] && p.mask[n + LW]) core++;
      p.need = p.area < 200 ? 0.6 : 0.9;
      p.auto = p.fixed || p.area < 30 || core / Math.max(1, p.area) < 0.3; // drobne i cienkie elementy malują się same
    });
    return { parts, low, g, LW, LH };
  }
  /* Kontury z poprawnym zasłanianiem: linie części leżących niżej nie prześwitują przez wyższe. */
  function outlineCanvas(pic, ink, S) {
    const [vw, vh] = pic.vb, c = document.createElement('canvas'); c.width = vw * S; c.height = vh * S;
    const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, 0, 0); g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = ink; g.fillStyle = ink;
    pic.parts.forEach((p) => { const path = new Path2D(p.d); g.globalCompositeOperation = 'destination-out'; g.fill(path, p.rule || 'nonzero'); g.globalCompositeOperation = 'source-over'; g.stroke(path); });
    pic.decor.forEach((d) => { g.beginPath(); g.arc(d[0], d[1], d[2], 0, 7); g.fill(); });
    return c;
  }
  const levelName = (lv) => lv.mosaic ? lv.mosaic.name : lv.blank ? 'Pusta kartka' : PICTURES[SCHEMES[lv.scheme].pic].name;

  /* ---------- dopasowanie sceny do ekranu ---------- */
  let fitters = [];
  function fit(node, ratio) {
    const run = () => {
      const box = node.parentElement; if (!box) return;
      const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      let w = W, hh = W / ratio; if (hh > H) { hh = H; w = H * ratio; }
      node.style.width = Math.floor(w) + 'px'; node.style.height = Math.floor(hh) + 'px';
    };
    fitters.push(run); requestAnimationFrame(run);
  }
  window.addEventListener('resize', () => fitters.forEach((f) => f()));

  /* ---------- pełny ekran (standard + prefiksy WebKit/Mozilla/MS) ---------- */
  const docEl = document.documentElement;
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement || null;
  const fsSupported = () => !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.webkitEnterFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen);
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) || navigator.standalone === true;
  function fsEnter() {
    const f = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
    if (!f) return Promise.reject(new Error('brak'));
    try { const r = f.call(docEl, { navigationUI: 'hide' }); return r && r.then ? r : Promise.resolve(); } catch (e) { return Promise.reject(e); }
  }
  function fsExit() {
    const f = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen || document.mozCancelFullScreen || document.msExitFullscreen;
    if (!f) return Promise.resolve();
    try { const r = f.call(document); return r && r.then ? r : Promise.resolve(); } catch (e) { return Promise.resolve(); }
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function fsToggle() {
    sfx.pick();
    if (fsElement()) { fsExit(); return; }
    if (standalone()) { notice('Gra już działa na pełnym ekranie.'); return; }
    if (isIOS && !settings.iosFsOk) {
      // Safari na iPadzie wychodzi z pełnego ekranu przy każdym przeciągnięciu w dół i pokazuje komunikaty.
      notice('Na iPadzie najlepiej działa gra dodana do ekranu początkowego: w Safari stuknij Udostępnij, potem "Do ekranu początkowego". Wtedy zawsze jest pełny ekran, bez komunikatów.', [
        { label: 'Rozumiem', primary: true },
        { label: 'Włącz mimo to', action: () => { settings.iosFsOk = true; save('leon-ustawienia', settings); fsEnter().catch(() => {}); } }
      ]);
      return;
    }
    fsEnter().catch(() => notice('Ta przeglądarka nie pozwala na pełny ekran. Na iPadzie dodaj grę do ekranu początkowego: Udostępnij → Do ekranu początkowego.'));
  }
  function fsButton(cls) {
    const b = el(`<button class="${cls}" aria-label="Pełny ekran"></button>`);
    const upd = () => { const on = !!fsElement() || standalone(); b.innerHTML = on ? IC.fsOff : IC.fsOn; b.setAttribute('aria-label', on ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran'); b.style.display = standalone() ? 'none' : ''; };
    b.onclick = fsToggle; upd(); b._upd = upd; return b;
  }
  ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach((ev) => document.addEventListener(ev, () => {
    document.querySelectorAll('[data-fs]').forEach((b) => b._upd && b._upd());
  }));

  /* okienko z komunikatem lub pytaniem (bez systemowych alertów) */
  function notice(text, buttons) {
    const o = el(`<div class="overlay"><div class="win"><div class="dialog-text"></div><div class="win-btns"></div></div></div>`);
    o.querySelector('.dialog-text').textContent = text;
    (buttons || [{ label: 'OK', primary: true }]).forEach((bt) => {
      const b = el(`<button class="${bt.primary ? 'primary' : ''}"></button>`); b.textContent = bt.label;
      b.onclick = () => { o.remove(); if (bt.action) bt.action(); };
      o.querySelector('.win-btns').append(b);
    });
    document.body.append(o);
  }

  /* ---------- ekrany ---------- */
  let cleanup = null;
  function show(node, theme) {
    if (cleanup) { cleanup(); cleanup = null; }
    fitters = [];
    app.className = theme ? 'theme-' + theme : '';
    app.replaceChildren(node);
  }

  function showMenu() {
    const s = el(`<div class="screen menu">
      <h1>Cześć, Leon!</h1><div class="sub">W co dziś gramy?</div>
      <div class="modes"></div>
      <div class="menu-foot"><button class="pill-btn" id="voice"></button><button class="pill-btn" id="reset">Zacznij od nowa</button></div>
      <div class="credits">Stworzone z miłości do Synka przez Rafał Kieliszewski i AI<br><small>Część obrazków: Twemoji, © Twitter, Inc. i współtwórcy, licencja CC BY 4.0</small></div></div>`);
    const icons = { mosaic: IC.grid, tap: IC.tap, paint: IC.brush, free: IC.palette };
    MODES.forEach((m) => {
      const lv = LEVELS[m.id], got = lv.reduce((a, l) => a + (progress[l.id] || 0), 0);
      const b = el(`<button class="mode-card"><span class="mode-icon" style="background:${m.color};color:#fff">${icons[m.id]}</span>
        <span><span class="mode-name">${m.name}</span><br><span class="mode-desc">${m.desc}</span>
        ${m.id === 'free' ? '' : `<br><span class="mode-stars">Gwiazdki: ${got} / ${lv.length * 3}</span>`}</span></button>`);
      b.onclick = () => { sfx.pick(); showLevels(m.id); };
      s.querySelector('.modes').append(b);
    });
    const vb = s.querySelector('#voice');
    const lab = () => { vb.textContent = 'Lektor: ' + (settings.voice ? 'włączony' : 'wyłączony'); };
    vb.onclick = () => { settings.voice = !settings.voice; save('leon-ustawienia', settings); lab(); if (settings.voice) speak('Cześć, Leon!'); };
    lab();
    const fb = fsButton('icon-btn menu-fs'); fb.setAttribute('data-fs', ''); s.append(fb);
    s.querySelector('#reset').onclick = () => {
      sfx.pick();
      notice('Usunąć wszystkie zdobyte gwiazdki i zacząć od nowa? Tego nie da się cofnąć.', [
        { label: 'Nie', primary: true },
        { label: 'Tak, wyczyść', action: () => { Object.keys(progress).forEach((k) => delete progress[k]); save('leon-postepy', progress); showMenu(); notice('Gotowe! Postępy zostały wyczyszczone.'); } }
      ]);
    };
    show(s);
  }

  function bar(title, onBack, extra) {
    const b = el(`<div class="bar"><div class="bar-left"><button class="icon-btn" aria-label="Wróć">${IC.back}</button><h1>${title}</h1></div><div class="bar-right">${extra || ''}</div></div>`);
    b.querySelector('button').onclick = () => { sfx.pick(); onBack(); };
    const fb = fsButton('icon-btn'); fb.setAttribute('data-fs', ''); b.querySelector('.bar-right').append(fb);
    return b;
  }

  function showLevels(modeId) {
    const mode = MODES.find((m) => m.id === modeId);
    const s = el('<div class="screen" style="--bg:#f6e7c8;--bar:#f6e7c8;--bar-ink:#2b2b2b;--ink:#2b2b2b"></div>');
    s.append(bar(mode.name, showMenu));
    const list = el('<div class="levels"></div>');
    const topicOf = (lv) => lv.topic || (lv.memory ? 'Z pamięci' : lv.precise ? 'Precyzja' : 'Na początek');
    const many = new Set(LEVELS[modeId].map(topicOf)).size > 1; let lastTopic = null;
    LEVELS[modeId].forEach((lv, i) => {
      if (many && topicOf(lv) !== lastTopic) { lastTopic = topicOf(lv); list.append(el(`<h2 class="topic">${lastTopic}</h2>`)); }
      const thumb = lv.mosaic ? `<div style="width:${Math.round(Math.min(130, 112 * lv.mosaic.rows[0].length / lv.mosaic.rows.length))}px">${miniGrid(lv.mosaic)}</div>` : lv.blank ? '<div style="width:150px;height:100px;border:4px dashed #2b2b2b;border-radius:14px"></div>' : pictureSVG(SCHEMES[lv.scheme]);
      const tag = lv.mosaic ? (lv.mosaic.numbers ? 'po numerach' : 'według wzoru') : lv.memory ? 'z pamięci' : lv.precise ? 'precyzja' : modeId === 'paint' ? 'magiczna krawędź' : '';
      const c = el(`<button class="level-card"><div class="thumb">${thumb}</div><div class="level-name">${levelName(lv)}</div><div class="level-tag">${tag}</div>${modeId === 'free' ? '' : starsHTML(progress[lv.id] || 0)}</button>`);
      c.onclick = () => { sfx.pick(); play(modeId, i); };
      list.append(c);
    });
    s.append(list);
    show(s);
  }

  /* ---------- wspólna rama gry ---------- */
  function frame(modeId, lv, badge) {
    const s = el(`<div class="screen"></div>`);
    s.append(bar(levelName(lv), () => showLevels(modeId), `<span class="badge">${badge}</span><span class="progress"></span>`));
    const main = el(`<div class="game-main"><div class="side"></div><div class="stage-wrap"><div class="prompt"></div><div class="stage"></div></div><div class="tray"></div></div>`);
    s.append(main);
    show(s, lv.theme);
    const q = (c) => s.querySelector(c);
    return {
      side: q('.side'), stage: q('.stage'), tray: q('.tray'),
      say: (t) => { q('.prompt').textContent = t; }, setProgress: (t) => { q('.progress').textContent = t; },
      shake: () => { const st = q('.stage'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake'); }
    };
  }
  function palette(tray, keys, numbers, onPick) {
    let sel = 0; const btns = [];
    if (keys.length > 7) tray.classList.add('many');
    keys.forEach((k, i) => {
      const b = el(`<button class="color" aria-label="${cname(k)}" style="background:${hex(k)};color:${inkFor(hex(k))}">${numbers ? i + 1 : ''}</button>`);
      b.onclick = () => { sel = i; btns.forEach((x, j) => x.classList.toggle('sel', j === i)); sfx.pick(); if (onPick) onPick(k); };
      btns.push(b); tray.append(b);
    });
    btns[0].classList.add('sel');
    return { get key() { return keys[sel]; }, get index() { return sel; }, clear: () => btns.forEach((x) => x.classList.remove('sel')), mark: () => btns.forEach((x, j) => x.classList.toggle('sel', j === sel)) };
  }
  const starsFor = (mistakes) => mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;

  function confetti() {
    const cols = ['#e63b2e', '#ffd23f', '#43a047', '#2f6fe0', '#ff8c1a', '#8e44ad'];
    for (let i = 0; i < 60; i++) {
      const c = el(`<i class="confetti" style="left:${Math.random() * 100}vw;background:${cols[i % cols.length]};animation-duration:${1.6 + Math.random() * 1.8}s;animation-delay:${Math.random() * 0.5}s"></i>`);
      document.body.append(c); setTimeout(() => c.remove(), 4200);
    }
  }
  function finish(modeId, idx, stars, text) {
    const lv = LEVELS[modeId][idx];
    if (stars) { progress[lv.id] = Math.max(progress[lv.id] || 0, stars); save('leon-postepy', progress); }
    sfx.win(); confetti(); speak(text || 'Brawo, Leon!');
    const hasNext = idx + 1 < LEVELS[modeId].length;
    const o = el(`<div class="overlay"><div class="win"><h2>${text || 'Brawo, Leon!'}</h2>${stars ? starsHTML(stars) : ''}
      <div class="win-btns">${hasNext ? '<button class="primary" data-a="next">Dalej</button>' : ''}<button data-a="again">Jeszcze raz</button><button data-a="menu">Menu</button></div></div></div>`);
    o.addEventListener('click', (e) => {
      const a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      o.remove();
      if (a === 'next') play(modeId, idx + 1); else if (a === 'again') play(modeId, idx); else showLevels(modeId);
    });
    document.body.append(o);
    const prev = cleanup; cleanup = () => { o.remove(); if (prev) prev(); };
  }

  function play(modeId, idx) {
    const lv = LEVELS[modeId][idx];
    ({ mosaic: playMosaic, tap: playTap, paint: playPaint, free: playFree })[modeId](lv, idx);
  }

  /* ---------- TRYB 1: mozaika ---------- */
  function playMosaic(lv, idx) {
    const m = lv.mosaic, cols = m.rows[0].length, rows = m.rows.length, target = m.rows.join('').split('').map(Number);
    const f = frame('mosaic', lv, m.numbers ? 'Po numerach' : 'Według wzoru');
    f.side.append(el(`<div class="panel"><div class="panel-title">Wzór</div>${miniGrid(m)}</div>`));
    f.side.append(el(`<div class="panel"><div class="note">${m.numbers ? 'Numer na kafelku to numer farby.' : 'Stukaj w kafelki albo przeciągaj po nich palcem.'}</div></div>`));
    const pal = palette(f.tray, m.colors, m.numbers);
    const grid = el(`<div class="grid" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)"></div>`);
    const tiles = target.map((t, i) => { const d = el(`<div class="tile" data-i="${i}">${m.numbers ? t + 1 : ''}</div>`); grid.append(d); return d; });
    f.stage.append(grid); fit(grid, cols / rows);
    let done = 0, mistakes = 0, dragging = false, finished = false;
    const upd = () => f.setProgress(done + ' / ' + target.length);
    f.say('Ułóż mozaikę tak jak na wzorze!'); upd(); speak('Ułóż mozaikę tak jak na wzorze.');
    function paint(i, strict) {
      const t = tiles[i]; if (!t || t.classList.contains('done') || finished) return;
      if (pal.index === target[i]) {
        t.classList.add('done'); t.style.background = hex(m.colors[target[i]]); t.textContent = ''; done++; upd();
        tone(500 + (done % 8) * 40, 0.06, 'sine', 0, 0.08); f.say('Świetnie!');
        if (done === target.length) { finished = true; setTimeout(() => finish('mosaic', idx, starsFor(mistakes)), 350); }
      } else if (strict) { mistakes++; sfx.bad(); f.shake(); f.say('Tu pasuje inny kolor. Zerknij na wzór!'); }
    }
    const at = (e) => { const n = document.elementFromPoint(e.clientX, e.clientY); return n && n.dataset && n.dataset.i !== undefined ? +n.dataset.i : -1; };
    let activeId = null;
    grid.addEventListener('pointerdown', (e) => { e.preventDefault(); if (activeId !== null) return; activeId = e.pointerId; dragging = true; try { grid.releasePointerCapture(e.pointerId); } catch (x) { /* nic */ } const i = at(e); if (i >= 0) paint(i, true); });
    grid.addEventListener('pointermove', (e) => { if (!dragging || e.pointerId !== activeId) return; const i = at(e); if (i >= 0) paint(i, false); });
    const stop = (e) => { if (e && e.pointerId !== activeId) return; activeId = null; dragging = false; };
    window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop);
    cleanup = () => { window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop); };
  }

  /* ---------- TRYB 2: jedno stuknięcie ---------- */
  function playTap(lv, idx) {
    const sc = SCHEMES[lv.scheme], pic = PICTURES[sc.pic], ink = getInk(lv.theme);
    const f = frame('tap', lv, lv.memory ? 'Z pamięci' : 'Według wzoru');
    const prev = el(`<div class="panel"><div class="panel-title">Wzór</div><div class="pv"></div></div>`);
    const pv = prev.querySelector('.pv');
    const left = el(`<div class="panel"><div class="note">Zostało do pomalowania</div><div class="big-num"></div></div>`);
    f.side.append(prev, left);
    const pal = palette(f.tray, sc.colors);
    const auto = new Set(analyze(pic).parts.filter((p) => p.auto).map((p) => p.k)), total = pic.parts.length - auto.size;
    f.stage.innerHTML = pictureSVG(sc, { blank: true, ink: ink, sw: 7, auto: auto });
    const svg = f.stage.firstElementChild;
    const filled = new Set(); let mistakes = 0, peeks = 2, hidden = false, timer = null, finished = false;
    const upd = () => { left.querySelector('.big-num').textContent = total - filled.size; f.setProgress(filled.size + ' / ' + total); };
    function showPreview() {
      hidden = false; clearTimeout(timer);
      pv.innerHTML = pictureSVG(sc, { cls: 'preview' });
      if (lv.memory) {
        const b = el('<button class="wide-btn" style="margin-top:8px;width:100%">Zapamiętałem!</button>'); b.onclick = hidePreview; pv.append(b);
        f.say('Zapamiętaj kolory!'); timer = setTimeout(hidePreview, 12000);
      }
    }
    function hidePreview() {
      hidden = true; clearTimeout(timer);
      pv.innerHTML = '<div class="note">Wzór schowany. Pamiętasz kolory?</div>';
      const b = el(`<button class="wide-btn" style="margin-top:8px;width:100%">${peeks > 0 ? 'Podejrzyj (' + peeks + ')' : 'Bez podglądania!'}</button>`);
      b.onclick = () => { if (peeks > 0) { peeks--; showPreview(); } };
      pv.append(b); f.say('Pomaluj z pamięci!');
    }
    showPreview(); upd();
    if (!lv.memory) { f.say('Pomaluj tak jak na wzorze!'); speak('Pomaluj obrazek tak jak na wzorze.'); } else speak('Zapamiętaj kolory, a potem pomaluj z pamięci.');
    svg.addEventListener('pointerdown', (e) => {
      const p = e.target.closest && e.target.closest('.part'); if (!p || finished) return;
      if (lv.memory && !hidden) hidePreview();
      const k = p.dataset.k; if (filled.has(k)) return;
      if (sc.map[k] === pal.key) {
        filled.add(k); p.setAttribute('fill', hex(pal.key)); sfx.ok(); upd(); f.say('Świetnie!');
        if (filled.size === total) { finished = true; setTimeout(() => finish('tap', idx, Math.max(1, starsFor(mistakes) - (lv.memory ? 2 - peeks : 0))), 400); }
      } else { mistakes++; sfx.bad(); f.shake(); f.say(lv.memory ? 'Nie ten kolor. Pomyśl jeszcze!' : 'Ups, porównaj ze wzorem!'); }
    });
    cleanup = () => clearTimeout(timer);
  }
  const getInk = (theme) => ({ warsztat: '#2b2b2b', dzungla: '#17321f', czysty: '#1f2733', wyscig: '#11141c' })[theme] || '#2b2b2b';

  /* narzędzia: grubość pędzla */
  const SIZES = [14, 28, 48];
  function sizeTools(onChange) {
    const box = el('<div class="tools"></div>'); let cur = 1; const btns = [];
    SIZES.forEach((w, i) => {
      const b = el(`<button class="tool${i === 1 ? ' on' : ''}" aria-label="Pędzel ${['cienki', 'średni', 'gruby'][i]}"><span class="dot" style="width:${10 + i * 11}px;height:${10 + i * 11}px"></span></button>`);
      b.onclick = () => { cur = i; btns.forEach((x, j) => x.classList.toggle('on', j === i)); sfx.pick(); onChange(SIZES[i]); };
      btns.push(b); box.append(b);
    });
    return { node: box, clear: () => btns.forEach((x) => x.classList.remove('on')), mark: () => btns.forEach((x, j) => x.classList.toggle('on', j === cur)) };
  }

  /* ---------- TRYB 3: malowanie palcem w liniach ---------- */
  function playPaint(lv, idx) {
    const sc = SCHEMES[lv.scheme], pic = PICTURES[sc.pic], [vw, vh] = pic.vb, ink = getInk(lv.theme), S = 2, NEED = 0.9;
    const f = frame('paint', lv, lv.precise ? 'Precyzja' : 'Magiczna krawędź');
    f.side.append(el(`<div class="panel"><div class="panel-title">Wzór</div>${pictureSVG(sc, { cls: 'preview' })}</div>`));
    let brush = SIZES[1];
    const tools = el('<div class="panel"><div class="panel-title">Pędzel</div></div>'); tools.append(sizeTools((w) => { brush = w; }).node); f.side.append(tools);
    const slipBox = el('<div class="panel"><div class="note">Wyjechania za linię</div><div class="big-num">0</div></div>'); if (lv.precise) f.side.append(slipBox);
    const pal = palette(f.tray, sc.colors);
    const cv = el(`<canvas class="paintcv" width="${vw * S}" height="${vh * S}" aria-label="Obrazek do malowania"></canvas>`);
    f.stage.append(cv); fit(cv, vw / vh);
    const ctx = cv.getContext('2d'), hit = document.createElement('canvas').getContext('2d');
    const an = analyze(pic), parts = an.parts, LW = an.LW, LH = an.LH, lctx = an.g;
    parts.forEach((p, i) => {
      p.key = sc.map[p.k]; p.color = hex(p.key); p.done = p.auto; p.ratio = 0;
      p.above = parts.filter((q, j) => j > i && q.box[0] < p.box[2] && q.box[2] > p.box[0] && q.box[1] < p.box[3] && q.box[3] > p.box[1]);
    });
    const todo = parts.filter((p) => !p.auto);
    window.__leonParts = { parts, LW: an.LW, colors: sc.colors }; // podgląd dla testów automatycznych
    // jedna wspólna warstwa farby i mała warstwa robocza (oszczędza pamięć iPada)
    const mk = () => { const c = document.createElement('canvas'); c.width = vw * S; c.height = vh * S; const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; return [c, g]; };
    const [layer, lg] = mk(), [tmp, tg] = mk(), lines = outlineCanvas(pic, ink, S);
    function strokeSeg(p, x0, y0, x1, y1) {
      const pad = brush / 2 + 3, bx = Math.max(0, Math.floor(Math.min(x0, x1) - pad)), by = Math.max(0, Math.floor(Math.min(y0, y1) - pad));
      const bw = Math.min(vw, Math.ceil(Math.max(x0, x1) + pad)) - bx, bh = Math.min(vh, Math.ceil(Math.max(y0, y1) + pad)) - by; if (bw <= 0 || bh <= 0) return;
      tg.clearRect(0, 0, vw, vh);
      tg.save(); tg.clip(p.path, p.rule); tg.strokeStyle = p.color; tg.lineWidth = brush; tg.beginPath(); tg.moveTo(x0, y0); tg.lineTo(x1, y1); tg.stroke(); tg.restore();
      tg.globalCompositeOperation = 'destination-out'; p.above.forEach((a) => tg.fill(a.path, a.rule)); tg.globalCompositeOperation = 'source-over';
      lg.drawImage(tmp, bx * S, by * S, bw * S, bh * S, bx, by, bw, bh);
    }
    function coverage(p) {
      lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, LW, LH); lctx.drawImage(layer, 0, 0, LW, LH);
      const d = lctx.getImageData(0, 0, LW, LH).data; let c = 0;
      for (let n = 0; n < LW * LH; n++) if (p.mask[n] && d[n * 4 + 3] > 60) c++;
      return p.area ? c / p.area : 1;
    }
    function draw() {
      ctx.setTransform(S, 0, 0, S, 0, 0); ctx.clearRect(0, 0, vw, vh);
      parts.forEach((p) => { ctx.fillStyle = p.done ? p.color : '#ffffff'; ctx.fill(p.path, p.rule); });
      ctx.drawImage(layer, 0, 0, vw, vh); ctx.drawImage(lines, 0, 0, vw, vh);
    }
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * vw, (e.clientY - r.top) / r.height * vh]; };
    // część pod palcem wg widocznego obszaru (maski), a gdy maska nie trafi, wg kształtu
    const kk = LW / vw;
    const partAt = (x, y) => {
      const n = Math.floor(y * kk) * LW + Math.floor(x * kk);
      if (x >= 0 && y >= 0 && x < vw && y < vh) for (let i = parts.length - 1; i >= 0; i--) if (parts[i].mask[n]) return parts[i];
      for (let i = parts.length - 1; i >= 0; i--) if (hit.isPointInPath(parts[i].path, x, y, parts[i].rule)) return parts[i];
      return null;
    };
    let cur = null, last = null, mistakes = 0, slips = 0, lastCheck = 0, finished = false;
    const upd = () => { const tot = todo.reduce((a, p) => a + (p.done ? 1 : Math.min(p.ratio / p.need, 1)), 0); f.setProgress(Math.round(tot / todo.length * 100) + '%'); };
    function check(p, force) {
      const now = Date.now(); if (!force && now - lastCheck < 140) return; lastCheck = now;
      p.ratio = coverage(p);
      if (p.ratio >= p.need) {
        p.done = true; cur = null; sfx.ok(); f.say('Super, zamalowane!');
        if (todo.every((x) => x.done) && !finished) { finished = true; setTimeout(() => finish('paint', idx, starsFor(mistakes + Math.floor(slips / 2))), 450); }
      }
      upd();
    }
    f.say(lv.precise ? 'Maluj powoli i trzymaj się w liniach!' : 'Zamaluj palcem każdą część obrazka!'); upd(); draw();
    speak(lv.precise ? 'Maluj powoli i nie wyjeżdżaj za linie.' : 'Zamaluj palcem każdą część, tak jak na wzorze.');
    let rafId = 0, activeId = null;
    const drawSoon = () => { if (!rafId) rafId = requestAnimationFrame(() => { rafId = 0; draw(); }); };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (finished || activeId !== null) return; // drugi palec lub dłoń są ignorowane
      const [x, y] = pt(e), p = partAt(x, y); if (!p || p.done) return;
      if (p.key !== pal.key) { mistakes++; sfx.bad(); f.shake(); f.say('Inny kolor! Zerknij na wzór.'); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* nic */ }
      activeId = e.pointerId; cur = p; last = [x, y]; strokeSeg(p, x, y, x + 0.1, y); drawSoon();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!cur || e.pointerId !== activeId) return; const p = cur;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const [x, y] = pt(ev);
        if (lv.precise && partAt(x, y) !== p) {
          cur = null; slips++; slipBox.querySelector('.big-num').textContent = slips; sfx.bad(); f.shake(); f.say('Ups, wyjechałeś za linię! Zacznij od środka.');
          check(p, true); drawSoon(); return;
        }
        strokeSeg(p, last[0], last[1], x, y); last = [x, y];
      }
      check(p, false); drawSoon();
    });
    const end = (e) => { if (e.pointerId !== activeId) return; activeId = null; if (cur) { const p = cur; cur = null; check(p, true); drawSoon(); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
  }

  /* ---------- TRYB 4: swobodne malowanie ---------- */
  function playFree(lv, idx) {
    const sc = lv.blank ? null : SCHEMES[lv.scheme], pic = sc ? PICTURES[sc.pic] : { vb: [600, 400], parts: [], decor: [] }, [vw, vh] = pic.vb, ink = getInk(lv.theme), S = 2;
    const f = frame('free', lv, 'Bez zasad');
    let brush = SIZES[1], tool = 'brush';
    const tp = el('<div class="panel"><div class="panel-title">Pędzel</div></div>');
    const sizes = sizeTools((w) => { brush = w; if (tool !== 'eraser') setTool('brush'); }); tp.append(sizes.node);
    const row = el(`<div class="tools"><button class="tool" data-t="eraser" aria-label="Gumka">${IC.eraser}</button><button class="tool" data-t="undo" aria-label="Cofnij">${IC.undo}</button><button class="tool" data-t="clear" aria-label="Wyczyść">${IC.trash}</button></div>`);
    tp.append(row);
    const sp = el(`<div class="panel"><div class="panel-title">Pieczątki</div><div class="tools"><button class="tool" data-t="star" aria-label="Gwiazdka">${IC.star}</button><button class="tool" data-t="paw" aria-label="Łapa dinozaura">${IC.paw}</button><button class="tool" data-t="heart" aria-label="Serce">${IC.heart}</button></div></div>`);
    const doneBtn = el('<button class="wide-btn">Gotowe!</button>');
    f.side.append(tp, sp, doneBtn);
    const pal = palette(f.tray, FREE_COLORS, false, () => { if (tool === 'eraser') setTool('brush'); });
    const paper = el(`<div class="paper"><canvas class="paint" width="${vw * S}" height="${vh * S}" aria-label="Płótno"></canvas><canvas class="lines" width="${vw * S}" height="${vh * S}"></canvas></div>`);
    f.stage.append(paper); fit(paper, vw / vh);
    const cv = paper.querySelector('.paint'), g = cv.getContext('2d', { willReadFrequently: true }), lg = paper.querySelector('.lines').getContext('2d');
    lg.drawImage(outlineCanvas(pic, ink, S), 0, 0);
    g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    const hist = [];
    const snap = () => { hist.push(g.getImageData(0, 0, cv.width, cv.height)); if (hist.length > 10) hist.shift(); };
    function setTool(t) {
      tool = t;
      f.side.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
      f.say(t === 'eraser' ? 'Gumka: zmazuj palcem.' : t === 'brush' ? 'Maluj, jak chcesz!' : 'Stuknij, żeby przybić pieczątkę!');
    }
    f.side.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; sfx.pick();
      if (t === 'undo') { if (hist.length) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(hist.pop(), 0, 0); g.restore(); } }
      else if (t === 'clear') { snap(); g.clearRect(0, 0, vw, vh); }
      else setTool(tool === t ? 'brush' : t);
    });
    function stamp(kind, x, y, col) {
      g.globalCompositeOperation = 'source-over'; g.fillStyle = col; const r = 16 + brush * 0.6; g.beginPath();
      if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
      else if (kind === 'heart') { g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fill(); }
      else { g.ellipse(x, y + r * 0.3, r * 0.65, r * 0.55, 0, 0, 7); g.fill(); [[-0.7, -0.4], [0, -0.8], [0.7, -0.4]].forEach((o) => { g.beginPath(); g.arc(x + o[0] * r, y + o[1] * r, r * 0.28, 0, 7); g.fill(); }); }
    }
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * vw, (e.clientY - r.top) / r.height * vh]; };
    let last = null, activeId = null;
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (activeId !== null) return; // drugi palec lub dłoń są ignorowane
      const [x, y] = pt(e); snap();
      if (tool === 'star' || tool === 'paw' || tool === 'heart') { stamp(tool, x, y, hex(pal.key)); sfx.ok(); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* nic */ }
      g.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
      g.strokeStyle = hex(pal.key); g.lineWidth = tool === 'eraser' ? brush * 1.6 : brush;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.1, y); g.stroke(); last = [x, y]; activeId = e.pointerId;
    });
    cv.addEventListener('pointermove', (e) => {
      if (!last || e.pointerId !== activeId) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      g.beginPath(); g.moveTo(last[0], last[1]);
      for (const ev of (evs.length ? evs : [e])) { const [x, y] = pt(ev); g.lineTo(x, y); last = [x, y]; }
      g.stroke();
    });
    const end = (e) => { if (e.pointerId !== activeId) return; activeId = null; last = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
    doneBtn.onclick = () => finish('free', idx, 0, 'Piękny obrazek, Leon!');
    f.setProgress('Zabawa'); setTool('brush'); speak('Maluj, jak chcesz!');
  }

  /* ---------- ochrona przed gestami przeglądarki na tablecie ---------- */
  // Blokujemy przewijanie, "odbijanie" strony, przeciąganie w dół (odświeżanie / wyjście z pełnego ekranu),
  // powiększanie dwoma palcami i podwójnym stuknięciem. Wyjątek: przewijana lista poziomów.
  const scrollableAt = (t) => t && t.closest && t.closest('.levels');
  document.addEventListener('touchmove', (e) => {
    const box = scrollableAt(e.target);
    if (!box || e.touches.length > 1 || box.scrollHeight <= box.clientHeight) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) { e.preventDefault(); return; }
    // stuknięcia w obszar gry nie mogą zaczynać zaznaczania, lupy ani gestów strony
    if (e.target.closest && e.target.closest('.stage, .grid, .paper, .tray')) e.preventDefault();
  }, { passive: false });
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => { const now = Date.now(); if (now - lastTouchEnd < 350 && !(e.target.closest && e.target.closest('button'))) e.preventDefault(); lastTouchEnd = now; }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
  // Na ekranie gry przyciski w zasobniku nadal muszą działać mimo preventDefault na touchstart:
  document.addEventListener('touchend', (e) => {
    const b = e.target.closest && e.target.closest('.tray button');
    if (b && e.changedTouches.length === 1) { e.preventDefault(); b.click(); }
  }, { passive: false });
  showMenu();
})();
