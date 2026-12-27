// ════════════════════════════════════════════════════════════════════════════
//  HET PENSEEL: inkt op een canvas
// ════════════════════════════════════════════════════════════════════════════
// Een penseel is een bosje haren. Elke haar laat zijn eigen dunne lijn na en
// raakt op zijn eigen moment leeg, en dat is het hele geheim: aan het begin van
// een haal lopen de haren in elkaar over tot een zwarte veeg, tegen het eind
// vallen er een paar weg en zie je het papier ertussen ("vliegend wit").
//
// De figuur is van dezelfde halen gemaakt: elk been, elke arm één streek.
import { reeks } from './sigil.js?v=4';

export const INKT = '#17130f', ROOD = '#a8281c';
const knip = (x) => Math.max(0, Math.min(1, x));
const lengte = (p) => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return l; };

/** Een vloeiende lijn door een paar punten (Catmull-Rom), in gelijke stappen. */
export function vloei(p, stap = 6) {
  if (p.length < 3) p = p.length === 2 ? [p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], p[1]] : p;
  const ruw = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    for (let s = 0; s < 12; s++) { const t = s / 12, u = t * t, v = u * t; ruw.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); }
  }
  ruw.push(p[p.length - 1]);
  const l = lengte(ruw), totaal = l[l.length - 1], n = Math.max(2, Math.round(totaal / stap)), uit = []; let j = 1;
  for (let i = 0; i <= n; i++) { const wil = totaal * i / n; while (j < l.length - 1 && l[j] < wil) j++; const d = l[j] - l[j - 1] || 1, f = knip((wil - l[j - 1]) / d); uit.push([ruw[j - 1][0] + (ruw[j][0] - ruw[j - 1][0]) * f, ruw[j - 1][1] + (ruw[j][1] - ruw[j - 1][1]) * f]); }
  return uit;
}

// Hoe dik de haal is op plek `t` (0 is het begin): neerzetten, trekken, oplichten.
const DRUK = {
  haal: (t) => Math.min(1, .45 + t * 7) * Math.min(1, .22 + (1 - t) * 2.4),
  vol:  (t) => Math.min(1, .6 + t * 5) * Math.min(1, .55 + (1 - t) * 3),
  pijp: (t) => .62 + .62 * t,      // een broekspijp: smal bij de heup, wijd bij de voet
  spits: (t) => 1.05 - .72 * t,
};
/**
 * Een streek langs `p`. `tot` is hoe ver hij al getrokken is, `droog` hoe vroeg de
 * haren leegraken (0 is een kletsnat penseel). Dezelfde `zaad` geeft dezelfde haren.
 */
