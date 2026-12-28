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
      binnen: false, stil: 0, klaar: false, baan: [], hits: [] };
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
        // Een echte klap onthouden we: daar begint straks het effect.
        const vorige = b.hits[b.hits.length - 1];
        if (snel[2] < -2.5 && (!vorige || stap * STAP - vorige.t > 0.07)) b.hits.push({ t: stap * STAP, pos: [b.pos[0], b.pos[1], 0], kracht: Math.min(1, -snel[2] / 11) });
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
  return { v, waarde, hits: b.hits, baan: b.baan.map(k => ({ pos: k.pos, rot: samen(k.rot, S) })) };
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
// Welk schadetype staat er in deze tekst? Het eerste dat genoemd wordt telt. Alleen
// hele woorden: *Firearms* is geen vuur.
const SCHADE = {
  heal: 'heal|heals|healing|genezing', fire: 'fire|vuur', cold: 'cold|kou', lightning: 'lightning|bliksem', thunder: 'thunder|donder',
  acid: 'acid|zuur', poison: 'poison|gif', necrotic: 'necrotic', radiant: 'radiant', psychic: 'psychic', force: 'force',
  bludgeoning: 'bludgeoning', slashing: 'slashing', piercing: 'piercing',
};
export function schadeVoor(tekst = '') {
  let beste = '', waar = Infinity;
  for (const [soort, woorden] of Object.entries(SCHADE)) {
    const i = String(tekst).search(new RegExp(`\\b(${woorden})\\b`, 'i'));
    if (i >= 0 && i < waar) { waar = i; beste = soort; }
  }
  return beste;
}
export const kleurVoor = (tekst) => KLEUR[schadeVoor(tekst)] || KLEUR.gewoon;

// ── Stijl ──
// Per class een eigen steen: de kleur van het materiaal (`rgb`, en `rgb2` als
// hij verloopt), de inkt van de cijfers, de rand, en een patroon met zijn lijn.
// Een eigen class van de campagne staat hier niet in en krijgt de gewone steen.
export const STIJLEN = {
  gewoon:    { naam: 'Robijn',    rgb: [118, 24, 30],   inkt: [240, 206, 132] },
  been:      { naam: 'Been',      rgb: [214, 196, 158], inkt: [58, 34, 14],    patroon: 'nerf',    lijn: 'rgba(120,84,40,.28)' },
  barbarian: { naam: 'Barbarian', rgb: [132, 52, 28],   inkt: [252, 232, 200], patroon: 'klauw',   lijn: 'rgba(40,8,2,.62)' },
  bard:      { naam: 'Bard',      rgb: [122, 42, 104],  inkt: [255, 222, 140], patroon: 'balk',    lijn: 'rgba(255,214,130,.5)' },
  cleric:    { naam: 'Cleric',    rgb: [222, 210, 180], inkt: [110, 58, 6],    patroon: 'stralen', lijn: 'rgba(206,146,20,.62)', rand: [212, 160, 44] },
  druid:     { naam: 'Druid',     rgb: [62, 88, 40],    inkt: [240, 234, 190], patroon: 'nerf',    lijn: 'rgba(20,34,8,.6)' },
  fighter:   { naam: 'Fighter',   rgb: [112, 120, 130], inkt: [250, 250, 246], patroon: 'hamer',   lijn: 'rgba(24,30,40,.42)', rand: [168, 178, 190] },
  monk:      { naam: 'Monk',      rgb: [40, 110, 104],  inkt: [250, 246, 228], patroon: 'kring',   lijn: 'rgba(6,34,34,.6)' },
  paladin:   { naam: 'Paladin',   rgb: [44, 78, 138],   inkt: [255, 228, 150], patroon: 'lijst',   lijn: 'rgba(244,200,92,.9)', rand: [206, 164, 70] },
  ranger:    { naam: 'Ranger',    rgb: [112, 76, 42],   inkt: [246, 228, 184], patroon: 'stiksel', lijn: 'rgba(240,214,160,.75)' },
  rogue:     { naam: 'Rogue',     rgb: [44, 42, 54],    inkt: [236, 226, 226], patroon: 'snede',   lijn: 'rgba(196,30,46,.9)' },
  sorcerer:  { naam: 'Sorcerer',  rgb: [196, 62, 26],   rgb2: [110, 24, 120],  inkt: [255, 240, 190], patroon: 'vlam', lijn: 'rgba(255,206,90,.5)' },
  warlock:   { naam: 'Warlock',   rgb: [52, 26, 76],    inkt: [176, 255, 150], patroon: 'oog',     lijn: 'rgba(122,226,104,.5)' },
  wizard:    { naam: 'Wizard',    rgb: [28, 46, 104],   inkt: [232, 238, 255], patroon: 'sterren', lijn: 'rgba(214,226,255,.72)' },
  artificer: { naam: 'Artificer', rgb: [154, 100, 44],  inkt: [255, 246, 214], patroon: 'tandwiel', lijn: 'rgba(58,28,6,.55)', rand: [214, 160, 86] },
  'blood hunter': { naam: 'Blood Hunter', rgb: [38, 20, 24], inkt: [244, 214, 204], patroon: 'aders', lijn: 'rgba(206,26,30,.85)' },
};
// De subclasses (dobbel-subklassen.js) komen erbij als `warlock/hexblade`, met de
// rand van hun class.
const _hex = (h) => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
for (const [klasse, rij] of Object.entries(globalThis._dobbelSub?.SUB || {})) for (const [sleutel, [rgb, inkt, patroon, lijn, rgb2]] of Object.entries(rij)) {
  const k = STIJLEN[klasse], naam = sleutel.split('|')[0];
  STIJLEN[`${klasse}/${naam.toLowerCase()}`] = { naam, klasse, rgb: _hex(rgb), rgb2: rgb2 && _hex(rgb2), inkt: _hex(inkt), patroon,
    lijn: `rgba(${_hex(lijn).join(',')},.58)`, rand: k.rand || k.rgb.map(x => Math.round(x + (255 - x) * 0.28)) };
}
export function stijlVoor(klasse, sub = '') {
  const k = String(klasse || '').trim().toLowerCase();
  const s = STIJLEN[k] && globalThis._dobbelSub?.zoekSub(k, sub);
  return s ? `${k}/${s.split('|')[0].toLowerCase()}` : STIJLEN[k] ? k : 'gewoon';
}
const _stijl = (id) => STIJLEN[String(id || '').trim().toLowerCase()] || STIJLEN.gewoon;

