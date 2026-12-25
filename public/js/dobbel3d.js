// ── Dobbelstenen die echt rollen ──
//
// De uitslag staat al vast als dit bestand aan de beurt is: `window.dice` rolt,
// dit laat het zien. Een steen rolt hier met echte zwaartekracht en botsingen,
// en die komt terecht waar hij wil. Om dan tóch het juiste getal boven te
// krijgen rekenen we de hele worp vooraf uit, kijken welke kant er boven ligt,
// en draaien de steen vóór het begin zo dat het goede getal op die kant zit. Een
// dobbelsteen is symmetrisch, dus van die draai zie je niets: de vorm is
// dezelfde, alleen de cijfers zijn verhuisd.
//
// Getekend met een gewoon 2D-canvas. Een steen is een bolle vorm: wat van je af
// wijst teken je niet, en de rest overlapt elkaar nooit. Daar is geen
// 3D-bibliotheek voor nodig.

const STAP  = 1 / 240;          // rekenstap van de natuurkunde
const BEELD = 4;                // elke vierde stap bewaren we: 60 beelden per seconde
const G = 46;                   // zwaartekracht, in stralen per seconde²
const TILT = 0.3;               // hoe schuin je op de tafel kijkt (radialen)
const VER  = 26;                // oogafstand: hoe kleiner, hoe sterker het perspectief
const LANGST = 2.8;             // daarna valt een steen die nog twijfelt om (seconden)
const NA   = 1500;              // zo lang blijven ze liggen nadat ze stilvallen
export const MAX_STENEN = 20;

// ── Rekenen met richtingen ──
const plus  = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const min   = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const maal  = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot   = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kruis = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lengte = (a) => Math.hypot(a[0], a[1], a[2]);
const eenheid = (a) => maal(a, 1 / (lengte(a) || 1));
const midden = (lijst) => maal(lijst.reduce(plus, [0, 0, 0]), 1 / lijst.length);
// Een draaiing is een matrix van drie rijen.
const keer  = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const om    = (m) => [0, 1, 2].map(i => [m[0][i], m[1][i], m[2][i]]);
const samen = (a, b) => { const t = om(b); return a.map(r => t.map(k => dot(r, k))); };
// Draai om een as (Rodrigues).
function draai(as, hoek) {
  const [x, y, z] = as, c = Math.cos(hoek), s = Math.sin(hoek), t = 1 - c;
  return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y],
          [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
          [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
}
// Kleine afrondingen stapelen zich op tot een scheve steen; dit zet hem recht.
function recht(m) {
  const x = eenheid(m[0]), y = eenheid(min(m[1], maal(x, dot(x, m[1]))));
  return [x, y, kruis(x, y)];
}

// ── De vormen ──
function _hoekpunten(zijden) {
  const f = (1 + Math.sqrt(5)) / 2, pm = [-1, 1], uit = [];
  if (zijden === 4) return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
  if (zijden === 6) { for (const x of pm) for (const y of pm) for (const z of pm) uit.push([x, y, z]); return uit; }
  if (zijden === 8) return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  if (zijden === 10) {
    // Twee punten met een zigzag ertussen; met precies deze hoogte zijn de
    // tien vliegervormige kanten plat.
    const c = Math.cos(Math.PI / 5), h = (1 - c) / (1 + c);
    uit.push([0, 0, 1], [0, 0, -1]);
    for (let i = 0; i < 10; i++) uit.push([Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5), i % 2 ? h : -h]);
    return uit;
  }
  if (zijden === 12) {
    for (const x of pm) for (const y of pm) {
      for (const z of pm) uit.push([x, y, z]);
      uit.push([0, x / f, y * f], [x / f, y * f, 0], [x * f, 0, y / f]);
    }
    return uit;
  }
  for (const x of pm) for (const y of pm) uit.push([0, x, y * f], [x, y * f, 0], [x * f, 0, y]);
  return uit;   // d20
}

