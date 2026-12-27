// ════════════════════════════════════════════════════════════════════════════
//  NATUUR — mos, modder en vocht voor het veldboek
// ════════════════════════════════════════════════════════════════════════════
// Een boek dat maanden in een rugzak door het bos ging is niet schoon. Dit
// bestand schildert de vlekken: op een canvas, één keer, en daarna zijn het
// gewone achtergrondplaatjes. Zo kost een bladzijde die omslaat niets extra,
// ook niet als er zeven kopieën van liggen.
//
// Mos is geen groene vlek maar duizenden plukjes, donker onderop en licht aan de
// punt. Modder heeft een rand: daar droogt hij het laatst en blijft het meeste
// liggen. Die twee dingen doen meer dan welke kleur ook.
import { reeks } from './sigil.js?v=4';

import { cirkel, was } from './cirkels.js?v=1';
const TAU = Math.PI * 2;
/** Een ruwe cirkel: de straal in elke richting, met een paar golven eroverheen. */
export function rand(los, ruw = .25) {
  const g = [2, 3, 5, 8, 13].map((n, i) => [n, los() * TAU, ruw / (1 + i * .7)]);
  return (h) => 1 + g.reduce((s, [n, f, a]) => s + Math.sin(h * n + f) * a * .5, 0);
}
const pad = (ctx, x, y, r, vorm, plat = 1) => {
  ctx.beginPath();
  for (let i = 0; i <= 90; i++) { const h = i / 90 * TAU, s = r * vorm(h); ctx.lineTo(x + Math.cos(h) * s, y + Math.sin(h) * s * plat); }
  ctx.closePath();
};

/** Een kussen mos rond (x, y). Hoe verder van het midden, hoe ijler. */
export function mos(ctx, los, x, y, r, { dicht = 1, plat = 1 } = {}) {
  const vorm = rand(los, .5), n = Math.round(r * r * .24 * dicht);
  // Eerst de schaduw waar het kussen op ligt, dan van donker naar licht.
  ctx.save(); ctx.filter = `blur(${r * .06}px)`; ctx.fillStyle = 'rgba(28, 36, 8, .72)'; pad(ctx, x + r * .03, y + r * .05, r * .82, vorm, plat); ctx.fill(); ctx.restore();
  for (let i = 0; i < n; i++) {
    const laag = i / n, h = los() * TAU, d = Math.sqrt(los()) * (1 - laag * .12), s = r * vorm(h) * d;
    if (d > .62 && los() < (d - .62) * 2.1) continue;
    const px = x + Math.cos(h) * s, py = y + Math.sin(h) * s * plat, maat = 1.6 + los() * 2.8;
    // Het licht komt van linksboven: daar mag een plukje geler zijn.
    const zon = (-(Math.cos(h) + Math.sin(h)) * d + 1) * 5;
    ctx.strokeStyle = `hsl(${70 + los() * 18 - laag * 6} ${30 + los() * 18}% ${10 + laag * 19 + zon + los() * 6}%)`;
    ctx.lineWidth = .7 + los() * .8; ctx.beginPath();
    for (let k = 0, m = 5 + (los() * 3 | 0); k < m; k++) { const g = k / m * TAU + los(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(g) * maat, py + Math.sin(g) * maat); }
    ctx.stroke();
  }
  // Een paar sporenkapsels op hun steeltje.
  ctx.lineCap = 'round';
  for (let i = 0; i < r / 9; i++) {
    const h = los() * TAU, d = los() * .75, s = r * vorm(h) * d, px = x + Math.cos(h) * s, py = y + Math.sin(h) * s * plat, l = 7 + los() * 7, k = (los() - .5) * 6;
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px, py - l * .6, px + k, py - l); ctx.stroke();
    ctx.fillStyle = '#a8682c'; ctx.beginPath(); ctx.ellipse(px + k, py - l - 1.500, 1.300, 2.300, k * .1, 0, TAU); ctx.fill();
  }
}

