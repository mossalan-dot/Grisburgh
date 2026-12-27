// ════════════════════════════════════════════════════════════════════════════
//  HOE DE WERKBANK KLINKT
// ════════════════════════════════════════════════════════════════════════════
// Alles wordt ter plekke gemaakt, zonder geluidsbestand. Een aangeslagen
// voorwerp is een handvol tonen tegelijk die uitsterven. Welke tonen dat zijn en
// hoe lang ze naklinken, is wat je oor "messing" of "hout" noemt: dat is `MAT`.
// Elk volgend onderdeel klinkt een trede hoger op een toonladder, dus een
// voorwerp speelt zichzelf in elkaar en de klap aan het eind is het slotakkoord.

// f: grondtoon, boven: de tonen erboven (als veelvoud), duur: naklank in
// seconden, slag: hoe helder de tik zelf is, hard: hoe sterk die tik is.
export const MAT = {
  staal:   { f: 587, boven: [1, 2.76, 5.4],     duur: .85, slag: 4200, hard: .16 },
  messing: { f: 392, boven: [1, 2, 3.01, 4.17], duur: 1.1, slag: 3000, hard: .12 },
  koper:   { f: 294, boven: [1, 2.41, 3.9],     duur: .6,  slag: 2200, hard: .16 },
  goud:    { f: 784, boven: [1, 2.7, 5.2],      duur: 1.5, slag: 5200, hard: .06 },
  kristal: { f: 1175, boven: [1, 2.32, 4.25],   duur: 1.7, slag: 6500, hard: .04 },
  glas:    { f: 988, boven: [1, 2.6, 4.6],      duur: .75, slag: 5600, hard: .09 },
  hout:    { f: 330, boven: [1, 2.57, 4.6],     duur: .2,  slag: 1100, hard: 1.3 },
  leer:    { f: 185, boven: [1, 1.6],           duur: .18, slag: 620,  hard: 1.9 },
  touw:    { f: 208, boven: [1],                duur: .14, slag: 1500, hard: 1.7 },
  stof:    { f: 165, boven: [1],                duur: .15, slag: 800,  hard: 1.9 },
  huid:    { f: 117, boven: [1, 1.5],           duur: .2,  slag: 420,  hard: 2.2 },
};
// Vijf tonen die onderling nooit wringen, dus elke volgorde van onderdelen klinkt.
const LADDER = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
const trede = (i) => LADDER[i % 5] * 2 ** Math.floor(i / 5);

let _ruisBuf = null;
function _ruis(c) {
  if (_ruisBuf?.sampleRate !== c.sampleRate) {
    _ruisBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = _ruisBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return _ruisBuf;
}
/** Een toon die aanzwelt en wegsterft. */
export function toon(c, uit, { f, naar, vorm = 'sine', op = 0, in: inz = .003, duur = .3, vol = .1 }) {
  const t = c.currentTime + op, o = c.createOscillator(), g = c.createGain();
  o.type = vorm; o.frequency.setValueAtTime(f, t); if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + duur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + inz); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
  o.connect(g).connect(uit); o.start(t); o.stop(t + duur + .02);
}
/** Ruis door een filter: stoom, papier, de tik van een aanslag. */
export function vlaag(c, uit, { f, naar, soort = 'bandpass', q = .8, op = 0, in: inz = .003, duur = .1, vol = .1 }) {
  const t = c.currentTime + op, b = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain();
  b.buffer = _ruis(c); w.type = soort; w.Q.value = q; w.frequency.setValueAtTime(f, t); if (naar) w.frequency.exponentialRampToValueAtTime(naar, t + duur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + inz); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
  b.connect(w).connect(g).connect(uit); b.start(t, Math.random()); b.stop(t + duur + .02);
}
export const slag = (c, u, mat, hoog = 1, vol = .16, op = 0) => {
  const m = MAT[mat] || MAT.messing;
  m.boven.forEach((k, i) => toon(c, u, { f: m.f * hoog * k, op, duur: m.duur / (1 + i * .7), vol: vol / (1 + i * 1.3) }));
  vlaag(c, u, { f: m.slag, op, duur: .035, vol: m.hard * vol * 4 });
};
const palletje = (c, u, op = 0, vol = .05, f = 2600) => { vlaag(c, u, { f, q: 5, op, duur: .022, vol: vol * 3 }); toon(c, u, { f: f / 2.4, vorm: 'triangle', op, duur: .03, vol }); };