const _vormen = new Map();
export function vorm(zijden) {
  if (_vormen.has(zijden)) return _vormen.get(zijden);
  const p = _hoekpunten(zijden).map(eenheidOfVlieger(zijden));
  // Een kant is elk vlak waar alle andere punten achter liggen.
  const kanten = [];
  for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) for (let c = b + 1; c < p.length; c++) {
    let n = eenheid(kruis(min(p[b], p[a]), min(p[c], p[a])));
    let d = dot(n, p[a]);
    if (Math.abs(d) < 1e-6) continue;
    if (d < 0) { n = maal(n, -1); d = -d; }
    if (p.some(q => dot(n, q) > d + 1e-6)) continue;
    if (kanten.some(k => dot(k.n, n) > 1 - 1e-6)) continue;
    const punten = p.map((_, i) => i).filter(i => dot(n, p[i]) > d - 1e-6);
    const m = midden(punten.map(i => p[i]));
    // Bij de vlieger van een d10 begint de rij bij de punt, zodat het getal
    // op elke kant dezelfde kant op staat.
    const eerste = zijden === 10 ? punten.find(i => i < 2) : punten[0];
    const u = eenheid(min(p[eerste], m)), v = kruis(n, u);
    const hoek = (i) => { const q = min(p[i], m); const h = Math.atan2(dot(q, v), dot(q, u)); return h < -1e-6 ? h + 2 * Math.PI : h; };
    punten.sort((i, j) => hoek(i) - hoek(j));
    kanten.push({ n, d, punten, m });
  }
  // Tegenover elkaar liggende kanten tellen op tot zijden + 1, zoals op een
  // echte steen. Een d4 heeft geen overkant: daar hoort het getal bij de punt.
  let laag = 1;
  kanten.forEach((k, i) => {
    if (k.waarde) return;
    if (zijden === 4) { k.waarde = i + 1; return; }
    const over = kanten.find(q => dot(q.n, k.n) < -1 + 1e-6);
    k.waarde = laag % 2 ? laag : zijden + 1 - laag;
    over.waarde = zijden + 1 - k.waarde;
    laag++;
  });
  const uit = { zijden, p, kanten };
  _vormen.set(zijden, uit);
  return uit;
}
function eenheidOfVlieger(zijden) { return (v) => zijden === 10 ? v : eenheid(v); }

// Alle manieren om kant `van` op kant `naar` te leggen zonder dat de vorm
// verandert. Bij een d20 zijn dat er drie; we kiezen straks de leesbaarste.
export function draaiingen(v, van, naar) {
  const stelsel = (k, i) => {
    const x = eenheid(min(v.p[k.punten[i]], k.m));
    return om([x, kruis(k.n, x), k.n]);
  };
  const terug = om(stelsel(van, 0));
  const aantal = v.zijden === 10 ? 1 : naar.punten.length;
  return Array.from({ length: aantal }, (_, i) => samen(stelsel(naar, i), terug));
}

