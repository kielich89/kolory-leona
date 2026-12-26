/* Dane gry: kolory, obrazki, mozaiki i poziomy. */

/* ---------- dla kogo jest gra: imię i forma („zrobiłeś” / „zrobiłaś”) ze strony startowej ----------
   Teksty składają się z tego raz, przy starcie, dlatego po zmianie imienia gra ładuje się od nowa.
   G('eś', 'aś') wybiera końcówkę: `Napisał${G('eś', 'aś')} to, ${KID.name}!`. Imię tylko po przecinku: mianownik brzmi wtedy naturalnie. */
const cleanName = (t) => { const s = String(t || '').replace(/[^\p{L} -]/gu, '').replace(/([ -])[ -]+/g, '$1').replace(/^[ -]+/, '').slice(0, 14); return s.charAt(0).toUpperCase() + s.slice(1); };
const KID = (() => {
  let s = {}, old = false;
  try {
    s = JSON.parse(localStorage.getItem('leon-ustawienia')) || {};
    old = ['leon-ustawienia', 'leon-postepy', 'leon-ostatni'].some((k) => localStorage.getItem(k) !== null);
  } catch (e) { /* tryb prywatny */ }
  // Gra bez imienia, ale z zapisem, była dotąd zawsze grą Leona: nic się w niej nie zmienia i strona startowa się nie pokazuje.
  const name = cleanName(s.name).trim();
  return { ready: !!name || old, name: name || 'Leon', girl: s.girl === true };
})();
const G = (m, f) => (KID.girl ? f : m);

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
    rows: ['0000011110', '0000114111', '0000111111', '5000113333', '0000111000', '1001111100', '1111111010', '0111111000', '0011011000', '0022022000', '6666666666'] },
  /* grudzień 2026: więcej tematów (zwierzęta, jedzenie, kosmos, przyroda, budowle) */
  { id: 'm-arbuz', name: 'Arbuz', theme: 'warsztat', colors: ['sky', 'red', 'black', 'green', 'darkgreen'],
    rows: ['312111121213', '431121111234', '043111211340', '004311113400', '000433334000', '000044440000'] },
  { id: 'm-truskawka', name: 'Truskawka', theme: 'dzungla', numbers: true, colors: ['sky', 'red', 'yellow', 'green', 'darkgreen'],
    rows: ['000040000', '033343330', '011333110', '112111211', '111121111', '121111121', '011121110', '012111210', '001111100', '000111000'] },
  { id: 'm-jajo', name: 'Dino z jajka', theme: 'dzungla', colors: ['sky', 'green', 'black', 'white', 'yellow', 'brown'],
    rows: ['000111000', '001121100', '001111100', '000111000', '033111330', '330111033', '334333433', '033343330', '003333300', '555555555'] },
  { id: 'm-kot', name: 'Kot', theme: 'czysty', colors: ['sky', 'orange', 'green', 'black', 'pink', 'white'],
    rows: ['01000000010', '01100000110', '01111111110', '11221112211', '11231113211', '11111411111', '11155355111', '01115551110', '00111111100'] },
  { id: 'm-pingwin', name: 'Pingwin', theme: 'czysty', colors: ['sky', 'black', 'white', 'orange', 'blue'],
    rows: ['000111000', '001111100', '012222210', '012121210', '012232210', '112222211', '112222211', '112222211', '012222210', '001222100', '003303300', '444444444'] },
  { id: 'm-babeczka', name: 'Babeczka', theme: 'warsztat', colors: ['sky', 'pink', 'white', 'red', 'purple', 'yellow'],
    rows: ['0000033000', '0000033000', '0011111100', '0115111510', '1111151111', '1511111151', '1111111111', '0424242420', '0424242420', '0042424200', '0044444400'] },
  { id: 'm-zolw', name: 'Żółw', theme: 'dzungla', colors: ['sky', 'green', 'darkgreen', 'brown', 'black', 'yellow'],
    rows: ['0000222200000', '0002322320000', '0022232223110', '1222322232114', '0222222222111', '0011000001100', '0011000001100', '5555555555555'] },
  { id: 'm-zaba', name: 'Żaba', theme: 'dzungla', colors: ['sky', 'green', 'white', 'black', 'red', 'blue'],
    rows: ['001110011100', '012321123210', '011111111110', '111111111111', '111444444111', '111111111111', '011111111110', '110110011011', '555555555555'] },
  { id: 'm-osmiornica', name: 'Ośmiornica', theme: 'czysty', colors: ['blue', 'pink', 'white', 'black', 'sky'],
    rows: ['00001110040', '00111111100', '01111111110', '01221112210', '01231112310', '01111111110', '01111111110', '11011111011', '10010101001', '11010101011'] },
  { id: 'm-kwiat', name: 'Kwiatek', theme: 'dzungla', colors: ['sky', 'pink', 'yellow', 'green', 'orange'],
    rows: ['00001110000', '00011111000', '01111211110', '11112221111', '01111211110', '00011111000', '00000300000', '00033333000', '00000300000', '00444444400', '00044444000'] },
  { id: 'm-sowa', name: 'Sowa', theme: 'wyscig', colors: ['navy', 'brown', 'white', 'black', 'orange', 'yellow', 'darkgreen'],
    rows: ['01100000110', '01111111110', '12221112221', '12321112321', '12221412221', '11111411111', '11155555111', '11515151511', '11555555511', '01155555110', '66644644666'] },
  /* duże siatki (od 14 kolumn): na małym ekranie maluje się je paskami */
  { id: 'm-helikopter', name: 'Helikopter', theme: 'czysty', colors: ['sky', 'red', 'grey', 'white', 'black'],
    rows: ['00222222222220', '00000000200000', '00000011111000', '20000111133100', '21111111133110', '20000111111110', '00000011111100', '00000004004000', '00000444444440'] },
  { id: 'm-tecza', name: 'Tęcza', theme: 'czysty', colors: ['sky', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'white'],
    rows: ['00011111111000', '00122222222100', '01223333332210', '12334444443321', '12345555554321', '12345666654321', '12345600654321', '77745600654777', '77777000077777'] },
  { id: 'm-saturn', name: 'Saturn', theme: 'wyscig', colors: ['navy', 'orange', 'yellow', 'white', 'red'],
    rows: ['30000111100003', '00011111111000', '00114444441100', '22222222222222', '02211111111220', '00114444441100', '00011111111000', '30000111100030', '00300000000000'] },
  { id: 'm-wieloryb', name: 'Wieloryb', theme: 'czysty', colors: ['sky', 'blue', 'white', 'black', 'navy'],
    rows: ['00020200000000', '00002000000011', '00111111100011', '01131111111110', '11111111111100', '22222111111000', '02222221111000', '00022222110000', '44444444444444'] },
  { id: 'm-zamek', name: 'Zamek', theme: 'warsztat', colors: ['sky', 'grey', 'brown', 'red', 'green', 'navy'],
    rows: ['00300000000300', '00200000000200', '10101000010101', '11111000011111', '11111100111111', '11511111111511', '11511111111511', '11111122111111', '11111222211111', '11111222211111', '44444444444444'] },
  { id: 'm-straz', name: 'Wóz strażacki', theme: 'warsztat', colors: ['sky', 'red', 'white', 'black', 'grey', 'yellow', 'blue'],
    rows: ['0000000000060000', '0222222222200000', '0202020202011100', '1111111111112210', '1111111111112211', '1555555555111115', '1133311111113331', '0034300000003430', '0033300000003330', '4444444444444444'] },
  { id: 'm-koparka', name: 'Koparka', theme: 'warsztat', numbers: true, colors: ['sky', 'yellow', 'white', 'black', 'grey', 'brown'],
    rows: ['00000000000000', '00000001111000', '00000011001100', '01110110000110', '01221100000010', '01221000000444', '11111111000444', '11111111000044', '03333333300555', '34434434435555', '03333333355555', '55555555555555'] },
  { id: 'm-stegozaur', name: 'Stegozaur', theme: 'dzungla', colors: ['sky', 'green', 'orange', 'black', 'darkgreen', 'brown'],
    rows: ['0000020002000000', '0000222022200000', '0002222222222000', '0001111111111000', '0011111111111000', '2011111111111100', '1111111111111131', '0001111111111111', '0001100000110000', '0004400000440000', '5555555555555555'] },
  { id: 'm-diplodok', name: 'Diplodok', theme: 'dzungla', colors: ['sky', 'purple', 'pink', 'black', 'yellow', 'green'],
    rows: ['4400000000001110', '4400000000001131', '0000000000001100', '0000000000011000', '0000000000110000', '0000011111100000', '0001111111110000', '0011121212111000', '1111111111111000', '0001100000110000', '0001100000110000', '5555555555555555'] },
  { id: 'm-slon', name: 'Słoń', theme: 'dzungla', numbers: true, colors: ['sky', 'grey', 'white', 'black', 'pink', 'green'],
    rows: ['0000011111100000', '0001111111111000', '0011111444411110', '0113111444411111', '0111111444411111', '0111111444411111', '1111111144111111', '1122111111111111', '1100111111111111', '1000110011001100', '1100110011001100', '5555555555555555'] }
];

const bigMosaic = (m) => m.rows[0].length >= 14;

const LEVELS = {
  mosaic: [...MOSAICS.filter((m) => !bigMosaic(m)), ...MOSAICS.filter(bigMosaic)]
    .map((m) => ({ id: m.id, name: m.name, theme: m.theme, mosaic: m, topic: bigMosaic(m) ? 'Duże mozaiki' : 'Według wzoru' })),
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
  { id: 'free', name: 'Wolne malowanie', desc: 'Maluj, jak chcesz', color: '#8e44ad' },
  { id: 'trace', name: 'Trasa po śladzie', desc: 'Prowadź auto po drodze', color: '#e63b2e' },
  { id: 'digits', name: 'Cyfry i liczby', desc: 'Pisz cyfry, licz auta', color: '#f2a20c' },
  { id: 'letters', name: 'Litery i słowa', desc: 'Pisz litery i pierwsze słowa', color: '#3f51b5' },
  { id: 'listen', name: 'Słuchaj i maluj', desc: 'Maluj to, co usłyszysz', color: '#0f9fb0' },
  { id: 'count', name: 'Rytmy i liczenie', desc: 'Licz, ścigaj się, układaj', color: '#c2185b' }
];
const FREE_COLORS = ['red', 'orange', 'yellow', 'green', 'sky', 'blue', 'purple', 'pink', 'brown', 'black', 'grey', 'white'];
/* Jak pomalowany obrazek ożywa na ekranie wygranej: temat → ruch, a niżej wyjątki dla pojedynczych obrazków.
   left / right: odjeżdża w tę stronę, w którą patrzy; fly: startuje; hover: unosi się; stomp: tupie; hop: podskakuje; swim: płynie; roll: toczy się; sway: buja się; shine: błyszczy. */
