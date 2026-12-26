/* Opis całego nagrywania: README.md w tym katalogu.
   Zbiera wszystkie polskie zdania, które może powiedzieć lektor, i zapisuje je do pliku JSON (tylko dla rozwoju, gra tego nie ładuje).
   Uruchom serwer w katalogu gry: python3 -m http.server 8000
   Potem: node tools/glos/zbierz.js zdania.json
   Zdania biorą się z trzech miejsc: gra otwiera każdy poziom i podsłuchujemy lektora, szablony niżej składają zdania z danych gry,
   a stałe teksty czytamy z plików js. Czego tu zabraknie, przeczyta głos urządzenia.
   Zbieramy dwa razy: dla chłopca („zrobiłeś”, z imieniem Leon) i dla dziewczynki („zrobiłaś”). Inne imiona nie mają nagrań,
   dlatego każde zdanie z imieniem ma też wersję bez niego: „Brawo, Zosia!” gra jako „Brawo!”. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const URL = process.env.LEON_URL || 'http://localhost:8000/', OUT = process.argv[2] || 'zdania.json';

/* stałe zdania z kodu: '…' albo `…` zaczynające się wielką literą i zakończone kropką, pytajnikiem albo wykrzyknikiem;
   w `…` wolno użyć tylko imienia i końcówki G('eś', 'aś') */
const js = path.join(__dirname, '..', '..', 'js');
const code = ['app.js', 'tryby-nowe.js', 'liczenie.js', 'swiat.js', 'angielski.js', 'data.js'].map((f) => fs.readFileSync(path.join(js, f), 'utf8')).join('\n');
const fixedFor = (girl) => [...code.matchAll(/'([^'\\<>{}$\n]+)'|`((?:[^`$\\<>{}\n]|\$\{KID\.name\}|\$\{G\('[^']*', '[^']*'\)\})+)`/g)]
  .map((m) => m[1] || m[2].replace(/\$\{KID\.name\}/g, 'Leon').replace(/\$\{G\('([^']*)', '([^']*)'\)\}/g, girl ? '$2' : '$1'))
  .map((t) => t.trim()).concat(inTemplates(girl))
  .filter((t) => /^[A-ZĄĆĘŁŃÓŚŹŻ][\p{L}\d ,.:;!?–„”-]*[.!?]$/u.test(t) && !/Thank you|„zrobił/.test(t));
