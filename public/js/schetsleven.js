// ════════════════════════════════════════════════════════════════════════════
//  SCHETSLEVEN: wat elke schets er vanzelf bij krijgt
// ════════════════════════════════════════════════════════════════════════════
// Een schets zegt wát er gebeurt. Hoe het beweegt staat hier, één keer voor
// allemaal: een poppetje ademt en knippert, een houding neemt een aanloop en
// schiet iets door, een klap doet de plaat schudden en in de lucht zweeft wat.
//
// Alles volgt uit de tijd en onthoudt niets. Vraag je hetzelfde moment nog eens,
// dan krijg je hetzelfde beeld. De schets zelf hoeft hier niets van te weten.
const G = 130, klem = (x, a, b) => Math.max(a, Math.min(b, x)), glad = (x) => { x = klem(x, 0, 1); return x * x * (3 - 2 * x); };
const los = (i, z = 0) => { const x = Math.sin(i * 12.9898 + z * 78.233) * 43758.5453; return x - Math.floor(x); };

// ── Poppetjes ────────────────────────────────────────────────────────────────
/**
 * Van de ene houding naar de andere, binnen `duur` seconden. Eerst een klein
 * stukje terug (de aanloop), en aan het eind iets te ver (de doorzwaai). Bij een
 * trage beweging blijft dat weg: dan lijkt het op wankelen.
 */
export const doorschiet = (x, duur = .3) => { const f = klem(x, 0, 1); return glad(f) - Math.sin(f * Math.PI * 2) * .13 * klem((1 - duur) / .5, 0, 1); };
/** Een houding die ademt: borst en hoofd rijzen, de handen volgen iets later. */
export function adem(q, t, nr = 0) {
  const op = (b, h, z = 0) => [b[0] + z, b[1] - h], a = Math.sin(t * 2.3 + nr * 1.9), b = Math.sin(t * 2.3 + nr * 1.9 - .7), k = Math.sin(t * .9 + nr * 2.7);
  return { ...q, s: op(q.s, a * .7), k: op(q.k, b * 1.1, k * .8), a: op(q.a, b * .9), b: op(q.b, a * .8) };
}
/** Knippert hij nu? Ieder in zijn eigen tempo. */
export const knippert = (t, nr = 0) => (t + nr * 1.37 + .4) % (2.7 + (nr % 3) * .45) < .13;
/** Hoe ver zijn jas achterblijft, als hij net nog op `eerder` stond. */
export const naijl = (nu, eerder, t, nr = 0) => { const v = eerder - nu; return (Math.abs(v) > 40 ? 0 : klem(v * .75, -11, 11)) + Math.sin(t * 1.7 + nr * 2.1) * .9; };

// ── De camera ────────────────────────────────────────────────────────────────
/**
 * `klappen`: { x, van, r }. De camera kruipt naar waar het gaat gebeuren, geeft
 * bij elke klap een tik en laat weer los. De grond blijft altijd op zijn plek.
 */
export function camera(t, klappen = []) {
  const l = klappen.filter(k => Number.isFinite(k.van) && Number.isFinite(k.x)).sort((a, b) => a.van - b.van); if (!l.length) return { x: 160, z: 1, dx: 0, dy: 0 };
  const eerst = l[0].van, laatst = l.at(-1).van, z = 1 + .032 * glad((t - eerst + .75) / .75) * (1 - glad((t - laatst - .5) / .9));
  let dx = 0, dy = 0; for (const k of l) { const u = t - k.van; if (u < 0 || u > .5) continue; const s = 2.6 * (k.r || 1) * Math.exp(-u * 9); dx += s * Math.cos(u * 62); dy += s * .5 * Math.sin(u * 71); }
  return { x: klem(l[0].x, 90, 230), z, dx: klem(dx, -5, 5), dy: klem(dy, -3, 3) };
}
/** Een punt door de camera. Met `diep` beweegt het minder mee: zo lijkt de achtergrond verder weg. */
export const doorCam = ([x, y], c, diep = 1) => { const z = 1 + (c.z - 1) * diep; return [c.x + (x - c.x) * z + c.dx * diep, G + (y - G) * z + c.dy * diep]; };

