// ════════════════════════════════════════════════════════════════════════════
//  SPOREN — welke afdruk laat dit dier achter?
// ════════════════════════════════════════════════════════════════════════════
// Een veldboek zonder sporen is een lijst. Elk beest krijgt hier de afdruk die
// bij hem hoort, en een spoor dat over de bladzijde loopt zoals het dier zelf
// loopt: links en rechts om en om, met een kleine afwijking per stap.
//
// Een campagne mag eigen beesten hebben, dus er staat geen lijst van namen in
// maar een rij woorden (Engels en Nederlands). Past er niets, dan zegt zijn
// Speed genoeg: wie alleen zwemt laat geen poot achter, wie vliegt een vogel.
import { reeks, kromme } from './sigil.js?v=4';

const _r = (x) => Math.round(x * 100) / 100;
const el = (x, y, a, b, g = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"${g ? ` transform="rotate(${g} ${x} ${y})"` : ''}/>`;
const lijn = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const vlak = (d) => `<path d="${d}"/>`;
const nagel = (x, y, g, l = 5) => `<path d="M-1.300 0Q0 ${-l * 1.3} 0 ${-l}Q0 ${-l * 1.3} 1.300 0Z" transform="translate(${x} ${y}) rotate(${g})"/>`;

// Elke afdruk past in een vakje van 40 bij 40 rond (0,0) en wijst omhoog.
export const AFDRUK = {
  hond: () => vlak('M0 1C5 1 9 7 9 11 9 15 5 15 0 13-5 15-9 15-9 11-9 7-5 1 0 1Z')
    + el(-9, -1, 3.2, 5, -24) + el(-3.700, -8, 3.2, 5.4, -7) + el(3.700, -8, 3.2, 5.4, 7) + el(9, -1, 3.2, 5, 24)
    + nagel(-11.6, -6.6, -24) + nagel(-4.4, -14, -7) + nagel(4.4, -14, 7) + nagel(11.6, -6.6, 24),
  kat: () => vlak('M0 1C4 1 5 3 8 6 12 10 10 15 6 14 3 13 2 15 0 15-2 15-3 13-6 14-10 15-12 10-8 6-5 3-4 1 0 1Z')
    + el(-10.5, -2, 3.6, 4.7, -30) + el(-4, -8.500, 3.7, 5, -9) + el(4, -8.500, 3.7, 5, 9) + el(10.5, -2, 3.6, 4.7, 30),
  beer: () => vlak('M-12 4C-10-2-4-1 0-1 4-1 10-2 12 4 13 9 8 10 5 11 3 16 1 18-2 18-6 17-5 12-8 10-12 9-13 7-12 4Z')
    + [[-11.5, -5, -26], [-6.200, -8, -12], [0, -9, 0], [6.200, -8, 12], [11.5, -5, 26]].map(([x, y, g]) => el(x, y, 2.5, 3.3, g) + nagel(x + g * .11, y - 5, g, 6.5)).join(''),
  klein: () => vlak('M-5 3C-4-1 4-1 5 3 7 9 3 11 0 10-3 11-7 9-5 3Z')
    + [[-9, 1, -62], [-7, -6, -28], [0, -10, 0], [7, -6, 28], [9, 1, 62]].map(([x, y, g]) => lijn(`M${_r(x * .5)} ${_r(y * .3 + 2)}L${x} ${y}`, 2.4) + nagel(x, y, g, 5)).join(''),
  hand: () => vlak('M-7-1C-3-4 4-4 7-1 9 4 6 10 4 16 2 19-3 19-4 15-6 9-9 5-7-1Z')
    + lijn('M-6-3L-9.500-12', 4) + lijn('M-2-5L-3-16', 4.2) + lijn('M2.500-5L3.500-15.500', 4.2) + lijn('M6-3L9.500-11.500', 3.9) + lijn('M7 6L14.500 0', 4.4),
  gespleten: () => vlak('M-1.500 12C-8 14-11 7-9 0-8-7-4-13-1.500-15-.500-8-1-1-1.500 4-1 7-1 10-1.500 12Z') + vlak('M1.500 12C8 14 11 7 9 0 8-7 4-13 1.500-15 .500-8 1-1 1.500 4 1 7 1 10 1.500 12Z'),
  hoef: () => vlak('M-6 14C-14 8-14-4-9-10-4-15 4-15 9-10 14-4 14 8 6 14L4 9C8 4 8-3 5-6 2-9-2-9-5-6-8-3-8 4-4 9Z') + vlak('M0-2L3.500 11-3.500 11Z'),
  rond: () => vlak('M-14 3C-14-7-7-12 0-12 7-12 14-7 14 3 14 12 7 16 0 16-7 16-14 12-14 3Z')
    + [[-10, -12, -36], [0, -16, 0], [10, -12, 36]].map(([x, y, g]) => el(x, y, 4.2, 2, g)).join(''),
  vogel: () => lijn('M0 6L0-15M0 4L-11-9M0 4L11-9M0 6L1 16', 2.6) + nagel(0, -14, 0, 4.5) + nagel(-11, -9, -40, 4.5) + nagel(11, -9, 40, 4.5) + el(0, 5, 2.6, 2.6),
  klauw: () => vlak('M0 15C-5 14-6 8-4 4-8 1-13-3-14-8-10-8-6-4-3-2-4-8-2-14 0-16 2-14 4-8 3-2 6-4 10-8 14-8 13-3 8 1 4 4 6 8 5 14 0 15Z') + nagel(0, -15, 0, 5) + nagel(-13.5, -8, -48, 5) + nagel(13.5, -8, 48, 5),
  hagedis: () => vlak('M-4 4C-4 0 4 0 4 4 5 9 2 11 0 11-2 11-5 9-4 4Z') + lijn('M-3 5L-14 2M-3 3L-10-8M0 2L-1-15M3 3L9-9M3 6L13 3', 2.2),
  kikker: () => vlak('M0 10L-14-3-6-4-5-14 0-6 5-14 6-4 14-3Z') + [[-14, -3], [-5, -14], [5, -14], [14, -3]].map(([x, y]) => el(x, y, 2.4, 2.4)).join(''),
  insect: () => lijn('M-4-7L-13-12M-4 0L-14 0M-4 7L-13 12M4-7L13-12M4 0L14 0M4 7L13 12', 2) + el(0, 0, 1.6, 9),
  spin: () => lijn('M-4-6L-10-14-15-13M-5-2L-13-5-16-2M-5 3L-13 5-16 9M-4 7L-9 14-13 16M4-6L10-14 15-13M5-2L13-5 16-2M5 3L13 5 16 9M4 7L9 14 13 16', 1.7) + el(0, -4, 3.6, 4) + el(0, 6, 4.8, 6),
  krab: () => lijn('M-9 0L-16-3M-9 4L-16 5M-8 7L-14 12M9 0L16-3M9 4L16 5M8 7L14 12', 2) + el(0, 3, 9.500, 6.500) + vlak('M-7-2C-13-6-13-14-6-16-9-12-7-11-4-13-2-8-4-4-7-2Z') + vlak('M7-2C13-6 13-14 6-16 9-12 7-11 4-13 2-8 4-4 7-2Z'),
  slang: () => lijn('M-3 17C-13 12-11 6 0 3 11 0 11-6 2-9-5-11-5-16 1-17', 4.6),
  vin: () => vlak('M0-17C8-9 8 2 2 9L10 17C5 16 2 15 0 13-2 15-5 16-10 17L-2 9C-8 2-8-9 0-17Z'),
  arm: () => lijn('M-2 17C-14 10-10-2 0-3 9-4 9-13 1-13-4-13-4-7 0-7', 4.2) + [[-9, 6], [-7, 1], [5, -2], [8, -8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.900" fill="none" stroke="currentColor" stroke-width="1"/>`).join(''),
};

// De volgorde telt: "Wolf Spider" is een spin en "Crab" zit niet in "Crabbe".
// Een Seahorse is geen paard, dus het water komt vóór de hoeven.
const WOORDEN = [
  ['spin',      /spider|spin\b|scorpion|schorpioen/i],
  ['krab',      /\bcrabs?\b|krab|lobster|kreeft/i],
  ['insect',    /insect|beetle|kever|centipede|duizendpoot|wasp|wesp|\bfly\b|vlieg|\bants?\b|mier/i],
  ['slang',     /snake|slang|serpent|adder|worm/i],
  ['arm',       /octopus|squid|inktvis|kraken/i],
  ['vin',       /shark|haai|whale|walvis|dolphin|dolfijn|piranha|seahorse|zeepaard|\bfish|\bvis\b|plesiosaur|\beel\b|seal|zeehond/i],
  ['kikker',    /frog|toad|kikker|\bpad\b/i],
  ['klauw',     /allosaur|tyranno|raptor|ostrich|struisvogel|axe beak/i],
  ['vogel',     /raven|eagle|adelaar|hawk|havik|\bowl\b|\buil\b|vulture|gier|pteranodon|bird|vogel|crow|kraai|goose|gans|falcon|valk/i],
  ['hagedis',   /lizard|hagedis|crocodile|krokodil|alligator|archelon|turtle|schildpad|dinosaur/i],
  ['rond',      /elephant|olifant|mammoth|mammoet|rhino|neushoorn|hippo|nijlpaard|triceratops|ankylosaur|camel|kameel/i],
  ['hoef',      /horse|paard|\bpony|mule|muildier|donkey|ezel|zebra/i],
  ['gespleten', /deer|hert|\belk\b|eland|moose|goat|geit|boar|zwijn|\bpig|varken|sheep|schaap|\bram\b|\bcow|\bkoe|bull|stier|\box\b|bison|antelope/i],
  ['hand',      /\bapes?\b|baboon|baviaan|gorilla|monkey|\baap|chimp/i],
  ['beer',      /bear|\bbeer\b|badger|\bdas\b|wolverine/i],
  ['kat',       /\bcat\b|\bkat\b|lion|leeuw|tiger|tijger|panther|panter|leopard|luipaard|lynx|jaguar|cheetah/i],
  ['klein',     /\brats?\b|weasel|wezel|\bbats?\b|vleermuis|mouse|muis|squirrel|eekhoorn|otter|ferret|fret|hedgehog|egel|rabbit|konijn|hare\b/i],
  ['hond',      /wolf|wolves|\bdog|hond|mastiff|hyena|jackal|jakhals|\bfox|\bvos\b/i],
];
/** Wat de naam zelf verraadt, of null als hij niets zegt. */
export const woordVan = (naam) => WOORDEN.find(([, re]) => re.test(String(naam || '')))?.[0] || null;
/** De soort afdruk bij een naam; `speed` beslist als de naam niets zegt. */
export function soortVan(naam, speed = '') {
  const raak = WOORDEN.find(([, re]) => re.test(String(naam || '')));
  if (raak) return raak[0];
  const s = String(speed).toLowerCase(), loopt = parseInt(s.replace(/^[^\d]*/, '')) || 0;
  if (/swim/.test(s) && loopt <= 10) return 'vin';
  return /\bfly\b/.test(s) ? 'vogel' : 'hond';
}

/** Eén grote afdruk, voor een bladzijde zonder afbeelding. */
export const afdruk = (naam, speed) => `<svg class="vb-afdruk" viewBox="-20 -20 40 40" aria-hidden="true" fill="currentColor">${AFDRUK[soortVan(naam, speed)]()}</svg>`;

/**
 * Een spoor van links naar rechts over een strook van `b` bij `h`. Geef `b` de
 * verhouding van de strook op het scherm mee: dan past het precies en hoeft er
 * niets afgesneden te worden. Zelfde naam,
 * zelfde spoor: het toeval komt uit de naam. Een zwerm loopt met velen tegelijk.
 */
export function spoor(naam, speed, { b = 400, h = 60 } = {}) {
  const soort = soortVan(naam, speed), los = reeks(naam), zwerm = /swarm|zwerm/i.test(naam);
  const rij = (y0, uit, schaal, van) => {
    const golf = kromme([0, 1, 2, 3, 4].map(i => [i * b / 4, y0 + (los() - .5) * uit]), 40);
    const op = (x) => { const i = Math.max(1, golf.findIndex(p => p[0] >= x)), [q, p] = [golf[i - 1], golf[i]]; return [p[1], Math.atan2(p[1] - q[1], p[0] - q[0]) * 180 / Math.PI]; };
    // Een slang en een staart laten één lange lijn na, en geen stappen.
    if (soort === 'slang') {
      const p = []; for (let x = 4; x < b - 4; x += 9) p.push([x, y0 + Math.sin(x / 15 + los() * .25) * h * .17]);
      return `<path class="sp-lijn" pathLength="1" d="M${kromme(p, 4).map(q => q.map(_r).join(' ')).join('L')}" fill="none" stroke="currentColor" stroke-width="${_r(6 * schaal)}" stroke-linecap="round"/>`;
    }
    const pas = 36 * schaal, breed = ['insect', 'spin', 'krab', 'vin', 'arm'].includes(soort) ? 0 : 9.5 * schaal;
    let uitk = '';
    for (let x = pas * .6, i = 0; x < b - pas * .4; x += pas, i++) {
      const [y, g] = op(x), kant = i % 2 ? 1 : -1;
      uitk += `<g class="sp-stap" style="--i:${i + van};--nat:${_r(.55 + los() * .45)}" transform="translate(${_r(x + (los() - .5) * 4)} ${_r(y + kant * breed)}) rotate(${_r(g + 90 + kant * 5 + (los() - .5) * 12)}) scale(${_r(schaal * .62 * (kant > 0 ? -1 : 1))} ${_r(schaal * .62)})">${AFDRUK[soort]()}</g>`;
    }
    if (soort === 'hagedis') {
      const p = []; for (let x = 4; x < b - 4; x += 16) p.push([x, op(x)[0] + Math.sin(x / 11) * 2.5]);
      uitk += `<path class="sp-lijn" pathLength="1" d="M${kromme(p, 4).map(q => q.map(_r).join(' ')).join('L')}" fill="none" stroke="currentColor" stroke-width="1.600"/>`;
    }
    return uitk;
  };
  // Hoe ver mag het spoor op en neer? Wat er overblijft na de stap opzij en de
  // afdruk zelf (hooguit 14 vanuit zijn midden). Anders loopt een poot half uit
  // de strook, en dat zie je juist aan de eerste.
  const inhoud = zwerm ? [.24, .5, .76].map((y, i) => rij(h * y, h * .06, .5, i * 2)).join('') : rij(h / 2, Math.max(0, h - 2 * (9.5 + 14)), 1, 0);
  return `<svg class="vb-spoor-lijn" viewBox="0 0 ${_r(b)} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" fill="currentColor">${inhoud}</svg>`;
}
