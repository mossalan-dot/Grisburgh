// ── Wat de worp met de ondergrond doet ──
//
// Gooi je 3d6 fire, dan barst de grond open tot lava waar de stenen neerkomen.
// Elk schadetype heeft hier een eigen regel. `dobbel3d.js` vertelt waar en
// wanneer een steen de tafel raakt; dit bestand tekent eronder en eroverheen.
//
// Twee bouwstenen. Een **vlek**: één keer getekend (duur), en daarna per beeld
// alleen onthuld door zachte stempels die groeien vanaf elke inslag (goedkoop). En
// **deeltjes**, die geen geheugen hebben: waar een vonk is volgt uit de tijd, dus
// er valt niets bij te houden of op te ruimen.

const TAU = Math.PI * 2;
const klem = (x) => Math.max(0, Math.min(1, x));
const reeks = (z) => () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; };
const vel = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

const _zacht = new Map();
function zacht(kleur) {   // een wattenbol in één kleur
  if (!_zacht.has(kleur)) {
    const d = vel(64, 64), c = d.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [p, a] of [[0, 1], [0.35, 0.72], [0.7, 0.2], [1, 0]]) g.addColorStop(p, `rgba(${kleur},${a})`);
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    _zacht.set(kleur, d);
  }
  return _zacht.get(kleur);
}
const bol = (c, kleur, x, y, r, a = 1) => { if (a <= 0 || r <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(zacht(kleur), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
const lijn = (c, punten) => { c.beginPath(); punten.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };

// Een barst of ader: een lijn die onderweg van gedachten verandert en vertakt.
function tak(c, r, x, y, h, stap, n, dik) {
  const p = [[x, y]];
  for (let i = 0; i < n; i++) {
    h += (r() - 0.5) * 0.9; x += Math.cos(h) * stap; y += Math.sin(h) * stap; p.push([x, y]);
    if (n > 3 && r() > 0.62) tak(c, r, x, y, h + (r() > 0.5 ? 0.8 : -0.8), stap * 0.85, n - 3, dik * 0.6);
  }
  lijn(c, p); c.lineWidth = dik; c.stroke();
}
// Zeshoeken over het hele vel; `schud` maakt er onregelmatige schollen van.
function zeshoeken(w, h, maat, schud, r, doe) {
  const punt = new Map(), op = (x, y) => {
    const k = `${Math.round(x / 3)},${Math.round(y / 3)}`;
    if (!punt.has(k)) punt.set(k, [x + (r() - 0.5) * maat * schud, y + (r() - 0.5) * maat * schud]);
    return punt.get(k);
  };
  const dx = maat * Math.sqrt(3), dy = maat * 1.5;
  for (let j = -1; j * dy < h + maat; j++) for (let i = -1; i * dx < w + dx; i++) {
    const x = i * dx + (j % 2 ? dx / 2 : 0), y = j * dy;
    doe(Array.from({ length: 6 }, (_, q) => op(x + Math.sin(q * TAU / 6) * maat, y + Math.cos(q * TAU / 6) * maat)), x, y);
  }
}
const krimp = (p, x, y, f) => p.map(([a, b]) => [x + (a - x) * f, y + (b - y) * f]);

// ── De vlekken ── c is het vel, s de straal van een steen in punten.
const VLEK = {
  lava(c, w, h, s, r) {
    c.fillStyle = '#f0600f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) bol(c, i % 3 ? '255,206,70' : '196,34,6', r() * w, r() * h, s * (0.4 + r()), 0.75);
    c.lineJoin = 'round';
    zeshoeken(w, h, s * 0.62, 0.72, r, (p, x, y) => {
      const t = r(), schol = krimp(p, x, y, 0.74 + t * 0.14);
      lijn(c, schol); c.closePath();
      c.lineWidth = s * 0.1; c.strokeStyle = `rgb(${96 + t * 50},${24 + t * 14},8)`; c.stroke();
      c.fillStyle = `rgb(${34 + t * 26},${14 + t * 9},${10 + t * 5})`; c.fill();
    });
  },
  ijs(c, w, h, s, r) {
    c.fillStyle = 'rgba(176,218,242,.88)'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) bol(c, i % 2 ? '255,255,255' : '96,160,206', r() * w, r() * h, s * (0.6 + r() * 1.2), 0.5);
    c.lineCap = 'round';
    for (let i = 0; i < w * h / (s * s * 2.2); i++) {
      const x = r() * w, y = r() * h, l = s * (0.4 + r() * 0.6), d = r() * TAU;
      c.strokeStyle = `rgba(255,255,255,${0.55 + r() * 0.45})`;
      for (let a = 0; a < 6; a++) {
        const q = d + a * TAU / 6; c.lineWidth = s * 0.035;
        lijn(c, [[x, y], [x + Math.cos(q) * l, y + Math.sin(q) * l]]); c.stroke();
        for (const f of [0.4, 0.62, 0.82]) for (const z of [-0.9, 0.9]) {
          const X = x + Math.cos(q) * l * f, Y = y + Math.sin(q) * l * f, m = l * (1 - f) * 0.6;
          lijn(c, [[X, Y], [X + Math.cos(q + z) * m, Y + Math.sin(q + z) * m]]); c.stroke();
        }
      }
    }
  },
  zuur(c, w, h, s, r) {
    c.fillStyle = 'rgba(126,166,18,.9)'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) bol(c, i % 2 ? '206,232,66' : '58,88,6', r() * w, r() * h, s * (0.3 + r()), 0.6);
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() * h, q = s * (0.06 + r() * 0.2);
      c.beginPath(); c.arc(x, y, q, 0, TAU); c.fillStyle = 'rgba(226,246,120,.35)'; c.fill();
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(238,252,170,.8)'; c.stroke();
    }
  },
  verval(c, w, h, s, r) {
    c.fillStyle = 'rgba(26,18,34,.88)'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) bol(c, i % 2 ? '64,40,84' : '6,4,10', r() * w, r() * h, s * (0.5 + r()), 0.6);
    c.strokeStyle = 'rgba(150,196,116,.5)';
    for (let i = 0; i < w * h / (s * s * 9); i++) tak(c, r, r() * w, r() * h, r() * TAU, s * 0.24, 8, s * 0.05);
  },
  rooster(c, w, h, s, r) {
    c.fillStyle = 'rgba(64,20,110,.42)'; c.fillRect(0, 0, w, h);
    zeshoeken(w, h, s * 0.52, 0, r, (p, x, y) => {
      lijn(c, krimp(p, x, y, 0.9)); c.closePath();
      c.fillStyle = `rgba(176,96,246,${r() * 0.32})`; c.fill();
      c.lineWidth = s * 0.05; c.strokeStyle = 'rgba(226,176,255,.95)'; c.stroke();
    });
  },
  gras(c, w, h, s, r) {
    c.fillStyle = 'rgba(92,148,66,.6)'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) bol(c, i % 2 ? '240,226,130' : '44,104,46', r() * w, r() * h, s * (0.6 + r()), 0.45);
    for (let i = 0; i < w * h / (s * s * 0.55); i++) {
      const x = r() * w, y = r() * h, l = s * (0.16 + r() * 0.24), d = -Math.PI / 2 + (r() - 0.5) * 1.6;
      c.fillStyle = ['#3f7a34', '#5c9a42', '#2f6230', '#86b352'][i % 4];
      c.save(); c.translate(x, y); c.rotate(d); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -l * 0.32, l, 0); c.quadraticCurveTo(l * 0.5, l * 0.32, 0, 0); c.fill(); c.restore();
      if (i % 9) continue;
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * TAU / 5) * s * 0.08, y + Math.sin(k * TAU / 5) * s * 0.08, s * 0.06, 0, TAU); c.fillStyle = '#fff6dc'; c.fill(); }
      c.beginPath(); c.arc(x, y, s * 0.05, 0, TAU); c.fillStyle = '#e8b93c'; c.fill();
    }
  },
  licht(c, w, h, s, r) {
    c.fillStyle = 'rgba(255,226,130,.72)'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) bol(c, '255,250,222', r() * w, r() * h, s * (0.6 + r() * 1.3), 0.6);
  },
  schroei(c, w, h, s, r) {
    c.fillStyle = 'rgba(22,28,66,.76)'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(126,166,255,.6)';
    for (let i = 0; i < w * h / (s * s * 8); i++) tak(c, r, r() * w, r() * h, r() * TAU, s * 0.2, 8, s * 0.04);
  },
};

