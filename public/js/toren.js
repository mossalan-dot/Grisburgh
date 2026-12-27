// Wat je vanuit de klokkentoren ziet: de lucht van je domein, het kerkhof met zijn
// ondoden, de stenen boog, en de klok zelf. Alles is getekend in een vak waar 1 de
// hoogte van het beeld is en x = 0 het midden. klok.js laat het bewegen.
import { meng, stijl, zoek } from './subklasse.js?v=1';
const TAU = Math.PI * 2;

// ── De domeinen ── `metaal` is de klok (donker, midden, licht), `lucht` van boven naar de
// horizon, `licht` de kleur van een slag, `f` hoe laag hij klinkt, `teken` het beeldmerk in
// een vak van 24, `deel` wat er na een slag door de lucht komt (zelfde vak), `weer` wat de
// laatste slag met de lucht doet, `hemel` wat er hangt en `om` wat er aan de boog groeit.
export const TORENS = [
  { re: /\blife\b/i, id: 'life', metaal: ['#6a3d10', '#d79a3c', '#ffe9a8'], lucht: ['#1c2350', '#6a4a72', '#e8a080'], licht: '#ffd9a0', f: 196, hemel: 'maan', om: 'rozen', weer: 'bloei',
    teken: 'M12 21C4 15 2 11 2 7.500A5 5 0 0 1 12 6A5 5 0 0 1 22 7.500C22 11 20 15 12 21ZM11 8.500V11H8.500V13H11V16.500H13V13H15.500V11H13V8.500Z', deel: 'M12 21C5 17 4 9 12 3C20 9 19 17 12 21Z' },
  { re: /twilight/i, id: 'twilight', metaal: ['#2a2348', '#6d5fa6', '#d8ccff'], lucht: ['#0e1034', '#4a3470', '#f0a060'], licht: '#ffc890', f: 147, hemel: 'sikkel', om: 'sterren', weer: 'schemer',
    teken: 'M15 2A10 10 0 1 0 22 16A8.500 8.500 0 1 1 15 2ZM18.500 4 19.300 6.700 22 7.500 19.300 8.300 18.500 11 17.700 8.300 15 7.500 17.700 6.700Z', deel: 'M12 2 14 10 22 12 14 14 12 22 10 14 2 12 10 10Z' },
  { re: /\blight\b/i, id: 'light', metaal: ['#7a4a08', '#f0bc3c', '#fffbd8'], lucht: ['#27407e', '#b06a5c', '#ffd27a'], licht: '#fff0b0', f: 262, hemel: 'gloren', om: '', weer: 'dageraad',
    teken: 'M12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7ZM11 0H13V5H11ZM11 19H13V24H11ZM0 11H5V13H0ZM19 11H24V13H19ZM3 4.400 4.400 3 8 6.600 6.600 8ZM16 17.400 17.400 16 21 19.600 19.600 21ZM19.600 3 21 4.400 17.400 8 16 6.600ZM6.600 16 8 17.400 4.400 21 3 19.600Z', deel: 'M11 1H13L14.500 12L13 23H11L9.500 12Z' },
  { re: /\bwar\b/i, id: 'war', metaal: ['#33343a', '#80858f', '#eef2f8'], lucht: ['#1c1220', '#6e2a28', '#d8703c'], licht: '#ffb070', f: 131, hemel: 'rook', om: 'banieren', weer: 'zwaarden',
    teken: 'M3 2 6 2 18 15 20 13 21.500 14.500 19 17 22 20 20 22 17 19 14.500 21.500 13 20 15 18 3 5ZM21 2 18 2 13 7.500 15 9.700 21 5ZM11 12.800 9 10.600 6 14 4 13 2.500 14.500 5 17 2 20 4 22 7 19 9.500 21.500 11 20 9 18 13 14.200Z', deel: 'M12 1 14 4V16H17V18H13.200V23H10.800V18H7V16H10V4Z' },
  { re: /trickery/i, id: 'trickery', metaal: ['#1f3a30', '#4f9076', '#c8ffd8'], lucht: ['#0c1a22', '#1f4a48', '#7ab070'], licht: '#a8f4a0', f: 220, hemel: 'maan', om: 'klimop', weer: 'dubbel',
    teken: 'M2 5C8 7 16 7 22 5C23 13 19 20 12 21C5 20 1 13 2 5ZM5.500 10C7 13 10 13 11 11C9.500 9 7 9 5.500 10ZM18.500 10C17 9 14.500 9 13 11C14 13 17 13 18.500 10ZM8 16C10.500 18 14.500 17.500 17 15C14 16 11 16 8 16Z', deel: 'M2 5C8 7 16 7 22 5C23 13 19 20 12 21C5 20 1 13 2 5ZM5.500 10C7 13 10 13 11 11C9.500 9 7 9 5.500 10ZM18.500 10C17 9 14.500 9 13 11C14 13 17 13 18.500 10Z' },
  { re: /knowledge/i, id: 'knowledge', metaal: ['#4a3216', '#a87c3e', '#f6deaa'], lucht: ['#0c1a3c', '#2c4c84', '#90b0d0'], licht: '#cfe2ff', f: 175, hemel: 'sterren', om: 'boeken', weer: 'bladzijden',
    teken: 'M12 6C9 3.500 5 3.500 2 4.500V19C5 18 9 18 12 20.500C15 18 19 18 22 19V4.500C19 3.500 15 3.500 12 6ZM11 8V17C9 16 6.500 15.800 4 16.200V6.500C6.500 6 9 6.500 11 8ZM13 8C15 6.500 17.500 6 20 6.500V16.200C17.500 15.800 15 16 13 17Z', deel: 'M4 3H17L20 6V21H4ZM7 8H17V9.200H7ZM7 11.500H17V12.700H7ZM7 15H14V16.200H7Z' },
  { re: /nature/i, id: 'nature', metaal: ['#264234', '#5c8a6a', '#cdeccc'], lucht: ['#10242c', '#3a6a58', '#cfd88a'], licht: '#d4f58a', f: 165, hemel: 'maan', om: 'klimop', weer: 'blaadjes',
    teken: 'M21 2C9 2 3 8 3 15C3 17 3.500 18.500 4 19.500L2 22 3.500 23 5.500 20.700C14 23 21 15 21 2ZM18 5C15 10 11 14.500 6.500 18.500C10 13 13.500 8.500 18 5Z', deel: 'M21 3C9 3 4 9 4 15C4 17 4.500 18.500 5 19.500L3 22 4.500 23 6.500 20.700C14 22 20 14 21 3Z' },
  { re: /tempest/i, id: 'tempest', metaal: ['#22384a', '#567c96', '#dcf4ff'], lucht: ['#060d1a', '#1d3850', '#587890'], licht: '#bfe8ff', f: 110, hemel: 'wolken', om: '', weer: 'onweer',
    teken: 'M14 1 4 13.500H11L8.500 23 20 9.500H12.500Z', deel: 'M12 2C16 10 18 13 18 16A6 6 0 0 1 6 16C6 13 8 10 12 2Z' },
  { re: /\bdeath\b/i, id: 'death', metaal: ['#16161a', '#4a4a50', '#c0c4b8'], lucht: ['#08080c', '#26262c', '#666a58'], licht: '#cfe6a8', f: 98, hemel: 'maan', om: 'schedels', weer: 'schimmen',
    teken: 'M12 1.500C6 1.500 2.500 5.500 2.500 10.500C2.500 14 4.500 16 6.500 17V21.500H17.500V17C19.500 16 21.500 14 21.500 10.500C21.500 5.500 18 1.500 12 1.500ZM8 9A2.500 2.500 0 1 0 8 14A2.500 2.500 0 1 0 8 9ZM16 9A2.500 2.500 0 1 0 16 14A2.500 2.500 0 1 0 16 9ZM12 14 10.500 17H13.500Z', deel: 'M4 22C6 12 4 8 8 5C12 1 18 4 17 9C21 8 21 13 17 14C13 15 14 18 20 21C14 23 9 23 4 22Z' },
  { re: /arcana/i, id: 'arcana', metaal: ['#25215c', '#645cc8', '#dad6ff'], lucht: ['#0c0a2c', '#352c7a', '#a078c8'], licht: '#c8c0ff', f: 247, hemel: 'sterren', om: 'runen', weer: 'runen',
    teken: 'M12 1 15 8.500 23 9.200 17 14.500 19 22.500 12 18 5 22.500 7 14.500 1 9.200 9 8.500ZM12 6 10.300 10.300 5.800 10.700 9.300 13.700 8.100 18.200 12 15.700 15.900 18.200 14.700 13.700 18.200 10.700 13.700 10.300Z', deel: 'M11 2H13V9L19 5V8L13 12V22H11V15L5 19V16L11 12Z' },
  { re: /forge/i, id: 'forge', metaal: ['#3c1408', '#b04a1c', '#ffd890'], lucht: ['#180a0a', '#5a2212', '#e07828'], licht: '#ffb850', f: 123, hemel: 'rook', om: 'kettingen', weer: 'vonken',
    teken: 'M4 3H16C19 3 21 5 22 8H15V10H13V22H9V10H4Z', deel: 'M12 3 14 11 12 21 10 11Z' },
  { re: /grave/i, id: 'grave', metaal: ['#36363a', '#8a8a8c', '#f4f2ea'], lucht: ['#14141c', '#4a4854', '#b0a8a0'], licht: '#f2ead0', f: 104, hemel: 'mist', om: 'klimop', weer: 'schimmen',
    teken: 'M5 23V9A7 7 0 0 1 19 9V23ZM11 7V10H8V12H11V18H13V12H16V10H13V7Z', deel: 'M12 22C5 21 4 14 8 11C5 7 9 2 12 6C15 2 19 7 16 11C20 14 19 21 12 22Z' },
  { re: /\border\b/i, id: 'order', metaal: ['#4e5672', '#a9b2cc', '#ffffff'], lucht: ['#1c2a58', '#5a70a8', '#e0d8c4'], licht: '#e8ecff', f: 185, hemel: 'sterren', om: 'banieren', weer: 'ketens',
    teken: 'M11 2H13V4.500L20 6 23.500 14A4.500 4.500 0 0 1 14.500 14L18 7.500 13 6.500V19H17V21.500H7V19H11V6.500L6 7.500 9.500 14A4.500 4.500 0 0 1 .500 14L4 6 11 4.500ZM19 9.500 17 13.500H21ZM5 9.500 3 13.500H7Z', deel: 'M8 5H16A5 5 0 0 1 16 19H8A5 5 0 0 1 8 5ZM9 8.500A3.500 3.500 0 0 0 9 15.500H15A3.500 3.500 0 0 0 15 8.500Z' },
  { re: /peace/i, id: 'peace', metaal: ['#4e7884', '#b4d4da', '#ffffff'], lucht: ['#36608a', '#8cb4cc', '#fbe6d0'], licht: '#ffffff', f: 233, hemel: 'gloren', om: 'rozen', weer: 'duiven',
    teken: 'M22 5C19 4 17.500 6 16.500 8C13 7 10 4 8 1C6 5 7 9 9.500 11.500C7 12 4 12 1 10.500C2 15 6 18.500 11 18.500L9 22.500H12L14 18C19 16.500 20.500 12 20 8.500L23 7Z', deel: 'M3 22C5 12 11 4 22 2C22 10 17 16 9 17C8 18 6 20 4.500 22Z' },
  // Partnerboeken, digitale uitgaven en playtests.
  { re: /blood/i, id: 'blood', metaal: ['#30060c', '#8c1c28', '#ffb8a8'], lucht: ['#14040a', '#4c0e18', '#c04a3c'], licht: '#ff9a88', f: 117, hemel: 'maan', om: 'kettingen', weer: 'bloei',
    teken: 'M12 1C17 9 20 12.500 20 16A8 8 0 0 1 4 16C4 12.500 7 9 12 1ZM8 15A4.500 4.500 0 0 0 12 20V18A2.500 2.500 0 0 1 10 15Z', deel: 'M12 2C16 10 18 13 18 16A6 6 0 0 1 6 16C6 13 8 10 12 2Z' },
  { re: /moon/i, id: 'moon', metaal: ['#2c3a5e', '#8094c4', '#f6f8ff'], lucht: ['#060c24', '#22346a', '#8094c0'], licht: '#dde6ff', f: 208, hemel: 'maan', om: 'sterren', weer: 'schemer',
    teken: 'M17 2A10.500 10.500 0 1 0 17 22A12 12 0 0 1 17 2Z', deel: 'M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4Z' },
  { re: /solidarity/i, id: 'solidarity', metaal: ['#5a3a12', '#c4924a', '#ffeabc'], lucht: ['#2a1c3a', '#a05a50', '#ffc88a'], licht: '#ffe0a0', f: 165, hemel: 'gloren', om: 'banieren', weer: 'ketens',
    teken: 'M8 3A6 6 0 0 0 8 15H10V12.500H8A3.500 3.500 0 0 1 8 5.500H13A3.500 3.500 0 0 1 16 9H18.500A6 6 0 0 0 13 3ZM16 9H14V11.500H16A3.500 3.500 0 0 1 16 18.500H11A3.500 3.500 0 0 1 8 15H5.500A6 6 0 0 0 11 21H16A6 6 0 0 0 16 9Z', deel: 'M8 5H16A5 5 0 0 1 16 19H8A5 5 0 0 1 8 5ZM9 8.500A3.500 3.500 0 0 0 9 15.500H15A3.500 3.500 0 0 0 15 8.500Z' },
  { re: /strength/i, id: 'strength', metaal: ['#4a2814', '#a86a3a', '#ffdcae'], lucht: ['#1e1a2c', '#7a4638', '#e8a460'], licht: '#ffd49a', f: 98, hemel: 'rook', om: 'kettingen', weer: 'vonken',
    teken: 'M7 11V5A2 2 0 0 1 10.500 4 2 2 0 0 1 14 4 2 2 0 0 1 17.500 5.500 2 2 0 0 1 20.500 7.500V14C20.500 19 17 22 12.500 22 8 22 5.500 19 4 14L3.500 11.500A2 2 0 0 1 7 11Z', deel: 'M12 2 20 9 17 21H7L4 9Z' },
  { re: /ambition/i, id: 'ambition', metaal: ['#321040', '#84409c', '#ffe08a'], lucht: ['#120620', '#4a1c5c', '#d08a5c'], licht: '#ffd878', f: 139, hemel: 'sterren', om: 'banieren', weer: 'vonken',
    teken: 'M2 6 7 11 12 3 17 11 22 6 20 18H4ZM4 19.500H20V22H4Z', deel: 'M12 3 21 12 12 21 3 12Z' },
  { re: /zeal/i, id: 'zeal', metaal: ['#5a1c06', '#d8641c', '#fff0a0'], lucht: ['#1a0808', '#80280e', '#ffa030'], licht: '#ffd060', f: 156, hemel: 'rook', om: '', weer: 'vonken',
    teken: 'M13 1C14 6 20 9 20 15.500A8 8 0 0 1 4 15.500C4 11 7 9.500 7.500 6C9.500 7 10.500 9 10.500 11C12.500 8.500 13.500 5 13 1ZM12 13C10 15 9 16.500 9 18A3 3 0 0 0 15 18C15 16.500 14 15 12 13Z', deel: 'M13 2C14 7 19 9 19 15A7 7 0 0 1 5 15C5 11 8 9 9 5C11 7 12 8 12 10C13 8 13 5 13 2Z' },
  { re: /protection/i, id: 'protection', metaal: ['#2c4658', '#7aa4bc', '#f4fcff'], lucht: ['#0e1c34', '#3c6484', '#b8d4d8'], licht: '#d4f0ff', f: 131, hemel: 'maan', om: 'banieren', weer: 'schemer',
    teken: 'M12 1C15 3.500 18.500 4.500 22 4.500C22 13.500 18.500 19.500 12 23C5.500 19.500 2 13.500 2 4.500C5.500 4.500 9 3.500 12 1ZM12 4.500V19.500C16.500 16.500 18.800 12.500 19 7C16.500 6.700 14 6 12 4.500Z', deel: 'M12 2C15 4 18 4.500 21 4.500C21 13 18 19 12 22C6 19 3 13 3 4.500C6 4.500 9 4 12 2Z' },
  { re: /city/i, id: 'city', metaal: ['#38322a', '#8e8470', '#fff0cc'], lucht: ['#131828', '#4a4658', '#e0a868'], licht: '#ffe0a0', f: 175, hemel: 'daken', om: 'kettingen', weer: 'vonken',
    teken: 'M2 22V10L6 6 10 10V22ZM11.500 22V4L14 1 16.500 4V22ZM18 22V12H22.500V22ZM5 12V14.500H7V12ZM13 7V10H15V7ZM5 17V19.500H7V17ZM13 13V16H15V13Z', deel: 'M4 4H20V20H4ZM11 6H6V11H11ZM18 6H13V11H18ZM11 13H6V18H11ZM18 13H13V18H18Z' },
];
const GEWOON = { id: '', metaal: ['#4a3010', '#b07c34', '#f8dc9c'], lucht: ['#0e1430', '#34406e', '#9a8a9a'], licht: '#ffeec0', f: 175, hemel: 'maan', om: '', weer: 'bloei',
  teken: 'M10.500 1H13.500V8H20V11H13.500V23H10.500V11H4V8H10.500Z', deel: 'M12 2 14 10 22 12 14 14 12 22 10 14 2 12 10 10Z' };
