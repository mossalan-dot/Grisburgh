// De rotswand van de Barbarian: je pad staat erop geschilderd, en je slaat hem stuk om
// in Rage te gaan. Raas je al, dan breek je er losse stenen mee: Brutal Strike, Frenzy en
// wat je pad verder kan. De scherven staan in rotsspel.js, de grot en de verf in grot.js.
import { api } from './api.js?v=336';
import { binnen, maakRots, reeks } from './rotsspel.js?v=1';
import { beschilder, hand, OKER, pad, sein, steen, wand } from './grot.js?v=1';
import { meng } from './subklasse.js?v=1';
import { isStil, speel, toon, vlaag, wek, zetStil } from './werkbank-klank.js?v=8';

const $ = (id) => document.getElementById(id), ic = (n, o) => window.icon?.(n, o) || '', wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const knip = (x) => Math.max(0, Math.min(1, x)), zacht = (x) => { x = knip(x); return x * x * (3 - 2 * x); }, TAU = Math.PI * 2;
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

// ── Klank ── Een klap is een trom (een lage toon die zakt) met gruis erbovenop.
const KLANK = {
  klap: (c, u, { hard = .6 }) => { toon(c, u, { f: 118 + hard * 20, naar: 42, duur: .32, vol: .3 + hard * .25 }); toon(c, u, { f: 236, naar: 90, duur: .09, vol: .16, vorm: 'triangle' }); vlaag(c, u, { f: 1500, naar: 500, q: .7, duur: .09, vol: .2 + hard * .2 }); for (let i = 0; i < 5; i++) vlaag(c, u, { f: 1900 + i * 420, q: 6, op: .06 + i * .035, duur: .03, vol: .05 }); },
  scheur: (c, u) => { for (let i = 0; i < 8; i++) vlaag(c, u, { f: 700 + (i * 733) % 1900, q: 4, op: i * .022, duur: .03, vol: .16 }); },
  breek: (c, u) => { toon(c, u, { f: 74, naar: 27, in: .01, duur: 1.6, vol: .6 }); vlaag(c, u, { f: 420, naar: 90, soort: 'lowpass', q: .5, duur: 1.7, vol: .6 }); for (let i = 0; i < 16; i++) vlaag(c, u, { f: 500 + (i * 617) % 1700, q: 3, op: .05 + i * .055, duur: .05, vol: .17 }); },
  brul: (c, u) => { for (const [k, v] of [[1, .13], [1.02, .11], [1.5, .06]]) toon(c, u, { f: 96 * k, naar: 58 * k, in: .12, duur: 1.5, vol: v, vorm: 'sawtooth' }); vlaag(c, u, { f: 500, naar: 1100, q: 1.2, in: .15, duur: 1.3, vol: .3 }); },
  haal: (c, u) => vlaag(c, u, { f: 240, naar: 900, q: 1.6, in: .6, duur: .9, vol: .1 }),
  rijs: (c, u) => { vlaag(c, u, { f: 180, naar: 320, soort: 'lowpass', in: .1, duur: .7, vol: .32 }); toon(c, u, { f: 52, naar: 66, in: .1, duur: .6, vol: .2 }); },
  kies: (c, u) => toon(c, u, { f: 210, naar: 150, duur: .09, vol: .12, vorm: 'triangle' }),
};
const klank = (soort, wat = {}) => speel(KLANK[soort], wat);