// ── De deeltjes ── e = { c, t, s, hits, plek, nu }: `hits` zijn de inslagen die
// al geweest zijn, `plek` waar de stenen nu zijn, allebei in schermpunten.
const stijgt = (e, aantal, tempo, doe) => {
  // Uit de vlek omhoog: deeltje i begint bij een inslag en is na `tempo` op.
  for (let i = 0; i < aantal; i++) {
    const h = e.hits[i % Math.max(1, e.hits.length)];
    if (!h) return;
    const f = ((e.t - h.t) / tempo + i * 0.618) % 1, x = Math.sin(i * 78.2) * 1.9, y = Math.cos(i * 41.7) * 1.3;
    if ((e.t - h.t) / tempo > f - 0.001) doe(h.x + x * e.s, h.y + y * e.s, f, i);
  }
};
const kringen = (e, duur, doe) => { for (const h of e.hits) { const f = (e.t - h.t) / duur; if (f < 1) doe(h, f); } };

const DOE = {
  vonken(e) {
    e.c.globalCompositeOperation = 'lighter';
    for (const p of e.plek) bol(e.c, '255,110,20', p.x, p.y + e.s * 0.5, e.s * 1.9, 0.3 + 0.08 * Math.sin(e.t * 9 + p.x));
    stijgt(e, 46, 1.5, (x, y, f, i) => {
      const X = x + Math.sin(f * 7 + i) * e.s * 0.35, Y = y - f * e.s * 3.4;
      bol(e.c, i % 3 ? '255,150,40' : '255,226,130', X, Y, e.s * (0.16 - f * 0.1), (1 - f) * 1.4);
    });
    kringen(e, 0.35, (h, f) => bol(e.c, '255,180,60', h.x, h.y, e.s * (1 + f * 1.6), (1 - f) * 0.8 * h.kracht));
  },
  sneeuw(e) {
    for (const p of e.plek) bol(e.c, '230,246,255', p.x, p.y + e.s * 0.9, e.s * 1.6, 0.26);
    stijgt(e, 40, 2.6, (x, y, f, i) => bol(e.c, '255,255,255', x + Math.sin(f * 5 + i) * e.s * 0.6, y - e.s * 2 + f * e.s * 2.6, e.s * (0.07 + (i % 4) * 0.025), Math.sin(f * Math.PI) * 1.2));
  },
  bliksem(e) {
    const { c, s } = e, p = e.plek, beeld = Math.floor(e.t * 9);
    c.globalCompositeOperation = 'lighter';
    // Hooguit drie keer per seconde een nieuwe schicht, en nooit het hele beeld
    // wit: snel knipperen is voor sommige mensen gevaarlijk.
    const f = (e.t * 2.6) % 1, slag = Math.floor(e.t * 2.6), kr = klem(1 - f * 1.5);
    for (const q of p) bol(c, '110,150,255', q.x, q.y, s * 1.9, 0.24 + kr * 0.25);
    if (!e.hits.length) return;
    const r = reeks(slag * 7919 + 13);
    const van = p[slag % p.length], doelen = p.length > 1 ? [p[(slag + 1) % p.length], p[(slag + 2) % p.length]] : [0, 1, 2].map(() => { const h = r() * TAU; return { x: van.x + Math.cos(h) * s * 3, y: van.y + Math.sin(h) * s * 2.4 }; });
    const tril = reeks(beeld * 31 + 5);
    c.lineJoin = 'round';
    for (const d of doelen) {
      if (d === van) continue;
      const pt = [], n = 11, lang = Math.hypot(d.x - van.x, d.y - van.y) || 1, nx = -(d.y - van.y) / lang, ny = (d.x - van.x) / lang;
      for (let i = 0; i <= n; i++) { const u = i / n, z = (r() - 0.5 + (tril() - 0.5) * 0.4) * Math.min(s, lang * 0.28) * Math.sin(u * Math.PI) * 1.6; pt.push([van.x + (d.x - van.x) * u + nx * z, van.y + (d.y - van.y) * u + ny * z]); }
      for (const [dik, kl, a] of [[s * 0.26, '90,130,255', 0.35], [s * 0.1, '170,200,255', 0.8], [s * 0.04, '255,255,255', 1]]) { lijn(c, pt); c.lineWidth = dik; c.strokeStyle = `rgba(${kl},${a * kr})`; c.stroke(); }
    }
  },
  donder(e) {
    const { c, s } = e;
    kringen(e, 0.9, (h, f) => {
      for (let i = 0; i < 3; i++) {
        const g = klem(f * 1.4 - i * 0.16); if (!g) continue;
        c.beginPath(); c.ellipse(h.x, h.y + s * 0.5, s * (0.8 + g * 3.8), s * (0.7 + g * 3.3), 0, 0, TAU);
        c.lineWidth = s * 0.24 * (1 - g) + 0.6; c.strokeStyle = `rgba(${i ? '122,96,190' : '70,52,120'},${(1 - g) * 0.85 * h.kracht})`; c.stroke();
      }
      for (let i = 0; i < 9; i++) { const q = i * TAU / 9 + h.x, l = s * (0.8 + f * 2); bol(c, '122,104,84', h.x + Math.cos(q) * l, h.y + s * 0.6 + Math.sin(q) * l * 0.8, s * (0.2 + f * 0.4), (1 - f) * 0.4 * h.kracht); }
    });
  },
  bubbels(e) {
    const { c, s } = e;
    stijgt(e, 34, 1.7, (x, y, f, i) => {
      const q = s * (0.08 + (i % 5) * 0.035) * (0.4 + f), Y = y - f * s * (i % 3 ? 0.3 : 1.8);
      if (f > 0.92) { c.beginPath(); c.arc(x, Y, q * 1.6, 0, TAU); c.lineWidth = 1; c.strokeStyle = 'rgba(190,220,70,.6)'; c.stroke(); return; }
      c.beginPath(); c.arc(x, Y, q, 0, TAU); c.fillStyle = 'rgba(176,212,46,.5)'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(240,255,180,.95)'; c.stroke();
      c.beginPath(); c.arc(x - q * 0.35, Y - q * 0.35, q * 0.22, 0, TAU); c.fillStyle = '#fbffe0'; c.fill();
    });
  },
  nevel(e) {
    stijgt(e, 44, 2.2, (x, y, f, i) => bol(e.c, i % 3 ? '84,138,52' : '134,170,70', x + Math.sin(f * 4 + i) * e.s * 1.2, y - f * e.s * 1.4, e.s * (0.9 + f * 1.5), Math.sin(f * Math.PI) * 0.62));
  },
  zielen(e) {
    const { c, s } = e;
    c.lineCap = 'round';
    stijgt(e, 14, 2.4, (x, y, f, i) => {
      const p = []; for (let k = 0; k < 12; k++) p.push([x + Math.sin(f * 6 + k * 0.5 + i) * s * 0.32 * (k / 11), y - f * s * 3.2 + k * s * 0.11]);
      lijn(c, p); c.lineWidth = s * 0.11 * (1 - f) + 0.6; c.strokeStyle = `rgba(${i % 2 ? '120,170,96' : '74,48,98'},${Math.sin(f * Math.PI) * 0.8})`; c.stroke();
    });
  },
  stralen(e) {
    const { c, s } = e;
    e.plek.forEach((p, k) => {
      const aan = klem((e.t - (e.hits[0]?.t ?? 9)) * 1.5);
      for (let i = 0; i < 12; i++) {
        const h = i * TAU / 12 + e.t * 0.25 + k, l = s * (i % 2 ? 2.1 : 3) * aan;
        c.beginPath(); c.moveTo(p.x + Math.cos(h - 0.1) * s * 0.7, p.y + Math.sin(h - 0.1) * s * 0.7); c.lineTo(p.x + Math.cos(h) * l, p.y + Math.sin(h) * l); c.lineTo(p.x + Math.cos(h + 0.1) * s * 0.7, p.y + Math.sin(h + 0.1) * s * 0.7);
        c.fillStyle = 'rgba(255,206,72,.4)'; c.fill();
      }
    });
    stijgt(e, 30, 2, (x, y, f, i) => bol(c, i % 2 ? '255,250,214' : '240,184,50', x, y - f * s * 2.4, s * 0.12, Math.sin(f * Math.PI) * 1.3));
  },
  droom(e) {
    const { c, s } = e;
    e.plek.forEach((p, k) => {
      for (let i = 0; i < 4; i++) {
        const f = (e.t * 0.55 + i / 4) % 1, pt = [];
        if (!e.hits.length) return;
        for (let q = 0; q <= 40; q++) { const h = q * TAU / 40, z = s * (0.7 + f * 2) * (1 + 0.13 * Math.sin(h * 5 + e.t * 5 + i * 2 + k)); pt.push([p.x + Math.cos(h) * z, p.y + s * 0.2 + Math.sin(h) * z * 0.9]); }
        lijn(c, pt); c.closePath(); c.lineWidth = s * 0.13 * (1 - f) + 0.5;
        c.strokeStyle = `rgba(${i % 2 ? '232,84,176' : '134,72,214'},${Math.sin(f * Math.PI) * 0.8})`; c.stroke();
      }
    });
  },
  kracht(e) {
    kringen(e, 0.8, (h, f) => {
      const { c, s } = e, z = s * (0.8 + f * 2.8);
      lijn(c, Array.from({ length: 6 }, (_, i) => [h.x + Math.sin(i * TAU / 6) * z, h.y + s * 0.4 + Math.cos(i * TAU / 6) * z])); c.closePath();
      c.lineWidth = s * 0.16 * (1 - f) + 0.6; c.strokeStyle = `rgba(178,92,246,${(1 - f) * h.kracht})`; c.stroke();
    });
    stijgt(e, 22, 1.8, (x, y, f) => bol(e.c, '214,160,255', x, y - f * e.s * 2.2, e.s * 0.11, Math.sin(f * Math.PI) * 1.2));
  },
  bloei(e) {
    const { c, s } = e;
    for (const p of e.plek) bol(c, '255,236,150', p.x, p.y, s * 2, e.hits.length ? 0.34 + 0.08 * Math.sin(e.t * 4) : 0);
    stijgt(e, 30, 2.4, (x, y, f, i) => {
      const X = x + Math.sin(f * 5 + i) * s * 0.4, Y = y - f * s * 2.8, a = Math.sin(f * Math.PI);
      if (i % 3) return bol(c, '255,232,130', X, Y, s * 0.13, a * 1.3);
      c.save(); c.translate(X, Y); c.rotate(f * 5 + i); c.globalAlpha = a; c.fillStyle = '#6cae4c';
      c.beginPath(); c.moveTo(-s * 0.15, 0); c.quadraticCurveTo(0, -s * 0.12, s * 0.15, 0); c.quadraticCurveTo(0, s * 0.12, -s * 0.15, 0); c.fill(); c.restore();
    });
  },
};

