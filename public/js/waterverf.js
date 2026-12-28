// ════════════════════════════════════════════════════════════════════════════
//  WATERVERF: de kleur onder de schetsen
// ════════════════════════════════════════════════════════════════════════════
// Onder de inkt van `schets.js` ligt een canvas. Daarop komt eerst een plaat (een
// bos, een kerkhof, een smidse) en daaroverheen de kleur van de poppetjes.
//
// Een veeg waterverf is hier dezelfde vorm, negen keer dun over elkaar en elke keer
// een beetje anders vervormd (`was`). Waar ze overlappen is het vol, aan de randen
// loopt het uit. Eén lijntje eromheen is het pigment dat zich aan de rand ophoopt.
//
// Een plaat wordt een keer geschilderd en daarna alleen nog neergelegd. Welke plek
// en welke kleuren bij een subclass horen staat in `DECOR`; een nieuwe plek is een
// regel in `PLEK`. Alles blijft licht: er staat inkt overheen, en tekst.
import { doorCam, weer } from './schetsleven.js?v=1';
const GROND = 130, B = 320, HOOG = 150, MAAT = 2;
export const VERF = {
  ultra: '#4a6cb3', indigo: '#3a4c78', hemel: '#8dbbe0', turq: '#4bb0a8', zee: '#2f8aa0', sap: '#8fb04a', mos: '#5f8040', den: '#336a52',
  oker: '#d9a441', zand: '#e6c68a', sienna: '#c0703a', umber: '#7d5a3e', rood: '#c4483a', karmijn: '#a02a4a', roze: '#e095ad', paars: '#7d5aa8',
  lila: '#ab96d2', grijs: '#949aa3', lood: '#5d6675', goud: '#efb93c', oranje: '#e88438', ijs: '#b4d9ea', gif: '#a9bd3c', nacht: '#2d3560',
};
const papier = '#fcf4df', hex = (k) => VERF[k] || k;
const gok = (zaad) => { let s = [...String(zaad)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

// ── De kwast ─────────────────────────────────────────────────────────────────
/** Tussen elke twee punten komt er een bij, een eindje van de lijn af. */
const deuk = (p, m, r) => p.flatMap((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) * m, z = () => (r() + r() + r() - 1.5) * l; return [a, [(a[0] + b[0]) / 2 + z(), (a[1] + b[1]) / 2 + z()]]; });
const volg = (c, p, dicht = true) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (dicht) c.closePath(); };
const ellips = (x, y, rx, ry, n = 11) => Array.from({ length: n }, (_, i) => { const h = i / n * Math.PI * 2; return [x + rx * Math.cos(h), y + ry * Math.sin(h)]; });
const blok = (x, y, b, h) => [[x, y], [x + b, y], [x + b, y + h], [x, y + h]];

/** Alles waar een plek mee geschilderd wordt. L, G en K: de kleur van de lucht, de grond en het licht. */
function kwast(c, r, [L, G, K]) {
  const tussen = (a, b) => a + (b - a) * r();
  const v = {
    L, G, K, r, tussen,
    was(p, kleur, a = .5, m = .24) {
      const basis = deuk(deuk(p, m, r), m, r); c.globalCompositeOperation = 'multiply'; c.fillStyle = c.strokeStyle = hex(kleur); c.globalAlpha = a / 6;
      for (let i = 0; i < 9; i++) { volg(c, deuk(deuk(basis, m * .8, r), m * .6, r)); c.fill(); }
      c.globalAlpha = a * .3; c.lineWidth = .8; volg(c, basis); c.stroke();
    },
    /** De lucht: boven vol, en naar beneden steeds meer water. */
    lucht(kleur = L, a = .5, tot = 104) { for (let i = 0; i < 4; i++) v.was([[-14, -14], [B + 14, -14], [B + 14, tot * (1 - i * .22) + tussen(-7, 7)], [B * .5, tot * (1 - i * .22) + tussen(-9, 9)], [-14, tot * (1 - i * .22) + tussen(-7, 7)]], kleur, a * .4, .1); },
    grond(kleur = G, a = .5, y = 120) { v.was([[-14, y + 3], [80, y - 2], [170, y + 3], [250, y - 1], [B + 14, y + 2], [B + 14, 137], [160, 141], [-14, 137]], kleur, a, .06); v.was([[-14, 129], [120, 127], [B + 14, 130], [B + 14, 139], [-14, 140]], kleur, a * .6, .06); },
    /** Een rij heuvels of bergen. `spits`: 0 is glooiend. */
    rug(y, h, kleur, a = .4, n = 4, spits = 1) { const p = [[-16, 134]]; for (let i = 0; i <= n * 2; i++) p.push([-16 + i * (B + 32) / (n * 2), i % 2 ? y - h * tussen(.6, 1.1) : y - h * tussen(0, .3) * (spits ? 1 : 1.6)]); p.push([B + 16, 134]); v.was(p, kleur, a, spits ? .12 : .2); },
    vlek(x, y, rx, ry, kleur, a = .5, m = .22) { v.was(ellips(x, y, rx, ry), kleur, a, m); },
    /** Een kwaststreek: aan het begin breed, aan het eind dun. */
    lijn(p, kleur, dik = 3, a = .6) { if (p.length === 3) p = [0, .17, .34, .5, .67, .84, 1].map(f => [0, 1].map(i => { const m = 2 * p[1][i] - (p[0][i] + p[2][i]) / 2; return (1 - f) ** 2 * p[0][i] + 2 * f * (1 - f) * m + f * f * p[2][i]; })); const om = [], terug = []; p.forEach((q, i) => { const w = p[Math.min(i + 1, p.length - 1)], u = p[Math.max(0, i - 1)], l = Math.hypot(w[0] - u[0], w[1] - u[1]) || 1, d = dik / 2 * (1 - .5 * i / p.length), nx = -(w[1] - u[1]) / l * d, ny = (w[0] - u[0]) / l * d; om.push([q[0] + nx, q[1] + ny]); terug.unshift([q[0] - nx, q[1] - ny]); }); v.was([...om, ...terug], kleur, a, .06); },
    /** Papier uitsparen: zo krijg je licht. */
    open(x, y, r1, a = 1) { c.globalCompositeOperation = 'destination-out'; const g = c.createRadialGradient(x, y, r1 * .45, x, y, r1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - r1, y - r1, r1 * 2, r1 * 2); },
    schijf(x, y, r1, kleur = K, a = .5) { v.open(x, y, r1 * 1.5); v.vlek(x, y, r1 * 2.1, r1 * 2, kleur, a * .35, .3); v.vlek(x, y, r1, r1, kleur, a, .06); },
    /** Een schijf licht zonder kleur: de maan. */
    maan(x, y, r1, sikkel) { v.vlek(x, y, r1 * 2.3, r1 * 2.2, L, .3, .3); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = .95; volg(c, ellips(x, y, r1, r1, 26)); c.fill(); if (sikkel) v.was(ellips(x + r1 * .42, y - r1 * .14, r1 * .8, r1 * .86, 20), L, .75, .04); else { v.vlek(x - r1 * .3, y + r1 * .1, r1 * .3, r1 * .24, 'grijs', .22); v.vlek(x + r1 * .35, y - r1 * .3, r1 * .2, r1 * .18, 'grijs', .2); } },
    gloed(x, y, r1, kleur = K, a = .4) { v.open(x, y, r1, .75); v.vlek(x, y, r1, r1 * .9, kleur, a * .5, .3); v.vlek(x, y, r1 * .5, r1 * .48, kleur, a * .8, .3); },
    boom(x, h, kleur, a = .5) { const y = GROND - 6; v.lijn([[x, y + 2], [x + tussen(-2, 2), y - h * .4], [x + tussen(-3, 3), y - h * .66]], 'umber', h * .09, .5); for (let i = 0; i < 4; i++) v.vlek(x + tussen(-.24, .24) * h, y - h * tussen(.55, .9), h * tussen(.17, .26), h * tussen(.15, .22), kleur, a * .7, .34); },
    den(x, h, kleur, a = .5) { const y = GROND - 5; for (let i = 0; i < 3; i++) { const w = h * (.27 - i * .06), o = y - h * (.12 + i * .27); v.was([[x - w, o], [x + tussen(-1, 1), o - h * .4], [x + w, o], [x, o + h * .05]], kleur, a * .8, .18); } },
    /** Een kale tak die zich splitst. */
    tak(x, y, h, g, kleur, d = 0) { const u = [x + Math.sin(g) * h, y - Math.cos(g) * h]; v.lijn([[x, y], [(x + u[0]) / 2 + tussen(-3, 3), (y + u[1]) / 2], u], kleur, h * .13 + 1, .55); if (d < 2) for (const s of [-1, 1]) v.tak(u[0], u[1], h * tussen(.5, .72), g + s * tussen(.35, .8), kleur, d + 1); },
    raam(x, y, b, h, kleur, boog) { v.was(boog ? [[x, y + h], [x, y + h * .3], [x + b * .5, y], [x + b, y + h * .3], [x + b, y + h]] : blok(x, y, b, h), kleur, .6, .05); },
    spat(n, kleur, a = .5, hoog = 100) { for (let i = 0; i < n; i++) { const s = tussen(.6, 2.3); v.vlek(tussen(8, B - 8), tussen(6, hoog), s, s, kleur, a, .1); } },
    /** Sterren: speldenprikken van papier. */
    sterren(n, hoog = 88) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = .95; for (let i = 0; i < n; i++) { volg(c, ellips(tussen(8, B - 8), tussen(5, hoog), .5 + r() ** 3 * 1.5, .5 + r() ** 3 * 1.5, 7)); c.fill(); } },
    wolk(x, y, s, a = .8) { for (let i = 0; i < 5; i++) v.open(x + (i - 2) * s * .5, y + tussen(-.2, .1) * s - (i % 2) * s * .2, s * tussen(.45, .7), a); v.was([[x - s, y + s * .3], [x, y + s * .16], [x + s, y + s * .3], [x, y + s * .42]], L, .25); },
  };
  return v;
}