// ── Het beeld ────────────────────────────────────────────────────────────────
/** Een stuk steen dat kan breken: de geschilderde plaat, en de scheuren die erin lopen. */
function maakVlak(K, plaat) {
  const V = { K, plaat, versie: -1, barst: [], rand: null, gat: null, van: 0 };
  V.bij = () => {
    if (V.versie === K.versie) return; V.versie = K.versie; const c = plaat.getContext('2d'), per = new Map(K.cellen.map(q => [q.i, q])); V.barst = [new Path2D(), new Path2D(), new Path2D()]; V.rand = new Path2D(); V.gat = new Path2D();
    const trek = (p, l) => l.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    for (const q of K.cellen) { if (q.weg) { trek(V.gat, q.pad); V.gat.closePath(); } for (const e of q.randen) { const b = per.get(e.buur); if (q.weg) continue; if (b?.weg || (!b && K.soort === 'blok')) { trek(V.rand, e.lijn); continue; } if (!b || b.i < q.i) continue; const s = 1 - (q.heel + b.heel) / 2; if (s > .1) trek(V.barst[s > .55 ? 2 : s > .3 ? 1 : 0], e.lijn); } }
    c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(V.gat); c.restore();
  };
  return V;
}
export function maakBeeld(doek) {
  const c = doek.getContext('2d'); let B = 1, H = 1, r = 1, P = pad(''), W = null, S = null, K = maakRots('wand', 1), Kb = null, sein_ = '', plat = null, stukken = [], stof = [], schok = 0, licht = 0, open = 0, vers = false, dier = '', haalAan = null, vonk = [];
  const nu = () => performance.now() / 1000, gloed = (x, y, m, k, a) => { if (a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, m); g.addColorStop(0, k); g.addColorStop(1, `${k}00`); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.fillStyle = g; c.fillRect(x - m, y - m, m * 2, m * 2); c.restore(); };
  const kopie = (d) => { const k = document.createElement('canvas'); k.width = d.width; k.height = d.height; const q = k.getContext('2d'); q.drawImage(d, 0, 0); q.setTransform(H, 0, 0, H, B / 2, 0); return k; };
  function past() {
    const q = doek.getBoundingClientRect(), dp = Math.min(innerWidth > 1500 ? 1.3 : 2, window.devicePixelRatio || 1), b = Math.round(q.width * dp), h = Math.round(q.height * dp); if (!b || !h) return false;
    if (b !== B || h !== H || !W || vers) {
      vers = false; B = doek.width = b; H = doek.height = h; r = B / H / 2; const vol = wand(B, H, P, 1, dier); W = maakVlak(K, kopie(vol)); W.vol = vol; W.bij(); S = null;
      // De achterwand van de grot: donker gesteente, verlicht vanuit het vuur.
      plat = steen(B, H, meng(P.rots, '#120806', .72), reeks(`achter${P.id}`)); const p = plat.getContext('2d'), g = p.createRadialGradient(0, .7, .05, 0, .6, .62); g.addColorStop(0, `${meng(P.gloed, '#fff0c8', .25)}d0`); g.addColorStop(.4, `${P.gloed}80`); g.addColorStop(1, `${P.gloed}00`); p.globalCompositeOperation = 'overlay'; p.fillStyle = g; p.fillRect(-r, 0, r * 2, 1); p.globalCompositeOperation = 'source-over'; p.fillStyle = '#0b0504'; p.beginPath(); p.moveTo(-r, 1); for (let i = 0; i <= 24; i++) p.lineTo(-r + r * i / 12, .845 + Math.sin(i * 2.3) * .014 + Math.abs(i - 12) * .0035); p.lineTo(r, 1); p.fill();
    }
    if (Kb && !S) { const d = steen(B, H, meng(P.rots, '#b0a090', .3), reeks(`blok${sein_}`)), q2 = d.getContext('2d'); beschilder(q2, reeks(`verf${sein_}`), OKER, (v) => { v.translate(0, .52); v.scale(1.15, 1.15); sein(v, sein_, P); }); q2.globalCompositeOperation = 'destination-in'; const m = new Path2D(); for (const x of Kb.cellen) { x.pad.forEach(([a, e], i) => (i ? m.lineTo(a, e) : m.moveTo(a, e))); m.closePath(); } q2.fillStyle = q2.strokeStyle = '#000'; q2.fill(m); q2.globalCompositeOperation = 'source-over'; S = maakVlak(Kb, d); S.vol = kopie(d); S.van = nu(); S.bij(); }
    return true;
  }
  // Achter de wand: de grot, het vuur, en de figuur die van het gesteente af komt.
  function grot(t, a) {
    c.drawImage(plat, -r, 0, r * 2, 1); const f = rustig() ? 1 : .86 + .09 * Math.sin(t * 7.3) + .05 * Math.sin(t * 17), l = .45 + .55 * a; gloed(0, .78, .62, P.gloed, .55 * f * l); gloed(0, .84, .3, '#ffd890', .35 * f * l);
    // De schaduw op de achterwand is groter dan hij zelf.
    const wie = (x, y, m, kleur, al, l2) => { c.save(); c.translate(x, y); c.scale(m, m); c.globalAlpha = al; c.fillStyle = c.strokeStyle = kleur; if (P.eigen) { _los ||= document.createElement('canvas'); _los.width = _los.height = Math.max(2, Math.round(H * m)); const q = _los.getContext('2d'); q.setTransform(H * m / 1.1, 0, 0, H * m / 1.1, H * m / 2, H * m * .95); q.fillStyle = q.strokeStyle = kleur; P.schilder(q, t, l2, dier); c.drawImage(_los, -.55, -1.045, 1.1, 1.1); } else P.schilder(c, t, l2, dier); c.restore(); };
    const leeft = rustig() ? 0 : 1; wie(.05 * Math.sin(t * .9), .82, P.maat * (1.22 + .03 * f), '#0a0302', .42, leeft); const hit = meng(P.gloed, '#fff2cc', .3); wie(-.007, .866, P.maat, hit, .95 * l, leeft); wie(.004, .87, P.maat, '#170705', .97, leeft);
    c.save(); c.globalCompositeOperation = 'lighter'; if (!rustig()) for (let i = 0; i < 46; i++) { const q = (i * .618 + t * (.1 + (i % 5) * .035)) % 1, x = Math.sin(i * 2.4 + t * .7) * (.1 + .3 * ((i * .37) % 1)) * (1 + q * .4); c.globalAlpha = Math.sin(q * Math.PI) * .9 * l; c.fillStyle = i % 3 ? P.gloed : '#fff0c0'; const m = .0018 + (i % 4) * .0011; c.beginPath(); c.arc(x, .9 - q * .85, m, 0, TAU); c.fill(); } c.restore();
  }
  let _los = null;
  function vlak(V, t, dy) {
    V.bij(); const puls = rustig() ? 1 : .75 + .25 * Math.sin(t * 8); c.save(); c.translate(0, dy); c.shadowColor = 'rgba(0,0,0,.75)'; if (V === S) { c.shadowBlur = H * .03; c.shadowOffsetY = H * .012; } c.drawImage(V.plaat, -r, 0, r * 2, 1); c.shadowColor = 'transparent'; c.lineJoin = c.lineCap = 'round';
    // De dikte van de wand: donker aan de binnenkant, met een rand die het vuur vangt.
    if (V.gat) { c.save(); if (V === W) c.clip(V.gat); c.strokeStyle = meng(P.rots, '#0c0503', .62); c.lineWidth = V === W ? .05 : .012; c.stroke(V.rand); if (V === W) { c.strokeStyle = meng(P.rots, P.gloed, .5); c.lineWidth = .013; c.globalAlpha = .7 * puls; c.stroke(V.rand); } c.restore(); c.strokeStyle = 'rgba(255,232,196,.35)'; c.lineWidth = .0025; c.stroke(V.rand); }
    c.strokeStyle = '#120704'; V.barst.forEach((p, i) => { c.lineWidth = [.0022, .005, .009][i]; c.globalAlpha = .85; c.stroke(p); });
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = P.gloed; V.barst.forEach((p, i) => { if (!i) return; c.globalAlpha = (i === 2 ? .26 : .1) * puls; c.lineWidth = i === 2 ? .024 : .012; c.stroke(p); c.globalAlpha = (i === 2 ? .95 : .5) * puls; c.lineWidth = i === 2 ? .0045 : .002; c.stroke(p); }); c.restore();
  }
  function vliegt(t, dt) {
    for (const s of stukken) { s.vy += dt * 1.9; s.x += s.vx * dt; s.y += s.vy * dt; s.h += s.vh * dt; s.m += s.vm * dt; c.save(); c.translate(s.x, s.y); c.rotate(s.h); c.scale(s.m, s.m); c.translate(-s.q.x, -s.q.y); const p = new Path2D(); s.q.pad.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); c.save(); c.translate(.008, .01); c.fillStyle = '#0d0503'; c.fill(p); c.restore(); c.save(); c.clip(p); c.drawImage(s.uit, -r, 0, r * 2, 1); c.fillStyle = `rgba(10,4,2,${Math.min(.5, Math.abs(Math.sin(s.h)) * .5)})`; c.fill(p); c.restore(); c.strokeStyle = 'rgba(255,226,180,.45)'; c.lineWidth = .003; c.stroke(p); c.restore(); }
    stukken = stukken.filter(s => s.y < 1.35);
    for (const s of stof) { const f = (t - s.van) / s.duur; if (f >= 1) continue; const m = s.m * (.4 + f), g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, meng(P.rots, '#ffe6c4', .45)); g.addColorStop(1, `${meng(P.rots, '#ffe6c4', .45)}00`); c.save(); c.globalAlpha = (1 - f) * .42; c.translate(s.x + s.dx * f, s.y + s.dy * f); c.scale(m, m * .8); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } stof = stof.filter(s => t - s.van < s.duur);
    c.fillStyle = meng(P.rots, '#ffe0b0', .5); for (const k of vonk) { const f = t - k.van; c.globalAlpha = knip(1 - f * 1.5); c.fillRect(k.x + k.vx * f, k.y + k.vy * f + f * f * .9, k.m, k.m); } c.globalAlpha = 1; vonk = vonk.filter(k => t - k.van < .7);
  }
  function wijzer(t) {
    // Waar de wand het zwakst is gloeit hij; op een steen groeit een ring zolang je uithaalt.
    const z = K.zwak && !Kb && hint ? K.zwak : null; if (z) { const f = knip((z.tot - K.tijd) / 1.5); gloed(z.x, z.y, .11, P.gloed, .7 * f); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#fff0c8'; c.globalAlpha = f; c.lineWidth = .004; c.beginPath(); c.arc(z.x, z.y, .035 + f * .045, 0, TAU); c.stroke(); c.restore(); }
    if (Kb?.vast && haalAan) { const [x, y] = haalAan, h = Kb.haal, vol = h > .97, m = .15 - h * .075, tr = vol && !rustig() ? Math.sin(t * 60) * .003 : 0; gloed(x, y, .2, vol ? '#fff4d0' : P.gloed, .25 + h * .6); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = vol ? '#fffbe8' : P.gloed; c.lineWidth = .005 + h * .007; c.beginPath(); c.arc(x + tr, y, m, 0, TAU); c.stroke(); c.globalAlpha = .4; c.lineWidth = .003; c.beginPath(); c.arc(x, y, .075, 0, TAU); c.stroke(); c.restore(); }
  }
  let hint = true;
  function woede(t) {
    if (K.klaar || K.soort !== 'wand') return; const w = K.woede, b = Math.min(.3, r * .75), y = .955; c.save(); c.globalAlpha = .75; c.fillStyle = '#120604'; c.beginPath(); c.roundRect(-b, y, b * 2, .018, .009); c.fill(); c.globalAlpha = 1; if (w > .02) { const g = c.createLinearGradient(-b, 0, b, 0); g.addColorStop(0, meng(P.gloed, '#6a0d04', .5)); g.addColorStop(1, meng(P.gloed, '#fff0c0', w * .6)); c.fillStyle = g; c.beginPath(); c.roundRect(-b, y, b * 2 * w, .018, .009); c.fill(); gloed(-b + b * 2 * w, y + .009, .06, P.gloed, w * .8); } c.restore();
  }
  function teken(tijd, dt = .016) {
    if (!past()) return; const t = tijd / 1000; schok = Math.max(0, schok - dt * 2.6); licht = Math.max(0, licht - dt * .9); open += ((K.klaar ? 1 : K.voortgang() * .5) - open) * Math.min(1, dt * 3);
    const s = rustig() ? 0 : schok * schok; c.setTransform(H, 0, 0, H, B / 2 + Math.sin(t * 83) * s * H * .016, Math.cos(t * 71) * s * H * .013); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#0a0403'; c.fillRect(-r - .1, -.1, r * 2 + .2, 1.2);
    grot(t, open); if (licht > 0) { gloed(0, .5, .8, P.gloed, licht * .8); gloed(0, .5, .4, '#fff4d8', licht * .7); }
    vlak(W, t, 0); if (S && !Kb.klaar) { const f = rustig() ? 1 : knip((t - S.van) / .5), dy = (1 - (1 - (1 - f) ** 3)) * .75; vlak(S, t, dy + (Kb.vast ? Kb.haal * .004 * Math.sin(t * 50) : 0)); }
    vliegt(t, dt); wijzer(t); woede(t);
    // Toortslicht van onderen, en een rode rand die met je woede meeloopt.
    c.setTransform(1, 0, 0, 1, 0, 0); let g = c.createRadialGradient(B / 2, H * .55, H * .3, B / 2, H * .5, Math.max(B, H) * .72); g.addColorStop(0, 'rgba(12,4,2,0)'); g.addColorStop(1, 'rgba(12,4,2,.62)'); c.fillStyle = g; c.fillRect(0, 0, B, H);
    const w = Math.max(K.woede * .8, Kb?.haal ? Kb.haal * .7 : 0, licht); if (w > .02) { g = c.createRadialGradient(B / 2, H / 2, Math.min(B, H) * .35, B / 2, H / 2, Math.max(B, H) * .62); g.addColorStop(0, 'rgba(160,16,4,0)'); g.addColorStop(1, `rgba(170,18,4,${w * .5})`); c.fillStyle = g; c.fillRect(0, 0, B, H); }
  }
  const gruis = (x, y, n, m) => { const t = nu(); if (!rustig()) for (let i = 0; i < n; i++) { const h = Math.random() * TAU, v = .1 + Math.random() * .6; vonk.push({ x, y, vx: Math.cos(h) * v, vy: Math.sin(h) * v - .2, m: .003 + Math.random() * .007, van: t }); } stof.push({ x, y, dx: 0, dy: -.05, m, van: t, duur: .9 }); };
  return {
    teken, get rots() { return K; }, get pad() { return P; }, hint(a) { hint = a; },
    dier(d) { if ((d || '') !== dier) { dier = d || ''; if (P.id === 'hart') vers = true; } },
    wie(sub) { const n = pad(sub); if (n !== P) { P = n; vers = true; } }, zet(k) { K = k; Kb = S = null; vers = true; },
    /** Leg een steen in het gat, met het teken van wat je ermee doet; `null` haalt hem weg. */
    steen(k, id = '') { Kb = k; sein_ = id; S = null; }, houd(x, y) { haalAan = [x, y]; },
    naar(e) { const q = doek.getBoundingClientRect(); return [((e.clientX - q.left) - q.width / 2) / q.height, (e.clientY - q.top) / q.height]; },
    /** Een klap is geweest: laat zien wat `uit` (van `sla`) zegt. */
    klap(x, y, uit, hard = .6) {
      const V = Kb ? S : W, t = nu(); if (!V) return; schok = Math.min(1, schok + .35 + hard * .3); gruis(x, y, 14, .12 + hard * .1);
      for (const q of uit.vallen) { const k = uit.door ? 1 : .35, h = Math.atan2(q.y - .5, q.x) + (Math.random() - .5) * .6, v = k * (.35 + Math.random() * .9); stukken.push({ q, uit: V.vol, x: q.x, y: q.y, vx: Math.cos(h) * v, vy: Math.sin(h) * v * .8 - .25 * k, h: 0, vh: (Math.random() - .5) * 9 * k, m: 1, vm: uit.door ? .5 + Math.random() * 1.3 : .1 }); }
      // Elke klap laat een hand van oker achter, zolang er nog steen staat.
      if (!uit.door && !Kb) { for (const d of [V.plaat, V.vol]) { const q = d.getContext('2d'); q.save(); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = .62; q.fillStyle = q.strokeStyle = '#8c2210'; hand(q, x, y, .05, x * 1.2 + (K.geslagen % 3 - 1) * .3, K.geslagen % 2 ? 1 : -1); q.restore(); } }
      if (uit.door) { licht = 1; schok = 1; for (let i = 0; i < 16; i++) stof.push({ x: (Math.random() - .5) * .7, y: .3 + Math.random() * .6, dx: (Math.random() - .5) * .8, dy: -.1 - Math.random() * .2, m: .2 + Math.random() * .2, van: t, duur: 1.2 + Math.random() * 1.4 }); }
    },
  };
}
/** Wat je hoort en ziet bij een klap; ook het tafelscherm gebruikt hem. */
function _raak(beeld, x, y, uit, hard) { klank(uit.door ? 'breek' : 'klap', { hard }); if (uit.door && !beeld.stil) klank('brul'); else if (uit.vallen.length) klank('scheur'); beeld.klap(x, y, uit, hard); }

