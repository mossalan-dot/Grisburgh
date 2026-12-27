// De jacht van de Ranger: kijk rond in het landschap, volg het spoor, en houd je
// blik stil op je doelwit tot je Hunter's Mark erin gebrand staat. De regels staan
// in jachtveld.js, de plekken en silhouetten in landschap.js, en wat elke subclass
// meebrengt in jagers.js. Hier staan de camera, de boog en het scherm eromheen.
import { api } from './api.js?v=334';
import { reeks } from './sigil.js?v=4';
import { maakJacht } from './jachtveld.js?v=4';
import { PLEK, VLOER, afdruk, lijf, lijfVan, schilder } from './landschap.js?v=4';
import { boogPunt, jager } from './jagers.js?v=4';
import { meng } from './subklasse.js?v=1';
import { isStil, slag, speel, toon, vlaag, wek, zetStil } from './werkbank-klank.js?v=6';

const $ = (id) => document.getElementById(id), ic = (n, o) => window.icon?.(n, o) || '', wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const knip = (x) => Math.max(0, Math.min(1, x)), zacht = (x) => { x = knip(x); return x * x * (3 - 2 * x); }, TAU = Math.PI * 2;
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

// ── Klank ────────────────────────────────────────────────────────────────────
const KLANK = {
  ritsel: (c, u, { dicht = .5 }) => { for (let i = 0; i < 4; i++) vlaag(c, u, { f: 2600 + i * 500, q: .7, op: i * .07 + (i % 2) * .03, in: .01, duur: .07, vol: .04 + .12 * dicht }); },
  vogels: (c, u) => { for (let i = 0; i < 9; i++) vlaag(c, u, { f: 900 + (i % 3) * 260, q: 1.2, op: i * .055, in: .01, duur: .045, vol: .16 * (1 - i / 12) }); },
  vlucht: (c, u) => { KLANK.vogels(c, u); for (let i = 0; i < 6; i++) toon(c, u, { f: 92, naar: 58, op: .05 + i * .11, duur: .08, vol: .3 * (1 - i / 8) }); },
  span: (c, u) => { for (let i = 0; i < 7; i++) vlaag(c, u, { f: 320 + i * 60, q: 9, op: i * .1, in: .01, duur: .05, vol: .13 }); toon(c, u, { f: 88, naar: 132, in: .2, duur: .75, vol: .07, vorm: 'triangle' }); },
  los: (c, u) => { toon(c, u, { f: 196, naar: 178, duur: .34, vol: .3, vorm: 'triangle' }); toon(c, u, { f: 392, naar: 360, duur: .16, vol: .12 }); vlaag(c, u, { f: 2400, naar: 900, q: 1.1, in: .02, duur: .26, vol: .22 }); },
  raak: (c, u) => { slag(c, u, 'hout', .8, 0, .2); toon(c, u, { f: 132, naar: 46, duur: .32, vol: .42 }); },
  brand: (c, u) => { vlaag(c, u, { f: 3800, naar: 1500, q: .6, in: .05, duur: .9, vol: .13 }); for (const [f, op] of [[392, .1], [587, .2], [784, .32]]) toon(c, u, { f, op, in: .03, duur: .9, vol: .1 }); },
  kist: (c, u) => vlaag(c, u, { f: 620, naar: 1000, q: .7, in: .03, duur: .12, vol: .11 }),
};
const klank = (soort, wat = {}) => speel(KLANK[soort], wat);

