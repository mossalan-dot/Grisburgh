// Hoe elke subclass van de Ranger jaagt: zijn boog en pijlpunt, wat er aan zijn boog hangt, wat zijn pijl
// achterlaat, en welk teken hij in zijn doelwit brandt. De kleur komt van zijn
// dobbelsteen (subklasse.js), dus dezelfde Ranger is overal te herkennen.
//
// `teken` is een lijn in een vak van 24 bij 24. `stof` tekent een deeltje van ongeveer
// een eenheid groot; `bij` hangt iets aan de boog, met de greep op (0, 0) en de hoogte
// van het beeld als eenheid. `f` is hoe ver de boog gespannen staat, `rand` waar het beeld ophoudt.
import { meng, stijl, zoek } from './subklasse.js?v=1';
import { lijf } from './landschap.js?v=4';

const TAU = Math.PI * 2;
const vul = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const bol = (c, x, y, a, b = a, h = 0) => { c.beginPath(); c.ellipse(x, y, a, b, h, 0, TAU); c.fill(); };
const ster = (c, n, r, i) => { c.beginPath(); for (let k = 0; k < n * 2; k++) { const h = k * Math.PI / n - Math.PI / 2, q = k % 2 ? i : r; c.lineTo(Math.cos(h) * q, Math.sin(h) * q); } c.closePath(); c.fill(); };
// ── De boog zelf ─────────────────────────────────────────────────────────────
// Een vorm: `w` halve breedte, `b` hoe diep hij buigt, `m` hoe laat die bocht begint, `krul`
// hoe ver de punten terugbuigen, `knik` een bult naast de greep, `d` de dikte langs de arm
// (q van 0 bij de greep tot 1 aan de punt), `ruw` een eigen rafel. `nerf` tekent het materiaal,
// `hout`, `pees` en `punt` spreken voor zich. Wat ontbreekt komt van de gewone boog.
const VORM = { w: .36, b: .075, m: 1.9, krul: .22, knik: 0, d: (q) => .0095 * (1 - q * .45), ruw: null, nerf: null, hout: '', pees: '#efe6cf', punt: 'spits' };
let _vorm = VORM; // van wie er nu getekend wordt; `tekenBoog` zet hem
// Waar de boog loopt: k van -1 (links) tot 1 (rechts).
export const boogPunt = (k, f, V = _vorm) => { const q = Math.abs(k); return [k * (V.w - .035 * f), -.035 + q ** V.m * (V.b + .055 * f) - (q > .6 ? (q - .6) ** 2 * V.krul * 1.45 : 0) - Math.sin(Math.min(1, q * 2) * Math.PI) * V.knik + (V.ruw ? V.ruw(k) : 0)]; };
const armen = (doe) => { for (const kant of [-1, 1]) doe(kant); };
const op = (c, k, f, doe) => { const [x, y] = boogPunt(k, f), [a, b] = boogPunt(k - Math.sign(k) * .03, f); c.save(); c.translate(x, y); c.rotate(Math.atan2(y - b, x - a)); doe(); c.restore(); };
const ringen = (kleur, plek, dik) => (c, t, f) => { c.fillStyle = kleur; armen(z => plek.forEach(q => op(c, z * q, f, () => c.fillRect(-dik / 2, -_vorm.d(q) - .001, dik, _vorm.d(q) * 2 + .002)))); };
// Pijlpunten: de voet op (0, 0), de punt omhoog.
const PUNT = {
  spits: [[0, -.032], [.01, 0], [-.01, 0]], breed: [[0, -.044], [.018, .006], [.004, -.004], [-.004, -.004], [-.018, .006]], tand: [[.004, -.046], [.011, -.014], [.008, .002], [-.008, .002], [-.007, -.02]],
  blad: [[0, -.05], [.009, -.032], [.012, -.016], [.006, -.002], [-.006, -.002], [-.012, -.016], [-.009, -.032]], naald: [[0, -.06], [.005, 0], [-.005, 0]], ster: [[0, -.05], [.005, -.024], [.02, -.018], [.005, -.012], [0, .004], [-.005, -.012], [-.02, -.018], [-.005, -.024]],
  bout: [[0, -.036], [.013, -.016], [.013, .004], [-.013, .004], [-.013, -.016]], angel: [[0, -.056], [.004, -.026], [.013, -.01], [.008, .003], [-.008, .003], [-.013, -.01], [-.004, -.026]], vlam: [[.003, -.058], [.008, -.034], [.018, -.028], [.012, -.002], [-.012, -.002], [-.017, -.022], [-.007, -.03]],
  doorn: [[-.007, -.05], [.004, -.032], [.018, -.03], [.007, -.018], [.008, .002], [-.008, .002], [-.006, -.024]], ijs: [[0, -.058], [.008, -.036], [.011, 0], [0, .006], [-.011, 0], [-.008, -.03]], steen: [[0, -.04], [.008, -.03], [.012, -.019], [.01, -.012], [.014, -.003], [.004, .002], [-.004, .002], [-.014, -.002], [-.011, -.013], [-.013, -.02], [-.007, -.03]],
};
export const puntVan = (J) => PUNT[J.boog.punt];
/** De hele boog, met pees en wat eraan hangt. `nok` is waar de pees de pijl raakt. */
export function tekenBoog(c, t, f, J, rand, nok) {
  const V = _vorm = J.boog, hout = V.hout || J.hout, [ax, ay] = boogPunt(1, f);
  c.strokeStyle = V.pees === 'gloed' ? J.S.lijn : V.pees; c.lineWidth = .0025; c.beginPath(); c.moveTo(-ax, ay); c.lineTo(0, nok); c.lineTo(ax, ay); c.stroke();
  V.onder?.(c, t, f, J.S);
  // Elke arm is een vlak om zijn hartlijn heen, met een donkere rand: anders valt hij weg tegen de voorgrond.
  armen(z => {
    const n = 30, heen = [], terug = []; for (let i = 0; i <= n; i++) { const q = i / n, [x, y] = boogPunt(z * q, f), [a, b] = boogPunt(z * Math.min(1, q + .02), f), [e, g] = boogPunt(z * Math.max(0, q - .02), f), l = Math.hypot(a - e, b - g) || 1, d = V.d(q); heen.push([x - (b - g) / l * d, y + (a - e) / l * d]); terug.unshift([x + (b - g) / l * d, y - (a - e) / l * d]); }
    const boven = z > 0 ? terug : heen; c.fillStyle = hout; c.strokeStyle = '#120b06'; c.lineWidth = .007; c.beginPath(); [...heen, ...terug].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke(); c.fill();
    c.strokeStyle = meng(hout, '#ffffff', .32); c.lineWidth = .003; c.beginPath(); boven.forEach(([x, y], i) => (i ? c.lineTo(x, y + .003) : c.moveTo(x, y + .003))); c.stroke();
  });
  c.save(); V.nerf?.(c, t, f, J.S); c.restore(); c.save(); J.bij?.(c, t, f, J.S, rand); c.restore();
  if (V.greep) return V.greep(c, t, f, J.S);
  c.strokeStyle = '#2a1a0e'; c.lineWidth = .034; c.beginPath(); c.moveTo(-.035, -.034); c.lineTo(.035, -.034); c.stroke(); c.strokeStyle = J.S.kleur; c.lineWidth = .003; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * .011 - .004, -.05); c.lineTo(i * .011 + .004, -.018); c.stroke(); }
}
const langs = (f, n, doe) => { for (const kant of [-1, 1]) for (let i = 0; i < n; i++) { const k = kant * (.24 + .66 * i / (n - 1)), [x, y] = boogPunt(k, f); doe(x, y, i, kant); } };

