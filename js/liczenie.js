/* Kolory Leona: „Rytmy i liczenie”. Pięć zabaw, w których liczba coś robi: parking, wyścig z dinozaurem, garaż, parada, karmienie.
   Zasady: najpierw rzeczy, potem cyfry; po pomyłce gra liczy na głos i daje nowe liczby (zgadywanie nic nie daje);
   liczby rosną, gdy idzie dobrze, i maleją po cichu po dwóch pomyłkach. Poziomy: LEVELS.count w data.js. */
(() => {
  'use strict';
  const L = window.Leon;
  const { el, pick, shuffle, speak, speakList, speakSeq, sfx, tone, after, IC } = L; // after: setTimeout, który milknie po zmianie ekranu
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const pulse = (node) => { if (!node) return; node.classList.remove('pulse'); void node.getBoundingClientRect(); node.classList.add('pulse'); setTimeout(() => node.classList.remove('pulse'), 1600); };
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- obrazki ---------- */
  const carSVG = (c) => L.pictureSVG({ pic: 'auto', map: { body: c, stripe: 'white', windows: 'sky', light: 'yellow', wheels: 'black', hubs: 'grey' } }, { cls: 'car-svg', sw: 12, sym: COUNT_COLORS });
  const dinoSVG = (c, kind) => kind === 'diplo'
    ? L.pictureSVG({ pic: 'diplodok', map: { sun: 'yellow', tail: c, body: c, belly: 'yellow', spots: 'darkgreen' } }, { cls: 'dino-svg', skip: ['sun'], sym: COUNT_COLORS })
    : L.pictureSVG({ pic: 'stegozaur', map: { body: c, belly: 'yellow', plates: 'orange', spots: 'darkgreen', egg: 'white', eggspots: 'white' } }, { cls: 'dino-svg', skip: ['egg', 'eggspots'], sym: COUNT_COLORS });
  const LEAF = '<svg viewBox="0 0 40 40" class="leaf"><path d="M20 37 C5 27 5 10 20 3 C35 10 35 27 20 37Z" fill="#43a047" stroke="#1b5e20" stroke-width="3"/><path d="M20 34 V9" stroke="#1b5e20" stroke-width="2.5"/></svg>';
  /* Auta do zabawy: najpierw te, które dziecko pomalowało (Mój świat), potem zwykłe w czterech kolorach. */
  const fleet = (n) => {
    const own = shuffle(L.world.mine ? L.world.mine() : []).map((x) => `<span class="cg-car${x.left ? ' flip' : ''}">${x.svg}</span>`);
    return own.concat(shuffle(COUNT_COLORS).map((c) => `<span class="cg-car">${carSVG(c)}</span>`)).slice(0, n);
  };
  /* kropki jak na kostce (do 6), a dalej rzędy po pięć */
  const DICE = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const dots = (n) => {
    if (n < 1 || n > 10) return '';
    const at = n <= 6 ? DICE[n].map((i) => [10 + i % 3 * 10, 6 + Math.floor(i / 3) * 10]) : range(n).map((i) => [4 + i % 5 * 8, 11 + Math.floor(i / 5) * 10]);
    return `<svg class="num-dots" viewBox="0 0 40 32" aria-hidden="true">${at.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n <= 6 ? 3.6 : 3.2}" fill="currentColor"/>`).join('')}</svg>`;
  };

  /* ---------- zdania lektora. Każde zdanie jest skończone i policzalne, żeby dało się je nagrać (tools/glos) ---------- */
  const form = (n) => n === 1 ? 0 : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 1 : 2;
  const N = (n) => NUM_WORDS[n], nAuto = (n) => n === 1 ? 'jedno' : N(n), auta = (n) => ['auto', 'auta', 'aut'][form(n)];
  const colA = (n, c) => C_AUTA[c][form(n) === 2 ? 1 : 0];
  const digits = (s, n) => s.replace(nAuto(n), n); // na ekranie cyfra, w głosie słowo
  const S = {
    park: (n, c) => `Zaparkuj ${nAuto(n)} ${colA(n, c)} ${auta(n)}.`, sort: (big, c) => `Zaparkuj wszystkie ${big ? 'duże' : 'małe'}${c ? ' ' + C_AUTA[c][0] : ''} auta.`,
    done: () => 'Potem stuknij: gotowe.', parked: (n) => n ? `Zaparkował${G('eś', 'aś')} ${nAuto(n)}.` : 'Parking jest pusty.', need: (n) => `Ma być ${nAuto(n)}.`, more: () => 'Dodaj jeszcze.', out: (n) => `Wyprowadź ${nAuto(n)}.`,
    color: (c) => `To auto ma inny kolor. Potrzebne są ${C_AUTA[c][0]} auta.`, notBig: (big, c) => `To auto nie jest ${big ? 'duże' : 'małe'}${c ? ' i ' + C_AUTA[c][0] : ''}. Wyprowadź je.`, missing: () => 'Na drodze zostało jeszcze auto, które pasuje.',
    stand: (n) => `${form(n) === 1 ? 'Stoją' : 'Stoi'} ${nAuto(n)} ${auta(n)}.`, letIn: (n) => `Wpuść jeszcze ${nAuto(n)} ${auta(n)}.`, letOut: (n) => `Wypuść ${nAuto(n)} ${auta(n)}.`,
    now: () => 'Ile aut jest teraz na parkingu?', left: () => 'Ile aut zostało?', lack: () => 'Ile aut brakuje, żeby parking był pełny?',
    plus: (a, b) => `${cap(N(a))} dodać ${N(b)} to ${N(a + b)}.`, minus: (a, b) => `${cap(N(a))} odjąć ${N(b)} to ${N(a - b)}.`, sum: (n) => `Razem ${nAuto(n)}.`, stay: (n) => `Zostało ${nAuto(n)}.`, lackN: (n) => `Brakuje ${n === 1 ? 'jednego' : ['', '', 'dwóch', 'trzech', 'czterech', 'pięciu', 'sześciu', 'siedmiu', 'ośmiu', 'dziewięciu'][n]}.`,
    again: () => 'Spróbujmy z innymi liczbami.',
    car: () => 'Wybierz swoje auto!', spin: () => 'Zakręć kołem!', go: () => 'Jedź! Stukaj kolejne pola.', dino: () => 'Teraz dinozaur!', at: (n) => n ? `Stoisz na polu ${N(n)}.` : 'Stoisz na starcie.', got: (n) => `Wyszło ${nAuto(n)}.`, land: () => 'Na którym polu staniesz?', toEnd: () => 'Ile pól zostało do mety?', fields: (n) => `Do mety: ${N(n)}.`,
    dinoFirst: () => 'Dinozaur był pierwszy. Dojedź do mety, on na ciebie czeka!', youFirst: () => `Wygrał${G('eś', 'aś')} wyścig!`, both: () => 'Jesteście na mecie!', next: () => 'Jeszcze jeden wyścig!',
    look: () => 'Popatrz, ile aut stoi w garażu!', look2: () => 'Popatrz, ile aut stoi w dwóch garażach!', were: () => 'Ile było aut?', wereAll: () => 'Ile aut było razem?', wasN: (n) => `${form(n) === 1 ? 'Były' : 'Było'} ${nAuto(n)}.`,
    who: () => 'Popatrz na paradę. Kto idzie dalej? Wybierz na dole.', hole: () => 'W paradzie są dziury. Kto tam pasuje? Wybierz na dole.', bug: () => 'Ktoś w paradzie stanął w złym miejscu. Znajdź go!', found: () => `Znalazł${G('eś', 'aś')}! Teraz się zgadza.`, listen: () => 'Posłuchaj, jak idzie parada.', what: () => 'Co teraz?',
    own: () => 'Ułóż swoją paradę! Wybierz trzy obrazki.', own2: () => 'A teraz ułóż to samo jeszcze raz.', march: () => 'Parada rusza!',
    eat: () => 'Smacznego!', bite: (n) => `O ${n === 1 ? 'jeden' : N(n)} więcej.`, has: (a, b) => `Ten ma ${N(a)}, a ten ${N(b)}.`, notEven: () => 'Jeszcze nie tyle samo.', even: () => 'Jeszcze nie po równo. Stuknij jedzenie, żeby je zabrać.'
  };
  const F0 = { who: 'dinozaur', whoDat: 'dinozaurom', gen: 'liści', acc: 'liść', pl: 'liście' };
  const FS = {
    more: (fd, w) => `Który ${fd.who} ma ${w} ${fd.gen}? Stuknij go.`,
    equal: (fd) => `Daj obu ${fd.whoDat} tyle samo ${fd.gen}. Stuknij ${fd.who === 'dinozaur' ? 'dinozaura' : 'zwierzaka'}, żeby dać mu ${fd.acc}. Potem stuknij: gotowe.`,
    diff: (fd, name) => `O ile więcej ${fd.gen} ma ${name}?`,
    share: (fd) => `Podziel ${fd.pl} po równo. Stukaj ${fd.who === 'dinozaur' ? 'dinozaury' : 'zwierzaki'}, żeby je nakarmić.`
  };
  const animalName = (lv, s) => lv.feed ? WORDS[lv.feed.a[s]][0] : ['zielony dinozaur', 'pomarańczowy dinozaur'][s];
  const paradeName = (lv, it) => it.p ? WORDS[it.p][0] : it.t === 'dino' ? C[it.c][1] + ' dinozaur' : lv.kinds ? C_AUTA[it.c][0] + ' auto' : C[it.c][1];

  /* ======================= wspólny przebieg poziomu ======================= */
  function playCount(lv, idx) {
    const f = L.frame('count', lv, lv.topic);
    f.screen.querySelector('.game-main').classList.add('cg-main');
    const box = el('<div class="cg"><div class="cg-scene"></div><div class="cg-row"></div></div>'); f.stage.append(box);
    const scene = box.firstChild, row = box.lastChild;
    const G = { lv, f, scene, row, rounds: { peek: 5, parade: 4, race: lv.races || 1 }[lv.board] || (lv.board === 'park' ? 3 : 4), ri: 0, mistakes: 0, miss: 0, busy: false, t: lv.big ? 0.4 : 0.5 };
    if (lv.find === 'own') G.rounds = 2;
    let skip = null, skipAt = 0;
    /* pokaz po pomyłce można przerwać stuknięciem, ale nie tym samym nerwowym stuknięciem co pomyłka */
    f.stage.addEventListener('pointerdown', (e) => { if (skip && Date.now() - skipAt > 900 && L.inputOk(e)) { const s = skip; skip = null; s(); } }, true);
    /* zakres liczb: rośnie po rundach bez pomyłki, maleje po dwóch pomyłkach */
    G.upTo = (lo, hi) => Math.max(lo, Math.round(lo + (hi - lo) * Math.min(1, G.t)));
    G.clear = () => { scene.className = 'cg-scene'; scene.innerHTML = ''; row.innerHTML = ''; };
    G.step = () => { if (lv.board !== 'race') f.setProgress(`${G.ri} / ${G.rounds}`); };
    G.start = () => { G.busy = false; G.clear(); G.step(); BOARDS[lv.board](G); };
    G.fail = () => { G.mistakes++; G.miss++; sfx.bad(); if (G.miss >= 2) G.t = Math.max(0, G.t - 0.35); };
    /* liczenie na głos z podświetlaniem, potem zdanie, potem dalej */
    G.show = (words, onEach, msg, then) => {
      G.busy = true; skipAt = Date.now(); let over = false, stop = null;
      const end = () => { if (over) return; over = true; skip = null; if (stop) stop(); G.busy = false; if (then) then(); };
      skip = end;
      stop = speakList(words, onEach, () => { if (over) return; stop = null; f.say(msg); stop = speakSeq([msg], { done: () => { stop = null; after(end, 250); } }); });
    };
    /* runda wygrana: ms = ile trwa animacja nagrody */
    G.won = (ms) => {
      G.busy = true; sfx.ok(); G.ri++; G.step();
      if (!G.miss) G.t = Math.min(1, G.t + 0.25);
      G.miss = 0;
      if (G.ri < G.rounds) { after(G.start, ms); return; }
      const near = (d) => { // najbliższy widoczny krok tej samej zabawy: trudniejszy (1) albo łatwiejszy (-1)
        for (let i = idx + d; LEVELS.count[i] && LEVELS.count[i].topic === lv.topic; i += d) if (L.levelOn('count', LEVELS.count[i])) return i;
        return -1;
      };
      const easier = near(-1);
      const two = lv.board === 'feed' && lv.ask.includes('more'); // dwie odpowiedzi do wyboru: premia tylko bez pomyłki
      L.finishSoon(ms, 'count', idx, { kind: 'count', bonus: G.mistakes <= (two ? 0 : 1), mistakes: G.mistakes,
        invite: lv.find === 'own' ? 'A teraz zadanie dla taty: niech zgadnie, co będzie dalej w Twojej paradzie!' : !G.mistakes && near(1) >= 0 ? 'Spróbujemy czegoś trudniejszego?' : '',
        extraBtn: G.mistakes >= 4 && easier >= 0 ? ['Łatwiejsze', () => L.play('count', easier)] : null });
    };
    /* pytanie „ile?”: kafelki z cyfrą i kropkami. show = pokaz po pomyłce, right = nagroda */
    G.ask = (n, lo, hi, right, wrong) => {
      G.busy = false;
      const opts = new Set([n]); let g = 0;
      while (opts.size < Math.min(3, hi - lo + 1) && g++ < 60) { const x = n + pick([-2, -1, 1, 2]); if (x >= lo && x <= hi) opts.add(x); }
      for (let x = lo; opts.size < Math.min(3, hi - lo + 1); x++) opts.add(x);
      const wrap = el('<div class="num-row"></div>');
      [...opts].sort((a, b) => a - b).forEach((x) => {
        const b = el(`<button class="num-tile" data-n="${x}"${x === n ? ' data-good="1"' : ''} aria-label="${N(x)}"><b>${x}</b>${dots(x)}</button>`);
        b.onclick = () => {
          if (G.busy) return;
          G.busy = true; b.classList.add(x === n ? 'good' : 'bad');
          if (x === n) { sfx.ok(); right(); } else { G.fail(); L.nudge(b); wrong(); }
        };
        wrap.append(b);
        if (x === n && G.miss >= 2) after(() => pulse(b), 900); // po dwóch pomyłkach w rundzie dobra odpowiedź mruga
      });
      row.innerHTML = ''; row.append(wrap);
    };
    G.eq = (text, say) => { row.innerHTML = ''; row.append(el(`<div class="cg-eq">${text}</div>`)); f.say(say); speak(say); };
    /* auta wyjeżdżają w prawo, jedno po drugim; oddaje czas animacji */
    G.drive = (nodes, gap) => {
      const list = nodes.filter(Boolean); if (!list.length) return 0;
      gap = gap === undefined ? 130 : gap; L.moveSound('right', 0);
      list.forEach((n, i) => { if (!n.animate) return; n.classList.add('driving'); n.animate(calm() ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: 'translateX(-14px)', offset: 0.18 }, { transform: `translateX(${window.innerWidth}px)` }], { duration: 1000, delay: i * gap, easing: 'ease-in', fill: 'forwards' }); });
      return 1000 + list.length * gap;
    };
    G.start();
  }

  /* przejście elementu do nowego miejsca z animacją (FLIP) */
  function moveTo(node, parent, ms) {
    const a = node.getBoundingClientRect(); parent.append(node); const b = node.getBoundingClientRect();
    if (node.animate && !calm() && a.width) node.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: ms || 320, easing: 'ease-out' });
  }
  /* Auto, które można stuknąć albo przeciągnąć palcem. onTap(b), onDrop(b, element pod palcem). */
  function carButton(html, cls, G, onTap, onDrop) {
    const b = el(`<button class="car-btn ${cls || ''}" aria-label="Auto">${html}</button>`);
    let drag = null, dragEnd = 0;
    b.onclick = () => { if (G.busy || Date.now() - dragEnd < 450) return; onTap(b); };
    b.addEventListener('pointerdown', (e) => {
      if (G.busy || drag || !L.inputOk(e)) return;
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
      const g = drag.ghost;
      g.style.transform = `translate(${e.clientX + drag.dx - g.offsetWidth / 2}px, ${e.clientY + drag.dy - g.offsetHeight / 2}px) scale(1.08)`;
    });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.ghost) return; // to było zwykłe stuknięcie
      d.ghost.remove(); b.classList.remove('lifted'); dragEnd = Date.now();
      if (e.type === 'pointercancel' || G.busy || !b.isConnected) return;
      onDrop(b, document.elementFromPoint(e.clientX, e.clientY));
    };
    b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
    return b;
  }
  const within = (node, sel) => node && node.closest && node.closest(sel);

  /* ======================= PARKING ======================= */
  function lotBoard(G, places) {
    const board = el(`<div class="park"><div class="road-area"></div><div class="lot ${places > 10 ? 'twenty' : 'ten'}"></div></div>`);
    const lot = board.lastChild; range(places).forEach(() => lot.append(el('<div class="slot"></div>')));
    G.scene.append(board);
    const slots = [...lot.children];
    return { board, road: board.firstChild, lot, slots, free: () => slots.find((s) => !s.firstChild), cars: () => slots.map((s) => s.firstChild).filter(Boolean) };
  }
  const BOARDS = {
    /* policz albo posortuj: dziecko wybiera auta z drogi i stuka „Gotowe!” */
    park(G) {
      const { lv, f } = G, cars = []; let text, ok, why;
      if (!lv.sort) {
        const lo = lv.max <= 5 ? 1 : lv.max <= 10 ? 4 : 10, n = rnd(Math.max(lo, G.upTo(lo, lv.max) - 3), G.upTo(lo + 1, lv.max)), c = pick(COUNT_COLORS);
        range(n + rnd(1, 3)).forEach(() => cars.push({ c, big: true }));
        range(rnd(2, 3)).forEach(() => cars.push({ c: pick(COUNT_COLORS.filter((x) => x !== c)), big: true }));
        text = [`Zaparkuj ${n} ${colA(n, c)} ${auta(n)}.`, S.park(n, c)];
        ok = (p) => p.length === n && p.every((x) => x.c === c);
        why = (p) => { const bad = p.filter((x) => x.c !== c); if (bad.length) return [bad, S.color(c)]; return [[], `${S.parked(p.length)} ${S.need(n)} ${p.length < n ? S.more() : S.out(p.length - n)}`]; };
      } else {
        const big = Math.random() < 0.5, two = lv.sort === 'two', c = pick(COUNT_COLORS), match = (x) => x.big === big && (!two || x.c === c);
        range(rnd(2, 4)).forEach(() => cars.push({ c: two ? c : pick(COUNT_COLORS), big }));
        range(rnd(2, 3)).forEach(() => cars.push({ c: two ? c : pick(COUNT_COLORS), big: !big }));
        if (two) range(rnd(1, 2)).forEach(() => cars.push({ c: pick(COUNT_COLORS.filter((x) => x !== c)), big }));
        const s = S.sort(big, two ? c : ''); text = [s, s];
        ok = (p) => p.length === cars.filter(match).length && p.every(match);
        why = (p) => { const bad = p.filter((x) => !match(x)); return bad.length ? [bad, S.notBig(big, two ? c : '')] : [[], S.missing()]; };
      }
      const P = lotBoard(G, lv.max > 10 ? 20 : 10); if (cars.length > 12) P.board.classList.add('dense');
      const inLot = (b) => b.parentElement.classList.contains('slot');
      const unpark = (b) => { moveTo(b, P.road); sfx.pick(); f.say('Wyjechało z parkingu.'); };
      const park = (b, slot) => {
        const to = slot && !slot.firstChild ? slot : P.free(); if (!to) { sfx.soft(); f.say('Parking jest pełny.'); return; }
        moveTo(b, to); sfx.pick(); const k = P.cars().length; speak(N(k)); f.say(`${k}`);
      };
      shuffle(cars).forEach((car) => {
        const b = carButton(carSVG(car.c), car.big ? 'big' : 'small', G, (x) => (inLot(x) ? unpark(x) : park(x)), (x, under) => {
          const slot = within(under, '.slot');
          if (within(under, '.lot') && !inLot(x)) park(x, slot);
          else if (slot && !slot.firstChild) { slot.append(x); sfx.pick(); } // przestawienie na inne miejsce
          else if (within(under, '.road-area') && inLot(x)) unpark(x);
        });
        b._car = car; P.road.append(b);
      });
      const okBtn = el('<button class="wide-btn big-ok">Gotowe!</button>'); G.row.append(okBtn);
      f.instruct(text[0] + ' Potem stuknij „Gotowe!”.', `${text[1]} ${S.done()}`);
      okBtn.onclick = () => {
        if (G.busy) return; sfx.pick();
        const btns = P.cars(), p = btns.map((b) => b._car);
        if (ok(p)) { f.say(pick(PRAISE.small)); const n = p.length; after(() => speak(N(n)), 50); G.won(G.drive(btns, 90) + 200); return; }
        G.fail(); const [bad, msg] = why(p);
        if (!btns.length) { f.say(msg); speak(msg); return; }
        G.show(btns.map((b, j) => N(j + 1)), (j) => pulse(btns[j]), msg, () => bad.forEach((x) => pulse(btns[p.indexOf(x)])));
      };
    },
    /* dodawanie: stoją 3 auta, dziecko wpuszcza jeszcze 2 i liczy, ile jest razem */
    plus(G) {
      const { f } = G, sum = rnd(Math.max(2, G.upTo(3, 10) - 3), G.upTo(4, 10)), b = rnd(1, Math.min(5, sum - 1)), a = sum - b;
      const P = lotBoard(G, 10), [one, two] = fleet(2), still = { get busy() { return true; } };
      range(a).forEach((i) => P.slots[i].append(carButton(one, 'in', still, () => {})));
      let left = b; P.board.classList.add('gate');
      const enter = (x) => {
        if (x.parentElement !== P.road) return;
        moveTo(x, P.free()); sfx.pick(); left--; if (left) return;
        G.busy = true; f.instruct(S.now(), S.now());
        G.ask(sum, 1, 10, () => { G.eq(`${a} + ${b} = ${sum}`, S.plus(a, b)); after(() => G.won(G.drive(P.cars(), 90) + 200), 2100); },
          () => { const cs = P.cars(); G.show(cs.map((x2, j) => N(j + 1)), (j) => pulse(cs[j]), `${S.sum(sum)} ${S.again()}`, G.start); });
      };
      range(b).forEach(() => P.road.append(carButton(two, 'big', G, enter, (x, under) => { if (within(under, '.lot')) enter(x); })));
      f.instruct(`${digits(S.stand(a), a)} ${digits(S.letIn(b), b)}`, `${S.stand(a)} ${S.letIn(b)}`);
    },
    /* odejmowanie: stoi 7 aut, dziecko wypuszcza 3 i liczy, ile zostało */
    minus(G) {
      const { f } = G, a = rnd(Math.max(2, G.upTo(3, 10) - 3), G.upTo(4, 10)), b = rnd(1, Math.min(5, a - 1)), rest = a - b;
      const P = lotBoard(G, 10), [one] = fleet(1); let left = b; P.board.classList.add('gate');
      const leave = (x) => {
        if (x.classList.contains('gone') || left <= 0) return;
        x.classList.add('gone'); moveTo(x, P.road); sfx.pick(); G.drive([x], 0); after(() => x.remove(), 1000); left--;
        if (left) return;
        G.busy = true; f.instruct(S.left(), S.left());
        after(() => G.ask(rest, 0, 10, () => { G.eq(`${a} − ${b} = ${rest}`, S.minus(a, b)); after(() => G.won(G.drive(P.cars(), 90) + 200), 2100); },
          () => { const cs = P.cars(); G.show(cs.map((x2, j) => N(j + 1)), (j) => pulse(cs[j]), `${S.stay(rest)} ${S.again()}`, G.start); }), 700);
      };
      range(a).forEach((i) => P.slots[i].append(carButton(one, 'in', G, leave, (x, under) => { if (within(under, '.road-area')) leave(x); })));
      f.instruct(`${digits(S.stand(a), a)} ${digits(S.letOut(b), b)}`, `${S.stand(a)} ${S.letOut(b)}`);
    },
    /* dopełnianie do 10: puste miejsca widać, brakujące auta przyjeżdżają po dobrej odpowiedzi */
    lack(G) {
      const { f } = G, miss = rnd(1, G.upTo(3, 9)), a = 10 - miss, P = lotBoard(G, 10), [one, two] = fleet(2), still = { get busy() { return true; } };
      P.board.classList.add('gate', 'short');
      range(a).forEach((i) => P.slots[i].append(carButton(one, 'in', still, () => {})));
      f.instruct(`${digits(S.stand(a), a)} ${S.lack()}`, `${S.stand(a)} ${S.lack()}`);
      G.ask(miss, 1, 9, () => {
        range(miss).forEach((j) => after(() => { const c = carButton(two, 'in', still, () => {}); P.road.append(c); moveTo(c, P.free(), 420); sfx.pick(); }, j * 160));
        after(() => { G.eq(`${a} + ${miss} = 10`, S.plus(a, miss)); after(() => G.won(G.drive(P.cars(), 70) + 200), 2100); }, miss * 160 + 450);
      }, () => { const e = P.slots.slice(a); G.show(e.map((x, j) => N(j + 1)), (j) => pulse(e[j]), `${S.lackN(miss)} ${S.again()}`, G.start); });
    },

    /* ======================= WYŚCIG Z DINOZAUREM ======================= */
    race(G) {
      const { lv, f, scene, row } = G, len = lv.len;
      const run = (car) => {
        scene.innerHTML = ''; row.innerHTML = '';
        const board = el(`<div class="race len${len}"><div class="race-top"><div class="start-pad" aria-label="Start"></div><button class="wheel" aria-label="Zakręć kołem"><span class="wheel-in"></span></button></div><div class="track"></div></div>`);
        const pad = board.querySelector('.start-pad'), wheel = board.querySelector('.wheel'), face = wheel.firstChild, track = board.querySelector('.track');
        const cells = range(len).map((i) => { const c = el(`<button class="rc${i === len - 1 ? ' meta' : ''}" data-n="${i + 1}" aria-label="Pole ${i + 1}"><span class="rc-pawns"></span><b>${i + 1}</b></button>`); track.append(c); return c; });
        const me = el(`<span class="pawn me">${car}</span>`), dino = el(`<span class="pawn dino">${dinoSVG('green')}</span>`); pad.append(me, dino); scene.append(board);
        let pos = 0, dpos = 0, first = '', mode = '', target = 0, hintT = null, turn = 0;
        const put = (pawn, n) => { moveTo(pawn, cells[n - 1].firstChild, 300); };
        const prog = () => f.setProgress(`${Math.round(((G.ri + pos / len) / G.rounds) * 100)}%`);
        const idle = () => { clearTimeout(hintT); hintT = after(() => pulse(mode === 'spin' ? wheel : mode === 'step' ? cells[pos] : null), 3500); };
        const face0 = () => { face.innerHTML = '<span class="wheel-q">?</span>'; };
        const roll = (k, then) => {
          wheel.classList.add('spinning'); let n = 0;
          const flick = () => { if (n++ < 7) { face.innerHTML = `<b>${rnd(1, lv.wheel)}</b>`; tone(420 + n * 30, 0.04, 'square', 0, 0.03); after(flick, 90); } else { wheel.classList.remove('spinning'); face.innerHTML = `<b>${k}</b>${dots(k)}`; sfx.pick(); then(); } };
          flick();
        };
        const finishRace = () => {
          mode = ''; G.busy = true; const text = first === 'me' ? S.youFirst() : S.both();
          f.say(text); speak(text + (G.ri + 1 < G.rounds ? ' ' + S.next() : ''));
          if (dpos < len) { dpos = len; after(() => put(dino, len), 500); }
          [me, dino].forEach((x) => after(() => x.classList.add('cheer'), 900));
          after(() => { G.won(0); }, 2600);
        };
        const arrive = () => { prog(); if (pos >= len) { first = first || 'me'; finishRace(); } else after(dinoTurn, 350); };
        /* auto jedzie samo, a lektor liczy dalej od pola, na którym stało */
        const glide = (pawn, from, to, then) => { G.busy = true; const ns = range(to - from).map((i) => from + i + 1); speakList(ns.map(N), (i) => { put(pawn, ns[i]); sfx.pick(); }, () => { if (pawn.parentElement !== cells[to - 1].firstChild) put(pawn, to); then(); }); };
        function dinoTurn() {
          if (dpos >= len) { myTurn(); return; }
          G.busy = true; mode = ''; f.say(S.dino()); speak(S.dino());
          const k = dpos - pos >= 2 ? 1 : pos - dpos >= 4 ? lv.wheel : rnd(1, lv.wheel), to = Math.min(len, dpos + k);
          after(() => roll(k, () => after(() => glide(dino, dpos, to, () => {
            dpos = to;
            if (dpos >= len && !first) { first = 'dino'; f.say(S.dinoFirst()); speakSeq([S.dinoFirst()], { done: myTurn }); } else myTurn();
          }), 250)), 700);
        }
        function myTurn() {
          turn++; face0(); G.busy = false;
          if (lv.ask === 'left' && pos > 0 && len - pos <= 9) {
            const left = len - pos; mode = 'ask'; f.instruct(S.toEnd(), S.toEnd());
            G.ask(left, 1, 9, () => { row.innerHTML = ''; G.miss = 0; G.busy = false; toSpin(); },
              () => G.show(range(left).map((i) => N(i + 1)), (i) => pulse(cells[pos + i]), S.fields(left), () => { row.innerHTML = ''; toSpin(); }));
          } else toSpin();
        }
        function toSpin() { mode = 'spin'; wheel.classList.add('ready'); f.instruct(S.spin(), S.spin(), turn > 1); idle(); }
        wheel.onclick = () => {
          if (G.busy || mode !== 'spin') return;
          mode = ''; wheel.classList.remove('ready'); G.busy = true; clearTimeout(hintT);
          const k = rnd(1, lv.wheel); target = Math.min(len, pos + k);
          roll(k, () => {
            G.busy = false;
            if (lv.ask === 'land') { mode = 'land'; cells[target - 1].dataset.good = '1'; f.instruct(`${digits(S.got(k), k)} ${S.land()}`, `${S.at(pos)} ${S.got(k)} ${S.land()}`); }
            else { mode = 'step'; f.instruct(`${k}`, turn <= 1 ? `${cap(N(k))}! ${S.go()}` : `${cap(N(k))}!`); cells[pos].classList.add('next'); idle(); }
          });
        };
        const step = () => {
          cells[pos].classList.remove('next'); pos++; put(me, pos); sfx.pick(); speak(N(pos)); f.say(`${pos}`); prog();
          if (pos >= target) { mode = ''; G.busy = true; after(arrive, 650); } else { cells[pos].classList.add('next'); idle(); }
        };
        me.onclick = () => { if (!G.busy && mode === 'step') step(); };
        cells.forEach((c, i) => {
          c.onclick = () => {
            if (G.busy) return;
            if (mode === 'step') { step(); return; }
            if (mode !== 'land') { if (mode === 'spin') pulse(wheel); return; }
            const from = pos;
            if (i + 1 === target) { mode = ''; delete c.dataset.good; G.miss = 0; glide(me, from, target, () => { pos = target; arrive(); }); return; }
            G.fail(); L.nudge(c); G.show(range(target - from).map((j) => N(from + j + 1)), (j) => pulse(cells[from + j]), S.land(), () => {});
          };
        });
        prog(); myTurn();
      };
      if (G.car) { run(G.car); return; }
      const cars = fleet(4), ch = el('<div class="pick-car"></div>');
      cars.forEach((c) => { const b = el(`<button class="choice">${c}</button>`); b.onclick = () => { if (G.busy) return; sfx.pick(); G.car = c; run(c); }; ch.append(b); });
      scene.append(ch); f.setProgress('0%'); f.instruct(S.car(), S.car());
    },

    /* ======================= CO W GARAŻU? ======================= */
    peek(G) {
      const { lv, f, scene, row } = G, two = lv.set === 'two', n = rnd(Math.max(lv.min, G.upTo(lv.min, lv.max) - 2), G.upTo(lv.min + 1, lv.max));
      const parts = two ? (() => { const a = rnd(Math.max(1, n - 5), Math.min(5, n - 1)); return [a, n - a]; })() : [n];
      const one = fleet(1)[0];
      const garages = parts.map((k) => {
        const frame = lv.set === 'ten' ? 10 : 9, at = lv.set === 'ten' ? range(k) : (lv.set === 'luz' ? shuffle(range(9)).slice(0, k) : DICE[k]);
        const g = el(`<div class="gar"><div class="gar-roof"></div><div class="gar-body"><div class="gar-in g${frame}">${range(frame).map((i) => `<span class="gar-place">${at.includes(i) ? `<span class="gar-car">${one}</span>` : ''}</span>`).join('')}</div><div class="gar-door"></div></div></div>`);
        return g;
      });
      const wrap = el(`<div class="gars${two ? ' two' : ''}"></div>`); wrap.append(...garages); scene.append(wrap);
      const cars = garages.flatMap((g) => [...g.querySelectorAll('.gar-car')]);
      const ms = 1500 + (1 - Math.min(1, G.t)) * 1200 + (n > 5 ? 500 : 0);
      let peeking = false;
      const peek = (then) => {
        if (peeking) return; peeking = true;
        const go = (i) => {
          if (i === garages.length) { peeking = false; if (then) then(); return; }
          garages[i].classList.add('open'); tone(180, 0.25, 'sawtooth', 0, 0.03);
          after(() => { if (!G.over) garages[i].classList.remove('open'); after(() => go(i + 1), 450); }, ms);
        };
        go(0);
      };
      G.over = false; G.busy = true;
      const q = two ? S.wereAll() : S.were(), intro = two ? S.look2() : S.look();
      const again = el(`<button class="eye-btn" aria-label="Zajrzyj jeszcze raz">${IC.eye}</button>`);
      again.onclick = () => { if (G.busy) return; sfx.pick(); peek(); };
      const question = () => {
        f.instruct(q, q);
        G.ask(n, Math.max(1, lv.min - 1), lv.max > 3 ? 10 : 4, () => {
          G.over = true; garages.forEach((g) => g.classList.add('open'));
          const a = two ? parts[0] : n > 5 ? 5 : 0;
          if (a) G.eq(`${a} + ${n - a} = ${n}`, S.plus(a, n - a)); else { f.say(S.wasN(n)); speak(S.wasN(n)); }
          after(() => G.won(G.drive(cars, 120) + 200), a ? 2200 : 1200);
        }, () => { G.over = true; garages.forEach((g) => g.classList.add('open')); G.show(cars.map((x, j) => N(j + 1)), (j) => pulse(cars[j]), `${S.wasN(n)} ${S.again()}`, G.start); });
        row.append(again);
      };
      const look = () => peek(question);
      f.say(intro);
      if (G.ri === 0 && !G.miss) speakSeq([intro], { done: look }); else after(look, 500);
    },

    /* ======================= PARADA ======================= */
    parade(G) {
      const { lv, f, scene, row } = G;
      const icon = (it) => it.p ? L.pictureSVG(SCHEMES[it.p], { sw: 12 }) : it.t === 'dino' ? dinoSVG(it.c) : carSVG(it.c);
      const same = (a, b) => a.c === b.c && a.t === b.t && a.p === b.p;
      const board = el('<div class="parade"><div class="row"></div></div>'), line = board.firstChild; scene.append(board);
      const cell = (it, cls) => { const d = el(`<button class="cell ${cls || ''}">${it ? icon(it) : '?'}</button>`); line.append(d); return d; };
      const cols = (n) => { line.style.setProperty('--n', n); line.style.setProperty('--np', n > 9 ? 4 : Math.ceil(n / 2)); };
      const choices = (opts, on) => { const c = el('<div class="choices"></div>'); shuffle(opts).forEach((o) => { const b = el(`<button class="choice">${icon(o)}</button>`); b._it = o; b.onclick = () => on(o, b); c.append(b); }); row.innerHTML = ''; row.append(c); return c; };
      /* cała parada podskakuje w swoim rytmie (każdy obrazek ma swój dźwięk), a potem odchodzi */
      const march = (cells, seq) => {
        const kinds = []; seq.forEach((it) => { if (!kinds.some((k) => same(k, it))) kinds.push(it); });
        f.say(S.march()); speak(S.march()); row.innerHTML = '';
        cells.forEach((c, i) => after(() => { c.classList.add('hop'); tone([392, 523, 659, 784][kinds.findIndex((k) => same(k, seq[i])) % 4], 0.18, 'triangle', 0, 0.16); }, 700 + i * 230));
        const t = 900 + cells.length * 230;
        after(() => cells.forEach((c, i) => { if (c.animate && !calm()) c.animate([{ transform: 'none' }, { transform: `translateX(${window.innerWidth}px)` }], { duration: 1100, delay: (cells.length - 1 - i) * 40, easing: 'ease-in', fill: 'forwards' }); }), t);
        G.won(t + 1500);
      };
      if (lv.find === 'own') {
        const all = pick([COUNT_COLORS.map((c) => ({ c, t: 'car' })), COUNT_COLORS.map((c) => ({ c, t: 'dino' })), ...['jabłko, banan, truskawka, arbuz', 'lew, małpka, panda, tygrys', 'rakieta, planeta, księżyc, ufo', 'piłka, puchar, rower, deskorolka'].map((s) => Ws(s).map((p) => ({ p })))]);
        const unit = [], cells = range(6).map(() => cell(null, 'gap')); cols(6); cells[0].classList.add('now');
        let k = 0, misses = 0;
        choices(all, (o, b) => {
          if (G.busy) return;
          if (k >= 3 && !same(o, unit[k - 3])) { G.fail(); misses++; L.nudge(b); pulse(cells[k - 3]); if (misses >= 2) pulse([...row.querySelectorAll('.choice')].find((x) => same(x._it, unit[k - 3]))); return; }
          if (k < 3) unit.push(o);
          cells[k].classList.remove('gap', 'now'); cells[k].innerHTML = icon(o); sfx.ok(); k++;
          if (k < 6) cells[k].classList.add('now');
          if (k === 3) f.instruct(S.own2(), S.own2());
          if (k === 6) { G.busy = true; const seq = [...unit, ...unit]; range(3).forEach((j) => { cells.push(cell(unit[j])); seq.push(unit[j]); }); cols(9); march(cells, seq); }
        });
        f.instruct(S.own(), S.own()); return;
      }
      const u = pick(lv.units), letters = [...new Set(u)], looks = lv.pics ? shuffle(lv.pics).map((p) => ({ p })) : (() => { const cs = shuffle(COUNT_COLORS), ks = shuffle(['car', 'dino']); return cs.map((c, j) => ({ c, t: lv.kinds ? ks[j % 2] : 'car' })); })();
      const item = {}; letters.forEach((ch, j) => { item[ch] = looks[j]; });
      const seq = range((u.length === 2 ? 4 : 3) * u.length).map((i) => item[u[i % u.length]]), opts = letters.map((ch) => item[ch]).concat(looks[letters.length]);
      cols(seq.length);
      /* przypomnienie rytmu po pomyłce: dwa pierwsze powtórzenia */
      const replay = (cells, from, to) => { f.say(S.listen()); G.show(seq.slice(from, to).map((it) => paradeName(lv, it)), (j) => pulse(cells[from + j]), S.what(), null); };
      if (lv.find === 'bug') {
        const at = rnd(u.length, seq.length - 1), wrong = pick(opts.filter((o) => !same(o, seq[at])));
        const cells = seq.map((it, i) => cell(i === at ? wrong : it));
        cells.forEach((c, i) => { c.onclick = () => {
          if (G.busy) return;
          if (i !== at) { G.fail(); L.nudge(c); if (G.miss >= 2) after(() => pulse(cells[at]), 500); replay(cells, 0, u.length); return; }
          G.busy = true; c.innerHTML = icon(seq[at]); pulse(c); sfx.ok(); f.say(S.found()); speakSeq([S.found()], { done: () => march(cells, seq) });
        }; });
        cells[at].dataset.good = '1'; f.instruct(S.bug(), S.bug()); return;
      }
      const holes = lv.find === 'mid' ? shuffle(range(seq.length - u.length - 1).map((i) => i + u.length)).slice(0, 2).sort((a, b) => a - b) : [seq.length - 2, seq.length - 1];
      const cells = seq.map((it, i) => cell(holes.includes(i) ? null : it, holes.includes(i) ? 'gap' : ''));
      let k = 0; cells[holes[0]].classList.add('now');
      choices(opts, (o, b) => {
        if (G.busy) return; const at = holes[k];
        if (!same(o, seq[at])) { G.fail(); L.nudge(b); if (G.miss >= 2) after(() => pulse([...row.querySelectorAll('.choice')].find((x) => same(x._it, seq[at]))), 400); const from = lv.find === 'mid' ? 0 : Math.max(0, at - u.length * 2); replay(cells, from, lv.find === 'mid' ? u.length : at); return; }
        cells[at].classList.remove('gap', 'now'); cells[at].innerHTML = icon(o); sfx.ok(); k++;
        if (k === holes.length) { G.busy = true; march(cells, seq); } else { cells[holes[k]].classList.add('now'); f.say(S.what()); }
      });
      f.instruct(lv.find === 'mid' ? S.hole() : S.who());
    },

    /* ======================= KARMIENIE ======================= */
    feed(G) {
      const { lv, f, scene, row } = G, fd = lv.feed || F0, q = lv.ask.length > 1 && G.ri < lv.ask.length ? lv.ask[G.ri] : pick(lv.ask);
      const animal = (s) => lv.feed ? L.pictureSVG(SCHEMES[fd.a[s]], { sw: 12 }) : s ? dinoSVG('orange', 'diplo') : dinoSVG('green');
      const FOOD = lv.feed ? L.pictureSVG(SCHEMES[fd.food], { cls: 'leaf', sw: 14 }) : LEAF;
      const top = G.upTo(Math.min(4, lv.max), lv.max), lo = lv.max > 10 ? 8 : 1;
      let a = rnd(lo, Math.max(lo + 2, top)), b = rnd(lo, Math.max(lo + 2, top)); while (a === b) b = rnd(lo, Math.max(lo + 2, top));
      if (q === 'diff' && b > a) [a, b] = [b, a];
      const swap = q === 'diff' && Math.random() < 0.5; if (swap) [a, b] = [b, a];
      const cnt = q === 'share' ? [0, 0] : [a, b]; let pile = q === 'share' ? 2 * rnd(Math.max(1, G.upTo(2, 5) - 1), G.upTo(2, 5)) : 0; const total = pile;
      const board = el(`<div class="feed ${q === 'diff' || (q !== 'share' && q !== 'equal' && lv.max <= 10) ? 'lines' : 'cols'}${lv.max > 10 ? ' dense' : ''}">${q === 'share' ? '<div class="pile"></div>' : ''}${[0, 1].map((s) => `<div class="dcol"><button class="dino-btn" aria-label="${animalName(lv, s)}">${animal(s)}</button><div class="leaves"></div></div>`).join('')}</div>`);
      scene.append(board);
      const colsEl = [...board.querySelectorAll('.dcol')], who = colsEl.map((c) => c.firstChild), plate = colsEl.map((c) => c.lastChild), pileEl = board.querySelector('.pile');
      const foods = (s) => [...plate[s].children];
      const food = (s) => { const x = el(`<button class="leaf-btn">${FOOD}</button>`); x.onclick = () => take(s, x); return x; };
      const take = (s, x) => {
        if (G.busy || (q !== 'equal' && q !== 'share')) return;
        cnt[s]--; sfx.pick(); if (q === 'share') { pile++; moveTo(x, pileEl); x.onclick = null; } else { x.remove(); speak(N(cnt[s])); }
      };
      [0, 1].forEach((s) => range(cnt[s]).forEach(() => plate[s].append(food(s))));
      /* zwierzaki zjadają to, co dostały */
      const eat = () => {
        G.busy = true; f.say(S.eat()); speak(S.eat());
        let most = 0;
        [0, 1].forEach((s) => foods(s).forEach((x, i) => {
          most = Math.max(most, i);
          after(() => { const r = x.getBoundingClientRect(), w = who[s].getBoundingClientRect(); if (x.animate && !calm()) x.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${w.left + w.width * 0.6 - r.left - r.width / 2}px, ${w.top + w.height * 0.4 - r.top - r.height / 2}px) scale(.2)`, opacity: 0.2 }], { duration: 380, easing: 'ease-in', fill: 'forwards' }); else x.style.opacity = 0; if (!s) tone(200 + i % 2 * 60, 0.07, 'square', 0.3, 0.05); }, 500 + i * 130);
        }));
        who.forEach((w) => after(() => w.classList.add('cheer'), 700));
        G.won(1500 + most * 130);
      };
      const countBoth = (msg, then) => {
        const l = lv.max > 10 ? [] : foods(0).concat(foods(1)), n0 = foods(0).length;
        if (l.length) G.show(l.map((x, j) => N(j < n0 ? j + 1 : j - n0 + 1)), (j) => pulse(l[j]), msg, then); else G.show([], null, msg, then);
      };
      if (q === 'equal') {
        const okBtn = el('<button class="wide-btn big-ok">Gotowe!</button>'); row.append(okBtn);
        f.instruct(`Daj obu ${fd.whoDat} tyle samo ${fd.gen}!`, FS.equal(fd));
        who.forEach((w, s) => { w.onclick = () => { if (G.busy || cnt[s] >= 20) return; cnt[s]++; sfx.pick(); const x = food(s); plate[s].append(x); pulse(x); speak(N(cnt[s])); }; });
        okBtn.onclick = () => { if (G.busy) return; sfx.pick(); if (cnt[0] === cnt[1] && cnt[0]) { eat(); return; } G.fail(); countBoth(`${S.has(cnt[0], cnt[1])} ${S.notEven()}`, null); };
      } else if (q === 'share') {
        range(total).forEach(() => pileEl.append(el(`<span class="leaf-btn">${FOOD}</span>`)));
        f.instruct(`Podziel ${fd.pl} po równo!`, FS.share(fd));
        who.forEach((w, s) => { w.onclick = () => {
          if (G.busy || !pile) return;
          const old = pileEl.lastElementChild; pile--; cnt[s]++; sfx.pick(); const x = food(s); pileEl.append(x); old.remove(); moveTo(x, plate[s]); speak(N(cnt[s]));
          if (pile) return;
          if (cnt[0] === cnt[1]) { G.busy = true; after(eat, 900); } else { G.fail(); after(() => { f.say(S.even()); speak(S.even()); }, 700); }
        }; });
      } else if (q === 'diff') {
        const big = cnt[0] > cnt[1] ? 0 : 1, d = Math.abs(cnt[0] - cnt[1]);
        f.instruct(FS.diff(fd, animalName(lv, big)));
        G.ask(d, 1, 9, () => { const ex = foods(big).slice(-d); ex.forEach(pulse); G.eq(`${cnt[big]} − ${cnt[1 - big]} = ${d}`, S.minus(cnt[big], cnt[1 - big])); after(eat, 2200); },
          () => { const ex = foods(big).slice(-d); G.show(ex.map((x, j) => N(j + 1)), (j) => pulse(ex[j]), `${S.bite(d)} ${S.again()}`, G.start); });
      } else {
        const w = q === 'more' ? 'więcej' : 'mniej'; f.instruct(`Który ${fd.who} ma ${w} ${fd.gen}?`, FS.more(fd, w));
        who.forEach((x, s) => {
          const good = q === 'more' ? cnt[s] > cnt[1 - s] : cnt[s] < cnt[1 - s]; if (good) x.dataset.good = '1';
          x.onclick = () => { if (G.busy) return; if (good) { pulse(x); eat(); return; } G.fail(); L.nudge(x); countBoth(`${S.has(cnt[0], cnt[1])} ${S.again()}`, G.start); };
        });
      }
    }
  };

  /* ---------- kafle na liście ---------- */
  const thumbs = {
    park: () => `<div class="ct-lot">${range(10).map((i) => `<i>${i < 3 ? carSVG(i < 2 ? 'blue' : 'red') : ''}</i>`).join('')}</div>`,
    plus: () => `<div class="ct-eq">${carSVG('blue')}<b>+</b>${carSVG('red')}</div>`, minus: () => `<div class="ct-eq">${carSVG('blue')}<b>−</b>${carSVG('red')}</div>`,
    lack: () => `<div class="ct-lot">${range(10).map((i) => `<i>${i < 7 ? carSVG('green') : ''}</i>`).join('')}</div>`,
    race: (lv) => `<div class="ct-race">${carSVG('red')}${dinoSVG('green')}<span>1 2 3 … ${lv.len}</span></div>`,
    peek: (lv) => `<div class="ct-gar"><i></i>${dots(lv.max > 6 ? lv.max : lv.max)}</div>`,
    parade: (lv) => { const p = lv.pics ? lv.pics.slice(0, 2).map((k) => L.pictureSVG(SCHEMES[k])) : [carSVG('red'), lv.kinds || lv.find === 'own' ? dinoSVG('green') : carSVG('blue')]; return `<div class="ct-par">${p[0]}${p[1]}${p[0]}${lv.find === 'next' ? p[1] : '<b>?</b>'}</div>`; },
    feed: (lv) => `<div class="ct-eq">${lv.feed ? L.pictureSVG(SCHEMES[lv.feed.a[0]]) + L.pictureSVG(SCHEMES[lv.feed.food]) : dinoSVG('green') + LEAF}</div>`
  };
  L.thumb('count', (lv) => `<div class="count-thumb">${thumbs[lv.board](lv)}</div>`);
  L.register('count', playCount);

  /* wszystkie zdania tego trybu, dla nagrań (tools/glos) */
  L.countPhrases = () => {
    const out = new Set(), add = (s) => out.add(s), r = (a, b, fn) => { for (let i = a; i <= b; i++) add(fn(i)); };
    Object.values(S).filter((fn) => !fn.length).forEach((fn) => add(fn()));
    COUNT_COLORS.forEach((c) => { r(1, 15, (n) => S.park(n, c)); add(S.color(c)); [true, false].forEach((b) => { add(S.sort(b, c)); add(S.notBig(b, c)); }); });
    [true, false].forEach((b) => { add(S.sort(b, '')); add(S.notBig(b, '')); });
    r(0, 20, S.parked); r(1, 15, S.need); r(1, 20, S.out); r(1, 10, S.stand); r(1, 5, S.letIn); r(1, 5, S.letOut); r(1, 10, S.sum); r(0, 10, S.stay); r(1, 9, S.lackN);
    r(0, 20, S.at); r(1, 4, S.got); r(1, 9, S.fields); r(1, 10, S.wasN); r(1, 9, S.bite); r(1, 4, (n) => cap(N(n)) + '!');
    for (let a = 0; a <= 20; a++) for (let b = 0; b <= 20; b++) { if (a && b && a + b <= 10) add(S.plus(a, b)); if (a <= 10 && b && b < a) add(S.minus(a, b)); if (a !== b && a <= 20) add(S.has(a, b)); }
    LEVELS.count.filter((l) => l.board === 'feed').forEach((l) => { const fd = l.feed || F0; add(FS.more(fd, 'więcej')); add(FS.more(fd, 'mniej')); add(FS.equal(fd)); add(FS.share(fd)); [0, 1].forEach((s) => add(FS.diff(fd, animalName(l, s)))); });
    LEVELS.count.filter((l) => l.board === 'parade').forEach((l) => (l.pics || []).forEach((p) => add(paradeName(l, { p }))));
    COUNT_COLORS.forEach((c) => { add(paradeName({}, { c, t: 'car' })); add(paradeName({ kinds: 1 }, { c, t: 'car' })); add(paradeName({}, { c, t: 'dino' })); });
    add('Spróbujemy czegoś trudniejszego?');
    return [...out];
  };
})();