// Kleurt het schadetype de steen, dan blijft het patroon van je class staan maar
// worden inkt en lijn goud: de inkt hoort bij het eigen materiaal, en donkere
// cijfers op een groene steen kun je niet lezen.
export function verf(stijl, kleur = '') {
  const s = _stijl(stijl), rgb = kleurVoor(kleur);
  if (rgb === KLEUR.gewoon) return s;
  return { ...s, rgb, rgb2: null, rand: null, inkt: [252, 224, 156], lijn: 'rgba(255,226,160,.42)' };
}

// Een patroon is een tekening op het vlak zelf, in honderdsten van de straal, met
// het getal in het midden. `vul` zegt of het een vorm is of een lijn. Elk vlak
// krijgt zijn eigen variant, anders zie je aan twintig kanten hetzelfde krasje.
const _ster = (p, x, y, r) => {
  p.moveTo(x, y - r);
  for (const [a, b] of [[r, 0], [0, r], [-r, 0], [0, -r]]) p.quadraticCurveTo(x, y, x + a, y + b);
};
const PATROON = {
  klauw: { vul: true, teken(p, r) {
    for (const d of [-44, -6, 32]) {
      const x = d + r() * 8, l = 62 + r() * 22;
      p.moveTo(x + 26, -l); p.quadraticCurveTo(x + 15, 6, x - 30, l); p.quadraticCurveTo(x - 7, -4, x + 26, -l);
    }
  } },
  balk: { dik: 2.8, teken(p, r) {
    const f = r() * 6;
    for (let i = -2; i <= 2; i++) { p.moveTo(-110, i * 13); for (let x = -110; x <= 110; x += 10) p.lineTo(x, i * 13 + Math.sin(x / 26 + f) * 13); }
    for (let i = 0; i < 4; i++) { const x = (i < 2 ? -1 : 1) * (40 + r() * 34), y = Math.sin(x / 26 + f) * 13 + (r() - 0.5) * 40; p.moveTo(x + 5, y); p.ellipse(x, y, 5, 3.6, -0.4, 0, 7); p.moveTo(x + 5, y); p.lineTo(x + 5, y - 24); }
  } },
  stralen: { vul: true, teken(p) {
    for (let i = 0; i < 16; i++) {
      const h = i * Math.PI / 8, l = i % 2 ? 72 : 110, b = 0.075;
      p.moveTo(Math.cos(h - b) * 36, Math.sin(h - b) * 36); p.lineTo(Math.cos(h) * l, Math.sin(h) * l); p.lineTo(Math.cos(h + b) * 36, Math.sin(h + b) * 36);
    }
  } },
  nerf: { dik: 3.2, teken(p, r) {
    const cx = -50 + r() * 100, cy = -70 + r() * 30, f = r() * 6;
    for (let k = 1; k < 13; k++) for (let i = 0; i <= 40; i++) {
      const h = i * Math.PI / 20, q = k * 15 * (1 + 0.09 * Math.sin(3 * h + f) + 0.05 * Math.sin(5 * h + k * 0.5));
      p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(h) * q * 0.72, cy + Math.sin(h) * q * 1.3);
    }
  } },
  hamer: { dik: 4, teken(p, r) {
    for (let i = 0; i < 26; i++) { const x = r() * 200 - 100, y = r() * 200 - 100, q = 9 + r() * 10; p.moveTo(x + Math.cos(2.6) * q, y + Math.sin(2.6) * q); p.arc(x, y, q, 2.6, 5.4); }
  } },
  kring: { vul: true, teken(p, r) {
    // Eén penseelstreek: dik waar de kwast landt, dun waar hij loslaat.
    const van = r() * 6, buiten = [], binnen = [];
    for (let i = 0; i <= 40; i++) { const h = van + i / 40 * 5.7, d = 11 * (1 - i / 40) ** 0.7 + 0.8; buiten.push([Math.cos(h) * (43 + d), Math.sin(h) * (43 + d)]); binnen.unshift([Math.cos(h) * (43 - d), Math.sin(h) * (43 - d)]); }
    [...buiten, ...binnen].forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
  } },
  lijst: { dik: 4.5, rondom: 0.8 },
  stiksel: { dik: 4, rondom: 0.8, streep: [9, 6] },
  snede: { vul: true, teken(p, r) {
    const y = 26 + r() * 14;
    p.moveTo(-110, y + 34); p.quadraticCurveTo(0, y + 6, 110, y - 52); p.quadraticCurveTo(4, y + 14, -110, y + 34);
    p.moveTo(-60, -y - 18); p.quadraticCurveTo(0, -y - 20, 60, -y - 44); p.quadraticCurveTo(4, -y - 16, -60, -y - 18);
  } },
  vlam: { vul: true, teken(p, r) {
    for (let i = 0; i < 9; i++) {
      const x = -96 + i * 24 + r() * 8, h = 46 + r() * 46, z = (r() - 0.5) * 34;
      p.moveTo(x - 13, 110); p.bezierCurveTo(x - 20, 70, x + z, 60, x + z * 0.5, 110 - h - 24); p.bezierCurveTo(x + z + 12, 66, x + 18, 76, x + 9, 110);
    }
  } },
  oog: { dik: 4, teken(p, r) {
    p.moveTo(-64, 0); p.quadraticCurveTo(0, -62, 64, 0); p.quadraticCurveTo(0, 62, -64, 0);
    p.moveTo(33, 0); p.arc(0, 0, 33, 0, 7);
    for (let i = 0; i < 12; i++) { const h = i * Math.PI / 6 + 0.26, z = r() - 0.5; p.moveTo(Math.cos(h) * 46, Math.sin(h) * 46); p.quadraticCurveTo(Math.cos(h + z) * 66, Math.sin(h + z) * 66, Math.cos(h) * 100, Math.sin(h) * 100); }
  } },
  sterren: { vul: true, teken(p, r) {
    for (let i = 0; i < 15; i++) { const h = i * 2.4 + r(), q = 34 + (i / 15) * 62; _ster(p, Math.cos(h) * q, Math.sin(h) * q, i % 4 ? 3.4 + r() * 3 : 11); }
  } },
  tandwiel: { dik: 6, teken(p) {
    for (let i = 0; i <= 40; i++) { const h = (i + 0.5) * Math.PI / 20, q = i % 4 < 2 ? 54 : 44; p[i ? 'lineTo' : 'moveTo'](Math.cos(h) * q, Math.sin(h) * q); }
    for (let i = 0; i < 10; i++) { const h = i * Math.PI / 5, x = Math.cos(h) * 76, y = Math.sin(h) * 76; p.moveTo(x + 4, y); p.arc(x, y, 4, 0, 7); }
  } },
  aders: { dik: 3.4, teken(p, r) {
    const tak = (x, y, h, n) => {
      p.moveTo(x, y);
      for (let i = 0; i < n; i++) { h += (r() - 0.5) * 1.1; x += Math.cos(h) * 13; y += Math.sin(h) * 13; p.lineTo(x, y); if (n > 3 && r() > 0.6) { tak(x, y, h + (r() > 0.5 ? 0.8 : -0.8), n - 3); p.moveTo(x, y); } }
    };
    for (let i = 0; i < 6; i++) { const h = i * Math.PI / 3 + r() * 0.6; tak(Math.cos(h) * 100, Math.sin(h) * 100, h + Math.PI, 7); }
  } },
};
Object.assign(PATROON, globalThis._dobbelSub?.PATROON);
const _paden = new Map();
function _patroonPad(naam, nr) {
  const sleutel = `${naam}:${nr % 6}`;
  if (!_paden.has(sleutel)) {
    let z = 97 + (nr % 6) * 7919;
    const p = new Path2D();
    PATROON[naam].teken(p, () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; });
    _paden.set(sleutel, p);
  }
  return _paden.get(sleutel);
}

