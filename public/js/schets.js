// ════════════════════════════════════════════════════════════════════════════
//  DE SCHETS: iemand tekent het even voor je uit
// ════════════════════════════════════════════════════════════════════════════
// Poppetjes van lijnen op een oorkonde. Alles volgt uit de tijd: `beeld(s, t)`
// geeft de streken die er op dat moment staan, en `speelSchets()` zet die een
// keer of vijftien per seconde op het papier. Meer beelden zou juist minder
// lijken: het moet een stapeltje blaadjes zijn dat je laat ritselen.
//
// Een figuur is een handvol punten (heup, schouder, hoofd, handen, voeten). De
// knieën en ellebogen rekent `buig()` uit, dus een houding is één regel. De hand
// van de tekenaar zit in `wiebel()`: elke lijn krijgt ruis en die ruis verspringt
// een paar keer per seconde.
import { blauwdrukSvg } from './blauwdruk.js?v=5';
import { kleed, kleur } from './waterverf.js?v=4';

const n = (x) => Math.round(x * 10) / 10;
export const GROND = 130;
/** De regel onder de tekening, waar de uitleg staat. Daar wordt nooit iets getekend, dus daar kan niets doorheen lopen. */
export const ONDER = 163;
import { BEL, bel, belScheef, camera, doorCam, plop, doorschiet } from './schetsleven.js?v=1';
import { TEKSTEN } from './schetsteksten.js?v=1';
export const knip = (x) => Math.max(0, Math.min(1, x)), zacht = (x) => x * x * (3 - 2 * x);
/** Tussen a en b in: een getal, een punt of een hele houding. */
export const meng = (a, b, f) => (Array.isArray(a) ? a.map((x, i) => meng(x, b[i], f)) : typeof a === 'object' ? Object.fromEntries(Object.keys(a).map(k => [k, meng(a[k], b[k], f)])) : a + (b - a) * f);
export const draai = ([x, y], g) => { const h = g * Math.PI / 180, c = Math.cos(h), s = Math.sin(h); return [x * c - y * s, x * s + y * c]; };
const ruis = (i, z) => { const x = Math.sin(i * 127.1 + z * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

// ── De hand ──────────────────────────────────────────────────────────────────
/** Een streek met een onvaste hand: punten erbij, en elk punt een tikje ernaast. */
export function wiebel(p, zaad, maat = 1) {
  const uit = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[i + 1]; uit.push([a[0] + ruis(i, zaad) * maat, a[1] + ruis(i + 50, zaad) * maat]);
    if (b && Math.hypot(b[0] - a[0], b[1] - a[1]) > 15) uit.push([(a[0] + b[0]) / 2 + ruis(i + 9, zaad) * maat * 1.2, (a[1] + b[1]) / 2 + ruis(i + 77, zaad) * maat * 1.2]);
  }
  return uit;
}
/** Het eerste deel van een streek: zo ver is de pen. */
export function tot(p, deel) {
  if (deel >= 1) return p;
  const l = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1])); let over = l.reduce((s, x) => s + x, 0) * deel; const uit = [p[0]];
  for (let i = 0; i < l.length; i++) { if (over <= l[i]) { uit.push(meng(p[i], p[i + 1], l[i] ? over / l[i] : 0)); break; } uit.push(p[i + 1]); over -= l[i]; }
  return uit;
}
const pad = (p) => { let d = `M${n(p[0][0])} ${n(p[0][1])}`; if (p.length < 3) return `${d}L${p.slice(1).map(q => `${n(q[0])} ${n(q[1])}`).join('L')}`; for (let i = 1; i < p.length - 1; i++) d += `Q${n(p[i][0])} ${n(p[i][1])} ${n((p[i][0] + p[i + 1][0]) / 2)} ${n((p[i][1] + p[i + 1][1]) / 2)}`; const z = p[p.length - 1]; return `${d}L${n(z[0])} ${n(z[1])}`; };
export const rond = (x, y, r, van = -100, om = 385) => Array.from({ length: 13 }, (_, i) => { const h = (van + om * i / 12) * Math.PI / 180, s = r * (1 + i * .006); return [x + s * Math.cos(h), y + s * Math.sin(h)]; });