// Wapenschade laat een spoor na in de tafel zelf: barsten, sneden, gaten.
const SPOOR = {
  barst(c, h, s, r, f) { c.strokeStyle = `rgba(48,28,10,${0.75 * h.kracht})`; c.lineCap = 'round'; for (let i = 0; i < 6; i++) tak(c, r, h.x, h.y + s * 0.5, i * TAU / 6 + r(), s * 0.3 * f, 6, s * 0.07); },
  snede(c, h, s, r, f) {
    const d = r() * 1.2 - 0.9, l = s * (1.5 + r()) * f;
    c.save(); c.translate(h.x, h.y + s * 0.4); c.rotate(d);
    for (const [dik, kl] of [[0.17, 'rgba(255,248,226,.9)'], [0.1, 'rgba(58,26,14,.9)']]) { c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -s * dik, l, 0); c.quadraticCurveTo(0, s * dik, -l, 0); c.fillStyle = kl; c.fill(); }
    c.restore();
  },
  gat(c, h, s, r, f) {
    const z = s * 0.17 * f * (0.7 + h.kracht * 0.5);
    c.beginPath(); for (let i = 0; i < 16; i++) { const q = i * TAU / 16, m = z * (i % 2 ? 1 : 2 + r() * 1.8); c[i ? 'lineTo' : 'moveTo'](h.x + Math.cos(q) * m, h.y + s * 0.4 + Math.sin(q) * m); }
    c.closePath(); c.fillStyle = 'rgba(58,32,12,.85)'; c.fill();
  },
};