const MOTION = {
  topic: { 'Pojazdy': 'left', 'Dinozaury': 'stomp', 'Maszyny i pociągi': 'left', 'Kosmos': 'hover', 'Zwierzęta': 'hop', 'Ocean': 'swim', 'Bajki': 'shine', 'Piraci i statki': 'swim', 'Przyroda': 'sway', 'Jedzenie': 'shine', 'Sport': 'shine' },
  auto: 'right', wyscigowka: 'right', ciezarowka: 'right', stegozaur: 'stomp', diplodok: 'stomp',
  'tw-1f681': 'hover', 'tw-2708': 'fly', 'tw-1f3d7': 'sway', 'tw-1f680': 'fly', 'tw-1f916': 'stomp', 'tw-1f47d': 'hop', 'tw-1f52d': 'sway',
  'tw-1f418': 'stomp', 'tw-1f98f': 'stomp', 'tw-1f992': 'stomp', 'tw-1f984': 'hop', 'tw-1f334': 'sway', 'tw-1f30b': 'stomp',
  'tw-1f98b': 'hover', 'tw-1f41d': 'hover', 'tw-1f41e': 'hop', 'tw-26c4': 'hop', 'tw-1f31e': 'shine',
  'tw-26bd': 'roll', 'tw-1f3c0': 'roll', 'tw-1f3be': 'roll', 'tw-1f3d0': 'roll', 'tw-1f6b2': 'left', 'tw-1f6f7': 'left'
};
const motionOf = (picId) => MOTION[picId] || MOTION.topic[PICTURES[picId].topic] || 'hop';

/* ===================== Rozwój przez zabawę (plan konsylium) ===================== */

/* Mozaiki "lustro": połowa jest gotowa, Leon dokańcza drugą (symetria). */
['m-buzka', 'm-serce', 'm-kot', 'm-choinka', 'm-pingwin', 'm-zaba', 'm-robot', 'm-kwiat', 'm-sowa', 'm-rakieta', 'm-ufo', 'm-motyl', 'm-tecza', 'm-zamek'].forEach((id) => {
  const m = MOSAICS.find((x) => x.id === id);
  LEVELS.mosaic.push({ id: id + '-lustro', name: m.name, theme: m.theme, mosaic: m, mirror: true, topic: 'Lustro: dokończ drugą połowę' });
});

/* Formy kolorów w poleceniach lektora: "Pomaluj okna na niebiesko". */
const C_NA = {
  red: 'na czerwono', darkred: 'na ciemnoczerwono', orange: 'na pomarańczowo', yellow: 'na żółto', green: 'na zielono',
  darkgreen: 'na ciemnozielono', sky: 'na jasnoniebiesko', blue: 'na niebiesko', navy: 'na granatowo', purple: 'na fioletowo',
  pink: 'na różowo', brown: 'na brązowo', black: 'na czarno', grey: 'na szaro', white: 'na biało'
};
/* Przymiotniki przy liczeniu aut: [1–4 auta, 5+ aut]. */
const C_AUTA = {
  red: ['czerwone', 'czerwonych'], blue: ['niebieskie', 'niebieskich'], yellow: ['żółte', 'żółtych'], green: ['zielone', 'zielonych'],
  orange: ['pomarańczowe', 'pomarańczowych'], purple: ['fioletowe', 'fioletowych']
};
const NUM_WORDS = ['zero', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć',
  'jedenaście', 'dwanaście', 'trzynaście', 'czternaście', 'piętnaście', 'szesnaście', 'siedemnaście', 'osiemnaście', 'dziewiętnaście', 'dwadzieścia'];
/* liczba słowami do 199 z odmienionym rzeczownikiem: „dwa poziomy”, „dwadzieścia dwie gwiazdki” (female = rodzaj żeński, one = słowo dla jednej sztuki) */
function numPhrase(n, forms, one, female) {
  const TENS = ['trzydzieści', 'czterdzieści', 'pięćdziesiąt', 'sześćdziesiąt', 'siedemdziesiąt', 'osiemdziesiąt', 'dziewięćdziesiąt'];
  if (n === 1) return `${one} ${forms[0]}`;
  const r = n % 100, u = r % 10, w = [n >= 100 && 'sto', r > 20 ? TENS[Math.floor(r / 10) - 3] || 'dwadzieścia' : '', r > 20 ? u && NUM_WORDS[u] : r && NUM_WORDS[r]].filter(Boolean);
  if (female && w[w.length - 1] === 'dwa') w[w.length - 1] = 'dwie';
  return `${w.join(' ')} ${u >= 2 && u <= 4 && (r < 12 || r > 14) ? forms[1] : forms[2]}`;
}

/* Mieszanie farb: dwie farby w kubku dają nowy kolor. */
const MIX = {
  'red+yellow': 'orange', 'blue+yellow': 'green', 'blue+red': 'purple', 'red+white': 'pink', 'blue+white': 'sky',
  'black+white': 'grey', 'black+red': 'darkred', 'black+blue': 'navy', 'black+yellow': 'darkgreen', 'white+yellow': 'yellow'
};
const MIX_BASE = ['red', 'yellow', 'blue', 'white', 'black'];
/* Kolory z trzech kropli (tylko w kubku na trzy krople). */
const MIX3 = { brown: ['blue', 'red', 'yellow'] };
/* Wynik mieszania dowolnej liczby kropli; reszta mieszanin to błotny brąz, jak w prawdziwych farbach. */
const mixAll = (drops) => {
  const u = [...new Set(drops)].sort();
  if (u.length === 1) return u[0];
  const three = Object.keys(MIX3).find((k) => MIX3[k].join('+') === u.join('+'));
  if (three) return three;
  return u.length === 2 ? MIX[u.join('+')] || 'brown' : 'brown';
};
/* Przepis: z jakich farb bazowych zrobić kolor. */
const recipe = (c) => MIX3[c] || (Object.keys(MIX).find((x) => MIX[x] === c && !x.split('+').includes(c)) || '').split('+');

/* Nazwy części własnych obrazków w bierniku ("Pomaluj karoserię..."). */
const PART_NAMES = {
  auto: { body: 'karoserię', stripe: 'pasek', windows: 'okna', light: 'lampę', wheels: 'opony', hubs: 'kołpaki' },
  wyscigowka: { spoiler: 'spojler', body: 'karoserię', stripe: 'pasek', windows: 'okna', light: 'lampę', disc: 'kółko z numerem', wheels: 'opony', hubs: 'kołpaki' },
  ciezarowka: { cargo: 'skrzynię', band: 'pas na skrzyni', cab: 'kabinę', window: 'okno', light: 'lampę', wheels: 'opony', hubs: 'kołpaki' },
  stegozaur: { body: 'ciało stegozaura', belly: 'brzuch', plates: 'płytki na grzbiecie', spots: 'łaty', egg: 'jajko', eggspots: 'kropki na jajku' },
  diplodok: { sun: 'słońce', tail: 'ogon', body: 'ciało diplodoka', belly: 'brzuch', spots: 'łaty' }
};

/* Pochwały opisujące wysiłek albo sposób, zawsze z imieniem. */
const PRAISE = {
  win: [`Brawo, ${KID.name}!`, `Świetna robota, ${KID.name}!`, `Udało się, ${KID.name}!`, `Wspaniale, ${KID.name}!`],
  careful: [`Dokładnie patrzył${G('eś', 'aś')} na wzór, ${KID.name}!`, `Starannie i uważnie, ${KID.name}!`, `Uważne oczy, ${KID.name}! Prawie bez pomyłek.`],
  persist: [`Nie poddał${G('eś', 'aś')} się, ${KID.name}! Brawo!`, `Było trudno, a Ty dał${G('eś', 'aś')} radę, ${KID.name}!`, `Ćwiczysz i idzie Ci coraz lepiej, ${KID.name}!`],
  memory: [`Masz świetną pamięć, ${KID.name}!`, `Zapamiętał${G('eś', 'aś')} wszystkie kolory, ${KID.name}!`],
  precise: [`Pewna ręka, ${KID.name}! Prawie nie wyjeżdżał${G('eś', 'aś')}.`, `Malował${G('eś', 'aś')} powoli i dokładnie, ${KID.name}!`],
  trace: [`Równa jazda bez zatrzymywania, ${KID.name}!`, `Prowadził${G('eś', 'aś')} pewnie i spokojnie, ${KID.name}!`],
  write: [`Pisał${G('eś', 'aś')} płynnie, bez odrywania palca, ${KID.name}!`, `Pewna ręka, jak u ${G('ucznia', 'uczennicy')}, ${KID.name}!`, `Każda kreska we właściwą stronę, ${KID.name}!`],
  listen: [`Uważnie słuchał${G('eś', 'aś')}, ${KID.name}!`, `Wszystko dokładnie tak, jak w poleceniu, ${KID.name}!`],
  count: [`Dobrze policzone, ${KID.name}!`, `Ale z Ciebie ${G('matematyk', 'matematyczka')}, ${KID.name}!`],
  small: ['Świetnie!', 'Tak jest!', 'Dobrze!', 'Super!', 'Pięknie!', 'O to chodziło!']
};
/* Trzecia gwiazdka (premia): [zdobyta, wskazówka na następny raz]. */
const BONUS = {
  careful: ['Gwiazdka premii za staranność!', 'Trzecia gwiazdka czeka, gdy będzie mniej pomyłek.'],
  memory: ['Gwiazdka premii: bez podglądania!', 'Trzecia gwiazdka czeka za malowanie bez podglądania.'],
  precise: ['Gwiazdka premii: prawie bez wyjeżdżania!', 'Trzecia gwiazdka czeka za malowanie bez wyjeżdżania za linię.'],
  trace: ['Gwiazdka premii: jazda bez odrywania palca!', 'Trzecia gwiazdka czeka za jazdę bez odrywania palca.'],
  write: ['Gwiazdka premii: każda kreska bez odrywania palca!', 'Trzecia gwiazdka czeka, gdy każdą kreskę narysujesz bez odrywania palca.'],
  listen: ['Gwiazdka premii za uważne słuchanie!', 'Trzecia gwiazdka czeka za słuchanie bez pomyłek.'],
  count: ['Gwiazdka premii za dokładne liczenie!', 'Trzecia gwiazdka czeka za liczenie bez pomyłek.']
};

