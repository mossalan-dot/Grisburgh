// De grot achter de rotswand, en wat erop geschilderd staat. Elk pad van de Barbarian
// heeft een tekening (`schilder`): op de wand is het oker op steen, en breekt de wand,
// dan staat dezelfde figuur er levend en in brand achter. Een nieuw pad is een regel in
// PADEN; een onbekend pad krijgt de jager in de kleur van zijn dobbelsteen.
import { lijf } from './landschap.js?v=4';
import { meng, stijl, zoek } from './subklasse.js?v=1';
import { reeks } from './rotsspel.js?v=1';

const TAU = Math.PI * 2;
const lijn = (c, p, dik) => { c.lineWidth = dik; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const vlak = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const op = (c, x, y, m, f, spiegel = 1) => { c.save(); c.translate(x, y); c.scale(m * spiegel, m); f(); c.restore(); };

// Wat een figuur in zijn handen heeft, getekend met de greep op (0, 0) en omhoog.
const WAPEN = {
  bijl: (c) => { lijn(c, [[0, .1], [0, -.2]], .018); c.beginPath(); c.moveTo(0, -.21); c.quadraticCurveTo(.07, -.23, .1, -.27); c.quadraticCurveTo(.15, -.16, .1, -.07); c.quadraticCurveTo(.07, -.11, 0, -.12); c.fill(); },
  hamer: (c) => { lijn(c, [[0, .12], [0, -.22]], .02); c.fillRect(-.09, -.3, .18, .1); },
  speer: (c) => { lijn(c, [[0, .34], [0, -.26]], .014); vlak(c, [[-.028, -.24], [0, -.35], [.028, -.24], [0, -.2]]); },
  klauw: (c) => { for (const k of [-.45, 0, .45]) { c.save(); c.rotate(k); vlak(c, [[-.018, 0], [.008, -.13], [.018, 0]]); c.restore(); } },
  bliksem: (c) => vlak(c, [[-.01, .02], [.06, -.12], [.015, -.11], [.07, -.27], [-.05, -.08], [0, -.09]]),
  zwaard: (c) => { lijn(c, [[0, .06], [0, -.03]], .022); lijn(c, [[-.05, -.03], [.05, -.03]], .018); vlak(c, [[-.02, -.03], [-.018, -.27], [0, -.33], [.018, -.27], [.02, -.03]]); },
};
/** Een mens met zijn armen omhoog, .52 tot zijn kruin. `t` beweegt hem, `l` is 0 op de wand. */
export function man(c, t, l, { links = 'bijl', rechts = 'bijl', breed = 1, haar = 5, hoorns = false, stekels = false, staart = false } = {}) {
  const z = Math.sin(t * 3.1) * l, a = Math.sin(t * 3.1 + 1.2) * .05 * l, y = Math.abs(z) * .012; c.lineCap = c.lineJoin = 'round';
  for (const k of [-1, 1]) { lijn(c, [[k * .035, -.23 - y], [k * .095 * breed, -.13 - y], [k * .1 * breed, -.005]], .046); lijn(c, [[k * .1 * breed, -.01], [k * .15 * breed, -.01]], .03); }
  vlak(c, [[-.115 * breed, -.42 - y], [0, -.45 - y], [.115 * breed, -.42 - y], [.055, -.21 - y], [-.055, -.21 - y]]);
  vlak(c, [[-.065, -.25 - y], [.065, -.25 - y], [.085, -.13 - y], [.03, -.16 - y], [0, -.11 - y], [-.03, -.16 - y], [-.085, -.13 - y]]);
  for (const [k, w] of [[-1, links], [1, rechts]]) {
    const hx = k * (.225 * breed + a), hy = -.59 - y + k * z * .035; lijn(c, [[k * .1 * breed, -.405 - y], [k * .215 * breed, -.44 - y], [hx, hy]], .04);
    c.save(); c.translate(hx, hy); c.rotate(k * (.3 + a * 3)); c.scale(k, 1); WAPEN[w]?.(c); c.restore();
  }
  c.beginPath(); c.ellipse(0, -.495 - y, .043, .05, 0, 0, TAU); c.fill();
  for (let i = 0; i < haar; i++) { const h = -Math.PI / 2 + (i - (haar - 1) / 2) * .42, u = .1 + .012 * Math.sin(t * 9 + i * 2) * l; vlak(c, [[Math.cos(h - .25) * .04, -.5 - y + Math.sin(h - .25) * .045], [Math.cos(h) * u + z * .01, -.5 - y + Math.sin(h) * u], [Math.cos(h + .25) * .04, -.5 - y + Math.sin(h + .25) * .045]]); }
  if (hoorns) for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * .025, -.53 - y); c.quadraticCurveTo(k * .11, -.54 - y, k * .1, -.63 - y); c.quadraticCurveTo(k * .07, -.57 - y, k * .01, -.56 - y); c.fill(); }
  if (stekels) for (const k of [-1, 1]) for (const [x, q, h] of [[.13, -.43, -.9], [.1, -.35, -.2], [.08, -.28, 0], [.17, -.43, -1.3], [.1, -.13, 0]]) { c.save(); c.translate(k * x * breed, q - y); c.scale(k, 1); c.rotate(h); vlak(c, [[0, -.02], [.075, 0], [0, .02]]); c.restore(); }
  if (staart) { c.lineWidth = .03; c.beginPath(); c.moveTo(-.03, -.23 - y); c.bezierCurveTo(-.2, -.12, -.3, -.14 + z * .04, -.33, -.3 + z * .06); c.stroke(); }
}
function boom(c, t, l) {
  const z = Math.sin(t * 1.3) * .012 * l; c.lineCap = 'round'; vlak(c, [[-.075, 0], [-.045, -.2], [-.05, -.42], [.05, -.42], [.045, -.2], [.075, 0]]);
  for (let i = 0; i < 7; i++) { const k = (i - 3) / 3, x = k * .34; c.lineWidth = .026 - Math.abs(k) * .008; c.beginPath(); c.moveTo(k * .04, -.02); c.bezierCurveTo(k * .1, .05, x, .02, x + Math.sign(k || 1) * .04, .1 - Math.abs(k) * .04); c.stroke(); }
  for (let i = 0; i < 9; i++) { const k = (i - 4) / 4, x = k * .36 + z, y = -.88 + Math.abs(k) ** 1.6 * .3; c.lineWidth = .03 - Math.abs(k) * .012; c.beginPath(); c.moveTo(k * .03, -.4); c.bezierCurveTo(k * .06, -.55, x * .8, y + .2, x, y); c.stroke(); for (const s of [-1, 1]) { lijn(c, [[x * .86, y + .1], [x * .86 + s * .05, y + .01]], .012); } c.beginPath(); c.ellipse(x, y - .01, .045, .038, 0, 0, TAU); c.fill(); }
}
// Een totempaal: drie koppen op elkaar, met de uitsparingen als ogen en monden.
function totem(c, t, l) {
  const gat = (f) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; f(); c.restore(); }; c.fillRect(-.12, -.88, .24, .88);
  const f = Math.sin(t * 2) * .04 * l; for (const k of [-1, 1]) for (let i = 0; i < 4; i++) vlak(c, [[k * .11, -.83 + i * .045], [k * (.42 - i * .05), -.92 + i * .075 - f], [k * (.36 - i * .05), -.84 + i * .075 - f], [k * .11, -.78 + i * .045]]);
  vlak(c, [[-.12, -.87], [-.13, -.97], [-.03, -.88]]); vlak(c, [[.12, -.87], [.13, -.97], [.03, -.88]]);
  for (const k of [-1, 1]) { c.beginPath(); c.arc(k * .12, -.59, .045, 0, TAU); c.fill(); vlak(c, [[k * .11, -.3], [k * .19, -.35], [k * .11, -.22]]); }
  gat(() => { for (const y of [-.76, -.49, -.2]) { for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * .055, y, .025, .017, k * .3, 0, TAU); c.fill(); } } vlak(c, [[-.03, -.71], [.03, -.71], [0, -.64]]); c.fillRect(-.075, -.41, .15, .022); for (let i = 0; i < 5; i++) vlak(c, [[-.08 + i * .032, -.12], [-.048 + i * .032, -.12], [-.064 + i * .032, -.075]]); c.fillRect(-.12, -.6 + .005, .24, .012); c.fillRect(-.12, -.31, .24, .012); });
}
function spiraal(c, x, y, m, h, dik) { c.lineWidth = dik; c.beginPath(); for (let i = 0; i <= 46; i++) { const f = i / 46, a = h + f * TAU * 2.4; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * m * f, y + Math.sin(a) * m * f); } c.stroke(); }
const wolk = (c, x, y, m) => { for (const [a, b, r] of [[-.16, .02, .07], [-.07, -.03, .095], [.05, -.045, .105], [.15, .01, .08], [0, .03, .1]]) { c.beginPath(); c.ellipse(x + a * m, y + b * m, r * m * 1.15, r * m * .8, 0, 0, TAU); c.fill(); } };

