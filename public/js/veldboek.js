// ════════════════════════════════════════════════════════════════════════════
//  HET VELDBOEK — de gedaantes van een Druid
// ════════════════════════════════════════════════════════════════════════════
// Elk Beast binnen je bereik heeft een bladzijde. Wat je nog niet kent staat er
// als vale schets; leer je hem, dan loopt de inkt erin en wordt het een plaat.
// Vanaf diezelfde bladzijde verander je: jouw portret loopt uit, en het dier
// komt eronder vandaan.
//
// De afbeelding en het statblok zijn die van de app (`GET /bron/beesten`), de
// regels die van de server (`klassekracht/vormen`). Dit bestand beslist dus
// niets over wat mag. Het boek zelf (kaft, bladzijden, omslaan) is dat van het
// spreukenboek: zelfde `sb-`-opmaak, met `vb-` voor wat hier anders is.
import { loopMee } from './aanloop.js?v=2';
import { api } from './api.js?v=334';
import { slaOm, slaOpen, vellen } from './omslaan.js?v=6';
import { spoor, afdruk } from './sporen.js?v=5';
import { lint, staart, GRAS } from './lint.js?v=2';
import { schilder } from './natuur.js?v=3';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const mod = (n) => { const m = Math.floor((Number(n) - 10) / 2); return (m >= 0 ? '+' : '') + m; };

let _h = null;             // wat klassekracht.js meegeeft (zie openen)
let _bron = null;          // naam → statblok; laadt één keer per opening
let _bladen = [];          // de beesten, in de volgorde van het boek
let _idx = 0;
let _blad = null;          // draait er een blad, dan landt dat hiermee meteen
let _bezig = false;
let _omg = '';             // de gekozen omgeving; leeg = waar het dier leeft
let _zoek = '', _filter = '';

const wild = () => _h.kracht()?.klassen.find(k => k.wildshape)?.wildshape;
const klasse = () => _h.kracht()?.klassen.find(k => k.wildshape);
const actie = () => klasse()?.acties.find(a => a.vormen);
const nu = () => klasse()?.actief.map(a => a.gedaante).find(Boolean) || null;
const kent = (naam) => !!wild()?.vormen.some(b => b.naam === naam);
const kleur = (o) => _h.omgeving[o] || _h.omgeving.forest;
const thuis = (b) => b.omgevingen?.[0] || 'forest';
const gebied = (b) => b.omgevingen?.[0] || '';        // leeg: niemand schreef op waar hij leeft


// ── Wat is van het dier, en wat blijft van jou? ─────────────────────────────
/**
 * Alle getallen zoals ze gelden zolang je dit dier bént, met bij elk van wie het
 * komt. Eén plek, want het boek en de strook op je blad moeten hetzelfde zeggen.
 * `sb` is zijn statblok, `eigen` jouw kale getallen, `w` de regels van de server.
 */
export function waarden(b, sb, eigen, w) {
  const getal = (x) => parseInt(String(x ?? '').match(/-?\d+/)?.[0]);
  const ac = getal(b.ac), maan = w?.moon && getal(eigen.wis) ? 13 + Math.floor((getal(eigen.wis) - 10) / 2) : 0;
  const cel = (l, v, van, bij = '') => ({ l, v: v || v === 0 ? String(v) : '–', van, bij });
  const punt = (l, v, van) => cel(l, getal(v), van, getal(v) ? mod(getal(v)) : '');
  return [
    maan > ac ? cel('AC', maan, 'jij') : cel('AC', getal(b.ac), 'dier'),
    cel('HP', getal(eigen.hp), 'jij', w?.tempHp ? `+${w.tempHp} temp` : ''),
    cel('Speed', String(b.speed || '').replace(/ ?ft\.?/g, '').split(',')[0].trim(), 'dier', String(b.speed || '').includes(',') ? '' : 'ft.'),
    ...['str', 'dex', 'con'].map(k => punt(k.toUpperCase(), sb[k], 'dier')),
    ...['int', 'wis', 'cha'].map(k => punt(k.toUpperCase(), eigen[k], 'jij')),
  ].map(c => (Number.isNaN(Number(c.v)) && c.v === 'NaN' ? { ...c, v: '–' } : c));
}
export const watVanWieHtml = (rijen, naam) => `
  <dl class="vb-meten">${rijen.map(c => `<div class="vb-maat van-${c.van}"><dt>${c.l}</dt><dd>${esc(c.v)}</dd>${c.bij ? `<dd class="vb-bij">${esc(c.bij).replace(/ (.*)$/, '<span> $1</span>')}</dd>` : ''}</div>`).join('')}</dl>
  <p class="vb-sleutel"><span class="van-dier">${ic('paw-print')} van de ${esc(naam)}</span><span class="van-jij">${ic('user')} van jezelf</span></p>`;