/* ---------- Trasa po śladzie: drogi w układzie 1000 × 600 ---------- */
/* Przesuwa i skaluje ścieżkę zapisaną samymi współrzędnymi bezwzględnymi (M, L, Q, C). */
const TPATH = (d, dx, dy, s) => d.replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, (m, x, y) => `${Math.round(+x * s + dx)} ${Math.round(+y * s + dy)}`);
/* Cyfry w polu 300 × 400. Kolejność i kierunek kresek jak w szkole. Litery i wyrazy są w js/pismo.js. */
const GLYPHS = {
  '0': ['M165 10 C60 10 20 110 20 200 C20 300 70 390 150 390 C230 390 280 300 280 200 C280 110 240 10 165 10'],
  '1': ['M70 110 L210 10 L210 390'],
  '2': ['M30 100 C40 20 120 5 160 10 C250 20 280 100 240 170 C200 240 90 300 30 390 L280 390'],
  '3': ['M40 60 C90 0 250 0 250 95 C250 160 190 190 130 190 C230 190 280 240 280 290 C280 370 200 392 150 392 C100 392 50 375 30 350'],
  '4': ['M190 10 L20 270 L280 270', 'M210 150 L210 390'],
  '5': ['M60 10 L40 190 C120 140 270 150 270 270 C270 360 200 392 140 392 C90 392 50 375 30 350', 'M60 10 L260 10'],
  '6': ['M240 40 C200 10 160 5 130 10 C50 25 25 140 25 240 C25 340 80 392 150 392 C230 392 275 340 275 285 C275 220 225 180 155 180 C90 180 35 220 28 270'],
  '7': ['M30 15 L270 15 L110 390'],
  '8': ['M240 70 C230 20 180 10 150 10 C90 10 55 45 55 95 C55 150 110 180 150 195 C200 212 255 245 255 305 C255 365 205 392 150 392 C95 392 45 365 45 305 C45 245 100 212 150 195 C190 180 245 150 245 95 C245 85 243 77 240 70'],
  '9': ['M255 110 C250 40 200 10 150 10 C80 10 40 55 40 110 C40 170 85 205 145 205 C205 205 255 170 255 110 C255 250 230 330 120 392']
};
/* Szerokość znaku i przesunięcie w polu 300 (wąskie znaki mają mniej miejsca). */
const GLYPH_ADV = { '1': [250, -20] };
const PISMO_H = 380 / 986; // wielka litera ma tyle wysokości co cyfra
/* Granice kresek (z punktów kontrolnych krzywych). */
const strokeBox = (paths) => { const n = paths.join(' ').match(/-?\d+/g).map(Number), x = n.filter((v, i) => i % 2 === 0), y = n.filter((v, i) => i % 2);
  return { x: Math.min(...x), y: Math.min(...y), w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) }; };
/* Liniatura: górna linia, linia małych liter, linia pisania, dolna linia (tylko te, które mieszczą się na kartce). */
const ruling = (base, u) => ({ base, mid: base - 500 * u, top: base - 986 * u, low: base + 486 * u });
/* Litera albo wyraz pismem szkolnym (klucz PISMO) na środku pola 1000 × 600. */
function writeSchool(str) {
  const p = PISMO[str], b = strokeBox(p), s = Math.min(0.72, 900 / b.w, 510 / b.h), dx = 500 - (b.x + b.w / 2) * s, dy = 300 - (b.y + b.h / 2) * s;
  return { paths: p.map((d) => TPATH(d, dx, dy, s)), w: Math.round(Math.max(30, Math.min(64, s * 100))), lines: ruling(dy, s) };
}
/* Cyfry, a po spacji skrót jednostki pismem szkolnym; wyśrodkowane w polu 1000 × 600. */
function writePaths(str) {
  const [num, unit] = str.split(' '), ch = [...num], gap = 30, adv = (c) => (GLYPH_ADV[c] || [300, 0]), b = unit && strokeBox(PISMO[unit]);
  const W = ch.reduce((a, c) => a + adv(c)[0], 0) + gap * (ch.length - 1) + (unit ? 110 + b.w * PISMO_H : 0), H = unit ? Math.max(400, 390 + (b.y + b.h) * PISMO_H + 10) : 400;
  const s = Math.min(1, 920 / W, 520 / H); let x = 500 - W * s / 2; const y = 300 - H * s / 2, paths = [];
  ch.forEach((c) => { GLYPHS[c].forEach((d) => paths.push(TPATH(d, x + adv(c)[1] * s, y, s))); x += (adv(c)[0] + gap) * s; });
  if (unit) PISMO[unit].forEach((d) => paths.push(TPATH(d, x + (80 - b.x * PISMO_H) * s, y + 390 * s, PISMO_H * s)));
  return { paths, w: unit ? 40 : s > 0.95 ? 68 : s > 0.8 ? 56 : 46, lines: unit ? ruling(y + 390 * s, PISMO_H * s) : { base: y + 400 * s, top: y } };
}
const TRACES = [
  { id: 'r-autostrada', name: 'Autostrada', topic: 'Proste linie', w: 120, paths: ['M100 300 L900 300'] },
  { id: 'r-zjazd', name: 'Zjazd w dół', topic: 'Proste linie', w: 120, paths: ['M500 70 L500 530'], dino: true },
  { id: 'r-zjezdzalnia', name: 'Zjeżdżalnia', topic: 'Proste linie', w: 110, paths: ['M150 100 L850 500'] },
  { id: 'r-schody', name: 'Schody', topic: 'Proste linie', w: 100, paths: ['M100 520 L300 520 L300 400 L500 400 L500 280 L700 280 L700 160 L900 160'], dino: true },
  { id: 'r-pagorki', name: 'Pagórki', topic: 'Łuki i fale', w: 100, paths: ['M60 440 Q210 120 360 440 Q510 120 660 440 Q810 120 960 440'] },
  { id: 'r-rondo', name: 'Rondo', topic: 'Łuki i fale', w: 100, paths: ['M500 90 C385 90 290 185 290 300 C290 415 385 510 500 510 C615 510 710 415 710 300 C710 185 615 90 525 90'] },
  { id: 'r-fale', name: 'Fale', topic: 'Łuki i fale', w: 90, paths: ['M60 300 C140 150 220 150 300 300 C380 450 460 450 540 300 C620 150 700 150 780 300 C860 450 920 430 950 380'], dino: true },
  { id: 'r-petle', name: 'Pętle', topic: 'Łuki i fale', w: 80, paths: ['M60 420 C160 420 220 340 220 260 C220 170 130 170 130 260 C130 350 220 420 340 420 C440 420 500 340 500 260 C500 170 410 170 410 260 C410 350 500 420 620 420 C720 420 780 340 780 260 C780 170 690 170 690 260 C690 350 780 420 940 420'] },
  { id: 'r-zygzak', name: 'Zygzak', topic: 'Szlaczki', w: 75, paths: ['M60 390 L160 210 L260 390 L360 210 L460 390 L560 210 L660 390 L760 210 L860 390 L940 250'] },
  { id: 'r-falbanka', name: 'Falbanka', topic: 'Szlaczki', w: 75, paths: ['M60 210 C60 410 220 410 220 210 C220 410 380 410 380 210 C380 410 540 410 540 210 C540 410 700 410 700 210 C700 410 860 410 860 210'], dino: true },
  { id: 'r-kopulki', name: 'Kopułki', topic: 'Szlaczki', w: 75, paths: ['M60 400 C60 190 220 190 220 400 C220 190 380 190 380 400 C380 190 540 190 540 400 C540 190 700 190 700 400 C700 190 860 190 860 400'] },
  { id: 'r-slimaczki', name: 'Ślimaczki', topic: 'Szlaczki', w: 70, paths: ['M60 400 C130 400 190 340 190 280 C190 215 120 215 120 280 C120 350 180 400 260 400 C330 400 390 340 390 280 C390 215 320 215 320 280 C320 350 380 400 460 400 C530 400 590 340 590 280 C590 215 520 215 520 280 C520 350 580 400 660 400 C730 400 790 340 790 280 C790 215 720 215 720 280 C720 350 780 400 940 400'], dino: true }
];
/* Przygody: zamiast auta jedzie obrazek (mover) do celu (goal). who = kogo prowadzisz, whoN = kto stoi na drodze. */
[
  ['r-rakieta', 'Rakieta na Księżyc', 'tw-1f680', 'tw-1f319', 'rakietę', 'rakieta', '#3949ab', 'Rakieta doleciała na Księżyc!', 100, 'M110 520 Q330 60 870 130'],
  ['r-ufo', 'Ufo leci do Ziemi', 'tw-1f6f8', 'tw-1f30d', 'ufo', 'ufo', '#5e35b1', 'Ufo doleciało do Ziemi!', 90, 'M100 470 C140 150 420 110 520 300 C620 490 860 440 900 160'],
  ['r-myszka', 'Myszka do sera', 'tw-1f42d', 'tw-1f9c0', 'myszkę', 'myszka', '#b08d5a', 'Myszka znalazła ser!', 90, 'M80 380 L220 200 L360 380 L500 200 L640 380 L780 200 L900 330'],
  ['r-krolik', 'Królik do marchewki', 'tw-1f430', 'tw-1f955', 'królika', 'królik', '#7cb342', 'Królik ma marchewkę!', 95, 'M70 450 Q200 140 330 450 Q460 140 590 450 Q720 140 900 380'],
  ['r-malpka', 'Małpka do banana', 'tw-1f435', 'tw-1f34c', 'małpkę', 'małpka', '#a1887f', 'Małpka ma banana!', 80, 'M70 200 C70 400 230 400 230 200 C230 400 390 400 390 200 C390 400 550 400 550 200 C550 400 710 400 710 200 C710 400 900 420 900 260'],
  ['r-pszczola', 'Pszczoła do słonecznika', 'tw-1f41d', 'tw-1f33b', 'pszczołę', 'pszczoła', '#f2a20c', 'Pszczoła doleciała do kwiatka!', 80, 'M70 420 C160 420 220 340 220 260 C220 170 130 170 130 260 C130 350 220 420 360 420 C460 420 520 340 520 260 C520 170 430 170 430 260 C430 350 520 420 660 420 C760 420 830 360 900 250'],
  ['r-slimak', 'Ślimak do liści', 'tw-1f40c', 'tw-1f343', 'ślimaka', 'ślimak', '#8d6e63', 'Ślimak dotarł do liści!', 85, 'M70 400 C70 190 230 190 230 400 C230 190 390 190 390 400 C390 190 550 190 550 400 C550 190 710 190 710 400 C710 260 800 230 900 260'],
  ['r-pilka', 'Piłka do bramki', 'tw-26bd', 'tw-1f945', 'piłkę', 'piłka', '#43a047', 'Gol! Piłka w bramce!', 110, 'M110 300 C350 100 650 500 870 300'],
  ['r-rower', 'Rowerem po puchar', 'tw-1f6b2', 'tw-1f3c6', 'rower', 'rower', '#8d939c', `Meta! Puchar dla ${KID.name === 'Leon' ? 'Leona' : 'Ciebie'}!`, 90, 'M70 300 C150 150 230 150 310 300 C390 450 470 450 550 300 C630 150 710 150 790 300 C840 390 880 380 910 330'],
  ['r-lyzwa', 'Łyżwa na lodzie', 'tw-26f8', 'tw-26c4', 'łyżwę', 'łyżwa', '#4fa3d9', 'Piękne kółka na lodzie!', 80, 'M70 420 C170 420 230 340 230 260 C230 170 140 170 140 260 C140 350 230 420 350 420 C450 420 510 340 510 260 C510 170 420 170 420 260 C420 350 510 420 630 420 C730 420 790 340 790 260 C790 170 700 170 700 260 C700 350 790 420 920 420']
].forEach(([id, name, mover, goal, who, whoN, road, name2, w, d]) => TRACES.push({ id, name, topic: 'Przygody', tag: 'przygoda', w, paths: [d], name2, ride: { mover, goal, who, whoN, road } }));
LEVELS.trace = TRACES.map((t) => Object.assign({ theme: 'czysty' }, t));

