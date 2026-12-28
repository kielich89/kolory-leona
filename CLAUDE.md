# CLAUDE.md

Instructions for Claude (and other AI assistants) working on this repository.

## What this is

**Kolory Leona** is a game for iPad (colouring, writing, listening, counting, English), made by a dad (Rafał) for his son **Leon, 6 years old**. Leon loves cars and dinosaurs. Since version 35 it is for any child (see Child and difficulty); where this file says "Leon", read "the child". Everything shown to the player is in **Polish**; talk to Rafał in Polish as well.

The game is a plain web app (PWA) that is added to the iPad home screen from Safari ("Udostępnij → Do ekranu początkowego"). Rafał deliberately chose this over a native Xcode app: he does not want to pay for an Apple developer account and does not accept the 7-day expiry of free provisioning. Do not suggest moving to Xcode/App Store unless he asks.

## Documentation (keep it current, part of every change)

- `README.md` (Polish): for Rafał and other parents, plus the section **TODO**, the one list of open work. Remove an item when it is done, add what was left out. Do not write a version number or date there: they go stale (`docs/historia.md` has them).
- `docs/historia.md`: one row per version. `docs/audyt-grudzien-2026.md`: audit, task status, **rejected ideas (check before proposing features)**. `docs/konsylium-*.md`: why the modes work the way they do; add a dated note when a decision changes.
- `tools/test/README.md` (tests), `tools/glos/README.md` (recording the narrator), `tools/twemoji/README.md`, and the docstring of `tools/pismo/pismo.py`: how to use the tools.
- This file: rules, decisions and the code map. No links to private claude.ai pages in the repository. The repository is public: no private details about the family in any file.
- Level counts in `README.md` ("Razem … poziomów") come from `LEVELS`; recount after adding content.

## Hard rules

