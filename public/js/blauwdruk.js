// ════════════════════════════════════════════════════════════════════════════
//  DE BLAUWDRUK — een technische tekening die uit de naam van het voorwerp volgt
// ════════════════════════════════════════════════════════════════════════════
// De werkbank kent meer dan tweehonderd plannen en geen enkele plaat. Dus tekent
// hij ze zelf. De naam zegt welk ding het is (`VORM`), dat ding bestaat uit losse
// onderdelen (`BOUW`), en elk onderdeel weet uit welke richting het komt. Zo is
// dezelfde tekening drie dingen: lijnwerk op blauw papier, een uit elkaar
// geschoven voorwerp tijdens het bouwen, en het ding zelf als het af is.
//
// Wat er te variëren valt (tanden, klinknagels, hoe een radertje staat) komt uit
// `reeks()` van de zegelcirkel: hetzelfde plan geeft altijd dezelfde tekening.
import { reeks } from './sigil.js?v=4';

const n = (x) => Math.round(x * 10) / 10;
const bol = (x, y, r, k = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}"${k ? ` class="${k}"` : ''}/>`;
const lijn = (d, k = '') => `<path d="${d}"${k ? ` class="${k}"` : ''}/>`;
const spiegel = (s) => `${s}<g transform="scale(-1 1)">${s}</g>`;
const nagels = (p) => p.map(([x, y]) => bol(x, y, 1.8, 'bd-fijn')).join('');

/** Een tandwiel: `t` tanden op straal `r`, met een naaf en spaken. */
export function tandrad(x, y, r, t = 12, draai = 0) {
  const p = [], stap = 360 / t, diep = Math.max(2.4, r * .17);
  for (let i = 0; i < t; i++) for (const [a, s] of [[-.27, r - diep], [-.17, r], [.17, r], [.27, r - diep]]) {
    const h = (draai + (i + a) * stap) * Math.PI / 180; p.push(`${n(x + s * Math.cos(h))} ${n(y + s * Math.sin(h))}`);
  }
  const spaak = r > 13 ? Array.from({ length: 5 }, (_, i) => { const h = (draai + i * 72) * Math.PI / 180, c = Math.cos(h), s = Math.sin(h); return lijn(`M${n(x + c * r * .27)} ${n(y + s * r * .27)}L${n(x + c * r * .68)} ${n(y + s * r * .68)}`, 'bd-fijn'); }).join('') + bol(x, y, r * .68, 'bd-fijn') : '';
  return `${lijn(`M${p.join('L')}Z`)}${spaak}${bol(x, y, r * .25, 'bd-gat')}`;
}
// Een onderdeel: materiaal, tekening, en waar het vandaan komt als het nog los ligt.
const D = (mat, svg, dx = 0, dy = 0) => ({ mat, svg, dx, dy });
const steen = (x, y, b, h) => `${lijn(`M${x} ${y - h}L${x + b} ${y - h * .35}L${x + b * .7} ${y + h * .7}L${x} ${y + h}L${x - b * .7} ${y + h * .7}L${x - b} ${y - h * .35}Z`)}${lijn(`M${x - b} ${y - h * .35}L${x - b * .35} ${y - h * .1}L${x + b * .35} ${y - h * .1}L${x + b} ${y - h * .35}M${x} ${y - h}L${x - b * .35} ${y - h * .1}L${x} ${y + h}L${x + b * .35} ${y - h * .1}Z`, 'bd-fijn')}`;

// Welk ding is het? De eerste die past wint, dus het bijzondere staat vooraan.
const VORM = [
  ['ring', /\bring\b/], ['schild', /shield/], ['kruisboog', /\bshot|bow\b|musket|pistol|ammunition/], ['veer', /feather|\bfan\b/],
  ['bijl', /axe\b|halberd|glaive/], ['hamer', /hammer|\bmace\b|\bmaul\b|flail|morningstar|\bclub\b|greatclub|war pick/], ['staf', /staff|cane|\bpole\b|\brod\b|spear|trident|\bpike\b|javelin|lance/],
  ['touw', /rope|bands|shackles|\bwhip\b|\bnet\b|\bsling\b/], ['dolk', /dagger|talon|knife|\bdart\b/], ['zwaard', /weapon|sword|blade|flame tongue/],
  ['boek', /spellbook|\bdeck\b|book/], ['bezem', /broom/], ['wand', /\bwand\b/],
  ['mantel', /cloak|cape|\brobe|mantle|clothes|wings/], ['bril', /goggles|\beyes?\b/], ['laars', /boots|slippers|horseshoe/], ['handschoen', /gloves|gauntlets|bracers|wraps|\blimb\b/],
  ['harnas', /armor|\bchain\b|\bmail\b/], ['helm', /helm|\bcap\b|\bhat\b|headband|circlet|sharpener/], ['riem', /belt|saddle/], ['tas', /\bbag\b|pouch|haversack|quiver|\bhole\b/],
  ['lamp', /lantern|candle|driftglobe|brightness/], ['hoorn', /\bpipes?\b|horn|instrument|chime/], ['kruik', /jug|bottle|decanter|perfume|ointment|flask|tankard|\bpot\b|bowl|brazier|censer|dust/],
  ['amulet', /necklace|amulet|periapt|medallion|brooch|pearl/], ['sleutel', /tool|lock\b|\bkey\b/], ['steen', /stones?|\bgem\b|bead|\borb\b|ruby|\bcoin\b|\bdie\b|cube|token/],
];
/** Waaruit we tekenen: bij een wapen of harnas naar keuze telt wat je koos. */
export const tekenNaam = (plan, keuze = '') => (plan.kies && keuze ? `${keuze} ${plan.kies}` : plan.naam);
export const vormVan = (naam) => VORM.find(([, re]) => re.test(String(naam || '').toLowerCase()))?.[0] || 'raderwerk';

