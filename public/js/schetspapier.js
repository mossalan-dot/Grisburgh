// ════════════════════════════════════════════════════════════════════════════
//  HET PAPIER: waar de schetsen van class features mee getekend worden
// ════════════════════════════════════════════════════════════════════════════
// `papier(t)` geeft gereedschap (een poppetje, een zwaard, een vlam, een
// dobbelsteen) dat weet hoe laat het is. Daaronder staan de bewegingen en hele
// schetsen die vaker terugkomen: "je krijgt iets terug" is één tekening, met
// telkens iets anders erin. De schetsen zelf staan in `schetsen-vecht.js` en
// `schetsen-magie.js`.
import { baan, draai, figuur, GROND, HOUDING, knip, meng, ONDER, rond } from './schets.js?v=10';
import { kleed } from './waterverf.js?v=4';
import { adem, knippert, naijl } from './schetsleven.js?v=1';
import { gereedschap, opMaat, volkVan } from './schetsvolk.js?v=4';
import { vijandVan } from './schetsvijand.js?v=2';

export const A = 1.9;
export const H = {
  ...HOUDING,
  juich:  { h: [0, -34], s: [0, -58], k: [0, -71], a: [14, -84], b: [-13, -84], v: [9, 0], w: [-9, 0] },
  brul:   { h: [0, -31], s: [3, -54], k: [7, -66], a: [25, -45], b: [-19, -45], v: [15, 0], w: [-15, 0] },
  ren1:   { h: [0, -34], s: [8, -56], k: [13, -68], a: [22, -50], b: [-9, -42], v: [18, -2], w: [-19, -11] },
  ren2:   { h: [0, -35], s: [8, -57], k: [13, -69], a: [-8, -42], b: [22, -50], v: [-17, -11], w: [17, -2] },
  kniel:  { h: [-2, -21], s: [3, -43], k: [8, -55], a: [21, -30], b: [15, -22], v: [14, 0], w: [-17, 0] },
  buiging: { h: [-2, -21], s: [6, -42], k: [15, -50], a: [15, -30], b: [12, -28], v: [14, 0], w: [-17, 0] },
  hurk:   { h: [-3, -18], s: [7, -37], k: [15, -47], a: [21, -24], b: [12, -21], v: [10, 0], w: [-9, 0] },
  sluip1: { h: [-2, -27], s: [9, -45], k: [18, -54], a: [23, -36], b: [15, -32], v: [14, 0], w: [-13, 0] },
  sluip2: { h: [0, -28], s: [11, -46], k: [20, -55], a: [22, -41], b: [17, -30], v: [5, -5], w: [-3, 0] },
  wijs:   { h: [0, -34], s: [2, -57], k: [4, -70], a: [31, -62], b: [-7, -36], v: [11, 0], w: [-9, 0] },
  hef:    { h: [0, -34], s: [1, -58], k: [2, -71], a: [13, -85], b: [-8, -37], v: [9, 0], w: [-8, 0] },
  val:    { h: [0, -34], s: [0, -57], k: [1, -70], a: [21, -73], b: [-21, -73], v: [12, -4], w: [-12, -7] },
  spring: { h: [0, -34], s: [5, -56], k: [9, -69], a: [24, -70], b: [-13, -66], v: [19, -15], w: [-15, -12] },
  bol:    { h: [0, -34], s: [7, -50], k: [15, -58], a: [16, -32], b: [13, -30], v: [15, -22], w: [12, -18] },
  stoot1: { h: [-3, -33], s: [-3, -56], k: [0, -69], a: [9, -55], b: [12, -48], v: [12, 0], w: [-12, 0] },
  stoot2: { h: [6, -32], s: [11, -54], k: [15, -67], a: [40, -56], b: [9, -46], v: [20, 0], w: [-12, 0] },
  schop:  { h: [4, -35], s: [-5, -55], k: [-6, -68], a: [9, -50], b: [-19, -50], v: [40, -47], w: [0, 0] },
  zit:    { h: [0, -8], s: [2, -32], k: [6, -44], a: [16, -19], b: [12, -16], v: [18, 0], w: [-13, 0] },
  bang:   { h: [-3, -30], s: [-7, -51], k: [-8, -64], a: [5, -66], b: [3, -60], v: [6, 0], w: [-9, 0] },
  klim1:  { h: [0, -34], s: [4, -57], k: [2, -70], a: [14, -84], b: [14, -60], v: [13, -8], w: [12, -22] },
  klim2:  { h: [0, -34], s: [4, -57], k: [2, -70], a: [14, -62], b: [14, -82], v: [13, -22], w: [12, -8] },
  moe:    { h: [-2, -31], s: [4, -51], k: [12, -61], a: [12, -26], b: [6, -26], v: [10, 0], w: [-10, 0] },
  rijd:   { h: [0, -34], s: [2, -58], k: [4, -71], a: [17, -46], b: [15, -44], v: [9, -10], w: [6, -9] },
  luit:   { h: [0, -34], s: [0, -58], k: [2, -71], a: [15, -48], b: [-3, -40], v: [9, 0], w: [-9, 0] },
};

// ── Wat hij op zijn hoofd heeft ──────────────────────────────────────────────
// Eén teken per class, zodat je ziet wie het voordoet. Gerekend vanaf het midden van zijn hoofd.
const muts = (P, z, p, van, kleur, weg, soort = 'inkt') => { P.zet(soort, p.map(z), van, .08, weg); if (kleur) P.was(p.map(z), kleur, .75, van, { weg }); };
export const HOED = {
  Barbarian(P, z, van, k, weg) { muts(P, z, [[-10, -2], [-8, -9], [0, -12.5], [8, -9], [10, -2], [-10, -2]], van, 'grijs', weg); for (const s of [-1, 1]) muts(P, z, [[8 * s, -7], [15 * s, -9], [17 * s, -18], [12 * s, -13], [7 * s, -10], [8 * s, -7]], van + .05, 'zand', weg); },
  Bard(P, z, van, k, weg) { muts(P, z, [[-13, -5], [-11, -12], [0, -16], [10, -11], [10, -5], [-1, -7], [-13, -5]], van, k.held, weg); muts(P, z, [[-8, -13], [-17, -20], [-24, -18], [-16, -15], [-8, -12]], van + .06, 'goud', weg); },
  Cleric(P, z, van, k, weg) { P.zet('geel', rond(0, 0, 1).map(([a, b]) => z([a * 9.5, b * 2.6 - 15])), van, .1, weg); muts(P, z, [[-9.6, 3], [-11, -7], [0, -12], [9, -7], [4, -7], [-5, -3], [-9.6, 3]], van, 'zand', weg); },
  Druid(P, z, van, k, weg) { for (const s of [-1, 1]) { P.zet('inkt', [z([4 * s, -8]), z([9 * s, -16]), z([8 * s, -24])], van, .07, weg); P.zet('inkt', [z([8.6 * s, -16]), z([15 * s, -20])], van + .05, .04, weg); } muts(P, z, [[-10, -3], [-7, -9], [0, -11], [7, -9], [10, -3], [0, -7], [-10, -3]], van, 'mos', weg); },
  Fighter(P, z, van, k, weg) { muts(P, z, [[-10, 4], [-10, -6], [0, -12], [9, -6], [9, -2], [-4, -2], [-5, 6], [-10, 4]], van, 'grijs', weg); muts(P, z, [[0, -12], [-4, -20], [-15, -18], [-17, -9], [-10, -12], [0, -12]], van + .06, 'rood', weg); },
  Monk(P, z, van, k, weg) { const w = Math.sin(P.t * 5) * 2; P.was([z([-9, -4]), z([9, -4])], 'rood', .9, van, { dik: 3, weg }); P.zet('rood', [z([-8.5, -4]), z([-16, -5 + w]), z([-23, -2 - w])], van, .07, weg); P.zet('rood', [z([-8.5, -3]), z([-15, 0 - w]), z([-20, 4 + w])], van + .04, .06, weg); P.zet('inkt', rond(0, 0, 3.4).map(([a, b]) => z([a - 2, b - 11.6])), van, .06, weg); },
  Paladin(P, z, van, k, weg) { muts(P, z, [[-10, 6], [-10, -6], [0, -13], [9, -6], [9, -2], [2, -2], [2, 7], [-4, 9], [-10, 6]], van, 'ijs', weg); for (const s of [-1, 1]) muts(P, z, [[-3, -8], [-10 * s - 3, -13], [-13 * s - 3, -21], [-6 * s - 3, -17], [-3, -8]], van + .06, 'goud', weg); },
  Ranger(P, z, van, k, weg) { muts(P, z, [[-14, -1], [-9, -10], [2, -15], [8, -9], [18, -5], [2, -5], [-14, -1]], van, k.held, weg); muts(P, z, [[-4, -10], [-12, -20], [-18, -23], [-11, -13], [-4, -10]], van + .06, 'rood', weg); },
  Rogue(P, z, van, k, weg) { muts(P, z, [[-10, 11], [-13, 0], [-11, -9], [-3, -15], [9, -9], [6, -6], [-2, -8], [-6, 0], [-3, 9], [-10, 11]], van, k.held, weg); },
  Sorcerer(P, z, van, k, weg) { muts(P, z, [[-10, 2], [-17, -5], [-11, -7], [-14, -16], [-5, -12], [-2, -21], [3, -12], [11, -17], [9, -5], [0, -8], [-10, 2]], van, k.held, weg); },
  Warlock(P, z, van, k, weg) { muts(P, z, [[-12, 12], [-13, -2], [-8, -12], [0, -14], [9, -8], [3, -8], [-5, -2], [-4, 9], [-12, 12]], van, 'nacht', weg); for (const s of [-1, 1]) P.zet('inkt', [z([5 * s - 1, -12]), z([10 * s - 1, -17]), z([8 * s - 1, -25])], van + .06, .06, weg); },
  Wizard(P, z, van, k, weg) { muts(P, z, [[-16, -3], [-7, -8], [-3, -22], [-9, -30], [4, -24], [8, -9], [16, -6], [0, -4], [-16, -3]], van, k.held, weg); P.zet('geel', [z([-2, -14]), z([2, -12])], van + .08, .03, weg); },
  Artificer(P, z, van, k, weg) { muts(P, z, [[-10, 1], [-13, -8], [-4, -13], [7, -12], [9, -5], [0, -7], [-10, 1]], van, 'umber', weg); for (const x of [0, 7]) { P.zet('wapen', rond(0, 0, 3.6).map(([a, b]) => z([a + x, b - 5])), van + .05, .05, weg); } },
  'Blood Hunter'(P, z, van, k, weg) { muts(P, z, [[-19, -5], [-9, -8], [-8, -18], [7, -18], [8, -9], [18, -7], [0, -4], [-19, -5]], van, 'lood', weg); P.was([z([-8, -9]), z([8, -10])], 'rood', .9, van, { dik: 2.6, weg }); },
};

