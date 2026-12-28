// Hoe de medaillekast klinkt. Dezelfde gereedschappen als de werkbank (toon,
// vlaag, slag), andere recepten: trommels, koper, stro en een lakzegel.
import { slag, speel, toon, vlaag } from './werkbank-klank.js?v=8';

const trom = (c, u, op, vol = .12) => { vlaag(c, u, { f: 1900, q: .6, op, duur: .055, vol: vol * 1.7 }); toon(c, u, { f: 210, naar: 150, op, duur: .06, vol: vol * .7 }); };
// Koper: een drietand van tonen die net na elkaar inzetten, met wat lucht erbij.
const koper = (c, u, f, op, duur, vol = .06) => { [[1, 1], [2, .55], [3, .35], [4, .18]].forEach(([k, v], i) => toon(c, u, { f: f * k, vorm: i ? 'triangle' : 'sawtooth', op: op + i * .008, in: .035, duur, vol: vol * v })); };
export const KAST = {
  roffel: (c, u) => { for (let i = 0; i < 22; i++) trom(c, u, i * .048, .03 + i * .0042); trom(c, u, 1.12, .3); },
  fanfare: (c, u) => { [[262, 0, .16], [330, .15, .16], [392, .3, .2], [523, .48, 1.1]].forEach(([f, op, d]) => koper(c, u, f, op, d, .085)); [262, 330, 392].forEach(f => koper(c, u, f, .48, 1.05, .035)); },
  speld: (c, u) => { slag(c, u, 'goud', 1, .1); slag(c, u, 'goud', 1.25, .06, .09); slag(c, u, 'messing', 1.5, .05, .17); },
  // Een potlood over papier: drie halen.
  kras: (c, u) => { [0, .07, .16].forEach((op, i) => vlaag(c, u, { f: 3400 + i * 500, naar: 4600 - i * 700, q: 1.1, op, in: .02, duur: .07, vol: .075 })); },
  zwiep: (c, u, { op = 0 }) => vlaag(c, u, { f: 500, naar: 1900, q: 1.2, op, in: .13, duur: .27, vol: .17 }),
  schot: (c, u, { op = 0 }) => { toon(c, u, { f: 190, naar: 90, vorm: 'triangle', op, duur: .16, vol: .2 }); vlaag(c, u, { f: 2600, q: 1.5, op, duur: .05, vol: .3 }); },
  stro: (c, u) => { toon(c, u, { f: 120, naar: 66, duur: .13, vol: .34 }); vlaag(c, u, { f: 2300, q: .5, duur: .12, vol: .24 }); vlaag(c, u, { f: 4200, q: .7, op: .06, in: .02, duur: .16, vol: .08 }); },
  schram: (c, u) => vlaag(c, u, { f: 5200, naar: 2600, q: 2, in: .02, duur: .18, vol: .2 }),
  schuif: (c, u, { op = 0 }) => { for (let i = 0; i < 6; i++) vlaag(c, u, { f: 700 - i * 60, q: 1.4, op: op + i * .075, in: .03, duur: .1, vol: .2 - i * .025 }); },
  duizel: (c, u) => { for (let i = 0; i < 6; i++) toon(c, u, { f: i % 2 ? 740 : 880, naar: i % 2 ? 880 : 740, op: i * .12, in: .03, duur: .14, vol: .06 }); },
  ketting: (c, u) => { for (let i = 0; i < 5; i++) slag(c, u, 'staal', .8 + (i % 3) * .2, .05, i * .05); toon(c, u, { f: 95, naar: 48, op: .26, duur: .2, vol: .36 }); },
  val: (c, u) => { toon(c, u, { f: 92, naar: 40, duur: .3, vol: .42 }); vlaag(c, u, { f: 900, soort: 'lowpass', duur: .16, vol: .3 }); slag(c, u, 'hout', .6, .1, .06); },
  doel: (c, u) => { toon(c, u, { f: 988, duur: .12, vol: .11 }); toon(c, u, { f: 1319, op: .11, duur: .34, vol: .11 }); },
  // Voor de schetsen van class features.
  glans: (c, u) => { [1047, 1319, 1568, 2093].forEach((f, i) => toon(c, u, { f, op: i * .06, in: .01, duur: .5, vol: .06 })); },
  brul: (c, u) => { toon(c, u, { f: 130, naar: 62, vorm: 'sawtooth', in: .06, duur: .62, vol: .16 }); vlaag(c, u, { f: 420, naar: 210, q: .8, in: .05, duur: .6, vol: .4 }); },
  grom: (c, u) => { toon(c, u, { f: 84, naar: 66, vorm: 'sawtooth', in: .1, duur: .6, vol: .13 }); vlaag(c, u, { f: 230, q: 1.2, in: .1, duur: .55, vol: .3 }); },
  adem: (c, u) => vlaag(c, u, { f: 700, naar: 1500, q: .6, in: .35, duur: .75, vol: .16 }),
  stap: (c, u) => { for (let i = 0; i < 4; i++) toon(c, u, { f: i % 2 ? 128 : 112, naar: 70, op: i * .11, duur: .07, vol: .24 }); },
  hoef: (c, u) => { [0, .09, .18, .4, .49, .58].forEach((op, i) => slag(c, u, 'hout', i % 3 ? .75 : .6, .09, op)); },
  rol: (c, u) => { for (let i = 0; i < 6; i++) slag(c, u, 'hout', 1.3 + (i % 3) * .2, .08 - i * .008, i * .07 + i * i * .006); },
  vuur: (c, u) => { vlaag(c, u, { f: 420, naar: 1700, q: .5, in: .08, duur: .45, vol: .3 }); toon(c, u, { f: 96, naar: 54, duur: .3, vol: .2 }); },
  plons: (c, u) => { vlaag(c, u, { f: 1300, naar: 480, q: .8, in: .01, duur: .3, vol: .26 }); toon(c, u, { f: 420, naar: 760, op: .1, duur: .09, vol: .07 }); },
  blad: (c, u) => { for (let i = 0; i < 5; i++) vlaag(c, u, { f: 3600 + (i % 3) * 900, q: .9, op: i * .09, in: .03, duur: .1, vol: .09 }); },
  vleugel: (c, u) => { for (let i = 0; i < 3; i++) vlaag(c, u, { f: 500, naar: 260, q: .7, op: i * .17, in: .05, duur: .14, vol: .26 }); },
  fluit: (c, u) => { toon(c, u, { f: 1500, naar: 2300, in: .02, duur: .18, vol: .08 }); toon(c, u, { f: 2300, naar: 1700, op: .22, in: .02, duur: .3, vol: .08 }); },
  luit: (c, u) => { [330, 415, 494, 659].forEach((f, i) => toon(c, u, { f, vorm: 'triangle', op: i * .13, duur: .5, vol: .1 })); },
  kaart: (c, u) => { for (let i = 0; i < 3; i++) vlaag(c, u, { f: 1700 + i * 500, q: .7, op: i * .06, in: .02, duur: .1, vol: .1 }); },
};
export const kastKlank = (soort, wat = {}) => speel(KAST[soort], wat);