// Wild Heart: het dier dat je kiest staat groot, de andere twee lopen mee.
const DIEREN = { Bear: ['beer', 1, [-.24, -.42, .5]], Eagle: ['vogel', 1.75, [-.27, -.5, .55]], Wolf: ['wolf', 1.2, [.29, .02, .5]] };
function dieren(c, t, l, keus) { const k = DIEREN[keus] ? keus : 'Bear', [soort, m] = DIEREN[k], kl = c.fillStyle; op(c, 0, k === 'Eagle' ? .06 : 0, m, () => lijf(c, soort, t, k === 'Eagle' ? 1 : l * .45, kl)); for (const [n, [s, , [x, y, q]]] of Object.entries(DIEREN)) if (n !== k) op(c, n === 'Bear' ? -.27 : x, n === 'Bear' ? .02 : y, n === 'Bear' ? .45 : q, () => lijf(c, s, t + 1, n === 'Eagle' ? 1 : l, kl), n === 'Wolf' ? -1 : 1); }

// `maat` rekt de figuur op, `rots` is de kleur van de steen, `gloed` wat erachter brandt.
export const PADEN = [
  { re: /berserker/i, id: 'berserker', rots: '#7c4a38', gloed: '#ff4a1c', maat: .84, schilder: (c, t, l) => man(c, t, l) },
  { re: /wild ?heart/i, id: 'hart', rots: '#7d6040', gloed: '#ffab3c', maat: .82, schilder: (c, t, l, keus) => dieren(c, t, l, keus) },
  { re: /world ?tree/i, id: 'boom', rots: '#5f6a4c', gloed: '#b8e65a', maat: .74, schilder: boom },
  { re: /zealot/i, id: 'ijveraar', rots: '#8a7248', gloed: '#ffd85a', maat: .82, schilder: (c, t, l) => { c.save(); c.translate(0, -.5); c.rotate(t * .15 * l); for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); vlak(c, [[-.02, -.115], [0, i % 2 ? -.17 : -.21], [.02, -.115]]); } c.restore(); man(c, t, l, { links: 'zwaard', rechts: 'zwaard', haar: 0 }); } },
  { re: /totem/i, id: 'totem', rots: '#7a5838', gloed: '#ff9440', maat: .74, eigen: true, schilder: totem },
  { re: /battlerager/i, id: 'stekels', rots: '#5e5c58', gloed: '#ff7038', maat: .82, schilder: (c, t, l) => man(c, t, l, { links: 'bijl', rechts: 'hamer', breed: 1.3, stekels: true, haar: 7 }) },
  { re: /ancestral/i, id: 'voorouders', rots: '#4e626c', gloed: '#7fdcff', maat: .78, schilder: (c, t, l) => { const a = c.globalAlpha; for (const k of [-1, 1]) { c.globalAlpha = a * .5; op(c, k * .33, -.1, .7, () => man(c, t + k, l, { links: '', rechts: 'speer', haar: 0 }), k); c.globalAlpha = a * .72; op(c, k * .19, -.04, .85, () => man(c, t + k * 2, l, { links: '', rechts: 'speer', haar: 3 }), k); } c.globalAlpha = a; man(c, t, l, { links: 'speer', rechts: 'speer', haar: 3 }); } },
  { re: /storm ?herald/i, id: 'storm', rots: '#4c5a70', gloed: '#ffe15a', maat: .76, schilder: (c, t, l) => { wolk(c, 0, -.82, 1.5); for (const [x, h] of [[-.3, .2], [.3, -.1]]) if (!l || Math.sin(t * 7 + x * 20) > -.2) op(c, x, -.45, 1, () => { c.rotate(h); WAPEN.bliksem(c); }); man(c, t, l, { links: 'bliksem', rechts: 'bliksem' }); } },
  { re: /\bbeast\b/i, id: 'beest', rots: '#6a4030', gloed: '#ff6a2a', maat: .9, schilder: (c, t, l) => { man(c, t, l, { links: 'klauw', rechts: 'klauw', haar: 0, staart: true, breed: 1.15 }); for (const k of [-1, 1]) vlak(c, [[k * .01, -.53], [k * .055, -.61], [k * .05, -.5]]); vlak(c, [[-.05, -.5], [0, -.43], [.05, -.5]]); } },
  { re: /wild ?magic/i, id: 'wild', rots: '#614668', gloed: '#ff5ce0', maat: .82, schilder: (c, t, l) => { [[-.34, -.68, .12], [.35, -.62, .1], [-.3, -.22, .085], [.31, -.2, .1], [0, -.82, .09]].forEach(([x, y, m], i) => spiraal(c, x, y, m, (i % 2 ? 1 : -1) * t * 1.6 * l + i, .014)); man(c, t, l, { links: '', rechts: '' }); } },
  { re: /giant/i, id: 'reus', rots: '#59646a', gloed: '#ffa545', maat: 1.02, schilder: (c, t, l) => { man(c, t * .6, l, { links: '', rechts: 'hamer', breed: 1.25, hoorns: true, haar: 3 }); for (const x of [-.27, -.2, .23, .3]) op(c, x, .01, .26, () => man(c, t * 2 + x * 9, l, { links: '', rechts: 'speer', haar: 0 })); } },
  { re: /juggernaut/i, id: 'mammoet', rots: '#6e6256', gloed: '#ffc070', maat: .7, schilder: (c, t, l) => { lijf(c, 'kolos', t, l * .5, c.fillStyle); c.lineWidth = .03; c.beginPath(); c.moveTo(.42, -.36); c.bezierCurveTo(.48, -.2, .62, -.2, .62, -.36); c.stroke(); } },
];
const GEWOON = { id: 'jager', rots: '#7a5c42', gloed: '#ff6a2c', maat: .84, schilder: (c, t, l) => man(c, t, l, { links: '', rechts: 'bijl' }) };
export function pad(sub) {
  const p = zoek(PADEN, sub); if (p) return p; const s = stijl('barbarian', sub);
  return s ? { ...GEWOON, rots: meng('#7a5c42', s.kleur, .4), gloed: meng(s.lijn, '#ffb060', .5) } : GEWOON;
}

