// ════════════════════════════════════════════════════════════════════════════
//  DE BRON: de Metamagic van een Sorcerer, met je handen
// ════════════════════════════════════════════════════════════════════════════
// In het donker hangt een bol vloeibare magie. Je kiest een spreuk, de bol krijgt
// er de kleur van, en met één gebaar vervorm je hem: in tweeën trekken, wegschieten,
// laten zwellen. Pas als het gebaar lukt gaan er Sorcery Points af.
//
// Drie lagen: `gebaren.js` weet wat een gebaar is, `druppels.js` tekent de bol, en
// dit bestand legt er de aanwijzingen overheen en praat met de server. Het
// tafelscherm gebruikt hetzelfde veld (`maakVeld`) en doet het gebaar vanzelf.
import { api } from './api.js?v=336';
import { DOEL, GEBAREN, maakGebaar, plekVan, SOORTEN, TAU } from './gebaren.js?v=1';
import { afkomst, KLEUR, maakDruppels, maakSchilder } from './druppels.js?v=1';
import { isStil, speel, toon, vlaag, wek, zetStil } from './werkbank-klank.js?v=8';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const klem = (x) => Math.max(0, Math.min(1, x)), zacht = (x) => { x = klem(x); return x * x * (3 - 2 * x); };
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

// ── Hoe het klinkt ───────────────────────────────────────────────────────────
// Nat en diep: tonen die zakken als een druppel, en een grondtoon die meeloopt.
const TREDE = [1, 1.125, 1.333, 1.5, 1.778, 2];
export const KLANK = {
  druppel: (c, u, { i = 0 }) => { toon(c, u, { f: 620 * TREDE[i % 6], naar: 300 * TREDE[i % 6], duur: .16, vol: .16 }); toon(c, u, { f: 1240 * TREDE[i % 6], naar: 700, op: .03, duur: .08, vol: .05 }); },
  los: (c, u) => { toon(c, u, { f: 260, naar: 96, duur: .35, vol: .2 }); vlaag(c, u, { f: 620, naar: 240, q: .7, duur: .22, vol: .12 }); },
  ontlaad: (c, u) => { toon(c, u, { f: 74, naar: 40, duur: .9, vol: .4 }); vlaag(c, u, { f: 360, naar: 2600, q: .6, in: .05, duur: .75, vol: .28 }); [1, 1.5, 2, 3].forEach((k, i) => toon(c, u, { f: 294 * k, op: .05 + i * .05, in: .03, duur: 1.1, vol: .07 / (1 + i * .3) })); },
  stil: (c, u) => { toon(c, u, { f: 440, naar: 220, in: .2, duur: 1.2, vol: .06 }); },
  splits: (c, u) => { toon(c, u, { f: 196, duur: .8, vol: .16 }); toon(c, u, { f: 294, op: .09, duur: .8, vol: .16 }); vlaag(c, u, { f: 900, naar: 300, duur: .12, vol: .3 }); },
  smelt: (c, u) => { vlaag(c, u, { f: 3400, naar: 500, q: .8, in: .04, duur: .9, vol: .18 }); toon(c, u, { f: 520, naar: 130, in: .05, duur: .8, vol: .16 }); },
  stol: (c, u) => { toon(c, u, { f: 160, naar: 640, in: .1, duur: .5, vol: .14 }); [1, 1.5, 2.5].forEach((k, i) => toon(c, u, { f: 988 * k, op: .42 + i * .04, duur: .9, vol: .06 })); },
  wild: (c, u) => { for (let i = 0; i < 7; i++) { const f = 180 + ((i * 397) % 900); toon(c, u, { f, naar: f * (i % 2 ? 2.2 : .4), vorm: 'triangle', op: i * .07, duur: .16, vol: .11 }); } toon(c, u, { f: 60, naar: 34, op: .4, duur: 1, vol: .4 }); },
};
const EIND = { twinned: 'splits', subtle: 'stil', smelten: 'smelt', maken: 'stol', surge: 'wild' };
const klank = (k, wat) => speel(KLANK[k], wat);