// ── Inkt ─────────────────────────────────────────────────────────────────────
// Hoe laat bereikt de inkt dit punt? Vanuit een paar druppels, met ruis erover
// zodat de rand rafelt. Dat veld is klein en wordt één keer uitgerekend; per
// beeld hoeft er dan alleen vergeleken te worden wat er al nat is.
const VELD = 180;
/** Een vlak van VELD×VELD met per punt het moment (0 tot 1) waarop de inkt er is. */
export function inktVeld(los = Math.random, ratio = 1) {
  const druppels = [[.5, .52, 0], ...Array.from({ length: 5 }, () => [.12 + los() * .76, .12 + los() * .76, .1 + los() * .22])];
  const roosters = [6, 13, 27].map(n => ({ n, w: Float32Array.from({ length: (n + 1) ** 2 }, los) }));
  const ruis = (x, y) => roosters.reduce((s, { n, w }, k) => {
    const X = x * n, Y = y * n, i = Math.min(n - 1, X | 0), j = Math.min(n - 1, Y | 0);
    const f = (t) => t * t * (3 - 2 * t), u = f(X - i), v = f(Y - j), p = (a, b) => w[(j + b) * (n + 1) + i + a];
    return s + ((p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - v) + (p(0, 1) * (1 - u) + p(1, 1) * u) * v) * [.5, .3, .2][k];
  }, 0);
  const veld = new Float32Array(VELD * VELD); let laag = 9, hoog = 0;
  for (let j = 0; j < VELD; j++) for (let i = 0; i < VELD; i++) {
    const x = i / (VELD - 1), y = j / (VELD - 1);
    // Op een brede plaat blijven de vlekken rond: `ratio` rekt de afstand mee.
    const t = Math.min(...druppels.map(([a, b, later]) => Math.hypot((x - a) * ratio, y - b) + later)) + ruis(ratio > 1 ? x : x * ratio, ratio > 1 ? y / ratio : y) * .42;
    const w = veld[j * VELD + i] = Math.fround(t); laag = Math.min(laag, w); hoog = Math.max(hoog, w);
  }
  return veld.map(t => (t - laag) / (hoog - laag));
}

// Teken een beeld zoals `object-fit: cover` met `object-position` het zou doen.
function dek(ctx, img, b, h, focus) {
  const [fx, fy] = (String(focus || '').match(/[\d.]+/g) || [50, 50]).map(x => Number(x) / 100);
  const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, s = Math.max(b / w0, h / h0);
  ctx.drawImage(img, (b - w0 * s) * (fx ?? .5), (h - h0 * s) * (fy ?? .5), w0 * s, h0 * s);
}
/**
 * Laat `naar` als inkt over `van` lopen op dit canvas. Een beeld is
 * `{img, focus}`, of null voor niets. De rand van de vlek is donkerder, zoals
 * bij waterverf: daar blijft het pigment liggen.
 */
export function inkt(canvas, { van, naar, rand = '#1f3a14', duur = 1500, klaar }) {
  const ctx = canvas.getContext('2d'), b = canvas.width, h = canvas.height;
  const eind = () => { ctx.clearRect(0, 0, b, h); if (naar) dek(ctx, naar.img, b, h, naar.focus); klaar?.(); };
  if (rustig()) { eind(); return () => {}; }
  const veld = inktVeld(Math.random, b / h), maak = (w, k) => { const c = document.createElement('canvas'); c.width = w; c.height = k; return c; };
  const nat = maak(VELD, VELD), zoom = maak(VELD, VELD), laag = maak(b, h), nc = nat.getContext('2d'), zc = zoom.getContext('2d'), lc = laag.getContext('2d');
  const a = nc.createImageData(VELD, VELD), r = zc.createImageData(VELD, VELD);
  const [R, G, B] = [1, 3, 5].map(i => parseInt(rand.slice(i, i + 2), 16));
  for (let i = 0; i < veld.length; i++) { r.data[i * 4] = R; r.data[i * 4 + 1] = G; r.data[i * 4 + 2] = B; }
  const start = performance.now(); let weg = false;
  const beeld = () => {
    if (weg) return;
    const t = Math.min(1, (performance.now() - start) / duur), front = 1.12 * (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
    for (let i = 0; i < veld.length; i++) {
      const d = front - veld[i];
      a.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, d / .03));
      r.data[i * 4 + 3] = d < 0 || d > .11 ? 0 : 215 * (1 - d / .11) * Math.min(1, d / .012) * (1 - t ** 4);
    }
    nc.putImageData(a, 0, 0); zc.putImageData(r, 0, 0);
    ctx.clearRect(0, 0, b, h);
    if (van) dek(ctx, van.img, b, h, van.focus);
    lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, b, h);
    if (naar) dek(lc, naar.img, b, h, naar.focus);
    lc.globalCompositeOperation = 'destination-in'; lc.drawImage(nat, 0, 0, b, h);
    ctx.drawImage(laag, 0, 0); ctx.drawImage(zoom, 0, 0, b, h);
    if (t < 1) requestAnimationFrame(beeld);
  };
  beeld();
  // Het eind hangt aan een timer: een tabblad op de achtergrond tekent niet.
  const af = () => { if (!weg) { weg = true; eind(); } };
  setTimeout(af, duur + 30);
  return af;
}

