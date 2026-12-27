// Het jachtgebied: acht landschappen en wie er doorheen loopt, allemaal in silhouet.
//
// Een plek is een palet plus wat er groeit. Vier lagen schuiven elk op hun eigen
// snelheid (`GANG`), en hoe verder weg, hoe meer een laag de kleur van de lucht
// aanneemt. Meer is er niet nodig voor diepte. Alles wordt een keer geschilderd en
// daarna alleen nog verschoven; bewegen doen het doelwit, de deeltjes en de boog.
import { meng } from './subklasse.js?v=1';
import { woordVan } from './sporen.js?v=5';

export const GANG = [.12, .38, 1, 1.45];         // ver, midden, hier, vlak voor je neus
export const VLOER = .735;                        // waar voeten staan, als deel van de hoogte
const TAU = Math.PI * 2;

// ── Gereedschap ──────────────────────────────────────────────────────────────
const vorm = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const rond = (c, x, y, a, b = a, h = 0) => { c.beginPath(); c.ellipse(x, y, Math.abs(a), Math.abs(b), h, 0, TAU); c.fill(); };
/** Een glooiende rand van links naar rechts, dicht tot onderaan. */
function heuvel(c, t, b, h, y, uit, golf, tand = 0) {
  const n = Math.ceil(b / golf) + 3, p = Array.from({ length: n }, () => y - t() * uit); c.beginPath(); c.moveTo(-golf, h + 9);
  for (let x = -golf; x <= b + golf; x += Math.max(3, golf / 26)) { const i = (x + golf) / golf, k = i | 0, f = i - k, s = f * f * (3 - 2 * f), a = p[Math.min(n - 1, k)], z = p[Math.min(n - 1, k + 1)]; c.lineTo(x, a + (z - a) * s - (tand ? t() * tand : 0)); }
  c.lineTo(b + golf, h + 9); c.closePath(); c.fill();
}
/** Bergen: scherpe toppen, met een lichte flank waar de zon staat. */
function toppen(c, t, b, h, y, uit, golf, licht) {
  for (let x = -golf * .5; x < b + golf; x += golf * (.55 + t() * .5)) {
    const top = y - uit * (.45 + t() * .55), w = golf * (.8 + t() * .5), kl = c.fillStyle, k = [[x - w, h + 9], [x - w * .82, y + uit * .2]]; let q = -.82;
    while (q < 0) { q = Math.min(0, q + .1 + t() * .14); k.push([x + w * q, top + (y + uit * .2 - top) * -q / .82 + (q < 0 ? (t() - .5) * uit * .1 : 0)]); }
    const piek = k.length - 1; while (q < .82) { q = Math.min(.82, q + .1 + t() * .14); k.push([x + w * q, top + (y + uit * .2 - top) * q / .82 + (t() - .5) * uit * .08]); } k.push([x + w, h + 9]); vorm(c, k);
    if (licht) { c.fillStyle = licht; const l = [k[piek]]; for (let i = piek - 1; i > Math.max(1, piek - 5); i--) l.push(k[i]); const [ex, ey] = l.at(-1); l.push([ex + w * .12, ey - uit * .02], [x - w * .1, top + uit * .34], [x - w * .03, top + uit * .2], [x + w * .04, top + uit * .26]); vorm(c, l); c.fillStyle = kl; }
  }
}
// Alles wat groeit staat met zijn voet op (x, y) en is `s` hoog.
const GROEI = {
  spar(c, t, x, y, s) { const n = 6; c.fillRect(x - s * .022, y - s * .2, s * .044, s * .21); for (let i = 0; i < n; i++) { const o = y - s * (.1 + i * .145), w = s * (.23 - i * .033), top = o - s * .25, k = [[x, top]]; for (let j = 1; j <= 4; j++) { k.push([x + w * j / 4, o - s * .25 * (1 - j / 4) + s * .012], [x + w * j / 4 - w * .1, o - s * .25 * (1 - j / 4) - s * .008]); } k.push([x, o - s * .02]); for (let j = 4; j >= 1; j--) k.push([x - w * j / 4 + w * .1, o - s * .25 * (1 - j / 4) - s * .008], [x - w * j / 4, o - s * .25 * (1 - j / 4) + s * .012]); vorm(c, k); } },
  loof(c, t, x, y, s) { vorm(c, [[x - s * .05, y + 2], [x - s * .022, y - s * .5], [x + s * .022, y - s * .5], [x + s * .055, y + 2]]); for (let i = 0; i < 13; i++) { const h = i * 2.4, r = s * .17 * Math.sqrt(i / 13) * 1.5; rond(c, x + Math.cos(h) * r * 1.15, y - s * .66 + Math.sin(h) * r * .85, s * (.1 + t() * .06)); } },
  dood(c, t, x, y, s) { c.lineCap = 'round'; const tak = (x, y, h, l, d, n) => { const a = x + Math.cos(h) * l, b = y + Math.sin(h) * l; c.lineWidth = d; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + a) / 2 + (t() - .5) * l * .3, (y + b) / 2, a, b); c.stroke(); if (n) for (let i = 0; i < 2 + (t() > .6); i++) tak(a, b, h + (i ? 1 : -1) * (.3 + t() * .5), l * (.55 + t() * .22), d * .62, n - 1); }; c.strokeStyle = c.fillStyle; tak(x, y + 2, -Math.PI / 2 + (t() - .5) * .2, s * .34, s * .05, 4); },
  berk(c, t, x, y, s) { vorm(c, [[x - s * .02, y + 2], [x - s * .008, y - s], [x + s * .008, y - s], [x + s * .022, y + 2]]); c.strokeStyle = c.fillStyle; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const f = .3 + i * .075, q = y - s * f, k = i % 2 ? 1 : -1, l = s * (1.12 - f) * .42, ex = x + k * l, ey = q - l * 1.1; c.lineWidth = s * .011 * (1.3 - f); c.beginPath(); c.moveTo(x, q); c.quadraticCurveTo(x + k * l * .5, q - l * .3, ex, ey); for (const g of [.4, .65, .85]) { const a = x + k * l * g, b = q - l * (g * g * .8 + g * .3); c.moveTo(a, b); c.lineTo(a + k * l * .16, b - l * .32); c.moveTo(a, b); c.lineTo(a + k * l * .3, b - l * .02); } c.stroke(); } },
  riet(c, t, x, y, s) { c.strokeStyle = c.fillStyle; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const k = (i - 4) * s * .055, l = s * (.55 + t() * .5), buig = (t() - .5) * s * .3; c.lineWidth = Math.max(1, s * .016); c.beginPath(); c.moveTo(x + k, y + 3); c.quadraticCurveTo(x + k, y - l * .6, x + k + buig, y - l); c.stroke(); if (i % 2) rond(c, x + k + buig * .92, y - l * .93, s * .022, s * .075, buig / s); } },
  cactus(c, t, x, y, s) { c.strokeStyle = c.fillStyle; c.lineCap = c.lineJoin = 'round'; c.lineWidth = s * .13; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * .9); c.stroke(); c.lineWidth = s * .09; for (const k of [-1, 1]) { const q = y - s * (.32 + t() * .2), w = s * (.2 + t() * .05); c.beginPath(); c.moveTo(x, q); c.lineTo(x + k * w, q); c.lineTo(x + k * w, q - s * (.2 + t() * .16)); c.stroke(); } },
  palm(c, t, x, y, s) { const k = (t() - .5) * s * .4, a = x + k, b = y - s * .8; c.strokeStyle = c.fillStyle; c.lineCap = 'round'; c.lineWidth = s * .035; c.beginPath(); c.moveTo(x, y + 2); c.quadraticCurveTo(x - k * .3, y - s * .5, a, b); c.stroke(); for (let i = 0; i < 8; i++) { const h = -Math.PI / 2 + (i - 3.5) * .55, ex = a + Math.cos(h) * s * .34, ey = b + Math.sin(h) * s * .2 + s * .1; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + Math.cos(h) * s * .2, b + Math.sin(h) * s * .24 - s * .05, ex, ey); c.quadraticCurveTo(a + Math.cos(h) * s * .16, b + Math.sin(h) * s * .12 + s * .02, a, b); c.fill(); } },
  rots(c, t, x, y, s) { const k = c.fillStyle, p = [[-.5, 0], [-.44, -.32], [-.2, -.62 - t() * .2], [.12, -.7 - t() * .2], [.4, -.36], [.54, 0]].map(([a, b]) => [x + a * s, y + b * s * .8 + 3]); vorm(c, p); c.save(); c.globalAlpha *= .16; c.fillStyle = '#ffffff'; vorm(c, [p[2], p[3], [x + .02 * s, y - s * .22], [x - .24 * s, y - s * .1]]); c.restore(); c.fillStyle = k; },
  paddenstoel(c, t, x, y, s) { vorm(c, [[x - s * .06, y + 2], [x - s * .035, y - s * .7], [x + s * .035, y - s * .7], [x + s * .07, y + 2]]); const w = s * (.3 + t() * .12); c.beginPath(); c.moveTo(x - w, y - s * .62); c.quadraticCurveTo(x - w * .8, y - s * 1.02, x, y - s); c.quadraticCurveTo(x + w * .8, y - s * 1.02, x + w, y - s * .62); c.quadraticCurveTo(x, y - s * .72, x - w, y - s * .62); c.fill(); },
  druipsteen(c, t, x, y, s) { const w = s * (.1 + t() * .08); c.beginPath(); c.moveTo(x - w, y + 3); c.quadraticCurveTo(x - w * .25, y - s * .4, x, y - s); c.quadraticCurveTo(x + w * .25, y - s * .4, x + w, y + 3); c.fill(); },
  pilaar(c, t, x, y, s) { const w = s * .07; c.beginPath(); c.moveTo(x - w * 2.2, y + 4); c.quadraticCurveTo(x - w * .5, y - s * .3, x - w * .6, y - s * .55); c.quadraticCurveTo(x - w, y - s * .85, x - w * 3, y - s * 1.3); c.lineTo(x + w * 3, y - s * 1.3); c.quadraticCurveTo(x + w, y - s * .85, x + w * .6, y - s * .55); c.quadraticCurveTo(x + w * .5, y - s * .3, x + w * 2.2, y + 4); c.fill(); },
};
// Waar je doelwit achter schuilt. Breed en laag, met een kapotte rand.
const STRUIK = {
  struik(c, t, x, y, s) { for (let i = 0; i < 15; i++) { const k = (i / 14 - .5) * 2; rond(c, x + k * s * .8, y - s * .16 * (1.25 - k * k) + s * .04, s * (.13 + t() * .08), s * (.15 + t() * .1)); } c.strokeStyle = c.fillStyle; c.lineWidth = Math.max(1, s * .014); for (let i = 0; i < 26; i++) { const k = (t() - .5) * 1.7, h = -Math.PI / 2 + k * .6 + (t() - .5) * .5, q = y - s * .24 * (1.1 - k * k * .8); c.beginPath(); c.moveTo(x + k * s * .8, q); c.lineTo(x + k * s * .8 + Math.cos(h) * s * .16, q + Math.sin(h) * s * .16); c.stroke(); } },
  varen(c, t, x, y, s) { c.strokeStyle = c.fillStyle; for (let i = 0; i < 13; i++) { const k = (i / 12 - .5) * 2, l = s * (.42 + t() * .2), ex = x + k * s * .95, ey = y - l * (1.1 - Math.abs(k) * .7); for (let j = 0; j < 9; j++) { const f = j / 9, a = x + k * s * .5 + (ex - x - k * s * .5) * f, b = y + (ey - y) * Math.sin(f * 1.5), w = s * .085 * (1 - f * .8); rond(c, a - w, b, w, w * .34, -.5); rond(c, a + w, b, w, w * .34, .5); } } },
  riet(c, t, x, y, s) { for (let i = 0; i < 7; i++) GROEI.riet(c, t, x + (i - 3) * s * .26, y + s * .04, s * (.5 + t() * .2)); rond(c, x, y + s * .04, s * .95, s * .09); },
  rots(c, t, x, y, s) { GROEI.rots(c, t, x - s * .42, y + s * .05, s * .62); GROEI.rots(c, t, x + s * .4, y + s * .05, s * .74); GROEI.rots(c, t, x - s * .02, y + s * .07, s * .5); },
  hoop(c, t, x, y, s) { c.beginPath(); c.moveTo(x - s * 1.15, y + s * .1); c.bezierCurveTo(x - s * .7, y - s * .05, x - s * .55, y - s * .38, x - s * .05, y - s * .36); c.bezierCurveTo(x + s * .4, y - s * .34, x + s * .7, y, x + s * 1.15, y + s * .1); c.fill(); },
  zwam(c, t, x, y, s) { for (const [k, m] of [[-.7, .42], [-.36, .55], [0, .4], [.34, .6], [.72, .44]]) GROEI.paddenstoel(c, t, x + k * s, y + s * .05, s * m); GROEI.rots(c, t, x, y + s * .06, s * .5); },
};

