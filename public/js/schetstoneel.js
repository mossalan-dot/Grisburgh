// ════════════════════════════════════════════════════════════════════════════
//  HET TONEEL: scènes voor de schetsen van subclasses
// ════════════════════════════════════════════════════════════════════════════
// Er zijn ruim zeshonderd subclass features, en die doen samen een stuk of twintig
// dingen: iemand verschijnt ergens anders, je vangt een klap op, er komt een beest
// bij. Elk daarvan is hier één scène met knoppen eraan. Een schets in
// `schetsen-sub.js` is dan een regel: welke scène, met wat erin, en de uitleg.
//
// Een scène geeft { eind, klank, teken } terug. `soort` is een regel in `STOF`: de
// lijn, de verf en de klank die bij vuur, ijs of schaduw horen. Een `ding` is een
// tekeningetje uit `DINGEN`; begint het met een =, dan is het tekst.
import { baan, GROND, knip, meng, rond } from './schets.js?v=10';
import { A, DING, H, draak, klappen, om, ren, ritme, uitleg, vechter } from './schetspapier.js?v=11';

export const STOF = {
  vuur: ['geel', 'oranje', 'vuur'], licht: ['geel', 'goud', 'glans'], ijs: ['blauw', 'ijs', 'glans'], bliksem: ['geel', 'goud', 'schot'], gif: ['geel', 'gif', 'plons'], zuur: ['geel', 'sap', 'plons'], donder: ['blauw', 'lood', 'val'], dood: ['dun', 'paars', 'adem'],
  geest: ['rood', 'roze', 'duizel'], zee: ['blauw', 'zee', 'plons'], schaduw: ['dun', 'nacht', 'adem'], natuur: ['geel', 'mos', 'blad'], kracht: ['blauw', 'lila', 'glans'], wind: ['blauw', 'hemel', 'vleugel'],
  steen: ['wapen', 'umber', 'schuif'], bloed: ['rood', 'karmijn', 'stro'], maan: ['blauw', 'ijs', 'glans'], fee: ['rood', 'roze', 'glans'], tijd: ['blauw', 'turq', 'rol'],
};
const T = (eind, klank, teken) => ({ eind, klank, teken });
const vlak = (p, soort, l, v, kleur, a = .6, d = .14, weg) => { p.zet(soort, l, v, d, weg); if (kleur) p.was(l, kleur, a, v + d * .5, { weg }); };
const los = (x, y, l, s = 1) => l.map(([a, b]) => [x + a * s, y + b * s]);

// ── Dingen ───────────────────────────────────────────────────────────────────
// Komt bij de dingen die er al waren, zodat een boek of een keuze ze ook kan tekenen.
export const DINGEN = Object.assign(DING, {
  schedel(p, x, y, v) { vlak(p, 'inkt', los(x, y, [[-9, -3], [-6, -11], [4, -12], [10, -4], [8, 3], [5, 5], [5, 11], [-5, 11], [-5, 5], [-9, 3], [-9, -3]]), v, 'zand'); for (const s of [-4, 4]) p.zet('inkt', rond(x + s, y - 1, 1.8), v + .12, .04); },
  druppel(p, x, y, v, k = 'rood') { vlak(p, 'rood', los(x, y, [[0, -13], [-7, 1], [-5, 9], [3, 10], [8, 3], [0, -13]]), v, k); },
  water(p, x, y, v) { vlak(p, 'blauw', los(x, y, [[0, -13], [-7, 1], [-5, 9], [3, 10], [8, 3], [0, -13]]), v, 'zee', .8); },
  sneeuw(p, x, y, v) { for (let i = 0; i < 3; i++) { const h = i * Math.PI / 3 + .3, a = 12 * Math.cos(h), b = 12 * Math.sin(h); p.zet('blauw', [[x - a, y - b], [x + a, y + b]], v + i * .05, .06); } p.gloed(x, y, 13, 13, 'ijs', .5, v); },
  bliksem(p, x, y, v) { vlak(p, 'geel', los(x, y, [[3, -15], [-8, 2], [-1, 2], [-4, 14], [9, -4], [2, -4], [3, -15]]), v, 'goud'); },
  vleugel(p, x, y, v) { for (const s of [-1, 1]) vlak(p, 'inkt', los(x, y, [[1.5 * s, 5], [6 * s, -8], [17 * s, -12], [15 * s, -3], [11 * s, 1], [8 * s, 5], [1.5 * s, 5]]), v, 'ijs'); },
  klok(p, x, y, v) { vlak(p, 'wapen', rond(x, y, 12), v, 'zand'); const h = p.t * 3; p.zet('inkt', [[x, y], [x + 8 * Math.cos(h), y + 8 * Math.sin(h)]], v + .12, .04); p.zet('inkt', [[x, y], [x + 5 * Math.cos(h / 6), y + 5 * Math.sin(h / 6)]], v + .14, .04); },
  masker(p, x, y, v) { vlak(p, 'inkt', los(x, y, [[-12, -7], [0, -4], [12, -7], [11, 2], [5, 6], [0, 1], [-5, 6], [-11, 2], [-12, -7]]), v, 'lila'); for (const s of [-5, 5]) p.zet('inkt', [[x + s - 2, y - 1], [x + s + 2, y - 1]], v + .12, .04); },
  kroon(p, x, y, v) { vlak(p, 'geel', los(x, y, [[-11, 7], [-13, -8], [-5, 0], [0, -11], [5, 0], [13, -8], [11, 7], [-11, 7]]), v, 'goud', .75); },
  fles(p, x, y, v, k = 'turq') { p.zet('inkt', los(x, y, [[-3, -13], [-3, -5], [-9, 5], [-7, 12], [7, 12], [9, 5], [3, -5], [3, -13]]), v, .14); p.was(los(x, y, [[-7, 1], [-9, 5], [-7, 12], [7, 12], [9, 5], [7, 1]]), k, .85, v + .06); p.zet('inkt', los(x, y, [[-5, -13], [5, -13]]), v + .12, .04); },
  steen(p, x, y, v, k = 'turq') { vlak(p, 'inkt', los(x, y, [[-10, 2], [-5, -9], [5, -9], [11, 1], [4, 10], [-5, 10], [-10, 2]]), v, k); p.zet('inkt', los(x, y, [[-10, 2], [0, 0], [11, 1]]), v + .1, .04); },
  veer(p, x, y, v) { vlak(p, 'inkt', los(x, y, [[-9, 13], [-7, -2], [6, -13], [9, -5], [1, 6], [-9, 13]]), v, 'hemel'); p.zet('inkt', los(x, y, [[-11, 16], [5, -9]]), v + .1, .05); },
  kaart(p, x, y, v) { vlak(p, 'wapen', los(x, y, [[-14, -9], [-5, -12], [5, -8], [14, -11], [14, 9], [5, 12], [-5, 8], [-14, 11], [-14, -9]]), v, 'zand', .7); p.zet('rood', los(x, y, [[-9, 4], [-3, -2], [3, 2], [9, -5]]), v + .12, .08); },
  rol(p, x, y, v) { vlak(p, 'wapen', los(x, y, [[-9, -12], [9, -12], [7, 12], [-11, 12], [-9, -12]]), v, 'zand', .7); [-6, -1, 4].forEach((d, i) => p.zet('dun', los(x, y, [[-6, d], [5 - i * 2, d]]), v + .12 + i * .03, .04)); },
  rune(p, x, y, v, k = 'turq') { p.zet('blauw', los(x, y, [[-3, 12], [-3, -12], [7, -5], [-3, 1], [8, 10]]), v, .15); p.gloed(x, y, 13, 15, k, .5, v); },
  brein(p, x, y, v) { vlak(p, 'rood', los(x, y, [[-12, 2], [-10, -7], [-2, -10], [6, -9], [12, -2], [9, 6], [1, 8], [-8, 8], [-12, 2]]), v, 'roze'); p.zet('rood', los(x, y, [[-6, -3], [-1, 0], [-4, 4]]), v + .12, .04); p.zet('rood', los(x, y, [[4, -5], [2, 1], [7, 3]]), v + .14, .04); },
  hoorn(p, x, y, v) { vlak(p, 'wapen', los(x, y, [[-13, 4], [0, 4], [9, -8], [14, -2], [6, 10], [-12, 8], [-13, 4]]), v, 'oker'); },
  sleutel(p, x, y, v) { p.zet('geel', rond(x - 7, y, 5), v, .1); p.zet('geel', los(x, y, [[-2, 0], [12, 0], [12, 5]]), v + .08, .07); p.zet('geel', los(x, y, [[8, 0], [8, 4]]), v + .14, .03); },
  hamer(p, x, y, v) { p.zet('wapen', los(x, y, [[0, 14], [0, -5]]), v, .07); vlak(p, 'wapen', los(x, y, [[-9, -12], [9, -12], [9, -4], [-9, -4], [-9, -12]]), v + .06, 'grijs'); },
  bubbel(p, x, y, v) { vlak(p, 'blauw', rond(x, y, 12), v, 'hemel', .5); p.zet('blauw', los(x, y, [[-6, -5], [-3, -8]]), v + .12, .03); },
  paddo(p, x, y, v) { vlak(p, 'inkt', los(x, y, [[-12, 1], [-8, -9], [2, -12], [10, -7], [12, 1], [-12, 1]]), v, 'rood'); p.zet('inkt', los(x, y, [[-3, 2], [-4, 12], [4, 12], [3, 2]]), v + .1, .07); },
  maan(p, x, y, v) { vlak(p, 'blauw', los(x, y, [[4, -12], [-7, -8], [-10, 2], [-4, 11], [6, 11], [-1, 5], [-3, -3], [4, -12]]), v, 'ijs', .8); },
  hand(p, x, y, v) { vlak(p, 'blauw', los(x, y, [[-9, 11], [-10, 1], [-13, -5], [-8, -4], [-7, -13], [-3, -4], [0, -14], [2, -4], [6, -12], [7, -2], [11, -6], [8, 6], [5, 12], [-9, 11]]), v, 'hemel'); },
  oor(p, x, y, v) { vlak(p, 'inkt', los(x, y, [[-4, 11], [-8, -2], [-4, -12], [5, -11], [8, -3], [2, 4], [1, 11], [-4, 11]]), v, 'zand'); p.zet('inkt', los(x, y, [[-3, -4], [2, -7], [4, -2], [-1, 2]]), v + .1, .05); },
  tand(p, x, y, v) { vlak(p, 'inkt', los(x, y, [[-7, -11], [7, -11], [5, 1], [0, 13], [-4, 1], [-7, -11]]), v, 'zand'); },
  tandwiel(p, x, y, v) { const h = p.t; vlak(p, 'wapen', Array.from({ length: 33 }, (_, i) => { const w = h + i / 32 * Math.PI * 2, r = i % 4 < 2 ? 12.5 : 9; return [x + r * Math.cos(w), y + r * Math.sin(w)]; }), v, 'oker'); p.zet('wapen', rond(x, y, 3), v + .12, .04); },
  muntje(p, x, y, v) { vlak(p, 'geel', rond(x, y, 9), v, 'goud'); },
  bom(p, x, y, v) { vlak(p, 'inkt', rond(x, y + 2, 9), v, 'lood'); p.zet('inkt', los(x, y, [[4, -6], [8, -12], [12, -12]]), v + .1, .04); p.stralen(x + 13, y - 13, 1, 5, v + .12, { n: 5 }); },
  spook(p, x, y, v) { WEZEN.geest(p, x, y + 13, v, { s: .5 }); },
});
/** Zet een ding neer: een tekening, of tekst als het met een = begint. */
export const leg = (p, ding, x, y, v, ...meer) => { if (!ding) return; if (ding[0] === '=') p.zeg(ding.slice(1), x, y + 6, v); else (DINGEN[ding] || DINGEN.ster)(p, x, y, v, ...meer); };