// ── De tekens ────────────────────────────────────────────────────────────────
// Elk gebaar als een klein plaatje: dezelfde bol, met wat je ermee doet.
const o = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, l = (d) => `<path class="ob-lijn" d="${d}"/>`;
const TEKEN = {
  twinned: o(12, 20, 7.5) + o(28, 20, 7.5) + '<path d="M12 15.5Q20 20 28 15.5V24.5Q20 20 12 24.5Z"/>',
  distant: '<path d="M8 27Q9 17 20 15L33 8L26 21Q20 31 12 31Q8 31 8 27Z"/>' + l('M6 12L11 9M4 18L8 16'),
  quickened: o(22, 20, 8) + l('M4 13H11M2 20H10M4 27H11'),
  heightened: o(20, 20, 6) + l('M20 4V9M20 31V36M4 20H9M31 20H36M9 9L12 12M31 9L28 12M9 31L12 28M31 31L28 28'),
  subtle: '<circle class="ob-lijn" cx="20" cy="20" r="11" stroke-dasharray="3 4"/>' + o(20, 20, 3),
  transmuted: '<path d="M20 9a11 11 0 0 1 0 22a5.5 5.5 0 0 1 0-11a5.5 5.5 0 0 0 0-11Z"/>' + '<circle class="ob-lijn" cx="20" cy="20" r="11"/>',
  careful: '<path d="M31 14a12.5 12.5 0 1 0 0 12a6.5 6.5 0 1 1 0-12Z"/>' + o(29.5, 20, 2.6),
  empowered: '<path d="M20 5Q31 15 31 24a11 11 0 0 1-22 0Q9 19 13 15Q14 20 17 20Q15 12 20 5Z"/>',
  extended: o(20, 20, 4) + '<circle class="ob-lijn" cx="20" cy="20" r="9"/><circle class="ob-lijn" cx="20" cy="20" r="14.5"/>',
  seeking: o(9, 29, 4) + '<circle class="ob-lijn" cx="28" cy="13" r="8"/>' + o(28, 13, 2.4) + l('M13 27Q22 27 25 19'),
  smelten: '<path d="M14 4L20 9V19L14 24L8 19V9Z"/>' + '<path d="M28 18Q35 27 28 33Q21 27 28 18Z"/>' + l('M20 22L23 25'),
  maken: '<path d="M20 5L30 13V27L20 35L10 27V13Z"/>' + '<path class="ob-lijn ob-lijn--in" d="M20 5V35M10 13L30 27M30 13L10 27"/>',
  surge: '<path d="M22 3L10 22H18L15 37L30 16H21Z"/>',
  bron: '<path d="M20 5Q32 19 32 25a12 12 0 0 1-24 0Q8 19 20 5Z"/>',
};
export const teken = (id) => `<svg class="ob-teken" viewBox="0 0 40 40" aria-hidden="true">${TEKEN[id] || TEKEN.bron}</svg>`;

// ── Het veld ─────────────────────────────────────────────────────────────────
/**
 * De bol met alles eromheen. `diep` is het canvas van de bol, `boven` dat van de
 * aanwijzingen. `klaar(id, s)` komt op het moment dat het gebaar lukt.
 */
