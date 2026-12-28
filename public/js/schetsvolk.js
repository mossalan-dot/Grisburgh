// ════════════════════════════════════════════════════════════════════════════
//  WIE HET VOORDOET: het uiterlijk van elke species in de schetsen
// ════════════════════════════════════════════════════════════════════════════
// Bij een class feature draagt het poppetje een hoed. Bij een species trait is hij
// die species: met oren, een snavel of een schild op zijn rug. Eén regel per species:
//   huid  de kleur van zijn gezicht, `tak` diezelfde kleur per variant
//   maat  hoe groot hij is (1 is een mens); zijn hoofd blijft even groot
//   kop   wat er aan zijn hoofd zit, gerekend vanaf het midden, kijkend naar rechts
//   lijf  wat er achter hem hangt: een staart, vleugels, een paardenlijf
// `D` is het gereedschap: `vlak` (een lijn met verf erin), `lijn`, en `twee` voor
// alles wat links en rechts hetzelfde is.
import { rond } from './schets.js?v=10';

const om = (l, s) => l.map(([a, b]) => [a * s, b]);
export const gereedschap = (P, z, van, weg, k, soort = 'inkt') => {
  const D = {
    P, k, t: P.t,
    lijn: (l, v = 0, s = soort) => P.zet(soort === 'dun' ? 'dun' : s, l.map(z), van + v, .07, weg),
    vlak(l, kleur = 'huid', v = 0, s = soort) { P.was(l.map(z), kleur === 'huid' ? k.huid : kleur, .75, van + v, { weg }); D.lijn([...l, l[0]], v, s); },
    twee(l, kleur, v = 0) { for (const s of [-1, 1]) D.vlak(om(l, s), kleur, v); },
    gloed: (x, y, a, b, kleur) => P.gloed(...z([x, y]), a, b, kleur, .4, van, weg),
    rond: (x, y, r, kleur, v = 0) => D.vlak(rond(x, y, r), kleur, v),
    streek: (l, kleur, dik, v = 0) => { P.was(l.map(z), kleur === 'huid' ? k.huid : kleur, .85, van + v, { dik, weg }); D.lijn(l, v); },
  };
  return D;
};
// ── Stukjes die vaker terugkomen ─────────────────────────────────────────────
export const punt = (D, l = 9, h = 7) => D.twee([[7.5, -3], [8 + l, -h], [8.6, 3]]);
export const kat = (D, kleur = 'huid', h = 17) => D.twee([[9, -3], [10, -h], [2, -8.6]], kleur);
const haas = (D) => { const w = Math.sin(D.t * 3) * 2; D.vlak([[-7, -6], [-13 + w, -24], [-9 + w, -30], [-5, -25], [-1, -9]]); D.vlak([[1, -9], [3 - w, -27], [7 - w, -31], [9, -24], [6, -7]]); };
export const haar = (D, kleur, l = 0) => D.vlak([[-9.6, 3 + l], [-12, -5], [-6, -13], [4, -13], [10, -6], [8, -4], [1, -7.4], [-5, -4], [-6, 3 + l]], kleur);
const manen = (D, kleur) => D.vlak(Array.from({ length: 19 }, (_, i) => { const h = (100 + i * 14.4) * Math.PI / 180, r = i % 2 ? 19 : 14.5; return [r * Math.cos(h) - 1, r * Math.sin(h)]; }).concat([[8, -7], [1, -9], [-7, -5], [-8, 4], [-3, 9]]), kleur);
export const baard = (D, kleur, l = 15) => D.vlak([[-9, 2], [-8, 11], [-1, 5 + l], [6, 4 + l * .8], [9, 7], [8.6, 2.6], [5, 6.5], [-2, 6]], kleur, .04);
export const snuit = (D, l = 8, kleur = 'huid') => { D.vlak([[8, -3], [9 + l, .4], [9 + l, 5], [6.5, 7]], kleur, .04); D.lijn([[9 + l - 2, 1.4], [9 + l - 1, 1.8]], .08); };
export const snavel = (D, l = 11, kleur = 'goud', krom = 3) => D.vlak([[8, -3.4], [8 + l * .7, -2], [8 + l, 2 + krom], [8 + l * .5, 3], [7.6, 5]], kleur, .04);
export const horens = (D, l = [[4, -8], [11, -11], [13, -21], [8, -14]], kleur = 'zand') => D.twee(l, kleur, .04);
export const slagtand = (D) => { for (const x of [1, 6.4]) D.vlak([[x - 1.2, 5], [x, 0.6], [x + 1.4, 5]], 'zand', .05); };
export const staart = (kleur = 'huid', { l = 1, dik = 4, op = 7, pluim } = {}) => (D, Q) => {
  const p = Array.from({ length: 8 }, (_, i) => [Q.h[0] - 5 - i * 4.4 * l, Q.h[1] + 3 + i * .9 - op * (i / 7) ** 2 * 1.6 + Math.sin(i * .7 + D.t * 3.4) * 2.6 * i / 7]); D.streek(p, kleur, dik); if (pluim) { const [x, y] = p[7]; D.vlak([[x + 3, y - 2], [x - 6, y - 6], [x - 9, y + 2], [x, y + 4]], pluim, .06); }
};
export const vlerk = (D, Q, kleur, l) => { const f = Math.sin(D.t * 9) * 3; for (const [k, m] of l) D.vlak(k.map(([a, b]) => [Q.s[0] - 3 + a, Q.s[1] + 5 + b - f * (a / -20)]), kleur, m); };

