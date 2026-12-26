# Testy Playwright

Testy są tylko do rozwoju, gra ich nie ładuje.

## Przygotowanie

1. W katalogu gry: `python3 -m http.server 8000`
2. `npm install playwright` poza katalogiem gry (albo globalny Playwright z Chromium; wtedy `export NODE_PATH=$(npm root -g)`)

Inny adres gry podaje się w zmiennej `LEON_URL`.

## Co jest w środku

| Test | Co sprawdza |
|---|---|
| `playthrough.js` | przechodzi poziomy do ekranu wygranej, bez błędów w konsoli; także szybkie przeciąganie w mozaice i przeciąganie auta na parking |
| `regresje.js` | błędy z [audytu](../../docs/audyt-grudzien-2026.md) i nowsze funkcje: szybkie stuknięcia, wyjście w trakcie, dwa palce naraz, ucięty głos, świat, „Teraz sam”, strona startowa, głos taty, nagrany lektor, liczenie |
| `glos.js` | udaje iPada, stuka losowo po poziomach i ekranach i wypisuje polskie zdania, których nie ma w nagraniach lektora (`--name=Zosia --girl` sprawdza inne imię) |
| `offline.js` | otwieranie gry przy błędzie serwera, wiszącym Wi-Fi i bez internetu oraz aktualizacja (ma własny serwer, port 8123) |
| `pointers.js` | rysik (dłoń ignorowana, gumka na końcu rysika), myszka (tylko lewy przycisk), przycisk „wstecz” i Esc; na końcu lista `errors` ma być pusta |

## Przykłady

- `node tools/test/playthrough.js` — po kilka poziomów z każdego trybu
- `node tools/test/playthrough.js paint --all` — wszystkie poziomy jednego trybu
- `node tools/test/playthrough.js paint --ids=p-tw-1f40a,p-tw-1f43b` — tylko wybrane poziomy
- `node tools/test/playthrough.js --size=1024x768` — inny rozmiar ekranu
- `node tools/test/regresje.js "trasa"` — testy, których nazwa zaczyna się od „trasa”

## Warto wiedzieć

- W `regresje.js` lektor jest udawany, ale mówi tak długo jak prawdziwy. „Głos taty” używa udawanego mikrofonu Chromium, który pika co sekundę.
- Wszystkie poziomy naraz trwają ponad pół godziny, a samo liczenie kilka minut. Szybciej jest podzielić je przez `--ids` i uruchomić obok siebie.
- Testy nie zastąpią prawdziwego iPada: nie sprawdzają brzmienia głosów, Apple Pencil, mikrofonu ani zapisu do Zdjęć. Ta lista jest w [TODO](../../README.md#todo).