// ── De camera ────────────────────────────────────────────────────────────────
/** Tekent een stand van de jacht. `T`: focus, vlieg, brand, schok (allemaal 0 tot 1), en of het teken er al staat. */
export function maakBeeld(doek) {
  const c = doek.getContext('2d'); let G = null, B = 1, H = 1, S = null, plek = 'woud', zaad = 1, J = jager(''), soort = 'mens', stof = [], vogels = [], schudt = [];
  const past = () => { const r = doek.getBoundingClientRect(), dp = Math.min(innerWidth > 1500 ? 1.4 : 2, window.devicePixelRatio || 1), b = Math.round(r.width * dp), h = Math.round(r.height * dp); if (!b || !h || !S) return false; if (!G || b !== B || h !== H) { B = doek.width = b; H = doek.height = h; G = schilder(plek, reeks(`${plek}${zaad}`), B, H, S.breed, S.plekken); } return true; };
  const px = (x) => (x - S.kijk + .5) * B, voet = (y) => H * (VLOER + y * .04), M = () => H * .5;
  const deel = (x, y, s, h, kleur, a, i) => { c.save(); c.translate(x, y); c.rotate(h); c.scale(s, s); c.globalAlpha = a; c.fillStyle = kleur; J.stof(c, i); c.restore(); };
  // Wat er in de lucht hangt. De plek volgt uit de tijd, dus er hoeft niets onthouden te worden.
  function lucht(t, voor) {
    const wat = G.P.wat, n = { sneeuw: 90, stof: 40, zaad: 34, blad: 16, vuurvlieg: 26, spore: 44, meeuw: 4 }[wat]; if (rustig()) return;
    for (let i = 0; i < n; i++) { if (wat !== 'meeuw' && (i % 3 === 0) !== voor) continue; if (wat === 'meeuw' && voor) return;
      const a = (i * .618034) % 1, q = (i * .381966 + .13) % 1, d = .5 + (i % 5) * .16, sch = -S.kijk * (voor ? 1.3 : .7) * d; let x, y; const rond = (z) => ((z % 1.1) + 1.1) % 1.1 - .05;
      if (wat === 'sneeuw') { x = rond(a + t * .02 * d + Math.sin(t * .7 + i) * .015 + sch); y = rond(q + t * .07 * d); c.fillStyle = '#ffffff'; c.globalAlpha = .35 + .4 * d; c.beginPath(); c.arc(x * B, y * H, H * .0036 * d * (voor ? 1.7 : 1), 0, TAU); c.fill(); }
      else if (wat === 'blad') { x = rond(a - t * .035 * d + Math.sin(t + i) * .02 + sch); y = rond(q + t * .05 * d); c.save(); c.translate(x * B, y * H); c.rotate(t * (1 + d) + i); c.scale(1, Math.cos(t * 2 + i)); c.fillStyle = i % 2 ? '#d98a3a' : '#a84f2a'; c.globalAlpha = .85; c.beginPath(); c.ellipse(0, 0, H * .009 * d, H * .0045 * d, 0, 0, TAU); c.fill(); c.restore(); }
      else if (wat === 'vuurvlieg' || wat === 'spore') { x = rond(a + Math.sin(t * .4 + i * 2) * .04 + sch); y = (wat === 'spore' ? rond(q - t * .02 * d) : .45 + q * .45) + Math.sin(t * .6 + i) * .02; const g = Math.max(0, Math.sin(t * 1.4 + i * 1.9)); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = wat === 'spore' ? G.P.gloei : G.P.oog; c.globalAlpha = g * .14; c.beginPath(); c.arc(x * B, y * H, H * .02 * d, 0, TAU); c.fill(); c.globalAlpha = .25 + g * .75; c.beginPath(); c.arc(x * B, y * H, H * .0036 * d, 0, TAU); c.fill(); c.restore(); }
      else if (wat === 'meeuw') { x = rond(a + t * .018 * d + sch * .2); y = .12 + q * .22; const v = Math.sin(t * 3 + i) * .35, m = H * .018 * d; c.strokeStyle = '#ffffff'; c.globalAlpha = .9; c.lineWidth = H * .003; c.beginPath(); c.moveTo(x * B - m, y * H - m * v); c.quadraticCurveTo(x * B - m * .4, y * H - m * .45, x * B, y * H); c.quadraticCurveTo(x * B + m * .4, y * H - m * .45, x * B + m, y * H - m * v); c.stroke(); }
      else { x = rond(a + t * (wat === 'zaad' ? .03 : .06) * d + sch); y = .3 + q * .65 + Math.sin(t * .8 + i) * .02; c.fillStyle = G.P.tint; c.globalAlpha = wat === 'zaad' ? .7 : .28; c.beginPath(); c.arc(x * B, y * H, H * (wat === 'zaad' ? .003 : .004) * d, 0, TAU); c.fill(); } }
    c.globalAlpha = 1;
  }
  // Het spoor: van oud naar nieuw, met een glans die de goede kant op loopt.
  function sporen(t) {
    S.spoor.forEach((s, k) => { const kant = Math.sign(s.naar - s.van) || 1, l = Math.abs(s.naar - s.van), stap = soort === 'klein' ? .035 : .06, n = Math.floor(l / stap), oud = S.spoor.length - 1 - k;
      for (let i = 1; i < n; i++) { const x = px(s.van + kant * i * stap); if (x < -40 || x > B + 40) continue; const glans = rustig() ? .3 : Math.max(0, 1 - Math.abs(((t * 9 - i) % 16 + 16) % 16 - 2) / 2.4), y = H * (.79 + Math.sin(i * .9 + k * 2) * .012 + (i % 2 ? .012 : -.012));
        c.save(); c.translate(x, y); c.scale(kant, .5); c.fillStyle = G.P.hier; c.globalAlpha = .5 / (1 + oud * .7); afdruk(c, soort, H * .019); if (glans > .02) { c.globalCompositeOperation = 'lighter'; c.fillStyle = J.gloed; c.globalAlpha = glans * .85 / (1 + oud); afdruk(c, soort, H * .019); } c.restore(); } });
  }
  function teken(tijd, T = {}, dt = .016) {
    if (!past()) return; const t = tijd / 1000, p = S.prooi, x = px(p.x), yv = voet(p.y), m = M(), { focus = 0, vlieg = 0, brand = 0, schok = 0 } = T;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; const tril = schok > 0 && !rustig() ? Math.sin(t * 70) * (1 - schok) * H * .006 : 0; c.translate(tril, 0);
    // Bij het mikken kom je iets dichterbij.
    const z = 1 + .16 * zacht(focus); c.translate(B / 2, H * .58); c.scale(z, z); c.translate(-B / 2, -H * .58);
    c.drawImage(G.lucht, 0, 0); const laag = (i) => c.drawImage(G.lagen[i], -(S.kijk - .5) * B * G.gang[i], 0); laag(0); laag(1); lucht(t, false); laag(2); sporen(t);
    // Je doelwit, half weggedoken achter wat er groeit.
    const kleur = meng(G.P.ver, G.P.hier, .97), zak = (1 - p.open) * m * .13, knipper = !p.loopt && (t * .37) % 1 > .96; let hart = [x, yv - m * .3];
    c.save(); c.beginPath(); c.rect(-B, -H, B * 3, H + yv + 1); c.clip(); c.translate(x, yv + zak); c.scale(m * p.kant, m); const L = lijf(c, soort, t, p.loopt ? 1 : 0, meng(kleur, '#000000', .35), knipper ? null : G.P.oog); c.restore(); hart = [x + L.hart[0] * m * p.kant, yv + zak + L.hart[1] * m];
    // Het teken zelf: eerst gloeit het erin, daarna blijft het staan.
    if (T.staat || brand > 0) { const f = T.staat ? 1 : zacht(brand * 1.3), s = H * .0062 * (1 + (brand > 0 && brand < 1 ? .5 * (1 - zacht(brand * 1.6)) : 0) + (rustig() ? 0 : .03 * Math.sin(t * 2.4))); c.save(); c.translate(...hart); c.scale(s, s); c.translate(-12, -12); c.lineCap = c.lineJoin = 'round'; c.shadowColor = J.gloed; c.shadowBlur = 22; c.setLineDash([70 * f, 90]); c.strokeStyle = J.S.lijn; c.lineWidth = 2.6; const q = new Path2D(J.teken); c.stroke(q); c.shadowBlur = 0; c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.stroke(q); c.restore(); }
    schudt = schudt.filter(r => t - r.van < .7); c.save(); if (schudt.length) c.translate(Math.sin(t * 46) * H * .0025, 0); laag(3); c.restore();
    for (const r of schudt) { const f = (t - r.van) / .7; c.save(); c.strokeStyle = G.P.tint; c.globalAlpha = (1 - f) * .8; c.lineWidth = H * .004; for (const k of [0, .3]) if (f > k) { c.beginPath(); c.ellipse(px(r.x), yv - H * .03, (f - k) * H * .16, (f - k) * H * .09, 0, Math.PI, TAU); c.stroke(); } c.restore(); }
    vogels = vogels.filter(v => t - v.van < 2.6); for (const v of vogels) { const f = t - v.van, a = px(v.x) + v.dx * f * H, b = H * (.62 - v.h) - f * H * v.dy, s = H * .15; c.save(); c.translate(a, b); c.scale(s * Math.sign(v.dx), s); c.globalAlpha = 1 - knip(f - 1.6); lijf(c, 'vogel', t + v.f, 1, G.P.hier, null); c.restore(); }
    lucht(t, true); c.save(); c.translate(0, H * .06 * focus); laag(4); c.restore();
    c.setTransform(1, 0, 0, 1, tril, 0);
    // Schemer langs de rand; een Gloom Stalker maakt het donker om je heen.
    const donker = (J.donker || .26) + focus * .25, g = c.createRadialGradient(B / 2, H * .56, H * (.42 - focus * .16), B / 2, H * .56, Math.max(B, H) * .78); g.addColorStop(0, 'rgba(4,6,10,0)'); g.addColorStop(1, `rgba(4,6,10,${donker.toFixed(2)})`); c.fillStyle = g; c.fillRect(-20, 0, B + 40, H);
    if (J.rijp) { c.save(); c.strokeStyle = '#eefaff'; c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const k = i / 46 * TAU, a = B / 2 + Math.cos(k) * B * .53, b = H / 2 + Math.sin(k) * H * .54, l = H * (.05 + ((i * 37) % 9) * .008 + focus * .05), h = k + Math.PI + ((i * 13) % 7 - 3) * .1; c.globalAlpha = .4; c.lineWidth = H * .003; c.beginPath(); c.moveTo(a, b); c.lineTo(a + Math.cos(h) * l, b + Math.sin(h) * l); for (const e of [.45, .7]) for (const o of [-.7, .7]) { const u = a + Math.cos(h) * l * e, w = b + Math.sin(h) * l * e; c.moveTo(u, w); c.lineTo(u + Math.cos(h + o) * l * .25, w + Math.sin(h + o) * l * .25); } c.stroke(); } c.restore(); }
    const doel = [B / 2 + (hart[0] - B / 2) * z, H * .58 + (hart[1] - H * .58) * z];
    if (!T.zonder) boog(t, T, doel); stofjes(t);
    if (T.mik) mikpunt(t, T, focus, doel[1]);
    return { hart: doel };
  }
  // De ring hangt in het midden en zakt naar je doelwit zodra je het hebt: een rat zit laag.
  function mikpunt(t, T, focus, laag) {
    const r = H * (.12 - .075 * zacht(focus)), x = B / 2, y = H * .58 + (laag - H * .58) * zacht(focus * 2.5), onraad = S.onraad, k = onraad > .35 ? '#ff7a5a' : J.gloed; c.save(); c.translate(x, y); if (!rustig()) c.rotate(Math.sin(t * .7) * .06 * (1 - focus)); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = H * .009; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.strokeStyle = k; c.lineWidth = H * .0035; c.stroke(); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.moveTo(r * .82, 0); c.lineTo(r * 1.22, 0); c.stroke(); }
    if (focus > 0) { c.lineWidth = H * .009; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * 1.22, -Math.PI / 2, -Math.PI / 2 + TAU * focus); c.stroke(); } if (onraad > .05) { c.strokeStyle = '#ff7a5a'; c.lineWidth = H * .006; c.beginPath(); c.arc(0, 0, r * 1.42, -Math.PI / 2 - Math.PI * onraad, -Math.PI / 2 + Math.PI * onraad); c.stroke(); } c.restore();
  }
  // De boog ligt plat in je hand: de armen links en rechts, de pijl van je af.
  function boog(t, T, doel) {
    const f = T.vlieg > 0 ? Math.max(0, 1 - T.vlieg * 9) : T.focus || 0, s = Math.min(H, B * 1.15), adem = rustig() ? 0 : Math.sin(t * 1.3) * .004 * (1 - f); c.save(); c.translate(B / 2, H * (.965 - .03 * f) + adem * H); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
    const nok = .02 + .13 * f + (T.vlieg > 0 && T.vlieg < .5 ? Math.sin(T.vlieg * 60) * .006 * (1 - T.vlieg * 2) : 0), [ax, ay] = boogPunt(1, f); c.strokeStyle = '#efe6cf'; c.lineWidth = .0025; c.beginPath(); c.moveTo(-ax, ay); c.lineTo(0, nok + .05); c.lineTo(ax, ay); c.stroke();
    // Zonder het heldere randje valt de boog weg tegen de voorgrond.
    for (const [k, b] of [['#120b06', .026], [J.hout, .019], [meng(J.hout, '#ffffff', .3), .004]]) { c.strokeStyle = k; for (const kant of [-1, 1]) { c.beginPath(); for (let i = 0; i <= 22; i++) { const q = i / 22, [x, y] = boogPunt(kant * q, f); c.lineWidth = b * (1 - q * .45); if (i) { c.lineTo(x, y - (b < .01 ? .004 : 0)); c.stroke(); c.beginPath(); } c.moveTo(x, y - (b < .01 ? .004 : 0)); } } }
    c.save(); J.bij?.(c, t, f, J.S, B / 2 / s); c.restore();
    c.strokeStyle = '#2a1a0e'; c.lineWidth = .034; c.beginPath(); c.moveTo(-.035, -.034); c.lineTo(.035, -.034); c.stroke(); c.strokeStyle = J.S.kleur; c.lineWidth = .003; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * .011 - .004, -.05); c.lineTo(i * .011 + .004, -.018); c.stroke(); }
    if (!(T.vlieg > 0)) pijl(0, nok + .05, 0, -.12 + nok * .3, 1); c.restore();
    if (T.vlieg > 0 && T.vlieg < 1) { const q = T.vlieg, e = q * (2 - q), van = [B / 2, H * .82], x = van[0] + (doel[0] - van[0]) * e, y = van[1] + (doel[1] - van[1]) * e - Math.sin(e * Math.PI) * H * .05, k = 1 - .82 * e, h = Math.atan2(doel[1] - van[1], doel[0] - van[0]) + Math.PI / 2; c.save(); c.translate(x, y); c.rotate(h); c.scale(s * k, s * k); pijl(0, .17, 0, 0, 1); c.restore(); if (!rustig()) for (let i = 0; i < 3; i++) strooi(x, y, 1, .4); }
  }
  function pijl(x, y, a, b) {
    c.strokeStyle = '#1c120a'; c.lineWidth = .011; c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.stroke(); c.strokeStyle = '#d8b983'; c.lineWidth = .006; c.stroke(); c.fillStyle = '#1c120a'; c.beginPath(); c.moveTo(a, b - .038); c.lineTo(a + .015, b + .004); c.lineTo(a - .015, b + .004); c.fill(); c.save(); c.shadowColor = J.gloed; c.shadowBlur = 16; c.fillStyle = J.gloed; c.beginPath(); c.moveTo(a, b - .032); c.lineTo(a + .01, b); c.lineTo(a - .01, b); c.fill(); c.restore();
    for (const k of [-1, 1]) { c.fillStyle = k > 0 ? J.S.lijn : meng(J.S.kleur, '#ffffff', .15); c.beginPath(); c.moveTo(x, y - .008); c.lineTo(x + k * .019, y + .004); c.lineTo(x + k * .019, y - .036); c.lineTo(x, y - .056); c.fill(); }
  }
  function strooi(x, y, n, kracht) { const nu = performance.now() / 1000; for (let i = 0; i < n; i++) { const h = Math.random() * TAU, v = (.2 + Math.random()) * kracht; stof.push({ x, y, dx: Math.cos(h) * v * H * .3, dy: Math.sin(h) * v * H * .3 - (J.vuur ? H * .06 : 0), van: nu, ms: .6 + Math.random() * .7, s: H * (.006 + Math.random() * .013), h: Math.random() * 6, i }); } }
  function stofjes(t) { stof = stof.filter(q => t - q.van < q.ms); c.save(); if (J.id !== 'gloom') c.globalCompositeOperation = 'lighter'; for (const q of stof) { const f = (t - q.van) / q.ms, e = 1 - (1 - f) ** 2; deel(q.x + q.dx * e, q.y + q.dy * e + f * f * H * .02, q.s * (1 + f * .4), q.h + f * 2, q.i % 3 ? J.gloed : (J.vuur ? '#ff9a3a' : '#ffffff'), 1 - f, q.i); } c.restore(); }
  return {
    zet(stand, p, z) { S = stand; plek = PLEK[p] ? p : 'woud'; zaad = z; G = null; stof = []; vogels = []; schudt = []; },
    wie(sub) { J = jager(sub); }, wat(naam) { soort = lijfVan(naam); }, soort: () => soort, teken,
    ritsel() { schudt.push({ x: S.prooi.x, van: performance.now() / 1000 }); },
    vogels(n = 5) { if (rustig()) return; const nu = performance.now() / 1000; for (let i = 0; i < n; i++) vogels.push({ x: S.prooi.x + (i - n / 2) * .045, h: ((i * 5) % 7) * .012, dx: (i % 2 ? 1 : -1) * (.08 + ((i * 3) % 5) * .06), dy: .17 + ((i * 4) % 7) * .025, f: i * .4, van: nu + i * .05 }); },
    knal(p) { if (!rustig()) strooi(...p, 46, 1); },
    get vorm() { const r = doek.getBoundingClientRect(); return r.width ? r.height / r.width : .7; },
  };
}