export const EFFECT = {
  fire:        { vlek: 'lava', boven: 'vonken', groei: 2.5 },
  cold:        { vlek: 'ijs', boven: 'sneeuw', groei: 2.4 },
  lightning:   { vlek: 'schroei', boven: 'bliksem', groei: 1.9 },
  thunder:     { spoor: 'barst', onder: 'donder' },
  acid:        { vlek: 'zuur', onder: 'bubbels', groei: 2 },
  poison:      { onder: 'nevel' },
  necrotic:    { vlek: 'verval', boven: 'zielen', groei: 2.1 },
  radiant:     { vlek: 'licht', onder: 'stralen', groei: 2.4 },
  psychic:     { onder: 'droom' },
  force:       { vlek: 'rooster', onder: 'kracht', groei: 2.2 },
  heal:        { vlek: 'gras', boven: 'bloei', groei: 2.3 },
  bludgeoning: { spoor: 'barst' },
  slashing:    { spoor: 'snede' },
  piercing:    { spoor: 'gat' },
};

// Eén inslag los van de dobbelbak: op het gevechtscanvas, waar het weer of een
// Lair Action een token raakt. Alleen de deeltjes; een vlek vraagt een eigen vel.
export function inslag(soort, c, x, y, s, t, duur = 1.6) {
  const w = EFFECT[String(soort || '').toLowerCase()];
  if (!w || t >= duur) return false;
  const krimp = 1 - klem((t - duur + 0.6) / 0.6);      // doven door te krimpen: `bol` zet zijn eigen alfa
  const e = { c, t, s: s * krimp, plek: [{ x, y }], hits: [{ x, y, t: 0, kracht: 1 }] };
  if (e.s < 0.5) return false;
  for (const n of [w.onder, w.boven]) if (n) { c.save(); DOE[n](e); c.restore(); }
  return true;
}