/* całe zdania obok zmiennych, np. „Spróbuj inaczej.” w `Wyszedł ${kolor}. Spróbuj inaczej.` */
const inTemplates = (girl) => code.replace(/\/\*[^]*?\*\//g, '').replace(/(^|\s)\/\/ .*$/gm, '').split('\n').filter((l) => l.includes('${')).flatMap((l) =>
  l.replace(/\$\{KID\.name\}/g, 'Leon').replace(/\$\{G\('([^']*)', '([^']*)'\)\}/g, girl ? '$2' : '$1')
    .match(/(?<=[`'}] ?|[.!?] )[A-ZĄĆĘŁŃÓŚŹŻ][\p{Ll}]+(?:[ ,:–-]+[\p{L}\d]+)+[.!?](?=[ `'$])/gu) || []);

async function collect(b, girl) {
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } });
  p.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  await p.addInitScript((girl) => {
    localStorage.setItem('leon-ustawienia', JSON.stringify({ name: 'Leon', girl, maxNum: 20, sessionMin: 0, gripShown: true, plVoice: 'system' }));
    try { speechSynthesis.speak = (u) => setTimeout(() => { if (u.onstart) u.onstart(); if (u.onend) u.onend(); }, 0); } catch (e) { /* brak lektora w przeglądarce */ }
  }, girl);
  await p.goto(URL); await p.waitForTimeout(400);
  const heard = await p.evaluate(async ({ fixed, girl }) => {
    const L = Leon, out = new Set(), add = (t) => { if (t) out.add(String(t).trim()); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    L.recorded.find = (t) => { add(t); return null; };
    const cap = (s) => s[0].toUpperCase() + s.slice(1), and = (a) => a.length > 1 ? a.slice(0, -1).join(', ') + ' i ' + a[a.length - 1] : a[0], small = PRAISE.small;
    // ekrany i poziomy
    add('Cześć, Leon!');
    MODES.forEach((m) => { add(m.name); LEVELS[m.id].forEach((l) => add(L.topicOf(l))); });
    ['Zeszyt w kratkę', 'Kosmos', 'Plastelina', 'Klasyczny'].forEach(add);
    for (const m of MODES) for (let i = 0; i < LEVELS[m.id].length; i++) {
      if (m.id === 'english') continue; // lekcje mają szablony niżej
      const lv = LEVELS[m.id][i];
      try { L.play(m.id, i); } catch (e) { console.error(e); }
      await wait(m.id === 'count' ? 60 : 15);
      document.querySelectorAll('.tray .color').forEach((c, k) => {
        const n = c.getAttribute('aria-label'); add(n); add(`Tu pasuje kolor ${n}.`); if (c.querySelector('.n')) add(`${NUM_WORDS[k + 1]}, ${n}`);
      });
      if (lv.name2) add(lv.name2);
      // znaczenie po napisaniu
      if (lv.syl) { add(`${lv.syl.join('... ')}... ${lv.word.toLowerCase()}!`); lv.syl.forEach(add); }
      if (lv.after) add(lv.after);
      if (lv.sound) { const ids = Object.keys(WORDS).filter((id) => WORDS[id][1] === lv.sound && WORDS[id][0].charAt(0) === lv.sound && WORDS[id][0] !== lv.label && SCHEMES[id]).slice(0, 3); add(ids.length ? `${cap(lv.label)}, ${ids.map((id) => WORDS[id][0]).join(', ')}. Zaczynają się tak samo!` : `${cap(lv.label)}!`); }
      if (lv.qty !== undefined) {
        const q = lv.qty, f = lv.qtyForms || ['auto', 'auta', 'aut'], pf = q === 1 ? f[0] : q % 10 >= 2 && q % 10 <= 4 && (q < 12 || q > 14) ? f[1] : f[2];
        if (q > 10) add(`${cap(NUM_WORDS[q])} to dziesięć i jeszcze ${NUM_WORDS[q - 10]}.`); else if (q) add(`${cap(NUM_WORDS[q])} ${pf}!`);
      }
      // „Słuchaj i maluj”: polecenia i podpowiedzi
      if (m.id === 'listen') {
        if (lv.tasks) {
          const pic = SCHEMES[lv.scheme].pic, tasks = lv.tasks, per = lv.per || 1, n = (t) => (PART_NAMES[pic] || {})[t.p] || '';
          tasks.forEach((t, j) => {
            if (!n(t)) return; const c = L.colorName(t.c);
            add(t.say || `Pomaluj ${n(t)} ${C_NA[t.c]}.`); add(`Pomaluj ${n(t)} ${C_NA[t.c]}.`); add(`Zrób kolor ${c} i pomaluj ${n(t)}.`); add(`${cap(n(t))} ${C_NA[t.c]}. Weź kolor ${c}.`);
            const u = tasks[j + 1]; if (per === 2 && u && n(u)) add(`Pomaluj ${n(t)} ${C_NA[t.c]}, a ${n(u)} ${C_NA[u.c]}.`);
          });
        }
        (lv.rounds || []).filter((r) => r.cards).forEach((r) => {
          const ws = (id) => WORDS[id][1], num = {}; r.cards.forEach((id) => { num[ws(id)] = (num[ws(id)] || 0) + 1; });
          const odd = lv.odd ? r.cards.find((id) => num[ws(id)] === 1) : null, ts = odd ? [{ s: ws(odd), c: r.c }] : r.t || [{ s: r.s, ref: r.ref, c: r.c }];
          if (odd) add(`Trzy obrazki zaczynają się tak samo, a jeden inaczej. Znajdź ten, który nie pasuje, i pomaluj go ${C_NA[r.c]}.`);
          else if (ts.length === 1) add(`Znajdź obrazki, które zaczynają się tak samo, jak słowo: ${r.ref || ts[0].ref}. Pomaluj je ${C_NA[ts[0].c]}.`);
          else add(`Obrazki, które zaczynają się jak słowo ${ts[0].ref}, pomaluj ${C_NA[ts[0].c]}. A te, które zaczynają się jak słowo ${ts[1].ref}, pomaluj ${C_NA[ts[1].c]}.`);
          ts.forEach((t) => { if (t.ref) add(`Jak ${t.ref}: ${C_NA[t.c]}.`); });
          r.cards.forEach((id) => {
            const w = WORDS[id][0], t = odd ? (id === odd ? ts[0] : null) : ts.find((x) => x.s === ws(id)); add(w); add(`${cap(w)}.`);
            if (!t) add(odd ? `${cap(w)} zaczyna się tak samo jak inne. Szukaj dalej.` : ts.length === 1 ? `${cap(w)} nie zaczyna się tak jak ${ts[0].ref}.` : 'To słowo zaczyna się inaczej.');
            else { add(odd ? `Tak, ${w} nie pasuje! Pomaluj go ${C_NA[t.c]}.` : ts.length === 1 ? `${cap(w)} pasuje! Ale pomaluj ${C_NA[t.c]}.` : `${cap(w)} zaczyna się jak ${t.ref}. Pomaluj ${C_NA[t.c]}.`); add(odd ? `${cap(w)}! Ten nie pasuje. Brawo!` : `${cap(w)}. Tak jest!`); }
          });
        });
        (lv.words || []).forEach((id) => {
          const w = WORDS[id][0], s = WORDS[id][2].split('-'), n = s.length; add(w); s.forEach(add);
          add(`${cap(w)}. Powiedz to słowo i klaśnij przy każdej sylabie. Ile razy ${G('klasnąłeś', 'klasnęłaś')}?`);
          add(`${n === 1 ? 'Jedno klaśnięcie' : cap(NUM_WORDS[n]) + (n < 5 ? ' klaśnięcia' : ' klaśnięć')}!`);
        });
      }
    }
    // mieszanie farb
    const c = (k) => L.colorName(k), mixes = [...new Set([...Object.values(MIX), ...Object.keys(MIX3), ...MIX_BASE])];
    mixes.forEach((k) => {
      add(`Wyszedł kolor ${c(k)}!`); add(`Kolor ${c(k)}.`); add(`Ten słoik czeka na kolor ${c(k)}.`); add(`Nowy kolor: ${c(k)}!`); add(`Wyszedł ${c(k)}.`); add(`To jest ${c(k)}.`);
      add(`Z jakich dwóch farb zrobisz kolor ${c(k)}?`); add(`Tu pasuje kolor ${c(k)}.`); add(`Weź kolor ${c(k)}.`);
      const rc = MIX_BASE.includes(k) ? null : recipe(k); if (rc && rc.every(Boolean)) add(`${cap(c(k))} to ${and(rc.map(c))}.`);
      mixes.forEach((j) => { if (j !== k) add(`Wyszedł ${c(j)}, a potrzebny jest ${c(k)}.`); });
    });
    MIX_BASE.forEach((a) => MIX_BASE.forEach((d) => { if (a === d) return; const m = mixAll([a, d]); if (!m) return; add(`${cap(c(a))} i ${c(d)} to ${c(m)}!`); add(`Zmieszamy kolor ${c(a)} i kolor ${c(d)}.`); }));
    // liczby, trasy, praca w pamięci
    NUM_WORDS.forEach((w) => { if (w) { add(w); add(cap(w) + '.'); } });
    for (let s = 8; s <= 20; s++) add(`Masz ${s} sekund${s % 10 > 1 && s % 10 < 5 && s > 20 ? 'y' : ''}.`);
    for (let k = 2; k <= 12; k++) add(`Teraz kreska numer ${k}.`);
    // pochwały, „Mój świat”, angielski
    Object.values(PRAISE).flat().forEach(add);
    Object.keys(PICTURES).forEach((k) => { const n = PICTURES[k].name; const at = L.world.sayOf(k); if (!n || !at) return; add(n); add(`${n} jest już ${at}!`); });
    ['pojazdy', 'dinozaury'].forEach((w) => { add(`Tu zamieszkają ${w}, które pomalujesz.`); add(`Wszystkie ${w} są pomalowane.`); });
    Object.values(EN_WORDS).forEach((w) => { add(`To znaczy: ${w.pl}.`); if (w.num) add(`Max prosi o ${w.pl}.`); add(`Szukamy: ${w.pl}.`); if (w.col) { add(`Weź kolor ${w.pl}.`); add(`Szukamy: kolor ${w.pl}.`); add(`Szukamy: auto, kolor ${w.pl}.`); add(`Szukamy: ciężarówkę, kolor ${w.pl}.`); } });
    const kindOf = (w) => (w.col ? 'col' : w.num ? 'num' : w.sc ? 'sc' : 'ic'), en = Object.values(EN_WORDS);
    en.forEach((a) => { add(`Tak, to jest ${a.pl}.`); en.forEach((d) => { if (a !== d && kindOf(a) === kindOf(d)) add(`Nie, to jest ${a.pl}, a nie ${d.pl}.`); }); });
    [['ktoś przychodzi', 'hello'], ['ktoś wychodzi', 'bye'], ['dostajesz prezent', 'thanks']].forEach(([when, id]) => add(`Kiedy ${when}, mówimy: ${EN_WORDS[id].pl}.`));
    LEVELS.english.forEach((l) => l.name && add(l.name));
    EN_UNITS.forEach((u) => ((u.rule || {}).parts || []).forEach((x) => { if (typeof x === 'string') add(x); }));
    // polskie tłumaczenia pod drugim stuknięciem ucha
    en.forEach((a) => {
      add(`Gdzie jest: ${a.pl}?`); add(`Max mówi: to jest ${a.pl}. Ma rację?`);
      if (a.num > 1) add(`Daj mi ${a.pl} ${a.num < 5 ? 'auta' : 'aut'}, proszę.`);
      if (a.col) { add(`Pomaluj na kolor: ${a.pl}.`); add(`Znajdź: auto, kolor ${a.pl}.`); add(`Znajdź: ciężarówkę, kolor ${a.pl}.`); }
    });
    // pisanie: imiona innych dzieci i zachęta do ołówka
    ['pierwszą', 'drugą', 'trzecią', 'czwartą', 'piątą', 'szóstą', 'siódmą', 'ósmą', 'dziewiątą', 'dziesiątą', 'jedenastą', 'dwunastą', 'trzynastą', 'czternastą'].forEach((n) => add(`Napisz ${n} literę swojego imienia.`));
    add('To Twoje imię, Leon!'); add('Puchar dla Ciebie!'); add('A teraz: napisz to samo ołówkiem na kartce!');
    // podsumowanie dnia
    for (let n = 0; n <= L.daySay.maxLevels + 1; n++) add(L.daySay.levels(n));
    for (let n = 1; n <= L.daySay.maxStars + 1; n++) add(L.daySay.stars(n));
    L.countPhrases().forEach(add);
    // na zdania, tak samo jak w grze; wyliczanki sylab („ma... ma... mama!”) zostają w całości, żeby zachować rytm
    const all = {};
    const texts = [...out, ...fixed], named = texts.filter((t) => t.includes('Leon')).map(L.recorded.noName); // bez imienia, dla innych dzieci
    if (girl) texts.splice(0, texts.length, ...texts.filter((t) => !t.includes('Leon')));
    texts.push(...named);
    texts.filter((t) => !t.includes('·')).forEach((t) => (t.includes('...') ? [t] : L.recorded.sentences(t)).forEach((x) => {
      const key = L.voiceKey(x); if (/[\p{L}\d]/u.test(key) && !all[key]) all[key] = x;
    }));
    return all;
  }, { fixed: fixedFor(girl), girl });
  await p.close(); return heard;
}

(async () => {
  const b = await chromium.launch(), [boy, girl] = await Promise.all([collect(b, false), collect(b, true)]);
  await b.close();
  const heard = Object.assign({}, girl, boy);
  fs.writeFileSync(OUT, JSON.stringify(heard, null, 1));
  console.log(`${Object.keys(heard).length} zdań, ${Object.keys(heard).join('').length} znaków`);
})();