// ── Wezens ───────────────────────────────────────────────────────────────────
const ogen = (p, x, y, v, d = 4, soort = 'inkt') => { for (const s of [-d, d]) p.zet(soort, [[x + s, y - 1.4], [x + s + .3, y + 1.2]], v, .04); };
/** Alles wat je op kunt roepen. `x` is het midden, `y` hoe hoog zijn onderkant staat. */
export const WEZEN = {
  wolf(p, x, y, v, { kijk = 1, blauw, stap = 0 } = {}) { p.dier(x, 'wolf', { kijk, van: v, duur: .3, laag: blauw ? 'blauw' : 'inkt', stap, op: GROND - y }); },
  paard(p, x, y, v, { kijk = 1, blauw, stap = 0 } = {}) { p.dier(x, 'paard', { kijk, van: v, duur: .3, laag: blauw ? 'blauw' : 'inkt', stap, op: GROND - y }); },
  geest(p, x, y, v, { s = 1, soort = 'blauw', kleur = 'ijs' } = {}) { const w = Math.sin(p.t * 4) * 2, z = (l) => los(x, y - 10 * s + w, l, s); vlak(p, soort, z([[-15, 4], [-16, -24], [-8, -42], [6, -44], [15, -28], [16, 2], [10, -4 + w], [5, 5], [-1, -3 - w], [-7, 5], [-15, 4]]), v, kleur, .6, .22); for (const q of [-5, 5]) p.zet(soort, z([[q, -30], [q + .4, -26]]), v + .2, .04); p.zet(soort, z([[-2, -20], [2, -18]]), v + .22, .03); },
  skelet(p, x, y, v, { kijk = 1 } = {}) { p.pop({ x, kijk, op: GROND - y, van: v, duur: .25, wie: 'grijs', als: 'skelet', q: ritme(H.suf, H.wijs, 3) }); },
  zwerm(p, x, y, v, { soort = 'inkt', kleur = 'oker', n = 16, r = 26 } = {}) { p.gloed(x, y - 34, r, r * .9, kleur, .3, v); for (let i = 0; i < n; i++) { const h = i * 2.4 + p.t * (2 + i % 3), q = r * (.35 + (i * 37 % 60) / 90), a = x + q * Math.cos(h), b = y - 34 + q * .8 * Math.sin(h * 1.3); p.zet(soort, [[a - 2.5, b - 2 - Math.sin(p.t * 30 + i)], [a, b], [a + 2.5, b - 2 - Math.sin(p.t * 30 + i)]], v + i * .012, .03); } },
  vuurgeest(p, x, y, v, { soort = 'geel' } = {}) { p.vlam(x, y - 6, 44, v, { soort }); p.vlam(x + 2, y - 6, 24, v + .1, { soort: 'rood' }); ogen(p, x, y - 22, v + .2); },
  tentakel(p, x, y, v, { soort = 'blauw', kleur = 'paars', h = 62, naar = 1 } = {}) { const lijn = (d) => Array.from({ length: 10 }, (_, i) => { const f = i / 9; return [x + Math.sin(f * 3.6 + p.t * 3) * 9 * f * naar + naar * f * f * 24 + d * (1 - f), y - h * f]; }), l = [...lijn(-6), ...lijn(6).reverse()]; vlak(p, soort, [...l, l[0]], v, kleur, .7, .3); for (let i = 2; i < 7; i += 2) { const q = lijn(0)[i]; p.zet(soort, rond(q[0], q[1], 1.6), v + .28, .03); } },
  draak(p, x, y, v, { kijk = 1 } = {}) { draak(p, x, y - 16, kijk, v); p.gloed(x + 4, y - 18, 34, 16, 'rood', .3, v); },
  dino(p, x, y, v, { kijk = 1, stap = 0 } = {}) {
    const w = Math.sin(p.t * 5) * 1.5, z = (l) => l.map(([a, b]) => [x + a * kijk, y + b]);
    for (const [a, s] of [[-7, 1], [5, -1]]) p.zet('inkt', z([[a, -18], [a - 4, -9], [a + 2 + Math.sin(stap * 6 + s) * 2, -1], [a + 8, 0]]), v + .06, .1);
    vlak(p, 'inkt', z([[-40, -20 + w], [-22, -22], [-10, -36], [2, -40], [10, -56 + w], [16, -64 + w], [32, -62 + w], [35, -55 + w], [22, -52 + w], [33, -48 + w], [20, -45 + w], [16, -30], [8, -16], [-10, -14], [-24, -16], [-40, -20 + w]]), v, 'mos', .8);
    p.zet('inkt', z([[13, -34], [21, -32], [20, -28]]), v + .1, .05); p.zet('inkt', rond(x + 19 * kijk, y - 59 + w, 1.4), v + .14, .04);
  },
  vogel(p, x, y, v, { kijk = 1 } = {}) { p.vogel(x, y - 40, kijk, v); },
  robot(p, x, y, v, { kijk = 1 } = {}) { const z = (l) => l.map(([a, b]) => [x + a * kijk, y + b]), w = Math.sin(p.t * 9) * 1.5; vlak(p, 'wapen', z([[-22, -34], [16, -36], [18, -17], [-21, -16], [-22, -34]]), v, 'grijs'); vlak(p, 'wapen', z([[18, -48], [36, -46], [35, -31], [18, -32], [18, -48]]), v + .1, 'oker'); p.zet('rood', z([[28, -41], [31, -41]]), v + .2, .03); for (const a of [-17, -8, 6, 14]) p.zet('wapen', z([[a, -16], [a + w, -8], [a, 0], [a + 5, 0]]), v + .16, .06); p.zet('wapen', z([[-22, -32], [-31, -42]]), v + .22, .04); },
  modron(p, x, y, v) { const w = Math.sin(p.t * 6) * 2; vlak(p, 'wapen', los(x, y - 22 + w, [[-13, -13], [13, -13], [13, 13], [-13, 13], [-13, -13]]), v, 'goud', .7); p.zet('inkt', rond(x, y - 25 + w, 5), v + .12, .05); p.zet('inkt', [[x, y - 26 + w], [x + 1.5, y - 25 + w]], v + .16, .02); p.zet('inkt', los(x, y - 16 + w, [[-5, 0], [5, 0]]), v + .16, .03); for (const s of [-1, 1]) { p.zet('wapen', [[x + 6 * s, y - 9 + w], [x + 7 * s, y]], v + .18, .03); p.zet('wapen', [[x + 13 * s, y - 24 + w], [x + 21 * s, y - 18]], v + .18, .03); } },
  kanon(p, x, y, v, { kijk = 1 } = {}) { const z = (l) => l.map(([a, b]) => [x + a * kijk, y + b]); vlak(p, 'wapen', z([[-20, -15], [-14, -25], [24, -37], [28, -27], [-10, -10], [-20, -15]]), v, 'lood', .7); for (const a of [-8, 8]) { vlak(p, 'inkt', rond(x + a * kijk, y - 8, 8), v + .14, 'umber'); p.zet('inkt', z([[a - 5, -8], [a + 5, -8]]), v + .2, .03); } },
  oogbol(p, x, y, v) { const w = Math.sin(p.t * 3) * 3; vlak(p, 'inkt', rond(x, y - 48 + w, 17), v, 'gif'); vlak(p, 'inkt', rond(x + 3, y - 49 + w, 7), v + .14, 'ijs'); p.zet('inkt', [[x + 4, y - 50 + w], [x + 5.5, y - 48 + w]], v + .2, .02); [-12, -4, 4, 12].forEach((a, i) => p.zet('inkt', Array.from({ length: 5 }, (_, j) => [x + a + Math.sin(j + p.t * 5 + i) * 3, y - 33 + w + j * 6]), v + .18 + i * .02, .06)); },
  boom(p, x, y, v) { vlak(p, 'inkt', los(x, y, [[-6, 0], [-4, -30], [5, -30], [8, 0]]), v, 'umber'); vlak(p, 'inkt', los(x, y, [[-22, -32], [-25, -48], [-8, -62], [12, -61], [25, -47], [21, -32], [-22, -32]]), v + .12, 'sap'); ogen(p, x, y - 18, v + .24, 2.4); },
  hand(p, x, y, v) { DINGEN.hand(p, x, y - 44 + Math.sin(p.t * 4) * 3, v); p.gloed(x, y - 44, 22, 22, 'hemel', .3, v); },
  boek(p, x, y, v) { DINGEN.boek(p, x, y - 46 + Math.sin(p.t * 4) * 3, v); p.gloed(x, y - 46, 26, 22, 'goud', .35, v); },
  schim(p, x, y, v) { WEZEN.geest(p, x, y, v, { soort: 'inkt', kleur: 'nacht' }); p.gloed(x, y - 22, 24, 30, 'nacht', .5, v); },
  engel(p, x, y, v, { kijk = 1 } = {}) { const w = p.pop({ x, kijk, op: GROND - y + 3 + Math.sin(p.t * 3) * 2, van: v, duur: .25, soort: 'blauw', q: ritme(H.klaar, H.hef, 3) }); EXTRA.veren(p, w, v + .15); EXTRA.halo(p, w, v + .2); },
  duivel(p, x, y, v, { kijk = 1 } = {}) { const w = p.pop({ x, kijk, op: GROND - y, van: v, duur: .25, kop: 'boos', wie: 'paars', q: ritme(H.klaar, H.brul, 4) }); for (const s of [-1, 1]) vlak(p, 'inkt', kraal(w, [[4 * s, -9], [9 * s, -11], [16 * s, -20], [11 * s, -6], [4 * s, -9]]), v + .15, 'rood', .9, .06); EXTRA.vlerken(p, w, v + .15); EXTRA.staart(p, w, v + .15); },
  beeld(p, x, y, v, { kijk = -1 } = {}) { p.pop({ x, kijk, op: GROND - y + 7, van: v, duur: .2, wie: 'grijs', q: H.brul, kop: 'o' }); vlak(p, 'inkt', los(x, y, [[-20, 0], [-18, -7], [18, -7], [20, 0], [-20, 0]]), v + .1, 'grijs', .9); p.gloed(x, y - 40, 26, 46, 'grijs', .8, v); },
  lichtjes(p, x, y, v) { for (let i = 0; i < 4; i++) { const h = p.t * 1.3 + i * 1.57, a = x + 26 * Math.cos(h), b = y - 46 + 20 * Math.sin(h * 1.4); p.gloed(a, b, 15, 15, 'goud', .9, v + i * .06); p.zet('geel', rond(a, b, 5), v + i * .06, .06); } },
  fee(p, x, y, v, { kijk = 1 } = {}) { const w = p.pop({ x, kijk, op: GROND - y + 8 + Math.sin(p.t * 4) * 4, van: v, duur: .25, kop: 'blij', wie: 'roze', q: ritme(H.klaar, H.juich, 4) }); EXTRA.veren(p, w, v + .15); },
  spin(p, x, y, v, { stap = 0 } = {}) { vlak(p, 'inkt', rond(0, 0, 1).map(([a, b]) => [x - 10 + a * 17, y - 23 + b * 12]), v, 'umber', .8); vlak(p, 'inkt', rond(x + 13, y - 20, 8), v + .1, 'umber', .8); ogen(p, x + 16, y - 21, v + .2, 2.4); for (let i = 0; i < 8; i++) { const h = i % 4, k = i < 4 ? -1 : 1, z = Math.sin(p.t * 9 + stap + i * 1.7) * 2.5; p.zet('inkt', [[x - 6 + h * 5, y - 20], [x - 22 + h * 14 + k * 3, y - 34 + z], [x - 30 + h * 20 + k * 3, y]], v + .12 + i * .02, .06); } },
  vuurbal(p, x, y, v) { vlak(p, 'geel', rond(x, y - 19, 18), v, 'oranje', .8); for (const a of [-11, 0, 11]) p.vlam(x + a, y - 24 - (a ? 0 : 8), 20, v + .1); p.gloed(x, y - 20, 34, 30, 'rood', .4, v); },
  wapen(p, x, y, v, { stap = 0 } = {}) { p.zwaard([x, y - 34 + Math.sin(p.t * 4) * 3], stap ? 80 : 20 + Math.sin(p.t * 2) * 12, 1, v, 36, 'blauw'); p.gloed(x, y - 48, 20, 30, 'goud', .45, v); },
  wervel(p, x, y, v) { for (let k = 0; k < 6; k++) p.zet('blauw', Array.from({ length: 14 }, (_, i) => { const h = i / 13 * 5.6 + p.t * 8 + k, r = 7 + k * 5; return [x + Math.sin(p.t * 3 + k) * 3 + r * Math.cos(h), y - 5 - k * 12 + r * .22 * Math.sin(h)]; }), v + k * .04, .12); p.gloed(x, y - 36, 28, 40, 'hemel', .5, v); },
  ketel(p, x, y, v) { vlak(p, 'wapen', los(x, y, [[-22, -34], [22, -34], [20, -10], [10, -3], [-10, -3], [-20, -10], [-22, -34]]), v, 'lood', .8); for (const s of [-1, 1]) p.zet('wapen', los(x, y, [[12 * s, -5], [16 * s, 0]]), v + .14, .04); for (let i = 0; i < 4; i++) p.zet('geel', rond(x - 14 + i * 9, y - 40 - (p.t * 16 + i * 9) % 22, 3), v + .2, .04); p.gloed(x, y - 38, 24, 14, 'gif', .7, v); },
  ridder(p, x, y, v, { kijk = 1 } = {}) { const w = p.pop({ x, kijk, van: v, duur: .25, op: GROND - y, soort: 'blauw', q: ritme(H.klaar, H.hef, 3) }); p.zwaard(w.hand, 20, kijk, v + .2, 30, 'blauw'); },
};

