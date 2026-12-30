// De klokkentoren van de Cleric: trek aan het touw tot de klok slaat, en elke
// Channel Divinity rolt over het kerkhof. De slinger staat in klokspel.js, de klok,
// de toren en de ondoden in toren.js. Hier staan het beeld, de klank en het scherm.
import { api } from './api.js?v=336';
import { reeks } from './sigil.js?v=4';
import { maakKlok } from './klokspel.js?v=3';
import { DORPEL, HORIZON, klok, ondode, ONDOOD, toren, uitzicht, wijd } from './toren.js?v=3';
import { meng } from './subklasse.js?v=1';
import { isStil, speel, toon, vlaag, wek, zetStil } from './werkbank-klank.js?v=8';

const $ = (id) => document.getElementById(id), ic = (n, o) => window.icon?.(n, o) || '', wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const knip = (x) => Math.max(0, Math.min(1, x)), zacht = (x) => { x = knip(x); return x * x * (3 - 2 * x); }, TAU = Math.PI * 2;
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

// ── Klank ── Een klok klinkt niet als een snaar: zijn boventonen passen niet netjes op
// elkaar. De kleine terts erboven maakt hem plechtig, en de lage "hum" blijft het langst.
const DELEN = [[.5, 6, .2], [1, 4.2, .24], [1.2, 3, .15], [1.5, 2.2, .09], [2, 2.4, .17], [2.67, 1.1, .07], [3.01, .9, .06], [4.17, .5, .05], [5.43, .3, .035]];
const KLANK = {
  slag: (c, u, { f = 175, hard = 1 }) => { for (const [k, duur, vol] of DELEN) { toon(c, u, { f: f * k, duur: duur * (.5 + hard * .5), vol: vol * hard }); if (k < 2.1) toon(c, u, { f: f * k * 1.004, duur: duur * .8, vol: vol * .45 * hard }); } vlaag(c, u, { f: f * 9, q: .8, duur: .05, vol: .3 * hard }); },
  touw: (c, u) => { vlaag(c, u, { f: 900, naar: 420, q: 1.4, in: .03, duur: .2, vol: .1 }); toon(c, u, { f: 88, naar: 62, in: .02, duur: .16, vol: .13 }); },
  kraak: (c, u) => { for (let i = 0; i < 5; i++) vlaag(c, u, { f: 260 + i * 34, q: 12, op: i * .032, in: .006, duur: .035, vol: .16 }); },
  tegen: (c, u) => { toon(c, u, { f: 130, naar: 70, duur: .22, vol: .2, vorm: 'triangle' }); KLANK.kraak(c, u); },
  vlucht: (c, u) => { for (let i = 0; i < 4; i++) { const f = 210 + i * 37; toon(c, u, { f, naar: f * .5, op: i * .13, in: .08, duur: .7, vol: .05, vorm: 'sawtooth' }); } vlaag(c, u, { f: 700, naar: 1900, q: .7, in: .3, duur: 1.3, vol: .1 }); },
  licht: (c, u, { f = 175 }) => [2, 2.5, 3, 4, 5].forEach((k, i) => toon(c, u, { f: f * k, op: i * .08, in: .03, duur: 1.6, vol: .06 })),
  schade: (c, u) => { vlaag(c, u, { f: 2600, naar: 500, q: .6, duur: .6, vol: .3 }); toon(c, u, { f: 170, naar: 38, duur: .7, vol: .42 }); },
  kies: (c, u) => toon(c, u, { f: 988, duur: .16, vol: .05 }),
};
const klank = (soort, wat = {}) => speel(KLANK[soort], wat);