// ── De plekken ───────────────────────────────────────────────────────────────
const reeks = (n, f) => { for (let i = 0; i < n; i++) f(i); };
export const PLEK = {
  bergen(v) { v.lucht(); v.schijf(250, 34, 11); v.rug(96, 50, v.L, .34, 4); v.rug(112, 36, v.G, .4, 5); v.grond(); },
  heuvels(v) { v.lucht(); v.wolk(80, 34, 20); v.wolk(236, 26, 15); v.rug(104, 26, v.G, .3, 2, 0); v.rug(116, 18, v.G, .42, 3, 0); v.grond(); [34, 286].forEach(x => v.boom(x, 42, v.K, .5)); },
  bos(v) { v.lucht(v.L, .36); reeks(7, i => v.den(20 + i * 47 + v.tussen(-8, 8), v.tussen(60, 88), v.L, .3)); [18, 52, 276, 306].forEach((x, i) => v.den(x, 104 - i % 2 * 22, v.G, .55)); v.grond(); v.gloed(164, 46, 40, v.K, .3); },
  loofbos(v) { v.lucht(v.L, .3); reeks(6, i => v.boom(26 + i * 54 + v.tussen(-8, 8), v.tussen(56, 74), v.L, .34)); [14, 58, 268, 308].forEach((x, i) => v.boom(x, 108 - i % 2 * 24, i % 2 ? v.K : v.G, .55)); v.grond(); },
  wereldboom(v) { v.lucht(v.L, .4); v.lijn([[166, 134], [158, 96], [164, 62], [160, 30]], 'umber', 40, .32); for (const s of [-1, 1]) { v.lijn([[162, 62], [162 + s * 46, 40], [162 + s * 104, 34]], 'umber', 13, .36); v.lijn([[162, 126], [162 + s * 60, 124], [162 + s * 128, 134]], 'umber', 12, .4); } reeks(11, i => v.vlek(16 + i * 29, v.tussen(8, 28), 24, 15, i % 3 ? v.G : v.K, .42, .34)); v.grond(); },
  sneeuw(v) { v.lucht(v.L, .55); v.rug(100, 44, v.G, .34, 4); [22, 54, 288].forEach((x, i) => v.den(x, 74 - i * 12, 'lood', .4)); v.grond('ijs', .5, 114); v.sterren(46, 124); },
  woestijn(v) { v.lucht(v.L, .4); v.schijf(236, 38, 13); v.rug(108, 24, v.G, .4, 2, 0); v.rug(118, 14, v.K, .4, 3, 0); v.grond(); },
  storm(v) { v.lucht(v.L, .62, 92); reeks(6, i => v.vlek(18 + i * 58, v.tussen(8, 26), 40, 16, v.L, .5, .4)); [[62, 1], [262, -1]].forEach(([x, s]) => { v.open(x, 60, 22, .7); v.lijn([[x, 28], [x + 8 * s, 48], [x - 2 * s, 52], [x + 9 * s, 78], [x + s, 80], [x + 12 * s, 116]], v.K, 3.4, .95); }); v.rug(120, 14, v.G, .4, 4, 0); v.grond(); reeks(16, () => { const x = v.tussen(10, 310), y = v.tussen(30, 96); v.lijn([[x, y], [x - 4, y + 13]], v.L, .8, .5); }); },
  zee(v) { v.lucht(v.L, .4, 74); v.wolk(90, 26, 18); v.schijf(244, 34, 10); reeks(5, i => v.was([[-14, 78 + i * 11], [70, 74 + i * 11 + v.tussen(-3, 3)], [160, 79 + i * 11], [250, 74 + i * 11 + v.tussen(-3, 3)], [334, 78 + i * 11], [334, 90 + i * 12], [-14, 91 + i * 12]], v.G, .26 + i * .05, .06)); v.grond('zand', .5, 124); },
  diepzee(v) { v.lucht(v.L, .5, 132); v.lucht(v.G, .5, 80); [70, 150, 220].forEach(x => { for (let y = 0; y < 5; y++) v.open(x - y * 7, y * 17, 15, .28); }); reeks(9, i => { const x = 12 + i * 37 + v.tussen(-6, 6), h = v.tussen(20, 48); v.lijn(Array.from({ length: 9 }, (_, j) => [x + Math.sin(j * 1.1 + i) * 4, 133 - h * j / 8]), i % 2 ? v.K : 'den', 7, .6); }); v.grond('zand', .4, 122); reeks(14, () => { const x = v.tussen(16, 304); v.open(x, v.tussen(12, 96), 3, .7); }); },
  moeras(v) { v.lucht(v.L, .5); v.maan(238, 34, 12); [[36, .1], [292, -.16]].forEach(([x, g]) => v.tak(x, 130, 40, g, 'lood')); v.rug(114, 14, v.L, .3, 5, 0); v.grond(v.G, .6, 116); reeks(6, i => v.vlek(30 + i * 54, 128, 24, 3, v.K, .3)); reeks(16, () => { const x = v.tussen(10, 310); v.lijn([[x, 130], [x + v.tussen(-4, 4), v.tussen(104, 118)]], v.G, 2, .6); }); },
  maannacht(v) { v.lucht(v.L, .62, 118); v.sterren(46); v.maan(238, 36, 17); v.rug(110, 26, v.G, .4, 3, 0); [24, 58, 300].forEach((x, i) => v.den(x, 76 - i * 14, v.G, .5)); v.grond(); },
  sterren(v) { v.lucht(v.L, .68, 126); v.vlek(110, 44, 90, 20, v.K, .3, .4); v.vlek(214, 30, 70, 18, v.G, .3, .4); v.sterren(120, 112); const p = [[30, 40], [56, 22], [84, 34], [100, 60], [72, 70]]; p.forEach(([x, y]) => v.open(x, y, 5)); p.forEach(([x, y]) => v.open(x + 178, y + 6, 4.4)); v.grond(v.G, .45); },
  graf(v) { v.lucht(v.L, .6); v.maan(70, 32, 13, true); v.rug(112, 16, v.L, .3, 4, 0); v.tak(296, 128, 38, -.2, 'lood'); [[22, 20], [52, 15], [248, 17], [276, 23]].forEach(([x, h], i) => { v.was([[x, 128], [x, 128 - h], [x + 6, 122 - h], [x + 12, 128 - h], [x + 12, 128]], 'grijs', .7, .06); if (i % 2) v.lijn([[x + 6, 124 - h], [x + 6, 112 - h]], 'grijs', 3, .6); }); v.grond(); reeks(4, i => v.vlek(40 + i * 80, 122, 44, 5, v.K, .2, .3)); },
  kerk(v) { v.lucht(v.L, .3, 130); [26, 76, 228, 278].forEach((x, i) => { v.open(x + 9, 52, 28, .7); v.raam(x, 18, 18, 62, [v.K, v.L, v.G, v.K][i], true); v.raam(x + 3, 34, 12, 14, [v.G, v.K, v.L, 'rood'][i]); }); [8, 58, 112, 200, 258, 306].forEach(x => v.lijn([[x, 128], [x, 60], [x, 4]], 'grijs', 6, .34)); [40, 250].forEach(x => v.was([[x, 82], [x + 18, 82], [x + 38, 128], [x + 6, 128]], v.K, .16, .06)); v.grond(); },
  zaal(v) { v.lucht('zand', .5, 130); [16, 72, 232, 288].forEach((x, i) => { v.was([[x, 8], [x + 22, 8], [x + 22, 62], [x + 11, 74], [x, 62]], i % 2 ? v.G : v.L, .6, .05); v.vlek(x + 11, 32, 5, 6, v.K, .7, .1); }); [52, 112, 202, 266].forEach(x => { v.lijn([[x, 128], [x, 8]], 'grijs', 9, .3); }); v.grond(); v.was([[112, 128], [206, 128], [222, 139], [98, 139]], v.L, .4, .05); },
  taverne(v) { v.lucht('umber', .5, 128); reeks(4, i => v.lijn([[-8, 22 + i * 27], [160, 20 + i * 27], [328, 23 + i * 27]], 'umber', 2, .4)); [24, 254].forEach(x => { v.gloed(x + 20, 46, 38); v.raam(x, 28, 18, 34, v.K); v.raam(x + 21, 28, 18, 34, v.K); }); v.gloed(160, 26, 32); [[92, 116], [226, 118]].forEach(([x, y]) => { v.vlek(x, y, 12, 11, v.G, .6, .1); v.lijn([[x - 12, y], [x + 12, y]], 'umber', 2, .7); }); v.grond(); },
  toneel(v) { v.lucht(v.L, .34, 128); v.gloed(160, 62, 88, v.K, .34); for (const s of [0, 1]) reeks(4, i => { const x = s ? B + 6 - i * 15 : -6 + i * 15; v.was([[x - 9, -8], [x + 9, -8], [x + 7, 70], [x + (s ? 10 : -10), 132], [x - 9, 132]], v.G, .5, .08); }); reeks(7, i => v.vlek(22 + i * 46, 6, 27, 13, v.G, .55, .14)); v.grond('umber', .4); },
  boeken(v) { v.lucht('zand', .45, 128); [[4, 88], [228, 88]].forEach(([x, b]) => { v.was(blok(x, 8, b, 114), 'umber', .3, .03); reeks(4, j => { let q = x + 4; while (q < x + b - 7) { const d = v.tussen(4, 8), h = v.tussen(15, 21); v.was(blok(q, 33 + j * 28 - h, d, h), [v.L, v.G, v.K, 'rood', 'umber'][Math.floor(v.r() * 5)], .6, .05); q += d + .8; } v.lijn([[x, 34 + j * 28], [x + b, 34 + j * 28]], 'umber', 2.4, .6); }); }); v.gloed(160, 40, 48); v.grond(); },
  smidse(v) { v.lucht(v.L, .5, 128); v.was([[228, 128], [230, 40], [246, 8], [292, 8], [306, 40], [308, 128]], 'lood', .5, .06); v.open(268, 96, 34); v.gloed(268, 98, 40, v.K, .95); v.vlek(268, 104, 17, 17, 'rood', .6, .2); [22, 40, 58].forEach((x, i) => v.lijn([[x, 18], [x, 46 + i * 8]], 'lood', 4 + i, .5)); v.was([[26, 108], [70, 106], [62, 116], [56, 128], [40, 128], [42, 116]], 'lood', .65, .06); v.grond(); v.spat(16, v.K, .7); },
  raderwerk(v) { v.lucht('zand', .5, 128); const rad = (x, y, r, kleur, a) => { const n = Math.round(r / 2.6); v.was(Array.from({ length: n * 4 }, (_, i) => { const h = i / (n * 4) * Math.PI * 2, q = i % 4 < 2 ? r : r * .8; return [x + q * Math.cos(h), y + q * Math.sin(h)]; }), kleur, a, .02); v.open(x, y, r * .5, .8); v.vlek(x, y, r * .16, r * .16, kleur, .6, .05); }; rad(44, 46, 40, v.L, .5); rad(108, 26, 24, v.K, .5); rad(268, 52, 46, v.G, .5); rad(212, 16, 20, v.K, .5); rad(300, 114, 22, v.L, .5); rad(16, 108, 20, v.G, .5); v.grond(v.G, .4); },
  daken(v) { v.lucht(v.L, .56, 118); v.sterren(30, 60); v.maan(222, 28, 13); [[-10, 46, 60], [40, 60, 44], [92, 40, 34], [200, 44, 38], [240, 54, 56], [288, 44, 46]].forEach(([x, b, h], i) => { v.was([[x, 130], [x, 130 - h], [x + b / 2, 112 - h], [x + b, 130 - h], [x + b, 130]], i % 2 ? v.G : 'lood', .5, .04); v.open(x + b * .4, 122 - h * .5, 6); v.raam(x + b * .4 - 3, 118 - h * .5, 6, 8, v.K); }); v.grond(); },
  kamp(v) { v.lucht(); v.rug(106, 26, v.L, .3, 4, 0); [[6, 74, v.G], [62, 50, v.K], [240, 78, v.G]].forEach(([x, b, k]) => { v.was([[x, 128], [x + b / 2, 128 - b * .74], [x + b, 128]], k, .6, .05); v.was([[x + b * .4, 128], [x + b / 2, 128 - b * .5], [x + b * .6, 128]], 'umber', .6, .05); v.lijn([[x + b / 2, 128 - b * .72], [x + b / 2, 112 - b * .74]], 'umber', 1.6, .8); v.was([[x + b / 2, 112 - b * .74], [x + b / 2 + 15, 117 - b * .74], [x + b / 2, 121 - b * .74]], v.K, .8, .06); }); v.grond(); },
  arena(v) { v.lucht(v.L, .4, 74); [0, 1].forEach(j => { v.was([[-12, 52 + j * 28], [160, 60 + j * 28], [332, 52 + j * 28], [332, 78 + j * 28], [160, 86 + j * 28], [-12, 78 + j * 28]], 'zand', .6, .04); reeks(11, i => v.raam(4 + i * 29, 60 + j * 28 + (5 - Math.abs(5 - i)) * 1.2, 13, 17, j ? v.G : 'umber', true)); }); [30, 150, 272].forEach(x => { v.lijn([[x, 56], [x, 16]], 'umber', 2, .7); v.was([[x, 16], [x + 24, 21], [x, 30]], v.K, .75, .06); }); v.grond(); },
  klooster(v) { v.lucht(); v.schijf(166, 36, 15); v.rug(98, 44, v.L, .3, 3); const dak = (x, y, b) => v.was([[x - b, y + 7], [x - b * .7, y], [x, y - 10], [x + b * .7, y], [x + b, y + 7], [x, y + 3]], v.G, .75, .05); [[256, 122, 40], [256, 98, 30], [256, 76, 21]].forEach(([x, y, b]) => { v.was(blok(x - b * .55, y, b * 1.1, 17), 'zand', .7, .04); dak(x, y, b); }); [18, 34, 50].forEach((x, i) => { v.lijn([[x, 130], [x + 3, 70], [x + 7, 12 + i * 12]], v.K, 4, .55); reeks(5, j => { const w = 20 + j * 13 + i * 14, k = j % 2 ? 1 : -1; if (w < 92) for (const q of [8, 15]) v.was([[x + 5, w], [x + 5 + k * q, w + 3], [x + 5 + k * (q + 9), w + 11 - q * .3], [x + 5 + k * q * .8, w + 7]], v.K, .6, .08); }); }); v.grond(); },
  grot(v) { v.lucht(v.L, .6, 128); v.gloed(162, 78, 74, v.K, .34); reeks(9, i => { const x = -6 + i * 42, h = v.tussen(16, 50) * (i > 2 && i < 6 ? .5 : 1); v.was([[x - 16, -10], [x + 16, -10], [x + 2, h]], v.G, .55, .12); }); [[20, 32], [48, 18], [270, 22], [296, 38]].forEach(([x, h], i) => v.was([[x - 9, 130], [x - 4, 130 - h], [x + 3, 122 - h], [x + 8, 130]], i % 2 ? v.K : v.G, .6, .06)); v.grond(); },
  hel(v) { v.lucht(v.L, .65); v.schijf(80, 34, 14); v.rug(108, 44, v.G, .5, 5); [[120, 112], [236, 116]].forEach(([x, y]) => { v.open(x, y, 22, .9); v.lijn([[x - 20, y + 4], [x, y - 1], [x + 24, y + 7]], v.K, 8, .95); }); v.grond(v.G, .6); reeks(9, i => { const x = 8 + i * 38; v.was([[x - 6, 134], [x - 2, v.tussen(108, 120)], [x + 2, 122], [x + 5, v.tussen(104, 116)], [x + 8, 134]], v.K, .5, .12); }); v.spat(18, v.K, .6); },
  fee(v) { v.lucht(v.L, .5); v.vlek(70, 30, 60, 20, v.K, .3, .4); v.vlek(246, 36, 56, 22, v.G, .26, .4); [[28, 56], [62, 30], [262, 34], [296, 64]].forEach(([x, h], i) => { v.lijn([[x, 131], [x + 2, 131 - h]], 'zand', 7, .8); v.was([[x - h * .42, 134 - h], [x - h * .3, 118 - h * 1.1], [x, 110 - h * 1.12], [x + h * .32, 118 - h * 1.1], [x + h * .44, 134 - h], [x, 130 - h]], i % 2 ? v.K : 'rood', .6, .08); v.open(x - 4, 122 - h * 1.05, 3.4); v.open(x + 6, 126 - h * 1.05, 2.6); }); v.grond(); v.spat(22, v.K, .5); },
  leegte(v) { v.lucht(v.L, .68, 134); v.sterren(60, 120); reeks(5, i => v.lijn(Array.from({ length: 14 }, (_, j) => { const h = i * 1.26 + j * .24, q = 12 + j * 10; return [162 + q * 1.35 * Math.cos(h), 66 + q * .62 * Math.sin(h)]; }), i % 2 ? v.K : v.G, 10, .4)); v.open(162, 66, 24, .8); v.vlek(162, 66, 13, 10, v.K, .5); v.grond(v.G, .5); },
  wolken(v) { v.lucht(v.L, .6, 134); v.schijf(162, 32, 14); [[42, 66, 34], [266, 58, 38], [120, 98, 26], [214, 104, 28], [16, 108, 28]].forEach(([x, y, s]) => v.wolk(x, y, s)); [[42, 82], [266, 76]].forEach(([x, y]) => v.vlek(x, y, 34, 6, v.K, .3, .3)); v.grond(v.G, .3); },
  ruine(v) { v.lucht(); v.rug(110, 22, v.L, .3, 3, 0); [[22, 88], [58, 52], [262, 66], [296, 96]].forEach(([x, h]) => { v.was([[x - 7, 130], [x - 6, 130 - h], [x + 1, 125 - h], [x + 6, 132 - h], [x + 7, 130]], 'grijs', .55, .05); v.was(blok(x - 10, 124, 20, 6), 'grijs', .6, .05); v.vlek(x + 3, 130 - h * .3, 6, 14, v.K, .4, .3); }); v.grond(); },
  kaart(v) { v.lucht('zand', .6, 140); [[62, 52, 44, 26], [214, 40, 54, 24], [268, 96, 34, 18], [112, 104, 40, 14]].forEach(([x, y, a, b], i) => { v.vlek(x, y, a + 9, b + 8, v.L, .26, .3); v.vlek(x, y, a, b, i % 2 ? v.G : v.K, .45, .34); }); reeks(9, i => { const x = 40 + i * 30 + v.tussen(-8, 8), y = v.tussen(34, 110); v.was([[x - 5, y], [x, y - 8], [x + 5, y]], 'umber', .5, .06); }); reeks(15, i => v.vlek(96 + i * 9, 74 - Math.sin(i * .5) * 12, 1.6, 1.3, 'rood', .8, .05)); v.grond('zand', .4); },
  veld(v) { v.lucht(); v.wolk(110, 28, 20); v.rug(108, 18, v.L, .3, 4, 0); [24, 60, 258, 298].forEach((x, i) => { v.lijn([[x, 128], [x + 2, 74 - i % 2 * 14]], 'umber', 2, .7); v.was([[x + 2, 74 - i % 2 * 14], [x + 25, 79 - i % 2 * 14], [x + 17, 87 - i % 2 * 14], [x + 25, 95 - i % 2 * 14], [x + 2, 92 - i % 2 * 14]], i % 2 ? v.K : v.G, .7, .06); }); v.grond(v.G, .4); reeks(20, () => { const x = v.tussen(6, 314); v.lijn([[x, 131], [x + 2, 122]], v.K, 1.4, .5); }); },
};

