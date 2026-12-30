// ════════════════════════════════════════════════════════════════════════════
//  WAT DE APP LAAT HOREN — één lijst voor alle gewone klanken
// ════════════════════════════════════════════════════════════════════════════
// Drie afspraken, zodat het één wereld blijft en geen verzameling piepjes:
//
//  1. Alles is van iets gemaakt. Een kaartje is papier, een dienst een houten
//     deur, geld is metaal, magie is glas. Er zit geen enkel "ping" in.
//  2. Navigeren is stil. Een tabblad, een menu, zoeken en scrollen maken geen
//     geluid: dat doe je honderd keer per avond. Klinken mag iets dat je
//     vastpakt, iets dat verandert, of iets dat jou aangaat.
//  3. Een moment voor de hele groep klinkt op één plek (`luidspreker` in
//     sound-manager.js), niet uit zes toestellen net na elkaar.
//
// Een nieuwe klank is een regel in `KLANK`. `k` is de kraan (zie klankbord.js),
// `rust` hoeveel milliseconden dezelfde klank daarna zwijgt: een scherm dat zich
// twee keer hertekent mag niet twee keer klinken.
import { context, kraan, speel } from './klankbord.js?v=1';
import { slag, toon, vlaag } from './werkbank-klank.js?v=8';

const klein = (maak, rust = 80) => ({ k: 'klein', rust, maak });
const groot = (maak, rust = 400) => ({ k: 'spel', rust, maak });
const r = (a, b) => a + Math.random() * (b - a);
const rij = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const akkoord = (c, u, tonen, { op = 0, na = .06, duur = 1.2, vol = .08, vorm = 'sine', in: inz = .01 } = {}) =>
  tonen.forEach((f, i) => toon(c, u, { f, vorm, op: op + i * na, in: inz, duur, vol }));
const trom = (c, u, op = 0, vol = .4, f = 120) => { toon(c, u, { f, naar: f * .36, op, duur: .42, vol }); vlaag(c, u, { f: 420, soort: 'lowpass', op, duur: .12, vol: vol * .5 }); };
const papier = (c, u, op = 0, vol = .1, duur = .2) => { vlaag(c, u, { f: 1900, naar: 3600, q: .7, op, in: duur * .35, duur, vol }); vlaag(c, u, { f: 900, naar: 500, q: .8, op: op + duur * .6, in: .01, duur: .07, vol: vol * .8 }); };
const munt = (c, u, op = 0, vol = .07) => { const h = r(.94, 1.08); [1, 1.52, 2.24].forEach((v, i) => toon(c, u, { f: 2350 * h * v, op, duur: .3 / (1 + i * .6), vol: vol / (1 + i) })); vlaag(c, u, { f: 6200, q: 2, op, duur: .02, vol: vol * 1.6 }); };