export const JAGERS = [
  { re: /\bhunter\b/i, id: 'hunter', teken: 'M12 2V7M12 17V22M2 12H7M17 12H22M12 6.500A5.500 5.500 0 1 0 12 17.500A5.500 5.500 0 1 0 12 6.500M9.500 9.500 14.500 14.500M14.500 9.500 9.500 14.500',
    // Een lange jachtboog, om en om met leer omwikkeld.
    boog: { w: .39, b: .07, m: 2.2, krul: .1, d: (q) => .0105 * (1 - q * .5), nerf: ringen('#2f1c0f', [.2, .24, .52, .56, .82], .012), punt: 'breed' },
    stof: (c) => vul(c, [[-.9, 0], [.3, -.28], [.9, 0], [.3, .28]]),
    // Tanden en veren van eerdere jachten.
    bij: (c, t, f, S) => langs(f, 3, (x, y, i, k) => { const z = Math.sin(t * 1.6 + i + k) * .12; c.save(); c.translate(x, y); c.rotate(z); c.strokeStyle = '#c9b48a'; c.lineWidth = .0025; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, .035); c.stroke(); if (i % 2) { c.fillStyle = '#efe3c4'; vul(c, [[-.008, .033], [.008, .033], [.003, .064]]); } else { c.fillStyle = i ? S.lijn : '#b8452e'; bol(c, 0, .062, .008, .029); c.strokeStyle = '#2a1a0c'; c.lineWidth = .0015; c.beginPath(); c.moveTo(0, .034); c.lineTo(0, .09); c.stroke(); } c.restore(); }) },
  { re: /beast ?master/i, id: 'beest', teken: 'M12 12.500C8.500 12.500 6 15.500 6 18 6 20.500 8.500 21 12 20 15.500 21 18 20.500 18 18 18 15.500 15.500 12.500 12 12.500ZM5 10.500A1.700 2.300 0 1 0 5 10.400M9.300 7A1.800 2.600 0 1 0 9.300 6.900M14.700 7A1.800 2.600 0 1 0 14.700 6.900M19 10.500A1.700 2.300 0 1 0 19 10.400',
    // Twee hoorns, bij de greep aan elkaar gezet.
    boog: { w: .34, b: .13, m: 1.35, krul: .75, knik: .02, hout: '#a08a68', d: (q) => .016 * (1 - q) ** .8 + .003, nerf: ringen('#5c4a30', [.14, .22, .3, .38, .46, .54, .62], .004), punt: 'tand' },
    stof: (c) => { bol(c, -.15, 0, .5, .42); for (const h of [-.8, 0, .8]) bol(c, Math.cos(h) * .7, Math.sin(h) * .7, .2); },
    // Je Primal Companion zit naast je en kijkt mee.
    bij: (c, t, f, S, rand) => { c.save(); c.translate(-Math.min(.62, rand - .17), .12); c.scale(.62, .62); lijf(c, 'wolf', t, 0, meng(S.kleur, '#000000', .72), S.lijn); c.restore(); } },
  { re: /fey ?wanderer/i, id: 'fey', teken: 'M12 12C9 9 9 4 12 2 15 4 15 9 12 12M12 12C16 10.500 20.500 12 22 15 19 17.500 14.500 16 12 12M12 12C13.500 16 12.500 20.500 9.500 22.500 6.500 20 8 15 12 12M12 12C8 13 3.500 11 2.500 8 6 6 10.500 8 12 12',
    // Een levende twijg die zich aan de punten oprolt.
    boog: { w: .33, b: .1, m: 1.6, krul: .5, knik: .012, hout: '#7a9a5a', d: (q) => .008 * (1 - q * .5), pees: 'gloed', punt: 'blad',
      nerf: (c, t, f) => armen(z => { const [x, y] = boogPunt(z, f); for (const [b, k] of [[.011, '#120b06'], [.006, '#8fb06a']]) { c.lineWidth = b; c.strokeStyle = k; c.beginPath(); for (let i = 0; i <= 26; i++) { const h = i / 26 * 8.5, r = .026 * (1 - i / 29); c.lineTo(x + z * (Math.sin(h) * r), y - .026 + Math.cos(h) * r); } c.stroke(); } }) },
    stof: (c, i) => { c.rotate(i); for (let k = 0; k < 5; k++) { const h = k * TAU / 5; bol(c, Math.cos(h) * .45, Math.sin(h) * .45, .4, .25, h); } },
    bij: (c, t, f, S) => { c.strokeStyle = '#4f8a4a'; c.lineWidth = .004; c.lineCap = 'round'; for (const k of [-1, 1]) { c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = boogPunt(k * i / 44, f); c.lineTo(x, y + Math.sin(i * .9) * .012); } c.stroke(); } langs(f, 5, (x, y, i, k) => { c.save(); c.translate(x, y + (i % 2 ? .012 : -.012)); c.scale(.016, .016); c.rotate(i + Math.sin(t + i) * .2); c.fillStyle = i % 2 ? S.lijn : '#ffd6f2'; for (let j = 0; j < 5; j++) { const h = j * TAU / 5; bol(c, Math.cos(h) * .7, Math.sin(h) * .7, .62, .4, h); } c.fillStyle = '#ffe27a'; bol(c, 0, 0, .35); c.restore(); }); } },
  { re: /gloom/i, id: 'gloom', donker: .5, teken: 'M2 12C6 5.500 18 5.500 22 12 18 18.500 6 18.500 2 12ZM12 7.200C10 10 10 14 12 16.800 14 14 14 10 12 7.200M12 1.500V4M12 20V22.500',
    // Kort, zwart en dun als een mes.
    boog: { w: .29, b: .1, m: 1.5, krul: .35, hout: '#1a1c28', pees: 'gloed', d: (q) => .004 + .012 * Math.sin(Math.min(1, q * 1.1) * Math.PI), punt: 'naald' },
    stof: (c, i) => { c.globalAlpha *= .6; bol(c, 0, 0, .9, .5, i); },
    bij: (c, t, f, S) => { c.fillStyle = '#07090f'; for (let i = 0; i < 18; i++) { const k = (i % 9 - 4) / 4.6, [x, y] = boogPunt(k, f), q = (t * .22 + i * .37) % 1; c.globalAlpha = .55 * (1 - q); bol(c, x + Math.sin(i + t) * .012, y - q * .09, .016 + q * .022); } c.globalAlpha = 1; } },
  { re: /horizon/i, id: 'horizon', teken: 'M12 2.500A9.500 9.500 0 1 0 12 21.500A9.500 9.500 0 1 0 12 2.500M12 6.500C8 9 8 15 12 17.500 16 15 16 9 12 6.500M2.500 12H7.500M16.500 12H21.500',
    // Losse stukken, bij elkaar gehouden door het licht ertussen.
    boog: { w: .37, b: .08, m: 1.8, krul: .3, pees: 'gloed', d: (q) => (q > .18 && (q * 6) % 1 < .16 ? .0008 : .0115 * (1 - q * .4)), punt: 'ster',
      nerf: (c, t, f, S) => { c.globalCompositeOperation = 'lighter'; c.fillStyle = S.lijn; armen(z => { for (let i = 2; i < 6; i++) op(c, z * (i + .08) / 6, f, () => { c.globalAlpha = .55 + .4 * Math.sin(t * 3 + i); bol(c, 0, 0, .007, .011); }); }); } },
    stof: (c) => ster(c, 4, 1, .25),
    // Een poort voor de punt van je pijl, die opengaat naarmate je spant.
    bij: (c, t, f, S) => { c.save(); c.translate(0, -.14); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { c.strokeStyle = i % 2 ? '#ffffff' : S.lijn; c.globalAlpha = (.25 + f * .6) / (1 + i * .5); c.lineWidth = .004; c.beginPath(); c.ellipse(0, 0, .03 + f * .055 + i * .008, (.03 + f * .055 + i * .008) * .34, 0, t * (1.4 + i * .5), t * (1.4 + i * .5) + 4.6); c.stroke(); } c.restore(); } },
  { re: /monster ?slayer/i, id: 'slayer', teken: 'M5 3C6 10 5 16 3 21M11 2.500C12 10 11.500 16 10 22M17 3C18.500 10 18.500 16 17 21M21.500 6 2.500 18',
    // Een kruisboog: stalen armen op een houten lade.
    boog: { w: .27, b: .06, m: 1.7, krul: .1, hout: '#8a93a0', pees: '#d8d2c0', d: (q) => .012 * (1 - q * .35), punt: 'bout', nerf: ringen('#3a4048', [.3, .7], .01),
      onder: (c) => { c.fillStyle = '#120b06'; vul(c, [[-.034, -.075], [.034, -.075], [.04, .3], [-.04, .3]]); c.fillStyle = '#6b4424'; vul(c, [[-.029, -.07], [.029, -.07], [.035, .3], [-.035, .3]]); c.fillStyle = '#3f2614'; vul(c, [[-.006, -.07], [.006, -.07], [.007, .3], [-.007, .3]]); },
      greep: (c) => { c.fillStyle = '#120b06'; c.fillRect(-.043, -.056, .086, .036); c.fillStyle = '#aab2bc'; c.fillRect(-.039, -.052, .078, .028); c.fillStyle = '#5a626c'; for (const x of [-.028, .028]) bol(c, x, -.038, .005); } },
    stof: (c) => vul(c, [[-1, -.1], [1, -.18], [.7, .06], [-.8, .16]]),
    // Een rij fiolen, een staak en zilver aan de punten.
    bij: (c, t, f, S) => { langs(f, 3, (x, y, i, k) => { c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.4 + i * 2) * .07); c.strokeStyle = '#8f8a80'; c.lineWidth = .003; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, .024); c.stroke(); c.fillStyle = '#dfe8ee66'; c.fillRect(-.009, .026, .018, .036); c.fillStyle = ['#c9443a', '#7fd0a0', '#e6c85a'][i]; c.fillRect(-.007, .04, .014, .02); c.fillStyle = '#7a5632'; c.fillRect(-.006, .02, .012, .008); c.restore(); }); c.fillStyle = '#e8eef2'; for (const k of [-1, 1]) { const [x, y] = boogPunt(k, f); vul(c, [[x, y - .012], [x + k * .03, y - .03], [x + k * .006, y + .008]]); } } },
  { re: /swarm/i, id: 'zwerm', teken: 'M12 3 18 6.500V13.500L12 17 6 13.500V6.500ZM12 7 14.800 8.600V11.600L12 13.200 9.200 11.600V8.600ZM3 17A1 1 0 1 0 3 16.900M20.500 18A1 1 0 1 0 20.500 17.900M12 21.500A1 1 0 1 0 12 21.400',
    // Armen van honingraat.
    boog: { w: .35, b: .085, m: 1.7, krul: .25, hout: '#c98f2e', d: (q) => .015 * (1 - q * .5), punt: 'angel',
      nerf: (c, t, f) => { armen(z => { for (let i = 0; i < 11; i++) op(c, z * (.16 + i * .075), f, () => { const r = .0085 * (1 - i * .045); c.fillStyle = i % 3 === 1 ? '#ffd76a' : '#7a4a12'; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(Math.cos(k * TAU / 6) * r, Math.sin(k * TAU / 6) * r); c.closePath(); c.fill(); }); }); } },
    stof: (c, i) => { bol(c, 0, 0, .34, .22); c.globalAlpha *= .6; for (const k of [-1, 1]) bol(c, -.05, k * .38, .16, .36, k * .5); },
    bij: (c, t, f, S) => { for (let i = 0; i < 34; i++) { const h = t * (1.1 + (i % 5) * .23) * (i % 2 ? 1 : -1) + i * 1.7, r = .07 + (i % 7) * .035, x = Math.cos(h) * r * 1.6, y = -.03 + Math.sin(h * 1.3) * r * .55; c.save(); c.translate(x, y); c.scale(.0085, .0085); c.fillStyle = i % 3 ? S.lijn : '#fff6c8'; bol(c, 0, 0, .7, .45); c.globalAlpha = .55; const v = .5 + .5 * Math.abs(Math.sin(t * 40 + i)); for (const k of [-1, 1]) bol(c, 0, k * .8, .3, .8 * v, k * .4); c.restore(); } } },
  { re: /drake/i, id: 'draak', teken: 'M12 22C6 20 4 15.500 6 11 7 13 8.500 13.500 9 12.500 8 8.500 10 4.500 13.500 2 13 6 17 8 18.500 12.500 19.700 17 16.500 20.800 12 22ZM12 22C9.500 20 9.500 17 12 14.500 14.500 17 14.500 20 12 22',
    // Vleugelbeen met schubben, en een klauw aan elke punt.
    boog: { w: .35, b: .12, m: 1.3, krul: .55, knik: .026, d: (q) => .013 * (1 - q * .5) + .004 * Math.exp(-(((q - .28) / .07) ** 2)), punt: 'vlam',
      nerf: (c, t, f, S) => armen(z => { for (let i = 0; i < 13; i++) op(c, z * (.92 - i * .064), f, () => { c.fillStyle = i % 2 ? meng(S.kleur, '#000000', .3) : meng(S.kleur, S.lijn, .35); const r = _vorm.d(.92 - i * .064); vul(c, [[-.012, -r], [.004, -r * .8], [.013, 0], [.004, r * .8], [-.012, r]]); }); op(c, z, f, () => { c.fillStyle = '#120b06'; vul(c, [[-.012, -.012], [.05, -.022], [-.006, .014]]); c.fillStyle = '#e8dcc0'; vul(c, [[-.008, -.008], [.04, -.018], [-.004, .009]]); }); }) },
    stof: (c, i) => { c.beginPath(); c.moveTo(-1, 0); c.quadraticCurveTo(0, -.7, .8, 0); c.quadraticCurveTo(0, .7, -1, 0); c.fill(); }, vuur: true,
    // Je Drake Companion vliegt mee.
    bij: (c, t, f, S, rand) => { const m = Math.min(.3, rand * .42); c.save(); c.translate(-Math.min(.52, rand - m * .72) + Math.sin(t * .8) * .02, -.2 + Math.sin(t * 1.9) * .015); c.scale(m, m); lijf(c, 'draak', t * 1.6, 0, meng(S.kleur, '#000000', .35), S.lijn); c.restore(); } },
  { re: /hollow/i, id: 'hollow', teken: 'M12 2V22M12 7 7 3.500M12 7 17 3.500M12 12 5.500 8.500M12 12 18.500 8.500M12 17 7 14M12 17 17 14M8.500 20.500 12 22 15.500 20.500',
    // Dood hout: krom gegroeid, met kwasten.
    boog: { w: .36, b: .09, m: 1.6, krul: .4, hout: '#4a4038', d: (q) => .011 * (1 - q * .55) * (1 + .3 * Math.sin(q * 23)), ruw: (k) => Math.sin(k * 11 + 1) * .008 + Math.sin(k * 27) * .003, punt: 'doorn',
      nerf: (c, t, f) => { armen(z => { for (const q of [.3, .55, .78]) op(c, z * (q + (z > 0 ? .05 : 0)), f, () => { c.strokeStyle = '#1c1612'; c.lineWidth = .002; for (const r of [.006, .003]) { c.beginPath(); c.ellipse(0, 0, r * 1.5, r, 0, 0, TAU); c.stroke(); } }); }); } },
    stof: (c, i) => { c.rotate(i); vul(c, [[-.8, 0], [0, -.4], [.8, 0], [0, .16]]); },
    bij: (c, t, f, S) => { c.strokeStyle = c.fillStyle = meng(S.kleur, '#000000', .35); c.lineCap = 'round'; for (const k of [-1, 1]) for (const q of [0, 1]) { c.lineWidth = .005 - q * .0015; c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = boogPunt(k * i / 43, f); c.lineTo(x, y + Math.sin(i * .7 + q * 3) * .013); } c.stroke(); } langs(f, 7, (x, y, i, k) => vul(c, [[x - .006, y], [x + .006, y], [x + k * .01, y + (i % 2 ? .034 : -.034)]])); c.save(); c.shadowColor = S.lijn; c.shadowBlur = 12; c.fillStyle = S.lijn; for (const k of [-1, 1]) { const [x, y] = boogPunt(k * .1, f); bol(c, x, y, .005, .003); } c.restore(); } },
  { re: /winter/i, id: 'winter', rijp: true, teken: 'M12 2V22M3.300 7 20.700 17M20.700 7 3.300 17M12 5.500 9.500 3.500M12 5.500 14.500 3.500M12 18.500 9.500 20.500M12 18.500 14.500 20.500M6.300 8.700 3.300 9.500M6.300 8.700 5.700 5.700M17.700 15.300 20.700 14.500M17.700 15.300 18.300 18.300M17.700 8.700 20.700 9.500M17.700 8.700 18.300 5.700M6.300 15.300 3.300 14.500M6.300 15.300 5.700 18.300',
    // Uit ijs gebroken: rechte vlakken en scherpe knikken.
    boog: { w: .36, b: .09, m: 1.5, krul: .3, hout: '#a9d3e8', pees: '#f4fbff', d: (q) => .014 * (1 - q * .6) * (1 - .45 * Math.abs(((q * 5) % 1) * 2 - 1)), punt: 'ijs',
      nerf: (c, t, f) => { c.strokeStyle = '#ffffff'; c.lineWidth = .002; armen(z => { for (let i = 0; i < 5; i++) op(c, z * (.1 + i * .2), f, () => { c.globalAlpha = .85; c.beginPath(); c.moveTo(-.022, 0); c.lineTo(0, -.009); c.lineTo(.022, 0); c.lineTo(0, .009); c.closePath(); c.stroke(); }); }); } },
    stof: (c, i) => { c.rotate(i); ster(c, 6, .9, .2); },
    bij: (c, t, f, S) => { langs(f, 7, (x, y, i, k) => { c.fillStyle = i % 2 ? '#f4fbff' : S.lijn; c.globalAlpha = .85; vul(c, [[x - .008, y], [x + .008, y], [x + k * .003, y + .02 + (i * 7 % 4) * .011]]); }); c.globalAlpha = 1; } },
  { re: /primeval/i, id: 'oer', teken: 'M12 22V11M12 15C8 15 5 13 4 9 8 8.500 11 10 12 13M12 12C12 7 15 4 20 3.500 20.500 8 17.500 12 12 12M12 22 8 20M12 22 16 20',
    // Een tak zoals hij van de boom kwam, met zijtakken en al.
    boog: { w: .37, b: .08, m: 1.7, krul: .2, hout: '#7a5a38', d: (q) => .013 * (1 - q * .6) * (1 + .12 * Math.sin(q * 31)), ruw: (k) => Math.sin(k * 8) * .005, punt: 'steen',
      nerf: (c, t, f) => armen(z => { [.34, .6, .84].forEach((q, i) => op(c, z * q, f, () => { for (const [b, k] of [[.012, '#120b06'], [.006, '#8a6842']]) { c.strokeStyle = k; c.lineWidth = b; c.beginPath(); c.moveTo(0, 0); c.lineTo(.026, (i % 2 ? 1 : -1) * z * .03); c.stroke(); } })); }) },
    stof: (c, i) => { c.rotate(i); c.beginPath(); c.moveTo(-.9, 0); c.quadraticCurveTo(0, -.7, .9, 0); c.quadraticCurveTo(0, .7, -.9, 0); c.fill(); },
    bij: (c, t, f, S) => langs(f, 6, (x, y, i, k) => { c.save(); c.translate(x, y); c.rotate(k * (i % 2 ? .8 : -2.2) + Math.sin(t + i) * .1); c.fillStyle = i % 2 ? S.lijn : S.kleur; bol(c, .017, 0, .019, .009); c.restore(); }) },
];
const GEWOON = { id: '', teken: 'M12 2V22M2 12H22M12 6A6 6 0 1 0 12 18A6 6 0 1 0 12 6', stof: (c) => bol(c, 0, 0, .5), bij: null };
/** Hoe deze Ranger jaagt; een onbekende subclass krijgt de kleur van zijn dobbelsteen. */
export function jager(sub) {
  const j = zoek(JAGERS, sub) || GEWOON, s = stijl('ranger', sub) || { kleur: '#4e5a2e', lijn: '#d8c88a', inkt: '#fff4d0' };
  // Op een steen mag de lijn donker zijn; een teken dat moet gloeien niet. Dan de inkt.
  const helder = (k) => [1, 3, 5].reduce((n, i) => n + parseInt(k.slice(i, i + 2), 16), 0), S = { ...s, lijn: helder(s.lijn) > 330 ? s.lijn : s.inkt };
  return { ...j, S, boog: { ...VORM, ...j.boog }, gloed: meng(S.lijn, '#ffffff', .25), hout: meng('#6b4424', s.kleur, .35) };
}
