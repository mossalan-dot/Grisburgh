// ════════════════════════════════════════════════════════════════════════════
//  PATRON — wie er aan de andere kant van het contract zit
// ════════════════════════════════════════════════════════════════════════════
// Elke patron is een oog dat je aankijkt, met om hem heen wat hij is: horens en
// vlammen, tentakels, vleugels, ranken. Alles is getekend uit één vorm, een
// slurf: een lijn die krult en naar de punt toe dunner wordt. Een horen, een
// tentakel en een rookpluim verschillen alleen in hoe hard hij krult.
//
// De helft wordt getekend en daarna gespiegeld. Het oog leeft: het knippert, kijkt
// naar je muis en schrikt op als je iets tekent (zie `kijk`).
import { reeks } from './sigil.js?v=4';

const TAU = Math.PI * 2, r1 = (x) => Math.round(x * 10) / 10;

/** De middellijn van een slurf: begin, richting (graden), lengte, en per stukje hoeveel hij draait. */
function lijn(x, y, h, lang, krul, n = 46) {
  const p = [[x, y]]; h *= Math.PI / 180;
  for (let i = 0; i < n; i++) { h += krul(i / n) * lang / n / 100; x += Math.cos(h) * lang / n; y += Math.sin(h) * lang / n; p.push([x, y]); }
  return p;
}
const normaal = (p, i) => { const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
/** Van middellijn naar gevulde vorm; `dik(t)` is de halve breedte op dat punt. */
function vorm(p, dik) {
  const a = [], b = [];
  p.forEach(([x, y], i) => { const [n, m] = normaal(p, i), w = dik(i / (p.length - 1)); a.push(`${r1(x + n * w)} ${r1(y + m * w)}`); b.unshift(`${r1(x - n * w)} ${r1(y - m * w)}`); });
  return `M${a.join('L')}L${b.join('L')}Z`;
}
const vul = (d, k = '') => `<path d="${d}"${k ? ` class="${k}"` : ''}/>`;
const bol = (x, y, r, k = '') => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"${k ? ` class="${k}"` : ''}/>`;

function tentakel(x, y, h, lang, krul, dik) {
  const p = lijn(x, y, h, lang, krul), w = (t) => dik * (1 - t) ** .75 + .8;
  let u = vul(vorm(p, w));
  // Zuignappen aan de binnenkant, kleiner naar de punt.
  for (let i = 5; i < p.length - 7; i += 2) { const t = i / p.length, [n, m] = normaal(p, i), k = krul(t) > 0 ? 1 : -1; u += bol(p[i][0] + n * w(t) * .45 * k, p[i][1] + m * w(t) * .45 * k, w(t) * .3, 'pt-licht'); }
  return u;
}
function horen(x, y, h, lang, krul, dik) {
  const p = lijn(x, y, h, lang, krul), w = (t) => dik * (1 - t ** 1.4) + .4; let u = vul(vorm(p, w));
  for (let i = 3; i < p.length - 6; i += 2) { const [n, m] = normaal(p, i), t = i / p.length, d = w(t) * .92, q = p[i + 1]; u += `<path class="pt-ribbel" d="M${r1(p[i][0] - n * d)} ${r1(p[i][1] - m * d)}Q${r1(q[0])} ${r1(q[1])} ${r1(p[i][0] + n * d)} ${r1(p[i][1] + m * d)}"/>`; }
  return u;
}
const vlam = (x, y, b, h, s) => `M${r1(x - b)} ${y}C${r1(x - b * 1.2)} ${r1(y - h * .45)} ${r1(x + s * .2)} ${r1(y - h * .5)} ${r1(x + s)} ${r1(y - h)}C${r1(x + s * .4 + b * .9)} ${r1(y - h * .6)} ${r1(x + b * 1.3)} ${r1(y - h * .35)} ${r1(x + b)} ${y}Z`;
const veer = (x, y, h, l, b) => { const c = Math.cos(h), s = Math.sin(h), q = (a, d) => `${r1(x + c * a - s * d)} ${r1(y + s * a + c * d)}`; return vul(`M${q(0, -b * .4)}C${q(l * .4, -b)} ${q(l * .8, -b)} ${q(l, 0)}C${q(l * .8, b * .7)} ${q(l * .3, b * .8)} ${q(0, b * .4)}Z`) + `<path class="pt-ribbel" d="M${q(l * .08, 0)}L${q(l * .9, 0)}"/>`; };
const blad = (x, y, h, l) => { const c = Math.cos(h), s = Math.sin(h), q = (a, d) => `${r1(x + c * a - s * d)} ${r1(y + s * a + c * d)}`; return vul(`M${q(0, 0)}C${q(l * .3, -l * .42)} ${q(l * .75, -l * .3)} ${q(l, 0)}C${q(l * .7, l * .3)} ${q(l * .3, l * .36)} ${q(0, 0)}Z`) + `<path class="pt-ribbel" d="M${q(l * .1, 0)}L${q(l * .85, 0)}"/>`; };

// De rechterhelft per patron, rond het oog op (0,0). Het oog is 74 breed en 46 hoog.
const TEKEN = {
  hoorns: (los) => horen(34, -38, -40, 330, (t) => 1.1 + t * 3.4, 21) + horen(66, -14, -6, 120, () => -1.5, 9)
    + Array.from({ length: 15 }, (_, i) => vul(vlam(8 + i * 19, 84, 8 + los() * 6, (34 + los() * 34) * (1 - i / 21), (los() - .3) * 20), i % 3 === 1 ? 'pt-gloei' : '')).join(''),
  vleugels: () => [[13, 250, 15, -27, 22], [11, 172, 13, -25, 12], [9, 102, 11, -22, 2]].map(([n, l, b, van, y]) =>
    Array.from({ length: n }, (_, i) => { const t = i / (n - 1), h = (van + t * 50) * Math.PI / 180; return veer(58 + t * 10, y - 30 + t * 32, h, l * (1 - t * .5), b * (1 - t * .3)); }).join('')).join('')
    + Array.from({ length: 5 }, (_, i) => vul(`M${-3 + i * 15} ${-56 + i * 3}L${r1(1 + i * 21)} ${-96 + i * 9 + (i % 2) * 14}L${4 + i * 15} ${-55 + i * 3}Z`, 'pt-gloei')).join(''),
  tentakels: () => tentakel(48, -34, -40, 300, (t) => .5 + t * 3.1, 16) + tentakel(70, -8, 4, 330, (t) => -1.3 + t * 5.6, 15) + tentakel(56, 26, 34, 270, (t) => -.7 - t * 3.6, 14) + tentakel(24, 42, 62, 120, (t) => -2.4 - t * 4, 10) + tentakel(22, -46, -72, 110, (t) => 1.6 + t * 5, 9),
  ranken: (los) => [[60, -30, -26, 300, (t) => (t < .45 ? 1.9 : -1 - t * 3.4), 4.500], [72, 6, 14, 290, (t) => (t < .5 ? -1.5 : 2.6 + t * 2), 4.500], [30, 40, 26, 200, (t) => -1.8 + t * 4, 3.500]].map(([x, y, h, l, k, d]) => {
    const p = lijn(x, y, h, l, k); let u = vul(vorm(p, (t) => d * (1 - t) + .9));
    for (let i = 5; i < p.length - 2; i += 4) { const [n, m] = normaal(p, i), z = (i >> 2) % 2 ? 1 : -1; u += blad(p[i][0], p[i][1], Math.atan2(m * z, n * z) + (los() - .5) * .7 - z * .5, 15 + los() * 12); if (i % 3 === 0) u += vul(`M${r1(p[i][0])} ${r1(p[i][1])}l${r1(-n * z * 9 + 2)} ${r1(-m * z * 9)}l3 1Z`); }
    const e = p.at(-1); return u + Array.from({ length: 6 }, (_, i) => bol(e[0] + Math.cos(i * TAU / 6) * 6, e[1] + Math.sin(i * TAU / 6) * 6, 4.200, 'pt-gloei')).join('') + bol(e[0], e[1], 3.500);
  }).join(''),
  klingen: () => [-34, -21, -8, 5, 18].map((g, i) => { const l = [176, 232, 268, 272, 240][i]; return `<g transform="rotate(${g}) translate(74 0)"><path d="M26-6L${l - 22}-5 ${l} 0 ${l - 22} 5 26 6Z"/><path class="pt-ribbel" d="M30 0H${l - 24}"/><path d="M18-19C24-8 24 8 18 19L25 19C30 8 30-8 25-19Z"/><path d="M0-3.500H20V3.500H0Z"/>${bol(-3, 0, 6, 'pt-gloei')}</g>`; }).join(''),
  botten: () => [-37, -20, -4, 12, 27].map((g, i) => { const L = [[40, 32, 26], [50, 40, 32], [54, 44, 36], [50, 40, 32], [40, 32, 25]][i]; let x = 72, u = ''; for (const [k, l] of L.entries()) { const b = 8 - k * 1.800; u += `<path d="M${x} ${-b}C${x + 6} ${-b - 3} ${x + 8} ${-b * .45} ${x + 14} ${-b * .5}H${x + l - 12}C${x + l - 7} ${-b * .5} ${x + l - 6} ${-b - 2} ${x + l} ${-b}C${x + l + 4} ${-b * .3} ${x + l + 4} ${b * .3} ${x + l} ${b}C${x + l - 6} ${b + 2} ${x + l - 7} ${b * .5} ${x + l - 12} ${b * .5}H${x + 14}C${x + 8} ${b * .45} ${x + 6} ${b + 3} ${x} ${b}C${x - 4} ${b * .3} ${x - 4} ${-b * .3} ${x} ${-b}Z"/>`; x += l + 5; } return `<g transform="rotate(${g})">${u}<path d="M${x}-4L${x + 26} 3 ${x} 5Z"/></g>`; }).join(''),
  rook: () => [[58, -30, -26, 280, (t) => 1.4 - t * 6.4, 13], [74, -6, -2, 300, (t) => -1.2 + t * 5.4, 14], [60, 24, 20, 270, (t) => .5 - t * 5, 13], [30, 42, 70, 150, (t) => -4 + t * 9, 8]].map(([x, y, h, l, k, d]) => vul(vorm(lijn(x, y, h, l, k), (t) => d * Math.sin(Math.min(1, t * 2.2 + .25) * Math.PI / 2) * (1 - t) ** .8 + .7))).join('')
    + [[150, -66], [214, -14], [180, 58], [262, 40]].map(([x, y]) => vul(`M${x} ${y - 12}Q${x + 2} ${y - 2} ${x + 9} ${y}Q${x + 2} ${y + 2} ${x} ${y + 12}Q${x - 2} ${y + 2} ${x - 9} ${y}Q${x - 2} ${y - 2} ${x} ${y - 12}Z`, 'pt-gloei')).join(''),
};
// `ogen` zijn er nog meer: die staan verstopt tussen de rest.
const PATRONEN = [
  { re: /archfey|\bfey\b/i, naam: 'Archfey', lak: '#7d2a63', gloed: '#f08ad8', pupil: 'blad', teken: 'ranken' },
  { re: /celestial/i, naam: 'Celestial', lak: '#835a08', gloed: '#ffcf52', pupil: 'zon', teken: 'vleugels' },
  { re: /fiend/i, naam: 'Fiend', lak: '#8d1a10', gloed: '#ff6a1f', pupil: 'geit', teken: 'hoorns' },
  { re: /old one/i, naam: 'Great Old One', lak: '#1d5c4a', gloed: '#4fe0ac', pupil: 'spleet', teken: 'tentakels', ogen: [[150, -70, .2], [226, 6, .16], [128, 62, .17]] },
  { re: /fathomless/i, naam: 'Fathomless', lak: '#13506e', gloed: '#48bdf0', pupil: 'rond', teken: 'tentakels' },
  { re: /hexblade/i, naam: 'Hexblade', lak: '#3b3b55', gloed: '#a9a6ff', pupil: 'spleet', teken: 'klingen' },
  { re: /undead|undying/i, naam: 'Undead', lak: '#47523a', gloed: '#a5e87c', pupil: 'rond', teken: 'botten' },
  { re: /vestige/i, naam: 'Vestige', lak: '#5a4a66', gloed: '#d8b4f0', pupil: 'zon', teken: 'botten' },
  { re: /genie/i, naam: 'Genie', lak: '#1a6072', gloed: '#4fdcd6', pupil: 'spleet', teken: 'rook' },
];
const ONBEKEND = { naam: '', lak: '#47336b', gloed: '#b48cff', pupil: 'spleet', teken: 'rook', ogen: [[168, 20, .18]] };
/** Wie hoort er bij deze subclass? Onbekend of leeg geeft een oog in de rook, met zijn eigen naam eronder. */
export function patronVan(subclass) {
  const s = String(subclass || '').trim(), p = PATRONEN.find(x => x.re.test(s));
  return p || { ...ONBEKEND, naam: s.replace(/^the\s+/i, '').replace(/\s*patron$/i, '') };
}

const PUPIL = {
  rond: '<circle r="10"/>',
  spleet: '<path d="M0-27Q8 0 0 27Q-8 0 0-27Z"/>',
  geit: '<path d="M-19-6.500Q0-9 19-6.500Q22 0 19 6.500Q0 9-19 6.500Q-22 0-19-6.500Z"/>',
  blad: '<path d="M0-20C5-6 14-5 20 0 14 5 5 6 0 20-5 6-14 5-20 0-14-5-5-6 0-20Z"/>',
  zon: `<circle r="8.500"/><g stroke="currentColor" stroke-width="2.400" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M0-13V-${i % 2 ? 18 : 22}" transform="rotate(${i * 30})"/>`).join('')}</g>`,
};
/** Het oog, open voor `o` (0 dicht, 1 open, iets erboven geschrokken). */
const lidBoven = (o) => `M-74 2C-46 ${r1(-46 * o - 2)} -18 ${r1(-54 * o)} 6 ${r1(-53 * o)}C36 ${r1(-51 * o)} 58 ${r1(-26 * o)} 76 -4`;
const amandel = (o) => `${lidBoven(o)}C54 ${r1(24 * o + 4)} 28 ${r1(42 * o + 2)} 0 ${r1(43 * o + 2)}C-30 ${r1(42 * o + 2)} -54 ${r1(22 * o + 4)} -74 2Z`;
const oog = (id, p, x = 0, y = 0, s = 1) => `<g class="pt-oog" data-s="${s}" transform="translate(${x} ${y}) scale(${s})">
  <path class="pt-kas" d="${amandel(1.18)}" transform="scale(1.06)"/>
  <clipPath id="${id}"><path class="pt-lid" d="${amandel(1)}"/></clipPath>
  <g clip-path="url(#${id})"><path class="pt-wit" d="M-90-70H90V70H-90Z"/><g class="pt-iris"><circle class="pt-bal" r="33"/><g class="pt-stralen">${Array.from({ length: 36 }, (_, i) => `<path d="M0-${12 + (i % 3) * 3}V-31" transform="rotate(${i * 10})"/>`).join('')}</g><circle class="pt-rand" r="32"/><g class="pt-pupil">${PUPIL[p.pupil]}</g><circle class="pt-glim" cx="-10" cy="-12" r="5"/></g><path class="pt-schaduw" d="M-90-70H90V-22Q0-44-90-22Z"/></g>
  <path class="pt-wimper" d="${lidBoven(1)}"/></g>`;

/** De hele kop: `naam` maakt de id's uniek. */
export function patronSvg(p, naam) {
  const helft = TEKEN[p.teken](reeks(p.naam || 'patron')), meer = (p.ogen || []).flatMap(([x, y, s]) => [[x, y, s], [-x, y + 4, s]]);
  return `<svg class="pt" viewBox="-360 -118 720 214" aria-hidden="true" style="--lak:${p.lak};--gloed:${p.gloed}">
    <g class="pt-lijf">${helft}</g><g class="pt-lijf" transform="scale(-1 1)">${helft}</g>
    ${meer.map(([x, y, s], i) => oog(`${naam}-${i}`, p, x, y, s)).join('')}${oog(`${naam}-m`, p)}</svg>`;
}

/**
 * Laat de ogen in `el` leven. Geeft `{schrik(x, y), stop}`: bij `schrik` sperren ze
 * open en kijken ze even naar dat punt op het scherm.
 */
export function kijk(el) {
  const rustig = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const ogen = [...el.querySelectorAll('.pt-oog')].map((g, i) => ({ g, s: +g.dataset.s, lid: g.querySelector('.pt-lid'), wimper: g.querySelector('.pt-wimper'), iris: g.querySelector('.pt-iris'), pupil: g.querySelector('.pt-pupil'), x: 0, y: 0, o: 0, knip: 900 + i * 370 + Math.random() * 900 }));
  if (rustig || !ogen.length) return { schrik() {}, stop() {} };
  let muis = null, schrikTot = 0, doel = null, loopt = true, zwerf = [0, 0], zwerfTot = 0; const begin = performance.now();
  const zie = (e) => { if (e.pointerType === 'mouse') muis = [e.clientX, e.clientY, performance.now()]; };
  window.addEventListener('pointermove', zie, { passive: true });
  const beeld = (t) => {
    if (!loopt || !el.isConnected) return stop();
    const schrikt = t < schrikTot, volgt = schrikt ? doel : muis && t - muis[2] < 4000 ? muis : null;
    if (t > zwerfTot) { zwerf = [(Math.random() - .5) * 1.7, (Math.random() - .35) * 1.1]; zwerfTot = t + 900 + Math.random() * 2600; }
    for (const e of ogen) {
      let [dx, dy] = zwerf;
      if (volgt) { const b = e.g.getBoundingClientRect(), a = volgt[0] - b.x - b.width / 2, c = volgt[1] - b.y - b.height / 2, l = Math.hypot(a, c), f = Math.min(1, l / 240) / (l || 1); dx = a * f; dy = c * f; }
      const v = schrikt ? .35 : volgt ? .16 : .09;
      e.x += (dx * 25 - e.x) * v; e.y += (dy * 13 - e.y) * v;
      if (t - begin > e.knip) e.knip = t - begin + 2200 + Math.random() * 4200;
      const dicht = e.knip - (t - begin), nu = dicht < 190 && !schrikt ? Math.abs(dicht - 95) / 95 : schrikt ? 1.17 : 1;
      e.o += (nu - e.o) * .42;
      e.lid.setAttribute('d', amandel(e.o)); e.wimper.setAttribute('d', lidBoven(e.o));
      e.iris.setAttribute('transform', `translate(${r1(e.x)} ${r1(e.y)})`);
      e.pupil.setAttribute('transform', `scale(${schrikt ? .62 : r1((1 + Math.sin(t / 900) * .05) * 100) / 100})`);
    }
    requestAnimationFrame(beeld);
  };
  const stop = () => { loopt = false; window.removeEventListener('pointermove', zie); };
  requestAnimationFrame(beeld);
  return { schrik(x, y) { doel = [x, y]; schrikTot = performance.now() + 750; }, stop };
}

/** Het zegel dat onder een artikel staat: het oog, klein, in lak gedrukt. */
export const zegel = (p) => `<svg class="pc-zegel" viewBox="-50 -50 100 100" aria-hidden="true" style="--lak:${p.lak}">
  <path class="pc-lak" d="M2-44C16-47 24-37 33-31 45-24 42-10 45 1 48 15 37 22 31 32 23 44 10 41-2 44-16 47-23 36-33 31-45 24-42 10-45-2-47-16-36-22-30-32-22-43-10-41 2-44Z"/>
  <circle class="pc-put" r="31"/><g class="pc-druk"><path d="M-24 1Q0-21 24 1Q0 20-24 1Z"/><g transform="scale(.42)">${PUPIL[p.pupil]}</g>${[-1, 0, 1].map(i => `<path d="M0-19V-25" transform="rotate(${i * 28})"/>`).join('')}</g></svg>`;