// ── Het papier ───────────────────────────────────────────────────────────────
const spoor = (v) => Array.isArray(v) && Array.isArray(v[0]);
/** Alles wat een schets nodig heeft, op tijd `t`. Een maat mag een getal zijn, een functie van `t`, of een spoor [[tijd, waarde], …]. */
export function papier(t, doos = {}) {
  const streken = [], teksten = [], verf = [], klappen = [], leef = doos.leef ?? t, pak = { held: 'ultra', vriend: 'mos', vijand: 'karmijn', geest: 'hemel', ...doos }; let poppen = 0, nr = 0;
  // Potlood dat een dicht vlak omlijnt, wordt vanzelf ingekleurd.
  const VUL = { geel: 'goud', blauw: 'hemel', rood: 'rood', wapen: 'grijs' };
  const op_ = (v, b) => (typeof v === 'function' ? v(b) : spoor(v) ? baan(b, v) : v), nu = (v) => op_(v, t);
  const stand = (v) => (Array.isArray(v) ? v.reduce((w, [b, x]) => (t >= b ? x : w), v[0][1]) : v);
  const zet = (soort, p, van = 0, duur = .2, weg = Infinity) => { if (t < weg && t >= van) { streken.push({ soort, p, van, duur }); const e = p.at(-1); if (VUL[soort] && p.length > 4 && Math.hypot(p[0][0] - e[0], p[0][1] - e[1]) < 4) { const xs = p.map(q => q[0]), groot = soort === 'wapen' && Math.max(...xs) - Math.min(...xs) > 60; verf.push({ p, kleur: groot ? '#f7e2b0' : VUL[soort], a: groot ? .8 : .5, van: van + duur * .7 }); } } };
  // Een zin die de DM zelf heeft aangepast (schetsteksten.js) komt in de plaats van die in de schets.
  const eigen = (z) => doos.tekst?.[z] ?? z;
  const P = {
    t, nu, zet, verf, pak, klappen,
    /** Alleen kleur, zonder lijn eromheen. Met `dik` is het een streek, met `licht` valt het over wat er al staat. */
    was(p, kleur, a = .5, van = 0, { dik, weg = Infinity, licht } = {}) { if (t >= van && t < weg) verf.push({ p, kleur, a, dik, van, licht }); },
    /** Een zachte schijf kleur. */
    gloed(x, y, rx, ry, kleur, a = .4, van = 0, weg) { if (t >= van && t < (weg ?? Infinity)) verf.push({ p: [[x - rx, y], [x + rx, y]], zacht: [x, y, rx, ry], kleur, a: a * 1.25, van }); },
    grond: (a = 8, b = 312) => zet('dun', [[a, GROND + 1], [a + (b - a) * .3, GROND + 2.4], [a + (b - a) * .65, GROND + .6], [b, GROND + 2]], 0, .25),
    /** Tekst in het rood, die altijd binnen het vel blijft. Rechtsboven zit de afspeelknop. */
    zeg(tekst, x, y, van, weg = Infinity, breed = y > 150 ? 284 : y < 56 ? 268 : 316) {
      const bron = tekst; tekst = eigen(tekst);
      // Past hij niet in `breed`, dan wordt hij kleiner. Afkorten doen we niet.
      const maat = Math.min(1, breed / (tekst.length * 9.4));
      const f = knip((t - van) / Math.min(.9, tekst.length * .035)), half = tekst.length * 4.7 * maat + 3;
      if (f > 0 && t < weg) teksten.push({ bron, vol: tekst, van, tekst: tekst.slice(0, Math.ceil(tekst.length * f)), x: Math.max(half, Math.min((y < 56 ? 274 : 320) - half, x)), y, maat, bezig: f < 1 });
    },
    /** Een rijtje onder elkaar: links uitgelijnd, en allemaal zo groot als de langste toelaat. */
    rij(namen, x, y, stap, van, tel, breed) {
      const maat = Math.min(1, breed / (Math.max(...namen.map(z => eigen(z).length)) * 9.4));
      namen.forEach((oud, i) => { const z = eigen(oud); P.zeg(oud, x + z.length * 4.7 * maat, y + i * stap, van + i * tel, Infinity, z.length * 9.4 * maat); const q = teksten.at(-1); if (q && z.startsWith(q.tekst) && q.y === y + i * stap) q.links = x; });
    },
    /** Een poppetje. Geeft terug waar zijn handen en hoofd zijn, zodat je er iets in kunt leggen. */
    pop({ x, q = H.sta, kijk = 1, rol = 0, kop = 'gewoon', op = 0, om = 0, van = .25, duur = .5, weg, soort = 'inkt', wie, als, vaag = 0 }) {
      const K = stand(kijk), rang = wie || (soort === 'blauw' ? 'geest' : !poppen++ ? 'held' : K < 0 && !(Array.isArray(kop) && kop.some(k => k[1] === 'blij')) || kop === 'boos' ? 'vijand' : 'vriend');
      // Bij een species trait is de held die species, en een vijand is altijd iemand (`pak.tegen`): `volk` kent zijn maat, zijn huid en wat er aan hem vast zit.
      const volk = als ? vijandVan(als) : rang === 'held' ? volkVan(pak.hoed, pak.tak) : rang === 'vijand' && vijandVan(pak.tegen), X = nu(x), q0 = nu(q), Q = opMaat(adem(q0, leef, ++nr), volk?.maat), R = nu(rol), O = nu(op), blik = stand(kop), wie_ = nr;
      const l = figuur(Q, X, K, R, blik === 'gewoon' && knippert(leef, wie_) ? 'dicht' : blik, O, om, volk?.maat);
      // Waar hij net nog was: daar hangt zijn jas nog, en daar stuift het.
      const X1 = op_(x, t - .09), q1 = op_(q, t - .09), sleep = Math.abs(R) > 50 ? 0 : naijl(X + q0.s[0] * K, X1 + q1.s[0] * K, leef, wie_), vaart = Math.abs(X - X1) / .09;
      if (vaart > 60 && vaart < 440 && O < 2 && Math.abs(R) < 20 && t > van + duur && t < (weg ?? Infinity)) for (let i = 1; i < 4; i++) { const bx = op_(x, t - i * .1), kant = Math.sign(X1 - X); if (Math.abs(bx - X) < 90) zet('dun', rond(bx + kant * 9, GROND - 2 - i * 1.6, 1.2 + i * 1.1, 150, 230).map(([a, b]) => [a, Math.min(b, GROND)]), -9); }
      l.forEach((p, i) => zet(soort, p, van + i * duur / l.length, duur / l.length * .95, weg));
      if (rang === 'held' && P.wieX == null) P.wieX = X;
      let top = 0; // hoe ver zijn oren, hoorns of hoed boven zijn hoofd uitsteken
      const ligt = !om && Math.abs(R) > 40; // zijn staart of vleugel valt dan plat op de grond, niet erdoorheen
      const plek = ([a, b]) => { const r = draai([a * K, b - om], R); return [X + r[0], ligt ? Math.min(GROND + 4, GROND + om - O + r[1]) : GROND + om - O + r[1]]; };
      if (t < (weg ?? Infinity) && t >= van) {
        const eerder = verf.length, D = volk && gereedschap(P, plek, van + duur, weg, { ...pak, huid: volk.huid }, soort); volk?.lijf?.(D, Q);
        verf.push(...kleed(l, pak[rang] || rang, van + duur * .4, { sleep, ...(rang === 'geest' ? { huid: 'ijs', broek: pak.geest, a: .45 } : rang === 'vijand' ? { broek: 'lood', ...(volk ? { huid: volk.huid } : {}) } : volk ? { huid: volk.huid } : {}) }));
        const hoofd = ([a, b]) => plek([Q.k[0] + a, Q.k[1] + b]), kruin = streken.length; if (volk) volk.kop(gereedschap(P, hoofd, van + duur + .1, weg, { ...pak, huid: volk.huid }, soort)); else if (rang === 'held' && pak.hoed) HOED[pak.hoed]?.(P, hoofd, van + duur, pak, weg);
        top = Math.max(0, plek(Q.k)[1] - 14 - Math.min(...streken.slice(kruin).flatMap(s => s.p.map(q => q[1])), 999));
        if (vaag) for (const v of verf.slice(eerder)) v.a = (v.a ?? .6) * (1 - vaag);
      }
      return { x: X, kijk: K, top, plek, hoofd: ([a, b]) => plek([Q.k[0] + a, Q.k[1] + b]), hand: plek(Q.a), hand2: plek(Q.b), kop: plek(Q.k), borst: plek(Q.s), heup: plek(Q.h) };
    },
    pijl(a, b, van, soort = 'rood', duur = .25) {
      const h = Math.atan2(b[1] - a[1], b[0] - a[0]), punt = (d) => [b[0] - 9 * Math.cos(h + d), b[1] - 9 * Math.sin(h + d)];
      zet(soort, [a, meng(a, b, .5), b], van, duur); zet(soort, [punt(.5), b, punt(-.5)], van + duur, .1);
    },
    /** Een klap: korte streepjes rondom, die weer weggaan. */
    raak(x, y, van, r = 1, soort = 'rood', weg = van + .5) { klappen.push({ x, van, r: Math.min(1.5, r) }); [[-12, -10], [-15, 2], [-9, 12], [2, -15], [13, -9], [14, 5]].forEach(([a, b], i) => zet(soort, [[x + a * .5 * r, y + b * .5 * r], [x + a * 1.25 * r, y + b * 1.25 * r]], van + i * .015, .05, weg)); },
    /** Stralen rondom een punt, van r1 tot r2. */
    stralen(x, y, r1, r2, van, { n = 10, soort = 'geel', weg, a = 0, b = 360 } = {}) { for (let i = 0; i < n; i++) { const h = (a + (b - a) * i / (b - a >= 360 ? n : n - 1)) * Math.PI / 180, z = i % 2 ? .82 : 1; zet(soort, [[x + r1 * Math.cos(h), y + r1 * Math.sin(h)], [x + r2 * z * Math.cos(h), y + r2 * z * Math.sin(h)]], van + i * .025, .07, weg); } },
    ring(x, y, rx, ry, van, soort = 'rood', duur = .35, weg) { zet(soort, rond(0, 0, 1).map(([a, b]) => [x + a * rx, y + b * ry]), van, duur, weg); },
    kruis(x, y, r, van, weg) { zet('rood', [[x - r, y - r], [x + r, y + r]], van, .08, weg); zet('rood', [[x + r, y - r], [x - r, y + r]], van + .1, .08, weg); },
    hart(x, y, r, van, soort = 'rood', weg) { zet(soort, Array.from({ length: 15 }, (_, i) => { const h = i / 14 * Math.PI * 2, s = Math.sin(h); return [x + r * s * s * s, y - r * (.81 * Math.cos(h) - .31 * Math.cos(2 * h) - .125 * Math.cos(3 * h) - .06 * Math.cos(4 * h))]; }), van, .22, weg); },
    /** Een zwaard in de hand. Hoek 0 wijst omhoog, 90 wijst naar waar hij kijkt. */
    zwaard(hand, hoek, kijk = 1, van = .75, l = 33, soort = 'wapen') { const h = nu(hoek) * kijk, z = (p) => { const r = draai(p, h); return [hand[0] + r[0], hand[1] + r[1]]; }; zet(soort, [z([-1.4, 7]), z([-1.6, -l + 4]), z([0, -l]), z([1.6, -l + 4]), z([1.4, 7])], van, .15); zet(soort, [z([-6, -1]), z([6, -1])], van + .1, .08); return z([0, -l]); },
    schietboog(hand, kijk = 1, van = .75, trek = 0) { const z = ([a, b]) => [hand[0] + a * kijk, hand[1] + b]; zet('wapen', [z([-7, -23]), z([2, -13]), z([4, 0]), z([2, 13]), z([-7, 23])], van, .15); zet('wapen', [z([-7, -23]), z([-7 - trek, 0]), z([-7, 23])], van + .1, .1); },
    /** Een pijl die vliegt van a naar b, en daarna blijft steken of afketst. */
    schicht(a, b, van, duur = .2, daarna = 'steekt') {
      const f = (t - van) / duur; if (f < 0) return; const h = Math.atan2(b[1] - a[1], b[0] - a[0]), l = 17;
      let [x, y] = meng(a, b, knip(f)), g = h; if (f > 1) { if (daarna === 'weg') return; if (daarna === 'ketst') { const v = knip((t - van - duur) / .4), kant = Math.sign(a[0] - b[0]); x += kant * 26 * v; y = meng(b[1], GROND - 1, v * v) - Math.sin(v * Math.PI) * 14; g = h + v * 5.4 * kant; if (v >= 1) g = 0; } }
      const c = Math.cos(g), s = Math.sin(g); zet('inkt', [[x - l * c, y - l * s], [x, y]], -9); zet('inkt', [[x - 5 * c + 3 * s, y - 5 * s - 3 * c], [x, y], [x - 5 * c - 3 * s, y - 5 * s + 3 * c]], -9);
      if (f < 1) zet('dun', [[x - l * c * 3.2, y - l * s * 3.2 + 2], [x - l * c * 1.4, y - l * s * 1.4 + 1]], -9);
    },
    /** Een dobbelsteen van twintig, met een getal erop. */
    d20(x, y, r, getal, van, weg) { const hoek = Array.from({ length: 7 }, (_, i) => { const h = (i * 60 - 90) * Math.PI / 180; return [x + r * Math.cos(h), y + r * Math.sin(h)]; }), d = [[x, y - r * .62], [x + r * .56, y + r * .36], [x - r * .56, y + r * .36], [x, y - r * .62]]; zet('inkt', hoek, van, .2, weg); zet('dun', d, van + .15, .12, weg); P.was(hoek, pak.held, .34, van + .1, { weg }); if (getal !== '') P.zeg(String(getal), x, y + 7, van + .25, weg); },
    /** Een steentje dat rolt: het draait en het getal wisselt. */
    d6(x, y, r, hoek, van, weg, soort = 'inkt') { const z = (p) => { const q = draai(p, hoek); return [x + q[0], y + q[1]]; }; zet(soort, [z([-r, -r]), z([r, -r]), z([r, r]), z([-r, r]), z([-r, -r])], van, .15, weg); P.was([z([-r, -r]), z([r, -r]), z([r, r]), z([-r, r])], 'ijs', .5, van, { weg }); for (const [a, b] of [[-.45, -.45], [0, 0], [.45, .45]]) zet(soort, [z([a * r, b * r]), z([a * r + 1.6, b * r + .6])], van + .15, .03, weg); },
    vlam(x, y, h, van, { soort = 'geel', weg } = {}) { const z = Math.sin(t * 13 + x) * h * .09; zet(soort, [[x - h * .3, y], [x - h * .36, y - h * .35], [x - h * .1 + z, y - h * .62], [x + z, y - h], [x + h * .16 + z, y - h * .55], [x + h * .36, y - h * .3], [x + h * .28, y]], van, .18, weg); P.was([[x - h * .3, y], [x - h * .42, y - h * .35], [x - h * .12 + z, y - h * .66], [x + z, y - h * 1.06], [x + h * .2 + z, y - h * .55], [x + h * .42, y - h * .3], [x + h * .3, y]], { blauw: 'turq', rood: 'rood' }[soort] || 'oranje', .6, van + .1, { weg }); },
    /** Een ontploffing: een gekartelde rand die uitdijt. */
    knal(x, y, r, van, weg) { klappen.push({ x, van, r: 1.6 }); const f = knip((t - van) / .22), R = r * (.35 + .65 * f); for (const [k, s] of [[1, 'rood'], [.72, 'geel'], [.42, 'geel']]) zet(s, Array.from({ length: 27 }, (_, i) => { const h = i / 26 * Math.PI * 2, q = R * k * (i % 2 ? .78 : 1); return [x + q * Math.cos(h), y + q * Math.sin(h) * .8]; }), van - .001, .02, weg); },
    /** Een bol magie die van a naar b gaat. */
    bol(a, b, van, duur, r = 6, soort = 'blauw') { const f = (t - van) / duur; if (f < 0 || f > 1) return; const [x, y] = meng(a, b, f); zet(soort, Array.from({ length: 15 }, (_, i) => { const h = i * .9 + t * 20, q = r * (.35 + .65 * i / 14); return [x + q * Math.cos(h), y + q * Math.sin(h)]; }), -9); zet(soort, [meng(a, b, Math.max(0, f - .3)), [x, y]], -9); P.gloed(x, y, r * 1.7, r * 1.7, { geel: 'goud', rood: 'rood', blauw: 'hemel' }[soort] || 'hemel', .5, van); },
    noot(x, y, van, soort = 'blauw', weg) { zet(soort, rond(x, y, 3.2), van, .08, weg); zet(soort, [[x + 3, y], [x + 3.4, y - 15], [x + 9, y - 11]], van + .06, .08, weg); },
    /** Een spell slot: een rondje dat volgekrast wordt. */
    slot(x, y, vol, van = .8, r = 7) { zet('inkt', rond(x, y, r), van, .12); if (vol != null) zet('blauw', Array.from({ length: 9 }, (_, i) => [x + (i % 2 ? 1 : -1) * r * .72 * Math.cos((i - 4) / 5), y + (i - 4) / 4 * r * .72]), vol, .22); },
    /** Een dier op vier poten. */
    dier(x, soort = 'wolf', { kijk = 1, stap = 0, van = .3, duur = .5, op = 0, weg, laag = 'inkt' } = {}) {
      const X = nu(x), z = Math.sin(stap), zw = (p) => p.map(([a, b]) => [X + a * kijk, GROND + b - op]);
      const l = soort === 'wolf' ? [[[15, -28], [20, -33], [21, -43], [26, -36], [30, -43], [32, -34], [45, -27], [44, -23], [32, -22], [22, -15]], [[-22, -26], [-6, -26], [15, -28]], [[-20, -14], [0, -13], [22, -15]], [[-22, -26], [-32, -31], [-45, -25], [-36, -20], [-22, -20]], [[33, -31], [34, -30]], [[-19, -20], [-23 + z * 7, -9], [-19 + z * 11, 0]], [[-15, -16], [-12 - z * 7, -9], [-15 - z * 11, 0]], [[15, -20], [16 + z * 8, -9], [15 + z * 11, 0]], [[11, -16], [11 - z * 8, -9], [11 - z * 11, 0]]]
        : [[[20, -46], [32, -68], [35, -76], [39, -69], [52, -58], [49, -53], [38, -57], [29, -36]], [[-28, -44], [-4, -40], [20, -46]], [[-26, -28], [0, -25], [29, -36]], [[-28, -44], [-39, -36], [-41, -18]], [[33, -71], [26, -62], [20, -50]], [[41, -66], [42, -65]], [[-25, -34], [-29 + z * 9, -16], [-25 + z * 15, 0]], [[-19, -28], [-15 - z * 9, -15], [-19 - z * 15, 0]], [[23, -34], [25 + z * 10, -17], [23 + z * 15, 0]], [[17, -29], [17 - z * 10, -15], [17 - z * 15, 0]]];
      const vel = soort === 'wolf' ? [[-22, -26], [-6, -27], [15, -30], [21, -40], [32, -34], [45, -27], [44, -23], [30, -20], [22, -14], [0, -12], [-20, -13]] : [[-28, -44], [-4, -40], [20, -46], [33, -70], [40, -69], [52, -58], [49, -53], [38, -57], [29, -34], [0, -25], [-26, -28]];
      if (t < (weg ?? Infinity)) { P.was(zw(vel), laag === 'blauw' ? 'hemel' : soort === 'wolf' ? 'umber' : 'sienna', .55, van + duur * .5); for (const i of [5, 6, 7, 8]) P.was(zw(l[i]), laag === 'blauw' ? 'hemel' : soort === 'wolf' ? 'umber' : 'sienna', .45, van + duur * .6, { dik: 4 }); }
      l.forEach((p, i) => zet(laag, zw(p), van + i * duur / l.length, duur / l.length, weg)); return X;
    },
    vogel(x, y, kijk = 1, van = .3) { const f = Math.sin(t * 16) * 9, z = (p) => p.map(([a, b]) => [x + a * kijk, y + b]); zet('blauw', rond(0, 0, 1).map(([a, b]) => [x + a * 9, y + b * 6.5]), van, .12); zet('blauw', z([[8, -4], [12, -8], [16, -4], [21, -3], [15, -1], [9, 2]]), van + .1, .1); zet('blauw', z([[2, -4], [-4, -12 - f], [-15, -13 - f], [-5, -2]]), van + .18, .08); zet('blauw', z([[-8, 0], [-18, 2], [-9, 3]]), van + .24, .06); zet('blauw', z([[13, -5], [13.6, -4.4]]), van + .28, .04); },
    muur(x, van = .5, top = 14) { zet('inkt', [[x, GROND], [x + 1, 90], [x - 1, 50], [x, top]], van, .3); for (let i = 0; i < 7; i++) zet('dun', [[x + 2, GROND - 8 - i * 16], [x + 13 - (i % 2) * 5, GROND - 8 - i * 16]], van + .3 + i * .03, .04); },
    streep(x, y, l, van = -9, weg) { zet('dun', [[x, y], [x - l, y + 1]], van, .05, weg); },
    duizel(kop, van) { zet('rood', Array.from({ length: 22 }, (_, i) => { const h = i * .75 + t * 3, r = 1.5 + i * .55; return [kop[0] + r * 1.5 * Math.cos(h), kop[1] - 20 + r * .62 * Math.sin(h)]; }), van, .5); },
    aura(x, r, van, soort = 'geel') { const z = 1 + Math.sin(t * 3) * .03; P.ring(x, GROND + 1, r * z, 11, van, soort, .45); P.gloed(x, GROND - 34, r, 46, { geel: 'goud', rood: 'rood', blauw: 'turq' }[soort] || soort, .16, van); for (let i = 0; i < 6; i++) { const px = x + r * .9 * Math.cos(i / 5 * Math.PI), hoog = 14 + ((t * 22 + i * 17) % 40); zet(soort, [[px, GROND - hoog], [px, GROND - hoog - 7]], van + .3, .05); } },
    streken, teksten,
  };
  return P;
}

