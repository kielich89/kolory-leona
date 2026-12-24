/* Angielski z Maxem: słowa, jednostki i lekcje.
   Wersja 1: jednostki 1–4 (Hello!, Colors, Numbers, Cars). Plan całego kursu: docs/konsylium-angielski.md.
   Po angielsku mówi tylko Max (głos en-US). Polski lektor tłumaczy i chwali, ale nie czyta angielskich słów. */

/* Słowo: en = co mówi Max, pl = znaczenie (mówi polski lektor tylko raz, przy pierwszym poznaniu),
   obrazek: col = farba (klucz z C), num = liczba, sc = obrazek z SCHEMES, ic = rysunek z angielski.js. */
const EN_WORDS = {
  hello: { en: 'hello', pl: 'cześć, na powitanie', ic: 'hello' },
  bye: { en: 'bye', pl: 'pa pa, na pożegnanie', ic: 'bye' },
  yes: { en: 'yes', pl: 'tak', ic: 'yes' },
  no: { en: 'no', pl: 'nie', ic: 'no' },
  thanks: { en: 'thank you', pl: 'dziękuję', ic: 'thanks' },

  red: { en: 'red', pl: 'czerwony', col: 'red' },
  blue: { en: 'blue', pl: 'niebieski', col: 'blue' },
  yellow: { en: 'yellow', pl: 'żółty', col: 'yellow' },
  green: { en: 'green', pl: 'zielony', col: 'green' },
  orange: { en: 'orange', pl: 'pomarańczowy', col: 'orange' },
  pink: { en: 'pink', pl: 'różowy', col: 'pink' },
  purple: { en: 'purple', pl: 'fioletowy', col: 'purple' },
  brown: { en: 'brown', pl: 'brązowy', col: 'brown' },
  black: { en: 'black', pl: 'czarny', col: 'black' },
  white: { en: 'white', pl: 'biały', col: 'white' },

  n1: { en: 'one', pl: 'jeden', num: 1 }, n2: { en: 'two', pl: 'dwa', num: 2 }, n3: { en: 'three', pl: 'trzy', num: 3 },
  n4: { en: 'four', pl: 'cztery', num: 4 }, n5: { en: 'five', pl: 'pięć', num: 5 }, n6: { en: 'six', pl: 'sześć', num: 6 },
  n7: { en: 'seven', pl: 'siedem', num: 7 }, n8: { en: 'eight', pl: 'osiem', num: 8 }, n9: { en: 'nine', pl: 'dziewięć', num: 9 },
  n10: { en: 'ten', pl: 'dziesięć', num: 10 },

  car: { en: 'car', pl: 'auto', sc: 'auto1' },
  bus: { en: 'bus', pl: 'autobus', sc: 'tw-1f68c' },
  truck: { en: 'truck', pl: 'ciężarówka', sc: 'truck1' },
  train: { en: 'train', pl: 'pociąg', sc: 'tw-1f682' },
  plane: { en: 'plane', pl: 'samolot', sc: 'tw-2708' },
  boat: { en: 'boat', pl: 'statek', sc: 'tw-1f6a2' },
  bike: { en: 'bike', pl: 'rower', sc: 'tw-1f6b2' },
  tractor: { en: 'tractor', pl: 'traktor', sc: 'tw-1f69c' },
  firetruck: { en: 'fire truck', pl: 'wóz strażacki', sc: 'tw-1f692' },
  policecar: { en: 'police car', pl: 'radiowóz', sc: 'tw-1f693' }
};

/* Jednostki = miejsca na drodze. lessons: nowe słowa w lekcjach 1–4 (lekcja 4 to powtórka).
   rule: zasada z lekcji 3, mówiona po kolei przez polskiego lektora i Maxa ({ en }).
   known: Leon zna już te słowa, więc bezbłędna 1. lekcja otwiera całą jednostkę. */