/* ---------- Cyfry i liczby: ślad + znaczenie (ilość, dziesiątki, jednostki) ---------- */
const UNITS = { 'zł': ['złoty', 'złote', 'złotych'], m: ['metr', 'metry', 'metrów'], cm: ['centymetr', 'centymetry', 'centymetrów'],
  kg: ['kilogram', 'kilogramy', 'kilogramów'], l: ['litr', 'litry', 'litrów'] };
const plForm = (n, f) => n === 1 ? f[0] : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? f[1] : f[2];
const DIGITS = [];
'0123456789'.split('').forEach((ch, i) => DIGITS.push(Object.assign({ id: 'r-cyfra-' + ch, name: 'Cyfra ' + ch, topic: 'Cyfry', tag: 'cyfra', qty: i, dino: i % 2 === 1,
  say: `Napisz cyfrę ${NUM_WORDS[i]}.` }, writePaths(ch))));
[[10], [12, 1], [15, 1], [17, 1], [20, 1]].forEach(([n, big]) => DIGITS.push(Object.assign({ id: 'c-liczba-' + n, name: 'Liczba ' + n, topic: 'Liczby', tag: 'liczba',
  qty: n, big: !!big, say: `Napisz liczbę ${NUM_WORDS[n]}. Najpierw ${NUM_WORDS[Math.floor(n / 10)]}, potem ${NUM_WORDS[n % 10]}.` }, writePaths(String(n)))));
/* Policz i napisz: po napisaniu liczymy obrazki z różnych tematów zamiast aut */
[[3, 'tw-1f34e', ['jabłko', 'jabłka', 'jabłek']], [4, 'tw-1f34c', ['banan', 'banany', 'bananów']], [5, 'tw-2b50', ['gwiazdka', 'gwiazdki', 'gwiazdek']],
  [6, 'tw-26bd', ['piłka', 'piłki', 'piłek']], [7, 'tw-1f337', ['tulipan', 'tulipany', 'tulipanów']], [8, 'tw-1f430', ['królik', 'króliki', 'królików']],
  [9, 'tw-1f41e', ['biedronka', 'biedronki', 'biedronek']], [14, 'tw-1f680', ['rakieta', 'rakiety', 'rakiet'], 1]].forEach(([n, pic, forms, big]) => DIGITS.push(Object.assign({
  id: 'c-licz-' + n, name: n + ' ' + plForm(n, forms), topic: 'Policz i napisz', tag: 'liczenie', qty: n, qtyPic: pic, qtyForms: forms, big: !!big,
  say: `Napisz ${n > 9 ? 'liczbę' : 'cyfrę'} ${NUM_WORDS[n]}. Potem policzymy ${forms[1]}.` }, writePaths(String(n)))));
[[5, 'zł', 'tw-1f366', 'Lody kosztują pięć złotych.'], [4, 'm', 'tw-1f697', 'Auto ma cztery metry długości.'], [2, 'kg', 'tw-1f382', 'Tort waży dwa kilogramy.'],
  [3, 'cm', 'tw-1f353', 'Truskawka ma trzy centymetry.'], [10, 'l', 'tw-1f420', 'W akwarium rybki jest dziesięć litrów wody.'],
  [12, 'm', 'tw-1f996', 'Tyranozaur miał dwanaście metrów długości!', 1],
  [5, 'm', 'tw-1f992', 'Żyrafa ma nawet pięć metrów wysokości!'], [4, 'kg', 'tw-1f349', 'Duży arbuz waży cztery kilogramy.'],
  [2, 'm', 'tw-1f33b', 'Słonecznik może urosnąć na dwa metry!'], [1, 'l', 'tw-1f95b', 'Karton mleka to jeden litr.']].forEach(([n, u, pic, fact, big]) => DIGITS.push(Object.assign({
  id: 'c-jedn-' + n + u, name: n + ' ' + u, topic: 'Jednostki', tag: UNITS[u][0], pic, word: n + ' ' + u, big: !!big, after: fact,
  say: `Napisz ${NUM_WORDS[n]} ${plForm(n, UNITS[u])}. Najpierw liczba, potem skrót.` }, writePaths(n + ' ' + u))));
LEVELS.digits = DIGITS.map((t) => Object.assign({ theme: 'czysty', demo: true }, t));

/* ---------- Litery i słowa: pismo szkolne (js/pismo.js), wielkie i małe litery ---------- */
const LETTERS = [];
/* Moje imię: litery bez powtórzeń, a potem całe imię. Imiona z js/imiona.js są łączone, pozostałe mają litery obok siebie. */
const MY = KID.name.split(/[ -]/)[0], MY_ID = (ch) => (MY === 'Leon' ? 'r-litera-' + ch.toUpperCase() : 'r-imie-' + ch);
[...MY].forEach((ch, i, all) => { if (PISMO[ch] && all.indexOf(ch) === i) LETTERS.push(Object.assign({ id: MY_ID(ch), name: 'Litera ' + ch, topic: 'Moje imię', tag: 'imię', dino: i % 2 === 1,
  say: `Napisz ${['pierwszą', 'drugą', 'trzecią', 'czwartą', 'piątą', 'szóstą', 'siódmą', 'ósmą', 'dziewiątą', 'dziesiątą', 'jedenastą', 'dwunastą', 'trzynastą', 'czternastą'][i]} literę swojego imienia.` + (i ? '' : ' Imiona zaczynamy wielką literą.') }, writeSchool(ch))); });
if (!PISMO[MY] && MY.length > 1 && [...MY].every((ch) => PISMO[ch])) {
  let x = 0; PISMO[MY] = [];
  [...MY].forEach((ch) => { const b = strokeBox(PISMO[ch]); PISMO[ch].forEach((d) => PISMO[MY].push(TPATH(d, x - b.x, 0, 1))); x += b.w + 110; });
}
if (PISMO[MY] && MY.length > 1) LETTERS.push(Object.assign({ id: MY === 'Leon' ? 'r-leon' : 'r-imie-cale-' + MY, name: MY, topic: 'Moje imię', tag: 'imię', name2: `Napisał${G('eś', 'aś')} swoje imię!`, say: `Napisz całe swoje imię, ${MY}.`, word: MY },
  MY === 'Leon' ? { syl: ['Le', 'on'] } : { after: `To Twoje imię, ${MY}!` }, writeSchool(MY)));
/* [litera, wyraz, obrazek, dla małych: która litera wyrazu (domyślnie pierwsza)]; mark = czerwona litera na podpisie */
[['a', 'auto', 'tw-1f697'], ['o', 'ośmiornica', 'tw-1f419'], ['i', 'lis', 'tw-1f98a', 1], ['t', 'traktor', 'tw-1f69c'], ['l', 'lody', 'tw-1f366'], ['m', 'motyl', 'tw-1f98b'], ['e', 'lew', 'tw-1f981', 1],
  ['k', 'kotek', 'tw-1f431'], ['d', 'delfin', 'tw-1f42c'], ['s', 'słoń', 'tw-1f418'], ['y', 'motyl', 'tw-1f98b', 3], ['b', 'babeczka', 'tw-1f9c1'], ['u', 'ufo', 'tw-1f6f8'], ['r', 'rakieta', 'tw-1f680'],
  ['w', 'wiewiórka', 'tw-1f43f'], ['p', 'piesek', 'tw-1f436'], ['n', 'nosorożec', 'tw-1f98f'], ['z', 'zamek', 'tw-1f3f0'], ['j', 'jabłko', 'tw-1f34e'], ['g', 'gruszka', 'tw-1f350'], ['c', 'słońce', 'tw-1f31e', 4],
  ['ł', 'łyżwa', 'tw-26f8'], ['f', 'delfin', 'tw-1f42c', 3], ['h', 'helikopter', 'tw-1f681']].forEach(([ch, w, pic, mark], i) => LETTERS.push(Object.assign({
  id: 'l-mala-' + ch, name: `${ch} jak ${w}`, topic: 'Małe litery', tag: 'mała litera', pic, word: w, label: w, mark: mark || 0, dino: i % 2 === 1,
  say: `Mała litera. Posłuchaj: ${w}. ` + (mark ? `Napisz czerwoną literę ze słowa ${w}.` : `Napisz pierwszą literę słowa ${w}.`) }, mark ? { after: `${w.charAt(0).toUpperCase()}${w.slice(1)}! Ta litera jest w środku słowa.` } : { sound: ch }, writeSchool(ch))));
[['A', 'auto', 'tw-1f697'], ['T', 'traktor', 'tw-1f69c'], ['K', 'kotek', 'tw-1f431'], ['M', 'motyl', 'tw-1f98b'], ['S', 'słoń', 'tw-1f418'],
  ['R', 'rakieta', 'tw-1f680'], ['P', 'piesek', 'tw-1f436'], ['D', 'delfin', 'tw-1f42c'], ['N', 'nosorożec', 'tw-1f98f'],
  ['W', 'wiewiórka', 'tw-1f43f'], ['U', 'ufo', 'tw-1f6f8'], ['L', 'lew', 'tw-1f981'], ['O', 'ośmiornica', 'tw-1f419'], ['J', 'jabłko', 'tw-1f34e'], ['B', 'babeczka', 'tw-1f9c1'], ['Z', 'zamek', 'tw-1f3f0'],
  ['G', 'gruszka', 'tw-1f350'], ['H', 'helikopter', 'tw-1f681'], ['Ł', 'łyżwa', 'tw-26f8']].forEach(([ch, w, pic], i) => LETTERS.push(Object.assign({
  id: 'l-gloska-' + ch, name: `${ch} jak ${w}`, topic: 'Wielkie litery', tag: 'wielka litera', pic, word: ch + w.slice(1), label: w, mark: 0, sound: ch.toLowerCase(), dino: i % 2 === 1,
  say: `Wielka litera. Posłuchaj: ${w}. Napisz pierwszą literę słowa ${w}.` }, writeSchool(ch))));