// ── Het scherm ───────────────────────────────────────────────────────────────
let _h = null, _beeld = null, _S = null, _T = {}, _plek = '', _zaad = 1, _raf = 0, _laatst = 0, _bezig = false, _nieuwDoel = false, _doel = '', _naam = '', _waarmee = null, _toets = 0, _regelTot = 0, _span = false;
const ranger = () => _h?.kracht()?.klassen.find(k => k.id === 'ranger'), J = () => ranger()?.jacht, prooi = () => (_nieuwDoel ? null : J()?.prooi);
const aan = () => $('jg-overlay')?.classList.contains('sb-open');

function _bouw() {
  if ($('jg-overlay')) return;
  const el = document.createElement('div'); el.id = 'jg-overlay'; el.className = 'sb-overlay sd-overlay jg-overlay';
  el.innerHTML = `
    <div class="sb-balk"><button class="sb-balk-knop" id="jg-anders">${ic('refresh-cw')} Ander gebied</button>
      <span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="jg-geluid"></button>${window._helpBtn?.('jacht') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="jg-dicht" title="Sluiten" aria-label="Sluit de jacht">${ic('x')}</button></span></div>
    <div class="sd-tafel">
      <div class="sd-beeld"><canvas id="jg-doek" tabindex="0" role="application" aria-label="Kijk rond met een sleep of de pijltjestoetsen"></canvas>
        <div class="sd-regel" id="jg-regel" aria-live="polite"></div><div class="sd-uitslag" id="jg-uitslag" aria-live="polite"></div></div>
      <div class="sd-brief" id="jg-brief"></div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f), doek = $('jg-doek'); _beeld = maakBeeld(doek);
  op('jg-dicht', sluit); op('jg-anders', () => { if (_bezig) return; const al = Object.keys(PLEK); _naar(al[(al.indexOf(_plek) + 1) % al.length]); });
  op('jg-geluid', () => { zetStil(!isStil()); _tekenGeluid(); klank('kist'); }); el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit(); const k = e.target.closest('[data-jg]'); if (!k || _bezig) return; const w = k.dataset.w;
    ({ doel: () => { _doel = _doel === w ? '' : w; _kies(); }, waarmee: () => { _waarmee = +w; klank('kist'); _tekenBrief(); }, plek: () => _naar(w), meteen: () => _merk(false), raak: _raak, nieuw: () => { _nieuwDoel = true; _doel = ''; _naam = ''; _begin(); }, terug: () => { _nieuwDoel = false; _begin(); }, los: _los })[k.dataset.jg]?.();
  });
  el.addEventListener('input', (e) => { if (e.target.id === 'jg-naam') { _naam = e.target.value; _beeld.wat(_wie()); } });
  // Slepen is kijken: het landschap gaat met je vinger mee.
  let vast = null, ver = 0; doek.addEventListener('pointerdown', (e) => { e.preventDefault(); doek.focus({ preventScroll: true }); vast = e.clientX; ver = 0; try { doek.setPointerCapture(e.pointerId); } catch { /* een muis zonder knop */ } });
  doek.addEventListener('pointermove', (e) => { if (vast == null || _bezig) return; const d = e.clientX - vast; vast = e.clientX; ver += Math.abs(d); if (!prooi()) _S.schuif(-d / doek.getBoundingClientRect().width * 1.15); });
  for (const s of ['pointerup', 'pointercancel']) doek.addEventListener(s, () => { if (s === 'pointerup' && vast != null && ver < 8 && prooi() && !prooi().gevallen && !_bezig) _raak(); vast = null; });
  doek.addEventListener('wheel', (e) => { if (_bezig || prooi()) return; e.preventDefault(); _S.schuif((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / 1400); }, { passive: false });
  const K = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };
  document.addEventListener('keydown', (e) => { if (!aan() || $('modal-overlay')?.classList.contains('active')) return; if (e.key === 'Escape') return sluit(); if (K[e.key] && !e.target.closest?.('input')) { e.preventDefault(); _toets = K[e.key]; } });
  document.addEventListener('keyup', (e) => { if (K[e.key] === _toets) _toets = 0; });
}
function _tekenGeluid() { const k = $('jg-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit'; k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t); }
const _zeg = (t) => { _regelTot = t ? performance.now() + 4200 : 0; const el = $('jg-regel'); if (t) { el.textContent = t; el.classList.add('is-boven'); } el.classList.toggle('is-aan', !!t); };
const _vijanden = () => _h.kracht().vijanden || [];
/** Op wie je jaagt: iemand uit het gevecht, of wat je zelf intikt. */
const _wie = () => _vijanden().find(v => v.id === _doel)?.naam || _naam.trim();
const _kies = () => { klank('kist'); _beeld.wat(_wie()); _tekenBrief(); };

function _tekenBrief() {
  const j = J(), k = ranger(), p = prooi(), el = $('jg-brief'), y = el.scrollTop; if (!j) return;
  const v = _vijanden(), mark = k.acties.find(a => a.id === 'mark'), gratis = k.bronnen.find(b => b.key === mark.bron) || { over: 0, max: 0 };
  if (!v.some(x => x.id === _doel)) _doel = ''; if (_waarmee == null || (_waarmee === 0 && !gratis.over) || (_waarmee && !j.slots.some(s => s.level === _waarmee))) _waarmee = gratis.over ? 0 : (j.slots[0]?.level ?? 0);
  const wie = v.length ? `<div class="sd-doelen"><h2>Op wie?</h2>${v.map(x => `<button data-jg="doel" data-w="${esc(x.id)}" aria-pressed="${x.id === _doel}">${esc(x.naam)}</button>`).join('')}</div>` : `<label class="jg-naam">Op wie?<input id="jg-naam" maxlength="60" autocomplete="off" value="${esc(_naam)}"></label>`;
  const gebied = `<div class="jg-gebied"><h2>${esc(PLEK[_plek].naam)}</h2>${j.plekken.map(id => `<button data-jg="plek" data-w="${id}" aria-pressed="${id === _plek}" title="${esc(PLEK[id].naam)}" aria-label="${esc(PLEK[id].naam)}" style="background:linear-gradient(${PLEK[id].lucht.join(',')} 68%,${PLEK[id].hier} 69%)"></button>`).join('')}</div>`;
  const kan = _nieuwDoel || gratis.over || j.slots.length;
  el.innerHTML = `<h1>Hunter's Mark <b>${j.dobbel}</b></h1>${p ? `
    <p class="jg-prooi">${ic('crosshair')} <strong>${esc(p.naam || 'Je prooi')}</strong><span>${p.gevallen ? 'gevallen' : `tot ${esc(p.duur)}`}</span></p>
    ${p.gevallen ? '' : `<button class="sd-knop" data-jg="raak">${ic('bow-arrow')} Raak: ${j.dobbel} Force</button>`}
    <div class="jg-rij"><button data-jg="nieuw">${ic('footprints')} Nieuw doelwit</button><button data-jg="los">${ic('x')} Loslaten</button></div>` : `
    ${wie}${_nieuwDoel ? '' : `<div class="sd-trucs"><h2>Waarmee?</h2>
      <button class="jg-waarmee" data-jg="waarmee" data-w="0" aria-pressed="${_waarmee === 0}"${gratis.over ? '' : ' disabled'}><b>Favored Enemy</b><i class="jg-bollen" aria-label="${gratis.over} van ${gratis.max}">${Array.from({ length: gratis.max }, (_, i) => `<u${i < gratis.over ? ' class="is-vol"' : ''}></u>`).join('')}</i><span>1 uur</span></button>
      ${j.slots.map(s => `<button class="jg-waarmee" data-jg="waarmee" data-w="${s.level}" aria-pressed="${_waarmee === s.level}"><b>Slot level ${s.level}</b><i>${s.over} over</i><span>${esc(s.duur)}</span></button>`).join('')}</div>`}
    <button class="sd-knop" data-jg="meteen"${kan ? '' : ' disabled'}>${ic('crosshair')} Meteen markeren</button>
    ${_nieuwDoel ? `<div class="jg-rij"><button data-jg="terug">${ic('chevron-left')} Terug naar ${esc(J().prooi?.naam || 'je prooi')}</button></div>` : ''}${gebied}`}
    <div class="sd-tekst">${j.tekst.map(t => `<p>${esc(t)}</p>`).join('')}${j.extra.map(x => `<p><b>${esc(x.naam)}.</b> ${esc(x.tekst)}</p>`).join('')}</div>${SRD}`;
  el.scrollTop = y; window.glossary?.applyDom?.(el.querySelector('.sd-tekst')); $('jg-anders').style.visibility = p ? 'hidden' : '';
}
function _begin() {
  const p = prooi(); _zaad = p ? p.zaad : 1 + ((Math.random() * 2 ** 30) | 0); _plek = p ? p.plek : (_plek || J().plek || Object.keys(PLEK)[(Math.random() * 8) | 0]);
  _S = maakJacht(reeks(`j${_zaad}`), _beeld.vorm); _T = { focus: 0, mik: !p, staat: !!p && !p.gevallen }; _span = false; if (p) _S.gevonden(); _beeld.wie(ranger().pad); _beeld.wat(p ? p.naam : _wie()); _beeld.zet(_S, _plek, _zaad); $('jg-uitslag').className = 'sd-uitslag jg-uitslag';
  _tekenBrief(); $('jg-doek').focus({ preventScroll: true }); _zeg(p ? (p.gevallen ? 'Je doelwit is gevallen. Je merkteken mag mee naar een ander.' : '') : 'Volg het spoor, en houd je blik stil als je hem ziet.');
}
function _naar(p) { _plek = p; klank('vogels'); _begin(); }