// ── De worp ──
// Alles vooraf: uit komt per steen een rij standen, zestig per seconde.
// `rnd` is mee te geven zodat een toets dezelfde worp twee keer kan doen.
export function simuleer(stenen, half, rnd = Math.random) {
  const spreiding = (a) => (rnd() - 0.5) * 2 * a;
  const lijf = stenen.map((s, i) => {
    const v = vorm(s.vorm);
    // Ze komen uit je hand: van onderen, in een waaier, al tollend.
    const plek = stenen.length === 1 ? 0 : i / (stenen.length - 1) - 0.5;
    const pos = [Math.max(-half.x, Math.min(half.x, half.x * 0.5 + plek * half.x + spreiding(0.3))),
      -half.y - 1 - (i % 3) * 1.1, 2.2 + rnd() * 1.6];
    const doel = [plek * half.x * 1.1 + spreiding(half.x * 0.25), half.y * (spreiding(0.4) - 0.2)];
    const vel = [(doel[0] - pos[0]) * 1.7, (doel[1] - pos[1]) * 1.9, spreiding(2)];
    const as = eenheid([-vel[1] + spreiding(4), vel[0] + spreiding(4), spreiding(6)]);
    return { v, pos, vel, spin: maal(as, 9 + rnd() * 7),
      rot: samen(draai(eenheid([spreiding(1), spreiding(1), spreiding(1) + 0.01]), rnd() * 6.28), draai([0, 0, 1], rnd() * 6.28)),
      binnen: false, stil: 0, klaar: false, baan: [] };
  });
  const TRAAG = 1 / 0.3;        // hoe makkelijk een steen gaat draaien
  let stap = 0;
  for (; stap * STAP < LANGST && !lijf.every(b => b.klaar); stap++) {
    for (const b of lijf) {
      if (b.klaar) continue;
      b.vel[2] -= G * STAP;
      b.pos = plus(b.pos, maal(b.vel, STAP));
      const w = lengte(b.spin);
      if (w > 1e-4) b.rot = recht(samen(draai(maal(b.spin, 1 / w), w * STAP), b.rot));
      const armen = b.v.p.map(q => keer(b.rot, q));
      let diepst = 0, raakt = 0;
      for (let ronde = 0; ronde < 3; ronde++) for (const r of armen) {
        const z = b.pos[2] + r[2];
        if (z > 0.004) continue;
        raakt++;
        diepst = Math.min(diepst, z);
        const snel = plus(b.vel, kruis(b.spin, r));
        if (snel[2] >= 0) continue;
        const stoot = (richting, grootte) => {
          b.vel = plus(b.vel, maal(richting, grootte));
          b.spin = plus(b.spin, maal(kruis(r, richting), grootte * TRAAG));
        };
        const weerstand = (richting) => 1 + TRAAG * lengte(kruis(r, richting)) ** 2;
        const op = [0, 0, 1];
        const duw = -(1 + (snel[2] < -2.5 ? 0.42 : 0)) * snel[2] / weerstand(op);
        stoot(op, duw);
        const glij = [snel[0], snel[1], 0], hard = lengte(glij);
        if (hard > 1e-4) {
          const tegen = maal(glij, -1 / hard);
          stoot(tegen, Math.min(hard / weerstand(tegen), 0.5 * duw));
        }
      }
      if (diepst < 0) b.pos[2] -= diepst;
      if (raakt) {
        // Na anderhalve seconde remt de tafel harder: niemand wacht graag op de
        // laatste steen die nog staat te wiebelen.
        const rem = stap * STAP < 1.4 ? 0.991 : 0.965;
        b.vel = [b.vel[0] * rem, b.vel[1] * rem, b.vel[2]];
        b.spin = maal(b.spin, rem);
      }
      // De rand van de bak. Pas een muur als je er eenmaal binnen bent, want
      // een steen komt van buiten aangerold.
      if (!b.binnen && b.pos[1] > -half.y) b.binnen = true;
      for (const [as, grens] of [[0, half.x], [1, half.y]]) {
        if (as === 1 && !b.binnen) continue;
        if (Math.abs(b.pos[as]) <= grens) continue;
        const kant = Math.sign(b.pos[as]);
        b.pos[as] = kant * grens;
        if (b.vel[as] * kant > 0) { b.vel[as] *= -0.55; b.spin = maal(b.spin, 0.8); }
      }
    }
    // Onderling botsen ze alsof het staande cilinders zijn. Zo duwen ze elkaar
    // opzij en blijft er nooit een scheef op een ander liggen.
    for (let i = 0; i < lijf.length; i++) for (let j = i + 1; j < lijf.length; j++) {
      const a = lijf[i], b = lijf[j];
      const d = [b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], 0], ver = lengte(d);
      if (ver >= 1.9 || Math.abs(a.pos[2] - b.pos[2]) > 2) continue;
      const n = ver > 1e-4 ? maal(d, 1 / ver) : [1, 0, 0];
      const los = (1.9 - ver) / 2;
      a.pos = plus(a.pos, maal(n, -los)); b.pos = plus(b.pos, maal(n, los));
      const naar = dot(min(b.vel, a.vel), n);
      if (naar < 0) {
        a.vel = plus(a.vel, maal(n, naar * 0.7)); b.vel = plus(b.vel, maal(n, -naar * 0.7));
        if (naar < -1) for (const x of [a, b]) { x.klaar = false; x.stil = 0; }
      }
    }
    for (const b of lijf) {
      if (!b.klaar) {
        const onder = _onderste(b);
        const plat = keer(b.rot, onder.n)[2] < -0.985;
        b.stil = plat && lengte(b.vel) < 0.9 && lengte(b.spin) < 1.1 ? b.stil + 1 : 0;
        if (b.stil > 10) { b.klaar = true; b.vel = [0, 0, 0]; b.spin = [0, 0, 0]; }
      }
      if (stap % BEELD === 0) b.baan.push({ pos: b.pos.slice(), rot: b.rot });
    }
  }
  return lijf.map((b, i) => _neerleggen(b, stenen[i].waarde));
}