/* na te litery nie ma obrazka, więc są imiona: je zawsze piszemy wielką literą */
[['E', 'Ewa'], ['I', 'Iga'], ['F', 'Filip'], ['C', 'Celina']].forEach(([ch, w], i) => LETTERS.push(Object.assign({
  id: 'l-gloska-' + ch, name: `${ch} jak ${w}`, topic: 'Wielkie litery', tag: 'wielka litera', word: w, label: w, mark: 0, dino: i % 2 === 1,
  say: `Wielka litera. Posłuchaj: ${w}. Napisz pierwszą literę imienia ${w}.`, after: `${w}! Imiona piszemy wielką literą.` }, writeSchool(ch))));
[['kot', 'tw-1f431', ['kot']], ['lew', 'tw-1f981', ['lew']], ['lis', 'tw-1f98a', ['lis']], ['auto', 'tw-1f697', ['au', 'to']],
  ['sowa', 'tw-1f989', ['so', 'wa']], ['smok', 'tw-1f409', ['smok']], ['tort', 'tw-1f382', ['tort']],
  ['dino', 'stego1', ['di', 'no']], ['pies', 'tw-1f436', ['pies']], ['ser', 'tw-1f9c0', ['ser']],
  ['kiwi', 'tw-1f95d', ['ki', 'wi']], ['ananas', 'tw-1f34d', ['a', 'na', 'nas']], ['rower', 'tw-1f6b2', ['ro', 'wer']],
  ['medal', 'tw-1f3c5', ['me', 'dal']], ['mleko', 'tw-1f95b', ['mle', 'ko']], ['kosmos', 'tw-1fa90', ['kos', 'mos']]].forEach(([w, pic, syl]) => LETTERS.push(Object.assign({
  id: 'l-slowo-' + w, name: w, topic: 'Słowa', tag: 'słowo', pic, word: w, syl,
  say: `Napisz słowo ${w}. Litera po literze, od zielonej kropki.` }, writeSchool(w))));
/* Polskie znaki: najpierw litera, na końcu ogonek, kreseczka albo kropka; potem słowa z nimi */
[['ą', 'pączek', 'tw-1f369', 1, 'z ogonkiem'], ['ę', 'tęcza', 'tw-1f308', 1, 'z ogonkiem'], ['ó', 'królik', 'tw-1f430', 2, 'z kreseczką'], ['ś', 'ślimak', 'tw-1f40c', 0, 'z kreseczką'],
  ['ż', 'żaba', 'tw-1f438', 0, 'z kropką'], ['ń', 'słoń', 'tw-1f418', 3, 'z kreseczką'], ['ć', 'liść', 'tw-1f343', 3, 'z kreseczką'], ['ź', 'łódź', 'tw-26f5', 3, 'z kreseczką']].forEach(([ch, w, pic, mark, sign], i) => LETTERS.push(Object.assign({
  id: 'l-znak-' + ch, name: `${ch} jak ${w}`, topic: 'Polskie znaki', tag: sign, pic, word: w, label: w, mark, dino: i % 2 === 1,
  say: `Litera ${sign}. Posłuchaj: ${w}. ` + (mark ? `Napisz czerwoną literę ze słowa ${w}.` : `Napisz pierwszą literę słowa ${w}.`) },
  mark ? { after: `${w.charAt(0).toUpperCase()}${w.slice(1)}! Ta litera jest ${mark === w.length - 1 ? 'na końcu' : 'w środku'} słowa.` } : { sound: ch }, writeSchool(ch))));
[['miś', 'tw-1f43b', ['miś']], ['żaba', 'tw-1f438', ['ża', 'ba']], ['słoń', 'tw-1f418', ['słoń']], ['żółw', 'tw-1f422', ['żółw']], ['tęcza', 'tw-1f308', ['tę', 'cza']], ['pączek', 'tw-1f369', ['pą', 'czek']]].forEach(([w, pic, syl]) => LETTERS.push(Object.assign({
  id: 'l-slowo-' + w, name: w, topic: 'Polskie znaki', tag: 'słowo', pic, word: w, syl,
  say: `Napisz słowo ${w}. Litera po literze, od zielonej kropki.` }, writeSchool(w))));
LEVELS.letters = LETTERS.map((t) => Object.assign({ theme: 'czysty', demo: true }, t));