// ── Het beeld ────────────────────────────────────────────────────────────────
// Hoe wat er na een slag in de lucht hangt beweegt: [omlaag per seconde, zwaai, draai, maat].
const GANG = { bloei: [.09, .05, 1, .02], schemer: [.015, .02, .2, .012], dageraad: [-.05, .01, 0, .02], zwaarden: [.42, 0, 0, .04], dubbel: [.08, .07, 1.2, .024], bladzijden: [.07, .09, .8, .026], blaadjes: [.1, .09, 1.5, .02], onweer: [.9, 0, 0, .009], schimmen: [-.07, .05, .15, .034], runen: [-.02, .02, .3, .026], vonken: [-.22, .04, 0, .01], ketens: [.13, .01, .6, .02], duiven: [-.12, .06, .15, .03] };
/** Tekent de toren. `K` is de lopende klok uit klokspel.js. */
export function maakBeeld(doek) {
  const c = doek.getContext('2d'); let G = null, B = 1, H = 1, r = 1, D = toren(''), P = null, K = maakKlok(0), zaad = 1, golven = [], doden = [], as = [], flits = 0, druk = 0, eind = null, mensen = [], hint = true, schade = '', tel = 0;
  const prent = new Map(), nu = () => performance.now() / 1000;
  const past = () => { const q = doek.getBoundingClientRect(), dp = Math.min(innerWidth > 1500 ? 1.4 : 2, window.devicePixelRatio || 1), b = Math.round(q.width * dp), h = Math.round(q.height * dp); if (!b || !h) return false; if (!G || b !== B || h !== H) { const nieuw = !G; B = doek.width = b; H = doek.height = h; G = uitzicht(D, reeks(`klok${D.id}${zaad}`), B, H); r = G.r; P = { teken: new Path2D(D.teken), deel: new Path2D(D.deel) }; if (nieuw && !doden.length) roep(); } return true; };
  // Ze komen van de rand van het kerkhof en lopen op de toren af.
  function roep() { const n = r > .6 ? 11 : 7, z = reeks(`dood${zaad}`); doden = Array.from({ length: n }, (_, i) => { const kant = i % 2 ? 1 : -1; return { i, x: kant * (.12 + (Math.floor(i / 2) + z() * .7) / (n / 2) * (r * .95 - .12)), d: .04 + z() * .5, soort: ONDOOD[i % 5 === 4 ? 2 : i % 2], gang: .8 + z() * .5, f: z() * 6, stoot: 0, weg: 0, op: 0, brand: 0 }; }); }
  const plek = (o) => [o.x * (1 - o.d * .38), HORIZON + .042 + o.d * .235, .072 + o.d * .15];
  const vel = (pad, x, y, m, h, kleur, a, breed = 1) => { c.save(); c.translate(x, y); c.rotate(h); c.scale(m / 24 * breed, m / 24); c.translate(-12, -12); c.globalAlpha = a; c.fillStyle = kleur; c.fill(pad, 'evenodd'); c.restore(); };
  const gloed = (x, y, m, kleur, a) => { const g = c.createRadialGradient(x, y, 0, x, y, m); g.addColorStop(0, kleur); g.addColorStop(1, `${kleur}00`); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, a); c.fillStyle = g; c.fillRect(x - m, y - m, m * 2, m * 2); c.restore(); };
  function hemel(t, op) {
    const x = -Math.min(r * .5, .4), y = .27, w = D.hemel, maan = (q, m) => { gloed(x, y, m * 5, q, .32); c.fillStyle = q; c.beginPath(); c.arc(x, y, m, 0, TAU); c.fill(); };
    if (w === 'maan' || w === 'sterren' || w === 'daken' || w === 'mist') { const m = w === 'maan' ? .062 : .036; maan(meng('#f4f0dc', D.licht, .35), m); c.fillStyle = 'rgba(90,90,110,.16)'; for (const [a, b, q] of [[-.3, -.2, .22], [.25, .15, .3], [-.1, .45, .16], [.4, -.4, .13]]) { c.beginPath(); c.arc(x + a * m, y + b * m, q * m, 0, TAU); c.fill(); } }
    if (w === 'sikkel') { gloed(x, y, .28, D.licht, .3); vel(new Path2D('M17 2A10.500 10.500 0 1 0 17 22A12 12 0 0 1 17 2Z'), x, y, .12, -.4, '#fff4dc', 1); }
    // Zonsopgang: hij hangt al te gloren, en bij Light komt hij na de laatste slag op.
    if (w === 'gloren') { const f = D.weer === 'dageraad' ? op : 0, zy = HORIZON + .03 - f * .2; gloed(0, zy, .5 + f * .7, D.licht, D.weer === 'dageraad' ? .4 + f * .4 : .4); if (f > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(0, zy); c.rotate(rustig() ? 0 : t * .04); c.fillStyle = D.licht; for (let i = 0; i < 18; i++) { c.rotate(TAU / 18); c.globalAlpha = f * (.05 + .05 * Math.sin(t * 2 + i * 2)); c.beginPath(); c.moveTo(0, 0); c.lineTo(1.3, -.09); c.lineTo(1.3, .09); c.fill(); } c.restore(); } c.fillStyle = '#fffbe4'; c.beginPath(); c.arc(0, zy, .07 + f * .02, 0, TAU); c.fill(); }
  }
  const schicht = (x, y0, y1, z, dik) => { const q = reeks(`s${z}`); c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; for (const [d, a, k] of [[dik * 5, .25, D.licht], [dik * 1.6, .8, D.licht], [dik * .7, 1, '#ffffff']]) { const w = reeks(`s${z}`); c.strokeStyle = k; c.globalAlpha = a; c.lineWidth = d; c.beginPath(); c.moveTo(x + .06, y0); for (let i = 1; i <= 9; i++) c.lineTo(x + (i === 9 ? 0 : (w() - .5) * .12), y0 + (y1 - y0) * i / 9); c.stroke(); } q(); c.restore(); };
  // Wat er bij je domein in de lucht hangt: een beetje altijd, na een slag veel meer.
  function lucht(t, voor) {
    const [zak, zwaai, draai, maat] = GANG[D.weer], n = D.weer === 'onweer' ? 70 : 34; if (rustig()) return;
    for (let i = 0; i < n; i++) { if ((i % 3 === 0) !== voor) continue; const a = (i * .618034) % 1, q = (i * .381966 + .13) % 1, d = .55 + (i % 5) * .16, zie = D.weer === 'onweer' ? .5 + druk * .4 : (i < 6 ? .4 : 0) + knip(druk * 1.6 - i / n * .6) * .85; if (zie <= .02) continue;
      const y = (((q + zak * t * d) % 1.15) + 1.15) % 1.15 - .08, x = (a - .5) * r * 2.1 + Math.sin(t * .8 + i * 1.7) * zwaai + (D.weer === 'onweer' ? -y * .12 : 0) + (D.weer === 'duiven' ? ((t * .05 * d) % .4) : 0), m = maat * d * (voor ? 1.5 : 1), kaatst = draai > .5 ? Math.cos(t * 1.6 + i) : 1;
      if (D.weer === 'onweer') { c.strokeStyle = D.licht; c.globalAlpha = zie * .5; c.lineWidth = .0016 * d; c.beginPath(); c.moveTo(x, y); c.lineTo(x - .006, y + .045 * d); c.stroke(); } else vel(P.deel, x, y, m, draai ? Math.sin(t * draai + i) * draai * .8 : 0, i % 4 ? D.licht : D.metaal[2], zie * (i % 4 ? .8 : 1), Math.abs(kaatst) < .15 ? .15 : kaatst); }
    c.globalAlpha = 1;
  }
  function lopers(t, dt) {
    for (const o of doden) {
      o.op = Math.min(1, o.op + dt * .7); o.stoot = Math.max(0, o.stoot - dt);
      if (o.vlucht) { o.weg = Math.min(1, o.weg + dt * 2); o.x += Math.sign(o.x || 1) * dt * (.2 + o.d * .18) * o.gang; o.d = Math.max(0, o.d - dt * .07); if (o.brand) { o.brand += dt * .75; if (!rustig() && Math.random() < dt * 26) { const [x, y, m] = plek(o); as.push({ x: x + (Math.random() - .5) * m * .4, y: y - Math.random() * m, van: t, dx: (Math.random() - .5) * .06, m: .004 + Math.random() * .008 }); } } }
      else { o.weg = Math.max(0, o.weg - dt * 1.5); if (o.stoot > 0) { o.d = Math.max(0, o.d - dt * .17); o.weg = Math.min(.8, o.weg + dt * 5); } else if (o.d < .8 && !rustig()) o.d += dt * .024 * o.gang; }
    }
    doden = doden.filter(o => Math.abs(o.x) < r + .25 && o.brand < 1); doden.sort((a, b) => a.d - b.d);
    for (const o of doden) { const [x, y, m] = plek(o), kant = (o.vlucht ? 1 : -1) * Math.sign(o.x || 1), geest = o.soort === 'geest', kl = geest ? meng(G.ver, '#ffffff', .62) : meng('#080b0c', G.ver, .28 * (1 - o.d));
      c.save(); c.globalAlpha = .4 * o.op; c.fillStyle = '#000000'; c.beginPath(); c.ellipse(x, y, m * .26, m * .05, 0, 0, TAU); c.fill(); c.translate(x, y); c.scale(m * kant, m); c.globalAlpha = o.op * (geest ? .62 : 1) * (1 - zacht((o.brand - .35) * 1.8)); ondode(c, o.soort, t * (o.vlucht ? 9 : 2.4) * o.gang + o.f, o.weg, o.brand ? meng(kl, D.licht, zacht(o.brand * 1.6)) : kl, geest ? '#10161a' : '#c8f08a', geest ? null : meng(kl, D.licht, .85)); c.restore(); }
    as = as.filter(a => t - a.van < 1.1); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = D.licht; for (const a of as) { const f = (t - a.van) / 1.1; c.globalAlpha = 1 - f; c.beginPath(); c.arc(a.x + a.dx * f, a.y - f * .1, a.m * (1 - f * .6), 0, TAU); c.fill(); } c.restore();
  }
  // Een slag: een ring over het land, en een ring door de lucht.
  function ringen(t) {
    golven = golven.filter(g => t - g.van < 1.7);
    for (const g of golven) { const f = (t - g.van) / 1.7, e = 1 - (1 - f) ** 2, a = (1 - f) * .8, R = .1 + e * (r + .55); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = g.kleur; for (const [d, q] of [[.045, .22], [.012, .75], [.004, 1]]) { c.globalAlpha = a * q; c.lineWidth = d * (1 - f * .5); c.beginPath(); c.ellipse(0, .78, R, R * .27, 0, 0, TAU); c.stroke(); } c.globalAlpha = a * .4; c.lineWidth = .005; c.beginPath(); c.arc(0, .42, .16 + e * .8, 0, TAU); c.stroke(); c.restore();
      if (!rustig()) for (let i = 0; i < 16; i++) { const h = i / 16 * TAU + g.van, x = Math.cos(h) * R, y = .78 + Math.sin(h) * R * .27; if (y < HORIZON) continue; vel(P.deel, x, y - Math.sin(f * Math.PI) * .05, .026 + .02 * Math.sin(h), h + f * 3, g.kleur, a); } }
  }
  function touw(t) {
    const x = .172, y0 = .115, zak = K.h * .13 + zacht(K.touw) * .022, y = .69 + zak, sl = K.touw * Math.sin(t * 34) * .004, goed = K.nu() && hint; c.lineCap = 'round';
    for (const [d, k] of [[.0115, '#2a1c0e'], [.0085, '#b89664']]) { c.strokeStyle = k; c.lineWidth = d; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + sl * 3, (y0 + y) / 2, x, y); c.lineTo(x - .002, y + .16); c.stroke(); }
    c.strokeStyle = 'rgba(60,38,16,.7)'; c.lineWidth = .0018; for (let q = y0 + .01 + ((zak + 1) % .014); q < y + .16; q += .014) { c.beginPath(); c.moveTo(x - .004, q); c.lineTo(x + .004, q + .006); c.stroke(); }
    // De greep: de wollen streep waar een klokkenluider zijn handen houdt.
    if (goed) gloed(x, y + .06, .12, D.licht, .55 + .3 * Math.sin(t * 9)); c.save(); c.beginPath(); c.roundRect(x - .0165, y, .033, .12, .014); c.fillStyle = meng(D.metaal[1], '#7a1c14', .35); c.fill(); c.clip(); c.strokeStyle = D.licht; c.lineWidth = .011; for (let i = -1; i < 7; i++) { c.beginPath(); c.moveTo(x - .03, y + i * .026 + .02); c.lineTo(x + .03, y + i * .026 - .004); c.stroke(); } c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + .005, y, .02, .12); c.restore();
    if (hint) { c.strokeStyle = D.licht; c.lineWidth = .0065; c.lineJoin = 'round'; for (let i = 0; i < 2; i++) { const q = rustig() ? 0 : (t * 1.3 + i * .5) % 1; c.globalAlpha = goed ? Math.sin(q * Math.PI) : .16; const v = y + .142 + q * .05; c.beginPath(); c.moveTo(x - .015, v); c.lineTo(x, v + .012); c.lineTo(x + .015, v); c.stroke(); } c.globalAlpha = 1; }
  }
  function hangt(h, a) {
    c.save(); c.globalAlpha = a; c.translate(0, .115); c.save(); c.rotate(h); c.strokeStyle = '#1c1208'; c.lineWidth = .017; c.beginPath(); c.arc(0, 0, .172, 0, TAU); c.stroke(); c.strokeStyle = '#6a4826'; c.lineWidth = .011; c.stroke(); c.strokeStyle = '#4c321a'; c.lineWidth = .012; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(Math.cos(i * TAU / 8) * .168, Math.sin(i * TAU / 8) * .168); c.lineTo(-Math.cos(i * TAU / 8) * .168, -Math.sin(i * TAU / 8) * .168); c.stroke(); } c.fillStyle = '#3a2612'; c.fillRect(-.075, -.028, .15, .06); c.fillStyle = 'rgba(255,220,160,.16)'; c.fillRect(-.075, -.028, .15, .008); klok(c, D, { klepel: K.klepel - K.h, gloed: flits * .55, pad: P.teken }); c.restore(); c.fillStyle = '#8a8276'; c.beginPath(); c.arc(0, 0, .011, 0, TAU); c.fill(); c.restore();
  }
  // Wie je geneest staat op de dorpel, met zijn gezicht in een ring.
  function volk(t, op) {
    if (!mensen.length) return; const m = Math.min(.068, (wijd(r) * 1.7) / mensen.length / 2.3), st = m * 2.35, y = DORPEL - m - .005;
    mensen.forEach((p, i) => { const x = (i - (mensen.length - 1) / 2) * st, im = prent.get(p.id), f = eind?.soort === 'genees' ? knip(op * 2.4 - i * .18) : 0; if (f > 0 && f < 1) { const q = zacht(f), a = x * q, b = .48 + (y - .48) * q; gloed(a, b, .1, D.licht, 1); vel(P.deel, a, b, .05, t * 3, '#ffffff', 1); } const na = eind?.soort === 'genees' ? knip(op * 2.4 - i * .18 - 1) : 0; if (na > 0) gloed(x, y, m * 3.2, D.licht, 1 - na * .55);
      c.save(); c.beginPath(); c.arc(x, y, m, 0, TAU); c.fillStyle = '#2c2436'; c.fill(); c.clip(); if (im?.naturalWidth) { const v = Math.min(im.naturalWidth, im.naturalHeight), [fx, fy] = String(p.focus || '50% 20%').match(/[\d.]+/g)?.map(z => z / 100) || [.5, .2]; c.drawImage(im, (im.naturalWidth - v) * fx, (im.naturalHeight - v) * (fy ?? .2), v, v, x - m, y - m, m * 2, m * 2); } else { c.fillStyle = D.licht; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${m}px Cinzel, serif`; c.fillText((p.naam || '?').slice(0, 1), x, y + m * .06); } c.restore();
      c.strokeStyle = '#1a1208'; c.lineWidth = .011; c.beginPath(); c.arc(x, y, m, 0, TAU); c.stroke(); c.strokeStyle = na > 0 ? '#ffffff' : D.metaal[1]; c.lineWidth = .006; c.stroke(); });
  }
  function teken(tijd, dt = .016) {
    if (!past()) return; const t = tijd / 1000, op = eind ? knip((t - eind.van) / 2.2) : 0; flits = Math.max(0, flits - dt * 1.3); druk = Math.max(eind && D.weer ? .75 * op : 0, druk - dt * .32);
    const tril = flits > .55 && !rustig() ? Math.sin(t * 74) * (flits - .55) * .011 : 0; c.setTransform(H, 0, 0, H, B / 2, tril * H); c.globalAlpha = 1; const beeld = (d) => c.drawImage(d, -r, 0, r * 2, 1);
    beeld(G.lucht); hemel(t, eind?.groot ? zacht(op) : 0);
    if (D.weer === 'onweer') { if (flits > .5) { c.fillStyle = D.licht; c.globalAlpha = (flits - .5) * .5; c.fillRect(-r, 0, r * 2, HORIZON + .05); c.globalAlpha = 1; schicht(((tel * .37) % 1 - .5) * r * 1.3, .02, HORIZON, tel, .004); } }
    beeld(G.land);
    // Na de laatste slag van je domein ligt zijn teken als licht over het kerkhof.
    if (eind?.groot) { const a = zacht(op * 1.8), m = Math.min(.62, r * 1.35) * (.8 + .2 * a); c.save(); c.translate(0, .765); c.scale(1, .4); gloed(0, 0, m * .8, D.licht, a * .6); c.globalCompositeOperation = 'lighter'; c.strokeStyle = D.licht; c.globalAlpha = a * .8; c.lineWidth = .009; c.beginPath(); c.arc(0, 0, m * .66, -Math.PI / 2, -Math.PI / 2 + TAU * a); c.stroke(); vel(P.teken, 0, 0, m * .92, 0, D.licht, a * .7); c.restore(); }
    lucht(t, false); lopers(t, dt); ringen(t);
    // Grondmist, die voor een slag opzij gaat.
    for (let i = 0; i < 6; i++) { const a = (((i * .29 + t * .008 * (1 + i % 3)) % 1.3) - .15 - .5) * r * 2.2, y = HORIZON + .06 + i * .045, g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, G.mist); g.addColorStop(1, `${G.mist}00`); c.save(); c.globalAlpha = (D.hemel === 'mist' ? .34 : .17) * (1 - flits * .7); c.translate(a, y); c.scale(.34, .035); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
    // Schemering: een koepel van zacht licht over wie erin staat.
    if (eind?.groot && D.weer === 'schemer') { const f = zacht(op); c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.ellipse(0, .86, .5 * f, .46 * f, 0, Math.PI, TAU); c.closePath(); const g = c.createRadialGradient(0, .86, .1, 0, .86, .5); g.addColorStop(0, `${D.licht}00`); g.addColorStop(.8, `${D.licht}30`); g.addColorStop(1, `${D.licht}90`); c.fillStyle = g; c.fill(); c.strokeStyle = D.licht; c.globalAlpha = .8 * f; c.lineWidth = .004; c.stroke(); c.restore(); }
    if (eind?.soort === 'ingrijpen') { const f = zacht(op); c.save(); c.globalCompositeOperation = 'lighter'; for (const [b, a] of [[.34, .16], [.2, .22], [.09, .4]]) { const g = c.createLinearGradient(-b, 0, b, 0); g.addColorStop(0, `${D.licht}00`); g.addColorStop(.5, D.licht); g.addColorStop(1, `${D.licht}00`); c.fillStyle = g; c.globalAlpha = a * f * (1 + .12 * Math.sin(t * 3 + b * 9)); c.beginPath(); c.moveTo(-b * .35, 0); c.lineTo(b * .35, 0); c.lineTo(b * 1.2, .84); c.lineTo(-b * 1.2, .84); c.fill(); } c.restore(); }
    if (eind?.soort === 'schade') { const f = (t - eind.van) / .9, [x, y] = eind.plek; if (f < 1) { schicht(x, .5, y, 7 + ((t * 14) | 0), .009 * (1 - f)); gloed(x, y - .05, .3, schade, 1 - f); } }
    lucht(t, true); if (flits > 0) gloed(0, .42, .75, D.licht, flits * .3);
    beeld(G.boog); if (D.weer === 'dubbel') for (const k of [-1, 1]) hangt(K.h * .8 + k * (.16 + .3 * (eind?.groot ? zacht(op) : flits * .4)), .13 + .3 * (eind?.groot ? zacht(op) : flits * .5)); hangt(K.h, 1); volk(t, op); touw(t);
    if (K.nodig) for (let i = 0; i < K.nodig; i++) { const x = (i - (K.nodig - 1) / 2) * .042; c.beginPath(); c.arc(x, .953, .0125, 0, TAU); c.fillStyle = i < K.geteld ? D.licht : 'rgba(0,0,0,.45)'; c.fill(); c.strokeStyle = D.licht; c.lineWidth = .003; c.stroke(); if (i < K.geteld) gloed(x, .953, .045, D.licht, .6); }
    c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createRadialGradient(B / 2, H * .5, H * .42, B / 2, H * .5, Math.max(B, H) * .8); g.addColorStop(0, 'rgba(4,4,10,0)'); g.addColorStop(1, 'rgba(4,4,10,.5)'); c.fillStyle = g; c.fillRect(0, 0, B, H);
  }
  return {
    teken, zet(k) { K = k; }, wie(sub) { const n = toren(sub); if (n !== D) { D = n; G = null; doden = []; } }, get toren() { return D; }, hint(a) { hint = a; },
    mensen(l) { mensen = l; for (const p of l) if (!prent.has(p.id)) { const im = new Image(); im.src = p.url || api.thumbUrl(p.thumb || p.id); prent.set(p.id, im); } },
    slag(hard = 1) { tel++; flits = Math.max(flits, hard); druk = Math.min(1, druk + .5 * hard); golven.push({ van: nu(), kleur: D.licht }); for (const o of doden) if (!o.vlucht) o.stoot = .55 * hard; },
    /** Wat er na de laatste slag gebeurt: `turn`, `genees`, `schade`, `domein` of `ingrijpen`. */
    einde(soort, wat = {}) { const voor = doden.at(-1); schade = wat.schade === 'Necrotic' ? '#8ce06a' : '#fff0a8'; eind = { soort, van: nu(), groot: soort === 'domein' || soort === 'ingrijpen', plek: voor ? plek(voor).slice(0, 2) : [0, .8] }; flits = 1; if (soort === 'turn' || soort === 'ingrijpen') for (const o of doden) { o.vlucht = true; if (wat.sear || soort === 'ingrijpen') o.brand = .001 + (o.i % 4) * .06; } if (soort === 'schade' && voor) { voor.vlucht = true; voor.brand = .3; } },
    schoon() { eind = null; if (doden.length < 5) { zaad++; roep(); } },
  };
}

// ── Het scherm ───────────────────────────────────────────────────────────────
let _h = null, _beeld = null, _K = maakKlok(0), _raf = 0, _laatst = 0, _bezig = false, _na = false, _keus = '', _soort = 'genees', _doel = '', _naar = '', _wie = {}, _regelTot = 0, _spreuk = '', _ooit = false;
const cleric = () => _h?.kracht()?.klassen.find(k => k.id === 'cleric'), Q = () => cleric()?.klok, aan = () => $('kl-overlay')?.classList.contains('sb-open');
const _actie = (id) => cleric()?.acties.find(a => a.id === id), _id = () => (_keus === 'spark' ? (_soort === 'genees' ? 'spark-heal' : 'spark-dmg') : _keus);
/** De keuzes: Divine Spark is er één, met drie kanten. */
const _keuzes = () => { const l = cleric().acties.filter(a => a.klok), uit = [{ id: 'spark', label: 'Divine Spark' }]; for (const a of l) if (!a.id.startsWith('spark')) uit.push(a); return [uit.find(a => a.id === 'turn-undead'), uit[0], ...uit.slice(1).filter(a => a.sub), uit.find(a => a.id === 'ingrijpen')].filter(Boolean); };
const _plaats = (p, a) => (a?.half ? p.half : p.ruimte), _som = () => Object.values(_wie).reduce((n, x) => n + x, 0);

function _bouw() {
  if ($('kl-overlay')) return;
  const el = document.createElement('div'); el.id = 'kl-overlay'; el.className = 'sb-overlay sd-overlay kl-overlay';
  el.innerHTML = `
    <div class="sb-balk"><span></span><span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="kl-geluid"></button>${window._helpBtn?.('klok') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="kl-dicht" title="Sluiten" aria-label="Sluit de klokkentoren">${ic('x')}</button></span></div>
    <div class="sd-tafel">
      <div class="sd-beeld"><canvas id="kl-doek" tabindex="0" role="application" aria-label="Trek aan het touw met een tik of de spatiebalk"></canvas>
        <div class="sd-regel" id="kl-regel" aria-live="polite"></div><div class="sd-uitslag" id="kl-uitslag" aria-live="polite"></div></div>
      <div class="sd-brief" id="kl-brief"></div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f), doek = $('kl-doek'); _beeld = maakBeeld(doek); _beeld.zet(_K);
  op('kl-dicht', sluit); op('kl-geluid', () => { zetStil(!isStil()); _tekenGeluid(); klank('kies'); }); el.addEventListener('pointerdown', wek);
  doek.addEventListener('pointerdown', (e) => { e.preventDefault(); doek.focus({ preventScroll: true }); _trek(); });
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit(); const k = e.target.closest('[data-kl]'); if (!k || _bezig) return; const w = k.dataset.w, n = +k.dataset.n;
    ({ keus: () => { _keus = w; _wie = {}; _beginWie(); _klaarzetten(); }, soort: () => { _soort = w; _klaarzetten(); }, doel: () => { _doel = _doel === w ? '' : w; _klaarzetten(); }, naar: () => { _naar = w; _klaarzetten(); }, mee: () => { if (_wie[w]) delete _wie[w]; else _wie[w] = 1; _klaarzetten(); }, hp: () => { _hp(w, n); _klaarzetten(); }, luid: _luid })[k.dataset.kl]?.(); if (k.dataset.kl !== 'luid') klank('kies');
  });
  el.addEventListener('input', (e) => { if (e.target.id === 'kl-spreuk') _spreuk = e.target.value; });
  document.addEventListener('keydown', (e) => { if (!aan() || $('modal-overlay')?.classList.contains('active')) return; if (e.key === 'Escape') return sluit(); if ((e.key === ' ' || e.key === 'ArrowDown') && !e.repeat && !e.target.closest?.('input, button')) { e.preventDefault(); _trek(); } });
}
function _tekenGeluid() { const k = $('kl-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit'; k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t); }
const _zeg = (t) => { _regelTot = t ? performance.now() + 4600 : 0; const el = $('kl-regel'); if (t) { el.textContent = t; el.classList.add('is-boven'); } el.classList.toggle('is-aan', !!t); };

// Preserve Life: vul zelf aan wie het nodig heeft, of verzet het per vijf.
function _beginWie() { const a = _actie(_id()), l = Q().leden; if (!_naar || !l.some(p => p.id === _naar)) _naar = [...l].sort((x, y) => (y.ruimte ?? 0) - (x.ruimte ?? 0))[0]?.id || ''; if (a?.soort === 'verdeel' && !a.totaal && l.find(p => p.id === _naar)?.ruimte !== 0) _wie[_naar] = 1; if (!a?.totaal) return; let over = a.totaal; for (const p of [...l].sort((x, y) => (y.half ?? 0) - (x.half ?? 0))) { const n = Math.min(over, _plaats(p, a) ?? 0); if (n) { _wie[p.id] = n; over -= n; } } }
function _hp(w, n) { const a = _actie(_id()), p = Q().leden.find(x => x.id === w), was = _wie[w] || 0, tot = Math.min(_plaats(p, a) ?? a.totaal, was + a.totaal - _som()), v = Math.max(0, Math.min(tot, was + n)); if (v) _wie[w] = v; else delete _wie[w]; }
/** Waarom dit nu niet kan; leeg als het kan. */
function _mis() { const a = _actie(_id()); if (!a) return 'Kies wat je luidt'; if (!a.beschikbaar) return a.waarom === 'Loopt al' ? `${a.label} loopt al` : a.bron === 'ingrijpen' ? 'Divine Intervention komt terug na een Long Rest' : 'Je Channel Divinity is op. Een Short Rest geeft er één terug.'; if (a.soort === 'verdeel' && !_som()) return a.totaal ? 'Er is nog niemand om te genezen' : 'Kies eerst wie je geneest'; return ''; }
const _wieIsHet = () => { const a = _actie(_id()), l = Q().leden; return !a ? [] : a.soort === 'verdeel' ? l.filter(p => _wie[p.id]) : a.doel === 'bondgenoot' ? l.filter(p => p.id === _naar) : []; };
function _klaarzetten() { const mis = _mis(); _K.opnieuw(mis ? 0 : Q().luidt.find(x => x.id === _id())?.slagen || 1, _K.hoogte() > .75); if (_na) { _na = false; _beeld.schoon(); $('kl-uitslag').className = 'sd-uitslag kl-uitslag'; } _beeld.mensen(_wieIsHet()); _tekenBrief(); }

function _tekenBrief() {
  const k = cleric(), q = Q(), el = $('kl-brief'), y = el.scrollTop; if (!q) return; const a = _actie(_id()), ch = k.bronnen.find(b => b.key === 'channel') || { over: 0, max: 0 }, wat = q.luidt.find(x => x.id === _id()), v = _h.kracht().vijanden || [];
  const knop = (soort, w, label, is, extra = '') => `<button data-kl="${soort}" data-w="${esc(w)}" aria-pressed="${is}">${esc(label)}${extra}</button>`, vol = (p) => (_plaats(p, a) === 0 ? ' <i>vol</i>' : '');
  let wie = ''; if (a?.soort === 'verdeel' && a.totaal) wie = `<div class="kl-verdeel"><h2>${_som()} van ${a.totaal} HP</h2>${q.leden.map(p => { const n = _wie[p.id] || 0, pl = _plaats(p, a), max = pl ?? a.totaal; return `<div><b>${esc(p.naam)}</b><button data-kl="hp" data-w="${esc(p.id)}" data-n="-5" aria-label="Minder voor ${esc(p.naam)}"${n ? '' : ' disabled'}>${ic('minus')}</button><strong>${n}</strong><button data-kl="hp" data-w="${esc(p.id)}" data-n="5" aria-label="Meer voor ${esc(p.naam)}"${n < max && _som() < a.totaal ? '' : ' disabled'}>${ic('plus')}</button></div>`; }).join('')}</div>`;
  else if (a?.soort === 'verdeel') wie = `<div class="sd-doelen"><h2>Wie raak je aan?</h2>${q.leden.map(p => knop('mee', p.id, p.naam, !!_wie[p.id], vol(p))).join('')}</div>`;
  else if (a?.doel === 'bondgenoot') wie = `<div class="sd-doelen"><h2>Wie?</h2>${q.leden.map(p => knop('naar', p.id, p.naam, p.id === _naar, a.soort === 'genees' ? vol(p) : '')).join('')}</div>`;
  else if (a?.soort === 'worp' && v.length) wie = `<div class="sd-doelen"><h2>Op wie?</h2>${v.map(x => knop('doel', x.id, x.naam, x.id === _doel)).join('')}</div>`;
  else if (a?.vrij) wie = `<label class="jg-naam">Welke spreuk?<input id="kl-spreuk" maxlength="60" autocomplete="off" value="${esc(_spreuk)}"></label>`;
  el.innerHTML = `<h1>Channel Divinity <i class="jg-bollen" role="img" aria-label="${ch.over} van ${ch.max}">${Array.from({ length: ch.max }, (_, i) => `<u${i < ch.over ? ' class="is-vol"' : ''}></u>`).join('')}</i></h1>
    <div class="sd-doelen kl-keuzes">${_keuzes().map(x => knop('keus', x.id, x.label, x.id === _keus)).join('')}</div>
    ${_keus === 'spark' ? `<div class="kl-soort">${[['genees', 'Genezen'], ['Radiant', 'Radiant'], ['Necrotic', 'Necrotic']].map(([w, l]) => knop('soort', w, l, w === _soort)).join('')}</div>` : ''}
    ${a ? `<p class="kl-regel">${a.formule && a.soort !== 'actief' ? `<b>${esc(a.formule)}</b> ` : ''}${esc(a.regel || (a.effecten || []).join(' · ') || (a.soort === 'genees' ? 'Hit Points' : ''))}</p>` : ''}${wie}
    <button class="sd-knop" data-kl="luid"${_mis() ? ' disabled' : ''}>${ic('church')} Luid het voor me</button>
    ${wat?.tekst.length ? `<div class="sd-tekst">${wat.tekst.map(x => `<p><b>${esc(x.naam)}.</b> ${esc(x.tekst)}</p>`).join('')}</div>${SRD}` : ''}`;
  el.scrollTop = y; const tx = el.querySelector('.sd-tekst'); if (tx) window.glossary?.applyDom?.(tx);
}

/** Eén ruk aan het touw. */
function _trek() {
  if (!aan() || _K.auto) return; if (_na && !_bezig) _klaarzetten(); const mis = _bezig ? '' : _mis(); if (mis && _K.hoogte() < .1) _zeg(mis);
  const uit = _K.trek(); if (!uit) return; klank(uit === 'mee' ? 'touw' : 'tegen'); if (uit === 'tegen' && !mis) _zeg('Je trekt tegen de klok in. Trek mee als het touw zakt.'); else if (!mis && uit === 'mee' && _regelTot) _zeg('');
}
function _luid() { if (_bezig || _mis()) return; if (_na) _klaarzetten(); _zeg(''); _K.opnieuw(_K.nodig); _K.rem = false; _K.opgang(); $('kl-brief').scrollTop = 0; }
const _soortVan = (id) => (id === 'turn-undead' ? 'turn' : id === 'ingrijpen' ? 'ingrijpen' : id === 'spark-dmg' ? 'schade' : ['spark-heal', 'preserve', 'balm', 'fortify'].includes(id) ? 'genees' : 'domein');
function _slotstuk(beeld, d) { const s = _soortVan(d.id); beeld.einde(s, d); if (s === 'turn' || s === 'ingrijpen') klank('vlucht'); if (s === 'schade') klank('schade'); else klank('licht', { f: beeld.toren.f }); }

// Pas na de laatste slag gaat er iets de deur uit.
async function _af() {
  if (_bezig) return; _bezig = true; _zeg(''); const a = _actie(_id()), body = { klasse: 'cleric', actie: a.id, doel: a.doel === 'bondgenoot' ? _naar : _doel, keuze: _soort, tekst: _spreuk };
  if (a.soort === 'verdeel') body.mensen = _wie; if (a.soort === 'genees' && _plaats(Q().leden.find(p => p.id === _naar) || {}, a) === 0) body.toch = true;
  try {
    _h.eigenKlik?.(); let r = null; try { r = await api.post(`/characters/${_h.id}/klassekracht`, body); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); }
    if (!r) { _K.opnieuw(0, true); return; } const u = r.uitkomst; _slotstuk(_beeld, { id: a.id, schade: u.schade, sear: a.id === 'turn-undead' && u.getal != null }); _na = true; _ooit = true; const n = _K.nodig; await _h.ververs(); _K.opnieuw(n, true); _K.nodig = 0; if (aan()) _tekenBrief();
    if (!aan()) { window._showToast?.(`${ic('church')} ${esc(a.label)}: ${esc(u.tekst)}`); return; }
    const naam = a.id.startsWith('spark') ? 'Divine Spark' : a.label, b = $('kl-doek').getBoundingClientRect(), zijden = +(String(u.formule || '').match(/d(\d+)/)?.[1] || 0), klaar = () => _toonUitslag(naam, u); await wacht(rustig() ? 100 : 900);
    if (!u.worpen?.length || !zijden || !window._dobbel3d?.gooi({ worp: u.worpen.map(waarde => ({ zijden, waarde })), bak: { left: b.left, top: b.top, width: b.width, height: b.height * .84 }, kleur: u.schade || (a.id === 'turn-undead' ? 'Radiant' : ['genees', 'verdeel'].includes(a.soort) ? 'healing' : ''), klaar })) klaar(); await wacht(rustig() ? 200 : 1500);
  } finally { _bezig = false; if (aan()) { _spreuk = ''; _wie = {}; _beginWie(); _tekenBrief(); } }
}
function _toonUitslag(kop, u) { const el = $('kl-uitslag'), getal = u.getal ?? ''; el.innerHTML = `<b>${esc(kop)}</b>${getal === '' ? '' : `<strong>${getal}</strong>`}<span>${esc(u.tekst)}</span>`; el.className = 'sd-uitslag kl-uitslag'; void el.offsetWidth; el.classList.add('is-aan'); }