/** De toren van een domein. Een zelfverzonnen domein krijgt de kleuren van zijn dobbelsteen, of de gewone klok. */
export function toren(sub) {
  const t = zoek(TORENS, sub); if (t) return t; const s = stijl('cleric', sub);
  return s ? { ...GEWOON, metaal: [meng(s.kleur, '#000000', .55), s.kleur, meng(s.kleur, '#ffffff', .7)], licht: meng(s.lijn, '#ffffff', .4) } : GEWOON;
}

// ── De ondoden ── voeten op (0, 0), één hoog, kijkend naar rechts. `weg` is hoe hard hij
// vlucht (0 tot 1): dan gaan de armen voor het gezicht.
export const ONDOOD = ['zombie', 'skelet', 'geest'];
export function ondode(c, soort, t, weg, kleur, oog, rand) {
  const lijn = (d, ...p) => { c.lineWidth = d; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const bol = (x, y, a, b = a) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
  c.lineCap = c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = kleur; const s = Math.sin(t), k = Math.cos(t);
  if (soort === 'geest') {
    const y = -.1 + s * .03; c.beginPath(); c.moveTo(-.17, y - .1); c.bezierCurveTo(-.24, y - .6, -.16, y - .92, .02, y - .92); c.bezierCurveTo(.2, y - .92, .24, y - .6, .16, y - .12);
    for (let i = 0; i < 4; i++) { const x = .16 - i * .083; c.quadraticCurveTo(x - .02, y + .02 + Math.sin(t * 1.6 + i) * .05, x - .083, y - .1); } c.fill();
    c.lineWidth = .07; c.beginPath(); c.moveTo(.06, y - .56); c.quadraticCurveTo(.24, y - .6 - weg * .1, .3 - weg * .16, y - .5 - weg * .34 + k * .03); c.stroke(); c.fillStyle = oog; bol(.05, y - .74, .024, .034); bol(.14, y - .74, .02, .032); return;
  }
  const dun = soort === 'skelet', b = dun ? .036 : .092, buk = dun ? .05 : .13, heup = [0, -.46], nek = [buk, -.8], hoofd = [buk + (dun ? .03 : .08), dun ? -.91 : -.88], stap = .12 + weg * .1;
  // Benen: de achterste sleept.
  for (const q of [1, -1]) { const vx = q * s * stap, til = Math.max(0, q * k) * .07 * (dun ? 1 : .5); lijn(b, heup[0], heup[1], vx * .55 + .04, -.24, vx, -.02 - til, vx + .07, -.012 - til); }
  if (dun) { lijn(.03, ...heup, buk * .4, -.62, ...nek); for (let i = 0; i < 4; i++) { const y = -.73 + i * .06; lijn(.02, buk * .7 - .075 + i * .008, y + .02, buk * .8, y, buk * .7 + .085 - i * .01, y + .025); } lijn(.045, -.06, -.47, .07, -.47); }
  else { c.beginPath(); c.moveTo(-.11, -.42); c.quadraticCurveTo(-.12, -.72, buk - .06, -.84); c.quadraticCurveTo(buk + .12, -.82, .13, -.44); c.lineTo(.08, -.36); c.lineTo(.03, -.42); c.lineTo(-.02, -.33); c.lineTo(-.07, -.41); c.fill(); }
  for (const q of [0, 1]) { const w = s * .03 * (q ? 1 : -1); if (weg > .3) lijn(b * .8, nek[0], nek[1] + .05, nek[0] + .17, nek[1] + .02 + q * .05, nek[0] + .08, nek[1] - .16 + q * .05); else lijn(b * .8, nek[0], nek[1] + .06, nek[0] + .15, nek[1] + .11 + w + q * .04, nek[0] + .3 - q * .05, nek[1] + .06 + w - q * .02, nek[0] + .33 - q * .05, nek[1] + .1 + w - q * .02); }
  bol(hoofd[0], hoofd[1], dun ? .078 : .08, dun ? .078 : .09); if (dun) c.fillRect(hoofd[0] - .02, hoofd[1] + .04, .08, .06);
  if (rand) { c.strokeStyle = rand; c.lineWidth = .016; c.beginPath(); c.arc(hoofd[0], hoofd[1], .085, -2.7, -.9); c.stroke(); lijn(.016, nek[0] - .1, nek[1] + .02, nek[0] - .15, nek[1] + .2); }
  c.fillStyle = oog; bol(hoofd[0] + .025, hoofd[1] - .008, .014); bol(hoofd[0] + .062, hoofd[1] - .008, .013);
}

// ── De klok ── de as ligt op (0, 0) en hij hangt naar beneden, .37 hoog.
export const LIP = .37;
function omtrek(c) {
  c.beginPath(); c.moveTo(-.055, .075); c.bezierCurveTo(-.1, .08, -.098, .13, -.1, .19); c.bezierCurveTo(-.104, .27, -.128, .3, -.172, .352); c.quadraticCurveTo(-.176, .372, -.158, .374);
  c.quadraticCurveTo(0, .392, .158, .374); c.quadraticCurveTo(.176, .372, .172, .352); c.bezierCurveTo(.128, .3, .104, .27, .1, .19); c.bezierCurveTo(.098, .13, .1, .08, .055, .075); c.closePath();
}
export function klok(c, T, { klepel = 0, gloed = 0, pad } = {}) {
  const [d, m, l] = T.metaal; c.lineCap = c.lineJoin = 'round';
  // De klepel hangt binnenin en steekt er net onderuit.
  c.save(); c.translate(0, .1); c.rotate(klepel); c.strokeStyle = '#2a2420'; c.lineWidth = .018; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, .27); c.stroke(); const kg = c.createLinearGradient(-.034, 0, .034, 0); [[0, '#17130f'], [.35, '#8f8272'], [.55, '#4a4036'], [1, '#120e0a']].forEach(([p, k]) => kg.addColorStop(p, k)); c.fillStyle = kg; c.beginPath(); c.ellipse(0, .29, .034, .031, 0, 0, TAU); c.fill(); c.fillRect(-.011, .315, .022, .022); c.restore();
  // De kroon: de lussen waaraan hij hangt.
  c.strokeStyle = d; c.lineWidth = .026; for (const x of [-.034, 0, .034]) { c.beginPath(); c.ellipse(x * .8, .052, .017, .034, x * 5, 0, TAU); c.stroke(); } c.strokeStyle = m; c.lineWidth = .012; for (const x of [-.034, 0, .034]) { c.beginPath(); c.ellipse(x * .8 - .003, .05, .017, .034, x * 5, 2.4, 4.6); c.stroke(); }
  const g = c.createLinearGradient(-.17, 0, .17, 0); [[0, d], [.16, m], [.3, l], [.4, m], [.68, m], [.86, d], [.95, meng(d, m, .5)], [1, d]].forEach(([p, k]) => g.addColorStop(p, k)); omtrek(c); c.fillStyle = g; c.fill();
  c.save(); omtrek(c); c.clip(); const o = c.createLinearGradient(0, .07, 0, .39); o.addColorStop(0, 'rgba(255,255,255,.18)'); o.addColorStop(.3, 'rgba(0,0,0,0)'); o.addColorStop(.86, 'rgba(0,0,0,.12)'); o.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = o; c.fillRect(-.2, 0, .4, .42);
  // Gegoten banden, elk een donkere en een lichte lijn.
  for (const [y, b, z] of [[.112, .1, .008], [.124, .1, .008], [.262, .125, .012], [.274, .13, .012], [.33, .17, .014], [.345, .18, .014]]) { c.lineWidth = .0045; c.strokeStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.moveTo(-b, y); c.quadraticCurveTo(0, y + z * 2, b, y); c.stroke(); c.lineWidth = .0028; c.strokeStyle = l; c.globalAlpha = .6; c.beginPath(); c.moveTo(-b, y + .004); c.quadraticCurveTo(0, y + .004 + z * 2, b, y + .004); c.stroke(); c.globalAlpha = 1; }
  for (let i = -5; i <= 5; i++) { const x = i * .0245, y = .3 + (1 - (i / 6) ** 2) * .01; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(x, y + .002, .0052, 0, TAU); c.fill(); c.fillStyle = l; c.globalAlpha = .75; c.beginPath(); c.arc(x - .001, y, .0038, 0, TAU); c.fill(); c.globalAlpha = 1; }
  // Het beeldmerk van je domein, in reliëf.
  if (pad) { c.save(); c.translate(-.048, .143); c.scale(.004, .004); c.fillStyle = 'rgba(0,0,0,.5)'; c.translate(.7, .9); c.fill(pad, 'evenodd'); c.translate(-.7, -.9); c.fillStyle = l; c.fill(pad, 'evenodd'); c.restore(); }
  if (gloed > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = gloed * .55; c.fillStyle = T.licht; c.fillRect(-.2, 0, .4, .42); } c.restore();
}

