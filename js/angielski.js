/* Tryb „Angielski z Maxem”: droga lekcji, lekcja (Poznaj → Posłuchaj i wskaż → Użyj), album słówek,
   sekcja w panelu rodzica i angielskie słowa z kursu w innych trybach. Dane: angielski-dane.js. */
(() => {
  'use strict';
  const L = window.Leon;
  const { el, sfx, pick, shuffle, after } = L;

  /* ---------- pamięć słów (powtórki z odstępem) ---------- */
  // w[id] = { b: szufladka 0–4, due: dzień następnej powtórki, n: ile razy słyszane }; open[unit] = jednostka otwarta „skokiem”
  const ST = L.load('leon-angielski', { w: {}, open: {} });
  const saveST = () => L.save('leon-angielski', ST);
  const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60e3) / 864e5);
  const GAP = [0, 1, 3, 7, 14];
  const met = (id) => !!ST.w[id];
  function meet(id) { const first = !ST.w[id]; if (first) ST.w[id] = { b: 0, due: dayNo(), n: 0 }; ST.w[id].n++; saveST(); return first; }
  function grade(id, ok) {
    const w = ST.w[id] || (ST.w[id] = { b: 0, due: 0, n: 1 });
    w.b = ok ? Math.min(4, w.b + 1) : Math.max(0, w.b - 1); w.due = dayNo() + GAP[w.b]; saveST();
  }
  const status = (id) => !ST.w[id] ? null : ST.w[id].b >= 4 ? 'umie' : ST.w[id].b >= 1 ? 'ćwiczone' : 'nowe';
  const unitOf = (id) => EN_UNITS.find((u) => u.words.includes(id));
  const W = (id) => EN_WORDS[id];
  const lessons = () => LEVELS.english;
  const lessonOpen = (i) => {
    const lv = lessons()[i]; if (!lv) return false;
    return i === 0 || L.settings.enAll || ST.open[EN_UNITS[lv.unit].id] || L.stars(lessons()[i - 1].id) > 0 || L.stars(lv.id) > 0;
  };

  /* ---------- słowa z kursu w innych trybach (lektor „Słowa z kursu”) ---------- */
  const courseOn = () => L.settings.enVoice !== 'pl';
  L.EN.color = (k) => { if (!courseOn()) return null; const w = EN_FROM_PL[L.colorName(k)]; return w && met(w) ? W(w).en : null; };
  L.EN.num = (n) => courseOn() && n >= 1 && n <= 10 && met('n' + n) ? W('n' + n).en : null;
  L.EN.praise = () => courseOn() && L.stars('en-hello-1') > 0;

  /* ---------- Max: zielony dinozaur w czapce (mówi tylko po angielsku) ---------- */
  function maxSVG(mood) {
    const S = 'stroke="#1A2B4C" stroke-width="4" stroke-linejoin="round"', G = '#3FAE5A';
    const arm = mood === 'happy' ? 'M136 146 Q160 140 158 112' : 'M136 150 Q154 156 160 142';
    const face = mood === 'happy'
      ? `<path d="M154 94 Q165 82 176 94" fill="none" stroke="#1A2B4C" stroke-width="4.5" stroke-linecap="round"/><path d="M158 114 Q174 134 192 114 Z" fill="#7A2233" ${S}/>`
      : mood === 'think'
        ? `<circle cx="165" cy="92" r="12" fill="#fff" ${S}/><circle cx="161" cy="87" r="5.5" fill="#1A2B4C"/><path d="M168 122 Q178 118 188 122" fill="none" stroke="#1A2B4C" stroke-width="4" stroke-linecap="round"/>`
        : `<circle cx="165" cy="92" r="12" fill="#fff" ${S}/><circle cx="168" cy="94" r="5.5" fill="#1A2B4C"/><ellipse class="mouth" cx="178" cy="121" rx="10" ry="8" fill="#7A2233" ${S}/><path class="waves" d="M206 106 Q214 118 206 130 M216 98 Q230 118 216 138" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`;
    return `<svg class="max max-${mood}" viewBox="0 0 232 220" aria-hidden="true">
      <path d="M66 150 Q24 156 8 122 Q40 138 74 128 Z" fill="${G}" ${S}/>
      <path d="M54 124 L62 104 L76 118 Z" fill="#FF9F1C" ${S}/><path d="M76 112 L86 92 L100 106 Z" fill="#FF9F1C" ${S}/>
      <rect x="72" y="176" width="26" height="36" rx="11" fill="${G}" ${S}/><rect x="116" y="176" width="26" height="36" rx="11" fill="${G}" ${S}/>
      <ellipse cx="104" cy="152" rx="56" ry="46" fill="${G}" ${S}/><ellipse cx="116" cy="162" rx="30" ry="28" fill="#CFEFA9"/>
      <path d="${arm}" fill="none" stroke="#1A2B4C" stroke-width="13" stroke-linecap="round"/><path d="${arm}" fill="none" stroke="${G}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="150" cy="90" r="46" fill="${G}" ${S}/>
      <path d="M106 78 Q110 36 152 36 Q192 38 196 76 Z" fill="#E5484D" ${S}/><path d="M182 72 Q208 66 222 76 Q216 84 186 82 Z" fill="#E5484D" ${S}/>
      <circle cx="152" cy="37" r="5" fill="#fff" stroke="#1A2B4C" stroke-width="3"/><circle cx="180" cy="112" r="7" fill="#FF9EAE"/>${face}</svg>`;
  }

  /* ---------- obrazki słów ---------- */
  const SPLAT = 'M100 16C128 12 150 34 168 48C192 66 188 100 172 118C156 138 124 148 96 144C66 142 34 134 22 108C8 80 22 50 46 36C62 26 78 18 100 16Z';
  const INK = '#1A2B4C', SKIN = '#FFD3A8';
  const hand = (x) => `<g transform="translate(${x || 0} 0)" fill="${SKIN}" stroke="${INK}" stroke-width="5" stroke-linejoin="round">
    <rect x="38" y="80" width="18" height="48" rx="9" transform="rotate(-35 47 104)"/>
    <rect x="62" y="30" width="18" height="64" rx="9"/><rect x="82" y="22" width="18" height="70" rx="9"/><rect x="102" y="26" width="18" height="66" rx="9"/><rect x="122" y="38" width="17" height="56" rx="8.5"/>
    <rect x="58" y="68" width="84" height="72" rx="30"/></g>`;
  const thumb = `<g fill="${SKIN}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><rect x="72" y="22" width="28" height="64" rx="14"/><rect x="62" y="70" width="80" height="68" rx="20"/>
    <path d="M100 90H142M100 106H142M100 122H140" fill="none"/></g>`;
  const ICONS = {
    hello: `<circle cx="30" cy="28" r="18" fill="#FFC83D" stroke="${INK}" stroke-width="4"/>${hand(18)}<path d="M168 40q14 16 0 32M180 30q22 26 0 52" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    bye: `<rect x="158" y="22" width="36" height="128" rx="4" fill="#C98B4F" stroke="${INK}" stroke-width="5"/><circle cx="184" cy="88" r="4.5" fill="${INK}"/>${hand(-22)}<path d="M128 44q10 14 0 28M140 34q16 24 0 48" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    yes: `<circle cx="100" cy="80" r="76" fill="#D7F2E3" stroke="#1F8A5B" stroke-width="6"/>${thumb}`,
    no: `<circle cx="100" cy="80" r="76" fill="#FDE0DE" stroke="#C2410C" stroke-width="6"/><g transform="rotate(180 100 80)">${thumb}</g>`,
    thanks: `<rect x="48" y="70" width="104" height="74" rx="6" fill="#E5484D" stroke="${INK}" stroke-width="5"/><rect x="40" y="52" width="120" height="24" rx="5" fill="#E5484D" stroke="${INK}" stroke-width="5"/>
      <rect x="91" y="52" width="18" height="92" fill="#FFC83D" stroke="${INK}" stroke-width="4"/><path d="M100 52C80 22 56 34 70 50ZM100 52C120 22 144 34 130 50Z" fill="#FFC83D" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M170 30c6-10 22-4 14 8l-14 14-14-14c-8-12 8-18 14-8z" fill="#FF8FB1" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
  };
  const carIcon = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M50 50L70 16H130L154 50Z" fill="${col}"/><rect x="16" y="46" width="168" height="42" rx="14" fill="${col}"/><path d="M76 46L86 26H102V46ZM110 46V26H126L138 46Z" fill="#BFE6FF" stroke-width="4"/><circle cx="56" cy="90" r="18" fill="#2B2B33"/><circle cx="144" cy="90" r="18" fill="#2B2B33"/></g>`;
  const EXTRA = {
    'one-car': `<svg viewBox="0 0 200 160">${carIcon(30, 40, 0.7, '#E5484D')}</svg>`,
    'three-cars': `<svg viewBox="0 0 200 160">${carIcon(4, 12, 0.48, '#E5484D')}${carIcon(100, 12, 0.48, '#2350C8')}${carIcon(52, 86, 0.48, '#FFC83D')}</svg>`,
    'red-car': null
  };
  /* auto albo ciężarówka w wybranym kolorze (ćwiczenie „the red car”) */
  function vehicleSVG(kind, col) {
    const base = SCHEMES[kind === 'truck' ? 'truck1' : 'auto1'], map = Object.assign({}, base.map);
    if (kind === 'truck') { map.cab = col; map.cargo = col; } else map.body = col;
    return L.pictureSVG({ pic: base.pic, map }, { ink: INK, sw: 9 });
  }
  function wordPic(id) {
    if (EXTRA[id]) return EXTRA[id];
    if (id === 'red-car') return vehicleSVG('car', 'red');
    const w = W(id);
    if (w.ic) return `<svg viewBox="0 0 200 160">${ICONS[w.ic]}</svg>`;
    if (w.col) return `<svg viewBox="0 0 200 160"><path d="${SPLAT}" fill="${L.hex(w.col)}" stroke="${INK}" stroke-width="6"/><circle cx="178" cy="24" r="9" fill="${L.hex(w.col)}" stroke="${INK}" stroke-width="4"/><circle cx="22" cy="140" r="7" fill="${L.hex(w.col)}" stroke="${INK}" stroke-width="4"/></svg>`;
    if (w.num) {
      const dots = Array.from({ length: w.num }, (_, i) => `<circle cx="${40 + (i % 5) * 30}" cy="${112 + Math.floor(i / 5) * 26}" r="10" fill="#2350C8" stroke="${INK}" stroke-width="3"/>`).join('');
      return `<svg viewBox="0 0 200 160"><text x="100" y="82" text-anchor="middle" font-size="86" font-weight="800" fill="${INK}" font-family="inherit">${w.num}</text>${dots}</svg>`;
    }
    return L.pictureSVG(SCHEMES[w.sc], { ink: INK, sw: w.sc.startsWith('tw-') ? 6 : 9 });
  }

  /* ---------- głos Maxa ---------- */
  const say = (parts, o) => L.speakSeq(parts, o);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const article = (id) => W(id).sc ? 'the ' : '';
  const phrase = (id) => W(id).sc ? 'a ' + W(id).en : W(id).en; // „a bus”, „red”, „three”
  const askFor = (id) => W(id).sc ? `Where is the ${W(id).en}?` : `Find ${W(id).en}.`;

  /* ---------- droga lekcji ---------- */
  const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5C6 4 9 4 12 6c3-2 6-2 9-.5V19c-3-1.5-6-1.5-9 .5-3-2-6-2-9-.5z"/><path d="M12 6v13.5"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="var(--star, #ffb800)" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  function topBar(title, onBack, extra) {
    const b = el(`<div class="bar"><div class="bar-left"><button class="icon-btn" aria-label="Wróć">${L.IC.back}</button><h1></h1></div><div class="bar-right">${extra || ''}</div></div>`);
    b.querySelector('h1').textContent = title;
    b.querySelector('button').onclick = () => { sfx.pick(); onBack(); };
    b._back = onBack;
    return b;
  }
  function showRoad() {
    const s = el('<div class="screen en-screen"></div>');
    s.append(topBar('Angielski z Maxem', L.showMenu, `<button class="icon-btn en-album-btn" aria-label="Album słówek">${BOOK}</button><button class="icon-btn ear" aria-label="Powtórz">${L.IC.speaker}</button>`));
    const wrap = el('<div class="en-road scroll"><div class="en-track"><svg class="en-road-svg" aria-hidden="true"></svg></div></div>');
    const foot = el(`<div class="en-foot"><button class="en-max-mini" aria-label="Max">${maxSVG('talk')}</button><div class="en-bubble">Let's go, ${KID.name}!</div><div class="en-unitinfo"><span></span><span class="pbar"><i></i></span></div></div>`);
    s.append(wrap, foot);
    const track = wrap.querySelector('.en-track'), svg = wrap.querySelector('svg');
    const lv = lessons(), STEP = 150, PAD = 110;
    const cur = lv.findIndex((x, i) => lessonOpen(i) && !L.stars(x.id));
    const curIdx = cur < 0 ? lv.length - 1 : cur;
    track.style.width = (PAD * 2 + (lv.length - 1) * STEP) + 'px';
    const stops = lv.map((x, i) => {
      const st = L.stars(x.id), open = lessonOpen(i), isCur = i === cur;
      const b = el(`<div class="en-stop"><button class="en-dot ${st ? 'done' : isCur ? 'cur' : open ? 'open' : 'locked'}" aria-label="${x.name}${st ? `, gwiazdki: ${st}` : open ? '' : ', jeszcze zamknięta'}">${st ? CHECK : isCur || open ? PLAY : LOCK}</button>${st ? `<span class="en-pill">${STAR}${st}</span>` : isCur ? '<span class="en-pill">Teraz</span>' : ''}</div>`);
      if (x.k === 0) { const u = EN_UNITS[x.unit]; const sg = el(`<div class="en-sign"><i style="background:${u.color}"></i><b></b><small></small></div>`); sg.querySelector('b').textContent = u.name; sg.querySelector('small').textContent = u.place; b.append(sg); }
      if (i === curIdx) b.append(el(`<div class="en-car"><svg viewBox="0 0 200 112" aria-hidden="true">${carIcon(0, 0, 1, '#E5484D')}</svg></div>`));
      b.querySelector('button').onclick = () => {
        if (!open) { sfx.soft(); L.nudge(b.querySelector('button')); say(['Ta lekcja jeszcze czeka. Najpierw zagraj tę, przy której stoi auto.']); return; }
        sfx.pick(); L.play('english', i);
      };
      track.append(b); return b;
    });
    function layout() {
      if (!track.isConnected) { window.removeEventListener('resize', layout); return; }
      const h = track.clientHeight, mid = Math.max(150, h * 0.56), amp = Math.min(90, h * 0.16);
      const pts = lv.map((x, i) => ({ x: PAD + i * STEP, y: Math.round(mid + amp * Math.sin(i * 0.95 + 0.6)) }));
      pts.forEach((p, i) => { stops[i].style.left = p.x + 'px'; stops[i].style.top = p.y + 'px'; });
      const all = [{ x: -60, y: pts[0].y }].concat(pts, [{ x: pts[pts.length - 1].x + 200, y: pts[pts.length - 1].y }]);
      let d = `M${all[0].x} ${all[0].y}`;
      for (let i = 0; i < all.length - 1; i++) {
        const p0 = all[Math.max(0, i - 1)], p1 = all[i], p2 = all[i + 1], p3 = all[Math.min(all.length - 1, i + 2)];
        d += ` C${Math.round(p1.x + (p2.x - p0.x) / 6)} ${Math.round(p1.y + (p2.y - p0.y) / 6)} ${Math.round(p2.x - (p3.x - p1.x) / 6)} ${Math.round(p2.y - (p3.y - p1.y) / 6)} ${p2.x} ${p2.y}`;
      }
      svg.setAttribute('viewBox', `0 0 ${track.offsetWidth} ${h}`);
      svg.innerHTML = `<path d="${d}" class="r1"/><path d="${d}" class="r2"/><path d="${d}" class="r3"/>`;
    }
    window.addEventListener('resize', layout);
    const u = EN_UNITS[lv[curIdx].unit];
    foot.querySelector('.en-unitinfo span').textContent = `Jednostka ${lv[curIdx].unit + 1} z ${EN_UNITS.length} · ${u.name}`;
    foot.querySelector('.pbar i').style.width = Math.round(lv.filter((x) => L.stars(x.id)).length / lv.length * 100) + '%';
    const hi = () => say([{ en: `Let's go, ${KID.name}!` }], { force: true });
    foot.querySelector('.en-max-mini').onclick = hi;
    s.querySelector('.ear').onclick = () => { sfx.pick(); say([{ en: `Let's go, ${KID.name}!` }, 'Stuknij lekcję przy aucie.'], { force: true }); };
    s.querySelector('.en-album-btn').onclick = () => { sfx.pick(); showAlbum(); };
    showScreen(s);
    layout();
    wrap.scrollLeft = Math.max(0, PAD + curIdx * STEP - wrap.clientWidth / 2);
    setTimeout(() => { if (s.isConnected) say([{ en: `Let's go, ${KID.name}!` }]); }, 300);
  }
  /* ekran pokazujemy tak jak inne ekrany gry: przez showLevels → tu, a wygląd (skórka) ustawia show() w app.js */
  let showScreen = null;

  /* ---------- album słówek ---------- */
  function showAlbum() {
    const s = el('<div class="screen en-screen"></div>');
    const total = Object.keys(ST.w).filter((id) => EN_WORDS[id]).length;
    s.append(topBar('Moje słówka', showRoad, `<span class="en-count">${total} ${total === 1 ? 'słowo' : total % 10 >= 2 && total % 10 <= 4 && (total % 100 < 12 || total % 100 > 14) ? 'słowa' : 'słów'}</span>`));
    const box = el('<div class="scroll en-album"></div>'); s.append(box);
    EN_UNITS.forEach((u) => {
      const sec = el('<section class="en-asec"><h2></h2><div class="en-stickers"></div></section>');
      sec.querySelector('h2').textContent = `${u.name} · ${u.place}`;
      u.words.forEach((id) => {
        const ok = met(id), b = el(`<button class="en-sticker${ok ? '' : ' locked'}" aria-label="${ok ? W(id).en : 'jeszcze zamknięte'}">${ok ? wordPic(id) : '<span class="q">?</span>'}<span class="w"></span></button>`);
        if (ok) { b.querySelector('.w').textContent = W(id).en; b.onclick = () => { sfx.pick(); say([{ en: cap(W(id).en) }], { force: true }); }; }
        sec.querySelector('.en-stickers').append(b);
      });
      box.append(sec);
    });
    showScreen(s);
  }

  /* ---------- lekcja ---------- */
  function buildSteps(lv) {
    const u = EN_UNITS[lv.unit], fresh = u.lessons[lv.k], steps = [];
    const sameUnitMet = (extra) => u.words.filter((id) => met(id) || (extra || []).includes(id));
    // powtórki: najwyżej 2 słowa z wcześniejszych lekcji, którym przyszedł termin
    const today = dayNo(), earlier = Object.keys(ST.w).filter((id) => EN_WORDS[id] && !fresh.includes(id) && ST.w[id].due <= today && unitOf(id) && unitOf(id).words.filter(met).length >= 2);
    earlier.sort((a, b) => ST.w[a].b - ST.w[b].b || ST.w[a].due - ST.w[b].due);
    earlier.slice(0, lv.k === 3 ? 1 : 2).forEach((id) => { if (unitOf(id).id === 'hello') return; steps.push({ t: 'pick', id, pool: () => unitOf(id).words.filter(met), n: 3, review: true }); });
    if (fresh.length) {
      fresh.forEach((id) => steps.push({ t: 'meet', id }));
      if (u.id === 'hello') {
        if (lv.k === 0) steps.push({ t: 'situation', s: 'arrive' }, { t: 'situation', s: 'leave' });
        if (lv.k === 1) steps.push({ t: 'situation', s: 'like' }, { t: 'situation', s: 'arrive' });
        if (lv.k === 2) steps.push({ t: 'situation', s: 'gift' });
      } else {
        shuffle(fresh).forEach((id) => steps.push({ t: 'pick', id, pool: () => sameUnitMet(fresh), n: lv.k === 0 ? 2 : 3 }));
      }
    }
    if (lv.k === 2) steps.push({ t: 'rule' });
    const use = () => {
      if (u.id === 'hello') return { t: 'situation', s: pick(['arrive', 'leave', 'gift', 'like']) };
      if (u.id === 'colors') return { t: 'paint' };
      if (u.id === 'numbers') return { t: 'count' };
      return lv.k >= 2 ? { t: 'find' } : { t: 'yesno' };
    };
    if (lv.k === 2) {
      if (u.id === 'hello') steps.push({ t: 'situation', s: 'leave' }, { t: 'situation', s: 'gift' });
      else if (u.id === 'numbers') steps.push({ t: 'plural' }, { t: 'plural' });
      else if (u.id === 'cars') steps.push({ t: 'find' }, { t: 'find' });
      else steps.push({ t: 'yesno' }, { t: 'yesno' });
    } else if (lv.k === 3) {
      shuffle(u.words).slice(0, u.id === 'hello' ? 0 : 3).forEach((id) => steps.push({ t: 'pick', id, pool: () => u.words, n: 4 }));
      if (u.id === 'hello') steps.push({ t: 'situation', s: 'arrive' }, { t: 'situation', s: 'like' }, { t: 'situation', s: 'gift' }, { t: 'situation', s: 'leave' });
      else steps.push({ t: 'yesno' }, use(), use());
    } else steps.push(use());
    return steps;
  }

  function playLesson(lv, idx) {
    const u = EN_UNITS[lv.unit], steps = buildSteps(lv);
    const f = L.frame('english', lv, u.name);
    f.screen.classList.add('en-lesson');
    const maxBtn = el(`<button class="en-max" aria-label="Max: powtórz">${maxSVG('talk')}</button>`);
    f.side.append(maxBtn);
    let si = -1, hint = false, mistakes = 0, firstTry = true, stopTalk = null, lastEn = [], lastPl = null, earAt = 0, finished = false;
    const fresh = u.lessons[lv.k].slice(), polishHelp = lv.unit < 3; // w jednostkach 1–3 polecenia także po polsku
    const intro = {};
    const mood = (m) => { maxBtn.innerHTML = maxSVG(m); };
    // Po dobrej odpowiedzi lekcja sama idzie dalej: stuknięcia w tym czasie nie mogą jej zatrzymać ani nic zepsuć.
    let moving = false;
    const talk = (parts, o) => {
      if (moving && !(o && o.go)) return;
      if (stopTalk) stopTalk();
      maxBtn.classList.add('talking');
      stopTalk = say(parts, Object.assign({}, o, { done: () => { maxBtn.classList.remove('talking'); if (o && o.done) o.done(); } }));
    };
    /* Max mówi po angielsku; pl = polskie tłumaczenie pod drugim stuknięciem ucha */
    const maxSays = (en, pl, o) => { lastEn = [].concat(en).map((t) => ({ en: t })); lastPl = pl; mood('talk'); talk(lastEn, o); };
    const replay = () => { sfx.pick(); if (!lastEn.length) { talk([lastPl], { force: true }); return; } if (lastPl && Date.now() - earAt < 5000) { earAt = 0; talk([lastPl], { force: true }); return; } earAt = Date.now(); talk(lastEn.map((p) => Object.assign({ rate: 0.75 }, p)), { force: true }); };
    maxBtn.onclick = replay;
    f.screen.querySelector('.ear').onclick = replay;
    L.onLeave(() => { finished = true; if (stopTalk) stopTalk(); });

    function next() {
      if (finished) return;
      moving = false; si++; firstTry = true;
      f.setProgress(`${Math.min(si, steps.length)} / ${steps.length}`);
      f.stage.innerHTML = ''; f.tray.innerHTML = ''; f.stage.className = 'stage'; f.tray.className = 'tray';
      if (si >= steps.length) { end(); return; }
      const st = steps[si]; RUN[st.t](st);
    }
    /* błąd: delikatnie; 2. raz na tym samym kroku = dobra odpowiedź pulsuje; 3. raz = polska podpowiedź (bez 3. gwiazdki) */
    let tries = 0;
    function miss(node, good, plText, reEn) {
      if (moving) return;
      mistakes++; tries++; firstTry = false; sfx.soft(); L.nudge(node); mood('think');
      if (tries === 2 && good) good.classList.add('en-hint');
      if (tries >= 3) { hint = true; if (good) good.classList.add('en-hint'); talk([plText].concat(reEn ? [{ en: reEn }] : [])); }
      else if (reEn) talk([{ en: reEn }]);
    }
    function ok(node, words, then) {
      if (moving) return;
      moving = true;
      sfx.ok(); mood('happy'); if (node) node.classList.add('en-good');
      talk([{ en: words }], { go: true, done: () => after(then || next, 250) });
    }
    const nextBtn = (label, cb) => {
      const b = el(`<button class="en-next" aria-label="${label || 'Dalej'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`);
      b.onclick = () => { sfx.pick(); (cb || next)(); }; return b;
    };
    const card = (id, extraCls) => el(`<button class="card en-card ${extraCls || ''}" aria-label="${id && W(id) ? W(id).en : ''}">${wordPic(id)}</button>`);
    const once = (key, text) => { if (!polishHelp || intro[key]) return null; intro[key] = true; return text; };

    const RUN = {
      /* Poznaj: obrazek, Max mówi słowo dwa razy, pauza na echo, polski lektor raz mówi znaczenie */
      meet(st) {
        tries = 0;
        const w = W(st.id), first = meet(st.id);
        f.say('Poznaj nowe słowo');
        const c = card(st.id, 'en-big'); c.append(el(`<span class="en-word"></span>`)); c.querySelector('.en-word').textContent = w.en;
        f.stage.append(c);
        const echo = el('<button class="en-echo" aria-label="Powiedz ze mną"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5h13.5v9.5H8l-5 4z"/><path d="M19 8.5c1.3 1.2 1.3 3.8 0 5M21.3 6.5c2.3 2.3 2.3 6.7 0 9"/></svg><span>Powiedz ze mną!</span></button>');
        const nb = nextBtn(); nb.disabled = true;
        f.tray.append(echo, nb);
        const word = cap(w.en);
        lastEn = [{ en: word }, { wait: 700 }, { en: word }]; lastPl = `To znaczy: ${w.pl}.`;
        const parts = [once('meet', 'Posłuchaj Maxa i powiedz razem z nim.'), { en: word }, { wait: 600 }, { en: word }, { wait: 1400 }].concat(first ? [`To znaczy: ${w.pl}.`] : []);
        mood('talk'); echo.classList.add('on');
        talk(parts, { done: () => { nb.disabled = false; nb.classList.add('ready'); echo.classList.remove('on'); } });
        after(() => { nb.disabled = false; }, 6000);
        c.onclick = () => { sfx.pick(); nb.disabled = false; talk([{ en: word }], { force: true }); };
        echo.onclick = () => { echo.classList.add('on'); talk([{ en: word }, { wait: 1600 }], { force: true, done: () => echo.classList.remove('on') }); };
      },
      /* Posłuchaj i wskaż: Max mówi słowo, Leon stuka obrazek */
      pick(st) {
        tries = 0;
        let pool = st.pool().filter((id) => id !== st.id);
        const n = Math.min(st.n, pool.length + 1), ids = shuffle([st.id].concat(shuffle(pool).slice(0, n - 1)));
        const pl = once('pick', 'Posłuchaj Maxa i stuknij dobry obrazek.');
        const board = el(`<div class="cards en-cards n${ids.length}"></div>`); f.stage.append(board);
        f.say(st.review ? 'Powtórka: posłuchaj i stuknij' : 'Posłuchaj i stuknij obrazek');
        let good = null;
        ids.forEach((id) => {
          const c = card(id); board.append(c); if (id === st.id) { good = c; c.dataset.good = '1'; }
          c.onclick = () => {
            if (moving || c.classList.contains('en-good')) return;
            if (id === st.id) { grade(st.id, firstTry); ok(c, `Yes! ${cap(phrase(st.id))}!`); return; }
            miss(c, good, `Szukamy: ${W(st.id).pl}.`, `${cap(phrase(id))}. ${askFor(st.id)}`);
          };
        });
        maxSays(askFor(st.id), `Gdzie jest: ${W(st.id).pl}?`);
        if (pl) talk([pl].concat(lastEn));
      },
      /* Tak czy nie: Max mówi „It's red.”, a obrazek pasuje albo nie */
      yesno() {
        tries = 0;
        const pool = u.words.filter(met); const shown = pick(pool), right = Math.random() < 0.5 || pool.length < 2;
        const said = right ? shown : pick(pool.filter((x) => x !== shown));
        const c = card(shown, 'en-big'); f.stage.append(c);
        f.say('Max dobrze mówi? Tak czy nie?');
        const yes = el(`<button class="en-yn yes" aria-label="Yes, tak"><svg viewBox="0 0 200 160">${ICONS.yes}</svg></button>`);
        const no = el(`<button class="en-yn no" aria-label="No, nie"><svg viewBox="0 0 200 160">${ICONS.no}</svg></button>`);
        f.tray.append(yes, no);
        const good = right ? yes : no; good.dataset.good = '1';
        const answer = (b, isYes) => {
          if (moving) return;
          if (isYes === right) { grade(shown, firstTry); ok(b, right ? `Yes! It's ${phrase(shown)}.` : `No! It's ${phrase(shown)}.`); return; }
          miss(b, good, right ? `Tak, to jest ${W(shown).pl}.` : `Nie, to jest ${W(shown).pl}, a nie ${W(said).pl}.`, `It's ${phrase(said)}?`);
        };
        yes.onclick = () => answer(yes, true); no.onclick = () => answer(no, false);
        c.onclick = () => talk([{ en: `It's ${phrase(said)}.` }], { force: true });
        const pl = once('yesno', 'Max coś powie. Jeśli ma rację, stuknij tak. Jeśli nie, stuknij nie.');
        maxSays(`It's ${phrase(said)}.`, `Max mówi: to jest ${W(said).pl}. Ma rację?`);
        if (pl) talk([pl].concat(lastEn));
      },
      /* Hello!: sytuacja opowiedziana po polsku, Leon wybiera, co powiedzieć */
      situation(st) {
        tries = 0;
        const S = {
          arrive: { pl: 'Max przychodzi do Ciebie. Co powiesz?', good: 'hello', bad: 'bye', reply: `Hello, ${KID.name}!` },
          leave: { pl: 'Max idzie już do domu. Co powiesz?', good: 'bye', bad: 'hello', reply: `Bye, ${KID.name}! See you!` },
          gift: { pl: 'Max daje Ci prezent. Co powiesz?', good: 'thanks', bad: 'bye', reply: "You're welcome!" },
          like: { pl: 'Max pyta, czy lubisz auta.', good: null, en: 'Do you like cars?' }
        }[st.s];
        if (!met('yes') && st.s === 'like') { RUN.situation({ s: 'arrive' }); return; }
        if (!met('thanks') && st.s === 'gift') { RUN.situation({ s: 'leave' }); return; }
        f.say(S.en ? 'Odpowiedz Maxowi' : 'Co powiesz Maxowi?');
        const ids = S.en ? ['yes', 'no'] : shuffle([S.good, S.bad]);
        const board = el('<div class="cards en-cards n2"></div>'); f.stage.append(board);
        let good = null;
        ids.forEach((id) => {
          const c = card(id); board.append(c); if (id === S.good || (!S.good && id === 'yes')) { good = c; c.dataset.good = '1'; }
          c.onclick = () => {
            if (moving || c.classList.contains('en-good')) return;
            if (!S.good) { grade(id, true); ok(c, id === 'yes' ? 'Yes! Me too! I like cars!' : 'No? Okay!'); return; }
            if (id === S.good) { grade(id, firstTry); moving = true; sfx.ok(); mood('happy'); c.classList.add('en-good'); talk([{ en: cap(W(id).en) + '!' }, { wait: 300 }, { en: S.reply }], { go: true, done: () => after(next, 250) }); return; }
            miss(c, good, `Kiedy ${st.s === 'arrive' ? 'ktoś przychodzi' : st.s === 'leave' ? 'ktoś wychodzi' : 'dostajesz prezent'}, mówimy: ${W(S.good).pl}.`, cap(W(id).en) + '?');
          };
        });
        lastPl = S.pl; lastEn = S.en ? [{ en: S.en }] : [];
        mood('talk'); talk([S.pl].concat(S.en ? [{ en: S.en }] : []));
      },
      /* Zasada z lekcji 3 */
      rule() {
        const r = u.rule;
        f.say('Posłuchaj, jak to się mówi');
        const board = el(`<div class="cards en-cards n${r.pics.length}"></div>`); f.stage.append(board);
        r.pics.forEach((id) => { const c = card(id); board.append(c); c.onclick = () => talk(r.parts, { force: true }); });
        const nb = nextBtn(); nb.disabled = true; f.tray.append(nb);
        lastEn = r.parts.filter((p) => p.en); lastPl = r.parts.filter((p) => typeof p === 'string').join(' ');
        mood('talk'); talk(r.parts, { done: () => { nb.disabled = false; nb.classList.add('ready'); } });
        after(() => { nb.disabled = false; }, 9000);
      },
      /* Użyj (kolory): Max mówi „Paint it blue.”, mruga część obrazka, Leon maluje */
      paint() {
        tries = 0;
        const sc = pick(['auto1', 'truck1', 'stego1']), base = SCHEMES[sc], pic = PICTURES[base.pic];
        const colsKnown = u.words.filter(met).map((id) => W(id).col).filter((c) => c !== 'white');
        const keys = shuffle(colsKnown).slice(0, Math.min(5, colsKnown.length));
        const autoK = new Set(L.analyze(pic).parts.filter((p) => p.auto).map((p) => p.k));
        const big = pic.parts.filter((p) => !p.fixed && !autoK.has(p.k)).map((p) => p.k);
        const targets = shuffle(big).slice(0, 3).map((k, i) => ({ k, c: keys[i % keys.length] }));
        const pre = new Set(pic.parts.map((p) => p.k).filter((k) => !targets.some((t) => t.k === k)));
        f.stage.innerHTML = L.pictureSVG(base, { blank: true, ink: INK, sw: 7, auto: pre, sym: keys });
        const svg = f.stage.firstElementChild;
        f.say('Posłuchaj, jaki kolor, i pomaluj');
        const pal = L.palette(f.tray, keys, false, (k) => { const en = EN_FROM_PL[L.colorName(k)]; if (en) talk([{ en: cap(W(en).en) }], { force: true }); });
        let ti = 0, pTries = {};
        const enOf = (c) => W(Object.keys(EN_WORDS).find((id) => W(id).col === c)).en;
        const start = () => {
          svg.querySelectorAll('.en-target').forEach((p) => p.classList.remove('en-target'));
          const t = targets[ti], p = svg.querySelector(`.part[data-k="${t.k}"]`); if (p) p.classList.add('en-target');
          svg.dataset.c = String(keys.indexOf(t.c)); // dla testów: numer farby
          const pl = once('paint', 'Max powie, jakim kolorem malować mrugającą część.');
          maxSays(`Paint it ${enOf(t.c)}.`, `Pomaluj na kolor: ${L.colorName(t.c)}.`);
          if (pl) talk([pl].concat(lastEn));
        };
        svg.addEventListener('pointerdown', (e) => {
          const p = e.target.closest && e.target.closest('.part'); if (!p || moving || !L.inputOk(e) || ti >= targets.length) return;
          const t = targets[ti];
          if (p.dataset.k !== t.k) { sfx.soft(); L.nudge(p); talk(lastEn); return; }
          if (pal.key === t.c) {
            L.pour(svg, p, L.svgFill(svg, t.c, keys), e); p.classList.remove('en-target');
            const id = Object.keys(EN_WORDS).find((x) => W(x).col === t.c); grade(id, (pTries[ti] || 0) === 0);
            ti++; moving = true; sfx.ok(); mood('happy');
            talk([{ en: cap(enOf(t.c)) + '!' }], { go: true, done: () => after(() => { moving = false; if (ti >= targets.length) next(); else start(); }, 300) });
            return;
          }
          pTries[ti] = (pTries[ti] || 0) + 1; mistakes++; firstTry = false; sfx.soft(); L.nudge(p); mood('think');
          if (pTries[ti] === 2) pal.hint(t.c);
          if (pTries[ti] >= 3) { hint = true; pal.hint(t.c); talk([`Weź kolor ${L.colorName(t.c)}.`, { en: `Paint it ${enOf(t.c)}.` }]); } else talk([{ en: `Paint it ${enOf(t.c)}.` }]);
        });
        start();
      },
      /* Użyj (liczby): „Give me three cars, please.” Leon przenosi auta na parking Maxa */
      count() {
        tries = 0;
        const nums = u.words.filter(met).map((id) => W(id).num).filter((n) => n >= 2);
        const n = pick(nums.length ? nums : [2, 3]), id = 'n' + n;
        const cols = ['#E5484D', '#2350C8', '#FFC83D', '#1F8A5B', '#FF8C1A', '#7A4CC2', '#FF8FB1', '#8B5A2B', '#2B2B33', '#9AA1AB'];
        const row = el('<div class="en-lot"></div>'), garage = el('<div class="en-garage"><span class="en-glabel">Max</span></div>');
        const wrap = el('<div class="en-countbox"></div>'); wrap.append(row, garage); f.stage.append(wrap); wrap.dataset.n = String(n);
        f.say('Daj Maxowi tyle aut, ile prosi');
        let inG = 0, timer = null;
        const check = () => {
          clearTimeout(timer);
          timer = after(() => {
            if (inG === n) { grade(id, firstTry); ok(garage, `${cap(W(id).en)} cars! Thank you, ${KID.name}!`); return; }
            if (inG > n) { mistakes++; tries++; firstTry = false; mood('think'); if (tries >= 3) { hint = true; talk([`Max prosi o ${W(id).pl}. Oddaj kilka aut.`, { en: `${cap(W(id).en)} cars, please.` }]); } else talk([{ en: `Hmm, ${W('n' + Math.min(10, inG)).en}? ${cap(W(id).en)} cars, please.` }]); }
          }, 900);
        };
        cols.forEach((c) => {
          const b = el(`<button class="en-mini-car" aria-label="Auto"><svg viewBox="0 0 200 112">${carIcon(0, 0, 1, c)}</svg></button>`);
          b.onclick = () => {
            if (moving) return;
            sfx.pick();
            if (b.parentNode === row) { garage.append(b); inG++; } else { row.append(b); inG--; }
            if (inG > 0 && inG <= 10) talk([{ en: W('n' + inG).en }], { force: true });
            check();
          };
          row.append(b);
        });
        const pl = once('count', 'Max prosi o auta. Stuknij auto, a pojedzie do Maxa.');
        maxSays(`Give me ${W(id).en} cars, please.`, `Daj mi ${W(id).pl} ${n < 5 ? 'auta' : 'aut'}, proszę.`);
        if (pl) talk([pl].concat(lastEn));
      },
      /* Liczba mnoga: „car” czy „cars”? */
      plural() {
        tries = 0;
        const many = Math.random() < 0.5, word = many ? 'cars' : 'car';
        const board = el('<div class="cards en-cards n2"></div>'); f.stage.append(board);
        f.say('Jedno auto czy dużo aut?');
        const one = el(`<button class="card en-card" aria-label="one car">${EXTRA['one-car']}</button>`), lots = el(`<button class="card en-card" aria-label="cars">${EXTRA['three-cars']}</button>`);
        shuffle([one, lots]).forEach((c) => board.append(c));
        const good = many ? lots : one; good.dataset.good = '1';
        [one, lots].forEach((c) => {
          c.onclick = () => {
            if (moving || c.classList.contains('en-good')) return;
            if (c === good) { ok(c, many ? 'Yes! Cars! Many cars!' : 'Yes! One car!'); return; }
            miss(c, good, many ? 'Na końcu było słychać s, czyli dużo aut.' : 'Nie było s na końcu, czyli jedno auto.', cap(word) + '.');
          };
        });
        maxSays(cap(word) + '.', many ? 'Dużo aut.' : 'Jedno auto.');
      },
      /* Kolor przed rzeczą: „Find the red car.” */
      find() {
        tries = 0;
        const cols = shuffle(['red', 'blue', 'yellow', 'green'].filter(met)).slice(0, 2);
        while (cols.length < 2) cols.push(['red', 'blue'][cols.length]);
        const kinds = ['car', 'truck'], all = [];
        kinds.forEach((k) => cols.forEach((c) => all.push({ k, c })));
        const target = pick(all), words = `the ${W(target.c).en} ${target.k}`;
        const board = el('<div class="cards en-cards n4"></div>'); f.stage.append(board);
        f.say('Znajdź auto w dobrym kolorze');
        let good = null;
        shuffle(all).forEach((o) => {
          const c = el(`<button class="card en-card" aria-label="${W(o.c).en} ${o.k}">${vehicleSVG(o.k, o.c)}</button>`); board.append(c);
          if (o === target) { good = c; c.dataset.good = '1'; }
          c.onclick = () => {
            if (moving || c.classList.contains('en-good')) return;
            if (o === target) { grade(target.k, firstTry); ok(c, `Yes! The ${W(o.c).en} ${o.k}!`); return; }
            miss(c, good, `Szukamy: ${o.k === target.k ? '' : target.k === 'car' ? 'auto, ' : 'ciężarówkę, '}kolor ${W(target.c).pl}.`, `The ${W(o.c).en} ${o.k}. Find ${words}.`);
          };
        });
        maxSays(`Find ${words}.`, `Znajdź: ${target.k === 'car' ? 'auto' : 'ciężarówkę'}, kolor ${W(target.c).pl}.`);
      }
    };

    function end() {
      finished = true;
      // „skok”: bezbłędna 1. lekcja w jednostce, którą Leon już zna, otwiera całą jednostkę
      const jump = u.known && lv.k === 0 && mistakes === 0 && !ST.open[u.id];
      if (jump) { ST.open[u.id] = true; saveST(); }
      const extra = el('<div class="en-new"></div>');
      if (fresh.length) {
        extra.append(el(`<div class="en-new-title">Nowe słowa w albumie: ${fresh.length}</div>`));
        const row = el('<div class="en-stickers"></div>');
        fresh.forEach((id) => { const b = el(`<button class="en-sticker" aria-label="${W(id).en}">${wordPic(id)}<span class="w"></span></button>`); b.querySelector('.w').textContent = W(id).en; b.onclick = () => say([{ en: cap(W(id).en) }], { force: true }); row.append(b); });
        extra.append(row);
      }
      const praise = jump ? `Te słowa już znasz! Cała jednostka ${u.name} jest otwarta.` : mistakes >= 3 ? pick(PRAISE.persist) : pick(PRAISE.english);
      L.finish('english', idx, { kind: 'english', bonus: !hint, mistakes, text: `Great job, ${KID.name}!`, sayParts: [{ en: `Great job, ${KID.name}!` }, praise], extra });
      const winBox = document.querySelector('.overlay .win'); if (winBox) winBox.prepend(el(`<div class="en-win-max">${maxSVG('happy')}</div>`));
    }
    after(next, 50);
  }

  /* ---------- panel rodzica ---------- */
  L.panel((sec, choice) => {
    const s = sec('Angielski z Maxem');
    choice(s, 'Lektor w innych trybach', [['pl', 'Polski'], ['kurs', 'Słowa z kursu (zalecane)']], () => L.settings.enVoice, (v) => { L.settings.enVoice = v; });
    s.append(el(`<div class="prow"><div class="pnote">„Słowa z kursu”: w malowaniu i mozaice Max mówi po angielsku tylko te nazwy kolorów i liczby, które ${KID.name} już zna. Reszta zostaje po polsku.</div></div>`));
    choice(s, 'Lekcje angielskiego', [[false, 'Po kolei'], [true, 'Wszystkie otwarte']], () => !!L.settings.enAll, (v) => { L.settings.enAll = v; });
    // głos Maxa
    const vs = L.voicesEn(), vr = el('<div class="prow"><div class="plabel">Głos Maxa</div><div class="pbtns wrap"></div></div>'); s.append(vr);
    const cur = L.enVoice();
    if (!vs.length) vr.append(el('<div class="pnote">Brak angielskiego głosu na tym urządzeniu. Na iPadzie: Ustawienia → Dostępność → Treść mówiona → Głosy → Angielski (USA) → Samantha. Na Androidzie: Ustawienia → Zamiana tekstu na mowę.</div>'));
    vs.filter((v) => (v.lang || '').replace('_', '-').toLowerCase() === 'en-us').slice(0, 6).forEach((v) => {
      const b = el('<button class="pill-btn"></button>'); b.textContent = v.name; b.classList.toggle('on', cur && cur.name === v.name);
      b.onclick = () => { L.settings.enVoiceName = v.name; L.saveSettings(); vr.querySelectorAll('.pill-btn').forEach((x) => x.classList.toggle('on', x === b)); say([{ en: `Hello, ${KID.name}!` }], { force: true }); };
      vr.querySelector('.pbtns').append(b);
    });
    const test = el(`<button class="pill-btn">Posłuchaj: Hello, ${KID.name}!</button>`); test.onclick = () => say([{ en: `Hello, ${KID.name}!` }], { force: true }); vr.querySelector('.pbtns').append(test);
    // poznane słowa
    const ids = Object.keys(ST.w).filter((id) => EN_WORDS[id]);
    const tbl = el(`<table class="ptable en-ptable"><tr><th></th><th>Słowo</th><th>Po polsku</th><th>Stan</th></tr></table>`);
    ids.forEach((id) => {
      const tr = el('<tr><td><button class="pill-btn en-say" aria-label="Posłuchaj"></button></td><td class="en-w"></td><td></td><td><span class="en-st"></span></td></tr>');
      tr.querySelector('button').innerHTML = L.IC.speaker; tr.querySelector('button').onclick = () => say([{ en: W(id).en }], { force: true });
      tr.querySelector('.en-w').textContent = W(id).en; tr.children[2].textContent = W(id).pl;
      const stt = status(id), sp = tr.querySelector('.en-st'); sp.textContent = stt; sp.className = 'en-st ' + (stt === 'umie' ? 'a' : stt === 'ćwiczone' ? 'b' : 'c');
      tbl.append(tr);
    });
    const wr = el('<div class="prow"><div class="plabel"></div></div>'); wr.querySelector('.plabel').textContent = `Poznane słowa: ${ids.length}`; s.append(wr);
    if (ids.length) { const sc = el('<div class="en-pwords"></div>'); sc.append(tbl); s.append(sc); }
    // zróbcie razem
    const open = EN_UNITS.filter((u) => L.stars(`en-${u.id}-4`) > 0 || L.stars(`en-${u.id}-1`) > 0);
    const tr = el(`<div class="prow"><div class="plabel">Zróbcie razem (tu ${KID.name} mówi na głos, bez mikrofonu)</div></div>`); s.append(tr);
    if (!open.length) s.append(el('<div class="prow"><div class="pnote">Pierwsza karta pojawi się po pierwszej lekcji angielskiego.</div></div>'));
    const cards = el('<div class="en-together"></div>');
    open.forEach((u) => { const t = EN_TOGETHER[u.id]; const c = el('<div class="en-tcard"><b></b><span></span></div>'); c.querySelector('b').textContent = `${u.name} · ${t[0]}`; c.querySelector('span').textContent = t[1]; cards.append(c); });
    s.append(cards);
    // wyzerowanie postępu (dwa stuknięcia, bez okienek przeglądarki)
    const rb = el('<button class="pill-btn en-reset">Wyzeruj postęp angielskiego</button>');
    let armed = 0;
    rb.onclick = () => {
      if (Date.now() - armed > 4000) { armed = Date.now(); rb.textContent = 'Na pewno? Stuknij jeszcze raz'; return; }
      ST.w = {}; ST.open = {}; saveST(); LEVELS.english.forEach((x) => L.clearStars && L.clearStars(x.id));
      rb.textContent = 'Wyzerowano'; rb.disabled = true;
    };
    s.append(rb);
  });

  /* ---------- rejestracja ---------- */
  showScreen = (node) => L.showNode(node);
  L.register('english', playLesson);
  L.screen('english', showRoad);
  L.thumb('english', () => `<div class="en-thumb">${maxSVG('talk')}</div>`);
  L.en = { ST, maxSVG, wordPic }; // dla testów
})();