// ── Wie hoort waar ───────────────────────────────────────────────────────────
// Per class eerst de class zelf (`_`), dan een stukje van de naam van elke subclass:
// de plek, en de kleur van lucht, grond en licht. Het vierde is wat hij aanheeft.
export const DECOR = {
  Barbarian: { _: 'bergen hemel mos goud sienna', Berserker: 'hel oranje umber rood oranje', 'Wild Heart': 'loofbos sap mos oker sienna', 'World Tree': 'wereldboom hemel sap goud den', Zealot: 'wolken goud sienna oranje goud', Totem: 'bos turq den goud umber', Battlerager: 'smidse umber sienna oranje lood', Ancestral: 'graf indigo mos ijs turq', Storm: 'storm indigo umber goud ultra', Beast: 'maannacht indigo den goud umber', 'Wild Magic': 'fee lila mos roze paars', Giant: 'sneeuw ultra grijs ijs hemel' },
  Bard: { _: 'taverne sienna oker goud goud', Lore: 'boeken ultra sienna goud ultra', Dance: 'toneel roze karmijn goud oranje', Glamour: 'fee roze paars turq roze', Valor: 'kamp hemel karmijn goud rood', Whispers: 'daken nacht umber goud paars', Creation: 'sterren paars turq roze goud', Eloquence: 'zaal karmijn ultra goud ultra', Spirits: 'graf paars den turq lila', Moon: 'maannacht ultra zee goud ijs', Swords: 'toneel oker rood oranje rood' },
  Cleric: { _: 'kerk ultra rood goud goud', Life: 'heuvels hemel sap roze goud', Twilight: 'maannacht paars indigo goud paars', Light: 'wolken goud zand oranje goud', War: 'kamp grijs rood oker rood', Trickery: 'daken indigo paars goud den', Knowledge: 'boeken turq umber goud ultra', Nature: 'loofbos sap mos gif mos', Tempest: 'storm lood zee goud ultra', Death: 'graf lood umber gif lood', Arcana: 'sterren ultra paars turq paars', Forge: 'smidse sienna umber oranje sienna', Grave: 'graf indigo mos ijs grijs', Order: 'zaal ultra lood goud goud', Peace: 'heuvels roze sap goud ijs' },
  Druid: { _: 'bos sap den goud mos', Land: 'loofbos hemel sap oker mos', Moon: 'maannacht indigo den ijs ijs', Sea: 'zee hemel zee oker zee', Stars: 'sterren nacht turq goud goud', Dreams: 'fee lila turq goud roze', Shepherd: 'heuvels hemel sap oker oker', Spores: 'moeras gif mos lila gif', Wildfire: 'hel oranje mos goud oranje' },
  Fighter: { _: 'kamp hemel sienna rood ultra', Champion: 'arena hemel oker rood rood', 'Battle Master': 'kaart ultra sap oker goud', Eldritch: 'ruine paars mos turq paars', Psi: 'leegte ultra paars turq turq', Banneret: 'veld hemel sap karmijn ultra', 'Arcane Archer': 'bos turq den lila den', Cavalier: 'veld hemel sap goud ultra', Samurai: 'klooster roze karmijn sap roze', Rune: 'sneeuw ultra grijs turq hemel', Echo: 'leegte grijs lood ijs lood' },
  Monk: { _: 'klooster hemel karmijn sap oranje', 'Open Hand': 'klooster oker sienna sap oker', Shadow: 'daken nacht lood lila nacht', Elements: 'bergen turq sienna oranje turq', Mercy: 'moeras turq mos roze lood', 'Long Death': 'graf umber lood gif lood', Drunken: 'taverne sienna mos goud sap', Kensei: 'klooster ijs karmijn mos ultra', 'Sun Soul': 'woestijn oranje oker goud goud', Astral: 'leegte paars ultra roze lila', Ascendant: 'wolken turq grijs goud turq', Mystic: 'klooster lila paars turq paars' },
  Paladin: { _: 'kerk hemel karmijn goud goud', Devotion: 'kerk ultra goud ijs ijs', Ancients: 'loofbos turq mos goud mos', Glory: 'arena hemel zand goud goud', Vengeance: 'storm lood umber rood rood', Oathbreaker: 'graf nacht lood rood lood', Conquest: 'zaal rood lood goud lood', Redemption: 'heuvels roze sap goud ijs', Watchers: 'sterren indigo turq goud ultra', Crown: 'zaal ultra karmijn goud ultra', Genies: 'woestijn turq oker roze turq' },
  Ranger: { _: 'bos hemel den oker mos', Hunter: 'bergen oker mos rood mos', 'Beast Master': 'loofbos hemel mos sienna umber', Fey: 'fee turq sap roze sap', Gloom: 'grot nacht lood turq lood', Horizon: 'leegte turq paars goud turq', Slayer: 'moeras karmijn umber goud oker', Swarm: 'loofbos gif mos goud oker', Drake: 'bergen oranje sienna goud sienna', Hollow: 'moeras umber den rood umber', Winter: 'sneeuw ijs lood hemel ijs' },
  Rogue: { _: 'daken indigo umber goud lood', Thief: 'daken ultra sienna goud sienna', Swashbuckler: 'zee hemel zee goud rood', Trickster: 'boeken paars indigo turq paars', Assassin: 'daken nacht karmijn rood nacht', Soulknife: 'leegte paars lila roze paars', Inquisitive: 'boeken umber mos goud umber', Mastermind: 'zaal paars umber goud paars', Scout: 'bos hemel mos sap mos', Phantom: 'graf turq lood ijs turq', Scion: 'hel karmijn lood rood nacht' },
  Sorcerer: { _: 'ruine paars mos roze roze', Draconic: 'hel goud umber rood rood', Wild: 'fee roze turq goud roze', Clockwork: 'raderwerk ultra oker goud oker', Aberrant: 'leegte turq paars gif gif', Divine: 'wolken hemel zand goud goud', Shadow: 'grot nacht indigo lila nacht', Storm: 'storm ultra lood goud ultra', Spellfire: 'sterren indigo zee ijs hemel' },
  Warlock: { _: 'grot paars lood gif paars', Archfey: 'fee turq paars roze sap', Fiend: 'hel rood umber oranje rood', Celestial: 'wolken goud hemel roze goud', 'Great Old One': 'leegte den paars gif den', 'The Undying': 'ruine grijs umber gif umber', Hexblade: 'ruine indigo lood karmijn lood', Fathomless: 'diepzee zee indigo turq zee', Genie: 'woestijn paars oker turq oranje', 'The Undead': 'graf den lood gif den', Vestige: 'ruine lila zand goud lila' },
  Wizard: { _: 'boeken ultra paars goud ultra', Evo: 'hel oranje indigo goud rood', Abjur: 'ruine hemel grijs goud ultra', Divin: 'sterren indigo paars goud lila', Illusion: 'toneel lila paars turq lila', 'War Magic': 'kamp grijs ultra rood ultra', Scribes: 'boeken sienna karmijn goud sienna', Chronurgy: 'raderwerk turq indigo goud turq', Graviturgy: 'leegte indigo lood oranje indigo', Bladesing: 'loofbos lila turq roze turq', Conjur: 'grot turq paars goud goud', Enchant: 'zaal roze paars goud roze', Necroman: 'graf paars lood gif lood', Transmut: 'smidse turq den gif sap' },
  Artificer: { _: 'smidse umber sienna oranje sienna', Alchemist: 'smidse den umber gif sap', Armorer: 'smidse lood sienna goud lood', Artillerist: 'kamp oranje umber rood rood', 'Battle Smith': 'raderwerk lood sienna oranje ultra', Cartographer: 'kaart hemel sap oker turq', Reanimator: 'ruine den umber gif gif' },
  // De species, met hun varianten.
  Human: { _: 'veld hemel sap goud ultra' }, Dwarf: { _: 'smidse lood umber oranje ultra' }, Orc: { _: 'kamp oranje sienna rood umber' }, Aasimar: { _: 'wolken hemel zand goud ijs' },
  Elf: { _: 'loofbos turq sap goud den', Drow: 'grot indigo paars lila paars', High: 'zaal hemel ultra goud ultra', Wood: 'bos sap den oker mos' },
  Halfling: { _: 'heuvels hemel sap oker sap', Ghostwise: 'maannacht indigo den ijs grijs', Lotusden: 'loofbos gif mos roze mos' },
  Dragonborn: { _: 'bergen oranje umber goud lood', Black: 'moeras lood umber gif oker', Blue: 'woestijn hemel zand ultra zand', Brass: 'woestijn oranje oker goud turq', Bronze: 'zee hemel zee oker ultra', Copper: 'bergen hemel sienna goud den', Gold: 'zaal goud rood goud rood', Green: 'bos sap den gif umber', Red: 'hel rood umber goud nacht', Silver: 'wolken hemel grijs ijs ultra', White: 'sneeuw hemel grijs ijs indigo' },
  Gnome: { _: 'heuvels sap mos roze ultra', Forest: 'loofbos sap mos roze sienna', Rock: 'raderwerk umber oker goud ultra' },
  Tiefling: { _: 'hel paars umber oranje nacht', Abyssal: 'hel karmijn paars gif lood', Chthonic: 'graf indigo lood lila paars', Infernal: 'hel rood nacht goud goud', Asmodeus: 'hel rood lood goud rood', Baalzebul: 'moeras umber mos gif mos', Dispater: 'ruine lood umber rood lood', Fierna: 'hel roze sienna goud roze', Glasya: 'daken paars lood roze paars', Levistus: 'sneeuw indigo hemel ijs hemel', Mammon: 'moeras oker lood goud goud', Mephistopheles: 'sneeuw ultra lood oranje ultra', Zariel: 'woestijn rood sienna oranje oranje', 'Devil': 'toneel paars rood goud oker', Hellfire: 'smidse rood lood oranje umber', Winged: 'storm karmijn lood goud indigo' },
  Goliath: { _: 'bergen hemel grijs goud umber', Cloud: 'wolken hemel lila ijs lila', Frost: 'sneeuw hemel lood ijs ultra', Hill: 'heuvels oker sap goud mos', Fire: 'smidse rood lood goud rood', Stone: 'bergen grijs lood oker sienna', Storm: 'storm indigo zee goud goud' },
  Genasi: { _: 'sterren turq paars goud goud', Air: 'wolken turq hemel ijs lila', Earth: 'grot umber sienna oker oker', Fire: 'hel oranje sienna goud rood', Water: 'diepzee turq zee ijs ultra' },
  'Half-Elf': { _: 'veld turq sap goud turq', Aquatic: 'zee turq zee ijs zee', Drow: 'grot paars indigo lila indigo', 'Moon Elf': 'maannacht hemel indigo goud ultra', 'Wood Elf': 'bos hemel mos goud den' },
  Aarakocra: { _: 'bergen hemel ijs goud oranje' }, Tabaxi: { _: 'loofbos oker mos rood turq' }, Khoravar: { _: 'daken roze lila goud sienna' }, Bugbear: { _: 'moeras mos umber oker lood' }, Centaur: { _: 'veld hemel oker sap mos' }, Changeling: { _: 'toneel lila grijs roze lila' }, 'Deep Gnome': { _: 'grot lood umber turq umber' }, Dhampir: { _: 'graf paars nacht rood nacht' }, Duergar: { _: 'smidse indigo lood paars lood' },
  Duskling: { _: 'maannacht paars indigo roze turq' }, Eladrin: { _: 'fee sap mos roze goud' }, Fairy: { _: 'fee roze turq goud lila' }, Firbolg: { _: 'bos turq mos oker umber' }, Giff: { _: 'sterren indigo ultra oker rood' }, Githyanki: { _: 'leegte paars nacht goud rood' }, Githzerai: { _: 'klooster lila lood turq turq' }, Goblin: { _: 'grot sienna umber gif umber' }, 'Half-Orc': { _: 'kamp hemel umber rood sienna' }, Harengon: { _: 'veld sap mos goud ultra' },
  Hexblood: { _: 'moeras den mos paars paars' }, Hobgoblin: { _: 'kamp rood umber goud lood' }, Kalashtar: { _: 'sterren lila indigo ijs ijs' }, Kenku: { _: 'daken indigo lood oker oker' }, Kobold: { _: 'grot rood sienna goud turq' }, Leonin: { _: 'veld oranje oker goud rood' }, Lizardfolk: { _: 'moeras sap den oker sienna' }, Loxodon: { _: 'zaal oker sienna goud ultra' }, Lupin: { _: 'maannacht lood nacht ijs umber' }, Minotaur: { _: 'ruine zand umber rood ultra' },
  Owlin: { _: 'maannacht umber mos goud den' }, 'Shadar-kai': { _: 'graf nacht paars ijs lood' }, Vedalken: { _: 'boeken turq ultra ijs ultra' }, 'Sea Elf': { _: 'diepzee hemel turq goud roze' }, Satyr: { _: 'fee goud sap oranje mos' }, Reborn: { _: 'graf den lood ijs umber' }, Shifter: { _: 'bos oker umber rood sienna' }, 'Simic Hybrid': { _: 'diepzee turq mos gif ijs' }, Tortle: { _: 'zee ijs zand oranje oker' }, Triton: { _: 'diepzee ultra zee turq goud' },
  Verdan: { _: 'taverne umber mos goud goud' }, Warforged: { _: 'raderwerk lood sienna turq umber' }, 'Yuan-ti': { _: 'ruine sap mos goud paars' }, Hadozee: { _: 'zee hemel turq oker ultra' }, Plasmoid: { _: 'leegte turq mos gif ijs' }, 'Thri-kreen': { _: 'woestijn oker sienna oranje sienna' }, Autognome: { _: 'raderwerk ultra sienna goud ultra' }, 'Astral Elf': { _: 'leegte indigo lila goud goud' },
  'Blood Hunter': { _: 'moeras karmijn umber rood lood', Ghostslayer: 'graf indigo mos goud ijs', Lycan: 'maannacht umber den rood umber', Mutant: 'grot den umber gif gif', Profane: 'hel paars lood rood paars' },
};
/** De plek en de kleuren bij een subclass en class (in welke volgorde dan ook). Kennen we hem niet, dan een gewone heuvel. */
export function decorVan(...wie) {
  const l = wie.filter(Boolean), klas = l.find(w => DECOR[w]) || Object.keys(DECOR).find(k => l.some(w => Object.keys(DECOR[k]).some(s => s !== '_' && String(w).includes(s)))), D = DECOR[klas] || {};
  const sub = Object.keys(D).find(s => s !== '_' && l.some(w => w !== klas && String(w).includes(s)));
  const [plek, L, G, K, pak] = (D[sub] || D._ || 'heuvels hemel sap oker ultra').split(' '); return { plek, kleuren: [L, G, K], pak, klas: klas || '', tak: sub || '' };
}