function _lus(tijd) {
  _raf = 0; if (!aan()) return; const dt = Math.min(.05, (tijd - _laatst) / 1000 || 0); _laatst = tijd; if (_regelTot && tijd > _regelTot) _zeg('');
  const uit = _K.stap(dt); if (uit === 'slag' || uit === 'na') { const hard = uit === 'na' ? .45 : 1; klank('slag', { f: _beeld.toren.f, hard }); _beeld.slag(uit === 'na' ? .3 : _K.nodig ? 1 : .55); } else if (uit === 'keer') klank('kraak');
  if (_K.klaar && !_bezig && uit === 'slag') _af(); _beeld.hint(!_K.auto && !_bezig); _beeld.teken(tijd, dt); _raf = requestAnimationFrame(_lus);
}

/** Het zegel op het blad: een klok in de nacht. */
export const zegel = () => '<svg class="sd-zegel" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#26305c"/><circle cx="36" cy="13" r="4" fill="#fff0c4"/><path d="M4 35 24 31l20 4A23 23 0 0 1 4 35Z" fill="#141a34"/><path d="M24 8a3.500 3.500 0 0 0-2 6.200C16 16 16 21 15.500 26 15 30 13 32 11 34.500H37C35 32 33 30 32.500 26 32 21 32 16 26 14.200A3.500 3.500 0 0 0 24 8Z" fill="#e2ab4a"/><path d="M20 16.500C18 20 18.500 27 16 33" fill="none" stroke="#fff0c4" stroke-width="1.8" stroke-linecap="round"/><circle cx="24" cy="37.500" r="3" fill="#8a5a1c"/></svg>';