// `hits`: [{ x, y, t, kracht, steen }] in schermpunten en seconden, op volgorde.
export function maak(soort, { bak, schaal: s, hits, rust }) {
  const w = EFFECT[soort];
  if (!w) return null;
  // Een steen komt van buiten aangerold; wat daar stuitert telt niet mee, anders
  // loopt de lava over de knoppen onder de bak.
  hits = hits.filter(h => h.x > bak.left && h.x < bak.left + bak.width && h.y > bak.top && h.y < bak.top + bak.height - s * 0.8);
  if (!hits.length) return null;
  const RAND = s * 0.5, FIJN = Math.min(1.5, window.devicePixelRatio || 1);
  const L = bak.left - RAND, T = bak.top - RAND, W = bak.width + RAND * 2, H = bak.height + RAND * 2;
  let tekening = null, masker = null, veer = null;
  if (w.vlek) {
    tekening = vel(W * FIJN, H * FIJN); const c = tekening.getContext('2d'); c.scale(FIJN, FIJN);
    VLEK[w.vlek](c, W, H, s, reeks(Math.floor(Math.random() * 1e9)));
    masker = vel(W * FIJN, H * FIJN);
    // De rand van het vel loopt zacht weg, anders zie je een recht afgesneden vlek.
    veer = vel(W / 4, H / 4); const v = veer.getContext('2d'), q = RAND / 4;
    for (let i = 0; i < 10; i++) { v.globalAlpha = 0.24; v.fillRect(q * i / 9, q * i / 9, veer.width - 2 * q * i / 9, veer.height - 2 * q * i / 9); }
  }
  // Stempels: de zwaarste inslagen, en altijd waar een steen blijft liggen.
  const stempels = [...hits.slice().sort((a, b) => b.kracht - a.kracht).slice(0, 22),
    ...rust.map(p => ({ ...p, kracht: 1 }))].map((h, i) => ({ ...h, draai: i * 2.4 }));

  // Van een spoor alleen de zwaarste klappen: twintig barsten is een struik.
  const sporen = w.spoor ? hits.slice().sort((a, b) => b.kracht - a.kracht).slice(0, w.spoor === 'barst' ? 5 : 10) : [];

  const uitgegroeid = Math.max(0, ...stempels.map(h => h.t)) + 1.6;
  let af = false;   // de vlek is klaar: niet elk beeld opnieuw stempelen

  const zet = (naam, c, e) => { if (!naam) return; c.save(); DOE[naam]({ ...e, c }); c.restore(); };
  const stand = (t, plek) => ({ t, s, plek, hits: hits.filter(h => h.t <= t) });
  return {
    onder(c, t, plek) {
      const e = stand(t, plek);
      if (tekening && !af) {
        af = t > uitgegroeid;
        const m = masker.getContext('2d');
        m.setTransform(FIJN, 0, 0, FIJN, 0, 0);
        m.globalCompositeOperation = 'source-over';
        m.clearRect(0, 0, W, H);
        for (const h of stempels) {
          if (h.t > t) continue;
          const r = s * w.groei * (0.45 + 0.65 * h.kracht) * (1 - Math.exp(-(t - h.t) * 3.4));
          for (let i = 0; i < 4; i++) { const q = h.draai + i * TAU / 4; bol(m, '0,0,0', h.x - L + Math.cos(q) * r * 0.36, h.y - T + s * 0.4 + Math.sin(q) * r * 0.3, r * (0.7 + (i % 3) * 0.13)); }
        }
        m.globalCompositeOperation = 'source-in'; m.drawImage(tekening, 0, 0, W, H);
        m.globalCompositeOperation = 'destination-in'; m.drawImage(veer, 0, 0, W, H);
      }
      if (tekening) c.drawImage(masker, L, T, W, H);
      c.save();
      c.beginPath(); c.rect(L, T, W, H); c.clip();
      for (const [i, h] of sporen.entries()) {
        if (h.t > t) continue;
        SPOOR[w.spoor](c, h, s, reeks(i * 7919 + 101), klem((t - h.t) * 9));
      }
      c.restore();   // alleen een barst of snede stopt bij de rand; een wolk drijft uit
      zet(w.onder, c, e);
    },
    boven(c, t, plek) { zet(w.boven, c, stand(t, plek)); },
  };
}

if (typeof window !== 'undefined') window._dobbelEffect = { maak, EFFECT };
