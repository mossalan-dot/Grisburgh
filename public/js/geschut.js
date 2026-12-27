// ════════════════════════════════════════════════════════════════════════════
//  HET GESCHUT: wat een Artificer van zijn subclass bouwt
// ════════════════════════════════════════════════════════════════════════════
// De Eldritch Cannon van een Artillerist en de Arcane Armor van een Armorer. Wat leeft
// of drupt (Steel Defender, companion, elixer) staat in maaksels.js en doet hier mee. Het
// zijn blauwdrukken zoals de rest (`geschutBouw`, zelfde onderdelen als wapens.js),
// maar deze doen ook iets: `vuur()` tekent het schot eroverheen, op dezelfde maat
// en vanaf dezelfde monding als de tekening.
import { FILMS, MAAKSELS, maakselBouw } from './maaksels.js?v=1';

export function geschutBouw({ n, bol, lijn, spiegel, nagels, tandrad, D, steen }) {
  const f = (d) => lijn(d, 'bd-fijn');
  // ── Het kanon ── de loop ligt altijd op dezelfde plek, met de monding op (98, -30).
  const loop = (r) => [
    D('staal', lijn('M-56 -54Q-74 -30 -56 -6L38 -13L84 -17V-43L38 -47Z') + f('M-48 -44L80 -36M-48 -16L80 -24') + bol(-68, -30, 6), 0, -44),
    D('messing', lijn('M-46 -56H-34V-4H-46ZM34 -50H44V-10H34Z') + nagels([[-40, -48], [-40, -12], [39, -44], [39, -16]]), -20, -52),
    D('messing', lijn('M80 -50H92L98 -45V-15L92 -10H80Z') + f('M86 -50V-10'), 66, -10), D('kristal', steen(-5, -30, 13, 14), 10, -66), D('koper', tandrad(-18, -60, 13, 10, r() * 30), -60, -20)];
  const wiel = (x, y, s) => bol(x, y, s) + bol(x, y, s - 6) + Array.from({ length: 8 }, (_, i) => { const h = i * Math.PI / 4 + .2, c = Math.cos(h), d = Math.sin(h); return lijn(`M${n(x + c * 7)} ${n(y + d * 7)}L${n(x + c * (s - 6))} ${n(y + d * (s - 6))}`, 'bd-draad'); }).join('') + bol(x, y, 7);
  const kanon = (onder, naam) => (r) => ({ labels: [['kern', -5, -32, -52, -92], ['monding', 92, -30, 112, -72], naam], delen: [...onder(r), ...loop(r)] });
  // ── Het harnas ── van voren, met de borst op (0, -24). Elk model heeft andere platen en een eigen wapen.
  const romp = (b) => D('staal', lijn(`M${-b * .5} -58Q0 -42 ${b * .5} -58L${b} -46Q${b * .86} -14 ${b * .72} 22L${-b * .72} 22Q${-b * .86} -14 ${-b} -46Z`) + f(`M0 -48V22M${-b * .8} -16Q${-b * .4} 0 0 -8Q${b * .4} 0 ${b * .8} -16`), 0, 0);
  const benen = (b) => D('staal', spiegel(lijn(`M3 36L${b * .72} 34L${b * .66} 62L${b * .74} 94H${b * .1}L7 62Z`) + f(`M9 62H${b * .64}`)), 0, 50);
  const gordel = (b) => D('leer', lijn(`M${-b * .74} 22H${b * .74}V36H${-b * .74}Z`) + lijn('M-8 20H8V38H-8Z'), 0, 34);
  const kern = (s) => [D('messing', bol(0, -26, s + 5) + nagels([[0, -26 - s - 2], [0, -24 + s]]), -58, -20), D('kristal', bol(0, -26, s), 58, -20)];
  return {
    ...maakselBouw({ n, bol, lijn, spiegel, nagels, tandrad, D, steen }),
    'kanon-wielen': kanon((r) => [D('hout', lijn('M-30 -8L18 -10L30 18L-2 26L-104 84L-116 72L-34 12Z') + f('M-20 4L10 2M-30 22L-100 74'), -40, 40), D('hout', wiel(14, 44, 42), 30, 44), D('koper', tandrad(14, 44, 11, 9, r() * 30), 72, 40)], ['wiel', 44, 66, 104, 78]),
    'kanon-poten': kanon((r) => [D('messing', lijn('M-40 -8L34 -12L26 14H-32Z') + nagels([[-26, 4], [0, 3], [20, 2]]), 0, 36),
      D('staal', lijn('M-28 10L-70 34L-84 92L-92 92L-80 28L-34 2ZM22 8L66 30L80 92H88L76 24L30 0Z'), -64, 40), D('staal', lijn('M-14 14L-34 44L-30 92H-38L-44 42L-22 12ZM10 14L32 44L28 92H36L42 42L18 12Z'), 56, 44), D('koper', bol(-75, 31, 7) + bol(71, 27, 7) + bol(-39, 43, 6) + bol(37, 43, 6), 0, 66)], ['poot', 78, 60, 108, 62]),
    'kanon-hand': kanon((r) => [D('hout', lijn('M-58 -46L-122 -20Q-128 8 -118 26L-100 22Q-92 4 -56 -8Z') + f('M-66 -34L-114 -14M-64 -20L-112 6'), -56, 20), D('leer', lijn('M-26 -8L-8 -9L-14 40Q-24 46 -36 38Z') + f('M-26 4L-12 6M-28 14L-14 17M-31 25L-16 28'), 0, 50),
      D('messing', lijn('M-8 -8Q14 16 -12 20L-13 15Q4 12 -14 -4Z'), 44, 40), D('leer', lijn('M40 -12H62L58 8H44Z'), 60, 44), D('touw', lijn('M-108 22Q-40 96 50 6', 'bd-draad'), 0, 70)], ['kolf', -108, 4, -92, 60]),
    'pantser-dreadnaught': (r) => ({ labels: [['stoomkap', 0, -84, 58, -104], ['schouderplaat', -58, -54, -96, -86], ['sloopkogel', 98, 52, 116, 90]], delen: [
      benen(52), romp(50), gordel(50), D('staal', lijn('M-17 -60V-80Q-16 -96 0 -97Q16 -96 17 -80V-60Z') + lijn('M-17 -84L-34 -98L-28 -74ZM17 -84L34 -98L28 -74Z') + f('M-11 -78H11M-7 -70V-62M0 -70V-62M7 -70V-62'), 0, -52),
      D('messing', spiegel(lijn('M30 -66Q62 -88 86 -60Q92 -36 74 -24Q56 -38 34 -42Z') + f('M42 -60Q64 -72 76 -50') + nagels([[70, -36], [48, -46]])), 0, -40), D('staal', lijn('M-84 -34L-66 -28L-62 34L-92 34ZM84 -34L66 -28L70 14L88 12Z') + lijn('M-94 34H-60V52H-94Z'), -60, 10),
      ...kern(9), D('koper', tandrad(-77, 4, 12, 9, r() * 30), -80, -10), D('touw', [18, 25, 32].map(y => lijn(`M${77 + (y - 18) * .5} ${y}a3 5 0 1 0 6 0a3 5 0 1 0 -6 0`, 'bd-draad')).join(''), 60, 20), D('staal', bol(98, 54, 20) + Array.from({ length: 8 }, (_, i) => { const h = i * Math.PI / 4, p = (s, a) => `${n(98 + s * Math.cos(h + a))} ${n(54 + s * Math.sin(h + a))}`; return lijn(`M${p(19, -.22)}L${p(29, 0)}L${p(19, .22)}Z`); }).join(''), 76, 40)] }),
    'pantser-guardian': (r) => ({ labels: [['vizier', 8, -78, 58, -98], ['kern', 0, -26, -112, -34], ['donderhand', 84, 34, 104, 78]], delen: [
      benen(46), romp(46), gordel(46), D('staal', lijn('M-15 -58V-78Q-14 -95 0 -97Q14 -95 15 -78V-58L0 -52Z') + f('M-12 -78H12M0 -78V-56') + lijn('M0 -97Q22 -108 26 -88Q14 -94 0 -92Z'), 0, -50),
      D('messing', spiegel(lijn('M32 -62Q58 -74 72 -54L70 -30Q52 -40 36 -40Z') + f('M40 -56Q56 -62 64 -46')), 0, -40), D('staal', spiegel(lijn('M56 -36L70 -30L78 8L62 12Z')), -56, 6), D('koper', spiegel(lijn('M60 10L82 6L92 22V44Q80 54 66 46L60 30Z') + f('M66 22L88 18M74 46V32M82 45V31')), 56, 20),
      ...kern(12), D('kristal', bol(-77, 27, 5) + bol(77, 27, 5), 0, 60)] }),
    'pantser-infiltrator': (r) => ({ labels: [['masker', 6, -74, 56, -96], ['bliksemsteen', 0, -26, 102, -30], ['vin', -48, 64, -104, 74]], delen: [
      D('stof', lijn('M-30 -56Q-48 0 -58 72L-34 58L-20 76L0 60L20 76L34 58L58 72Q48 0 30 -56Z'), 0, 20), benen(34), romp(37), gordel(37), D('stof', lijn('M-22 -52Q-28 -96 0 -101Q28 -96 22 -52Q12 -62 11 -74Q0 -86 -11 -74Q-12 -62 -22 -52Z'), 0, -54), D('staal', lijn('M-10 -78Q0 -84 10 -78L8 -62L0 -56L-8 -62Z') + f('M-7 -72L-2 -70M7 -72L2 -70'), 40, -44),
      D('leer', spiegel(lijn('M30 -50L44 -48L58 -8L66 28L54 32L42 -4Z') + f('M46 -20L56 -24M52 4L62 0')), -50, 0), D('messing', spiegel(lijn('M30 -56L50 -58L48 -40L34 -42Z')), 0, -30), D('koper', spiegel(lijn('M27 52L48 40L40 66L26 72Z')), 56, 44), ...kern(9)] }),
  };
}
/** Welke tekening hoort bij deze naam? Vooraan in de lijst van blauwdruk.js: "Arcane Armor" is geen gewoon harnas. */
export const GESCHUT = [...MAAKSELS, ...['wielen', 'poten', 'hand'].map(v => [`kanon-${v}`, new RegExp(`eldritch cannon.*${v}`)]), ['kanon-wielen', /eldritch cannon/], ...['dreadnaught', 'guardian', 'infiltrator'].map(v => [`pantser-${v}`, new RegExp(`arcane armor.*${v}`)])];