// ── Het figuur ───────────────────────────────────────────────────────────────
// Waar de knik zit tussen twee punten, met twee even lange stukken. `kant` zegt welke kant hij op buigt.
const buig = (a, b, l, kant) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l * 1.99) || 1, h = Math.sqrt(l * l - d * d / 4); return [(a[0] + b[0]) / 2 - dy / d * h * kant, (a[1] + b[1]) / 2 + dx / d * h * kant]; };
// Een houding, gerekend vanaf de plek op de grond en kijkend naar rechts: heup,
// schouder, hoofd, voorste en achterste hand, voorste en achterste voet.
export const HOUDING = {
  klaar:  { h: [0, -34], s: [2, -57], k: [4, -70], a: [18, -44], b: [11, -40], v: [11, 0], w: [-9, 0] },
  zwaai1: { h: [-4, -33], s: [-5, -56], k: [-3, -69], a: [-8, -76], b: [-4, -70], v: [12, 0], w: [-12, 0] },
  zwaai2: { h: [9, -30], s: [15, -52], k: [19, -64], a: [38, -46], b: [32, -44], v: [25, 0], w: [-12, 0] },
  steek1: { h: [-5, -32], s: [-6, -55], k: [-3, -68], a: [4, -46], b: [-12, -44], v: [10, 0], w: [-13, 0] },
  steek2: { h: [14, -28], s: [21, -49], k: [26, -61], a: [47, -51], b: [6, -48], v: [32, 0], w: [-12, 0] },
  gooi1:  { h: [-4, -33], s: [-6, -56], k: [-2, -69], a: [-20, -72], b: [18, -58], v: [13, 0], w: [-12, 0] },
  gooi2:  { h: [8, -31], s: [14, -53], k: [19, -65], a: [37, -58], b: [-4, -42], v: [22, 0], w: [-12, 0] },
  mik:    { h: [0, -34], s: [0, -58], k: [4, -71], a: [23, -60], b: [6, -58], v: [12, 0], w: [-11, 0] },
  sta:    { h: [0, -34], s: [1, -58], k: [2, -71], a: [13, -46], b: [9, -38], v: [8, 0], w: [-8, 0] },
  au:     { h: [-1, -33], s: [-9, -55], k: [-15, -66], a: [10, -68], b: [-22, -62], v: [9, 0], w: [-11, 0] },
  buk:    { h: [-7, -31], s: [-19, -49], k: [-28, -57], a: [-2, -58], b: [-32, -38], v: [9, 0], w: [-12, 0] },
  suf:    { h: [1, -33], s: [4, -55], k: [9, -66], a: [12, -29], b: [2, -29], v: [9, 0], w: [-8, 0] },
  trek:   { h: [4, -33], s: [11, -54], k: [16, -66], a: [20, -36], b: [4, -34], v: [15, 0], w: [-9, 0] },
  plat:   { h: [-2, -34], s: [0, -58], k: [0, -71], a: [22, -66], b: [-14, -74], v: [8, -1], w: [-5, 0] },
};
/** De streken van een figuur, in de volgorde waarin je ze tekent: hoofd, gezicht, romp, armen, benen. */
export function figuur(q, x, kijk, rol = 0, gezicht = 'gewoon', op = 0, om = 0, m = 1) {
  // `op`: hoe hoog van de grond. `om`: om welk punt hij draait (0 = zijn voeten, -34 = zijn heup, voor een salto).
  const zet = (p) => { const r = draai([p[0] * kijk, p[1] - om], rol); return [x + r[0], GROND + om - op + r[1] - (om ? 0 : Math.abs(rol) * .05)]; };
  const k = q.k, oog = (d) => (gezicht === 'dicht' ? [[[k[0] + d - 1.6, k[1] - 1.4], [k[0] + d + 1.4, k[1] - 1.2]]] : gezicht === 'boos' ? [[[k[0] + d - 1.8, k[1] - (d < 3 ? 5 : 2.6)], [k[0] + d + 1.8, k[1] - (d < 3 ? 2.6 : 5)]], [[k[0] + d, k[1] - 2], [k[0] + d + .3, k[1] - .4]]] : gezicht === 'x' ? [[[k[0] + d - 1.6, k[1] - 3], [k[0] + d + 1.6, k[1] + .4]], [[k[0] + d + 1.6, k[1] - 3], [k[0] + d - 1.6, k[1] + .4]]] : [[[k[0] + d, k[1] - 2.6], [k[0] + d + .3, k[1] - .6]]]);
  const mond = { gewoon: [[k[0], k[1] + 4], [k[0] + 5, k[1] + 3.4]], blij: [[k[0], k[1] + 2.6], [k[0] + 3, k[1] + 5], [k[0] + 6, k[1] + 2]], o: rond(k[0] + 3.4, k[1] + 4, 1.7), boos: rond(k[0] + 3.4, k[1] + 4, 2.4), dicht: [[k[0] + 1, k[1] + 4], [k[0] + 5, k[1] + 3.8]], x: [[k[0], k[1] + 5], [k[0] + 2, k[1] + 3.4], [k[0] + 4, k[1] + 5], [k[0] + 6, k[1] + 3.6]] }[gezicht];
  const nek = [q.s[0] + (k[0] - q.s[0]) * .28, q.s[1] + (k[1] - q.s[1]) * .28], arm = (h) => [q.s, buig(q.s, h, 14.5 * m, 1), h], been = (v) => [q.h, buig(q.h, v, 18.5 * m, -1), v, [v[0] + 6, v[1] + .4]];
  return [rond(k[0], k[1], 9), ...oog(1.2), ...oog(5), mond, [nek, q.s, q.h], arm(q.a), arm(q.b), been(q.v), been(q.w)].map(s => s.map(zet));
}