export function maakVeld(diep, boven, { klaar = () => {}, wijs = true } = {}) {
  const schilder = maakSchilder(diep), c = boven.getContext('2d');
  let af = afkomst(''), dr = maakDruppels(), geb = null, soort = '', gloeit = false, punten = [], over = 0, vinger = null, raf = 0, vorig = 0, t = 0, op = 1, stil = 0, M = { breed: 1, hoog: 1, w: 1, h: 1 }, niv = 1, meld = null, trap = 0, vonk = [], prent = null, gemeld = false, _t = 0;
  const X = (x) => M.w / 2 + x / M.breed * M.w / 2, Y = (y) => M.h / 2 + y / M.hoog * M.h / 2, E = () => M.h / 2 / M.hoog;
  const kl = (k, a = 1) => `rgba(${k.map(x => Math.round(klem(x) * 255)).join(',')},${a})`;
  const naar = (e) => { const r = boven.getBoundingClientRect(); return [((e.clientX - r.left) / r.width * 2 - 1) * M.breed, ((e.clientY - r.top) / r.height * 2 - 1) * M.hoog]; };
  const stip = (x, y, r, k, a) => { const g = c.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * E()); g.addColorStop(0, kl([1, 1, .96], a)); g.addColorStop(.25, kl(k.hart, a * .8)); g.addColorStop(1, kl(k.lijf, 0)); c.fillStyle = g; c.beginPath(); c.arc(X(x), Y(y), r * E(), 0, TAU); c.fill(); };
  const ring = (x, y, r, a, dik = 1.5, van = 0, tot = TAU, streep = []) => { c.setLineDash(streep); c.lineWidth = dik; c.strokeStyle = `rgba(255,240,214,${a})`; c.beginPath(); c.arc(X(x), Y(y), r * E(), van, tot); c.stroke(); c.setLineDash([]); };

  // Een spell slot is een kristal met zijn level erin.
  function kristal(x, y, g, a, k) {
    const s = g * E(), p = [[0, -1], [.72, -.42], [.72, .42], [0, 1], [-.72, .42], [-.72, -.42]].map(([i, j]) => [X(x) + i * s, Y(y) + j * s]);
    c.globalAlpha = a; c.lineJoin = 'round'; const v = c.createLinearGradient(X(x) - s, Y(y) - s, X(x) + s, Y(y) + s); v.addColorStop(0, kl(k.hart)); v.addColorStop(.55, kl(k.lijf)); v.addColorStop(1, kl(k.rand));
    c.shadowColor = kl(k.lijf, .9); c.shadowBlur = s * .7; c.fillStyle = v; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.stroke(); c.beginPath(); for (const i of [0, 2, 4]) { c.moveTo(X(x), Y(y)); c.lineTo(...p[i]); } c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke();
    c.fillStyle = '#fff'; c.strokeStyle = 'rgba(20,8,24,.8)'; c.lineWidth = 4; c.font = `700 ${Math.round(s * .95)}px Cinzel, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(niv, X(x), Y(y) + s * .04); c.fillText(niv, X(x), Y(y) + s * .04); c.globalAlpha = 1;
  }
  // De Sorcery Points draaien om de bol. Wat je uitgeeft valt naar binnen.
  function baan(dt) {
    const k = schilder.kleur || af.kleur, zw = geb?.id === 'transmuted' && !geb.s.klaar ? .3 : 1;
    punten.forEach((p, i) => {
      p.k += ((i < over ? 1 : 0) - p.k) * Math.min(1, dt * 3.4); if (p.k < .02) return;
      const h = t * .32 + i * TAU / punten.length, z = Math.sin(h), x = Math.cos(h) * 1.0 * p.k, y = z * .27 * p.k - Math.cos(h) * .13 * p.k, achter = z < 0 && Math.hypot(x, y) < .56;
      stip(x, y, .062 + z * .016, k, (achter ? .1 : .62 + z * .3) * zw * klem(p.k * 1.4));
    });
  }
  function vonken(dt, k) {
    vonk = vonk.filter(v => (v.t += dt) < v.d);
    for (const v of vonk) stip(v.x + v.vx * v.t, v.y + v.vy * v.t, v.r * (1 - v.t / v.d), k, .9 * (1 - v.t / v.d));
  }
  const spat = (n, hard = 1) => { if (rustig()) return; for (let i = 0; i < n; i++) { const h = Math.random() * TAU, v = (.5 + Math.random() * 1.3) * hard; vonk.push({ x: Math.cos(h) * .3, y: Math.sin(h) * .3, vx: Math.cos(h) * v, vy: Math.sin(h) * v, t: 0, d: .5 + Math.random() * .7, r: .025 + Math.random() * .045 }); } };

  // Wat er per gebaar te zien is naast de bol zelf.
  function wijzers(k) {
    const s = geb.s, id = geb.id, u = klem(s.sinds / 1.25), weg = s.klaar ? 1 - zacht(u * 2) : 1;
    if (id === 'transmuted') SOORTEN.forEach((n, i) => {
      const [x, y] = plekVan(i), aan = s.kies === i && s.v >= 1, q = KLEUR[n], nu = n === s.was;
      stip(x, y, aan ? .15 : .1, q, (aan ? 1 : nu ? .3 : .75) * weg); c.font = `${aan ? 700 : 600} ${Math.round(Math.max(14, Math.min(24, E() * .078)))}px "Crimson Text", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,4,12,.85)'; c.globalAlpha = weg * (nu ? .6 : 1); c.fillStyle = '#fff3dc'; const Yt = Y(y) + (y > .3 ? -1 : 1) * E() * .135; c.strokeText(n, X(x), Yt); c.fillText(n, X(x), Yt); c.globalAlpha = 1;
    });
    if (id === 'careful') s.punten.forEach(([x, y], i) => { const vrij = s.vrij.includes(i); stip(x, y, .13, vrij ? KLEUR.Radiant : KLEUR.Cold, vrij ? 1 : .55 + Math.sin(t * 4 + i) * .2); ring(x, y, vrij ? .15 : .11, vrij ? .8 : .45); });
    if (id === 'seeking') for (const r of [.17, .1]) ring(...DOEL, r + Math.sin(t * 3) * .008, .75 * weg, 2);
    if (id === 'distant' && s.d && !s.klaar) { const h = Math.atan2(-s.d[1], -s.d[0]), n = 6; for (let i = 0; i < n; i++) { const q = .5 + i * .13; c.fillStyle = `rgba(255,240,214,${s.v * (1 - i / n) * .8})`; c.beginPath(); c.arc(X(Math.cos(h) * q), Y(Math.sin(h) * q), 3, 0, TAU); c.fill(); } }
    if (id === 'extended') { ring(0, 0, .66, .25 + (s.flits || 0) * .7, 2, 0, TAU, [4, 7]); for (let i = 0; i < 3; i++) stip(-.14 + i * .14, -.84, .055, k, i < Math.round(s.v * 3) ? 1 : .18); if (s.klaar) for (let i = 0; i < 4; i++) { const q = klem(u * 1.6 - i * .2); if (q > 0) ring(0, 0, .5 + q * 1.1, .7 * (1 - q), 2.5); } }
    if (id === 'smelten' && !(s.klaar && u > .3)) kristal(...(s.klaar ? [s.p[0] * (1 - u * 3), s.p[1] * (1 - u * 3)] : s.p), .17 * (s.klaar ? 1 - u * 3 : 1), 1, k);
    if (id === 'maken') { if (s.vast) { const q = .9 - s.v * .7; ring(0, 0, q, .5, 2); } if (s.klaar) kristal(0, 0, .1 + zacht((u - .15) / .4) * .22, zacht((u - .1) / .25) * (1 - zacht((u - .85) / .15)), k); }
    // Hoe ver je bent: een boog om de bol, behalve waar je het al ziet.
    if (wijs && !s.klaar && s.v > .01 && !['transmuted', 'careful', 'extended', 'seeking', 'smelten'].includes(id)) ring(0, 0, .78, .85, 3, -TAU / 4, -TAU / 4 + TAU * s.v);
  }
  // Zolang je niets doet laat een vinger van licht zien hoe het moet.
  function voordoen() {
    const auto = geb.vinger(); let p = auto;
    if (!auto && wijs && !geb.s.klaar && stil > .9 && geb.s.v < .02) { const T2 = GEBAREN[geb.id].duur + 900, u = ((stil - .9) * 1000 % T2) / GEBAREN[geb.id].duur; p = u <= 1 ? GEBAREN[geb.id].doe(u, geb.s) : null; }
    if (!p || !wijs) return; ring(p[0], p[1], .075, auto ? .9 : .55, 2.5); c.fillStyle = `rgba(255,246,228,${auto ? .4 : .24})`; c.beginPath(); c.arc(X(p[0]), Y(p[1]), .05 * E(), 0, TAU); c.fill();
  }
  // Raderen om een Clockwork-bron.
  function raderen(k) { for (const [x, y, r, n, d] of [[-.84, .5, .19, 10, 1], [-.605, .655, .11, 6, -1.67], [.8, -.6, .15, 8, 1]]) { const h0 = (Math.floor(t * 2) + zacht((t * 2 % 1) * 4)) * .16 * d; c.strokeStyle = kl(k.lijf, .5); c.lineWidth = Math.max(1.5, E() * .014); c.beginPath(); for (let i = 0; i <= n * 4; i++) { const h = h0 + i / (n * 4) * TAU, q = r * (i % 4 < 2 ? 1 : .8); c.lineTo(X(x + Math.cos(h) * q), Y(y + Math.sin(h) * q)); } c.stroke(); ring(x, y, r * .35, .25); } }

  function schets(dt) {
    M = schilder.maat(); const d = Math.min(globalThis.devicePixelRatio || 1, 2), w = Math.round(M.w * d), h = Math.round(M.h * d);
    if (boven.width !== w || boven.height !== h) { boven.width = w; boven.height = h; }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, M.w, M.h); if (!geb) return;
    const v = geb.tik(dt), s = geb.s; op = Math.min(1, op + dt * 1.7);
    v.maat *= .25 + zacht(op) * .75; if (gloeit) v.gloed += .3 + Math.sin(t * 5) * .06;
    const kleur = KLEUR[v.soort || soort] || af.kleur;
    dr.stap(v, dt, t, s.klaar || geb.auto ? null : vinger);
    const m = dr.maat(v), bollen = dr.lijst.map(b => [b.x, b.y, b.r * m]); if (v.los) bollen.push([...v.los, .12]);
    schilder.teken({ bollen, breed: M.breed, hoog: M.hoog, t, dt, gloed: v.gloed, dof: v.dof, patroon: af.patroon, kleur });
    const k = schilder.kleur; if (af.patroon === 3) raderen(k); baan(dt); wijzers(k); vonken(dt, k); voordoen();
    const nu = Math.floor(s.v * 5); if (nu > trap && !s.klaar) klank('druppel', { i: nu }); trap = nu;
    // Je vinger maakt een gebaar tussen twee beelden in af, dus we onthouden zelf of het al gemeld is.
    if (s.klaar && !gemeld) { gemeld = true; klank(EIND[geb.id] || 'ontlaad'); spat(geb.id === 'subtle' ? 0 : geb.id === 'surge' ? 46 : 22, geb.id === 'surge' ? 1.6 : 1); klaar(geb.id, s); }
    if (s.klaar && s.sinds > 1.25 && meld) { const f = meld; meld = null; f(); }
  }
  function lus(nu) { raf = requestAnimationFrame(lus); if (!diep.isConnected) return veld.stop(); const dt = Math.min(.05, (nu - vorig) / 1000 || .016); schilder.tempo(nu - vorig); vorig = nu; t += dt; stil += dt; schets(dt); }
  const veld = {
    /** Wie er speelt: zijn subclass bepaalt hoe de magie eruitziet. */
    van(sub, aan) { const n = afkomst(sub), arm = n.patroon === 4 ? 5 : 0; if (n.patroon !== af.patroon || arm !== dr.lijst.filter(b => b.arm != null).length / 2) dr = maakDruppels(22, arm); af = n; gloeit = !!aan; },
    kleur(n) { soort = n || ''; }, punten(nu, max) { over = nu; if (punten.length !== max) punten = Array.from({ length: max }, (_, i) => punten[i] || { k: 0 }); }, niveau(n) { niv = n; },
    zet(id, opt = {}) { prent = [id, opt]; geb = maakGebaar(id, { was: soort, ...opt }); stil = 0; trap = 0; meld = null; gemeld = false; },
    /** Opnieuw beginnen: er welt een nieuwe bol op uit het midden. */
    opnieuw() { if (!prent) return; veld.zet(...prent); op = 0; for (const b of dr.lijst) { b.x *= .1; b.y *= .1; if (Math.hypot(b.x, b.y) > .2) b.x = b.y = 0; b.vx = b.vy = 0; } },
    speel(ms) { geb?.speel(ms); }, get bezig() { return !!geb?.bezig; }, get gebaar() { return geb; },
    /** Wacht tot het beeld van het gelukte gebaar voorbij is. */
    af() { return !geb?.s.klaar || geb.s.sinds > 1.25 ? Promise.resolve() : Promise.race([new Promise(ok => { meld = ok; }), wacht(3000)]); },
    neer(e) { if (!geb || geb.auto || geb.s.klaar) return; vinger = naar(e); stil = 0; _t = e.timeStamp; geb.neer(vinger); if (['quickened', 'surge'].includes(geb.id)) klank('los'); },
    trek(e) { if (!vinger || !geb || geb.auto) return; const n = e.timeStamp; vinger = naar(e); stil = 0; geb.trek(vinger, Math.max(.004, (n - _t) / 1000)); _t = n; },
    los() { if (!vinger) return; vinger = null; if (geb && !geb.auto) { geb.los(); if (!geb.s.klaar && geb.s.v > .15 && GEBAREN[geb.id].terug > 1) klank('los'); } },
    start() { if (!raf) { vorig = performance.now(); raf = requestAnimationFrame(lus); } }, stop() { cancelAnimationFrame(raf); raf = 0; }, schets,
  };
  return veld;
}
export function bind(veld, boven) {
  boven.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); try { boven.setPointerCapture(e.pointerId); } catch { /* geen echte vinger */ } veld.neer(e); });
  boven.addEventListener('pointermove', (e) => { const l2 = e.getCoalescedEvents?.() || []; veld.trek(l2[l2.length - 1] || e); });
  for (const s of ['pointerup', 'pointercancel']) boven.addEventListener(s, () => veld.los());
}

