# Nagrywanie lektora

Na iPadzie i iPhonie gra odtwarza nagrane zdania (`glos/ola/`, `glos/tomek/`), bo Safari daje stronom tylko prosty głos. Po dodaniu albo zmianie tekstów lektora trzeba dograć nowe zdania. Czego nie ma w nagraniach, przeczyta głos urządzenia.

## Co jest potrzebne

- Node z Playwright i Chromium (jak w [testach](../test/README.md)),
- Python 3 z `pip install sherpa-onnx numpy` i program `ffmpeg`,
- model Supertonic 3: paczka `sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2` ze strony [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models). Rozpakuj ją poza katalogiem gry.

## Krok po kroku

1. Uruchom serwer w katalogu gry: `python3 -m http.server 8000`
2. Zbierz zdania (około minuty): `node tools/glos/zbierz.js zdania.json`
3. Nagraj oba głosy. Skrypt nagrywa tylko nowe zdania i usuwa te, których już nie ma na liście:
   - `python3 tools/glos/nagraj.py zdania.json katalog-modelu/ glos/ola 1`
   - `python3 tools/glos/nagraj.py zdania.json katalog-modelu/ glos/tomek 8`
4. Zwiększ `GLOS_VERSION` oraz `GAME_VERSION` w `js/app.js` i `VERSION` w `sw.js`. Urządzenia pobiorą wtedy cały głos od nowa (około 25 MB).
5. Sprawdź: `node tools/test/regresje.js "głos"` oraz `node tools/test/glos.js` (gra jak na iPadzie i wypisuje zdania bez nagrania)

Pliku `zdania.json` nie dodawaj do repozytorium. Nagranie jednego głosu od zera (około 2800 zdań) trwa około 25 minut na 4 rdzeniach. Żeby nagrać wszystko od nowa, usuń najpierw katalog głosu.

## Skąd biorą się zdania

`zbierz.js` otwiera każdy poziom i podsłuchuje lektora, składa zdania z danych gry (szablony w skrypcie) i czyta stałe teksty z plików `js/`. Robi to dwa razy: dla chłopca i dla dziewczynki.

- Teksty liczenia wpisuj do `S` i `FS` w `js/liczenie.js`: stamtąd trafiają na listę same.
- Końcówki zapisuj jako `G('eś', 'aś')`, a imię po przecinku. Nagrane jest tylko „Leon”; przy innym imieniu gra pomija imię razem z przecinkiem.
- Podsumowanie dnia składa `daySay` w `js/app.js`: do 40 poziomów i 120 gwiazdek liczby są słowami, wyżej lektor mówi „bardzo dużo”.
- Zdanie z dowolną liczbą albo wyrazem w środku wymaga własnego szablonu w `zbierz.js`.

## Poprawianie wymowy

Gdy jakieś słowo brzmi źle, najłatwiej zmienić tekst w grze na inny i dograć go. Ten sam tekst nagra się ponownie dopiero po usunięciu jego wpisu ze `spis.json`.

## Głosy

Ola to głos nr 1 (tempo 0,88), Tomek to głos nr 8 (tempo 0,95). Tempo jest w `TEMPO` w `nagraj.py`. Rafał odrzucił głosy Piper, bo źle wymawiały niektóre sylaby. Licencja modelu jest opisana w [README gry](../../README.md#głos-lektora).