// ── De plekken ───────────────────────────────────────────────────────────────
// lucht: boven, midden, horizon. zon: x en y als deel van het beeld, r van de hoogte.
// ver/hier: de kleur van de verste en de dichtste laag; ertussen wordt gemengd.
export const PLEK = {
  woud: { naam: 'Het woud', lucht: ['#2c3e63', '#c96f54', '#ffd49a'], zon: [.64, .5, .085, '#fff2cf'], ver: '#a9736b', hier: '#17211f', grond: ['#33402f', '#0e1512'], oog: '#ffe28a', wat: 'blad', tint: '#ffbe73',
    achter: (c, t, b, h) => heuvel(c, t, b, h, h * .56, h * .16, h * .7), midden: (c, t, b, h) => { heuvel(c, t, b, h, h * .66, h * .05, h * .5); for (let x = 0; x < b; x += h * (.035 + t() * .06)) GROEI.spar(c, t, x, h * .67, h * (.24 + t() * .2)); }, boom: 'spar', maat: [.6, .95], struik: 'varen' },
  vlakte: { naam: 'De open vlakte', lucht: ['#3b6f9e', '#9cc4c9', '#fdf0c4'], zon: [.3, .36, .07, '#fffbe6'], ver: '#8fae9a', hier: '#2c3318', grond: ['#8f8a3c', '#2f2f12'], oog: '#fff1b0', wat: 'zaad', tint: '#fff0b4',
    achter: (c, t, b, h) => { heuvel(c, t, b, h, h * .58, h * .1, h * .9); }, midden: (c, t, b, h) => { heuvel(c, t, b, h, h * .66, h * .06, h * .8); for (let x = h * .2; x < b; x += h * (.5 + t() * .8)) GROEI.loof(c, t, x, h * .65, h * (.12 + t() * .1)); }, boom: 'loof', maat: [.42, .62], dun: 2.2, struik: 'struik' },
  moeras: { naam: 'Het moeras', lucht: ['#1d2f33', '#4d6a5c', '#b9c48f'], zon: [.42, .4, .075, '#eef3c4'], ver: '#6b8372', hier: '#121b17', grond: ['#2b3b2c', '#0a120f'], oog: '#d9f27a', wat: 'vuurvlieg', tint: '#cfe08c', nat: true,
    achter: (c, t, b, h) => { heuvel(c, t, b, h, h * .6, h * .05, h * .6); for (let x = 0; x < b; x += h * (.08 + t() * .14)) GROEI.loof(c, t, x, h * .61, h * (.12 + t() * .1)); }, midden: (c, t, b, h) => { heuvel(c, t, b, h, h * .68, h * .02, h * .5); for (let x = 0; x < b; x += h * (.16 + t() * .3)) GROEI.dood(c, t, x, h * .68, h * (.26 + t() * .16)); }, boom: 'dood', maat: [.62, .9], struik: 'riet' },
  bergen: { naam: 'De bergpas', lucht: ['#40356a', '#b7708c', '#ffd9b8'], zon: [.76, .42, .06, '#fff3e0'], ver: '#a883a0', hier: '#1f1c2b', grond: ['#4a4258', '#15121f'], oog: '#ffd78a', wat: 'stof', tint: '#ffc9a4',
    achter: (c, t, b, h) => toppen(c, t, b, h, h * .58, h * .36, h * .42, 'rgba(255,238,226,.5)'), midden: (c, t, b, h) => { toppen(c, t, b, h, h * .68, h * .22, h * .34, 'rgba(255,220,200,.16)'); for (let x = 0; x < b; x += h * (.07 + t() * .16)) GROEI.spar(c, t, x, h * .7, h * (.1 + t() * .08)); }, boom: 'spar', maat: [.34, .56], dun: 1.7, struik: 'rots' },
  toendra: { naam: 'De toendra', lucht: ['#0e1f3e', '#2f5f80', '#bfe0e2'], zon: [.22, .2, .035, '#f3fbff'], ver: '#8fb4c6', hier: '#22384f', grond: ['#dbe9ee', '#7d9cb2'], oog: '#9be8ff', wat: 'sneeuw', tint: '#d8f2ff', noorderlicht: true,
    achter: (c, t, b, h) => toppen(c, t, b, h, h * .6, h * .24, h * .5, 'rgba(255,255,255,.75)'), midden: (c, t, b, h) => { heuvel(c, t, b, h, h * .67, h * .05, h * .7); for (let x = 0; x < b; x += h * (.1 + t() * .3)) GROEI.spar(c, t, x, h * .68, h * (.14 + t() * .12)); }, boom: 'berk', maat: [.6, .85], struik: 'hoop', wit: '#e6f1f4' },
  woestijn: { naam: 'De woestijn', lucht: ['#5b3a6b', '#e07a4c', '#ffdf9c'], zon: [.52, .47, .12, '#fff0be'], ver: '#d98b5c', hier: '#4a2320', grond: ['#c9793f', '#5a2a1e'], oog: '#fff2a8', wat: 'stof', tint: '#ffc070',
    achter: (c, t, b, h) => { heuvel(c, t, b, h, h * .6, h * .05, h); for (let x = h * .3; x < b; x += h * (.7 + t() * .9)) vorm(c, [[x - h * .17, h * .62], [x - h * .13, h * (.44 - t() * .05)], [x + h * .1, h * .43], [x + h * .15, h * .62]]); }, midden: (c, t, b, h) => heuvel(c, t, b, h, h * .68, h * .1, h * 1.1), boom: 'cactus', maat: [.26, .4], dun: 1.8, struik: 'hoop', wit: '#b8683a' },
  kust: { naam: 'De kust', lucht: ['#20608a', '#79bcc4', '#fdeecb'], zon: [.7, .32, .06, '#fffdf0'], ver: '#4f9ba8', hier: '#1a2f33', grond: ['#dcc08a', '#6d5637'], oog: '#fff4c0', wat: 'meeuw', tint: '#fff2c8', zee: true,
    achter: (c, t, b, h) => { for (let x = h * .4; x < b; x += h * (1.2 + t())) { vorm(c, [[x - h * .3, h * .585], [x - h * .16, h * .47], [x - h * .02, h * .44], [x + h * .12, h * .5], [x + h * .28, h * .585]]); } }, midden: (c, t, b, h) => { for (let x = h * .3; x < b; x += h * (.8 + t() * .9)) GROEI.rots(c, t, x, h * .66, h * (.12 + t() * .12)); }, boom: 'palm', maat: [.55, .8], dun: 1.5, struik: 'rots' },
  onderduister: { naam: 'De Underdark', lucht: ['#07060f', '#1d1838', '#3f3570'], zon: null, ver: '#4a4088', hier: '#0b0916', grond: ['#2a2248', '#07060f'], oog: '#ff8a6a', wat: 'spore', tint: '#8f7cf0', gloei: '#5fe0d0',
    achter: (c, t, b, h) => { for (let x = 0; x < b; x += h * (.14 + t() * .22)) { GROEI.druipsteen(c, t, x, h * .64, h * (.1 + t() * .24)); c.save(); c.translate(0, h * .05); c.scale(1, -1); GROEI.druipsteen(c, t, x + h * .08, h * .05, h * (.12 + t() * .28)); c.restore(); } heuvel(c, t, b, h, h * .64, h * .05, h * .5); }, midden: (c, t, b, h) => { heuvel(c, t, b, h, h * .69, h * .04, h * .5); for (let x = 0; x < b; x += h * (.12 + t() * .22)) GROEI.paddenstoel(c, t, x, h * .7, h * (.12 + t() * .2)); }, boom: 'pilaar', maat: [.62, .75], dun: 1.4, struik: 'zwam' },
};