// ── Het wapen ────────────────────────────────────────────────────────────────
const STEKEN = /^(spear|pike|lance|rapier|trident)$/i, GOOIEN = /^(dart|javelin)$/i, SPIEGEL = /^(pistol|musket)$/i, KANTEL = /crossbow|blowgun/i;
/** Hoe een wapen beweegt: zwaaien, steken, gooien of schieten. */
export const manier = (w) => (GOOIEN.test(w.naam) ? 'gooi' : STEKEN.test(w.naam) ? 'steek' : w.afstand && !/sling/i.test(w.naam) ? 'schiet' : 'zwaai');
// Waar je hem vasthoudt op de tekening van de werkbank, en hoeveel hij gedraaid moet worden om naar rechts te wijzen.
const greep = (w) => { const m = manier(w); return m === 'zwaai' ? { g: [0, w.afstand ? -70 : 62], r: 0, m: .36 } : m === 'steek' ? { g: [0, 34], r: 90, m: .4 } : m === 'gooi' ? { g: [0, 10], r: 90, m: .34 } : KANTEL.test(w.naam) ? { g: [0, /blow/i.test(w.naam) ? 60 : 30], r: 90, m: .32 } : SPIEGEL.test(w.naam) ? { g: [-46, 16], r: 0, m: .34, spiegel: true } : { g: [22, 0], r: 0, m: .34 }; };
/**
 * De omtrek van het wapen als losse streken. Komt van dezelfde blauwdruk als op de
 * werkbank, dus een War Pick blijft een War Pick. De browser loopt langs elke lijn;
 * springt hij een eind verder, dan begon er een nieuwe.
 */
export function omtrek(w) {
  const bak = document.createElement('div'), { g, r, m, spiegel } = greep(w), uit = []; bak.innerHTML = blauwdrukSvg(w.naam, { kaal: true });
  // Een cirkel laat zich alleen meten als hij in de pagina staat.
  bak.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;visibility:hidden'; document.body.append(bak);
  for (const el of bak.querySelectorAll('.bd-deel :is(path, circle, ellipse):not(.bd-fijn, .bd-gat)')) {
    const l = el.getTotalLength(); if (l < 14) continue;
    const stap = Math.max(3, Math.min(11, l / 7)), om = el.parentElement.transform?.baseVal.consolidate()?.matrix; let nu = [], vorig = null;
    for (let s = 0; s <= l + .01; s += stap) {
      const p = el.getPointAtLength(Math.min(s, l)); let q = om ? [om.a * p.x + om.c * p.y + om.e, om.b * p.x + om.d * p.y + om.f] : [p.x, p.y];
      if (vorig && Math.hypot(q[0] - vorig[0], q[1] - vorig[1]) > stap * 1.3) { if (nu.length > 1) uit.push(nu); nu = []; }
      vorig = q; if (spiegel) q = [-q[0], q[1]]; nu.push(draai([(q[0] - g[0]) * m, (q[1] - g[1]) * m], r));
    }
    if (nu.length > 1) uit.push(nu);
  }
  bak.remove(); return uit;
}

// ── De scènes ────────────────────────────────────────────────────────────────
export const UITKOMST = { Cleave: 'Nog een doelwit!', Graze: 'Toch schade', Nick: 'Twee keer!', Push: '10 feet weg', Sap: 'Disadvantage', Slow: 'Speed −10 feet', Topple: 'Prone', Vex: 'Advantage' };
const INTRO = 1.7, SLAG = .46;
/** Wat er waar staat. Vlug: de tekening staat er al, dus meteen de slag. */
export function scene(w, mastery = w.mastery, vlug = false) {
  const hoe = manier(w), ver = hoe === 'gooi' || hoe === 'schiet' || !!w.afstand, x = 62, van = vlug ? .15 : INTRO + .25;
  return { m: mastery, hoe, ver, x, twee: /two-handed/i.test(w.eigenschappen || ''), sling: hoe === 'zwaai' && !!w.afstand, vlug, van, raak: van + SLAG, eind: van + SLAG + (mastery === 'Nick' ? 3 : 2.5), doel: ver ? 204 : hoe === 'steek' ? 164 : 160 };
}
// Een baan: op deze tijden deze waarden, en ertussen vloeiend.
export const baan = (t, punten) => { if (t <= punten[0][0]) return punten[0][1]; for (let i = 1; i < punten.length; i++) if (t < punten[i][0]) { const [a, p] = punten[i - 1], [b, q] = punten[i], u = (t - a) / (b - a); if (p?.h) { const h = meng(p, q, doorschiet(u, b - a)); h.v[1] = Math.min(h.v[1], Math.max(p.v[1], q.v[1])); h.w[1] = Math.min(h.w[1], Math.max(p.w[1], q.w[1])); return h; } return meng(p, q, zacht(u)); } return punten[punten.length - 1][1]; };