// ── De plaat ─────────────────────────────────────────────────────────────────
const doek = () => { const d = document.createElement('canvas'); d.width = B * MAAT; d.height = HOOG * MAAT; return d; };
const PLATEN = new Map();
/** De achtergrond, een keer geschilderd. */
export function plaat({ plek, kleuren }) {
  const k = [plek, ...kleuren].join(); if (PLATEN.has(k)) return PLATEN.get(k);
  const d = doek(), c = d.getContext('2d', { willReadFrequently: true }), r = gok(k); c.scale(MAAT, MAAT); c.lineJoin = 'round'; const v = kwast(c, r, kleuren); (PLEK[plek] || PLEK.heuvels)(v);
  // Waar een druppel water viel, duwt hij de verf naar buiten.
  for (let i = 0; i < 4; i++) { const x = v.tussen(20, 300), y = v.tussen(14, 100), s = v.tussen(8, 19); v.open(x, y, s, .3); v.vlek(x, y, s * .96, s * .9, kleuren[0], .05, .3); }
  // De rand: er is niet tot aan het lijntje geschilderd.
  const m = doek(), q = m.getContext('2d'); q.scale(MAAT, MAAT); q.globalAlpha = .3; for (let i = 0; i < 9; i++) { volg(q, deuk(deuk(deuk([[7, 6], [110, 4], [214, 6], [313, 5], [314, 70], [312, 136], [200, 139], [100, 137], [6, 138], [7, 72]], .07, r), .09, r), .12, r)); q.fill(); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0);
  // Korrelig papier: het pigment zakt in de putjes.
  const px = c.getImageData(0, 0, d.width, d.height), a = px.data, rij = new Float32Array(d.width + 2); for (let y = 0, i = 3; y < d.height; y++) { let l = 0; for (let x = 0; x < d.width; x++, i += 4) { l = l * .55 + (r() - .5); rij[x] = rij[x] * .6 + l * .4; a[i] *= Math.min(1, .9 + rij[x] * .34); const g = a[i - 3] * .3 + a[i - 2] * .59 + a[i - 1] * .11; for (let j = 1; j < 4; j++) a[i - j] = g + (a[i - j] - g) * 1.35; } } c.putImageData(px, 0, 0);
  if (PLATEN.size > 23) PLATEN.delete(PLATEN.keys().next().value); PLATEN.set(k, d); return d;
}