/** Schildert alle lagen van een plek een keer. `b` en `h` in pixels, `breed` in beelden. */
export function schilder(naam, toeval, b, h, breed, plekken) {
  const P = PLEK[naam] || PLEK.woud, doek = (w) => { const d = document.createElement('canvas'); d.width = Math.ceil(w); d.height = Math.ceil(h); return d; }, t = toeval;
  const maat = GANG.map(g => b + b * (breed - 1) * g + 4);
  const lucht = doek(b), l = lucht.getContext('2d'), v = l.createLinearGradient(0, 0, 0, h * .68); P.lucht.forEach((k, i) => v.addColorStop([0, .55, 1][i], k)); l.fillStyle = v; l.fillRect(0, 0, b, h);
  if (['toendra', 'onderduister', 'bergen'].includes(naam)) { l.fillStyle = naam === 'onderduister' ? P.gloei : '#ffffff'; for (let i = 0; i < 90; i++) { l.globalAlpha = .15 + t() * .6; rond(l, t() * b, t() * h * .42, h * (.0012 + t() * .002)); } l.globalAlpha = 1; }
  if (P.zon) { const [x, y, r, k] = P.zon, g = l.createRadialGradient(x * b, y * h, 0, x * b, y * h, h * .55); g.addColorStop(0, `${k}cc`); g.addColorStop(.25, `${P.tint}66`); g.addColorStop(1, `${P.tint}00`); l.fillStyle = g; l.fillRect(0, 0, b, h); l.fillStyle = k; rond(l, x * b, y * h, r * h); }
  if (P.noorderlicht) { l.save(); l.globalCompositeOperation = 'lighter'; for (let i = 0; i < 90; i++) { const x = b * (i / 90), y = h * (.17 + .06 * Math.sin(i * .16) + .03 * Math.sin(i * .43)), g = l.createLinearGradient(0, y - h * .16, 0, y + h * .06); g.addColorStop(0, 'rgba(90,120,255,0)'); g.addColorStop(.6, `rgba(90,240,190,${(.1 + .12 * Math.abs(Math.sin(i * .5))).toFixed(2)})`); g.addColorStop(1, 'rgba(90,240,190,0)'); l.fillStyle = g; l.fillRect(x, y - h * .16, b / 90 + 1, h * .22); } l.restore(); }
  // Wolken: platte veeg, warm van onderen.
  if (naam !== 'onderduister') { l.fillStyle = P.lucht[2]; for (let i = 0; i < 9; i++) { const x = t() * b, y = h * (.08 + t() * .34), w = h * (.12 + t() * .2); l.globalAlpha = .1 + t() * .14; for (let j = 0; j < 6; j++) rond(l, x + (j - 2.5) * w * .32, y + (t() - .5) * h * .012, w * .3, h * (.008 + t() * .012)); } l.globalAlpha = 1; }
  const ver = doek(maat[0]), a = ver.getContext('2d'); if (P.zee) { const y = h * .585, g = a.createLinearGradient(0, y, 0, h * .7); g.addColorStop(0, '#6fb9bf'); g.addColorStop(1, '#2d7f92'); a.fillStyle = g; a.fillRect(0, y, maat[0], h); a.fillStyle = '#ffffff'; for (let i = 0; i < 120; i++) { a.globalAlpha = .12 + t() * .3; const q = y + (t() ** 1.6) * h * .11; a.fillRect(t() * maat[0], q, h * (.02 + t() * .07), Math.max(1, h * .0025)); } a.globalAlpha = 1; }
  a.fillStyle = P.ver; P.achter(a, t, maat[0], h);
  const mid = doek(maat[1]), m = mid.getContext('2d'); m.fillStyle = meng(P.ver, P.hier, .42); P.midden(m, t, maat[1], h);
  // Nevel tussen het midden en hier.
  { const g = m.createLinearGradient(0, h * .52, 0, h * .74); g.addColorStop(0, `${P.lucht[2]}00`); g.addColorStop(1, `${P.lucht[2]}${naam === 'onderduister' ? '40' : '70'}`); m.globalCompositeOperation = 'source-atop'; m.fillStyle = g; m.fillRect(0, 0, maat[1], h); m.globalCompositeOperation = 'source-over'; }
  const hier = doek(maat[2]), c = hier.getContext('2d'), rij = [], schuil = plekken.map(p => p.x * b);
  // Bomen staan tussen de schuilplekken, niet ervoor.
  for (let x = -h * .1; x < maat[2]; x += h * (.16 + t() * .2) * (P.dun || 1)) if (!schuil.some(q => Math.abs(q - x) < h * .17)) rij.push(x);
  rij.forEach((x, i) => { const diep = i % 3 ? 0 : 1; c.fillStyle = meng(P.ver, P.hier, diep ? .86 : .66); GROEI[P.boom](c, t, x, h * (diep ? .72 : .69), h * (P.maat[0] + t() * (P.maat[1] - P.maat[0]))); });
  const g = c.createLinearGradient(0, h * .66, 0, h); g.addColorStop(0, P.grond[0]); g.addColorStop(1, P.grond[1]); c.fillStyle = g; heuvel(c, t, maat[2], h, h * .7, h * .018, h * .5);
  // Water in het moeras, sprietjes elders.
  if (P.nat) { c.fillStyle = P.lucht[2]; for (let x = 0; x < maat[2]; x += h * (.2 + t() * .3)) { c.globalAlpha = .2 + t() * .16; rond(c, x, h * (.8 + t() * .14), h * (.1 + t() * .14), h * .012); } c.globalAlpha = 1; }
  c.strokeStyle = meng(P.grond[0], P.hier, .55); c.lineCap = 'round'; const sprieten = naam === 'toendra' || naam === 'woestijn' || naam === 'kust' ? 60 : 420;
  for (let i = 0; i < sprieten * breed / 2; i++) { const x = t() * maat[2], y = h * (.71 + t() * .25), s = h * (.012 + t() * .022) * (y / h); c.globalAlpha = .55; c.lineWidth = Math.max(.7, h * .002); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (t() - .5) * s, y - s); c.stroke(); } c.globalAlpha = 1;
  const kap = doek(maat[2]), k = kap.getContext('2d');
  // Wat voor je doelwit staat, met een randje licht van achteren.
  plekken.forEach((p, i) => { const x = p.x * b, y = h * (VLOER + p.y * .04 + .015), s = h * .2, was = [t(), t(), t()]; const eigen = () => { let z = (was[0] * 4294967296) >>> 0; return () => { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; }; };
    k.fillStyle = `${P.tint}`; k.globalAlpha = .5; k.save(); k.translate((P.zon ? Math.sign(P.zon[0] * b - b / 2) || 1 : 1) * h * .003, -h * .0035); STRUIK[P.struik](k, eigen(), x, y, s); k.restore(); k.globalAlpha = 1; k.fillStyle = P.wit ? meng(P.wit, P.hier, .12 + (i % 2) * .08) : meng(P.ver, P.hier, .88); STRUIK[P.struik](k, eigen(), x, y, s); });
  const voor = doek(maat[3]), f = voor.getContext('2d'); f.fillStyle = f.strokeStyle = meng(P.hier, '#000000', .45); for (let x = 0; x < maat[3]; x += h * (.5 + t() * .7)) { const z = P.struik === 'hoop' || P.struik === 'rots' ? 'rots' : P.struik; STRUIK[z](f, t, x, h * 1.03, h * (.26 + t() * .12)); }
  return { P, lucht, lagen: [ver, mid, hier, kap, voor], gang: [GANG[0], GANG[1], GANG[2], GANG[2], GANG[3]] };
}

