# Konwerter Twemoji

Zamienia pliki SVG z Twemoji (CC BY 4.0) na obrazki do kolorowania w `js/pictures-twemoji.js`.

1. Pobierz SVG wymienionych w `list.json` do folderu `src/` (np. `https://raw.githubusercontent.com/twitter/twemoji/master/assets/svg/<kod>.svg`).
2. `npm install svgpath`
3. `node convert.js`

`"levels": false` w `list.json` dodaje sam obrazek (np. gwiazdkę do liczenia), bez poziomów w trybach malowania.