const EN_UNITS = [
  { id: 'hello', name: 'Hello!', place: 'dom', color: '#1F8A5B', use: 'situation',
    lessons: [['hello', 'bye'], ['yes', 'no'], ['thanks'], []],
    rule: { pics: ['hello', 'bye'], parts: ['Kiedy przychodzimy, mówimy:', { en: 'Hello!' }, 'A kiedy wychodzimy:', { en: 'Bye!' }] } },
  { id: 'colors', name: 'Colors', place: 'pracownia farb', color: '#C2410C', use: 'paint', known: true,
    lessons: [['red', 'blue', 'yellow', 'green'], ['orange', 'pink', 'purple', 'brown'], ['black', 'white'], []],
    rule: { pics: ['red'], parts: ['Kiedy Max coś pokazuje, mówi:', { en: "It's red." }, 'To znaczy: to jest czerwone.'] } },
  { id: 'numbers', name: 'Numbers', place: 'parking', color: '#2350C8', use: 'count', known: true,
    lessons: [['n1', 'n2', 'n3', 'n4'], ['n5', 'n6', 'n7', 'n8'], ['n9', 'n10'], []],
    rule: { pics: ['one-car', 'three-cars'], parts: ['Jedno auto:', { en: 'one car' }, 'Kiedy aut jest więcej, na końcu słychać s:', { en: 'three cars' }] } },
  { id: 'cars', name: 'Cars', place: 'warsztat', color: '#7A4CC2', use: 'find',
    lessons: [['car', 'bus', 'truck', 'train'], ['plane', 'boat', 'bike', 'tractor'], ['firetruck', 'policecar'], []],
    rule: { pics: ['red-car'], parts: ['Po angielsku kolor mówimy przed rzeczą:', { en: 'a red car' }, 'To znaczy: czerwone auto.'] } }
];
EN_UNITS.forEach((u) => { u.words = [].concat(...u.lessons); });

/* Zadania do zrobienia razem z tatą: karta otwiera się po ukończeniu 4. lekcji jednostki. */
const EN_TOGETHER = {
  hello: ['Hello! Na co dzień', `Witajcie się rano po angielsku: „Hello, ${KID.name}!” – „Hello, Dad!”. Na pożegnanie „Bye!”, a gdy coś podajesz, poczekaj na „Thank you!”.`],
  colors: ['I spy', `Zabawa „I spy something red”: szukajcie w pokoju rzeczy w tym kolorze. Potem ${KID.name} zadaje zagadkę rodzicom.`],
  numbers: ['Liczymy auta', 'Na spacerze liczcie auta na parkingu po angielsku: „one, two, three…”. Ile jest czerwonych? „Two red cars!”'],
  cars: ['Co jedzie?', `Przy oknie albo nad książką pytaj: „What is it?”. ${KID.name} odpowiada: „A bus!”, „A red car!”. Potem zamiana ról.`]
};

/* Polskie nazwy farb (colorName) → słowo z kursu, dla lektora w innych trybach („Słowa z kursu”). */
const EN_FROM_PL = { czerwony: 'red', niebieski: 'blue', żółty: 'yellow', zielony: 'green', pomarańczowy: 'orange', różowy: 'pink', fioletowy: 'purple', brązowy: 'brown', czarny: 'black', biały: 'white' };

MODES.push({ id: 'english', name: 'Angielski z Maxem', desc: 'Słuchaj i poznawaj angielskie słowa', color: '#1F8A5B' });
BONUS.english = ['Gwiazdka premii: wszystko zrozumiane bez polskiej podpowiedzi!', 'Trzecia gwiazdka czeka, gdy zrozumiesz Maxa bez polskiej podpowiedzi.'];
PRAISE.english = [`Uważnie słuchał${G('eś', 'aś')} Maxa, ${KID.name}!`, `Rozumiesz coraz więcej po angielsku, ${KID.name}!`, `Słuchał${G('eś', 'aś')} i szukał${G('eś', 'aś')} do końca, ${KID.name}!`];
LEVELS.english = [];
EN_UNITS.forEach((u, ui) => u.lessons.forEach((w, k) => {
  LEVELS.english.push({ id: `en-${u.id}-${k + 1}`, name: `${u.name} · lekcja ${k + 1}`, unit: ui, k, theme: 'czysty', topic: u.name });
}));