/** Opgespatte modder: een klodder met een donkere rand, en wat ervan wegvloog. */
export function modder(ctx, los, x, y, r, { spat = 1, kracht = .5 } = {}) {
  const vlek = (a, b, s, ruw, k) => {
    const vorm = rand(los, ruw);
    if (s < 9) { pad(ctx, a, b, s, vorm, .85); ctx.fillStyle = `rgba(92, 62, 28, ${k})`; ctx.fill(); return; }
    // Een grote klodder droogt in lagen op: elke laag net iets anders van vorm.
    for (let i = 0; i < 9; i++) {
      const eigen = rand(los, .13), f = 1.06 - i * .045; pad(ctx, a, b, s * f, h => vorm(h) * eigen(h), .85);
      ctx.fillStyle = `rgba(${98 + i * 5}, ${66 + i * 5}, ${30 + i * 4}, ${k * .3})`; ctx.fill();
      if (i < 3) { ctx.strokeStyle = `rgba(62, 38, 12, ${k * .5})`; ctx.lineWidth = .8; ctx.stroke(); }
    }
    for (let i = 0; i < s * 5; i++) { const h = los() * TAU, d = s * vorm(h) * Math.sqrt(los()) * .95; ctx.fillStyle = `rgba(${los() < .6 ? '58, 34, 10' : '170, 134, 88'}, ${k * .6 * los()})`; ctx.fillRect(a + Math.cos(h) * d, b + Math.sin(h) * d * .85, 1 + los() * 1.6, 1 + los()); }
  };
  vlek(x, y, r, .42, kracht);
  const kant = los() * TAU;
  for (let i = 0; i < 26 * spat; i++) {
    const h = kant + (los() - .5) * 3.4, d = r * (1.05 + los() ** 1.8 * 2.6), s = r * (.03 + los() ** 3 * .17), a = x + Math.cos(h) * d, b = y + Math.sin(h) * d;
    // Een spat rekt uit in de richting waarin hij vloog.
    ctx.save(); ctx.translate(a, b); ctx.rotate(h); ctx.scale(1 + los() * 1.3, 1); vlek(0, 0, s, .2, kracht * (.7 + los() * .4)); ctx.restore();
  }
}

/** Een natte kring: hier stond een beker, of een kikker. */
export function kring(ctx, los, x, y, r) {
  const vorm = rand(los, .05);
  for (const [f, w, a] of [[1, 3.2, .16], [.965, 1.2, .24], [1.03, .8, .12]]) { pad(ctx, x, y, r * f, vorm); ctx.strokeStyle = `rgba(92, 72, 30, ${a})`; ctx.lineWidth = w; ctx.stroke(); }
  pad(ctx, x, y, r, vorm); ctx.fillStyle = 'rgba(120, 100, 48, .06)'; ctx.fill();
}

/** Een modderige duim: wie dit boek vasthield had geen schone handen. */
export function duim(ctx, los, x, y, r, draai = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(draai); ctx.scale(1, 1.32);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.fillStyle = 'rgba(112, 80, 42, .13)'; ctx.fillRect(-r, -r, r * 2, r * 2);
  for (let i = 1; i < 11; i++) {
    const s = i * r / 9.500, f = los() * TAU; ctx.beginPath();
    for (let k = 0; k <= 60; k++) { const h = k / 60 * TAU, q = s * (1 + Math.sin(h * 2 + f * .2) * .07); ctx.lineTo(Math.cos(h) * q, Math.sin(h) * q + s * .22); }
    ctx.setLineDash([4 + los() * 16, 1 + los() * 3, 12 + los() * 20, 2 + los() * 4]);
    ctx.strokeStyle = `rgba(78, 50, 20, ${.26 + los() * .16})`; ctx.lineWidth = r * .052; ctx.stroke();
  }
  ctx.restore();
}

/** Een geperst varenblad. */
export function varen(ctx, los, x, y, lang, draai) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(draai); ctx.lineCap = 'round';
  const buig = (t) => [Math.sin(t * 1.5) * lang * .12, -t * lang];
  for (let i = 0; i < 34; i++) for (const k of [-1, 1]) {
    const t = .1 + i / 34 * .88, [a, b] = buig(t), l = lang * .27 * Math.sin(Math.min(1, t * 1.7 + .12) * Math.PI * .5) * (1 - t) ** .8 * 1.35 + 2;
    ctx.fillStyle = `hsl(${68 + los() * 16} ${28 + los() * 12}% ${27 + los() * 10}% / .82)`;
    ctx.save(); ctx.translate(a, b); ctx.rotate(k * (1.12 - t * .35) + t * .12); ctx.beginPath(); ctx.moveTo(0, 0);
    for (let q = 1; q <= 7; q++) ctx.quadraticCurveTo(lang * .017 * (1.15 - q / 8), -l * (q - .4) / 7, lang * .006, -l * q / 7);
    for (let q = 7; q >= 1; q--) ctx.quadraticCurveTo(-lang * .017 * (1.15 - q / 8), -l * (q - .4) / 7, -lang * .004, -l * (q - 1) / 7);
    ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = 'rgba(72, 66, 26, .9)'; ctx.lineWidth = lang * .008; ctx.beginPath();
  for (let i = 0; i <= 20; i++) ctx.lineTo(...buig(i / 20)); ctx.stroke(); ctx.restore();
}