export function haal(ctx, p, { dikte = 14, kleur = INKT, droog = .5, tot = 1, druk = 'haal', zaad = 'x', alpha = 1 } = {}) {
  const n = Math.max(2, Math.round((p.length - 1) * tot) + 1); if (p.length < 2 || tot <= 0) return;
  const r = reeks(zaad), haren = Math.max(5, Math.min(26, Math.round(dikte * .9))), vorm = DRUK[druk] || DRUK.haal;
  const dwars = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
  ctx.save(); ctx.strokeStyle = kleur; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha *= alpha; ctx.lineWidth = Math.max(.9, dikte / haren * 2.3);
  for (let h = 0; h < haren; h++) {
    const u = haren === 1 ? 0 : h / (haren - 1) * 2 - 1, inkt = 1 - droog * r() * (.35 + .65 * Math.abs(u)) * 1.35, start = r() * .022, golf = r() * 6, eind = Math.min(n, Math.ceil(p.length * inkt)); let aan = false;
    ctx.beginPath();
    for (let i = Math.floor(start * p.length); i < eind; i++) {
      const t = i / (p.length - 1), w = dikte / 2 * vorm(t) * u + Math.sin(golf + i * .35) * dikte * .025, x = p[i][0] + dwars[i][0] * w, y = p[i][1] + dwars[i][1] * w;
      if (aan) ctx.lineTo(x, y); else { ctx.moveTo(x, y); aan = true; }
    }
    ctx.stroke();
  }
  ctx.restore();
}
/** Een spat: een vlek met druppels eromheen, in de richting `hoek` weggeslagen. */
export function spat(ctx, x, y, { maat = 16, hoek = 0, zaad = 'v', kleur = INKT, groei = 1, alpha = 1 } = {}) {
  const r = reeks(zaad), g = 1 - (1 - knip(groei)) ** 3; if (g <= 0) return;
  ctx.save(); ctx.fillStyle = kleur; ctx.globalAlpha *= alpha; ctx.beginPath();
  for (let i = 0; i <= 14; i++) { const h = i / 14 * Math.PI * 2, s = maat * g * (.6 + .4 * r()) * .7; if (i) ctx.lineTo(x + s * Math.cos(h), y + s * Math.sin(h)); else ctx.moveTo(x + s, y); }
  ctx.fill();
  for (let i = 0; i < 16; i++) { const h = hoek + (r() - .5) * 2.3, s = maat * g * (1 + r() * 3.4), d = maat * .2 * (1 - i / 22) * (.4 + r()); ctx.beginPath(); ctx.ellipse(x + s * Math.cos(h), y + s * Math.sin(h), d * 1.7, d * .75, h, 0, 7); ctx.fill(); }
  ctx.restore();
}

// ── Het landschap ────────────────────────────────────────────────────────────
/** Rijstpapier met bergen in verdunde inkt en een rode zon. Eén keer schilderen, dan blijft het staan. */
export function landschap(ctx, b, h, pad = null, zaad = 'berg') {
  const r = reeks(zaad), licht = ctx.createLinearGradient(0, 0, 0, h); const [boven, onder] = pad?.papier || ['#f3ead3', '#e9dcbc'], kleur = pad?.kam || '38,44,48'; licht.addColorStop(0, boven); licht.addColorStop(1, onder); ctx.fillStyle = licht; ctx.fillRect(0, 0, b, h);
  ctx.lineWidth = .7; for (let i = 0; i < b * h / 2600; i++) { const x = r() * b, y = r() * h, l = 5 + r() * 16, a = r() * 3; ctx.strokeStyle = r() > .5 ? 'rgba(120,90,45,.10)' : 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l * .5, y + a, x + l, y - a); ctx.stroke(); }
  const z = Math.min(b, h) * .1; if (pad?.zon) pad.zon(ctx, b * .84, h * .2, z); else { ctx.save(); ctx.fillStyle = 'rgba(178,46,30,.72)'; ctx.beginPath(); ctx.arc(b * .84, h * .2, z, 0, 7); ctx.fill(); ctx.restore(); }
  // Van ver naar dichtbij. Verdunde inkt is donker op de kam en verdwijnt naar beneden in de mist.
  [[.4, .2, .13], [.52, .17, .19], [.66, .11, .26]].forEach(([y0, hoog, sterk], laag) => {
    const fase = r() * 9, kam = (x) => { const t = x / b; return h * (y0 - hoog * (.55 * Math.max(0, Math.sin(t * (4.2 + laag * 1.7) + fase)) ** 1.6 + .3 * Math.abs(Math.sin(t * 9.7 + fase * 2)) + .07 * Math.sin(t * 41 + fase) + .03 * Math.sin(t * 97))); };
    const verf = ctx.createLinearGradient(0, h * (y0 - hoog), 0, h * (y0 + .2)); verf.addColorStop(0, `rgba(${kleur},${sterk})`); verf.addColorStop(.45, `rgba(${kleur},${sterk * .5})`); verf.addColorStop(1, `rgba(${kleur},0)`);
    ctx.fillStyle = verf; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= b; x += 3) ctx.lineTo(x, kam(x)); ctx.lineTo(b, h); ctx.fill();
  });
  // Bamboe in de hoek: geledingen en bladeren.
  const s = Math.min(b, h) / 400; pad?.voor?.(ctx, b, h, s, r); if (pad?.bamboe === false) return;
  for (const [x, d, tot] of [[b * .035, 9 * s, .04], [b * .075, 6 * s, .16]]) { for (let y = h * 1.02, i = 0; y > h * tot; y -= 62 * s, i++) haal(ctx, vloei([[x + Math.sin(i) * 2, y], [x + Math.sin(i + 1) * 2.5, y - 56 * s]], 5), { dikte: d, droog: .35, druk: 'vol', zaad: `b${x}${i}`, alpha: .3 }); }
  for (let i = 0; i < 13; i++) { const x = b * (.02 + r() * .1), y = h * (.05 + r() * .5), g = .25 + r() * 1.1, l = (34 + r() * 26) * s; haal(ctx, vloei([[x, y], [x + l * .5 * Math.cos(g), y + l * .5 * Math.sin(g) - 3], [x + l * Math.cos(g), y + l * Math.sin(g)]], 4), { dikte: 7 * s, druk: 'spits', droog: .2, zaad: `l${i}`, alpha: .3 }); }
}