// ── Wie er loopt ─────────────────────────────────────────────────────────────
// Welk lijf hoort bij deze naam? De dieren komen uit sporen.js (het veldboek kent ze al).
const LIJF_WOORDEN = [['paard', /unicorn|eenhoorn|pegasus|centaur|nightmare/i], ['beer', /\bboar|zwijn|\bpig|varken|\bbull|stier|bison|\box\b/i], ['draak', /dragon|draak|drake|wyvern|wyrm|chimera|manticore|griffon|griffioen/i], ['reus', /giant|reus|ogre|troll?\b|ettin|golem|cyclops|hill|titan|colossus|minotaur|owlbear|elemental/i], ['drab', /ooze|slime|slijm|pudding|gelatinous|jelly|cube|mimic/i], ['oog', /beholder|eye\b|spectator|flameskull|wisp|dwaallicht/i], ['geest', /ghost|spook|geest|spirit|wraith|spect(er|re)|shadow|schaduw|banshee|phantom|lich/i]];
const DIER = { hond: 'wolf', kat: 'kat', beer: 'beer', klein: 'klein', hand: 'reus', gespleten: 'hert', hoef: 'paard', rond: 'kolos', vogel: 'vogel', klauw: 'vogel', hagedis: 'hagedis', kikker: 'kikker', insect: 'spin', spin: 'spin', krab: 'spin', slang: 'slang', vin: 'slang', arm: 'spin' };
/** De soort silhouet; wie we niet herkennen loopt op
 * twee benen, want zo is een tegenstander meestal. Een Giant Spider is een spin, geen reus. */