const _tint = (rgb, f) => `rgb(${rgb.map((c, i) => Math.round(Math.max(0, Math.min(255, f > 1 ? c + ([255, 214, 150][i] - c) * (f - 1) * (0.35 + 0.65 * Math.max(...rgb) / 255) : c * f)))).join(',')})`;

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

// Legt het canvas óp een vlak: `waar` is het midden, `op` wat daar boven heet. Een
// eenheid is daarna een honderdste van de straal van de steen.
function _opVlak(c, b, stand, waar, op, n) {
  const O = _scherm(plus(waar, stand.pos), b);
  const X = _scherm(plus(plus(waar, maal(kruis(op, n), 0.05)), stand.pos), b);
  const Y = _scherm(plus(plus(waar, maal(op, -0.05)), stand.pos), b);
  c.transform((X[0] - O[0]) * 20, (X[1] - O[1]) * 20, (Y[0] - O[0]) * 20, (Y[1] - O[1]) * 20, O[0], O[1]);
  c.scale(0.01, 0.01);
}

// Wat op een kant "boven" is. Bij een d6 en een d12 wijst dat naar een rand en
// niet naar een punt.
function _bovenVan(v, k) {
  const doel = v.zijden === 6 || v.zijden === 12 ? midden([v.p[k.punten[0]], v.p[k.punten[1]]]) : v.p[k.punten[0]];
  return eenheid(min(doel, k.m));
}

