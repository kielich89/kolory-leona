# Audyt gry: grudzień 2026

24 grudnia 2026 · Rafał Kieliszewski

> **Status:** wszystkie 26 błędów poprawiono w [PR 14](https://github.com/kielich89/kolory-leona/pull/14) (wersja 25). Z 19 zadań gotowych jest 18, a jedno czeka na Rafała (7). Konsylium było symulowane przez AI (Claude odgrywał osiem ról, w tym sceptyka) i nie zastępuje rozmowy z prawdziwym specjalistą.

Audyt objął wersję 19: 540 poziomów w 10 trybach. Automat przechodził wszystko bez błędu, bo stuka po kolei i czeka. Błędy wyszły dopiero przy zachowaniu dziecka: szybkie stukanie, wychodzenie w trakcie, dłoń oparta o ekran, słabe Wi-Fi.

## Zadania i ich stan

| Nr | Zadanie | Stan |
|---|---|---|
| 1 | Nic się nie zacina i nic nie wyskakuje po wyjściu z poziomu | wersja 25 |
| 2 | Gra zawsze się otwiera, także przy słabym Wi-Fi | wersja 25 |
| 3 | Lektor mówi całe polecenie i we właściwym języku | wersja 25 |
| 4 | Droga wymaga przejechania całej trasy, a dłoń nie blokuje przycisków | wersja 25 |
| 5 | Rysunki nie giną | wersja 25 |
| 6 | Poprawki ekranów, farb i komunikatów | wersja 25 |
| 7 | Dwie próby z Leonem na iPadzie po 15–20 minut, tata patrzy i nie podpowiada | **czeka na Rafała** |
| 8 | Panel rodzica pokazuje, w co Leon gra i gdzie potrzebuje podpowiedzi | wersja 27 |
| 9 | Pomalowany obrazek ożywa na końcu | wersja 27 |
| 10 | „Świat Leona”: garaż i dolina dinozaurów | wersja 29 |
| 11 | Lektor mówi nazwę trybu i poziomu po stuknięciu | wersja 27 |
| 12 | „Graj dalej” prowadzi do następnego nieukończonego poziomu | wersja 27 |
| 13 | Lista poziomów pamięta miejsce, a obrazki dzielą się na kafle z tematami | wersje 25 i 27 |
| 14 | Niedokończona mozaika i malowanie zapisują się same | wersja 27 |
| 15 | Galeria: dokończ rysunek, zapisz do Zdjęć, wydrukuj; nowe farby i pieczątki | wersja 27 |
| 16 | „Teraz sam”: pisanie bez śladu, bez oceniania | wersja 30 |
| 17 | Dodawanie i odejmowanie do 10 | gotowe, wersja 37 ([PR 25](https://github.com/kielich89/kolory-leona/pull/25)), razem z przebudową „Rytmów i liczenia” |
| 18 | Widoczny poziom trudności, propozycja trudniejszego po trzech bezbłędnych | gotowe: poziom trudności na stronie startowej (wersja 35, [PR 23](https://github.com/kielich89/kolory-leona/pull/23)), kropki, propozycja trudniejszego i dopasowanie liczb w „Rytmach i liczeniu” (wersja 37) |
| 19 | Głos taty w zabawach w głoski, nagrywany w panelu rodzica | gotowe, wersja 36 ([PR 26](https://github.com/kielich89/kolory-leona/pull/26)); nagrywa Rafał |

## Znalezione błędy

Wszystkie są poprawione. Testy, które je odtwarzają, są w `tools/test/regresje.js` i `tools/test/offline.js`.

| Nr | Co się działo | Waga |
|---|---|---|
| B1 | Angielski: stuknięcie zaraz po dobrej odpowiedzi zatrzymywało lekcję na stałe | poważny |
| B2 | Ekran wygranej wyskakiwał w menu po wyjściu z poziomu | poważny |
| B3 | „Co nie pasuje?”: czytanie obrazków ucinało polecenie | poważny |
| B4 | Chwilowy błąd serwera zapisywał się w pamięci gry | poważny |
| B5 | Przy słabym Wi-Fi gra czekała na sieć | poważny |
| B6 | Strzałka w „Wolnym malowaniu” kasowała rysunek bez pytania | poważny |
| B7 | Na trasie i przy pisaniu dało się ominąć pętle i kawałki cyfr | poważny |
| B8 | Leon mógł sam wyłączyć lektora w menu | poważny |
| B9 | Dłoń na ekranie blokowała przyciski „wróć” i „Dalej” | poważny |
| B10 | Angielskie nazwy farb pojawiały się w literach, cyfrach i głoskach | średni |
| B11 | Pochwała z poprzedniego poziomu wchodziła po nowym poleceniu | średni |
| B12 | 21 poziomów miało farby prawie nie do odróżnienia | średni |
| B13 | Lista poziomów wracała na początek | średni |
| B14 | Karmienie do 20 blokowało się na czas liczenia na głos | średni |
| B15 | Parking źle mówił, ile aut wyprowadzić | średni |
| B16 | Każda mozaika pokazywała panel „Kawałek 1 z 1” | średni |
| B17 | Na telefonie w pionie panele nachodziły na siebie | średni |
| B18 | Lektor mówił dalej po wyjściu do menu | średni |
| B19 | Instrukcja o rysiku zagłuszała pierwsze polecenie | średni |
| B24 | Leon mógł usunąć obrazek z galerii | średni |
| B20 | Pusta kartka była chwalona i liczona jako ukończony poziom | drobny |
| B21 | „Menu” po wygranej prowadziło do listy poziomów | drobny |
| B22 | Zsunięcie palca z farby i tak ją wybierało | drobny |
| B23 | „Z pamięci”: po schowaniu wzoru głośnik dalej kazał zapamiętywać | drobny |
| B25 | Po zablokowaniu iPada dźwięki mogły zamilknąć | drobny |
| B26 | Dłoń przy malowaniu rysikiem mogła zmienić farbę | drobny |

B9, B25 i B26 trzeba jeszcze potwierdzić na prawdziwym iPadzie.

## Czego nie robić

Konsylium odrzuciło albo wstrzymało te pomysły:

| Pomysł | Dlaczego nie |
|---|---|
| Album z naklejkami za gwiazdki | Zapowiedziana nagroda może osłabić chęć do samego rysowania. Zamiast niego powstał „Świat Leona”, do którego trafia własna praca dziecka |
| Kolejne obrazki, mozaiki i jedenasty tryb | Treści wystarczy na długo; brakowało celu, a nie poziomów |
| Angielski, jednostki 5–13 | Wstrzymane: najpierw wyniki powtórek z jednostek 1–4 |
| Serie dni, codzienne cele, odliczanie, blokowane poziomy | Ponaglają dziecko; Rafał odrzucił je też w angielskim |
| Ocenianie wymowy lub pisma przez grę | Ryzyko fałszywych ocen; to rola taty |
| Przepisywanie kodu na nowo | Obecny jest czytelny i szybki |

## Czego audyt nie sprawdził

- prawdziwego iPada, Safari i Apple Pencil,
- brzmienia polskiego i angielskiego głosu na iPadzie,
- reakcji Leona na grę.

Lista rzeczy do sprawdzenia i zrobienia jest w [TODO](../README.md#todo).