export const KLANK = {
  // ── Wat je vastpakt ──
  // Een steen op een houten tafel: een droge tik van de steen en een dof antwoord van het blad.
  dobbel: klein((c, u, { kracht = .6 }) => { const h = r(.86, 1.16), v = .05 + kracht * .17;
    vlaag(c, u, { f: 2500 * h, q: 2.6, duur: .028, vol: v * 1.9 }); toon(c, u, { f: 910 * h, vorm: 'triangle', duur: .035, vol: v * .5 }); toon(c, u, { f: 205 * h, naar: 120, duur: .075, vol: v * kracht * 1.5 }); }, 14),
  ratel: klein((c, u) => { for (let i = 0, t = 0; i < 9; i++, t += .045 + i * .011) { const h = r(.86, 1.16); vlaag(c, u, { f: 2500 * h, q: 2.6, op: t, duur: .028, vol: .2 }); toon(c, u, { f: 205 * h, naar: 120, op: t, duur: .06, vol: .08 }); } }, 300),
  kaartje: klein((c, u) => papier(c, u, 0, .15, .17)),
  blad: klein((c, u, { aantal = 1 }) => rij(Math.min(6, aantal), i => papier(c, u, i * .075, .15 / (1 + i * .22), .3)), 120),
  ster: klein((c, u) => akkoord(c, u, [1319, 1976], { na: .07, duur: .45, vol: .06, vorm: 'triangle' })),
  deur: klein((c, u) => { [0, .07, .13, .2].forEach((op, i) => toon(c, u, { f: 210 + i * 34, naar: 236 + i * 30, vorm: 'sawtooth', op, in: .02, duur: .1, vol: .016 }));
    vlaag(c, u, { f: 420, naar: 240, q: .7, op: .03, in: .08, duur: .3, vol: .13 }); toon(c, u, { f: 98, naar: 62, op: .27, duur: .2, vol: .26 }); slag(c, u, 'hout', .5, .05, .27); }, 600),
  munt: klein((c, u, { bij = true }) => { const n = bij ? 4 : 2; rij(n, i => munt(c, u, i * r(.055, .085), .075 - i * .008)); }, 350),
  leer: klein((c, u) => { vlaag(c, u, { f: 620, naar: 340, q: .8, in: .05, duur: .2, vol: .2 }); toon(c, u, { f: 130, naar: 84, op: .15, duur: .13, vol: .2 }); slag(c, u, 'messing', 1.6, .018, .19); }),
  aai: klein((c, u) => { const h = r(.9, 1.15); vlaag(c, u, { f: 1500, naar: 800, q: .7, in: .05, duur: .16, vol: .12 }); toon(c, u, { f: 520 * h, naar: 760 * h, op: .1, in: .02, duur: .09, vol: .12 }); toon(c, u, { f: 640 * h, naar: 900 * h, op: .23, in: .02, duur: .12, vol: .1 }); }, 160),
  slok: klein((c, u) => { vlaag(c, u, { f: 900, q: 3, duur: .03, vol: .24 }); toon(c, u, { f: 420, naar: 700, duur: .06, vol: .13 }); rij(5, i => toon(c, u, { f: 250 + (i * 83) % 130, naar: 470 + (i * 61) % 170, op: .2 + i * .13, in: .01, duur: .1, vol: .13 })); slag(c, u, 'glas', 1, .05, .95); }, 500),
  prikker: klein((c, u) => { papier(c, u, 0, .06, .22); toon(c, u, { f: 260, naar: 130, op: .26, duur: .07, vol: .24 }); vlaag(c, u, { f: 1500, op: .26, duur: .03, vol: .22 }); }, 300),
  speld: klein((c, u) => { toon(c, u, { f: 230, naar: 120, op: .26, duur: .08, vol: .22 }); vlaag(c, u, { f: 2100, q: 1.4, op: .26, duur: .025, vol: .18 }); }, 200),

  // ── Wat er aan jou verandert ──
  hpAf: klein((c, u, { deel = .2 }) => { const v = .16 + Math.min(1, deel) * .26; toon(c, u, { f: 138, naar: 50, duur: .22, vol: v }); vlaag(c, u, { f: 1100, naar: 380, q: .7, duur: .1, vol: v * 1.3 }); toon(c, u, { f: 310, naar: 190, vorm: 'triangle', duur: .1, vol: v * .35 }); }, 90),
  hpBij: klein((c, u) => akkoord(c, u, [392, 494, 587], { na: .055, duur: .8, vol: .065, in: .03 }), 160),
  slotAf: klein((c, u) => { toon(c, u, { f: 1175, naar: 392, vorm: 'triangle', in: .01, duur: .5, vol: .06 }); vlaag(c, u, { f: 5200, naar: 1600, q: 1.2, in: .02, duur: .42, vol: .06 }); slag(c, u, 'kristal', .5, .04); }, 120),
  slotVol: klein((c, u, { aantal = 1 }) => rij(Math.min(4, aantal), i => slag(c, u, 'kristal', [.5, .63, .75, 1][i], .05, i * .11)), 200),
  twintig: groot((c, u) => { akkoord(c, u, [523, 659, 784, 1047], { na: .075, duur: 1.5, vol: .065, vorm: 'triangle' }); akkoord(c, u, [262, 392], { na: 0, duur: 1.6, vol: .07 }); rij(5, i => slag(c, u, 'goud', [1, 1.25, 1.5, 2, 2.5][i], .022, .32 + i * .07)); }),
  een: groot((c, u) => { toon(c, u, { f: 196, naar: 92, vorm: 'sawtooth', in: .02, duur: .6, vol: .045 }); toon(c, u, { f: 185, naar: 87, vorm: 'sawtooth', in: .02, duur: .6, vol: .045 }); trom(c, u, .42, .24, 90); }),
  beurt: groot((c, u) => { toon(c, u, { f: 294, vorm: 'triangle', in: .03, duur: .28, vol: .1 }); toon(c, u, { f: 441, vorm: 'triangle', op: .17, in: .03, duur: .75, vol: .12 }); toon(c, u, { f: 882, op: .17, in: .04, duur: .5, vol: .03 }); }, 1500),
  inspiratie: groot((c, u) => { akkoord(c, u, [587, 740, 880, 1175], { na: .09, duur: 1.3, vol: .05 }); slag(c, u, 'goud', 1.5, .03, .4); }),

  // ── Iemand wil iets van je ──
  post: klein((c, u) => { papier(c, u, 0, .13, .26); toon(c, u, { f: 170, naar: 78, op: .27, duur: .12, vol: .22 }); }, 700),
  klop: klein((c, u) => [0, .16].forEach(op => { toon(c, u, { f: 235, naar: 160, op, duur: .07, vol: .3 }); vlaag(c, u, { f: 900, op, duur: .03, vol: .22 }); }), 900),

  // ── De momenten ──
  brief: groot((c, u) => { papier(c, u, 0, .1, .4); trom(c, u, .42, .17, 150); }),
  zegel: groot((c, u) => { [0, .035, .08].forEach((op, i) => vlaag(c, u, { f: 2600 - i * 500, q: 1.6, op, duur: .03, vol: .17 - i * .03 })); toon(c, u, { f: 175, naar: 70, duur: .13, vol: .22 }); papier(c, u, .2, .1, .34); papier(c, u, .5, .07, .28); }),
  // Op de maat van de getekende kist (`stand()` in kist.js): rammelen, slot eraf op .5, deksel op 1.4.
  kistslot: groot((c, u) => { rij(3, i => slag(c, u, 'staal', 1.3 + i * .2, .022, .3 + i * .075)); slag(c, u, 'staal', .9, .045, .52); vlaag(c, u, { f: 900, naar: 1500, q: 3, op: .62, in: .08, duur: .3, vol: .05 }); slag(c, u, 'staal', .5, .08, .97); slag(c, u, 'hout', .7, .07, .99); rij(5, i => toon(c, u, { f: 118 + i * 11, naar: 126 + i * 13, vorm: 'sawtooth', op: 1.05 + i * .1, in: .03, duur: .14, vol: .022 })); }, 1100),
  kist: groot((c, u) => { KLANK.kistslot.maak(c, u);
    vlaag(c, u, { f: 300, naar: 620, q: .6, op: 1.2, in: .3, duur: 1, vol: .11 }); trom(c, u, 1.55, .24, 100); rij(9, i => munt(c, u, 1.7 + i * .1 + r(0, .05), .028)); akkoord(c, u, [523, 659, 784, 1047], { op: 1.65, na: .08, duur: 1.9, vol: .035 }); }, 1800),
  hap: groot((c, u) => { slag(c, u, 'hout', .55, .2); trom(c, u, 0, .2, 85); rij(3, i => slag(c, u, 'steen', 1.4 + i * .3, .05, i * .012)); }, 300),
  level: groot((c, u) => { [[262, 0], [330, .13], [392, .26], [523, .42]].forEach(([f, op], i) => { toon(c, u, { f, vorm: 'triangle', op, in: .02, duur: i === 3 ? 1.9 : .3, vol: .1 }); toon(c, u, { f: f * 2, op, in: .02, duur: i === 3 ? 1.5 : .25, vol: .03 }); });
    akkoord(c, u, [131, 196, 330, 392], { op: .42, na: 0, duur: 2.1, vol: .055, in: .03 }); trom(c, u, .42, .25, 110); rij(6, i => slag(c, u, 'goud', [1, 1.25, 1.5, 2, 2.5, 3][i], .02, .6 + i * .09)); }, 1500),
  // Een hok dat opengaat: de grendel, de tralies omhoog, en dan staat hij buiten.
  hok: groot((c, u) => { slag(c, u, 'staal', .6, .07); slag(c, u, 'staal', .8, .05, .16); rij(8, i => slag(c, u, 'staal', .5 + i * .05, .03, .75 + i * .075)); toon(c, u, { f: 150, naar: 240, vorm: 'sawtooth', op: .72, in: .05, duur: .6, vol: .018 }); trom(c, u, 1.95, .16, 140); akkoord(c, u, [392, 494, 587, 784], { op: 2.1, na: .1, duur: 1.6, vol: .06, vorm: 'triangle', in: .02 }); }),
  onthul: groot((c, u) => { vlaag(c, u, { f: 260, naar: 1500, q: .6, in: .7, duur: 1.1, vol: .1 }); akkoord(c, u, [196, 294, 440], { op: .62, na: .05, duur: 1.9, vol: .065, in: .06 }); trom(c, u, .64, .16, 100); }, 900),
  steen: groot((c, u) => { vlaag(c, u, { f: 190, naar: 120, soort: 'lowpass', in: .2, duur: 1.5, vol: .38 }); rij(7, i => vlaag(c, u, { f: r(500, 1100), q: 1.4, op: .1 + i * .17 + r(0, .06), duur: .06, vol: .075 })); trom(c, u, 1.35, .3, 82); }, 900),
  masker: groot((c, u) => { toon(c, u, { f: 233, vorm: 'triangle', in: .5, duur: 1.6, vol: .045 }); toon(c, u, { f: 247, vorm: 'triangle', in: .5, duur: 1.6, vol: .045 }); vlaag(c, u, { f: 3200, naar: 500, op: 1.4, in: .02, duur: .3, vol: .1 }); trom(c, u, 1.5, .34, 96); akkoord(c, u, [147, 220, 349, 440], { op: 1.5, na: 0, duur: 2.6, vol: .055, in: .03 }); }, 1500),
  eed: groot((c, u) => { [1, 2, 2.4, 3, 4.2].forEach((v, i) => toon(c, u, { f: 147 * v, in: .01, duur: 3 / (1 + i * .4), vol: .11 / (1 + i * .5) })); akkoord(c, u, [294, 370, 440, 587], { op: .15, na: .05, duur: 2.4, vol: .035, in: .3 }); }, 1500),
  vloek: groot((c, u) => { [98, 104, 139].forEach(f => toon(c, u, { f, naar: f * .84, vorm: 'sawtooth', in: .15, duur: 2.4, vol: .035 })); vlaag(c, u, { f: 2600, naar: 300, q: 2, in: .5, duur: 1.8, vol: .07 }); trom(c, u, 0, .32, 74); }, 1500),
  nacht: groot((c, u) => { akkoord(c, u, [220, 165, 131], { na: .5, duur: 2.4, vol: .075, vorm: 'triangle', in: .06 }); toon(c, u, { f: 440, op: 1.6, in: .5, duur: 2.2, vol: .022 }); }, 2000),
  adempauze: groot((c, u) => { vlaag(c, u, { f: 500, naar: 1100, q: .6, in: .4, duur: .9, vol: .1 }); akkoord(c, u, [196, 294], { op: .7, na: .16, duur: 1.4, vol: .07, vorm: 'triangle', in: .04 }); }, 2000),
  voltooid: groot((c, u) => { akkoord(c, u, [392, 523, 659], { na: .12, duur: 1.1, vol: .07, vorm: 'triangle', in: .02 }); trom(c, u, .24, .15, 120); }),
  mislukt: groot((c, u) => akkoord(c, u, [330, 277, 220], { na: .2, duur: 1.1, vol: .07, vorm: 'triangle', in: .03 })),

  // ── In een gevecht, op de luidspreker van de tafel ──
  klap: groot((c, u) => { toon(c, u, { f: 165, naar: 48, duur: .22, vol: .27 }); vlaag(c, u, { f: 1300, naar: 420, q: .6, duur: .11, vol: .2 }); slag(c, u, 'staal', .7, .028, .01); }, 250),
  heelt: groot((c, u) => { akkoord(c, u, [392, 494, 587, 784], { na: .08, duur: 1.2, vol: .045, in: .05 }); vlaag(c, u, { f: 2600, naar: 5200, soort: 'highpass', in: .3, duur: .9, vol: .02 }); }, 250),
  volgende: groot((c, u) => { slag(c, u, 'hout', .8, .07); slag(c, u, 'hout', 1.05, .045, .09); }, 250),
  ronde: groot((c, u) => { trom(c, u, 0, .27, 110); trom(c, u, .2, .2, 110); toon(c, u, { f: 165, vorm: 'triangle', op: .2, in: .06, duur: 1.2, vol: .05 }); }, 600),
  zege: groot((c, u) => { [[392, 0, .16], [392, .16, .16], [392, .32, .16], [523, .5, 1.6]].forEach(([f, op, duur]) => [1, 1.5, 2].forEach((v, i) => toon(c, u, { f: f * v, vorm: 'triangle', op, in: .02, duur, vol: .08 / (1 + i) }))); trom(c, u, .5, .3, 110); akkoord(c, u, [131, 196, 330], { op: .5, na: 0, duur: 1.9, vol: .05, in: .03 }); }, 2000),
  nederlaag: groot((c, u) => { [[196, 0], [185, .45], [165, .9], [131, 1.4]].forEach(([f, op], i) => toon(c, u, { f, vorm: 'triangle', op, in: .06, duur: i === 3 ? 2.4 : .6, vol: .11 })); trom(c, u, 1.4, .34, 72); }, 2000),

  // ── Schade en condities: één klank per stof ──
  vuur: groot((c, u) => { vlaag(c, u, { f: 380, naar: 1500, q: .5, in: .08, duur: .7, vol: .2 }); rij(5, i => vlaag(c, u, { f: r(2400, 4200), q: 2.4, op: .12 + i * r(.07, .12), duur: .02, vol: .1 })); }),
  kou: groot((c, u) => { vlaag(c, u, { f: 5600, naar: 3000, soort: 'highpass', in: .15, duur: .8, vol: .05 }); rij(5, i => slag(c, u, 'glas', [1, 1.33, 1.5, 1.78, 2][i], .026, i * .06)); }),
  bliksem: groot((c, u) => { [0, .09, .2].forEach((op, i) => vlaag(c, u, { f: 4800, naar: 1400, op, duur: .08, vol: .2 - i * .04 })); toon(c, u, { f: 1500, naar: 160, vorm: 'sawtooth', duur: .13, vol: .045 }); }),
  donder: groot((c, u) => { vlaag(c, u, { f: 260, naar: 90, soort: 'lowpass', duur: 1.3, vol: .4 }); trom(c, u, 0, .34, 84); }),
  zuur: groot((c, u) => { vlaag(c, u, { f: 4200, naar: 2400, q: .8, in: .08, duur: .8, vol: .09 }); rij(6, i => toon(c, u, { f: r(260, 420), naar: r(600, 900), op: i * .1, in: .01, duur: .07, vol: .07 })); }),
  gif: groot((c, u) => rij(7, i => toon(c, u, { f: r(150, 240), naar: r(330, 520), op: i * .11, in: .01, duur: .11, vol: .12 }))),
  verval: groot((c, u) => { vlaag(c, u, { f: 1300, naar: 300, q: 1.6, in: .3, duur: 1.1, vol: .26 }); [110, 117].forEach(f => toon(c, u, { f, naar: f * .8, vorm: 'sawtooth', in: .1, duur: 1, vol: .06 })); }),
  licht: groot((c, u) => akkoord(c, u, [784, 988, 1175, 1568], { na: .05, duur: 1.4, vol: .035, in: .04 })),
  geest: groot((c, u) => { [622, 660].forEach(f => toon(c, u, { f, naar: f * 1.18, in: .2, duur: .8, vol: .05 })); toon(c, u, { f: 311, naar: 262, in: .1, duur: .9, vol: .05 }); }),
  kracht: groot((c, u) => { toon(c, u, { f: 98, naar: 196, vorm: 'triangle', in: .12, duur: .4, vol: .16 }); slag(c, u, 'kristal', .5, .07, .2); trom(c, u, .2, .18, 120); }),
  // En wat een conditie nog meer kan zijn dan een stof.
  greep: groot((c, u) => { rij(4, i => slag(c, u, 'staal', .7 + (i % 2) * .25, .035, i * .06)); toon(c, u, { f: 98, naar: 60, op: .22, duur: .2, vol: .24 }); }),
  val: groot((c, u) => { trom(c, u, 0, .32, 100); slag(c, u, 'leer', .8, .1, .04); }),
  suis: groot((c, u) => { toon(c, u, { f: 2960, in: .02, duur: 1.4, vol: .028 }); trom(c, u, 0, .2, 90); }),
  schrik: groot((c, u) => { [0, .24].forEach(op => trom(c, u, op, .22, 74)); [311, 330].forEach(f => toon(c, u, { f, vorm: 'triangle', in: .25, duur: .9, vol: .035 })); }),
  dekking: groot((c, u) => { slag(c, u, 'hout', .7, .12); slag(c, u, 'staal', .6, .035, .02); }),
  sluip: groot((c, u) => vlaag(c, u, { f: 900, naar: 2400, q: .8, in: .2, duur: .5, vol: .2 })),
  brul: groot((c, u) => { [92, 97].forEach(f => toon(c, u, { f, naar: f * .7, vorm: 'sawtooth', in: .08, duur: .8, vol: .07 })); vlaag(c, u, { f: 420, naar: 900, q: 1, in: .1, duur: .7, vol: .16 }); }),
  snel: groot((c, u) => rij(4, i => vlaag(c, u, { f: 900 + i * 500, naar: 1500 + i * 600, q: 1, op: i * .07, in: .02, duur: .1, vol: .24 }))),
};