/** Een hand, zoals ze in elke grot staan: vijf vingers en een palm. */
export function hand(c, x, y, m, h, spiegel = 1) { c.save(); c.translate(x, y); c.rotate(h); c.scale(m * spiegel, m); c.beginPath(); c.ellipse(0, .12, .3, .36, 0, 0, TAU); c.fill(); c.lineCap = 'round'; for (const [a, l, d] of [[-.5, .62, .13], [-.17, .78, .15], [.12, .8, .15], [.42, .66, .14], [1.15, .5, .16]]) { c.lineWidth = d; c.beginPath(); c.moveTo(Math.sin(a) * .22, .05 - Math.cos(a) * .22); c.lineTo(Math.sin(a) * l * 1.05, .05 - Math.cos(a) * l); c.stroke(); } c.restore(); }

/** Schildert het gesteente in `b` bij `h` pixels, met `r` de halve breedte in wandmaten. */
export function steen(b, h, kleur, toeval) {
  const d = document.createElement('canvas'); d.width = b; d.height = h; const c = d.getContext('2d'), w = toeval, r = b / h / 2; c.setTransform(h, 0, 0, h, b / 2, 0);
  c.fillStyle = kleur; c.fillRect(-r, 0, r * 2, 1); const n = Math.round(260 * r + 160);
  for (let i = 0; i < n; i++) { const m = .02 + w() ** 2 * .22, x = (w() - .5) * r * 2.2, y = w(), k = w(); c.globalAlpha = .035 + w() * .05; c.fillStyle = k < .5 ? '#1c0e06' : k < .8 ? '#ffe0b0' : '#c07a4a'; c.beginPath(); c.ellipse(x, y, m * (1.2 + w()), m * (.35 + w() * .4), (w() - .5) * .7, 0, TAU); c.fill(); }
  // Lagen in de steen, elk met een lichte rand erboven.
  for (let i = 0; i < 9; i++) { const y = (i + w()) / 9, s = w() * 9; for (const [k, a, o] of [['#1a0d06', .3, 0], ['#ffe6bf', .16, -.005]]) { c.strokeStyle = k; c.globalAlpha = a; c.lineWidth = .0035; c.beginPath(); for (let x = -r; x <= r + .05; x += .05) c.lineTo(x, y + o + Math.sin(x * 3.1 + s) * .03 + Math.sin(x * 11 + s * 2) * .007); c.stroke(); } }
  for (let i = 0; i < 700 * r + 300; i++) { c.globalAlpha = .1 + w() * .22; c.fillStyle = w() < .6 ? '#160a04' : '#fff0d0'; const m = .001 + w() * .0028; c.fillRect((w() - .5) * r * 2, w(), m, m); }
  c.globalAlpha = 1; return d;
}
/** Verf op steen: hij trekt in de steen (multiply), en is op plekken al afgesleten. */
export function beschilder(c, toeval, kleur, doe) {
  const k = document.createElement('canvas'); k.width = c.canvas.width; k.height = c.canvas.height; const q = k.getContext('2d'); q.setTransform(c.getTransform()); q.fillStyle = q.strokeStyle = kleur; q.lineCap = 'round'; doe(q);
  q.globalCompositeOperation = 'destination-out'; const r = k.width / k.height; for (let i = 0; i < 900; i++) { q.globalAlpha = .1 + toeval() * .45; const m = .002 + toeval() * .009; q.beginPath(); q.ellipse((toeval() - .5) * r, toeval(), m * 1.6, m, toeval() * 3, 0, TAU); q.fill(); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .9; c.drawImage(k, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = .22; c.drawImage(k, 0, 0); c.restore();
}
export const OKER = '#7a1c0c', ROET = '#1c100a';
/** De hele wand: het pad in het midden, en eromheen handen, stippen en een jacht. */
export function wand(b, h, P, zaad, keus = '') {
  const w = reeks(`wand${P.id}${zaad}`), d = steen(b, h, meng(P.rots, '#d8a878', .18), w), c = d.getContext('2d'), r = b / h / 2;
  beschilder(c, w, OKER, (q) => op(q, 0, .8, P.maat, () => P.schilder(q, 0, 0, keus)));
  beschilder(c, w, ROET, (q) => {
    for (const k of [-1, 1]) { for (let i = 0; i < 9; i++) { q.beginPath(); q.arc(k * (.2 + i * .026), .925 + Math.sin(i) * .008, .0065, 0, TAU); q.fill(); } }
    if (r > .5) { op(q, -r * .74, .56, .42, () => lijf(q, 'hert', .3, .8, ROET)); op(q, -r * .6, .8, .4, () => lijf(q, 'hert', 1.1, .8, ROET)); for (const [x, y] of [[.66, .5], [.78, .56], [.7, .8]]) op(q, r * x, y, .3, () => man(q, x * 9, 1, { links: '', rechts: 'speer', haar: 0 }), -1); }
  });
  beschilder(c, w, '#a8481c', (q) => { for (const [x, y] of r > .5 ? [[-.8, .2], [-.62, .14], [.6, .18], [.8, .24], [.9, .72], [-.9, .86]] : [[-.76, .12], [.74, .1]]) hand(q, x * r, y, .055, (w() - .5) * .8, w() < .5 ? -1 : 1); });
  return d;
}

// Wat er op de steen staat die je stukslaat als je al raast.
const kruis = (c, w, m) => { for (const k of [-1, 1]) op(c, k * .03, .03, m, () => { c.rotate(-.6); WAPEN[w](c); }, k); };
const TEKEN = {
  brutal: (c) => kruis(c, 'hamer', .9), frenzy: (c) => kruis(c, 'bijl', .95), vrees: (c) => { c.beginPath(); c.ellipse(0, -.04, .13, .12, 0, 0, TAU); c.fill(); c.fillRect(-.075, .05, .15, .08); c.globalCompositeOperation = 'destination-out'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * .055, -.035, .035, .042, 0, 0, TAU); c.fill(); } for (let i = -1; i < 2; i++) c.fillRect(i * .04 - .005, .075, .01, .06); c.globalCompositeOperation = 'source-over'; },
  lifegiving: (c) => op(c, 0, .15, .36, () => boom(c, 0, 0)), fury: (c) => { for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); vlak(c, [[-.025, -.08], [0, i % 2 ? -.13 : -.17], [.025, -.08]]); } c.beginPath(); c.arc(0, 0, .062, 0, TAU); c.fill(); },
  stekels: (c) => { for (let i = 0; i < 9; i++) { c.rotate(TAU / 9); vlak(c, [[-.035, -.085], [0, -.17], [.035, -.085]]); } c.beginPath(); c.arc(0, 0, .1, 0, TAU); c.fill(); }, aura: (c) => { op(c, -.05, .13, 1, () => WAPEN.bliksem(c)); op(c, .07, .15, .8, () => WAPEN.bliksem(c)); },
  voorouders: (c) => { for (const k of [-1, 0, 1]) op(c, k * .1, .15 - (k ? 0 : .015), k ? .42 : .5, () => man(c, 0, 0, { links: '', rechts: 'speer', haar: 0 })); }, geestschild: (c) => { vlak(c, [[-.12, -.14], [0, -.17], [.12, -.14], [.11, .04], [0, .17], [-.11, .04]]); }, cleaver: (c) => op(c, -.02, .05, 1.15, () => WAPEN.bijl(c)), wildsurge: (c) => spiraal(c, 0, 0, .15, 0, .024),
};
TEKEN.abandon = TEKEN.geestschild;
export function sein(c, id, P) { c.lineCap = c.lineJoin = 'round'; if (TEKEN[id]) TEKEN[id](c); else op(c, 0, .16, .42 * P.maat, () => P.schilder(c, 0, 0)); }
