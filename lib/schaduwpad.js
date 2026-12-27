// Het schaduwpad van de Rogue: Cunning Strike. Bij een Sneak Attack lever je
// d6'en in voor een effect. Welke dat zijn, wat ze kosten en wat de tekst zegt.
//
// De teksten komen uit SRD 5.2 (CC BY 4.0). Drie features delen daar de lijst,
// dus we halen per effect zijn eigen alinea eruit.
const SRD = require('../bronnen/srd-features.json');

const schoon = (s) => String(s || '').replace(/([a-z])- ([a-z])/g, '$1$2').replace(/\s+/g, ' ').trim();
const alinea = (bron, naam) => {
  const regels = String(SRD[bron] || '').split('\n'), i = regels.findIndex(r => r.trim().startsWith(`${naam} (Cost:`));
  return i < 0 ? '' : schoon(regels[i].replace(/^.*?\)\.\s*/, ''));
};
const CS = 'Rogue|Cunning Strike', DS = 'Rogue|Devious Strikes';
const TRUCS = [
  { id: 'poison', naam: 'Poison', kost: 1, vanaf: 5, save: 'Constitution', bron: CS },
  { id: 'trip', naam: 'Trip', kost: 1, vanaf: 5, save: 'Dexterity', bron: CS },
  { id: 'withdraw', naam: 'Withdraw', kost: 1, vanaf: 5, bron: CS },
  { id: 'stealth', naam: 'Stealth Attack', kost: 1, vanaf: 9, sub: /thief/i, bron: 'Thief|Supreme Sneak' },
  { id: 'daze', naam: 'Daze', kost: 2, vanaf: 14, save: 'Constitution', bron: DS },
  { id: 'obscure', naam: 'Obscure', kost: 3, vanaf: 14, save: 'Dexterity', bron: DS },
  { id: 'knockout', naam: 'Knock Out', kost: 6, vanaf: 14, save: 'Constitution', bron: DS },
];
const dobbels = (l) => Math.ceil(l / 2);
/** Hoeveel effecten je per Sneak Attack mag kiezen (Improved Cunning Strike vanaf 11). */
const hooguit = (l) => (l >= 11 ? 2 : l >= 5 ? 1 : 0);
const lijst = (l, sub = '') => TRUCS.filter(t => l >= t.vanaf && (!t.sub || t.sub.test(sub || '')))
  .map(({ id, naam, kost, save, bron }) => ({ id, naam, kost, save: save || null, tekst: alinea(bron, naam) }));

/** Kijk een keuze na. Geeft { fout } of wat er overblijft om te rollen. */
function kies(ids, l, sub) {
  const mag = lijst(l, sub), uit = [];
  for (const id of new Set(Array.isArray(ids) ? ids.map(String) : [])) {
    const t = mag.find(x => x.id === id);
    if (!t) return { fout: 'Dat effect ken je (nog) niet' };
    uit.push(t);
  }
  if (uit.length > hooguit(l)) return { fout: `Kies er hooguit ${hooguit(l)}` };
  const over = dobbels(l) - uit.reduce((s, t) => s + t.kost, 0);
  return over < 0 ? { fout: 'Daar heb je niet genoeg d6 voor' } : { trucs: uit, over };
}

/** Waar je kunt sluipen. De speler zet de plek, het tafelscherm toont dezelfde. */
const PLEKKEN = ['kerker', 'huis', 'steeg', 'tuin'];

const tekst = () => String(SRD['Rogue|Sneak Attack']).split('\n').map(schoon).filter(Boolean);

module.exports = { TRUCS, tekst, PLEKKEN, dobbels, hooguit, lijst, kies };
