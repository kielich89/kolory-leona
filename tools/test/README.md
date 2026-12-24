# Testy Playwright

Automatyczne przejście poziomów (tylko do rozwoju, gra tego nie ładuje).

1. W katalogu gry: `python3 -m http.server 8000`
2. `npm install playwright` (lub globalny Playwright z Chromium)
3. `node tools/test/playthrough.js` — po kilka poziomów z każdego trybu
   - `node tools/test/playthrough.js paint --all` — wszystkie poziomy jednego trybu
   - `--size=1024x768` — inny rozmiar ekranu
   - `node tools/test/playthrough.js paint --ids=p-tw-1f40a,p-tw-1f43b` — tylko wybrane poziomy

Każdy poziom ma się skończyć ekranem wygranej, bez błędów w konsoli. Test sprawdza też
szybkie przeciąganie w mozaice i przeciąganie auta na parking.
- `node tools/test/pointers.js` — rysik (dłoń ignorowana, gumka na końcu rysika), myszka (tylko lewy przycisk), przycisk „wstecz” i Esc.
- `node tools/test/offline.js` — otwieranie gry przy błędzie serwera, wiszącym Wi-Fi i bez internetu oraz aktualizacja (ma własny serwer, port 8123).
- `node tools/test/regresje.js` — błędy z audytu z grudnia 2026: szybkie stuknięcia, wyjście w trakcie, dwa palce naraz, ucięty głos, skróty na trasie. Lektor jest udawany, ale mówi tak długo jak prawdziwy. Jeden test: `node tools/test/regresje.js "trasa"`. Są tu też testy nowszych funkcji (świat, „Teraz sam”, strona startowa); „głos taty” używa udawanego mikrofonu Chromium, który pika co sekundę.