/** Alles wat er op tijd `t` op het papier staat. */
export function beeld(s, t, wapen = []) {
  const H = HOUDING, { m, hoe, x, van, raak, doel } = s, st = [], tk = [], verf = [], na = t - raak, pak = s.pak || 'ultra';
  // Een streek: soort, punten, wanneer hij begint, hoe lang hij duurt, en eventueel tot wanneer hij blijft staan.
  const zet = (soort, p, begin = 0, duur = .2, weg = Infinity) => { if (t < weg) st.push({ soort, p, van: begin, duur }); };
  const zeg = (tekst, tx, ty, begin, klein = false) => { tekst = s.tekst?.[tekst] ?? tekst; const f = knip((t - begin) / (tekst.length * .035)), maat = ty === ONDER ? Math.min(1, 280 / (tekst.length * 9.4)) : 1; if (f > 0) tk.push({ vol: tekst, van: begin, maat, tekst: tekst.slice(0, Math.ceil(tekst.length * f)), x: tx, y: ty, klein, bezig: f < 1 }); };
  const intro = (lijst, begin, eind, soort) => lijst.forEach((p, i) => { const d = (eind - begin) / lijst.length; zet(soort, p, s.vlug ? -9 : begin + i * d, d * .95); });
  zet('dun', [[8, GROND + 1], [90, GROND + 2.4], [190, GROND + .6], [312, GROND + 2]], s.vlug ? -9 : 0, .25);

  // De ander.
  const D = [[0, H.sta]], X = [[0, 0]], R = [[0, 0]]; let kop = 'gewoon';
  const klap = (b, naar = H.sta) => { D.push([b, H.sta], [b + .1, H.au], [b + .55, naar]); };
  if (m === 'Graze') D.push([raak - .2, H.sta], [raak - .02, H.buk], [raak + .4, H.buk], [raak + .9, H.sta]);
  else if (m === 'Topple') { D.push([raak, H.sta], [raak + .12, H.au], [raak + .5, H.plat]); R.push([raak + .06, 0], [raak + .3, 34], [raak + .5, 88], [raak + .6, 82], [raak + .7, 88]); }
  else if (m === 'Sap') klap(raak, H.suf); else if (m === 'Slow') { klap(raak); D.push([raak + 1.2, H.sta], [raak + 1.35, H.trek]); X.push([raak + 1.3, 0]); for (let i = 0; i < 4; i++) X.push([raak + 1.45 + i * .26, -4 - i * 4], [raak + 1.56 + i * .26, -4 - i * 4]); }
  else if (m === 'Nick') { klap(raak); klap(raak + .75); } else klap(raak);
  if (m === 'Push') X.push([raak, 0], [raak + .3, 48], [raak + .6, 62]);
  if (na > 0) kop = m === 'Topple' ? 'x' : m === 'Graze' ? (na < .5 ? 'o' : 'gewoon') : 'o'; else if (m === 'Graze' && na > -.2) kop = 'o';
  const krimp = (q) => (s.tegen?.maat ? Object.fromEntries(Object.entries(q).map(([k, [a, b]]) => [k, [a * s.tegen.maat, b * s.tegen.maat]])) : q), dx = doel + baan(t, X), Q = krimp(baan(t, D)), rol = baan(t, R);
  const mens = (l, begin, eind, k, b) => { intro(l, begin, eind, 'inkt'); verf.push(...kleed(l, k, s.vlug ? -9 : begin, b)); };
  // Wie er tegenover je staat (schetsvijand.js). Zijn kop en staart rekenen vanaf zijn eigen plek en vallen dus mee om.
  const wie = s.tegen, vijand = (q, vx, r, blik, begin, eind) => {
    const kq = q.k, doos = { t, zet, was: (p, kleur, a = .5, b = 0, { dik } = {}) => { if (t >= b) verf.push({ p, kleur, a, dik, van: b }); }, gloed: (gx, gy, rx, ry, kleur, a = .4, b = 0) => { if (t >= b) verf.push({ p: [[gx - rx, gy], [gx + rx, gy]], zacht: [gx, gy, rx, ry], kleur, a: a * 1.25, van: b }); } };
    const plek = ([a, b]) => { const v = draai([-a, b], r); return [vx + v[0], r > 40 ? Math.min(GROND + 4, GROND + v[1]) : GROND + v[1]]; }, D = (z) => s.tooi(doos, z, s.vlug ? -9 : eind, Infinity, { huid: wie.huid });
    if (wie) wie.lijf?.(D(plek), q); mens(figuur(q, vx, -1, r, blik, 0, 0, wie?.maat), begin, eind, 'karmijn', { broek: 'lood', ...(wie ? { huid: wie.huid } : {}) }); if (wie) wie.kop(D(([a, b]) => plek([kq[0] + a, kq[1] + b])));
  };
  vijand(Q, dx, rol, kop, .2, .75);
  if (m === 'Cleave') vijand(krimp(baan(t, [[0, H.sta], [raak + .34, H.sta], [raak + .44, H.au], [raak + .95, H.sta]])), doel + 52, 0, na > .34 ? 'o' : 'gewoon', .75, 1);

  // Wie het voordoet, met het wapen in de hand.
  const [een, twee] = hoe === 'zwaai' ? [H.zwaai1, H.zwaai2] : hoe === 'steek' ? [H.steek1, H.steek2] : hoe === 'gooi' ? [H.gooi1, H.gooi2] : [H.mik, H.mik], rust = hoe === 'schiet' ? H.mik : H.klaar;
  const P = [[0, rust], [van, rust], [van + .22, een], [raak, twee], [raak + .22, twee]], A = hoe === 'zwaai' ? [[0, 14], [van, 14], [van + .22, -62], [raak, 86], [raak + .2, 96]] : [[0, 0], [van, 0], [van + .22, hoe === 'steek' ? 4 : -14], [raak, 0]];
  if (m === 'Nick') { P.push([raak + .45, een], [raak + .75, twee], [raak + .95, twee], [raak + 1.4, rust]); A.push([raak + .45, hoe === 'zwaai' ? -62 : 0], [raak + .75, hoe === 'zwaai' ? 86 : 0], [raak + .95, hoe === 'zwaai' ? 90 : 0], [raak + 1.4, hoe === 'zwaai' ? 14 : 0]); }
  else { P.push([raak + .8, rust]); if (hoe === 'zwaai') A.push([raak + .8, 14]); }
  let q = baan(t, P), ax = x; const stoot = hoe === 'schiet' && na > -.3 && na < 0 ? -5 * (1 + na / .3) : 0; ax += stoot;
  if (m === 'Cleave' && !s.ver) ax += baan(t, [[raak + .08, 0], [raak + .34, 48], [raak + .6, 48], [raak + 1.1, 0]]);
  if (hoe === 'schiet' && /blowgun/i.test(s.naam)) q = { ...q, a: [20, -66], b: [13, -65] };
  const hoek = baan(t, A), los = hoe === 'gooi' && t > raak - .16, hand = [ax + q.a[0], GROND + q.a[1]];
  const vlucht = knip((t - (raak - .16)) / .16), pw = los ? [meng(hand[0], dx - (m === 'Graze' ? -46 : 26), vlucht), meng(hand[1], GROND - (m === 'Graze' ? 78 : 50), vlucht)] : hand;
  if (s.twee && hoe !== 'schiet') { const b = draai([0, hoe === 'zwaai' ? 9 : 0], hoek); q = { ...q, b: [q.a[0] + b[0] - (hoe === 'steek' ? 13 : 0), q.a[1] + b[1]] }; }
  mens(figuur(q, ax, 1, 0, na > .4 ? 'blij' : 'gewoon'), 1, 1.25, pak);
  // Wat jouw class op zijn hoofd heeft. De hoed rekent vanaf het midden van het hoofd en gaat dus in elke houding mee.
  s.hoed?.({ t, zet, was: (p, kleur, a = .5, begin = 0, { dik } = {}) => { if (t >= begin) verf.push({ p, kleur, a, dik, van: begin }); } }, ([a, b]) => [ax + q.k[0] + a, GROND + q.k[1] + b], s.vlug ? -9 : 1.24, { held: pak });
  const toon = !(los && m === 'Graze' && vlucht >= 1 && na > .5);
  // Is de pijl weg, dan ligt hij ook niet meer op de boog.
  const over = /bow$/i.test(s.naam || '') && !KANTEL.test(s.naam) && t > raak - .2 ? wapen.filter(p => p.some(z => Math.abs(z[1]) > 3.4)) : wapen;
  if (toon) intro(over.map(p => p.map(z => { const v = draai(z, hoek + (s.sling && t < raak ? t * 700 : 0)); return [pw[0] + v[0], pw[1] + v[1]]; })), 1.35, INTRO, 'wapen');
  if (hoe === 'schiet' || s.sling) for (const [b, i] of m === 'Nick' ? [[raak, 0], [raak + .75, 1]] : [[raak, 0]]) {
    // Wat je afschiet: onderweg in een streep, daarna blijft het steken.
    const f = knip((t - b + .2) / .2); if (f > 0) { const mis = m === 'Graze', ex = mis && f >= 1 ? 330 : dx - 6, px = meng(x + 44, ex, f), py = GROND - (mis ? 76 : 55) + i * 7; if (px < 316 && m !== 'Topple' || f < 1) { zet('inkt', [[px - 16, py], [px, py]], -9); if (f < 1) zet('dun', [[x + 46, py + 2], [px - 22, py + 1]], -9); } }
  }

  // Wat de tekenaar erbij zet, met het rode potlood.
  const mx = dx - 10, raakt = (b, ty = 54, wx = mx) => { [[-12, -10], [-15, 1], [-10, 11], [2, -15]].forEach(([a, c], i) => zet('rood', [[wx + a * .5, GROND - ty + c * .5], [wx + a * 1.25, GROND - ty + c * 1.25]], b + i * .02, .05, b + .5)); };
  if (hoe === 'zwaai' && !s.sling) for (const b of m === 'Nick' ? [raak, raak + .75] : [raak]) zet('dun', Array.from({ length: 8 }, (_, i) => { const v = draai([0, -52], -50 + i * 18); return [x + 24 + v[0], GROND - 52 + v[1]]; }), b - .16, .14, b + .3);
  const kopY = GROND - 102, c = raak + .3;
  if (m !== 'Graze') raakt(raak);
  ({
    Cleave: () => { raakt(raak + .36, 54, doel + 42); zeg('1', doel - 3, kopY + 6, raak + .1); zet('rood', [[doel + 8, kopY - 2], [doel + 26, kopY - 11], [doel + 44, kopY - 3]], c + .1, .2); zet('rood', [[doel + 37, kopY - 9], [doel + 45, kopY - 2], [doel + 35, kopY + .5]], c + .3, .1); zeg('2', doel + 53, kopY + 6, c + .4); zeg(UITKOMST.Cleave, 160, ONDER, c + .6); },
    Graze: () => { zeg('Mis…', doel - 30, 42, raak + .05, true); [[0, 0], [5, 2], [10, 5]].forEach(([a, b], i) => zet('rood', [[dx + 3 + a, GROND - 58 + b], [dx - 5 + a, GROND - 45 + b]], raak + .7 + i * .09, .08)); zeg(UITKOMST.Graze, 160, ONDER, raak + 1.05); },
    Nick: () => { zeg('1', doel - 6, kopY + 6, raak + .08); raakt(raak + .75, 44); zeg('+ 1', doel + 14, kopY + 6, raak + .85); zeg(UITKOMST.Nick, 160, ONDER, raak + 1.3); },
    Push: () => { const y = GROND + 10; zet('rood', [[doel, y - 4], [doel, y + 5]], c + .2, .08); zet('rood', [[doel + 2, y], [doel + 30, y + 1], [doel + 60, y]], c + .3, .25); zet('rood', [[doel + 53, y - 5], [doel + 62, y], [doel + 53, y + 5]], c + .55, .12); zeg(UITKOMST.Push, 160, ONDER, c + .65); },
    Sap: () => { zet('inkt', (() => { const h = [dx - Q.a[0], GROND + Q.a[1]], v = baan(t, [[raak, 24], [raak + .5, -150], [raak + .62, -138]]); return [draai([0, 5], v), draai([0, -30], v)].map(p => [h[0] + p[0], h[1] + p[1]]); })(), s.vlug ? -9 : .75, .1); zet('rood', Array.from({ length: 22 }, (_, i) => { const h = i * .75 + t * 3, r = 1.5 + i * .55; return [dx - Q.k[0] + r * 1.5 * Math.cos(h), GROND + Q.k[1] - 20 + r * .62 * Math.sin(h)]; }), c, .5); zeg(UITKOMST.Sap, 160, ONDER, c + .5); },
    Slow: () => { const vx = dx + 7, bx = doel + 34; zet('inkt', rond(bx, GROND - 7, 7.5), c + .05, .2); zet('inkt', rond(bx, GROND - 7, 4.5, 0, 700), c + .22, .2); zet('inkt', Array.from({ length: 9 }, (_, i) => [meng(bx - 7, vx, i / 8), GROND - 4 + (i % 2 ? -2.4 : 1.4) + Math.sin(i / 8 * Math.PI) * 3]), c + .4, .25); zeg(UITKOMST.Slow, 160, ONDER, c + .75); },
    Topple: () => { if (na > .5 && na < .9) [[-4, -6], [30, -9], [66, -5]].forEach(([a, b]) => zet('dun', [[doel + a, GROND - 4], [doel + a - 5, GROND + b - 5]], raak + .5, .08)); zet('rood', [[doel + 8, kopY + 14], [doel + 34, kopY + 20], [doel + 50, kopY + 46]], c + .5, .2); zet('rood', [[doel + 42, kopY + 40], [doel + 51, kopY + 48], [doel + 55, kopY + 37]], c + .7, .1); zeg(UITKOMST.Topple, 160, ONDER, c + .8); },
    Vex: () => { const y = GROND - 48; zet('rood', rond(dx, y, 27), c, .3); [[-36, 0, -17, 0], [17, 0, 36, 0], [0, -36, 0, -17], [0, 17, 0, 36]].forEach(([a, b, e, f], i) => zet('rood', [[dx + a, y + b], [dx + e, y + f]], c + .3 + i * .07, .07)); zeg(UITKOMST.Vex, 160, ONDER, c + .65); },
  })[m]?.();
  return { streken: st, teksten: tk, verf, wieX: x };
}