// ── Kleine stukken ───────────────────────────────────────────────────────────
/** Iets komt aan: per stof net anders. */
export function inslag(p, x, y, b, soort = 'kracht', r = 1) {
  const [lijn, verf] = STOF[soort]; p.gloed(x, y, 22 * r, 22 * r, verf, .65, b, b + .9); p.raak(x, y, b, 1.15 * r, lijn === 'dun' ? 'rood' : lijn);
  if (soort === 'vuur') [-9, 4].forEach((d, i) => p.vlam(x + d, y + 14, 19 - i * 5, b + .08 + i * .08, { weg: b + 1.5 }));
  if (soort === 'ijs') for (const [a, c] of [[-14, 12], [0, 16], [13, 11]]) vlak(p, 'blauw', [[x + a - 4, GROND], [x + a, GROND - c - 6], [x + a + 5, GROND], [x + a - 4, GROND], [x + a - 4, GROND - .4]], b + .1, 'ijs', .8, .1);
  if (soort === 'bliksem') p.zet('geel', [[x + 7, 0], [x - 5, 24], [x + 5, 27], [x - 4, 50], [x + 4, 52], [x, y]], b - .05, .06, b + .3);
  if (soort === 'dood' || soort === 'schaduw') for (let i = 0; i < 4; i++) p.zet('inkt', [[x - 14 + i * 9, y + 12], [x - 11 + i * 9, y - 2 - i % 2 * 5], [x - 15 + i * 9, y - 14 - (p.t - b) * 9]], b + i * .05, .1, b + 1.1);
}
/** Een wolkje waar iemand verdween of verscheen. */
export const pof = (p, x, b, soort = 'kracht') => { const [lijn, verf] = STOF[soort], f = knip((p.t - b) / .6); if (p.t < b || p.t > b + .75) return; p.gloed(x, GROND - 36, 14 + f * 20, 26 + f * 16, verf, .75 * (1 - f * .8), -9); for (let i = 0; i < 9; i++) { const h = i * .7 + f, r = 12 + f * 28; p.zet(lijn, rond(x + r * Math.cos(h), GROND - 36 + r * 1.3 * Math.sin(h), 4.5 * (1 - f) + .8), -9); } };
const loopt = (van, tot, na) => (t) => (t > van && t < tot ? ritme(H.ren1, H.ren2, 15)(t) : t >= tot ? na : H.sta);
const zwaai = (soort) => [[A, 'zwiep'], [A + .5, STOF[soort]?.[2] || 'stro']];
/** Wat er met iemand gebeurt op tijd `b`: zijn plek, houding, draai en gezicht. */
const lot = (doet, x, b, kant = 1) => ({
  au: { x, q: klappen(b), kop: [[0, 'gewoon'], [b, 'o']] }, dood: { x, ...om(b), kop: [[0, 'boos'], [b, 'x']] }, om: { x, ...om(b), kop: [[0, 'gewoon'], [b, 'x']] },
  duw: { x: [[0, x], [b, x], [b + .35, x + 42 * kant], [b + .5, x + 46 * kant]], q: [[0, H.sta], [b, H.sta], [b + .1, H.val], [b + .5, H.moe]], kop: [[0, 'gewoon'], [b, 'o']] },
  trek: { x: [[0, x], [b, x], [b + .5, x - 34 * kant]], q: [[0, H.sta], [b, H.sta], [b + .15, H.trek]], kop: [[0, 'gewoon'], [b, 'o']] },
  bang: { x: [[0, x], [b + .5, x], [b + 1.6, kant > 0 ? 365 : -45]], q: (t) => (t < b ? H.sta : t < b + .5 ? H.bang : ritme(H.ren1, H.ren2, 15)(t)), kop: [[0, 'boos'], [b, 'o']], om: b + .5 },
  krimp: { x, q: [[0, H.sta], [b, H.sta], [b + .2, H.bang]], kop: [[0, 'boos'], [b, 'o']] }, suf: { x, q: [[0, H.sta], [b, H.sta], [b + .3, H.suf]], kop: [[0, 'boos'], [b, 'dicht']] },
  kniel: { x, q: [[0, H.sta], [b, H.sta], [b + .3, H.buiging]], kop: [[0, 'boos'], [b, 'dicht']] }, stil: { x, q: [[0, H.klaar], [b, H.wijs]], kop: [[0, 'boos'], [b, 'o']] }, hart: { x, q: [[0, H.klaar], [b, H.klaar], [b + .3, H.wijs]], kop: [[0, 'boos'], [b, 'blij']] },
  zwak: { x, q: [[0, H.klaar], [b, H.klaar], [b + .3, H.moe]], kop: [[0, 'boos'], [b, 'o']] }, niets: { x, q: H.sta, kop: 'gewoon' },
}[doet]);
/** Stofwolkjes van iemand die ervandoor gaat. */
const stof = (p, x, b, kant = 1) => { for (let i = 0; i < 3; i++) { const v = b + i * .16; if (p.t > v && p.t < v + .6) p.zet('dun', rond(x + kant * (14 + i * 30), GROND - 4 - (p.t - v) * 9, 3.5 + (p.t - v) * 9), v, .1); } };
/** Een tegenstander met zijn lot. */
export const ander = (p, x, doet, b, { kijk = -1, van = .55, wie = 'vijand', stil } = {}) => { const l = lot(doet, x, b, -kijk), w = p.pop({ ...l, om: 0, kijk: l.om ? [[0, kijk], [l.om, -kijk]] : kijk, van, duur: .4, wie }); if (doet === 'bang') stof(p, x, b + .6, -kijk); if (doet === 'hart') { p.hart(w.kop[0] - 7, w.kop[1] - 22, 6, b + .2); p.hart(w.kop[0] + 8, w.kop[1] - 28, 4.5, b + .35); } if (!stil && (doet === 'suf' || doet === 'zwak')) p.duizel(w.kop, b + .2); return w; };
/** Een vriend die ergens van opknapt. */
const maat = (p, x, b, { van = .55, eerst = H.sta, na = H.juich, kijk = -1, gezicht = 'gewoon' } = {}) => p.pop({ x, kijk, van, duur: .4, wie: 'vriend', q: [[0, eerst], [b, eerst], [b + .3, na]], kop: [[0, gezicht], [b, 'blij']] });

// ── De scènes ────────────────────────────────────────────────────────────────
/** Een kring om je heen: vrienden krijgen iets, vijanden hebben er last van. */
export const aura = (tekst, { soort = 'licht', vrienden = 1, vijanden = 1, ding, doet = 'krimp', roep, houding = 'juich' } = {}) => T(5.2, [[A + .3, STOF[soort][2]], [A + 1, 'glans']], (p) => {
  const [lijn, verf] = STOF[soort], b = A + .4; p.grond(); p.gloed(160, 88, 118, 50, verf, .4, b); p.pop({ x: 160, q: [[0, H.sta], [A, H.sta], [b, H[houding]]], kop: [[0, 'gewoon'], [b, 'blij']] }); p.ring(160, GROND + 1, 118, 12, b, lijn, .5);
  if (p.t > b) for (let k = 0; k < 3; k++) { const f = ((p.t - b) * .55 + k / 3) % 1, r = 20 + f * 94; p.zet(lijn, rond(0, 0, 1).slice(1, 12).map(([a, c]) => [160 + a * r, GROND + 1 + c * r * .1]), -9); }
  for (let i = 0; i < vrienden; i++) { const x = 92 - i * 46, c = b + .4 + i * .2; maat(p, x, c, { kijk: 1 }); leg(p, ding, x, 32, c + .1); }
  for (let i = 0; i < vijanden; i++) { const x = (doet === 'duw' ? 212 : 228) + i * 46, c = b + .5 + i * .2; ander(p, x, doet, c, {}); if (doet === 'au') inslag(p, x - 4, 78, c, soort); }
  if (roep) p.zeg(roep, 160, 20, b + .5); uitleg(p, tekst, b + 1);
});
/** Weg hier, en daar weer terug. `slaat`: achter iemand. `mee`: samen. `wissel`: je ruilt met een vriend. */
export const spring = (tekst, { soort = 'kracht', slaat, mee, wissel, schade, ontwijk, onzichtbaar, terug, roep } = {}) => T(slaat ? 5.4 : 5.1, [[A + .35, STOF[soort][2]], [A + .8, 'adem'], ...(slaat ? [[A + 1.5, 'stro']] : [])], (p) => {
  const b = A + .4, c = b + .4, x2 = slaat ? 268 : 236, d = c + .65; p.grond();
  p.pop({ x: 72, q: [[0, H.klaar], [A, H.klaar], [b, H.hurk]], weg: b }); if (slaat) { ander(p, 214, 'au', d, { van: .5 }); if (p.t > d) inslag(p, 220, 76, d, soort); }
  if (mee) p.pop({ x: 40, q: H.sta, weg: b, wie: 'vriend', van: .5, duur: .3 }); if (wissel) p.pop({ x: x2, q: H.bang, kijk: -1, kop: 'o', weg: b, wie: 'vriend', van: .5 });
  if (schade) { ander(p, 128, schade === true ? 'au' : schade, b + .1); if (p.t > b) inslag(p, 122, 78, b + .1, soort); }
  if (ontwijk) { p.pop({ x: 152, q: [[0, H.klaar], [A, H.klaar], [A + .2, H.zwaai1], [b + .05, H.zwaai2]], kijk: -1, kop: [[0, 'boos'], [c, 'o']], wie: 'vijand', van: .5 }); p.zeg('?', 152, 44, c); }
  if (p.t > c) { const w = p.pop({ x: x2, kijk: slaat ? -1 : 1, van: c, duur: .05, wie: 'held', soort: onzichtbaar ? 'dun' : 'inkt', q: slaat ? [[c, H.klaar], [d - .2, H.zwaai1], [d, H.zwaai2]] : [[c, H.hurk], [c + .4, H.klaar]], kop: 'blij' }); if (slaat) p.zwaard(w.hand, [[c, 14], [d - .2, -62], [d, 86]], -1, c, 28); }
  if (mee) p.pop({ x: 284, van: c + .1, duur: .05, wie: 'vriend', q: H.juich, kop: 'blij' }); if (wissel) p.pop({ x: 72, van: c, duur: .05, wie: 'vriend', q: H.juich, kop: 'blij' });
  for (const x of mee ? [72, 40] : [72]) pof(p, x, b, soort); for (const x of mee ? [x2, 284] : [x2]) pof(p, x, c, soort);
  p.zet(STOF[soort][0], Array.from({ length: 12 }, (_, i) => [meng(84, x2 - 14, i / 11), 52 - Math.sin(i / 11 * Math.PI) * 22]), b, .35, c + 1.2);
  if (terug) p.zeg(terug, 72, 90, c + .5); if (roep) p.zeg(roep, 160, 20, c + .5); uitleg(p, tekst, d + .2);
});