/* ---------- Słuchaj i maluj ---------- */
/* Słowa do zabawy w głoski: obrazek Twemoji → [słowo, pierwsza głoska, sylaby]. */
const WORDS = {
  'tw-1f418': ['słoń', 's', 'słoń'], 'tw-1f989': ['sowa', 's', 'so-wa'], 'tw-1f31e': ['słońce', 's', 'słoń-ce'], 'tw-1f6a2': ['statek', 's', 'sta-tek'],
  'tw-2708': ['samolot', 's', 'sa-mo-lot'], 'tw-1f409': ['smok', 's', 'smok'],
  'tw-1f382': ['tort', 't', 'tort'], 'tw-1f69c': ['traktor', 't', 'trak-tor'], 'tw-1f308': ['tęcza', 't', 'tę-cza'], 'tw-1f353': ['truskawka', 't', 'trus-kaw-ka'],
  'tw-1f996': ['tyranozaur', 't', ''],
  'tw-1f431': ['kotek', 'k', 'ko-tek'], 'tw-1f980': ['krab', 'k', 'krab'], 'tw-1f451': ['korona', 'k', 'ko-ro-na'], 'tw-1f40a': ['krokodyl', 'k', 'kro-ko-dyl'],
  'tw-1f981': ['lew', 'l', 'lew'], 'tw-1f98a': ['lis', 'l', 'lis'], 'tw-1f366': ['lody', 'l', 'lo-dy'], 'tw-1f682': ['lokomotywa', 'l', 'lo-ko-mo-ty-wa'],
  'tw-1f988': ['rekin', 'r', 're-kin'], 'tw-1f420': ['rybka', 'r', 'ryb-ka'], 'tw-1f680': ['rakieta', 'r', 'ra-kie-ta'], 'tw-1f916': ['robot', 'r', 'ro-bot'],
  'tw-1f693': ['radiowóz', 'r', ''],
  'tw-1f436': ['piesek', 'p', 'pie-sek'], 'tw-1f427': ['pingwin', 'p', 'ping-win'], 'tw-1f369': ['pączek', 'p', 'pą-czek'], 'tw-1f334': ['palma', 'p', 'pal-ma'],
  'tw-1f355': ['pizza', 'p', 'piz-za'], 'tw-1fa90': ['planeta', 'p', 'pla-ne-ta'], 'tw-26bd': ['piłka', 'p', 'pił-ka'],
  'tw-1f98b': ['motyl', 'm', 'mo-tyl'], 'tw-1f438': ['żaba', 'ż', 'ża-ba'], 'tw-1f422': ['żółw', 'ż', 'żółw'], 'tw-26f5': ['żaglówka', 'ż', 'żag-lów-ka'],
  'tw-1f697': ['auto', 'a', ''], 'tw-1f68c': ['autobus', 'a', ''], 'tw-1f419': ['ośmiornica', 'o', 'oś-mior-ni-ca'],
  'tw-1f3f0': ['zamek', 'z', 'za-mek'], 'tw-1f995': ['zauropod', 'z', ''],
  'tw-1f3ce': ['bolid', 'b', 'bo-lid'], 'tw-1f41e': ['biedronka', 'b', 'bie-dron-ka'], 'tw-1f9c1': ['babeczka', 'b', 'ba-becz-ka'],
  'tw-1f692': ['wóz strażacki', 'w', ''], 'tw-1f433': ['wieloryb', 'w', 'wie-lo-ryb'], 'tw-1f30b': ['wulkan', 'w', 'wul-kan'],
  'tw-1f6f8': ['ufo', 'u', 'u-fo'], 'tw-1f47d': ['ufoludek', 'u', 'u-fo-lu-dek'],
  'tw-1f984': ['jednorożec', 'j', 'jed-no-ro-żec'], 'tw-1f681': ['helikopter', 'h', 'he-li-kop-ter'], 'tw-1f344': ['grzybek', 'g', 'grzy-bek'],
  /* zwierzęta */
  'tw-1f42f': ['tygrys', 't', 'ty-grys'], 'tw-1f435': ['małpka', 'm', 'małp-ka'], 'tw-1f992': ['żyrafa', 'ż', 'ży-ra-fa'], 'tw-1f430': ['królik', 'k', 'kró-lik'],
  'tw-1f43b': ['miś', 'm', 'miś'], 'tw-1f43c': ['panda', 'p', 'pan-da'], 'tw-1f42e': ['krowa', 'k', 'kro-wa'], 'tw-1f437': ['świnka', 'ś', 'świn-ka'],
  'tw-1f42d': ['myszka', 'm', 'mysz-ka'], 'tw-1f43f': ['wiewiórka', 'w', 'wie-wiór-ka'], 'tw-1f98f': ['nosorożec', 'n', 'no-so-ro-żec'], 'tw-1f42c': ['delfin', 'd', 'del-fin'],
  /* kosmos */
  'tw-1f319': ['księżyc', 'k', 'księ-życ'], 'tw-2b50': ['gwiazdka', 'g', 'gwiazd-ka'], 'tw-2604': ['kometa', 'k', 'ko-me-ta'], 'tw-1f6f0': ['satelita', 's', 'sa-te-li-ta'],
  'tw-1f30d': ['Ziemia', 'ź', 'zie-mia'], 'tw-1f52d': ['teleskop', 't', 'te-les-kop'], 'tw-1f320': ['spadająca gwiazda', 's', ''],
  /* jedzenie */
  'tw-1f34e': ['jabłko', 'j', 'jabł-ko'], 'tw-1f34c': ['banan', 'b', 'ba-nan'], 'tw-1f349': ['arbuz', 'a', 'ar-buz'], 'tw-1f955': ['marchewka', 'm', 'mar-chew-ka'],
  'tw-1f350': ['gruszka', 'g', 'grusz-ka'], 'tw-1f347': ['winogrona', 'w', 'wi-no-gro-na'], 'tw-1f354': ['hamburger', 'h', 'ham-bur-ger'], 'tw-1f966': ['brokuł', 'b', 'bro-kuł'],
  'tw-1f352': ['wiśnie', 'w', 'wiś-nie'], 'tw-1f34d': ['ananas', 'a', 'a-na-nas'], 'tw-1f95d': ['kiwi', 'k', 'ki-wi'], 'tw-1f9c0': ['ser', 's', 'ser'],
  'tw-1f95b': ['mleko', 'm', 'mle-ko'], 'tw-1f33d': ['kukurydza', 'k', 'ku-ku-ry-dza'],
  /* przyroda */
  'tw-1f33b': ['słonecznik', 's', 'sło-necz-nik'], 'tw-1f333': ['drzewo', 'd', 'drze-wo'], 'tw-1f332': ['choinka', 'h', 'cho-in-ka'], 'tw-1f337': ['tulipan', 't', 'tu-li-pan'],
  'tw-1f335': ['kaktus', 'k', 'kak-tus'], 'tw-26c4': ['bałwan', 'b', 'bał-wan'], 'tw-1f40c': ['ślimak', 'ś', 'śli-mak'], 'tw-1f343': ['liście', 'l', 'liś-cie'],
  'tw-1f338': ['kwiatek', 'k', 'kwia-tek'],
  /* sport */
  'tw-1f3be': ['piłka tenisowa', 'p', ''], 'tw-1f3d0': ['piłka do siatkówki', 'p', ''], 'tw-1f3c6': ['puchar', 'p', 'pu-char'], 'tw-1f947': ['złoty medal', 'z', ''],
  'tw-1f3c5': ['medal', 'm', 'me-dal'], 'tw-1f6b2': ['rower', 'r', 'ro-wer'], 'tw-1f6f9': ['deskorolka', 'd', 'des-ko-rol-ka'], 'tw-1f945': ['bramka', 'b', 'bram-ka'],
  'tw-1f3d3': ['ping-pong', 'p', ''], 'tw-1f6f7': ['sanki', 's', 'san-ki'], 'tw-26f8': ['łyżwa', 'ł', 'łyż-wa']
};
/* id obrazka po słowie, żeby poziomy dało się czytać */
const WID = (w) => Object.keys(WORDS).find((id) => WORDS[id][0] === w);
const Ws = (s) => s.split(',').map((w) => WID(w.trim()));
const LISTEN = [
  { id: 's-auto', name: 'Auto', topic: 'Jedno polecenie', kind: 'say', scheme: 'auto1', palette: ['red', 'yellow', 'sky', 'black', 'green', 'blue'],
    tasks: [{ p: 'body', c: 'green' }, { p: 'windows', c: 'sky' }, { p: 'wheels', c: 'black' }, { p: 'stripe', c: 'yellow' }, { p: 'hubs', c: 'red' }] },
  { id: 's-stego', name: 'Stegozaur', topic: 'Jedno polecenie', kind: 'say', scheme: 'stego1', palette: ['green', 'yellow', 'orange', 'blue', 'purple', 'red'],
    tasks: [{ p: 'body', c: 'blue' }, { p: 'plates', c: 'red' }, { p: 'belly', c: 'yellow' }, { p: 'egg', c: 'green' }, { p: 'spots', c: 'purple' }] },
  { id: 's-truck', name: 'Ciężarówka', topic: 'Dwa polecenia naraz', kind: 'say', per: 2, scheme: 'truck1', palette: ['blue', 'yellow', 'red', 'sky', 'black', 'green', 'orange'],
    tasks: [{ p: 'cargo', c: 'orange' }, { p: 'cab', c: 'blue' }, { p: 'band', c: 'yellow' }, { p: 'window', c: 'sky' }, { p: 'wheels', c: 'black' }, { p: 'hubs', c: 'red' }] },
  { id: 's-diplo', name: 'Diplodok', topic: 'Dwa polecenia naraz', kind: 'say', per: 2, scheme: 'diplo1', palette: ['yellow', 'green', 'red', 'orange', 'brown', 'purple'],
    tasks: [{ p: 'sun', c: 'yellow' }, { p: 'body', c: 'purple' }, { p: 'tail', c: 'green' }, { p: 'belly', c: 'orange' }] },
  { id: 's-truck-gdzie', name: 'Ciężarówka', topic: 'Gdzie to jest?', kind: 'say', scheme: 'truck1', palette: ['blue', 'yellow', 'red', 'sky', 'black', 'green'],
    tasks: [{ p: 'wheels', c: 'black', say: 'Pomaluj na czarno to, co jest pod ciężarówką.' },
      { p: 'cargo', c: 'green', say: 'Pomaluj na zielono to, co jest za kabiną, z tyłu ciężarówki.' },
      { p: 'cab', c: 'red', say: 'Pomaluj na czerwono to, co jest z przodu ciężarówki.' },
      { p: 'band', c: 'yellow', say: 'Pomaluj na żółto pas, który jest na środku skrzyni.' },
      { p: 'window', c: 'sky', say: 'Pomaluj na jasnoniebiesko to, co jest w kabinie, nad kołem.' }] },
  { id: 's-diplo-gdzie', name: 'Diplodok', topic: 'Gdzie to jest?', kind: 'say', scheme: 'diplo1', palette: ['yellow', 'green', 'blue', 'orange', 'brown', 'red'],
    tasks: [{ p: 'sun', c: 'yellow', say: 'Pomaluj na żółto to, co świeci na niebie, nad ogonem.' },
      { p: 'tail', c: 'brown', say: 'Pomaluj na brązowo to, co jest z tyłu dinozaura.' },
      { p: 'belly', c: 'orange', say: 'Pomaluj na pomarańczowo to, co jest na dole, między nogami.' },
      { p: 'body', c: 'green', say: 'Pomaluj na zielono to, co zostało: szyję, głowę i nogi.' }] },

  /* --- Głoski: pierwsza głoska jak w słowie wzorcowym --- */
  { id: 's-gloska-1', name: 'Pierwsza głoska', topic: 'Głoski', kind: 'sound', palette: ['green', 'yellow', 'blue', 'red'],
    rounds: [
      { s: 't', ref: 'tata', c: 'green', cards: ['tw-1f382', 'tw-1f98a', 'tw-1f69c', 'tw-1f989', 'tw-1f308', 'tw-1f420'] },
      { s: 'l', ref: 'lampa', c: 'yellow', cards: ['tw-1f981', 'tw-1f431', 'tw-1f366', 'tw-1f916', 'tw-1f418', 'tw-1f98a'] },
      { s: 'r', ref: 'rower', c: 'blue', cards: ['tw-1f988', 'tw-1f98b', 'tw-1f680', 'tw-1f382', 'tw-1f916', 'tw-1f438'] }] },
  { id: 's-gloska-2', name: 'Pierwsza głoska', topic: 'Głoski', kind: 'sound', palette: ['blue', 'red', 'orange', 'green'],
    rounds: [
      { s: 's', ref: 'sok', c: 'blue', cards: ['tw-1f418', 'tw-1f989', 'tw-1f98a', 'tw-1f980', 'tw-1f6a2', 'tw-1f369'] },
      { s: 'k', ref: 'kura', c: 'red', cards: ['tw-1f980', 'tw-1f451', 'tw-1f981', 'tw-1f436', 'tw-1f431', 'tw-1f382'] },
      { s: 'p', ref: 'pomidor', c: 'orange', cards: ['tw-1f436', 'tw-1f427', 'tw-1f366', 'tw-1f420', 'tw-1f334', 'tw-1f916'] }] },
  { id: 's-gloska-3', name: 'Nowe głoski', topic: 'Głoski', kind: 'sound', palette: ['red', 'blue', 'green', 'yellow'],
    rounds: [
      { s: 'b', ref: 'banan', c: 'red', cards: Ws('bolid, lis, biedronka, rekin, babeczka, kotek') },
      { s: 'w', ref: 'woda', c: 'blue', cards: Ws('wieloryb, piesek, wulkan, tort, wóz strażacki, sowa') },
      { s: 'ż', ref: 'żyrafa', c: 'green', cards: Ws('żaba, motyl, żółw, lody, żaglówka, krab') }] },
  { id: 's-gloska-4', name: 'A, U, O', topic: 'Głoski', kind: 'sound', tag: 'samogłoski', palette: ['yellow', 'purple', 'orange', 'blue'],
    rounds: [
      { s: 'a', ref: 'arbuz', c: 'yellow', cards: Ws('auto, rybka, autobus, lew, pingwin, statek') },
      { s: 'u', ref: 'ul', c: 'purple', cards: Ws('ufo, kotek, palma, ufoludek, smok, tęcza') },
      { s: 'o', ref: 'oko', c: 'orange', cards: Ws('ośmiornica, robot, lis, żaba, korona, piesek') }] },
  { id: 's-gloska-6', name: 'W zoo', topic: 'Głoski', kind: 'sound', tag: 'zwierzęta', palette: ['red', 'blue', 'green', 'yellow'],
    rounds: [
      { s: 'm', ref: 'mama', c: 'red', cards: Ws('małpka, panda, miś, krowa, myszka, tygrys') },
      { s: 'k', ref: 'kura', c: 'blue', cards: Ws('królik, delfin, krowa, świnka, kotek, żyrafa') },
      { s: 'p', ref: 'pomidor', c: 'green', cards: Ws('panda, nosorożec, piesek, wiewiórka, pingwin, lew') }] },
  { id: 's-gloska-7', name: 'Na talerzu', topic: 'Głoski', kind: 'sound', tag: 'jedzenie', palette: ['orange', 'green', 'red', 'purple'],
    rounds: [
      { s: 'b', ref: 'balon', c: 'orange', cards: Ws('banan, kiwi, brokuł, ser, babeczka, mleko') },
      { s: 'k', ref: 'kura', c: 'green', cards: Ws('kiwi, arbuz, kukurydza, gruszka, jabłko, tort') },
      { s: 'm', ref: 'mama', c: 'red', cards: Ws('marchewka, pizza, mleko, wiśnie, hamburger, lody') }] },
  { id: 's-gloska-8', name: 'Kosmos i sport', topic: 'Głoski', kind: 'sound', tag: 'kosmos i sport', palette: ['blue', 'yellow', 'red', 'green'],
    rounds: [
      { s: 's', ref: 'sok', c: 'blue', cards: Ws('satelita, puchar, sanki, kometa, ser, medal') },
      { s: 'p', ref: 'pomidor', c: 'yellow', cards: Ws('puchar, rower, planeta, księżyc, piłka, bramka') },
      { s: 't', ref: 'tata', c: 'red', cards: Ws('teleskop, łyżwa, tulipan, deskorolka, tygrys, rakieta') }] },
  { id: 's-gloska-5', name: 'S, Z czy Ż?', topic: 'Głoski', kind: 'sound', tag: 'podobne głoski', palette: ['blue', 'green', 'red', 'yellow'],
    rounds: [
      { s: 's', ref: 'sok', c: 'blue', cards: Ws('słoń, zamek, sowa, żaba, smok, żółw') },
      { s: 'z', ref: 'zupa', c: 'green', cards: Ws('zamek, sowa, żaba, zauropod, statek, żółw') },
      { s: 'ż', ref: 'żyrafa', c: 'red', cards: Ws('żaba, słoń, żółw, zamek, żaglówka, zauropod') }] },

  /* --- Dwie głoski naraz: każda karta ma swój kolor --- */
  { id: 's-dwie-1', name: 'Dwa kolory', topic: 'Dwie głoski naraz', kind: 'sound', tag: 'sortowanie', palette: ['blue', 'red', 'yellow', 'green'],
    rounds: [
      { t: [{ s: 's', ref: 'sok', c: 'blue' }, { s: 'k', ref: 'kura', c: 'red' }], cards: Ws('słoń, kotek, sowa, krab, statek, korona') },
      { t: [{ s: 't', ref: 'tata', c: 'green' }, { s: 'l', ref: 'lampa', c: 'yellow' }], cards: Ws('tort, lew, traktor, lis, tęcza, lody') },
      { t: [{ s: 'p', ref: 'pomidor', c: 'red' }, { s: 'r', ref: 'rower', c: 'blue' }], cards: Ws('piesek, rekin, pingwin, rakieta, palma, robot') }] },
  { id: 's-dwie-2', name: 'Trudniejsze pary', topic: 'Dwie głoski naraz', kind: 'sound', tag: 'sortowanie', palette: ['green', 'blue', 'red', 'yellow'],
    rounds: [
      { t: [{ s: 's', ref: 'sok', c: 'blue' }, { s: 'ż', ref: 'żyrafa', c: 'green' }], cards: Ws('smok, żaba, samolot, żółw, słońce, żaglówka') },
      { t: [{ s: 'b', ref: 'banan', c: 'red' }, { s: 'p', ref: 'pomidor', c: 'yellow' }], cards: Ws('bolid, pizza, biedronka, planeta, babeczka, piłka') },
      { t: [{ s: 'w', ref: 'woda', c: 'blue' }, { s: 'l', ref: 'lampa', c: 'green' }], cards: Ws('wieloryb, lokomotywa, wulkan, lew, wóz strażacki, lis') }] },

  { id: 's-dwie-3', name: 'Owoce i warzywa', topic: 'Dwie głoski naraz', kind: 'sound', tag: 'sortowanie', palette: ['orange', 'green', 'yellow', 'purple'],
    rounds: [
      { t: [{ s: 'm', ref: 'mama', c: 'orange' }, { s: 'k', ref: 'kura', c: 'green' }], cards: Ws('marchewka, kiwi, mleko, kukurydza, myszka, kaktus') },
      { t: [{ s: 'b', ref: 'balon', c: 'yellow' }, { s: 'g', ref: 'góra', c: 'purple' }], cards: Ws('brokuł, gruszka, bałwan, gwiazdka, bramka, grzybek') },
      { t: [{ s: 'w', ref: 'woda', c: 'green' }, { s: 'ś', ref: 'śnieg', c: 'orange' }], cards: Ws('wiśnie, świnka, winogrona, ślimak, wiewiórka, wulkan') }] },

  /* --- Co nie pasuje? Trzy obrazki zaczynają się tak samo, jeden inaczej --- */
  { id: 's-odd-1', name: 'Co nie pasuje?', topic: 'Co nie pasuje?', kind: 'sound', odd: true, tag: 'jeden inny', palette: ['red', 'blue', 'yellow', 'green'],
    rounds: [
      { c: 'red', cards: Ws('słoń, sowa, kotek, smok') },
      { c: 'blue', cards: Ws('rekin, lis, rakieta, robot') },
      { c: 'yellow', cards: Ws('tort, tęcza, piesek, traktor') },
      { c: 'green', cards: Ws('żaba, lody, lew, lis') }] },
  { id: 's-odd-2', name: 'Uważne ucho', topic: 'Co nie pasuje?', kind: 'sound', odd: true, tag: 'jeden inny', palette: ['purple', 'orange', 'green', 'red'],
    rounds: [
      { c: 'purple', cards: Ws('żaba, żółw, zamek, żaglówka') },
      { c: 'orange', cards: Ws('piesek, bolid, pingwin, palma') },
      { c: 'green', cards: Ws('krab, korona, kotek, grzybek') },
      { c: 'red', cards: Ws('wulkan, wieloryb, motyl, wóz strażacki') }] },
  { id: 's-odd-3', name: 'Zoo, kosmos, sport', topic: 'Co nie pasuje?', kind: 'sound', odd: true, tag: 'jeden inny', palette: ['red', 'blue', 'yellow', 'green'],
    rounds: [
      { c: 'red', cards: Ws('tygrys, tulipan, teleskop, panda') },
      { c: 'blue', cards: Ws('medal, mleko, małpka, rower') },
      { c: 'yellow', cards: Ws('sanki, ser, satelita, bałwan') },
      { c: 'green', cards: Ws('kiwi, kaktus, królik, delfin') }] },

  /* --- Sylaby: ile razy klaśniesz? --- */
  { id: 's-syl-1', name: 'Klaszczemy', topic: 'Sylaby', kind: 'syll', tag: 'sylaby', words: Ws('lis, sowa, rakieta, tort, palma, samolot') },
  { id: 's-syl-2', name: 'Długie słowa', topic: 'Sylaby', kind: 'syll', tag: 'sylaby', words: Ws('krokodyl, smok, helikopter, motyl, biedronka, ośmiornica') },
  { id: 's-syl-3', name: 'Owoce i warzywa', topic: 'Sylaby', kind: 'syll', tag: 'sylaby', words: Ws('ser, banan, winogrona, gruszka, marchewka, kiwi') },
  { id: 's-syl-4', name: 'Zoo i sport', topic: 'Sylaby', kind: 'syll', tag: 'sylaby', words: Ws('miś, puchar, nosorożec, żyrafa, panda, deskorolka') },
  { id: 's-syl-5', name: 'Kosmos i przyroda', topic: 'Sylaby', kind: 'syll', tag: 'sylaby', words: Ws('kometa, ślimak, satelita, księżyc, tulipan, choinka') },

  /* --- Mieszanie farb --- */
  { id: 's-mix-stego', name: 'Stegozaur', topic: 'Mieszanie farb', kind: 'mix', scheme: 'stego1',
    tasks: [{ p: 'body', c: 'green' }, { p: 'plates', c: 'orange' }, { p: 'belly', c: 'pink' }, { p: 'egg', c: 'sky' }] },
  { id: 's-mix-auto', name: 'Auto', topic: 'Mieszanie farb', kind: 'mix', scheme: 'auto1',
    tasks: [{ p: 'body', c: 'purple' }, { p: 'windows', c: 'sky' }, { p: 'stripe', c: 'orange' }, { p: 'wheels', c: 'grey' }] },
  { id: 's-mix-truck', name: 'Ciężarówka', topic: 'Mieszanie farb', kind: 'mix', scheme: 'truck1',
    tasks: [{ p: 'cargo', c: 'green' }, { p: 'cab', c: 'orange' }, { p: 'band', c: 'pink' }, { p: 'window', c: 'sky' }, { p: 'wheels', c: 'grey' }] },
  { id: 's-mix-diplo', name: 'Diplodok', topic: 'Mieszanie farb', kind: 'mix', scheme: 'diplo1',
    tasks: [{ p: 'sun', c: 'orange' }, { p: 'body', c: 'green' }, { p: 'tail', c: 'purple' }, { p: 'belly', c: 'pink' }] },
  { id: 's-co-wyjdzie', name: 'Co wyjdzie?', topic: 'Zgadnij kolor', kind: 'guess', tag: 'zgadywanie', dots: ['red', 'yellow', 'orange'],
    rounds: [{ a: 'red', b: 'yellow' }, { a: 'blue', b: 'yellow' }, { a: 'red', b: 'blue' }, { a: 'red', b: 'white' }, { a: 'black', b: 'white' }] },
  { id: 's-z-czego', name: 'Z czego to?', topic: 'Zgadnij kolor', kind: 'guess', tag: 'przepis na kolor', dots: ['blue', 'yellow', 'green'],
    rounds: [{ r: 'orange' }, { r: 'green' }, { r: 'purple' }, { r: 'pink' }, { r: 'grey' }, { r: 'sky' }] },
  { id: 's-mix-race', name: 'Wyścigówka', topic: 'Jasne i ciemne', kind: 'mix', scheme: 'race1',
    tasks: [{ p: 'body', c: 'darkred' }, { p: 'spoiler', c: 'navy' }, { p: 'windows', c: 'sky' }, { p: 'disc', c: 'pink' }, { p: 'wheels', c: 'grey' }] },
  { id: 's-mix-stego2', name: 'Stegozaur nocą', topic: 'Jasne i ciemne', kind: 'mix', scheme: 'stego2',
    tasks: [{ p: 'body', c: 'darkgreen' }, { p: 'plates', c: 'darkred' }, { p: 'belly', c: 'pink' }, { p: 'egg', c: 'sky' }, { p: 'spots', c: 'navy' }] },
  { id: 's-lab-1', name: 'Pracownia: tęcza', topic: 'Pracownia kolorów', kind: 'lab', tag: 'odkrywanie', targets: ['orange', 'green', 'purple'] },
  { id: 's-lab-2', name: 'Pracownia: jasne', topic: 'Pracownia kolorów', kind: 'lab', tag: 'odkrywanie', targets: ['pink', 'sky', 'grey', 'orange'] },
  { id: 's-lab-3', name: 'Pracownia: ciemne', topic: 'Pracownia kolorów', kind: 'lab', tag: 'odkrywanie', targets: ['darkred', 'navy', 'darkgreen', 'grey'] },
  { id: 's-lab-4', name: 'Trzy farby', topic: 'Pracownia kolorów', kind: 'lab', tag: 'trzy krople', three: true, targets: ['brown', 'green', 'purple', 'orange', 'pink'] },
  { id: 's-mix-brown', name: 'Brązowy diplodok', topic: 'Pracownia kolorów', kind: 'mix', three: true, scheme: 'diplo2',
    tasks: [{ p: 'body', c: 'brown' }, { p: 'tail', c: 'darkgreen' }, { p: 'belly', c: 'orange' }, { p: 'sun', c: 'pink' }] }
];
LEVELS.listen = LISTEN.map((l) => Object.assign({ theme: 'dzungla' }, l));

