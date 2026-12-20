/* Dane gry: kolory, obrazki, mozaiki i poziomy. */
const C = {
  red: ['#e63b2e', 'czerwony'], darkred: ['#8f1d16', 'ciemnoczerwony'], orange: ['#ff8c1a', 'pomarańczowy'],
  yellow: ['#ffd23f', 'żółty'], green: ['#43a047', 'zielony'], darkgreen: ['#1b5e20', 'ciemnozielony'],
  sky: ['#9fd8ff', 'jasnoniebieski'], blue: ['#2f6fe0', 'niebieski'], navy: ['#24399e', 'granatowy'],
  purple: ['#8e44ad', 'fioletowy'], pink: ['#ff7eb6', 'różowy'], brown: ['#8a5a2b', 'brązowy'],
  black: ['#262626', 'czarny'], grey: ['#9aa1ab', 'szary'], white: ['#ffffff', 'biały']
};

const WHEELS = (x1, x2, y, r, h) => `M${x1 - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z M${x1 - h} ${y} a${h} ${h} 0 1 0 ${2 * h} 0 a${h} ${h} 0 1 0 ${-2 * h} 0 Z M${x2 - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z M${x2 - h} ${y} a${h} ${h} 0 1 0 ${2 * h} 0 a${h} ${h} 0 1 0 ${-2 * h} 0 Z`;
const HUBS = (x1, x2, y, h) => `M${x1 - h} ${y} a${h} ${h} 0 1 0 ${2 * h} 0 a${h} ${h} 0 1 0 ${-2 * h} 0 Z M${x2 - h} ${y} a${h} ${h} 0 1 0 ${2 * h} 0 a${h} ${h} 0 1 0 ${-2 * h} 0 Z`;
const CIRC = (cx, cy, r) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
const CAR_BODY = 'M40 220 L40 175 Q40 150 70 145 L150 140 L210 75 Q225 60 250 60 L400 60 Q425 60 440 80 L490 140 L545 150 Q570 155 570 180 L570 220 Z';

const PICTURES = {
  auto: {
    name: 'Auto', vb: [600, 300], decor: [],
    parts: [
      { k: 'body', d: CAR_BODY },
      { k: 'stripe', d: 'M60 176 L550 176 L550 196 L60 196 Z' },
      { k: 'windows', d: 'M175 140 L230 85 L310 85 L310 140 Z M335 140 L335 85 L415 85 L460 140 Z' },
      { k: 'light', d: 'M540 158 L568 162 L568 175 L540 175 Z' },
      { k: 'wheels', d: WHEELS(150, 460, 225, 48, 20), rule: 'evenodd' },
      { k: 'hubs', d: HUBS(150, 460, 225, 20) }
    ]
  },
  wyscigowka: {
    name: 'Wyścigówka', vb: [600, 300], decor: [],
    parts: [
      { k: 'spoiler', d: 'M40 150 L22 108 L84 108 L78 146 Z' },
      { k: 'body', d: CAR_BODY },
      { k: 'stripe', d: 'M60 176 L550 176 L550 196 L60 196 Z' },
      { k: 'windows', d: 'M175 140 L230 85 L310 85 L310 140 Z M335 140 L335 85 L415 85 L460 140 Z' },
      { k: 'light', d: 'M540 158 L568 162 L568 175 L540 175 Z' },
      { k: 'disc', d: CIRC(390, 158, 15) },
      { k: 'wheels', d: WHEELS(150, 460, 225, 48, 20), rule: 'evenodd' },
      { k: 'hubs', d: HUBS(150, 460, 225, 20) }
    ]
  },
  ciezarowka: {
    name: 'Ciężarówka', vb: [600, 300], decor: [],
    parts: [
      { k: 'cargo', d: 'M40 70 L360 70 L360 220 L40 220 Z' },
      { k: 'band', d: 'M40 125 L360 125 L360 160 L40 160 Z' },
      { k: 'cab', d: 'M360 110 L470 110 Q490 110 500 130 L540 180 Q562 186 562 206 L562 220 L360 220 Z' },
      { k: 'window', d: 'M385 132 L462 132 L494 178 L385 178 Z' },
      { k: 'light', d: 'M540 190 L562 190 L562 206 L540 206 Z' },
      { k: 'wheels', d: WHEELS(130, 455, 228, 45, 18), rule: 'evenodd' },
      { k: 'hubs', d: HUBS(130, 455, 228, 18) }
    ]
  },
  stegozaur: {
    name: 'Stegozaur', vb: [600, 400], decor: [[525, 120, 8]],
    parts: [
      { k: 'body', d: 'M30 330 Q80 300 110 280 Q120 200 220 185 Q320 170 390 210 L460 130 Q480 95 515 98 Q560 102 556 135 Q552 158 520 158 L480 235 Q480 290 440 305 L440 360 L395 360 L395 312 L280 318 L280 360 L235 360 L235 314 Q170 318 120 305 Q80 312 30 330 Z' },
      { k: 'belly', d: 'M150 300 Q260 320 400 295 Q390 270 300 268 Q200 270 150 300 Z' },
      { k: 'plates', d: 'M175 200 L205 135 L240 190 Z M245 188 L280 118 L318 185 Z M320 190 L352 130 L382 208 Z' },
      { k: 'spots', d: CIRC(260, 232, 17) + ' ' + CIRC(322, 226, 13) + ' ' + CIRC(208, 244, 12) },
      { k: 'egg', d: 'M528 340 a32 42 0 1 0 64 0 a32 42 0 1 0 -64 0 Z' },
      { k: 'eggspots', d: CIRC(548, 326, 8) + ' ' + CIRC(570, 352, 9) }
    ]
  },
  diplodok: {
    name: 'Diplodok', vb: [600, 400], decor: [[468, 96, 7]],
    parts: [
      { k: 'sun', d: CIRC(90, 80, 42) },
      { k: 'tail', d: 'M135 285 Q70 295 18 352 Q95 350 150 322 Z' },
      { k: 'body', d: 'M120 300 Q110 210 230 200 Q330 190 370 250 L400 120 Q405 70 450 68 Q500 68 505 100 Q508 125 470 128 L445 130 L430 290 Q420 330 380 335 L380 372 L340 372 L340 338 L230 338 L230 372 L190 372 L190 335 Q150 330 120 300 Z' },
      { k: 'belly', d: 'M200 320 Q290 345 390 315 Q340 292 290 292 Q230 296 200 320 Z' },
      { k: 'spots', d: CIRC(215, 250, 16) + ' ' + CIRC(270, 232, 13) + ' ' + CIRC(322, 252, 15) }
    ]
  }
};