const ELF = (haarkleur, l = 10, lang = 9) => (D) => { punt(D, l); haar(D, haarkleur, lang); };
const KRUL = [[4, -7], [12, -13], [18, -7], [15, -1], [12, -5], [9, -8]];

// ── Alle species ─────────────────────────────────────────────────────────────
export const VOLK = {
  Human: { kop: (D) => haar(D, 'umber') },
  Elf: { tak: { Drow: '#8d86b4', High: '#f0cda6', Wood: '#cf9a68' }, kop: (D) => { punt(D, 11, 8); haar(D, { Drow: 'ijs', Wood: 'sienna' }[D.k.tak] || 'goud', 11); if (D.k.tak === 'Wood') D.vlak([[-7, -11], [-14, -17], [-5, -15]], 'mos', .06); } },
  Dwarf: { maat: .86, kop: (D) => { baard(D, 'oranje', 19); D.vlak([[-11, -3], [-9, -11], [0, -15], [9, -11], [11, -3], [0, -6]], 'grijs', .05); } },
  Halfling: { maat: .74, kop: (D) => { for (const [x, y] of [[-10, -2], [-9, -8], [-4, -12], [2, -12.6], [7, -9]]) D.rond(x, y, 3.6, 'sienna'); }, lijf: (D, Q) => { for (const v of [Q.v, Q.w]) D.lijn([[v[0], v[1] - 3], [v[0] + 5, v[1] - 4]], .1); } },
  Dragonborn: { huid: 'goud', tak: { Black: 'lood', Blue: 'ultra', Brass: 'oker', Bronze: 'umber', Copper: 'sienna', Gold: 'goud', Green: 'den', Red: 'rood', Silver: 'grijs', White: 'ijs' }, maat: 1.05, kop: (D) => { snuit(D, 9); D.vlak([[-8, -5], [-20, -12], [-9, -1]], 'zand', .04); D.vlak([[-4, -8.6], [-14, -20], [0, -10]], 'zand', .05); D.vlak([[-9, 2], [-17, 0], [-8, 6]], 'huid', .06); } },
  Gnome: { maat: .72, tak: { Forest: '#d9a878', Rock: '#c9a184' }, kop: (D) => { punt(D, 6, 4); baard(D, 'zand', 9); D.vlak([[-11, -4], [-7, -14], [-12, -27], [2, -18], [11, -4], [0, -7]], D.k.tak === 'Forest' ? 'mos' : D.k.tak === 'Rock' ? 'sienna' : 'rood', .05); } },
  Orc: { huid: 'mos', maat: 1.06, kop: (D) => { punt(D, 6, 5); slagtand(D); D.vlak([[-6, -8], [-9, -18], [0, -21], [3, -9]], 'lood', .04); } },
  Tiefling: { huid: '#c4675c', tak: { Abyssal: '#a5647e', Chthonic: '#8f93b5', Infernal: '#c4483a' }, kop: (D) => { punt(D, 6, 6); haar(D, 'nacht', 7); horens(D, [[4, -9], [11, -12], [18, -7], [20, -14], [12, -19], [5, -13]], 'lood'); }, lijf: staart('huid', { l: 1.1, dik: 3, op: 12, pluim: 'huid' }) },
  Goliath: { huid: '#a9a7ad', tak: { Cloud: '#a9bdd2', Frost: 'ijs', Hill: '#c79f77', Fire: '#7b6470', Stone: 'grijs', Storm: '#9a92c4' }, maat: 1.08, kop: (D) => { D.lijn([[-5, -7], [-4, -1], [-7, 4]], .04); D.lijn([[2, -8.4], [3, -5]], .06); } },
  Aasimar: { huid: '#f2d3a8', kop: (D) => { haar(D, 'zand', 9); D.gloed(0, -10, 22, 18, 'goud'); D.lijn(rond(0, 0, 1).map(([a, b]) => [a * 11, b * 3 - 18]), .06, 'geel'); } },
  Aarakocra: { huid: 'oker', kop: (D) => { snavel(D, 12, 'goud', 4); for (const [a, b] of [[-15, -17], [-19, -10], [-18, -3]]) D.vlak([[-6, b * .35 - 3], [a, b], [-8, b * .35 + 2]], 'hemel'); }, lijf: (D, Q) => D.vlak([[Q.h[0] - 4, Q.h[1]], [Q.h[0] - 20, Q.h[1] + 12], [Q.h[0] - 12, Q.h[1] + 15], [Q.h[0] - 2, Q.h[1] + 8]], 'hemel') },
  Tabaxi: { huid: 'oker', kop: (D) => { kat(D); for (const y of [1, 4]) D.lijn([[8, y], [18, y * 2 - 4]], .06); for (const [a, b] of [[-5, -5], [-6, 1], [-1, -7]]) D.rond(a, b, 1.3, 'umber', .06); }, lijf: staart('huid', { l: 1.15, dik: 4, op: 15 }) },
  Khoravar: { kop: (D) => { punt(D, 6, 6); haar(D, 'sienna', 5); D.vlak([[-9, 9], [-6, 6], [6, 8], [8, 12], [-8, 14]], 'turq', .06); } },
  Bugbear: { huid: 'umber', maat: 1.07, kop: (D) => { D.twee([[7, -4], [18, -10], [15, 0], [8.4, 3]]); snuit(D, 5, 'sienna'); D.vlak([[-9, 0], [-13, -9], [-8, -8], [-7, -15], [-1, -10], [4, -15], [6, -8], [0, -7]], 'sienna'); } },
  Centaur: { kop: (D) => { punt(D, 5, 7); haar(D, 'umber', 10); }, lijf: (D, Q) => { const [x, y] = Q.h, been = (a, v) => D.streek([[x + a, y + 9], [x + a - 2 + (v[0] - 5) * .25, y / 2 + 2], [x + a - 1 + (v[0] - 5) * .5, v[1]]], 'sienna', 5, .04); been(-30, Q.v); been(-23, Q.w); D.vlak([[x + 5, y - 5], [x - 14, y - 3], [x - 32, y - 5], [x - 37, y + 4], [x - 31, y + 13], [x - 12, y + 12], [x + 5, y + 11]], 'sienna'); D.streek([[x - 35, y - 1], [x - 44, y + 6 + Math.sin(D.t * 4) * 2], [x - 43, y + 20]], 'umber', 4, .06); } },
  Changeling: { huid: '#d8d9de', kop: (D) => haar(D, 'ijs', 5) },
  'Deep Gnome': { huid: '#9b97a0', maat: .72, kop: (D) => { punt(D, 7, 3); D.twee([[8, -6], [4, -10], [0, -9.4]], 'lood'); D.lijn([[-4, -9], [-3, -6]], .06); } },
  Dhampir: { huid: '#dcd6da', kop: (D) => { D.vlak([[-9.6, 2], [-12, -6], [-5, -13], [5, -12.6], [10, -5], [4, -6], [2.4, -2.6], [0, -7], [-6, -3]], 'nacht'); D.twee([[1, 13], [8, 7], [15, 1], [14, 12], [6, 17]], 'rood', .05); D.vlak([[3.4, 4], [4.2, 8], [5.4, 4]], 'ijs', .08); } },
  Duergar: { huid: '#8d8894', maat: .86, kop: (D) => { baard(D, 'ijs', 16); D.lijn([[-7, -5.4], [-1, -8.6], [5, -7.4]], .05); } },
  Duskling: { huid: '#8f7fb0', maat: .9, kop: (D) => { punt(D, 9, 4); D.vlak([[-9, 1], [-16, -8], [-8, -9], [-9, -19], [0, -11], [6, -18], [8, -6], [0, -7]], 'indigo'); } },
  Eladrin: { huid: '#e8c69a', kop: (D) => { punt(D, 11, 9); haar(D, 'sap', 12); for (const [a, b] of [[-9, -10], [-1, -14], [7, -10]]) D.rond(a, b, 2.6, 'roze', .06); } },
  Fairy: { huid: '#f2c9b8', maat: .7, kop: (D) => { punt(D, 7, 5); haar(D, 'roze', 4); for (const s of [-1, 1]) { D.lijn([[3 * s, -11], [6 * s, -20]], .05); D.rond(6 * s, -21, 1.6, 'goud', .07); } }, lijf: (D, Q) => { const f = Math.sin(D.t * 22) * 4; for (const s of [-1, 1]) { const x = Q.s[0], y = Q.s[1] + 6; D.vlak([[x, y], [x + 13 * s, y - 24 - f], [x + 28 * s, y - 25 - f], [x + 28 * s, y - 8], [x + 12 * s, y + 2]], 'hemel'); D.vlak([[x, y + 2], [x + 19 * s, y + 4 + f * .4], [x + 20 * s, y + 17], [x + 9 * s, y + 15]], 'lila', .04); } } },
  Firbolg: { huid: '#c99aa0', maat: 1.08, kop: (D) => { D.twee([[7, -3], [20, -4], [17, 4], [8.4, 3]]); haar(D, 'sienna', 6); D.rond(8.6, 1, 2.8, 'rood', .05); baard(D, 'sienna', 8); } },
  Genasi: { huid: 'turq', tak: { Air: 'hemel', Earth: 'umber', Fire: 'oranje', Water: 'zee' }, kop: (D) => { const w = Math.sin(D.t * 6) * 2.4, s = D.k.tak || 'Air'; if (s === 'Earth') { D.vlak([[-10, -3], [-12, -13], [-5, -10], [-3, -19], [3, -11], [9, -15], [9, -4], [0, -7]], 'lood'); return; } const k = { Fire: 'goud', Water: 'turq', Air: 'ijs' }[s]; D.vlak([[-9, 1], [-16 + w, -7], [-10, -9], [-13 + w, -21], [-4, -13], [1 + w, -26], [5, -13], [12 + w, -17], [9, -4], [0, -7]], k); } },
  Giff: { huid: '#9c8fa3', maat: 1.08, kop: (D) => { D.vlak([[6, -4], [15, -5], [21, 0], [20, 8], [10, 10], [4, 7]], 'huid', .04); D.lijn([[17, -2], [18.4, -1.4]], .08); D.twee([[5, -8], [11, -15], [12, -7]]); D.vlak([[-10, -7], [-8, -19], [5, -19], [7, -8]], 'ultra', .06); D.lijn([[-12, -6.4], [10, -7.4]], .08); } },
  Githyanki: { huid: '#c3b24b', kop: (D) => { punt(D, 9, 6); D.vlak([[-7, -6], [-13, -15], [-20, -13], [-14, -21], [-3, -16], [2, -9]], 'rood'); D.lijn([[-9, -5], [9, -5.4]], .06, 'geel'); } },
  Githzerai: { huid: '#a8b06a', kop: (D) => { punt(D, 9, 6); D.vlak([[-8, 4], [-7, 12], [-3, 23], [-1, 12], [6, 7], [0, 6]], 'lood', .04); D.lijn([[-9, -4], [9, -4.6]], .06, 'blauw'); } },
  Goblin: { huid: 'sap', maat: .74, kop: (D) => { punt(D, 15, 5); D.vlak([[8, -2], [16, 2], [8, 3.4]], 'huid', .05); D.lijn([[-3, -9], [-5, -14]], .06); D.lijn([[1, -9.4], [2, -15]], .07); } },
  'Half-Orc': { huid: '#9aa56e', maat: 1.04, kop: (D) => { punt(D, 4, 5); haar(D, 'lood', 1); slagtand(D); } },
  Harengon: { huid: '#cda983', maat: .9, kop: (D) => { haas(D); D.rond(9, 1.6, 1.8, 'roze', .05); D.lijn([[8, 4], [17, 5]], .07); D.lijn([[8, 3], [17, 1]], .08); }, lijf: (D, Q) => D.rond(Q.h[0] - 9, Q.h[1] + 4, 5.4, 'zand') },
  Hexblood: { huid: '#a9b89a', kop: (D) => { haar(D, 'den', 14); D.vlak([[-10, -5], [-13, -12], [-7, -10], [-6, -18], [0, -11], [6, -18], [7, -10], [12, -13], [10, -5], [0, -8]], 'umber', .05); } },
  Hobgoblin: { huid: '#c9704a', kop: (D) => { punt(D, 11, 6); D.rond(8.6, 1, 2.2, 'rood', .05); D.vlak([[-7, -7], [-14, -13], [-6, -19], [-1, -10]], 'lood'); } },
  Kalashtar: { kop: (D) => { haar(D, 'indigo', 12); D.lijn(rond(3, -6, 1.8), .06, 'blauw'); D.gloed(3, -6, 12, 10, 'turq'); } },
  Kenku: { huid: 'lood', maat: .86, kop: (D) => { snavel(D, 15, 'grijs', 1); for (const [a, b] of [[-14, -14], [-17, -6], [-14, 3]]) D.vlak([[-6, b * .4 - 3], [a, b], [-8, b * .4 + 2]], 'nacht'); }, lijf: (D, Q) => D.vlak([[Q.h[0] - 4, Q.h[1] - 2], [Q.h[0] - 22, Q.h[1] + 13], [Q.h[0] - 13, Q.h[1] + 16], [Q.h[0] - 2, Q.h[1] + 7]], 'nacht') },
  Kobold: { huid: 'sienna', maat: .72, kop: (D) => { snuit(D, 10); D.vlak([[-6, -7], [-17, -14], [-8, -3]], 'zand', .04); D.vlak([[-1, -9], [-7, -20], [3, -9]], 'zand', .05); }, lijf: staart('huid', { dik: 4.4 }) },
  Leonin: { huid: 'oker', maat: 1.05, kop: (D) => { manen(D, 'sienna'); snuit(D, 4); }, lijf: staart('huid', { l: 1.1, dik: 3.4, op: 10, pluim: 'sienna' }) },
  Lizardfolk: { huid: 'den', kop: (D) => { snuit(D, 13); D.vlak([[-1, -9], [-4, -16], [-7, -10], [-12, -14], [-10, -6], [-16, -6], [-10, 0]], 'sap', .04); }, lijf: staart('huid', { l: 1.1, dik: 7, op: 3 }) },
  Loxodon: { huid: 'grijs', maat: 1.08, kop: (D) => { D.twee([[6, -7], [20, -13], [24, -1], [16, 11], [8, 5]]); if (!D.P.slurf) D.streek([[9, 0], [16, 4], [17, 13], [13, 20], [17, 24 + Math.sin(D.t * 3)]], 'huid', 6, .05); D.vlak([[6, 5], [14, 9], [17, 6], [13, 11], [6, 8]], 'zand', .07); } },
  Lupin: { huid: 'grijs', kop: (D) => { kat(D, 'huid', 19); snuit(D, 10); D.vlak([[-9, 2], [-16, 5], [-11, 8], [-13, 14], [-5, 9]], 'ijs', .04); }, lijf: staart('huid', { dik: 7, op: 9 }) },
  Minotaur: { huid: 'umber', maat: 1.07, kop: (D) => { snuit(D, 7, 'sienna'); D.lijn(rond(16, 7, 2.4), .08, 'geel'); D.twee([[8, -4], [15, -3], [8.6, 1]]); horens(D, [[6, -8], [17, -10], [21, -21], [13, -15], [5, -11]]); }, lijf: staart('huid', { dik: 3, op: 4, pluim: 'sienna' }) },
  Owlin: { huid: 'zand', kop: (D) => { D.twee([[2, -8], [11, -17], [9.4, -3]], 'umber'); for (const x of [1, 6.2]) D.lijn(rond(x, -2, 3.7), .05); D.vlak([[2.4, 1.4], [5, 1.4], [3.8, 6]], 'goud', .07); }, lijf: (D, Q) => D.vlak([[Q.h[0] - 3, Q.h[1] - 2], [Q.h[0] - 15, Q.h[1] + 14], [Q.h[0] - 6, Q.h[1] + 16], [Q.h[0], Q.h[1] + 8]], 'umber') },
  'Shadar-kai': { huid: '#cfcad6', kop: (D) => { punt(D, 11, 8); haar(D, 'nacht', 14); D.lijn([[5, 0], [6, 6]], .07); D.rond(-9, 4, 1.6, 'grijs', .08); } },
  Vedalken: { huid: 'hemel', kop: (D) => { D.lijn([[-4, -8.4], [-1, -5], [3, -8.6]], .05, 'blauw'); D.twee([[8, -2], [11, 0], [8, 3]]); } },
  'Sea Elf': { huid: '#7fb8bd', kop: (D) => { punt(D, 12, 8); haar(D, 'zee', 13); for (const y of [9, 11.6]) D.lijn([[-5, y], [-1, y - 1]], .07); } },
  Satyr: { kop: (D) => { punt(D, 8, 1); haar(D, 'sienna', 1); horens(D, KRUL); D.vlak([[1, 7], [4, 15], [7, 6]], 'sienna', .06); }, lijf: (D, Q) => { D.vlak([[Q.h[0] - 4, Q.h[1]], [Q.h[0] - 13, Q.h[1] - 5], [Q.h[0] - 9, Q.h[1] + 5]], 'sienna'); for (const v of [Q.v, Q.w]) D.lijn([[v[0] - 3, v[1]], [v[0], v[1] - 5], [v[0] + 5, v[1]]], .1); } },
  Reborn: { huid: '#a7b8a5', kop: (D) => { haar(D, 'lood', 3); D.lijn([[-6, 4], [1, -5]], .06, 'rood'); for (const i of [0, 1, 2]) D.lijn([[-5.4 + i * 2, 1.4 - i * 2.6], [-3 + i * 2, 3.4 - i * 2.6]], .07, 'rood'); D.twee([[8, 7], [13, 6], [13, 9], [8, 10]], 'grijs', .08); } },
  Shifter: { huid: '#d0a078', kop: (D) => { punt(D, 5, 9); D.vlak([[-9, 7], [-16, 2], [-11, -2], [-16, -9], [-8, -8], [-7, -16], [0, -11], [6, -15], [9, -6], [0, -7], [-6, 0]], 'umber'); D.vlak([[7, 7], [9, 3], [3, 7.6], [0, 11]], 'umber', .05); } },
  'Simic Hybrid': { huid: '#8fbfa0', kop: (D) => { D.twee([[8, -6], [19, -12], [16, -4], [20, 1], [8.6, 4]], 'turq'); D.vlak([[-5, -8], [-6, -18], [0, -12], [4, -17], [5, -8]], 'turq', .04); } },
  Tortle: { huid: 'sap', maat: .96, kop: (D) => { D.vlak([[7, -4], [15, 0], [13, 4], [7, 4]], 'huid', .04); }, lijf: (D, Q) => { const [a, b] = Q.s, [x, y] = Q.h; D.vlak([[a + 2, b - 3], [a - 13, b], [x - 23, (b + y) / 2], [x - 17, y + 5], [x, y + 8]], 'mos'); D.lijn([[a - 10, b + 3], [x - 12, (b + y) / 2], [x - 13, y + 3]], .06); D.lijn([[x - 12, (b + y) / 2], [x - 21, (b + y) / 2 + 1]], .08); } },
  Triton: { huid: '#6f9fc4', kop: (D) => { D.vlak([[-8, -5], [-18, -11], [-11, -13], [-9, -21], [-1, -14], [5, -18], [6, -7]], 'zee'); D.twee([[8, -3], [17, -4], [15, 3], [8.6, 3]], 'turq'); } },
  Verdan: { huid: '#7fa98a', kop: (D) => { punt(D, 13, 7); haar(D, 'nacht', 2); } },
  Warforged: { huid: 'grijs', maat: 1.04, kop: (D) => { D.vlak([[-10, -4], [-9, -11], [8, -12], [10, -5]], 'umber'); D.lijn([[-9, 4], [-4, 6], [-3, 9]], .05); D.lijn([[2, -11.6], [2, -5]], .06); D.rond(-7, 0, 1.6, 'oker', .08); } },
  'Yuan-ti': { huid: '#8aa85a', kop: (D) => { D.vlak([[-6, -9], [-17, -6], [-19, 6], [-10, 14], [-6, 8], [-9.4, 0]], 'mos'); D.vlak([[5, -8.4], [14, -6], [15, 3], [9, 11], [6, 8], [9.4, 0]], 'mos', .03); const f = Math.sin(D.t * 14) > 0 ? 4 : 0; D.lijn([[8, 5], [14 + f, 6], [17 + f, 4]], .08, 'rood'); } },
  Hadozee: { huid: 'sienna', kop: (D) => { D.rond(-9, 0, 4, 'zand'); D.vlak([[-9, -4], [-7, -13], [0, -10], [3, -15], [6, -8], [0, -7]], 'umber'); snuit(D, 2, 'zand'); }, lijf: staart('huid', { l: 1.1, dik: 3, op: 16 }) },
  Plasmoid: { huid: 'gif', kop: (D) => { for (const [a, b, r] of [[-11, -9, 2.6], [9, -12, 2], [-3, -15, 1.7]]) D.rond(a, b + Math.sin(D.t * 4 + a) * 1.6, r, 'gif', .05); }, lijf: (D, Q) => { const m = [(Q.h[0] + Q.k[0]) / 2, (Q.h[1] + Q.k[1]) / 2 + 3], w = (i) => 1 + Math.sin(D.t * 4 + i * 1.7) * .05; D.vlak(Array.from({ length: 14 }, (_, i) => { const h = i / 14 * Math.PI * 2; return [m[0] + 20 * w(i) * Math.cos(h), m[1] + 34 * w(i + 3) * Math.sin(h)]; }), 'gif'); } },
  'Thri-kreen': { huid: 'mos', kop: (D) => { for (const s of [-1, 1]) D.lijn([[3 * s, -8], [9 * s, -19], [16 * s, -22 + Math.sin(D.t * 5 + s) * 2]], .04); D.rond(6.4, -3, 3.4, 'goud', .05); D.vlak([[6, 5], [13, 6], [10, 11]], 'huid', .06); D.vlak([[1, 7], [4, 13], [6, 8]], 'huid', .07); }, lijf: (D, Q) => { const m = [(Q.s[0] + Q.h[0]) / 2, (Q.s[1] + Q.h[1]) / 2]; for (const [a, b] of [[17, 3], [14, 11]]) D.streek([m, [m[0] + a * .7, m[1] + b + 6], [m[0] + a + 5, m[1] + b - 3]], 'mos', 3.4, .05); D.vlak([[Q.h[0] - 2, Q.h[1] - 6], [Q.h[0] - 24, Q.h[1] + 5], [Q.h[0] - 18, Q.h[1] + 11], [Q.h[0], Q.h[1] + 6]], 'mos'); } },
  Autognome: { huid: 'oker', maat: .74, kop: (D) => { D.vlak([[-9, -5], [-7, -12], [7, -12], [9, -5]], 'sienna'); D.lijn([[0, -12], [0, -20]], .05, 'wapen'); D.rond(0, -21.6, 2, 'rood', .06); D.lijn(rond(4.8, -1.6, 3.4), .07); }, lijf: (D, Q) => { const [x, y] = [Q.h[0] - 11, Q.h[1] - 9], h = D.t * 2.6; D.lijn([[x + 6, y], [x, y]], 0, 'wapen'); D.lijn(rond(x - 4, y, 1).map(([a, b]) => [x - 4 + (a - x + 4) * 3.6, y + (b - y) * 6 * Math.abs(Math.cos(h)) + 0]), .05, 'wapen'); } },
  'Astral Elf': { huid: '#c9b6e6', kop: (D) => { punt(D, 12, 9); haar(D, 'ijs', 15); for (const [a, b] of [[-14, -14], [12, -17], [-3, -20]]) D.lijn([[a - 1.6, b], [a + 1.6, b]], .07, 'geel'); } },
  'Half-Elf': { tak: { Aquatic: '#a9c4b8', Drow: '#b3a0b8' }, kop: (D) => { punt(D, 5, 5); haar(D, 'sienna', 4); } },
};
/** De maten en de kleur van wie er speelt, of niets als het geen species is. */
export const volkVan = (naam, tak) => { const v = VOLK[naam]; return v && { ...v, huid: v.tak?.[tak] || v.huid || '#eab98d' }; };
/** Een kleinere of grotere houding: alles krimpt mee, behalve zijn hoofd. */
export const opMaat = (q, m = 1) => (m === 1 ? q : Object.fromEntries(Object.entries(q).map(([k, [a, b]]) => [k, [a * m, b * m]])));