// ── Het scherm ───────────────────────────────────────────────────────────────
let _h = null, _beeld = null, _R = null, _K = null, _S = null, _raf = 0, _laatst = 0, _bezig = false, _na = false, _keus = '', _opt = {}, _trucs = [], _doel = '', _naar = '', _soort = 'Radiant', _regelTot = 0, _ooit = false, _wijs = [0, .5];
const aan = () => $('rw-overlay')?.classList.contains('sb-open'), barb = () => _h?.kracht?.()?.klassen.find(k => k.id === 'barbarian');
const _acties = () => (barb()?.acties || []).filter(a => a.rots), _mee = () => _acties().filter(a => a.bijRage), _a = () => _acties().find(a => a.id === _keus);
/** Wat je nu kunt slaan: eerst de wand, en raas je al dan de stenen. */
const _keuzes = () => (_R?.actief ? _acties().filter(a => !a.bijRage || (a.soort === 'actief' && a.beschikbaar)) : _acties().filter(a => a.buiten));
const _optie = (a) => (a?.opties ? (a.opties.includes(_opt[a.id]) ? _opt[a.id] : a.opties[0]) : null);

function _bouw() {
  if ($('rw-overlay')) return;
  const el = document.createElement('div'); el.id = 'rw-overlay'; el.className = 'sb-overlay sd-overlay kl-overlay rw-overlay';
  el.innerHTML = `
    <div class="sb-balk"><span></span><span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="rw-geluid"></button>${window._helpBtn?.('rage') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="rw-dicht" title="Sluiten" aria-label="Sluit de rotswand">${ic('x')}</button></span></div>
    <div class="sd-tafel">
      <div class="sd-beeld"><canvas id="rw-doek" tabindex="0" role="application" aria-label="Sla op de steen met een tik of de spatiebalk"></canvas>
        <div class="sd-regel" id="rw-regel" aria-live="polite"></div><div class="sd-uitslag kl-uitslag" id="rw-uitslag" aria-live="polite"></div></div>
      <div class="sd-brief" id="rw-brief"></div>
    </div>`;
  document.body.append(el);
  const klik = (id, f) => $(id).addEventListener('click', f), doek = $('rw-doek'); _beeld = maakBeeld(doek);
  klik('rw-dicht', sluit); klik('rw-geluid', () => { zetStil(!isStil()); _tekenGeluid(); klank('kies'); }); el.addEventListener('pointerdown', wek);
  doek.addEventListener('pointerdown', (e) => { e.preventDefault(); doek.focus({ preventScroll: true }); try { doek.setPointerCapture(e.pointerId); } catch { /* een nagespeelde tik */ } _neer(..._beeld.naar(e)); });
  doek.addEventListener('pointermove', (e) => { if (_S?.vast) { _wijs = _beeld.naar(e); _beeld.houd(..._wijs); } }); for (const s of ['pointerup', 'pointercancel']) doek.addEventListener(s, _op); doek.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit(); const k = e.target.closest('[data-rw]'); if (!k || _bezig) return; const w = k.dataset.w, s = k.dataset.rw;
    ({ keus: () => { _keus = w; _klaarzetten(); }, optie: () => { _opt[k.dataset.a] = w; _klaarzetten(); }, soort: () => { _soort = w; _klaarzetten(); }, truc: () => { _trucs = _trucs.includes(w) ? _trucs.filter(x => x !== w) : [..._trucs, w].slice(-barb().rots.hooguit); _klaarzetten(); }, doel: () => { _doel = _doel === w ? '' : w; _klaarzetten(); }, naar: () => { _naar = w; _klaarzetten(); }, zelf: _zelf, uit: _uit })[s]?.(); if (s !== 'zelf') klank('kies');
  });
  const spatie = (e) => e.key === ' ' && !e.target.closest?.('input, button') && !$('modal-overlay')?.classList.contains('active');
  document.addEventListener('keydown', (e) => { if (!aan()) return; if (e.key === 'Escape' && !$('modal-overlay')?.classList.contains('active')) return sluit(); if (spatie(e)) { e.preventDefault(); if (!e.repeat) { const z = _K.zwak; _neer(..._S ? [0, .53] : z ? [z.x, z.y] : [(Math.random() - .5) * .3, .35 + Math.random() * .3]); } } });
  document.addEventListener('keyup', (e) => { if (aan() && spatie(e)) _op(); });
}
function _tekenGeluid() { const k = $('rw-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit'; k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t); }
const _zeg = (t) => { _regelTot = t ? performance.now() + 4600 : 0; const el = $('rw-regel'); if (t) { el.textContent = t; el.classList.add('is-boven'); } el.classList.toggle('is-aan', !!t); };

