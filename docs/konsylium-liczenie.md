# Rytmy i liczenie: konsylium i plan przebudowy

24 grudnia 2026 · Rafał Kieliszewski

> **Status:** wdrożone w całości 24 grudnia 2026 (wersja 37). Rafał zdecydował, żeby zbudować wszystkie zabawy od razu, bez czekania na próbę z Leonem: Leon wie już, co to dodawanie i odejmowanie, a wyścig z dinozaurem zakładamy, że go bawi. Reszta dokumentu to plan z tego dnia: „dziś” oznacza wersję 29. Aktualny opis zabaw jest w [README](../README.md#rytmy-i-liczenie-pięć-zabaw), a otwarte zadania w [TODO](../README.md#todo).

> **Różnice względem planu:**
>
> - Dinozaur w wyścigu rusza się sam, zamiast czekać, aż dziecko przesunie oba pionki.
> - Trudność dopasowuje się w ramach poziomu (zakres liczb). Lektor proponuje następny krok po jednym poziomie bez pomyłki, a nie po trzech rundach. Po czterech pomyłkach jest też przycisk „Łatwiejsze”.
> - W Parkingu doszedł krok „Policz do 15”, a w Paradzie po dwa poziomy na niektórych krokach. Razem jest 35 poziomów.
> - Trudne kroki chowają się przy łatwiejszym poziomie ze strony startowej (wersja 35). Kroki powyżej 10 zależą tylko od „Do 20” (wersja 38).
> - „Świat Leona” nazywa się teraz „Mój świat”.

Konsylium wybrało do przebudowy moduł **„Rytmy i liczenie”**. Dziś to krótkie quizy: Leon odpowiada, słyszy pochwałę i ekran znika. Po przebudowie ma to być pięć zabaw, w których samo liczenie porusza auta i dinozaury. Dochodzi dodawanie i odejmowanie do 10, a trudność dopasowuje się do Leona.

Konsylium jest symulowane: Claude odgrywa role na podstawie kodu gry, zrzutów ekranu i badań. Nie zastępuje rozmowy z prawdziwym specjalistą.

## Co jeszcze zostało do zrobienia (stan z dnia planu)

Z 19 zadań z [audytu](audyt-grudzien-2026.md) otwartych jest pięć. Ten plan zamyka zadanie 17 i zaczyna 18.

| Zadanie | Stan | Kto |
| --- | --- | --- |
| 7. Dwie próby z Leonem na iPadzie, po 15–20 minut | czeka | Rafał |
| 16. „Teraz sam”: pisanie bez śladu | w toku, w osobnym wątku | Claude |
| 17. Dodawanie i odejmowanie do 10 | w tym planie, etap 1 | Claude |
| 18. Widoczny poziom trudności | w tym planie dla liczenia, w innych trybach później | Claude |
| 19. Głos taty w głoskach, około 25 słów | czeka | Rafał nagrywa, Claude dodaje nagrywanie |
| Sprzęt: rysik na Samsungu, głos, Apple Pencil, zapis i druk na iPadzie | niesprawdzone | Rafał |
| Angielski, jednostki 5–13 | odłożone do wyników powtórek | – |

## Dlaczego ten moduł

Liczenie ma największą lukę między tym, co obiecuje, a tym, co daje. Nie wchodzi też w drogę pracy nad „Teraz sam”.

| Moduł | Poziomy | Ocena konsylium |
| --- | --- | --- |
| **Rytmy i liczenie** | 19 | **Wybrany.** Brak dodawania, odejmowania i osi liczbowej; nic się nie rusza po dobrej odpowiedzi |
| Cyfry i liczby, Litery i słowa | 65 | Właśnie rozbudowywane o „Teraz sam” |
| Słuchaj i maluj | 38 | Świeżo rozbudowane; najsłabsze miejsce to głos, czyli zadanie 19 |
| Angielski z Maxem | 16 | Najpierw wyniki powtórek |
| Trasa po śladzie | 22 | Dobra zabawa, mniejsza luka |
| Mozaika i trzy tryby malowania | 380 | Treści jest dużo, a obrazki już ożywają i trafiają do Świata Leona |

## Co dziś nie działa w liczeniu

Sprawdzone w kodzie i na uruchomionej grze, wersja 29.

- **Nic się nie dzieje po sukcesie.** Zaparkowane auta nie odjeżdżają, parada nie rusza, a dinozaur nie zjada liści.
- **Zgadywanie się opłaca.** Pytanie „który ma więcej?” ma dwie odpowiedzi. Po pomyłce liczby zostają te same, więc wystarczy stuknąć drugą.
- **Trudność stoi w miejscu.** Liczby są losowe, a kolejne rundy nie zależą od tego, jak Leonowi idzie.
- **Zadania się powtarzają.** 8 z 19 poziomów to ta sama parada z innymi obrazkami.
- **Brakuje kolejnych kroków:** dodawania, odejmowania, dopełniania do 10, osi liczbowej i rozpoznawania małych liczb bez liczenia.
- **Dużo pustego ekranu.** Auta stoją w rogu wielkiego szarego pola, a parking ma za każdym razem inną liczbę miejsc.

## Runda 1: niezależne oceny

Siedmioro z ośmiorga chce przebudowy, a sceptyk najpierw próby z Leonem.

| Specjalista | Najważniejszy zarzut | Czego chce |
| --- | --- | --- |
| Dydaktyk matematyki | Leon liczy po jednym i na tym koniec | Stałe 10 miejsc, żeby było widać „pięć i dwa” oraz „brakuje trzech” |
| Nauczycielka klas 1–3 | Brak dodawania i odejmowania na konkretach | Najpierw historia i auta, a zapis „3 + 2 = 5” dopiero na końcu |
| Psycholog rozwojowy | Stała trudność nudzi albo zniechęca | Ciche dopasowanie, bez ocen i zegara |
| Projektantka gier dla dzieci | Matematyka jest pytaniem, a nie zabawą | Liczba ma coś robić: ruszać auto, otwierać bramę, karmić |
| Neurologopeda | „Więcej” i „mniej” to mało języka | Słowa „przyjechało”, „odjechało”, „zostało”, „brakuje” |
| Projektantka ekranów dla niečytających | Odpowiedź cyfrą wyklucza kogoś, kto jej nie zna | Cyfra zawsze razem z kropkami jak na kostce |
| Tata sześciolatka, gracz | Po dwóch parkingach zna się wszystko | Wyścig z dinozaurem i auta, które Leon sam pomalował |
| Sceptyk, analityk produktu | Nikt nie widział, jak Leon gra w to, co jest | Najpierw próba, potem najwyżej dwie nowe zabawy |

## Runda 2: spór

Do trzech obecnych plansz dochodzą dwie nowe zabawy, a resztę pomysłów odrzucono lub odłożono. Badania popierają kierunek, ale nie obiecują cudów.

| Pomysł | Zarzut | Rozstrzygnięcie |
| --- | --- | --- |
| Wyścig po torze z liczbami | Sceptyk: badania dają mieszane wyniki | Przyjęty. Godzina takiej gry poprawiła u 4–5-latków porównywanie i rozpoznawanie liczb ([Siegler, 2009](https://www.cmu.edu/dietrich/psychology/cs/research-teaching/docs/SieglerBoardGamesCDPerp2009.pdf)). U 208 sześciolatków sześć spotkań pomogło w rozumieniu części i całości, ale wynik ogólny nie różnił się od grupy bez gry ([badanie toru do 20](https://edoc.ku.de/id/eprint/37062/1/Influences%20of%20Training%20Length%20on%20the%20Effectiveness%20of%20a%20Game-Based%20Intervention%20for%20Early%20Mathematical%20Skills.pdf)) |
| Dinozaur może wygrać wyścig | Psycholog: porażka może zaboleć | Przyjęty łagodnie: Leon rusza oba pionki, gwiazdki są za dojazd, a na mecie cieszą się oboje |
| Błysk: ile aut było w garażu? | Psycholog: presja czasu | Przyjęty bez zegara. Zaglądać można bez ograniczeń |
| Działania na czas i seria bez błędu | Wszyscy przeciw | Odrzucone |
| Sklep i pieniądze | Dydaktyk: za wcześnie, najpierw dziesiątka | Odłożone |
| „Zgadnij regułę” w sortowaniu | Sceptyk: szósta zabawa to za dużo | Odłożone. Obecne sortowanie zostaje jako krok w Parkingu |
| Zadanie dla taty: Leon układa, tata liczy | Sceptyk: wymaga taty obok | Etap 3, jako dodatek |
| Dodatkowe punkty i naklejki | Projektantka gier: nagrodą ma być ruch | Odrzucone. W badaniu 16 dzieci w wieku 7–11 lat wybierało wersję z matematyką wplecioną w grę około 7 razy dłużej ([Habgood i Ainsworth](https://nottingham-repository.worktribe.com/output/23577510/motivating-children-to-learn-effectively-exploring-the-value-of-intrinsic-integration-in-educational-games)) |

## Runda 3: wspólny projekt

Trzy obecne plansze zmieniają się w pięć zabaw, każda z sześcioma krokami trudności. Leon może wybrać każdy krok od razu.

| Zabawa | Co robi Leon | Od najłatwiejszego do najtrudniejszego | Co się rusza |
| --- | --- | --- | --- |
| **Parking dziesięć** (przebudowa) | Wpuszcza i wypuszcza auta | policz do 5 → do 10 → sortuj → przyjechały → odjechały → ile brakuje do 10 | Brama się otwiera, auta wyjeżdżają w trasę |
| **Wyścig do mety** (nowe) | Kręci kołem i jedzie pole po polu, lektor liczy dalej: „cztery, pięć” | tor do 5 → do 10 → koło do 3 → ile do mety → do 15 → do 20 | Jego auto ściga się z dinozaurem |
| **Co w garażu?** (nowe) | Brama otwiera się na chwilę; Leon mówi, ile było aut | 1–3 → układ kostki → do 6 → pięć i jeszcze → do 10 → dwa garaże razem | Auta wyjeżdżają i można je przeliczyć |
| **Parada** (przebudowa) | Dokańcza, naprawia i układa własny rytm | AB → AAB i ABB → ABC → kto stoi źle? → brakuje w środku → własna parada | Cała parada przejeżdża z muzyką w swoim rytmie |
| **Karmienie** (przebudowa) | Porównuje i dzieli jedzenie | więcej → mniej → tyle samo → o ile więcej → podziel po równo → do 20 | Zwierzaki zjadają, co dostały |

### Zasady wspólne dla wszystkich pięciu

1. **Najpierw rzeczy, potem cyfry.** Auta się ruszają, lektor opowiada, a zapis „3 + 2 = 5” pojawia się dopiero po dobrej odpowiedzi. Materiał IBE o nowej podstawie przedszkolnej mówi podobnie: dziecko dodaje i odejmuje, „pomagając sobie liczeniem na palcach lub na innych zbiorach zastępczych” ([IBE](https://www.ibe.edu.pl/images/Zmiany_w_szkolach/OdPodstaw/OdPodstaw%20-%20wychowanie_przedszkolne.pdf)).
2. **Trudność idzie za Leonem.** Po trzech rundach bez pomyłki gra proponuje następny krok. Po dwóch pomyłkach z rzędu kolejna runda jest po cichu łatwiejsza.
3. **Błąd coś pokazuje.** Auta ustawiają się i liczą razem z lektorem. Potem przychodzi nowe zadanie z innymi liczbami, więc stukanie na zmianę nic nie daje.
4. **Własne auta Leona.** Pojazdy pomalowane w innych trybach, te ze Świata Leona, jeżdżą też tutaj.
5. **Krótko.** Jedna zabawa to 3–5 rund. Gwiazdki działają jak dotąd: dwie za ukończenie, trzecia jako premia.
6. **Widać trudność.** Krok to od jednej do sześciu kropek na kaflu, bez czytania.
7. **Liczby powyżej 10** nadal włącza tylko rodzic.

## Kolejność prac

Trzy etapy, każdy jako osobna zmiana do zatwierdzenia. Trzeci rusza dopiero po próbie z Leonem.

| Etap | Co powstaje | Warunek startu |
| --- | --- | --- |
| 1 | Parking dziesięć z dodawaniem i odejmowaniem, ożywione zakończenia we wszystkich trzech planszach, koniec premii za zgadywanie | Twoja zgoda |
| 2 | Wyścig do mety, Co w garażu?, dopasowanie trudności i kropki na kaflach | Etap 1 opublikowany |
| 3 | Własna parada, „o ile więcej”, dzielenie po równo, zadanie dla taty | Próba z Leonem |

**Zdanie odrębne sceptyka:** próba powinna być już po etapie 1. Reszta zgodziła się, że warto ją wtedy zrobić, ale etap 2 nie musi na nią czekać.

### Po czym poznamy, że się udało

- Leon sam wraca do liczenia podczas drugiej próby.
- W wyścigu liczy dalej od pola, na którym stoi, zamiast od jedynki.
- Mówi „pięć” na układ z kostki bez dotykania aut.
- Automat, który stuka losowo, rzadko dostaje trzecią gwiazdkę.

### Dla programisty

- Kod liczenia przechodzi z `js/tryby-nowe.js` do nowego `js/liczenie.js`, żeby nie zderzyć się z pracą nad „Teraz sam”.
- Identyfikator trybu `count` i identyfikatory poziomów zostają, więc zdobyte gwiazdki nie przepadną.
- Nowy plik trafia do `FILES` w `sw.js`, a `VERSION` rośnie przy każdym etapie.
- Testy: wszystkie kroki na siedmiu rozmiarach ekranu, szybkie stukanie, wyjście w trakcie, losowe odpowiedzi.

## Czego nie wiemy

- Do ilu Leon liczy pewnie i czy już dodaje na palcach. Od tego zależy krok startowy.
- Czy wyścig z dinozaurem go bawi, czy złości.
