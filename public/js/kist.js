// De schatkist, getekend. Het is een echte doos in drie dimensies: acht hoeken en een
// gewelfd deksel, die `P()` naar het vlak brengt. Daardoor klopt het openklappen vanzelf,
// en is een mimic dezelfde kist met tanden aan de randen.
//
// `teken(c, b, h, s)` is een functie van een stand en houdt niets bij. `maakKist(canvas, o)`
// laat de stand lopen: `open()` klapt hem open, `staat()` zet hem meteen open.

const LX = 1, LZ = .62, HO = .84, BOOG = .46, TONG = -.4;             // halve breedte, halve diepte, hoogte van de bak, bolling van het deksel
const YAW = -.42, PITCH = .3, AFSTAND = 6.4;
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
export const KLEUR = { '': [255, 214, 120], common: [255, 214, 120], uncommon: [120, 230, 130], rare: [110, 180, 255], 'very-rare': [200, 130, 255], legendary: [255, 190, 60] };
const RANG = ['', 'common', 'uncommon', 'rare', 'very-rare', 'legendary'];
/** De hoogste rarity geeft het licht zijn kleur. */
export const besteVan = (rij) => rij.reduce((a, r) => (RANG.indexOf(r) > RANG.indexOf(a) ? r : a), '');

const toeval = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const rem = (x) => Math.max(0, Math.min(1, x));
const zacht = (a, b, x) => { const k = rem((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const veer = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 9.5));
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const rgb = (k, a = 1) => `rgba(${k.map(x => Math.round(Math.max(0, Math.min(255, x)))).join(',')},${a})`;

// Een punt in de kist naar het papier. De kist staat iets gedraaid, en je kijkt er van boven op.
const kijk = ([x, y, z]) => { const X = x * cy - z * sy, Z = x * sy + z * cy, Y = y - .55; return [X, Y * cp - Z * sp, Y * sp + Z * cp]; };
const P = (p) => { const [x, y, z] = kijk(p), k = AFSTAND / (AFSTAND - z); return [x * k, -y * k]; };
/** Het deksel draait om zijn scharnier, achterop de rand. */
const draai = (hoek) => { const c = Math.cos(hoek), s = Math.sin(hoek); return ([x, y, z]) => { const v = z + LZ; return [x, HO + y * c + v * s, -LZ + v * c - y * s]; }; };
const naarOns = (a, b, d) => { const [p, q, r] = [P(a), P(b), P(d)]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0; };

const pad = (c, ptn) => { c.beginPath(); ptn.forEach((p, i) => { const [x, y] = P(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
const INKT = 'rgba(38,18,6,.85)';
const vlak = (c, ptn, vul, lijn = .008) => { pad(c, ptn); c.fillStyle = vul; c.fill(); if (lijn) { c.lineWidth = lijn; c.strokeStyle = INKT; c.stroke(); } };
const HOUT = [128, 74, 34], DONKER = [52, 25, 10], IJZER = [92, 84, 80], MESSING = [222, 172, 74], VLEES = [126, 22, 30];

/** Een vlak van hout: `q(u, v)` geeft een punt, met u en v van 0 tot 1. Planken liggen langs u. */
function planken(c, q, n, licht, zaad, kleur = HOUT) {
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, tint = mix(DONKER, kleur, .82 + toeval(zaad + i) * .3).map(x => x * licht);
    vlak(c, [q(0, a), q(1, a), q(1, b), q(0, b)], rgb(tint));
    c.lineWidth = .005; c.strokeStyle = `rgba(40,18,4,${.3 * licht})`;
    for (let k = 0; k < 3; k++) {
      const v = a + (b - a) * (.2 + .28 * k + toeval(zaad + i * 7 + k) * .12), van = toeval(zaad + k * 3 + i) * .4;
      c.beginPath(); for (let j = 0; j <= 8; j++) { const u = van + (.95 - van) * j / 8, p = P(q(u, v + Math.sin(j * 1.3 + i + k) * (b - a) * .05)); j ? c.lineTo(...p) : c.moveTo(...p); } c.stroke();
    }
  }
}
const knop = (c, p, r = .024, licht = 1) => { const [x, y] = P(p); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = rgb(MESSING.map(k => k * licht * .8)); c.fill(); c.lineWidth = .006; c.strokeStyle = INKT; c.stroke(); c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .36, 0, 7); c.fillStyle = 'rgba(255,246,210,.85)'; c.fill(); };
const band = (c, q, u0, u1, licht, n = 3, stappen = 1) => {
  for (let i = 0; i < stappen; i++) vlak(c, [q(u0, i / stappen), q(u1, i / stappen), q(u1, (i + 1) / stappen), q(u0, (i + 1) / stappen)], rgb(IJZER.map(k => k * licht)), stappen > 1 ? 0 : .007);
  c.lineWidth = .007; c.strokeStyle = INKT;
  for (const u of [u0, u1]) { c.beginPath(); for (let i = 0; i <= stappen; i++) { const p = P(q(u, i / stappen)); i ? c.lineTo(...p) : c.moveTo(...p); } c.stroke(); }
  for (let i = 0; i < n; i++) knop(c, q((u0 + u1) / 2, (i + .5) / n), .02, licht);
};
/** Een rij tanden langs een rand. `wortel(u)` ligt op de rand, `punt(u, l)` steekt eruit; in `gat` ligt de tong. */
const tanden = (c, n, wortel, punt, zaad, gat = []) => {
  for (let i = 0; i < n; i++) {
    if (gat.includes(i)) continue;
    const a = i / n + .004, b = (i + 1) / n - .004, m = (a + b) / 2 + (toeval(zaad + i) - .5) * .02, l = .13 + toeval(zaad + i * 3) * .11 + (i % 4 === 1 ? .07 : 0);
    const [p, q, t] = [P(wortel(a)), P(wortel(b)), P(punt(m, l))], g = c.createLinearGradient(p[0], p[1], t[0], t[1]); g.addColorStop(0, '#a98a4e'); g.addColorStop(.4, '#f0e2bb'); g.addColorStop(1, '#fffbea');
    c.beginPath(); c.moveTo(...p); c.quadraticCurveTo((p[0] * .45 + t[0] * .55), (p[1] * .5 + t[1] * .5), ...t); c.quadraticCurveTo((q[0] * .6 + t[0] * .4), (q[1] * .5 + t[1] * .5), ...q); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = .008; c.strokeStyle = INKT; c.stroke();
  }
};

// Munten: een heuvel in de bak, van achter naar voren.
const BERG = Array.from({ length: 190 }, (_, i) => { const x = toeval(i) * 1.8 - .9, z = toeval(i + 400) * 1.06 - .53; return { x, z, y: .2 * (1 - x * x * .9) * (1 - z * z * 2) + toeval(i + 800) * .05, scheef: (toeval(i + 1200) - .5) * 1.3, r: .062 + toeval(i + 1600) * .02, edel: i % 23 === 4, zilver: i % 9 === 2, tik: toeval(i + 2000) }; }).sort((a, b) => a.z - b.z);
function munt(c, x, y, r, scheef, plat, zilver, glans) {
  c.save(); c.translate(x, y); c.rotate(scheef);
  const rand = zilver ? '#7d7f86' : '#8f5c12', vol = zilver ? '#d9dce2' : '#eeb93c', hoog = zilver ? '#ffffff' : '#ffe9a0';
  c.beginPath(); c.ellipse(0, r * .2, r, r * plat, 0, 0, 7); c.fillStyle = rand; c.fill(); c.lineWidth = .006; c.strokeStyle = INKT; c.stroke();
  c.beginPath(); c.ellipse(0, 0, r, r * plat, 0, 0, 7); c.fillStyle = vol; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(0, 0, r * .68, r * plat * .68, 0, 0, 7); c.strokeStyle = rand; c.stroke();
  c.beginPath(); c.ellipse(-r * .3, -r * plat * .35, r * .32, r * plat * .2, 0, 0, 7); c.fillStyle = hoog; c.globalAlpha = .55 + .45 * glans; c.fill(); c.restore();
}

// De tong als een lijn van de keel tot de punt: `k` loopt van 0 tot 1, `t` laat hem bewegen.
const GIF = [140, 214, 58];
function tongpunt(k, t) {
  const zw = Math.sin(t * 1.9) * .05, lik = Math.sin(t * 1.9 - .9) * .09;
  const ptn = [[-.1, HO - .02, -.5], [-.2, HO + .05, -.15], [-.33, HO + .1, .25], [TONG, HO + .05, LZ + .05], [TONG + .02 + zw * .4, HO * .72, LZ + .15], [TONG + .05 + zw, HO * .45, LZ + .15], [TONG + .1 + zw + lik, HO * .27, LZ + .27]];
  const x = k * (ptn.length - 1), i = Math.min(ptn.length - 2, Math.floor(x)), f = x - i, [a, b, d, e] = [ptn[Math.max(0, i - 1)], ptn[i], ptn[i + 1], ptn[Math.min(ptn.length - 1, i + 2)]];
  return b.map((v, j) => .5 * (2 * v + (d[j] - a[j]) * f + (2 * a[j] - 5 * v + 4 * d[j] - e[j]) * f * f + (3 * v - a[j] - 3 * d[j] + e[j]) * f * f * f));
}
const druppel = (c, x, y, r, rek) => { c.beginPath(); c.moveTo(x, y - r * (1 + rek * 2.2)); c.bezierCurveTo(x + r * .3, y - r * .9, x + r, y - r * .4, x + r, y); c.arc(x, y, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * .4, x - r * .3, y - r * .9, x, y - r * (1 + rek * 2.2)); c.fillStyle = rgb(GIF); c.fill(); c.lineWidth = .009; c.strokeStyle = '#2c5a10'; c.stroke(); c.beginPath(); c.arc(x - r * .35, y - r * .1, r * .26, 0, 7); c.fillStyle = 'rgba(245,255,215,.9)'; c.fill(); };
/**
 * Gif dat van de tong drupt. `gif` is hoelang de mimic al wakker is; elke druppel volgt
 * daaruit, dus er wordt niets onthouden. Klapt de bek dicht, dan komt er even geen nieuwe.
 */
function gifdruppels(c, gif, t) {
  if (gif < 2) return; const OM = .85, VAL = .42, wakker = (g) => stand(g, true).hoek > .6;
  const grond = P([TONG + .1, 0, LZ + .27]), groot = zacht(3.2, 13, gif);
  if (groot) { c.save(); c.beginPath(); for (let i = 0; i <= 28; i++) { const w = i / 28 * Math.PI * 2, r = (.07 + .2 * groot) * (1 + .13 * Math.sin(w * 3 + 1) + .07 * Math.sin(w * 5)); const x = grond[0] + Math.cos(w) * r, y = grond[1] + Math.sin(w) * r * .32; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); c.fillStyle = rgb(GIF.map(k => k * .72), .92); c.fill(); c.lineWidth = .009; c.strokeStyle = '#2c5a10'; c.stroke(); c.beginPath(); c.ellipse(grond[0] - .06 * groot, grond[1] - .02 * groot, .1 * groot, .02 * groot, 0, 0, 7); c.fillStyle = 'rgba(235,255,190,.5)'; c.fill();
    for (let i = 0; i < 3; i++) { const k = (gif * .7 + i * .37) % 1, r = .022 * groot * Math.sin(k * Math.PI); if (r > .002) { c.beginPath(); c.arc(grond[0] + (i - 1) * .1 * groot, grond[1] - r * .4, r, 0, 7); c.fillStyle = rgb(mix(GIF, [255, 255, 220], .35)); c.fill(); c.stroke(); } } c.restore(); }
  for (let n = Math.floor((gif - 2) / OM); n >= Math.max(0, Math.floor((gif - 2) / OM) - 1); n--) {
    const los = 2 + (n + .75) * OM, k = gif - los; if (!wakker(los)) continue;
    if (k < 0) { if (!wakker(gif)) continue; const v = 1 + k / (.75 * OM), [x, y] = P(tongpunt(1, t)); druppel(c, x, y + .03 + v * .03, .014 + .038 * v, v * .6); continue; }   // hij zwelt aan de punt
    const [x, y] = P(tongpunt(1, t - k)); if (k < VAL) { druppel(c, x, y + .06 + (grond[1] - y - .06) * (k / VAL) ** 2, .048, .8); continue; }
    const sp = (k - VAL) / .3; if (sp < 1) for (let i = 0; i < 5; i++) { const a = (i - 2) * .55; c.beginPath(); c.arc(x + Math.sin(a) * sp * .2, grond[1] - Math.cos(a) * .15 * Math.sin(sp * Math.PI), .016 * (1 - sp * .6), 0, 7); c.fillStyle = rgb(GIF, 1 - sp * .5); c.fill(); }
  }
}

/**
 * De kist op één moment. s: { hoek (0 dicht, 1.9 open), t (seconden), licht 0-1, kleur [r,g,b],
 * munten, mimic, gif (hoelang de mimic wakker is), slot 0-1 (de sleutel: erin, en dan om), schud }
 */
export function teken(c, b, h, s) {
  const { hoek = 0, t = 0, licht = 0, kleur = KLEUR[''], munten = true, mimic = false, slot = 0, schud = 0, gif = -1 } = s;
  const m = Math.min(b / 3.1, h / 3.2), D = draai(hoek), dicht = hoek < 1.02;
  c.save(); c.clearRect(0, 0, b, h); c.translate(b / 2 + schud * m * .03 * Math.sin(t * 61), h * .64 + schud * m * .015 * Math.sin(t * 83)); c.scale(m, m); c.rotate(schud * .012 * Math.sin(t * 47)); c.lineJoin = 'round'; c.lineCap = 'round';

  // schaduw op de grond
  c.save(); c.scale(1, .3); const sch = c.createRadialGradient(0, 2.2, .3, 0, 2.2, 1.5); sch.addColorStop(0, 'rgba(0,0,0,.75)'); sch.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sch; c.fillRect(-2, 0, 4, 5); c.restore();

  const V = (y0, y1) => (u, v) => [-LX + 2 * LX * u, y0 + (y1 - y0) * v, LZ];       // voorkant
  const Z = (x) => (u, v) => [x, HO * v, LZ - 2 * LZ * u];                         // zijkant
  const N = 9, boog = (k) => { const a = Math.PI * k / N; return [BOOG * Math.sin(a), LZ * Math.cos(a)]; };
  const zij = naarOns([LX, 0, LZ], [LX, 0, -LZ], [LX, HO, -LZ]) ? LX : -LX;
  const strook = (u, v, i) => { const [y0, z0] = boog(i), [y1, z1] = boog(i + 1); return D([-LX + 2 * LX * u, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v]); };

  const deksel = () => {
    const stroken = Array.from({ length: N }, (_, i) => i), buiten = (i) => naarOns(strook(0, 0, i), strook(1, 0, i), strook(1, 1, i));
    const eind = (x) => Array.from({ length: N + 1 }, (_, k) => { const [y, z] = boog(k); return D([x, y, z]); });
    // binnenkant: voering, of vlees
    const bin = mimic ? VLEES : [112, 26, 30], gloei = licht * .75;
    for (const x of [-LX, LX]) if (naarOns(...[eind(x)[0], eind(x)[4], eind(x)[N]]) === (x > 0)) vlak(c, eind(x), rgb(mix(bin.map(k => k * .5), kleur, gloei * .3)));
    for (const i of stroken.filter(i => !buiten(i))) vlak(c, [strook(0, 0, i), strook(1, 0, i), strook(1, 1, i), strook(0, 1, i)], rgb(mix(bin.map(k => k * (.42 + i * .05)), kleur, gloei * (.5 - Math.abs(i - 5) * .06))), .004);
    if (!mimic && hoek > 1) for (let i = 1; i < N; i += 2) if (!buiten(i)) for (let k = 0; k < 7; k++) knop(c, strook((k + (i % 4 === 1 ? .5 : 1)) / 7.5, .5, i), .012, .7);
    // buitenkant
    for (const x of [-LX, LX]) if (naarOns(...[eind(x)[0], eind(x)[4], eind(x)[N]]) !== (x > 0)) { vlak(c, eind(x), rgb(HOUT.map(k => k * .62))); c.lineWidth = .05; c.strokeStyle = rgb(IJZER.map(k => k * .7)); c.stroke(); c.lineWidth = .007; c.strokeStyle = INKT; c.stroke(); knop(c, D([x, BOOG * .45, 0]), .03, .8); }
    for (const i of stroken.filter(buiten)) {
      const l = .72 + .5 * Math.sin(Math.PI * (i + .5) / N) - Math.max(0, hoek - .6) * .25, q = (u, v) => strook(u, v, i);
      planken(c, q, 1, l, 60 + i * 5);
      for (const u of [.13, .77]) band(c, q, u, u + .1, l, 1);
      for (const u of [0, .965]) band(c, q, u, u + .035, l, 0);
    }
    // ijzeren rand langs de voorkant, en het bovenste deel van het slot
    if (buiten(0)) { band(c, (v, u) => { const p = strook(u, v * .3, 0); return p; }, 0, 1, .85, 9); vlak(c, [strook(.44, 0, 0), strook(.56, 0, 0), strook(.55, .95, 0), strook(.45, .95, 0)], rgb(MESSING.map(k => k * .85))); knop(c, strook(.5, .62, 0), .026); }
    if (mimic && hoek > .06) tanden(c, 13, (u) => D([-LX + 2 * LX * u, .02, LZ]), (u, l) => D([-LX + 2 * LX * u, -l, LZ + .03]), 5);
  };

  const binnen = () => {
    const w = .07, y = HO - .02, I = (x, yy, z) => [x * (LX - w), yy, z * (LZ - w)], d = mimic ? VLEES.map(k => k * .35) : mix(DONKER, kleur, licht * .35);
    vlak(c, [[-LX, HO, -LZ], [LX, HO, -LZ], [LX, HO, LZ], [-LX, HO, LZ]], rgb(HOUT.map(k => k * .8)));
    vlak(c, [I(-1, y, -1), I(1, y, -1), I(1, y, 1), I(-1, y, 1)], rgb(d));
    c.save(); pad(c, [I(-1, y, -1), I(1, y, -1), I(1, y + .9, -1), I(1.02, y + .9, 1), I(1, y, 1), I(-1, y, 1), I(-1, y + .9, 1), I(-1, y + .9, -1)]); 
    if (!mimic && hoek > .1) {
      if (munten) for (const k of BERG) { const [x, yy] = P([k.x, HO - .1 + k.y, k.z]); if (k.edel) edelsteen(c, x, yy - .03, .07, k.x > 0 ? [80, 200, 170] : [220, 60, 80]); else munt(c, x, yy, k.r, k.scheef * .5, .46, k.zilver, .5 + .5 * Math.sin(t * 2.4 + k.tik * 40)); }
      else { const [x, yy] = P([0, HO - .03, 0]); const g = c.createRadialGradient(x, yy, 0, x, yy, 1); g.addColorStop(0, rgb(kleur, .8 * licht)); g.addColorStop(1, rgb(kleur, 0)); c.fillStyle = g; c.beginPath(); c.ellipse(x, yy, .85, .2, 0, 0, 7); c.fill(); }
    }
    c.restore();
  };

  const bak = () => {
    planken(c, Z(zij), 4, .6, 20); for (const u of [0, .92]) band(c, Z(zij), u, u + .08, .62, 3); band(c, (v, u) => Z(zij)(u, .9 + .1 * v), 0, 1, .6, 4);
    // een ring als handvat
    { const [x, y] = P([zij, HO * .56, 0]); c.lineWidth = .035; c.strokeStyle = INKT; c.beginPath(); c.ellipse(x, y + .06, .055, .1, 0, 0, 7); c.stroke(); c.lineWidth = .022; c.strokeStyle = rgb(MESSING.map(k => k * .75)); c.stroke(); knop(c, [zij, HO * .62, 0], .03, .8); }
    planken(c, V(0, HO), 4, 1, 3);
    for (const u of [.13, .77]) band(c, V(0, HO), u, u + .1, 1, 4);
    for (const u of [0, .955]) band(c, V(0, HO), u, u + .045, .92, 5);
    band(c, (v, u) => V(0, HO)(u, .9 + .1 * v), 0, 1, 1, 13); band(c, (v, u) => V(0, HO)(u, .07 * v), 0, 1, .8, 0);
    const F = (x, y) => [x, y, LZ + .012];
    vlak(c, [F(-.15, HO * .5), F(-.17, HO * .98), F(.17, HO * .98), F(.15, HO * .5), F(0, HO * .4)], rgb(MESSING), .011);
    for (const [x, y] of [[-.12, .92], [.12, .92], [-.1, .55], [.1, .55]]) knop(c, F(x, HO * y), .014, .7);
    const [x, y] = P(F(0, HO * .72)); c.fillStyle = licht > .02 && !mimic ? rgb(mix([30, 12, 4], kleur, licht)) : '#1e0c04'; c.beginPath(); c.arc(x, y - .02, .034, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - .016, y); c.lineTo(x + .016, y); c.lineTo(x + .026, y + .085); c.lineTo(x - .026, y + .085); c.closePath(); c.fill();
  };
  /** De sleutel: hij komt van voren, schuift in het sleutelgat en draait een kwartslag. */
  const sleutel = () => {
    if (slot <= 0) return;
    const in1 = zacht(0, .5, slot), a = Math.PI / 2 * zacht(.58, .95, slot), y = HO * .7, z0 = LZ + .02, d = (1 - in1) * .75;
    const K = (x, l) => P([x * Math.cos(a), y - x * Math.sin(a) - (1 - in1) * .12, Math.max(z0, z0 + d + l)]);
    c.save(); c.globalAlpha = zacht(0, .14, slot);
    const lijn = (ptn, br, kl) => { c.lineWidth = br; c.strokeStyle = kl; c.beginPath(); ptn.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };
    const oog = Array.from({ length: 25 }, (_, i) => { const w = i / 24 * Math.PI * 2, r = .125 * (1 + .1 * Math.cos(w * 3)); return K(Math.sin(w) * r * 1.25, .4 - Math.cos(w) * r); });
    const steel = [K(0, -.2), K(0, .28)], baard = [[K(0, -.18), K(.1, -.18)], [K(0, -.1), K(.075, -.1)]];
    for (const [plus, kl] of [[.026, INKT], [0, '#b9822a']]) { if (d > .06) for (const b of baard) lijn(b, .05 + plus, kl); lijn(steel, .055 + plus, kl); lijn(oog, .052 + plus, kl); lijn([K(-.05, .24), K(.05, .24)], .05 + plus, kl); }
    c.translate(-.006, -.01); lijn(steel, .016, '#ffe6a0'); lijn(oog.slice(13, 22), .016, '#ffe6a0'); c.restore();
  };
  const stralen = () => {
    if (licht < .01 || mimic) return; c.save(); c.globalCompositeOperation = 'lighter'; const [x, y] = P([0, HO, 0]);
    const g = c.createRadialGradient(x, y, .05, x, y, 1.45); g.addColorStop(0, rgb(kleur, .6 * licht)); g.addColorStop(.4, rgb(kleur, .2 * licht)); g.addColorStop(1, rgb(kleur, 0)); c.fillStyle = g; c.fillRect(x - 1.7, y - 1.7, 3.4, 3.4);
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .2 + Math.sin(t * .5 + i * 2) * .06, br = .05 + toeval(i) * .06, L = 1.9; const r = c.createLinearGradient(x, y, x + Math.sin(a) * L, y - Math.cos(a) * L); const al = licht * (.12 + .1 * Math.sin(t * 1.1 + i * 1.7)); r.addColorStop(0, rgb(kleur, al)); r.addColorStop(1, rgb(kleur, 0));
      c.fillStyle = r; c.beginPath(); c.moveTo(x + (i - 4) * .16, y); c.lineTo(x + (i - 4) * .1 + Math.sin(a - br) * L, y - Math.cos(a - br) * L); c.lineTo(x + (i - 4) * .1 + Math.sin(a + br) * L, y - Math.cos(a + br) * L); c.closePath(); c.fill(); }
    for (let i = 0; i < 26; i++) { const k = (t * (.18 + toeval(i) * .16) + toeval(i + 50)) % 1, px = x + (toeval(i + 90) - .5) * 1.7 + Math.sin(t + i) * .05, py = y - k * 1.6, r = .012 + toeval(i + 7) * .016; c.fillStyle = rgb(mix(kleur, [255, 255, 255], .5), licht * Math.sin(k * Math.PI)); c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); }
    c.restore();
  };
  /** Zolang hij dicht is glipt er licht door de kier. */
  const kier = () => { if (hoek > .05 || mimic) return; const a = .3 + .2 * Math.sin(t * 1.8); c.save(); c.globalCompositeOperation = 'lighter'; c.shadowColor = rgb(kleur); c.shadowBlur = 18; c.lineWidth = .014; c.strokeStyle = rgb(kleur, a); for (const [p, q] of [[[-LX, HO, LZ], [-.18, HO, LZ]], [[.18, HO, LZ], [LX, HO, LZ]], [[zij, HO, LZ], [zij, HO, -LZ]]]) { c.beginPath(); c.moveTo(...P(p)); c.lineTo(...P(q)); c.stroke(); } c.restore(); };
  /** Twee ogen achter in de bek, alleen zichtbaar tussen de randen. */
  const ogen = () => {
    const o = zacht(.12, .4, hoek); if (!o) return; c.save(); pad(c, [[-LX, HO, LZ], [LX, HO, LZ], D([LX, 0, LZ]), D([-LX, 0, LZ])]); c.clip();
    for (const x of [-.36, .36]) { const [ex, ey] = P([x, HO + .4, -.45]), r = .15, dicht2 = Math.max(.08, o * (Math.sin(t * 1.7 + 1) > .97 ? .15 : 1));
      const g = c.createRadialGradient(ex, ey, 0, ex, ey, r * 2.6); g.addColorStop(0, `rgba(255,190,40,${.7 * o})`); g.addColorStop(1, 'rgba(255,120,0,0)'); c.fillStyle = g; c.fillRect(ex - .4, ey - .4, .8, .8);
      c.beginPath(); c.ellipse(ex, ey, r, r * .72 * dicht2, x > 0 ? -.25 : .25, 0, 7); c.fillStyle = '#ffd34a'; c.fill(); c.lineWidth = .014; c.strokeStyle = '#3a0c08'; c.stroke();
      c.beginPath(); c.ellipse(ex + .012 * Math.sin(t * 1.3), ey, .026, r * .62 * dicht2, 0, 0, 7); c.fillStyle = '#1a0503'; c.fill(); }
    c.restore();
  };
  /**
   * De tong ligt achter in de keel, komt door een gat in het gebit en hangt over de rand.
   * `buiten` tekent het deel voor de kist; de rest ligt in de bek, achter de voorkant.
   */
  const tong = (buiten) => {
    const o = zacht(.3, .62, hoek); if (!o) return;
    const bij = (k) => tongpunt(k, t);
    const N2 = 34, lang = .45 + .55 * o, slijm = (q) => rgb(mix(tint(q), GIF, buiten ? .6 * zacht(HO * .62, HO * .28, q.p[1]) : 0)), rij = Array.from({ length: N2 + 1 }, (_, i) => { const u = i / N2, p = bij(u * lang), h = .15 * Math.pow(1 - Math.pow(u, 3.4), .62) * (1 - .12 * Math.sin(u * Math.PI)); return { p, L: P([p[0] - h, p[1], p[2]]), R: P([p[0] + h, p[1], p[2]]), M: P(p), u }; });
    const knip = rij.findIndex(q => q.p[2] > LZ), deel = knip < 0 ? (buiten ? [] : rij) : buiten ? rij.slice(knip - 1) : rij.slice(0, knip + 1); if (deel.length < 2) return;
    const tint = (q) => { const diep = zacht(-.5, .5, q.p[2]); return mix([28, 4, 6], buiten ? mix([176, 44, 56], [128, 24, 36], zacht(HO, HO * .3, q.p[1])) : [170, 42, 54], diep); };
    c.save();
    for (let i = 0; i < deel.length - 1; i++) { const a = deel[i], b = deel[i + 1]; c.beginPath(); c.moveTo(...a.L); c.lineTo(...a.R); c.lineTo(...b.R); c.lineTo(...b.L); c.closePath(); c.fillStyle = c.strokeStyle = slijm(b); c.lineWidth = .006; c.fill(); c.stroke(); }
    const streep = (f, br, kl) => { c.lineWidth = br; c.strokeStyle = kl; c.beginPath(); deel.forEach((q, i) => (i ? c.lineTo(...f(q)) : c.moveTo(...f(q)))); c.stroke(); }, naar = (k) => (q) => [q.M[0] + (q.L[0] - q.M[0]) * k, q.M[1] + (q.L[1] - q.M[1]) * k];
    if (buiten) { streep(naar(-.72), .035, 'rgba(70,6,16,.35)'); streep(naar(.55), .022, 'rgba(255,190,180,.34)'); }
    streep(q => q.M, .014, 'rgba(60,4,12,.65)'); streep(q => q.L, .014, INKT); streep(q => q.R, .014, INKT); c.restore();
  };

  if (dicht) { binnen(); if (!mimic) stralen(); if (mimic) { tong(false); bak(); tanden(c, 13, (u) => [-LX + 2 * LX * u, HO - .02, LZ], (u, l) => [-LX + 2 * LX * u, HO - .02 + l * zacht(.06, .35, hoek), LZ + .03], 31, hoek > .28 ? [3, 4] : []); deksel(); ogen(); tong(true); } else { bak(); kierlicht(c, s, hoek, licht, kleur); deksel(); } }
  else { deksel(); binnen(); stralen(); bak(); }
  kier(); sleutel(); if (mimic) gifdruppels(c, gif, t);
  if (s.spat && munten) spetters(c, s);
  c.restore();
}
function edelsteen(c, x, y, r, k) { const p = [[0, -1], [.9, -.25], [.55, .8], [-.55, .8], [-.9, -.25]].map(([a, b]) => [x + a * r, y + b * r]); c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.fillStyle = rgb(k); c.fill(); c.lineWidth = .009; c.strokeStyle = INKT; c.stroke(); c.beginPath(); c.moveTo(...p[0]); c.lineTo(x + r * .3, y - r * .1); c.lineTo(x - r * .3, y - r * .1); c.closePath(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); }
/** Het licht dat naar voren valt terwijl het deksel omhooggaat. */
function kierlicht(c, s, hoek, licht, kleur) { if (hoek < .04) return; const D = draai(hoek), a = zacht(.04, .3, hoek) * Math.max(licht, .5); c.save(); c.globalCompositeOperation = 'lighter'; c.shadowColor = rgb(kleur); c.shadowBlur = 40; pad(c, [[-LX, HO, LZ], [LX, HO, LZ], D([LX, 0, LZ]), D([-LX, 0, LZ])]); c.fillStyle = rgb(mix(kleur, [255, 255, 255], .3), a * .55); c.fill(); c.restore(); }
/** Een paar munten springen eruit als het deksel openvliegt. */
function spetters(c, s) { for (let i = 0; i < 16; i++) { const k = s.spat - toeval(i + 5) * .12; if (k <= 0 || k > 1.5) continue; const a = (toeval(i) - .5) * 1.9, v = 1.7 + toeval(i + 30) * 1.1, [x, y] = P([(toeval(i + 60) - .5) * 1.2, HO, 0]); c.globalAlpha = 1 - zacht(1, 1.5, k); munt(c, x + Math.sin(a) * v * k * .8, y - Math.cos(a) * v * k + 1.9 * k * k, .062, k * 9 + i, .25 + .7 * Math.abs(Math.sin(k * 11 + i)), i % 5 === 0, 1); } c.globalAlpha = 1; }

/** De stand op `t` seconden na de tik. `klaar` is het moment waarop de kaarten komen. */
export const FILM = { kist: { klaar: 2.7 }, mimic: { klaar: 1.5 } };
export function stand(t, mimic) {
  if (t < 0) return { hoek: 0, licht: .0, slot: 0, schud: 0 };
  const slot = rem(t / 1.05), klik = Math.max(0, 1 - Math.abs(t - .98) / .09), schud = klik * .7;   // de sleutel gaat om, en je ziet de klik
  if (!mimic) return { slot, schud, hoek: 1.9 * (t < 1.05 ? 0 : .09 * zacht(1.05, 1.35, t) + .91 * veer((t - 1.4) / 1.5)), licht: .35 * zacht(1.05, 1.35, t) + .65 * zacht(1.4, 2, t), spat: t - 1.55 };
  // de mimic: een kier, twee ogen, en dan hapt hij
  const hap = (m, br = .16) => Math.max(0, 1 - Math.abs(t - m) / br), rust = .78 + .05 * Math.sin(t * 2.1);
  const open = t < 1.05 ? 0 : t < 1.5 ? .2 * zacht(1.05, 1.3, t) : .2 + (rust - .2) * veer((t - 1.5) / .7);
  const dicht = Math.max(hap(2.5), hap(2.85), hap(5.2 + Math.floor(Math.max(0, t - 4) / 3.4) * 3.4));
  return { slot, hoek: open * (1 - dicht * .94), licht: 0, schud: schud + hap(1.55, .3) + dicht * .9, gif: t };
}

/** Een levende kist op een canvas. `open(klaar)` speelt hem af, `staat()` slaat dat over. */
export function maakKist(canvas, { kleur = KLEUR[''], munten = true, mimic = false, stil = false } = {}) {
  const c = canvas.getContext('2d'); let start = 0, tik = 0, beeld = 0, weg = false; const nul = performance.now();
  const een = (nu) => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), b = canvas.clientWidth || r.width, h = canvas.clientHeight || r.height; if (!b) return;
    if (canvas.width !== Math.round(b * dpr)) { canvas.width = Math.round(b * dpr); canvas.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); const t = (nu - nul) / 1000, s = stand(start ? (nu - start) / 1000 : -1, mimic);
    // af en toe rammelt er iets in een dichte kist
    if (!start && !stil) { const k = t % 4.6; s.schud = k > 3.9 && k < 4.35 ? .55 * Math.sin((k - 3.9) / .45 * Math.PI) : 0; }
    teken(c, b, h, { ...s, t: stil ? 0 : t, kleur, munten, mimic });
  };
  const lus = (nu) => { if (weg || !canvas.isConnected) return; een(nu); beeld = requestAnimationFrame(lus); };
  if (stil) requestAnimationFrame(een); else beeld = requestAnimationFrame(lus);
  return {
    open(klaar) { start = performance.now(); if (stil) start -= 9000; een(performance.now()); tik = setTimeout(klaar, stil ? 200 : FILM[mimic ? 'mimic' : 'kist'].klaar * 1000); },
    staat() { start = performance.now() - 9000; requestAnimationFrame(een); },
    stop() { weg = true; cancelAnimationFrame(beeld); clearTimeout(tik); },
  };
}