/** Waarom dit nu niet kan; leeg als het kan. */
function _mis() {
  if (!_R) return 'Even wachten'; const a = _a(); if (!a) return _R.actief ? 'Je raast al' : _R.over > 0 ? '' : 'Je Rage is op. Een Short Rest geeft er één terug.';
  if (!a.beschikbaar) return a.waarom === 'Loopt al' ? `${a.label} loopt al` : 'Komt terug na een Long Rest, of voor een use van Rage'; if (a.id === 'brutal' && !_trucs.length) return 'Kies eerst wat je klap doet'; return '';
}
function _klaarzetten() {
  const l = _keuzes(); if (_keus !== 'rage' && !l.some(a => a.id === _keus)) _keus = _R?.actief ? l.find(a => a.beschikbaar)?.id || l[0]?.id || '' : 'rage'; if (_R?.actief && _keus === 'rage') _keus = l[0]?.id || '';
  const q = barb()?.rots, party = _h.kracht?.()?.party || []; _trucs = _trucs.filter(t => q?.effecten.some(e => e.id === t)); if (q?.effecten.length && !_trucs.length) _trucs = [q.effecten[0].id]; if (!party.some(p => p.id === _naar)) _naar = party.find(p => p.id !== _h.id)?.id || _h.id;
  if (_na) { _na = false; $('rw-uitslag').classList.remove('is-aan'); }
  // De wand staat er zolang je niet raast; daarna ligt er alleen nog een steen in het gat.
  const open = !!_R?.actief; if (!_K || (_K.klaar !== open)) { _K = maakRots(open ? 'open' : 'wand', (_R?.verbruikt || 0) + 1); _beeld.zet(_K); _S = null; }
  _beeld.dier((barb()?.actief || []).find(x => x.actie === 'wilds')?.tekst || _optie(_mee().find(x => x.id === 'wilds'))); const wil = _a() && !_mis() ? _keus : ''; if ((_S?.id || '') !== wil || _S?.klaar) { _S = wil ? Object.assign(maakRots('blok', wil), { id: wil }) : null; _beeld.steen(_S, wil); if (wil) klank('rijs'); } _tekenBrief();
}