/** De recepten. `i` is het hoeveelste onderdeel, `mat` waar het van is. */
export const KLANKEN = {
  papier: (c, u) => { for (let i = 0; i < 6; i++) vlaag(c, u, { f: 1500 + i * 420, q: .7, op: i * .085 + (i % 2) * .02, in: .03, duur: .13, vol: .15 - i * .012 }); },
  los:    (c, u, { mat }) => { palletje(c, u, 0, .07, 1900); slag(c, u, mat, .5, .05); },
  deel:   (c, u, { mat, i = 0 }) => slag(c, u, mat, trede(i)),
  tandwiel: (c, u, { i = 0 }) => palletje(c, u, 0, .06, i % 2 ? 2100 : 2700),
  // Hoe zeldzamer, hoe voller het slotakkoord; vanaf Rare rinkelt er goud achteraan.
  klap:   (c, u, { rang = 0 }) => {
    toon(c, u, { f: 130, naar: 44, duur: .42, vol: .42 }); vlaag(c, u, { f: 900, soort: 'lowpass', duur: .09, vol: .3 });
    [1, 1.5, 2, 2.5, 3, 4, 5].slice(0, 3 + rang).forEach((k, i) => slag(c, u, 'messing', k, .075, .03 + i * .045));
    if (rang > 1) [1, 1.25, 1.5, 2, 2.5, 3].slice(0, 2 + rang).forEach((k, i) => slag(c, u, i % 2 ? 'kristal' : 'goud', k, .05, .34 + i * .085));
    vlaag(c, u, { f: 3200, naar: 6500, soort: 'highpass', op: .12, in: .06, duur: 1.1, vol: .07 });
  },
  stempel: (c, u) => { toon(c, u, { f: 175, naar: 62, duur: .16, vol: .4 }); vlaag(c, u, { f: 700, soort: 'lowpass', duur: .06, vol: .38 }); vlaag(c, u, { f: 2300, op: .11, in: .02, duur: .1, vol: .07 }); },
  stoom:  (c, u) => vlaag(c, u, { f: 2200, naar: 5200, soort: 'highpass', in: .09, duur: .85, vol: .09 }),
  laad:   (c, u) => { toon(c, u, { f: 98, naar: 392, vorm: 'triangle', in: .2, duur: 1.1, vol: .13 }); toon(c, u, { f: 99.5, naar: 396, vorm: 'triangle', in: .2, duur: 1.1, vol: .1 }); },
  vonk:   (c, u, { i = 0 }) => { vlaag(c, u, { f: 5200, q: 3, duur: .03, vol: .2 }); vlaag(c, u, { f: 3600, q: 4, op: .045, duur: .02, vol: .14 }); toon(c, u, { f: 587 * trede(i), duur: .4, vol: .09 }); },
  // Het geschut van een Artillerist en de wapens van een Armorer.
  vlammen: (c, u) => { vlaag(c, u, { f: 500, naar: 1500, q: .5, in: .08, duur: 1.4, vol: .34 }); vlaag(c, u, { f: 2600, q: .6, op: .06, in: .1, duur: 1.1, vol: .13 }); toon(c, u, { f: 70, naar: 46, in: .05, duur: 1.1, vol: .2 }); },
  ballista: (c, u) => { toon(c, u, { f: 210, naar: 48, duur: .4, vol: .42 }); toon(c, u, { f: 1500, naar: 260, vorm: 'triangle', duur: .5, vol: .16 }); vlaag(c, u, { f: 1400, naar: 400, duur: .28, vol: .32 }); },
  schild: (c, u) => [0, 1, 2, 3].forEach(i => toon(c, u, { f: 262 * [1, 1.25, 1.5, 2][i], op: i * .16, in: .1, duur: 1.3, vol: .1 })),
  ontplof: (c, u) => { toon(c, u, { f: 110, naar: 30, duur: 1.1, vol: .5 }); vlaag(c, u, { f: 1100, naar: 160, soort: 'lowpass', duur: 1.3, vol: .5 }); slag(c, u, 'staal', .6, .1, .18); slag(c, u, 'koper', 1.4, .08, .34); },
  hamer: (c, u) => { vlaag(c, u, { f: 300, naar: 900, in: .2, duur: .4, vol: .16 }); toon(c, u, { f: 120, naar: 38, op: .43, duur: .5, vol: .5 }); slag(c, u, 'staal', .5, .14, .43); },
  donder: (c, u) => [0, .17, .34, .51].forEach((op, i) => { toon(c, u, { f: 84, naar: 40, op, duur: .5, vol: .34 - i * .06 }); vlaag(c, u, { f: 420, soort: 'lowpass', op, duur: .3, vol: .26 - i * .05 }); }),
  bliksem: (c, u) => [0, .34, .68].forEach(op => { vlaag(c, u, { f: 5200, naar: 1700, op, duur: .16, vol: .3 }); toon(c, u, { f: 1900, naar: 240, vorm: 'sawtooth', op, duur: .12, vol: .07 }); }),
  // Een Steel Defender, een Reanimated Companion en een elixer.
  beet: (c, u) => { vlaag(c, u, { f: 240, naar: 700, in: .16, duur: .3, vol: .2 }); slag(c, u, 'staal', .8, .2, .3); slag(c, u, 'staal', 1.2, .12, .34); toon(c, u, { f: 150, naar: 52, op: .3, duur: .3, vol: .3 }); },
  uithaal: (c, u) => { [0, .07, .14].forEach(op => vlaag(c, u, { f: 2600, naar: 700, op: .1 + op, in: .02, duur: .18, vol: .2 })); slag(c, u, 'staal', .6, .14, .36); toon(c, u, { f: 140, naar: 48, op: .34, duur: .3, vol: .3 }); },
  klauw: (c, u) => { toon(c, u, { f: 92, naar: 58, vorm: 'sawtooth', in: .08, duur: .5, vol: .1 }); [0, .07, .14].forEach(op => vlaag(c, u, { f: 1300, naar: 380, op: .12 + op, in: .02, duur: .2, vol: .24 })); vlaag(c, u, { f: 420, soort: 'lowpass', op: .3, duur: .22, vol: .3 }); },
  repareer: (c, u) => { [0, .28, .56, .84].forEach((op, i) => slag(c, u, i % 2 ? 'staal' : 'messing', trede(i), .16, op)); [1, 1.5, 2].forEach((k, i) => toon(c, u, { f: 330 * k, op: 1 + i * .1, in: .05, duur: .9, vol: .07 })); },
  afweer: (c, u) => { vlaag(c, u, { f: 1800, naar: 3200, in: .12, duur: .24, vol: .12 }); slag(c, u, 'staal', 1.5, .24, .26); slag(c, u, 'goud', 1, .12, .3); },
  jolt: (c, u) => { toon(c, u, { f: 82, naar: 330, vorm: 'triangle', in: .1, duur: .5, vol: .2 }); vlaag(c, u, { f: 4200, naar: 1200, op: .12, duur: .4, vol: .22 }); slag(c, u, 'kristal', .5, .16, .14); },
  uiteen: (c, u) => { toon(c, u, { f: 96, naar: 28, duur: 1, vol: .46 }); vlaag(c, u, { f: 620, naar: 120, soort: 'lowpass', duur: 1.1, vol: .5 }); [.12, .22, .3, .42].forEach(op => vlaag(c, u, { f: 900, naar: 260, op, duur: .1, vol: .2 })); toon(c, u, { f: 220, naar: 110, vorm: 'sawtooth', op: .1, in: .1, duur: .9, vol: .05 }); },
  slok: (c, u) => { for (let i = 0; i < 9; i++) toon(c, u, { f: 260 + (i * 97 % 220), naar: 520 + (i * 61 % 300), op: i * .13, in: .01, duur: .11, vol: .16 }); slag(c, u, 'glas', 1, .1, 1.3); },
  leeg:   (c, u) => { toon(c, u, { f: 392, naar: 65, vorm: 'triangle', in: .05, duur: 1.3, vol: .13 }); vlaag(c, u, { f: 4200, naar: 700, in: .1, duur: 1.4, vol: .13 }); },
  meter:  (c, u) => { let t = 0; for (let i = 0; i < 8; i++) { palletje(c, u, t, .03, 3100 - i * 90); t += .045 + i * .012; } },
};

