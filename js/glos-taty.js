/* „Głos taty”: głoski i pochwały nagrane przez rodzica w panelu rodzica.
   Syntezator zna tylko nazwy liter („em”), a w szkole uczy się głosek („mmm”). Nagrania zostają na tym urządzeniu
   (IndexedDB „leon-tata”), gra nigdzie ich nie wysyła. Gdy nagrania nie ma, gra działa jak bez niego.
   Gra odtwarza je przez speakSeq([{ dad: id }, 'tekst lektora']) w app.js. */
(() => {
  'use strict';
  const L = window.Leon, { el, sfx, IC } = L, DAD = L.dad;
  const RATE = 32000; // próbek na sekundę: „s” i „ś” brzmią wyraźnie, a wszystkie nagrania mają około 3 MB
  const kid = () => (typeof KID !== 'undefined' ? KID.name : 'Leon');

  /* [głoska, co powiedzieć, przykład]; bez drugiego pola = krótka głoska, której nie da się przeciągnąć */
  const SOUNDS = [['a', 'aaa', 'auto'], ['e', 'eee', 'ekran'], ['i', 'iii', 'igła'], ['o', 'ooo', 'oko'], ['u', 'uuu', 'ufo'], ['y', 'yyy', 'dym'], ['ą', 'ą', 'wąż'], ['ę', 'ę', 'gęś'],
    ['m', 'mmm', 'motyl'], ['n', 'nnn', 'nos'], ['ń', 'ńńń', 'koń'], ['l', 'lll', 'lody'], ['ł', 'łłł', 'łyżwa'], ['r', 'rrr', 'rakieta'], ['j', 'jjj', 'jabłko'],
    ['s', 'sss', 'słoń'], ['z', 'zzz', 'zamek'], ['ś', 'śśś', 'ślimak'], ['ź', 'źźź', 'źrebak'], ['ż', 'żżż', 'żaba'], ['f', 'fff', 'foka'], ['w', 'www', 'wiewiórka'], ['h', 'hhh', 'helikopter'],
    ['p', '', 'piesek'], ['b', '', 'babeczka'], ['t', '', 'traktor'], ['d', '', 'dom'], ['k', '', 'kotek'], ['g', '', 'gruszka'], ['c', '', 'cytryna'], ['ć', '', 'ćma']];
  const PRAISES = () => [['p-1', `Brawo, ${kid()}!`], ['p-2', `${kid()}, jestem z ciebie dumny!`], ['p-3', `Super, ${kid()}! Dokładna robota!`], ['p-4', `${kid()}, widzę, że się starasz!`], ['p-5', `Tak trzymaj, ${kid()}!`]];
  const prompts = () => SOUNDS.map(([s, long, word]) => ({ id: 'g-' + s, say: long || s, text: s, word, max: 3000,
    tip: long.length > 1 ? 'Przeciągnij przez około sekundę.' : long ? 'Powiedz tak, jak słychać w tym słowie.' : `Powiedz krótko samo „${s}”, bez „y” na końcu.` }))
    .concat(PRAISES().map(([id, t]) => ({ id, say: t, text: t, max: 6000, tip: 'Powiedz tak, jak mówisz na co dzień.' })));

  /* ---------- pamięć nagrań ---------- */
  const clips = new Map(); // id → { id, text, pcm: ArrayBuffer (Int16) }
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('leon-tata', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('nagrania', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = (mode, fn) => db().then((d) => new Promise((res, rej) => {
    const t = d.transaction('nagrania', mode), req = fn(t.objectStore('nagrania'));
    t.oncomplete = () => res(req && req.result); t.onerror = t.onabort = () => rej(t.error);
  }));
  const keep = (list) => run('readwrite', (s) => { list.forEach((c) => s.put(c)); }).then(() => list.forEach((c) => clips.set(c.id, c)));
  DAD.ready = run('readonly', (s) => s.getAll()).then((a) => (a || []).forEach((c) => { if (!clips.has(c.id)) clips.set(c.id, c); })).catch(() => {});
  // Pochwała ma w sobie imię, więc po zmianie imienia stare nagranie się nie odzywa.
  const got = (p) => { const c = clips.get(p.id); return !!c && c.text === p.text; };

  /* ---------- odtwarzanie ---------- */
  let src = null, turn = 0;
  const stop = () => { if (src) { src.onended = null; try { src.stop(); } catch (e) { /* już ucichło */ } src = null; } };
  function playPcm(pcm, end) {
    stop();
    const ctx = L.audio(), a = new Int16Array(pcm), b = ctx.createBuffer(1, a.length, RATE), d = b.getChannelData(0);
    for (let i = 0; i < a.length; i++) d[i] = a[i] / 32768;
    src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination);
    src.onended = () => { src = null; if (end) end(); }; src.start();
  }
  Object.assign(DAD, {
    /* głoska: 'm', 'ó' = 'u'; oddaje id nagrania albo '' */
    sound: (s) => { const id = 'g-' + (s === 'ó' ? 'u' : s); return L.settings.dad && clips.has(id) ? id : ''; },
    /* co trzecia wygrana, zaczynając od pierwszej: { id, text } albo null */
    praise: () => { const a = L.settings.dad ? prompts().filter((p) => p.id[0] === 'p' && got(p)) : []; return a.length && turn++ % 3 === 0 ? a[Math.floor(turn / 3) % a.length] : null; },
    ms: (id) => (clips.has(id) ? clips.get(id).pcm.byteLength / 2 / RATE * 1000 : 0),
    play: (id, end) => playPcm(clips.get(id).pcm, end), stop,
    clear: () => run('readwrite', (s) => s.clear()).then(() => clips.clear())
  });

  /* ---------- nagrywanie ---------- */
  const mic = (() => {
    let stream = null, session = '';
    return {
      open: async () => {
        if (stream && stream.getTracks().every((t) => t.readyState === 'live')) return stream;
        // Safari: przy samym odtwarzaniu („playback”) mikrofon nie działa
        if (navigator.audioSession && !session) { session = navigator.audioSession.type; navigator.audioSession.type = 'play-and-record'; }
        // bez „ulepszania” rozmowy: tłumienie szumu wycina „s”, „sz” i „f”
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        return stream;
      },
      close: () => {
        if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null;
        if (session) { try { navigator.audioSession.type = session; } catch (e) { /* nic */ } session = ''; }
      }
    };
  })();
  /* Ucina ciszę z przodu i z tyłu i wyrównuje głośność. Oddaje Int16 albo null, gdy nic nie słychać. */
  function tidy(d) {
    const W = RATE / 100, n = Math.floor(d.length / W), rms = [];
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * W; j < (i + 1) * W; j++) s += d[j] * d[j]; rms.push(Math.sqrt(s / W)); }
    if (!n) return null;
    const sorted = rms.slice().sort((a, b) => a - b), top = sorted[n - 1], floor = sorted[Math.floor(n * 0.1)];
    if (top < 0.006) return null;
    const thr = Math.max(0.003, top * 0.06, Math.min(floor * 3, top * 0.3)), loud = (i) => rms[i] > thr;
    let a = 0, z = n - 1; while (a < z && !loud(a)) a++; while (z > a && !loud(z)) z--;
    a = Math.max(0, a - 5) * W; z = Math.min(n, z + 13) * W;
    let peak = 0, sum = 0, cnt = 0;
    for (let i = a; i < z; i++) peak = Math.max(peak, Math.abs(d[i]));
    for (let i = a / W; i < z / W; i++) if (loud(i)) { sum += rms[i] * rms[i]; cnt++; }
    const gain = Math.min(0.95 / peak, 0.16 / Math.sqrt(sum / Math.max(1, cnt)), 30), out = new Int16Array(z - a), F = RATE * 0.008;
    for (let i = 0; i < out.length; i++) out[i] = Math.round(d[a + i] * gain * Math.min(1, i / F, (out.length - 1 - i) / F) * 32767);
    return out;
  }
  async function toPcm(blob, cut) {
    const ab = await blob.arrayBuffer(), off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, RATE);
    const b = await new Promise((res, rej) => { const p = off.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
    const d = b.getChannelData(0); return tidy(d.subarray(0, Math.max(0, d.length - Math.round(cut * RATE)))); // cut: stuknięcie w „Stop”
  }
  const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const micProblem = (e) => (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')
    ? 'Gra nie ma zgody na mikrofon. Na iPadzie: Ustawienia → Aplikacje → Safari → Mikrofon → Pytaj albo Pozwalaj. W Chrome: ustawienia strony → Mikrofon. Potem otwórz grę jeszcze raz.'
    : e && e.name === 'NotFoundError' ? 'To urządzenie nie ma mikrofonu.' : 'Nie udało się włączyć mikrofonu. Zamknij inne aplikacje, które go używają, i spróbuj jeszcze raz.');

  /* Okno nagrywania: jedno polecenie naraz. onClose odświeża panel. */
  function recorder(at, onClose) {
    const list = prompts(); let i = at, rec = null, take = null, timer = null, closed = false, busy = false, warned = false;
    const o = el(`<div class="overlay dad-rec"><div class="win"><div class="dad-top"><span class="dad-no"></span><button class="pill-btn dad-close">Zamknij</button></div>
      <div class="dad-say"></div><div class="dad-word"></div><div class="dad-tip"></div>
      <button class="dad-mic"><i></i><span></span></button><div class="dad-msg" role="status"></div>
      <div class="win-btns"><button class="dad-prev">Poprzednie</button><button class="dad-play">Posłuchaj</button><button class="dad-ok"></button></div></div></div>`);
    const q = (s) => o.querySelector(s), msg = (t) => { q('.dad-msg').textContent = t; };
    const draw = () => {
      const p = list[i], has = got(p), on = !!rec;
      q('.dad-no').textContent = p.word ? `Głoska ${i + 1} z ${SOUNDS.length}` : `Pochwała ${i + 1 - SOUNDS.length} z ${list.length - SOUNDS.length}`;
      q('.dad-say').textContent = p.word ? p.say : `„${p.say}”`; q('.dad-say').classList.toggle('long', !p.word);
      q('.dad-word').textContent = p.word ? `jak w słowie „${p.word}”` : ''; q('.dad-tip').textContent = p.tip;
      q('.dad-mic').classList.toggle('on', on); q('.dad-mic span').textContent = on ? 'Stop' : take || has ? 'Nagraj jeszcze raz' : 'Nagraj'; q('.dad-mic').disabled = busy;
      q('.dad-prev').disabled = on || busy || i === 0; q('.dad-play').disabled = on || busy || !(take || has);
      q('.dad-ok').disabled = on || busy; q('.dad-ok').textContent = take ? (i + 1 < list.length ? 'Zapisz i dalej' : 'Zapisz i zakończ') : i + 1 < list.length ? (has ? 'Dalej' : 'Pomiń') : 'Zakończ';
      q('.dad-ok').classList.toggle('primary', !!take);
    };
    const go = (n) => { stop(); take = null; msg(''); if (n >= list.length) { close(); return; } i = n; msg(got(list[i]) ? 'To już jest nagrane.' : ''); draw(); };
    const halt = () => { clearTimeout(timer); if (rec && rec.state !== 'inactive') rec.stop(); };
    async function start() {
      stop(); take = null; warned = false; busy = true; msg('Włączam mikrofon…'); draw();
      let r; const chunks = [];
      try {
        const s = await mic.open(); if (closed) { mic.close(); return; }
        r = new MediaRecorder(s, { audioBitsPerSecond: 128000 });
        await new Promise((ok) => setTimeout(ok, 250)); if (closed) return; // stuknięcie w przycisk nie trafia do nagrania
        r.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        r.onstart = () => { if (closed) return; busy = false; msg('Mów teraz…'); draw(); };
        r.onstop = async () => {
          const early = r.byTap; rec = null; if (closed) return; busy = true; msg('Chwilka…'); draw();
          let pcm = null, bad = false; try { pcm = await toPcm(new Blob(chunks, { type: r.mimeType }), early ? 0.1 : 0); } catch (e) { bad = true; }
          if (closed) return; busy = false; take = pcm;
          msg(bad ? 'Nagranie się nie udało. Spróbuj jeszcze raz.' : pcm ? 'Posłuchaj. Jeśli jest dobrze, zapisz.' : 'Nic nie słychać. Powiedz głośniej albo bliżej urządzenia.'); draw();
          if (pcm) playPcm(pcm.buffer);
        };
        rec = r; r.start(); timer = setTimeout(halt, list[i].max);
      } catch (e) { rec = null; busy = false; mic.close(); if (!closed) { msg(micProblem(e)); draw(); } }
    }
    const hide = () => { if (document.hidden) { halt(); mic.close(); } };
    function close(leaving) {
      if (closed) return; closed = true; halt(); stop(); mic.close(); document.removeEventListener('visibilitychange', hide); o.remove(); if (leaving !== true) onClose();
    }
    document.addEventListener('visibilitychange', hide); L.onLeave(() => close(true));
    q('.dad-mic').onclick = () => { if (rec) { rec.byTap = true; halt(); } else start(); };
    q('.dad-play').onclick = () => playPcm(take ? take.buffer : clips.get(list[i].id).pcm);
    q('.dad-prev').onclick = () => go(i - 1);
    q('.dad-close').onclick = () => { if (!take || warned) { close(); return; } warned = true; msg('To nagranie nie jest zapisane. Zapisz je albo stuknij „Zamknij” jeszcze raz.'); };
    q('.dad-ok').onclick = () => {
      if (!take) { go(i + 1); return; }
      busy = true; draw(); const p = list[i];
      keep([{ id: p.id, text: p.text, pcm: take.buffer }]).then(() => { busy = false; if (!closed) { sfx.ok(); go(i + 1); } })
        .catch(() => { busy = false; if (!closed) { msg('Nie udało się zapisać. Sprawdź, czy na urządzeniu jest wolne miejsce.'); draw(); } });
    };
    draw(); if (got(list[i])) msg('To już jest nagrane.');
    document.body.append(o);
  }

  /* ---------- plik: przeniesienie na inne urządzenie ---------- */
  const b64 = (ab) => { const a = new Uint8Array(ab); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); };
  const unb64 = (t) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  function saveFile() {
    const data = JSON.stringify({ gra: 'kolory-leona', rodzaj: 'glos-taty', rate: RATE, nagrania: [...clips.values()].map((c) => ({ id: c.id, text: c.text, pcm: b64(c.pcm) })) });
    const file = new File([data], 'glos-taty.txt', { type: 'text/plain' }); // .txt: Android nie udostępnia plików .json
    let share = false; try { share = !!(navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [file] })); } catch (e) { /* zapis */ }
    if (share) { navigator.share({ files: [file] }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function readFile(file) {
    if (file.size > 40e6) throw new Error('za duży');
    const d = JSON.parse(await file.text()); if (d.rodzaj !== 'glos-taty' || d.rate !== RATE || !Array.isArray(d.nagrania)) throw new Error('inny plik');
    const ids = new Set(prompts().map((p) => p.id));
    const list = d.nagrania.filter((c) => c && ids.has(c.id) && typeof c.text === 'string' && typeof c.pcm === 'string').map((c) => ({ id: c.id, text: c.text, pcm: unb64(c.pcm) })).filter((c) => c.pcm.byteLength > 1 && c.pcm.byteLength % 2 === 0 && c.pcm.byteLength < RATE * 2 * 10);
    if (!list.length) throw new Error('pusty'); await keep(list); return list.length;
  }

  /* ---------- panel rodzica ---------- */
  L.panel((sec, choice) => {
    const s = sec('Głos taty');
    s.append(el('<div class="prow"><div class="pnote">Lektor umie powiedzieć tylko nazwę litery („em”), a w szkole uczy się głosek („mmm”). Nagraj głoski swoim głosem, a gra powie je w „Literach i słowach” oraz w zabawach z głoskami w „Słuchaj i maluj”. Nagrane pochwały odzywają się co jakiś czas po ukończeniu poziomu. Najlepiej nagrywać w cichym pokoju, na urządzeniu, na którym gra dziecko. Nagrania zostają na tym urządzeniu.</div></div>'));
    const box = el('<div></div>'); s.append(box);
    const say = (t, btns) => L.notice(t, btns);
    const draw = () => {
      box.innerHTML = ''; const list = prompts(), n = list.filter(got).length, first = list.findIndex((p) => !got(p));
      const btn = (host, t, fn, on) => { const b = el('<button class="pill-btn"></button>'); b.textContent = t; b.classList.toggle('on', !!on); b.onclick = () => { sfx.pick(); fn(); }; host.append(b); return b; };
      const open = (i) => { if (canRecord()) recorder(i, draw); else say('Ta przeglądarka nie umie nagrywać dźwięku. Nagraj głos na innym urządzeniu i wczytaj plik.'); };
      const top = el('<div class="prow"><div class="plabel"></div><div class="pbtns wrap"></div></div>'); box.append(top);
      top.querySelector('.plabel').textContent = `Nagrane: ${n} z ${list.length}`;
      if (first >= 0) btn(top.lastChild, n ? 'Nagrywaj dalej' : 'Zacznij nagrywać', () => open(first), true);
      if (n) choice(box, 'Używaj nagrań w grze', [[true, 'Tak'], [false, 'Nie']], () => L.settings.dad, (v) => { L.settings.dad = v; });
      [['Głoski (stuknij, żeby posłuchać albo nagrać jeszcze raz)', (p) => p.word], ['Pochwały', (p) => !p.word]].forEach(([t, f]) => {
        const r = el('<div class="dad-list"><div class="plabel"></div><div class="pbtns wrap"></div></div>'); r.firstChild.textContent = t; box.append(r);
        list.forEach((p, i) => { if (!f(p)) return; const b = btn(r.lastChild, p.text, () => open(i), got(p)); b.classList.add('dad-chip'); b.setAttribute('aria-label', `${p.text}: ${got(p) ? 'nagrane' : 'jeszcze nie nagrane'}`); if (got(p)) b.insertAdjacentHTML('afterbegin', IC.speaker); });
      });
      const files = el('<div class="prow"><div class="plabel">Drugi tablet albo telefon</div><div class="pbtns wrap"></div></div>'); box.append(files);
      const pickFile = el('<input type="file" accept=".txt,text/plain" hidden>'); files.append(pickFile);
      pickFile.onchange = () => { const f = pickFile.files[0]; if (!f) return; readFile(f).then((k) => { draw(); say(`Wczytane nagrania: ${k}.`); }).catch(() => say('Tego pliku nie da się wczytać. Wybierz plik „glos-taty.txt” zapisany w tej grze.')); };
      if (clips.size) btn(files.children[1], 'Zapisz do pliku', saveFile);
      btn(files.children[1], 'Wczytaj z pliku', () => { if (clips.size) say('Nagrania z pliku zastąpią te same nagrania na tym urządzeniu.', [{ label: 'Anuluj' }, { label: 'Wybierz plik', primary: true, action: () => pickFile.click() }]); else pickFile.click(); });
      if (clips.size) btn(files.children[1], 'Usuń nagrania', () => say('Usunąć wszystkie nagrania głosu? Tego nie da się cofnąć.', [{ label: 'Nie', primary: true }, { label: 'Tak, usuń', action: () => DAD.clear().then(draw).catch(() => say('Nie udało się usunąć nagrań.')) }]));
    };
    draw(); DAD.ready.then(draw);
  });
})();