// ── De onderdelen ────────────────────────────────────────────────────────────
// Getekend rond (0, 0), hooguit 130 naar links en rechts en 100 op en neer.
// `labels`: naam, waar het onderdeel zit en waar de naam komt te staan.
const BOUW = {
  zwaard: (r, kort = false) => { const p = kort ? -62 : -100; return { labels: [['kling', 6, -40, 62, -62], ['gangwerk', 0, 43, 66, 30], ['gevest', -4, 72, -66, 78]], delen: [
    D('staal', lijn(`M-11 32L-11 ${p + 20}L0 ${p}L11 ${p + 20}L11 32Z`) + lijn(`M0 ${p + 14}L0 32M-5 ${p + 24}L-5 24M5 ${p + 24}L5 24`, 'bd-fijn'), 0, -46),
    D('messing', lijn('M-52 34Q-50 28 -40 31L40 31Q50 28 52 34Q53 44 42 43L16 46L-16 46L-42 43Q-53 44 -52 34Z') + nagels([[-38, 37], [38, 37]]), -60, 0),
    D('koper', tandrad(0, 40, 14, 10, r() * 30), 60, -8), D('leer', lijn('M-8 50L8 50L7 86L-7 86Z') + lijn('M-8 57L8 62M-8 65L8 70M-7 73L7 78', 'bd-fijn'), 0, 26), D('messing', bol(0, 93, 9) + bol(0, 93, 4, 'bd-fijn'), 0, 52)] }; },
  bijl: (r) => ({ labels: [['blad', 50, -46, 96, -72], ['naaf', 0, -44, -66, -76], ['steel', 0, 50, 62, 62]], delen: [
    D('hout', lijn('M-6 -92L6 -92L6 92L-6 92Z') + lijn('M-2 -88L-2 88', 'bd-fijn'), 0, 40), D('staal', lijn('M10 -62Q34 -66 58 -90Q76 -44 56 2Q34 -24 10 -28Z') + lijn('M48 -78Q62 -44 47 -10', 'bd-fijn'), 56, 0), D('staal', lijn('M-10 -58L-38 -52L-46 -44L-38 -36L-10 -32Z'), -56, 0),
    D('messing', lijn('M-14 -68L14 -68L14 -22L-14 -22Z') + nagels([[-8, -62], [8, -62], [-8, -28], [8, -28]]), 0, -44), D('koper', tandrad(0, -45, 12, 10, r() * 30), 0, -70), D('leer', lijn('M-8 40L8 40L8 82L-8 82Z') + lijn('M-8 47L8 53M-8 56L8 62M-8 65L8 71M-8 74L8 80', 'bd-fijn'), -44, 10)] }),
  hamer: (r) => ({ labels: [['slagkop', 42, -56, 94, -76], ['zuiger', 0, -56, -84, -84], ['steel', 0, 50, 62, 62]], delen: [
    D('hout', lijn('M-6 -34L6 -34L6 92L-6 92Z') + lijn('M-2 -30L-2 88', 'bd-fijn'), 0, 40), D('staal', lijn('M-34 -84L34 -84L34 -30L-34 -30Z') + nagels([[-26, -76], [26, -76], [-26, -38], [26, -38]]), 0, -30), D('messing', spiegel(lijn('M34 -88L54 -92L54 -22L34 -26Z') + lijn('M44 -90L44 -24', 'bd-fijn')), 0, -50),
    D('koper', tandrad(0, -57, 18, 12, r() * 30), 72, 0), D('kristal', bol(0, -57, 6), 92, 0), D('leer', lijn('M-8 42L8 42L8 84L-8 84Z') + lijn('M-8 49L8 55M-8 58L8 64M-8 67L8 73M-8 76L8 82', 'bd-fijn'), -44, 10)] }),
  dolk: (r) => BOUW.zwaard(r, true),
  kruisboog: (r) => ({ labels: [['boog', 52, -54, 84, -84], ['trommel', 0, -6, 74, 14], ['kolf', 0, 66, -62, 78]], delen: [
    D('hout', lijn('M-9 -72L9 -72L10 34Q22 62 15 92L-9 96Q-14 60 -10 34Z') + lijn('M-4 -66L-4 30M4 -66L4 30', 'bd-fijn'), 0, 40), D('staal', lijn('M-92 -34Q-74 -76 0 -74Q74 -76 92 -34L84 -34Q66 -62 0 -62Q-66 -62 -84 -34Z'), 0, -44),
    D('touw', lijn('M-88 -34L0 -18L88 -34', 'bd-draad'), 0, 26), D('messing', bol(0, -6, 23) + [0, 60, 120, 180, 240, 300].map(g => bol(15 * Math.cos(g * Math.PI / 180), -6 + 15 * Math.sin(g * Math.PI / 180), 4, 'bd-gat')).join(''), 70, 0),
    D('koper', tandrad(0, -6, 9, 8, r() * 40), 96, 10), D('staal', lijn('M8 32Q24 38 19 54L14 52Q18 42 7 38Z'), 40, 20)] }),
  schild: (r) => ({ labels: [['beslag', 52, -48, 92, -70], ['kern', 0, -6, 88, 8], ['veerwerk', 0, 46, -78, 72]], delen: [
    D('staal', lijn('M0 -92Q38 -78 72 -76Q78 12 0 94Q-78 12 -72 -76Q-38 -78 0 -92Z'), 0, 30), D('messing', lijn('M0 -78Q32 -66 60 -64Q64 8 0 78Q-64 8 -60 -64Q-32 -66 0 -78Z') + nagels([[-52, -56], [52, -56], [-46, -8], [46, -8], [-24, 42], [24, 42]]), 0, -30),
    D('koper', tandrad(0, -6, 30, 16, r() * 20), -70, 0), D('kristal', steen(0, -6, 11, 13), 70, 0), D('staal', lijn('M-14 40L14 34L-14 48L14 42L-14 56L14 50', 'bd-draad'), 0, 40)] }),
  harnas: (r) => ({ labels: [['schouder', 58, -66, 94, -84], ['drijfveer', 0, -18, 92, 0], ['gordel', -30, 66, -88, 82]], delen: [
    D('staal', lijn('M-26 -78Q0 -58 26 -78L52 -70Q44 -30 48 6Q46 44 38 60L-38 60Q-46 44 -48 6Q-44 -30 -52 -70Z') + lijn('M0 -64L0 60M-42 8Q-20 24 0 14Q20 24 42 8M-40 32Q-20 44 0 36Q20 44 40 32', 'bd-fijn'), 0, 0),
    D('messing', spiegel(lijn('M30 -80Q66 -86 78 -46Q64 -34 48 -40Q50 -62 30 -80Z') + lijn('M48 -70Q62 -66 68 -48', 'bd-fijn')), 0, -44), D('koper', tandrad(0, -18, 19, 12, r() * 30), 84, 0), D('kristal', bol(0, -18, 7), 110, 0),
    D('leer', lijn('M-41 60L41 60L43 74L-43 74Z') + lijn('M-10 58L10 58L10 76L-10 76Z'), 0, 38)] }),
  staf: (r) => ({ labels: [['kern', 0, -74, 58, -88], ['regelaar', 0, -28, 62, -22], ['schacht', 0, 50, -58, 62]], delen: [
    D('hout', lijn('M-5 -50L5 -50L4 96L-4 96Z') + lijn('M-5 20L5 26M-5 34L5 40M-4 48L4 54', 'bd-fijn'), 0, 34), D('messing', spiegel(lijn('M4 -48Q34 -60 24 -96Q28 -66 4 -58Z')) + lijn('M-10 -50L10 -50L8 -40L-8 -40Z'), 0, -30),
    D('kristal', steen(0, -76, 12, 16), 0, -56), D('koper', tandrad(0, -28, 14, 10, r() * 30), 60, 0), D('messing', lijn('M-7 88L7 88L3 100L-3 100Z'), 0, 58)] }),
  bezem: (r) => ({ labels: [['steel', 2, -50, 56, -62], ['vlieghaak', 0, 16, 62, 10], ['borstel', -16, 70, -74, 76]], delen: [
    D('hout', lijn('M-4 -98Q4 -40 -4 22L5 22Q12 -40 4 -98Z'), 0, -40), D('touw', lijn('M-12 26L12 26Q42 62 34 98L-34 98Q-42 62 -12 26Z') + lijn('M-6 30Q-22 60 -20 96M0 30L0 97M6 30Q22 60 20 96', 'bd-fijn'), 0, 40),
    D('messing', lijn('M-14 14L14 14L15 30L-15 30Z') + nagels([[-9, 22], [9, 22]]), -60, 0), D('koper', tandrad(0, 6, 12, 10, r() * 30), 60, 0)] }),
  wand: (r) => ({ labels: [['punt', 0, -80, 54, -88], ['spoel', 0, -20, 58, -12], ['greep', 0, 64, -54, 72]], delen: [
    D('hout', lijn('M-4 -62L4 -62L7 40L-7 40Z'), 0, 0), D('kristal', steen(0, -78, 9, 15), 0, -44), D('koper', Array.from({ length: 8 }, (_, i) => lijn(`M${n(-7 - i * .1)} ${-44 + i * 7}Q0 ${-38 + i * 7} ${n(7 + i * .1)} ${-45 + i * 7}`, 'bd-draad')).join(''), 56, 0),
    D('messing', lijn('M-12 40L12 40L10 50L-10 50Z') + bol(0, 45, 3, 'bd-fijn'), -50, 0), D('leer', lijn('M-8 50L8 50Q12 70 7 90L-7 90Q-12 70 -8 50Z') + lijn('M-9 58L9 63M-10 68L10 73M-9 78L9 83', 'bd-fijn'), 0, 40), D('messing', tandrad(0, 45, 8, 8, r() * 40), 70, 20)] }),
  ring: (r) => ({ labels: [['zetting', 0, -58, 76, -80], ['loper', 44, 26, 98, 12], ['band', -46, 40, -94, 74]], delen: [
    D('goud', lijn('M0 -40A58 58 0 1 1 -.1 -40ZM0 -25A43 43 0 1 0 .1 -25Z'), 0, 28), D('messing', Array.from({ length: 12 }, (_, i) => { const h = i * 30 * Math.PI / 180; return bol(50.5 * Math.cos(h), 18 + 50.5 * Math.sin(h), 2.2, 'bd-fijn'); }).join(''), 0, 60),
    D('goud', lijn('M-24 -38L-16 -56L16 -56L24 -38Q0 -30 -24 -38Z'), -60, -10), D('kristal', steen(0, -72, 20, 21), 0, -40), D('koper', tandrad(44, 26, 11, 9, r() * 40), 60, 0)] }),
  tas: (r) => ({ labels: [['sluiting', 0, -46, 86, -72], ['kompres', 0, 24, 96, 18], ['leer', -50, 60, -96, 84]], delen: [
    D('leer', lijn('M-28 -52Q-84 10 -66 66Q-54 90 0 90Q54 90 66 66Q84 10 28 -52Z') + lijn('M-22 -40Q-52 14 -46 70M22 -40Q52 14 46 70', 'bd-fijn'), 0, 30), D('leer', lijn('M-34 -84Q-18 -74 0 -82Q18 -74 34 -84L26 -54L-26 -54Z') + lijn('M-14 -76L-10 -56M14 -76L10 -56', 'bd-fijn'), 0, -36),
    D('messing', lijn('M-32 -56L32 -56L32 -44L-32 -44Z') + nagels([[-24, -50], [24, -50]]), -72, 0), D('koper', tandrad(-15, 20, 21, 14, r() * 25) + tandrad(20, 32, 15, 10, 12 + r() * 25), 80, 0), D('glas', bol(0, 24, 42), 0, 44)] }),
  kruik: (r) => ({ labels: [['kraan', 56, 40, 98, 26], ['ketel', 20, 4, 92, -34], ['drukvat', -10, 36, -92, 78]], delen: [
    D('koper', lijn('M-20 -48Q-58 -22 -52 34Q-48 82 0 84Q48 82 52 34Q58 -22 20 -48Z') + lijn('M-55 6L55 6M-52 40L52 40', 'bd-fijn') + nagels([[-44, 12], [-22, 12], [0, 12], [22, 12], [44, 12]]), 0, 28), D('messing', lijn('M-18 -84L18 -84L16 -70L20 -48L-20 -48L-16 -70Z'), 0, -30), D('hout', lijn('M-11 -98L11 -98L13 -84L-13 -84Z'), 0, -58),
    D('messing', lijn('M-50 -10Q-92 -14 -86 26Q-82 48 -52 44L-52 36Q-74 38 -77 22Q-80 -2 -52 -2Z'), -52, 0), D('messing', lijn('M50 34L70 34L70 52L62 52L62 42L50 42Z') + lijn('M58 34L58 26M52 26L64 26', 'bd-draad'), 54, 0), D('glas', bol(0, 24, 15) + lijn(`M0 24L${n(9 * Math.cos(-r() * 2.6))} ${n(24 + 9 * Math.sin(-r() * 2.6))}`, 'bd-fijn'), 0, 60)] }),
  laars: (r) => ({ labels: [['schacht', -14, -50, 58, -74], ['enkelwerk', -16, 26, -92, 6], ['zool', 30, 78, 100, 88]], delen: [
    D('leer', lijn('M-42 -84L14 -84Q8 -20 16 14Q34 32 64 40Q84 48 82 68L-44 68Q-38 -10 -42 -84Z') + lijn('M16 14Q2 22 -8 14M34 30Q24 38 14 34', 'bd-fijn'), 0, -20), D('leer', lijn('M-48 -94L20 -94L18 -74L-46 -74Z') + nagels([[-34, -84], [-14, -84], [6, -84]]), 0, -56),
    D('messing', lijn('M-46 68L84 68L84 80L10 80L6 92L-46 92Z'), 0, 34), D('koper', tandrad(-16, 26, 17, 11, r() * 30), -72, 0), D('staal', lijn('M-44 -30L10 -30M-42 -10L10 -10M-42 -50L12 -50', 'bd-draad') + nagels([[-6, -30], [-6, -10], [-6, -50]]), 66, 0)] }),
  mantel: (r) => ({ labels: [['gesp', 0, -62, 70, -88], ['voering', 34, 20, 104, 4], ['balein', -44, 50, -104, 76]], delen: [
    D('stof', lijn('M-20 -72Q-64 -54 -78 88Q-52 78 -38 92Q-18 78 0 92Q18 78 38 92Q52 78 78 88Q64 -54 20 -72Q0 -58 -20 -72Z'), 0, 28), D('stof', spiegel(lijn('M6 -58Q34 -20 32 86', 'bd-fijn') + lijn('M16 -64Q52 -20 58 84', 'bd-fijn')), 0, 0), D('stof', lijn('M-24 -70Q-36 -96 0 -98Q36 -96 24 -70Q0 -84 -24 -70Z'), 0, -40),
    D('messing', spiegel(lijn('M4 -62Q14 -72 24 -64Q18 -52 4 -56Z')), -60, 0), D('koper', tandrad(0, -60, 10, 9, r() * 40), 60, 0), D('staal', spiegel(lijn('M24 -56Q60 -10 68 80', 'bd-draad')), 0, 50)] }),
  helm: (r) => ({ labels: [['kam', 0, -88, 66, -92], ['vizier', 20, 12, 98, 14], ['luchtklep', -52, 4, -98, -36]], delen: [
    D('messing', lijn('M-56 42Q-66 -76 0 -80Q66 -76 56 42Z') + lijn('M-58 -8L58 -8', 'bd-fijn') + nagels([[-44, -16], [-22, -16], [0, -16], [22, -16], [44, -16]]), 0, -24), D('koper', lijn('M-7 -98Q0 -104 7 -98L10 -10L-10 -10Z'), 0, -54),
    D('staal', lijn('M-62 42L62 42L66 58Q0 74 -66 58Z'), 0, 40), D('glas', spiegel(bol(24, 14, 17)), 0, 60), D('koper', spiegel(tandrad(60, 6, 13, 10, r() * 30)), 0, 14)] }),
  bril: (r) => ({ labels: [['lens', 46, 0, 92, -46], ['scherpstelring', 72, 16, 104, 46], ['neusbrug', 0, -4, -8, -58]], delen: [
    D('leer', spiegel(lijn('M76 -18Q112 -24 128 -14L128 14Q112 22 76 18Z')), 0, 40), D('messing', spiegel(bol(46, 0, 38) + bol(46, 0, 30)), 0, -34), D('glas', spiegel(bol(46, 0, 28) + lijn('M30 -12Q38 -22 50 -22', 'bd-fijn')), 0, 34),
    D('koper', lijn('M-12 -8Q0 -18 12 -8L12 2Q0 -8 -12 2Z'), 0, -50), D('koper', spiegel(tandrad(78, 24, 11, 9, r() * 40)), 0, 58)] }),
  handschoen: (r) => ({ labels: [['gewricht', 6, -36, 78, -66], ['aandrijving', 0, 12, 86, 14], ['manchet', -20, 74, -82, 84]], delen: [
    D('leer', lijn('M-34 44L-36 -4Q-36 -14 -28 -14L-28 -66Q-22 -76 -15 -66L-14 -20L-11 -82Q-4 -92 3 -82L4 -20L9 -76Q16 -84 22 -76L20 -14L27 -52Q34 -58 39 -50L34 12L34 44Z'), 0, 0), D('leer', lijn('M-34 14Q-66 -4 -66 -28Q-58 -38 -52 -28Q-46 -10 -34 -8Z'), -44, 0),
    D('messing', [[-28, -50, 13], [-11, -60, 13], [9, -56, 13], [25, -36, 11]].map(([x, y, b]) => lijn(`M${x} ${y}h${b}v9h${-b}Z`)).join(''), 0, -48), D('koper', tandrad(-2, 14, 19, 12, r() * 30), 72, 0), D('staal', lijn('M-40 44L40 44L48 88L-48 88Z') + lijn('M-43 58L43 58M-46 74L46 74', 'bd-fijn') + nagels([[-34, 66], [0, 66], [34, 66]]), 0, 40)] }),
  lamp: (r) => ({ labels: [['kap', 20, -62, 78, -80], ['lens', 0, 10, 86, 6], ['brander', 0, 62, -78, 78]], delen: [
    D('staal', lijn('M-22 -78Q-20 -104 0 -104Q20 -104 22 -78', 'bd-draad'), 0, -56), D('messing', lijn('M-14 -80L14 -80L38 -50L-38 -50Z') + lijn('M-26 -66L26 -66', 'bd-fijn'), 0, -36), D('glas', lijn('M-32 -50L32 -50Q46 6 32 56L-32 56Q-46 6 -32 -50Z'), 0, 0),
    D('kristal', lijn('M0 -28Q20 4 12 24Q8 38 0 40Q-8 38 -12 24Q-20 4 0 -28Z') + lijn('M0 -2Q8 14 0 32Q-8 14 0 -2Z', 'bd-fijn'), 0, 40), D('messing', spiegel(lijn('M32 -50L38 -50Q52 6 38 56L32 56Q46 6 32 -50Z')), 0, 18), D('messing', lijn('M-42 56L42 56L48 84L-48 84Z') + nagels([[-34, 70], [34, 70]]), 0, 40), D('koper', tandrad(0, 70, 11, 10, r() * 30), 64, 24)] }),
  hoorn: (r) => ({ labels: [['beker', 66, -34, 104, -74], ['ventielen', -4, -2, -30, -62], ['mondstuk', -96, 40, -96, 74]], delen: [
    D('messing', lijn('M-92 34Q-20 44 22 0Q42 -22 58 -62L108 -14Q62 6 38 30Q-10 72 -92 46Z') + lijn('M-60 39Q0 40 32 8', 'bd-fijn'), 0, 0), D('goud', lijn('M52 -70Q62 -78 72 -68L112 -28Q122 -16 112 -8Q104 -8 100 -12L56 -58Q48 -64 52 -70Z'), 48, -30), D('koper', lijn('M-110 32L-92 34L-92 46L-110 48Q-116 40 -110 32Z'), -50, 6),
    D('staal', [-30, -12, 6].map((x, i) => lijn(`M${x} ${20 - i * 9}v-28h10v28Z`) + bol(x + 5, -14 - i * 9, 5)).join(''), 0, -50), D('koper', tandrad(30, 34, 14, 10, r() * 30), 30, 52)] }),
  touw: (r) => ({ labels: [['lijn', 40, -44, 96, -70], ['katrol', 0, 6, 96, 10], ['haak', 0, 88, -66, 84]], delen: [
    D('touw', [58, 48, 38].map(s => bol(0, 6, s)).join('') + lijn(Array.from({ length: 18 }, (_, i) => { const h = i * 20 * Math.PI / 180, a = h + .16; return `M${n(38 * Math.cos(h))} ${n(6 + 38 * Math.sin(h))}L${n(58 * Math.cos(a))} ${n(6 + 58 * Math.sin(a))}`; }).join(''), 'bd-fijn'), -50, 0), D('messing', lijn('M-14 -84L14 -84L14 60L-14 60Z') + nagels([[0, -74], [0, 50]]), 0, -34),
    D('koper', tandrad(0, 6, 26, 16, r() * 20), 74, 0), D('staal', lijn('M-5 60L5 60L5 72Q24 78 20 92Q12 108 -8 100Q-18 94 -14 84L-8 87Q-8 94 2 94Q12 92 10 84Q6 78 -5 78Z'), 0, 44)] }),
  amulet: (r) => ({ labels: [['ketting', 44, -58, 98, -70], ['uurwerk', 16, 44, 92, 34], ['hart', 0, 38, -84, 72]], delen: [
    D('goud', lijn(Array.from({ length: 15 }, (_, i) => { const h = Math.PI * (1.02 + i * .0686), x = n(66 * Math.cos(h)), y = n(-14 + 80 * Math.sin(h)); return `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`; }).join('') + 'M-60 -8L-22 14M60 -8L22 14', 'bd-draad'), 0, -40),
    D('goud', bol(0, 40, 42) + bol(0, 40, 35) + nagels([[0, 1.5], [0, 78.5], [-38.5, 40], [38.5, 40]]), 0, 24), D('koper', tandrad(0, 40, 26, 16, r() * 20), -70, 0), D('kristal', steen(0, 40, 13, 15), 70, 0), D('messing', lijn('M-8 -10L8 -10L6 0L-6 0Z'), 0, -20)] }),
  steen: (r) => ({ labels: [['facet', 22, -34, 90, -66], ['klauw', 46, 30, 100, 34], ['voet', 0, 76, -84, 84]], delen: [
    D('kristal', steen(0, -14, 50, 62), 0, -34), D('messing', spiegel(lijn('M20 62Q62 52 52 -8L44 -6Q48 36 14 50Z')), 0, 26), D('messing', lijn('M-34 58L34 58L46 86L-46 86Z') + nagels([[-30, 74], [30, 74]]), 0, 48), D('koper', tandrad(0, 70, 13, 10, r() * 30), 70, 26)] }),
  sleutel: (r) => ({ labels: [['kop', 0, -56, 82, -82], ['veer', 0, 8, 74, 6], ['baard', 20, 72, -70, 78]], delen: [
    D('messing', bol(0, -56, 38) + bol(0, -56, 24) + nagels([[0, -87], [-31, -56], [31, -56]]), 0, -34), D('koper', tandrad(0, -56, 19, 12, r() * 30), 74, 0), D('staal', lijn('M-7 -18L7 -18L6 90L-6 90Z'), 0, 20),
    D('messing', lijn('M-11 -18L11 -18L11 -8L-11 -8Z') + lijn('M-10 0L10 5M-10 8L10 13M-10 16L10 21', 'bd-draad'), -60, 0), D('staal', lijn('M6 54L30 54L30 62L20 62L20 70L34 70L34 84L6 84Z'), 50, 20)] }),
  riem: (r) => ({ labels: [['gesp', 22, -20, 80, -62], ['krachtwerk', 0, 0, 84, 44], ['riem', -96, 0, -96, 48]], delen: [
    D('leer', spiegel(lijn('M30 -20Q90 -26 128 -8L128 14Q90 0 30 20Z') + nagels([[60, 0], [78, -2], [96, 0]])), 0, 34), D('messing', lijn('M-40 -34L40 -34Q48 0 40 34L-40 34Q-48 0 -40 -34Z') + lijn('M-31 -25L31 -25Q37 0 31 25L-31 25Q-37 0 -31 -25Z', 'bd-fijn'), 0, -34), D('koper', tandrad(0, 0, 21, 14, r() * 25), 0, 50), D('kristal', bol(0, 0, 8), 0, 78)] }),
  veer: (r) => ({ labels: [['vlag', 26, -44, 84, -60], ['schacht', 6, 30, 78, 30], ['penning', 0, 86, -62, 84]], delen: [
    D('stof', lijn('M4 -98Q56 -60 34 2Q26 30 6 44L2 46Q-34 20 -34 -20Q-34 -66 4 -98Z') + lijn('M4 -60L30 -40M4 -36L32 -14M4 -12L26 10M3 -56L-24 -34M3 -32L-30 -10M3 -8L-20 14', 'bd-fijn'), 0, -30), D('goud', lijn('M4 -96Q8 0 2 90L-3 90Q0 0 4 -96Z'), 40, 0), D('messing', bol(0, 80, 17) + bol(0, 80, 12, 'bd-fijn'), 0, 34), D('koper', tandrad(0, 80, 9, 8, r() * 40), -50, 20)] }),
  boek: (r) => ({ labels: [['slot', 62, 0, 104, -20], ['rug', -58, 30, -104, 52], ['raderslot', 0, 0, 88, 66]], delen: [
    D('leer', lijn('M-62 -84L58 -84Q64 -84 64 -78L64 78Q64 84 58 84L-62 84Z'), -30, 0), D('leer', lijn('M-70 -84L-54 -84L-54 84L-70 84Z') + lijn('M-70 -50L-54 -50M-70 -10L-54 -10M-70 30L-54 30', 'bd-fijn'), -66, 0), D('messing', [[-54, -84, 1, 1], [64, -84, -1, 1], [-54, 84, 1, -1], [64, 84, -1, -1]].map(([x, y, a, b]) => lijn(`M${x} ${y}h${26 * a}L${x} ${y + 26 * b}Z`)).join(''), 0, -36),
    D('messing', lijn('M44 -12L74 -12L74 12L44 12Z') + bol(60, 0, 4, 'bd-gat'), 54, 0), D('koper', tandrad(2, 0, 32, 18, r() * 20), 0, 40), D('kristal', steen(2, 0, 11, 13), 0, 66)] }),
  raderwerk: (r) => ({ labels: [['opwindsleutel', 0, -86, 78, -88], ['balans', -22, -6, -96, -34], ['kast', 50, 50, 102, 72]], delen: [
    D('hout', lijn('M-66 -56L66 -56L66 74L-66 74Z') + lijn('M-58 -48L58 -48L58 66L-58 66Z', 'bd-fijn'), 0, 30), D('koper', tandrad(-22, -2, 30, 16, r() * 20), -70, 0), D('messing', tandrad(24, 22, 24, 13, 8 + r() * 20), 70, 0), D('staal', tandrad(28, -26, 14, 9, r() * 40), 60, -40), D('messing', lijn('M-74 74L74 74L80 90L-80 90Z') + nagels([[-62, 82], [62, 82]]), 0, 56),
    D('messing', lijn('M-4 -56L-4 -74Q-22 -98 -4 -96L0 -84L4 -96Q22 -98 4 -74L4 -56Z'), 0, -44)] }),
};
export const VORMEN = Object.keys(BOUW);