// ── Het scherm ───────────────────────────────────────────────────────────────
let _h = null, _veld = null, _op = '', _bezig = false, _oefen = false, _spreuken = [], _spreuk = '', _slot = { smelten: 0, maken: 0 };
const klasse = () => _h?.kracht()?.klassen.find(k => k.oerbron), bron = () => klasse()?.oerbron;
const punt = () => klasse()?.bronnen.find(b => b.key === 'punten') || { over: 0, max: 0 }, actieVan = (id) => klasse()?.acties.find(a => a.id === id);
const optie = (id) => bron()?.opties.find(x => x.id === id), spreuk = () => _spreuken.find(s => s.index === _spreuk);
const slots = () => Object.entries(_h.kracht().slots || {}).map(([n, v]) => ({ niv: +n, over: v.max - v.used, leeg: v.used }));
/** Wat je kunt smelten of maken, met de reden als het nu niet kan. */
const smeltbaar = () => slots().filter(s => s.over > 0);
const maakbaar = () => { const a = actieVan('slot-maken'), l2 = klasse().level; return slots().filter(s => s.leeg > 0 && a?.kosten[s.niv] && l2 >= bron().slotVanaf[s.niv]).map(s => ({ ...s, kost: a.kosten[s.niv] })); };
const lijst = () => { const b = bron(); return b ? [...b.kent.map(n => b.opties.find(x => x.naam === n)).filter(Boolean).map(x => ({ id: x.id, naam: x.naam, kost: x.kost })),
  { id: 'smelten', naam: 'Slot smelten' }, { id: 'maken', naam: 'Slot maken' }, ...(actieVan('surge') ? [{ id: 'surge', naam: 'Wild Magic Surge' }] : [])] : []; };