// ── Het schot ────────────────────────────────────────────────────────────────
// Elk effect is een handvol vormen met hun eigen vertraging (`--t`); de css beweegt ze.
const rij = (a, f) => Array.from({ length: a }, (_, i) => f(i)).join(''), z = (x) => Math.round(x * 10) / 10;
const zig = (x, y, tot, i) => { let d = `M${x} ${y}`; for (let k = 1; k <= 7; k++) d += `L${z(x + (tot - x) * k / 7)} ${z(y + (k === 7 ? 0 : (k % 2 ? -1 : 1) * (7 + (i * 7 + k * 5) % 11)))}`; return d; };
const ster = (x, y, r, k = 'vf-ster') => `<path class="${k}" d="M${rij(16, i => `${i ? 'L' : ''}${z(x + Math.cos(i * Math.PI / 8) * r * (i % 2 ? .42 : 1))} ${z(y + Math.sin(i * Math.PI / 8) * r * (i % 2 ? .42 : 1))}`)}Z"/>`;
export const VUUR = {
  ...FILMS,
  vlammen:  () => rij(34, i => `<circle class="vf-vlam" cx="98" cy="-30" r="${7 + i * 5 % 8}" style="--x:${70 + i * 29 % 78}px;--y:${z((i * 47 % 100 - 50) * .95)}px;--t:${i * 34}ms"/>`),
  ballista: () => `${rij(3, i => `<circle class="vf-ring" cx="104" cy="-30" r="22" style="--t:${i * 90}ms"/>`)}<g class="vf-bout"><path d="M98 -30L40 -35V-25Z"/><path d="M98 -38L132 -30L98 -22L106 -30Z"/></g>`,
  schild:   () => `${rij(4, i => `<circle class="vf-koepel" cx="0" cy="0" r="104" style="--t:${i * 260}ms"/>`)}${rij(12, i => `<path class="vf-plus" d="M-5 0H5M0 -5V5" style="--x:${z(Math.cos(i * 2.4) * (40 + i * 7))}px;--y:${z(Math.sin(i * 2.4) * (30 + i * 5) + 20)}px;--t:${200 + i * 90}ms"/>`)}`,
  ontplof:  () => `${ster(0, -10, 120)}${rij(4, i => `<circle class="vf-ring vf-ring--groot" cx="0" cy="-10" r="70" style="--t:${i * 110}ms"/>`)}${rij(20, i => `<circle class="vf-vlam" cx="0" cy="-10" r="${6 + i * 3 % 7}" style="--x:${z(Math.cos(i * 2.4) * (80 + i * 4))}px;--y:${z(Math.sin(i * 2.4) * (60 + i * 3))}px;--t:${i * 16}ms"/>`)}`,
  hamer:    () => `<g class="vf-zwaai"><path d="M60 -40Q120 -50 150 10"/><circle cx="150" cy="22" r="22"/></g>${ster(152, 62, 40, 'vf-ster vf-ster--laat')}${rij(3, i => `<circle class="vf-ring" cx="152" cy="62" r="26" style="--t:${430 + i * 90}ms"/>`)}`,
  donder:   () => [-77, 77].map(x => rij(4, i => `<path class="vf-golf" d="M${x + Math.sign(x) * 12} 2Q${x + Math.sign(x) * 34} 28 ${x + Math.sign(x) * 12} 54" style="--x:${Math.sign(x) * 62}px;--t:${i * 170}ms;transform-origin:${x}px 28px"/>`)).join(''),
  bliksem:  () => `${ster(0, -26, 24)}${rij(3, i => `<path class="vf-schicht" d="${zig(0, -26, 186, i)}" style="--t:${i * 340}ms"/>`)}`,
};
export const vuur = (soort) => (VUUR[soort] ? `<svg class="wb-vuur wb-vuur--${soort}" viewBox="-178 -124 356 248" aria-hidden="true">${VUUR[soort]()}</svg>` : '');