/** Het lege vel. Geel en blauw zijn kleurpotloden: licht en magie. */
const LAGEN = ['dun', 'geel', 'blauw', 'inkt', 'wapen', 'rood'];
export const velSvg = (label, data = '', teksten = 4) => `<svg class="mk-toneel" viewBox="0 0 320 178" ${data} role="img" aria-label="${label}">
  <g class="sc-doek">${LAGEN.map(k => `<path class="sc-${k}"/>`).join('')}</g><path class="sc-bel"/><g class="sc-tekst">${'<text text-anchor="middle"></text>'.repeat(teksten)}</g>
  <g class="sc-potlood"><path class="sc-hout" d="M0 0L3 -9L9 -5Z"/><path class="sc-lak" d="M3 -9L24 -41L30 -37L9 -5Z"/><path class="sc-gum" d="M24 -41L27 -46L33 -42L30 -37Z"/><path class="sc-punt" d="M0 0L1.2 -3.4L3.4 -2Z"/></g></svg>`;
export const schetsSvg = (w, mastery = w.mastery) => velSvg(`Een schets laat zien wat ${mastery} doet`, `data-mastery="${mastery}"`);

/**
 * Teken en speel. `maak(t)` geeft wat er op tijd `t` op het papier staat, `klanken`
 * is een lijst [tijd, soort]. Wat er te zien is weet deze functie niet, dus een
 * wapen en een class feature gaan er allebei doorheen. Geeft een stopknop terug.
 */