const kraal = (w, l) => l.map(w.hoofd);
/** Wat er aan iemand verandert. */
export const EXTRA = {
  horens(p, w, v) { for (const s of [-1, 1]) vlak(p, 'inkt', kraal(w, [[4 * s, -8], [12 * s, -12], [12 * s, -26], [6 * s, -15], [4 * s, -8]]), v, 'zand', .8); },
  gewei(p, w, v) { for (const s of [-1, 1]) { p.zet('inkt', kraal(w, [[4 * s, -8], [12 * s, -19], [9 * s, -31]]), v, .1); p.zet('inkt', kraal(w, [[12 * s, -19], [22 * s, -24]]), v + .08, .05); p.was(kraal(w, [[4 * s, -8], [12 * s, -19], [9 * s, -31]]), 'rood', .6, v, { dik: 4 }); } },
  klauwen(p, w, v) { for (const h of [w.hand, w.hand2]) for (const d of [-4, 0, 4]) p.zet('wapen', [[h[0], h[1] + d * .5], [h[0] + (h === w.hand ? 11 : -11) * w.kijk, h[1] + d * 1.6 + 2]], v, .06); },
  veren(p, w, v) { const f = Math.sin(p.t * 7) * 5; for (const s of [-1, 1]) vlak(p, 'inkt', [w.borst, [w.borst[0] + 16 * s, w.borst[1] - 24 - f], [w.borst[0] + 48 * s, w.borst[1] - 32 - f], [w.borst[0] + 44 * s, w.borst[1] - 14 - f * .5], [w.borst[0] + 34 * s, w.borst[1] - 2], [w.borst[0] + 22 * s, w.borst[1] + 10], w.borst], v, 'ijs', .8, .2); },
  vlerken(p, w, v) { const f = Math.sin(p.t * 7) * 5; for (const s of [-1, 1]) vlak(p, 'inkt', [w.borst, [w.borst[0] + 20 * s, w.borst[1] - 30 - f], [w.borst[0] + 50 * s, w.borst[1] - 26 - f], [w.borst[0] + 40 * s, w.borst[1] - 10], [w.borst[0] + 34 * s, w.borst[1] + 8], [w.borst[0] + 24 * s, w.borst[1] - 3], [w.borst[0] + 15 * s, w.borst[1] + 12], w.borst], v, 'rood', .6, .2); },
  staart(p, w, v) { p.zet('inkt', Array.from({ length: 7 }, (_, i) => [w.heup[0] - w.kijk * i * 5, w.heup[1] + 4 + Math.sin(i * .8 + p.t * 4) * 5]), v, .12); },
  gloed(p, w, v, k = 'goud') { p.gloed(w.x, GROND - 38, 34, 50, k, .5, v); p.stralen(w.x, GROND - 40, 34, 44, v, { n: 14 }); },
  schaduw(p, w, v) { p.gloed(w.x, GROND - 36, 32, 48, 'nacht', .75, v); for (let i = 0; i < 6; i++) p.zet('inkt', Array.from({ length: 5 }, (_, j) => [w.x - 24 + i * 9 + Math.sin(j + p.t * 3 + i) * 3, GROND - 4 - j * 9 - i % 2 * 8]), v + i * .03, .1); },
  harnas(p, w, v) { vlak(p, 'wapen', [[w.borst[0] - 10, w.borst[1] - 2], [w.borst[0] + 10, w.borst[1] - 2], [w.heup[0] + 9, w.heup[1] + 4], [w.heup[0] - 9, w.heup[1] + 4], [w.borst[0] - 10, w.borst[1] - 2]], v, 'grijs', .9); vlak(p, 'wapen', kraal(w, [[-11, 4], [-11, -8], [0, -14], [11, -8], [11, -2], [-2, -2], [-2, 6], [-11, 4]]), v + .1, 'grijs', .9); for (const h of [w.hand, w.hand2]) vlak(p, 'wapen', rond(h[0], h[1], 4.6), v + .16, 'oker'); },
  kroon(p, w, v) { vlak(p, 'geel', kraal(w, [[-9, -8], [-12, -21], [-4, -14], [0, -25], [4, -14], [12, -21], [9, -8], [-9, -8]]), v, 'goud', .9); },
  halo(p, w, v) { p.zet('geel', rond(0, 0, 1).map(([a, b]) => w.hoofd([a * 13, b * 3.6 - 19])), v, .12); p.gloed(w.kop[0], w.kop[1] - 6, 22, 22, 'goud', .45, v); },
  tentakels(p, w, v) { for (const s of [-1, 1]) for (const k of [0, 1]) p.zet('inkt', Array.from({ length: 8 }, (_, i) => [w.borst[0] + s * (4 + i * 6), w.borst[1] + 6 - i * (k ? 5 : -1) + Math.sin(i * .9 + p.t * 5 + k * 2 + s) * 4]), v + k * .06, .14); p.gloed(w.x, GROND - 50, 44, 34, 'gif', .4, v); },
  armen(p, w, v) { for (const s of [-1, 1]) for (const k of [0, 1]) { const z = Math.sin(p.t * 4 + k) * 4, e = [w.borst[0] + 36 * s, w.borst[1] - 20 + k * 30 + z], l = [w.borst, [w.borst[0] + 18 * s, w.borst[1] - 14 + k * 26], e]; p.zet('blauw', l, v + k * .05, .1); p.was(l, 'lila', .6, v, { dik: 8 }); vlak(p, 'blauw', rond(e[0], e[1], 5.5), v + .12, 'lila'); } },
  lijf(p, w, v) { vlak(p, 'blauw', rond(0, 0, 1).map(([a, b]) => [w.x + a * 33, GROND - 42 + b * 46]), v, 'lila', .5, .25); },
  vuur(p, w, v, k) { for (const [a, b, h] of [[-13, 0, 22], [12, 0, 25], [0, -76, 20], [-20, -36, 15], [20, -40, 15]]) p.vlam(w.x + a, GROND + b, h, v + Math.abs(a) * .006, { soort: k || 'geel' }); },
  ijs(p, w, v) { for (const [a, b] of [[-15, 22], [-7, 14], [9, 17], [17, 25]]) vlak(p, 'blauw', [[w.x + a - 5, GROND], [w.x + a, GROND - b], [w.x + a + 5, GROND], [w.x + a - 4, GROND], [w.x + a - 5, GROND]], v, 'ijs', .9); p.gloed(w.x, GROND - 40, 32, 46, 'ijs', .6, v); for (let i = 0; i < 8; i++) { const y = (i * 23 + p.t * 30) % 96; p.zet('blauw', rond(w.x - 30 + i * 9, 30 + y, 1.2), v, .02); } },
  bliksem(p, w, v) { for (const s of [-1, 1]) { const z = Math.floor(p.t * 8) % 3 * 3; p.zet('geel', [[w.x + 14 * s, GROND - 82], [w.x + (26 + z) * s, GROND - 62], [w.x + 18 * s, GROND - 58], [w.x + (33 - z) * s, GROND - 34], [w.x + 22 * s, GROND - 30], [w.x + 30 * s, GROND - 6]], v, .1); } p.gloed(w.x, GROND - 40, 34, 48, 'goud', .4, v); },
  water(p, w, v) { for (let k = 0; k < 3; k++) p.zet('blauw', Array.from({ length: 15 }, (_, i) => { const h = i / 14 * Math.PI * 2 + p.t * 3 + k; return [w.x + (28 + k * 5) * Math.cos(h), GROND - 14 - k * 22 + 6 * Math.sin(h)]; }), v + k * .08, .16); p.gloed(w.x, GROND - 36, 38, 46, 'zee', .45, v); },
  schubben(p, w, v) { for (const [a, b] of [[0, 4], [-5, 11], [5, 11], [0, 18]]) vlak(p, 'geel', los(w.borst[0] + a, w.borst[1] + b, [[-4, -2], [0, -4], [4, -2], [0, 5], [-4, -2]]), v + b * .006, 'sap', .8, .05); },
  schors(p, w, v) { for (const [a, b] of [[-5, 6], [0, 12], [5, 7]]) p.zet('inkt', los(w.borst[0] + a, w.borst[1] + b, [[0, -4], [1, 4]]), v, .05); for (const [a, b] of [[-14, -6], [12, -9], [0, -17]]) DING.blad(p, w.kop[0] + a, w.kop[1] + b, v + .1); p.gloed(w.x, GROND - 34, 26, 42, 'mos', .6, v); },
  sporen(p, w, v) { for (let i = 0; i < 16; i++) { const h = i * 2.4 + p.t * .9, r = 26 + i % 4 * 7; p.zet('geel', rond(w.x + r * Math.cos(h), GROND - 42 + r * Math.sin(h) * 1.05, 1.7), v + i * .012, .03); } p.gloed(w.x, GROND - 42, 42, 48, 'gif', .45, v); },
  sterren(p, w, v) { const l = [w.kop, w.borst, w.hand, w.hand2, w.heup, [w.x + 9, GROND - 2], [w.x - 9, GROND - 2]]; p.gloed(w.x, GROND - 40, 30, 48, 'indigo', .65, v); l.forEach(([x, y], i) => p.stralen(x, y, .6, 4.6 + Math.sin(p.t * 5 + i), v + i * .04, { n: 5 })); },
  ogen(p, w, v) { [[-16, -10], [15, -14], [-24, 14], [26, 8], [0, -26]].forEach(([a, b], i) => DING.oog(p, w.kop[0] + a, w.kop[1] + b, v + i * .06, 'rood')); },
  schild(p, w, v) { vlak(p, 'blauw', rond(0, 0, 1).map(([a, b]) => [w.x + a * 32, GROND - 40 + b * 47]), v, 'hemel', .35, .3); },
  zwerm(p, w, v) { WEZEN.zwerm(p, w.x, GROND - 4, v, { r: 36, n: 20 }); },
  spieren(p, w, v) { for (const h of [w.hand, w.hand2]) { const m = meng(w.borst, h, .5); vlak(p, 'inkt', rond(m[0], m[1] - 2, 6), v, '#eab98d', .8); } p.stralen(w.kop[0], w.kop[1], 13, 19, v, { n: 9, soort: 'rood' }); },
  noten(p, w, v) { for (let i = 0; i < 4; i++) p.noot(w.x - 38 + i * 24, 44 + Math.sin(p.t * 4 + i) * 6, v + i * .08); },
  masker(p, w, v) { DINGEN.masker(p, w.kop[0] + 3 * w.kijk, w.kop[1] - 1, v); },
};
const groei = (q, f) => meng(q, Object.fromEntries(Object.entries(q).map(([k, [a, b]]) => [k, [a * 1.45, b * 1.36]])), f);
/** Je verandert. `extra`: wat eraan komt. `groot`: en je groeit. `doet`: wat je tegenover je daarvan vindt. */
export const vorm = (tekst, { extra = ['gloed'], soort = 'kracht', groot, doet, plus, roep, dier } = {}) => T(5.2, [[A + .3, STOF[soort][2]], [A + .6, doet ? 'brul' : 'glans']], (p) => {
  const b = A + .5, x = doet ? 104 : groot ? 104 : 160, f = groot ? baan(p.t, [[b, 0], [b + .5, 1]]) : 0; p.grond();
  if (p.t > b) p.gloed(x, GROND - 40, 40 + groot * 14 || 40, 52, STOF[soort][1], .4, b); if (p.t > b && p.t < b + .5) p.stralen(x, GROND - 42, 26, 52, b, { n: 16, soort: STOF[soort][0] === 'dun' ? 'inkt' : STOF[soort][0], weg: b + .5 });
  const w = p.pop({ x, q: groei(baan(p.t, [[0, H.sta], [A, H.sta], [b - .1, H.hurk], [b + .2, H.brul], [b + 1.4, H.brul], [b + 1.7, H.klaar]]), f), kop: [[0, 'gewoon'], [A, 'dicht'], [b, 'boos'], [b + 1.5, 'blij']] });
  if (dier && p.t > b) WEZEN[dier](p, x - 50, GROND, b + .2, {}); extra.forEach((e, i) => EXTRA[e](p, w, b + i * .16));
  if (doet) { ander(p, 236, doet, b + .5); if (doet === 'au') inslag(p, 230, 78, b + .5, soort); }
  if (plus) p.zeg(plus, doet ? 236 : x + 84, 46, b + .7, Infinity, 96); if (roep) p.zeg(roep, 160, 20, b + .8); uitleg(p, tekst, b + 1);
});
/** Omhoog. */
export const vlieg = (tekst, { vleugel = 'veren', soort = 'wind', mee, plus } = {}) => T(5, [[A + .3, 'vleugel'], [A + 1, 'vleugel']], (p) => {
  const b = A + .4, h = baan(p.t, [[b, 0], [b + .9, 22]]) + (p.t > b + .9 ? Math.sin((p.t - b) * 3) * 2 : 0), x = p.nu([[0, 90], [b, 90], [b + 1.6, 176]]); p.grond(); p.gloed(x, GROND - h - 34, 40, 40, STOF[soort][1], .4, b);
  const w = p.pop({ x, op: h, q: [[0, H.sta], [b - .2, H.hurk], [b, H.spring], [b + 1, H.juich]], kop: [[0, 'gewoon'], [b, 'blij']] }); if (vleugel) EXTRA[vleugel]?.(p, w, b); if (soort !== 'wind' || !vleugel) p.zet(STOF[soort][0], Array.from({ length: 18 }, (_, i) => [x + Math.cos(i * .9 + p.t * 9) * (8 + i), GROND - h + 4 + i * h / 22]), b, .2);
  if (mee) { const v = p.pop({ x: x - 62, op: h * .8, wie: 'vriend', van: .5, q: [[0, H.sta], [b, H.spring], [b + 1, H.juich]], kop: [[0, 'gewoon'], [b, 'o']] }); if (vleugel) EXTRA[vleugel]?.(p, v, b + .1); }
  for (const [a, y] of [[40, 60], [262, 74], [284, 50]]) p.streep(a, y, 20, b + .2); p.pijl([254, GROND - 6], [254, 74], b + .7); if (plus) p.zeg(plus, 272, 62, b + .9, Infinity, 96); uitleg(p, tekst, b + 1.2);
});