/* Schematy kolorów: która część ma który kolor. */
const SCHEMES = {
  auto1: { pic: 'auto', colors: ['red', 'yellow', 'sky', 'black', 'grey', 'green'], map: { body: 'red', stripe: 'yellow', windows: 'sky', light: 'yellow', wheels: 'black', hubs: 'grey' } },
  auto2: { pic: 'auto', colors: ['blue', 'orange', 'sky', 'black', 'yellow', 'green'], map: { body: 'blue', stripe: 'orange', windows: 'sky', light: 'yellow', wheels: 'black', hubs: 'yellow' } },
  race1: { pic: 'wyscigowka', colors: ['red', 'darkred', 'orange', 'yellow', 'sky', 'blue', 'black', 'grey'], map: { spoiler: 'blue', body: 'red', stripe: 'darkred', windows: 'sky', light: 'yellow', disc: 'orange', wheels: 'black', hubs: 'grey' } },
  race2: { pic: 'wyscigowka', colors: ['green', 'darkgreen', 'yellow', 'orange', 'sky', 'navy', 'black', 'white'], map: { spoiler: 'darkgreen', body: 'green', stripe: 'yellow', windows: 'sky', light: 'orange', disc: 'white', wheels: 'black', hubs: 'navy' } },
  truck1: { pic: 'ciezarowka', colors: ['blue', 'yellow', 'red', 'sky', 'black', 'grey'], map: { cargo: 'blue', band: 'yellow', cab: 'red', window: 'sky', light: 'yellow', wheels: 'black', hubs: 'grey' } },
  truck2: { pic: 'ciezarowka', colors: ['orange', 'white', 'green', 'sky', 'black', 'yellow', 'purple'], map: { cargo: 'orange', band: 'white', cab: 'green', window: 'sky', light: 'yellow', wheels: 'black', hubs: 'purple' } },
  stego1: { pic: 'stegozaur', colors: ['green', 'yellow', 'orange', 'darkgreen', 'sky', 'purple'], map: { body: 'green', belly: 'yellow', plates: 'orange', spots: 'darkgreen', egg: 'sky', eggspots: 'purple' } },
  stego2: { pic: 'stegozaur', colors: ['purple', 'pink', 'red', 'navy', 'yellow', 'green', 'orange'], map: { body: 'purple', belly: 'pink', plates: 'red', spots: 'navy', egg: 'yellow', eggspots: 'orange' } },
  diplo1: { pic: 'diplodok', colors: ['yellow', 'green', 'darkgreen', 'orange', 'brown', 'sky'], map: { sun: 'yellow', tail: 'green', body: 'green', belly: 'orange', spots: 'darkgreen' } },
  diplo2: { pic: 'diplodok', colors: ['orange', 'blue', 'navy', 'sky', 'yellow', 'pink'], map: { sun: 'orange', tail: 'navy', body: 'blue', belly: 'sky', spots: 'yellow' } }
};