const _onderste = (b) => b.v.kanten.reduce((x, k) => keer(b.rot, k.n)[2] < keer(b.rot, x.n)[2] ? k : x);

// Leg de steen het laatste stukje echt plat, en draai de cijfers naar hun plek.
function _neerleggen(b, waarde) {
  const v = b.v, onder = _onderste(b);
  const n = keer(b.rot, onder.n), as = kruis(n, [0, 0, -1]), s = lengte(as);
  const hoek = Math.atan2(s, -n[2]);
  const richting = s > 1e-6 ? maal(as, 1 / s) : [1, 0, 0];
  const eind = recht(samen(draai(richting, hoek), b.rot));
  const NB = 10 + Math.round(hoek * 14);   // wie nog op een rand staat, kantelt langzamer om
  const basis = b.baan[b.baan.length - 1];
  for (let i = 1; i <= NB; i++) {
    const t = i / NB, e = t * t * (3 - 2 * t);
    b.baan.push({ pos: [basis.pos[0], basis.pos[1], basis.pos[2] + (onder.d - basis.pos[2]) * e],
      rot: samen(draai(richting, hoek * e), b.rot) });
  }
  const boven = v.zijden === 4 ? onder : v.kanten.find(k => dot(k.n, onder.n) < -1 + 1e-6);
  const wil = v.kanten.find(k => k.waarde === waarde);
  // Van alle draaiingen die het goede getal boven leggen: die waarbij het
  // getal het rechtst voor je ligt.
  const rechtop = (S) => {
    if (v.zijden === 4) return 0;
    return keer(eind, keer(S, eenheid(min(v.p[wil.punten[0]], wil.m))))[1];
  };
  const S = draaiingen(v, wil, boven).reduce((x, y) => rechtop(y) > rechtop(x) ? y : x);
  return { v, waarde, baan: b.baan.map(k => ({ pos: k.pos, rot: samen(k.rot, S) })) };
}

// Wat ligt er boven? Alleen voor de toets: gemeten aan de getekende stand.
export function bovenop(steen) {
  const { rot } = steen.baan[steen.baan.length - 1], teken = steen.v.zijden === 4 ? -1 : 1;
  return steen.v.kanten.reduce((x, k) => teken * keer(rot, k.n)[2] > teken * keer(rot, x.n)[2] ? k : x).waarde;
}

// ── Van een worp naar stenen ──
// Een d100 bestaat niet als steen: dat zijn er twee, tientallen en eenheden.
// Geeft null als er een soort bij zit die we niet kunnen tekenen (een d3), want
// een halve worp laten zien klopt niet met het getal.
export function stenenUit(worp) {
  const uit = [];
  for (const w of worp || []) {
    if (w.zijden === 100) {
      const t = Math.floor((w.waarde % 100) / 10), e = w.waarde % 10;
      uit.push({ vorm: 10, waarde: t || 10, tekst: 'tien', weg: w.weg }, { vorm: 10, waarde: e || 10, tekst: 'een', weg: w.weg });
    } else if ([4, 6, 8, 10, 12, 20].includes(w.zijden)) {
      uit.push({ vorm: w.zijden, waarde: w.waarde, weg: w.weg });
    } else return null;
  }
  return uit.length && uit.length <= MAX_STENEN ? uit : null;
}
const _opschrift = (steen, waarde) =>
  steen.tekst === 'tien' ? (waarde === 10 ? '00' : `${waarde}0`) :
  steen.tekst === 'een'  ? String(waarde % 10) : String(waarde);