// ── De figuur ────────────────────────────────────────────────────────────────
// Zelfde bouw als de poppetjes van de medaillekast: een handvol punten, en de
// knieën en ellebogen volgen. `kv` en `kw` leggen een knie vast, voor als hij zit.
const buig = (a, b, l, kant) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l * 1.99) || 1, h = Math.sqrt(l * l - d * d / 4); return [(a[0] + b[0]) / 2 - dy / d * h * kant, (a[1] + b[1]) / 2 + dx / d * h * kant]; };
export const STAND = {
  rust:   { h: [0, -35], s: [0, -59], k: [1, -73], a: [11, -51], b: [9, -48], v: [8, 0], w: [-8, 0] },
  paard:  { h: [0, -25], s: [0, -49], k: [2, -63], a: [22, -46], b: [-10, -36], v: [19, 0], w: [-19, 0] },
  stoot:  { h: [10, -27], s: [16, -50], k: [21, -64], a: [44, -53], b: [2, -42], v: [30, 0], w: [-16, 0] },
  hoog:   { h: [9, -30], s: [13, -54], k: [17, -68], a: [37, -70], b: [0, -46], v: [25, 0], w: [-13, 0] },
  trap:   { h: [4, -35], s: [-7, -55], k: [-12, -68], a: [10, -62], b: [-25, -56], v: [37, -52], w: [1, 0] },
  wacht:  { h: [-2, -27], s: [-5, -51], k: [-4, -65], a: [21, -62], b: [16, -36], v: [15, 0], w: [-16, 0] },
  sprong: { h: [4, -38], s: [14, -58], k: [20, -71], a: [37, -70], b: [-10, -50], v: [28, -22], w: [-24, -12] },
  laag:   { h: [0, -19], s: [10, -40], k: [16, -53], a: [28, -14], b: [-15, -44], v: [22, 0], w: [-19, 0] },
  vang:   { h: [-3, -30], s: [-7, -54], k: [-8, -67], a: [18, -70], b: [10, -44], v: [13, 0], w: [-14, 0] },
  zit:    { h: [0, -8], s: [0, -33], k: [0, -47], a: [15, -13], b: [-15, -13], v: [4, -2], w: [-4, -2], kv: [23, -7], kw: [-23, -7] },
  hemel:  { h: [0, -34], s: [0, -58], k: [0, -72], a: [17, -83], b: [-17, -83], v: [13, 0], w: [-13, 0] },
  vuist:  { h: [0, -35], s: [0, -59], k: [2, -73], a: [9, -87], b: [-6, -36], v: [10, 0], w: [-10, 0] },
};
export const meng = (a, b, f) => (Array.isArray(a) ? a.map((x, i) => meng(x, b[i], f)) : a + (b - a) * f);
export const zacht = (x) => { const t = knip(x); return t * t * (3 - 2 * t); };
/** Tussen twee houdingen in. */
export const houding = (a, b, f) => { const p = STAND[a], q = STAND[b], uit = {}; for (const k of ['h', 's', 'k', 'a', 'b', 'v', 'w']) uit[k] = meng(p[k], q[k], f); if (p.kv && q.kv) { uit.kv = p.kv; uit.kw = p.kw; } else if ((q.kv && f > .6) || (p.kv && f < .4)) { uit.kv = (q.kv ? q : p).kv; uit.kw = (q.kv ? q : p).kw; } return uit; };
export function figuur(ctx, q, x, y, { maat = 2, kijk = 1, alpha = 1, t = 0, spook = false, band = ROOD, verf = INKT } = {}) {
  const z = (p) => [x + p[0] * maat * kijk, y + p[1] * maat], lijn = (...p) => vloei(p.map(z), 4), m = maat, inkt = { kleur: verf, alpha: alpha * (spook ? .5 : 1), droog: spook ? .9 : .16 };
  const arm = (h) => { const e = buig(q.s, h, 14.5, 1); return lijn(q.s, e, h); }, been = (v, k) => lijn(q.h, k || buig(q.h, v, 18.8, -1), v);
  haal(ctx, arm(q.b), { ...inkt, dikte: 6.2 * m, druk: 'pijp', zaad: 'ab' });
  haal(ctx, been(q.w, q.kw), { ...inkt, dikte: 9.6 * m, druk: 'pijp', zaad: 'bw' }); haal(ctx, been(q.v, q.kv), { ...inkt, dikte: 9.6 * m, druk: 'pijp', zaad: 'bv' });
  haal(ctx, lijn([q.s[0], q.s[1] - 2], meng(q.s, q.h, .5), [q.h[0], q.h[1] + 3]), { ...inkt, dikte: 14 * m, druk: 'vol', droog: spook ? .9 : .05, zaad: 'ro' });
  haal(ctx, lijn([q.s[0], q.s[1] + 3], [q.k[0], q.k[1] + 3]), { ...inkt, dikte: 5 * m, druk: 'vol', droog: 0, zaad: 'ha' });   // de hals
  haal(ctx, arm(q.a), { ...inkt, dikte: 6.6 * m, druk: 'pijp', zaad: 'aa' });
  const k = z(q.k), wip = q.k[0] - q.s[0];
  ctx.save(); ctx.globalAlpha *= inkt.alpha; ctx.fillStyle = verf; ctx.beginPath(); ctx.ellipse(k[0], k[1], 6.6 * m, 7.8 * m, wip * .02 * kijk, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(k[0] - 2.5 * m * kijk, k[1] - 9 * m, 3 * m, 0, 7); ctx.fill(); ctx.restore();
  // De band: het enige rood, en hij waait na.
  const g = z([q.h[0], q.h[1] - 5]), zw = (i) => Math.sin(t * 5 - i * 1.3) * 3.2 * m;
  haal(ctx, vloei([z([q.h[0] - 7, q.h[1] - 5]), z([q.h[0] + 7, q.h[1] - 4])], 3), { alpha: inkt.alpha, dikte: 4 * m, kleur: band, droog: .1, druk: 'vol', zaad: 'ba' });
  for (const d of [0, 1]) haal(ctx, vloei([g, [g[0] - 13 * m * kijk, g[1] + (3 + d * 5) * m + zw(1)], [g[0] - (25 - d * 5) * m * kijk, g[1] + (2 + d * 8) * m + zw(2 + d)]], 4), { alpha: inkt.alpha, dikte: 3.4 * m, kleur: band, droog: .5, druk: 'spits', zaad: `s${d}` });
}