const laad = (src) => new Promise(ok => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src;
  setTimeout(() => ok(i.complete && i.naturalWidth ? i : null), 2500);   // een trage plaat houdt niets op
});
// Zonder afbeelding is de afdruk zelf het beeld, op de kleur van zijn omgeving.
const alsPlaat = (naam, speed, k) => laad('data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="-34 -34 68 68"><rect x="-34" y="-34" width="68" height="68" fill="${k.b}"/><g fill="${k.a}" color="${k.a}">${afdruk(naam, speed).replace(/<\/?svg[^>]*>/g, '')}</g></svg>`));
const beestPlaat = async (b, k) => {
  const img = b.beeldId && await laad(api.thumbUrl(b.beeldId));
  return img ? { img, focus: b.focus } : { img: await alsPlaat(b.naam, b.speed, k) };
};
const letterPlaat = (naam) => laad('data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#e8d9b4"/><text x="150" y="205" font-size="160" font-family="serif" text-anchor="middle" fill="#5c4322">${esc((naam || '?').trim().charAt(0).toUpperCase())}</text></svg>`));
/** Het portret van een personage: `{thumb, focus, naam}`. */
const mensPlaat = async (p) => {
  const img = p?.thumb && await laad(api.thumbUrl(p.thumb));
  return img ? { img, focus: p.focus } : { img: await letterPlaat(p?.naam) };
};

// ── Het moment ──────────────────────────────────────────────────────────────
// Wat er rondwaait hoort bij de omgeving. Alles is getekend rond (0,0), ±10 groot.
const VLIEGT = {
  blad: (c) => { c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(9, -2, 0, 11); c.quadraticCurveTo(-9, -2, 0, -11); c.fill(); },
  halm: (c) => { c.beginPath(); c.moveTo(-1, 13); c.quadraticCurveTo(-4, -2, 5, -14); c.quadraticCurveTo(0, 0, 1.500, 13); c.fill(); },
  vlok: (c) => { c.lineWidth = 1.800; c.beginPath(); for (let i = 0; i < 6; i++) { const h = i * Math.PI / 3, x = Math.cos(h), y = Math.sin(h); c.moveTo(0, 0); c.lineTo(x * 10, y * 10); c.moveTo(x * 6 - y * 3, y * 6 + x * 3); c.lineTo(x * 6, y * 6); c.lineTo(x * 6 + y * 3, y * 6 - x * 3); } c.stroke(); },
  druppel: (c) => { c.beginPath(); c.moveTo(0, -10); c.bezierCurveTo(9, 3, 6, 9, 0, 9); c.bezierCurveTo(-6, 9, -9, 3, 0, -10); c.fill(); },
  bel: (c) => { c.lineWidth = 1.600; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.stroke(); c.beginPath(); c.arc(-2, -2, 2, 3, 4.600); c.stroke(); },
  korrel: (c) => { c.beginPath(); c.arc(0, 0, 2.600, 0, 7); c.fill(); },
  steen: (c) => { c.beginPath(); c.moveTo(-7, 3); c.lineTo(-3, -6); c.lineTo(5, -5); c.lineTo(8, 3); c.lineTo(1, 7); c.fill(); },
};
const WAAIT = { arctic: 'vlok', coastal: 'druppel', desert: 'korrel', forest: 'blad', grassland: 'halm', hill: 'halm', mountain: 'steen', swamp: 'blad', underdark: 'steen', underwater: 'bel', urban: 'steen' };
/**
 * De wervel: alles draait steeds sneller naar het midden en spat op `knal` uit
 * elkaar. De plek volgt uit de tijd alleen, dus een hapering verspringt niets.
 */
function _wervel(canvas, { soort, kleur: k, knal, duur }) {
  const c = canvas.getContext('2d'), s = Math.min(1.5, window.devicePixelRatio || 1), B = canvas.clientWidth, H = canvas.clientHeight, R = Math.hypot(B, H) / 2;
  canvas.width = B * s; canvas.height = H * s;
  const los = Math.random, stuks = Array.from({ length: soort === 'korrel' ? 150 : 84 }, () => ({ h: los() * 6.3, r: .35 + los() * .8, om: 2.4 + los() * 2.2, m: .6 + los() * 1.25, d: los() * 6.3, v: .5 + los() * 1.1, w: los() * .16, licht: los() < .7 }));
  const start = performance.now();
  const beeld = () => {
    const t = performance.now() - start; if (t > duur || !canvas.isConnected) return;
    c.setTransform(s, 0, 0, s, 0, 0); c.clearRect(0, 0, B, H);
    for (const p of stuks) {
      const u = Math.max(0, Math.min(1, t / knal - p.w)), na = Math.max(0, t - knal) / 1000;
      const zuig = 1 - u ** 2.6 * .86, h = p.h + p.om * u ** 2 * 2.4 + (na ? p.d * .02 : 0);
      const straal = R * (p.r * zuig + (na ? p.v * (1 - Math.exp(-na * 3.4)) * 1.15 : 0));
      const x = B / 2 + Math.cos(h) * straal, y = H * .44 + Math.sin(h) * straal * .8 + na * na * 120 * p.m;
      c.globalAlpha = Math.min(1, t / 260) * (na ? Math.max(0, 1 - na / 1.9) : .92);
      c.fillStyle = c.strokeStyle = p.licht ? k.a : `color-mix(in srgb, ${k.a} 55%, ${k.b})`;
      c.save(); c.translate(x, y); c.rotate(p.d + (h + na * p.om) * 1.7); c.scale(p.m, p.m * (.55 + .45 * Math.abs(Math.cos(t / 300 * p.v + p.d)))); VLIEGT[soort](c); c.restore();
    }
    requestAnimationFrame(beeld);
  };
  beeld();
}
/**
 * Het portret dat openbarst. Voor de knal staat er wie er was, in een ronde lijst
 * die steeds harder trilt; daarna slaat de inkt eruit en vult het dier een vlek
 * die groter is dan de lijst en geen nette rand heeft. `terug` loopt andersom.
 */
function _barst(canvas, { mens, beest, k, knal, terug }) {
  const M = canvas.width, c = canvas.getContext('2d'), N = 200, los = Math.random;
  const maak = (w) => { const d = document.createElement('canvas'); d.width = d.height = w; return d; };
  // Afstand tot het midden plus ruis. Waar dat onder de grens ligt is het nat.
  const golf = [3, 5, 9, 17, 31].map((n, i) => [n, los() * 6.3, .05 / (1 + i * .55)]), veld = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = x / N - .5, b = y / N - .5, h = Math.atan2(b, a), d = Math.hypot(a, b);
    veld[y * N + x] = d + golf.reduce((q, [n, f, g]) => q + Math.sin(h * n + f + d * 7) * g, 0) * Math.min(1, d * 5) + (los() - .5) * .012;
  }
  const mk = maak(N), mc = mk.getContext('2d'), a = mc.createImageData(N, N), rk = maak(N), rc = rk.getContext('2d'), r = rc.createImageData(N, N), laag = maak(M), lc = laag.getContext('2d');
  const [R, G, B] = [1, 3, 5].map(i => parseInt(k.b.slice(i, i + 2), 16));
  for (let i = 0; i < veld.length; i++) { r.data[i * 4] = R; r.data[i * 4 + 1] = G; r.data[i * 4 + 2] = B; }
  const VOL = .355, start = performance.now();
  const teken = (t) => {
    // Na de knal schiet hij iets door en zakt dan terug, als iets dat landt.
    const na = Math.max(0, (t - knal) / 1000), op = 1 - Math.exp(-na * 8) * Math.cos(na * 13), grens = terug ? VOL * Math.max(0, 1 - na / .55) ** .7 : VOL * op + (na > 0 ? .012 : 0);
    const spanning = Math.min(1, t / knal) ** 2.2 * (na ? 0 : 1), x = Math.sin(t / 17) * spanning * M * .013, y = Math.cos(t / 13) * spanning * M * .013, straal = M * .235 * (1 - spanning * .13);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, M, M);
    c.save(); c.translate(x, y);
    if (!terug || na > 0) {
      c.save(); c.beginPath(); c.arc(M / 2, M / 2, straal, 0, 7); c.clip(); c.translate(M / 2 - straal, M / 2 - straal); dek(c, mens.img, straal * 2, straal * 2, mens.focus); c.restore();
      c.strokeStyle = k.a; c.lineWidth = M * .009; c.beginPath(); c.arc(M / 2, M / 2, straal, 0, 7); c.stroke();
    }
    if (grens > .004 && (na > 0 || terug)) {
      for (let i = 0; i < veld.length; i++) { const d = grens - veld[i]; a.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, d / .012)); r.data[i * 4 + 3] = d < -.012 || d > .05 ? 0 : 235 * (1 - Math.max(0, d) / .05); }
      mc.putImageData(a, 0, 0); rc.putImageData(r, 0, 0);
      lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, M, M);
      const g = M * .96; lc.save(); lc.translate((M - g) / 2, (M - g) / 2); dek(lc, beest.img, g, g, beest.focus); lc.restore();
      lc.globalCompositeOperation = 'destination-in'; lc.drawImage(mk, 0, 0, M, M);
      c.drawImage(laag, 0, 0); c.drawImage(rk, 0, 0, M, M);
    }
    c.restore();
  };
  const beeld = () => { if (!canvas.isConnected) return; const t = performance.now() - start; teken(Math.min(t, knal + 1500)); if (t < knal + 1500) requestAnimationFrame(beeld); };
  if (rustig()) return teken(knal + 9000);
  beeld(); setTimeout(() => canvas.isConnected && teken(knal + 9000), knal + 1550);   // een achtergrondtab tekent niet
}