// Welke stof hoort bij een schadetype (dezelfde sleutels als dobbel-effect.js)
// en welke klank bij een conditie. Wat er niet in staat blijft stil: Concentration
// zou anders elke ronde klinken.
export const SCHADE = { fire: 'vuur', cold: 'kou', lightning: 'bliksem', thunder: 'donder', acid: 'zuur', poison: 'gif', necrotic: 'verval', radiant: 'licht', psychic: 'geest', force: 'kracht', heal: 'heelt' };
export const CONDITIE = {
  blinded: 'sluip', charmed: 'licht', deafened: 'suis', exhaustion: 'verval', frightened: 'schrik', grappled: 'greep', incapacitated: 'suis', invisible: 'sluip',
  paralyzed: 'bliksem', petrified: 'steen', poisoned: 'gif', prone: 'val', restrained: 'greep', stunned: 'suis', unconscious: 'val', bleeding: 'klap', burning: 'vuur',
  flying: 'sluip', raging: 'brul', 'wild-shape': 'brul', 'hunters-mark': 'sluip', 'innate-sorcery': 'kracht', dodging: 'snel', hidden: 'sluip', 'cover-half': 'dekking',
  'cover-three-quarters': 'dekking', grappling: 'greep', underwater: 'gif', haste: 'snel', resistance: 'dekking',
  blessed: 'licht', 'bardic-inspiration': 'inspiratie', 'twilight-sanctuary': 'licht', 'patient-defense': 'snel', 'steady-aim': 'sluip', 'vigilant-blessing': 'licht', 'tides-of-chaos': 'kracht', readied: 'dekking', mounted: 'snel',
};

