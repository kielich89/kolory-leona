// Gra otwiera się zawsze z pamięci urządzenia: od razu, bez internetu i przy słabym Wi-Fi.
// Zmień numer wersji po każdej aktualizacji plików gry: przeglądarka pobierze wtedy cały nowy komplet w tle
// i podmieni go dopiero, gdy wszystkie pliki przyjdą poprawnie.
// Nagrany lektor (glos/) ma osobną pamięć „leon-glos”, którą prowadzi js/app.js: jest duży i zmienia się rzadko.
const VERSION = 'leon-v37';
const FILES = ['./', 'index.html', 'css/style.css', 'js/pismo.js', 'js/imiona.js', 'js/data.js', 'js/pictures-twemoji.js', 'js/app.js', 'js/tryby-nowe.js', 'js/liczenie.js', 'js/angielski-dane.js', 'js/angielski.js', 'js/swiat.js', 'js/glos-taty.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'fonts/lexend-latin.woff2', 'fonts/lexend-latin-ext.woff2', 'fonts/comfortaa-latin.woff2', 'fonts/comfortaa-latin-ext.woff2', 'fonts/baloo2-latin.woff2', 'fonts/baloo2-latin-ext.woff2'];
self.addEventListener('install', (e) => {
  // cache: 'reload' = prosto z serwera, nie ze starej kopii przeglądarki; addAll odrzuca odpowiedzi z błędem
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== 'leon-glos').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