/**
 * Het moment over het hele scherm: op dat van de speler en, met `wie`, op tafel.
 * Tikken slaat hem over.
 */
export async function wisselMoment({ mens, beest, omgeving, terug, wie, klaar, pad = '' }) {
  const k = _omgeving[omgeving] || _omgeving.forest;
  const [m, d] = await Promise.all([mensPlaat(mens), beestPlaat(beest, k)]);
  $('vb-wissel')?.remove();
  const ov = document.createElement('div'), knal = terug ? 520 : 1150, B = window.innerWidth;
  ov.id = 'vb-wissel'; ov.className = 'vb-wissel';
  ov.style.setProperty('--vb-a', k.a); ov.style.setProperty('--vb-b', k.b); ov.style.setProperty('--knal', `${knal}ms`);
  ov.innerHTML = `
    <canvas class="vb-wissel-wervel"></canvas>
    <div class="vb-wissel-golf"></div><div class="vb-wissel-golf vb-wissel-golf--na"></div>
    <div class="vb-wissel-spoor">${spoor(beest.naam, beest.speed, { b: B, h: 120 })}</div>
    <div class="vb-wissel-schok">
      <canvas class="vb-wissel-portret" width="900" height="900"></canvas>
      ${wie ? `<div class="vb-wissel-wie">${esc(wie)} wordt een</div>` : ''}
      <div class="vb-wissel-naam">${terug ? 'Weer jezelf' : esc(beest.naam)}</div>
    </div>
    ${terug ? '' : '<i class="vb-spat"></i><i class="vb-spat vb-spat--rechts"></i><i class="vb-spat vb-spat--onder"></i>'}
    <div class="vb-wissel-licht"></div>`;
  document.body.append(ov); schilder(document.documentElement, pad);
  void ov.offsetWidth; ov.classList.add('is-aan');
  const duur = terug ? 2500 : wie ? 5000 : 4000;
  if (!rustig()) _wervel(ov.querySelector('.vb-wissel-wervel'), { soort: WAAIT[omgeving] || 'blad', kleur: k, knal, duur });
  _barst(ov.querySelector('.vb-wissel-portret'), { mens: m, beest: d, k, knal, terug });
  const weg = () => { if (!ov.isConnected || ov.classList.contains('is-weg')) return; ov.classList.add('is-weg'); setTimeout(() => ov.remove(), 450); klaar?.(); };
  ov.addEventListener('click', weg);
  setTimeout(weg, duur);
}
let _omgeving = {};
export const zetOmgeving = (o) => { _omgeving = o; };

// ── Het boek ─────────────────────────────────────────────────────────────────