function _tekenBrief() {
  const el = $('rw-brief'), y = el.scrollTop, a = _a(), k = barb(), q = k?.rots, v = _h.kracht?.()?.vijanden || [], R = _R, wand = !R.actief && !a;
  const knop = (soort, w, label, is, extra = '') => `<button data-rw="${soort}" data-w="${esc(w)}"${extra} aria-pressed="${is}">${esc(label)}</button>`, keuze = (x) => (x.opties ? `<div class="sd-doelen">${x.opties.map(o => knop('optie', o, o, o === _optie(x), ` data-a="${esc(x.id)}"`)).join('')}</div>` : '');
  const uitleg = (x) => { const o = _optie(x), e = x.effecten || []; return x.opties && e.length > 1 ? e.find(z => z.startsWith(`${o}:`))?.slice(o.length + 2) || '' : e.join(' · ') || x.regel || ''; }, l = _keuzes(), loopt = (k?.actief || []).filter(z => _acties().some(x => x.id === z.actie));
  const blok = (x) => `<div class="rw-mee"><h2>${esc(x.label)}</h2>${keuze(x)}<p class="kl-regel">${x.formule && x.soort === 'temp' ? `<b>${esc(x.formule)}</b> Temporary HP. ` : ''}${esc(uitleg(x))}</p></div>`;
  let mid = ''; if (wand) mid = _mee().map(blok).join('');
  else if (a) mid = `${a.opties ? `<div class="rw-mee">${keuze(a)}</div>` : ''}${a.id === 'fury' ? `<div class="kl-soort rw-twee">${['Radiant', 'Necrotic'].map(s => knop('soort', s, s, s === _soort)).join('')}</div>` : ''}
    <p class="kl-regel">${a.formule ? `<b>${esc(a.formule)}</b> ` : ''}${esc(a.id === 'brutal' ? `en ${q.hooguit > 1 ? 'hooguit twee effecten' : 'een effect'}` : uitleg(a))}</p>
    ${a.id === 'brutal' ? `<div class="rw-trucs">${q.effecten.map(t => `<button data-rw="truc" data-w="${t.id}" aria-pressed="${_trucs.includes(t.id)}"><b>${esc(t.naam)}</b><span>${esc(t.kort)}</span></button>`).join('')}</div>` : ''}
    ${a.doel === 'bondgenoot' ? `<div class="sd-doelen"><h2>Wie?</h2>${(_h.kracht().party || []).map(p => knop('naar', p.id, p.naam, p.id === _naar)).join('')}</div>` : a.soort === 'worp' && v.length ? `<div class="sd-doelen"><h2>Op wie?</h2>${v.map(x => knop('doel', x.id, x.naam, x.id === _doel)).join('')}</div>` : ''}`;
  el.innerHTML = `<h1>Rage <i class="jg-bollen" role="img" aria-label="${R.over} van ${R.max}">${Array.from({ length: R.max }, (_, i) => `<u${i < R.over ? ' class="is-vol"' : ''}></u>`).join('')}</i></h1>
    ${l.length ? `<div class="sd-doelen kl-keuzes">${R.actief ? '' : knop('keus', 'rage', 'Rage', _keus === 'rage')}${l.map(x => knop('keus', x.id, x.label, x.id === _keus)).join('')}</div>` : ''}${mid}
    ${wand || a ? `<button class="sd-knop" data-rw="zelf"${_mis() ? ' disabled' : ''}>${ic(wand ? 'angry' : 'hammer')} ${wand ? 'Meteen in Rage' : a.kostRage ? 'Voor een use van Rage' : 'Meteen toeslaan'}</button>` : ''}
    ${wand || R.actief ? `<ul class="rw-geldt">${loopt.map(z => `<li><b>${esc(z.tekst && z.tekst !== z.label ? z.tekst : z.label)}</b> ${esc((z.effecten.find(e => e.startsWith(`${z.tekst}:`)) || z.effecten[0] || '').replace(`${z.tekst}: `, ''))}</li>`).join('')}<li><b>+${R.schade}</b> damage met Strength</li><li><b>Resistance</b> tegen Bludgeoning, Piercing en Slashing</li><li><b>Advantage</b> op Strength checks en saves</li><li>Geen spells, geen Concentration</li></ul>` : ''}
    ${R.actief ? `<button class="rw-stop" data-rw="uit">${ic('x')} Rage beëindigen</button>` : ''}
    <div class="sd-tekst">${R.tekst.filter(x => (a?.id === 'brutal' ? /Brutal|Reckless/.test(x.naam) : /^(Rage|Reckless Attack)$/.test(x.naam))).map(x => `<p><b>${esc(x.naam)}.</b> ${esc(x.tekst)}</p>`).join('')}</div>${SRD}`;
  el.scrollTop = y; window.glossary?.applyDom?.(el.querySelector('.sd-tekst'));
}

