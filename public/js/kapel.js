// ════════════════════════════════════════════════════════════════════════════
//  DE KAPEL: het raam, het licht dat erdoor valt, en het altaar eronder
// ════════════════════════════════════════════════════════════════════════════
// Alles op één canvas, in de eenheden van raam.js: het raam loopt van y = 0 tot 150,
// het altaar begint op 158. `licht.js` weet wat een gebaar is, dit tekent het.
//
// Het licht is het raam zelf. We tekenen het een keer heel klein, en leggen die kleine
// kopie steeds groter en doorzichtiger over het beeld: dat geeft de gloed, de bundels
// en de gekleurde vlekken op de vloer, altijd in de kleuren van jouw glas.
import { DING, EDEN, ruis, schilder, tint, top } from './raam.js?v=1';
import { maakGebaar, SCHAAL, WAPEN, ZON } from './licht.js?v=1';
import { slag, speel, toon, vlaag } from './werkbank-klank.js?v=8';

const TAU = Math.PI * 2, klem = (x) => Math.max(0, Math.min(1, x)), zacht = (x) => { x = klem(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ONDER = 205, BOVEN = -5, NA = 1.35;

// ── Hoe het klinkt: glas, een orgel, een klok ────────────────────────────────
const LADDER = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4];
const orgel = (c, u, f, op, duur, vol) => [1, 2, 3, 4].forEach((k, i) => toon(c, u, { f: f * k, vorm: i ? 'sine' : 'triangle', op, in: .09, duur, vol: vol / (1 + i * .9) }));
export const KLANK = {
  ruit: (c, u, { i = 0 }) => { slag(c, u, 'kristal', .75 * LADDER[i % 11], .1); toon(c, u, { f: 440 * LADDER[i % 11], in: .02, duur: .8, vol: .06 }); },
  pak: (c, u) => { vlaag(c, u, { f: 900, naar: 3600, q: .7, in: .06, duur: .35, vol: .1 }); toon(c, u, { f: 440, in: .04, duur: .5, vol: .07 }); },
  smite: (c, u) => { toon(c, u, { f: 82, naar: 36, duur: 1.1, vol: .5 }); vlaag(c, u, { f: 5200, naar: 700, q: .5, duur: .7, vol: .4 }); for (const [i, k] of [1, 1.25, 1.5, 2].entries()) orgel(c, u, 220 * k, .04 + i * .015, 1.7, .07); for (let i = 0; i < 7; i++) slag(c, u, 'glas', 1 + ruis(i) * 1.6, .06, .08 + i * .055); },
  warm: (c, u, { i = 0 }) => { orgel(c, u, 196 * LADDER[i % 8], 0, .55, .06); },
  geef: (c, u) => { [1, 1.25, 1.5, 2].forEach((k, i) => orgel(c, u, 196 * k, i * .07, 1.6, .06)); slag(c, u, 'goud', 1, .07, .3); },
  kracht: (c, u) => { slag(c, u, 'messing', .5, .3); [1, 1.5, 2, 2.5].forEach((k, i) => orgel(c, u, 165 * k, .05 + i * .09, 1.9, .07)); },
  dof: (c, u) => { toon(c, u, { f: 330, naar: 165, duur: .3, vol: .06 }); },
};
export const klank = (k, wat) => speel(KLANK[k], wat);

// Wat er rondwaait als je eed ontwaakt.
const VLOK = { ancients: ['M0-3C2.4-1 2 2 0 3-2 2-2.4-1 0-3Z', '#9be05a'], redemption: ['M0-4C1.6-1 1.2 2 0 4-1.2 2-1.6-1 0-4Z', '#f4f8ff'], watchers: ['M0-3 .8-.8 3 0 .8.8 0 3-.8.8-3 0-.8-.8Z', '#e8efff'], oathbreaker: ['M-2-2 1.6-2.6 2.4 1.4-1 2.6Z', '#a6e06a'], genies: ['M0-3 2.2 0 0 3-2.2 0Z', '#6af0dc'] };
const PAD = new Map(), pad = (d) => { if (!PAD.has(d)) PAD.set(d, new Path2D(d)); return PAD.get(d); };
const doek = (w, h) => { const k = document.createElement('canvas'); k.width = Math.max(1, w); k.height = Math.max(1, h); return k; };
const rgba = (h, a) => tint(h, 0).replace('rgb', 'rgba').replace(')', `,${a})`);

/**
 * De kapel op een canvas. `klaar(id, s)` komt op het moment dat een gebaar lukt.
 * `wijs`: laat zien hoe het moet. `tafel`: het tafelscherm, dat alleen kijkt.
 */
export function maakKapel(canvas, { klaar = () => {}, tel = () => {}, wijs = true } = {}) {
  const c = canvas.getContext('2d');
  let W = 0, H = 0, S = 1, raf = 0, vorig = 0, t = 0, stil = 0, raam = 'geen', lvl = 20, wapen = 'zwaard', woorden = '', med = [], leden = [], aura = null, geb = null, opt = {}, gemeld = false, meld = null, trap = 0, fig = 0, figNu = -1, op = 0, scherf = [], flits = 0, telling = 0, letters = 1;
  let glas = null, klein = null, muur = null, vers = true; const prent = new Map();
  // De woorden in het altaar wachten niet op hun letter, maar krijgen hem wel zodra hij er is.
  document.fonts?.load?.('600 7px Cinzel').then(() => { vers = true; }).catch(() => {});
  const e = () => EDEN[raam], naar = (ev) => { const r = canvas.getBoundingClientRect(); return [((ev.clientX - r.left) / r.width * W - W / 2) / S, (ev.clientY - r.top) / r.height * H / S + BOVEN]; };
  const breed = () => W / S;
  /** Waar de party staat: naast elkaar voor het altaar. */
  const plaats = (i) => { const n = leden.length, b = Math.min(29, (breed() - 26) / Math.max(1, n - 1)); return [(i - (n - 1) / 2) * b, 176]; };

  function maat() {
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300, d = Math.min(globalThis.devicePixelRatio || 1, 2), nw = Math.round(w * d), nh = Math.round(h * d);
    if (nw !== W || nh !== H) { W = canvas.width = nw; H = canvas.height = nh; vers = true; }
    S = Math.min(H / (ONDER - BOVEN), W / 104);
  }
  const zet = (k) => k.setTransform(S, 0, 0, S, W / 2, -BOVEN * S);

  // De muur en het altaar staan stil; die tekenen we alleen als er iets verandert.
  function bouwMuur() {
    muur = doek(W, H); const k = muur.getContext('2d'), L = e().licht, b = breed() / 2 + 2; k.fillStyle = '#0c0d14'; k.fillRect(0, 0, W, H); zet(k);
    for (let j = -1; j < 14; j++) for (let i = -Math.ceil(b / 24) - 1; i <= Math.ceil(b / 24) + 1; i++) { const x = i * 24 + (j % 2 ? 12 : 0), y = j * 13; k.fillStyle = tint('#262835', -ruis(i * 7 + j * 13) * .42); k.fillRect(x + .5, y + .5, 23, 12); k.fillStyle = 'rgba(255,255,255,.035)'; k.fillRect(x + .5, y + .5, 23, .8); }
    // Zuilen aan weerszijden, als daar plek is.
    for (const s of [-1, 1]) for (const x of [70, 122]) if (x < b + 8) { const g = k.createLinearGradient(s * x - 8, 0, s * x + 8, 0); g.addColorStop(0, '#12131b'); g.addColorStop(s < 0 ? .75 : .25, '#4b4d5e'); g.addColorStop(1, '#14151d'); k.fillStyle = g; k.fillRect(s * x - 7, -10, 14, 176); k.fillStyle = '#343644'; k.fillRect(s * x - 9.5, 160, 19, 8); k.fillRect(s * x - 9.5, 4, 19, 5); }
    // De nis om het raam heen.
    k.save(); k.shadowColor = '#000'; k.shadowBlur = 9 * S; k.lineJoin = 'round'; k.lineWidth = 7; k.strokeStyle = '#3f4150'; const p = new Path2D('M-53 154V66C-53 34-26 4 0-3 26 4 53 34 53 66V154Z'); k.stroke(p); k.restore(); k.lineWidth = 1; k.strokeStyle = 'rgba(255,255,255,.14)'; k.stroke(p);
    // Vloer en altaar.
    let g = k.createLinearGradient(0, 160, 0, ONDER); g.addColorStop(0, '#191a24'); g.addColorStop(1, '#0b0b11'); k.fillStyle = g; k.fillRect(-b, 164, b * 2, 60);
    g = k.createLinearGradient(0, 166, 0, 192); g.addColorStop(0, '#5d5f70'); g.addColorStop(1, '#2c2d39'); k.fillStyle = g; k.fillRect(-44, 164, 88, 23); k.fillStyle = '#8c8ea0'; k.fillRect(-49, 157, 98, 7.4); k.fillStyle = 'rgba(255,255,255,.2)'; k.fillRect(-49, 157, 98, 1); k.fillStyle = 'rgba(0,0,0,.35)'; k.fillRect(-44, 164.4, 88, 1.8);
  }
  function bouwGlas() {
    const w = Math.round(102 * S), h = Math.round(152 * S); if (glas?.width !== w || glas.height !== h) { glas = doek(w, h); klein = doek(51, 76); }
    const k = glas.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h); k.setTransform(S, 0, 0, S, 51 * S, S);
    schilder(k, raam, { level: lvl, t: fig, figLicht: fig * .6, medaillons: med }); const q = klein.getContext('2d'); q.clearRect(0, 0, 51, 76); q.drawImage(glas, 0, 0, 51, 76); figNu = fig;
  }
  const strook = (a, x, y, w, h) => { c.globalAlpha = a; c.drawImage(klein, x, y, w, h); };
  const bol = (x, y, r, kl, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,248,${a})`); g.addColorStop(.3, rgba(kl, a * .75)); g.addColorStop(1, rgba(kl, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

  function altaar(id) {
    const s = geb?.s, L = e().licht;
    if (id === 'handen') { // De schaal, met zoveel licht als je nog hebt.
      const m = med.find(x => x.id === 'handen'), over = klem((m?.vol || 0) - (s && !s.klaar ? s.n / Math.max(1, opt.tot || 1) : 0)); if (over > 0) { c.globalCompositeOperation = 'lighter'; bol(SCHAAL[0], SCHAAL[1] - 3, 9 + over * 16, L, .3 + over * .5); c.globalCompositeOperation = 'source-over'; }
      c.fillStyle = '#d9a93c'; c.strokeStyle = '#4a3108'; c.lineWidth = .7; const p = pad('M-12 147.5H12C11 154 6 156 2 156.4L4 159H-4L-2 156.4C-6 156-11 154-12 147.5Z'); c.fill(p); c.stroke(p); c.fillStyle = over > 0 ? tint(L, .4) : '#3a3020'; c.beginPath(); c.ellipse(0, 147.5, 11.4, 2.3, 0, 0, TAU); c.fill(); c.stroke(); return;
    }
    const gl = id === 'smite' && s ? (s.klaar ? 1 - zacht((s.sinds - .7) / .6) : s.v * .5) : 0; if (gl > 0) { c.globalCompositeOperation = 'lighter'; bol(...WAPEN, 40, L, gl * .55); c.globalCompositeOperation = 'source-over'; }
    c.save(); c.translate(WAPEN[0] - (['zwaard'].includes(wapen) ? 19 : 9), WAPEN[1] - 2.2); c.rotate(TAU / 4); c.scale(1.12, 1.12); if (wapen === 'speer') { c.scale(.84, .84); c.translate(0, -2); } c.shadowColor = gl > .1 ? L : 'rgba(0,0,0,.7)'; c.shadowBlur = (gl > .1 ? 14 * gl : 2) * S; c.strokeStyle = '#14141c'; c.lineWidth = .6;
    for (const [d, kl] of DING[wapen] || DING.zwaard) { c.fillStyle = gl > 0 ? tint(kl.slice(0, 7), gl * .7) : kl; c.fill(pad(d)); c.stroke(pad(d)); } c.restore();
  }
  function bundel(p, a, dik) { // Een straal door een rij punten: breed en zacht, met een wit hart.
    if (p.length < 2) return; c.lineCap = c.lineJoin = 'round'; for (const [w, kl, al] of [[dik * 4, e().licht, .13], [dik * 2, e().halo, .3], [dik * .8, '#fffdf0', .95]]) { c.strokeStyle = rgba(kl, al * a); c.lineWidth = w; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.stroke(); }
  }
  const steen = (x, y, r, kl, a, vol) => { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, -r * 1.25); c.lineTo(r, 0); c.lineTo(0, r * 1.25); c.lineTo(-r, 0); c.closePath(); c.fillStyle = vol ? tint(kl, .5) : `rgba(255,255,240,${.18 * a})`; if (vol) { c.shadowColor = kl; c.shadowBlur = 9 * S; } c.fill(); c.shadowBlur = 0; c.strokeStyle = vol ? '#fffbe6' : `rgba(255,250,225,${a})`; c.lineWidth = vol ? .9 : 1.1; c.stroke(); c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r * 1.25); c.lineTo(0, r * 1.25); c.lineWidth = .45; c.stroke(); c.restore(); };

  function smite(s) {
    const gl = e().glas, u = s.sinds, lijn = [ZON, ...s.pad.map(i => s.plek[i])]; if (s.klaar) lijn.push(WAPEN); else if (s.vast && s.vinger) lijn.push(s.vinger);
    c.globalCompositeOperation = 'lighter'; const p = .5 + Math.sin(t * 3) * .5; bol(...ZON, 15 + p * 3, e().halo, s.klaar ? 1 - klem(u) : .8);
    if (s.pad.length || s.vast || s.klaar) bundel(lijn, s.klaar ? 1 - zacht((u - .25) / .7) : 1, s.klaar ? 2.2 + (1 - klem(u * 2)) * 4 : 1.7);
    c.globalCompositeOperation = 'source-over'; if (!s.klaar) { steen(...ZON, 5.4, e().halo, 1, true); s.plek.forEach(([x, y], i) => steen(x, y, s.pad.includes(i) ? 5.4 : 4.6 + p * .5, gl[i % gl.length], .75 + p * .25, s.pad.includes(i))); }
    if (!s.klaar && s.pad.length === s.plek.length) { c.strokeStyle = `rgba(255,250,225,${.4 + p * .5})`; c.lineWidth = .9; c.setLineDash([3, 3]); c.beginPath(); c.ellipse(0, WAPEN[1] - 2, 38, 8, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
  }
  // Gebeiteld in de voorkant van het altaar. Staan daar de mensen van je party, dan maken de woorden plaats.
  function beitel(id, dt) {
    letters += (((id === 'handen' || id === 'aura') && leden.length ? 0 : 1) - letters) * Math.min(1, dt * 9); if (!woorden || letters < .02) return;
    const k = c, L = EDEN[raam].licht; k.save(); k.globalAlpha *= letters; let f = 7; k.textAlign = 'center'; k.textBaseline = 'middle'; const zetF = () => { k.font = `600 ${f}px "Cinzel", serif`; }; zetF(); while (k.measureText(woorden).width > 82 && f > 2.4) { f -= .2; zetF(); } k.fillStyle = 'rgba(0,0,0,.6)'; k.fillText(woorden, 0, 175.4); k.fillStyle = rgba(L, .82); k.fillText(woorden, 0, 176); k.restore();
  }
  function mensen(id, s) {
    const R = leden.length < 2 ? 11.4 : Math.min(11.4, (plaats(1)[0] - plaats(0)[0]) / 2 - .4); leden.forEach((l, i) => {
      const [x, y] = plaats(i), aan = id === 'aura' || (s?.wie === i && (s.vast || s.klaar)) || opt.wie === i; c.save(); if (aan) { c.shadowColor = e().licht; c.shadowBlur = 9 * S; }
      c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = aan ? tint(e().halo, 0) : '#6f5a30'; c.fill(); c.shadowBlur = 0; c.beginPath(); c.arc(x, y, R - 1.4, 0, TAU); c.fillStyle = '#2a2735'; c.fill(); c.clip(); const im = prent.get(l.id);
      if (im?.complete && im.naturalWidth) { const v = 2 * R * Math.max(1 / im.naturalWidth, 1 / im.naturalHeight), w = im.naturalWidth * v, h = im.naturalHeight * v; c.drawImage(im, x - w / 2, y - R - (h - 2 * R) * .15, w, h); } else { c.fillStyle = '#f2e2ba'; c.font = `700 ${R * .95}px "Cinzel", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((l.naam || '?')[0], x, y + .6); }
      c.restore(); const tekst = id === 'aura' ? `+${aura?.bonus ?? ''}` : s?.wie === i && s.n ? `+${s.n}` : '';
      if (tekst) { c.font = `700 ${id === 'aura' ? 8 : 11}px "Cinzel", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 2.4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,9,16,.92)'; const ty = id === 'aura' ? y - Math.max(9, R + 3.6) : y + .8; c.strokeText(tekst, x, ty); c.fillStyle = '#fff3c4'; c.fillText(tekst, x, ty); }
      if (id === 'handen' && l.mist === 0 && !aan) { c.fillStyle = 'rgba(10,10,16,.5)'; c.beginPath(); c.arc(x, y, R - 1.4, 0, TAU); c.fill(); }
    });
  }
  function handen(s) {
    if (s.wie < 0 || !(s.vast || s.klaar)) return; const [x, y] = plaats(s.wie), a = s.klaar ? 1 - zacht(s.sinds / 1.1) : 1; c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const u = (t * .9 + i / 26) % 1, z = Math.sin(i * 2.4) * 7 * Math.sin(u * Math.PI), px = mix(SCHAAL[0], x, u) + z, py = mix(SCHAAL[1] - 6, y, u) - Math.sin(u * Math.PI) * 17; bol(px, py, 2.6 + Math.sin(i) * .9, i % 3 ? e().licht : e().halo, a * .8 * Math.sin(u * Math.PI)); }
    bol(x, y, 22, e().licht, a * (.3 + s.v * .3)); c.globalCompositeOperation = 'source-over';
  }
  const strooi = (n, x, y, kr, soort) => { if (rustig()) n = Math.min(n, 6); const gl = e().glas; for (let i = 0; i < n; i++) { const h = Math.random() * TAU, v = (.35 + Math.random()) * kr; scherf.push({ x, y, vx: Math.cos(h) * v, vy: Math.sin(h) * v - kr * .45, h: Math.random() * TAU, d: (Math.random() - .5) * 9, r: 1.6 + Math.random() * 3.4, k: soort?.[1] || gl[i % gl.length], v: soort?.[0], t: 0, l: 1 + Math.random() * .7, z: soort ? 26 : 95 }); } };
  function scherven(dt) {
    scherf = scherf.filter(s => (s.t += dt) < s.l); for (const s of scherf) { s.vy += s.z * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.h += s.d * dt; const a = 1 - zacht(s.t / s.l); c.save(); c.translate(s.x, s.y); c.rotate(s.h); c.globalAlpha = a; c.fillStyle = tint(s.k, .25); if (s.v) { c.scale(s.r * .5, s.r * .5); c.fill(pad(s.v)); } else { c.beginPath(); c.moveTo(-s.r, -s.r * .5); c.lineTo(s.r * .9, -s.r * .2); c.lineTo(-s.r * .1, s.r); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .35; c.stroke(); } c.restore(); }
  }
  // Zolang je niets doet laat een vinger van licht zien hoe het moet.
  function vinger(s) {
    let p = geb.auto ? s.vinger : null; if (!p && wijs && !s.klaar && !s.vast && s.v < .02 && stil > 1 && !geb.kijk) { const T = geb.duur + 1000, u = ((stil - 1) * 1000 % T) / geb.duur; p = u <= 1 ? geb.doe(u) : null; }
    if (!p || s.klaar || !wijs) return; c.strokeStyle = `rgba(255,250,230,${geb.auto ? .95 : .7})`; c.lineWidth = 1; c.beginPath(); c.arc(p[0], p[1], 5, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,250,230,.3)'; c.fill();
  }

  function schets(dt) {
    maat(); if (!W || !H) return; if (vers) { bouwMuur(); figNu = -1; vers = false; }
    const s = geb ? geb.tik(dt) : null, id = geb?.s.id; op = Math.min(1, op + dt * 1.4);
    // De figuur volgt je vinger; na een gelukt gebaar houdt hij zijn houding even vast.
    const wil = id === 'kracht' ? (s.klaar ? 1 : zacht(s.v)) : id === 'smite' && s?.klaar && s.sinds < .9 ? 1 : 0; fig += (wil - fig) * Math.min(1, dt * (wil > fig ? 11 : 3.4)); if (Math.abs(fig - wil) < .004) fig = wil; if (!glas || figNu < 0 || Math.abs(fig - figNu) > .006 || (fig === wil && fig !== figNu)) bouwGlas();
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(muur, 0, 0); zet(c);
    const adem = 1 + Math.sin(t * .8) * .06, dim = id === 'smite' && s && !s.klaar ? 1 - .42 * klem(s.vast ? 1 : s.v * 2) : 1, a = zacht(op) * adem;
    c.globalAlpha = 1; c.drawImage(glas, -51, -1, 102, 152); if (op < 1 || dim < 1) { c.fillStyle = `rgba(7,7,12,${1 - zacht(op) * dim})`; c.fillRect(-51, -1, 102, 152); }
    // Gloed, bundels naar beneden, en de vlekken op vloer en altaar.
    c.globalCompositeOperation = 'lighter'; const f = a * (dim * .8 + .2) * (1 + fig * .15 + flits * .5); strook(.19 * f, -58, -10, 116, 172); for (let i = 1; i < 6; i++) strook(.05 * f, -51 - i * 9 + Math.sin(t * .3 + i) * 1.5, 6 + i * 7, 102 + i * 18, 150 + i * 9);
    // Is er muur naast het raam, dan valt het licht daar ook op, tot in de hoeken.
    const mu = breed(); if (mu > 120) { strook((wijs ? .1 : .2) * f, -mu / 2, -30, mu, 250); for (let i = 0; i < 4; i++) strook((wijs ? .03 : .06) * f, -mu * (.2 + i * .09), 20 + i * 14, mu * (.4 + i * .18), 210); }
    strook(.2 * f, -62, 158, 124, 34); c.globalAlpha = 1; for (let i = 0; i < 26; i++) { const x = (ruis(i) - .5) * 120 + Math.sin(t * .2 + i) * 5, y = ((ruis(i + 50) * 190 - t * (1 + ruis(i + 9) * 2)) % 190 + 190) % 190; bol(x, y, .9, e().licht, .32 * a * (.5 + .5 * Math.sin(t + i))); }
    c.globalCompositeOperation = 'source-over';
    if (id === 'aura') { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const u = (t * .16 + i / 4) % 1; c.strokeStyle = rgba(e().halo, (1 - u) * .7); c.lineWidth = 2.6 * (1 - u) + .4; c.beginPath(); c.ellipse(0, 172, 18 + u * (aura?.feet > 10 ? 130 : 78), 5 + u * 20, 0, 0, TAU); c.stroke(); } bol(0, 80, 62, e().licht, .22); c.globalCompositeOperation = 'source-over'; }
    beitel(id, dt); altaar(id); if (id === 'handen' || id === 'aura') mensen(id, s); if (id === 'handen') handen(s); if (id === 'smite') smite(s);
    if (id === 'kracht' && fig > .04) { const [x, y] = top(raam, fig); c.globalCompositeOperation = 'lighter'; bol(x, y, 12 + fig * 20 + flits * 30, e().licht, fig * .85); if (s.klaar) for (let i = 0; i < 10; i++) { const h = i / 10 * TAU + t * .25, r = 26 + 90 * zacht(s.sinds); const lg = c.createRadialGradient(x, y, 0, x, y, r); lg.addColorStop(0, rgba(e().licht, .4 * (1 - zacht(s.sinds / NA)))); lg.addColorStop(1, rgba(e().licht, 0)); c.fillStyle = lg; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(h) * r, y + Math.sin(h) * r); c.lineTo(x + Math.cos(h + .22) * r, y + Math.sin(h + .22) * r); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    if (id === 'kracht' && s && !s.klaar && wijs && s.v < .05) { c.strokeStyle = `rgba(255,250,230,${.35 + Math.sin(t * 3) * .2})`; c.lineWidth = 1.2; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(0, 112); c.lineTo(0, 46); c.stroke(); c.setLineDash([]); }
    scherven(dt); if (s) vinger(s);
    if (flits > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = rgba(e().licht, flits * .5); c.fillRect(0, 0, W, H); flits = Math.max(0, flits - dt * 2.4); }
    if (!s) return;
    if (id === 'smite' && s.pad.length > trap && !s.klaar) klank('ruit', { i: s.pad.length - 1 }); if (id === 'smite') trap = s.pad.length;
    if (id === 'handen' && s.n !== telling) { if (s.n > telling && Math.floor(s.n / 3) > Math.floor(telling / 3)) klank('warm', { i: Math.floor(s.n / 3) }); telling = s.n; tel(s); }
    // Je vinger maakt een gebaar tussen twee beelden in af, dus we onthouden zelf of het al gemeld is.
    if (s.klaar && !gemeld) { gemeld = true; klank(...(id === 'handen' ? ['warm', { i: 5 }] : [id])); flits = rustig() || id === 'handen' ? .15 : id === 'smite' ? .8 : .45; if (id === 'smite') strooi(16 + (opt.n || 2) * 5, ...WAPEN, 62); if (id === 'kracht') strooi(26, ...top(raam, 1), 44, VLOK[raam]); klaar(id, s); }
    if (s.klaar && s.sinds > NA && meld) { const g = meld; meld = null; g(); }
  }
  function lus(nu) { raf = requestAnimationFrame(lus); if (!canvas.isConnected) return veld.stop(); const dt = Math.min(.05, (nu - vorig) / 1000 || .016); vorig = nu; t += dt; stil += dt; schets(dt); }
  const veld = {
    /** Het raam, het wapen op het altaar en de woorden erin gebeiteld. */
    eed(r, o = {}) { raam = EDEN[r] ? r : 'geen'; if (o.level) lvl = o.level; if (o.wapen) wapen = o.wapen; if (o.woorden !== undefined) woorden = o.woorden; vers = true; },
    voorraad(m) { med = m; figNu = -1; }, aura(a) { aura = a; },
    mensen(l, url) { leden = l; for (const x of l) if (!prent.has(x.id)) { const im = new Image(); im.src = url(x); prent.set(x.id, im); } },
    zet(id, o = {}) { opt = o; geb = maakGebaar(id, { leden: leden.length, plaats, ...o }); gemeld = false; meld = null; stil = 0; trap = telling = 0; },
    opnieuw() { if (geb) veld.zet(geb.s.id, opt); }, welkom() { op = 0; },
    speel(ms) { geb?.speel(ms); }, get bezig() { return !!geb && (geb.s.vast || geb.auto || (geb.s.klaar && geb.s.sinds < NA)); }, get gebaar() { return geb; },
    af() { return !geb?.s.klaar || geb.s.sinds > NA ? Promise.resolve() : Promise.race([new Promise(ok => { meld = ok; }), new Promise(ok => setTimeout(ok, 3000))]); },
    neer(ev) { if (!geb || geb.auto || geb.s.klaar) return; stil = 0; if (geb.neer(naar(ev))) klank('pak'); }, trek(ev) { if (!geb || geb.auto) return; stil = 0; geb.trek(naar(ev)); },
    los() { if (!geb || geb.auto || !geb.s.vast) return; const v = geb.s.v; geb.losser(); if (!geb.s.klaar && v > .1) klank('dof'); },
    start() { if (!raf) { vorig = performance.now(); raf = requestAnimationFrame(lus); } }, stop() { cancelAnimationFrame(raf); raf = 0; }, schets,
  };
  return veld;
}