/** De rand van een aquarel: waar de verf ophield, en waar het papier hem nog net pakte. */
function verfrand(ctx, los, b, h) {
  const beeld = ctx.createImageData(b, h), golf = Array.from({ length: 4 }, () => [3, 7, 15, 31].map(n => [n, los() * TAU, 1 / n]));
  const uit = (k, t) => golf[k].reduce((s, [n, f, a]) => s + Math.sin(t * n * 2.2 + f) * a, 0) * 16;
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const d = Math.min(x - 9 - uit(0, y / h), b - x - 9 - uit(1, y / h), y - 9 - uit(2, x / b), h - y - 9 - uit(3, x / b)) + (los() - .5) * 3.2;
    beeld.data[(y * b + x) * 4 + 3] = d <= 0 ? 0 : d > 5 ? 255 : 95 + d * 32;
  }
  ctx.putImageData(beeld, 0, 0);
}

// Elk plaatje heet naar de css-variabele waar het in terechtkomt.
const PLATEN = {
  'mos-hoek': [330, 270, (c, l) => { mos(c, l, 78, 214, 74, { plat: .8 }); mos(c, l, 176, 236, 40, { plat: .7 }); mos(c, l, 34, 128, 40); mos(c, l, 246, 246, 19, { plat: .7 }); }],
  'mos-rand': [300, 200, (c, l) => { mos(c, l, 214, 58, 56, { plat: .75 }); mos(c, l, 262, 122, 34); mos(c, l, 136, 34, 26, { plat: .7 }); mos(c, l, 84, 28, 12); }],
  spat: [320, 300, (c, l) => modder(c, l, 190, 120, 34)],
  klodder: [300, 260, (c, l) => { modder(c, l, 90, 170, 25, { kracht: .42 }); duim(c, l, 214, 84, 27, .5); }],
  kring: [240, 240, (c, l) => { kring(c, l, 120, 120, 84); modder(c, l, 190, 190, 7, { kracht: .4 }); }],
  varen: [220, 330, (c, l) => varen(c, l, 78, 322, 300, .22)],
  verf: [300, 300, (c, l) => verfrand(c, l, 300, 300)],
};
let _klaar = null, _wie = null;
const DEEL = { 'mos-hoek': 'hoek', 'mos-rand': 'rand', varen: 'plant', spat: 'spat' };
/** Schilder alles en zet het als `--n-<naam>` op `el`. Eén keer per Circle: daarna staat het klaar. */
export function schilder(el, sub = '') {
  const o = cirkel(sub), wie = o ? String(o.re || o.naam) : ''; if (_klaar && wie === _wie) return _klaar;
  const eerst = !_klaar; _wie = wie;
  if (o?.inkt) el.style.setProperty('--vb-inkt', o.inkt); else el.style.removeProperty('--vb-inkt');
  if (o?.grond) { el.style.setProperty('--vb-grond', `rgba(${o.grond[0]}, .94)`); el.style.setProperty('--vb-diep', `rgba(${o.grond[1]}, .97)`); } else for (const v of ['--vb-grond', '--vb-diep']) el.style.removeProperty(v);
  // De verfrand en de kring van je beker zijn voor iedereen gelijk.
  _klaar = Promise.all(Object.entries(PLATEN).filter(([naam]) => eerst || DEEL[naam] || naam === 'klodder').map(([naam, [b, h, f]]) => new Promise(ok => {
    const c = document.createElement('canvas'), s = naam === 'verf' ? 1 : 1.5; c.width = b * s; c.height = h * s;
    const ctx = c.getContext('2d'), eigen = o?.[DEEL[naam]]; ctx.scale(s, s); (eigen || f)(ctx, reeks(naam)); if (!eigen && o?.was && naam !== 'verf' && naam !== 'kring') was(ctx, ...o.was);
    c.toBlob(blob => { if (blob && _wie === wie) el.style.setProperty(`--n-${naam}`, `url(${URL.createObjectURL(blob)})`); ok(); });
  })));
  return _klaar;
}