/* Mozaiki: cyfra w wierszu to numer koloru z listy colors. */
const MOSAICS = [
  { id: 'm-buzka', name: 'Buźka', theme: 'czysty', numbers: true, colors: ['yellow', 'black', 'red'],
    rows: ['00000', '01010', '00000', '02220', '00000'] },
  { id: 'm-serce', name: 'Serce', theme: 'czysty', numbers: true, colors: ['white', 'red'],
    rows: ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'] },
  { id: 'm-slonce', name: 'Słońce', theme: 'warsztat', colors: ['sky', 'yellow', 'orange'],
    rows: ['0002000', '0211120', '0111110', '2111112', '0111110', '0211120', '0002000'] },
  { id: 'm-grzybek', name: 'Grzybek', theme: 'dzungla', colors: ['sky', 'red', 'white', 'yellow', 'green'],
    rows: ['0011100', '0112110', '1211121', '1111111', '0033300', '4433344'] },
  { id: 'm-rybka', name: 'Rybka', theme: 'czysty', numbers: true, colors: ['sky', 'orange', 'yellow', 'black'],
    rows: ['00011100', '10121110', '11111131', '10121110', '00011100'] },
  { id: 'm-biedronka', name: 'Biedronka', theme: 'dzungla', colors: ['green', 'red', 'black'],
    rows: ['0002000', '0112110', '1212121', '1112111', '1212121', '0112110'] },
  { id: 'm-domek', name: 'Domek', theme: 'warsztat', colors: ['sky', 'red', 'yellow', 'brown', 'green', 'blue'],
    rows: ['0001000', '0011100', '0111110', '1111111', '0252230', '0222230', '4444444'] },
  { id: 'm-auto', name: 'Auto', theme: 'warsztat', colors: ['white', 'red', 'sky', 'yellow', 'black', 'green'],
    rows: ['00111100', '01211210', '11111113', '11111111', '04400440', '55555555'] },
  { id: 'm-ciezarowka', name: 'Ciężarówka', theme: 'czysty', numbers: true, colors: ['white', 'blue', 'red', 'sky', 'black', 'grey'],
    rows: ['00000000', '11111000', '11111232', '11111222', '04400440', '55555555'] },
  { id: 'm-dino', name: 'Dinozaur', theme: 'dzungla', colors: ['sky', 'green', 'black', 'yellow', 'orange', 'brown'],
    rows: ['30000110', '00000121', '00404110', '00111110', '11111110', '00100100', '55555555'] },
  { id: 'm-choinka', name: 'Choinka', theme: 'dzungla', colors: ['white', 'green', 'yellow', 'red', 'brown'],
    rows: ['0002000', '0011100', '0113110', '0111110', '1311131', '1111111', '0004000', '0004000'] },
  { id: 'm-robot', name: 'Robot', theme: 'czysty', numbers: true, colors: ['white', 'grey', 'sky', 'red', 'black'],
    rows: ['0003000', '0111110', '0121210', '0144410', '0011100', '1111111', '0111110', '0110110', '0110110'] },
  { id: 'm-lody', name: 'Lody', theme: 'warsztat', colors: ['white', 'pink', 'sky', 'yellow', 'brown', 'red'],
    rows: ['000500', '011110', '112211', '111111', '444444', '044440', '004400', '004400'] },
  { id: 'm-ufo', name: 'UFO', theme: 'wyscig', colors: ['navy', 'grey', 'sky', 'yellow', 'green'],
    rows: ['000222000', '002242200', '011111110', '131313131', '011111110', '003000300'] },
  { id: 'm-motyl', name: 'Motyl', theme: 'dzungla', colors: ['white', 'purple', 'pink', 'black', 'yellow'],
    rows: ['011030110', '122131221', '124131421', '012232210', '001131100', '012131210', '011030110'] },
  { id: 'm-pociag', name: 'Pociąg', theme: 'warsztat', colors: ['sky', 'red', 'yellow', 'black', 'grey', 'blue'],
    rows: ['0300000000', '1111022220', '1151025520', '1111022220', '0303003030', '4444444444'] },
  { id: 'm-statek', name: 'Statek', theme: 'czysty', colors: ['sky', 'white', 'red', 'brown', 'blue', 'yellow'],
    rows: ['000022005', '000031000', '000031100', '000031110', '000031111', '333333333', '033333330', '444444444'] },
  { id: 'm-rakieta', name: 'Rakieta', theme: 'wyscig', colors: ['navy', 'white', 'red', 'sky', 'orange', 'yellow'],
    rows: ['00011000', '00111100', '00133100', '00133100', '00111100', '02111120', '02211220', '00044000', '00055000'] },
  { id: 'm-trex', name: 'T-Rex', theme: 'dzungla', colors: ['sky', 'green', 'darkgreen', 'white', 'black', 'yellow', 'brown'],
    rows: ['0000011110', '0000114111', '0000111111', '5000113333', '0000111000', '1001111100', '1111111010', '0111111000', '0011011000', '0022022000', '6666666666'] }
];

const LEVELS = {
  mosaic: MOSAICS.map((m) => ({ id: m.id, name: m.name, theme: m.theme, mosaic: m })),
  tap: [
    { id: 't-stego1', scheme: 'stego1', theme: 'dzungla' },
    { id: 't-auto1', scheme: 'auto1', theme: 'dzungla' },
    { id: 't-diplo1', scheme: 'diplo1', theme: 'dzungla' },
    { id: 't-truck1', scheme: 'truck1', theme: 'dzungla' },
    { id: 't-race1', scheme: 'race1', theme: 'dzungla' },
    { id: 't-auto2', scheme: 'auto2', theme: 'wyscig', memory: true },
    { id: 't-stego2', scheme: 'stego2', theme: 'wyscig', memory: true },
    { id: 't-truck2', scheme: 'truck2', theme: 'wyscig', memory: true },
    { id: 't-diplo2', scheme: 'diplo2', theme: 'wyscig', memory: true },
    { id: 't-race2', scheme: 'race2', theme: 'wyscig', memory: true }
  ],
  paint: [
    { id: 'p-auto1', scheme: 'auto1', theme: 'warsztat' },
    { id: 'p-diplo1', scheme: 'diplo1', theme: 'warsztat' },
    { id: 'p-truck1', scheme: 'truck1', theme: 'warsztat' },
    { id: 'p-stego1', scheme: 'stego1', theme: 'warsztat' },
    { id: 'p-auto2', scheme: 'auto2', theme: 'dzungla', precise: true },
    { id: 'p-diplo2', scheme: 'diplo2', theme: 'dzungla', precise: true },
    { id: 'p-truck2', scheme: 'truck2', theme: 'dzungla', precise: true },
    { id: 'p-stego2', scheme: 'stego2', theme: 'dzungla', precise: true },
    { id: 'p-race1', scheme: 'race1', theme: 'dzungla', precise: true }
  ],
  free: [
    { id: 'f-stego', scheme: 'stego1', theme: 'dzungla' },
    { id: 'f-auto', scheme: 'auto1', theme: 'dzungla' },
    { id: 'f-diplo', scheme: 'diplo1', theme: 'dzungla' },
    { id: 'f-truck', scheme: 'truck1', theme: 'dzungla' },
    { id: 'f-race', scheme: 'race1', theme: 'dzungla' },
    { id: 'f-pusta', blank: true, theme: 'dzungla' }
  ]
};

const MODES = [
  { id: 'mosaic', name: 'Mozaika', desc: 'Układaj kolorowe kafelki', color: '#ff8c1a' },
  { id: 'tap', name: 'Stuknij i pomaluj', desc: 'Jedno stuknięcie maluje całość', color: '#43a047' },
  { id: 'paint', name: 'Maluj palcem', desc: 'Zamaluj i nie wyjedź za linię', color: '#2f6fe0' },
  { id: 'free', name: 'Wolne malowanie', desc: 'Maluj, jak chcesz', color: '#8e44ad' }
];
const FREE_COLORS = ['red', 'orange', 'yellow', 'green', 'sky', 'blue', 'purple', 'pink', 'brown', 'black'];