/** Waarom het nu niets kan opleveren. Leeg: het kan. */
function _waarom() {
  const p = punt(), x = optie(_op);
  if (x) return bron().gratis || p.over >= x.kost ? '' : 'Daar heb je niet genoeg Sorcery Points voor';
  if (_op === 'smelten') { const s = smeltbaar().find(y => y.niv === _slot.smelten); return !s ? 'Je hebt geen spell slot over' : p.max - p.over < s.niv ? 'Zoveel Sorcery Points passen er niet meer bij' : ''; }
  if (_op === 'maken') { const s = maakbaar().find(y => y.niv === _slot.maken); return !s ? 'Je hebt geen verbruikt slot dat je kunt maken' : p.over < s.kost ? 'Daar heb je niet genoeg Sorcery Points voor' : ''; }
  return '';
}

function _bouw() {
  if ($('ob-overlay')) return;
  const el = document.createElement('div'); el.id = 'ob-overlay'; el.className = 'sb-overlay ob-overlay';
  el.innerHTML = `
    <div class="sb-balk"><button class="sb-balk-knop" id="ob-beheer-knop">${ic('settings')} Beheer</button>
      <span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="ob-geluid"></button>${window._helpBtn?.('oerbron') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="ob-dicht" title="Sluit de Bron" aria-label="Sluit de Bron">${ic('x')}</button></span></div>
    <div class="ob-kom">
      <div class="ob-beeld" id="ob-beeld"><canvas id="ob-diep"></canvas><canvas id="ob-boven" role="img"></canvas><div class="ob-punten" id="ob-punten"></div><p class="ob-zeg" id="ob-zeg"></p><div class="ob-uitslag" id="ob-uitslag" aria-live="polite"></div></div>
      <div class="ob-zij" id="ob-zij"></div>
      <div class="ob-rij" id="ob-rij"></div>
      <div class="pc-beheer ob-beheer" id="ob-beheer"><div class="pc-beheer-kop"><h2>Je Metamagic</h2><span id="ob-max"></span>
        <button class="sb-inhoud-dicht" id="ob-beheer-dicht" title="Sluiten" aria-label="Sluit het beheer">${ic('x')}</button></div><div class="pc-lijst" id="ob-lijst"></div></div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('ob-dicht', sluit); op('ob-beheer-knop', () => _beheer(!_open())); op('ob-beheer-dicht', () => _beheer(false));
  op('ob-geluid', () => { zetStil(!isStil()); _tekenGeluid(); klank('druppel', { i: 3 }); });
  el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-ob]'); if (!k) return; const w = k.dataset.w;
    ({ kies: () => _kies(w), auto: _auto, oefen: () => { _oefen = !_oefen; _tekenZij(); }, slot: () => { _slot[_op] = +w; _klaarzetten(); _tekenZij(); },
      ken: () => _ken(w), meer: () => _meer(1), minder: () => _meer(-1), uitleg: () => { _uitleg = _uitleg === w ? '' : w; _tekenLijst(); } })[k.dataset.ob]?.();
  });
  $('ob-zij').addEventListener('change', (e) => { if (e.target.id !== 'ob-spreuk') return; _spreuk = e.target.value; try { localStorage.setItem(`oerbronSpreuk:${_h.id}`, _spreuk); } catch { /* dan alleen voor nu */ } _klaarzetten(); _teken(); klank('druppel', { i: 2 }); });
  _veld = maakVeld($('ob-diep'), $('ob-boven'), { klaar: _gelukt }); bind(_veld, $('ob-boven')); $('ob-boven').addEventListener('pointerdown', () => { if (!_bezig) _leeg(); });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !el.classList.contains('sb-open') || $('modal-overlay')?.classList.contains('active')) return; if (_open()) _beheer(false); else sluit(); });
}
const _open = () => $('ob-beheer').classList.contains('is-open');
function _tekenGeluid() { const k = $('ob-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit'; k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t); }
const _leeg = () => { $('ob-uitslag').innerHTML = ''; $('ob-uitslag').className = 'ob-uitslag'; };

// Legt het gekozen gebaar klaar, in de kleur van de spreuk.
function _klaarzetten() {
  const b = bron(); if (!b) return; const s = spreuk();
  for (const [k, l2] of [['smelten', smeltbaar()], ['maken', maakbaar()]]) if (!l2.some(x => x.niv === _slot[k])) _slot[k] = l2[0]?.niv || 1;
  _veld.van(b.afkomst, b.gloeit); _veld.kleur(optie(_op) ? s?.schade : ''); _veld.niveau(_slot[_op] || 1); _veld.punten(punt().over, punt().max); _veld.zet(_op, { n: b.cha });
}
function _teken() {
  const l2 = lijst(); if (!l2.length) return; if (!l2.some(x => x.id === _op)) { _op = l2[0].id; _klaarzetten(); }
  const p = punt(); _veld.punten(p.over, p.max); $('ob-punten').innerHTML = `<b>${p.over}</b> <span>/ ${p.max}</span> Sorcery Points`;
  _tekenZij(); const rij = $('ob-rij'), x = rij.scrollLeft;
  rij.innerHTML = l2.map(y => `<button class="ob-keus${y.id === _op ? ' is-op' : ''}" data-ob="kies" data-w="${y.id}" aria-pressed="${y.id === _op}">${teken(y.id)}<span>${esc(y.naam)}</span></button>`).join(''); rij.scrollLeft = x;
  const nu = rij.querySelector('.is-op'); if (nu) { const a = nu.getBoundingClientRect(), b = rij.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) rij.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }
}
function _tekenZij() {
  const zij = $('ob-zij'), x = optie(_op), g = spreuk()?.gevolg[_op], niet = _waarom(), y = zij.scrollTop, b = bron(); if (!b) return;
  const zeg = $('ob-zeg'); zeg.textContent = GEBAREN[_op]?.zeg || ''; $('ob-boven').setAttribute('aria-label', zeg.textContent);
  const kost = x ? (b.gratis ? 'Gratis, één keer per beurt' : `${x.kost} Sorcery Point${x.kost > 1 ? 's' : ''}`) : '';
  let mid = '', kop = '';
  if (x) {
    kop = `<h1>${esc(x.naam)}</h1><p class="ob-feiten">${kost}</p>`;
    mid = `<label class="ob-spreuk"><span>Spreuk</span><select id="ob-spreuk"><option value="">Geen spreuk</option>${_spreuken.map(s => `<option value="${esc(s.index)}"${s.index === _spreuk ? ' selected' : ''}>${esc(s.naam)}${s.level ? ` (${s.level})` : ''}</option>`).join('')}</select></label>
      ${g ? (g.past ? (g.naar || g.van ? `<p class="ob-gevolg">${g.van ? `<s>${esc(g.van)}</s>` : ''}${g.naar ? `<b>${esc(g.naar)}</b>` : '<b>Kies een andere soort</b>'}</p>` : '') : `<p class="ob-niet">${esc(g.waarom)}.</p>`) : ''}`;
  } else if (_op === 'surge') kop = '<h1>Wild Magic Surge</h1><p class="ob-feiten">Kost niets</p>';
  else {
    const maak = _op === 'maken', l2 = maak ? maakbaar() : smeltbaar();
    kop = `<h1>Font of Magic</h1><p class="ob-feiten">${maak ? 'Sorcery Points worden een spell slot' : 'Een spell slot wordt Sorcery Points'}</p>`;
    mid = l2.length ? `<div class="ob-slots" role="group" aria-label="Level van het slot">${l2.map(s => `<button data-ob="slot" data-w="${s.niv}" aria-pressed="${s.niv === _slot[_op]}"><b>Level ${s.niv}</b><span>${maak ? `kost ${s.kost}` : `geeft ${s.niv}`}</span></button>`).join('')}</div>` : '';
  }
  const tekst = x ? x.tekst : [];
  zij.innerHTML = `${kop}${mid}${niet ? `<p class="ob-niet">${esc(niet)}. Oefenen mag altijd.</p>` : ''}
    <div class="ob-knoppen"><button class="ob-knop" data-ob="auto">${ic('play')} Doe het voor me</button>${niet ? '' : `<button class="ob-knop ob-knop--licht" data-ob="oefen" aria-pressed="${_oefen}">${ic(_oefen ? 'check' : 'feather')} Oefenen</button>`}</div>
    ${tekst.length ? `<div class="ob-tekst">${tekst.map(r => `<p>${esc(r)}</p>`).join('')}</div>${SRD}` : ''}`;
  zij.scrollTop = y; if (tekst.length) window.glossary?.applyDom?.(zij.querySelector('.ob-tekst'));
}
function _kies(id) { if (_bezig) return; if (_open()) _beheer(false); _op = id; _leeg(); _klaarzetten(); klank('druppel', { i: lijst().findIndex(x => x.id === id) }); _teken(); $('ob-zij').scrollTop = 0; }
function _auto() { if (_bezig || _veld.gebaar?.auto) return; _leeg(); _klaarzetten(); _veld.speel(rustig() ? 500 : undefined); }

// Het gebaar lukte. Nu pas gaat er iets de deur uit.
async function _gelukt(id, s) {
  if (_bezig) return; _bezig = true; const k = klasse(), x = optie(id), geef = !_oefen && !_waarom();
  $('ob-overlay').classList.add('is-bezig'); let u = null;
  try {
    if (geef) {
      const body = x ? { actie: 'metamagic', keuze: x.naam, spreuk: _spreuk || undefined, ...(id === 'transmuted' ? { soort: SOORTEN[s.kies] } : {}), ...(bron().gratis ? { gratis: true } : {}) } : id === 'surge' ? { actie: 'surge' } : { actie: `slot-${id}`, slot: _slot[id] };
      _h.eigenKlik?.();
      const [r] = await Promise.all([api.post(`/characters/${_h.id}/klassekracht`, { klasse: k.id, ...body }).catch(e => { window._showToast?.(e?.message || 'Dat lukte niet'); return null; }), _veld.af()]);
      u = r?.uitkomst; await _h.ververs();
    } else await _veld.af();
    if (u) _uitslag(u, id); else if (!geef) { $('ob-uitslag').className = 'ob-uitslag is-aan is-zacht'; $('ob-uitslag').innerHTML = '<span>Gelukt. Dit was oefenen</span>'; }
  } finally {
    _bezig = false; const ov = $('ob-overlay'); ov.classList.remove('is-bezig');
    if (bron()) { _klaarzetten(); _veld.opnieuw(); _teken(); }
  }
}
function _uitslag(u, id) {
  const el = $('ob-uitslag'), wild = id === 'surge' ? window._surgeTekst?.(u.getal) : ''; el.className = 'ob-uitslag';
  el.innerHTML = `<b>${esc(u.woord || (id === 'surge' ? 'Wild Magic Surge' : 'Font of Magic'))}</b>${u.getal != null ? `<em>${u.getal}</em>` : ''}<span>${esc(wild || u.tekst)}</span>`;
  void el.offsetWidth; el.classList.add('is-aan'); if (wild) el.classList.add('is-wild');
}

// ── Beheer ───────────────────────────────────────────────────────────────────
let _uitleg = '', _leer = false;
function _beheer(aan) {
  if (aan === _open() || _bezig) return;
  $('ob-beheer').classList.toggle('is-open', aan); $('ob-beheer-knop').classList.toggle('active', aan); if (aan) { _uitleg = ''; _leer = !bron().kent.length; return _tekenLijst(); }
  // Koos je net je allereerste, dan ligt die meteen klaar.
  const eerste = _leer && lijst()[0]; _leer = false; if (eerste && optie(eerste.id)) { _op = eerste.id; _klaarzetten(); } _teken();
}
function _tekenLijst() {
  const b = bron(); if (!b) return;
  $('ob-max').innerHTML = `<div class="vb-teller"><span>Bekend</span><button data-ob="minder" aria-label="Aantal omlaag">${ic('minus')}</button><b>${b.kent.length}/${b.max}</b><button data-ob="meer" aria-label="Aantal omhoog">${ic('plus')}</button>${b.meer ? `<i>regel: ${b.regel}</i>` : ''}</div>`;
  const rij = (x) => { const ken = b.kent.includes(x.naam), uit = _uitleg === x.id;
    return `<div class="pc-rij ob-optie${ken ? ' is-ken' : ''}">${teken(x.id)}<button class="pc-rij-naam" data-ob="uitleg" data-w="${x.id}" aria-expanded="${uit}"><b>${esc(x.naam)}</b><small>${x.kost} Sorcery Point${x.kost > 1 ? 's' : ''}</small></button>
      <button class="vb-dier-zet" data-ob="ken" data-w="${x.id}" aria-pressed="${ken}" title="${ken ? 'Vergeet' : 'Leer'}" aria-label="${ken ? 'Vergeet' : 'Leer'} ${esc(x.naam)}">${ic(ken ? 'check' : 'plus')}</button>
      ${uit ? `<div class="pc-uitleg">${x.tekst.map(r => `<p>${esc(r)}</p>`).join('')}</div>` : ''}</div>`; };
  const l2 = $('ob-lijst'), y = l2.scrollTop; l2.innerHTML = `<div class="pc-rijen">${b.opties.map(rij).join('')}</div>${SRD}`; l2.scrollTop = y;
}
async function _bewaar(body) { try { await api.put(`/characters/${_h.id}/klassekracht/metamagic`, body); await _h.ververs(); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } _tekenLijst(); }
const _ken = (id) => { const n = optie(id).naam, k = bron().kent; klank('druppel', { i: k.length }); return _bewaar({ opties: k.includes(n) ? k.filter(x => x !== n) : [...k, n] }); };
const _meer = (d) => { const b = bron(); if ((d < 0 && b.max <= 1) || (d > 0 && b.max >= b.opties.length)) return; return _bewaar({ meer: { metamagic: b.meer + d } }); };

// ── Op het tafelscherm ───────────────────────────────────────────────────────
/** Dezelfde bol, schermvullend, die het gebaar zelf doet. */
export async function moment(d) {
  $('kk-moment')?.remove(); const q = d.oer, el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment ob-moment';
  const woord = q.spreuk && d.actie === 'metamagic' ? `${d.woord.replace(/ Spell$/, '')} ${q.spreuk}` : d.woord, wat = q.spreuk ? String(d.tekst).replace(`${q.spreuk} · `, '').replace(q.spreuk, '') : d.tekst;
  el.innerHTML = `<canvas></canvas><canvas></canvas><div class="ob-moment-tekst"><b>${esc(woord)}</b>${d.getal != null ? `<em>${d.getal}</em>` : ''}<span>${[d.naam, wat].filter(Boolean).map(esc).join(' · ')}</span></div>`;
  document.body.append(el); void el.offsetWidth; el.classList.add('is-aan');
  const [diep, boven] = el.querySelectorAll('canvas'); let raak = () => {}; const gelukt = new Promise(ok => { raak = ok; });
  const veld = maakVeld(diep, boven, { klaar: () => raak(), wijs: false });
  veld.van(q.afkomst); veld.kleur(q.schade); veld.niveau(q.niv || 1); veld.zet(GEBAREN[q.id] ? q.id : 'heightened', { n: q.cha, was: q.schade, wil: q.soort }); veld.start();
  await wacht(rustig() ? 0 : 900); veld.speel(rustig() ? 500 : undefined); await Promise.race([gelukt, wacht(6000)]); el.classList.add('is-vol'); await veld.af(); veld.kleur(q.soort || q.schade); veld.zet('heightened'); veld.opnieuw();
  await wacht(d.getal != null ? 4200 : 2800); el.classList.add('is-weg'); await wacht(900); veld.stop(); el.remove();
}

export function openen(h) {
  _h = h; if (!bron()) return;
  _bouw(); wek(); _tekenGeluid(); _oefen = false; _leeg(); $('ob-beheer').classList.remove('is-open'); $('ob-beheer-knop').classList.remove('active');
  _spreuken = []; try { _spreuk = localStorage.getItem(`oerbronSpreuk:${h.id}`) || ''; } catch { _spreuk = ''; }
  const l2 = lijst(); _op = l2.some(x => x.id === h.naar) ? h.naar : l2[0].id;
  const ov = $('ob-overlay'); ov.style.display = ''; _klaarzetten(); _veld.opnieuw(); _teken(); void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open'); _veld.start(); klank('los');
  // Ken je nog niets, dan is dat het eerste wat je hier komt doen.
  if (!bron().kent.length) _beheer(true);
  const wie = h.id; api.get(`/characters/${wie}/klassekracht/oerbron`).then(r => { if (_h?.id !== wie || _bezig) { _spreuken = r?.spreuken || []; return; } _spreuken = r?.spreuken || []; if (!spreuk()) _spreuk = ''; if (!_veld.bezig) _klaarzetten(); _teken(); }).catch(() => window._showToast?.('Je spreuken konden niet geladen worden'));
}
export function sluit() {
  const ov = $('ob-overlay'); if (!ov) return;
  ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open'); setTimeout(() => { if (!ov.classList.contains('sb-open')) { _veld.stop(); ov.style.display = 'none'; } }, 520);
}
/** Er kwam een nieuwe stand binnen: teken bij, behalve midden in een gebaar. */
export function bijgewerkt() {
  const ov = $('ob-overlay'); if (!ov?.classList.contains('sb-open') || _bezig) return;
  if (!bron()) return sluit(); if (_open()) _tekenLijst(); else if (!_veld.bezig) { if (document.activeElement?.id !== 'ob-spreuk') _teken(); }
}