const NALEVEN = 12;
export function speelVel(svg, { maak, begin = 0, eind, klanken = [], klank = () => {} }) {
  const $ = (k) => svg.querySelector(k), lagen = Object.fromEntries(LAGEN.map(k => [k, $(`.sc-${k}`)])), tekst = [...svg.querySelectorAll('.sc-tekst text')], pot = $('.sc-potlood'), doek = $('.sc-doek'), wolk = $('.sc-bel');
  const zet = (t, leef = t) => {
    const { streken, teksten, cam, wieX } = maak(t, leef), zin = teksten.find(x => x.y === ONDER), d = Object.fromEntries(LAGEN.map(k => [k, ''])), zaad = Math.floor(leef * 6); let punt = null;
    streken.forEach((x, i) => {
      const f = knip((t - x.van) / x.duur); if (f <= 0) return;
      const p = tot(wiebel(x.p, i * 7 + zaad, x.soort === 'wapen' ? .5 : 1.15), f); if (p.length < 2) return; d[x.soort] += pad(p);
      // Een schetser gaat over zijn lange lijnen nog een keer heen.
      if (f >= 1 && x.soort === 'inkt' && x.p.length < 5) d.dun += pad(wiebel(x.p, i * 13 + zaad + 3, 1.9));
      if (f < 1 && t - x.van < 1.2) punt = p[p.length - 1];
    });
    for (const k of LAGEN) lagen[k].setAttribute('d', d[k]);
    if (cam && doek) { const [x, y] = doorCam([0, 0], cam); doek.setAttribute('transform', `translate(${n(x)} ${n(y)}) scale(${cam.z.toFixed(4)})`); if (punt) punt = doorCam(punt, cam); }
    // De bubbel om de uitleg. Hij plopt open; de woorden worden er daarna in geschreven.
    if (wolk) { if (!zin) wolk.setAttribute('d', ''); else { const b = bel(zin.vol, zin.vol.length * 4.7 * zin.maat, wieX && cam ? doorCam([wieX, 0], cam)[0] : wieX), g = Math.max(.02, plop(t - zin.van + .12)); wolk.setAttribute('d', pad(wiebel([...b.om, b.om[0], b.om[1]], zaad, .5)) + 'Z' + b.los.map(([x, y, q]) => pad(rond(x, y, q))).join('')); wolk.setAttribute('transform', `rotate(${n(belScheef(zin.vol))} ${BEL.x} ${BEL.y}) translate(${n(BEL.x * (1 - g))} ${n(BEL.y * (1 - g))}) scale(${g.toFixed(3)})`); } }
    tekst.forEach((el, i) => { let x = teksten[i]; if (x && cam && x.y < 150) { const [a, b] = doorCam([x.x, x.y], cam), h = x.tekst.length * 4.7 * (x.maat || 1); x = { ...x, x: Math.max(Math.min(h, x.x), Math.min(Math.max(320 - h, x.x), a)), y: b, links: x.links == null ? undefined : doorCam([x.links, 0], cam)[0] }; } el.textContent = x?.tekst || ''; const uit = x && x === zin; el.classList.toggle('sc-uitleg', !!uit); uit ? el.setAttribute('transform', `rotate(${n(belScheef(x.vol))} ${BEL.x} ${BEL.y}) translate(0 3.2)`) : el.removeAttribute('transform'); if (x) { el.setAttribute('x', n(x.links ?? x.x)); el.style.textAnchor = x.links == null ? '' : 'start'; el.setAttribute('y', n(x.y)); el.style.fontSize = (x.maat || 1) < 1 ? `${n(18 * x.maat)}px` : ''; if (x.bezig) punt = [x.x + x.tekst.length * 3.6 * (x.maat || 1), x.y - 2]; } });
    pot.style.opacity = punt ? 1 : 0; if (punt) pot.setAttribute('transform', `translate(${n(punt[0])} ${n(punt[1])})`);
  };
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { zet(eind); return () => {}; }
  const start = performance.now(), wachtrij = klanken.filter(k => k[0] >= begin).sort((a, b) => a[0] - b[0]);
  let id = 0, laatst = -1;
  const stap = (nu) => {
    const t = begin + (nu - start) / 1000; if (!svg.isConnected) return;
    while (wachtrij.length && t >= wachtrij[0][0]) klank(wachtrij.shift()[1]);
    // Na afloop staat het verhaal stil, maar het blaadje leeft nog even door.
    if (t - laatst > (t < eind ? .045 : .09)) { laatst = t; zet(Math.min(t, eind), t); }
    if (t < eind + NALEVEN) id = requestAnimationFrame(stap);
  };
  id = requestAnimationFrame(stap); return () => cancelAnimationFrame(id);
}
/** Een wapen met zijn mastery. */
export function speelSchets(svg, w, klank = () => {}, vlug = false, decor = null) {
  const m = svg.dataset.mastery, doek = svg.parentElement.querySelector('.sc-verf'), s = { ...scene(w, m, vlug), naam: w.naam, pak: decor?.pak, hoed: decor?.hoed, tegen: decor?.tegen, tooi: decor?.tooi, tekst: TEKSTEN[`mastery:${m}`] }, wapen = omtrek(w), klanken = [], op = (t, soort) => klanken.push([t, soort]);
  if (!vlug) [.02, .25, .5, .8, 1.02, 1.2, 1.4].forEach(t => op(t, 'kras'));
  for (const b of m === 'Nick' ? [s.raak, s.raak + .75] : [s.raak]) { op(Math.max(0, b - .28), s.hoe === 'schiet' ? 'schot' : 'zwiep'); op(b, m === 'Graze' ? 'schram' : 'stro'); }
  if (m === 'Cleave') op(s.raak + .36, 'stro'); if (m === 'Push') op(s.raak + .06, 'schuif'); if (m === 'Topple') op(s.raak + .48, 'val'); if (m === 'Slow') op(s.raak + .5, 'ketting'); if (m === 'Sap') op(s.raak + .3, 'duizel'); if (m === 'Vex') op(s.raak + .4, 'doel');
  op(s.raak + 1, 'kras');
  return speelVel(svg, { maak: (t, leef) => { const b = beeld(s, t, wapen); b.cam = camera(t, [s.raak, ...(m === 'Nick' ? [s.raak + .75] : []), ...(m === 'Cleave' ? [s.raak + .36] : [])].map(van => ({ x: s.doel, van, r: m === 'Graze' ? 0 : .8 }))); if (doek && decor) kleur(doek, decor, vlug ? t + 1.6 : t, b.verf, false, b.cam, leef); return b; }, eind: s.eind, klanken, klank });
}