// ── Bewegingen die vaker terugkomen ──────────────────────────────────────────
export const ritme = (a, b, tempo) => (t) => meng(a, b, (Math.sin(t * tempo) + 1) / 2);
export const ren = (van, tot, na = H.klaar, voor = H.klaar) => (t) => (t < van ? voor : t > tot ? na : ritme(H.ren1, H.ren2, 15)(t));
export const sluip = (van, tot, na = H.sluip1) => (t) => (t > van && t < tot ? ritme(H.sluip1, H.sluip2, 9)(t) : na);
/** Iemand die klappen uitdeelt op deze tijden: zijn houding en de hoek van zijn zwaard. */
export const houw = (...bs) => ({ q: [[0, H.klaar], ...bs.flatMap(b => [[b - .32, H.klaar], [b - .15, H.zwaai1], [b, H.zwaai2], [b + .14, H.zwaai2]]), [bs.at(-1) + .55, H.klaar]], a: [[0, 14], ...bs.flatMap(b => [[b - .32, 14], [b - .15, -62], [b, 86], [b + .14, 92]]), [bs.at(-1) + .55, 14]] });
// De veeg achter het zwaard aan: het deel waar het net geweest is.
const veeg = (p, x, b, kijk) => { const f = (p.t - b + .15) / .24; if (f < 0 || f > 1) return; const h1 = -55 + 145 * knip(f * 1.6), h0 = Math.max(-55, h1 - 95 * (1 - f)), z = (r, i) => { const v = draai([0, -r], (h0 + (h1 - h0) * i / 6) * kijk); return [x + 24 * kijk + v[0], GROND - 52 + v[1]]; }; p.was([...Array.from({ length: 7 }, (_, i) => z(51, i)), ...Array.from({ length: 7 }, (_, i) => z(51 - (6 - i) * 3.4 - 0, 6 - i))], 'ijs', .5 * (1 - f)); };
export const boogje = (p, x, b, kijk = 1) => p.zet('dun', Array.from({ length: 8 }, (_, i) => { const v = draai([0, -50], (-50 + i * 18) * kijk); return [x + 24 * kijk + v[0], GROND - 52 + v[1]]; }), b - .14, .13, b + .28) || veeg(p, x, b, kijk);
export const klappen = (...bs) => [[0, H.sta], ...bs.flatMap(b => [[b, H.sta], [b + .08, H.au], [b + .36, H.sta]])];
export const om = (b) => ({ q: [[0, H.sta], [b, H.sta], [b + .12, H.au], [b + .5, H.plat]], rol: [[0, 0], [b + .06, 0], [b + .3, 34], [b + .5, 88], [b + .6, 82], [b + .7, 88]] });
export const vechter = (p, x, bs, extra = {}) => { const h = houw(...bs), w = p.pop({ x, q: h.q, ...extra }); p.zwaard(w.hand, h.a, w.kijk, (extra.van ?? .25) + .5); bs.forEach(b => boogje(p, w.x, b, w.kijk)); return w; };
export const uitleg = (p, tekst, b) => p.zeg(tekst, 160, ONDER, b);
export const golf = (p, y, van, a = 8, b = 312) => { for (let k = 0; k < 2; k++) p.zet('blauw', Array.from({ length: 22 }, (_, i) => [meng(a, b, i / 21), y + k * 8 + Math.sin(i * 1.5 + p.t * 5 + k * 2) * 2.4]), van + k * .1, .25); };