export function lijfVan(naam) { const s = String(naam || ''), l = LIJF_WOORDEN.find(([, re]) => re.test(s)), d = DIER[woordVan(s)]; return l?.[0] === 'reus' && d ? d : l ? l[0] : d || 'mens'; }

// Een viervoeter is een rij maten. l: lengte, h: schofthoogte, d: dikte, nek en kop, st: staart.
// d: diepte van de borst, buik: hoeveel daarvan over is bij de lende, poot: dikte onderaan.
const VIER = {
  wolf: { l: .46, h: .27, d: .115, buik: .55, nek: [.11, .1], kop: [.07, .05], snuit: .1, oor: .055, st: [.25, .13, .07], poot: .017, kraag: .035 }, kat: { l: .5, h: .25, d: .1, buik: .75, nek: [.1, .05], kop: [.066, .055], snuit: .035, oor: .03, st: [.36, -.04, .026], poot: .022 },
  beer: { l: .46, h: .27, d: .18, buik: .95, nek: [.13, .02], kop: [.085, .072], snuit: .085, oor: .03, st: [.03, .02, .03], poot: .038, bult: .05 }, klein: { l: .2, h: .075, d: .07, buik: 1.1, nek: [.07, -.005], kop: [.045, .034], snuit: .045, oor: .03, st: [.22, .03, .011], poot: .01 },
  hert: { l: .42, h: .33, d: .1, buik: .7, nek: [.12, .21], kop: [.052, .038], snuit: .075, oor: .045, st: [.05, .03, .035], poot: .012, gewei: true }, paard: { l: .48, h: .35, d: .125, buik: .85, nek: [.17, .2], kop: [.06, .045], snuit: .12, oor: .04, st: [.12, .26, .05], poot: .018, manen: true },
  kolos: { l: .52, h: .32, d: .22, buik: 1, nek: [.17, .06], kop: [.12, .12], snuit: 0, oor: 0, st: [.07, .2, .018], poot: .062, slurf: true }, hagedis: { l: .5, h: .075, d: .08, buik: .95, nek: [.12, .015], kop: [.085, .036], snuit: .12, oor: 0, st: [.5, .05, .06], poot: .022 }, kikker: { l: .15, h: .075, d: .12, buik: 1, nek: [.07, .06], kop: [.08, .06], snuit: .02, oor: 0, st: [.01, 0, .01], poot: .02 },
};
/**
 * Het silhouet, met zijn voeten op (0, 0), kijkend naar rechts, op een schaal waar een
 * mens .52 hoog is. `t` is de tijd, `loopt` tussen 0 en 1. Geeft terug waar de ogen
 * zitten en waar je hem raakt.
 */