const _laatst = new Map();
/** Laat iets horen. `wat` geeft mee hoe hard of hoeveel; onbekende namen zwijgen. */
export function hoor(soort, wat = {}) {
  const w = KLANK[soort]; if (!w) return false;
  const nu = performance.now(), was = _laatst.get(soort);
  if (was !== undefined && nu - was < w.rust) return false;
  _laatst.set(soort, nu);
  return speel(w.maak, wat, w.k);
}

// ════════════════════════════════════════════════════════════════════════════
//  LUCHT — wat blijft klinken zolang je ergens bent
// ════════════════════════════════════════════════════════════════════════════
// Geen opname die zich om de halve minuut herhaalt. Een laag ruis die langzaam
// ademt, en losse geluidjes die op een willekeurig moment vallen: je hoort dus
// nooit twee keer hetzelfde, en er hoeft niets geladen te worden.
//   ruis   [frequentie, soort filter, sterkte, hoe snel hij ademt]
//   toon   [frequentie, sterkte]
//   los    [gemiddeld om de zoveel seconden, wat er dan klinkt]
const knetter = (c, u) => { vlaag(c, u, { f: r(1400, 4600), q: r(1.5, 4), duur: r(.012, .035), vol: r(.03, .16) }); if (Math.random() < .12) vlaag(c, u, { f: 520, naar: 260, duur: .16, vol: .14 }); };
const kom = (f) => (c, u) => [1, 2.71, 5.1].forEach((v, i) => toon(c, u, { f: f * v * r(.995, 1.005), in: .05, duur: r(4, 6) / (1 + i), vol: .04 / (1 + i * 1.6) }));
const klok = (c, u) => [1, 2, 2.4, 3.01, 4.1].forEach((v, i) => toon(c, u, { f: 131 * v, in: .02, duur: 6 / (1 + i * .5), vol: .035 / (1 + i * .7) }));
const vogel = (c, u) => { const f = r(2100, 3500), n = 2 + Math.floor(r(0, 4)); rij(n, i => toon(c, u, { f: f * r(.95, 1.05), naar: f * r(1.1, 1.35), op: i * r(.09, .13), in: .015, duur: .08, vol: .022 })); };
const uil = (c, u) => [[0, .3], [.55, .14], [.75, .5]].forEach(([op, duur]) => toon(c, u, { f: 392, naar: 370, op, in: .06, duur: duur + .1, vol: .03 }));
const krekel = (c, u) => rij(3 + Math.floor(r(0, 3)), i => toon(c, u, { f: 4300, vorm: 'triangle', op: i * .055, in: .008, duur: .035, vol: .01 }));
const tik = (c, u) => { vlaag(c, u, { f: 2300, q: 4, duur: .02, vol: .07 }); toon(c, u, { f: 780, vorm: 'triangle', duur: .025, vol: .018 }); };
const tak = (c, u) => { vlaag(c, u, { f: 1700, q: 4, duur: .02, vol: .06 }); toon(c, u, { f: 600, vorm: 'triangle', duur: .025, vol: .016 }); };
const druppel = (c, u) => { const f = r(500, 900); toon(c, u, { f, naar: f * 1.7, in: .004, duur: .07, vol: .035 }); };
const beker = (c, u) => slag(c, u, 'hout', r(.7, 1.1), .03);
const worp = (c, u) => rij(4, i => vlaag(c, u, { f: r(2000, 2900), q: 2.6, op: i * r(.05, .1), duur: .025, vol: .06 }));
const geld = (c, u) => rij(1 + Math.floor(r(0, 4)), i => munt(c, u, i * r(.08, .16), .016));
const stap = (c, u) => rij(4, i => toon(c, u, { f: i % 2 ? 122 : 108, naar: 70, op: i * .42, duur: .07, vol: .035 }));
const wiel = (c, u) => rij(8, i => vlaag(c, u, { f: r(260, 420), q: 1.2, op: i * .16, in: .03, duur: .12, vol: .035 }));
const HAARD = { ruis: [[180, 'lowpass', .17, .13], [700, 'bandpass', .035, .3]], los: [[.16, knetter]] };
// Een kamer vol mensen die je net niet verstaat: ruis op de hoogte van stemmen, die onrustig ademt.
const ROEZEMOES = [[420, 'bandpass', .075, .55], [820, 'bandpass', .03, .8]];
export const LUCHT = {
  herberg:      { ...HAARD, ruis: [...HAARD.ruis, ...ROEZEMOES], los: [[.2, knetter], [5, beker]] },
  tempel:       { ruis: [[260, 'lowpass', .07, .06]], toon: [[131, .03], [196, .022], [262.5, .012]], los: [[17, klok], [3, (c, u) => vlaag(c, u, { f: 2900, q: 3, duur: .015, vol: .03 })]] },
  ursula:       { ruis: [[1500, 'bandpass', .012, .09]], toon: [[110, .02], [165.5, .014]], los: [[4.5, kom(330)], [7, kom(440)], [11, kom(587)]] },
  magizoo:      { ruis: [[900, 'bandpass', .035, .16], [3000, 'bandpass', .012, .22]], los: [[2.2, vogel], [6, krekel], [19, uil], [13, (c, u) => toon(c, u, { f: 92, naar: 70, vorm: 'sawtooth', in: .15, duur: .7, vol: .025 })]] },
  gock:         { ruis: [[2600, 'bandpass', .05, .1], [420, 'lowpass', .07, .07]], maat: [1, tik, tak], los: [[1.3, druppel]] },
  tweespalt:    { ruis: ROEZEMOES, los: [[4, worp], [2.6, geld], [7, beker]] },
  woekeraar:    { ruis: [[200, 'lowpass', .06, .07]], maat: [1.25, tik, tak], los: [[4, geld], [13, (c, u) => vlaag(c, u, { f: 3200, naar: 4600, q: 1.2, in: .02, duur: .3, vol: .03 })]] },
  markt:        { ruis: [...ROEZEMOES, [900, 'bandpass', .02, .14]], los: [[4, geld], [5, vogel], [6, stap], [12, wiel]] },
  'rust-veld':  { ruis: [[320, 'lowpass', .1, .06], [900, 'bandpass', .025, .1]], los: [[.7, krekel], [.45, knetter], [16, uil]] },
  'rust-herberg': { ...HAARD, los: [[.35, knetter], [23, klok]] },
  'rust-kort':  HAARD,
};

