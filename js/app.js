/* Kolory Leona: logika gry. Bez zewnętrznych bibliotek. */
(() => {
  'use strict';
  // Wersja widoczna w stopce menu. Zmieniaj razem z VERSION w sw.js (ten sam numer; pilnuje tego tools/test/offline.js).
  const GAME_VERSION = 41, GAME_DATE = '28.12.2026';
  const GLOS_VERSION = 3; // zmień, gdy zmienią się pliki w glos/ (tools/glos)
  const voiceKey = (t) => t.toLowerCase().replace(/[„”"()]/g, '').replace(/\s+/g, ' ').trim();
  const app = document.getElementById('app');
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const hex = (c) => c[0] === '#' ? c : C[c][0];
  const inkFor = (h) => { const r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1f2733' : '#ffffff'; };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* Polska nazwa koloru, także dla kolorów zapisanych jako #hex (obrazki Twemoji).
     Progi dobrane do kolorów Twemoji: żółty #ffcc4d ma odcień 43°, pomarańczowy #f4900c 34°,
     szaroniebieskie #99aab5 to szary, a #d99e82 (pyszczek lwa) to jasnobrązowy. */
  function hsl(c) {
    const r = parseInt(c.substr(1, 2), 16) / 255, g = parseInt(c.substr(3, 2), 16) / 255, b = parseInt(c.substr(5, 2), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    const h = d === 0 ? 0 : ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
    return [h, s, l, d];
  }
  function hexName(c) {
    const [h, s, l, d] = hsl(c);
    if (s < 0.25 || d < 0.08) return l < 0.22 ? 'czarny' : l > 0.9 ? 'biały' : l > 0.65 ? 'jasnoszary' : l < 0.4 ? 'ciemnoszary' : 'szary';
    const red = h < 15 || h >= 340;
    if (h < 40 && (l < 0.33 || (s < 0.6 && l < 0.72))) return (l < 0.25 ? 'ciemno' : l >= 0.6 ? 'jasno' : '') + 'brązowy';
    if (h >= 15 && h < 48 && l >= 0.82) return 'beżowy';
    if (red && l < 0.33) return 'ciemnoczerwony';
    if (red && (l >= 0.7 || (h >= 340 && l >= 0.58))) return 'różowy';
    if (red) return 'czerwony';
    let base;
    if (h < 39) base = 'pomarańczowy';
    else if (h < 70) base = 'żółty';
    else if (h < 165) base = 'zielony';
    else if (h < 195) base = 'turkusowy';
    else if (h < 255) base = 'niebieski';
    else if (h < 290 || l < 0.45) base = 'fioletowy';
    else base = 'różowy';
    const darkAt = base === 'fioletowy' || base === 'niebieski' ? 0.34 : 0.32;
    return (l >= 0.72 ? 'jasno' : l <= darkAt ? 'ciemno' : '') + base;
  }
  /* Prawie takie same farby w obrazkach Twemoji (np. dwa brązy w sankach) stają się jedną farbą:
     dziecko nie rozróżni ich na wzorze. Różnica liczona w przestrzeni Lab; plik z obrazkami jest generowany, dlatego łączymy je tutaj. */
  const SAME_PAINT = 10;
  function lab(c) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16) / 255).map((u) => u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4));
    const [x, y, z] = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883].map((t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  Object.keys(SCHEMES).filter((id) => id.startsWith('tw-')).forEach((id) => {
    const sc = SCHEMES[id], keep = [], to = {};
    sc.colors.forEach((c) => {
      const same = keep.find((k) => Math.hypot(...lab(k).map((v, i) => v - lab(c)[i])) < SAME_PAINT);
      if (same) to[c] = same; else keep.push(c);
    });
    if (keep.length === sc.colors.length || keep.length < 2) return;
    sc.colors = keep; Object.keys(sc.map).forEach((k) => { sc.map[k] = to[sc.map[k]] || sc.map[k]; });
  });
  /* Nazwy w bieżącej palecie: gdy dwie farby z jednej rodziny (np. dwa zielone) mają tę samą nazwę,
     rodzina dostaje nazwy według jasności (jasno-, zwykły, ciemno-), żeby podpowiedź wskazywała jedną farbę.
     Przy więcej niż trzech odcieniach zostają zwykłe nazwy (pomaga migająca farba). */
  let paletteNames = {};
  function namePalette(keys) {
    paletteNames = {};
    const fam = {};
    keys.filter((k) => k[0] === '#').forEach((k) => {
      const n = hexName(k), base = n.replace(/^(jasno|ciemno)/, '');
      if (/^(czerwony|pomarańczowy|żółty|zielony|turkusowy|niebieski|fioletowy|różowy|brązowy|szary)$/.test(base)) (fam[base] = fam[base] || []).push(k);
    });
    Object.entries(fam).forEach(([base, ks]) => {
      const names = ks.map(hexName);
      if (ks.length > 3 || new Set(names).size === names.length) return;
      ks.sort((x, y) => hsl(y)[2] - hsl(x)[2]);
      const pre = ks.length === 3 ? ['jasno', '', 'ciemno'] : names[0].startsWith('ciemno') ? ['', 'ciemno'] : ['jasno', ''];
      ks.forEach((k, i) => { paletteNames[k] = pre[i] + base; });
    });
  }
  function colorName(c) {
    if (c[0] !== '#') return C[c][1];
    return paletteNames[c] || hexName(c);
  }

  /* ---------- zapis postępów ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* tryb prywatny */ } };
  const progress = load('leon-postepy', {});
  const settings = Object.assign({ voice: true, symbols: false, sessionMin: 20, maxNum: 10, modesOff: [], memSec: 15, gripShown: false, look: 'zeszyt', plVoice: 'auto', enVoice: 'kurs', enVoiceName: '', dad: true, diff: { paint: 3, write: 3, think: 3 } }, load('leon-ustawienia', {})); // diff: gra sprzed strony startowej ma wszystko
  const saveSettings = () => save('leon-ustawienia', settings);

  /* ---------- wygląd gry (wybierany w menu): zeszyt w kratkę, kosmos, plastelina albo klasyczny ---------- */
  const LOOKS = {
    zeszyt: { name: 'Zeszyt w kratkę', ink: '#1A2B4C', meta: '#F4F8FD',
      icons: ['#2350C8', '#1F8A5B', '#C2410C', '#7A4CC2', '#D22F3C', '#0F766E', '#3E4FB8', '#0E7490', '#B42367', '#15803D'],
      swatch: 'linear-gradient(90deg, transparent 17px, #E5484D 17px, #E5484D 20px, transparent 20px), linear-gradient(#C3D6EE 2px, transparent 2px) 0 0 / 11px 11px, linear-gradient(90deg, #C3D6EE 2px, transparent 2px) 0 0 / 11px 11px, #F4F8FD' },
    kosmos: { name: 'Kosmos', ink: '#1A1B4B', meta: '#1E2160',
      icons: ['#FF7A59', '#FFD84D', '#7EE0C3', '#8FB8FF', '#F49BD8', '#FFB25B', '#B9A6FF', '#FF8F8F', '#6FD9F2', '#A3E36B'],
      swatch: 'radial-gradient(circle at 58% 46%, #FF7A59 0 12px, transparent 13px), radial-gradient(#FFFFFF 1.3px, transparent 1.8px) 0 0 / 13px 13px, #1E2160' },
    plastelina: { name: 'Plastelina', ink: '#34204F', meta: '#FFE27A',
      icons: ['#FF8FB1', '#7FD6C2', '#9EC5FF', '#FFB36B', '#C7A6FF', '#FFD84D', '#8EDB7A', '#FF9E9E', '#7FE0F0', '#B5E48C'],
      swatch: 'radial-gradient(circle at 34% 38%, #FF5D8F 0 10px, transparent 11px), radial-gradient(circle at 66% 64%, #6C3FD1 0 10px, transparent 11px), #FFE27A' },
    klasyczny: { name: 'Klasyczny', ink: null, meta: '#f6e7c8',
      swatch: 'radial-gradient(circle at 50% 50%, #e63b2e 0 9px, transparent 10px), #f6e7c8' }
  };
  const look = () => (LOOKS[settings.look] ? settings.look : 'zeszyt');
  const skinned = () => look() !== 'klasyczny';

  /* ---------- sesja: naturalny koniec zabawy i podsumowanie dnia ---------- */
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }; // dzień według czasu na urządzeniu, nie UTC
  let sess = load('leon-sesja', null);
  function touchSession() {
    const now = Date.now();
    if (!sess || now - sess.last > 30 * 60e3) sess = { start: now, last: now, levels: 0, stars: 0, nudged: 0 };
    sess.last = now; save('leon-sesja', sess);
  }
  const dayStats = () => { const d = load('leon-dzis', null); return d && d.date === today() ? d : { date: today(), levels: 0, stars: 0, pictures: 0 }; };
  function noteDay(levels, stars, pictures) { const d = dayStats(); d.levels += levels; d.stars += stars; d.pictures += pictures; save('leon-dzis', d); }
  const sleepyNow = () => settings.sessionMin > 0 && sess && Date.now() - sess.start > settings.sessionMin * 60e3 && Date.now() - (sess.nudged || 0) > 10 * 60e3;

  /* ---------- niedokończone obrazki: { id poziomu: { d: gotowe części albo kafelki, m: pomyłki, s: wyjechania, t: czas } } ---------- */
  const DRAFTS = 'leon-wtoku';
  const draft = {
    get: (id) => load(DRAFTS, {})[id] || null,
    set: (id, d, m, s) => {
      const all = load(DRAFTS, {}); all[id] = { d, m, s: s || 0, t: Date.now() };
      Object.keys(all).sort((x, y) => all[y].t - all[x].t).slice(12).forEach((k) => delete all[k]); // pamiętamy 12 ostatnich
      save(DRAFTS, all);
    },
    del: (id) => { const all = load(DRAFTS, {}); if (all[id]) { delete all[id]; save(DRAFTS, all); } }
  };

  /* ---------- w co Leon gra (tylko dla panelu rodzica, zostaje na urządzeniu) ----------
     days: dzień → tryb → { s: sekundy, d: ukończone, u: przerwane }; help: poziom → { m: tryb, n: ukończenia, h: z podpowiedzią, t } */
  const STATS = 'leon-statystyki', DAY = 864e5;
  const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const stats = () => Object.assign({ days: {}, help: {} }, load(STATS, {}));
  let game = null; // otwarty poziom: { m, id, s, last, moves, shown, done }
  const tick = () => { if (!game) return; const now = Date.now(); game.s += Math.min(30, (now - game.last) / 1000); game.last = now; }; // przerwa liczy się najwyżej jako 30 s
  document.addEventListener('pointerdown', () => { if (game) { tick(); game.moves++; } }, true);
  function noteWin(modeId, lv, o) {
    if (!game || game.id !== lv.id || game.done) return;
    game.done = true;
    const st = stats(), h = st.help[lv.id] || { m: modeId, n: 0, h: 0 };
    h.n++; h.t = Date.now(); if ((o.mistakes || 0) >= 3 || (!o.bonus && (o.kind === 'english' || o.kind === 'memory'))) h.h++;
    if (!o.free) st.help[lv.id] = h;
    save(STATS, st);
  }
  function endGame() {
    if (!game) return;
    tick(); const g = game, st = stats(), now = Date.now(), day = st.days[dayKey(now)] = st.days[dayKey(now)] || {}, x = day[g.m] = day[g.m] || { s: 0, d: 0, u: 0 };
    game = null;
    x.s += Math.round(g.s); if (g.done) x.d++; else if (g.moves > 1) x.u++;
    Object.keys(st.days).forEach((k) => { if (k < dayKey(now - 14 * DAY)) delete st.days[k]; });
    Object.keys(st.help).forEach((k) => { if (now - st.help[k].t > 30 * DAY) delete st.help[k]; });
    save(STATS, st);
  }

  /* ---------- dźwięk i lektor ---------- */
  let actx = null;
  // iPad po rozmowie, Siri albo blokadzie ekranu zostawia dźwięk w stanie „interrupted”, nie tylko „suspended”
  const wake = () => { if (actx && actx.state !== 'running' && actx.state !== 'closed') { const p = actx.resume(); if (p && p.catch) p.catch(() => {}); } };
  function tone(freq, dur, type, delay, vol) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      wake();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + (delay || 0);
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* brak dźwięku */ }
  }
  const sfx = {
    ok: () => { tone(660, 0.1); tone(880, 0.14, 'sine', 0.08); },
    bad: () => tone(170, 0.2, 'triangle', 0, 0.2),
    soft: () => tone(240, 0.12, 'sine', 0, 0.06),
    pick: () => tone(520, 0.05, 'sine', 0, 0.08),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', i * 0.13))
  };
  // Dźwięk działa dopiero po pierwszym dotknięciu (Safari, Chrome na Androidzie, Firefox).
  const unlock = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); wake(); } catch (e) { /* brak */ } };
  ['pointerdown', 'pointerup'].forEach((ev) => document.addEventListener(ev, unlock, { capture: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  // iPad: dźwięk gry (i nagrany lektor) gra także przy włączonym wyciszeniu, tak jak dotychczasowy głos systemu
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* starsze Safari */ }
  const voiceOn = () => settings.voice && 'speechSynthesis' in window;
  // Głosy ładują się z opóźnieniem (Chrome, Android, Windows). Polski głos: "pl-PL" albo "pl_PL"; lokalny działa bez internetu.
  // Angielski (tryb „Angielski z Maxem”): głos amerykański en-US, a gdy go brak, inny angielski.
  let voices = [], voicesEn = [];
  const loadVoices = () => {
    try {
      const all = speechSynthesis.getVoices() || [], lg = (x) => (x.lang || '').replace('_', '-').toLowerCase();
      voices = all.filter((x) => lg(x).startsWith('pl'));
      voicesEn = all.filter((x) => lg(x) === 'en-us').concat(all.filter((x) => lg(x).startsWith('en') && lg(x) !== 'en-us'));
    } catch (e) { voices = []; voicesEn = []; }
  };
  if ('speechSynthesis' in window) { loadVoices(); if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', loadVoices); else speechSynthesis.onvoiceschanged = loadVoices; }
  function enVoice() {
    if (!voicesEn.length) loadVoices();
    const us = voicesEn.filter((x) => (x.lang || '').replace('_', '-').toLowerCase() === 'en-us');
    return voicesEn.find((x) => x.name === settings.enVoiceName) || us.find((x) => /samantha/i.test(x.name)) || us.find((x) => x.localService) || us[0] || voicesEn[0] || null;
  }
  function utter(text, rate, en) {
    const u = new SpeechSynthesisUtterance(text); u.lang = en ? 'en-US' : 'pl-PL'; u.rate = rate || (en ? 0.85 : 0.95);
    if (en) { u.text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L'); const v = enVoice(); if (v) u.voice = v; return u; }
    if (!voices.length) loadVoices();
    const v = voices.find((x) => x.localService) || voices[0];
    if (v) u.voice = v;
    return u;
  }

  /* ---------- rysik, myszka i dotyk ---------- */
  // Rysik (Apple Pencil, rysiki do Androida i Windows) ma pierwszeństwo: dopóki jest w użyciu,
  // dotyk dłoni opartej o ekran nie maluje. Myszka maluje tylko lewym przyciskiem.
  let penAt = 0, penDown = { at: 0, x: 0, y: 0 };
  ['pointerdown', 'pointermove', 'pointerup'].forEach((ev) => document.addEventListener(ev, (e) => {
    if (e.pointerType !== 'pen') return;
    penAt = Date.now(); if (ev === 'pointerdown') penDown = { at: penAt, x: e.clientX, y: e.clientY };
  }, true));
  // Rysik (S Pen, Apple Pencil) wysyła też zdarzenia dotyku. Safari oznacza je jako „stylus”, Chrome i Samsung Internet nie,
  // więc poznajemy je po tym, że w tym samym miejscu przed chwilą zaczął się wskaźnik „pen”.
  const penTouch = (t) => t.touchType === 'stylus' || (Date.now() - penDown.at < 250 && Math.hypot(t.clientX - penDown.x, t.clientY - penDown.y) < 24);
  function inputOk(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return false;
    if (e.pointerType === 'touch' && Date.now() - penAt < 1500) return false;
    return true;
  }
  // gumka na drugim końcu rysika (np. Surface Pen, rysiki Wacom)
  const eraserTip = (e) => e.pointerType === 'pen' && (e.button === 5 || (e.buttons & 32) === 32);
  // kółko pokazujące wielkość pędzla, gdy rysik lub myszka są nad obrazkiem (bez dotykania)
  function hoverRing(host, cv, vw, sizeFn) {
    const ring = el('<div class="hover-ring"></div>'); host.append(ring);
    // najwyżej raz na klatkę: rysik wysyła zdarzenia częściej, niż odświeża się ekran
    let ev = null, raf = 0;
    const hide = () => { ev = null; ring.style.display = 'none'; };
    const place = () => {
      raf = 0; const e = ev; if (!e) return;
      const hr = host.getBoundingClientRect(), cr = cv.getBoundingClientRect(), d = Math.max(6, sizeFn(e) * cr.width / vw);
      Object.assign(ring.style, { display: 'block', width: d + 'px', height: d + 'px', left: (e.clientX - hr.left - d / 2) + 'px', top: (e.clientY - hr.top - d / 2) + 'px' });
    };
    cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') { hide(); return; } ev = e; if (!raf) raf = requestAnimationFrame(place); });
    ['pointerleave', 'pointercancel'].forEach((n) => cv.addEventListener(n, hide));
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') hide(); });
    hide(); return ring;
  }
  /* ---------- jeden głos naraz ---------- */
  // Nowa wypowiedź przerywa poprzednią kolejkę. Zmiana ekranu ucisza wszystko i nic z poprzedniego ekranu już się nie odezwie.
  // Kolejka przerwana przez inną wypowiedź mimo to kończy swój krok (done), żeby gra nigdy nie czekała bez końca.
  let queue = null; // { stop, done }
  let screenId = 0;
  /* setTimeout, który nic nie robi, gdy w międzyczasie zmienił się ekran */
  function after(fn, ms) { const id = screenId; return setTimeout(() => { if (id === screenId) fn(); }, ms); }
  /* nagrany głos taty (js/glos-taty.js podstawia tu swoje funkcje): sound(głoska) = id nagrania albo '' */
  const DAD = { sound: () => '', praise: () => null, ms: () => 0, play: (id, end) => end(), stop: () => {}, clear: () => Promise.resolve() };
  function silence(leaving) {
    const q = queue; queue = null;
    if (q) { q.stop(); if (!leaving && q.done) after(q.done, 900); }
    synthCancel();
  }
  /* ---------- nagrany polski lektor (glos/) ----------
     Safari na iPadzie i iPhonie daje stronom tylko prosty, blaszany polski głos (lepszych, pobranych w ustawieniach, nie udostępnia).
     Dlatego zdania lektora są nagrane wcześniej w jednym pliku: spis mówi, gdzie w nim leży każde zdanie. Brakujące zdanie czyta głos urządzenia. */
  const recorded = (() => {
    const CACHE = 'leon-glos'; // osobna pamięć: nowa wersja gry nie pobiera głosu od nowa (sw.js jej nie kasuje)
    let index = null, pack = null, loading = null, which = '', src = null, run = 0; const ready = new Map();
    /* 'ola' albo 'tomek' (katalogi w glos/), '' = głos urządzenia */
    const wanted = () => (settings.plVoice === 'auto' ? (platformName() === 'ios' ? 'ola' : '') : settings.plVoice === 'system' ? '' : settings.plVoice);
    const get = async (url) => {
      let c = null; try { c = window.caches ? await caches.open(CACHE) : null; } catch (e) { /* tryb prywatny */ }
      const hit = c && await c.match(url); if (hit) return hit;
      const r = await fetch(url); if (!r.ok) throw new Error(url);
      if (c) try { await c.put(url, r.clone()); } catch (e) { /* brak miejsca: głos działa do zamknięcia gry */ }
      return r;
    };
    const load = () => {
      const name = wanted();
      if (!name || !window.fetch || location.protocol === 'file:' || (loading && which === name)) return loading;
      which = name; index = pack = null; ready.clear();
      loading = (async () => {
        const v = GLOS_VERSION, i = await (await get(`glos/${name}/spis.json?v=${v}`)).json(), b = await (await get(`glos/${name}/lektor.bin?v=${v}`)).arrayBuffer();
        if (which !== name) return; // w międzyczasie wybrano inny głos
        index = i; pack = b;
        try { const c = await caches.open(CACHE); (await c.keys()).forEach((k) => { if (!k.url.endsWith('?v=' + v)) c.delete(k); }); } catch (e) { /* nic */ }
      })().catch(() => { if (which === name) loading = null; });
      return loading;
    };
    /* zdania, a w porównaniach także ich połówki („Ten ma pięć,” + „a ten osiem.”), żeby nie nagrywać każdej pary liczb osobno;
       z tego samego podziału korzysta tools/glos/zbierz.js */
    const sentences = (text) => (text.match(/[^.!?…]+[.!?…]*[”"]?/g) || []).flatMap((s) => s.replace(/, (a (?:ten|nie|potrzebny jest) )/g, ',\n$1').split('\n')).map((s) => s.trim()).filter(Boolean);
    const noName = (s) => s.replace(/, \p{Lu}[\p{L}-]+(?=[!?.,])/gu, '');
    /* lista nagrań dla tekstu albo null, gdy czegoś brakuje */
    const find = (text) => {
      if (!wanted() || !index || !actx) return null;
      const whole = voiceKey(text); if (index[whole]) return [whole];
      const parts = sentences(text).map((s) => {
        const k = voiceKey(s), short = voiceKey(noName(s)); // innego imienia niż Leon nie ma w nagraniach: „Brawo, Zosia!” → „Brawo!”
        return !/[\p{L}\d]/u.test(k) ? '' : index[k] ? k : index[short] ? short : null;
      }).filter((k) => k !== ''); // znaki bez liter
      return parts.length && !parts.includes(null) ? parts : null;
    };
    const decode = (k) => {
      if (!ready.has(k)) {
        const [at, len] = index[k];
        ready.set(k, new Promise((res, rej) => { const p = actx.decodeAudioData(pack.slice(at, at + len), res, rej); if (p && p.catch) p.catch(rej); }));
        if (ready.size > 60) ready.delete(ready.keys().next().value);
      }
      return ready.get(k);
    };
    const stop = () => { run++; if (src) { try { src.onended = null; src.stop(); } catch (e) { /* już ucichł */ } src = null; } };
    /* mówi po kolei; onEach(i) na początku każdego nagrania */
    const play = (keys, o) => {
      stop(); const me = run; wake();
      keys.slice(0, 3).forEach((k) => decode(k).catch(() => {}));
      const next = (i) => {
        if (me !== run) return;
        if (i >= keys.length) { src = null; if (o.end) o.end(); return; }
        decode(keys[i]).then((buf) => {
          if (me !== run) return;
          if (keys[i + 1]) decode(keys[i + 1]).catch(() => {});
          src = actx.createBufferSource(); src.buffer = buf; src.connect(actx.destination);
          src.onended = () => { if (me === run) setTimeout(() => next(i + 1), o.gap === undefined ? 140 : o.gap); };
          src.start(); if (o.onEach) o.onEach(i);
        }).catch(() => { if (me === run) { if (o.onEach) o.onEach(i); setTimeout(() => next(i + 1), 500); } });
      };
      next(0);
    };
    return { load, find, play, stop, wanted, sentences, noName, state: () => (index ? Object.keys(index).length : 0) };
  })();
  const synthCancel = () => { recorded.stop(); if ('speechSynthesis' in window) try { speechSynthesis.cancel(); } catch (e) { /* nic */ } };

  /* force: mów nawet przy wyłączonym lektorze (przycisk "powtórz"); rate: wolniej przy powtórce */
  function speak(text, o) {
    o = o || {};
    if (!('speechSynthesis' in window) || (!settings.voice && !o.force)) return;
    silence();
    const rec = recorded.find(text); if (rec) { recorded.play(rec, {}); return; }
    try { speechSynthesis.speak(utter(text, o.rate)); } catch (e) { /* brak lektora */ }
  }
  /* Kilka wypowiedzi po kolei, po polsku i po angielsku (Max). parts: 'tekst' albo { pl }, { en }, { dad: id nagrania }, { wait: ms }.
     Polski lektor nigdy nie czyta angielskich słów: każda część ma swój głos. Zwraca funkcję przerywającą. */
  function speakSeq(parts, o) {
    o = o || {}; let ended = false; const timers = [];
    silence();
    const me = queue = { stop: () => { ended = true; timers.forEach(clearTimeout); DAD.stop(); }, done: o.done };
    const cancel = () => { if (ended) return; me.stop(); if (queue === me) { queue = null; synthCancel(); } };
    const finished = () => { ended = true; if (queue === me) queue = null; if (o.done) o.done(); };
    const list = parts.filter(Boolean).map((p) => typeof p === 'string' ? { pl: p } : p);
    if (!('speechSynthesis' in window) || (!settings.voice && !o.force)) { timers.push(setTimeout(finished, 300)); return cancel; }
    let i = 0;
    const next = () => {
      if (ended) return;
      if (i >= list.length) { finished(); return; }
      const p = list[i++];
      if (p.wait) { timers.push(setTimeout(next, p.wait)); return; }
      if (p.dad) { let went = false; const go = () => { if (went) return; went = true; timers.push(setTimeout(next, 300)); }; timers.push(setTimeout(go, DAD.ms(p.dad) + 1200)); try { DAD.play(p.dad, go); } catch (e) { go(); } return; }
      const text = p.en || p.pl, rec = p.en ? null : recorded.find(text);
      if (rec) { let went = false; const go = () => { if (went) return; went = true; timers.push(setTimeout(next, 180)); }; timers.push(setTimeout(go, 4000 + text.length * 160)); recorded.play(rec, { end: go, onEach: (j) => { if (!j && p.start) p.start(); } }); return; }
      const u = utter(text, p.rate || o.rate, !!p.en);
      let went = false; const go = () => { if (went) return; went = true; timers.push(setTimeout(next, 220)); };
      u.onend = go; u.onerror = go; if (p.start) u.onstart = p.start;
      timers.push(setTimeout(go, 1500 + text.length * 120)); // gdy przeglądarka nie zgłosi końca
      try { speechSynthesis.speak(u); } catch (e) { go(); }
    };
    next();
    return cancel;
  }
  /* Słowa z kursu angielskiego w innych trybach: tryb angielski podstawia tu swoje funkcje (null = mów po polsku). */
  // Tylko w malowaniu i mozaice: przy literach, cyfrach, głoskach i poleceniach ze słuchu nazwy są zawsze polskie.
  const EN = { color: () => null, num: () => null, praise: () => false };
  const EN_MODES = ['mosaic', 'tap', 'paint', 'free'];
  let mode = ''; // tryb otwartego poziomu
  function sayPaint(k, numbers, i) {
    if (mode === 'english') return; // lekcja sama mówi kolor głosem Maxa
    const mix = EN_MODES.includes(mode), ec = mix ? EN.color(k) : null, en = mix && numbers ? EN.num(i + 1) : null;
    if (ec && (!numbers || en)) { speakSeq([{ en: numbers ? `${en}, ${ec}` : ec }]); return; }
    speak(numbers ? `${NUM_WORDS[i + 1]}, ${colorName(k)}` : colorName(k));
  }
  /* Liczenie na głos: każde słowo podświetla swój element. Bez lektora idzie to samym zegarem. */
  /* Zwraca funkcję, która przerywa liczenie (np. gdy dziecko stuknie w trakcie). */
  function speakList(words, onEach, onDone, force) {
    let ended = false; const timers = [], later = (fn, ms) => timers.push(setTimeout(fn, ms));
    silence();
    const me = queue = { stop: () => { ended = true; timers.forEach(clearTimeout); }, done: onDone };
    const done = () => { if (!ended) { ended = true; if (queue === me) queue = null; if (onDone) onDone(); } };
    const each = (i) => { if (!ended && onEach) onEach(i); };
    const cancel = () => { if (ended) return; me.stop(); if (queue === me) { queue = null; synthCancel(); } };
    if (!voiceOn() && !(force && 'speechSynthesis' in window)) {
      words.forEach((w, i) => later(() => each(i), i * 650));
      later(done, words.length * 650 + 200); return cancel;
    }
    const recs = words.length ? words.map((w) => recorded.find(w)) : [null];
    if (recs.every((r) => r && r.length === 1)) { recorded.play(recs.map((r) => r[0]), { onEach: each, gap: 60, end: () => later(done, 200) }); later(done, words.length * 2600 + 3000); return cancel; }
    try {
      words.forEach((w, i) => {
        const u = utter(w, 0.9); u.onstart = () => each(i);
        if (i === words.length - 1) u.onend = () => later(done, 200);
        speechSynthesis.speak(u);
      });
      later(done, words.length * 1300 + 800); // zabezpieczenie, gdy przeglądarka nie zgłosi końca
    } catch (e) { done(); }
    return cancel;
  }

  /* ---------- kolory ze znakami (dla dzieci, które słabiej rozróżniają barwy) ---------- */
  /* Każda farba w palecie poziomu dostaje własny wzór. Kształty są w kafelku 20 × 20. */
  const SYM = [
    'M7 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z', 'M0 8h20v4H0Z', 'M8 0h4v20H8Z', 'M0 17L17 0H20V3L3 20H0Z M17 20L20 17V20Z M0 0H3L0 3Z',
    'M8 4h4v4h4v4h-4v4h-4v-4h-4v-4h4Z', 'M4 10a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z M7 10a3 3 0 1 1 6 0a3 3 0 1 1 -6 0Z', 'M0 0h10v10H0Z M10 10h10v10H10Z',
    'M0 12L5 7L10 12L15 7L20 12V15L15 10L10 15L5 10L0 15Z', 'M2 4L4 2L10 8L16 2L18 4L12 10L18 16L16 18L10 12L4 18L2 16L8 10Z', 'M10 4L16 15H4Z',
    'M4 10a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z', 'M6 6h8v8H6Z', 'M0 0h3v20H0Z M0 0h20v3H0Z', 'M10 3L17 10L10 17L3 10Z'
  ];
  const markColor = (h) => inkFor(h) === '#ffffff' ? 'rgba(255,255,255,.75)' : 'rgba(31,39,51,.55)';
  const symURI = (h, i) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><rect width="20" height="20" fill="${h}"/><path d="${SYM[i % SYM.length]}" fill="${markColor(h)}" fill-rule="evenodd"/></svg>`)}")`;
  /* tło elementu HTML: kolor albo kolor ze znakiem */
  function paintBg(node, key, keys, px) {
    const i = keys ? keys.indexOf(key) : -1;
    node.style.backgroundColor = hex(key);
    node.style.backgroundImage = settings.symbols && i >= 0 ? symURI(hex(key), i) : '';
    node.style.backgroundSize = (px || 22) + 'px ' + (px || 22) + 'px';
    node.style.setProperty('--paint', hex(key)); node.style.setProperty('--sym', node.style.backgroundImage || 'none');
  }
  let symId = 0;
  const symDefs = (keys, t) => {
    const id = 's' + (++symId);
    return { id, defs: '<defs>' + keys.map((k, i) => `<pattern id="${id}-${i}" patternUnits="userSpaceOnUse" width="${t}" height="${t}"><rect width="${t}" height="${t}" fill="${hex(k)}"/><path d="${SYM[i % SYM.length]}" transform="scale(${t / 20})" fill="${markColor(hex(k))}" fill-rule="evenodd"/></pattern>`).join('') + '</defs>' };
  };
  /* wzór do malowania po canvasie */
  function canvasFill(ctx, key, keys) {
    const i = keys ? keys.indexOf(key) : -1; if (!settings.symbols || i < 0) return hex(key);
    const t = 24, c = document.createElement('canvas'); c.width = c.height = t; const g = c.getContext('2d');
    g.fillStyle = hex(key); g.fillRect(0, 0, t, t); g.scale(t / 20, t / 20); g.fillStyle = markColor(hex(key)); g.fill(new Path2D(SYM[i % SYM.length]), 'evenodd');
    return ctx.createPattern(c, 'repeat');
  }

  /* ---------- ikony ---------- */
  const svgIcon = (inner, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const IC = {
    fsOn: svgIcon('<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>'),
    fsOff: svgIcon('<path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/>'),
    home: svgIcon('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
    prev: svgIcon('<path d="M15 6l-6 6 6 6"/>'),
    next: svgIcon('<path d="M9 6l6 6-6 6"/>'),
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
    palette: svgIcon('<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 2-2s-.5-2 1-2h2a4 4 0 0 0 4-4c0-4.500-4-8-9-8z"/><circle cx="7.500" cy="11" r="1"/><circle cx="11" cy="7.500" r="1"/><circle cx="15.500" cy="8.500" r="1"/>'),
    ear: svgIcon('<path d="M6 9a6 6 0 0 1 12 0c0 3.500-3.500 4.500-3.500 8a3 3 0 0 1-5.500 1.600"/><path d="M9.500 9.500a2.500 2.500 0 0 1 5 0c0 1.500-1.500 2-1.500 3"/>'),
    road: svgIcon('<path d="M4 20c1-7 6-6 8-11s5-5 8-5"/><circle cx="4" cy="20" r="1.600" fill="currentColor"/><path d="M17 2l3 2-2 3"/>'),
    digits: svgIcon('<text x="12" y="17" font-size="15" font-weight="900" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">7</text><path d="M3 21h18"/>'),
    letters: svgIcon('<text x="12" y="17" font-size="14" font-weight="900" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">AB</text><path d="M3 21h18"/>'),
    hi: svgIcon('<path d="M3 5h18v11H10l-5 4v-4H3z"/><text x="12" y="13.600" font-size="8" font-weight="900" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">Hi</text>'),
    count: svgIcon('<text x="12" y="16.500" font-size="11" font-weight="900" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">123</text>'),
    gallery: svgIcon('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.500" cy="9.500" r="1.800"/><path d="M21 16l-5-5-9 9"/>'),
    plus: svgIcon('<path d="M12 5v14M5 12h14"/>'),
    eye: svgIcon('<path d="M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>'),
    speaker: svgIcon('<path d="M4 9.5h3.5L13 5v14l-5.5-4.5H4z" fill="currentColor"/><path d="M16.5 9a4.5 4.5 0 0 1 0 6"/><path d="M19 6.5a8 8 0 0 1 0 11"/>'),
    play: svgIcon('<path d="M8 5.5v13l11-6.5z"/>', true)
  };
  const starsHTML = (n, max) => { let s = '<span class="stars">'; for (let i = 0; i < (max || 3); i++) s += `<span style="color:${i < n ? '#ffb800' : '#cfd4dc'}">${IC.star}</span>`; return s + '</span>'; };

  /* ---------- obrazki ---------- */
  /* opts: blank (do malowania), auto (części malowane same), sym (paleta: wzory na kolorach), skip (pominięte części) */
  function pictureSVG(scheme, opts) {
    const o = opts || {}, pic = PICTURES[scheme.pic], [vw, vh] = pic.vb, ink = o.ink || '#2b2b2b';
    const sd = o.sym && settings.symbols ? symDefs(o.sym, Math.round(vw / 14)) : null;
    let s = `<svg class="${o.cls || ''}" viewBox="-6 -6 ${vw + 12} ${vh + 12}" role="img" aria-label="${pic.name}"${sd ? ` data-sym="${sd.id}"` : ''}>${sd ? sd.defs : ''}<g stroke="${ink}" stroke-width="${o.sw || 8}" stroke-linejoin="round">`;
    pic.parts.forEach((p) => {
      if (o.skip && o.skip.includes(p.k)) return;
      const pre = p.fixed || (o.auto && o.auto.has(p.k)), key = scheme.map[p.k];
      const si = sd && !pre ? o.sym.indexOf(key) : -1;
      const fill = o.blank && !pre ? '#ffffff' : si >= 0 ? `url(#${sd.id}-${si})` : hex(key);
      s += `<path ${o.blank && !pre ? `class="part" data-k="${p.k}"` : 'style="pointer-events:none"'} d="${p.d}" fill="${fill}"${p.rule ? ` fill-rule="${p.rule}"` : ''}/>`;
    });
    s += '</g>';
    pic.decor.forEach((d) => { s += `<circle cx="${d[0]}" cy="${d[1]}" r="${d[2]}" fill="${ink}" style="pointer-events:none"/>`; });
    return s + '</svg>';
  }
  /* wypełnienie części w obrazku SVG (z uwzględnieniem znaków na kolorach) */
  function svgFill(svg, key, keys) {
    const i = keys ? keys.indexOf(key) : -1, id = svg.getAttribute('data-sym');
    return id && i >= 0 ? `url(#${id}-${i})` : hex(key);
  }
  /* Farba "rozlewa się" od miejsca stuknięcia po całej części, zamiast pojawić się od razu.
     Pod spodem jest biała kopia części, a sama część ma na chwilę przezroczyste wnętrze, więc kontur zostaje na wierzchu. */
  let pourId = 0;
  function pour(svg, part, fill, ev, done) {
    const NS = 'http://www.w3.org/2000/svg', d = part.getAttribute('d'), rule = part.getAttribute('fill-rule') || 'nonzero';
    const finish = () => { part.setAttribute('fill', fill); if (done) done(); };
    let pt;
    try { pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()); } catch (e) { finish(); return; }
    if (matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    const bb = part.getBBox(), R = Math.max(...[[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].map(([x, y]) => Math.hypot(x - pt.x, y - pt.y)));
    const id = 'pour' + (++pourId), g = document.createElementNS(NS, 'g');
    g.setAttribute('stroke', 'none'); g.setAttribute('pointer-events', 'none');
    g.innerHTML = `<clipPath id="${id}"><path d="${d}" clip-rule="${rule}"/></clipPath><path d="${d}" fill-rule="${rule}" fill="#ffffff"/><circle cx="${pt.x}" cy="${pt.y}" r="0" fill="${fill}" clip-path="url(#${id})"/>`;
    part.before(g); part.setAttribute('fill', 'transparent');
    const c = g.querySelector('circle'), t0 = performance.now(), dur = Math.min(520, 260 + R * 0.6);
    const step = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      c.setAttribute('r', (R * e + 2).toFixed(1));
      if (k < 1) requestAnimationFrame(step); else { finish(); g.remove(); }
    };
    requestAnimationFrame(step);
  }
  function miniGrid(m, hideRight) {
    const cols = m.rows[0].length, half = Math.ceil(cols / 2);
    return `<div class="mini-grid" style="grid-template-columns:repeat(${cols},1fr)">` + m.rows.join('').split('').map((ch, i) => {
      if (hideRight && i % cols >= half) return '<i class="empty"></i>';
      const h = hex(m.colors[+ch]), sym = settings.symbols ? `;background-image:${symURI(h, +ch)};background-size:10px 10px` : '';
      return `<i style="background-color:${h}${sym}"></i>`;
    }).join('') + '</div>';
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
  const levelName = (lv) => lv.name || (lv.mosaic ? lv.mosaic.name : lv.blank ? 'Pusta kartka' : PICTURES[SCHEMES[lv.scheme].pic].name);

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
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: fullscreen), (display-mode: standalone), (display-mode: minimal-ui)').matches) || navigator.standalone === true;
  // Instalacja jako aplikacja (Chrome i Edge na Androidzie, Windows, Chromebooku). Przycisk jest tylko w panelu rodzica.
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  window.addEventListener('appinstalled', () => { installEvt = null; });
  function platformName() {
    const ua = navigator.userAgent;
    if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    if (/CrOS/.test(ua)) return 'chromeos';
    if (/Windows/.test(ua)) return 'windows';
    return 'other';
  }
  const INSTALL_HOW = {
    ios: 'iPad lub iPhone: w Safari stuknij Udostępnij, potem „Do ekranu początkowego”.',
    android: 'Android: w Chrome stuknij menu ⋮, potem „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”. Samsung Internet: menu, „Dodaj stronę do”, „Ekran startowy”. Firefox: menu, „Zainstaluj”.',
    windows: 'Windows: w Edge menu …, „Aplikacje”, „Zainstaluj tę witrynę jako aplikację”. W Chrome: ikona instalacji na końcu paska adresu.',
    chromeos: 'Chromebook: w Chrome ikona instalacji na końcu paska adresu albo menu ⋮, „Zapisz i udostępnij”, „Zainstaluj stronę”.',
    other: 'W przeglądarce wybierz z menu „Zainstaluj” albo „Dodaj do ekranu głównego”.'
  };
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
    if (!isIOS && installEvt) {
      // Android, Windows, Chromebook: najlepiej zainstalować grę, wtedy zawsze jest pełny ekran
      fsEnter().catch(() => notice(INSTALL_HOW[platformName()]));
      return;
    }
    if (isIOS && !settings.iosFsOk) {
      // Safari na iPadzie wychodzi z pełnego ekranu przy każdym przeciągnięciu w dół i pokazuje komunikaty.
      notice('Na iPadzie najlepiej działa gra dodana do ekranu początkowego: w Safari stuknij Udostępnij, potem "Do ekranu początkowego". Wtedy zawsze jest pełny ekran, bez komunikatów.', [
        { label: 'Rozumiem', primary: true },
        { label: 'Włącz mimo to', action: () => { settings.iosFsOk = true; saveSettings(); fsEnter().catch(() => {}); } }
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
  function notice(text, buttons, extra) {
    const o = el(`<div class="overlay"><div class="win"><div class="dialog-extra"></div><div class="dialog-text"></div><div class="win-btns"></div></div></div>`);
    o.querySelector('.dialog-text').textContent = text;
    if (extra) o.querySelector('.dialog-extra').append(extra);
    (buttons || [{ label: 'OK', primary: true }]).forEach((bt) => {
      const b = el(`<button class="${bt.primary ? 'primary' : ''}"></button>`); b.textContent = bt.label;
      b.onclick = () => { o.remove(); if (bt.action) bt.action(); };
      o.querySelector('.win-btns').append(b);
    });
    document.body.append(o);
    return o;
  }

  /* ---------- galeria obrazków (tylko na tym urządzeniu, IndexedDB) ---------- */
  const gallery = (() => {
    let dbp = null;
    const db = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('leon-galeria', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('obrazki', { keyPath: 'id', autoIncrement: true });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
    const run = (mode, fn) => db().then((d) => new Promise((res, rej) => {
      const t = d.transaction('obrazki', mode), req = fn(t.objectStore('obrazki'));
      t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error);
    }));
    return {
      // level i layer (sama farba, bez linii) pozwalają potem dokończyć rysunek
      add: (r) => run('readwrite', (s) => s.add(Object.assign({ date: Date.now() }, r))),
      put: (r) => run('readwrite', (s) => s.put(Object.assign({ date: Date.now() }, r))),
      all: () => run('readonly', (s) => s.getAll()).then((a) => (a || []).reverse()),
      del: (id) => run('readwrite', (s) => s.delete(id)),
      clear: () => run('readwrite', (s) => s.clear())
    };
  })();

  /* ---------- ekrany ---------- */
  let cleanup = null;
  // Przycisk "wstecz" systemu (Android, przeglądarka) i klawisz Esc działają jak strzałka w lewo na pasku.
  let backFn = null;
  function setBack(fn) {
    backFn = fn;
    if (fn && !(history.state && history.state.leon)) try { history.pushState({ leon: 1 }, ''); } catch (e) { /* nic */ }
  }
  function goBack() {
    const fn = backFn; if (fn) { sfx.pick(); fn(); }
  }
  window.addEventListener('popstate', goBack);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && backFn) { e.preventDefault(); goBack(); } });
  function show(node, theme) {
    if (cleanup) { cleanup(); cleanup = null; }
    screenId++; silence(true);
    if (game && game.shown) endGame(); else if (game) game.shown = true; // pierwszy show() po play() to sam poziom
    document.querySelectorAll('body > .overlay').forEach((o) => o.remove());
    fitters = [];
    const sk = skinned();
    document.body.className = sk ? 'skin skin-' + look() : '';
    app.className = !sk && theme ? 'theme-' + theme : '';
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = LOOKS[look()].meta;
    app.replaceChildren(node);
    const b = node.querySelector('.bar'); setBack(b && b._back ? b._back : null);
  }
  const modeOn = (m) => !settings.modesOff.includes(m.id);
  const levelOn = (modeId, lv) => levelDiff(modeId, lv) <= settings.diff[AREA[modeId]] && !(lv.big && settings.maxNum < 20); // liczby powyżej 10 (liczenie, cyfry) tylko przy „do 20”
  const visible = (modeId) => LEVELS[modeId].map((lv, i) => i).filter((i) => levelOn(modeId, LEVELS[modeId][i]));

  const MODE_IC = { mosaic: IC.grid, tap: IC.tap, paint: IC.brush, free: IC.palette, trace: IC.road, digits: IC.digits, letters: IC.letters, listen: IC.ear, count: IC.count, english: IC.hi };
  const modeIcon = (m) => { const c = LOOKS[look()].icons; return `<span class="mode-icon" style="background:${skinned() ? c[MODES.indexOf(m) % c.length] : m.color};color:#fff">${MODE_IC[m.id]}</span>`; };
  function showMenu() {
    const s = el(`<div class="screen menu">
      <h1 id="hello">Cześć, ${KID.name}!</h1><div class="sub">W co dziś gramy?</div>
      <div class="modes"></div>
      <div class="menu-foot"><button class="pill-btn" id="gal">${IC.gallery}<span>Moje obrazki</span></button></div>
      <div class="credits">Stworzone z miłości do Synka przez Rafał Kieliszewski<span class="version">Wersja ${GAME_VERSION} z ${GAME_DATE}</span><small>Część obrazków: Twemoji, © Twitter, Inc. i współtwórcy, licencja CC BY 4.0 · Dla rodzica: przytrzymaj napis „Cześć, ${KID.name}!” przez 3 sekundy</small></div></div>`);
    const sk = skinned();
    // menu mieści się na jednym ekranie: kolumny siatki zależą od liczby widocznych trybów
    const nOn = MODES.filter(modeOn).length, mg = s.querySelector('.modes');
    mg.style.setProperty('--cols-l', nOn <= 4 ? nOn : Math.ceil(nOn / 2));
    mg.style.setProperty('--rows-l', nOn <= 4 ? 1 : 2);
    mg.style.setProperty('--rows-p', Math.ceil(nOn / 2));
    MODES.filter(modeOn).forEach((m, mi) => {
      const ids = visible(m.id), got = ids.reduce((a, i) => a + (progress[LEVELS[m.id][i].id] || 0), 0);
      const starTxt = sk ? `<span class="mode-stars mode-star-n" aria-label="Gwiazdki: ${got} z ${ids.length * 3}">${IC.star}${got}</span>` : `<span class="mode-stars">Gwiazdki: ${got} / ${ids.length * 3}</span>`;
      const b = el(`<button class="mode-card">${modeIcon(m)}
        <span class="mode-txt"><span class="mode-name">${m.name}</span><span class="mode-desc">${m.desc}</span>
        ${m.id === 'free' ? '' : starTxt}</span></button>`);
      b.onclick = () => { sfx.pick(); showLevels(m.id); if (!SCREENS[m.id]) speak(m.name); };
      s.querySelector('.modes').append(b);
    });
    // „Graj dalej”: ostatnio grany poziom (albo pierwszy poziom pierwszego trybu)
    let last = load('leon-ostatni', null), lm = last && MODES.find((m) => m.id === last.mode && modeOn(m)), li = lm ? LEVELS[lm.id].findIndex((x) => x.id === last.id) : -1;
    if (li < 0 || !levelOn(lm.id, LEVELS[lm.id][li])) { last = null; lm = MODES.find(modeOn); li = visible(lm.id)[0]; }
    // ukończony poziom: proponujemy następny jeszcze nieukończony z tego samego trybu
    else if (last && progress[last.id]) {
      const ids = visible(lm.id), todo = ids.filter((i) => !progress[LEVELS[lm.id][i].id]), nx = todo.find((i) => i > li);
      if (todo.length) li = nx !== undefined ? nx : todo[0];
    }
    if (lm && li !== undefined && li >= 0) {
      const lv = LEVELS[lm.id][li];
      const c = el(`<button class="continue"><span class="c-pic">${thumbFor(lm.id, lv)}</span><span class="c-txt"><span class="c-title">${last ? 'Graj dalej' : 'Zacznij zabawę'}</span><span class="c-sub"></span></span><span class="c-play">${IC.play}</span></button>`);
      c.querySelector('.c-sub').textContent = `${lm.name}: ${levelName(lv)}`;
      c.setAttribute('aria-label', `${last ? 'Graj dalej' : 'Zacznij zabawę'}: ${lm.name}, ${levelName(lv)}`);
      c.onclick = () => { sfx.pick(); play(lm.id, li); };
      s.querySelector('.modes').before(c);
    }
    // obok „Graj dalej”: wejście do „Mojego świata”
    const wc = WORLD.menuCard && WORLD.menuCard();
    if (wc) { const row = el('<div class="menu-top"></div>'), c = s.querySelector('.continue'); s.querySelector('.modes').before(row); if (c) row.append(c); row.append(wc); }
    // wybór wyglądu gry
    const lk = el('<div class="looks" role="group" aria-label="Wygląd gry"><span class="look-label">Wygląd:</span></div>');
    ['zeszyt', 'kosmos', 'plastelina'].concat(look() === 'klasyczny' ? ['klasyczny'] : []).forEach((k) => {
      const b = el(`<button class="look-btn${k === look() ? ' on' : ''}" aria-label="${LOOKS[k].name}" aria-pressed="${k === look()}"><i style="background:${LOOKS[k].swatch}"></i></button>`);
      b.onclick = () => { sfx.pick(); settings.look = k; saveSettings(); showMenu(); speak(LOOKS[k].name); };
      lk.append(b);
    });
    s.querySelector('.menu-foot').append(lk);
    // Lektora wyłącza tylko rodzic w swoim panelu. Gdy jest wyłączony, w menu widać przycisk, którym można go znowu włączyć.
    if (!settings.voice) {
      const vb = el('<button class="pill-btn" id="voice">Włącz lektora</button>');
      vb.onclick = () => { settings.voice = true; saveSettings(); vb.remove(); speak(`Cześć, ${KID.name}!`); };
      s.querySelector('#gal').after(vb);
    }
    s.querySelector('#gal').onclick = () => { sfx.pick(); showGallery(); };
    const fb = fsButton('icon-btn menu-fs'); fb.setAttribute('data-fs', ''); s.append(fb);
    // ukryty panel rodzica: przytrzymanie napisu przez 3 sekundy
    const h = s.querySelector('#hello'); let t = null;
    const stop = () => { clearTimeout(t); t = null; h.classList.remove('holding'); };
    h.addEventListener('pointerdown', (e) => { e.preventDefault(); stop(); h.classList.add('holding'); t = setTimeout(() => { stop(); sfx.pick(); showParent(); }, 3000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => h.addEventListener(ev, stop));
    show(s);
  }

  function bar(title, onBack, extra) {
    const b = el(`<div class="bar"><div class="bar-left"><button class="icon-btn" aria-label="Wróć">${IC.back}</button><h1></h1></div><div class="bar-right">${extra || ''}</div></div>`);
    b.querySelector('h1').textContent = title;
    b.querySelector('button').onclick = () => { sfx.pick(); onBack(); };
    b._back = onBack;
    const fb = fsButton('icon-btn'); fb.setAttribute('data-fs', ''); b.querySelector('.bar-right').append(fb);
    return b;
  }

  /* miniatury na liście poziomów */
  function traceThumb(lv) {
    return `<svg viewBox="0 0 1000 600" class="trace-thumb"><g fill="none" stroke="#8d939c" stroke-width="${lv.w}" stroke-linecap="round" stroke-linejoin="round">${lv.paths.map((d) => `<path d="${d}"/>`).join('')}</g></svg>`;
  }
  function thumbFor(modeId, lv) {
    if (THUMBS[modeId]) return THUMBS[modeId](lv);
    if (lv.mosaic) return `<div style="width:${Math.round(Math.min(130, 112 * lv.mosaic.rows[0].length / lv.mosaic.rows.length))}px">${miniGrid(lv.mosaic, lv.mirror)}</div>`;
    if (lv.blank) return '<div style="width:150px;height:100px;border:4px dashed #2b2b2b;border-radius:14px"></div>';
    if (lv.paths) return traceThumb(lv);
    if (modeId === 'listen' && (lv.dots || lv.kind === 'lab')) return `<div class="dots-thumb">${(lv.dots || lv.targets.slice(0, 3)).map((k) => `<i style="background:${hex(k)}"></i>`).join('')}</div>`;
    if (modeId === 'listen' && lv.kind === 'syll') return `<div class="sound-thumb">${pictureSVG(SCHEMES[lv.words[0]])}${pictureSVG(SCHEMES[lv.words[2]])}</div>`;
    if (modeId === 'listen' && lv.kind === 'sound') return `<div class="sound-thumb">${pictureSVG(SCHEMES[lv.rounds[0].cards[0]])}${pictureSVG(SCHEMES[lv.rounds[0].cards[2]])}</div>`;
    return pictureSVG(SCHEMES[lv.scheme]);
  }
  function tagFor(modeId, lv) {
    if (lv.step) return `<span class="lv-dots" aria-label="Trudność ${lv.step} z 6">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i <= lv.step ? 'on' : ''}"></i>`).join('')}</span>`;
    if (lv.mosaic) return lv.mirror ? 'lustro' : lv.mosaic.numbers ? 'po numerach' : 'według wzoru';
    if (lv.memory) return 'z pamięci';
    if (lv.precise) return 'precyzja';
    if (modeId === 'paint') return 'magiczna krawędź';
    if (lv.tag) return lv.tag;
    if (modeId === 'trace') return lv.dino ? 'śladami dinozaura' : 'autem';
    if (modeId === 'listen') return { say: lv.per === 2 ? 'dwa polecenia' : 'słuchaj', sound: 'głoski', mix: 'mieszanie farb', syll: 'sylaby', guess: 'zgadywanie', lab: 'odkrywanie' }[lv.kind];
    return '';
  }
  const WORLD = {}; // „Mój świat” (js/swiat.js): menuCard, winDoor, painted, show
  let fromWorld = ''; // malowanie otwarte ze świata wraca do świata
  const SCREENS = {}, THUMBS = {}, PANEL = []; // tryby z osobnych plików: własny ekran zamiast listy, miniatura, sekcja panelu rodzica
  const listAt = {}; // tryb i temat → miejsce na liście poziomów, do którego wracamy po grze
  const topicOf = (lv) => lv.topic || (lv.memory ? 'Z pamięci' : lv.precise ? 'Precyzja' : 'Na początek');
  /* Długie listy obrazków (ponad 60 poziomów) i zabawy z liczbami zaczynają się od dużych kafli z tematami. */
  const byTopic = (modeId) => modeId === 'count' || visible(modeId).length > 60;
  function showLevels(modeId, topic) {
    if (SCREENS[modeId]) { SCREENS[modeId](); return; }
    const mode = MODES.find((m) => m.id === modeId), ids = visible(modeId), levels = LEVELS[modeId];
    const topics = [...new Set(ids.map((i) => topicOf(levels[i])))], tiles = byTopic(modeId) && !topics.includes(topic);
    const inTopic = byTopic(modeId) && !tiles, key = modeId + (inTopic ? '/' + topic : '');
    const s = el('<div class="screen"></div>');
    s.append(bar(inTopic ? topic : mode.name, inTopic ? () => showLevels(modeId) : showMenu));
    const list = el(`<div class="levels${tiles ? ' topics' : ''}"></div>`);
    if (tiles) topics.forEach((t) => {
      const mine = ids.filter((i) => topicOf(levels[i]) === t), done = mine.filter((i) => progress[levels[i].id]).length;
      const pics = mine.filter((i) => levels[i].scheme || levels[i].paths).slice(0, levels[mine[0]].paths ? 2 : 3);
      const c = el(`<button class="level-card topic-card"><div class="topic-pics">${pics.length ? pics.map((i) => levels[i].paths ? traceThumb(levels[i]) : pictureSVG(SCHEMES[levels[i].scheme])).join('') : thumbFor(modeId, levels[mine[Math.min(1, mine.length - 1)]])}</div><div class="level-name"></div>${modeId === 'free' ? '' : `<div class="topic-done" aria-label="Ukończone: ${done} z ${mine.length}"><span class="pbar"><i style="width:${Math.round(done / mine.length * 100)}%"></i></span></div>`}</button>`);
      c.querySelector('.level-name').textContent = t;
      c.onclick = () => { sfx.pick(); showLevels(modeId, t); speak(t); };
      list.append(c);
    });
    else {
      const mine = ids.filter((i) => !inTopic || topicOf(levels[i]) === topic); let lastTopic = null;
      mine.forEach((i) => {
        const lv = levels[i];
        if (!inTopic && topics.length > 1 && topicOf(lv) !== lastTopic) { lastTopic = topicOf(lv); const h = el('<h2 class="topic"></h2>'); h.textContent = lastTopic; list.append(h); }
        const c = el(`<button class="level-card"><div class="thumb">${thumbFor(modeId, lv)}</div><div class="level-name"></div><div class="level-tag">${tagFor(modeId, lv)}</div>${modeId === 'free' ? '' : starsHTML(progress[lv.id] || 0)}${draft.get(lv.id) ? `<span class="in-progress" aria-label="Zaczęte">${IC.brush}</span>` : ''}</button>`);
        c.querySelector('.level-name').textContent = levelName(lv);
        c.onclick = () => { sfx.pick(); play(modeId, i); };
        list.append(c);
      });
    }
    s.append(list);
    show(s, 'warsztat');
    list.scrollTop = listAt[key] || 0;
    list.addEventListener('scroll', () => { listAt[key] = list.scrollTop; });
  }

  /* ---------- wspólna rama gry ---------- */
  function frame(modeId, lv, badge) {
    mode = modeId;
    const s = el(`<div class="screen"></div>`);
    const back = fromWorld;
    s.append(bar(levelName(lv), () => (back ? WORLD.show(back) : showLevels(modeId, topicOf(lv))), `<button class="icon-btn ear" aria-label="Powtórz polecenie">${IC.speaker}</button><span class="badge">${badge}</span><span class="progress"></span>`));
    const main = el(`<div class="game-main"><div class="side"></div><div class="stage-wrap"><div class="prompt"></div><div class="stage"></div></div><div class="tray"></div></div>`);
    s.append(main);
    show(s, lv.theme);
    const q = (c) => s.querySelector(c);
    let lastSpoken = '';
    const f = {
      side: q('.side'), stage: q('.stage'), tray: q('.tray'), screen: s,
      say: (t) => { q('.prompt').textContent = t; },
      setProgress: (t) => progressView(q('.progress'), t),
      shake: () => { const st = q('.stage'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake'); },
      /* polecenie: pokazane i powiedziane (tekst albo części dla speakSeq); przycisk z uchem je powtarza */
      instruct: (text, spoken, quiet) => { q('.prompt').textContent = text; lastSpoken = spoken || text; if (quiet) { /* gra zaraz powie co innego */ } else if (Array.isArray(lastSpoken)) speakSeq([intro].concat(lastSpoken)); else speak(intro + lastSpoken); intro = ''; },
      repeat: (slow) => (Array.isArray(lastSpoken) ? speakSeq : speak)(lastSpoken, { force: true, rate: slow ? 0.78 : 0.9 }),
      get lastSpoken() { return lastSpoken; }
    };
    q('.ear').onclick = () => { sfx.pick(); f.repeat(); };
    return f;
  }
  /* postęp: w nowych wyglądach kropki (do 12 części) albo pasek zamiast „5 / 9” i „45%” */
  function progressView(node, t) {
    t = String(t); node.setAttribute('aria-label', 'Postęp: ' + t);
    const m = t.match(/^(\d+) \/ (\d+)$/), pc = t.match(/^(\d+)%$/);
    if (!skinned() || (!m && !pc)) { node.classList.remove('graphic'); node.textContent = t; return; }
    node.classList.add('graphic');
    if (m && +m[2] <= 12) { node.innerHTML = '<span class="dots">' + Array.from({ length: +m[2] }, (_, i) => `<i class="${i < +m[1] ? 'on' : ''}"></i>`).join('') + '</span>'; return; }
    const v = m ? (+m[2] ? +m[1] / +m[2] * 100 : 0) : +pc[1];
    node.innerHTML = `<span class="pbar"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></span>`;
  }
  /* paleta farb; wybór farby mówi jej nazwę */
  function palette(tray, keys, numbers, onPick) {
    namePalette(keys);
    let sel = 0; const btns = [];
    if (keys.length > 7) tray.classList.add('many');
    keys.forEach((k, i) => {
      const b = el(`<button class="color" aria-label="${colorName(k)}" style="color:${inkFor(hex(k))}"><i class="shape" aria-hidden="true"></i>${numbers ? `<span class="n">${i + 1}</span>` : ''}</button>`);
      paintBg(b, k, keys, 24);
      b.onclick = () => {
        sel = i; btns.forEach((x, j) => x.classList.toggle('sel', j === i)); sfx.pick();
        sayPaint(k, numbers, i);
        if (onPick) onPick(k);
      };
      btns.push(b); tray.append(b);
    });
    btns[0].classList.add('sel');
    return {
      keys, get key() { return keys[sel]; }, get index() { return sel; },
      clear: () => btns.forEach((x) => x.classList.remove('sel')), mark: () => btns.forEach((x, j) => x.classList.toggle('sel', j === sel)),
      hint: (k) => { const b = btns[keys.indexOf(k)]; if (!b) return; b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint'); setTimeout(() => b.classList.remove('hint'), 3200); },
      /* farba, której już nigdzie nie trzeba, przygasa (nadal działa) */
      used: (k, on) => { const b = btns[keys.indexOf(k)]; if (b) b.classList.toggle('used', on !== false); }
    };
  }
  /* delikatne "nie" na jednym elemencie zamiast trzęsienia całą sceną */
  function nudge(node) { if (!node) return; node.classList.remove('nope'); void node.getBoundingClientRect(); node.classList.add('nope'); setTimeout(() => node.classList.remove('nope'), 450); }
  /* Stopniowa podpowiedź: 2. pomyłka w tym samym miejscu = migająca farba, 3. = lektor podaje kolor. */
  function scaffold(counts, where, correctKey, pal, f, voiceText) {
    counts[where] = (counts[where] || 0) + 1; const n = counts[where] + (settings.diff[AREA[mode]] === 1 ? 1 : 0); // na łatwym podpowiedź przychodzi już po pierwszej pomyłce
    if (n === 2) { pal.hint(correctKey); f.say('Podpowiedź: zobacz, która farba mruga.'); }
    else if (n >= 3) { pal.hint(correctKey); const t = voiceText || `Tu pasuje kolor ${colorName(correctKey)}.`; f.say(t); speak(t); }
    return n;
  }

  function confetti() {
    const cols = ['#e63b2e', '#ffd23f', '#43a047', '#2f6fe0', '#ff8c1a', '#8e44ad'];
    for (let i = 0; i < 60; i++) {
      const c = el(`<i class="confetti" style="left:${Math.random() * 100}vw;background:${cols[i % cols.length]};animation-duration:${1.6 + Math.random() * 1.8}s;animation-delay:${Math.random() * 0.5}s"></i>`);
      document.body.append(c); setTimeout(() => c.remove(), 4200);
    }
  }
  /* Koniec poziomu. Ukończenie = 2 gwiazdki, premia trybu = trzecia. Błędy nie odbierają gwiazdek.
     o: { kind, bonus, mistakes, text, say, free, extraBtn } */
  function praiseFor(o) {
    if (o.bonus) return pick(PRAISE[o.kind] || PRAISE.careful);
    if ((o.mistakes || 0) >= 3) return pick(PRAISE.persist);
    return pick(PRAISE.win);
  }
  /* zapisuje ukończenie poziomu: gwiazdki, sesja, podsumowanie dnia */
  function award(modeId, idx, o) {
    const lv = LEVELS[modeId][idx], stars = o.free ? 0 : o.bonus ? 3 : 2;
    noteWin(modeId, lv, o);
    if (WORLD.painted) WORLD.painted(modeId, lv);
    if (stars) { progress[lv.id] = Math.max(progress[lv.id] || 0, stars); save('leon-postepy', progress); }
    touchSession(); sess.levels++; sess.stars += stars; save('leon-sesja', sess); noteDay(1, stars, 0);
    return stars;
  }
  /* Ekran wygranej po chwili. Gdy dziecko w tym czasie wyjdzie z poziomu, gwiazdki się zapiszą, ale nic nie wyskoczy. */
  function finishSoon(ms, modeId, idx, o) {
    const id = screenId; noteWin(modeId, LEVELS[modeId][idx], o || {});
    setTimeout(() => { if (id === screenId) finish(modeId, idx, o); else award(modeId, idx, o || {}); }, ms);
  }
  /* Pomalowany obrazek ożywa: auto odjeżdża, dinozaur tupie, rakieta startuje (MOTION w data.js). */
  const motionFor = (modeId, lv) => ((modeId === 'tap' || modeId === 'paint') && lv.scheme ? motionOf(SCHEMES[lv.scheme].pic) : '');
  const livePicture = (modeId, lv) => { const k = motionFor(modeId, lv); return k ? `<div class="live live-${k}" aria-hidden="true"><div class="live-in">${pictureSVG(SCHEMES[lv.scheme], { ink: getInk(lv.theme) })}</div></div>` : ''; };
  const liveSound = (modeId, lv) => moveSound(motionFor(modeId, lv), 0.75); // po fanfarze
  function moveSound(k, T) {
    if (k === 'left' || k === 'right') [90, 100, 115, 130, 150, 175].forEach((f, i) => tone(f, 0.16, 'sawtooth', T + i * 0.13, 0.05));
    else if (k === 'stomp') [0, 1, 2, 3].forEach((i) => tone(i % 2 ? 62 : 74, 0.18, 'triangle', T + i * 0.4, 0.3));
    else if (k === 'fly') [160, 210, 280, 370, 490, 650].forEach((f, i) => tone(f, 0.2, 'triangle', T + i * 0.12, 0.08));
    else if (k === 'hop' || k === 'roll') [0, 1, 2].forEach((i) => { tone(330, 0.07, 'sine', T + i * 0.5, 0.1); tone(440, 0.09, 'sine', T + i * 0.5 + 0.07, 0.1); });
  }
  function finish(modeId, idx, o) {
    o = o || {};
    const stars = award(modeId, idx, o);
    const dad = o.say || o.sayParts || modeId === 'english' ? null : DAD.praise(); // co jakiś czas chwali tata, nie lektor
    const text = o.text || (dad ? dad.text : praiseFor(o)), bt = o.free ? '' : (BONUS[o.kind] || BONUS.careful)[o.bonus ? 0 : 1];
    const sleepy = sleepyNow();
    sfx.win(); confetti(); liveSound(modeId, LEVELS[modeId][idx]);
    const vis = visible(modeId), next = vis.find((i) => i > idx);
    const o2 = el(`<div class="overlay"><div class="win">${livePicture(modeId, LEVELS[modeId][idx])}<h2></h2>${stars ? starsHTML(stars) : ''}<div class="bonus-line"></div><div class="sleepy"></div>
      <div class="win-btns"></div></div></div>`);
    o2.querySelector('h2').textContent = text;
    o2.querySelector('.bonus-line').textContent = bt;
    if (o.extra) o2.querySelector('.bonus-line').after(o.extra);
    const sayEnd = (post) => { if (dad) speakSeq([{ wait: 600 }, { dad: dad.id }, post]); else if (o.sayParts) speakSeq(o.sayParts.concat(post || [])); else if (EN_MODES.includes(modeId) && EN.praise()) speakSeq([o.say || text, { en: `Great job, ${KID.name}!` }, post]); else speak(post ? `${o.say || text} ${post}` : (o.say || text)); };
    const live = o2.querySelector('.live'), door = !sleepy && live && WORLD.winDoor ? WORLD.winDoor(modeId, LEVELS[modeId][idx]) : null;
    if (door) door.dress(live, () => o2.remove());
    const btns = o2.querySelector('.win-btns');
    const add = (label, primary, fn) => { const b = el(`<button class="${primary ? 'primary' : ''}"></button>`); b.textContent = label; b.onclick = () => { o2.remove(); fn(); }; btns.append(b); };
    if (sleepy) {
      sess.nudged = Date.now(); save('leon-sesja', sess);
      o2.querySelector('.sleepy').innerHTML = `<div class="sleepy-box">${pictureSVG(SCHEMES.stego1, { cls: 'sleepy-dino', skip: ['egg', 'eggspots'] })}<span>Dinozaur ziewa... Czas na przerwę! Pokaż tacie, co dziś zrobił${G('eś', 'aś')}.</span></div>`;
      add(`Pokaż tacie`, true, showSummary);
      add('Menu', false, showMenu);
      sayEnd(`Dinozaur ziewa. Czas na przerwę! Pokaż tacie, co dziś zrobił${G('eś', 'aś')}.`);
    } else {
      if (o.extraBtn) add(o.extraBtn[0], false, o.extraBtn[1]);
      if (next !== undefined) add('Dalej', true, () => play(modeId, next));
      add('Jeszcze raz', false, () => play(modeId, idx));
      add('Menu', false, showMenu);
      sayEnd(door ? door.say : o.invite || '');
    }
    document.body.append(o2);
    const prev = cleanup; cleanup = () => { o2.remove(); if (prev) prev(); };
  }
  /* Podsumowanie dnia: liczby słowami i w granicach max, żeby każde zdanie dało się nagrać (tools/glos). */
  const daySay = {
    maxLevels: 40, maxStars: 120,
    levels: (n) => (!n ? 'Dziś nie ma jeszcze ukończonych poziomów.' : n > daySay.maxLevels ? 'Masz dziś bardzo dużo ukończonych poziomów.' : `Masz dziś ${numPhrase(n, ['ukończony poziom', 'ukończone poziomy', 'ukończonych poziomów'], 'jeden')}.`),
    stars: (n) => (n > daySay.maxStars ? 'I bardzo dużo gwiazdek.' : `Masz też ${numPhrase(n, ['gwiazdkę', 'gwiazdki', 'gwiazdek'], 'jedną', true)}.`)
  };
  /* podsumowanie dnia dla rodzica */
  function showSummary() {
    const d = dayStats();
    const pl = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c;
    const s = el(`<div class="screen summary"><div class="summary-box">${pictureSVG(SCHEMES.stego1, { cls: 'sleepy-dino', skip: ['egg', 'eggspots'] })}
      <h1>Dziś ${KID.name} zrobił${G('', 'a')}:</h1>
      <div class="sum-row"><span class="big-num">${d.levels}</span> ${pl(d.levels, 'ukończony poziom', 'ukończone poziomy', 'ukończonych poziomów')}</div>
      <div class="sum-row"><span class="big-num">${d.stars}</span> ${pl(d.stars, 'gwiazdka', 'gwiazdki', 'gwiazdek')}</div>
      <div class="sum-row"><span class="big-num">${d.pictures}</span> ${pl(d.pictures, 'obrazek', 'obrazki', 'obrazków')} w galerii</div>
      <div class="win-btns"><button class="primary" id="g">Moje obrazki</button><button id="m">Menu</button></div></div></div>`);
    s.querySelector('#g').onclick = () => { sfx.pick(); showGallery(); };
    s.querySelector('#m').onclick = () => { sfx.pick(); showMenu(); };
    show(s);
    speak(`${daySay.levels(d.levels)}${d.levels && d.stars ? ' ' + daySay.stars(d.stars) : ''}${d.levels ? ` Brawo, ${KID.name}! Opowiesz tacie, co było najfajniejsze?` : ''}`);
  }

  const PLAYERS = {};
  const SAY_NAME = ['mosaic', 'tap', 'paint', 'free', 'trace']; // w pozostałych trybach polecenie samo mówi, o co chodzi (a gołej litery lektor nie mówi)
  let intro = ''; // nazwa poziomu, dopowiadana przed pierwszym poleceniem
  /* Ostatnio używany sposób malowania: w nim „Mój świat” otwiera białe obrazki; '' = dziecko jeszcze nie malowało. */
  const PAINT_MODES = ['tap', 'paint'];
  const lastPaint = () => { const m = load('leon-malowanie', ''); return PAINT_MODES.includes(m) ? m : ''; };
  const before = (load('leon-ostatni', null) || {}).mode; if (!load('leon-malowanie', '') && PAINT_MODES.includes(before)) save('leon-malowanie', before); // gra sprzed wersji 41 pamiętała tylko ostatni poziom
  let onlyWay = ''; // poziom otwarty ze świata w jedynym możliwym trybie: to nie był wybór dziecka, więc go nie zapamiętujemy
  function play(modeId, idx, extra) {
    touchSession(); endGame();
    const lv = LEVELS[modeId][idx];
    onlyWay = (extra && extra.only) || onlyWay === lv.id ? lv.id : '';
    if (PAINT_MODES.includes(modeId)) save('leon-malowanie', onlyWay ? lastPaint() || 'zapytaj' : modeId);
    save('leon-ostatni', { mode: modeId, id: lv.id });
    game = { m: modeId, id: lv.id, s: 0, last: Date.now(), moves: 0, shown: false, done: false };
    fromWorld = (extra && extra.world) || '';
    intro = SAY_NAME.includes(modeId) ? levelName(lv) + '. ' : '';
    PLAYERS[modeId](lv, idx, extra);
  }

  /* ---------- TRYB 1: mozaika ---------- */
  function playMosaic(lv, idx) {
    const m = lv.mosaic, cols = m.rows[0].length, rows = m.rows.length, target = m.rows.join('').split('').map(Number);
    const numbers = m.numbers && !lv.mirror, half = Math.ceil(cols / 2);
    const preset = (i) => lv.mirror && i % cols < half; // w "lustrze" lewa połowa (i środek) jest gotowa
    const f = frame('mosaic', lv, lv.mirror ? 'Lustro' : numbers ? 'Po numerach' : 'Według wzoru');
    f.side.append(el(`<div class="panel"><div class="panel-title">${lv.mirror ? 'Połowa wzoru' : 'Wzór'}</div>${miniGrid(m, lv.mirror)}</div>`));
    f.side.append(el(`<div class="panel"><div class="note">${lv.mirror ? 'Pomaluj prawą stronę tak, jak w lustrze.' : numbers ? 'Numer na kafelku to numer farby. Stuknij kafelek, a usłyszysz numer.' : 'Stukaj w kafelki albo przeciągaj po nich palcem.'}</div></div>`));
    const pal = palette(f.tray, m.colors, numbers);
    const grid = el(`<div class="grid${lv.mirror ? ' mirror' : ''}" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)"></div>`);
    if (lv.mirror) grid.style.setProperty('--frac', String((cols / 2) / cols));
    const was = draft.get(lv.id); // niedokończona mozaika z poprzedniego razu
    const tiles = target.map((t, i) => {
      const d = el(`<div class="tile" data-i="${i}">${numbers ? t + 1 : ''}</div>`);
      if (was && was.d.includes(i) && !preset(i)) { d.classList.add('done'); paintBg(d, m.colors[t], m.colors, 18); d.textContent = ''; }
      if (preset(i)) { d.classList.add('done', 'preset'); paintBg(d, m.colors[t], m.colors, 18); }
      grid.append(d); return d;
    });
    f.stage.append(grid);
    const total = target.filter((t, i) => !preset(i)).length, tries = {};
    const mineDone = () => tiles.map((t, i) => i).filter((i) => !preset(i) && tiles[i].classList.contains('done'));
    let done = mineDone().length, mistakes = was ? was.m : 0, dragging = false, finished = false;
    const keep = () => { if (done) draft.set(lv.id, mineDone(), mistakes); };
    const spent = (k) => !tiles.some((x, j) => target[j] === k && !x.classList.contains('done'));
    if (was) m.colors.forEach((c, k) => { if (spent(k)) pal.used(c); });
    const upd = () => f.setProgress(done + ' / ' + total);
    upd();
    /* Duża siatka: gdy kafelki byłyby mniejsze niż palec, maluje się ją kawałkami (część wierszy i kolumn naraz).
       Na wzorze ramka pokazuje, który kawałek jest teraz na planszy. */
    const mini = f.side.querySelector('.mini-grid'), cells = mini.children;
    const frameBox = el('<div class="band-frame" hidden></div>'); mini.append(frameBox);
    const nav = el(`<div class="panel band-nav" hidden><div class="panel-title">Kawałek <span></span></div><div class="band-btns"><button class="tool" aria-label="Poprzedni kawałek">${IC.prev}</button><button class="tool" aria-label="Następny kawałek">${IC.next}</button></div></div>`);
    f.side.append(nav);
    const [upBtn, downBtn] = nav.querySelectorAll('button');
    let bands = [[0, rows, 0, cols]], band = 0; // kawałek: [wiersz od, do, kolumna od, do]
    const rowOf = (i) => Math.floor(i / cols), inBand = (i, b) => { const r = rowOf(i), c = i % cols; return r >= b[0] && r < b[1] && c >= b[2] && c < b[3]; };
    const bandDone = (b) => tiles.every((t, i) => !inBand(i, bands[b]) || t.classList.contains('done'));
    function showBand(b) {
      band = Math.max(0, Math.min(bands.length - 1, b)); const B = bands[band], many = bands.length > 1;
      tiles.forEach((t, i) => t.classList.toggle('off', !inBand(i, B)));
      grid.style.gridTemplateRows = `repeat(${B[1] - B[0]},1fr)`; grid.style.gridTemplateColumns = `repeat(${B[3] - B[2]},1fr)`;
      grid.classList.toggle('mirror', !!lv.mirror && B[2] < half && B[3] >= half);
      if (lv.mirror) grid.style.setProperty('--frac', String((cols / 2 - B[2]) / (B[3] - B[2])));
      nav.hidden = !many; frameBox.hidden = !many;
      nav.querySelector('span').textContent = `${band + 1} z ${bands.length}`;
      upBtn.disabled = band === 0; downBtn.disabled = band === bands.length - 1;
      Object.assign(frameBox.style, { top: (B[0] / rows * 100) + '%', height: ((B[1] - B[0]) / rows * 100) + '%', left: (B[2] / cols * 100) + '%', width: ((B[3] - B[2]) / cols * 100) + '%' });
      size();
    }
    function size() {
      const box = grid.parentElement; if (!box) return;
      const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      const B = bands[band], nc = B[3] - B[2], ratio = nc / (B[1] - B[0]);
      let w = W, h = W / ratio; if (h > H) { h = H; w = H * ratio; }
      const pitch = w / nc;
      grid.style.width = Math.floor(w) + 'px'; grid.style.height = Math.floor(h) + 'px';
      grid.style.gap = (pitch >= 56 ? 6 : pitch >= 40 ? 4 : 3) + 'px';
      grid.style.setProperty('--tile-fs', Math.round(Math.min(34, pitch * 0.42)) + 'px');
    }
    const split = (n, per) => { const k = Math.ceil(n / Math.max(1, per)), step = Math.ceil(n / k), out = []; for (let x = 0; x < n; x += step) out.push([x, Math.min(n, x + step)]); return out; };
    function layout() {
      const box = grid.parentElement; if (!box) return;
      const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      const MIN = 48; // odstęp kafelków w px, kafelek ma wtedy ok. 44 px
      let pc = cols, pr = rows;
      if (Math.min(W / cols, H / rows) < MIN) {
        if (W / cols < MIN && !lv.mirror) pc = Math.max(4, Math.floor(W / MIN)); // lustro zawsze widać w całej szerokości
        const cs = split(cols, pc)[0][1], tw = W / cs;
        if (H / rows < Math.min(tw, MIN)) pr = Math.max(4, Math.floor(H / Math.min(tw, 56)));
      }
      const next = []; split(rows, pr).forEach(([r0, r1]) => split(cols, pc).forEach(([c0, c1]) => next.push([r0, r1, c0, c1])));
      const old = bands[band]; bands = next;
      const at = Math.max(0, bands.findIndex((b) => old[0] >= b[0] && old[0] < b[1] && old[2] >= b[2] && old[2] < b[3])), open = bands.findIndex((b, j) => !bandDone(j));
      showBand(bandDone(at) && open >= 0 ? open : at);
    }
    upBtn.onclick = () => { sfx.pick(); showBand(band - 1); };
    downBtn.onclick = () => { sfx.pick(); showBand(band + 1); };
    fitters.push(layout); requestAnimationFrame(layout);
    /* stuknięty kafelek mrugnie na wzorze (w lustrze: kafelek po drugiej stronie) */
    function spot(i) {
      const c = cells[lv.mirror ? rowOf(i) * cols + (cols - 1 - i % cols) : i]; if (!c) return;
      c.classList.remove('spot'); void c.offsetWidth; c.classList.add('spot');
    }
    if (was && !lv.mirror) f.instruct('Dokończ mozaikę!', 'Dokończ mozaikę tak jak na wzorze.');
    else f.instruct(lv.mirror ? 'Dokończ drugą połowę, jak w lustrze!' : 'Ułóż mozaikę tak jak na wzorze!',
      lv.mirror ? 'Dokończ drugą połowę obrazka. Ma wyglądać jak w lustrze.' : 'Ułóż mozaikę tak jak na wzorze.');
    function paint(i, strict) {
      const t = tiles[i]; if (!t || t.classList.contains('done') || finished) return;
      if (strict) spot(i);
      if (strict && numbers) { const en = EN.num(target[i] + 1); if (en) speakSeq([{ en }]); else speak(NUM_WORDS[target[i] + 1]); }
      if (pal.index === target[i]) {
        t.classList.add('done', 'pop'); paintBg(t, m.colors[target[i]], m.colors, 18); t.textContent = ''; done++; upd();
        if (spent(target[i])) pal.used(m.colors[target[i]]);
        tone(500 + (done % 8) * 40, 0.06, 'sine', 0, 0.08); if (done % 5 === 0) f.say(pick(PRAISE.small));
        if (done === total) { finished = true; draft.del(lv.id); finishSoon(350, 'mosaic', idx, { kind: 'careful', bonus: mistakes <= 2, mistakes }); }
        else if (bands.length > 1 && bandDone(band)) {
          const b = band, nextBand = bands.findIndex((x, j) => j > b && !bandDone(j)), go = nextBand >= 0 ? nextBand : bands.findIndex((x, j) => !bandDone(j));
          after(() => { if (band !== b || finished) return; dragging = false; activeId = null; showBand(go); f.say('Brawo! Teraz następny kawałek.'); speak('Brawo! Teraz następny kawałek.'); }, 600);
        }
      } else if (strict) {
        mistakes++; sfx.bad(); f.shake(); f.say(lv.mirror ? 'Tu pasuje inny kolor. Spójrz na kafelek po drugiej stronie!' : 'Tu pasuje inny kolor. Zerknij na wzór!');
        const key = m.colors[target[i]];
        scaffold(tries, i, key, pal, f, numbers ? `Ten kafelek ma numer ${NUM_WORDS[target[i] + 1]}. To kolor ${colorName(key)}.` : null);
      }
    }
    const atXY = (x, y) => { const n = document.elementFromPoint(x, y); return n && n.dataset && n.dataset.i !== undefined ? +n.dataset.i : -1; };
    let activeId = null, lastXY = null;
    grid.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!inputOk(e)) return; if (activeId !== null && e.pointerType !== 'pen') return; activeId = e.pointerId; dragging = true; try { grid.releasePointerCapture(e.pointerId); } catch (x) { /* nic */ } lastXY = [e.clientX, e.clientY]; const i = atXY(e.clientX, e.clientY); if (i >= 0) paint(i, true); });
    // Szybki ruch palcem nie przeskakuje kafelków: sprawdzamy też punkty pomiędzy kolejnymi zdarzeniami.
    grid.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== activeId) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e], step = Math.max(6, (tiles[0].clientWidth || 40) / 3);
      for (const ev of (evs.length ? evs : [e])) {
        const [x0, y0] = lastXY || [ev.clientX, ev.clientY], x1 = ev.clientX, y1 = ev.clientY, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
        for (let s = 1; s <= n; s++) { const i = atXY(x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n); if (i >= 0) paint(i, false); }
        lastXY = [x1, y1];
      }
    });
    const stop = (e) => { if (e && e.pointerId !== activeId) return; activeId = null; dragging = false; lastXY = null; if (!finished) keep(); };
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
    f.stage.innerHTML = pictureSVG(sc, { blank: true, ink: ink, sw: 7, auto: auto, sym: sc.colors });
    const svg = f.stage.firstElementChild;
    const was = lv.memory ? null : draft.get(lv.id); // niedokończony obrazek z poprzedniego razu
    const filled = new Set(was ? was.d.filter((k) => sc.map[k] && !auto.has(k)) : []), tries = {}; let mistakes = was ? was.m : 0, peeks = 0, hidden = false, timer = null, finished = false;
    const memSec = settings.memSec || 15;
    const upd = () => { left.querySelector('.big-num').textContent = total - filled.size; f.setProgress(filled.size + ' / ' + total); };
    function showPreview(again) {
      hidden = false; clearTimeout(timer);
      pv.innerHTML = pictureSVG(sc, { cls: 'preview', sym: sc.colors });
      if (lv.memory) {
        const secs = again ? Math.max(5, Math.round(memSec / 2)) : memSec;
        const t = el(`<div class="timebar"><i style="animation-duration:${secs}s"></i></div>`); pv.append(t);
        const b = el(`<button class="wide-btn" style="margin-top:8px;width:100%">Zapamiętał${G('em', 'am')}!</button>`); b.onclick = hidePreview; pv.append(b);
        if (again) f.instruct('Zapamiętaj kolory!', 'Popatrz jeszcze raz i zapamiętaj kolory.'); timer = setTimeout(hidePreview, secs * 1000);
      }
    }
    function hidePreview() {
      hidden = true; clearTimeout(timer);
      pv.innerHTML = '<div class="note">Wzór schowany. Pamiętasz kolory?</div>';
      const b = el('<button class="wide-btn" style="margin-top:8px;width:100%">Podejrzyj</button>');
      b.onclick = () => { peeks++; sfx.pick(); showPreview(true); };
      pv.append(b); f.instruct('Pomaluj z pamięci!', 'Wzór się schował. Pomaluj obrazek z pamięci.');
    }
    const spent = (k) => !pic.parts.some((q) => !auto.has(q.k) && !filled.has(q.k) && sc.map[q.k] === sc.map[k]);
    filled.forEach((k) => { const p = svg.querySelector(`.part[data-k="${k}"]`); if (p) p.setAttribute('fill', svgFill(svg, sc.map[k], sc.colors)); if (spent(k)) pal.used(sc.map[k]); });
    showPreview(); upd();
    if (was) f.instruct('Dokończ obrazek tak jak na wzorze!', 'Dokończ obrazek tak jak na wzorze.');
    else if (!lv.memory) f.instruct('Pomaluj tak jak na wzorze!', 'Pomaluj obrazek tak jak na wzorze.');
    else f.instruct('Zapamiętaj kolory!', `Zapamiętaj kolory. Powiedz je na głos, wtedy łatwiej zapamiętać. Masz ${memSec} sekund.`);
    svg.addEventListener('pointerdown', (e) => {
      const p = e.target.closest && e.target.closest('.part'); if (!p || finished || !inputOk(e)) return;
      if (lv.memory && !hidden) hidePreview();
      const k = p.dataset.k; if (filled.has(k)) return;
      if (sc.map[k] === pal.key) {
        filled.add(k); pour(svg, p, svgFill(svg, pal.key, sc.colors), e); sfx.ok(); upd(); f.say(pick(PRAISE.small));
        if (spent(k)) pal.used(sc.map[k]);
        if (!lv.memory) { if (filled.size === total) draft.del(lv.id); else draft.set(lv.id, [...filled], mistakes); }
        if (filled.size === total) {
          finished = true;
          if (lv.memory) { settings.memSec = peeks === 0 ? Math.max(8, memSec - 2) : Math.min(20, memSec + 2); saveSettings(); }
          finishSoon(400, 'tap', idx, lv.memory ? { kind: 'memory', bonus: peeks === 0, mistakes } : { kind: 'careful', bonus: mistakes <= 2, mistakes });
        }
      } else {
        mistakes++; sfx.bad(); nudge(p); f.say(lv.memory ? 'Nie ten kolor. Pomyśl jeszcze!' : 'Ups, porównaj ze wzorem!');
        scaffold(tries, k, sc.map[k], pal, f);
      }
    });
    cleanup = () => clearTimeout(timer);
  }
  const getInk = (theme) => (skinned() && LOOKS[look()].ink) || ({ warsztat: '#2b2b2b', dzungla: '#17321f', czysty: '#1f2733', wyscig: '#11141c' })[theme] || '#2b2b2b';

  /* narzędzia: grubość pędzla */
  const SIZES = [14, 28, 48];
  function sizeTools(onChange) {
    const box = el('<div class="tools"></div>'); let cur = 1; const btns = [];
    const set = (i) => { cur = i; btns.forEach((x, j) => x.classList.toggle('on', j === i)); onChange(SIZES[i]); };
    SIZES.forEach((w, i) => {
      const b = el(`<button class="tool${i === 1 ? ' on' : ''}" aria-label="Pędzel ${['cienki', 'średni', 'gruby'][i]}"><span class="dot" style="width:${10 + i * 11}px;height:${10 + i * 11}px"></span></button>`);
      b.onclick = () => { sfx.pick(); set(i); };
      btns.push(b); box.append(b);
    });
    return {
      node: box, get index() { return cur; }, set,
      clear: () => btns.forEach((x) => x.classList.remove('on')), mark: () => btns.forEach((x, j) => x.classList.toggle('on', j === cur)),
      pulse: (i) => { const b = btns[i]; b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint'); setTimeout(() => b.classList.remove('hint'), 3200); }
    };
  }

  /* jak trzymać rysik: pokazywane przy pierwszym malowaniu palcem i w panelu rodzica */
  function showGrip(onClose) {
    const pic = el(`<svg class="grip" viewBox="0 0 320 200" aria-hidden="true">
      <rect x="40" y="88" width="250" height="26" rx="13" transform="rotate(-28 160 100)" fill="#ffd23f" stroke="#2b2b2b" stroke-width="5"/>
      <path d="M58 160 L36 182 L66 172 Z" fill="#2b2b2b"/>
      <ellipse cx="108" cy="132" rx="26" ry="18" fill="#f6c9a8" stroke="#2b2b2b" stroke-width="5"/>
      <ellipse cx="138" cy="100" rx="26" ry="18" fill="#f6c9a8" stroke="#2b2b2b" stroke-width="5"/>
      <ellipse cx="96" cy="96" rx="22" ry="16" fill="#f6c9a8" stroke="#2b2b2b" stroke-width="5"/>
      <text x="14" y="34" font-size="24" font-weight="800" fill="#2b2b2b">3 palce,</text>
      <text x="14" y="60" font-size="18" fill="#2b2b2b">jak kredka</text></svg>`);
    notice('Rysik trzymaj jak kredkę: kciukiem, palcem wskazującym i środkowym. Malujesz palcem? Użyj palca wskazującego.', [{ label: 'Rozumiem', primary: true, action: onClose }], pic);
    speak('Rysik trzymaj jak kredkę: kciukiem, palcem wskazującym i środkowym. A jeśli malujesz palcem, użyj palca wskazującego.');
  }

  /* ---------- TRYB 3: malowanie palcem w liniach ---------- */
  function playPaint(lv, idx) {
    const sc = SCHEMES[lv.scheme], pic = PICTURES[sc.pic], [vw, vh] = pic.vb, ink = getInk(lv.theme), S = 2;
    const f = frame('paint', lv, lv.precise ? 'Precyzja' : 'Magiczna krawędź');
    f.side.append(el(`<div class="panel"><div class="panel-title">Wzór</div>${pictureSVG(sc, { cls: 'preview', sym: sc.colors })}</div>`));
    let brush = SIZES[1];
    const tools = el('<div class="panel"><div class="panel-title">Pędzel</div></div>'); const sizes = sizeTools((w) => { brush = w; }); tools.append(sizes.node); f.side.append(tools);
    const slipBox = el('<div class="panel"><div class="note">Wyjechania za linię</div><div class="big-num">0</div></div>'); if (lv.precise) f.side.append(slipBox);
    const pal = palette(f.tray, sc.colors);
    const cv = el(`<canvas class="paintcv" width="${vw * S}" height="${vh * S}" aria-label="Obrazek do malowania"></canvas>`);
    f.stage.append(cv); fit(cv, vw / vh);
    const ctx = cv.getContext('2d'), hit = document.createElement('canvas').getContext('2d');
    const an = analyze(pic), parts = an.parts, LW = an.LW, LH = an.LH;
    const sheet = () => { const c = document.createElement('canvas'); c.width = vw * S; c.height = vh * S; const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; return [c, g]; };
    // layer = farba, tmp = nowy kawałek pociągnięcia, shape = widoczny kształt malowanej części, base = części pod farbą
    const [layer, lg] = sheet(), [tmp, tg] = sheet(), [shape, sg] = sheet(), [base, bg] = sheet();
    const lines = outlineCanvas(pic, ink, S);
    parts.forEach((p, i) => {
      p.key = sc.map[p.k]; p.color = hex(p.key); p.fill = canvasFill(ctx, p.key, sc.colors); p.done = p.auto; p.ratio = 0; p.got = new Uint8Array(LW * LH); p.count = 0;
      p.above = parts.filter((q, j) => j > i && q.box[0] < p.box[2] && q.box[2] > p.box[0] && q.box[1] < p.box[3] && q.box[3] > p.box[1]);
    });
    const todo = parts.filter((p) => !p.auto);
    window.__leonParts = { parts, LW: an.LW, colors: sc.colors }; // podgląd dla testów automatycznych
    /* Płynność z rysikiem: Apple Pencil daje do 240 punktów na sekundę. Zdarzenia tylko dopisują punkty (addSeg),
       a płótno zmienia się raz na klatkę (flush) i tylko tam, gdzie przybyło farby. Nie czytać tu pikseli z płótna
       (getImageData): na iPadzie zatrzymuje to rysowanie, dlatego pokrycie liczy mark(). */
    let runs = [], dirty = null, shapeOf = null;
    const grow = (q, x0, y0, x1, y1) => (q ? [Math.min(q[0], x0), Math.min(q[1], y0), Math.max(q[2], x1), Math.max(q[3], y1)] : [x0, y0, x1, y1]);
    function addSeg(p, x0, y0, x1, y1) {
      let run = runs[runs.length - 1]; const pad = brush / 2 + 3;
      if (!run || run.p !== p || run.w !== brush || run.x !== x0 || run.y !== y0) { run = { p, w: brush, path: new Path2D(), box: null }; run.path.moveTo(x0, y0); runs.push(run); }
      run.path.lineTo(x1, y1); run.x = x1; run.y = y1;
      run.box = grow(run.box, Math.min(x0, x1) - pad, Math.min(y0, y1) - pad, Math.max(x0, x1) + pad, Math.max(y0, y1) + pad);
      mark(p, x0, y0, x1, y1);
    }
    // Zamalowane pola w małej rozdzielczości: pole liczy się, gdy jego środek jest pod pędzlem.
    function mark(p, x0, y0, x1, y1) {
      const k = LW / vw, R = brush / 2 * k, ax = x0 * k - 0.5, ay = y0 * k - 0.5, dx = (x1 - x0) * k, dy = (y1 - y0) * k, len = dx * dx + dy * dy;
      const nx0 = Math.max(0, Math.ceil(Math.min(ax, ax + dx) - R)), nx1 = Math.min(LW - 1, Math.floor(Math.max(ax, ax + dx) + R));
      const ny0 = Math.max(0, Math.ceil(Math.min(ay, ay + dy) - R)), ny1 = Math.min(LH - 1, Math.floor(Math.max(ay, ay + dy) + R));
      for (let y = ny0; y <= ny1; y++) for (let x = nx0; x <= nx1; x++) {
        const n = y * LW + x; if (!p.mask[n] || p.got[n]) continue;
        const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0, ex = x - ax - t * dx, ey = y - ay - t * dy;
        if (ex * ex + ey * ey <= R * R) { p.got[n] = 1; p.count++; }
      }
    }
    const coverage = (p) => (p.area ? p.count / p.area : 1);
    // widoczny kształt części (bez części leżących wyżej), rysowany tylko przy zmianie części
    function useShape(p) {
      if (shapeOf === p) return; shapeOf = p;
      sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, vw, vh); sg.fillStyle = '#000'; sg.fill(p.path, p.rule);
      sg.globalCompositeOperation = 'destination-out'; p.above.forEach((a) => sg.fill(a.path, a.rule));
    }
    // prostokąt w całych jednostkach obrazka, przycięty do kartki
    const area = (q) => { const x = Math.max(0, Math.floor(q[0])), y = Math.max(0, Math.floor(q[1])); return [x, y, Math.min(vw, Math.ceil(q[2])) - x, Math.min(vh, Math.ceil(q[3])) - y]; };
    const copy = (g, img, [x, y, w, h]) => g.drawImage(img, x * S, y * S, w * S, h * S, x, y, w, h);
    function flush() {
      runs.forEach((run) => {
        const q = area(run.box); if (q[2] <= 0 || q[3] <= 0) return;
        useShape(run.p);
        tg.save(); tg.beginPath(); tg.rect(...q); tg.clip(); tg.clearRect(...q);
        tg.strokeStyle = run.p.fill; tg.lineWidth = run.w; tg.stroke(run.path);
        tg.globalCompositeOperation = 'destination-in'; copy(tg, shape, q); tg.restore();
        copy(lg, tmp, q); dirty = grow(dirty, q[0], q[1], q[0] + q[2], q[1] + q[3]);
      });
      runs = [];
    }
    // części pod farbą zmieniają się tylko wtedy, gdy któraś jest skończona
    function drawBase() {
      bg.clearRect(0, 0, vw, vh); parts.forEach((p) => { bg.fillStyle = p.done ? p.fill : '#ffffff'; bg.fill(p.path, p.rule); });
      dirty = [0, 0, vw, vh];
    }
    function draw() {
      flush(); if (!dirty) return;
      const q = area(dirty); dirty = null;
      ctx.setTransform(S, 0, 0, S, 0, 0); ctx.clearRect(...q); copy(ctx, base, q); copy(ctx, layer, q); copy(ctx, lines, q);
    }
    const pt = (e, r = cv.getBoundingClientRect()) => [(e.clientX - r.left) / r.width * vw, (e.clientY - r.top) / r.height * vh];
    // część pod palcem wg widocznego obszaru (maski), a gdy maska nie trafi, wg kształtu
    const kk = LW / vw;
    const partAt = (x, y) => {
      const n = Math.floor(y * kk) * LW + Math.floor(x * kk);
      if (x >= 0 && y >= 0 && x < vw && y < vh) for (let i = parts.length - 1; i >= 0; i--) if (parts[i].mask[n]) return parts[i];
      for (let i = parts.length - 1; i >= 0; i--) if (hit.isPointInPath(parts[i].path, x, y, parts[i].rule)) return parts[i];
      return null;
    };
    const was = draft.get(lv.id); // zamalowane części z poprzedniego razu
    let cur = null, last = null, mistakes = was ? was.m : 0, slips = was ? was.s : 0, streak = 0, outside = false, lastCheck = 0, finished = false;
    const tries = {};
    const upd = () => { const tot = todo.reduce((a, p) => a + (p.done ? 1 : Math.min(p.ratio / p.need, 1)), 0); f.setProgress(Math.round(tot / todo.length * 100) + '%'); };
    function check(p, force) {
      const now = Date.now(); if (!force && now - lastCheck < 140) return; lastCheck = now;
      p.ratio = coverage(p);
      if (p.ratio >= p.need && !p.done) {
        p.done = true; drawBase(); if (cur === p) cur = null; streak = 0; sfx.ok(); f.say('Super, zamalowane!');
        if (todo.every((x) => x.done || x.key !== p.key)) pal.used(p.key);
        if (todo.every((x) => x.done)) draft.del(lv.id); else draft.set(lv.id, todo.filter((x) => x.done).map((x) => x.k), mistakes, slips);
        if (todo.every((x) => x.done) && !finished) {
          finished = true;
          finishSoon(450, 'paint', idx, lv.precise ? { kind: 'precise', bonus: slips <= 2, mistakes: mistakes + slips } : { kind: 'careful', bonus: mistakes <= 2, mistakes });
        }
      }
      upd();
    }
    if (was) {
      todo.forEach((p) => { if (was.d.includes(p.k)) { p.done = true; p.ratio = 1; } });
      todo.forEach((p) => { if (todo.every((x) => x.done || x.key !== p.key)) pal.used(p.key); });
      if (lv.precise) slipBox.querySelector('.big-num').textContent = slips;
    }
    upd(); drawBase(); draw();
    f.instruct(lv.precise ? 'Maluj powoli i trzymaj się w liniach!' : 'Zamaluj palcem każdą część obrazka!',
      (lv.precise ? 'Maluj powoli i nie wyjeżdżaj za linie.' : 'Zamaluj palcem każdą część, tak jak na wzorze.') + ' Maluj od lewej do prawej, z góry na dół.');
    // podpowiedź kierunku na największej części: od lewej do prawej, z góry na dół
    const showDirection = () => {
      const big = todo.filter((p) => !p.done).sort((a, b) => b.area - a.area)[0]; if (!big || !cv.clientWidth) return;
      const sx = cv.clientWidth / vw, sy = cv.clientHeight / vh, ox = cv.offsetLeft, oy = cv.offsetTop;
      const [x0, y0, x1, y1] = big.box, w = (x1 - x0) * sx, h = (y1 - y0) * sy;
      // osobne kreski od lewej do prawej (bez ukośnych powrotów), rysowane po kolei
      const n = Math.max(2, Math.min(4, Math.round(h / 45))), dd = Array.from({ length: n }, (v, i) => { const y = 10 + i * (80 / (n - 1)); return `M8 ${y} L92 ${y}`; }).join(' ');
      const hint = el(`<svg class="dir-hint" viewBox="0 0 100 100" preserveAspectRatio="none" style="left:${ox + x0 * sx}px;top:${oy + y0 * sy}px;width:${w}px;height:${h}px"><path d="${dd}" pathLength="100"/></svg>`);
      f.stage.append(hint); setTimeout(() => hint.remove(), 5200);
    };
    const go = () => after(showDirection, 120);
    if (!settings.gripShown) { settings.gripShown = true; saveSettings(); showGrip(() => { speak(f.lastSpoken); go(); }); } else go();
    let rafId = 0, activeId = null, activeType = '';
    const drawSoon = () => { if (!rafId) rafId = requestAnimationFrame(() => { rafId = 0; draw(); }); };
    // Jedno pociągnięcie może przejść przez kilka części w tym samym kolorze (np. oba koła),
    // a po zamalowaniu części palec od razu maluje następną. W "precyzji" nowa część zaczyna się
    // dopiero, gdy poprzednia jest skończona. Farba nigdy nie wychodzi za linię.
    const canTake = (q) => q && !q.done && q.key === pal.key;
    hoverRing(f.stage, cv, vw, () => brush);
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (finished || !inputOk(e)) return;
      if (activeId !== null) { if (e.pointerType === 'pen') { activeId = null; cur = null; } else return; } // drugi palec lub dłoń są ignorowane, rysik przejmuje
      activeType = e.pointerType;
      const [x, y] = pt(e), p = partAt(x, y);
      if (p && !p.done && p.key !== pal.key) { mistakes++; sfx.bad(); f.shake(); f.say('Inny kolor! Zerknij na wzór.'); scaffold(tries, p.k, p.key, pal, f); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* nic */ }
      activeId = e.pointerId; cur = canTake(p) ? p : null; last = [x, y]; outside = false;
      if (cur) { addSeg(cur, x, y, x + 0.1, y); drawSoon(); }
    });
    cv.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeId) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e], r = cv.getBoundingClientRect();
      for (const ev of (evs.length ? evs : [e])) {
        const [x, y] = pt(ev, r);
        if (!cur || !lv.precise) {
          const q = partAt(x, y);
          if (q !== cur && canTake(q)) { if (cur) check(cur, true); cur = q; outside = false; last = [x, y]; }
        }
        const p = cur; if (!p) { last = [x, y]; continue; }
        if (lv.precise) {
          // Ruch nie jest przerywany: farba i tak nie wyjdzie za linię, liczymy tylko wyjechanie.
          const out = partAt(x, y) !== p;
          if (out && !outside) {
            slips++; streak++; slipBox.querySelector('.big-num').textContent = slips; sfx.soft(); f.say('Ups, za linią. Wróć do środka!');
            if (streak >= 3) { streak = 0; if (sizes.index < 2) { sizes.pulse(2); f.say('Weź grubszy pędzel, będzie łatwiej!'); speak('Może weźmiesz grubszy pędzel? Będzie łatwiej.'); } }
          }
          outside = out;
        }
        addSeg(p, last[0], last[1], x, y); last = [x, y];
      }
      if (cur) check(cur, false); drawSoon();
    });
    const end = (e) => { if (e.pointerId !== activeId) return; activeId = null; outside = false; if (cur) { const p = cur; cur = null; check(p, true); drawSoon(); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
  }

  /* ---------- TRYB 4: swobodne malowanie ---------- */
  /* resume: rysunek z galerii ({ id, layer }), który Leon chce dokończyć */
  function playFree(lv, idx, resume) {
    const sc = lv.blank ? null : SCHEMES[lv.scheme], pic = sc ? PICTURES[sc.pic] : { vb: [600, 400], parts: [], decor: [] }, [vw, vh] = pic.vb, ink = getInk(lv.theme), S = 2;
    const f = frame('free', lv, 'Bez zasad');
    let brush = SIZES[1], tool = 'brush';
    const tp = el('<div class="panel"><div class="panel-title">Pędzel</div></div>');
    const sizes = sizeTools((w) => { brush = w; if (tool !== 'eraser') setTool('brush'); }); tp.append(sizes.node);
    const row = el(`<div class="tools"><button class="tool" data-t="eraser" aria-label="Gumka">${IC.eraser}</button><button class="tool" data-t="undo" aria-label="Cofnij">${IC.undo}</button><button class="tool" data-t="clear" aria-label="Wyczyść">${IC.trash}</button></div>`);
    tp.append(row);
    const sp = el(`<div class="panel"><div class="panel-title">Pieczątki</div><div class="tools"><button class="tool" data-t="star" aria-label="Gwiazdka">${IC.star}</button><button class="tool" data-t="paw" aria-label="Łapa dinozaura">${IC.paw}</button><button class="tool" data-t="heart" aria-label="Serce">${IC.heart}</button><button class="tool pic" data-t="auto" aria-label="Auto">${pictureSVG(SCHEMES.auto1)}</button><button class="tool pic" data-t="dino" aria-label="Dinozaur">${pictureSVG(SCHEMES.stego1, { skip: ['egg', 'eggspots'] })}</button></div></div>`);
    const doneBtn = el('<button class="wide-btn">Gotowe! Zapisz</button>');
    f.side.append(tp, sp, doneBtn);
    const pal = palette(f.tray, FREE_COLORS, false, () => { if (tool === 'eraser') setTool('brush'); });
    const paper = el(`<div class="paper"><canvas class="paint" width="${vw * S}" height="${vh * S}" aria-label="Płótno"></canvas><canvas class="lines" width="${vw * S}" height="${vh * S}"></canvas></div>`);
    f.stage.append(paper); fit(paper, vw / vh);
    const cv = paper.querySelector('.paint'), g = cv.getContext('2d', { willReadFrequently: true }), lcv = paper.querySelector('.lines'), lg = lcv.getContext('2d');
    lg.drawImage(outlineCanvas(pic, ink, S), 0, 0);
    g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    if (resume) { const im = new Image(); im.onload = () => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(im, 0, 0, cv.width, cv.height); g.restore(); }; im.src = resume.layer; }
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
      else if (kind === 'auto' || kind === 'dino') {
        // cały obrazek, a jego główna część w wybranym kolorze
        const sc2 = kind === 'auto' ? SCHEMES.auto1 : SCHEMES.stego1, p2 = PICTURES[sc2.pic], k = r * 4.4 / p2.vb[0];
        g.save(); g.translate(x - p2.vb[0] * k / 2, y - p2.vb[1] * k / 2); g.scale(k, k); g.lineWidth = 9; g.strokeStyle = ink;
        p2.parts.filter((p) => !/^egg/.test(p.k)).forEach((p) => { const d = new Path2D(p.d); g.fillStyle = p.k === 'body' ? col : hex(sc2.map[p.k]); g.fill(d, p.rule || 'nonzero'); g.stroke(d); });
        g.fillStyle = ink; p2.decor.forEach((d) => { g.beginPath(); g.arc(d[0], d[1], d[2], 0, 7); g.fill(); });
        g.restore();
      } else { g.ellipse(x, y + r * 0.3, r * 0.65, r * 0.55, 0, 0, 7); g.fill(); [[-0.7, -0.4], [0, -0.8], [0.7, -0.4]].forEach((o) => { g.beginPath(); g.arc(x + o[0] * r, y + o[1] * r, r * 0.28, 0, 7); g.fill(); }); }
    }
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * vw, (e.clientY - r.top) / r.height * vh]; };
    // Linia jest wygładzana (krzywe przez środki odcinków), a rysik Apple Pencil maluje grubiej przy mocniejszym nacisku.
    let last = null, mid = null, activeId = null, activeType = '', touched = false, width = brush, erasing = false;
    const widthFor = (ev) => {
      const base = erasing ? brush * 1.6 : brush;
      if (ev.pointerType !== 'pen' || !(ev.pressure > 0)) return base;
      return width = width * 0.7 + base * (0.55 + ev.pressure * 0.9) * 0.3; // łagodne zmiany grubości
    };
    hoverRing(f.stage, cv, vw, (e) => (tool === 'eraser' || eraserTip(e)) ? brush * 1.6 : (tool === 'brush' ? brush : (16 + brush * 0.6) * 2));
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (!inputOk(e)) return;
      if (activeId !== null) {
        // rysik przejmuje malowanie od dłoni: ślad dłoni znika
        if (e.pointerType === 'pen') { if (activeType !== 'pen' && hist.length) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(hist.pop(), 0, 0); g.restore(); } activeId = null; last = null; }
        else return; // drugi palec lub dłoń są ignorowane
      }
      const [x, y] = pt(e); snap(); touched = true; erasing = tool === 'eraser' || eraserTip(e);
      if (!erasing && tool !== 'brush' && tool !== 'eraser') { stamp(tool, x, y, hex(pal.key)); sfx.ok(); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* nic */ }
      activeType = e.pointerType;
      g.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
      width = erasing ? brush * 1.6 : brush;
      g.strokeStyle = hex(pal.key); g.lineWidth = widthFor(e);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.1, y); g.stroke(); last = [x, y]; mid = [x, y]; activeId = e.pointerId;
    });
    cv.addEventListener('pointermove', (e) => {
      if (!last || e.pointerId !== activeId) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const [x, y] = pt(ev); if (Math.hypot(x - last[0], y - last[1]) < 0.8) continue;
        const m = [(last[0] + x) / 2, (last[1] + y) / 2];
        g.lineWidth = widthFor(ev); g.beginPath(); g.moveTo(mid[0], mid[1]); g.quadraticCurveTo(last[0], last[1], m[0], m[1]); g.stroke();
        mid = m; last = [x, y];
      }
    });
    const end = (e) => {
      if (e.pointerId !== activeId) return; activeId = null;
      if (last && mid) { g.beginPath(); g.moveTo(mid[0], mid[1]); g.lineTo(last[0], last[1]); g.stroke(); }
      last = null; mid = null;
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
    // Obrazek trafia do galerii "Moje obrazki" (tylko na tym urządzeniu): po „Gotowe!”, a gdy Leon wyjdzie strzałką, zapisuje się sam.
    let saved = false;
    const empty = () => !touched || !new Uint32Array(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data.buffer).some((v) => v !== 0);
    const store = () => {
      const out = document.createElement('canvas'); out.width = vw; out.height = vh; const o = out.getContext('2d');
      o.fillStyle = '#ffffff'; o.fillRect(0, 0, vw, vh); o.drawImage(cv, 0, 0, vw, vh); o.drawImage(lcv, 0, 0, vw, vh);
      saved = true;
      const rec = { img: out.toDataURL('image/jpeg', 0.82), name: levelName(lv), level: lv.id, layer: cv.toDataURL('image/png') };
      if (resume) return gallery.put(Object.assign({ id: resume.id }, rec));
      return gallery.add(rec).then(() => noteDay(0, 0, 1));
    };
    doneBtn.onclick = () => {
      if (saved) return;
      if (resume && !touched) { showGallery(); return; } // nic nowego: rysunek już jest w galerii
      if (empty()) { sfx.soft(); const t = 'Tu jeszcze nic nie ma. Namaluj coś, a potem stuknij Gotowe.'; f.say(t); speak(t); return; }
      const id = screenId;
      const end2 = (ok) => { if (id === screenId) finish('free', idx, {
        free: true, text: `Piękny obrazek, ${KID.name}!`,
        say: ok ? `Piękny obrazek, ${KID.name}! Jest już w Twoich obrazkach. Opowiesz tacie, co namalował${G('eś', 'aś')}?` : `Piękny obrazek, ${KID.name}! Opowiesz tacie, co namalował${G('eś', 'aś')}?`,
        extraBtn: ok ? ['Moje obrazki', showGallery] : null
      }); };
      store().then(() => end2(true)).catch(() => end2(false));
    };
    cleanup = () => {
      if (saved || empty()) return;
      const nextScreen = screenId + 1;
      store().then(() => { if (screenId === nextScreen) speak('Twój obrazek jest zapisany.'); }).catch(() => {});
    };
    f.setProgress('Zabawa'); setTool('brush'); f.instruct(resume ? 'Dokończ swój rysunek!' : 'Maluj, jak chcesz!');
  }

  /* ---------- Moje obrazki ---------- */
  /* Obrazek jako plik. Na iPadzie okno udostępniania ma „Zachowaj obraz” (do Zdjęć) i „Drukuj”. */
  function pictureFile(it) {
    const [head, data] = it.img.split(','), bin = atob(data), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new File([a], `leon-${dayKey(it.date)}.jpg`, { type: head.match(/:(.*?);/)[1] });
  }
  const shareable = (it) => { try { return !!(navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [pictureFile(it)] })); } catch (e) { return false; } };
  function savePicture(it, share) {
    const file = pictureFile(it);
    if (share) { navigator.share({ files: [file] }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function printPicture(it) {
    const p = el('<img class="print-only" alt="">'); p.onload = () => { window.print(); setTimeout(() => p.remove(), 1000); }; p.src = it.img; document.body.append(p);
  }
  // Usuwanie jest tylko dla rodzica: ten sam ekran otwarty z panelu rodzica.
  function showGallery(parent) {
    parent = parent === true;
    const s = el('<div class="screen"></div>');
    s.append(bar(parent ? 'Zapisane obrazki' : 'Moje obrazki', parent ? showParent : showMenu));
    const list = el('<div class="levels gallery"></div>'); s.append(list);
    show(s, 'warsztat');
    gallery.all().then((items) => {
      if (!items.length) { list.append(el('<div class="empty-note">Tu pojawią się Twoje obrazki. Namaluj coś w „Wolnym malowaniu” i stuknij „Gotowe!”.</div>')); return; }
      // najpierw rysunki, a pod nimi znaki napisane w „Teraz sam”
      const drawn = items.filter((it) => !it.solo), wrote = items.filter((it) => it.solo);
      drawn.concat(wrote).forEach((it) => {
        if (it === wrote[0]) list.append(el('<h2 class="topic">Moje pisanie</h2>'));
        const c = el(`<button class="level-card pic-card"><img alt=""><div class="level-tag"></div></button>`);
        c.querySelector('img').src = it.img;
        c.querySelector('.level-tag').textContent = new Date(it.date).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
        c.onclick = () => {
          sfx.pick();
          const big = el('<img class="pic-big" alt="">'); big.src = it.img;
          const at = LEVELS.free.findIndex((l) => l.id === it.level), btns = [{ label: 'Zamknij', primary: parent || at < 0 }];
          if (parent) {
            // zapis i druk są u rodzica: okno udostępniania prowadzi poza grę
            const share = shareable(it); btns.push({ label: share ? 'Zapisz lub wydrukuj' : 'Zapisz', action: () => savePicture(it, share) });
            if (!share) btns.push({ label: 'Wydrukuj', action: () => printPicture(it) });
            btns.push({ label: 'Usuń', action: () => notice('Usunąć ten obrazek? Tego nie da się cofnąć.', [{ label: 'Nie', primary: true }, { label: 'Tak, usuń', action: () => gallery.del(it.id).then(() => showGallery(true)) }]) });
          } else if (at >= 0 && it.layer) btns.unshift({ label: 'Dokończ', primary: true, action: () => play('free', at, { id: it.id, layer: it.layer }) });
          notice(it.name || 'Mój obrazek', btns, big);
          if (!parent) speak(it.solo ? `To napisał${G('eś', 'aś')} ${G('sam', 'sama')}, ${KID.name}!` : `Opowiedz, co tu namalował${G('eś', 'aś')}!`);
        };
        list.append(c);
      });
    }).catch(() => list.append(el('<div class="empty-note">Galeria nie działa w tej przeglądarce.</div>')));
  }

  /* ---------- strona startowa: imię, forma i poziom trudności (dla rodzica) ----------
     Pokazuje się przy pierwszym uruchomieniu i po wyczyszczeniu danych; edit = otwarta z panelu rodzica. */
  const DIFFS = [
    { name: 'Łatwy', age: '3–4 lata', desc: 'Duże części, mało kolorów, szybka podpowiedź. Liczenie do 5.' },
    { name: 'Średni', age: '5–6 lat', desc: 'Więcej części, malowanie z pamięci, litery i krótkie słowa. Liczby do 10.' },
    { name: 'Trudny', age: '7 lat i więcej', desc: 'Wszystko: duże mozaiki, małe części, trudniejsze głoski. Liczby do 20.' }
  ];
  const AREAS = [['paint', 'Malowanie'], ['write', 'Pisanie'], ['think', 'Liczenie i słuchanie']];
  const MEM_SEC = [20, 15, 12]; // czas patrzenia na wzór na początek; potem gra dopasowuje go sama
  function resetAll() {
    const wipe = () => { try { Object.keys(localStorage).filter((k) => k.startsWith('leon-')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* tryb prywatny */ } location.reload(); };
    Promise.race([Promise.all([gallery.clear(), DAD.clear()].map((x) => x.catch(() => {}))), new Promise((ok) => setTimeout(ok, 2000))]).then(wipe);
  }
  function showSetup(edit) {
    edit = edit === true;
    const st = { girl: edit ? KID.girl : null, diff: edit ? Object.assign({}, settings.diff) : null };
    const s = el('<div class="screen setup"></div>');
    if (edit) s.append(bar('Imię i poziom', showParent));
    const box = el(`<form class="scroll setup-box" novalidate>
      ${edit ? '' : '<h1>Dla kogo jest ta gra?</h1><p class="setup-sub">Tę stronę wypełnia rodzic. Wszystko można później zmienić w panelu rodzica.</p>'}
      <section class="psec" data-s="name"><h2><label for="kid-name">Imię dziecka</label></h2><div class="setup-row"><input id="kid-name" type="text" maxlength="14" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Wpisz imię"><button type="button" class="icon-btn ear" aria-label="Posłuchaj, jak lektor mówi imię">${IC.speaker}</button></div></section>
      <section class="psec" data-s="girl"><h2>Jak lektor ma mówić?</h2><div class="setup-row"></div></section>
      <section class="psec" data-s="diff"><h2>Poziom trudności</h2><div class="setup-cards"></div><div class="setup-areas"></div></section>
      <div class="setup-end"><p class="setup-msg" role="status"></p><button type="submit" class="setup-go">${edit ? 'Zapisz' : 'Zaczynamy!'}</button></div>
      ${edit ? '<p class="setup-sub">Gwiazdki i obrazki zostają. Dla innego dziecka użyj w panelu „Wyczyść wszystko i zacznij od nowa”.</p>' : `<p class="setup-sub">Imię i postępy zostają tylko na tym urządzeniu.${platformName() === 'ios' && !standalone() ? ' Najpierw dodaj grę do ekranu początkowego (Udostępnij, „Do ekranu początkowego”) i tam wpisz imię, bo ikona ma osobny zapis.' : ''}</p>`}
    </form>`);
    s.append(box);
    const q = (x) => box.querySelector(x), name = q('#kid-name'), msg = q('.setup-msg'), val = () => cleanName(name.value).trim();
    if (edit) name.value = KID.name;
    const mark = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
    const ok = () => { msg.textContent = ''; box.querySelectorAll('.missing').forEach((x) => x.classList.remove('missing')); };
    name.oninput = ok;
    name.onblur = () => { name.value = val(); window.scrollTo(0, 0); }; // Safari zostawia stronę przesuniętą po schowaniu klawiatury
    q('.ear').onclick = () => { sfx.pick(); speak(val() ? `Cześć, ${val()}!` : 'Wpisz imię dziecka.', { force: true }); };
    const forms = [[false, 'Zrobiłeś to!', 'do chłopca'], [true, 'Zrobiłaś to!', 'do dziewczynki']].map(([v, t, d]) => {
      const b = el(`<button type="button" class="setup-pick"><b>„${t}”</b><span>${d}</span></button>`);
      b.onclick = () => { sfx.pick(); st.girl = v; forms.forEach((f) => f.upd()); ok(); }; q('[data-s="girl"] .setup-row').append(b);
      const upd = () => mark(b, st.girl === v); upd(); return { upd };
    });
    const cards = DIFFS.map((d, i) => {
      const b = el(`<button type="button" class="setup-pick setup-card"><span class="setup-lv" aria-hidden="true">${IC.star.repeat(i + 1)}</span><b>${d.name}</b><span class="setup-age">${d.age}</span><span>${d.desc}</span></button>`);
      b.onclick = () => { sfx.pick(); st.diff = { paint: i + 1, write: i + 1, think: i + 1 }; upd(); ok(); }; q('.setup-cards').append(b); return b;
    });
    const areas = q('.setup-areas');
    function upd() {
      const v = st.diff && Object.values(st.diff), one = v && v.every((x) => x === v[0]) ? v[0] : 0;
      cards.forEach((b, i) => mark(b, one === i + 1));
      areas.replaceChildren(); if (!st.diff) return;
      AREAS.forEach(([k, label]) => {
        const r = el('<div class="setup-area" role="group"><span></span></div>'); r.firstChild.textContent = label; r.setAttribute('aria-label', label);
        DIFFS.forEach((d, i) => { const b = el(`<button type="button" class="pill-btn">${d.name}</button>`); mark(b, st.diff[k] === i + 1); b.onclick = () => { sfx.pick(); st.diff[k] = i + 1; upd(); }; r.append(b); });
        areas.append(r);
      });
    }
    upd();
    box.onsubmit = (e) => {
      e.preventDefault();
      const miss = !val() ? ['name', 'Wpisz imię dziecka.'] : st.girl === null ? ['girl', 'Wybierz, jak lektor ma mówić.'] : !st.diff ? ['diff', 'Wybierz poziom trudności.'] : null;
      if (miss) { sfx.soft(); ok(); msg.textContent = miss[1]; const x = q(`[data-s="${miss[0]}"]`); x.classList.add('missing'); x.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (miss[0] === 'name') name.focus(); return; }
      const was = edit ? settings.diff : {};
      if (was.paint !== st.diff.paint) settings.memSec = MEM_SEC[st.diff.paint - 1];
      if (was.think !== st.diff.think) settings.maxNum = st.diff.think === 3 ? 20 : 10;
      settings.name = val(); settings.girl = st.girl; settings.diff = st.diff; saveSettings(); sfx.win();
      if (load('leon-ustawienia', {}).name !== settings.name) { Object.assign(KID, { ready: true, name: settings.name, girl: st.girl }); showMenu(); return; } // przeglądarka nic nie zapisuje: gramy bez przeładowania
      setTimeout(() => location.reload(), 350);
    };
    show(s, 'czysty');
  }

  /* ---------- panel rodzica ---------- */
  function showParent() {
    endGame();
    const s = el('<div class="screen"></div>');
    s.append(bar('Panel rodzica', showMenu));
    const box = el('<div class="scroll parent"></div>'); s.append(box);
    const d = dayStats(), mins = sess ? Math.round((sess.last - sess.start) / 60e3) : 0;
    const sec = (title) => { const x = el('<section class="psec"><h2></h2></section>'); x.querySelector('h2').textContent = title; box.append(x); return x; };
    const choice = (parent, label, opts, get, set) => {
      const r = el('<div class="prow"><div class="plabel"></div><div class="pbtns"></div></div>'); r.querySelector('.plabel').textContent = label;
      opts.forEach(([v, t]) => { const b = el('<button class="pill-btn"></button>'); b.textContent = t; b.classList.toggle('on', get() === v); b.onclick = () => { sfx.pick(); set(v); saveSettings(); r.querySelectorAll('button').forEach((x, i) => x.classList.toggle('on', opts[i][0] === v)); }; r.querySelector('.pbtns').append(b); });
      parent.append(r);
    };
    const s1 = sec('Dzisiaj');
    s1.append(el(`<div class="prow"><div>Ukończone poziomy: <b>${d.levels}</b> · gwiazdki: <b>${d.stars}</b> · obrazki: <b>${d.pictures}</b> · obecna sesja: <b>${mins} min</b></div></div>`));
    // ostatnie 7 dni: czas, ukończone i przerwane poziomy, a niżej poziomy, w których potrzebne były podpowiedzi
    const s7 = sec('Ostatnie 7 dni'), st7 = stats(), sum7 = {};
    Object.keys(st7.days).filter((k) => k > dayKey(Date.now() - 7 * DAY)).forEach((k) => Object.entries(st7.days[k]).forEach(([m, x]) => { const y = sum7[m] = sum7[m] || { s: 0, d: 0, u: 0 }; y.s += x.s; y.d += x.d; y.u += x.u; }));
    const rows7 = MODES.filter((m) => sum7[m.id]).sort((x, y) => sum7[y.id].s - sum7[x.id].s), most = rows7.length ? Math.max(1, sum7[rows7[0].id].s) : 1;
    if (!rows7.length) s7.append(el(`<div class="prow"><div>Tu pojawi się, w co ${KID.name} gra najchętniej i gdzie potrzebuje podpowiedzi. Zagrajcie w kilka poziomów.</div></div>`));
    else {
      const t7 = el('<table class="ptable stats"><tr><th>Tryb</th><th>Czas gry</th><th>Ukończone</th><th>Przerwane</th></tr></table>');
      rows7.forEach((m) => { const x = sum7[m.id], mn = Math.round(x.s / 60), tr = el(`<tr><td></td><td><span class="tbar"><i style="width:${Math.round(x.s / most * 100)}%"></i></span> ${mn < 1 ? 'poniżej 1' : mn} min</td><td>${x.d}</td><td>${x.u}</td></tr>`); tr.firstChild.textContent = m.name; t7.append(tr); });
      s7.append(t7);
      const hard = Object.entries(st7.help).filter(([, h]) => h.h > 0 && MODES.some((m) => m.id === h.m)).sort(([, x], [, y]) => y.h - x.h || y.t - x.t).slice(0, 6);
      const box7 = el(`<div class="prow"><div class="plabel">Gdzie ${KID.name} potrzebował${G('', 'a')} podpowiedzi (ostatnie 30 dni)</div><ul class="phelp"></ul></div>`);
      hard.forEach(([id, h]) => { const lv = LEVELS[h.m].find((l) => l.id === id); if (!lv) return; const li = el('<li></li>'); li.textContent = `${MODES.find((m) => m.id === h.m).name}: ${levelName(lv)} (${h.h} z ${h.n} ${h.n === 1 ? 'ukończenia' : 'ukończeń'})`; box7.querySelector('ul').append(li); });
      if (!hard.length) box7.querySelector('ul').replaceWith(el('<div>Na razie nigdzie.</div>'));
      s7.append(box7);
    }
    const sk = sec('Dziecko i poziom trudności');
    const kr = el('<div class="prow"><div></div><div class="pbtns"></div></div>'), same = new Set(Object.values(settings.diff)).size === 1;
    kr.firstChild.textContent = `${KID.name}, mówimy „${G('zrobiłeś', 'zrobiłaś')}”. ` + (same ? `Poziom: ${DIFFS[settings.diff.paint - 1].name.toLowerCase()}.` : AREAS.map(([k, n]) => `${n}: ${DIFFS[settings.diff[k] - 1].name.toLowerCase()}`).join(', ') + '.');
    const kb = el('<button class="pill-btn">Zmień imię lub poziom</button>'); kb.onclick = () => { sfx.pick(); showSetup(true); }; kr.lastChild.append(kb); sk.append(kr);
    const s2 = sec('Postępy w trybach');
    const tbl = el('<table class="ptable"><tr><th>Tryb</th><th>Ukończone poziomy</th><th>Gwiazdki</th></tr></table>');
    MODES.filter((m) => m.id !== 'free').forEach((m) => {
      const ids = visible(m.id), doneN = ids.filter((i) => progress[LEVELS[m.id][i].id]).length, st = ids.reduce((a, i) => a + (progress[LEVELS[m.id][i].id] || 0), 0);
      const tr = el(`<tr><td></td><td>${doneN} / ${ids.length}</td><td>${st} / ${ids.length * 3}</td></tr>`); tr.firstChild.textContent = m.name; tbl.append(tr);
    });
    s2.append(tbl);
    const s3 = sec('Ustawienia zabawy');
    choice(s3, 'Wygląd gry (można go też zmienić w menu)', Object.keys(LOOKS).map((k) => [k, LOOKS[k].name]), look, (v) => { settings.look = v; setTimeout(showParent, 0); });
    choice(s3, 'Lektor (bez niego dziecko, które nie czyta, nie usłyszy poleceń, a „Słuchaj i maluj” i angielski są nieme)', [[true, 'Włączony'], [false, 'Wyłączony']], () => settings.voice, (v) => { settings.voice = v; if (v) speak(`Cześć, ${KID.name}!`); else silence(); });
    choice(s3, 'Polski głos (nagrany pobiera się raz, potem działa bez internetu)', [['auto', 'Sam dobierz'], ['ola', 'Ola'], ['tomek', 'Tomek'], ['system', 'Z urządzenia']], () => settings.plVoice, (v) => { settings.plVoice = v; Promise.resolve(recorded.load()).then(() => speak(`Cześć, ${KID.name}!`)); });
    choice(s3, 'Długość zabawy (potem dinozaur proponuje przerwę)', [[0, 'Bez limitu'], [15, '15 min'], [20, '20 min'], [30, '30 min']], () => settings.sessionMin, (v) => { settings.sessionMin = v; });
    choice(s3, 'Kolory ze znakami (pomoc przy słabszym rozróżnianiu barw)', [[false, 'Wyłączone'], [true, 'Włączone']], () => settings.symbols, (v) => { settings.symbols = v; });
    choice(s3, 'Liczby w trybach „Cyfry i liczby” oraz „Rytmy i liczenie”', [[10, 'Do 10'], [20, 'Do 20']], () => settings.maxNum, (v) => { settings.maxNum = v; });
    const s4 = sec('Widoczne tryby');
    const mr = el('<div class="pbtns wrap"></div>'); s4.append(mr);
    MODES.forEach((m) => {
      const b = el('<button class="pill-btn"></button>'); b.textContent = m.name;
      const upd = () => b.classList.toggle('on', modeOn(m)); upd();
      b.onclick = () => {
        sfx.pick();
        if (modeOn(m)) { if (MODES.filter(modeOn).length > 1) settings.modesOff.push(m.id); } else settings.modesOff = settings.modesOff.filter((x) => x !== m.id);
        saveSettings(); upd();
      };
      mr.append(b);
    });
    PANEL.forEach((fn) => fn(sec, choice));
    const s6 = sec('To urządzenie');
    const how = el('<div class="prow"><div class="plabel"></div></div>'); how.querySelector('.plabel').textContent = standalone() ? 'Gra jest zainstalowana i działa jak aplikacja, także bez internetu.' : INSTALL_HOW[platformName()]; s6.append(how);
    if (installEvt && !standalone()) {
      const ib = el('<button class="pill-btn on">Zainstaluj grę na tym urządzeniu</button>');
      ib.onclick = () => { sfx.pick(); const ev = installEvt; installEvt = null; ev.prompt(); (ev.userChoice || Promise.resolve()).then(() => ib.remove()).catch(() => {}); };
      s6.append(ib);
    }
    s6.append(el('<div class="prow"><div>Można grać palcem, rysikiem (Apple Pencil, rysiki do Androida i Windows) albo myszką. Gdy rysik jest w użyciu, dotyk dłoni nie maluje. Gumka na końcu rysika ściera w „Wolnym malowaniu”.</div></div>'));
    const s5 = sec('Inne');
    const other = el('<div class="pbtns wrap"></div>'); s5.append(other);
    const btn = (t, fn) => { const b = el('<button class="pill-btn"></button>'); b.textContent = t; b.onclick = () => { sfx.pick(); fn(); }; other.append(b); };
    btn('Pokaż, jak trzymać rysik', () => showGrip());
    btn('Podsumowanie dnia', showSummary);
    btn('Wyczyść gwiazdki', () => notice('Usunąć wszystkie zdobyte gwiazdki i zacząć od nowa? Tego nie da się cofnąć.', [
      { label: 'Nie', primary: true },
      { label: 'Tak, wyczyść', action: () => { Object.keys(progress).forEach((k) => delete progress[k]); save('leon-postepy', progress); notice('Gotowe! Postępy zostały wyczyszczone.'); } }
    ]));
    btn('Obrazki: zapisz, wydrukuj, usuń', () => showGallery(true));
    btn('Usuń wszystkie obrazki', () => notice('Usunąć wszystkie obrazki z galerii? Tego nie da się cofnąć.', [
      { label: 'Nie', primary: true },
      { label: 'Tak, usuń', action: () => gallery.clear().then(() => notice('Galeria jest pusta.')).catch(() => {}) }
    ]));
    btn('Wyczyść wszystko i zacznij od nowa', () => notice('Usunąć wszystko: imię, ustawienia, gwiazdki, obrazki, nagrania głosu taty i postępy w angielskim? Gra zacznie się od strony startowej, jak nowa. Tego nie da się cofnąć.', [
      { label: 'Nie', primary: true }, { label: 'Tak, usuń wszystko', action: resetAll }
    ]));
    box.append(el('<p class="pnote">Wszystko zapisuje się tylko na tym urządzeniu. Gra nie wysyła żadnych danych.</p>'));
    show(s, 'czysty');
  }

  /* ---------- wspólne narzędzia dla trybów w osobnych plikach ---------- */
  window.Leon = {
    el, hex, inkFor, pick, shuffle, colorName, speak, speakList, voiceOn, sfx, tone, IC, frame, palette, scaffold, finish, finishSoon, award, after, fit, pour, nudge, inputOk,
    settings, pictureSVG, svgFill, paintBg, analyze, getInk, starsHTML,
    speakSeq, dad: DAD, audio: () => { unlock(); return actx; }, notice, enVoice, voicesEn: () => { loadVoices(); return voicesEn.slice(); }, EN, load, save, saveSettings,
    stars: (id) => progress[id] || 0, today,
    register: (id, fn) => { PLAYERS[id] = fn; },
    screen: (id, fn) => { SCREENS[id] = fn; }, thumb: (id, fn) => { THUMBS[id] = fn; }, panel: (fn) => { PANEL.push(fn); },
    showParent, showSetup, levelDiff, levelOn, showNode: (node, theme) => show(node, theme),
    onLeave: (fn) => { const prev = cleanup; cleanup = () => { fn(); if (prev) prev(); }; },
    stats, endGame, draft, gallery, levelName, world: WORLD, lastPaint, modeIcon, bar, svgIcon, moveSound, confetti,
    clearStars: (id) => { delete progress[id]; save('leon-postepy', progress); },
    daySay, topicOf, recorded, voiceKey, play, showMenu, showLevels // także dla testów automatycznych
  };
  Object.assign(PLAYERS, { mosaic: playMosaic, tap: playTap, paint: playPaint, free: playFree });

  /* ---------- ochrona przed gestami przeglądarki na tablecie ---------- */
  // Blokujemy przewijanie, "odbijanie" strony, przeciąganie w dół (odświeżanie / wyjście z pełnego ekranu),
  // powiększanie dwoma palcami i podwójnym stuknięciem. Wyjątek: przewijane listy.
  const scrollableAt = (t) => t && t.closest && t.closest('.levels, .scroll, .menu, .side');
  document.addEventListener('touchmove', (e) => {
    const box = scrollableAt(e.target);
    if (!box || e.touches.length > 1 || (box.scrollHeight <= box.clientHeight && box.scrollWidth <= box.clientWidth)) e.preventDefault();
  }, { passive: false });
  const pressed = new Map(); // dotyk → przycisk, na którym się zaczął
  document.addEventListener('touchstart', (e) => {
    // drugi palec (np. gdy dłoń leży na ekranie) i stuknięcia w obszar gry nie mogą zaczynać powiększania, zaznaczania, lupy ani gestów strony
    if (!(e.touches.length > 1 || (e.target.closest && e.target.closest('.stage, .grid, .paper, .tray')))) return;
    e.preventDefault();
    // zablokowany dotyk nie daje kliknięcia, więc przycisk naciskamy sami, gdy palec się podniesie
    for (const t of e.changedTouches) { const b = t.target.closest && t.target.closest('button'); if (b) pressed.set(t.identifier, { b, at: Date.now(), pen: penTouch(t) }); }
  }, { passive: false });
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => { const now = Date.now(); if (now - lastTouchEnd < 350 && !(e.target.closest && e.target.closest('button, input'))) e.preventDefault(); lastTouchEnd = now; }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart'].forEach((ev) => document.addEventListener(ev, (e) => { if (!(e.target.closest && e.target.closest('input'))) e.preventDefault(); }, { passive: false }));
  // Przycisk działa tylko wtedy, gdy palec podnosi się nad nim (z małym zapasem), a w tym czasie nie pracował rysik (wtedy to dłoń). Stuknięcie samym rysikiem działa zawsze.
  document.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      const p = pressed.get(t.identifier); if (!p) continue;
      pressed.delete(t.identifier); if (e.cancelable) e.preventDefault();
      const r = p.b.getBoundingClientRect(), M = 14;
      const over = t.clientX > r.left - M && t.clientX < r.right + M && t.clientY > r.top - M && t.clientY < r.bottom + M;
      if (over && p.b.isConnected && (p.pen || penAt < p.at - 700)) p.b.click();
    }
  }, { passive: false });
  document.addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) pressed.delete(t.identifier); });
  // Menu startuje, gdy załadują się też tryby z osobnych plików.
  document.addEventListener('DOMContentLoaded', () => { if (KID.ready) showMenu(); else showSetup(); recorded.load(); });
})();