- **No build step, no frameworks, no npm dependencies at runtime.** Vanilla HTML, CSS and JavaScript only, so the folder can be opened or hosted as is.
- **Works offline.** Every file the game needs must be listed in `sw.js` (`FILES`), and **`VERSION` in `sw.js` must be bumped on every change**, otherwise the iPad keeps the old cached version. Set the same number in `GAME_VERSION` and the date in `GAME_DATE` (`js/app.js`): the menu footer shows them. `sw.js` is cache-first: the game always opens from the device, a new version is downloaded whole in the background and replaces the old one only if every file arrived without an error (`tools/test/offline.js`).
- **Child-friendly UX:** touch targets at least 44 px (prefer 60+), no reading required to play (the Polish voice says the instructions), no punishment for mistakes (a gentle shake and a hint), praise uses the child's name ("Brawo, Leon!", see Child and difficulty). No ads, links out, purchases or data collection.
- **iPad first, landscape, but every touch device works.** Test at 1180×820 (iPad Air) and 1024×768; also 1280×800 (Android 16:10), 1024×600 (7" tablet) and 800×1280 portrait. Phones (915×412, 412×915) must stay usable. Android, Windows and Chromebook install the PWA from Chrome/Edge (`beforeinstallprompt`, button in the parent panel only).
- **Any pointer:** finger, stylus or mouse, through Pointer Events only. Use `inputOk(e)` on every drawing/tapping surface (mouse = left button only; touch is ignored for 1.5 s after a pen event = palm rejection) and let a pen take over a touch stroke. The pen's eraser end erases in free painting. A pen also fires touch events (Chrome on Android does not mark them as a stylus): `penTouch()` tells them from a palm, so buttons work with a pen.
- **Graphics licences:** only use images that are CC0, public domain or CC BY. Every external source must be credited in `README.md` (section "Źródła grafik") and, for CC BY, in the in-game footer.
- Keep the footer text exactly: **"Stworzone z miłości do Synka przez Rafał Kieliszewski"**.

## Game modes (decided with Rafał)

1. **Mozaika** (`mosaic`): paint a tile grid to match a small pattern. Variants: tap single tiles, drag a finger over many tiles, "po numerach" (each tile shows the paint number, the voice reads it on tap) and "lustro" (`mirror: true`, the left half is given, Leon paints the mirrored right half). Mosaics with 14+ columns are listed under "Duże mozaiki" (`bigMosaic()` in `data.js`, up to 16 × 12). When tiles would be smaller than ~44 px, `layout()` in `playMosaic` splits the grid into pieces ("kawałki", rows and columns; mirror levels split rows only), frames the current piece on the pattern and moves to the next piece by itself. A tapped tile blinks on the pattern (in mirror levels the mirrored tile). Keep content varied (animals, food, space, nature, buildings), not only cars and dinosaurs.
2. **Stuknij i pomaluj** (`tap`): one tap fills a whole part of the picture with the selected colour. Jungle look, a "zostało" counter. Add-on "z pamięci": the pattern hides after `settings.memSec` seconds (starts at 20, 15 or 12 by difficulty, `MEM_SEC`; −2 after a level without peeking, +2 after peeking, range 8–20) or on "Zapamiętałem!". Peeking is unlimited and free; the bonus star is for no peeking.
3. **Maluj palcem** (`paint`): fill each part with a finger or stylus; paint never leaves the part ("magiczna krawędź"). "Precyzja" levels count a slip each time the finger leaves the part but do not stop the stroke; after 3 slips in a row the game suggests the thick brush. A part completes itself only after real pixel coverage of **90 %** (60 % for small parts). Rafał said the earlier auto-complete was too fast, so do not lower these thresholds without asking. A grip picture is shown on first use; a direction hint (left to right, top to bottom) is drawn over the largest part.
4. **Wolne malowanie** (`free`): free painting with 3 brush sizes, eraser, undo, clear and stamps (star, dino paw, heart, car, dinosaur). Includes a blank sheet. "Gotowe! Zapisz" stores the picture in the on-device gallery "Moje obrazki" (IndexedDB `leon-galeria`); leaving with the back arrow stores it too, an empty sheet is never stored or praised. Pictures are deleted only from the parent panel.
5. **Trasa po śladzie** (`trace`, `js/tryby-nowe.js`): drag a car (or dino paw) along a road from the green dot to the finish. Off-road only pauses the car; lifting the finger mid-stroke costs the bonus star. Paths are in a 1000 × 600 box. Only lines, arcs and patterns (szlaczki); digits and letters moved to modes 6 and 7.
6. **Cyfry i liczby** (`digits`) and 7. **Litery i słowa** (`letters`): same trace engine (`playTrace(lv, idx, modeId)`), plus a demo dot that writes the glyph first (`demo`, touch stops it) and a meaning step after writing: `qty` shows that many cars counted aloud (above 10: a row of ten, then ones), `sound` lists words from `WORDS` with the same first sound, `syl` reads the word by syllables, `after` says a fact (units). Digits use school stroke order (`GLYPHS` in `data.js`, absolute M/L/Q/C only, 300 × 400 box), laid out by `writePaths(str)` (also "5 zł"). **Letters are Polish school handwriting** (asked for by Rafał 24 Dec 2026): capital and lowercase, words joined, in the generated `js/pismo.js` (`PISMO`: string → strokes, y = 0 is the writing line, −500 lowercase height, −986 capital height), laid out by `writeSchool(str)`. Topics: Moje imię (built from the child's name), Małe litery (24), Wielkie litery (23), Słowa (lowercase, joined; dots, crossbars and diacritics last), Polskie znaki (ą ę ó ś ż ń ć ź and 6 words). Lowercase ł is an l with a slightly wavy horizontal stroke lying **on its top and touching it** (Rafał, 24 Dec 2026; the font puts a slash through the stem, the script replaces it). A new letter or word must be added to `tools/pismo/pismo.py` first. The synthesizer never says a bare letter (it says letter names, not sounds); only dad's recordings say the sounds (see Głos taty). Levels with `big: true` (numbers above 10) need the parent setting "do 20". Decisions: `docs/konsylium-cyfry-litery.md`.
8. **Słuchaj i maluj** (`listen`): no pattern, the voice says what to paint. Kinds: `say` (one or `per: 2` instructions, optional custom `say` text for position words), `sound` (cards with pictures; one reference word, two at once with `t: [{s, ref, c}, ...]` where each card gets its sound's colour, or `odd: true` = 4 cards, paint the one that starts differently; the names are read with each card pulsing), `syll` (hear a word, pick how many claps 1–4, the syllables then light up; `WORDS[id][2]` holds the syllables, empty for words with unclear splits), `mix` (mix paints in a cup, `MIX` table; `three: true` = cup for three drops, brown = red + yellow + blue via `MIX3`), `guess` (rounds `{a, b}` = pick what comes out, `{r}` = pick the two paints that make it) and `lab` (free mixing, fill a jar for every colour in `targets`; tapping a jar twice gives the recipe). `mixAll()` and `recipe()` in `data.js` are the single source for mixing. `WORDS` in `data.js`: picture id → [word, first sound, syllables]; `Ws('słoń, sowa')` turns words into picture ids.
9. **Rytmy i liczenie** (`count`, `js/liczenie.js`, rebuilt 24 Dec 2026, plan in `docs/konsylium-liczenie.md`): five games as topic tiles, levels have `step` 1–6 (dots on the tile). Rafał said Leon already knows adding and subtracting; the game supports that. Every level has a `diff` from its `step`.
   - **Parking** (`park`, `plus`, `minus`, `lack`): places in rows of five, so ten is always 2 × 5. Count and sort, "przyjechały", "odjechały", "ile brakuje do dziesięciu". Cars are the ones the child painted (`L.world.mine()`).
   - **Wyścig z dinozaurem** (`race`): number track, spin the wheel, tap the next fields; modes: ride, `ask: 'land'` (predict the field), `ask: 'left'` (how many to the end). The dinosaur moves by itself and may win; Leon always finishes.
   - **Co w garażu?** (`peek`): the door opens briefly, how many cars were there? Peeking again is free.
   - **Parada** (`parade`): continue the pattern, find the mistake, fill a hole, own parade. **Karmienie** (`feed`): more / less, how many more, share equally.
   - Rules: numbers are answered on tiles with digit and dots (`.num-tile`, right answers carry `data-good`); after a mistake the game counts aloud and then gives **new numbers**, so guessing never pays; the number range adapts within a level (`G.t`; inside `playCount` the local object `G` hides the global `G()` for word endings, so put gendered texts in `S`). A flawless level invites to the next step (`invite`), 4 mistakes offer "Łatwiejsze". Levels with `big: true` (above 10) need the parent setting "do 20". Old level ids are kept (stars). New sentences go into `S`/`FS`, so that `L.countPhrases()` lists them for the recordings.
10. **Angielski z Maxem** (`english`, `js/angielski.js` + `js/angielski-dane.js`): Duolingo-like lesson path (only the path: no streak, hearts or daily goal). Max (green dino, red cap) is the only English voice (en-US, `L.utter(text, rate, true)`, `speakSeq` with `{en}` parts); the Polish narrator explains but never says English words. No microphone. A horizontal road (`L.screen('english', showRoad)`) with units 1–4 in v1 (Hello!, Colors, Numbers, Cars; `EN_UNITS`, `EN_WORDS`), 4 lessons each (`en-<unit>-<n>`): meet up to 4 new words → listen and pick → use (situation, paint, count, find "the red car") → rule at lesson 3 (red car, plural -s) → review at lesson 4. Leitner boxes 0–4, reviews after 1/3/7/14 days, stored in `leon-angielski`. 3rd star = no Polish hint needed. Parent panel section (`L.panel`): narrator in other modes "Polski" / "Słowa z kursu" (default: only met colour names and numbers in English, via `Leon.EN` hooks; never in letters, digits, phonics), lessons in order / all open, Max's voice, word list, "Zróbcie razem" cards. Full plan (13 units, adventures): `docs/konsylium-angielski.md`. Not built yet: units 5–13, adventures, an all-English narrator option, a vertical road for portrait.

### Natural-feel mechanics (Dec 2026, keep these)

- Mosaic drag checks the points between pointer events, so a fast swipe never skips tiles.
- Tap mode: paint spreads from the tapped spot (`pour()`); a wrong tap wobbles only that part (`nudge()`).
- Paint mode: one stroke can continue into another unfinished part of the same colour, and keeps painting after a part completes (in "precyzja" only once the current part is done). Paint still never crosses a line.
- Paint mode speed: an Apple Pencil sends up to 240 points a second. Pointer events only collect points (`addSeg()`), the canvas changes once per frame and only where paint was added (`flush()`, `draw()`), and coverage is counted in memory (`mark()`). Never call `getImageData` during a stroke: it stalls the iPad.
- Paints that are no longer needed anywhere fade (`pal.used()`), but stay tappable.
- Free painting: smoothed strokes; Apple Pencil pressure changes the width.
- Trace: the car catches up with a fast finger that is still on the road, but only along the road (`track()` checks consecutive points, so loops cannot be skipped); lifting the finger just before the finish counts as finished.
- Parade: a wrong pick replays only the last two repeats, and tapping again interrupts the replay.
- Parking: cars can be dragged into and out of the lot, as well as tapped.

### Rules agreed after the development consilium (Dec 2026)

- **Stars:** finishing a level always gives 2 stars; the 3rd is a mode bonus (`BONUS` in `data.js`). Mistakes never take stars away.
- **Scaffolding:** the 2nd mistake on the same spot makes the right paint pulse, the 3rd makes the voice say the colour (`scaffold()` in `app.js`). This is the only spoken hint in normal tap levels.
- **One voice at a time:** `speak`, `speakSeq` and `speakList` share one queue; a new utterance ends the previous one (its `done` still runs), leaving a screen silences everything. In mode code use `L.after()` instead of `setTimeout` and `L.finishSoon()` for a delayed win, so nothing fires after the child has left the level.
- **Praise** describes effort or strategy and always uses the child's name (`PRAISE` in `data.js`).
- **Voice:** every game screen has the yellow ear button that repeats the instruction (`f.instruct()` sets it). Picking a paint says its colour name (`colorName()` also names `#hex` colours).
- **Colour symbols:** optional patterns on paints (parent panel) so the game works with weaker colour vision. Patterns are per palette index (`SYM` in `app.js`).
- **Recorded Polish narrator** (`glos/`, `recorded` in `app.js`): iPad and iPhone browsers give web pages only the basic system voice (downloaded better voices are hidden), so there the game plays recorded sentences; Android and others keep the system voice, which Rafał likes. Two voices picked by Rafał: **Ola** (main) and **Tomek** (`glos/ola/`, `glos/tomek/`). Setting `plVoice`: `auto` (Ola on iPad and iPhone, the system voice elsewhere) / `ola` / `tomek` / `system` (parent panel). Text is cut into sentences (`recorded.sentences`), looked up in `spis.json`; if any sentence is missing, the whole utterance uses the device voice. **After adding or changing spoken text:** follow `tools/glos/README.md` (collect, record only the new sentences in both voices, bump `GLOS_VERSION`; every device then downloads about 25 MB again), then run `tools/test/glos.js`, which plays like an iPad and lists every sentence without a recording. The day summary is recorded too: `daySay` in `app.js` builds its sentences with `numPhrase()` (numbers in words) up to 40 levels and 120 stars, then says "bardzo dużo". The pack has its own cache `leon-glos` (not in `FILES`; `sw.js` must keep it). `zbierz.js` collects the texts twice (boy and girl form). Only the name Leon is recorded: for other names the name is left out ("Brawo, Zosia!" plays "Brawo!"), so a name must stand after a comma. Texts in `G()` must be `'…'` pairs. The narrator speaks of itself in no gender. Max's English always uses the device voice.
- **Parent panel:** hold "Cześć, Leon!" in the menu for 3 s. Name and difficulty, look, Polish voice, Głos taty, English, session length (default 20 min, then the sleepy dino suggests a break and a day summary), symbols, number range, visible modes, narrator on/off (only here; the menu shows "Włącz lektora" just while it is off), grip picture, parent gallery, resets.

### Added after the audit (Dec 2026)

- **Topic tiles:** `count` and modes with more than 60 visible levels (`byTopic`) open on big topic tiles; `showLevels(mode, topic)` shows one topic and the back arrow goes level → topic → tiles → menu.
- **"Graj dalej"** skips to the next unfinished level of the mode. The voice says the mode, topic and level name (`SAY_NAME` in `app.js`: never in digits, letters, listen, count or English).
- **Drafts** (`draft`, `leon-wtoku`): unfinished mosaics, tap pictures (not memory) and finger painting (whole finished parts) come back; 12 newest are kept.
- **Living picture:** `livePicture()` on the win screen of `tap` and `paint`; the motion comes from `MOTION` in `data.js` by topic, with exceptions per picture. Vehicles must drive the way they face. New Twemoji pictures: check that the topic's motion fits.
- **Free painting:** gallery records keep `level` and `layer` (paint without lines), so "Dokończ" updates the same picture. Saving to Photos and printing are in the parent gallery only.
- **Parent statistics** (`leon-statystyki`): time, finished and interrupted levels for 7 days, levels that needed hints. On the device only.

### „Teraz sam” (`playSolo` in `tryby-nowe.js`, asked for by Rafał 24 Dec 2026)

- In `digits` and `letters`, order: trace → "Teraz sam" (the same sign on an empty sheet with writing lines, pattern beside it) → meaning (`outro`) → win. Stars depend only on the trace. **The game never judges the free writing**; the voice asks Leon to compare it with the pattern himself. An empty sheet can be skipped ("Dalej").
- The sheet is saved to the gallery (`solo: true`, section "Moje pisanie"), also when Leon leaves with the back arrow. The first time a level is finished, the win screen suggests writing the same with a pencil on paper.

### Głos taty (`js/glos-taty.js`, asked for by Rafał 24 Dec 2026)

- The parent records 31 speech sounds and 5 praises in the parent panel. Stored on the device only (IndexedDB `leon-tata`, Int16 mono 32 kHz), moved with a file. **Never commit recordings: the repo is public.**
- Play a recording only through `speakSeq([{ dad: id }, 'text'])`, with `id = L.dad.sound('m')` (`''` when there is no recording or the parent switched it off). Without recordings every mode must behave as before. Put the sound **before** an existing narrator sentence instead of writing a new sentence, so nothing extra has to be recorded for the narrator.
- `f.instruct(text, parts)` also takes an array of `speakSeq` parts. A praise is used at every third win; it holds the child's name, so it counts only while its text matches the current name.
- `resetAll()` also deletes the recordings (`DAD.clear()`). In "Co nie pasuje?" (`odd`) the sound is never played, because it would give the answer away.
- Microphone: no noise suppression (it removes "s" and "f"); on Safari `navigator.audioSession.type` must be `play-and-record` while recording and is restored afterwards.

### Mój świat (called "Świat Leona" until version 35; `js/swiat.js`, approved by Rafał 24 Dec 2026)

- Two scenes, **Garaż** (14 vehicles) and **Dolina** (6 dinosaurs), opened from the picture card in the menu (`.menu-top`, beside "Graj dalej") and from the door on the win screen (`winDoor`). No points, shop or penalties; nothing ever disappears.
- A picture counts as painted when any `tap` or `paint` level of it has stars, so older progress counts too. `leon-swiat` only remembers the scheme painted last (its colours). White pictures open painting (`play(mode, idx, { world })`, the back arrow returns to the world); painted ones move and the voice says the name. The mode is the last used of `tap` and `paint` (`leon-malowanie`, `L.lastPaint()`, asked for by Rafał 28 Dec 2026); before any painting the world asks "W jaki sposób chcesz malować?" (`askWay`). Every resident needs a `tap` and a `paint` level (checked in `regresje.js`; bus, tractor and locomotive got finger levels for this despite 13–18 parts). When the parent has hidden one of the two modes, the other opens without asking and does not change the remembered one (`only`). After a win the picture drives or walks in (`drive`).
- Three layouts in `garage()` / `valley()`: `wide` (tablet landscape, the approved mockup), `tall` (phone and tablet portrait: tower with 3 bays per floor) and `low` (phone landscape: two long floors). Rafał rejected phone views that cut pictures off: **every picture must be whole, at least 60 px to touch and visible without scrolling** (checked in `regresje.js`, "świat").
- New resident: add it to `PLACES` with `box` (real bounds inside the picture) and `at` (wide layout), then check all layouts.

### Child and difficulty (start page, asked for by Rafał 24 Dec 2026)

- The game is for any child now. `showSetup()` in `app.js` opens on the first run and after "Wyczyść wszystko i zacznij od nowa" (`resetAll()`), and from the parent panel (`showSetup(true)`). It asks for the name, the grammatical form ("zrobiłeś" / "zrobiłaś", always chosen, never guessed from the name) and the difficulty. One child per device, no profiles (Rafał's choice). A game with saved data but no name is Leon's: it skips the page and keeps every level.
- **Never write "Leon" or a masculine form in a text for the player.** Use `KID.name` and `G(masculine, feminine)` from `data.js`: `` `Napisał${G('eś', 'aś')} to, ${KID.name}!` ``. Put the name after a comma, in the nominative. The voice always speaks about dad ("Opowiesz tacie", Rafał, 24 Dec 2026). Texts are built once at load, so a change of name reloads the page.
- **Difficulty** 1–3 (`settings.diff`), separately for `paint`, `write` and `think` (`AREA`). `levelDiff(mode, lv)` in `data.js` says how hard a level is; an explicit `diff` on a level wins (except `big`); `levelOn()` hides harder ones. Give new levels a `diff` when the rule does not fit. `big` levels depend only on "do 20", at every difficulty (Rafał, 25 Dec 2026); `levelDiff()` checks `big` before `diff`. Easy also hints after the first mistake and gives more time in "z pamięci".
- "Moje imię" in `letters` is built from the name. About 330 joined names are in the generated `js/imiona.js` (list: `tools/pismo/imiona.txt`); any other name gets its letters side by side. Look at every newly generated name.

### Topics to visualise (decided with Rafał, Dec 2026)

Every mode draws its pictures, mosaics and puzzles from these topics: **samochody, dinozaury, zwierzęta, kosmos, jedzenie, przyroda, sport** (cars, dinosaurs, animals, space, food, nature, sport). New content should fit one of them. In the code the Twemoji topics are named `Pojazdy`, `Dinozaury`, `Zwierzęta`, `Ocean`, `Kosmos`, `Przyroda`, `Jedzenie`, `Sport` (plus `Maszyny i pociągi`, `Bajki`, `Piraci i statki`). Themed content outside the paint modes: trace `ride` adventures (`TRACES`, a picture `mover` goes to a `goal`), digits `qtyPic`/`qtyForms` (count pictures instead of cars), count `pics` (picture parades) and `feed` (who eats what, with Polish case forms).

### Looks (skins, Dec 2026, approved by Rafał)

- Three looks, chosen with the round buttons at the bottom of the menu (and "Wygląd gry" in the parent panel): **Zeszyt w kratkę** (default; Lexend, navy ink, paints are pencils), **Kosmos** (Comfortaa, indigo sky with stars, paints are ringed planets) and **Plastelina** (Baloo 2, yellow, plum outlines, paints are clay balls). `settings.look`; `klasyczny` keeps the old per-level themes (warsztat, dżungla, czysty, wyścig) and is offered only in the parent panel.
- A look sets `body.skin.skin-<look>`; all of its styling is CSS variables at the end of `css/style.css`. `LOOKS` in `app.js` holds the menu icon colours, the picture outline ink (`getInk`) and the `theme-color`.
- Shared look rules: "Graj dalej" hero in the menu (last level in `leon-ostatni`), stars as star + number, progress as dots (up to 12) or a bar instead of "5 / 9" and "45%", speaker icon on repeat buttons, white sheet behind the stage, visible keyboard focus. Text contrast ≥ 4.5:1.
- Fonts live in `fonts/` (SIL OFL, credited in README). Fredoka was rejected because it has no Polish letters.

Difficulty idea agreed earlier (for adding levels): easy ≈ 5 parts / 4 colours, medium 6–8 parts / 6 colours, hard 8–10 parts incl. small ones and similar shades, then "z pamięci", then "mistrz" (spoken description + colour mixing; built as mode 8, `listen`).

## Code map

- `index.html`: shell, PWA meta tags, loads the scripts in order: `pismo.js`, `imiona.js`, `data.js`, `pictures-twemoji.js`, `angielski-dane.js`, `app.js`, `tryby-nowe.js`, `liczenie.js`, `angielski.js`, `swiat.js`, `glos-taty.js`. The menu starts on `DOMContentLoaded`, after all scripts.
- `css/style.css`: all styles. Three looks at the end (see Looks). The classic look has four visual themes via CSS variables: `theme-warsztat` (workshop, beige), `theme-dzungla` (jungle, green), `theme-czysty` (clean, light), `theme-wyscig` (race track, dark).
- `js/pismo.js`: **generated by `tools/pismo/pismo.py`, do not edit by hand.** Centre lines of the Playwrite PL font (OFL) with school stroke order (`ROUTES`).
- `js/imiona.js`: **generated the same way** (`pismo.py font.ttf imiona.txt`): children's names and rare capitals added to `PISMO`.
- `js/data.js`: the child (`KID`, `G`), `levelDiff`, colours `C`, hand-drawn `PICTURES` (car, race car, truck, stegosaurus, diplodocus), colour `SCHEMES`, `MOSAICS`, `LEVELS` per mode, `MODES`, `FREE_COLORS`, and the data for the newer modes: `PRAISE`, `BONUS`, `C_NA`, `C_AUTA`, `NUM_WORDS`, `MIX`, `PART_NAMES`, `GLYPHS`/`TRACES`, `WORDS`/`LISTEN`, count levels.
- `js/pictures-twemoji.js`: **generated, do not edit by hand.** Nearly identical paints (ΔE < 10) are merged into one at start (`SAME_PAINT` in `app.js`). 108 Twemoji pictures in 11 topics converted to colourable parts, plus the code that appends them to `LEVELS` with a `topic`.
- `js/app.js`: screens (menu, level list, game, gallery, parent panel, day summary), the first four modes, sound (Web Audio), Polish voice (`speechSynthesis`, `pl-PL`), stars and settings in `localStorage` (all keys: table "Gdzie są zapisane dane" in `README.md`), confetti. It exposes `window.Leon` (helpers + `register(modeId, fn)`, `play`, `showMenu`) for other mode files and for tests.
- `js/tryby-nowe.js`: the modes `trace`, `digits`, `letters`, `listen`, registered through `Leon.register`.
- `js/liczenie.js`: the mode `count` (five games).
- `glos/ola/`, `glos/tomek/`: recorded narrator, `lektor.bin` (mp3s one after another) and `spis.json` (sentence → [start, length]). **Generated by `tools/glos/`.**
- `js/angielski-dane.js`, `js/angielski.js`: the English mode (data, then engine), registered through `Leon.register`, `Leon.screen` (own level screen), `Leon.thumb` and `Leon.panel` (parent panel section).
- `js/swiat.js`: "Mój świat"; plugs into `app.js` through `Leon.world` (`menuCard`, `winDoor`, `painted`, `show`).
- `js/glos-taty.js`: "Głos taty" (recorder, storage, playback); fills in `Leon.dad`.
- `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/`: offline cache, home-screen icon, fonts of the looks.
- `tools/test/`: Playwright tests. `tools/pismo/`: script that generates `js/pismo.js`. `tools/twemoji/`: converter that produced `pictures-twemoji.js`. `tools/glos/`: collects the narrator's sentences and records them.

### Picture format

A picture is `{ name, vb: [w, h], decor: [[cx, cy, r]], parts: [{ k, d, rule?, fixed? }] }`. Parts are drawn in order; later parts lie on top. `fixed: true` parts are pre-coloured and not interactive. A scheme maps each part key to a colour (a key of `C` or a `#hex`) and lists the palette colours.

`analyze()` in `app.js` rasterises the picture at 160 px wide to find each part's **visible** area (minus parts above it). Parts that are tiny or thin are marked `auto` and painted automatically, so Leon never has to hunt for a 3-pixel detail. Hit-testing in paint mode uses these masks, not the raw paths.

### Adding content

- **New mosaic:** add to `MOSAICS` in `data.js` (`rows` are strings of palette indexes). It appears in the mosaic level list automatically.
- **New hand-drawn picture:** add to `PICTURES`, add one or more `SCHEMES`, then add level entries to `LEVELS.tap` / `LEVELS.paint` / `LEVELS.free`.
- **New Twemoji pictures:** regenerate `pictures-twemoji.js` with the converter rather than editing it.

## Testing

Run a local server in this folder (`python3 -m http.server 8000`) and open `http://localhost:8000`. Opening `index.html` directly from disk also works, but the service worker only registers over HTTPS.

Before shipping, check every mode at iPad size: win screen appears in each mode, no console errors, and in paint mode each part can actually be completed. `tools/test/playthrough.js` does this with Playwright (`--all` for every level, see `tools/test/README.md`). It taps in order and waits, so also run `tools/test/regresje.js` (fast taps, leaving mid-round, two touches, voice timing) and `tools/test/offline.js`. The whole `count` mode takes a few minutes: split it with `--ids` and run the parts side by side.

## Hosting

The game is published on **GitHub Pages**. The site is built from `main`, so merging a pull request publishes it: merge only when Rafał asks. Changes only in docs or `tools/` need no new `VERSION`. After merging, wait about a minute, then on the iPad reload the page in Safari (or reopen the home-screen app twice) to pick up the new `VERSION`.