let _ruis = null;
const _ruisBuf = (c) => { if (_ruis?.sampleRate !== c.sampleRate) { _ruis = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const d = _ruis.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return _ruis; };
/** Zet een lucht aan. Geeft een functie terug die hem laat wegsterven. */
export function lucht(naam, vol = 1, c = context(), uit = kraan('sfeer')) {
  const w = LUCHT[naam]; if (!w || !c || !uit) return () => {};
  const t = c.currentTime, bak = c.createGain(), lopen = [];
  bak.gain.setValueAtTime(.0001, t); bak.gain.exponentialRampToValueAtTime(Math.max(.001, vol), t + 1.6); bak.connect(uit);
  const adem = (g, sterk, tempo) => { const o = c.createOscillator(), d = c.createGain(); o.frequency.value = tempo; d.gain.value = sterk * .4; g.gain.value = sterk * .7; o.connect(d).connect(g.gain); o.start(t); lopen.push(o); };
  for (const [f, soort, sterk, tempo] of w.ruis || []) {
    const b = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
    b.buffer = _ruisBuf(c); b.loop = true; q.type = soort; q.frequency.value = f; q.Q.value = soort === 'bandpass' ? .9 : .5;
    b.connect(q).connect(g).connect(bak); adem(g, sterk, tempo); b.start(t, Math.random() * 3); lopen.push(b);
  }
  for (const [f, sterk] of w.toon || []) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; o.connect(g).connect(bak); adem(g, sterk, r(.04, .1)); o.start(t); lopen.push(o); }
  // Losse geluidjes: elke tel een dobbelsteen. In een tabblad op de achtergrond loopt een
  // timer trager, en dan vallen er gewoon minder.
  const TEL = 130, klokken = [setInterval(() => { if (c.state === 'running') for (const [om, maak] of w.los || []) if (Math.random() < TEL / 1000 / om) maak(c, bak); }, TEL)];
  if (w.maat) { let i = 0; klokken.push(setInterval(() => { if (c.state === 'running') w.maat[1 + i++ % 2](c, bak); }, w.maat[0] * 1000)); }
  let dicht = false;
  return () => {
    if (dicht) return; dicht = true; klokken.forEach(clearInterval);
    const n = c.currentTime; bak.gain.cancelScheduledValues(n); bak.gain.setValueAtTime(Math.max(.0001, bak.gain.value), n); bak.gain.exponentialRampToValueAtTime(.0001, n + .7);
    lopen.forEach(x => { try { x.stop(n + .8); } catch { /* al gestopt */ } }); setTimeout(() => bak.disconnect(), 1500);
  };
}

if (typeof window !== 'undefined') { window._hoor = hoor; window._schadeKlank = (s) => SCHADE[s]; }