/** Je slaat, en er gebeurt iets extra's. */
export const slaan = (tekst, { n = 1, wapen = 'zwaard', soort, doet = 'au', plus, roep, gloei, extra, twee } = {}) => T(4.6 + n * .5, Array.from({ length: n }, (_, i) => [[A + i * .5, 'zwiep'], [A + .35 + i * .5, 'stro']]).flat().concat(soort ? [[A + .4 + (n - 1) * .5, STOF[soort][2]]] : []), (p) => {
  const bs = Array.from({ length: n }, (_, i) => A + .35 + i * .5), b = bs.at(-1); p.grond(); let w;
  if (wapen === 'zwaard') { w = vechter(p, 104, bs); if (gloei && soort) { p.gloed(w.hand[0] + 4, w.hand[1] - 12, 16, 20, STOF[soort][1], .7, A - .2); p.stralen(w.hand[0], w.hand[1] - 14, 14, 21, A - .2, { n: 8, soort: STOF[soort][0] === 'dun' ? 'inkt' : STOF[soort][0] }); } }
  else { w = p.pop({ x: 128, q: [[0, H.klaar], ...bs.flatMap(c => [[c - .28, H.klaar], [c - .12, H.stoot1], [c, H.stoot2], [c + .1, H.stoot2]]), [b + .5, H.klaar]] }); if (wapen === 'klauw') EXTRA.klauwen(p, w, .8); if (soort) for (const h of [w.hand, w.hand2]) { p.gloed(h[0], h[1], 11, 11, STOF[soort][1], .7, .9); p.zet(STOF[soort][0] === 'dun' ? 'inkt' : STOF[soort][0], rond(h[0], h[1], 7), .9, .08); } }
  if (extra) EXTRA[extra](p, w, .9); const v = ander(p, 192, doet, b); if (n > 1) bs.slice(0, -1).forEach((c, i) => p.raak(184, 70 + i % 3 * 9, c, 1.1));
  if (soort) inslag(p, 186, 78, b, soort, 1.1); else p.raak(184, 76, b, 1.6); if (twee) { ander(p, 250, 'au', b + .3); inslag(p, 244, 78, b + .3, soort || 'kracht'); p.zet(STOF[soort || 'kracht'][0], [[200, 70], [222, 58], [242, 70]], b + .1, .15, b + 1); }
  if (doet === 'stil') { p.ring(v.x, GROND - 1, 20, 6, b + .2, 'blauw'); p.zeg('Speed 0', v.x + 28, 44, b + .5); } if (plus) p.zeg(plus, 246, twee ? 38 : 46, b + .25, Infinity, 96); if (roep) p.zeg(roep, 160, 20, b + .7); uitleg(p, tekst, b + 1);
});
/** Iets dat ver vliegt. */
export const schiet = (tekst, { wat = 'bol', soort = 'kracht', n = 1, doet = 'au', plus, bocht, roep, blijft } = {}) => T(4.9, [[A + .25, wat === 'pijl' ? 'schot' : STOF[soort][2]], [A + .6, 'stro']], (p) => {
  const b = A + .35, c = b + .3, xs = n === 1 ? [232] : n === 2 ? [200, 258] : [176, 224, 272], [lijn, verf] = STOF[soort]; p.grond();
  const w = p.pop({ x: 62, q: wat === 'pijl' ? H.mik : [[0, H.klaar], [b - .2, H.gooi1], [b, H.gooi2], [b + .6, H.klaar]], kop: [[0, 'gewoon'], [c + .3, 'blij']] }); if (wat === 'pijl') { p.schietboog(w.hand, 1, .75, baan(p.t, [[A, 0], [b - .05, 13], [b, 0]])); p.gloed(w.hand[0] + 6, w.hand[1], 14, 14, verf, .7, .9, b); }
  xs.forEach((x, i) => { const d = c + (n > 1 && bocht ? i * .3 : 0), y = 74; ander(p, x, doet, d);
    if (bocht && !i) { const l = Array.from({ length: 14 }, (_, j) => { const f = j / 13; return [meng(92, x - 6, f), 70 - Math.sin(f * Math.PI) * 44]; }); p.zet(lijn, l, b, d - b, d + 1.1); p.was(l, verf, .5, b, { dik: 5, weg: d + .8 }); }
    else if (bocht) p.zet(lijn, [[xs[i - 1] + 4, 66], [(xs[i - 1] + x) / 2, 46], [x - 6, 70]], d - .25, .22, d + 1);
    else if (wat === 'straal') { const l = [[94, 70], [(94 + x) / 2, 69 + Math.sin(p.t * 40) * 2], [x - 8, y]]; if (p.t > b && p.t < b + .7) { p.zet(lijn, l, b, .1); p.was(l, verf, .8, b, { dik: 9 }); } }
    else if (wat === 'pijl') { p.schicht([92, 70], [x - 5, y + i * 4], b, .25, 'steekt'); if (p.t > b && p.t < c) p.gloed(meng(92, x, (p.t - b) / .3), 72, 12, 8, verf, .7, -9); }
    else if (wat === 'mes') { const f = knip((p.t - b) / .3); if (p.t > b && f < 1) p.zwaard([meng(92, x, f), 72], 90, 1, -9, 20, 'blauw'); }
    else p.bol([92, 70], [x - 6, y], b, .3, 8, lijn === 'dun' ? 'inkt' : lijn);
    inslag(p, x - 5, y, d, soort); if (blijft) leg(p, blijft, x, 32, d + .3); });
  if (plus) p.zeg(plus, 250, 44, c + .3, Infinity, 96); if (roep) p.zeg(roep, 62, 20, b); blijft || doet === 'hart' ? uitleg(p, tekst, c + .9) : uitleg(p, tekst, c + .9);
});
/** Je geeft iets aan je vrienden. */
export const schenk = (tekst, { ding = 'hart', n = 1, soort = 'licht', eerst = 'sta', na = 'juich', plus, roep, zelf } = {}) => T(5 + n * .12, [[A + .3, 'adem'], ...Array.from({ length: n }, (_, i) => [A + .8 + i * .2, 'glans'])], (p) => {
  const b = A + .35, xs = !n ? [] : n === 1 ? [222] : n === 2 ? [188, 252] : [160, 214, 268], [lijn, verf] = STOF[soort]; p.grond(); const w = p.pop({ x: 66, q: [[0, H.sta], [A, H.sta], [b, H.gooi2], [b + .7, H.klaar]], kop: [[0, 'gewoon'], [b + .8, 'blij']] });
  p.gloed(w.hand[0], w.hand[1], 15, 15, verf, .7, A, b + .4); xs.forEach((x, i) => { const c = b + .5 + i * .2, f = knip((p.t - b - i * .2) / .5); maat(p, x, c, { eerst: H[eerst], na: H[na], gezicht: eerst === 'moe' ? 'x' : 'gewoon', van: .5 + i * .1 });
    if (p.t > b + i * .2) { const l = Array.from({ length: 9 }, (_, j) => { const g = j / 8; return [meng(98, x, g), meng(72, 34, g) - Math.sin(g * Math.PI) * 24]; }); p.zet(lijn, l, b + i * .2, .5, c + .5); p.gloed(...l[Math.round(f * 8)], 13, 13, verf, .7, -9, c + .1); } p.gloed(x, 84, 26, 48, verf, .4, c); leg(p, ding, x, 32, c); });
  if (zelf) { leg(p, ding, 66, 34, b + .8); p.gloed(66, 88, 32, 50, verf, .5, b + .7); } if (plus) n > 1 ? p.zeg(plus, 66, 20, b + 1, Infinity, 96) : p.zeg(plus, 150, 86, b + 1, Infinity, 96); if (roep) p.zeg(roep, 66, 20, A, b + .9); uitleg(p, tekst, b + 1 + n * .15);
});
/** Er komt een klap aan, en jij doet er iets aan. `zelf`: hij is voor jou. `terug`: hij krijgt hem terug. */
export const vang = (tekst, { met = 'schild', soort = 'kracht', zelf, terug, plus, roep, half } = {}) => T(terug ? 5.6 : 5.1, [[A + .3, 'schot'], [A + .6, met === 'lijf' ? 'stro' : 'schram'], ...(terug ? [[A + 1.2, STOF[terug === true ? soort : terug][2]]] : [])], (p) => {
  const b = A + .6, wx = zelf ? 122 : 176, vx = 272, [lijn, verf] = STOF[soort], blok = met === 'lijf' ? wx + 34 : wx + 30; p.grond();
  const w = p.pop(met === 'lijf' ? { x: [[0, 70], [A + .1, 70], [b - .05, blok]], q: (t) => (t < A + .1 ? H.sta : t < b - .05 ? ritme(H.ren1, H.ren2, 15)(t) : baan(t, [[b, H.brul], [b + .1, H.au], [b + .6, H.klaar]])), kop: [[0, 'gewoon'], [b, 'o'], [b + .6, 'blij']] } : { x: zelf ? wx : 66, q: [[0, H.sta], [A, H.sta], [A + .25, zelf ? H.brul : H.wijs], [b + .8, zelf ? H.brul : H.wijs], [b + 1.1, H.klaar]], kop: [[0, 'gewoon'], [b + .5, 'blij']] });
  if (!zelf) maat(p, wx, b + .3, { eerst: H.bang, na: H.klaar, gezicht: 'o', kijk: 1 }); if (terug) { ander(p, vx, 'au', b + .75); p.bol([blok + 4, 72], [vx - 6, 76], b + .45, .3, 8, STOF[terug === true ? soort : terug][0].replace('dun', 'inkt')); inslag(p, vx - 6, 78, b + .75, terug === true ? soort : terug); } else p.pop({ x: vx, kijk: -1, q: [[0, H.klaar], [b - .35, H.gooi1], [b - .2, H.gooi2], [b + .5, H.klaar]], kop: [[0, 'boos'], [b + .3, 'o']], wie: 'vijand', van: .55 });
  p.schicht([vx - 24, 70], [blok + 4, 74], b - .22, .22, half ? 'steekt' : 'ketst'); p.raak(blok + 2, 74, b, 1.3, lijn === 'dun' ? 'rood' : lijn);
  if (met === 'schild') vlak(p, lijn === 'dun' ? 'inkt' : lijn, [...Array.from({ length: 9 }, (_, i) => { const h = (-64 + i * 16) * Math.PI / 180; return [blok - 22 + 26 * Math.cos(h), 82 + 46 * Math.sin(h)]; }), [blok - 6, 82], [blok - 11, 42]], A + .15, verf, .6, .2);
  else if (met === 'geest') WEZEN.geest(p, blok - 1, GROND, A + .15, {}); else if (met === 'tentakel') WEZEN.tentakel(p, blok - 4, GROND, A + .1, { h: 70 }); else if (met === 'zwaard') { const u = p.zwaard([blok - 12, 88], 30, 1, A + .2, 34); p.raak(...u, b, .8); } else if (met === 'spiegel') p.pop({ x: blok - 4, soort: 'blauw', van: A + .15, duur: .15, q: H.brul, weg: b + .5 }); else if (met !== 'lijf') leg(p, met, blok - 6, 72, A + .15);
  if (plus) p.zeg(plus, blok + 44, 48, b + .3, Infinity, 96); if (roep) p.zeg(roep, 160, 20, b + .6); uitleg(p, tekst, b + 1 + (terug ? .3 : 0));
});
/** Er komt iemand bij. `uit`: een ring, een graf of een boek. */
export const roep = (tekst, { wat = 'geest', n = 1, soort = 'kracht', uit = 'ring', doet = 'bijt', plus, zeg, blauw } = {}) => T(5.3, [[A + .3, STOF[soort][2]], [A + .7, wat === 'wolf' || wat === 'draak' ? 'grom' : 'glans'], ...(doet === 'bijt' ? [[A + 1.7, 'stro']] : [])], (p) => {
  const b = A + .4, c = b + 1.2, [lijn, verf] = STOF[soort], bijt = doet === 'bijt'; p.grond(); p.pop({ x: 54, q: [[0, H.sta], [A, H.sta], [b, H.wijs]], kop: [[0, 'gewoon'], [b + .4, 'blij']] });
  if (bijt) { ander(p, 268, 'au', c); inslag(p, 262, 80, c, soort); } else if (doet === 'geneest') { maat(p, 256, c, { eerst: H.moe, gezicht: 'x' }); p.hart(256, 34, 8, c); }
  const xs = n === 1 ? [160] : n === 2 ? [130, 186] : [116, 156, 196]; xs.forEach((x0, i) => { const d = b + .15 + i * .18, op = baan(p.t, [[d, uit === 'niets' ? 0 : 30], [d + .5, 0]]), x = bijt ? baan(p.t, [[c - .4, x0], [c - .05, Math.min(226, x0 + 40)], [c + .3, x0 + 12]]) : x0;
    if (uit === 'ring') { p.ring(x0, GROND + 1, 25, 6, A + .1 + i * .1, lijn === 'dun' ? 'inkt' : lijn); p.gloed(x0, GROND - 14, 28, 24, verf, .6, A + .2 + i * .1, d + .7); } if (uit === 'graf') { p.zet('inkt', [[x0 - 22, GROND], [x0 - 12, GROND - 6], [x0, GROND - 8], [x0 + 13, GROND - 5], [x0 + 22, GROND]], .8 + i * .1, .15); p.was([[x0 - 22, GROND], [x0 - 12, GROND - 6], [x0, GROND - 8], [x0 + 13, GROND - 5], [x0 + 22, GROND]], 'umber', .7, .9); }
    if (p.t > d) WEZEN[wat](p, x, GROND + op * .6, d, { blauw, kijk: 1, stap: bijt && p.t > c - .4 && p.t < c + .3 ? p.t * 14 : 0 }); if (p.t > d && p.t < d + .6) p.stralen(x0, GROND - 28, 26, 40, d, { n: 11, soort: lijn === 'dun' ? 'inkt' : lijn, weg: d + .6 }); });
  if (plus) p.zeg(plus, xs.at(-1) + 8, 42, b + 1, Infinity, 96); if (zeg) p.zeg(zeg, 60, 20, A, b + 1); uitleg(p, tekst, c + .35);
});
/** Ze worden bang, verliefd of stil van je. `hoe` is een regel uit `lot`. */
export const indruk = (tekst, { hoe = 'bang', soort = 'geest', roep, n = 2, extra, houding = 'brul', ding, plus } = {}) => T(5.2, [[A + .2, hoe === 'hart' ? 'luit' : hoe === 'bang' || hoe === 'krimp' ? 'grom' : 'adem'], [A + .8, hoe === 'bang' ? 'stap' : 'duizel']], (p) => {
  const b = A + .35, [lijn, verf] = STOF[soort]; p.grond(); const w = p.pop({ x: 74, q: [[0, H.klaar], [A, H.klaar], [b, H[houding]]], kop: [[0, 'gewoon'], [b, hoe === 'hart' ? 'blij' : 'boos']] }); if (extra) EXTRA[extra](p, w, b - .2);
  for (let i = 0; i < 3; i++) { const r = 30 + i * 22 + ((p.t * 34) % 22), l = Array.from({ length: 8 }, (_, j) => { const h = (-34 + j * 9.7) * Math.PI / 180; return [84 + r * Math.cos(h), 72 + r * Math.sin(h)]; }); p.zet(lijn === 'dun' ? 'inkt' : lijn, l, b + .05 + i * .1, .1, b + 1.6); p.was(l, verf, .6, b + .05 + i * .1, { dik: 7, weg: b + 1.6 }); }
  const xs = n === 1 ? [222] : n === 2 ? [196, 248] : [178, 222, 266]; xs.forEach((x, i) => ander(p, x, hoe, b + .35 + i * .12, { stil: !!ding })); if (ding) leg(p, ding, 222, 32, b + .7); if (plus) p.zeg(plus, 264, 52, b + .8, Infinity, 96); if (roep) p.zeg(roep, 78, 20, b); uitleg(p, tekst, b + 1.4);
});
/** Je ziet iets dat een ander niet ziet. */
export const zie = (tekst, { wat = 'verborgen', soort = 'licht', lijst = [], ding, vriend, plus } = {}) => T(5, [[A + .2, 'glans'], [A + .9, 'doel']], (p) => {
  const b = A + .3, [, verf] = STOF[soort]; p.grond(); if (wat === 'donker') { p.gloed(214, 84, 96, 56, 'nacht', .85, .4); }
  const w = p.pop({ x: 72, q: [[0, H.sta], [A, H.sta], [b, H.wijs]], kop: [[0, 'gewoon'], [b + .8, 'blij']] }); if (vriend) maat(p, 34, b + .8, { kijk: 1 }); const [x, y] = w.kop;
  p.was([[x + 8, y - 2], [292, 34], [300, GROND], [x + 8, y + 3]], verf, .5, b, { licht: true }); p.zet('dun', [[x + 10, y - 3], [292, 34]], b, .2); p.zet('dun', [[x + 10, y + 3], [300, GROND - 2]], b, .2); DING.oog(p, x + 2, Math.max(13, y - 25 - w.top), b - .1);
  const gezien = p.t > b + .5; if (wat === 'ding') leg(p, ding, 226, 84, gezien ? b + .5 : 99); else p.pop({ x: 226, kijk: -1, q: wat === 'verborgen' ? [[0, H.hurk], [b + .8, H.hurk], [b + 1, H.bang]] : H.klaar, kop: [[0, 'gewoon'], [b + .7, wat === 'verborgen' ? 'o' : 'gewoon']], soort: gezien || wat === 'zwak' ? 'inkt' : 'dun', van: wat === 'zwak' ? .5 : gezien ? -9 : .5, wie: gezien || wat === 'zwak' ? 'vijand' : 'nacht' });
  if (wat !== 'zwak') p.ring(226, wat === 'verborgen' ? 98 : 88, 27, wat === 'verborgen' ? 34 : 44, b + .7); lijst.forEach((z, i) => p.zeg(z, 280, 52 + i * 23, b + .6 + i * .3, Infinity, 78)); if (ding && wat !== 'ding') leg(p, ding, 226, 32, b + .8); if (plus) p.zeg(plus, 160, 20, b + .9); uitleg(p, tekst, b + 1.3);
});
/** Twee die elkaar verstaan. `gedachte`: zonder iets te zeggen. */
export const praat = (tekst, { met = 'vriend', a = 'Hoi?', b: ant = 'Hoi!', gedachte, soort = 'geest' } = {}) => T(5.1, [[A + .1, gedachte ? 'duizel' : 'fluit'], [A + .8, met === 'dier' ? 'grom' : 'fluit']], (p) => {
  const b = A + .1, c = A + .8; p.grond(); const w = p.pop({ x: 84, q: gedachte ? [[0, H.sta], [A, H.sta], [b + .2, H.hef]] : [[0, H.sta], [b, H.wijs], [c, H.sta]], kop: [[0, 'gewoon'], [b, gedachte ? 'dicht' : 'o'], [c + .3, 'blij']] });
  if (met === 'dier') p.dier(220, 'wolf', { kijk: -1, van: .5, duur: .4 }); else if (WEZEN[met]) WEZEN[met](p, 222, GROND, .5, { kijk: -1 }); else p.pop({ x: 224, kijk: -1, van: .5, wie: met, q: [[0, H.sta], [c, H.sta], [c + .2, H.wijs], [c + .8, H.sta]], kop: [[0, 'gewoon'], [b + .1, 'o'], [c + .4, 'blij']] });
  if (gedachte) { const l = Array.from({ length: 26 }, (_, i) => [meng(w.kop[0] + 14, met === 'dier' ? 172 : 206, i / 25), 56 + Math.sin(i * .9 - p.t * 9) * 5]); p.zet(STOF[soort][0].replace('dun', 'inkt'), l, b, .4); p.was(l, STOF[soort][1], .6, b, { dik: 9 }); if (w.top < 10) DINGEN.brein(p, w.kop[0], w.kop[1] - 20, b); }
  for (const [z, x, v] of [[a, 104, b], [ant, 226, c]]) { const h = z.length * 4.9 + 11; if (!gedachte) vlak(p, 'inkt', rond(0, 0, 1).map(([m, n]) => [x + m * h, 24 + n * 13]), v, 'ijs', .35, .15); p.zeg(z, x, gedachte ? 21 : 30, v + .1); } uitleg(p, tekst, c + .8);
});
/** Neer op 0 HP, en toch weer op. */
export const opstaan = (tekst, { soort = 'licht', vriend, plus = '1 HP', extra, knalt } = {}) => T(5.9, [[A + .3, 'stro'], [A + .8, 'val'], [A + 1.5, STOF[soort][2]]], (p) => {
  const b = A + .3, c = b + 1.2, x = vriend ? 190 : knalt ? 130 : 160, v = om(b), q = [...v.q, [c, H.plat], [c + .35, H.kniel], [c + .8, H.juich]], rol = [...v.rol, [c, 88], [c + .35, 0]]; p.grond();
  if (vriend) p.pop({ x: 76, q: [[0, H.sta], [c - .3, H.sta], [c, H.wijs]], kop: [[0, 'gewoon'], [b, 'o'], [c + .5, 'blij']] }); p.gloed(x, GROND - 34, 36, 54, STOF[soort][1], .6, c); const w = p.pop({ x, q, rol, kop: [[0, 'gewoon'], [b, 'x'], [c + .3, 'boos'], [c + .9, 'blij']], wie: vriend ? 'vriend' : 'held', van: vriend ? .5 : .25 });
  p.raak(x + 4, 72, b, 1.8); p.zeg('0 HP', x + 44, 62, b + .45, c + .2); p.stralen(x, GROND - 30, 34, 54, c, { n: 15, soort: STOF[soort][0].replace('dun', 'inkt'), weg: c + 1 }); if (extra) EXTRA[extra](p, w, c + .2); if (knalt) { ander(p, 240, 'duw', c + .1); inslag(p, 236, 78, c + .1, soort); }
  p.zeg(plus, x + (knalt ? 54 : 56), knalt ? 34 : 64, c + .5, Infinity, 96); uitleg(p, tekst, c + 1);
});
/** Twee keer rollen en kiezen. */
export const dubbel = (tekst, { a = 4, b: z = 17, wild, ding, kies = 1 } = {}) => T(5.1, [[A + .1, 'rol'], [A + .7, 'rol'], [A + 1.3, 'doel']], (p) => {
  const b = A + .1, r = (t, m) => (t > b && t < m ? Math.sin(t * 40) * 4 : 0); p.grond(); p.pop({ x: 72, q: [[0, H.sta], [b, H.gooi1], [b + .2, H.gooi2], [b + 1, H.klaar], [b + 1.4, H.juich]], kop: [[0, 'gewoon'], [b + 1.4, 'blij']] });
  [[166, a, b + .5], [248, z, b + 1]].forEach(([x, g, m], i) => { p.d20(x + r(p.t, m), 80 + r(p.t + .1, m), 27, p.t < m ? (p.t > b ? '?' : '') : g, .7 + i * .1); if (wild && p.t > m) leg(p, wild[i], x, 34, m + .1); }); p.ring(kies ? 248 : 166, 80, 34, 35, b + 1.35); if (!wild) p.kruis(kies ? 166 : 248, 80, 16, b + 1.4); if (ding) leg(p, ding, 72, 32, b + 1.4); uitleg(p, tekst, b + 1.7);
});
/** Iets maken. `op`: tafel, aambeeld of vuur. */
export const maak = (tekst, { dingen = ['ster'], op = 'tafel', soort = 'licht', plus, geef } = {}) => T(5.4, [[A, 'schram'], [A + .3, 'schram'], [A + .6, 'schram'], [A + .9, STOF[soort][2]]], (p) => {
  const b = A + .9, n = dingen.length; p.grond(); const w = p.pop({ x: 78, q: (t) => (t < A || t > b ? baan(t, [[0, H.sta], [A, H.sta], [b, H.sta], [b + .4, H.juich]]) : ritme(H.klaar, H.hef, 21)(t)), kop: [[0, 'gewoon'], [b + .2, 'blij']] }); if (op === 'aambeeld') p.zwaard(w.hand, 40, 1, .8, 15);
  if (op === 'tafel') { p.zet('inkt', [[108, 104], [178, 103]], .6, .12); p.zet('inkt', [[114, 104], [112, GROND]], .7, .08); p.zet('inkt', [[172, 104], [174, GROND]], .74, .08); p.was([[107, 101], [179, 100], [179, 106], [107, 107]], 'umber', .8, .7); } else if (op === 'aambeeld') vlak(p, 'wapen', los(142, 100, [[-26, 0], [24, 0], [16, 9], [8, 12], [12, 30], [-12, 30], [-8, 12], [-16, 8], [-26, 0]]), .6, 'lood', .8, .25); else if (op === 'vuur') { p.vlam(142, GROND, 30, .8); p.vlam(150, GROND, 20, .9); }
  if (p.t > A && p.t < b) { p.raak(142, 94, A + Math.floor((p.t - A) / .3) * .3, .9, 'geel'); } p.gloed(142, 88, 26, 24, STOF[soort][1], .7, b - .1, b + .8);
  dingen.forEach((d, i) => { const c = b + .15 + i * .22, x = n === 1 ? 232 : n === 2 ? 212 + i * 54 : 196 + i * 42, y = 70 + (n > 2 && i % 2 ? 14 : 0) + Math.sin(p.t * 3 + i) * 2; p.gloed(x, y, 24, 24, STOF[soort][1], .5, c); leg(p, d, x, y, c); p.stralen(x, y, 19, 26, c + .1, { n: 9, soort: STOF[soort][0].replace('dun', 'inkt') }); }); if (plus) p.zeg(plus, 232, 118, b + .8, Infinity, 96); uitleg(p, tekst, b + 1);
});
/** Vast. Ranken, tentakels, ijs of kettingen. */
export const grijp = (tekst, { wat = 'rank', soort = 'natuur', n = 1, plus = 'Speed 0', schade, roep } = {}) => T(5, [[A + .3, STOF[soort][2]], [A + .7, wat === 'ketting' ? 'ketting' : 'schuif']], (p) => {
  const b = A + .35, xs = n === 1 ? [222] : [190, 250], [lijn, verf] = STOF[soort]; p.grond(); p.pop({ x: 68, q: [[0, H.sta], [A, H.sta], [b, H.wijs]], kop: [[0, 'gewoon'], [b + 1, 'blij']] });
  xs.forEach((x, i) => { const c = b + .15 + i * .15; p.pop({ x: (t) => x + (t > c + .3 ? Math.sin(t * 11) * 2 : 0), kijk: -1, van: .5, wie: 'vijand', q: [[0, H.klaar], [c, H.klaar], [c + .3, H.trek]], kop: [[0, 'boos'], [c, 'o']] }); p.gloed(x, GROND - 22, 28, 34, verf, .5, c);
    if (wat === 'tentakel') for (const s of [-1, 1]) WEZEN.tentakel(p, x + 24 * s, GROND, c + .05, { h: 54, naar: -s }); else if (wat === 'ijs') EXTRA.ijs(p, { x }, c); else if (wat === 'steen') for (const [a, h] of [[-20, 32], [-9, 22], [10, 26], [21, 36]]) vlak(p, 'inkt', [[x + a - 8, GROND], [x + a - 3, GROND - h], [x + a + 5, GROND - h + 5], [x + a + 8, GROND], [x + a - 8, GROND]], c + Math.abs(a) * .004, 'umber', .8);
    else if (wat === 'bol') vlak(p, lijn === 'dun' ? 'inkt' : lijn, rond(0, 0, 1).map(([a, d]) => [x + a * 32, GROND - 40 + d * 46]), c, verf, .45, .3); else for (let k = 0; k < 4; k++) p.zet(wat === 'ketting' ? 'wapen' : 'geel', Array.from({ length: 12 }, (_, j) => [x + Math.sin(j * .75 + k * 1.6) * (17 - j * .5), GROND - j * (3.6 + k * .7)]), c + k * .06, .3), p.was(Array.from({ length: 12 }, (_, j) => [x + Math.sin(j * .75 + k * 1.6) * (17 - j * .5), GROND - j * (3.6 + k * .7)]), verf, .6, c + k * .08, { dik: 3.4 });
    if (schade) inslag(p, x - 4, 76, c + .6, schade); }); p.zeg(plus, xs.at(-1) + (n > 1 ? -28 : 0), 34, b + .8, Infinity, 96); if (roep) p.zeg(roep, 68, 20, b); uitleg(p, tekst, b + 1.2);
});
/** Een adem: van jou of van je draak. */
export const kegel = (tekst, { soort = 'vuur', draakje, n = 2, plus, extra } = {}) => T(4.9, [[A + .1, 'adem'], [A + .4, STOF[soort][2]]], (p) => {
  const b = A + .35, xs = n === 1 ? [236] : [204, 262], [lijn, verf] = STOF[soort], bx = draakje ? 122 : 92; p.grond(); const w = p.pop({ x: draakje ? 40 : 66, q: [[0, H.klaar], [A, H.klaar], [b - .1, H.au], [b, draakje ? H.wijs : H.brul], [b + 1, H.klaar]], kop: [[0, 'gewoon'], [b, 'boos'], [b + 1.1, 'blij']] }); if (draakje) WEZEN.draak(p, 84, 104, .7); if (extra) EXTRA[extra](p, w, .9);
  if (p.t > b && p.t < b + 1.1) { const f = knip((p.t - b) / .25), e = bx + 194 * f; for (const k of [1, .7, .4]) p.was([[bx, 68], [e, 68 - 40 * f * k], [e + 10 * f, 74], [e, 68 + 54 * f * k]], verf, .32, -9, { licht: true }); for (let i = 0; i < 9; i++) { const g = (i * .37 + p.t * 2.2) % 1, h = -.2 + i * .06, x = bx + g * 190 * f; p.zet(lijn === 'dun' ? 'inkt' : lijn, [[x, 69 + (x - bx) * h], [x + 11, 69 + (x + 11 - bx) * h - 2], [x + 20, 70 + (x + 20 - bx) * h]], -9); } }
  xs.forEach((x, i) => { ander(p, x, 'au', b + .25 + i * .12); inslag(p, x - 4, 80, b + .25 + i * .12, soort); }); if (plus) p.zeg(plus, 238, 40, b + .8, Infinity, 96); uitleg(p, tekst, b + 1.1);
});
/** Een ontploffing, ver weg of om je heen. `trek`: hij zuigt juist naar binnen. */
export const knal = (tekst, { soort = 'vuur', zelf, trek, plus, roep, extra } = {}) => T(5, [[A + .1, 'zwiep'], [A + .5, STOF[soort][2]], [A + .55, 'val']], (p) => {
  const b = A + .5, x = zelf ? 160 : 214, [lijn, verf] = STOF[soort]; p.grond(); const f = knip((p.t - b) / .3), r = trek ? 58 * (1.15 - f * .5) : 62 * f; if (p.t > b) { p.gloed(x, 80, r * 1.1, r * .85, verf, .7 * (1 - knip((p.t - b - .5) / 1.6) * .6), -9); p.zet(lijn === 'dun' ? 'inkt' : lijn, Array.from({ length: 41 }, (_, i) => { const h = i / 40 * Math.PI * 2, q = r * (i % 2 ? .84 : 1.06); return [x + q * Math.cos(h), 80 + q * .8 * Math.sin(h)]; }), -9, .02, b + 1.1); if (trek) for (let i = 0; i < 4; i++) p.zet(lijn === 'dun' ? 'inkt' : lijn, Array.from({ length: 9 }, (_, j) => { const h = i * 1.57 + j * .28 + p.t * 5, q = 8 + j * 6; return [x + q * Math.cos(h), 80 + q * .75 * Math.sin(h)]; }), -9); }
  const w = p.pop({ x: zelf ? 160 : 60, q: zelf ? [[0, H.sta], [A, H.sta], [b - .1, H.hurk], [b, H.juich]] : [[0, H.klaar], [A, H.gooi1], [A + .2, H.gooi2], [b + .4, H.klaar]], kop: [[0, 'gewoon'], [b, 'boos'], [b + 1, 'blij']] }); if (extra) EXTRA[extra](p, w, b); if (!zelf) p.bol([94, 70], [x, 80], A + .2, .3, 8, lijn === 'dun' ? 'inkt' : lijn);
  const d = zelf ? 62 : 32; [[x - d, 1], [x + d, -1]].forEach(([q, k], i) => { ander(p, q, trek ? 'trek' : 'duw', b + .05, { kijk: k, van: .5 + i * .1 }); if (!trek) inslag(p, q, 80, b + .05, soort, .8); }); if (plus) p.zeg(plus, zelf && roep ? 228 : x, zelf ? 20 : 44, b + .6, Infinity, 96); if (roep) p.zeg(roep, zelf ? 160 : 60, 20, b); uitleg(p, tekst, b + 1);
});
/** Zonder handen: iets gaat omhoog, opzij of wordt loodzwaar. */
export const zweef = (tekst, { wat = 'vijand', soort = 'kracht', naar = 'op', plus, roep } = {}) => T(5.1, [[A + .2, 'duizel'], [A + .6, STOF[soort][2]]], (p) => {
  const b = A + .3, [lijn, verf] = STOF[soort]; p.grond(); const op = naar === 'zwaar' ? 0 : baan(p.t, [[b, 0], [b + .7, 26]]) + (p.t > b + .7 ? Math.sin((p.t - b) * 3) * 2 : 0), x = naar === 'weg' ? baan(p.t, [[b + .6, 176], [b + 1.4, 256]]) : 216;
  const w = p.pop({ x: 74, q: [[0, H.sta], [A, H.sta], [b, H.wijs], [b + .7, naar === 'zwaar' ? H.wijs : H.hef]], kop: [[0, 'gewoon'], [b, 'dicht'], [b + 1.4, 'blij']] }); p.stralen(w.kop[0], w.kop[1], 13, 19, b, { n: 9, soort: 'blauw' });
  if (p.t > b) { p.gloed(x, GROND - op - 34, 36, 48, verf, .55, b); for (let k = 0; k < 3; k++) p.zet(lijn === 'dun' ? 'inkt' : lijn, Array.from({ length: 12 }, (_, i) => { const h = i / 11 * 5.4 + p.t * 5 + k * 2; return [x + 30 * Math.cos(h), GROND - op - 6 - k * 26 + 6 * Math.sin(h)]; }), b + k * .06, .15); }
  if (wat === 'steen') vlak(p, 'inkt', los(x, GROND - op - 20, [[-24, 18], [-28, -4], [-12, -20], [12, -21], [26, -5], [23, 18], [-24, 18]]), .5, 'grijs', .8, .3); else if (wat === 'vriend') maat(p, x, b, { van: .5 }); else p.pop({ x, op, kijk: -1, van: .5, wie: 'vijand', q: naar === 'zwaar' ? [[0, H.klaar], [b, H.klaar], [b + .5, H.hurk]] : [[0, H.klaar], [b, H.klaar], [b + .3, H.val]], kop: [[0, 'boos'], [b, 'o']] });
  if (naar === 'zwaar') { p.pijl([x - 32, 44], [x - 32, 88], b + .4); p.pijl([x + 32, 44], [x + 32, 88], b + .5); } else if (naar === 'weg') p.pijl([176, GROND + 9], [260, GROND + 9], b + 1); if (plus) p.zeg(plus, naar === 'weg' ? 162 : x + 58, naar === 'weg' ? 92 : 62, b + .9, Infinity, 96); if (roep) p.zeg(roep, 78, 20, b); uitleg(p, tekst, b + 1.2);
});
/** Een dobbelsteen wordt groter. */
export const steen = (tekst, { van = 'd8', naar = 'd10', ding, soort = 'licht' } = {}) => T(4.9, [[A + .2, 'rol'], [A + .7, 'glans']], (p) => {
  const b = A + .5, r = baan(p.t, [[b, 17], [b + .4, 30]]); p.grond(); p.pop({ x: 82, q: [[0, H.sta], [b, H.sta], [b + .3, H.juich]], kop: [[0, 'gewoon'], [b, 'o'], [b + .6, 'blij']] }); p.gloed(214, 82, r * 1.5, r * 1.5, STOF[soort][1], .5, b); p.d20(214, 82, r, '', .7); p.zeg(p.t < b + .3 ? van : naar, 214, 89, p.t < b + .3 ? .95 : b + .3); p.stralen(214, 82, 37, 48, b + .3, { n: 14 }); p.pijl([150, 104], [150, 62], b + .4); if (ding) leg(p, ding, 82, 30, b + .6); uitleg(p, tekst, b + .9);
});
/** Een tweede jij. */
export const echo = (tekst, { n = 1, doet = 'slaat', soort = 'maan', plus } = {}) => T(5.2, [[A + .1, 'adem'], [A + .9, doet === 'slaat' ? 'stro' : 'glans']], (p) => {
  const b = A + .2, c = b + .75; p.grond(); const held = p.pop({ x: 72, q: [[0, H.sta], [A, H.sta], [b, H.wijs], [c, doet === 'kijkt' ? H.sta : H.klaar]], kop: [[0, 'gewoon'], [c, doet === 'kijkt' ? 'dicht' : 'blij']] });
  for (let i = 0; i < n; i++) { const x = p.nu([[0, 74], [b, 74], [b + .4, 158 - i * 42]]); p.gloed(x, 92, 26, 46, STOF[soort][1], .6, b); const w = p.pop({ x, soort: 'blauw', van: b, duur: .1, q: doet === 'slaat' ? [[b, H.klaar], [c - .15, H.zwaai1], [c, H.zwaai2]] : doet === 'lokt' ? ritme(H.juich, H.hef, 8) : H.klaar, kop: 'blij' }); if (doet === 'slaat') p.zwaard(w.hand, [[b, 14], [c - .15, -62], [c, 86]], 1, b + .1, 30, 'blauw'); if (doet === 'kijkt') { DING.oog(p, w.kop[0], w.kop[1] - 24, c); p.zet('blauw', Array.from({ length: 14 }, (_, j) => [meng(held.kop[0] + 10, w.kop[0] - 12, j / 13), held.kop[1] + Math.sin(j - p.t * 6) * 4]), c - .1, .25); } }
  if (doet === 'slaat') { ander(p, 226, 'au', c); p.raak(216, 74, c, 1.5, 'blauw'); } else if (doet === 'lokt') { p.pop({ x: 240, kijk: -1, van: .5, wie: 'vijand', q: H.klaar, kop: [[0, 'boos'], [c, 'o']] }); p.zeg('?', 240, 44, c); } else if (doet === 'kijkt') p.pop({ x: 246, kijk: 1, van: .5, wie: 'vijand', q: H.sta }); if (plus) p.zeg(plus, 264, 60, c + .3, Infinity, 96); uitleg(p, tekst, c + .8);
});
/** Een slok, en dan gebeurt er iets. */
export const drink = (tekst, { extra = 'gloed', kleur = 'gif', plus, soort = 'gif' } = {}) => T(5, [[A, 'plons'], [A + .6, STOF[soort][2]]], (p) => {
  const b = A + .6; p.grond(); const mond = { ...H.sta, a: [10, -68] }, w = p.pop({ x: 130, q: [[0, H.klaar], [A, H.klaar], [A + .2, mond], [b - .1, mond], [b + .1, H.brul], [b + 1.2, H.juich]], kop: [[0, 'gewoon'], [A + .2, 'dicht'], [b, 'o'], [b + 1, 'blij']] }); if (p.t < b) DINGEN.fles(p, w.hand[0] + 5, w.hand[1] - 5, .8, kleur); p.gloed(130, 90, 34, 50, kleur, .5, b); EXTRA[extra](p, w, b + .1); for (let i = 0; i < 5; i++) p.zet('geel', rond(112 + i * 9, 62 - ((p.t * 24 + i * 11) % 34), 2.2), b, .03); if (plus) p.zeg(plus, 236, 72, b + .5, Infinity, 96); uitleg(p, tekst, b + 1);
});
/** Een teken op een vijand, en wat dat betekent. */
export const merk = (tekst, { ding = 'oog', soort = 'bloed', dan = 'au', plus, roep, van = 'wijs', over } = {}) => T(5.3, [[A + .2, STOF[soort][2]], [A + .6, 'doel'], [A + 1.3, dan === 'dood' ? 'val' : 'stro']], (p) => {
  const b = A + .3, c = b + .95, [lijn, verf] = STOF[soort], x = over ? 184 : 226; p.grond(); p.pop({ x: 68, q: [[0, H.sta], [A, H.sta], [b, H[van]], [c - .1, H[van]], [c + .2, H.klaar]], kop: [[0, 'gewoon'], [b, 'boos'], [c + .6, 'blij']] }); ander(p, x, dan, c, { stil: true });
  p.bol([98, 68], [x, 44], b, .25, 6, lijn === 'dun' ? 'inkt' : lijn); p.gloed(x, 32, 20, 18, verf, .6, b + .25); leg(p, ding, x, 30, b + .25); p.ring(x, GROND + 1, 26, 6, b + .3, lijn === 'dun' ? 'inkt' : lijn); if (dan !== 'niets' && dan !== 'zwak') inslag(p, x - 4, 78, c, soort);
  if (over) { ander(p, 260, 'krimp', c + .7); p.pijl([x + 16, 32], [240, 32], c + .4); leg(p, ding, 260, 30, c + .7); } if (plus) p.zeg(plus, over ? 222 : 284, over ? 60 : 62, c + .2, Infinity, over ? 96 : 70); if (roep) p.zeg(roep, 70, 20, b); uitleg(p, tekst, c + .8);
});
/** Rusten, en er is iets dat over jullie waakt. */
export const kamp = (tekst, { soort = 'maan', ding, plus } = {}) => T(5, [[A + .2, STOF[soort][2]], [A + 1, 'glans']], (p) => {
  const b = A + .2; p.grond(); p.pop({ x: 102, q: H.zit, kop: [[0, 'gewoon'], [b + .8, 'dicht']] }); p.pop({ x: 216, kijk: -1, q: H.zit, wie: 'vriend', kop: [[0, 'gewoon'], [b + .8, 'blij']], van: .5 }); p.vlam(158, GROND, 24, .8); p.vlam(166, GROND, 16, .9); p.gloed(160, 112, 44, 26, 'oranje', .4, .9);
  const l = Array.from({ length: 19 }, (_, i) => { const h = Math.PI + i / 18 * Math.PI; return [160 + 112 * Math.cos(h), GROND + 92 * Math.sin(h)]; }); p.zet(STOF[soort][0].replace('dun', 'inkt'), l, b, .5); p.was(l, STOF[soort][1], .4, b + .2, { licht: true }); if (ding) leg(p, ding, 160, 66, b + .7); if (plus) p.zeg(plus, 160, 20, b + .9); uitleg(p, tekst, b + 1.2);
});
/** Een spell en een slag in één beurt. `om`: eerst de slag. */
export const beide = (tekst, { soort = 'kracht', eerstSlag, plus } = {}) => T(5.2, [[A + .3, eerstSlag ? 'zwiep' : STOF[soort][2]], [A + 1.1, eerstSlag ? STOF[soort][2] : 'stro']], (p) => {
  const s = A + (eerstSlag ? .35 : 1.1), b = A + (eerstSlag ? 1.05 : .3); p.grond(); const w = vechter(p, 104, [s]); p.gloed(w.hand2[0], w.hand2[1], 13, 13, STOF[soort][1], .8, .9); p.zet(STOF[soort][0].replace('dun', 'inkt'), rond(w.hand2[0], w.hand2[1], 5), .9, .08); p.bol([112, 76], [188, 76], b, .25, 8, STOF[soort][0].replace('dun', 'inkt'));
  p.pop({ x: 198, kijk: -1, van: .55, wie: 'vijand', q: klappen(...[s, b + .25].sort()), kop: [[0, 'gewoon'], [Math.min(s, b + .25), 'o']] }); p.raak(190, 74, s, 1.5); inslag(p, 192, 78, b + .25, soort); p.zeg('1', 176, 40, eerstSlag ? s : b + .25); p.zeg('2', 210, 40, eerstSlag ? b + .25 : s); if (plus) p.zeg(plus, 262, 64, A + 1.5, Infinity, 96); uitleg(p, tekst, A + 1.9);
});
/** Een muur tussen jou en hen. `keer`: een pijl ketst af. `schade`: wie erdoor wil bezeert zich. `rolt`: hij komt op ze af. */
export const wand = (tekst, { soort = 'kracht', keer, schade, rolt, plus } = {}) => T(5.2, [[A + .2, STOF[soort][2]], [A + 1.2, rolt ? 'val' : keer ? 'schram' : 'stro']], (p) => {
  const b = A + .3, c = b + .9, [lijn, verf] = STOF[soort], L = lijn.replace('dun', 'inkt'), vast = soort === 'steen', x = rolt ? baan(p.t, [[b + .4, 104], [c + .3, 212]]) : 160, h = (rolt ? 74 : 98) * baan(p.t, [[b, 0], [b + .45, 1]]); p.grond();
  p.pop({ x: 54, q: [[0, H.sta], [A, H.sta], [b, H.wijs]], kop: [[0, 'gewoon'], [c + .3, 'blij']] });
  if (p.t > b) { const rand = (d) => Array.from({ length: 12 }, (_, i) => [x + d + Math.sin(i * 1.1 + (vast ? 0 : p.t * 5)) * (vast ? 1.4 : 4) + (rolt ? i * i * .16 : 0), GROND - h * i / 11]), l = [...rand(-12), ...rand(12).reverse()]; p.zet(L, [...l, l[0]], -9); p.was(l, verf, .75, -9);
    if (soort === 'vuur') for (let i = 0; i < 4; i++) p.vlam(x - 9 + i * 6, GROND - h * i / 5, 26, -9); else if (vast || soort === 'ijs') for (let i = 1; i < 6; i++) p.zet('dun', [[x - 11, GROND - h * i / 6], [x + 11, GROND - h * i / 6]], -9); else if (soort === 'natuur') for (let i = 0; i < 9; i++) p.zet('inkt', [[x + (i % 2 ? 11 : -11), GROND - h * i / 9], [x + (i % 2 ? 21 : -21), GROND - h * i / 9 - 5]], -9); else for (let i = 0; i < 3; i++) p.zet(L, Array.from({ length: 6 }, (_, j) => [x - 6 + i * 6 + Math.sin(j + p.t * 5 + i) * 2, GROND - h * (.12 + j * .15)]), -9); p.gloed(x, GROND - h * .5, 30, h * .6, verf, .4, -9); }
  if (rolt) { ander(p, 234, 'duw', c + .3); inslag(p, 228, 78, c + .3, soort); } else if (schade) { p.pop({ x: [[0, 274], [c - .6, 274], [c, 188], [c + .3, 226]], kijk: -1, wie: 'vijand', van: .55, duur: .4, q: (t) => (t > c - .6 && t < c ? ritme(H.ren1, H.ren2, 15)(t) : baan(t, [[c, H.klaar], [c + .1, H.au], [c + .6, H.moe]])), kop: [[0, 'boos'], [c, 'o']] }); inslag(p, 184, 78, c, soort); }
  else { p.pop({ x: 262, kijk: -1, wie: 'vijand', van: .55, duur: .4, q: keer ? [[0, H.klaar], [c - .2, H.gooi1], [c, H.gooi2], [c + .5, H.klaar]] : H.klaar, kop: [[0, 'boos'], [c + .3, 'o']] }); if (keer) { p.schicht([240, 70], [176, 74], c, .2, 'ketst'); p.raak(174, 74, c + .2, 1.2); } p.zeg('?', 262, 44, c + .4); }
  if (plus) p.zeg(plus, rolt ? 150 : 104, 40, c + .4, Infinity, 90); uitleg(p, tekst, c + .8);
});
const valt = (doet) => doet === 'om' || doet === 'dood';   // wie ligt neemt twee keer zoveel plek in
/** Het valt met bakken uit de lucht. `wat`: een ding, 'pijl' of 'bol'. */
export const bui = (tekst, { wat = 'sneeuw', soort = 'ijs', doet = 'au', plus } = {}) => T(5.2, [[A + .2, 'zwiep'], [A + .6, STOF[soort][2]], [A + 1, 'val']], (p) => {
  const b = A + .3, e = b + 1.7, [lijn, verf] = STOF[soort], L = lijn.replace('dun', 'inkt'); p.grond(); p.pop({ x: 62, q: [[0, H.sta], [A, H.sta], [b, H.juich], [e, H.klaar]], kop: [[0, 'gewoon'], [b, 'boos'], [e, 'blij']] });
  for (const [x, d] of valt(doet) ? [[158, 0], [230, .12]] : [[196, 0], [256, .12]]) { ander(p, x, doet, b + .5 + d); inslag(p, x - 4, 82, b + .5 + d, soort); } p.gloed(226, 24, 76, 20, verf, .7, b, e + .4); p.ring(226, GROND + 1, 78, 9, b, L);
  if (p.t > b && p.t < e) for (let i = 0; i < 9; i++) { const f = ((p.t - b) * 1.5 + i * .37) % 1, x = 160 + i * 16 - (1 - f) * 14, y = 16 + f * (GROND - 28); if (wat === 'pijl') { p.zet('inkt', [[x - 7, y - 15], [x, y]], -9); p.zet('inkt', [[x - 5, y - 4], [x, y], [x + 1, y - 6]], -9); } else if (wat === 'bol') { if (i % 2) continue; p.zet('geel', rond(x, y, 7), -9); p.gloed(x, y, 14, 14, verf, .8, -9); for (const d of [-4, 3]) p.zet('rood', [[x + d, y - 6], [x + d - 10, y - 22]], -9); } else if (i % 2) leg(p, wat, x, y, -9); else p.zet(L, [[x - 3, y - 8], [x, y]], -9); }
  if (plus) p.zeg(plus, 130, 46, e - .4, Infinity, 90); uitleg(p, tekst, e - .1);
});
/** Een wolk of een vloer waar ze in vast zitten. `plat`: hij ligt op de grond. */
export const wolk = (tekst, { soort = 'gif', doet = 'krimp', plat, ding, plus, n = 2 } = {}) => T(5.1, [[A + .2, STOF[soort][2]], [A + .9, 'adem']], (p) => {
  const b = A + .3, [lijn, verf] = STOF[soort], L = lijn.replace('dun', 'inkt'), xs = n === 1 ? [226] : valt(doet) ? [158, 230] : [196, 256], g = baan(p.t, [[b, 0], [b + .6, 1]]); p.grond(); p.pop({ x: 62, q: [[0, H.sta], [A, H.gooi1], [b, H.gooi2], [b + .6, H.klaar]], kop: [[0, 'gewoon'], [b + 1, 'blij']] });
  xs.forEach((x, i) => { ander(p, x, doet, b + .5 + i * .15, { stil: !!ding }); if (doet === 'au') inslag(p, x - 4, 80, b + .5 + i * .15, soort); });
  if (p.t > b) { p.gloed(226, plat ? GROND - 3 : 82, 82 * g, (plat ? 16 : 54) * g, verf, plat ? .9 : .75, -9); p.ring(226, GROND + 1, 80 * g + .1, 9 * g + .1, -9, L, .01); for (let i = 0; i < (plat ? 9 : 8); i++) { const a = i / 8 * Math.PI * 2 + (plat ? 0 : p.t * .4), r = 9 + i % 3 * 4; if (plat) p.zet(L, [[158 + i * 17, GROND], [162 + i * 17, GROND - (8 + i % 3 * 6) * g], [167 + i * 17, GROND]], -9); else p.zet(L, rond(0, 0, 1).slice(0, 13).map(([c, d]) => [226 + 66 * g * Math.cos(a) + c * r, 80 + 40 * g * Math.sin(a) + d * r * .7]), -9); } }
  if (ding) leg(p, ding, 226, 30, b + .6); if (plus) p.zeg(plus, 124, 46, b + .9, Infinity, 72); uitleg(p, tekst, b + 1.3);
});
/** Een straal recht naar beneden. `goed`: op een vriend. */
export const zuil = (tekst, { soort = 'licht', doet = 'au', goed, ding, plus, n = 1 } = {}) => T(5, [[A + .2, 'adem'], [A + .5, STOF[soort][2]]], (p) => {
  const b = A + .5, [lijn, verf] = STOF[soort], L = lijn.replace('dun', 'inkt'), xs = n === 1 ? [226] : [192, 256]; p.grond(); p.pop({ x: 72, q: [[0, H.sta], [A, H.sta], [b, H.juich], [b + 1, H.klaar]], kop: [[0, 'gewoon'], [b + .5, 'blij']] });
  xs.forEach((x, i) => { const c = b + i * .12; if (goed) maat(p, x, c + .1, { eerst: H.moe }); else { ander(p, x, doet, c); inslag(p, x - 4, 80, c, soort); } if (p.t > c) { const l = [[x - 15, 0], [x + 15, 0], [x + 24, GROND], [x - 24, GROND]]; p.was(l, verf, .6, c, { licht: true }); for (const s of [-1, 1]) p.zet(L, [[x + 15 * s, 0], [x + 24 * s, GROND]], c, .1); for (let k = 0; k < 4; k++) { const y = (p.t * 90 + k * 34) % 118; p.zet(L, [[x - 12 + k * 8, y], [x - 12 + k * 8, y + 12]], -9); } } p.ring(x, GROND + 1, 26, 6, c, L); });
  if (ding) leg(p, ding, 146, 40, b + .5); if (plus) p.zeg(plus, 146, ding ? 74 : 46, b + .6, Infinity, 96); uitleg(p, tekst, b + 1);
});
/** Een doorgang. `twee`: je komt er verderop weer uit. `komt`: er stapt iemand uit. `weg`: een vijand gaat erin. `deur`: het is een deur. */
export const poort = (tekst, { soort = 'kracht', twee, komt, deur, mee, weg, plus } = {}) => T(5.4, [[A + .3, STOF[soort][2]], [A + 1.2, twee || !komt ? 'stap' : 'glans']], (p) => {
  const b = A + .4, c = b + .9, [lijn, verf] = STOF[soort], L = lijn.replace('dun', 'inkt'), x1 = twee ? 138 : 210, gat = (x) => { const g = baan(p.t, [[b, 0], [b + .5, 1]]); if (p.t < b) return; p.gloed(x, GROND - 40, 30 * g, 50 * g, verf, .8, -9); const l = deur ? los(x, GROND, [[-22, 0], [-22, -74 * g], [22, -74 * g], [22, 0], [-22, 0]]) : rond(0, 0, 1).map(([a, d]) => [x + a * 24 * g, GROND - 42 + d * 43 * g]); p.zet(L, l, -9); p.was(l, verf, .6, -9); if (deur) p.zet('inkt', rond(x + 13, GROND - 36, 2), b + .5, .05); else for (let k = 0; k < 2; k++) p.zet(L, Array.from({ length: 12 }, (_, i) => { const h = i * .55 + p.t * 4 + k * 3, r = i * 1.7 * g; return [x + r * Math.cos(h), GROND - 42 + r * 1.7 * Math.sin(h)]; }), -9); };
  p.grond(); gat(x1); if (twee) gat(262);
  if (weg) { p.pop({ x: 62, q: [[0, H.sta], [A, H.sta], [b, H.wijs]], kop: [[0, 'gewoon'], [c + .6, 'blij']] }); p.pop({ x: [[0, 276], [c, 276], [c + .5, x1]], kijk: -1, wie: 'vijand', van: .5, duur: .4, weg: c + .5, q: [[0, H.klaar], [b, H.klaar], [b + .4, H.trek]], kop: [[0, 'boos'], [b, 'o']] }); }
  else if (komt) { p.pop({ x: 62, q: [[0, H.sta], [A, H.sta], [b, H.hef]], kop: [[0, 'gewoon'], [c + .4, 'blij']] }); if (p.t > c) WEZEN[komt](p, baan(p.t, [[c, x1], [c + .7, x1 - 56]]), GROND, c, { kijk: -1, stap: p.t < c + .7 ? p.t * 12 : 0 }); }
  else { for (const [i, x0] of (mee ? [56, 24] : [56]).entries()) { const d = c + i * .25; p.pop({ x: [[0, x0], [d, x0], [d + .5, x1]], wie: i ? 'vriend' : 'held', van: .25 + i * .2, weg: d + .5, q: (t) => (t < b ? H.sta : t < d ? H.wijs : ritme(H.ren1, H.ren2, 15)(t)), kop: 'gewoon' }); if (twee && p.t > d + .6) p.pop({ x: [[0, 262], [d + .6, 262], [d + 1, 292 - i * 62]], wie: i ? 'vriend' : 'held', kijk: i ? -1 : 1, van: d + .6, duur: .05, q: H.juich, kop: 'blij' }); } }
  if (plus) p.zeg(plus, twee ? 200 : 276, 40, c + .4, Infinity, 90); uitleg(p, tekst, c + 1.1);
});
/** Iemand wordt iets anders. `naar`: een wezen of een ding. `wie`: vijand, vriend of held. */
export const tover = (tekst, { naar = 'wolf', wie = 'vijand', soort = 'fee', plus } = {}) => T(5.1, [[A + .3, STOF[soort][2]], [A + .7, 'zwiep'], [A + 1.1, WEZEN[naar] ? 'grom' : 'glans']], (p) => {
  const zelf = wie === 'held', b = A + .65, x = zelf ? 160 : 226, [lijn] = STOF[soort]; p.grond();
  if (!zelf) { p.pop({ x: 70, q: [[0, H.sta], [A, H.gooi1], [A + .3, H.gooi2], [b + .6, H.klaar]], kop: [[0, 'gewoon'], [b + .6, 'blij']] }); p.bol([96, 70], [x, 76], A + .35, .3, 7, lijn.replace('dun', 'inkt')); }
  p.pop({ x, kijk: zelf ? 1 : -1, wie, van: zelf ? .25 : .5, duur: .4, weg: b, q: zelf ? [[0, H.sta], [A, H.sta], [b - .1, H.hurk]] : H.klaar, kop: wie === 'vijand' ? 'boos' : 'gewoon' }); pof(p, x, b, soort);
  if (p.t > b + .1) WEZEN[naar] ? WEZEN[naar](p, x, GROND, b + .1, { kijk: zelf ? 1 : -1 }) : leg(p, naar, x, GROND - 15, b + .1); p.stralen(x, GROND - 34, 40, 54, b + .15, { n: 12, soort: lijn.replace('dun', 'inkt'), weg: b + 1 }); if (plus) p.zeg(plus, zelf ? 256 : 226, 40, b + .7, Infinity, 96); uitleg(p, tekst, b + 1);
});
/** Een ding op tafel, en wat je ermee doet. `dan`: wat het wordt. */
export const tik = (tekst, { ding = 'ster', dan, soort = 'licht', plus, roep, stuk } = {}) => T(4.9, [[A + .3, 'schram'], [A + .6, STOF[soort][2]]], (p) => {
  const b = A + .5, [lijn, verf] = STOF[soort]; p.grond(); const w = p.pop({ x: 106, q: [[0, H.sta], [A, H.sta], [b - .1, H.wijs], [b + .8, H.wijs], [b + 1.1, H.klaar]], kop: [[0, 'gewoon'], [b + .5, 'blij']] });
  p.zet('inkt', [[160, 104], [232, 103]], .6, .12); p.zet('inkt', [[166, 104], [164, GROND]], .7, .08); p.zet('inkt', [[226, 104], [228, GROND]], .74, .08); p.was([[159, 101], [233, 100], [233, 106], [159, 107]], 'umber', .8, .7);
  if (p.t < b + .1 || !dan) leg(p, ding, 196, 84, .8); else leg(p, dan, 196, 84, b + .1); if (stuk && p.t < b) p.zet('rood', [[190, 70], [198, 80], [192, 88], [201, 99]], 1.1, .1);
  p.bol([w.hand[0], w.hand[1]], [196, 84], b - .15, .2, 5, lijn.replace('dun', 'inkt')); p.gloed(196, 84, 30, 28, verf, .75, b); p.stralen(196, 84, 21, 32, b, { n: 12, soort: lijn.replace('dun', 'inkt') }); if (plus) p.zeg(plus, 268, 74, b + .5, Infinity, 90); if (roep) p.zeg(roep, 196, 40, b + .5, Infinity, 150); uitleg(p, tekst, b + 1);
});
/** Meer dan één mogelijkheid, en je kiest er een. */
export const kiesUit = (tekst, dingen, { onder = [], soort = 'licht', wijst = [0, 1, 2] } = {}) => T(5.6, [[A + .1, 'glans'], [A + .7, 'glans'], [A + 1.3, 'doel']], (p) => {
  const b = A + .1, x = (i) => 140 + i * (120 / Math.max(1, dingen.length - 1)), beurt = Math.min(wijst.length - 1, Math.max(0, Math.floor((p.t - b) / .6))); p.grond(); p.pop({ x: 60, q: [[0, H.sta], [A, H.sta], [b + .1, H.wijs], [b + 1.6, H.juich]], kop: [[0, 'gewoon'], [b + 1.5, 'blij']] });
  dingen.forEach((d, i) => { const l = los(x(i), 78, [[-25, -30], [25, -31], [26, 30], [-26, 31], [-25, -30]]); p.zet('inkt', l, .6 + i * .15, .18); p.was(l, 'zand', .7, .7 + i * .15); leg(p, d, x(i), 76, .95 + i * .1); if (onder[i]) p.zeg(onder[i], x(i), 130, b + .2 + i * .3, Infinity, 58); });
  if (p.t > b) { const k = wijst[beurt]; for (const i of [].concat(k)) { p.gloed(x(i), 78, 34, 38, STOF[soort][1], .7, -9); p.ring(x(i), 78, 32, 38, b + beurt * .6, 'rood', .2); } } uitleg(p, tekst, b + 2);
});
export { A, ren };