// ── Op het tafelscherm ───────────────────────────────────────────────────────
export async function moment(d) {
  document.getElementById('kk-moment')?.remove(); const el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment sd-moment kl-moment';
  const q = d.klok, tekst = q.mensen.length ? q.mensen.map(p => `${p.naam} ${p.hp} ${q.id === 'fortify' ? 'Temporary HP' : 'HP'}`).join(' · ') : d.tekst;
  el.innerHTML = `<canvas></canvas><div class="sd-moment-tekst"><b>${esc(d.naam)}</b><i>${esc(d.woord || d.label)}</i>${d.getal != null && !q.mensen.length ? `<strong>${d.getal}</strong>` : ''}<span>${esc(tekst)}</span></div>`; document.body.append(el);
  const beeld = maakBeeld(el.firstChild), K = maakKlok(q.slagen); beeld.zet(K); beeld.wie(d.pad); beeld.hint(false); beeld.mensen(q.mensen); K.opgang(); void el.offsetWidth; el.classList.add('is-aan');
  let was = performance.now(), klaar = null; const slaat = new Promise(ok => { klaar = ok; }); const lus = (t) => { if (!el.isConnected) return; const dt = Math.min(.05, (t - was) / 1000); was = t; const u = K.stap(dt); if (u === 'slag' || u === 'na') { klank('slag', { f: beeld.toren.f, hard: u === 'na' ? .45 : 1 }); beeld.slag(u === 'na' ? .3 : 1); if (K.klaar) klaar(); } beeld.teken(t, dt); requestAnimationFrame(lus); }; requestAnimationFrame(lus);
  await Promise.race([slaat, wacht(9000)]); if (!el.isConnected) return; await wacht(250); K.opnieuw(0, true); _slotstuk(beeld, { id: q.id, schade: q.schade, sear: q.id === 'turn-undead' && d.getal != null }); await wacht(900); el.classList.add('is-vol'); await wacht(4400); el.classList.add('is-weg'); await wacht(900); el.remove();
}