function _bouw() {
  if ($('vb-overlay')) return;
  const el = document.createElement('div');
  el.id = 'vb-overlay'; el.className = 'sb-overlay vb-overlay';
  el.innerHTML = `
    <div class="sb-balk">
      <button class="sb-balk-knop" id="vb-inhoud-knop">${ic('settings')} Beheer</button>
      <span class="sb-balk-rechts">
        ${window._helpBtn?.('veldboek') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="vb-dicht" title="Sluit veldboek" aria-label="Sluit veldboek">${ic('x')}</button>
      </span>
    </div>
    <div class="sb-bak">
      <div class="sb-kaftrand" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <nav class="sb-snede" id="vb-snede" aria-label="Dieren per gebied"></nav>
      <div class="sb-book" id="vb-boek">
        <div class="sb-page-left" id="vb-links"></div>
        <div class="sb-page-right" id="vb-rechts"></div>
        <button class="sb-hoek sb-hoek--prev" id="vb-terug" title="Vorig dier" aria-label="Vorig dier">${ic('chevron-left')}</button>
        <button class="sb-hoek sb-hoek--next" id="vb-verder" title="Volgend dier" aria-label="Volgend dier">${ic('chevron-right')}</button>
        <div class="sb-inhoud" id="vb-inhoud" data-geen-veeg>
          <div class="sb-inhoud-kop">
            <div class="sb-inhoud-titel">Jouw veldboek</div>
            <input type="text" class="sb-toc-search" id="vb-zoek" aria-label="Zoek een dier" placeholder="Zoek dier…">
            <button class="sb-inhoud-dicht" id="vb-inhoud-dicht" title="Sluiten" aria-label="Sluit de lijst">${ic('x')}</button>
          </div>
          <div class="vb-max" id="vb-max"></div>
          <div class="vb-filter" id="vb-filter"></div>
          <div class="sb-toc-list" id="vb-lijst"></div>
        </div>
        <div class="vb-vel" id="vb-vel" hidden></div>
      </div>
      ${staart('vb-lint')}
      <i class="vb-mos vb-mos--hoek" aria-hidden="true"></i><i class="vb-mos vb-mos--rand" aria-hidden="true"></i>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('vb-dicht', sluit); op('vb-terug', () => ga(_idx - 1)); op('vb-verder', () => ga(_idx + 1));
  op('vb-inhoud-knop', () => _inhoud(!$('vb-inhoud').classList.contains('sb-manage-open'))); op('vb-inhoud-dicht', () => _inhoud(false));
  $('vb-zoek').addEventListener('input', (e) => { _zoek = e.target.value; _lijst(); });
  const schuift = '.vb-tekst, .sb-toc-list, .vb-filter, .vb-vel, .sb-snede';
  for (const soort of ['wheel', 'touchmove']) el.addEventListener(soort, e => { if (!e.target.closest(schuift)) e.preventDefault(); }, { passive: false });
  window._veegNavigatie?.($('vb-boek'), { vorige: () => ga(_idx - 1), volgende: () => ga(_idx + 1), toetsen: false });
  // Eén handler voor alles wat bij elke bladzijde opnieuw getekend wordt.
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-vb]'); if (!k || k.disabled) return;
    const w = k.dataset.w;
    ({ ga: () => { _inhoud(false); ga(_bladen.findIndex(b => b.naam === w)); }, tab: () => ga(Number(w)),
      zet: () => (kent(w) ? _vergeet(w) : _leer(_bladen.find(b => b.naam === w))), ruil: () => _leer(_ruilt, w),
      meer: () => _meer(w, 1), minder: () => _meer(w, -1), word: () => _word(), mens: () => _mens(),
      omg: () => _velOmgeving(), kies: () => { _omg = w; _vel(''); _teken(); }, dicht: () => _vel(''), lint: () => _lintZet(),
      filter: () => { _filter = _filter === w ? '' : w; _lijst(); } })[k.dataset.vb]?.();
  });
  document.addEventListener('keydown', (e) => {
    if (!el.classList.contains('sb-open') || e.target.closest?.('input')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); ga(_idx + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ga(_idx - 1); }
    if (e.key === 'Escape') { if (!$('vb-vel').hidden) _vel(''); else if ($('vb-inhoud').classList.contains('sb-manage-open')) _inhoud(false); else sluit(); }
  });
}

// Eerst wat je kent (met een boekenlegger voorop), dan de rest per gebied. Een
// dier dat op meer plekken leeft staat bij de eerste; het filter vindt hem overal.
function _orden() {
  const w = wild(); if (!w) return;
  const namen = new Set(w.vormen.map(b => b.naam)), op = (o) => { const i = w.omgevingen.indexOf(o); return i < 0 ? 99 : i; };
  const lig = (b) => (w.linten?.includes(b.naam) ? 0 : 1);
  _bladen = [...w.vormen].sort((a, b) => lig(a) - lig(b))
    .concat(w.aanbod.filter(b => !namen.has(b.naam)).sort((a, b) => op(gebied(a)) - op(gebied(b)) || a.crGetal - b.crGetal || a.naam.localeCompare(b.naam)));
}

function _plaatHtml(b, ken) {
  return `
    <div class="vb-plaat${ken ? '' : ' vb-plaat--schets'}${b.beeldId ? '' : ' vb-plaat--leeg'}">
      ${b.beeldId ? `<img src="${api.thumbUrl(b.beeldId)}" alt="" data-geen-beeld="1"${b.focus ? ` style="object-position:${esc(b.focus)}"` : ''} onerror="this.parentNode.classList.add('vb-plaat--leeg');this.remove()">` : ''}
      ${afdruk(b.naam, b.speed)}
    </div>`;
}

function _teken() {
  const b = _bladen[_idx], w = wild(); if (!b || !w) return;
  const sb = _bron?.get(b.naam) || {}, ken = kent(b.naam), ben = nu(), a = actie(), o = _omg || thuis(b), k = kleur(o);
  const bron = klasse().bronnen.find(x => x.key === a.bron);
  for (const p of [$('vb-links'), $('vb-rechts')]) { p.style.setProperty('--vb-a', k.a); p.style.setProperty('--vb-b', k.b); p.dataset.aged = _idx % 3; }
  $('vb-links').innerHTML = `
    ${_plaatHtml(b, ken)}
    <div class="vb-spoor"></div>
    <div class="sb-onder">
      <div class="sb-bijschrift"><b>${esc([sb.size, sb.type || 'Beast'].filter(Boolean).join(' '))}</b><span>CR ${esc(b.cr)}</span></div>
      <div class="vb-over" title="Wild Shape: ${bron?.over ?? 0} van ${bron?.max ?? 0} over"><span class="vb-bollen">${Array.from({ length: bron?.max || 0 }, (_, i) => `<i class="${i < bron.over ? 'is-over' : ''}"></i>`).join('')}</span>Wild Shape</div>
    </div>`;
  const blok = (kop, t) => t ? `<h3>${kop}</h3>${window._sbMdBlokHtml?.(t) ?? esc(t)}` : '';
  const regel = (kop, t) => t ? `<p class="vb-regel"><b>${kop}</b> ${esc(t)}</p>` : '';
  $('vb-rechts').innerHTML = `
    <button class="sb-lint" id="vb-lint" data-vb="lint">${lint('vb-lint', GRAS)}</button>
    <header class="sb-kop"><div class="sb-kop-tekst"><h2 class="vb-naam">${esc(b.naam)}</h2>
      <div class="vb-leeft">${b.omgevingen.map(x => `<span>${ic(kleur(x).icoon)} ${esc(kleur(x).label)}</span>`).join('')}</div></div></header>
    <div class="sb-right-content vb-tekst">
      ${watVanWieHtml(waarden(b, sb, _h.eigen(), w), b.naam)}
      ${regel('Speed', String(b.speed).includes(',') ? b.speed : '')}${regel('Senses', sb.senses)}${regel('Skills', sb.skills)}
      ${blok('Traits', sb.traits)}${blok('Actions', sb.actions)}${blok('Reactions', sb.reactions)}
    </div>
    <div class="vb-doen">${_doenHtml(b, ken, ben, a, o)}</div>
    <footer class="sb-voet"><span>${_idx + 1} van ${_bladen.length}</span></footer>`;
  // Pas als hij op de bladzijde staat weten we hoe lang de strook is; daar past het
  // spoor dan precies in, en is de eerste stap ook heel.
  const strook = $('vb-links').querySelector('.vb-spoor'), hoog = strook.clientHeight || 60;
  strook.innerHTML = spoor(b.naam, b.speed, { b: Math.max(120, 60 * (strook.clientWidth || 400) / hoog), h: 60 });
  $('vb-links').classList.remove('sb-page-left--smal');
  $('vb-rechts').querySelector('.vb-tekst').addEventListener('scroll', _lezen, { passive: true });
  _snede(); _lintStaat();
  if (_vers.delete(b.naam) && ken) _inktInPlaat(b);
}
// Lees je door, dan maakt de plaat op een telefoon plaats voor de tekst — alleen
// als er daarna nog iets te schuiven valt, anders klappert hij heen en weer.
function _lezen(e) {
  const t = e.target, links = $('vb-links'), smal = links.classList.contains('sb-page-left--smal');
  links.classList.toggle('sb-page-left--smal', smal ? t.scrollTop > 0 : t.scrollTop > 12 && t.scrollHeight - t.clientHeight > links.querySelector('.vb-plaat').offsetHeight + 60);
}

function _doenHtml(b, ken, ben, a, o) {
  if (ben) return `<span class="vb-zeg">Je bent nu een ${esc(ben.naam)}</span><button class="vb-knop" data-vb="mens">${ic('user')} Weer jezelf</button>`;
  if (!ken) return `<span class="vb-zeg">Nog niet in je veldboek</span><button class="vb-knop vb-knop--leer" data-vb="zet" data-w="${esc(b.naam)}">${ic('feather')} Voeg toe</button>`;
  return `<button class="vb-stil vb-stil--omg" data-vb="omg" title="In welke omgeving verander je?">${ic(kleur(o).icoon)} ${esc(kleur(o).label)}</button>
    <button class="vb-knop" data-vb="word"${a.beschikbaar ? '' : ` disabled title="${esc(a.waarom)}"`}>${ic('paw-print')} ${a.beschikbaar ? 'Verander' : 'Geen Wild Shape over'}</button>`;
}

const _gebiedNaam = (o) => (o ? kleur(o).label : 'Zonder gebied'), _gebiedTeken = (o) => ic(o ? kleur(o).icoon : 'map-pin');
// De tabjes aan de snede: jouw gedaantes, en dan per gebied.
function _snede() {
  const tabs = []; const n = wild().vormen.length;
  if (n) tabs.push({ i: 0, tot: n, t: ic('paw-print'), l: 'Jouw gedaantes' });
  _bladen.slice(n).forEach((b, j) => { const v = tabs.at(-1), o = gebied(b); if (v?.o === o) v.tot++; else tabs.push({ i: n + j, tot: n + j + 1, t: _gebiedTeken(o), l: _gebiedNaam(o), o }); });
  $('vb-snede').innerHTML = tabs.map(t => `<button class="sb-tab${_idx >= t.i && _idx < t.tot ? ' is-aan' : ''}" data-vb="tab" data-w="${t.i}" aria-label="${esc(t.l)}" title="${esc(t.l)}">${t.t}</button>`).join('');
}

// ── De boekenlegger ─────────────────────────────────────────────────────────
function _lintStaat() {
  const b = _bladen[_idx], ligt = !!wild()?.linten?.includes(b?.naam), k = $('vb-lint');
  k.setAttribute('aria-pressed', ligt); k.title = ligt ? 'Haal de boekenlegger weg' : 'Leg hier een boekenlegger';
  k.setAttribute('aria-label', k.title); k.closest('.sb-bak').classList.toggle('sb-bak--lint', ligt);
}
const _lintZet = () => _doe(async () => {
  const b = _bladen[_idx], l = wild().linten || [];
  await _bewaar({ linten: l.includes(b.naam) ? l.filter(n => n !== b.naam) : [...l, b.naam] });
  // Niet de hele bladzijde opnieuw: dan zou het lint er meteen liggen in plaats
  // van naar beneden te glijden. Alleen zijn plek in het boek verschuift.
  _orden(); _idx = _bladen.findIndex(x => x.naam === b.naam); _lintStaat(); _snede();
  $('vb-rechts').querySelector('.sb-voet').textContent = `${_idx + 1} van ${_bladen.length}`;
});

function ga(naar) {
  const n = _bladen.length; if (!n) return;
  const doel = ((naar % n) + n) % n; if (doel === _idx) return;
  _blad?.(); _vel('');
  const richting = Math.sign(doel - _idx), aantal = vellen(doel - _idx);
  _blad = slaOm({ boek: $('vb-boek'), links: $('vb-links'), rechts: $('vb-rechts'), richting, aantal,
    ververs: () => { _idx = doel; _omg = ''; _teken(); }, klaar: () => { _blad = null; } });
}

// ── Beheer: hoeveel je er kent, en welke ─────────────────────────────────────
function _inhoud(open) {
  $('vb-inhoud').classList.toggle('sb-manage-open', open);
  if (open) { _blad?.(); _vel(''); _lijst(); }
}
// Twee tellers. Wijkt een getal af van de regel, dan staat die eronder.
function _maxHtml(w) {
  const teller = (sleutel, label, waarde, regel, op) => `<div class="vb-teller"><span>${label}</span>
    <button data-vb="minder" data-w="${sleutel}" aria-label="${label} omlaag">${ic('minus')}</button><b>${waarde}</b>
    <button data-vb="meer" data-w="${sleutel}" aria-label="${label} omhoog">${ic('plus')}</button>${op ? `<i>regel: ${regel}</i>` : ''}</div>`;
  return teller('bekend', 'Gedaantes', w.bekend, w.regel.bekend, w.meer.bekend) + teller('cr', 'Tot CR', w.maxCrTekst, w.regel.maxCrTekst, w.meer.cr);
}
const _meer = (sleutel, d) => _doe(async () => {
  const nu_ = _bladen[_idx]?.naam;
  await _bewaar({ meer: { [sleutel]: (wild().meer[sleutel] || 0) + d } });
  _hier(nu_); _lijst();
});
function _lijst() {
  const plat = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), w = wild(), n = w.vormen.length;
  $('vb-max').innerHTML = _maxHtml(w);
  $('vb-filter').innerHTML = w.omgevingen.map(o => `<button data-vb="filter" data-w="${o}" class="${o === _filter ? 'is-aan' : ''}" aria-pressed="${o === _filter}">${ic(kleur(o).icoon)} ${esc(kleur(o).label)}</button>`).join('');
  const groepen = [];
  _bladen.forEach((b, i) => {
    if (_filter && !b.omgevingen.includes(_filter)) return;
    if (_zoek && !plat(b.naam).includes(plat(_zoek.trim()))) return;
    const ken = i < n, kop = ken ? `Jouw gedaantes (${n} van ${w.bekend})` : _filter ? _gebiedNaam(_filter) : _gebiedNaam(gebied(b));
    if (groepen.at(-1)?.kop !== kop) groepen.push({ kop, r: [] });
    groepen.at(-1).r.push(`<div class="vb-dier${i === _idx ? ' is-hier' : ''}${ken ? '' : ' vb-dier--schets'}">
      <button class="vb-dier-open" data-vb="ga" data-w="${esc(b.naam)}" title="Open de bladzijde">
        <span class="vb-dier-beeld">${afdruk(b.naam, b.speed)}${b.beeldId ? `<img src="${api.thumbUrl(b.beeldId)}" alt="" loading="lazy" onerror="this.remove()"${b.focus ? ` style="object-position:${esc(b.focus)}"` : ''}>` : ''}</span>
        <span class="vb-dier-naam">${esc(b.naam)}<small>CR ${esc(b.cr)}</small></span></button>
      <button class="vb-dier-zet" data-vb="zet" data-w="${esc(b.naam)}" aria-pressed="${ken}" title="${ken ? 'Haal uit je veldboek' : 'Zet in je veldboek'}" aria-label="${esc(b.naam)}: ${ken ? 'haal uit je veldboek' : 'zet in je veldboek'}">${ic(ken ? 'check' : 'plus')}</button></div>`);
  });
  $('vb-lijst').innerHTML = groepen.map(g => `<section><div class="sb-toc-level-header">${esc(g.kop)}</div><div class="vb-dieren">${g.r.join('')}</div></section>`).join('') || '<p class="sb-toc-empty">Geen dier gevonden binnen jouw CR.</p>';
}

// ── Een los vel onderaan: kiezen waar je verandert, of wie er plaatsmaakt ────
function _vel(html) { const v = $('vb-vel'); v.hidden = !html; v.innerHTML = html ? `<button class="sb-inhoud-dicht" data-vb="dicht" title="Sluiten" aria-label="Sluiten">${ic('x')}</button>${html}` : ''; }
function _velOmgeving() {
  const b = _bladen[_idx], o = _omg || thuis(b);
  _vel(`<h3>Waar verander je?</h3><div class="vb-keuzes">${wild().omgevingen.map(x => `<button data-vb="kies" data-w="${x}" class="${x === o ? 'is-aan' : ''}" style="--vb-a:${kleur(x).a};--vb-b:${kleur(x).b}">${ic(kleur(x).icoon)} ${esc(kleur(x).label)}</button>`).join('')}</div>`);
}
let _ruilt = null, _vers = new Set();   // wie er plaats zoekt; en wie er nog inkt moet krijgen
function _velRuil(b) {
  _ruilt = b;
  _vel(`<h3>Je kent er al ${wild().bekend}. Wie maakt plaats voor ${esc(b.naam)}?</h3><div class="vb-keuzes">${wild().vormen.map(x => `<button data-vb="ruil" data-w="${esc(x.naam)}">${ic('paw-print')} ${esc(x.naam)}</button>`).join('')}</div>`);
}

// ── Doen ─────────────────────────────────────────────────────────────────────
async function _doe(f) {
  if (_bezig) return; _bezig = true;
  try { await f(); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } finally { _bezig = false; }
}
const _bewaar = async (wat) => { await api.put(`/characters/${_h.id}/klassekracht/vormen`, wat); await _h.ververs(); };
const _open = () => $('vb-inhoud').classList.contains('sb-manage-open');

// Toevoegen kan op twee plekken: in het beheer en op zijn eigen bladzijde. Doe je
// het in het beheer, dan wacht de inkt tot je die bladzijde opslaat.
function _leer(b, ruil) {
  const w = wild(), hier = _bladen[_idx]?.naam;
  if (!ruil && w.vormen.length >= w.bekend) return _velRuil(b);
  return _doe(async () => {
    // Hij komt op de plek van wie er weggaat, anders achteraan bij wat je kent.
    const namen = w.vormen.map(x => x.naam);
    if (ruil) namen[namen.indexOf(ruil)] = b.naam; else namen.push(b.naam);
    await _bewaar({ vormen: namen });
    _vel(''); _vers.add(b.naam); _vers.delete(ruil);
    if (_open()) { const wacht = [..._vers]; _vers.clear(); _hier(hier); _vers = new Set(wacht); _lijst(); } else _hier(b.naam);
  });
}
const _vergeet = (naam) => _doe(async () => {
  const hier = _bladen[_idx]?.naam;
  await _bewaar({ vormen: wild().vormen.map(x => x.naam).filter(n => n !== naam) });
  _vers.delete(naam); _hier(hier); if (_open()) _lijst();
});
// Het boek is opnieuw geordend; jij blijft bij hetzelfde dier.
function _hier(naam) { _blad?.(); _orden(); _idx = Math.max(0, _bladen.findIndex(b => b.naam === naam)); _teken(); }

// De schets wordt een plaat: dezelfde inkt als bij het veranderen.
async function _inktInPlaat(b) {
  const plaat = document.querySelector('#vb-links .vb-plaat'); if (!plaat) return;
  plaat.classList.add('vb-plaat--vers');
  if (!b.beeldId || rustig()) return;
  const img = await laad(api.thumbUrl(b.beeldId)); if (!img || !plaat.isConnected) return;
  const c = document.createElement('canvas'), s = Math.min(2, window.devicePixelRatio || 1);
  c.width = plaat.clientWidth * s; c.height = plaat.clientHeight * s; c.className = 'vb-inkt';
  plaat.classList.add('vb-plaat--loopt'); plaat.append(c);
  inkt(c, { naar: { img, focus: b.focus }, rand: kleur(thuis(b)).b, duur: 1500, klaar: () => { c.remove(); plaat.classList.remove('vb-plaat--loopt'); } });
}

const _word = () => _doe(async () => {
  const b = _bladen[_idx], o = _omg || thuis(b);
  // Eerst een stukje meelopen; wie zich bedenkt is niets kwijt.
  if (!rustig() && !(await loopMee({ beest: b, omgeving: o }))) return;
  _h.eigenKlik();
  await api.post(`/characters/${_h.id}/klassekracht`, { klasse: 'druid', actie: actie().id, tekst: b.naam, omgeving: o });
  const mens = _h.mens(); await _h.ververs(); sluit();
  wisselMoment({ mens, beest: b, omgeving: o });
});
const _mens = () => _doe(async () => { await _h.mensWorden(); _teken(); });

export function openen(h) {
  _h = h; if (!wild()) return;
  _bouw(); _orden(); _zoek = ''; _filter = ''; _omg = ''; $('vb-zoek').value = '';
  _idx = Math.max(0, _bladen.findIndex(b => b.naam === (h.naam || nu()?.naam)));
  const ov = $('vb-overlay');
  const leer = window._dobbel3d?.STIJLEN?.druid?.rgb; if (leer) ov.style.setProperty('--sb-leer', `rgb(${leer.join(' ')})`);
  ov.style.display = ''; schilder(document.documentElement, klasse().pad);
  _inhoud(false); _vel(''); _teken();
  // De statblokken komen erachteraan; de bladzijde staat er dan al.
  if (!_bron) api.get('/bron/beesten').then(r => {
    _bron = new Map(r.beesten.map(b => [b.naam, b.statblock?.statblock || b.statblock || {}]));
    if (ov.classList.contains('sb-open')) { _blad?.(); _teken(); }
  }).catch(() => {});
  void ov.offsetWidth;
  ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open');
  const kaft = document.createElement('div'); kaft.className = 'sb-kaft vb-kaft';
  kaft.innerHTML = `<i></i><i></i><i></i><i></i><div class="sb-kaft-titel">${afdruk(_bladen[_idx]?.naam)}<span>Veldboek</span><small>${esc(h.mens()?.naam || '')}</small></div>`;
  _blad?.();
  _blad = slaOpen({ boek: $('vb-boek'), links: $('vb-links'), kaft, klaar: () => { _blad = null; } });
}
export function sluit() {
  _blad?.(); const ov = $('vb-overlay'); if (!ov) return;
  ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open');
  _bron = null;   // de DM kan intussen een plaat of statblok bijstellen
  setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 350);
}
/** Er kwam een nieuwe stand binnen (de DM deed iets, of een rust): teken bij. */
export function bijgewerkt() {
  if (!$('vb-overlay')?.classList.contains('sb-open') || _bezig || _blad) return;
  if (!wild()) return sluit();
  _hier(_bladen[_idx]?.naam);
}
