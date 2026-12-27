// De Eed van een Paladin: wat zijn handen kunnen, hoe ver zijn aura reikt, en de
// tekst die erbij hoort. Rekenen doet de app; wat er aan tafel gebeurt beslist de tafel.
//
// De regeltekst komt uit SRD 5.2 (CC BY 4.0). Alleen Oath of Devotion staat daarin;
// van de andere eden kennen we hier alleen de namen.
const SRD = require('../bronnen/srd-features.json'), SPREUK = require('../bronnen/srd-spells.json')['divine-smite'];
const schoon = (s) => String(s || '').replace(/([a-z])- ([a-z])/g, '$1$2').replace(/\s+/g, ' ').trim();
const alineas = (k) => String(SRD[k] || '').split('\n').map(schoon).filter(Boolean);

/** De ramen, de sleutels van EDEN in public/js/raam.js. */
const RAMEN = ['devotion', 'ancients', 'vengeance', 'glory', 'oathbreaker', 'conquest', 'redemption', 'watchers', 'crown', 'genies', 'geen'];
const WAPENS = ['zwaard', 'hamer', 'bijl', 'speer', 'mace'];
const PRIJS = 5;
/** Wat Lay on Hands kan wegnemen, voor 5 HP per stuk: Restoring Touch komt op level 14. */
const CONDITIES = ['Poisoned', 'Blinded', 'Charmed', 'Deafened', 'Frightened', 'Paralyzed', 'Stunned'];
const condities = (l) => (l >= 14 ? CONDITIES : CONDITIES.slice(0, 1));
/** Kijkt een keuze na: alleen wat je op dit level kunt wegnemen, elk één keer. */
const kiesCondities = (lijst, l) => [...new Set(Array.isArray(lijst) ? lijst.map(String) : [])].filter(c => condities(l).includes(c));

/** De aura om je heen. `erbij`: wat er op latere levels bij komt. */
function aura(l, cha) {
  if (l < 6) return null;
  return { bonus: Math.max(1, cha), feet: l >= 18 ? 30 : 10, moed: l >= 10 };
}
const AURA7 = [[/devotion/i, 'Aura of Devotion'], [/ancients/i, 'Aura of Warding'], [/glory/i, 'Aura of Alacrity'], [/vengeance/i, 'Relentless Avenger'], [/oathbreaker/i, 'Aura of Hate'], [/conquest/i, 'Aura of Conquest'],
  [/redemption/i, 'Aura of the Guardian'], [/watchers/i, 'Aura of the Sentinel'], [/crown/i, 'Divine Allegiance'], [/genie/i, 'Aura of Elemental Shielding']];
/** Wat je eed op level 7 aan je aura (of je achtervolging) toevoegt. */
const zeven = (sub, l) => (l >= 7 ? AURA7.find(([re]) => re.test(sub || ''))?.[1] || '' : '');

function tekst(id, l, sub) {
  const zin = alineas('Paladin|Channel Divinity'), sense = zin.filter(r => /^Divine Sense\./.test(r)).map(r => r.replace(/^Divine Sense\.\s*/, ''));
  switch (id) {
    case 'handen': return [...alineas('Paladin|Lay On Hands'), ...(l >= 14 ? alineas('Paladin|Restoring Touch') : [])];
    case 'smite': return [...SPREUK.desc, ...SPREUK.higher_level, ...alineas("Paladin|Paladin's Smite")].map(schoon);
    case 'sense': return sense;
    case 'abjure': return alineas('Paladin|Abjure Foes');
    case 'sacred': return alineas('Oath of Devotion|Sacred Weapon');
    case 'aura': return [...alineas('Paladin|Aura of Protection'), ...(l >= 10 ? alineas('Paladin|Aura of Courage') : []), ...(/devotion/i.test(sub || '') && l >= 7 ? alineas('Oath of Devotion|Aura of Devotion') : [])];
    default: return [];
  }
}
module.exports = { RAMEN, WAPENS, PRIJS, CONDITIES, condities, kiesCondities, aura, zeven, tekst };