// ── Het vel ──────────────────────────────────────────────────────────────────
const golfje = (i, z) => { const x = Math.sin(i * 91.7 + z * 47.3) * 24634.6; return (x - Math.floor(x)) * 2 - 1; };
/**
 * Leg de kleur neer die op tijd `t` onder de inkt hoort. `verf` is een lijst
 * { p, kleur, a, dik, van }: een vlak, met `dik` een streek, en met `zacht` een gloed. De plaat komt in
 * de eerste seconde op, uit een paar natte plekken die naar elkaar toe lopen.
 */
let _nat = null;
export function kleur(canvas, decor, t, verf = [], spiegel = false, cam = null, leef = t) {
  const c = canvas.getContext('2d'); if (canvas.width !== B * MAAT) { canvas.width = B * MAAT; canvas.height = HOOG * MAAT; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, canvas.width, canvas.height); let pl = plaat(decor);
  if (t < 1.5) {
    _nat ||= doek(); const m = _nat.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, _nat.width, _nat.height);
    [[50, 40], [150, 24], [262, 44], [96, 112], [220, 116], [310, 120], [8, 104]].forEach(([x, y], i) => { const f = Math.max(0, t - .1 - i * .09), s = 96 * (1 - (1 - Math.min(1, f / 1.05)) ** 2); if (s < 1) return; m.globalAlpha = .4; for (let k = 0; k < 3; k++) { volg(m, ellips(x * 2, y * 2, s * 2 * (1 - k * .06), s * 2 * (1 - k * .06), 26).map(([a, b], j) => [a + golfje(j + k * 40, i) * s * .24, b + golfje(j + 80 + k, i) * s * .24])); m.fill(); } if (f > .95) { m.globalAlpha = Math.min(1, (f - .95) * 3); m.fillRect(0, 0, _nat.width, _nat.height); } });
    m.globalAlpha = 1; m.globalCompositeOperation = 'source-in'; m.drawImage(pl, 0, 0); pl = _nat;
  }
  // De achtergrond beweegt een kwart mee met de camera, de figuren helemaal: dat geeft diepte.
  const kijk = (diep, om = 1) => { if (!cam) return c.setTransform(om * MAAT, 0, 0, MAAT, om < 0 ? canvas.width : 0, 0); const [x, y] = doorCam([0, 0], cam, diep), z = 1 + (cam.z - 1) * diep; c.setTransform(om * z * MAAT, 0, 0, z * MAAT, (om < 0 ? x + B * z : x) * MAAT, y * MAAT); };
  kijk(.25, spiegel ? -1 : 1); c.globalAlpha = .8; c.drawImage(pl, 0, 0, B, HOOG); kijk(.5); weer(c, decor, leef, hex); kijk(1); c.lineCap = c.lineJoin = 'round';
  const z = Math.floor(t * 3);
  // Gloed ligt achter de figuren: zo licht hij ze op in plaats van ze te bedekken.
  c.globalCompositeOperation = 'multiply';
  for (const x of verf) { if (!x.zacht) continue; const f = Math.min(1, Math.max(0, (t - x.van) / .35)), [q, w, rx, ry] = x.zacht; if (!f || rx < 1 || ry < 1) continue; c.save(); c.translate(q, w); c.scale(rx * 1.25, ry * 1.25); const g = c.createRadialGradient(0, 0, .1, 0, 0, 1), k = hex(x.kleur); [[0, 1], [.45, .8], [.72, .42], [.8, .46], [1, 0]].forEach(([p, m]) => g.addColorStop(p, k + Math.round(m * 255).toString(16).padStart(2, '0'))); c.globalAlpha = Math.min(1, x.a * f); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
  for (const doe of [0, 1]) verf.forEach((x, i) => {
    const f = Math.min(1, Math.max(0, (t - x.van) / .35)); if (x.zacht || !f || x.p.length < 2) return; const k = hex(x.kleur), a = x.a ?? .6, schuif = (n) => x.p.map(([p, q], j) => [p + golfje(j + n * 30, z + i) * 1.1 + n * .8, q + golfje(j + 60 + n * 30, z + i) * 1.1 + n * .5]);
    // Eerst wit eronder, zodat een figuur loskomt van zijn achtergrond. Dan pas de kleur.
    if (!doe) { if (x.licht) return; c.globalCompositeOperation = 'source-over'; c.globalAlpha = .66 * f; c.fillStyle = c.strokeStyle = papier; volg(c, x.p, !x.dik); if (x.dik) { c.lineWidth = x.dik + 2.2; c.stroke(); } else { c.lineWidth = 2; c.stroke(); c.fill(); } return; }
    c.globalCompositeOperation = 'multiply'; c.fillStyle = c.strokeStyle = k;
    for (const n of [0, 1]) { c.globalAlpha = a * .62 * f; volg(c, schuif(n), !x.dik); if (x.dik) { c.lineWidth = x.dik * (n ? .7 : 1.05); c.stroke(); } else c.fill(); }
    if (!x.dik) { c.globalAlpha = a * .4 * f; c.lineWidth = .9; c.stroke(); }
  });
}