// ── De tekstbubbel ───────────────────────────────────────────────────────────
// De uitleg staat in een getekende bubbel onder de plaat, met een staartje naar
// wie het voordoet. Zijn vorm volgt uit het leesteken: een vraag is een wolkje,
// een uitroep een ster, en de rest een gewone bubbel.
export const BEL = { x: 160, y: 160.5, h: 13 };
export const belSoort = (tekst) => (/\?$/.test(tekst) ? 'denk' : /!$/.test(tekst) ? 'roep' : 'zeg');
/** Hoe scheef hij hangt, in graden. Elke zin heeft zijn eigen stand. */
export const belScheef = (tekst) => (los([...tekst].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)) - .5) * 2.6;
/** De omtrek, `half` breed naar elke kant, met een staartje dat naar `naar` wijst. Bij een wolkje zijn dat losse bolletjes. */
export function bel(tekst, half, naar) {
  const soort = belSoort(tekst), w = Math.min(154, half + (soort === 'zeg' ? 11 : 15)), { x, y, h } = BEL, n = klem(naar ?? x, 16, 304), voet = klem(n, x - w + 20, x + w - 20), los_ = [];
  const top = [n + (voet - n) * .15, y - h - 10], om = [], N = soort === 'zeg' ? 40 : Math.max(16, Math.round(w / 6) * 2);
  if (soort === 'zeg') for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (v, p) => Math.sign(v) * Math.abs(v) ** p; om.push([x + w * k(c, .32), y + h * k(s, .62)]); }
  else for (let i = 0; i < N * (soort === 'denk' ? 3 : 1); i++) {
    const m = soort === 'denk' ? 3 : 1, a = i / (N * m) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (v, p) => Math.sign(v) * Math.abs(v) ** p, uit = soort === 'denk' ? [-1.2, 1.7, 1.7][i % 3] : i % 2 ? 2.4 : -1.8;
    om.push([x + (w + uit) * k(c, .36), y + (h - 1 + uit) * k(s, .62)]);
  }
  if (soort === 'denk') { los_.push([n + (voet - n) * .6, y - h - 3.4, 2.5], [n + (voet - n) * .3, y - h - 8.6, 1.6]); }
  else {
    // Het staartje komt op de plek van de punten die daar in de bovenrand zaten.
    const boven = om.map((p, i) => [p, i]).filter(([p]) => p[1] < y - 2 && Math.abs(p[0] - voet) < 7).map(([, i]) => i), uit = om.filter((_, i) => !boven.includes(i));
    let na = -1; for (let i = 0; i < uit.length; i++) { const p = uit[i]; if (p[1] < y && p[0] <= voet) na = i; }
    na < 0 ? uit.push([voet - 6, y - h], top, [voet + 6, y - h]) : uit.splice(na + 1, 0, [voet - 6, y - h], top, [voet + 6, y - h]);
    return { om: uit, los: los_, soort };
  }
  return { om, los: los_, soort };
}
/** Hoe groot hij is, `u` seconden nadat hij kwam: hij plopt open en veert na. */
export const plop = (u) => (u <= 0 ? 0 : u > .5 ? 1 : 1 - Math.exp(-u * 11) * Math.cos(u * 19));