function _neer(x, y) {
  if (!aan() || _bezig || _K.auto) return; if (_na) { _klaarzetten(); if (_a()) return; } const mis = _mis(); if (mis) return _zeg(mis); _zeg('');
  if (_S) { if (_S.auto) return; _wijs = [x, y]; _beeld.houd(x, y); _S.houd(); klank('haal'); return; } _slaWand(x, y);
}
function _op() { if (!_S?.vast || _S.auto) return; _slaSteen(..._wijs); }
function _slaWand(x, y) { const w = _K.woede, uit = _K.sla(x, y); _raak(_beeld, x, y, uit, .3 + w * .7); try { navigator.vibrate?.(uit.door ? [60, 40, 140] : 18); } catch { /* niet elk apparaat */ } if (uit.door) _inRage(); }
function _slaSteen(x, y) { if (!binnen('blok', x, y, 1.5)) [x, y] = [Math.max(-.2, Math.min(.2, x)), Math.max(.3, Math.min(.75, y))]; const uit = _S.los(x, y); if (!uit) return; _beeld.stil = true; _raak(_beeld, x, y, uit, uit.haal); _beeld.stil = false; if (uit.door) _doeActie(); else if (uit.haal < .5) _zeg('Houd langer vast, en laat los als de ring dicht is.'); }
function _zelf() { if (_bezig || _mis()) return; if (_na) _klaarzetten(); _zeg(''); (_S || _K).auto = true; $('rw-brief').scrollTop = 0; }
const _fout = (e) => window._showToast?.(e?.message || 'Dat lukte niet');
const _post = (pad, body = {}) => api.post(`/characters/${_h.id}/${pad}`, body);
// In een kijkstand is er geen personage om de Rage-stand van op te halen; die
// komt dan mee uit het Heldenboek. Zonder stand gaat de wand niet open, en dan
// zou de knop op het Barbarian-kaartje niets doen.
async function _haal() {
  if (_h?.rage) { _R = _h.rage; return; }
  try { _R = (await api.get(`/characters/${_h.id}/rage`))?.rage || null; } catch { _R = null; }
}

