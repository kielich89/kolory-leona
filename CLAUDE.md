# CLAUDE.md

Instructions for Claude (and other AI assistants) working on this repository.

## What this is

**Kolory Leona** is a colouring and colour-matching game for iPad, made by a dad (Rafał) for his son **Leon, 6 years old**. Leon loves cars and dinosaurs. Everything shown to the player is in **Polish**; talk to Rafał in Polish as well.

The game is a plain web app (PWA) that is added to the iPad home screen from Safari ("Udostępnij → Do ekranu początkowego"). Rafał deliberately chose this over a native Xcode app: he does not want to pay for an Apple developer account and does not accept the 7-day expiry of free provisioning. Do not suggest moving to Xcode/App Store unless he asks.

## Hard rules

- **No build step, no frameworks, no npm dependencies at runtime.** Vanilla HTML, CSS and JavaScript only, so the folder can be opened or hosted as is.
- **Works offline.** Every file the game needs must be listed in `sw.js` (`FILES`), and **`VERSION` in `sw.js` must be bumped on every change**, otherwise the iPad keeps the old cached version.
- **Child-friendly UX:** touch targets at least 44 px (prefer 60+), no reading required to play (the Polish voice says the instructions), no punishment for mistakes (a gentle shake and a hint), praise uses Leon's name ("Brawo, Leon!"). No ads, links out, purchases or data collection.
- **iPad first, landscape.** Test at 1180×820 (iPad Air) and 1024×768; the layout must also not break in portrait.
- **Graphics licences:** only use images that are CC0, public domain or CC BY. Every external source must be credited in `README.md` (section "Źródła grafik") and, for CC BY, in the in-game footer.
- Keep the footer text exactly: **"Stworzone z miłości do Synka przez Rafał Kieliszewski i AI"**.

## Game modes (decided with Rafał)

1. **Mozaika** (`mosaic`): paint a tile grid to match a small pattern. Variants: tap single tiles, drag a finger over many tiles, and "po numerach" (each tile shows the paint number).
2. **Stuknij i pomaluj** (`tap`): one tap fills a whole part of the picture with the selected colour. Jungle look, no spoken hints in normal levels, a "zostało" counter. Add-on "z pamięci": the pattern hides after 12 s (or on "Zapamiętałem!"), 2 peeks allowed and each costs a star.
3. **Maluj palcem** (`paint`): fill each part with a finger or stylus; paint never leaves the part ("magiczna krawędź"). "Precyzja" levels stop the stroke and count a slip when the finger leaves the part. A part completes itself only after real pixel coverage of **90 %** (60 % for small parts). Rafał said the earlier auto-complete was too fast, so do not lower these thresholds without asking.
4. **Wolne malowanie** (`free`): free painting with 3 brush sizes, eraser, undo, clear and stamps (star, dino paw, heart). Includes a blank sheet.

Difficulty idea agreed earlier (for adding levels): easy ≈ 5 parts / 4 colours, medium 6–8 parts / 6 colours, hard 8–10 parts incl. small ones and similar shades, then "z pamięci", then "mistrz" (spoken description + colour mixing, not built yet).

## Code map

- `index.html`: shell, PWA meta tags, loads the scripts in order: `data.js`, `pictures-twemoji.js`, `app.js`.
- `css/style.css`: all styles. Four visual themes via CSS variables: `theme-warsztat` (workshop, beige), `theme-dzungla` (jungle, green), `theme-czysty` (clean, light), `theme-wyscig` (race track, dark).
- `js/data.js`: colours `C`, hand-drawn `PICTURES` (car, race car, truck, stegosaurus, diplodocus), colour `SCHEMES`, `MOSAICS`, `LEVELS` per mode, `MODES`, `FREE_COLORS`.
- `js/pictures-twemoji.js`: **generated, do not edit by hand.** 55 Twemoji pictures in 11 topics converted to colourable parts, plus the code that appends them to `LEVELS` with a `topic`.
- `js/app.js`: everything else: screens (menu, level list, game), the four modes, sound (Web Audio), Polish voice (`speechSynthesis`, `pl-PL`), stars in `localStorage` (`leon-postepy`, `leon-ustawienia`), confetti.
- `sw.js`, `manifest.webmanifest`, `icons/`: offline cache and home-screen icon.
- `tools/` (if present): the converter that produced `pictures-twemoji.js`.

### Picture format

A picture is `{ name, vb: [w, h], decor: [[cx, cy, r]], parts: [{ k, d, rule?, fixed? }] }`. Parts are drawn in order; later parts lie on top. `fixed: true` parts are pre-coloured and not interactive. A scheme maps each part key to a colour (a key of `C` or a `#hex`) and lists the palette colours.

`analyze()` in `app.js` rasterises the picture at 160 px wide to find each part's **visible** area (minus parts above it). Parts that are tiny or thin are marked `auto` and painted automatically, so Leon never has to hunt for a 3-pixel detail. Hit-testing in paint mode uses these masks, not the raw paths.

### Adding content

- **New mosaic:** add to `MOSAICS` in `data.js` (`rows` are strings of palette indexes). It appears in the mosaic level list automatically.
- **New hand-drawn picture:** add to `PICTURES`, add one or more `SCHEMES`, then add level entries to `LEVELS.tap` / `LEVELS.paint` / `LEVELS.free`.
- **New Twemoji pictures:** regenerate `pictures-twemoji.js` with the converter rather than editing it.

## Testing

Run a local server in this folder (`python3 -m http.server 8000`) and open `http://localhost:8000`. Opening `index.html` directly from disk also works, but the service worker only registers over HTTPS.

Before shipping, check every mode at iPad size: win screen appears in each mode, no console errors, and in paint mode each part can actually be completed. Headless Playwright scripts were used for this during development.

## Hosting

The game is published on **GitHub Pages**. After pushing, wait about a minute, then on the iPad reload the page in Safari (or reopen the home-screen app twice) to pick up the new `VERSION`.
