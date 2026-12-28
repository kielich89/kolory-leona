/* „Mój świat”: pomalowane pojazdy mieszkają w garażu, a dinozaury w dolinie. Bez punktów, sklepu i kar; nic stąd nie znika.
   Obrazek trafia tu po ukończeniu w „Stuknij i pomaluj” albo „Maluj palcem”. Białe obrazki otwierają malowanie, kolorowe ożywają. */
(() => {
  'use strict';
  const L = window.Leon, { el, hex, IC } = L;

  /* Kolory krajobrazu w każdym wyglądzie gry (klasyczny korzysta z zeszytu). */
  const SK = {
    zeszyt: { ink: '#1A2B4C', wait: '#6F88AE', sw: 4, sky: '#F4F8FD', surf: '#FFFFFF', prim: '#2350C8', hl: '#FFD84D',
      wall: '#FFFFFF', inside: '#DCE8F8', slab: '#2350C8', road: '#8497B8', dash: '#FFFFFF', path: '#EBD7B0', ground: '#BFE3AE', hillA: '#DDF0D2', hillB: '#CBE8BD', water: '#A9D8F7', rock: '#E3CDB6', lava: '#F2703D', leaf: '#5DB56A', trunk: '#C99A62', cloud: '#FFFFFF', hatch: 'rgba(26,43,76,.13)' },
    kosmos: { ink: '#1A1B4B', wait: '#7074B8', sw: 4, sky: '#1E2160', surf: '#F1EFFF', prim: '#FF7A59', hl: '#FFD84D',
      wall: '#F1EFFF', inside: '#B7BAF0', slab: '#FF7A59', road: '#4A4FB5', dash: '#FFD84D', path: '#C9B8F5', ground: '#9A8FEA', hillA: '#5B4BDB', hillB: '#7A6BE4', water: '#6FD9F2', rock: '#D3B9F2', lava: '#FF7A59', leaf: '#7EE0C3', trunk: '#F49BD8', cloud: '#3A3F9E' },
    plastelina: { ink: '#34204F', wait: '#8C78A6', sw: 6, sky: '#FFE27A', surf: '#FFFFFF', prim: '#6C3FD1', hl: '#FF5D8F',
      wall: '#FF9DBB', inside: '#FFF3CF', slab: '#6C3FD1', road: '#8A78B8', dash: '#FFFFFF', path: '#FFC58A', ground: '#8EDB7A', hillA: '#9BDFD0', hillB: '#B9E88F', water: '#8FBEFF', rock: '#FFB36B', lava: '#FF5D8F', leaf: '#3FB984', trunk: '#C98455', cloud: '#FFFFFF' }
  };
  const TITLE = 'Mój świat';
  const look = () => (SK[L.settings.look] ? L.settings.look : 'zeszyt');

  /* Mieszkańcy: box = gdzie w obrazku naprawdę coś jest (bez pustych marginesów), move = jak się rusza,
     at = [środek x, podłoże y, szerokość] na tablecie w poziomie (scena 1180 × 820). */
  const PLACES = {
    garaz: { name: 'Garaż', say: 'w garażu', items: {
      'tw-1f681': { box: [4, 33, 596, 567], move: 'fly', at: [236, 232, 116] }, 'tw-2708': { box: [6, 10, 590, 594], move: 'fly', at: [640, 234, 118] },
      auto: { box: [40, 60, 570, 273], move: 'right', at: [165, 384, 150] }, wyscigowka: { box: [22, 60, 570, 273], move: 'right', at: [355, 384, 156] }, 'tw-1f697': { box: [0, 233, 600, 586], move: 'left', at: [545, 384, 124] }, 'tw-1f693': { box: [0, 200, 600, 586], move: 'left', at: [735, 384, 124] },
      'tw-1f3ce': { box: [0, 250, 600, 586], move: 'left', at: [165, 524, 126] }, 'tw-1f68c': { box: [0, 167, 600, 586], move: 'left', at: [355, 524, 124] }, 'tw-1f69a': { box: [0, 133, 600, 583], move: 'left', at: [545, 524, 116] }, ciezarowka: { box: [40, 70, 562, 273], move: 'right', at: [735, 524, 148] },
      'tw-1f692': { box: [0, 133, 600, 586], move: 'left', at: [197, 684, 124] }, 'tw-1f69c': { box: [17, 83, 600, 586], move: 'left', at: [450, 684, 118] }, 'tw-1f682': { box: [0, 50, 600, 600], move: 'left', at: [703, 684, 118] }, 'tw-1f3d7': { box: [4, 4, 581, 600], move: 'sway', at: [975, 684, 178] } } },
    dolina: { name: 'Dolina', say: 'w dolinie', items: {
      'tw-1f995': { box: [30, 3, 590, 600], move: 'stomp', tag: [.52, .2], at: [560, 474, 118] }, 'tw-1f409': { box: [0, 0, 583, 600], move: 'stomp', at: [800, 470, 118] }, diplodok: { box: [18, 68, 505, 372], move: 'stomp', at: [220, 640, 240] },
      'tw-1f40a': { box: [0, 211, 600, 600], move: 'stomp', at: [640, 640, 138] }, 'tw-1f996': { box: [4, 12, 596, 600], move: 'stomp', at: [950, 700, 204] }, stegozaur: { box: [30, 98, 592, 382], move: 'stomp', at: [480, 792, 240] } } }
  };
  const placeOf = (pic) => Object.keys(PLACES).find((k) => PLACES[k].items[pic]) || '';
  const has = (scheme, pic) => scheme && SCHEMES[scheme] && SCHEMES[scheme].pic === pic;

  /* ---------- co jest już pomalowane ---------- */
  const MODES_IN = ['tap', 'paint'], on = (m) => !L.settings.modesOff.includes(m);
  const levelsOf = (pic) => MODES_IN.flatMap((m) => LEVELS[m].map((lv, idx) => ({ m, lv, idx }))).filter((x) => has(x.lv.scheme, pic));
  /* zestaw kolorów, w którym obrazek był ostatnio pomalowany, albo '' gdy jeszcze czeka na farby */
  function paintedAs(pic) {
    const done = levelsOf(pic).filter((x) => L.stars(x.lv.id)); if (!done.length) return '';
    const last = L.load('leon-swiat', {})[pic];
    return has(last, pic) ? last : done[0].lv.scheme;
  }
  let fresh = ''; // obrazek, który właśnie trafił do świata po raz pierwszy
  /* wywoływane przy przyznawaniu gwiazdek, zanim poziom zostanie zapisany */
  function painted(modeId, lv) {
    fresh = ''; const pic = MODES_IN.includes(modeId) && lv.scheme ? SCHEMES[lv.scheme].pic : '';
    if (!pic || !placeOf(pic)) return;
    if (!paintedAs(pic)) fresh = pic;
    const all = L.load('leon-swiat', {}); all[pic] = lv.scheme; L.save('leon-swiat', all);
  }
  function openPainting(pic, place) {
    // w każdym trybie najłatwiejszy poziom obrazka: „z pamięci” i „precyzja” tylko wtedy, gdy nie ma innego
    const ways = MODES_IN.filter(on).map((m) => { const all = levelsOf(pic).filter((y) => y.m === m); return all.find((y) => !y.lv.memory && !y.lv.precise) || all[0]; }).filter(Boolean);
    if (!ways.length) return;
    const go = (x) => L.play(x.m, x.idx, { world: place, only: ways.length < 2 }), last = ways.find((x) => x.m === L.lastPaint());
    L.sfx.pick();
    if (last || ways.length < 2) go(last || ways[0]); else askWay(ways, go);
  }
  /* pierwsze malowanie: dziecko wybiera sposób, a lektor czyta pytanie i nazwy (podświetla się ta, którą czyta) */
  function askWay(ways, go) {
    const ASK = 'W jaki sposób chcesz malować?', modes = ways.map((x) => MODES.find((m) => m.id === x.m));
    const o = el(`<div class="overlay w-ask" role="dialog" aria-modal="true" aria-label="${ASK}"><div class="win"><div class="w-ask-top"><div class="dialog-text">${ASK}</div><button class="icon-btn ear" aria-label="Powtórz pytanie">${IC.speaker}</button></div>
      <div class="w-ways">${modes.map((m) => `<button class="w-way" data-way="${m.id}">${L.modeIcon(m)}<span>${m.name}</span></button>`).join('')}</div></div></div>`);
    const btns = [...o.querySelectorAll('.w-way')], light = (b) => btns.forEach((x) => x.classList.toggle('said', x === b));
    let hush = null;
    const say = () => { light(null); hush = L.speakSeq([ASK, ...modes.map((m, i) => ({ pl: m.name, start: () => light(btns[i]) }))], { rate: .9, done: () => light(null) }); };
    btns.forEach((b, i) => { b.onclick = () => { L.sfx.pick(); go(ways[i]); }; });
    o.querySelector('.ear').onclick = () => { L.sfx.pick(); say(); };
    o.onclick = (e) => { if (e.target === o) { hush(); o.remove(); } }; // stuknięcie obok zamyka pytanie
    document.body.append(o); say();
  }

  /* ---------- rysowanie ---------- */
  function picture(pic, scheme, S) {
    const p = PICTURES[pic], [x0, y0, x1, y1] = PLACES[placeOf(pic)].items[pic].box, map = scheme && SCHEMES[scheme].map;
    const w = (scheme ? 8 : 7) * p.vb[0] / 600;
    return `<svg aria-hidden="true" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}"><g stroke="${scheme ? S.ink : S.wait}" stroke-width="${w}" stroke-linejoin="round"${scheme ? '' : ' fill="#FFFFFF"'}>${p.parts.filter((q) => !/^sun/.test(q.k)).map((q) => `<path d="${q.d}"${scheme ? ` fill="${hex(map[q.k])}"` : ''}${q.rule ? ` fill-rule="${q.rule}"` : ''}/>`).join('')}</g>${p.decor.map((d) => `<circle cx="${d[0]}" cy="${d[1]}" r="${d[2]}" fill="${scheme ? S.ink : S.wait}"/>`).join('')}</svg>`;
  }
  let uid = 0;
  /* pędzle do krajobrazu; id wzorów są niepowtarzalne, bo na stronie bywa kilka scen naraz */
  function brushes(S) {
    const id = 'sw' + (++uid), st = (k) => `stroke="${S.ink}" stroke-width="${S.sw / (k || 1)}" stroke-linejoin="round" stroke-linecap="round"`;
    const palm = (x, y, k) => S === SK.kosmos
      ? `<g transform="translate(${x} ${y}) scale(${k})" ${st(k)}><path d="M-7 0L-5 -90H5L7 0Z" fill="${S.trunk}"/><circle cy="-116" r="42" fill="${S.leaf}"/><circle cx="-34" cy="-72" r="24" fill="${S.leaf}"/><circle cx="33" cy="-66" r="19" fill="${S.leaf}"/></g>`
      : `<g transform="translate(${x} ${y}) scale(${k})" ${st(k)}><path d="M-10 0C-4 -50 0 -90 14 -130L28 -126C16 -86 14 -46 14 0Z" fill="${S.trunk}"/><g fill="${S.leaf}"><path d="M20 -130C-10 -168 -52 -160 -72 -122C-44 -134 -14 -132 20 -130Z"/><path d="M20 -130C50 -172 94 -162 112 -122C84 -136 54 -134 20 -130Z"/><path d="M20 -130C-14 -136 -46 -112 -48 -74C-28 -98 -6 -114 20 -130Z"/><path d="M20 -130C54 -138 84 -112 86 -76C66 -100 44 -114 20 -130Z"/><path d="M20 -130C2 -170 16 -196 40 -204C38 -176 36 -152 20 -130Z"/></g></g>`;
    return {
      st, palm,
      defs: S.hatch ? `<defs><pattern id="${id}h" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 5.5H11" stroke="${S.hatch}" stroke-width="3"/></pattern><pattern id="${id}g" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M0 0H28M0 0V28" stroke="#D6E4F5" stroke-width="3"/></pattern></defs>` : '',
      sky: (w, h) => {
        let s = `<rect width="${w}" height="${h}" fill="${S.hatch ? `url(#${id}g)` : S.sky}"/>`;
        if (S === SK.kosmos) for (let i = 0, x = 7; i < Math.round(w * h / 14000); i++) { x = (x * 733 + 191) % 11807; s += `<circle cx="${x % Math.round(w)}" cy="${(x * 7) % Math.round(h * .7)}" r="${i % 5 ? 1.6 : 2.8}" fill="#FFFFFF"/>`; }
        return s;
      },
      cloud: (x, y, k) => S === SK.kosmos ? `<g transform="translate(${x + 54 * k} ${y + 34 * k}) scale(${k * .8}) rotate(-16)"><circle r="46" fill="#F49BD8"/><ellipse rx="78" ry="18" fill="none" stroke="#FFD84D" stroke-width="8"/><path d="M-46 0A46 46 0 0 1 46 0Z" fill="#F49BD8"/></g>`
        : `<path transform="translate(${x} ${y}) scale(${k})" d="M20 60C-10 60 -8 22 24 26C28 -6 78 -8 84 20C118 8 134 60 98 60Z" fill="${S.cloud}" ${st(k)}/>`,
      shape: (d, f, plain) => `<path d="${d}" fill="${f}" ${st()}/>${S.hatch && !plain ? `<path d="${d}" fill="url(#${id}h)"/>` : ''}`,
      volcano: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-240 336L-66 8Q-54 -10 -32 0Q-6 12 20 -2Q40 -12 52 8L254 366V416H-240Z" fill="${S.rock}" ${st(k)}/><path d="M-66 8Q-54 -10 -32 0Q-6 12 20 -2Q40 -12 52 8L64 30Q50 76 32 44Q16 26 8 76Q-2 128 -20 72Q-32 38 -48 60Q-66 72 -78 30Z" fill="${S.lava}" ${st(k)}/></g>`,
      pond: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-170 -28C-80 -64 120 -58 160 -14C198 30 100 60 -20 56C-140 52 -240 6 -170 -28Z" fill="${S.water}" ${st(k)}/><path d="M-148 4q14 -9 28 0t28 0M84 18q12 -9 24 0t24 0" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/></g>`,
      road: (y, h, w) => `<path d="M-20 ${y}H${w + 20}V${y + h}H-20Z" fill="${S.road}" ${st()}/><path d="M10 ${y + h / 2}H${w}" stroke="${S.dash}" stroke-width="${h / 14}" stroke-dasharray="46 34"/>`,
      stub: (y, h, x) => `<path d="M-20 ${y}H${x}Q${x + h * .46} ${y + 4} ${x + h * .46} ${y + h / 2}Q${x + h * .46} ${y + h - 4} ${x} ${y + h}H-20Z" fill="${S.road}" ${st()}/><path d="M-24 ${y + h / 2}H${x + 12}" stroke="${S.dash}" stroke-width="${h / 14}" stroke-dasharray="46 34"/>`
    };
  }
  /* mieszkaniec w prostokącie najwyżej maxW × maxH, stojący na podłożu y; hit = pole dotyku */
  function stand(place, pic, cx, y, maxW, maxH, hit) {
    const [x0, y0, x1, y1] = PLACES[place].items[pic].box, k = Math.min(maxW / (x1 - x0), maxH / (y1 - y0)), w = (x1 - x0) * k, h = (y1 - y0) * k;
    return { pic, x: cx - w / 2, y: y - h, w, h, hit: hit || null };
  }

  /* ---------- garaż ----------
     Trzy układy: tablet w poziomie (z makiety), telefon albo tablet w pionie (wieża po 3 auta na piętrze), telefon w poziomie (2 długie piętra).
     W każdym widać wszystkie pojazdy naraz, całe, bez przewijania. */
  const FLEET = Object.keys(PLACES.garaz.items);
  function garage(S, W, H, kind, top) {
    const B = brushes(S), items = []; let s = B.defs + B.sky(W, H), road;
    /* piętra: x0..x1 to ściany, rows = lista pięter z góry na dół */
    const house = (x0, x1, roof, fh, slab, rows, wall) => {
      let o = `<path d="M${x0} ${roof + fh * rows.length}V${roof}H${x1}V${roof + fh * rows.length}Z" fill="${S.wall}" ${B.st()}/>`;
      rows.forEach((row, r) => {
        const y = roof + r * fh, base = y + fh - (r < rows.length - 1 ? slab : 0), a = x0 + wall, cw = (x1 - x0 - 2 * wall) / row.length;
        o += `<rect x="${a}" y="${y + slab * .6}" width="${x1 - x0 - 2 * wall}" height="${base - y - slab * .6}" fill="${S.inside}"/>`;
        for (let i = 1; i < row.length; i++) o += `<path d="M${a + cw * i} ${y + slab * .6}v${fh * .16}" ${B.st()}/>`;
        row.forEach((pic, i) => items.push(stand('garaz', pic, a + cw * (i + .5), base, cw - 16, (base - y - slab * .6) * .86, [a + cw * i + 2, y + slab * .6, cw - 4, base - y - slab * .6])));
        if (r < rows.length - 1) o += `<rect x="${x0}" y="${base}" width="${x1 - x0}" height="${slab}" fill="${S.slab}" ${B.st()}/>`;
      });
      return o + `<rect x="${x0 - 8}" y="${roof - slab * .4}" width="${x1 - x0 + 16}" height="${slab}" rx="${S.hatch ? 0 : slab / 2}" fill="${S.slab}" ${B.st()}/>`;
    };
    const pad = (cx, y, rx) => `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${rx / 10}" fill="${S.hl}" ${B.st()}/>`;
    if (kind === 'wide') {
      const dx = (W - 1180) / 2, dy = H - 820;
      s += `<g transform="translate(${dx} ${dy})">${B.cloud(930, 130, 1.1)}${S === SK.plastelina ? B.cloud(1050, 260, .7) : ''}${B.shape('M860 700C930 520 1080 470 1200 500C1340 536 1500 470 1900 520V720H860Z', S.hillA)}${B.shape('M940 700C990 640 1080 606 1200 594C1400 580 1600 640 1900 600V720H940Z', S.hillB)}${B.shape('M-700 640H890C940 640 960 668 985 700H1900V840H-700Z', S.ground)}`;
      s += `<path d="M44 684V250H856V684Z" fill="${S.wall}" ${B.st()}/>` + [[272, 112], [412, 112], [552, 132]].map(([y, h]) => `<rect x="70" y="${y}" width="760" height="${h}" fill="${S.inside}"/>`).join('');
      [[272, 4], [412, 4], [552, 3]].forEach(([y, n]) => { for (let i = 1; i < n; i++) s += `<path d="M${70 + 760 * i / n} ${y}v26" ${B.st()}/>`; });
      s += [384, 524].map((y) => `<rect x="44" y="${y}" width="812" height="28" fill="${S.slab}" ${B.st()}/>`).join('') + `<rect x="28" y="236" width="844" height="30" rx="${S.hatch ? 0 : 15}" fill="${S.slab}" ${B.st()}/>` + pad(236, 236, 104);
      s += `<g transform="translate(${-dx} 0)">${B.road(684, 112, W)}</g>${B.palm(1100, 668, .72)}</g>`;
      const hits = (cx, y, n, h) => [dx + cx - 380 / n + 2, dy + y - h, 760 / n - 4, h];
      FLEET.forEach((pic, i) => { const [cx, y, w] = PLACES.garaz.items[pic].at; items.push(stand('garaz', pic, dx + cx, dy + y, w, 400, i < 2 ? null : i < 6 ? hits(cx, y, 4, 112) : i < 10 ? hits(cx, y, 4, 112) : i < 13 ? hits(cx, y, 3, 132) : null)); });
      road = [dy + 684, 112];
    } else {
      const low = kind === 'low', rh = low ? 40 : 66, gy = H - (low ? 10 : 24), ry = gy - rh, rows = low ? [FLEET.slice(2, 8), FLEET.slice(8)] : [FLEET.slice(2, 5), FLEET.slice(5, 8), FLEET.slice(8, 11), FLEET.slice(11)];
      const gw = low ? Math.min(W - 24, 980) : Math.min(W - 20, 470), x0 = (W - gw) / 2, x1 = x0 + gw, slab = low ? 15 : 18;
      const fh = low ? (ry - 88) / 2 : Math.min(158, (ry - top - 10) / 4.95), roof = ry - fh * rows.length, air = low ? 74 : Math.min(120, fh * .84);
      if (low) s += B.cloud(W * .3, 14, .5);
      s += B.shape(`M-20 ${ry - fh * 1.2}C${W * .3} ${ry - fh * 1.7} ${W * .7} ${ry - fh * 1.1} ${W + 20} ${ry - fh * 1.5}V${ry + 20}H-20Z`, S.hillA) + B.shape(`M-20 ${ry - 16}H${W + 20}V${H + 20}H-20Z`, S.ground);
      s += house(x0, x1, roof, fh, slab, rows, low ? 12 : 10) + B.road(ry, rh, W);
      const ax = low ? [W * .2, W * .44] : [x0 + gw * .27, x0 + gw * .74], ay = roof - slab * .4 - 2;
      s += pad(ax[0], ay, low ? 58 : 66);
      ax.forEach((cx, i) => items.unshift(stand('garaz', FLEET[1 - i], ax[1 - i], ay, air, air)));
      road = [ry, rh];
    }
    return { svg: s, items, road };
  }

  /* ---------- dolina dinozaurów ---------- */
  const HERD = Object.keys(PLACES.dolina.items);
  function valley(S, W, H, kind, top) {
    const B = brushes(S), items = []; let s = B.defs + B.sky(W, H), road;
    const put = (pic, cx, y, w, h) => items.push(stand('dolina', pic, cx, y, w, h));
    if (kind === 'wide') {
      const dx = (W - 1180) / 2, dy = H - 820;
      s += `<g transform="translate(${dx} ${dy})">${B.cloud(330, 120, 1)}${S === SK.plastelina ? B.cloud(60, 160, .8) : ''}${B.volcano(946, 224, 1)}`;
      s += B.shape('M-700 520C-440 420 -180 600 -20 500C60 380 260 340 420 420C520 470 600 480 720 460C860 430 1040 410 1200 470C1400 540 1600 430 1900 480V760H-700Z', S.hillA) + B.shape('M-700 580C-460 520 -200 660 -20 600C160 520 380 520 560 560C760 600 960 540 1200 600C1400 650 1600 560 1900 600V840H-700Z', S.hillB);
      s += B.pond(640, 594, 1) + B.shape('M-700 684H1900V840H-700Z', S.ground) + B.shape('M-700 696C-400 706 -200 704 -20 700C300 690 900 712 1200 700C1500 690 1700 706 1900 700V788C1600 794 1400 784 1200 788C900 800 300 776 -20 796C-300 800 -500 786 -700 792Z', S.path, 1);
      s += `<g transform="translate(${-dx} 0)">${B.stub(684, 112, 64 + dx)}</g>${B.palm(66, 600, 1)}${B.palm(1112, 636, 1.15)}${B.palm(436, 512, .6)}</g>`;
      HERD.forEach((pic) => { const [cx, y, w] = PLACES.dolina.items[pic].at; put(pic, dx + cx, dy + y, w, 400); });
      road = [dy + 700, 92];
    } else if (kind === 'low') {
      const X = (t) => W * t, gy = H - 72;
      s += B.cloud(X(.34), 12, .6) + B.volcano(X(.52), 66, .46);
      s += B.shape(`M-20 190C${X(.14)} 140 ${X(.3)} 170 ${X(.44)} 196C${X(.6)} 222 ${X(.8)} 176 ${W + 20} 190V${H}H-20Z`, S.hillA) + B.shape(`M-20 236C${X(.2)} 206 ${X(.4)} 226 ${X(.6)} 246C${X(.76)} 262 ${X(.9)} 230 ${W + 20} 240V${H}H-20Z`, S.hillB);
      s += B.palm(X(.3), 212, .46) + B.palm(X(.96), 250, .56) + B.pond(X(.43), 268, .56) + B.shape(`M-20 ${gy}H${W + 20}V${H + 20}H-20Z`, S.ground) + B.shape(`M-20 ${gy + 8}C${X(.3)} ${gy + 4} ${X(.7)} ${gy + 14} ${W + 20} ${gy + 8}V${H - 10}C${X(.7)} ${H - 6} ${X(.3)} ${H - 14} -20 ${H - 8}Z`, S.path, 1) + B.stub(gy + 6, 56, 30);
      put('tw-1f995', X(.19), 172, 110, 98); put('tw-1f409', X(.74), 192, 110, 104);
      put('diplodok', X(.15), 300, 180, 112); put('tw-1f40a', X(.43), 288, 104, 84); put('tw-1f996', X(.65), 314, 130, 126); put('stegozaur', X(.86), H - 18, 176, 100);
      road = [gy + 8, 54];
    } else {
      const y = (t) => top + (H - top) * t, u = Math.min(1, (H - top) / 830), o = (W - 412) / 2, X = (v) => o + v;
      s += B.cloud(X(40), y(.03), .9) + B.volcano(X(290), y(.05), .52 * u + .02);
      s += B.shape(`M-20 ${y(.33)}C${X(60)} ${y(.26)} ${X(170)} ${y(.27)} ${X(230)} ${y(.31)}C${X(290)} ${y(.345)} ${X(360)} ${y(.3)} ${W + 20} ${y(.32)}V${H}H-20Z`, S.hillA) + B.shape(`M-20 ${y(.5)}C${X(90)} ${y(.45)} ${X(220)} ${y(.5)} ${X(280)} ${y(.515)}C${X(340)} ${y(.53)} ${X(380)} ${y(.49)} ${W + 20} ${y(.5)}V${H}H-20Z`, S.hillB);
      s += B.palm(X(206), y(.375), .6 * u) + B.palm(X(24), y(.80), .7 * u) + B.pond(X(170), y(.735), .62 * Math.max(.8, u)) + B.shape(`M-20 ${y(.845)}H${W + 20}V${H + 20}H-20Z`, S.ground);
      s += B.shape(`M-20 ${y(.86)}C${X(120)} ${y(.853)} ${X(300)} ${y(.868)} ${W + 20} ${y(.86)}V${H - 16}C${X(300)} ${H - 10} ${X(120)} ${H - 20} -20 ${H - 14}Z`, S.path, 1) + B.stub(y(.857), H - 14 - y(.857), 24 + o);
      put('tw-1f995', X(96), y(.39), 140 * u, 170 * u); put('tw-1f409', X(318), y(.405), 140 * u, 160 * u); put('diplodok', X(124), y(.62), 216, 176 * u);
      put('tw-1f996', X(322), y(.69), 156, 200 * u); put('tw-1f40a', X(170), y(.76), 130, 100 * u); put('stegozaur', X(256), H - 26, 220, 140 * u);
      road = [y(.86), H - 16 - y(.86)];
    }
    return { svg: s, items, road };
  }

  /* ---------- ekran ---------- */
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* ruch mieszkańca: auta wyjeżdżają i wracają z drugiej strony, latające robią rundkę, dinozaury tupią */
  function frames(move, x, w, W) {
    const out = -(x + w + 40), back = W - x + 40;
    if (move === 'left') return [[{ transform: 'none' }, { transform: 'translateX(8px)', offset: .08 }, { transform: `translateX(${out}px)`, offset: .5 }, { transform: `translateX(${back}px)`, offset: .5001 }, { transform: 'none' }], 3000, 1];
    if (move === 'right') return [[{ transform: 'none' }, { transform: 'translateX(-8px)', offset: .08 }, { transform: `translateX(${back}px)`, offset: .5 }, { transform: `translateX(${out}px)`, offset: .5001 }, { transform: 'none' }], 3000, 1];
    if (move === 'fly') { const d = Math.max(-x + 10, Math.min(W - x - w - 10, x < W / 2 ? 150 : -150)); return [[{ transform: 'none' }, { transform: `translate(${d * .4}px, -26px) rotate(6deg)` }, { transform: `translate(${d}px, -10px) rotate(-5deg)` }, { transform: 'none' }], 3000, 1]; }
    const a = move === 'sway' ? 4 : 6, up = move === 'sway' ? '' : ' translateY(-8%)';
    return [[{ transform: 'none' }, { transform: `rotate(-${a}deg)${up}` }, { transform: 'none' }, { transform: `rotate(${a}deg)${up}` }, { transform: 'none' }], 750, 4];
  }
  function showWorld(place, arrived) {
    place = PLACES[place] ? place : 'garaz';
    const P = PLACES[place], S = SK[look()], pics = Object.keys(P.items);
    let arriving = arrived && P.items[arrived] && paintedAs(arrived) && !calm() ? arrived : '';
    const s = el(`<div class="screen world" style="--w-sky:${S.sky};--w-ink:${S.ink};--w-hl:${S.hl};--w-prim:${S.prim}"><div class="w-view"></div></div>`);
    const ICON = { garaz: '<path d="M3 20V10l9-6 9 6v10M7 20v-7h10v7M7 16.5h10"/>', dolina: '<path d="M3 20l6-12h6l6 12zM9 8c0-3 2-2 3-5 1 3 3 2 3 5"/>' };
    const tabs = Object.keys(PLACES).map((k) => `<button class="icon-btn w-tab${k === place ? ' cur' : ''}" data-w="${k}" aria-label="${PLACES[k].name}"${k === place ? ' aria-current="page"' : ''}>${L.svgIcon(ICON[k])}<span>${PLACES[k].name}</span></button>`).join('');
    const bar = L.bar(TITLE, L.showMenu, `${tabs}<button class="icon-btn ear" aria-label="Powtórz polecenie">${IC.speaker}</button>`);
    s.prepend(bar);
    bar.querySelectorAll('.w-tab').forEach((b) => { b.onclick = () => { L.sfx.pick(); showWorld(b.dataset.w); }; });
    const left = () => pics.filter((k) => !paintedAs(k)).length, canPaint = MODES_IN.some(on);
    const text = () => {
      const n = left(), who = place === 'garaz' ? 'pojazdy' : 'dinozaury';
      if (n === pics.length) return `To jest twój świat, ${KID.name}! Tu zamieszkają ${who}, które pomalujesz. Stuknij obrazek w ramce.`;
      if (!n) return `Brawo, ${KID.name}! Wszystkie ${who} są pomalowane. Stuknij, a się poruszą.`;
      return `Stuknij kolorowy obrazek, a się poruszy.${canPaint ? ' Białe czekają na twoje farby.' : ''}`;
    };
    bar.querySelector('.ear').onclick = () => { L.sfx.pick(); L.speak(text(), { force: true, rate: .9 }); };

    const view = s.querySelector('.w-view'); let live = [];
    function draw() {
      const pw = view.clientWidth, ph = view.clientHeight; if (!pw || !ph) return;
      live.forEach((a) => a.cancel()); live = [];
      const kind = pw / ph >= 1.15 ? (ph <= 520 ? 'low' : 'wide') : 'tall';
      const k = kind === 'wide' ? Math.min(pw / 1180, ph / 820) : kind === 'low' ? Math.min(pw / 760, ph / 380) : Math.min(pw / 412, ph / 700);
      const W = pw / k, H = ph / k, top = bar.offsetHeight / k;
      const sc = (place === 'garaz' ? garage : valley)(S, W, H, kind, top);
      const box = el(`<div class="w-scene" style="width:${W}px;height:${H}px;transform:scale(${k})"><svg class="w-land" aria-hidden="true" viewBox="0 0 ${W} ${H}">${sc.svg}</svg></div>`);
      const none = left() === pics.length, min = 64 / k; let first = true;
      sc.items.sort((a, b) => pics.indexOf(a.pic) - pics.indexOf(b.pic)).forEach((it) => {
        const as = paintedAs(it.pic), name = PICTURES[it.pic].name, wait = !as || arriving === it.pic;
        let [hx, hy, hw, hh] = it.hit || [it.x, it.y, it.w, it.h];
        if (hw < min) { hx -= (min - hw) / 2; hw = min; } if (hh < min) { hy -= (min - hh) / 2; hh = min; }
        const frame = arriving === it.pic || (none && first && canPaint); if (!as) first = false;
        const b = el(`<button class="w-item${wait ? ' wait' : ''}${frame ? ' hint' : ''}" data-pic="${it.pic}" aria-label="${as ? name : 'Pomaluj: ' + name}" style="left:${hx}px;top:${hy}px;width:${hw}px;height:${hh}px"><span class="w-pic" style="left:${it.x - hx}px;top:${it.y - hy}px;width:${it.w}px;height:${it.h}px">${picture(it.pic, wait ? '' : as, S)}</span>${as || !canPaint ? '' : `<i class="w-brush" style="--b:${Math.max(26, Math.min(40, 30 / k))}px">${IC.brush}</i>`}</button>`);
        const pic = b.querySelector('.w-pic'), tag = P.items[it.pic].tag, br = b.querySelector('.w-brush');
        if (tag && br) { br.style.right = 'auto'; br.style.left = it.x - hx + it.w * tag[0] + 'px'; br.style.top = it.y - hy + it.h * tag[1] + 'px'; }
        b.onclick = () => {
          if (!as) { if (canPaint) openPainting(it.pic, place); else L.speak(name); return; }
          if (arriving === it.pic) return;
          L.speak(name); L.moveSound(P.items[it.pic].move, 0);
          if (calm() || !pic.animate) return;
          pic.getAnimations().forEach((a) => a.cancel());
          const [fr, ms, n] = frames(P.items[it.pic].move, it.x, it.w, W); b.classList.add('go');
          const a = pic.animate(fr, { duration: ms, iterations: n, easing: 'ease-in-out' }); live.push(a);
          a.onfinish = () => b.classList.remove('go');
        };
        box.append(b);
      });
      view.replaceChildren(box);
      const it = sc.items.find((x) => x.pic === arriving); if (it) drive(box, it, paintedAs(arriving), W, sc.road); // ruch dopiero, gdy scena jest na stronie
    }
    /* świeżo pomalowany obrazek przyjeżdża drogą (dinozaur przychodzi ścieżką, helikopter przylatuje) i staje na swoim miejscu */
    function drive(box, it, as, W, road) {
      const move = P.items[it.pic].move, fromLeft = PICTURES[it.pic].vb[1] < 600, c = el(`<div class="w-come" aria-hidden="true" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px">${picture(it.pic, as, S)}</div>`);
      box.append(c); if (!c.animate) { settle(); return; }
      const x0 = fromLeft ? -it.x - it.w - 30 : W - it.x + 30, y0 = move === 'fly' ? -it.h * .3 : road[0] + road[1] * .82 - it.y - it.h, hop = place === 'dolina' ? ' rotate(4deg)' : '';
      const a = c.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${x0 * .5}px, ${y0}px)${hop}`, offset: .35 }, { transform: `translate(0, ${y0}px)`, offset: .68 }, { transform: 'none' }], { duration: 2600, delay: 350, fill: 'both', easing: 'ease-in-out' });
      live.push(a); a.onfinish = settle;
    }
    function settle() {
      if (!arriving) return;
      const name = PICTURES[arriving].name; arriving = ''; draw(); L.sfx.ok();
      L.speak(left() ? `${name} jest już ${P.say}!` : `${name} jest już ${P.say}! Brawo, ${KID.name}, masz tu już wszystkich!`); if (!left()) L.confetti();
    }
    L.showNode(s, 'czysty');
    draw(); // rozmiar jest znany od razu po wstawieniu ekranu
    const redraw = () => draw(); window.addEventListener('resize', redraw); L.onLeave(() => { window.removeEventListener('resize', redraw); live.forEach((a) => a.cancel()); });
    if (arriving) L.moveSound(P.items[arriving].move, .35); else L.speak(text());
  }

  /* ---------- wejścia: karta w menu i ekran wygranej ---------- */
  function menuCard() {
    const S = SK[look()];
    const as = (pic, d) => paintedAs(pic) || d;
    const g = garage(S, 1180, 820, 'wide', 0).svg, v = valley(S, 1180, 820, 'wide', 0).svg;
    const at = (pic, x, y, w) => { const [x0, y0, x1, y1] = PLACES[placeOf(pic)].items[pic].box, h = w * (y1 - y0) / (x1 - x0); return `<svg x="${x}" y="${y - h}" width="${w}" height="${h}" overflow="visible">${picture(pic, as(pic, pic === 'auto' ? 'auto1' : 'stego1'), S).replace('<svg ', `<svg width="${w}" height="${h}" `)}</svg>`; };
    const b = el(`<button class="world-card" aria-label="${TITLE}"><svg aria-hidden="true" viewBox="640 530 1130 290" preserveAspectRatio="xMidYMax slice" style="background:${S.sky}"><svg width="1180" height="820" viewBox="0 0 1180 820">${g}</svg><svg x="1180" width="1180" height="820" viewBox="0 0 1180 820">${v}</svg>${at('auto', 900, 774, 220)}${at('stegozaur', 1330, 786, 260)}</svg><span>${TITLE}</span></button>`);
    b.onclick = () => { L.sfx.pick(); showWorld('garaz'); };
    return MODES_IN.some(on) ? b : null;
  }
  const picOf = (modeId, lv) => (MODES_IN.includes(modeId) && lv.scheme && placeOf(SCHEMES[lv.scheme].pic) ? SCHEMES[lv.scheme].pic : '');
  /* na ekranie wygranej obrazek stoi na drodze, a obok jest jego dom; { place, say, dress } albo null */
  function winDoor(modeId, lv) {
    const pic = picOf(modeId, lv); if (!pic) return null;
    const place = placeOf(pic), S = SK[look()], st = `stroke="${S.ink}" stroke-width="4" stroke-linejoin="round"`, label = place === 'garaz' ? 'Do garażu' : 'Do doliny';
    const go = (y, r) => `<circle cx="118" cy="${y}" r="${r}" fill="${S.hl}" stroke="${S.ink}" stroke-width="4"/><path d="M107 ${y}h21M119 ${y - 9}l9 9-9 9" fill="none" stroke="${S.ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    const txt = (y) => `<text x="118" y="${y}" text-anchor="middle" font-weight="800" font-size="19" fill="${S === SK.kosmos ? S.ink : '#FFFFFF'}">${label}</text>`;
    const art = place === 'garaz'
      ? `<g ${st}><path d="M22 184V62H214V184Z" fill="${S.wall}"/><path d="M40 184V88H196V184Z" fill="${S.inside}"/><path d="M40 88H196V108H40Z" fill="${S.surf}"/><path d="M40 98H196"/><path d="M10 34H226V64H10Z" fill="${S.slab}"/></g>${go(146, 27)}${txt(56)}`
      : `<g ${st}><path d="M6 184L82 46Q90 34 102 40Q118 48 134 40Q146 34 152 46L226 184Z" fill="${S.rock}"/><path d="M82 46Q90 34 102 40Q118 48 134 40Q146 34 152 46L160 61Q152 84 140 68Q130 60 124 86Q117 104 108 78Q100 60 90 72Q80 78 74 60Z" fill="${S.lava}"/><path d="M36 106H200V136H36Z" fill="${S.slab}"/></g>${go(160, 21)}${txt(128)}`;
    return {
      say: fresh === pic ? (place === 'garaz' ? 'Teraz do garażu!' : 'Teraz do doliny!') : '',
      /* live = pasek z ożywionym obrazkiem na ekranie wygranej */
      dress(live, leave) {
        live.classList.add('live-road'); live.style.setProperty('--w-road', place === 'garaz' ? S.road : S.path); live.style.setProperty('--w-ink', S.ink);
        live.removeAttribute('aria-hidden'); live.firstElementChild.setAttribute('aria-hidden', 'true');
        const b = el(`<button class="w-door" aria-label="${label}"><svg aria-hidden="true" viewBox="4 28 228 158" preserveAspectRatio="xMaxYMax meet">${art}</svg></button>`);
        b.onclick = () => { L.sfx.pick(); leave(); showWorld(place, pic); }; live.append(b);
      }
    };
  }
  /* auta pomalowane przez Leona, do zabaw z liczbami (js/liczenie.js); left = obrazek jedzie w lewo */
  const CARS = ['auto', 'wyscigowka', 'ciezarowka', 'tw-1f697', 'tw-1f693', 'tw-1f3ce', 'tw-1f68c', 'tw-1f69a', 'tw-1f692', 'tw-1f69c'];
  const mine = () => CARS.filter(paintedAs).map((id) => ({ id, left: PLACES.garaz.items[id].move === 'left', svg: picture(id, paintedAs(id), { ink: '#2b2b2b' }) }));
  Object.assign(L.world, { menuCard, winDoor, painted, mine, show: showWorld, sayOf: (pic) => (placeOf(pic) ? PLACES[placeOf(pic)].say : '') });
  L.showWorld = showWorld;
})();