// De wand is om: pas nu gaat er een Rage af, met alles wat er bij je pad vanzelf bij hoort.
async function _inRage() {
  if (_bezig) return; _bezig = true; _zeg(''); const regels = []; let worp = null;
  try {
    _h.eigenKlik?.(); let r = null; try { r = await _post('rage', { keuze: _optie(_mee().find(x => x.opties)) || '' }); } catch (e) { _fout(e); } if (!r) { _K = null; return; }
    if (r.concentratieWeg) regels.push('Je Concentration is verbroken');
    for (const a of _mee()) { try { const u = (await _post('klassekracht', { klasse: 'barbarian', actie: a.id, keuze: _optie(a) })).uitkomst; if (a.id === 'wildsurge') worp = u; regels.push(a.opties ? `${a.label}: ${_optie(a)}` : u.tekst === a.label ? a.label : `${a.label}: ${u.tekst}`); } catch (e) { _fout(e); } }
    _ooit = _na = true; await _h.ververs?.(); await _haal(); if (!aan()) return; _tekenBrief();
    const klaar = () => _uitslag('Rage', `+${_R?.schade || 2}`, regels.join(' · ') || 'Je raast'); await wacht(rustig() ? 100 : 1300); _dobbel(worp, '', klaar); await wacht(rustig() ? 200 : 1500);
  } finally { _bezig = false; if (aan()) { if (!_K) { await _haal(); _klaarzetten(); } else _tekenBrief(); } }
}
async function _doeActie() {
  if (_bezig) return; _bezig = true; const a = _a();
  try {
    _h.eigenKlik?.(); let u = null; try { u = (await _post('klassekracht', { klasse: 'barbarian', actie: a.id, keuze: _optie(a), schade: _soort, trucs: _trucs, doel: a.doel === 'bondgenoot' ? _naar : _doel })).uitkomst; } catch (e) { _fout(e); }
    if (!u) { _S = null; _beeld.steen(null); return; } _na = true; await _h.ververs?.(); await _haal(); if (!aan()) { window._showToast?.(`${ic('hammer')} ${esc(a.label)}: ${esc(u.tekst)}`); return; } _tekenBrief();
    await wacht(rustig() ? 100 : 700); _dobbel(u, u.schade || '', () => _uitslag(a.label, u.getal ?? '', u.tekst)); await wacht(rustig() ? 200 : 1300);
  } finally { _bezig = false; if (aan() && !_na) _klaarzetten(); }
}
function _dobbel(u, kleur, klaar) { const b = $('rw-doek').getBoundingClientRect(), zijden = +(String(u?.formule || '').match(/d(\d+)/)?.[1] || 0); if (!u?.worpen?.length || !zijden || !window._dobbel3d?.gooi({ worp: u.worpen.map(waarde => ({ zijden, waarde })), bak: { left: b.left, top: b.top, width: b.width, height: b.height * .84 }, kleur, klaar })) klaar(); }
function _uitslag(kop, getal, tekst) { if (!aan() || !_na) return; const el = $('rw-uitslag'); el.innerHTML = `<b>${esc(kop)}</b>${getal === '' ? '' : `<strong>${esc(getal)}</strong>`}<span>${esc(tekst)}</span>`; el.className = 'sd-uitslag kl-uitslag'; void el.offsetWidth; el.classList.add('is-aan'); }
async function _uit() { if (_bezig) return; _bezig = true; try { await _post('rage/einde'); await _h.ververs?.(); await _haal(); } catch (e) { _fout(e); } finally { _bezig = false; if (_R && aan()) _klaarzetten(); } }