// ── De uitgang ───────────────────────────────────────────────────────────────
// Eén kraan voor alles, met een begrenzer erachter: tien onderdelen die door
// elkaar naklinken mogen niet gaan kraken.
export function uitgang(c, vol = 2) {
  const g = c.createGain(), b = c.createDynamicsCompressor();
  g.gain.value = vol; b.threshold.value = -14; b.ratio.value = 6; b.attack.value = .002; g.connect(b).connect(c.destination);
  return g;
}
const SLEUTEL = 'werkbankStil';
let _c = null, _uit = null, _stil = null;
export const isStil = () => { if (_stil === null) try { _stil = localStorage.getItem(SLEUTEL) === '1'; } catch { _stil = false; } return _stil; };
export function zetStil(aan) { _stil = !!aan; try { localStorage.setItem(SLEUTEL, aan ? '1' : '0'); } catch { /* dan alleen voor nu */ } }

/** Roep dit aan bij een tik: een telefoon laat pas geluid door na een aanraking. */
export function wek() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    if (!_c) { _c = new C(); _uit = uitgang(_c); }
    return _c.state === 'running' ? null : _c.resume().catch(() => {});
  } catch { return null; }
}
/** Speel een klank. Mag de browser nog niet, dan vervalt hij in plaats van later alsnog te komen. */
export const klank = (soort, wat = {}) => speel(KLANKEN[soort], wat);
/** Hetzelfde voor een recept van elders; de medaillekast heeft haar eigen klanken. */
export function speel(recept, wat = {}) {
  if (isStil()) return;
  const doe = () => { try { recept?.(_c, _uit, wat); } catch { /* stil is ook een uitkomst */ } };
  const wacht = wek(), toen = performance.now();
  if (!_c) return;
  if (!wacht) doe(); else wacht.then(() => { if (_c.state === 'running' && performance.now() - toen < 250) doe(); });
}
/** Het raderwerk dat zacht meeloopt zolang er gebouwd wordt. Geeft een stopknop terug. */
export function loopwerk() {
  let i = 0; const t = setInterval(() => klank('tandwiel', { i: i++ }), 125);
  return () => clearInterval(t);
}