function _lus(tijd) {
  _raf = 0; if (!aan()) return; const dt = Math.min(.05, (tijd - _laatst) / 1000 || 0); _laatst = tijd;
  if (!_bezig && !$('modal-overlay')?.classList.contains('active')) {
    if (_toets) _S.schuif(_toets * dt * .8); if (_regelTot && tijd > _regelTot) _zeg('');
    const uit = _S.stap(dt); if (!prooi()) {
      const af = Math.abs(_S.af()), dicht = knip(1 - af / 1.6); if (uit === 'ritsel') { _beeld.ritsel(); klank('ritsel', { dicht }); } if (uit === 'loopt') { _beeld.vogels(4); klank('vogels'); }
      if (uit === 'vlucht') { _beeld.vogels(8); klank('vlucht'); _zeg('Te wild: hij schrikt en rent verder. Beweeg rustig als je dichtbij bent.'); }
      if (_S.focus > .06 && !_span) { _span = true; klank('span'); } if (_S.focus <= 0) _span = false; _T.focus = _S.focus; if (uit === 'raak') _merk(true);
    }
  }
  _beeld.teken(tijd, _T, dt); _raf = requestAnimationFrame(_lus);
}
const _loop = (ms, f) => new Promise(ok => { const van = performance.now(), n = () => { const t = knip((performance.now() - van) / (rustig() ? 1 : ms)); f(t); if (t < 1) setTimeout(n, 16); else ok(); }; n(); });
/** Los, vliegen, raak. Hetzelfde op je eigen scherm en op tafel. */
async function schiet(beeld, S, T, brand) {
  if (T.focus < .98) { klank('span'); const van = T.focus; await _loop(520, t => { T.focus = van + (1 - van) * zacht(t); }); } T.mik = false; klank('los');
  await _loop(340, t => { T.vlieg = Math.max(.001, t); T.focus = 1 - .55 * t; }); klank('raak'); const p = beeld.teken(performance.now(), { ...T, vlieg: 1 }); if (p) beeld.knal(p.hart); if (brand) klank('brand');
  await _loop(brand ? 950 : 480, t => { T.schok = t; T.focus = .45 * (1 - zacht(t)); if (brand) T.brand = Math.max(.001, t); }); Object.assign(T, { vlieg: 0, schok: 0, focus: 0, staat: true, brand: 0 });
}
const _stuur = (body) => { _h.eigenKlik?.(); return api.post(`/characters/${_h.id}/klassekracht`, { klasse: 'ranger', plek: _plek, zaad: _zaad, ...body }).catch(e => { window._showToast?.(e?.message || 'Dat lukte niet'); return null; }); };
// Pas als je hem in het vizier hebt (of het overslaat) gaat er iets de deur uit.
async function _merk(gejaagd) {
  if (_bezig) return; _bezig = true; _zeg(''); const T = _T, S = _S;
  try {
    if (!gejaagd) { const van = S.kijk; S.gevonden(); const naar = S.kijk; await _loop(700, t => { S.kijk = van + (naar - van) * zacht(t); }); }
    const vraag = _stuur({ actie: _nieuwDoel ? 'volg' : 'mark', doel: _doel, tekst: _wie(), ...(!_nieuwDoel && _waarmee ? { slot: _waarmee } : {}) });
    await schiet(_beeld, S, T, true); const r = await vraag; if (!r) { _bezig = false; if (aan()) _begin(); return; }
    _nieuwDoel = false; await _h.ververs(); _toonUitslag("Hunter's Mark", '', J()?.prooi?.naam || 'Je hebt je prooi'); $('jg-brief').scrollTop = 0; await wacht(rustig() ? 300 : 900);
  } finally { _bezig = false; if (aan()) { _T.mik = !prooi(); _tekenBrief(); } }
}
async function _raak() {
  if (_bezig) return; _bezig = true; _zeg('');
  try {
    const vraag = _stuur({ actie: 'raak' }); await schiet(_beeld, _S, _T, false); const r = await vraag; if (!r) return; await _h.ververs(); const u = r.uitkomst, b = $('jg-doek').getBoundingClientRect(), klaar = () => _toonUitslag('Raak', u.getal, 'extra Force damage');
    if (!aan()) { window._showToast?.(`${ic('bow-arrow')} ${esc(u.tekst)}`); return; }
    if (!window._dobbel3d?.gooi({ worp: u.worpen.map(waarde => ({ zijden: +J().dobbel.split('d')[1], waarde })), bak: { left: b.left, top: b.top, width: b.width, height: b.height * .8 }, klaar })) klaar(); await wacht(rustig() ? 300 : 1500);
  } finally { _bezig = false; if (aan()) _tekenBrief(); }
}
async function _los() { const p = prooi(); if (!p) return; try { await api.post(`/characters/${_h.id}/klassekracht/einde`, { klasse: 'ranger', actie: 'mark' }); await _h.ververs(); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); return; } if (aan()) _begin(); }
function _toonUitslag(kop, getal, tekst) { const el = $('jg-uitslag'); el.innerHTML = `<b>${esc(kop)}</b>${getal === '' ? '' : `<strong>${getal}</strong>`}<span>${esc(tekst)}</span>`; el.className = 'sd-uitslag jg-uitslag'; void el.offsetWidth; el.classList.add('is-aan'); }