// ── Het vel ──────────────────────────────────────────────────────────────────
/** De losse onderdelen van een plan, in volgorde van bouwen. */
export const onderdelen = (naam) => BOUW[vormVan(naam)](reeks(naam)).delen;

// Kleuren als het af is. Eén keer op de pagina: een verloop wijst naar een id.
const STOF = { messing: ['#ffe9a8', '#c8963c', '#7a4f14'], koper: ['#ffcfa0', '#c56a35', '#6f2f12'], staal: ['#f4f8fb', '#9fb0bd', '#4c5b68'], goud: ['#fff3bd', '#e0ae3c', '#8d5e10'], hout: ['#b98a58', '#7d5230', '#472a14'],
  leer: ['#a9713f', '#74451f', '#432510'], stof: ['#7f9bc4', '#40598c', '#212f57'], glas: ['#eefcffcc', '#9ed7e699', '#5a9db577'], kristal: ['#eafffb', '#5fd9cf', '#14766f'], touw: ['#e9d3a0', '#b7935a', '#73552b'] };
export const MATERIALEN = Object.keys(STOF);
// Zeldzaamheid als trede: 0 is Common, 4 is Legendary. De gloed erachter heeft
// de kleur die de app overal aan die zeldzaamheid geeft, maar lichter: hij moet
// opvallen op blauw papier.
export const GLOED = ['', '#9df0a6', '#a5d6ff', '#dcb0ff', '#ffd95e'];
export const rang = (r) => { const s = String(r || '').toLowerCase(); return /legend|artifact/.test(s) ? 4 : /very|zeer/.test(s) ? 3 : /uncommon|ongewoon/.test(s) ? 1 : /rare|zeldzaam/.test(s) ? 2 : 0; };
export function zetVerf() {
  if (document.getElementById('bd-verf')) return;
  const el = document.createElement('div');
  el.innerHTML = `<svg id="bd-verf" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(STOF).map(([k, [a, b, c]]) =>
    `<linearGradient id="bd-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}${GLOED.map((k, i) => (k ? `<radialGradient id="bd-gloed-${i}"><stop offset="0" stop-color="${k}" stop-opacity="${i < 2 ? .42 : .8}"/><stop offset=".55" stop-color="${k}" stop-opacity="${i < 2 ? .16 : .32}"/><stop offset="1" stop-color="${k}" stop-opacity="0"/></radialGradient>` : '')).join('')}</defs></svg>`;
  document.body.append(el.firstChild);
}
// Achter een zeldzaam voorwerp hangt licht. Het staat er altijd, maar de css
// toont het pas als elk onderdeel van metaal is.
const STRALEN = Array.from({ length: 16 }, (_, i) => { const h = i * Math.PI / 8 + .1, p = (s, a) => `${n(s * Math.cos(h + a))} ${n(s * Math.sin(h + a))}`; return `M${p(52, -.05)}L${p(i % 2 ? 112 : 96, 0)}L${p(52, .05)}Z`; }).join('');
const halo = (g) => (g ? `<g class="bd-halo"><circle r="116" fill="url(#bd-gloed-${g})"/>${g > 1 ? `<path d="${STRALEN}" fill="${GLOED[g]}"/>` : ''}</g>` : '');
/** De tekening zelf. Met `kaal` alleen het voorwerp, voor een klein plaatje. */
export function blauwdrukSvg(naam, { kaal = false, af = false, klas = '', rang: g = 0 } = {}) {
  const r = reeks(naam), { delen, labels } = BOUW[vormVan(naam)](r);
  const deel = delen.map((d, i) => `<g class="bd-deel bd-${g > 1 && d.mat === 'messing' ? 'goud' : d.mat}${af ? ' is-af' : ''}" style="--i:${i};--dx:${d.dx}px;--dy:${d.dy}px">${d.svg}</g>`).join('');
  if (kaal) return `<svg class="blauwdruk ${klas}" viewBox="-132 -108 264 216" aria-hidden="true">${halo(g)}${deel}</svg>`;
  // Maatlijnen: links de hoogte, onderaan de breedte. De maat hoort bij de naam.
  const maat = (x) => `${Math.floor(x)}${['', '¼', '½', '¾'][Math.floor(r() * 4)]}″`, h = 3 + r() * 30, b = 2 + r() * 18;
  return `<svg class="blauwdruk ${klas}" viewBox="-178 -124 356 248" role="group" aria-label="Blauwdruk">
    ${halo(g)}<g class="bd-hulp" aria-hidden="true"><path d="M-140 0H140M0 -114V114"/><circle r="104"/><path d="M-150 -100V100M-155 -100H-145M-155 100H-145"/><path d="M-100 115H100M-100 110V120M100 110V120"/>
      <text x="-153" y="4" transform="rotate(-90 -153 0)" text-anchor="middle">${maat(h)}</text><text x="0" y="112" text-anchor="middle">${maat(b)}</text></g>
    ${deel}
    <g class="bd-namen" aria-hidden="true">${labels.map(([t, x, y, tx, ty], i) => `<g style="--i:${i}"><path d="M${x} ${y}L${tx} ${ty}"/><circle cx="${x}" cy="${y}" r="2"/><text x="${tx + (tx < 0 ? -4 : 4)}" y="${ty + 4}" text-anchor="${tx < 0 ? 'end' : 'start'}">${t}</text></g>`).join('')}</g>
  </svg>`;
}