function _patroon(c, b, steen, stand, k, n, stijl, vlak) {
  const pat = PATROON[stijl.patroon];
  if (!pat) return;
  const { v } = steen, op = _bovenVan(v, k);
  c.save();
  _pad(c, vlak);
  c.clip();
  _opVlak(c, b, stand, keer(stand.rot, k.m), keer(stand.rot, op), n);
  c.fillStyle = c.strokeStyle = stijl.lijn;
  // Een kant van een d20 is maar half zo ruim als die van een d6: het patroon
  // krimpt mee met de cirkel die in het vlak past, anders valt het buiten beeld.
  const ruim = v.krap ??= Math.min(...k.punten.map((i, j) => {
    const e = midden([v.p[i], v.p[k.punten[(j + 1) % k.punten.length]]]);
    return lengte(min(e, k.m));
  })) / 0.55;
  c.lineWidth = (pat.dik || 1) * (pat.rondom ? Math.sqrt(ruim) : 1);
  if (pat.rondom) {
    const rechts = kruis(op, k.n);
    c.setLineDash(pat.streep || []);
    _pad(c, k.punten.map(i => { const q = min(v.p[i], k.m); return [dot(q, rechts) * 100 * pat.rondom, -dot(q, op) * 100 * pat.rondom]; }));
    c.stroke();
  } else { c.scale(ruim, ruim); const pad = _patroonPad(stijl.patroon, k.waarde); if (pat.vul) c.fill(pad, pat.evenodd ? 'evenodd' : 'nonzero'); else c.stroke(pad); }
  c.restore();
}

