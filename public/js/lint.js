// ════════════════════════════════════════════════════════════════════════════
//  LINT — een boekenlegger die door de rug van een boek loopt
// ════════════════════════════════════════════════════════════════════════════
// Eén vorm, meerdere boeken: het rode satijn van het spreukenboek, de gevlochten
// grasband van het veldboek. De vorm en de vouwen zijn overal gelijk, alleen de
// kleur verschilt. Vier tonen zijn genoeg: schaduw, diep, stof en glans.
//
// Elk boek krijgt eigen id's voor zijn verlopen (`naam`), want een `url(#…)`
// wijst naar het eerste element op de pagina dat zo heet.
const LANG = 'M-8-1C9 4 14 14 13 30 12 48 7 62 9.500 80 10.500 90 12.500 96 13.500 101L28.500 101C27.500 96 25.500 90 24.500 80 22 62 27 48 28 30 29 12 18 3 4-1Z';
const LOS = 'M-8-1C6 2 13 10 13 24 13 38 10 46 13.500 64L21.800 57.500 29 66C25.500 48 28 38 28 24 28 9 17 2 4-1Z';
const verloop = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, k]) => `<stop offset="${o}" stop-color="${k}"/>`).join('')}</linearGradient>`;

export const ROOD = { schaduw: '#5a100c', diep: '#9c1d16', stof: '#b72c22', glans: '#cf4538' };
export const GRAS = { schaduw: '#2c3610', diep: '#5d6a24', stof: '#7f8c37', glans: '#b0b765' };

/** Het lint in de bladzijde: een kort stukje als het los ligt, over de volle lengte als het erin ligt. */
export const lint = (naam, k = ROOD) => `
  <svg class="sb-lint-los" viewBox="0 0 44 78" aria-hidden="true">
    <path class="sb-lint-slag" d="${LOS}" transform="translate(4 4)"/>
    <path d="${LOS}" fill="url(#${naam}-lus)"/>
    <path class="sb-lint-zoom" d="M-6-1C7.500 3 14.500 11 14.500 24 14.500 38 11.500 46 14.600 61M2-1C16 3 26.500 10 26.500 24 26.500 38 24 48 27 62"/>
    <defs>
      ${verloop(`${naam}-lus`, [[0, k.schaduw], [.16, k.stof], [.4, k.glans], [.68, k.diep], [1, k.stof]])}
      ${verloop(`${naam}-satijn`, [[0, k.schaduw], [.07, k.stof], [.19, k.diep], [.36, k.stof], [.5, k.glans], [.64, k.diep], [.82, k.stof], [.95, k.diep], [1, k.schaduw]])}
      ${verloop(`${naam}-eind`, [[0, k.schaduw], [.3, k.stof], [.6, k.diep], [1, k.diep]])}
    </defs>
  </svg>
  <svg class="sb-lint-lang" viewBox="0 0 44 100" preserveAspectRatio="none" aria-hidden="true">
    <path class="sb-lint-slag" d="${LANG}" transform="translate(4 .3)"/>
    <path class="sb-lint-stof" d="${LANG}" fill="url(#${naam}-satijn)"/>
    <path class="sb-lint-zoom" d="M-6-1C10.500 4 15.500 14 14.500 30 13.500 48 8.500 62 11 80 12 90 14 96 15 101M2.500-1C16.500 3 27.500 12 26.500 30 25.500 48 20.500 62 23 80 24 90 26 96 27 101"/>
  </svg>`;
/** Het eind dat onder het boek uit hangt; hoort in `.sb-bak`, want het boek knipt af. */
export const staart = (naam) => `<svg class="sb-lint-staart" viewBox="0 0 30 40" preserveAspectRatio="none" aria-hidden="true"><path d="M7.500 0H22.500L24 32 16.600 25.500 10 33Z" fill="url(#${naam}-eind)"/><path d="M8.700 0 11.200 31M21.300 0 22.800 30" class="sb-lint-zoom"/></svg>`;