// ── Het uitzicht ── wat stilstaat wordt één keer geschilderd.
const doek = (b, h) => { const d = document.createElement('canvas'); d.width = b; d.height = h; return d; };
export const HORIZON = .6, DORPEL = .9;
/** Hoe wijd de boog is: op een smal scherm staat hij aan de rand. */
export const wijd = (r) => Math.min(r - .035, .76);
export function uitzicht(T, toeval, B, H) {
  const r = B / 2 / H, vel = (f) => { const d = doek(B, H), c = d.getContext('2d'); c.setTransform(H, 0, 0, H, B / 2, 0); c.lineCap = c.lineJoin = 'round'; f(c); return d; };
  const rnd = (a, b) => a + toeval() * (b - a), [boven, midden, onder] = T.lucht, grond = meng(boven, '#0a0c0a', .35), ver = meng(midden, boven, .45);
  const lucht = vel((c) => {
    const g = c.createLinearGradient(0, 0, 0, HORIZON + .05); g.addColorStop(0, boven); g.addColorStop(.58, midden); g.addColorStop(1, onder); c.fillStyle = g; c.fillRect(-r, 0, r * 2, 1);
    const veel = { sterren: 150, sikkel: 90, maan: 60, daken: 40, mist: 14 }[T.hemel] || 0; c.fillStyle = '#ffffff'; for (let i = 0; i < veel; i++) { c.globalAlpha = rnd(.25, .95); c.beginPath(); c.arc(rnd(-r, r), rnd(0, .46), rnd(.0008, .0026), 0, TAU); c.fill(); } c.globalAlpha = 1;
    // Wolken: platte stroken met een lichte onderkant.
    const wolk = (x, y, b, h, a) => { for (let i = 0; i < 9; i++) { const p = x + rnd(-b, b), q = y + rnd(-h, h) * .5; const w = c.createRadialGradient(0, 0, 0, 0, 0, 1); w.addColorStop(0, i % 3 ? meng(boven, midden, .7) : meng(onder, midden, .3)); w.addColorStop(1, `${meng(boven, midden, .7)}00`); c.save(); c.globalAlpha = a; c.translate(p, q); c.scale(rnd(.4, .8) * b, rnd(.5, 1) * h); c.fillStyle = w; c.fillRect(-1, -1, 2, 2); c.restore(); } };
    const zwaar = T.hemel === 'wolken', rook = T.hemel === 'rook'; for (let i = 0; i < (zwaar ? 16 : rook ? 11 : 6); i++) wolk(rnd(-r, r), rnd(zwaar ? 0 : .12, zwaar ? .42 : .54), rnd(.2, .5), zwaar ? .1 : rook ? .07 : .035, zwaar ? .7 : .5);
  });
  const land = vel((c) => {
    // Verre heuvels, een dorp, en het kerkhof ervoor.
    const heuvel = (y, a, kleur, z) => { c.fillStyle = kleur; c.beginPath(); c.moveTo(-r, 1); for (let i = 0; i <= 40; i++) { const x = -r + i / 40 * r * 2; c.lineTo(x, y - Math.sin(x * 4 + z) * a - Math.sin(x * 9 + z * 2) * a * .4); } c.lineTo(r, 1); c.fill(); };
    heuvel(HORIZON - .02, .02, meng(onder, midden, .55), 1); heuvel(HORIZON + .005, .014, ver, 3);
    const huis = (x, y, b, h) => { c.fillStyle = meng(ver, '#000000', .3); c.fillRect(x - b / 2, y - h, b, h + .02); c.beginPath(); c.moveTo(x - b * .62, y - h); c.lineTo(x, y - h - b * .75); c.lineTo(x + b * .62, y - h); c.fill(); if (toeval() < .7) { c.fillStyle = '#ffc868'; c.fillRect(x - b * .12, y - h * .7, b * .2, h * .3); } };
    for (let i = 0; i < (T.hemel === 'daken' ? 46 : 11); i++) huis(T.hemel === 'daken' ? rnd(-r, r) : rnd(.08, .4), HORIZON + rnd(-.006, .012), rnd(.018, .034), rnd(.012, T.hemel === 'daken' ? .06 : .026));
    const g = c.createLinearGradient(0, HORIZON, 0, .95); g.addColorStop(0, meng(ver, grond, .4)); g.addColorStop(.5, meng(grond, midden, .12)); g.addColorStop(1, meng(grond, '#000000', .4)); c.fillStyle = g; c.beginPath(); c.moveTo(-r, HORIZON + .03); c.quadraticCurveTo(0, HORIZON, r, HORIZON + .028); c.lineTo(r, 1); c.lineTo(-r, 1); c.fill();
    // Het pad naar de deur, en gras.
    c.fillStyle = meng(grond, onder, .24); c.beginPath(); c.moveTo(-.022, HORIZON + .018); c.bezierCurveTo(-.09, .7, .05, .77, -.12, .95); c.lineTo(.2, .95); c.bezierCurveTo(.15, .77, -.03, .7, .006, HORIZON + .018); c.fill();
    for (let i = 0; i < 420; i++) { const q = toeval() ** 1.4, y = HORIZON + .03 + q * .3, x = rnd(-r, r), h = .004 + q * .014; c.strokeStyle = i % 4 ? meng(grond, '#000000', .35) : meng(grond, onder, .3); c.lineWidth = .0012 + q * .0016; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * .6, x + rnd(-.4, .4) * h, y - h); c.stroke(); }
    // Zerken van ver naar dichtbij; de maan staat links, dus daar zit het lichte randje.
    const rij = Array.from({ length: 22 }, () => { const q = toeval(); return { q, x: rnd(-r, r) }; }).filter(z => Math.abs(z.x) > .1 + z.q * .16).sort((a, b) => a.q - b.q);
    rij.forEach(({ q, x }, i) => { const y = HORIZON + .034 + q * .25, m = .026 + q * .06, s = meng(meng(grond, '#9a9ea6', .4), ver, .5 - q * .4); c.save(); c.translate(x, y); c.rotate(rnd(-.13, .13)); c.scale(m, m); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(.2, 0, .7, .13, 0, 0, TAU); c.fill(); c.fillStyle = s; const vorm = () => { c.beginPath(); if (i % 4 === 0) { c.rect(-.09, -1.25, .18, 1.3); c.rect(-.38, -.95, .76, .18); } else if (i % 4 === 3) { c.moveTo(-.3, .05); c.lineTo(-.22, -1.2); c.lineTo(0, -1.5); c.lineTo(.22, -1.2); c.lineTo(.3, .05); } else { c.moveTo(-.38, .05); c.lineTo(-.38, -.65); c.arc(0, -.65, .38, Math.PI, 0); c.lineTo(.38, .05); } }; vorm(); c.fill(); c.strokeStyle = meng(s, T.licht, .4); c.lineWidth = .05; c.beginPath(); if (i % 4 === 0) { c.moveTo(-.09, 0); c.lineTo(-.09, -1.25); } else if (i % 4 === 3) { c.moveTo(-.3, 0); c.lineTo(-.22, -1.2); c.lineTo(0, -1.5); } else { c.moveTo(-.38, 0); c.lineTo(-.38, -.65); c.arc(0, -.65, .38, Math.PI, -1.7); } c.stroke(); c.restore(); });
    // Een kale boom, want een kerkhof heeft er een.
    c.strokeStyle = meng(grond, '#000000', .45); const tak = (x, y, h, l, d) => { if (l < .008) return; const a = x + Math.cos(h) * l, b = y + Math.sin(h) * l; c.lineWidth = d; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(h + .3) * l * .5, y + Math.sin(h + .3) * l * .5, a, b); c.stroke(); tak(a, b, h - rnd(.25, .6), l * rnd(.62, .78), d * .66); tak(a, b, h + rnd(.25, .65), l * rnd(.6, .76), d * .62); }; tak(-Math.min(r * .62, .5), .74, -1.5, .1, .016);
  });
  // De toren om je heen: twee pijlers, een spitsboog, de balk en de dorpel.
  const boog = vel((c) => {
    const w = wijd(r), steen = meng('#4c4a52', midden, .3), top = .045, gat = () => { c.moveTo(-w, DORPEL); c.lineTo(-w, .33); c.bezierCurveTo(-w, .13, -w * .5, top, 0, top - .02); c.bezierCurveTo(w * .5, top, w, .13, w, .33); c.lineTo(w, DORPEL); c.closePath(); };
    c.save(); c.beginPath(); c.rect(-r - .01, -.01, r * 2 + .02, 1.02); gat(); c.clip('evenodd'); c.fillStyle = steen; c.fillRect(-r - .01, -.01, r * 2 + .02, 1.02);
    for (let y = 0, i = 0; y < 1; y += .058, i++) for (let x = -r - .1 + (i % 2) * .055; x < r + .1; x += .11) { c.fillStyle = meng(steen, toeval() < .5 ? '#000000' : '#cfc8b8', rnd(.02, .16)); c.fillRect(x + .002, y + .002, .106, .054); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + .002, y + .002, .106, .004); }
    c.restore();
    // De dagkant van de boog: stenen die in een waaier staan, met licht van buiten.
    c.save(); c.beginPath(); gat(); c.strokeStyle = meng(steen, '#000000', .5); c.lineWidth = .05; c.stroke(); c.strokeStyle = meng(steen, onder, .38); c.lineWidth = .022; c.stroke(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = .003; c.stroke(); c.restore();
    const d = c.createLinearGradient(0, DORPEL - .012, 0, 1); d.addColorStop(0, meng(steen, onder, .5)); d.addColorStop(.14, steen); d.addColorStop(1, meng(steen, '#000000', .55)); c.fillStyle = d; c.fillRect(-r, DORPEL - .012, r * 2, .13); c.fillStyle = 'rgba(0,0,0,.35)'; for (let x = -r + .1; x < r; x += .24) c.fillRect(x, DORPEL + .008, .003, .1);
    // De balk waar de klok aan draait.
    const h = c.createLinearGradient(0, .085, 0, .145); h.addColorStop(0, '#7a5430'); h.addColorStop(.3, '#5c3c20'); h.addColorStop(1, '#2a1a0c'); c.fillStyle = h; c.fillRect(-r, .087, r * 2, .056); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .002; for (let i = 0; i < 6; i++) { const y = .094 + i * .008; c.beginPath(); c.moveTo(-r, y); c.bezierCurveTo(-r * .3, y + rnd(-.006, .006), r * .3, y + rnd(-.006, .006), r, y); c.stroke(); }
    for (const x of [-.1, .1]) { c.fillStyle = '#23211f'; c.fillRect(x - .016, .078, .032, .074); c.fillStyle = '#6a645c'; for (const y of [.09, .138]) { c.beginPath(); c.arc(x, y, .005, 0, TAU); c.fill(); } }
    OM[T.om]?.(c, w, T, rnd, r);
  });
  return { lucht, land, boog, r, grond, ver, mist: meng(onder, '#ffffff', .25) };
}
// Wat er aan de boog hangt of groeit.
const OM = {
  klimop: (c, w, T, rnd) => { for (const k of [-1, 1]) for (let i = 0; i < 70; i++) { const q = i / 70, x = k * (w + .012 - Math.max(0, .33 - q * .9) ** 1.6 * w * 2.4) + rnd(-.022, .022), y = .1 + q * (k > 0 ? .62 : .8) + rnd(-.02, .02), s = rnd(.009, .017); c.fillStyle = meng('#2c5a30', i % 3 ? '#16301a' : '#7aa850', rnd(.1, .6)); c.save(); c.translate(x, y); c.rotate(rnd(0, TAU)); c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s, -s * .3, s * .7, s * .6); c.lineTo(0, s * .3); c.lineTo(-s * .7, s * .6); c.quadraticCurveTo(-s, -s * .3, 0, -s); c.fill(); c.restore(); } },
  rozen: (c, w, T, rnd, r) => { OM.klimop(c, w, T, rnd); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const q = i / 9, x = k * (w + .004 - Math.max(0, .33 - q * .9) ** 1.6 * w * 2.4) + rnd(-.014, .014), y = .13 + q * .62, s = rnd(.012, .019), kl = T.id === 'peace' ? '#ffffff' : '#e8687a'; for (const [m, f] of [[1, .3], [.7, .05], [.4, -.35]]) { c.fillStyle = f < 0 ? meng(kl, '#ffffff', -f) : meng(kl, '#5a1020', f); c.beginPath(); for (let j = 0; j < 5; j++) c.ellipse(x + Math.cos(j * 1.257 + m * 2) * s * m * .5, y + Math.sin(j * 1.257 + m * 2) * s * m * .5, s * m * .55, s * m * .55, 0, 0, TAU); c.fill(); } } },
  sterren: (c, w, T) => { for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const x = k * (w - .05 - i * .058), l = .045 + (i % 2) * .05, y = .15 + l; if (Math.abs(x) < .2) continue; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .0015; c.beginPath(); c.moveTo(x, .14); c.lineTo(x, y); c.stroke(); c.fillStyle = T.licht; c.beginPath(); for (let j = 0; j < 10; j++) { const h = -Math.PI / 2 + j * Math.PI / 5, m = j % 2 ? .006 : .015; c.lineTo(x + Math.cos(h) * m, y + .015 + Math.sin(h) * m); } c.fill(); } },
  banieren: (c, w, T) => { for (const k of [-1, 1]) { const x = k * (w - .045), b = .07; c.fillStyle = meng(T.metaal[1], T.id === 'war' ? '#a01c14' : '#1c2c6a', .8); c.beginPath(); c.moveTo(x - b / 2, .14); c.lineTo(x + b / 2, .14); c.lineTo(x + b / 2, .37); c.lineTo(x, .34); c.lineTo(x - b / 2, .37); c.fill(); c.strokeStyle = T.metaal[2]; c.lineWidth = .004; c.stroke(); c.fillStyle = T.metaal[2]; c.save(); c.translate(x - .024, .2); c.scale(.002, .002); c.fill(new Path2D(T.teken), 'evenodd'); c.restore(); } },
  kettingen: (c, w) => { for (const k of [-1, 1]) for (const [d, n] of [[.045, 13], [.1, 7]]) { const x = k * (w - d); if (Math.abs(x) < .24) continue; for (let i = 0; i < n; i++) { c.strokeStyle = i % 2 ? '#6e685e' : '#8f877a'; c.lineWidth = .0045; c.beginPath(); c.ellipse(x, .155 + i * .019, i % 2 ? .0035 : .0085, .0125, 0, 0, TAU); c.stroke(); } } },
  boeken: (c, w, T, rnd, r) => { for (const k of [-1, 1]) { let y = DORPEL - .012; for (let i = 0; i < 5; i++) { const b = rnd(.075, .1), h = rnd(.014, .022), x = k * (w - .06) + rnd(-.01, .01); y -= h; c.fillStyle = ['#6a2a22', '#2a4a6a', '#5a4a1e', '#2e5a40', '#5a2a5a'][(i + (k > 0 ? 2 : 0)) % 5]; c.fillRect(x - b / 2, y, b, h - .001); c.fillStyle = '#e8d8a8'; c.fillRect(x + (k > 0 ? -b / 2 : b / 2 - .004), y + .003, .004, h - .007); c.fillStyle = '#d8b45a'; c.fillRect(x - b * .3, y + .002, .003, h - .005); c.fillRect(x + b * .26, y + .002, .003, h - .005); } } },
  schedels: (c, w) => { for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const x = k * (w - .035 - i * .052), y = DORPEL - .032, s = .024; c.fillStyle = i % 2 ? '#b8b49c' : '#d0ccb4'; c.beginPath(); c.ellipse(x, y, s, s * .95, 0, 0, TAU); c.fill(); c.fillRect(x - s * .5, y + s * .5, s, s * .5); c.fillStyle = '#1c1a16'; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(x + q * s * .38, y + s * .1, s * .24, s * .28, 0, 0, TAU); c.fill(); } c.fillRect(x - .001, y + s * .5, .002, s * .5); } },
  runen: (c, w, T) => { const p = ['M0-5V5M0-4L4-1 0 1', 'M-3-5V5M3-5V5M-3-1 3 1', 'M0-5V5M0-5-4-1M0-5 4-1', 'M-3 5 3-5M-3-5 3 5', 'M0 5V-5M-4 0 0-3 4 0', 'M-3-5V5L3 0-3-2'].map(d => new Path2D(d)); c.strokeStyle = T.licht; c.shadowColor = T.licht; c.shadowBlur = 12; for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { c.save(); c.translate(k * (w + .0), .37 + i * .085); c.scale(.0022, .0022); c.lineWidth = 1.5; c.stroke(p[(i + (k > 0 ? 3 : 0)) % 6]); c.restore(); } c.shadowBlur = 0; },
};