function _steen(c, b, steen, stand, stijl, vaal) {
  const flets = (kleur) => kleur && kleur.map((x, j) => x + ([168, 146, 118][j] - x) * vaal * 0.8);
  const rgb = flets(stijl.rgb), rgb2 = flets(stijl.rgb2) || rgb, rand = flets(stijl.rand) || rgb;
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
    g.addColorStop(1, _tint(rgb2, f - 0.12));
    _pad(c, vlak);
    c.fillStyle = g;
    c.fill();
    c.globalAlpha = 1 - vaal * 0.45;
    _patroon(c, b, steen, stand, k, n, stijl, vlak);
    c.globalAlpha = 1;
    _pad(c, vlak);
    c.lineWidth = Math.max(1, b.schaal * 0.05);
    c.strokeStyle = _tint(rand, f + 0.26);
    c.stroke();
    c.globalAlpha = 1 - vaal * 0.45;
    _cijfers(c, b, steen, stand, k, n, licht + glans * 0.6, stijl);
    c.globalAlpha = 1;
  }
}

// Een getal ligt óp de kant: het canvas krijgt de twee richtingen van dat vlak
// als assen, en dan komt de letter vanzelf schuin te liggen.
function _cijfers(c, b, steen, stand, k, n, licht, stijl) {
  const [ir, ig, ib] = stijl.inkt, donker = ir + ig + ib < 380;
  const { v } = steen;
  const zet = (tekst, waar, op, maat) => {
    c.save();
    _opVlak(c, b, stand, waar, op, n);
    c.scale(maat, maat);
    c.font = '700 100px Cinzel, Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // Gegraveerd: een rand linksboven, de inkt eroverheen. De rand houdt ook het
    // patroon weg van het getal.
    c.lineJoin = 'round';
    c.lineWidth = 14;
    c.strokeStyle = _tint(stijl.rgb, 0.4 + licht * 0.6);
    if (stijl.patroon) { c.globalAlpha *= 0.6; c.strokeText(tekst, 0, 5); c.globalAlpha /= 0.6; }
    c.fillStyle = donker ? 'rgba(255,250,230,.6)' : 'rgba(20,6,2,.55)';
    c.fillText(tekst, -4, 1);
    const sterk = donker ? 1 : 0.8 + 0.2 * Math.min(1, licht);
    c.fillStyle = `rgb(${stijl.inkt.map(x => Math.round(x * sterk)).join(',')})`;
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
  const boven = _bovenVan(v, k);
  const waar = v.zijden === 10 ? plus(k.m, maal(boven, -0.12)) : k.m;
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

// Eén d20 die stil ligt, met de 20 naar je toe: het staaltje in de kiezer.
export function portret(canvas, stijl, maat = canvas.clientWidth || 52) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.height = maat * dpr;
  const c = canvas.getContext('2d'), v = vorm(20), k = v.kanten.find(q => q.waarde === 20), op = _bovenVan(v, k);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  _steen(c, { schaal: maat * 0.44, cx: maat / 2, cy: maat / 2 }, { v }, { pos: [0, 0, 0], rot: [kruis(op, k.n), op, k.n] }, _stijl(stijl), 0);
}

// ── Welke stenen gooi jij? ──
// Je eigen class, tenzij je zelf iets koos. Het is smaak van wie kijkt, dus het
// staat in deze browser en niet bij de campagne. De class onthouden we ook, want
// wie op een ander scherm herlaadt heeft zijn blad nog niet opgehaald.
const _lees = (s) => { try { return localStorage.getItem(s); } catch { return null; } };
let _wie = '';
export function eigenStijl() {
  return stijlVoor(...String(_lees(`dobbelKlasse:${_wie}`) || '').split('/'));
}
export function wie(id, klasse, sub = '') {
  _wie = id || '';
  try { if (klasse) localStorage.setItem(`dobbelKlasse:${_wie}`, `${klasse}/${sub}`); } catch { /* privémodus */ }
}
export function keuze() {
  const eigen = _lees(`dobbelStijl:${_wie}`);
  return STIJLEN[eigen] ? eigen : eigenStijl();
}
export function kies(id) {
  try {
    // Kies je de steen van je eigen class, dan volg je die weer: verander je van
    // class, dan veranderen je stenen mee.
    if (id === eigenStijl()) localStorage.removeItem(`dobbelStijl:${_wie}`);
    else if (STIJLEN[id]) localStorage.setItem(`dobbelStijl:${_wie}`, id);
  } catch { /* privémodus: dan blijft het je class */ }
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
export function gooi({ worp, bak, stijl = keuze(), kleur = '', soort = '', klaar = () => {}, houd = null, doek = null }) {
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

  const uiterlijk = verf(stijl, kleur);
  const beelden = Math.max(...lijst.map(l => l.baan.length));
  const duur = (beelden - 1) * STAP * BEELD * 1000;
  // Wat er met de ondergrond gebeurt (dobbel-effect.js), als er een schadetype is.
  const plat = (p) => { const [x, y] = _scherm(p, b); return { x, y }; };
  const effect = window._dobbelEffect?.maak(schadeVoor(kleur), { bak, schaal,
    hits: lijst.flatMap(l => l.hits.map(h => ({ ...plat(h.pos), t: h.t, kracht: h.kracht }))).sort((p, q) => p.t - q.t),
    rust: lijst.map(l => ({ ...plat(l.baan[l.baan.length - 1].pos), t: l.hits[l.hits.length - 1]?.t ?? 0.5 })) });
  const na = houd ?? (effect ? NA + 900 : NA), t0 = performance.now();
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
    const plek = effect && standen.map(q => plat(q.pos));
    effect?.onder(c, t / 1000, plek);
    lijst.forEach((l, i) => _schaduw(c, b, l, standen[i]));
    lijst.map((_, i) => i).sort((i, j) => standen[j].pos[1] - standen[i].pos[1])
      .forEach(i => {
        // De steen die niet telt verbleekt. Vaal en niet doorzichtig: door een
        // doorzichtige steen zie je zijn eigen schaduw.
        const vaal = lijst[i].weg ? Math.max(0, Math.min(1, naT / 350)) : 0;
        _steen(c, b, lijst[i], standen[i], uiterlijk, vaal);
      });
    effect?.boven(c, t / 1000, plek);
    if (soort && naT > 0) _uitslagFx(c, b, kern.baan[kern.baan.length - 1].pos, naT / 900, soort);
    if (t < duur + (Number.isFinite(na) ? na : effect ? 9000 : 1000)) frame = requestAnimationFrame(teken);
  };
  const meld = () => { if (!gemeld) { gemeld = true; klaar(); } };
  // De uitslag hangt aan een timer en niet aan het tekenen: een tabblad op de
  // achtergrond tekent niet, en dan zou het getal nooit komen.
  const timers = [setTimeout(meld, duur)];
  // Elke tik hoort bij een echte botsing uit de worp hierboven. Bij een hand vol
  // stenen alleen de hardste, anders wordt het geruis.
  const tikken = lijst.flatMap(l => l.hits).sort((p, q) => q.kracht - p.kracht).slice(0, 36);
  for (const h of tikken) timers.push(setTimeout(() => globalThis._hoor?.('dobbel', { kracht: h.kracht }), h.t * 1000));
  const stof = globalThis._schadeKlank?.(schadeVoor(kleur));
  if (stof && tikken.length) timers.push(setTimeout(() => globalThis._hoor?.(stof), Math.min(...tikken.map(h => h.t)) * 1000 + 60));
  const weg = () => { cancelAnimationFrame(frame); timers.forEach(clearTimeout); if (eigen) canvas.remove(); if (_loopt === zelf) _loopt = null; };
  if (eigen && Number.isFinite(na)) {
    timers.push(setTimeout(() => canvas.classList.add('dobbel3d--weg'), duur + na - 350), setTimeout(weg, duur + na));
  }
  const zelf = _loopt = { afmaken() { weg(); meld(); } };
  teken();
  return true;
}

if (typeof window !== 'undefined') window._dobbel3d = { PATROON, gooi, ruim: () => _loopt?.afmaken(), STIJLEN, portret, wie, kies, keuze, eigenStijl };
