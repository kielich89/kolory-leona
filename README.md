# Kolory Leona

Gra w kolorowanie i dopasowywanie kolorów na iPada, zrobiona dla Leona (6 lat). Działa w przeglądarce, offline, bez App Store i bez opłat.

*Stworzone z miłości do Synka przez Rafał Kieliszewski i AI.*

## Tryby gry

| Tryb | Na czym polega | Warianty |
|---|---|---|
| **Mozaika** | Kafelki maluje się tak, jak na małym wzorze obok. | stukanie w kafelki, przeciąganie palcem, po numerach |
| **Stuknij i pomaluj** | Jedno stuknięcie maluje całą część obrazka. | według wzoru, z pamięci (wzór znika, 2 podglądy) |
| **Maluj palcem** | Zamalowujesz część palcem lub rysikiem, farba nie wyjdzie za linię. Część dokańcza się sama dopiero po zamalowaniu 90%. | magiczna krawędź, precyzja (liczy wyjechania za linię) |
| **Wolne malowanie** | Malujesz, jak chcesz. | 3 pędzle, gumka, cofnij, wyczyść, pieczątki, pusta kartka |

Za każdy poziom (oprócz wolnego malowania) są 1–3 gwiazdki, zależnie od liczby pomyłek. Gwiazdki zapisują się na urządzeniu. Polski lektor czyta polecenia i chwali Leona po imieniu; można go wyłączyć w menu.

## Obrazki i tematy

- Własne rysunki: auto, wyścigówka, ciężarówka, stegozaur, diplodok (w kilku zestawach kolorów).
- 19 mozaik, od najprostszych do największych: buźka, serce, słońce, grzybek, rybka, biedronka, domek, auto, ciężarówka, dinozaur, choinka, robot, lody, UFO, motyl, pociąg, statek, rakieta, T-Rex.
- 55 obrazków z Twemoji w 11 tematach popularnych wśród dzieci: pojazdy, dinozaury, maszyny i pociągi, kosmos i roboty, zwierzęta, ocean, bajki, piraci i statki, owady i przyroda, smakołyki, sport.

Razem: 19 poziomów mozaiki, 65 poziomów "stuknij i pomaluj", 51 poziomów malowania palcem i 61 obrazków do wolnego malowania.

## Jak zainstalować na iPadzie

1. Otwórz w **Safari** adres gry na GitHub Pages.
2. Stuknij **Udostępnij** (kwadrat ze strzałką), potem **Do ekranu początkowego**.
3. Na ekranie iPada pojawi się ikona **Kolory Leona**. Gra otwiera się na pełnym ekranie i działa bez internetu.

Wskazówka: w Ustawieniach iPada, w **Dostępność → Dostęp nadzorowany**, możesz zablokować iPada w samej grze.

## Uruchomienie na Macu

W Terminalu, w folderze gry:

    python3 -m http.server 8000

i otwórz w przeglądarce http://localhost:8000. Można też po prostu otworzyć `index.html` dwuklikiem.

## Pliki

- `index.html`, `css/style.css`: wygląd (4 motywy: warsztat, dżungla, czysty, tor wyścigowy).
- `js/data.js`: kolory, własne obrazki, mozaiki i lista poziomów. Tu najłatwiej dodać nowe poziomy.
- `js/pictures-twemoji.js`: obrazki z Twemoji, wygenerowane automatycznie (nie edytować ręcznie).
- `js/app.js`: logika gry.
- `sw.js`, `manifest.webmanifest`, `icons/`: działanie offline i ikona na ekranie iPada.
- `CLAUDE.md`: instrukcje dla AI pracującej nad grą.

**Ważne:** po każdej zmianie plików zwiększ numer `VERSION` w `sw.js`, żeby iPad pobrał nową wersję.

## Źródła grafik

- **Twemoji** © Twitter, Inc. i współtwórcy, licencja [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), źródło: https://github.com/twitter/twemoji. Obrazki zostały przetworzone: podzielone na części do kolorowania, przeskalowane i obrysowane. Informacja o autorach jest też w stopce gry.
- Pozostałe obrazki, mozaiki i ikona aplikacji: narysowane na potrzeby tej gry.

## Pomysły na później

- Album z naklejkami za ukończone poziomy.
- Poziom "mistrz": lektor opisuje obrazek słowami i mieszanie farb (żółty + niebieski = zielony).
- Więcej mozaik i większe siatki.
