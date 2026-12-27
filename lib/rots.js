// De rotswand van de Barbarian: wat er bij Rage hoort en wat je doet zolang je raast.
// De tekst komt uit SRD 5.2 (CC BY 4.0); de effecten hieronder zijn eigen samenvattingen.
const FEAT = require('../bronnen/srd-features.json');
const schoon = (t) => String(t || '').replace(/([a-z])- ([a-z])/g, '$1$2').replace(/\*\*/g, '').replace(/([^.:\n])\n(?=[a-z])/g, '$1 ');
const lees = (naam) => ({ naam, tekst: schoon(FEAT[`Barbarian|${naam}`]) });

// Brutal Strike: elk effect met het level waarop je het krijgt.
const EFFECTEN = [
  { id: 'forceful', naam: 'Forceful Blow', vanaf: 9, kort: '15 voet weg, en je mag er half je Speed achteraan' },
  { id: 'hamstring', naam: 'Hamstring Blow', vanaf: 9, kort: '15 voet minder Speed' },
  { id: 'staggering', naam: 'Staggering Blow', vanaf: 13, kort: 'Disadvantage op de volgende save, geen Opportunity Attacks' },
  { id: 'sundering', naam: 'Sundering Blow', vanaf: 13, kort: '+5 op de volgende aanval van een ander' },
];
const effecten = (l) => EFFECTEN.filter(e => l >= e.vanaf);
const hooguit = (l) => (l >= 17 ? 2 : 1);
/** Welke effecten je bij een Brutal Strike koos; `null` als het niet kan. */
function kies(ids, level) {
  const uit = [...new Set(Array.isArray(ids) ? ids : [])].map(id => effecten(level).find(e => e.id === id));
  return uit.length && uit.length <= hooguit(level) && uit.every(Boolean) ? uit : null;
}
// Wild Magic: wat er bij de d8 hoort, in eigen woorden.
const SURGE = ['1d12 Necrotic om je heen, en jij 1d12 Temporary HP', 'Teleporteer 30 voet, elke beurt opnieuw', 'Een geest ontploft: 1d6 Force', 'Je wapen doet Force en komt terug als je het gooit', 'Wie je raakt krijgt 1d6 Force', '+1 AC voor jou en wie naast je staat', 'Bloemen en ranken: Difficult Terrain voor je vijanden', 'Een straal: 1d6 Radiant en Blinded'];
const tekst = (l) => [lees('Rage'), ...(l >= 2 ? [lees('Reckless Attack')] : []), ...(l >= 9 ? [lees('Brutal Strike')] : []), ...(l >= 13 ? [lees('Improved Brutal Strike')] : [])];
module.exports = { EFFECTEN, SURGE, effecten, hooguit, kies, tekst };