export function openen(h) {
  _h = h; if (!Q()) return; _bouw(); wek(); _tekenGeluid(); _bezig = _na = false; _doel = _spreuk = ''; _wie = {}; _soort = 'genees'; _K = maakKlok(0); _beeld.zet(_K); _beeld.wie(cleric().pad); _beeld.schoon();
  const l = _keuzes(); _keus = l.some(x => x.id === h.naar) ? h.naar : l[0].id; _beginWie(); const ov = $('kl-overlay'); ov.style.display = ''; _klaarzetten(); $('kl-uitslag').className = 'sd-uitslag kl-uitslag'; $('kl-brief').scrollTop = 0; void ov.offsetWidth;
  ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open'); _laatst = performance.now(); cancelAnimationFrame(_raf); _raf = requestAnimationFrame(_lus); $('kl-doek').focus({ preventScroll: true }); _zeg(_mis() || (_ooit ? '' : 'Trek aan het touw, en trek mee als het zakt.'));
}
export function sluit() { const ov = $('kl-overlay'); if (!ov) return; ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open'); cancelAnimationFrame(_raf); setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 520); }
/** Er kwam een nieuwe stand binnen: teken het blad bij, behalve midden in het luiden. */
export function bijgewerkt() { if (!aan() || _bezig) return; if (!Q()) return sluit(); _beeld.wie(cleric().pad); if (document.activeElement?.id === 'kl-spreuk') return; if (_na || _K.hoogte() > .1) return _tekenBrief(); _klaarzetten(); }
/** De lopende klok, zodat een toets hem zelf kan luiden. */
export const stand = () => _K;