/** Het zegel op het blad: een oog in het vizier. */
export const zegel = () => '<svg class="sd-zegel" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#e0a25a"/><path d="M1 27 9 15l6 8 8-13 9 14 6-7 9 11A23 23 0 0 1 1 27Z" fill="#4a5a34"/><path d="M4 35 24 28l20 7A23 23 0 0 1 4 35Z" fill="#1c2616"/><g fill="none" stroke="#fff4d0" stroke-width="2.4" stroke-linecap="round"><circle cx="24" cy="24" r="9"/><path d="M24 9v9M24 30v9M9 24h9M30 24h9"/></g></svg>';

// ── Op het tafelscherm ───────────────────────────────────────────────────────
export async function moment(d) {
  document.getElementById('kk-moment')?.remove(); const j = d.jacht, merk = j.id !== 'raak', el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment sd-moment jg-moment';
  el.innerHTML = `<canvas></canvas><div class="sd-moment-tekst"><b>${esc(d.woord)}</b>${merk ? '' : `<strong>${esc(d.getal)}</strong>`}<span>${esc(d.naam)}${merk ? ` jaagt op ${esc(j.doel || 'een prooi')}` : ` raakt ${esc(j.doel || 'de prooi')}`}${merk ? '' : ' · Force damage'}</span></div>`;
  document.body.append(el); void el.offsetWidth; el.classList.add('is-aan');
  const beeld = maakBeeld(el.querySelector('canvas')), S = maakJacht(reeks(`j${j.zaad}`), innerHeight / innerWidth), T = { focus: 0, staat: !merk }, van = S.kijk; beeld.wie(d.pad); beeld.wat(j.doel); beeld.zet(S, j.plek, j.zaad); S.gevonden(); const naar = S.kijk; let laatst = performance.now();
  if (merk) { S.kijk = S.mik = van; S.prooi.open = .3; } const n = (t) => { const dt = Math.min(.05, (t - laatst) / 1000); laatst = t; S.prooi.open = Math.min(1, S.prooi.open + dt * (T.op || 0)); beeld.teken(t, T, dt); if (el.isConnected) requestAnimationFrame(n); }; requestAnimationFrame(n);
  if (merk) { await wacht(rustig() ? 0 : 500); klank('ritsel', { dicht: .5 }); await _loop(2500, t => { S.kijk = S.mik = van + (naar - van) * zacht(t); }); beeld.ritsel(); beeld.vogels(5); klank('vogels'); T.op = 2; await wacht(rustig() ? 0 : 500); } else await wacht(rustig() ? 0 : 500);
  await schiet(beeld, S, T, merk); el.classList.add('is-vol'); await wacht(3900); el.classList.add('is-weg'); await wacht(900); el.remove();
}

export function openen(h) {
  _h = h; if (!J()) return; _bouw(); wek(); _tekenGeluid(); _bezig = false; _toets = 0; _nieuwDoel = false; _doel = ''; _naam = ''; _waarmee = null; _plek = J().plek || ''; const ov = $('jg-overlay'); ov.style.display = ''; _begin(); $('jg-brief').scrollTop = 0; void ov.offsetWidth;
  ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open'); _laatst = performance.now(); cancelAnimationFrame(_raf); _raf = requestAnimationFrame(_lus);
}
export function sluit() { const ov = $('jg-overlay'); if (!ov) return; ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open'); cancelAnimationFrame(_raf); setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 520); }
/** Er kwam een nieuwe stand binnen. Alleen als je doelwit er anders bij staat begint het beeld opnieuw. */
export function bijgewerkt() {
  if (!aan() || _bezig) return; if (!J()) return sluit(); const p = prooi(); if (!!p === !!_T.mik || (p && (p.zaad !== _zaad || p.gevallen === _T.staat))) return _begin();
  if (document.activeElement?.id === 'jg-naam') return; _beeld.wie(ranger().pad); _tekenBrief();
}
/** De lopende jacht, zodat een toets hem zelf kan spelen. */
export const stand = () => _S;
