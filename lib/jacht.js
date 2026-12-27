// De jacht van de Ranger: Hunter's Mark als spoor dat je volgt. Hoe lang het
// merkteken blijft, waar je jaagt, en wat er op het blad en het scherm staat.
//
// De tekst komt uit SRD 5.2 (CC BY 4.0).
const SRD = require('../bronnen/srd-spells.json');
const FEAT = require('../bronnen/srd-features.json');
// De landschappen zelf staan in public/js/landschap.js; een toets houdt de twee lijsten gelijk.
const PLEKKEN = ['woud', 'vlakte', 'moeras', 'bergen', 'toendra', 'woestijn', 'kust', 'onderduister'];
const MARK = 'ranger.mark';

const dobbel = (l) => (l >= 20 ? '1d10' : '1d6');
/** Hoe lang je Concentration kan duren met een slot van dit level; 0 is een gratis casting. */
const duur = (slot) => (slot >= 5 ? '24 uur' : slot >= 3 ? '8 uur' : '1 uur');
const tekst = () => [...(SRD['hunter-s-mark']?.desc || []), ...(SRD['hunter-s-mark']?.higher_level || [])];
/** Wat er per level bij het merkteken komt. */
const extra = (l) => [[13, 'Relentless Hunter'], [17, 'Precise Hunter'], [20, 'Foe Slayer']].filter(([v]) => l >= v).map(([, naam]) => ({ naam, tekst: FEAT[`Ranger|${naam}`] || '' }));
/** Welke slots er nog zijn, met de duur die ze geven. */
const slotKeus = (slots) => Object.entries(slots || {}).filter(([n, s]) => +n > 0 && s.max > s.used).map(([n, s]) => ({ level: +n, over: s.max - s.used, duur: duur(+n) }));
const plekUit = (p, terug = '') => (PLEKKEN.includes(p) ? p : terug);

/** Wat het scherm nodig heeft. `token` is de deelnemer aan het gevecht, als er een is. */
function stand(opslag, slots, level, token) {
  const loopt = opslag.actief?.[MARK];
  return { plekken: PLEKKEN, plek: plekUit(opslag.jacht?.plek), dobbel: dobbel(level), tekst: tekst(), extra: extra(level), slots: slotKeus(slots),
    prooi: loopt ? { naam: loopt.doelNaam || '', id: loopt.doelToken || '', plek: plekUit(loopt.plek, PLEKKEN[0]), zaad: loopt.zaad || 1, duur: loopt.duur || duur(0), gevallen: !!token && (token.hp ?? 1) <= 0 } : null };
}
module.exports = { PLEKKEN, MARK, dobbel, duur, tekst, extra, slotKeus, plekUit, stand };