// ── Wat er in de lucht hangt ─────────────────────────────────────────────────
export const LUCHT = {
  bos: 'blad', loofbos: 'blad', wereldboom: 'blad', veld: 'blad wolk', heuvels: 'blad wolk', sneeuw: 'vlok', storm: 'regen', bergen: 'wolk', kamp: 'vonk wolk', arena: 'stof wolk',
  zee: 'glinster wolk', diepzee: 'bel', moeras: 'vuurvlieg', fee: 'vuurvlieg', maannacht: 'ster', sterren: 'ster', leegte: 'ster', daken: 'ster', graf: 'vuurvlieg', hel: 'vonk', smidse: 'vonk',
  woestijn: 'stof', kerk: 'stof', zaal: 'stof', taverne: 'stof', toneel: 'stof', boeken: 'stof', raderwerk: 'stof', klooster: 'blad wolk', grot: 'stof', wolken: 'wolk', ruine: 'stof wolk', kaart: 'stof',
};
const rondje = (c, x, y, r, a, kleur) => { if (a <= .02) return; c.globalAlpha = Math.min(1, a); c.fillStyle = kleur; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
// Aan de randen komt en gaat het, zodat er nooit iets ineens staat.
const rand = (x, y) => klem(Math.min(x - 8, 312 - x) / 14, 0, 1) * klem(Math.min(y - 6, 134 - y) / 10, 0, 1);
const WEER = {
  blad(c, t, [, , K], hex) { for (let i = 0; i < 9; i++) { const f = (t * (.055 + los(i) * .04) + los(i, 1)) % 1, x = 330 - f * 350 * (.6 + los(i, 2) * .5) - los(i, 5) * 60, y = 8 + f * 122 + Math.sin(t * 1.6 + i) * 6, h = t * (1 + los(i, 3)) + i; c.save(); c.translate(x, y); c.rotate(h); c.scale(1, .35 + .3 * Math.sin(t * 2.4 + i)); rondje(c, 0, 0, 2.3 + los(i, 4), .75 * rand(x, y), hex(i % 3 ? K : 'oker')); c.restore(); } },
  vlok(c, t) { for (let i = 0; i < 26; i++) { const f = (t * (.08 + los(i) * .07) + los(i, 1)) % 1, x = 10 + los(i, 2) * 300 + Math.sin(t * .9 + i * 2) * 8, y = 4 + f * 130; rondje(c, x, y, .8 + los(i, 3) * 1.3, .9 * rand(x, y), '#fffdf6'); } },
  regen(c, t) { c.strokeStyle = '#eef4fb'; c.lineWidth = .8; for (let i = 0; i < 22; i++) { const f = (t * (1.1 + los(i) * .5) + los(i, 1)) % 1, x = 20 + los(i, 2) * 300 - f * 22, y = 4 + f * 124; c.globalAlpha = .55 * rand(x, y); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.8, y + 10); c.stroke(); } },
  vonk(c, t, _, hex) { for (let i = 0; i < 13; i++) { const f = (t * (.13 + los(i) * .12) + los(i, 1)) % 1, x = 14 + los(i, 2) * 292 + Math.sin(t * 2 + i * 1.7) * 7, y = 130 - f * 112; rondje(c, x, y, 1.5 - f * .8, (1 - f) * .95 * rand(x, y), i % 3 ? '#ffd873' : hex('oranje')); } },
  ster(c, t) { for (let i = 0; i < 12; i++) { const x = 16 + los(i) * 288, y = 10 + los(i, 1) * 52, a = Math.max(0, Math.sin(t * (1.1 + los(i, 2)) + i * 2.3)) ** 3; if (a < .05) continue; rondje(c, x, y, .7 + a * .7, a, '#fffbe8'); c.strokeStyle = '#fffbe8'; c.lineWidth = .5; c.globalAlpha = a * .7; const s = 1.5 + a * 2.6; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke(); } },
  stof(c, t) { for (let i = 0; i < 16; i++) { const x = 8 + ((los(i) * 304 + t * (2 + los(i, 3) * 4)) % 304), y = 16 + los(i, 1) * 104 + Math.sin(t * .8 + i * 1.3) * 6; rondje(c, x, y, .7 + los(i, 2) * .8, (.35 + .35 * Math.sin(t * 1.2 + i * 2)) * rand(x, y), '#fff6d8'); } },
  bel(c, t) { c.strokeStyle = '#eefaf6'; c.lineWidth = .7; for (let i = 0; i < 12; i++) { const f = (t * (.1 + los(i) * .1) + los(i, 1)) % 1, x = 16 + los(i, 2) * 288 + Math.sin(t * 2 + i) * 3, y = 128 - f * 116; c.globalAlpha = .8 * rand(x, y); c.beginPath(); c.arc(x, y, 1 + los(i, 3) * 2 + f, 0, 7); c.stroke(); } },
  glinster(c, t) { c.strokeStyle = '#fffdf2'; c.lineWidth = 1.1; for (let i = 0; i < 14; i++) { const x = 18 + los(i) * 278, y = 82 + los(i, 1) * 36, a = Math.max(0, Math.sin(t * 1.5 + i * 2.4)) ** 2; c.globalAlpha = a * .85; c.beginPath(); c.moveTo(x - 4 * a, y); c.lineTo(x + 4 * a, y); c.stroke(); } },
  vuurvlieg(c, t) { for (let i = 0; i < 9; i++) { const x = 20 + los(i) * 280 + Math.sin(t * .7 + i * 2) * 15, y = 50 + los(i, 1) * 66 + Math.cos(t * .9 + i * 1.4) * 9, a = Math.max(0, Math.sin(t * 1.8 + i * 1.9)); rondje(c, x, y, 4.4, a * .2, '#ffef9a'); rondje(c, x, y, 1.2, a, '#fff3a8'); } },
  wolk(c, t) { for (let i = 0; i < 2; i++) { const x = ((los(i, 7) * 420 + t * (3.5 + i * 2)) % 420) - 50, y = 22 + i * 17, vol = .34 * klem((Math.min(x + 6, 300 - x)) / 60, 0, 1); for (const [a, b, r] of [[-17, 4, 15], [0, 0, 20], [19, 2, 17], [36, 6, 12]]) { const g = c.createRadialGradient(x + a, y + b, 0, x + a, y + b, r); g.addColorStop(0, '#fffaeb'); g.addColorStop(.45, '#fffaebb0'); g.addColorStop(1, '#fffaeb00'); rondje(c, x + a, y + b, r, vol, g); } } },
};
/** Teken wat er bij deze plek door de lucht gaat. Komt op als de plaat droog is. */
export function weer(c, { plek, kleuren }, t, hex) {
  const op = klem((t - 1.2) / .8, 0, 1); if (!op) return;
  c.save(); c.globalCompositeOperation = 'source-over'; for (const k of (LUCHT[plek] || '').split(' ')) WEER[k]?.(c, t, kleuren, hex); c.restore(); c.globalAlpha = 1;
}