/** De kleren van een figuur, uit de streken die `figuur()` gaf: huid, tuniek, mouwen en broek. */
export function kleed(l, kleurPak, van = 0, { a = .7, huid = '#eab98d', broek = 'umber', sleep = 0 } = {}) {
  const [romp, arm, arm2, been, been2] = l.slice(-5), [nek, s, h] = romp, dx = h[0] - s[0], dy = h[1] - s[1], n = Math.hypot(dx, dy) || 1, ux = -dy / n, uy = dx / n, z = ([x, y], b, langs = 0, mee = 0) => [x + ux * b + dx / n * langs + sleep * mee, y + uy * b + dy / n * langs - Math.abs(sleep) * mee * .3];
  return [...[been2, been].map(p => ({ p, kleur: broek, a: a * .8, dik: 5, van: van + .3 })), { p: arm2, kleur: kleurPak, a: a * .8, dik: 5, van: van + .2 }, { p: [z(nek, 2.4), z(s, 7), z(h, 7, 0, .35), z(h, 10, 9, 1), z(h, -10, 9, 1), z(h, -7, 0, .35), z(s, -7), z(nek, -2.4)], kleur: kleurPak, a, van: van + .12 }, { p: arm, kleur: kleurPak, a, dik: 5, van: van + .2 }, { p: l[0], kleur: huid, a: .8, van }];
}