// ── Kleur ──
// Het schadetype kleurt de steen: van een handvol dobbelstenen zie je zonder
// lezen dat het vuur was.
const KLEUR = {
  gewoon: [118, 24, 30], heal: [38, 104, 62], fire: [186, 62, 14], cold: [62, 122, 168],
  lightning: [54, 78, 178], thunder: [92, 74, 140], acid: [96, 124, 22], poison: [54, 98, 44],
  necrotic: [48, 40, 56], radiant: [198, 150, 40], psychic: [158, 52, 118], force: [112, 50, 158],
};
export function kleurVoor(tekst = '') {
  const t = String(tekst).toLowerCase();
  if (/\bheal(ing|s)?\b/.test(t)) return KLEUR.heal;
  const soort = Object.keys(KLEUR).find(k => k !== 'gewoon' && k !== 'heal' && new RegExp(`\\b${k}\\b`).test(t));
  return KLEUR[soort || 'gewoon'];
}
const _tint = (rgb, f) => `rgb(${rgb.map((c, i) => Math.round(Math.max(0, Math.min(255, f > 1 ? c + ([255, 214, 150][i] - c) * (f - 1) : c * f)))).join(',')})`;

// ── Tekenen ──
const ct = Math.cos(TILT), st = Math.sin(TILT);
// Een punt op tafel naar een punt op het scherm.
function _scherm(p, b) {
  const y = p[1] * ct + p[2] * st, z = p[2] * ct - p[1] * st;
  const s = b.schaal * VER / (VER - z);
  return [b.cx + p[0] * s, b.cy - y * s, s];
}
const LICHT = eenheid([-0.42, 0.5, 1.5]);
const OOG   = eenheid([0, -st, ct]);