// Schetsen die op elkaar lijken, delen hun tekening.
export const meer = (n) => (p) => {
  const bs = Array.from({ length: n }, (_, i) => A + .3 + i * .55); p.grond(); vechter(p, 96, bs);
  p.pop({ x: 188, q: klappen(...bs), kijk: -1, kop: [[0, 'gewoon'], [bs[0], 'o']], van: .5 });
  bs.forEach((b, i) => { p.raak(178, 72 + (i % 2) * 12, b); p.zeg(String(i + 1), 178 + i * 19, 33, b + .05); });
  uitleg(p, `${n} attacks, 1 Action`, bs.at(-1) + .5);
};
export const meerKlank = (n) => Array.from({ length: n }, (_, i) => [[A + i * .55, 'zwiep'], [A + .3 + i * .55, 'stro']]).flat();
export const licht = (extra) => (p) => {
  const b = A + .9; p.grond(); const w = vechter(p, 100, [b]), punt = p.zwaard(w.hand, houw(b).a, 1, .75);
  p.stralen(punt[0], punt[1], 3, 12, A, { n: 7 });
  if (extra.straal) { for (const d of [-13, 0, 13]) p.zet('geel', [[196 + d * 1.5, 2], [196 + d, 96]], b - .02 + Math.abs(d) * .004, .1, b + .95); p.stralen(196, 84, 14, 34, b + .05, { n: 12 }); } else p.stralen(192, 78, 9, 24, b, { n: 9 });
  p.pop({ x: 200, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); uitleg(p, extra.tekst, b + .6);
};
export const verjaag = ({ tekst, roep, wie = 'gewoon', symbool, vuur }) => (p) => {
  const b = A + .4; p.grond();
  const w = p.pop({ x: 66, q: [[0, H.klaar], [A, H.klaar], [b, symbool ? H.wijs : H.brul]], kop: [[0, 'gewoon'], [b, symbool ? 'o' : 'boos']] });
  if (symbool) { const [x, y] = w.hand; p.zet('wapen', [[x + 4, y - 11], [x + 4, y + 8]], .75, .08); p.zet('wapen', [[x - 2, y - 5], [x + 10, y - 5]], .83, .08); p.stralen(x + 4, y - 4, 13, 27, b, { n: 9 }); }
  for (let i = 0; i < 3; i++) p.zet(symbool ? 'geel' : 'rood', Array.from({ length: 7 }, (_, j) => { const h = (-38 + j * 12.6) * Math.PI / 180, r = 34 + i * 15 + ((p.t * 26) % 15); return [76 + r * Math.cos(h), 68 + r * Math.sin(h)]; }), b + .05 + i * .1, .1, b + 1.5);
  [[176, 0], [232, .12]].forEach(([x, d], i) => {
    const e = p.pop({ wie: 'vijand', als: wie === 'x' ? 'skelet' : undefined, x: [[0, x], [b + .5 + d, x], [b + 1.65 + d, 365]], q: (t) => (t < b + .1 ? H.sta : t < b + .5 + d ? H.bang : ritme(H.ren1, H.ren2, 15)(t)), kijk: [[0, -1], [b + .5 + d, 1]], kop: [[0, wie], [b, wie === 'x' ? 'x' : 'o']], van: .5 + i * .25 });
    if (vuur) { p.vlam(e.x - 4, e.kop[1] - 5, 17, b + .75 + d); p.vlam(e.x + 7, e.borst[1] + 6, 14, b + .85 + d); }
  });
  if (roep) p.zeg(roep, 74, 38, b); uitleg(p, tekst, b + 1.5);
};
export const terug = ({ tekst, ding, slots = 4, vol = 1, erbij = 2 }) => (p) => {
  p.grond(60, 260); const w = p.pop({ x: 112, q: [[0, H.zit], [A, H.zit]], kop: [[0, 'gewoon'], [A + 2.4, 'blij']] });
  if (ding === 'boek') { const [x, y] = w.hand, bl = Math.sin(p.t * 5) * 5; p.zet('wapen', [[x - 4, y - 2], [x + 6, y + 3], [x + 16, y - 5], [x + 16, y - 16], [x + 6, y - 9], [x - 4, y - 14], [x - 4, y - 2]], .8, .2); p.zet('wapen', [[x + 6, y - 9], [x + 6, y + 3]], 1, .05); if (p.t > A) p.zet('dun', [[x + 6, y - 9], [x + 6 + bl, y - 17], [x + 6 + bl, y - 5], [x + 6, y + 2]], -9); }
  else { p.zet('wapen', [[142, GROND], [142, GROND - 15], [149, GROND - 15], [149, GROND]], .8, .15); p.vlam(145.5, GROND - 16, 11, .95); for (let i = 0; i < 3; i++) p.zet('blauw', Array.from({ length: 9 }, (_, j) => [145 + Math.sin(j * .8 + p.t * 2 + i * 2) * (3 + j), GROND - 30 - j * 7]), A + i * .2, .3); }
  for (let i = 0; i < slots; i++) p.slot(196 + i * 22, 70, i < vol ? .95 : i < vol + erbij ? A + .7 + (i - vol) * .7 : null, .8 + i * .1, 8);
  uitleg(p, tekst, A + 2);
};
export const terugKlank = [[A + .7, 'glans'], [A + 1.4, 'glans']];
export const loop = (tekst) => (p) => {
  p.grond(); p.pop({ x: [[0, 40], [A, 40], [A + .9, 214], [A + 1.3, 258]], q: ren(A, A + 1.3, H.juich), kop: [[0, 'gewoon'], [A + 1.3, 'blij']] });
  const x = p.nu([[0, 40], [A, 40], [A + .9, 214], [A + 1.3, 258]]); if (p.t > A && p.t < A + 1.3) [60, 78, 100].forEach((y, i) => p.streep(x - 26 - i * 4, y, 24 + i * 7));
  const y = GROND + 11; [40, 186].forEach(a => p.zet('dun', [[a, y - 4], [a, y + 4]], .9, .06)); p.zet('dun', [[40, y], [186, y]], .95, .2);
  p.pijl([188, y], [256, y], A + 1.4); uitleg(p, tekst, A + 1.7);
};
export const worp = ({ eerst, dan, tekst, wat }) => (p) => {
  const b = A + .35, r = (t) => (t > b + .55 && t < b + 1.1 ? Math.sin(t * 40) * 5 : 0); p.grond();
  const w = p.pop({ x: 92, q: [[0, H.klaar], [b, H.klaar], [b + .15, H.bang], [b + .5, H.bang], [b + .8, H.hef], [b + 1.2, H.hef], [b + 1.4, H.juich]], kop: [[0, 'gewoon'], [b, 'o'], [b + 1.25, 'blij']] });
  if (wat) wat(p, w, b);
  p.d20(206 + r(p.t), 80 + r(p.t + .1), 27, p.t < b + 1.15 ? (p.t > b + .6 ? '?' : eerst) : dan, .8);
  if (p.t > b && p.t < b + .55) p.kruis(206, 80, 17, b + .15); if (p.t > b + 1.2) p.stralen(206, 80, 32, 43, b + 1.2, { n: 12, soort: 'rood' });
  uitleg(p, tekst, b + 1.5);
};
export const worpKlank = [[A + .5, 'schram'], [A + .95, 'rol'], [A + 1.5, 'doel']];

/** Een schets: van welke class of subclass, hoeveel seconden, wat je hoort ([tijd, klank]), en wat er op het papier komt. */
export const S = (van, eind, klank, teken) => ({ van: van.split(','), eind, klank, teken });

// ── Hele schetsen met telkens iets anders erin ───────────────────────────────
/** Kleine tekeningen: iets om te kiezen, te krijgen of te leren. */
export const DING = {
  zwaard: (p, x, y, v) => p.zwaard([x, y + 9], 0, 1, v, 26),
  schild: (p, x, y, v, soort = 'wapen') => { p.zet(soort, [[x - 12, y - 13], [x, y - 16], [x + 12, y - 13], [x + 11, y + 3], [x, y + 15], [x - 11, y + 3], [x - 12, y - 13]], v, .2); p.zet(soort, [[x, y - 15], [x, y + 14]], v + .18, .06); },
  vlam: (p, x, y, v, soort = 'geel') => { p.vlam(x, y + 13, 27, v, { soort }); p.vlam(x, y + 13, 14, v + .1, { soort: soort === 'geel' ? 'rood' : soort }); },
  hart: (p, x, y, v, soort) => p.hart(x, y, 11, v, soort),
  slot: (p, x, y, v) => p.slot(x, y, v, v, 9),
  punt: (p, x, y, v) => { p.zet('blauw', rond(x, y, 5.5), v, .1); p.zet('blauw', [[x - 2.5, y - 2], [x + 2.5, y + 2]], v + .08, .04); },
  die: (p, x, y, v) => p.d6(x, y, 8.5, 11, v),
  noot: (p, x, y, v) => p.noot(x - 3, y + 6, v),
  poot: (p, x, y, v) => { p.zet('inkt', rond(x, y + 4, 5.5), v, .1); [[-7, -3], [-2.5, -7], [3, -7], [7.5, -3]].forEach(([a, b], i) => p.zet('inkt', rond(x + a, y + b, 1.9), v + .08 + i * .03, .04)); },
  ster: (p, x, y, v, soort = 'geel') => p.zet(soort, Array.from({ length: 6 }, (_, i) => { const h = (i * 144 - 90) * Math.PI / 180; return [x + 11 * Math.cos(h), y + 11 * Math.sin(h)]; }).flatMap((q, i, l) => (l[i + 1] ? [q, meng(q, l[i + 1], .97)] : [q])), v, .22),
  blad: (p, x, y, v) => { p.zet('geel', [[x - 10, y + 8], [x - 8, y - 5], [x + 4, y - 11], [x + 11, y - 10], [x + 9, y + 2], [x - 1, y + 9], [x - 10, y + 8]], v, .18); p.zet('geel', [[x - 14, y + 13], [x + 6, y - 6]], v + .16, .06); },
  oog: (p, x, y, v, soort = 'inkt') => { p.zet(soort, [[x - 15, y], [x - 6, y - 8], [x + 6, y - 8], [x + 15, y], [x + 6, y + 8], [x - 6, y + 8], [x - 15, y]], v, .2); p.zet(soort, rond(x + Math.sin(p.t * 1.7) * 4, y, 3.8), v + .18, .08); },
  staf: (p, x, y, v) => { p.zet('wapen', [[x - 9, y + 14], [x + 6, y - 8]], v, .1); p.stralen(x + 8, y - 11, 2, 8, v + .1, { n: 7, soort: 'blauw' }); },
  zon: (p, x, y, v) => { p.zet('geel', rond(x, y, 6), v, .12); p.stralen(x, y, 9, 15, v + .1, { n: 9 }); },
  boog: (p, x, y, v) => p.schietboog([x - 2, y], 1, v),
  ring: (p, x, y, v) => { p.zet('wapen', rond(x, y + 3, 7.5), v, .12); p.zet('wapen', [[x - 4, y - 7], [x, y - 12], [x + 4, y - 7], [x, y - 3], [x - 4, y - 7]], v + .1, .08); },
  boek: (p, x, y, v) => { p.zet('wapen', [[x, y - 8], [x - 14, y - 12], [x - 14, y + 9], [x, y + 12], [x + 14, y + 9], [x + 14, y - 12], [x, y - 8]], v, .2); p.zet('wapen', [[x, y - 8], [x, y + 12]], v + .18, .05); },
  laars: (p, x, y, v) => p.zet('wapen', [[x - 7, y - 12], [x + 2, y - 12], [x + 2, y + 2], [x + 12, y + 5], [x + 12, y + 11], [x - 7, y + 11], [x - 7, y - 12]], v, .2),
  hoed: (p, x, y, v) => { p.zet('wapen', [[x - 14, y + 8], [x + 14, y + 8]], v, .08); p.zet('wapen', [[x - 8, y + 7], [x - 1, y - 14], [x + 8, y + 7]], v + .06, .1); },
};
const zwaarden = (p, x, y, v) => { p.zet('wapen', [[x - 11, y - 11], [x + 9, y + 9]], v, .08); p.zet('wapen', [[x + 11, y - 11], [x - 9, y + 9]], v + .08, .08); p.zet('wapen', [[x + 3, y + 9], [x + 9, y + 3]], v + .14, .04); p.zet('wapen', [[x - 3, y + 9], [x - 9, y + 3]], v + .16, .04); };
/** Je krijgt iets terug. `bij`: 'rust' (zitten) of 'initiative' (de zwaarden kruisen). */
export const hervul = ({ ding = 'punt', n = 4, vol = 1, erbij = 3, bij = 'initiative', tekst, ook }) => (p) => {
  p.grond(); const zit = bij === 'rust', w = p.pop({ x: 78, q: zit ? [[0, H.zit]] : [[0, H.moe], [A, H.moe], [A + .3, H.brul], [A + 1, H.brul], [A + 1.6, H.juich]], kop: [[0, zit ? 'dicht' : 'gewoon'], [A + .3, zit ? 'dicht' : 'boos'], [A + 1.6, 'blij']] });
  if (zit) { p.vlam(128, GROND, 22, .85); p.vlam(135, GROND, 15, .95); p.zet('inkt', [[118, GROND], [144, GROND - 5]], .8, .06); p.zet('inkt', [[118, GROND - 5], [144, GROND]], .85, .06); } else { zwaarden(p, 136, 74, A); p.raak(136, 74, A + .2, 1.5); }
  const stap = Math.min(30, 120 / n), x0 = 236 - stap * (n - 1) / 2;
  for (let i = 0; i < n; i++) { const x = x0 + i * stap, y = 78; if (ding === 'slot') { p.slot(x, y, i < vol ? .95 : i < vol + erbij ? A + .7 + (i - vol) * .3 : null, .8 + i * .06, 9); continue; } p.zet('dun', rond(x, y, 11.5), .8 + i * .06, .1); if (i < vol + erbij) DING[ding](p, x, y, i < vol ? 1.2 : A + .7 + (i - vol) * .3); }
  if (ook) p.hart(w.kop[0] + 28, 44, 9, A + 1.4); uitleg(p, tekst, A + 1.7);
};
export const hervulKlank = [[A, 'schram'], [A + .7, 'glans'], [A + 1.2, 'glans']];
/** Een groot boek met spells erin; de vinkjes zijn wat je altijd klaar hebt staan. */
export const boek = ({ tekst, regels = 6, vink = [0, 2, 4], ding, weg = [] }) => (p) => {
  p.grond(); p.pop({ x: 54, q: [[0, H.sta], [A, H.sta], [A + .25, H.wijs]], kop: [[0, 'gewoon'], [A + 1.6, 'blij']] });
  p.zet('wapen', [[214, 46], [190, 38], [150, 42], [150, 118], [190, 113], [214, 122], [238, 113], [280, 118], [280, 42], [238, 38], [214, 46]], .5, .4); p.zet('wapen', [[214, 46], [214, 122]], .9, .08);
  for (let i = 0; i < regels; i++) { const r = i >= regels / 2, x = r ? 238 : 172, y = 58 + (i % Math.ceil(regels / 2)) * 19; p.zet('dun', [[x, y], [x + 14, y + 1], [x + 32 - (i % 3) * 5, y]], .95 + i * .06, .08); const k = vink.indexOf(i); if (k >= 0) p.zet('rood', [[x - 14, y - 2], [x - 10, y + 4], [x - 2, y - 8]], A + .3 + k * .25, .12); if (weg.includes(i)) p.zet('rood', [[x - 3, y + 1], [x + 34, y - 1]], A, .12); }
  if (ding) DING[ding](p, 298, 62, A + 1.1); p.stralen(214, 78, 72, 80, A + 1.1, { n: 5, a: 152, b: 208 }); p.stralen(214, 78, 72, 80, A + 1.1, { n: 5, a: -28, b: 28 }); uitleg(p, tekst, A + 1.4);
};
export const boekKlank = [[A, 'kaart'], [A + .3, 'kras'], [A + .8, 'kras'], [A + 1.1, 'glans']];
/** Een lijst met vaardigheden; één of twee vinkjes erachter. */
export const lijst = ({ rijen, dubbel = false, vink = rijen.length, tekst }) => (p) => {
  p.grond(); p.pop({ x: 66, q: [[0, H.sta], [A, H.sta], [A + .2, H.wijs], [A + 1.3, H.wijs], [A + 1.6, H.juich]], kop: [[0, 'gewoon'], [A + 1.4, 'blij']] });
  p.zet('wapen', [[118, 34], [304, 31], [302, 122], [120, 124], [118, 34]], .5, .4); p.zet('dun', [[124, 129], [307, 127], [308, 38]], .9, .1);
  p.rij(rijen, 130, 58, 24, .95, .15, 124); rijen.forEach((r, i) => { const y = 58 + i * 24; for (let k = 0; k < (i >= vink ? 0 : dubbel ? 2 : 1); k++) p.zet('blauw', [[262 + k * 14, y - 6], [267 + k * 14, y], [276 + k * 14, y - 13]], A + .25 + i * .3 + k * .12, .1); }); uitleg(p, tekst, A + 1.5);
};
export const lijstKlank = [[A + .25, 'kras'], [A + .55, 'kras'], [A + .9, 'doel']];
/** Twee wegen, en je kiest er een. */
export const keuze = ({ links, rechts, onder = ['', ''], tekst }) => (p) => {
  p.grond(); p.pop({ x: 160, q: [[0, { ...H.sta, a: [9, -64] }], [A + 1.2, { ...H.sta, a: [9, -64] }], [A + 1.5, H.wijs]], kijk: (t => [[0, 1], [A + .1, -1], [A + .6, 1], [A + 1.1, -1], [A + 1.3, 1]])(0), kop: [[0, 'gewoon'], [A + 1.4, 'blij']] });
  p.zeg('?', 160, 40, 1.1, A + 1.2); DING[links](p, 74, 76, .7); DING[rechts](p, 246, 76, .9); p.zeg(onder[0], 74, 118, 1); p.zeg(onder[1], 246, 118, 1.1);
  p.ring(74, 76, 27, 25, A + .1, 'dun', .3, A + .65); p.ring(246, 76, 30, 27, A + 1.3); uitleg(p, tekst, A + 1.7);
};
export const keuzeKlank = [[A + .1, 'kaart'], [A + .6, 'kaart'], [A + 1.3, 'doel']];
/** Damage die op je afketst. */
export const weerstand = ({ soort = 'geel', tekst, schub, roep }) => (p) => {
  const b = A + .6, c = b + .6; p.grond(); const w = p.pop({ x: 208, q: [[0, H.sta], [A, H.sta], [A + .3, H.brul], [c + .5, H.brul], [c + .8, H.klaar]], kijk: -1, kop: [[0, 'gewoon'], [c + .6, 'blij']] }); p.pop({ x: 52, q: [[0, H.klaar], [b - .3, H.klaar], [b - .2, H.wijs]], kop: 'boos', van: .5 });
  if (schub) [[0, 6], [0, 13], [0, 20], [-5, 34], [5, 38]].forEach(([a, d], i) => p.zet('rood', [[w.borst[0] - 6 + a, w.borst[1] + d], [w.borst[0] + a, w.borst[1] + d + 5], [w.borst[0] + 6 + a, w.borst[1] + d]], A + i * .06, .06));
  p.zet('blauw', Array.from({ length: 11 }, (_, i) => { const h = (118 + i * 12.4) * Math.PI / 180; return [214 + 46 * Math.cos(h), 84 + 48 * Math.sin(h)]; }), A + .2, .3); for (const [k, v] of [[b, 0], [c, 12]]) { p.bol([78, 68], [168, 74 + v], k - .22, .22, 7, soort); p.raak(168, 74 + v, k, 1.1, soort); }
  if (roep) p.zeg(roep, 214, 20, A + .3); uitleg(p, tekst, c + .5);
};
export const weerstandKlank = [[A + .2, 'glans'], [A + .6, 'schram'], [A + 1.2, 'schram']];
/** Iets kruipt je hoofd in, en je schudt het eruit. */
export const helder = ({ tekst, boos, vriend }) => (p) => {
  const b = A + .7; p.grond(); if (vriend) p.pop({ x: 74, q: [[0, H.sta], [A, H.sta], [A + .3, H.wijs]], kop: 'gewoon' });
  const w = p.pop({ x: vriend ? 184 : 150, q: [[0, H.suf], [b - .2, H.suf], [b, boos ? H.brul : H.juich], [b + .7, boos ? H.brul : H.klaar]], kop: [[0, 'dicht'], [b, boos ? 'boos' : 'blij']], van: .5 }), [x, y] = w.kop;
  if (vriend) p.stralen(116, 68, 4, 13, A + .2, { n: 9, weg: b + .5 }); const f = knip((p.t - b) / .5); for (const [k, a] of [[0, -1], [1, 1]]) { const dx = a * (20 + f * 60), dy = -14 - f * 26; if (f < 1) { p.hart(x + dx, y + dy, 7, 1 + k * .15); p.zet('blauw', Array.from({ length: 13 }, (_, i) => { const h = i * .8 + p.t * 4, r = 1 + i * .55; return [x + dx * 1.2 + r * Math.cos(h), y + dy + 24 + r * Math.sin(h)]; }), 1.2 + k * .1, .15); } }
  p.raak(x, y, b, 1.9, 'geel'); uitleg(p, tekst, b + .7);
};
export const helderKlank = [[A, 'duizel'], [A + .7, 'doel']];
/** Wie er het eerst is. */
export const eerst = ({ tekst, tweemaal }) => (p) => {
  const b = A + .5; p.grond(); const w = p.pop({ x: [[0, 60], [A + .1, 60], [b, 188]], q: ren(A + .1, b, H.klaar, H.hurk), kop: [[0, 'gewoon'], [b + .3, 'blij']] }); if (p.t > A + .1 && p.t < b + .1) [62, 82, 102].forEach(y => p.streep(p.nu([[0, 60], [A + .1, 60], [b, 188]]) - 24, y, 30));
  p.pop({ x: 246, kijk: -1, q: [[0, H.klaar], [b, H.klaar], [b + .1, H.au], [b + .5, H.klaar]], kop: [[0, 'gewoon'], [b, 'o']], van: .5 }); zwaarden(p, 152, 40, .9); p.zeg('1', 188, 42 - w.top, b + .1); p.zeg(tweemaal ? '2' : '2', 246, 42, b + .4); if (tweemaal) p.zeg('en 3', 188, 24, b + .9); else p.raak(236, 74, b, 1); uitleg(p, tekst, b + 1.1);
};
export const eerstKlank = [[A, 'schram'], [A + .3, 'zwiep'], [A + .9, 'doel']];
/** Twee scores die groeien. */
export const staven = (een, twee) => (p) => {
  p.grond(); p.pop({ x: 82, q: [[0, H.sta], [A, H.sta], [A + .3, H.hurk], [A + .9, H.juich]], kop: [[0, 'gewoon'], [A + .3, 'boos'], [A + 1, 'blij']] }); const o = p.nu([[0, 0], [A + .3, 0], [A + .9, 1]]); p.zet('wapen', [[54, GROND - 24 - o * 66], [112, GROND - 24 - o * 66]], .8, .1); for (const x of [54, 112]) p.ring(x, GROND - 24 - o * 66, 6, 11, .9, 'wapen', .1);
  [[een, 186], [twee, 252]].forEach(([naam, x], i) => { const v = p.nu([[0, 40], [A + .9 + i * .3, 40], [A + 1.5 + i * .3, 66]]); p.zet('inkt', [[x - 14, GROND], [x - 14, GROND - v], [x + 14, GROND - v], [x + 14, GROND]], .7 + i * .2, .2); for (let k = 0; k < 5; k++) p.zet('blauw', [[x - 11, GROND - 4 - k * (v - 10) / 4], [x + 11, GROND - 8 - k * (v - 10) / 4]], .95 + i * .2 + k * .02, .03); p.zeg(naam, x, 144, 1.1 + i * .15, Infinity, naam.length * 9.4 * Math.min(.8, 64 / 9.4 / Math.max(een.length, twee.length))); p.zeg('+4', x, 54, A + 1.5 + i * .3); }); uitleg(p, 'Tot een maximum van 25', A + 2.1);
};
export const stavenKlank = [[A + .3, 'adem'], [A + .9, 'glans'], [A + 1.4, 'glans']];
/** Zoveel voorwerpen met een band. */
export const banden = (n, tekst) => (p) => {
  p.grond(50, 270); const w = p.pop({ x: 160, q: [[0, H.sta], [A, H.sta], [A + .4, H.juich]], kop: [[0, 'gewoon'], [A + .5, 'blij']] }), alle = ['ring', 'laars', 'hoed', 'staf', 'schild', 'zwaard'];
  for (let i = 0; i < n; i++) { const links = i % 2, rij = Math.floor(i / 2), x = 160 + (links ? -1 : 1) * (78 + (rij % 2) * 34), y = n > 4 ? 50 + rij * 32 : 58 + rij * 42; DING[alle[i]](p, x, y, .6 + i * .12); const v = A + .2 + i * .25; p.zet('blauw', [w.borst, [(x + 160) / 2, (y + 78) / 2 + Math.sin(p.t * 4 + i) * 4], [x + (links ? 16 : -16), y]], v, .22); } uitleg(p, tekst, A + .6 + n * .25);
};
export const bandenKlank = [[A + .2, 'glans'], [A + .7, 'glans'], [A + 1.2, 'glans']];
/** Een worp waar nog iets bij komt. */
export const erbij = ({ eerst: a, plus, dan, tekst, wie }) => (p) => {
  const b = A + .3, c = b + .9; p.grond(); if (wie) p.pop({ x: 44, q: [[0, H.sta], [b + .2, H.sta], [b + .4, H.wijs]], kop: [[0, 'gewoon'], [b + .2, 'o'], [c + .3, 'blij']], van: .5 }); p.pop({ x: wie ? 118 : 86, q: [[0, H.klaar], [A, H.klaar], [b, H.bang], [c, H.bang], [c + .4, H.juich]], kop: [[0, 'gewoon'], [A, 'o'], [c + .2, 'blij']] });
  p.d20(218, 82, 27, p.t < c ? a : dan, .8); const f = zachtjes(knip((p.t - b - .2) / .6)); if (p.t < c) { const x = meng(296, 246, f), y = meng(30, 70, f); if (p.t > b) { p.d6(x, y, 8.5, p.t * 300, -9); } } p.zeg(plus, 284, 58, b + .1); p.raak(218, 82, c, 2.6); uitleg(p, tekst, c + .5);
};
const zachtjes = (x) => x * x * (3 - 2 * x);
export const erbijKlank = [[A, 'schram'], [A + .5, 'rol'], [A + 1.2, 'doel']];
/** Een kleine draak. */
export const draak = (p, x, y, kijk, van) => { const f = Math.sin(p.t * 11) * 11, z = (l) => l.map(([a, b]) => [x + a * kijk, y + b]); p.zet('rood', z([[-20, 2], [-6, -5], [10, -4], [22, -14], [28, -25], [38, -29], [50, -21], [47, -16], [36, -17], [28, -6], [14, 7], [-8, 8], [-20, 2]]), van, .3); p.zet('rood', z([[-20, 2], [-36, 8], [-48, 1], [-55, 5]]), van + .25, .1); p.zet('rood', z([[2, -5], [-8, -26 - f], [-34, -34 - f], [-24, -20 - f * .5], [-20, -10], [-10, -6]]), van + .3, .12); p.zet('rood', z([[33, -28], [27, -36]]), van + .4, .03); p.zet('rood', z([[40, -24], [41, -23]]), van + .42, .03); p.zet('rood', z([[-6, 8], [-8, 16]]), van + .44, .03); p.zet('rood', z([[12, 7], [13, 15]]), van + .46, .03); };
export { zwaarden };