/* ---------- Rytmy i liczenie ---------- */
const COUNT_COLORS = ['red', 'blue', 'yellow', 'green'];
/* Pięć zabaw (topic), w każdej kroki od łatwego do trudnego: step 1–6 to kropki na kaflu. Silnik: js/liczenie.js.
   Stare identyfikatory poziomów zostały, żeby nie przepadły zdobyte gwiazdki. */
LEVELS.count = [
  /* parking na dziesięć miejsc: liczenie, sortowanie, dodawanie, odejmowanie, dopełnianie do 10 */
  { id: 'l-park5', name: 'Policz do 5', topic: 'Parking', board: 'park', step: 1, max: 5 },
  { id: 'l-park10', name: 'Policz do 10', topic: 'Parking', board: 'park', step: 2, diff: 2, max: 10 },
  { id: 'l-duze-male', name: 'Duże i małe', topic: 'Parking', board: 'park', step: 2, sort: 'size' },
  { id: 'l-dwie-cechy', name: 'Dwie cechy', topic: 'Parking', board: 'park', step: 3, sort: 'two' },
  { id: 'l-przyjechaly', name: 'Przyjechały', topic: 'Parking', board: 'plus', step: 4, max: 10 },
  { id: 'l-odjechaly', name: 'Odjechały', topic: 'Parking', board: 'minus', step: 5, max: 10 },
  { id: 'l-brakuje', name: 'Ile brakuje?', topic: 'Parking', board: 'lack', step: 6, max: 10 },
  { id: 'l-park20', name: 'Policz do 15', topic: 'Parking', board: 'park', step: 6, max: 15, big: true },
  /* wyścig z dinozaurem po torze z liczbami. ask: 'land' = pokaż, gdzie staniesz; 'left' = ile pól do mety */
  { id: 'l-tor5', name: 'Tor do 5', topic: 'Wyścig z dinozaurem', board: 'race', step: 1, len: 5, wheel: 2, races: 2 },
  { id: 'l-tor10', name: 'Tor do 10', topic: 'Wyścig z dinozaurem', board: 'race', step: 2, diff: 2, len: 10, wheel: 2 },
  { id: 'l-tor-kolo', name: 'Gdzie staniesz?', topic: 'Wyścig z dinozaurem', board: 'race', step: 3, len: 10, wheel: 3, ask: 'land' },
  { id: 'l-tor-meta', name: 'Ile do mety?', topic: 'Wyścig z dinozaurem', board: 'race', step: 4, len: 10, wheel: 3, ask: 'left' },
  { id: 'l-tor15', name: 'Tor do 15', topic: 'Wyścig z dinozaurem', board: 'race', step: 5, len: 15, wheel: 3, ask: 'land', big: true },
  { id: 'l-tor20', name: 'Tor do 20', topic: 'Wyścig z dinozaurem', board: 'race', step: 6, len: 20, wheel: 4, ask: 'land', big: true },
  /* brama otwiera się na chwilę: ile było aut? set: luz = gdziekolwiek, dice = jak na kostce, ten = rzędy po pięć, two = dwa garaże */
  { id: 'l-garaz3', name: 'Do trzech', topic: 'Co w garażu?', board: 'peek', step: 1, min: 1, max: 3, set: 'luz' },
  { id: 'l-garaz-kostka', name: 'Jak na kostce', topic: 'Co w garażu?', board: 'peek', step: 2, min: 2, max: 6, set: 'dice' },
  { id: 'l-garaz6', name: 'Do sześciu', topic: 'Co w garażu?', board: 'peek', step: 3, min: 3, max: 6, set: 'luz' },
  { id: 'l-garaz-piec', name: 'Pięć i jeszcze', topic: 'Co w garażu?', board: 'peek', step: 4, min: 5, max: 9, set: 'ten' },
  { id: 'l-garaz10', name: 'Do dziesięciu', topic: 'Co w garażu?', board: 'peek', step: 5, min: 4, max: 10, set: 'ten' },
  { id: 'l-garaz-dwa', name: 'Dwa garaże', topic: 'Co w garażu?', board: 'peek', step: 6, min: 3, max: 10, set: 'two' },
  /* parady: next = kto dalej, bug = kto stoi w złym miejscu, mid = brakuje w środku, own = własna */
  { id: 'l-parada-ab', name: 'Dwa kolory', topic: 'Parada', board: 'parade', step: 1, find: 'next', units: ['AB'] },
  { id: 'l-parada-owoce', name: 'Parada owoców', topic: 'Parada', board: 'parade', step: 2, find: 'next', units: ['AB', 'AAB', 'ABB'], pics: Ws('jabłko, banan, gruszka, wiśnie') },
  { id: 'l-parada-dino', name: 'Auta i dinozaury', topic: 'Parada', board: 'parade', step: 2, find: 'next', units: ['AAB', 'ABB'], kinds: true },
  { id: 'l-parada-abc', name: 'Trzy kolory', topic: 'Parada', board: 'parade', step: 3, find: 'next', units: ['ABC'] },
  { id: 'l-parada-zoo', name: 'Kto się pomylił?', topic: 'Parada', board: 'parade', step: 4, find: 'bug', units: ['AB', 'AAB', 'ABB'], pics: Ws('lew, małpka, żyrafa, panda') },
  { id: 'l-parada-sport', name: 'Pomyłka w sporcie', topic: 'Parada', board: 'parade', step: 4, find: 'bug', units: ['ABC', 'AAB', 'ABB'], pics: Ws('piłka, puchar, medal, rower') },
  { id: 'l-parada-las', name: 'Dziury w ogrodzie', topic: 'Parada', board: 'parade', step: 5, find: 'mid', units: ['AB', 'AAB', 'ABB'], pics: Ws('tulipan, słonecznik, ślimak, biedronka') },
  { id: 'l-parada-kosmos', name: 'Dziury w kosmosie', topic: 'Parada', board: 'parade', step: 5, find: 'mid', units: ['ABC', 'AAB', 'ABB'], pics: Ws('rakieta, planeta, księżyc, ufo') },
  { id: 'l-parada-wlasna', name: 'Twoja parada', topic: 'Parada', board: 'parade', step: 6, find: 'own' },
  /* karmienie: more, less, equal, diff = o ile więcej, share = podziel po równo. Bez feed: dinozaury i liście */
  { id: 'l-liscie5', name: 'Kto ma więcej?', topic: 'Karmienie', board: 'feed', step: 1, ask: ['more'], max: 5 },
  { id: 'l-marchewki', name: 'Więcej czy mniej?', topic: 'Karmienie', board: 'feed', step: 2, ask: ['more', 'less'], max: 6,
    feed: { a: Ws('królik, świnka'), food: WID('marchewka'), who: 'zwierzak', whoDat: 'zwierzakom', gen: 'marchewek', acc: 'marchewkę', pl: 'marchewki' } },
  { id: 'l-banany', name: 'Tyle samo', topic: 'Karmienie', board: 'feed', step: 3, ask: ['equal'], max: 8,
    feed: { a: Ws('małpka, miś'), food: WID('banan'), who: 'zwierzak', whoDat: 'zwierzakom', gen: 'bananów', acc: 'banana', pl: 'banany' } },
  { id: 'l-liscie10', name: 'O ile więcej?', topic: 'Karmienie', board: 'feed', step: 4, ask: ['diff'], max: 10 },
  { id: 'l-ser', name: 'Podziel po równo', topic: 'Karmienie', board: 'feed', step: 5, ask: ['share'], max: 10,
    feed: { a: Ws('myszka, kotek'), food: WID('ser'), who: 'zwierzak', whoDat: 'zwierzakom', gen: 'kawałków sera', acc: 'kawałek sera', pl: 'kawałki sera' } },
  { id: 'l-liscie20', name: 'Liście do 20', topic: 'Karmienie', board: 'feed', step: 6, ask: ['more', 'less', 'equal'], max: 20, big: true }
/* diff: 1 = 3–4 lata, 2 = 5–6 lat, 3 = 7 lat i więcej; odejmowanie Leon już zna */
].map((l) => Object.assign({ theme: 'warsztat', diff: l.board === 'minus' ? 2 : Math.ceil(l.step / 2) }, l));