function _omtrek(punten) {   // de buitenste punten, voor de schaduw
  const p = punten.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const helft = (rij) => {
    const h = [];
    for (const q of rij) {
      while (h.length > 1) {
        const a = h[h.length - 2], b = h[h.length - 1];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...helft(p), ...helft(p.reverse())];
}
function _pad(c, punten) {
  c.beginPath();
  punten.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
  c.closePath();
}

function _schaduw(c, b, steen, stand) {
  const op = steen.v.p.map(q => {
    const r = plus(keer(stand.rot, q), stand.pos);
    return [r[0] - LICHT[0] / LICHT[2] * r[2], r[1] - LICHT[1] / LICHT[2] * r[2], 0];
  }).map(q => _scherm(q, b));
  const rand = _omtrek(op);
  const hoog = Math.max(0, stand.pos[2] - 1);
  c.fillStyle = '#1a0d04';
  c.strokeStyle = '#1a0d04';
  c.lineJoin = 'round';
  // Zachte rand: veel dunne lagen over elkaar, van breed en licht naar de kern.
  c.globalAlpha = 0.045 / (1 + hoog * 0.3);
  _pad(c, rand);
  for (let i = 0; i < 9; i++) {
    c.fill();
    c.lineWidth = b.schaal * (0.05 + i * 0.085) * (1 + hoog * 0.35);
    c.stroke();
  }
  c.globalAlpha = 1;
}

function _steen(c, b, steen, stand, rgb, vaal) {
  const { v } = steen;
  const punt = v.p.map(q => plus(keer(stand.rot, q), stand.pos));
  const op = punt.map(q => _scherm(q, b));
  const oog = [0, -st * VER, ct * VER];
  c.lineJoin = 'round';
  for (const k of v.kanten) {
    const n = keer(stand.rot, k.n), m = plus(keer(stand.rot, k.m), stand.pos);
    const kijk = eenheid(min(oog, m));
    if (dot(n, kijk) <= 0) continue;
    const vlak = k.punten.map(i => op[i]);
    const licht = Math.max(0, dot(n, LICHT));
    const glans = Math.max(0, dot(n, eenheid(plus(LICHT, kijk)))) ** 22;
    const f = 0.42 + licht * 0.68 + glans * 0.2;
    // Van licht naar donker over één kant: dat maakt van een plat vlak hars.
    const xs = vlak.map(q => q[0]), ys = vlak.map(q => q[1]);
    const g = c.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    g.addColorStop(0, _tint(rgb, f + 0.14));
    g.addColorStop(1, _tint(rgb, f - 0.12));
    _pad(c, vlak);
    c.fillStyle = g;
    c.fill();
    c.lineWidth = Math.max(1, b.schaal * 0.05);
    c.strokeStyle = _tint(rgb, f + 0.26);
    c.stroke();
    c.globalAlpha = 1 - vaal * 0.45;
    _cijfers(c, b, steen, stand, k, n, licht + glans * 0.6);
    c.globalAlpha = 1;
  }
}

// Een getal ligt óp de kant: het canvas krijgt de twee richtingen van dat vlak
// als assen, en dan komt de letter vanzelf schuin te liggen.
function _cijfers(c, b, steen, stand, k, n, licht) {
  const { v } = steen;
  const zet = (tekst, waar, op, maat) => {
    const O = _scherm(plus(waar, stand.pos), b);
    const rechts = kruis(op, n);
    const X = _scherm(plus(plus(waar, maal(rechts, 0.05)), stand.pos), b);
    const Y = _scherm(plus(plus(waar, maal(op, -0.05)), stand.pos), b);
    c.save();
    c.transform((X[0] - O[0]) * 20, (X[1] - O[1]) * 20, (Y[0] - O[0]) * 20, (Y[1] - O[1]) * 20, O[0], O[1]);
    c.scale(maat / 100, maat / 100);
    c.font = '700 100px Cinzel, Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // Gegraveerd: een donkere rand linksboven, het goud eroverheen.
    c.fillStyle = 'rgba(20,6,2,.55)';
    c.fillText(tekst, -4, 1);
    c.fillStyle = `rgb(${Math.round(196 + 50 * Math.min(1, licht))},${Math.round(156 + 60 * Math.min(1, licht))},${Math.round(82 + 70 * Math.min(1, licht))})`;
    c.fillText(tekst, 0, 5);
    if ((tekst === '6' || tekst === '9') && v.zijden > 8) c.fillRect(-26, 48, 52, 8);   // 6 of 9?
    c.restore();
  };
  if (v.zijden === 4) {
    // Bij elke punt het getal van die punt: dat van de kant ertegenover.
    for (const i of k.punten) {
      const w = v.kanten.find(q => !q.punten.includes(i)).waarde;
      const op = min(v.p[i], k.m);
      zet(String(w), keer(stand.rot, plus(k.m, maal(op, 0.46))), keer(stand.rot, eenheid(op)), 0.5);
    }
    return;
  }
  const maat = { 6: 0.92, 8: 0.66, 10: 0.56, 12: 0.56, 20: 0.44 }[v.zijden];
  const op = eenheid(min(v.p[k.punten[0]], k.m));
  const waar = v.zijden === 10 ? plus(k.m, maal(op, -0.12)) : k.m;
  // Op een d6 en een d12 wijst "boven" niet naar een punt maar naar een rand.
  let boven = op;
  if (v.zijden === 6 || v.zijden === 12) {
    const e = midden([v.p[k.punten[0]], v.p[k.punten[1]]]);
    boven = eenheid(min(e, k.m));
  }
  zet(_opschrift(steen, k.waarde), keer(stand.rot, waar), keer(stand.rot, boven), maat);
}

// Een natural 20 spat goud, een 1 trekt een rode kring.
function _uitslagFx(c, b, plek, t, soort) {
  const [x, y] = _scherm(plek, b), r = b.schaal;
  if (t > 1) return;
  const uit = 1 - (1 - t) ** 3;
  c.globalAlpha = 1 - t;
  c.strokeStyle = soort === 'crit' ? '#e8b93c' : '#a3201c';
  c.lineWidth = r * 0.14 * (1 - t) + 1;
  c.beginPath(); c.arc(x, y, r * (1.1 + uit * (soort === 'crit' ? 2.4 : 1)), 0, 7); c.stroke();
  if (soort === 'crit') {
    c.fillStyle = '#f3cf62';
    for (let i = 0; i < 22; i++) {
      const h = i * 2.399, ver = r * (1.1 + uit * (1.6 + (i * 7 % 10) / 4));
      const m = r * 0.09 * (1 + i % 3) * (1 - t);
      c.beginPath(); c.arc(x + Math.cos(h) * ver, y + Math.sin(h) * ver + t * t * r * 1.4, m, 0, 7); c.fill();
    }
  }
  c.globalAlpha = 1;
}

// ── Op het scherm ──
let _loopt = null;
const _stil = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Gooi. `worp` is [{ zijden, waarde, weg }], `bak` het stuk scherm waar ze mogen
 * liggen ({left, top, width, height}). `klaar` komt als ze stilliggen. Geeft
 * false als dit niet in 3D kan; de aanroeper toont de uitslag dan op zijn eigen
 * manier.
 */
export function gooi({ worp, bak, kleur = '', soort = '', klaar = () => {}, houd = null, doek = null }) {
  _loopt?.afmaken();
  const stenen = _stil() ? null : stenenUit(worp);
  if (!stenen || !bak || bak.width < 120 || bak.height < 120) return false;

  // Zo groot als het past: één steen vult de bak niet, twintig wel.
  const ruimte = Math.sqrt(bak.width * bak.height / (stenen.length * 13));
  const schaal = Math.max(13, Math.min(46, ruimte, Math.min(bak.width, bak.height) / 4.4));
  const b = { schaal, cx: bak.left + bak.width / 2, cy: bak.top + bak.height / 2 };
  const half = { x: Math.max(0.3, bak.width / 2 / schaal - 1.25), y: Math.max(0.3, bak.height / 2 / schaal / ct - 1.35) };
  const lijst = simuleer(stenen, half).map((l, i) => ({ ...l, tekst: stenen[i].tekst, weg: stenen[i].weg }));

  const eigen = !doek;
  const canvas = doek || document.createElement('canvas');
  if (eigen) {
    canvas.className = 'dobbel3d';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
  }
  const breed = eigen ? window.innerWidth : canvas.clientWidth, hoog = eigen ? window.innerHeight : canvas.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = breed * dpr; canvas.height = hoog * dpr;
  const c = canvas.getContext('2d');

  const rgb = kleurVoor(kleur);
  const beelden = Math.max(...lijst.map(l => l.baan.length));
  const duur = (beelden - 1) * STAP * BEELD * 1000;
  const na = houd ?? NA, t0 = performance.now();
  const kern = lijst.find(l => !l.weg) || lijst[0];
  let gemeld = false, frame = 0;

  const teken = () => {
    const t = performance.now() - t0;
    const f = Math.min(beelden - 1, t / (STAP * BEELD * 1000));
    const standen = lijst.map(l => {
      const i = Math.min(l.baan.length - 1, Math.floor(f)), j = Math.min(l.baan.length - 1, i + 1), d = f - Math.floor(f);
      return { pos: plus(maal(l.baan[i].pos, 1 - d), maal(l.baan[j].pos, d)), rot: l.baan[d > 0.5 ? j : i].rot };
    });
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, breed, hoog);
    const naT = t - duur;
    lijst.forEach((l, i) => _schaduw(c, b, l, standen[i]));
    lijst.map((_, i) => i).sort((i, j) => standen[j].pos[1] - standen[i].pos[1])
      .forEach(i => {
        // De steen die niet telt verbleekt. Vaal en niet doorzichtig: door een
        // doorzichtige steen zie je zijn eigen schaduw.
        const vaal = lijst[i].weg ? Math.max(0, Math.min(1, naT / 350)) : 0;
        _steen(c, b, lijst[i], standen[i], rgb.map((x, j) => x + ([168, 146, 118][j] - x) * vaal * 0.8), vaal);
      });
    if (soort && naT > 0) _uitslagFx(c, b, kern.baan[kern.baan.length - 1].pos, naT / 900, soort);
    if (t < duur + (Number.isFinite(na) ? na : 1000)) frame = requestAnimationFrame(teken);
  };
  const meld = () => { if (!gemeld) { gemeld = true; klaar(); } };
  // De uitslag hangt aan een timer en niet aan het tekenen: een tabblad op de
  // achtergrond tekent niet, en dan zou het getal nooit komen.
  const timers = [setTimeout(meld, duur)];
  const weg = () => { cancelAnimationFrame(frame); timers.forEach(clearTimeout); if (eigen) canvas.remove(); if (_loopt === zelf) _loopt = null; };
  if (eigen && Number.isFinite(na)) {
    timers.push(setTimeout(() => canvas.classList.add('dobbel3d--weg'), duur + na - 350), setTimeout(weg, duur + na));
  }
  const zelf = _loopt = { afmaken() { weg(); meld(); } };
  teken();
  return true;
}

if (typeof window !== 'undefined') window._dobbel3d = { gooi, ruim: () => _loopt?.afmaken() };
