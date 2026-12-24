/* Kolory Leona: trzy tryby rozwojowe (plan konsylium).
   Trasa po śladzie (grafomotoryka), Słuchaj i maluj (mowa, słuchanie, głoski), Rytmy i liczenie (matematyka). */
(() => {
  'use strict';
  const L = window.Leon;
  const { el, hex, pick, shuffle, speak, speakList, sfx, after } = L; // after: setTimeout, który milknie po zmianie ekranu
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const pulse = (node) => { node.classList.remove('pulse'); void node.getBoundingClientRect(); node.classList.add('pulse'); setTimeout(() => node.classList.remove('pulse'), 1600); };

  /* ======================= TRASA PO ŚLADZIE ======================= */
  const TRAIL_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
  const STEP = 5;
  /* „Teraz sam”: po śladzie Leon pisze to samo na pustej kartce, patrząc na wzór. Gra niczego nie ocenia, a krok można pominąć.
     o: { f, svg, info, paths, w, color, idx }; done(napisane) po stuknięciu przycisku. */
  function playSolo(lv, o, done) {
    const { f, svg, info } = o, box = svg.querySelector('.trails').getBBox(), m = 40, NS = 'http://www.w3.org/2000/svg';
    const PEN = Math.round(lv.w * 0.42), rules = ['top', 'mid', 'base', 'low'].map((k) => [k, lv.lines[k]]).filter(([, y]) => y > 8 && y < 592);
    const sheet = el(`<svg class="solo" viewBox="0 0 1000 600" role="img" aria-label="Pusta kartka"><rect width="1000" height="600" fill="#ffffff"/><g fill="none" stroke="#9db4d6" stroke-width="4">${rules.map(([k, y]) => `<path d="M20 ${y.toFixed(1)}H980"${k === 'base' ? '' : ' stroke-dasharray="14 14"'}/>`).join('')}</g><g class="ink" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${PEN}"></g></svg>`);
    const side = el(`<div class="panel solo-side"><div class="panel-title">Wzór</div><svg class="solo-pattern" aria-hidden="true" viewBox="${box.x - m} ${box.y - m} ${box.width + 2 * m} ${box.height + 2 * m}"><g fill="none" stroke="#1f2733" stroke-width="${PEN}" stroke-linecap="round" stroke-linejoin="round">${lv.paths.map((d) => `<path d="${d}"/>`).join('')}</g></svg>
      <div class="solo-btns"><button class="tool" aria-label="Cofnij kreskę">${L.IC.undo}</button><button class="wide-btn solo-ok"></button></div></div>`);
    const hidden = [svg, info, f.side.querySelector('.write-pic')].filter(Boolean); // wzór wystarczy, a na telefonie liczy się miejsce
    hidden.forEach((x) => { x.style.display = 'none'; }); svg.after(sheet); info.after(side);
    const ink = sheet.querySelector('.ink'), ok = side.querySelector('.solo-ok'), undo = side.querySelector('.tool');
    let cur = null, id = null, type = '', closed = false, saved = false;
    const wrote = () => [...ink.children].reduce((a, p) => a + p.getTotalLength(), 0) > 60; // przypadkowe dotknięcie to jeszcze nie pismo
    const upd = () => { ok.textContent = wrote() ? 'Gotowe!' : 'Dalej'; ok.classList.toggle('ready', wrote()); undo.disabled = !ink.children.length; };
    const point = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(sheet.getScreenCTM().inverse()); return [Math.max(0, Math.min(1000, p.x)), Math.max(0, Math.min(600, p.y))]; };
    /* gładka linia: krzywe przez środki odcinków */
    const smooth = (a) => { let d = `M${a[0]} ${a[1]}`; for (let j = 2; j < a.length; j += 2) d += j + 2 < a.length ? `Q${a[j]} ${a[j + 1]} ${((a[j] + a[j + 2]) / 2).toFixed(1)} ${((a[j + 1] + a[j + 3]) / 2).toFixed(1)}` : `L${a[j]} ${a[j + 1]}`; return d; };
    const draw = () => cur.node.setAttribute('d', cur.a.length > 2 ? smooth(cur.a) : `M${cur.a[0]} ${cur.a[1]}h.1`);
    const add = (e) => { const [x, y] = point(e), a = cur.a; if (Math.hypot(x - a[a.length - 2], y - a[a.length - 1]) >= 2) a.push(+x.toFixed(1), +y.toFixed(1)); };
    const back = () => { if (ink.lastChild) ink.lastChild.remove(); cur = null; id = null; upd(); };
    sheet.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (closed || !L.inputOk(e)) return;
      if (e.pointerType === 'pen' && (e.button === 5 || (e.buttons & 32))) { back(); return; } // gumka na końcu rysika cofa kreskę
      if (id !== null) { if (e.pointerType === 'pen' && type !== 'pen') back(); else return; } // rysik przejmuje od dłoni, a jej ślad znika
      id = e.pointerId; type = e.pointerType; try { sheet.setPointerCapture(id); } catch (x) { /* nic */ }
      const [x, y] = point(e), node = document.createElementNS(NS, 'path'); node.setAttribute('stroke', hex(o.color())); ink.append(node); cur = { node, a: [+x.toFixed(1), +y.toFixed(1)] }; draw();
    });
    sheet.addEventListener('pointermove', (e) => { if (!cur || e.pointerId !== id) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (evs.length ? evs : [e]).forEach(add); draw(); });
    const up = (e) => { if (e.pointerId !== id) return; id = null; cur = null; upd(); };
    sheet.addEventListener('pointerup', up); sheet.addEventListener('pointercancel', up);
    undo.onclick = () => { sfx.pick(); back(); };
    /* kartka trafia do „Moich obrazków” (na tym urządzeniu), także gdy Leon wyjdzie strzałką */
    const store = () => {
      if (saved || !wrote()) return; saved = true;
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 800; c.height = 480; g.scale(0.8, 0.8);
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1000, 600); g.strokeStyle = '#9db4d6'; g.lineWidth = 4;
      rules.forEach(([k, y]) => { g.setLineDash(k === 'base' ? [] : [14, 14]); g.beginPath(); g.moveTo(20, y); g.lineTo(980, y); g.stroke(); });
      g.setLineDash([]); g.lineCap = g.lineJoin = 'round'; g.lineWidth = PEN;
      [...ink.children].forEach((p) => { g.strokeStyle = p.getAttribute('stroke'); g.stroke(new Path2D(p.getAttribute('d'))); });
      L.gallery.add({ img: c.toDataURL('image/jpeg', 0.82), name: L.levelName(lv), level: lv.id, solo: true }).catch(() => {});
    };
    L.onLeave(store);
    ok.onclick = () => {
      if (closed) return; closed = true; const w = wrote(); sfx.pick(); store(); undo.disabled = ok.disabled = true;
      const end = () => { sheet.remove(); side.remove(); hidden.forEach((x) => { x.style.display = ''; }); done(w); };
      if (!w) { end(); return; }
      const t = `Napisał${G('eś', 'aś')} to ${G('sam', 'sama')}, ${KID.name}! Porównaj ze wzorem. Co wyszło ci najlepiej?`; side.classList.add('compare'); sfx.ok(); f.say(t); speak(t); after(end, 4600);
    };
    upd(); f.instruct(`Teraz ${G('sam', 'sama')}! Napisz to jeszcze raz.`, `Teraz ${G('sam', 'sama')}! Droga zniknęła. Napisz to jeszcze raz i patrz na wzór.`);
  }
  /* modeId: 'trace' (trasy), 'digits' (cyfry i liczby), 'letters' (litery i słowa) – ta sama mechanika śladu */
  function playTrace(lv, idx, modeId) {
    modeId = modeId || 'trace';
    const write = modeId !== 'trace';
    const W = lv.w, n = lv.paths.length, dino = !!lv.dino, k = W / 100, ride = lv.ride;
    // ride: przygoda z obrazkiem zamiast auta (np. rakieta leci na Księżyc), patrz TRACES w data.js
    const who = ride ? ride.who : dino ? 'dinozaura' : 'auto', whoN = ride ? ride.whoN : dino ? 'dinozaur' : 'auto';
    const picAt = (id, size) => L.pictureSVG(SCHEMES[id], { sw: 10 }).replace('<svg ', `<svg x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" `);
    const f = L.frame(modeId, lv, write ? 'Piszę' : ride ? 'Przygoda' : dino ? 'Śladami dinozaura' : 'Trasa');
    const info = el(`<div class="panel"><div class="panel-title">${n > 1 || write ? 'Kreska' : 'Trasa'}</div><div class="big-num">1 / ${n}</div><div class="note">${write ? 'Pisz palcem od zielonej kropki, w stronę strzałek. Nie odrywaj palca w środku kreski!' : `Prowadź palcem ${who} od zielonej kropki do mety. Nie odrywaj palca!`}</div></div>`);
    let picBox = null;
    if (lv.pic || lv.label) {
      picBox = el(`<div class="panel write-pic"><div class="write-pics">${lv.pic ? L.pictureSVG(SCHEMES[lv.pic]) : ''}</div><div class="write-word"></div></div>`);
      const ww = picBox.querySelector('.write-word');
      if (lv.label) { const b = document.createElement('b'), m = lv.mark; b.textContent = lv.word.charAt(m); ww.append(lv.word.slice(0, m), b, lv.word.slice(m + 1)); } else ww.textContent = lv.word;
      f.side.append(picBox);
    }
    f.side.append(info);
    const pal = L.palette(f.tray, TRAIL_COLORS, false, () => { if (i === 0) trails[si].setAttribute('stroke', hex(pal.key)); paintMover(); });
    const road = ride
      ? lv.paths.map((d) => `<path d="${d}" stroke="${ride.road}" stroke-width="${W}"/>`).join('') + lv.paths.map((d) => `<path d="${d}" stroke="#ffffff" stroke-width="4" stroke-dasharray="6 26" opacity=".8"/>`).join('')
      : dino
      ? lv.paths.map((d) => `<path d="${d}" stroke="#f1deb0" stroke-width="${W}"/>`).join('')
      : lv.paths.map((d) => `<path d="${d}" stroke="#8d939c" stroke-width="${W}"/>`).join('') + lv.paths.map((d) => `<path d="${d}" stroke="#ffffff" stroke-width="4" stroke-dasharray="18 22"/>`).join('');
    f.stage.innerHTML = `<svg class="trace" viewBox="0 0 1000 600" role="img" aria-label="Trasa">
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${road}</g><g class="prints"></g><g class="arrows"></g>
      <g class="trails" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".88">${lv.paths.map((d) => `<path d="${d}" stroke="${hex(pal.key)}" stroke-width="${Math.round(W * 0.42)}" stroke-dasharray="0 100000"/>`).join('')}</g>
      <g class="marks"></g><g class="demo"></g><g class="reveal"></g><g class="mover"><g class="pulse-box"><g class="mv-in"></g></g></g></svg>`;
    const svg = f.stage.firstElementChild, trails = [...svg.querySelectorAll('.trails path')], mover = svg.querySelector('.mover'), mvIn = svg.querySelector('.mv-in'), pbox = svg.querySelector('.pulse-box');
    // punkty co kilka jednostek wzdłuż każdej kreski
    const pts = trails.map((p) => { const tot = p.getTotalLength(), a = []; for (let l = 0; l <= tot; l += STEP) { const q = p.getPointAtLength(l); a.push({ x: q.x, y: q.y, l }); } const e = p.getPointAtLength(tot); a.push({ x: e.x, y: e.y, l: tot }); return a; });
    const angleAt = (arr, j) => { const a = arr[Math.max(0, j - 3)], b = arr[Math.min(arr.length - 1, j + 3)]; return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; };
    let arrows = '', prints = '', marks = '';
    pts.forEach((arr, s) => {
      const tot = arr[arr.length - 1].l;
      for (let l = write ? 46 : 70; l < tot - (write ? 24 : 40); l += write ? 90 : 130) { const j = Math.round(l / STEP), p = arr[j]; arrows += `<path data-s="${s}" data-l="${l}" d="M-9 -11 L7 0 L-9 11" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angleAt(arr, j).toFixed(1)}) scale(${Math.max(write ? 0.55 : 0.7, k)})" fill="none" stroke="${dino ? '#c9a96a' : '#ffffff'}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`; }
      if (dino) for (let l = 30, side = 1; l < tot; l += 46, side = -side) {
        const j = Math.round(l / STEP), p = arr[j], a = angleAt(arr, j) * Math.PI / 180, ox = -Math.sin(a) * W * 0.18 * side, oy = Math.cos(a) * W * 0.18 * side;
        prints += `<g transform="translate(${(p.x + ox).toFixed(1)} ${(p.y + oy).toFixed(1)}) rotate(${(a * 180 / Math.PI + 90).toFixed(1)}) scale(${k * 0.9})" fill="#d7bd84"><ellipse cx="0" cy="4" rx="7" ry="6"/><circle cx="-7" cy="-5" r="3"/><circle cx="0" cy="-8" r="3"/><circle cx="7" cy="-5" r="3"/></g>`;
      }
      const st = arr[0];
      marks += `<g class="start" data-s="${s}" transform="translate(${st.x} ${st.y})"><circle r="${W * 0.36}" fill="#43a047" stroke="#ffffff" stroke-width="5"/>${n > 1 ? `<text y="${W * 0.13}" text-anchor="middle" font-size="${W * 0.38}" font-weight="900" fill="#ffffff">${s + 1}</text>` : ''}</g>`;
    });
    const end = pts[n - 1][pts[n - 1].length - 1];
    marks += `<g class="finish" transform="translate(${end.x} ${end.y}) scale(${Math.max(0.6, k)})">${ride ? picAt(ride.goal, 96) : dino
      ? '<ellipse rx="26" ry="34" fill="#fff7e0" stroke="#2b2b2b" stroke-width="5"/><circle cx="-8" cy="-8" r="5" fill="#8bc34a"/><circle cx="9" cy="10" r="6" fill="#8bc34a"/>'
      : '<rect x="-22" y="-34" width="44" height="64" rx="8" fill="#e63b2e" stroke="#2b2b2b" stroke-width="5"/><rect x="-13" y="-24" width="26" height="18" rx="3" fill="#ffffff"/><path d="M22 -14 h10 v34" stroke="#2b2b2b" stroke-width="5" fill="none"/>'}</g>`;
    svg.querySelector('.arrows').innerHTML = arrows; svg.querySelector('.prints').innerHTML = prints; svg.querySelector('.marks').innerHTML = marks;
    function paintMover() {
      const c = hex(pal.key);
      mvIn.innerHTML = ride
        ? `<g transform="scale(${k})"><circle r="44" fill="${c}" opacity=".55"/>${picAt(ride.mover, 78)}</g>`
        : dino
        ? `<g transform="rotate(90) scale(${k * 2.2})" fill="${c}" stroke="#1f2733" stroke-width="2"><ellipse cx="0" cy="4" rx="7" ry="6"/><circle cx="-7" cy="-5" r="3"/><circle cx="0" cy="-8" r="3"/><circle cx="7" cy="-5" r="3"/></g>`
        : `<g transform="scale(${k})"><rect x="-38" y="-23" width="76" height="46" rx="14" fill="${c}" stroke="#1f2733" stroke-width="5"/><rect x="8" y="-17" width="16" height="34" rx="5" fill="#bfe6ff" stroke="#1f2733" stroke-width="3"/><rect x="-28" y="-17" width="12" height="34" rx="4" fill="#bfe6ff" stroke="#1f2733" stroke-width="3"/></g>`;
    }
    paintMover();
    let si = 0, i = 0, active = null, off = false, stops = 0, strays = 0, done = false, lastXY = null, activeType = '';
    const totalLen = pts.reduce((a, arr) => a + arr[arr.length - 1].l, 0);
    function place() {
      const arr = pts[si], p = arr[i];
      mover.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})` + (ride ? '' : ` rotate(${angleAt(arr, i).toFixed(1)})`)); // obrazek nie kręci się do góry nogami
      trails[si].setAttribute('stroke-dasharray', `${p.l.toFixed(1)} 100000`);
      const doneLen = pts.slice(0, si).reduce((a, x) => a + x[x.length - 1].l, 0) + p.l;
      f.setProgress(Math.round(doneLen / totalLen * 100) + '%');
      svg.querySelectorAll('.start').forEach((m) => m.classList.toggle('current', +m.dataset.s === si));
      // w piśmie kreska często wraca po sobie, więc strzałki widać tylko tuż przed autem
      if (write) svg.querySelectorAll('.arrows path').forEach((a) => { const l = a.dataset.l - p.l; a.style.display = +a.dataset.s === si && l > W * 0.4 && l < 290 ? '' : 'none'; });
      info.querySelector('.big-num').textContent = `${Math.min(si + 1, n)} / ${n}`;
    }
    place();
    if (write) {
      const tail = n > 1 ? ' Zacznij od zielonej kropki z numerem jeden.' : ' Zacznij od zielonej kropki.';
      f.instruct(lv.say, lv.say + (lv.demo ? ' Popatrz, jak się pisze.' : '') + tail);
    } else f.instruct(n > 1 ? `Prowadź ${who} po śladzie. Zacznij od kropki z numerem 1.` : `Prowadź ${who} po drodze, aż do mety!`,
      n > 1 ? `Prowadź ${who} po śladzie, w stronę strzałek. Ta trasa ma ${n === 2 ? 'dwie kreski' : n + ' kresek'}. Zacznij od zielonej kropki z numerem jeden.` : `Prowadź ${who} palcem po drodze, w stronę strzałek, aż do mety.`);
    // Pokaz: świecąca kropka sama pisze znak w szkolnej kolejności kresek. Dotknięcie przerywa pokaz.
    let demoOn = false;
    const demoG = svg.querySelector('.demo');
    const stopDemo = () => { if (!demoOn) return; demoOn = false; demoG.style.transition = 'opacity .5s'; demoG.style.opacity = '0'; after(() => { demoG.innerHTML = ''; }, 550); };
    if (lv.demo) {
      demoOn = true;
      demoG.innerHTML = lv.paths.map((d) => `<path d="${d}" fill="none" stroke="#ffd23f" stroke-width="${Math.round(W * 0.3)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 100000" opacity=".9" visibility="hidden"/>`).join('') + `<circle cx="${pts[0][0].x}" cy="${pts[0][0].y}" r="${Math.round(W * 0.28)}" fill="#ffb800" stroke="#ffffff" stroke-width="5"/>`;
      const dps = [...demoG.querySelectorAll('path')], dot = demoG.querySelector('circle'), SPEED = 0.55; // jednostek na ms
      let ds = 0, t0 = null;
      const tick = (t) => {
        if (!demoOn || !svg.isConnected) return;
        if (t0 === null) t0 = t;
        const arr = pts[ds], tot = arr[arr.length - 1].l, l = Math.min(tot, (t - t0) * SPEED);
        const q = dps[ds].getPointAtLength(l); dot.setAttribute('cx', q.x.toFixed(1)); dot.setAttribute('cy', q.y.toFixed(1));
        dps[ds].setAttribute('stroke-dasharray', `${l.toFixed(1)} 100000`); dps[ds].removeAttribute('visibility');
        if (l >= tot) { ds++; t0 = t + 300; if (ds === n) { after(stopDemo, 500); return; } }
        requestAnimationFrame(tick);
      };
      after(() => requestAnimationFrame(tick), 600);
    }
    // Po napisaniu: znaczenie. Cyfra → tyle aut; liczba > 10 → rząd dziesięciu i dokładane jedności; litera → słowa na tę głoskę; słowo → sylaby.
    function outro(next) {
      // głoska głosem taty, jeśli ją nagrał: litera to znak z podpisu pod obrazkiem albo litera imienia
      const ch = lv.label ? lv.word.charAt(lv.mark) : lv.tag === 'imię' && !lv.syl ? lv.name.slice(-1) : '', dad = modeId === 'letters' && ch ? L.dad.sound(ch.toLowerCase()) : '';
      const wait = (ms) => after(next, ms + (dad ? L.dad.ms(dad) + 700 : 0)), tell = (t) => (dad ? L.speakSeq([{ dad }, t]) : speak(t));
      if (lv.qty !== undefined) {
        const q = lv.qty, rv = svg.querySelector('.reveal'), c = hex(pal.key);
        svg.querySelector('g[fill="none"]').style.opacity = '.25'; svg.querySelector('.trails').style.opacity = '.3'; mover.style.display = 'none';
        const carAt = (j) => { const row = j < 10 ? 0 : 1, col = j % 10, inRow = q <= 10 ? q : row === 0 ? 10 : q - 10, y = q <= 10 ? 300 : row === 0 ? 225 : 380;
          const x = 500 + (col - (inRow - 1) / 2) * 92;
          if (lv.qtyPic) return `<g class="pop" transform="translate(${x} ${y})">${picAt(lv.qtyPic, 84)}</g>`;
          return `<g class="pop" transform="translate(${x} ${y})"><rect x="-38" y="-24" width="76" height="40" rx="12" fill="${c}" stroke="#1f2733" stroke-width="5"/><rect x="-26" y="-40" width="48" height="22" rx="8" fill="#bfe6ff" stroke="#1f2733" stroke-width="4"/><circle cx="-20" cy="18" r="11" fill="#1f2733"/><circle cx="20" cy="18" r="11" fill="#1f2733"/></g>`; };
        if (q === 0) { const t = 'Zero. Pusty parking, nie ma ani jednego auta!'; f.say(t); speak(t); wait(2600); return; }
        let start = 0;
        if (q > 10) { rv.innerHTML = Array.from({ length: 10 }, (x, j) => carAt(j)).join(''); f.say('10'); speak('Dziesięć.'); start = 10; }
        const words = []; for (let j = start + 1; j <= q; j++) words.push(NUM_WORDS[j]);
        after(() => L.speakList(words, (j) => { rv.insertAdjacentHTML('beforeend', carAt(start + j)); f.say(String(start + j + 1)); sfx.pick(); },
          () => { const t = q > 10 ? `${cap(NUM_WORDS[q])} to dziesięć i jeszcze ${NUM_WORDS[q - 10]}.` : `${cap(NUM_WORDS[q])} ${plForm(q, lv.qtyForms || ['auto', 'auta', 'aut'])}!`; f.say(t); speak(t); wait(1800); }), q > 10 ? 1100 : 300);
        return;
      }
      if (lv.syl) { const t = lv.syl.join('... ') + '... ' + lv.word.toLowerCase() + '!'; f.say(lv.syl.join(' – ') + '  →  ' + lv.word); speak(t, { rate: 0.75 }); wait(900 * lv.syl.length + 1500); return; }
      if (lv.sound) {
        const ids = Object.keys(WORDS).filter((id) => WORDS[id][1] === lv.sound && WORDS[id][0].charAt(0) === lv.sound && WORDS[id][0] !== lv.label && SCHEMES[id]).slice(0, 3);
        if (picBox) picBox.querySelector('.write-pics').insertAdjacentHTML('beforeend', ids.map((id) => L.pictureSVG(SCHEMES[id])).join(''));
        const t = ids.length ? `${cap(lv.label)}, ${ids.map((id) => WORDS[id][0]).join(', ')}. Zaczynają się tak samo!` : `${cap(lv.label)}!`;
        f.say(t); tell(t); wait(1200 + t.length * 60); return;
      }
      if (lv.after) { f.say(lv.after); tell(lv.after); wait(1000 + lv.after.length * 60); return; }
      if (dad) { L.speakSeq([{ dad }]); wait(0); return; }
      next();
    }
    const pt = (e) => { const m = svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
    const dist = (p, x, y) => Math.hypot(p.x - x, p.y - y);
    // Auto jedzie za palcem. Gdy palec jest szybszy, ale wciąż na drodze, auto go dogania (bez kary).
    // "Poza drogą" jest tylko wtedy, gdy palec naprawdę zjechał z drogi.
    // head = miejsce na drodze, do którego naprawdę doszedł palec. Przesuwa się tylko po kolei, więc na skrzyżowaniu
    // nie da się przeskoczyć pętli. Dalszy kawałek (ścięty zakręt, bardzo szybki palec) liczy się dopiero,
    // gdy palec przebył w tym czasie przynajmniej 0,6 długości tego odcinka drogi.
    let head = 0, from = null, travel = 0;
    const R = Math.max(W, 46); // wąska droga w wyrazach nie znaczy, że palec ma być dokładniejszy
    const LOOK = Math.ceil(R * 1.1 / STEP), FAR = Math.ceil(R * 9 / STEP);
    // folds = ostre zawroty, po których kreska wraca po sobie (np. w „w” i „ż”). Szybki palec może ominąć sam czubek,
    // więc tuż przed zawrotem szukamy też kawałek za nim, inaczej droga powrotna wygląda jak cofanie.
    const folds = pts.map((a) => a.map((p, j) => j).filter((j) => { const p = a[j], b = a[j - 3], c = a[j + 3]; if (!b || !c) return false;
      const ux = p.x - b.x, uy = p.y - b.y, vx = c.x - p.x, vy = c.y - p.y; return ux * vx + uy * vy < -0.7 * Math.hypot(ux, uy) * Math.hypot(vx, vy); }));
    function track(x, y) {
      const arr = pts[si], fold = folds[si].find((j) => j >= head && j <= head + LOOK), near = Math.min(arr.length - 1, (fold === undefined ? head : 2 * fold - head) + LOOK); let best = head, bd = 1e9;
      const seek = (a, b) => { for (let j = a; j <= b; j++) { const d = dist(arr[j], x, y); if (d < bd) { bd = d; best = j; } } };
      seek(head, near); // zawsze do przodu, także gdy kreska wraca po sobie
      if (bd >= R * 0.75) {
        const ahead = bd; seek(Math.max(0, head - 2 * LOOK), head - 1);
        if (bd < R * 0.75) best = head; // palec cofnął się po drodze: auto czeka
        else { bd = ahead; best = head; seek(near + 1, Math.min(arr.length - 1, head + FAR, head + Math.floor(travel / 0.6 / STEP))); }
      }
      if (bd < R * 0.75) {
        head = best; travel = 0;
        if (off) { off = false; f.say(pick(PRAISE.small)); }
      } else if (!off && bd > R * 1.05) { off = true; strays++; sfx.soft(); f.say(`Wróć na drogę, tam gdzie ${whoN}!`); pulse(pbox); }
    }
    /* auto dogania palec po kawałku */
    const drive = () => { if (head > i) i = Math.min(head, i + Math.ceil(W * 2.2 / STEP)); };
    /* ruch palca, także między zdarzeniami, sprawdzany małymi krokami */
    function advance(x, y) {
      const [x0, y0] = from || [x, y], len = Math.hypot(x - x0, y - y0), n = Math.max(1, Math.ceil(len / (W * 0.3)));
      for (let s = 1; s <= n; s++) { travel += len / n; track(x0 + (x - x0) * s / n, y0 + (y - y0) * s / n); }
      from = [x, y]; drive();
    }
    const nearEnd = () => { const arr = pts[si]; return arr[arr.length - 1].l - arr[i].l < W * 0.6; };
    function strokeDone() {
      trails[si].removeAttribute('stroke-dasharray'); active = null; sfx.ok(); si++;
      if (si === n) {
        done = true; f.setProgress('100%');
        if (write) {
          const t = lv.name2 || pick(['Pięknie napisane!', 'Ładnie napisane!', 'Wspaniale napisane!']);
          const res = { kind: 'write', bonus: stops === 0, mistakes: stops + Math.floor(strays / 3), text: t + ` Brawo, ${KID.name}!` };
          const firstTime = !L.stars(lv.id); let shown = false;
          L.onLeave(() => { if (!shown) L.award(modeId, idx, res); }); // napisane: gwiazdki są nawet, gdy Leon wyjdzie przed końcem
          f.say(t); // chwila na obejrzenie śladu, potem „Teraz sam”, a na końcu znaczenie (auta, słowa, sylaby)
          after(() => playSolo(lv, { f, svg, info, color: () => pal.key }, (wrote) => {
            // zachęta do ołówka: tylko za pierwszym razem, żeby nie była natrętna
            if (wrote && firstTime) { const tip = 'Napisz to samo ołówkiem na kartce!'; res.extra = el(`<div class="paper-tip">${L.IC.brush}<span>${tip}</span></div>`); res.say = `${res.text} A teraz: ${tip.charAt(0).toLowerCase()}${tip.slice(1)}`; }
            outro(() => { shown = true; L.finish(modeId, idx, res); });
          }), 900);
          return;
        }
        const t = lv.name2 || (dino ? 'Dinozaur znalazł jajo!' : 'Auto zatankowane!'); // w przygodach name2 mówi, co się udało
        f.say(t);
        L.finishSoon(700, 'trace', idx, { kind: 'trace', bonus: stops === 0, mistakes: stops + Math.floor(strays / 3), text: t + ` Brawo, ${KID.name}!` });
        return;
      }
      i = 0; head = 0; trails[si].setAttribute('stroke', hex(pal.key)); place();
      f.instruct(`Teraz kreska numer ${si + 1}.`, `Świetnie! Teraz kreska numer ${si + 1}. Zacznij od zielonej kropki.`);
    }
    // gdy palec stoi przed autem, auto samo do niego dojeżdża
    const chase = setInterval(() => {
      if (!svg.isConnected || done) { clearInterval(chase); return; }
      if (active === null || !lastXY) return;
      const before = i; drive();
      if (i !== before) { place(); if (nearEnd()) strokeDone(); }
    }, 60);
    svg.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (done || !L.inputOk(e)) return;
      stopDemo();
      if (active !== null) { if (e.pointerType === 'pen') active = null; else return; } // rysik przejmuje od dłoni
      activeType = e.pointerType;
      const [x, y] = pt(e); lastXY = null;
      if (dist(pts[si][i], x, y) < R * 0.95) {
        active = e.pointerId; off = false; head = i; from = [pts[si][i].x, pts[si][i].y]; travel = 0; try { svg.setPointerCapture(e.pointerId); } catch (x2) { /* nic */ }
        if (i === 0) trails[si].setAttribute('stroke', hex(pal.key));
      } else { sfx.soft(); f.say(`Zacznij tam, gdzie stoi ${whoN}!`); pulse(pbox); }
    });
    svg.addEventListener('pointermove', (e) => {
      if (e.pointerId !== active) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      lastXY = pt(e);
      for (const ev of (evs.length ? evs : [e])) { const [x, y] = pt(ev); advance(x, y); }
      place();
      if (nearEnd()) strokeDone();
    });
    const up = (e) => {
      if (e.pointerId !== active) return;
      if (lastXY) { i = Math.max(i, head); place(); } // auto dojeżdża tam, gdzie był palec
      if (nearEnd()) { strokeDone(); return; } // puszczenie tuż przed metą też się liczy
      active = null;
      if (!done && i > 0) { stops++; f.say(`Dokończ trasę. Zacznij tam, gdzie stoi ${whoN}.`); pulse(pbox); }
    };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  }

  /* ======================= SŁUCHAJ I MALUJ ======================= */
  const partName = (pic, k) => (PART_NAMES[pic] && PART_NAMES[pic][k]) || 'tę część';
  const andList = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' i ' + a[a.length - 1];
  const cName = (k) => C[k][1];
  const earButton = (f) => { const b = el(`<button class="ear-big" aria-label="Powtórz polecenie">${L.IC.speaker}<span>Powtórz</span></button>`); b.onclick = () => { sfx.pick(); f.repeat(); }; return b; };
  const done = (idx, mistakes, ok, ms) => L.finishSoon(ms || 0, 'listen', idx, { kind: 'listen', bonus: ok !== undefined ? ok : mistakes <= 1, mistakes });

  /* Kubek na dwie albo trzy krople. Jedna kropla to po prostu ta farba. */
  function makeCup(slots) {
    const node = el(`<div class="panel cup${slots > 2 ? ' three' : ''}"><div class="panel-title">Kubek</div><div class="cup-row">${'<span class="drop"></span><b>+</b>'.repeat(slots - 1)}<span class="drop"></span><b>=</b><span class="res"></span></div><button class="wide-btn">Wylej</button></div>`);
    const drops = []; let mixed = null;
    const render = () => {
      node.querySelectorAll('.drop').forEach((d, j) => { d.style.background = drops[j] ? hex(drops[j]) : ''; d.classList.toggle('full', !!drops[j]); });
      const r = node.querySelector('.res'); r.style.background = mixed ? hex(mixed) : ''; r.classList.toggle('full', !!mixed);
    };
    const cup = {
      node, drops, get mixed() { return mixed; }, get full() { return drops.length === slots; },
      empty() { drops.length = 0; mixed = null; render(); },
      add(k) { if (drops.length === slots) cup.empty(); drops.push(k); mixed = mixAll(drops); render(); const r = node.querySelector('.res'); pulse(r); return mixed; }
    };
    node.querySelector('.wide-btn').onclick = () => { sfx.pick(); cup.empty(); };
    render();
    return cup;
  }

  function playListen(lv, idx) {
    if (lv.kind === 'sound') return playSound(lv, idx);
    if (lv.kind === 'syll') return playSyll(lv, idx);
    if (lv.kind === 'guess') return playGuess(lv, idx);
    if (lv.kind === 'lab') return playLab(lv, idx);
    const base = SCHEMES[lv.scheme], pic = PICTURES[base.pic], isMix = lv.kind === 'mix';
    const autoK = new Set(L.analyze(pic).parts.filter((p) => p.auto).map((p) => p.k));
    const tasks = lv.tasks.filter((t) => !autoK.has(t.p) && pic.parts.some((p) => p.k === t.p));
    const map = Object.assign({}, base.map); tasks.forEach((t) => { map[t.p] = t.c; });
    const sc = { pic: base.pic, map }, taskK = new Set(tasks.map((t) => t.p));
    const pre = new Set(pic.parts.map((p) => p.k).filter((k) => !taskK.has(k)));
    const keys = isMix ? MIX_BASE : lv.palette;
    const f = L.frame('listen', lv, isMix ? 'Mieszanie farb' : 'Słuchaj');
    f.side.append(el(`<div class="panel"><div class="panel-title">Bez wzoru</div><div class="note">${isMix ? (lv.three ? 'Do kubka wejdą trzy krople. Zmieszaj farby, potem stuknij w obrazek.' : 'Zmieszaj dwie farby w kubku, potem stuknij w obrazek.') : 'Posłuchaj, co pomalować. Głośnik powtarza polecenie.'}</div></div>`), earButton(f));
    const cup = isMix ? makeCup(lv.three ? 3 : 2) : null;
    if (cup) f.side.append(cup.node);
    const pal = L.palette(f.tray, keys, false, (k) => {
      if (!cup) return;
      const m = cup.add(k);
      if (cup.drops.length >= 2) after(() => speak(`Wyszedł kolor ${cName(m)}!`), 500);
    });
    f.stage.innerHTML = L.pictureSVG(sc, { blank: true, ink: L.getInk(lv.theme), sw: 7, auto: pre, sym: keys });
    const svg = f.stage.firstElementChild;
    const per = lv.per || 1, groups = []; for (let j = 0; j < tasks.length; j += per) groups.push(tasks.slice(j, j + per));
    let gi = 0, pending = [], mistakes = 0, finished = false; const filled = new Set(), tries = {};
    const sayTask = (t) => t.say || `Pomaluj ${partName(base.pic, t.p)} ${C_NA[t.c]}.`;
    function startGroup() {
      pending = groups[gi].slice();
      f.setProgress(`${filled.size} / ${tasks.length}`);
      if (isMix) { const t = pending[0]; f.instruct(`Zrób kolor ${cName(t.c)} i pomaluj ${partName(base.pic, t.p)}.`); return; }
      if (pending.length === 1) f.instruct(sayTask(pending[0]));
      else { const [a, b] = pending; f.instruct(`Pomaluj ${partName(base.pic, a.p)} ${C_NA[a.c]}, a ${partName(base.pic, b.p)} ${C_NA[b.c]}.`); }
    }
    startGroup();
    svg.addEventListener('pointerdown', (e) => {
      const p = e.target.closest && e.target.closest('.part'); if (!p || finished || !L.inputOk(e)) return;
      const k = p.dataset.k; if (filled.has(k)) return;
      const t = pending.find((x) => x.p === k);
      if (!t) { mistakes++; sfx.bad(); L.nudge(p); f.say('Posłuchaj jeszcze raz, co pomalować.'); after(() => f.repeat(true), 300); return; }
      const key = cup ? cup.mixed : pal.key;
      if (!key) { sfx.soft(); f.say('Najpierw zmieszaj farby w kubku.'); speak('Najpierw zmieszaj farby w kubku.'); return; }
      if (key === t.c) {
        filled.add(k); L.pour(svg, p, L.svgFill(svg, key, keys), e); sfx.ok(); f.say(pick(PRAISE.small));
        pending = pending.filter((x) => x !== t); if (cup) cup.empty();
        f.setProgress(`${filled.size} / ${tasks.length}`);
        if (!pending.length) {
          gi++;
          if (gi === groups.length) { finished = true; done(idx, mistakes, undefined, 450); }
          else after(startGroup, 700);
        }
        return;
      }
      mistakes++; sfx.bad(); L.nudge(p);
      if (cup) {
        tries[k] = (tries[k] || 0) + 1;
        const need = recipe(t.c);
        const msg = tries[k] >= 2 ? `${cap(cName(t.c))} to ${andList(need.map(cName))}.` : `Wyszedł ${cName(key)}, a potrzebny jest ${cName(t.c)}. Wylej i spróbuj jeszcze raz.`;
        f.say(msg); speak(msg); if (tries[k] >= 2) need.forEach((n, j) => after(() => pal.hint(n), 400 * j));
      } else if (L.scaffold(tries, k, t.c, pal, f, `${cap(partName(base.pic, k))} ${C_NA[t.c]}. Weź kolor ${cName(t.c)}.`) < 2) { f.say('To nie ten kolor. Posłuchaj jeszcze raz.'); after(() => f.repeat(true), 300); }
    });
  }

  /* Głoski na kartach: pierwsza głoska (jedno albo dwa słowa wzorcowe) i „co nie pasuje?” */
  function playSound(lv, idx) {
    const f = L.frame('listen', lv, 'Głoski');
    const roundBox = el(`<div class="panel"><div class="panel-title">Runda</div><div class="big-num">1 / ${lv.rounds.length}</div><div class="note">${lv.odd ? 'Stuknij głośnik, a usłyszysz nazwy obrazków.' : 'Stuknij obrazek, a usłyszysz jego nazwę.'}</div></div>`);
    const keyBox = el('<div class="panel sound-key"></div>');
    f.side.append(roundBox, keyBox, earButton(f));
    const pal = L.palette(f.tray, lv.palette);
    const board = el('<div class="cards"></div>'); f.stage.append(board);
    let ri = 0, mistakes = 0, busy = false, stopNames = null, turn = 0; const tries = {};
    const ws = (id) => WORDS[id][1];
    /* [głoska, zdanie]...: z nagraniami taty przed każdym zdaniem słychać głoskę, bez nich zostaje samo polecenie */
    const heard = (...a) => { const ids = a.map(([s]) => L.dad.sound(s)); return ids.every(Boolean) ? a.flatMap(([, t], j) => [{ dad: ids[j] }, t]) : a.map(([, t]) => t).join(' '); };
    function round() {
      const r = lv.rounds[ri];
      let targets, odd = null;
      if (lv.odd) {
        const n = {}; r.cards.forEach((id) => { n[ws(id)] = (n[ws(id)] || 0) + 1; });
        odd = r.cards.find((id) => n[ws(id)] === 1); targets = [{ s: ws(odd), c: r.c }];
      } else targets = r.t || [{ s: r.s, ref: r.ref, c: r.c }];
      const target = (id) => (odd ? (id === odd ? targets[0] : null) : targets.find((t) => t.s === ws(id)));
      const hits = r.cards.filter((id) => target(id)); let got = 0;
      roundBox.querySelector('.big-num').textContent = `${ri + 1} / ${lv.rounds.length}`;
      f.setProgress(`0 / ${hits.length}`);
      keyBox.innerHTML = ''; keyBox.hidden = !!odd;
      targets.forEach((t) => {
        if (!t.ref) return;
        const b = el(`<button class="key-row"><span class="key-sw"></span><span class="key-word"></span></button>`);
        L.paintBg(b.querySelector('.key-sw'), t.c, lv.palette, 18); b.querySelector('.key-word').textContent = t.ref;
        b.onclick = () => { sfx.pick(); const dad = L.dad.sound(t.s); L.speakSeq([dad && { dad }, `Jak ${t.ref}: ${C_NA[t.c]}.`], { force: true }); };
        keyBox.append(b);
      });
      board.innerHTML = ''; board.classList.toggle('four', r.cards.length === 4);
      const cards = [];
      shuffle(r.cards).forEach((id) => {
        const c = el(`<button class="card" aria-label="${WORDS[id][0]}">${L.pictureSVG(SCHEMES[id])}</button>`);
        cards.push([id, c]);
        c.onclick = () => {
          if (busy || c.classList.contains('done')) return;
          turn++; if (stopNames) { stopNames(); stopNames = null; }
          const word = WORDS[id][0], tg = target(id);
          if (!tg) {
            mistakes++; sfx.bad(); pulse(c);
            const t = odd ? `${cap(word)}. ${cap(word)} zaczyna się tak samo jak inne. Szukaj dalej.`
              : targets.length === 1 ? `${cap(word)}. ${cap(word)} nie zaczyna się tak jak ${targets[0].ref}.`
                : `${cap(word)}. To słowo zaczyna się inaczej.`;
            f.say(t); speak(t); return;
          }
          if (pal.key !== tg.c) {
            mistakes++; sfx.bad(); pulse(c);
            const t = odd ? `Tak, ${word} nie pasuje! Pomaluj go ${C_NA[tg.c]}.`
              : targets.length === 1 ? `${cap(word)} pasuje! Ale pomaluj ${C_NA[tg.c]}.` : `${cap(word)} zaczyna się jak ${tg.ref}. Pomaluj ${C_NA[tg.c]}.`;
            f.say(t); speak(t);
            L.scaffold(tries, id, tg.c, pal, { say: () => {} }, null); return;
          }
          c.classList.add('done'); L.paintBg(c, tg.c, lv.palette, 30); sfx.ok(); got++;
          f.setProgress(`${got} / ${hits.length}`);
          const t = odd ? `${cap(word)}! Ten nie pasuje. Brawo!` : `${cap(word)}. Tak jest!`; speak(t); f.say(t);
          if (got === hits.length) {
            busy = true; ri++;
            if (ri === lv.rounds.length) done(idx, mistakes, undefined, 1500);
            else after(() => { busy = false; round(); }, 1500);
          }
        };
        board.append(c);
      });
      if (odd) {
        const names = cards.map(([id]) => WORDS[id][0]);
        const spoken = `Trzy obrazki zaczynają się tak samo, a jeden inaczej. Znajdź ten, który nie pasuje, i pomaluj go ${C_NA[r.c]}.`;
        f.say(`Trzy obrazki zaczynają się tak samo. Który nie pasuje? Pomaluj go ${C_NA[r.c]}.`);
        // Najpierw całe polecenie, potem nazwy obrazków po kolei (każdy mruga przy swojej nazwie). Ucho powtarza jedno i drugie.
        const readAll = (force) => {
          const me = ++turn;
          stopNames = L.speakSeq([spoken], { force, done: () => {
            if (me === turn) stopNames = L.speakList(names, (i) => pulse(cards[i][1]), () => { stopNames = null; }, force);
          } });
        };
        readAll(false);
        f.repeat = () => readAll(true);
      } else if (targets.length === 1) {
        f.instruct(`Znajdź obrazki, które zaczynają się jak „${r.ref}”. Pomaluj je ${C_NA[r.c]}.`,
          heard([r.s, `Znajdź obrazki, które zaczynają się tak samo, jak słowo: ${r.ref}. Pomaluj je ${C_NA[r.c]}.`]));
      } else {
        const [a, b] = targets;
        f.instruct(`Jak „${a.ref}”: ${C_NA[a.c]}. Jak „${b.ref}”: ${C_NA[b.c]}.`,
          heard([a.s, `Obrazki, które zaczynają się jak słowo ${a.ref}, pomaluj ${C_NA[a.c]}.`], [b.s, `A te, które zaczynają się jak słowo ${b.ref}, pomaluj ${C_NA[b.c]}.`]));
      }
    }
    round();
  }

  /* Sylaby: słuchamy słowa, klaszczemy i wybieramy, ile było klaśnięć. */
  const SYL_COLORS = ['orange', 'blue', 'green', 'purple', 'red'];
  function playSyll(lv, idx) {
    const f = L.frame('listen', lv, 'Sylaby');
    const roundBox = el(`<div class="panel"><div class="panel-title">Słowo</div><div class="big-num">1 / ${lv.words.length}</div><div class="note">Klaśnij przy każdej sylabie i policz klaśnięcia. Stuknij obrazek, a usłyszysz słowo.</div></div>`);
    f.side.append(roundBox, earButton(f));
    const wrap = el('<div class="syl-wrap"><button class="card syl-card"></button><div class="syl-blocks"></div><div class="syl-choices"></div></div>');
    f.stage.append(wrap);
    const card = wrap.querySelector('.syl-card'), blocks = wrap.querySelector('.syl-blocks'), choices = wrap.querySelector('.syl-choices');
    const max = Math.max(4, ...lv.words.map((id) => WORDS[id][2].split('-').length));
    const btns = [];
    for (let n = 1; n <= max; n++) {
      const b = el(`<button class="syl-choice" aria-label="${NUM_WORDS[n]}">${'<i></i>'.repeat(n)}</button>`);
      b.onclick = () => answer(n, b); btns.push(b); choices.append(b);
    }
    let wi = 0, mistakes = 0, busy = false, miss = 0, stop = null, word = '', parts = [];
    const cancel = () => { if (stop) { stop(); stop = null; } };
    card.onclick = () => { if (busy) return; cancel(); sfx.pick(); speak(word, { force: true, rate: 0.7 }); };
    function clapRow(color, label) {
      blocks.innerHTML = '';
      return parts.map((s) => { const b = el('<span class="syl-block"></span>'); if (label) b.textContent = s; b.dataset.c = color; blocks.append(b); return b; });
    }
    function round() {
      const id = lv.words[wi]; word = WORDS[id][0]; parts = WORDS[id][2].split('-'); miss = 0;
      roundBox.querySelector('.big-num').textContent = `${wi + 1} / ${lv.words.length}`;
      f.setProgress(`${wi} / ${lv.words.length}`);
      card.innerHTML = L.pictureSVG(SCHEMES[id]); card.setAttribute('aria-label', word); card.style.background = '';
      blocks.innerHTML = '';
      f.instruct(`${cap(word)}. Ile razy klaśniesz?`, `${cap(word)}. Powiedz to słowo i klaśnij przy każdej sylabie. Ile razy ${G('klasnąłeś', 'klasnęłaś')}?`);
    }
    function answer(n, b) {
      if (busy) return;
      cancel();
      if (n === parts.length) {
        busy = true; sfx.ok(); const col = SYL_COLORS[wi % SYL_COLORS.length];
        const row = clapRow(col, true);
        L.paintBg(card, col, null, 30);
        f.say(parts.join(' – ').toUpperCase());
        stop = L.speakList(parts, (i) => { row[i].classList.add('on'); row[i].style.background = hex(col); }, () => {
          stop = null; const n = parts.length, t = `${cap(word)}. ${n === 1 ? 'Jedno klaśnięcie' : cap(NUM_WORDS[n]) + (n < 5 ? ' klaśnięcia' : ' klaśnięć')}! ${pick(PRAISE.small)}`;
          f.say(t); speak(t);
          wi++;
          if (wi === lv.words.length) done(idx, mistakes, undefined, 2200); else after(() => { busy = false; round(); }, 2200);
        });
        return;
      }
      mistakes++; miss++; sfx.bad(); L.nudge(b);
      if (miss === 1) { const t = 'Posłuchaj jeszcze raz i klaśnij.'; f.say(t); after(() => speak(word, { force: true, rate: 0.6 }), 200); return; }
      // druga pomyłka: klaszczemy razem, każda sylaba zapala dłoń
      const row = clapRow('', false); f.say('Klaśnij razem ze mną.');
      stop = L.speakList(parts, (i) => { row[i].classList.add('on'); row[i].textContent = '👏'; }, () => { stop = null; if (miss >= 3) pulse(btns[parts.length - 1]); });
    }
    round();
  }

  /* Zgadnij kolor: co wyjdzie z dwóch farb, albo z czego zrobić dany kolor. */
  function playGuess(lv, idx) {
    const f = L.frame('listen', lv, 'Mieszanie farb');
    const roundBox = el(`<div class="panel"><div class="panel-title">Runda</div><div class="big-num">1 / ${lv.rounds.length}</div></div>`);
    f.side.append(roundBox, earButton(f));
    const back = lv.rounds.some((r) => r.r);
    const wrap = el('<div class="guess"><div class="eq"><span class="blob a"></span><b>+</b><span class="blob b"></span><b>=</b><span class="blob res"></span></div><div class="choices"></div></div>');
    f.stage.append(wrap);
    const A = wrap.querySelector('.a'), B = wrap.querySelector('.b'), R = wrap.querySelector('.res'), choices = wrap.querySelector('.choices');
    const setBlob = (n, k) => { n.style.background = k ? hex(k) : ''; n.classList.toggle('full', !!k); };
    const RESULTS = [...new Set(Object.values(MIX))].filter((k) => !MIX_BASE.includes(k));
    let ri = 0, mistakes = 0, miss = 0, busy = false, drops = [];
    const pal = back ? L.palette(f.tray, MIX_BASE, false, (k) => pickDrop(k)) : null;
    if (pal) pal.clear();
    function round() {
      const r = lv.rounds[ri]; miss = 0; drops = []; busy = false;
      roundBox.querySelector('.big-num').textContent = `${ri + 1} / ${lv.rounds.length}`;
      f.setProgress(`${ri} / ${lv.rounds.length}`);
      choices.innerHTML = '';
      if (r.r) {
        setBlob(A, null); setBlob(B, null); setBlob(R, r.r); wrap.classList.add('back');
        f.instruct(`Z jakich dwóch farb zrobisz kolor ${cName(r.r)}?`, `Z jakich dwóch farb zrobisz kolor ${cName(r.r)}? Stuknij dwie farby na dole.`);
        return;
      }
      wrap.classList.remove('back');
      setBlob(A, r.a); setBlob(B, r.b); setBlob(R, null);
      const good = mixAll([r.a, r.b]);
      const others = shuffle(RESULTS.filter((k) => k !== good)).slice(0, 2);
      shuffle([good, ...others]).forEach((k) => {
        const b = el(`<button class="blob pick" aria-label="${cName(k)}"></button>`); L.paintBg(b, k, null, 28);
        b.onclick = () => {
          if (busy) return;
          if (k === good) {
            busy = true; sfx.ok(); setBlob(R, k); pulse(R);
            const t = `${cap(cName(r.a))} i ${cName(r.b)} to ${cName(k)}!`; f.say(t); speak(t);
            next(2000); return;
          }
          mistakes++; miss++; sfx.bad(); L.nudge(b);
          const t = `To jest ${cName(k)}. Spróbuj jeszcze raz.`; f.say(t); speak(t);
          if (miss >= 2) pulse([...choices.children].find((x) => x.getAttribute('aria-label') === cName(good)));
        };
        choices.append(b);
      });
      f.instruct(`Kolor ${cName(r.a)} i kolor ${cName(r.b)}. Co wyjdzie?`, `Zmieszamy kolor ${cName(r.a)} i kolor ${cName(r.b)}. Jaki kolor wyjdzie? Stuknij go.`);
    }
    function pickDrop(k) {
      const r = lv.rounds[ri]; if (busy || !r.r) return;
      drops.push(k); setBlob(drops.length === 1 ? A : B, k);
      if (drops.length < 2) return;
      const m = mixAll(drops);
      if (m === r.r) {
        busy = true; sfx.ok(); pulse(R); pal.clear();
        const t = `${cap(cName(drops[0]))} i ${cName(drops[1])} to ${cName(m)}! ${pick(PRAISE.small)}`;
        after(() => { f.say(t); speak(t); }, 400); next(2400); return;
      }
      busy = true; mistakes++; miss++; sfx.bad();
      const t = miss >= 2 ? `Wyszedł ${cName(m)}. ${cap(cName(r.r))} to ${andList(recipe(r.r).map(cName))}.` : `Wyszedł ${cName(m)}. Spróbuj inaczej.`;
      after(() => { f.say(t); speak(t); }, 400);
      if (miss >= 2) recipe(r.r).forEach((n, j) => after(() => pal.hint(n), 400 * j));
      after(() => { drops = []; setBlob(A, null); setBlob(B, null); pal.clear(); busy = false; }, 1500);
    }
    function next(ms) { ri++; if (ri === lv.rounds.length) done(idx, mistakes, undefined, ms); else after(round, ms); }
    round();
  }

  /* Pracownia kolorów: wolne mieszanie, każdy nowy kolor trafia do swojego słoika. */
  function playLab(lv, idx) {
    const f = L.frame('listen', lv, 'Pracownia');
    const slots = lv.three ? 3 : 2;
    f.side.append(el(`<div class="panel"><div class="panel-title">Słoiki</div><div class="note">Mieszaj farby w kubku i napełnij wszystkie słoiki. ${lv.three ? 'Do kubka wejdą trzy krople!' : ''}</div></div>`), earButton(f));
    const cup = makeCup(slots); f.side.append(cup.node);
    const jars = el('<div class="jars"></div>'); f.stage.append(jars);
    const found = new Set(), jarOf = {}, asked = {};
    let mixes = 0, finished = false;
    lv.targets.forEach((k) => {
      const j = el(`<button class="jar" aria-label="${cName(k)}"><span class="paint"></span></button>`);
      j.querySelector('.paint').style.background = hex(k);
      j.onclick = () => {
        sfx.pick();
        if (found.has(k)) { speak(`Kolor ${cName(k)}.`, { force: true }); return; }
        asked[k] = (asked[k] || 0) + 1;
        if (asked[k] >= 2) { const t = `${cap(cName(k))} to ${andList(recipe(k).map(cName))}.`; f.say(t); speak(t, { force: true }); recipe(k).forEach((n, i) => after(() => pal.hint(n), 400 * i)); }
        else speak(`Ten słoik czeka na kolor ${cName(k)}.`, { force: true });
      };
      jarOf[k] = j; jars.append(j);
    });
    const progress = () => f.setProgress(`${found.size} / ${lv.targets.length}`);
    const pal = L.palette(f.tray, MIX_BASE, false, (k) => {
      if (finished) return;
      const m = cup.add(k);
      if (cup.drops.length < 2) return;
      mixes++;
      let t;
      if (lv.targets.includes(m) && !found.has(m)) {
        found.add(m); jarOf[m].classList.add('full'); pulse(jarOf[m]); sfx.ok(); progress();
        t = `Nowy kolor: ${cName(m)}!`;
        if (found.size === lv.targets.length) { finished = true; t += ' Wszystkie słoiki pełne!'; done(idx, 0, mixes <= lv.targets.length * 2 + 2, 1800); }
      } else if (found.has(m)) t = `Wyszedł ${cName(m)}. Ten kolor już masz. ${cup.full ? 'Wylej i spróbuj inaczej.' : ''}`;
      else t = `Wyszedł ${cName(m)}. ${cup.full ? 'Takiego słoika nie ma. Wylej i spróbuj inaczej.' : 'Dodaj jeszcze kroplę albo wylej.'}`;
      after(() => { f.say(t); speak(t); }, 500);
    });
    pal.clear(); progress();
    f.instruct(`Zmieszaj farby i napełnij wszystkie słoiki.`, `Pracownia kolorów! Mieszaj farby w kubku i odkryj wszystkie kolory. Stuknij słoik, a powiem, jakiego koloru szukamy.`);
  }

  /* ======================= RYTMY I LICZENIE ======================= */
  const carSVG = (c) => L.pictureSVG({ pic: 'auto', map: { body: c, stripe: 'white', windows: 'sky', light: 'yellow', wheels: 'black', hubs: 'grey' } }, { cls: 'car-svg', sw: 12, sym: COUNT_COLORS });
  const dinoSVG = (c, kind) => kind === 'diplo'
    ? L.pictureSVG({ pic: 'diplodok', map: { sun: 'yellow', tail: c, body: c, belly: 'yellow', spots: 'darkgreen' } }, { cls: 'dino-svg', skip: ['sun'], sym: COUNT_COLORS })
    : L.pictureSVG({ pic: 'stegozaur', map: { body: c, belly: 'yellow', plates: 'orange', spots: 'darkgreen', egg: 'white', eggspots: 'white' } }, { cls: 'dino-svg', skip: ['egg', 'eggspots'], sym: COUNT_COLORS });
  const LEAF = '<svg viewBox="0 0 40 40" class="leaf"><path d="M20 37 C5 27 5 10 20 3 C35 10 35 27 20 37Z" fill="#43a047" stroke="#1b5e20" stroke-width="3"/><path d="M20 34 V9" stroke="#1b5e20" stroke-width="2.5"/></svg>';
  const plural = (n, one, few, many) => n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
  const autaWord = (n, c) => (c ? (plural(n, C_AUTA[c][0], C_AUTA[c][0], C_AUTA[c][1]) + ' ') : '') + plural(n, 'auto', 'auta', 'aut');
  const numSay = (n) => n === 1 ? 'jedno' : NUM_WORDS[n];

  function playCount(lv, idx) {
    const ROUNDS = lv.board === 'parade' ? 4 : 3;
    const f = L.frame('count', lv, { park: 'Parking', parade: 'Parada', feed: 'Karmienie' }[lv.board]);
    const roundBox = el(`<div class="panel"><div class="panel-title">Runda</div><div class="big-num">1 / ${ROUNDS}</div></div>`);
    const okBtn = el('<button class="wide-btn big-ok">Gotowe!</button>');
    f.side.append(roundBox, okBtn);
    let ri = 0, mistakes = 0, busy = false, onOk = null;
    // Długie liczenie na głos po pomyłce można przerwać: dotknięcie dowolnego przycisku kończy je i od razu działa.
    let skip = null;
    const countAloud = (words, onEach, msg, end) => {
      busy = true;
      const free = () => { skip = null; busy = false; };
      const stop = speakList(words, onEach, () => { free(); if (end) end(); const m = msg(); f.say(m); speak(m); });
      skip = () => { stop(); free(); f.say(msg()); };
    };
    ['pointerdown', 'click'].forEach((ev) => f.screen.addEventListener(ev, (e) => { if (skip && e.target.closest('button')) skip(); }, true));
    okBtn.onclick = () => { if (!busy && onOk) { sfx.pick(); onOk(); } };
    const roundWon = () => {
      sfx.ok(); busy = true; ri++; f.say(pick(PRAISE.small));
      if (ri === ROUNDS) L.finishSoon(1300, 'count', idx, { kind: 'count', bonus: mistakes <= 1, mistakes });
      else after(() => { busy = false; next(); }, 1300);
    };
    const miss = () => { mistakes++; sfx.bad(); };
    function next() {
      roundBox.querySelector('.big-num').textContent = `${ri + 1} / ${ROUNDS}`;
      f.setProgress(`${ri} / ${ROUNDS}`);
      f.stage.innerHTML = '';
      ({ park: roundPark, parade: roundParade, feed: roundFeed })[lv.board]();
    }

    /* --- parking: liczenie i sortowanie --- */
    function roundPark() {
      okBtn.style.display = '';
      const cars = []; let text, say, ok;
      if (!lv.sort) {
        const lo = lv.max <= 5 ? 1 : lv.max <= 10 ? 3 : 8, n = rnd(lo, lv.max), c = pick(COUNT_COLORS);
        for (let j = 0; j < n + rnd(1, 3); j++) cars.push({ c, big: true });
        for (let j = 0; j < rnd(2, 3); j++) cars.push({ c: pick(COUNT_COLORS.filter((x) => x !== c)), big: true });
        text = `Zaparkuj ${n} ${autaWord(n, c)}.`; say = `Zaparkuj ${numSay(n)} ${autaWord(n, c)}.`;
        ok = (parked) => parked.length === n && parked.every((x) => x.c === c);
        var why = (parked) => { const bad = parked.filter((x) => x.c !== c); if (bad.length) return [bad, `To auto ma inny kolor. Potrzebne są ${C_AUTA[c][0]} auta.`]; return [[], parked.length < n ? `Zaparkował${G('eś', 'aś')} ${parked.length}. Potrzeba ${n}. Dodaj jeszcze.` : `Zaparkował${G('eś', 'aś')} ${parked.length}. Potrzeba tylko ${n}. ${parked.length - n === 1 ? 'Jedno wyprowadź.' : `Wyprowadź ${NUM_WORDS[parked.length - n]}.`}`]; };
      } else {
        const big = Math.random() < 0.5, c = pick(COUNT_COLORS), two = lv.sort === 'two';
        const match = (x) => x.big === big && (!two || x.c === c);
        const want = rnd(2, 4); for (let j = 0; j < want; j++) cars.push({ c: two ? c : pick(COUNT_COLORS), big });
        for (let j = 0; j < rnd(2, 3); j++) cars.push({ c: two ? c : pick(COUNT_COLORS), big: !big });
        if (two) for (let j = 0; j < rnd(1, 2); j++) cars.push({ c: pick(COUNT_COLORS.filter((x) => x !== c)), big });
        const label = `${big ? 'duże' : 'małe'}${two ? ' ' + C_AUTA[c][0] : ''}`;
        text = `Zaparkuj wszystkie ${label} auta.`; say = text;
        ok = (parked) => parked.length === cars.filter(match).length && parked.every(match);
        var why = (parked) => { const bad = parked.filter((x) => !match(x)); if (bad.length) return [bad, `To auto nie jest ${big ? 'duże' : 'małe'}${two ? ' i ' + C_AUTA[c][0] : ''}. Wyprowadź je.`]; return [[], `Na drodze zostało jeszcze auto, które pasuje.`]; };
      }
      const slots = Math.max(6, cars.length - 1);
      const board = el(`<div class="park"><div class="road-area"></div><div class="lot" style="grid-template-columns:repeat(${Math.min(slots, slots > 12 ? 9 : 6)},1fr)"></div></div>`);
      const roadA = board.querySelector('.road-area'), lot = board.querySelector('.lot');
      if (cars.length > 12) board.classList.add('dense');
      for (let j = 0; j < slots; j++) lot.append(el('<div class="slot"></div>'));
      const parkedList = () => [...lot.querySelectorAll('.car-btn')];
      const unpark = (b) => { roadA.append(b); sfx.pick(); f.say('Wyjechało z parkingu.'); };
      const park = (b, slot) => {
        const free = slot && !slot.firstChild ? slot : [...lot.children].find((s) => !s.firstChild);
        if (!free) { sfx.soft(); f.say('Parking jest pełny.'); return; }
        free.append(b); sfx.pick(); const k = parkedList().length; speak(NUM_WORDS[k]); f.say(`${k}`);
      };
      const inLot = (b) => b.parentElement.classList.contains('slot');
      shuffle(cars).forEach((car) => {
        const b = el(`<button class="car-btn ${car.big ? 'big' : 'small'}">${carSVG(car.c)}</button>`); b._car = car;
        // stuknięcie: auto wjeżdża albo wyjeżdża
        b.onclick = () => { if (busy || Date.now() - (b._dragEnd || 0) < 450) return; inLot(b) ? unpark(b) : park(b); };
        // przeciągnięcie palcem: auto jedzie za palcem i staje tam, gdzie je puścisz
        let drag = null;
        b.addEventListener('pointerdown', (e) => {
          if (busy || drag || !L.inputOk(e)) return;
          drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null };
          try { b.setPointerCapture(e.pointerId); } catch (x) { /* nic */ }
        });
        b.addEventListener('pointermove', (e) => {
          if (!drag || e.pointerId !== drag.id) return;
          if (!drag.ghost) {
            if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 12) return;
            const r = b.getBoundingClientRect();
            drag.ghost = b.cloneNode(true); drag.ghost.className += ' drag-ghost';
            Object.assign(drag.ghost.style, { width: r.width + 'px', height: r.height + 'px' });
            drag.dx = r.left + r.width / 2 - e.clientX; drag.dy = r.top + r.height / 2 - e.clientY;
            document.body.append(drag.ghost); b.classList.add('lifted');
          }
          const g = drag.ghost, w = g.offsetWidth, h = g.offsetHeight;
          g.style.transform = `translate(${e.clientX + drag.dx - w / 2}px, ${e.clientY + drag.dy - h / 2}px) scale(1.08)`;
        });
        const drop = (e) => {
          if (!drag || e.pointerId !== drag.id) return;
          const d = drag; drag = null;
          if (!d.ghost) return; // to było zwykłe stuknięcie
          d.ghost.remove(); b.classList.remove('lifted'); b._dragEnd = Date.now();
          if (e.type === 'pointercancel' || busy) return;
          const under = document.elementFromPoint(e.clientX, e.clientY), slot = under && under.closest('.slot'), toLot = under && under.closest('.lot'), toRoad = under && under.closest('.road-area');
          if (toLot && !inLot(b)) park(b, slot);
          else if (toLot && slot && !slot.firstChild) { slot.append(b); sfx.pick(); } // przestawienie na inne miejsce
          else if (toRoad && inLot(b)) unpark(b);
        };
        b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
        roadA.append(b);
      });
      f.stage.append(board);
      f.instruct(text + ' Potem stuknij „Gotowe!”.', say + ' Potem stuknij: gotowe.');
      onOk = () => {
        const btns = parkedList(), parked = btns.map((b) => b._car);
        if (ok(parked)) { roundWon(); return; }
        miss();
        const [bad, msg] = why(parked);
        if (!btns.length) { f.say(msg); speak(msg); return; }
        countAloud(btns.map((b, j) => NUM_WORDS[j + 1]), (j) => pulse(btns[j]), () => msg, () => bad.forEach((x) => { const b = btns[parked.indexOf(x)]; if (b) pulse(b); }));
      };
    }

    /* --- parada: rytmy --- */
    function roundParade() {
      okBtn.style.display = 'none'; onOk = null;
      const unit = pick(lv.units), letters = [...new Set(unit.split(''))], cols = shuffle(lv.pics || COUNT_COLORS); // pics: parada obrazków zamiast kolorowych aut
      const kinds = shuffle(['car', 'dino']);
      const item = {}; letters.forEach((ch, j) => { item[ch] = { c: cols[j], t: lv.kinds ? kinds[j % 2] : 'car' }; });
      const reps = unit.length === 2 ? 4 : 3, seq = []; for (let r = 0; r < reps; r++) unit.split('').forEach((ch) => seq.push(ch));
      const hide = 2, shown = seq.length - hide;
      const same = (a, b) => a.c === b.c && a.t === b.t;
      const opts = letters.map((ch) => item[ch]);
      const extra = { c: cols[letters.length] || cols[0], t: lv.kinds ? kinds[1] : 'car' };
      if (!opts.some((o) => same(o, extra))) opts.push(extra);
      const icon = (it) => lv.pics ? L.pictureSVG(SCHEMES[it.c], { sw: 12 }) : it.t === 'car' ? carSVG(it.c) : dinoSVG(it.c);
      const name = (it) => lv.pics ? WORDS[it.c][0] : it.t === 'car' ? (lv.kinds ? C_AUTA[it.c][0] + ' auto' : C[it.c][1]) : C[it.c][1] + ' dinozaur';
      const board = el('<div class="parade"><div class="row"></div><div class="choices"></div></div>');
      const row = board.querySelector('.row');
      const cells = seq.map((ch, j) => { const d = el(`<div class="cell${j >= shown ? ' gap' : ''}">${j < shown ? icon(item[ch]) : '?'}</div>`); row.append(d); return d; });
      let pos = shown, stopReplay = null;
      shuffle(opts).forEach((o) => {
        const b = el(`<button class="choice">${icon(o)}</button>`);
        b.onclick = () => {
          // stuknięcie w trakcie przypominania przerywa je: dziecko nie czeka bezczynnie
          if (stopReplay) { stopReplay(); stopReplay = null; busy = false; }
          if (busy || pos >= seq.length) return;
          if (same(o, item[seq[pos]])) {
            cells[pos].classList.remove('gap'); cells[pos].innerHTML = icon(o); sfx.ok(); pos++;
            if (pos === seq.length) roundWon(); else f.say('A co dalej?');
            return;
          }
          // przypominamy tylko ostatnie dwa powtórzenia wzoru, nie całą paradę
          miss(); L.nudge(b); busy = true; f.say('Posłuchaj, jak idzie parada.');
          const from = Math.max(0, pos - unit.length * 2);
          stopReplay = speakList(seq.slice(from, pos).map((ch) => name(item[ch])), (j) => pulse(cells[from + j]), () => { stopReplay = null; busy = false; f.say('Co teraz?'); speak('Co teraz?'); });
        };
        board.querySelector('.choices').append(b);
      });
      f.stage.append(board);
      f.instruct('Kto jedzie dalej w paradzie? Ułóż dalszy ciąg!', 'Popatrz na paradę. Kto jedzie dalej? Wybierz na dole.');
    }

    /* --- karmienie dinozaurów: więcej, mniej, tyle samo --- */
    function roundFeed() {
      const lo = lv.max <= 5 ? 1 : lv.max <= 10 ? 2 : 8;
      const q = ri === 0 ? 'more' : pick(['more', 'less', 'equal']);
      let a = rnd(lo, lv.max), b = rnd(lo, lv.max); while (b === a) b = rnd(lo, lv.max);
      // fd: kogo karmimy i czym (domyślnie dinozaury i liście, w data.js np. królik i marchewki)
      const fd = lv.feed || { who: 'dinozaur', whoAcc: 'dinozaura', whoDat: 'dinozaurom', gen: 'liści', acc: 'liść' };
      const animal = (s) => lv.feed ? L.pictureSVG(SCHEMES[fd.a[s]], { sw: 12 }) : s ? dinoSVG('orange', 'diplo') : dinoSVG('green');
      const FOOD = lv.feed ? L.pictureSVG(SCHEMES[fd.food], { cls: 'leaf', sw: 14 }) : LEAF;
      const board = el(`<div class="feed"><div class="dcol"><button class="dino-btn">${animal(0)}</button><div class="leaves"></div></div><div class="dcol"><button class="dino-btn">${animal(1)}</button><div class="leaves"></div></div></div>`);
      const cols = [...board.querySelectorAll('.dcol')], cnt = [a, b];
      const drawLeaves = (s) => {
        const box = cols[s].querySelector('.leaves'); box.innerHTML = '';
        for (let j = 0; j < cnt[s]; j++) {
          const lf = el(`<button class="leaf-btn">${FOOD}</button>`);
          lf.onclick = () => { if (busy || q !== 'equal' || cnt[s] <= 0) return; cnt[s]--; sfx.pick(); drawLeaves(s); speak(NUM_WORDS[cnt[s]]); };
          box.append(lf);
        }
      };
      drawLeaves(0); drawLeaves(1);
      if (lv.max > 10) board.classList.add('dense');
      const countBoth = (msg) => {
        const l0 = [...cols[0].querySelectorAll('.leaf-btn')], l1 = [...cols[1].querySelectorAll('.leaf-btn')];
        const words = l0.map((x, j) => NUM_WORDS[j + 1]).concat(l1.map((x, j) => NUM_WORDS[j + 1]));
        countAloud(words, (j) => pulse(j < l0.length ? l0[j] : l1[j - l0.length]), msg);
      };
      if (q === 'equal') {
        okBtn.style.display = '';
        f.instruct(`Daj obu ${fd.whoDat} tyle samo ${fd.gen}!`, `Daj obu ${fd.whoDat} tyle samo ${fd.gen}. Stuknij ${fd.whoAcc}, żeby dać mu ${fd.acc}. Stuknij ${fd.acc}, żeby ${fd.it || 'go'} zabrać. Potem stuknij: gotowe.`);
        cols.forEach((col, s) => { col.querySelector('.dino-btn').onclick = () => { if (busy || cnt[s] >= 20) return; cnt[s]++; sfx.pick(); drawLeaves(s); speak(NUM_WORDS[cnt[s]]); }; });
        onOk = () => {
          if (cnt[0] === cnt[1]) { roundWon(); return; }
          miss(); countBoth(() => `Ten ma ${cnt[0]}, a ten ${cnt[1]}. Jeszcze nie tyle samo.`);
        };
      } else {
        okBtn.style.display = 'none'; onOk = null;
        const word = q === 'more' ? 'więcej' : 'mniej';
        f.instruct(`Który ${fd.who} ma ${word} ${fd.gen}?`, `Który ${fd.who} ma ${word} ${fd.gen}? Stuknij go.`);
        cols.forEach((col, s) => {
          col.querySelector('.dino-btn').onclick = () => {
            if (busy) return;
            const right = q === 'more' ? (cnt[s] > cnt[1 - s]) : (cnt[s] < cnt[1 - s]);
            if (right) { pulse(col.querySelector('.dino-btn')); roundWon(); return; }
            miss(); countBoth(() => `Ten ma ${cnt[0]}, a ten ma ${cnt[1]}. Który ma ${word}?`);
          };
        });
      }
      f.stage.append(board);
    }
    next();
  }

  L.register('trace', playTrace);
  L.register('digits', (lv, idx) => playTrace(lv, idx, 'digits'));
  L.register('letters', (lv, idx) => playTrace(lv, idx, 'letters'));
  L.register('listen', playListen);
  L.register('count', playCount);
})();