/* ---------- trudność: 1 łatwy (3–4 lata), 2 średni (5–6 lat), 3 trudny (7 lat i więcej) ----------
   Rodzic wybiera poziom osobno dla malowania, pisania i liczenia; widać poziomy o tej trudności i łatwiejsze.
   Pole `diff` na poziomie ma pierwszeństwo. Poziomami `big` (liczby powyżej 10) steruje tylko ustawienie „do 20”. */
const AREA = { mosaic: 'paint', tap: 'paint', paint: 'paint', free: 'paint', trace: 'write', digits: 'write', letters: 'write', listen: 'think', count: 'think', english: 'think' };
function levelDiff(modeId, lv) {
  if (lv.big) return 1; // liczby powyżej 10 odsłania samo ustawienie „do 20”, na każdym poziomie trudności
  if (lv.diff) return lv.diff;
  const step = (n, a, b) => (n <= a ? 1 : n <= b ? 2 : 3);
  const parts = () => PICTURES[SCHEMES[lv.scheme].pic].parts.filter((p) => !p.fixed).length;
  switch (modeId) {
    case 'mosaic': { const n = lv.mosaic.rows.length * lv.mosaic.rows[0].length; return lv.mirror ? step(n, 0, 72) : step(n, 56, 126); }
    case 'tap': return lv.memory ? step(parts(), 0, 6) : lv.topic ? step(parts(), 5, 9) : 1;
    case 'paint': return lv.precise ? step(parts(), 0, 6) : lv.topic ? step(parts(), 5, 8) : 1;
    case 'trace': return lv.w >= 95 ? 1 : lv.w >= 80 ? 2 : 3;
    case 'digits': return { 'Cyfry': 1, 'Jednostki': 3 }[lv.topic] || (lv.qty <= 5 ? 1 : 2);
    case 'letters': return lv.topic === 'Moje imię' ? 1 : lv.topic === 'Małe litery' ? ('aoitlmek'.includes(lv.name.charAt(0)) ? 1 : 2) : lv.syl ? (lv.topic === 'Słowa' && lv.word.length <= 4 ? 2 : 3) : 2;
    case 'listen':
      if (lv.kind === 'sound') return lv.odd || lv.rounds[0].t ? 3 : 2;
      if (lv.three || lv.topic === 'Jasne i ciemne') return 3;
      return ['s-auto', 's-stego', 's-syl-1', 's-mix-stego', 's-lab-1'].includes(lv.id) ? 1 : 2;
    default: return 1;
  }
}