export function lijf(c, soort, t, loopt, kleur, oog) {
  const gang = t * (soort === 'klein' ? 17 : 9), z = Math.sin(gang) * loopt, deint = Math.abs(Math.cos(gang)) * .012 * loopt + Math.sin(t * 1.7) * .004; c.fillStyle = c.strokeStyle = kleur; c.lineCap = c.lineJoin = 'round';
  const been = (x, y, h, w, k) => { const v = Math.sin(gang + k) * loopt * h * .42, op = Math.max(0, Math.cos(gang + k)) * loopt * h * .16; c.lineWidth = w; c.beginPath(); c.moveTo(x, -y); c.quadraticCurveTo(x + v * .2 - h * .06, -h * .5 - op, x + v, -op - w * .3); c.stroke(); c.beginPath(); c.moveTo(x + v - w * .2, -op - w * .3); c.lineTo(x + v + w * .9, -op - w * .3); c.stroke(); };
  let ogen = [], hart = [0, -.3]; const punt = (x, y, r = .012) => ogen.push([x, y, r]);
  if (VIER[soort]) {
    const q = VIER[soort], y = q.h + q.d * .5 + deint, x0 = -q.l / 2, x1 = q.l / 2, d = q.d, bu = d * q.buik, w = q.poot;
    // Een poot is een dij die smaller wordt tot de hak, dan het middenbeen, dan de voet. Achter knikt de hak naar achteren.
    const poot = (x, dij, achter, k) => { const v = Math.sin(gang + k) * loopt * q.h * .5, op = Math.max(0, Math.cos(gang + k)) * loopt * q.h * .2, hy = -q.h * (achter ? .42 : .5) - op * .5, hx = x + v * .55 - (achter ? q.h * .16 : -q.h * .02), vx = x + v, vy = -op, kx = x + v * .3 + (achter ? q.h * .1 : 0), ky = -q.h * .86;
      c.beginPath(); c.moveTo(x - dij, -y); c.quadraticCurveTo(kx - dij * .8, ky, hx - w * .75, hy); c.lineTo(vx - w * .7, vy); c.lineTo(vx + w * 2, vy); c.lineTo(vx + w * 1.5, vy - w * 1.1); c.lineTo(vx + w * .55, vy - w * 1.5); c.lineTo(hx + w * .75, hy); c.quadraticCurveTo(kx + dij * .75, ky, x + dij, -y); c.closePath(); c.fill(); };
    c.save(); c.globalAlpha *= .82; poot(x0 + d * .75, d * .5, true, Math.PI); poot(x1 - d * .1, d * .36, false, 4.4); c.restore(); poot(x0 + d * .35, d * .55, true, 0); poot(x1 - d * .45, d * .4, false, 2.2);
    // Romp: billen, een holle lende, een diepe borst.
    c.beginPath(); c.moveTo(x0 - d * .2, -y + d * .1); c.bezierCurveTo(x0 - d * .15, -y - d * .62, x0 + q.l * .3, -y - d * .5, x0 + q.l * .45, -y - d * .46 - (q.bult || 0) * .4); c.bezierCurveTo(x1 - q.l * .2, -y - d * .56 - (q.bult || 0) * 1.6, x1 + d * .1, -y - d * .66 - (q.bult || 0), x1 + d * .5, -y - d * .2); c.bezierCurveTo(x1 + d * .5, -y + d * .55, x1 - d * .2, -y + d * .66, x1 - q.l * .25, -y + d * .55); c.bezierCurveTo(x0 + q.l * .5, -y + bu * .62, x0 + q.l * .3, -y + bu * .34, x0 + d * .3, -y + d * .5); c.quadraticCurveTo(x0 - d * .2, -y + d * .5, x0 - d * .2, -y + d * .1); c.fill();
    const kx = x1 + q.nek[0], ky = -y - q.nek[1] - (1 - loopt) * .02, r = q.kop[1];
    c.beginPath(); c.moveTo(x1 - q.l * .22, -y - d * .5 - (q.bult || 0)); c.quadraticCurveTo(x1 + q.nek[0] * .25, -y - q.nek[1] * .75 - d * .45, kx - r * .5, ky - r * .8); c.lineTo(kx + r * .4, ky + r * .8); c.quadraticCurveTo(x1 + q.nek[0] * .6, -y + d * .05, x1 + d * .42, -y + d * .3); c.closePath(); c.fill();
    if (q.kraag) for (let i = 0; i < 6; i++) { const f = i / 5, a = x1 - q.l * .16 + (kx - x1 + q.l * .1) * f, e = -y - d * .52 + (ky - r * .7 + y + d * .52) * f; vorm(c, [[a, e + .02], [a - q.kraag, e - q.kraag * .5], [a + .03, e]]); }
    // Kop met voorhoofd, snuit en kaak.
    const sx = kx + q.kop[0] * .7 + q.snuit; rond(c, kx, ky, q.kop[0], r, .12); if (q.snuit) { c.beginPath(); c.moveTo(kx + q.kop[0] * .15, ky - r * .9); c.quadraticCurveTo(kx + q.kop[0] * .8, ky - r * .45, sx, ky + r * .02); c.quadraticCurveTo(sx + r * .22, ky + r * .32, sx - r * .1, ky + r * .55); c.lineTo(kx + q.kop[0] * .9, ky + r * .72); c.lineTo(kx - r * .2, ky + r * .95); c.fill(); }
    if (q.oor) for (const k of [0, .038]) vorm(c, [[kx - q.kop[0] * .6 + k, ky - r * .6], [kx - q.kop[0] * .5 + k, ky - r - q.oor], [kx + q.kop[0] * .15 + k, ky - r * .8]]);
    // Staart: dik in het midden, spits aan het eind.
    { const a = x0 - q.st[0], e = -y + q.st[1] + z * .03, m = q.st[2]; c.beginPath(); c.moveTo(x0 + d * .1, -y - d * .35); c.quadraticCurveTo(x0 - q.st[0] * .5, -y - m * .6 + q.st[1] * .2, a, e); c.quadraticCurveTo(x0 - q.st[0] * .4, -y + m * 1.1 + q.st[1] * .55, x0 + d * .1, -y + d * .12); c.fill(); }
    if (q.gewei) { c.lineWidth = .013; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(kx - .01, ky - .03); c.quadraticCurveTo(kx - .1 + k * .03, ky - .12, kx - .05 + k * .06, ky - .27); for (const [f, l, u] of [[.1, .075, .05], [.17, .085, .06], [.23, .06, .05]]) { const m = kx - .055 + k * f * .16; c.moveTo(m, ky - f); c.quadraticCurveTo(m + u, ky - f - .01, m + u + .01, ky - f - l); } c.stroke(); } }
    if (q.manen) for (let i = 0; i < 8; i++) { const f = i / 7, a = x1 - .06 + (kx - x1 + .05) * f, e = -y - d * .55 + (ky - r + y + d * .5) * f; vorm(c, [[a + .03, e + .01], [a - .035, e + .015 + z * .01], [a - .01, e + .07]]); }
    if (q.slurf) { rond(c, kx - .05, ky + .03, .075, .11, .2); c.beginPath(); c.moveTo(kx + .06, ky - .07); c.quadraticCurveTo(kx + .2, ky + .05, kx + .15 + z * .03, ky + .33); c.lineTo(kx + .115 + z * .03, ky + .33); c.quadraticCurveTo(kx + .12, ky + .14, kx + .03, ky + .1); c.fill(); }
    punt(kx + q.kop[0] * .5, ky - r * .25, soort === 'klein' ? .008 : .011); hart = [0, -y];
  } else if (soort === 'spin') {
    c.lineWidth = .02; for (let i = 0; i < 8; i++) { const k = i < 4 ? -1 : 1, f = (i % 4 - 1.5) * .11, v = Math.sin(gang * 1.4 + i * 1.7) * loopt * .04; c.beginPath(); c.moveTo(f * .5, -.17); c.lineTo(f * 1.5 + k * .13, -.32 - (i % 2) * .05); c.lineTo(f * 2.1 + k * .24 + v, 0); c.stroke(); } rond(c, -.12, -.2 - deint, .15, .12); rond(c, .07, -.17 - deint, .09, .07); for (const [x, y] of [[.11, -.2], [.135, -.185], [.12, -.165]]) punt(x, y, .008); hart = [-.08, -.2];
  } else if (soort === 'slang') {
    c.lineWidth = .07; c.beginPath(); for (let i = 0; i <= 30; i++) { const f = i / 30, x = -.5 + f * .75, y = -.045 - Math.max(0, f - .72) * 1.1 + Math.sin(f * 13 - gang * .8) * .02 * (1 - f); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); rond(c, .3, -.375, .075, .042, .1); punt(.33, -.385, .01); hart = [.1, -.1];
  } else if (soort === 'vogel') {
    const f = Math.sin(t * (loopt ? 14 : 1.4)) * (loopt ? .22 : .015), y = -.24 - loopt * .16; if (!loopt) { c.lineWidth = .014; for (const x of [-.02, .03]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + .01, 0); c.lineTo(x + .05, 0); c.stroke(); } } rond(c, 0, y, .15, .075, -.35); rond(c, .15, y - .1, .055); vorm(c, [[.19, y - .125], [.28, y - .08], [.19, y - .075]]); vorm(c, [[-.1, y], [-.32, y + .1], [-.27, y + .02], [-.33, y - .01]]);
    vorm(c, loopt ? [[.08, y - .03], [.03, y - .22 - f], [-.14, y - .4 - f * 1.6], [-.1, y - .27 - f], [-.19, y - .29 - f], [-.13, y - .17 - f * .6], [-.21, y - .15 - f * .4], [-.12, y]] : [[.08, y - .03], [-.24, y + .06], [-.08, y + .07]]); punt(.165, y - .11, .01); hart = [0, y];
  } else if (soort === 'draak') {
    for (const [x, k] of [[-.2, 0], [.14, 2.2], [-.12, Math.PI], [.2, 4.4]]) been(x, .3, .3, .05, k); c.beginPath(); c.moveTo(-.7, -.12 + z * .03); c.quadraticCurveTo(-.45, -.2, -.28, -.36); c.quadraticCurveTo(0, -.5, .24, -.42); c.quadraticCurveTo(.4, -.62, .36, -.7); c.lineTo(.46, -.74); c.lineTo(.66, -.64); c.lineTo(.64, -.6); c.lineTo(.48, -.6); c.quadraticCurveTo(.5, -.4, .26, -.24); c.quadraticCurveTo(0, -.16, -.24, -.24); c.quadraticCurveTo(-.5, -.14, -.7, -.12); c.fill();
    const f = Math.sin(t * 2.4) * .05 + loopt * z * .06; for (const [k, a] of [[-.06, .55], [0, 1]]) { c.save(); c.globalAlpha *= a; vorm(c, [[.1 + k, -.42], [-.02 + k, -.92 - f], [.06 + k, -.96 - f], [-.16 + k, -.8 - f * .6], [-.3 + k, -.82 - f * .5], [-.34 + k, -.62], [-.46 + k, -.58], [-.22 + k, -.38]]); c.restore(); } vorm(c, [[.4, -.72], [.3, -.86], [.45, -.75]]); punt(.49, -.67, .014); hart = [0, -.34];
  } else if (soort === 'drab') {
    const p = Math.sin(t * 2.3) * .03; c.beginPath(); c.moveTo(-.34 - p, 0); c.bezierCurveTo(-.36, -.2, -.22 + p, -.4 - p, 0, -.38 - p); c.bezierCurveTo(.2, -.42 + p, .36 + p, -.2, .34 + p, 0); c.fill(); for (const [x, y] of [[-.28, .02], [.05, .025], [.27, .02]]) rond(c, x, y - .01, .09, .025); punt(.06, -.26, .022); punt(.17, -.21, .014); punt(-.05, -.2, .01); hart = [0, -.2];
  } else if (soort === 'oog') {
    const y = -.42 + Math.sin(t * 1.6) * .02; rond(c, 0, y, .22); c.lineWidth = .022; for (let i = 0; i < 7; i++) { const h = -Math.PI / 2 + (i - 3) * .42, x = Math.cos(h + Math.sin(t * 1.3 + i) * .1); c.beginPath(); c.moveTo(Math.cos(h) * .2, y + Math.sin(h) * .2); c.quadraticCurveTo(x * .3, y + Math.sin(h) * .26, x * .34, y + Math.sin(h) * .36); c.stroke(); rond(c, x * .34, y + Math.sin(h) * .37, .025); } punt(.05, y - .01, .065); hart = [0, y];
  } else if (soort === 'geest') {
    const y = Math.sin(t * 1.5) * .02; c.beginPath(); c.moveTo(0, -.68 + y); c.bezierCurveTo(.13, -.68 + y, .13, -.5 + y, .11, -.46 + y); c.bezierCurveTo(.26, -.36, .2, -.12, .16, 0); for (let i = 0; i <= 6; i++) c.lineTo(.16 - i * .06, (i % 2 ? -.09 : .02) + Math.sin(t * 3 + i) * .018 + y); c.bezierCurveTo(-.2, -.16, -.25, -.36, -.11, -.46 + y); c.bezierCurveTo(-.13, -.5 + y, -.13, -.68 + y, 0, -.68 + y); c.fill(); punt(.015, -.57 + y, .015); punt(.07, -.57 + y, .015); hart = [0, -.36];
  } else {
    const r = soort === 'reus' ? 1.62 : 1, w = r > 1 ? 1.25 : 1; c.save(); c.scale(r * w, r); const y = deint; for (const k of [0, Math.PI]) been(-.01 + (k ? -1 : 1) * .032 * (1 - loopt), .22, .24, .05, k);
    // Een mantel met een kap; een reus loopt zonder, met een knuppel.
    if (r === 1) { c.beginPath(); c.moveTo(-.005, -.535 - y); c.bezierCurveTo(.075, -.535 - y, .085, -.45 - y, .06, -.41 - y); c.bezierCurveTo(.12, -.36, .1, -.2, .09 + z * .02, -.09); c.lineTo(.02, -.115); c.lineTo(-.06, -.08); c.lineTo(-.13 - z * .035 - loopt * .03, -.1); c.bezierCurveTo(-.11, -.25, -.12, -.38, -.06, -.42 - y); c.bezierCurveTo(-.09, -.48 - y, -.07, -.535 - y, -.005, -.535 - y); c.fill(); c.lineWidth = .014; c.beginPath(); c.moveTo(.1, -.3 - y); c.lineTo(.17, -.02 - y); c.moveTo(.1, -.3 - y); c.lineTo(.06, -.5 - y - .06); c.stroke(); punt(.022, -.468 - y, .008); punt(.047, -.468 - y, .008); }
    else { c.beginPath(); c.moveTo(-.1, -.38 - y); c.bezierCurveTo(-.05, -.46, .07, -.46, .11, -.38 - y); c.lineTo(.085, -.17); c.lineTo(-.08, -.17); c.fill(); rond(c, .035, -.455 - y, .045, .05); c.lineWidth = .045; c.beginPath(); c.moveTo(-.08, -.36 - y); c.lineTo(-.12 - z * .04, -.2 - y); c.moveTo(.09, -.36 - y); c.lineTo(.15 + z * .02, -.24 - y); c.stroke(); c.lineWidth = .04; c.beginPath(); c.moveTo(.15 + z * .02, -.23 - y); c.lineTo(.2, -.42 - y); c.stroke(); rond(c, .205, -.45 - y, .032, .06, .3); punt(.045, -.465 - y, .007); punt(.066, -.463 - y, .007); }
    c.restore(); ogen = ogen.map(([x, q, s]) => [x * r * w, q * r, s * r]); hart = [0, -.3 * r];
  }
  if (oog) { c.save(); c.fillStyle = oog; c.shadowColor = oog; c.shadowBlur = 14; for (const [x, y, s] of ogen) rond(c, x, y, s, s * .8); c.restore(); }
  return { ogen, hart };
}
/** Een afdruk in het landschap, plat op de grond, met de tenen naar rechts. */
export function afdruk(c, soort, r) {
  if (['spin', 'slang'].includes(soort)) { rond(c, 0, 0, r * .34, r * .2); return; } if (['drab', 'geest', 'oog'].includes(soort)) { rond(c, 0, 0, r * 1.1, r * .4); return; }
  if (['hert', 'paard'].includes(soort)) { for (const k of [-1, 1]) rond(c, 0, k * r * .24, r * .6, r * .2, k * .12); return; }
  if (['vogel', 'kikker', 'draak'].includes(soort)) { c.strokeStyle = c.fillStyle; c.lineWidth = r * .2; c.lineCap = 'round'; c.beginPath(); for (const h of [-.5, 0, .5]) { c.moveTo(-r * .3, 0); c.lineTo(Math.cos(h) * r, Math.sin(h) * r); } c.moveTo(-r * .3, 0); c.lineTo(-r * .8, 0); c.stroke(); return; }
  if (['mens', 'reus'].includes(soort)) { rond(c, r * .3, 0, r * .6, r * .32); rond(c, -r * .62, 0, r * .26, r * .25); return; }
  rond(c, -r * .15, 0, r * .42, r * .44); for (const h of [-.85, -.3, .3, .85]) rond(c, Math.cos(h) * r * .72, Math.sin(h) * r * .72, r * .22, r * .17, h);
}