function _lus(tijd) {
  _raf = 0; if (!aan()) return; const dt = Math.min(.05, (tijd - _laatst) / 1000 || 0); _laatst = tijd; if (_regelTot && tijd > _regelTot) _zeg('');
  if (_K) { const p = _K.stap(dt); if (p && !_bezig) _slaWand(p.x, p.y); } if (_S && !_S.klaar) { const was = _S.vast, p = _S.stap(dt); if (!was && _S.vast) { _wijs = [0, .53]; _beeld.houd(0, .53); klank('haal'); } if (p) _slaSteen(p.x, p.y); }
  _beeld.hint(!_K?.auto && !_bezig); _beeld.teken(tijd, dt); _raf = requestAnimationFrame(_lus);
}

/** Het zegel op het blad: een vuist van oker op steen. */
export const zegel = () => '<svg class="sd-zegel" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#8a6244"/><path d="M4 33 13 28 17 36 27 33 33 41M44 14 35 17 31 9" fill="none" stroke="#3a1c10" stroke-width="2"/><g fill="none" stroke="#6e160a" stroke-width="4.600" stroke-linecap="round"><path d="M18 25V14M23 24V11M28 24V12M33 26V17M15 30 10 24"/></g><ellipse cx="24.500" cy="30" rx="9.500" ry="8.500" fill="#6e160a"/></svg>';

// ── Op het tafelscherm ───────────────────────────────────────────────────────
// Rage zelf en wat erbij hoort komen als losse berichten binnen; het tweede schuift aan.
let _loopt = null;
export async function moment(d) {
  if (d.bijRage && _loopt?.char === d.characterId && _loopt.rage) { _loopt.regel(d); return; }
  document.getElementById('kk-moment')?.remove(); const el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment sd-moment kl-moment rw-moment'; const rage = !d.rots, id = d.rots?.id || '';
  el.innerHTML = `<canvas></canvas><div class="sd-moment-tekst"><b>${esc(d.naam)}</b><i>${esc(rage ? 'Rage' : d.woord || d.label)}</i>${rage ? '' : d.getal != null ? `<strong>${d.getal}</strong>` : ''}<span>${esc(rage ? `Rage Damage +${d.schade}` : [d.doelNaam, d.tekst].filter(Boolean).join(' · '))}</span></div>`; document.body.append(el);
  const beeld = maakBeeld(el.firstChild), K = maakRots(rage ? 'wand' : 'open', d.characterId), S = rage ? null : maakRots('blok', id); beeld.wie(d.pad); beeld.dier(d.keuze); beeld.zet(K); beeld.hint(false); if (S) beeld.steen(S, id); void el.offsetWidth; el.classList.add('is-aan');
  const mij = _loopt = { char: d.characterId, rage, regel(x) { const s = el.querySelector('span'); s.textContent += ` · ${x.rots.keuze || (x.tekst === x.label ? x.label : `${x.label}: ${x.tekst}`)}`; } }, T = S || K; let was = performance.now(), klaar; const om = new Promise(ok => { klaar = ok; }); setTimeout(() => { T.auto = true; }, 700);
  const lus = (t) => { if (!el.isConnected) return; const dt = Math.min(.05, (t - was) / 1000), had = S?.vast; was = t; const p = T.klaar ? null : T.stap(dt); if (S && !had && S.vast) { beeld.houd(0, .53); klank('haal'); } if (p) { const h = S ? S.haal : .3 + K.woede * .7, uit = S ? S.los(p.x, p.y) : K.sla(p.x, p.y); beeld.stil = !!S; _raak(beeld, p.x, p.y, uit, h); if (uit.door) klaar(); } beeld.teken(t, dt); requestAnimationFrame(lus); }; requestAnimationFrame(lus);
  await Promise.race([om, wacht(8000)]); await wacht(700); el.classList.add('is-vol'); await wacht(rage ? 4600 : 3800); if (_loopt === mij) _loopt = null; el.classList.add('is-weg'); await wacht(900); el.remove();
}

export async function openen(h) {
  _h = h; _bouw(); wek(); _bezig = _na = false; _doel = ''; _K = _S = null; await _haal(); if (!_R) return; _tekenGeluid(); _beeld.wie(_R.pad); _beeld.steen(null); _keus = h.naar || (_R.actief ? '' : 'rage'); const nog = h.naar && !_R.actief && !_acties().some(a => a.id === h.naar && (a.buiten || a.bijRage));
  const ov = $('rw-overlay'); ov.style.display = ''; $('rw-uitslag').className = 'sd-uitslag kl-uitslag'; _klaarzetten(); $('rw-brief').scrollTop = 0; void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open'); _laatst = performance.now(); cancelAnimationFrame(_raf); _raf = requestAnimationFrame(_lus); $('rw-doek').focus({ preventScroll: true });
  _zeg(_mis() || (nog ? 'Dat kan pas als je raast. Sla eerst de wand om.' : _ooit ? '' : _S ? 'Houd vast, en laat los als de ring dicht is.' : 'Sla de wand stuk. Hoe sneller, hoe harder.'));
}
export function sluit() { const ov = $('rw-overlay'); if (!ov) return; ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open'); cancelAnimationFrame(_raf); setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 520); }
/** Er kwam een nieuwe stand binnen; midden in een klap laat hij je met rust. */
export async function bijgewerkt() { if (!aan() || _bezig) return; const was = _R?.actief; await _haal(); if (!aan() || _bezig) return; if (!_R) return sluit(); _beeld.wie(_R.pad); if (_na && was === _R.actief) return _tekenBrief(); if (_K?.geslagen && was === _R.actief) return _tekenBrief(); _klaarzetten(); }
/** Voor een toets: de wand, en de steen die er nu ligt. */
export const stand = () => ({ wand: _K, steen: _S });
