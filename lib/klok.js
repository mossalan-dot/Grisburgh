// De klokkentoren van de Cleric: elke Channel Divinity is een klok die je luidt.
// Hoeveel slagen een effect vraagt, wat er op het blad staat, en hoe Hit Points
// over de party verdeeld worden. De tekst komt uit SRD 5.2 (CC BY 4.0).
const FEAT = require('../bronnen/srd-features.json');

/** Wat een klokslag vraagt: lichter werk, minder slagen. Wat hier niet staat is een domein en vraagt er twee. */
const SLAGEN = { 'spark-heal': 1, 'spark-dmg': 1, 'turn-undead': 3, ingrijpen: 4 };
const slagen = (id) => SLAGEN[id] || 2;
const SCHADE = ['Radiant', 'Necrotic'];

// Channel Divinity staat in de SRD als één lap; elk effect heeft daarin zijn eigen alinea.
const heel = FEAT['Cleric|Channel Divinity'] || '';
const stuk = (kop) => { const van = heel.indexOf(`${kop}. As`); if (van < 0) return ''; const rest = heel.slice(van + kop.length + 2), eind = kop === 'Divine Spark' ? rest.indexOf('Turn Undead. As') : -1; return (eind < 0 ? rest : rest.slice(0, eind)).replace(/\s*\n\s*/g, ' ').trim(); };
/** De regeltekst bij een effect, als alinea's met hun naam. Een domein buiten de SRD krijgt er geen. */
function tekst(id, naam, level) {
  if (id.startsWith('spark')) return [{ naam: 'Divine Spark', tekst: stuk('Divine Spark') }];
  if (id === 'turn-undead') return [{ naam: 'Turn Undead', tekst: stuk('Turn Undead') }, ...(level >= 5 ? [{ naam: 'Sear Undead', tekst: FEAT['Cleric|Sear Undead'] }] : [])];
  if (id === 'ingrijpen') return [{ naam: 'Divine Intervention', tekst: FEAT['Cleric|Divine Intervention'] }, ...(level >= 20 ? [{ naam: 'Greater Divine Intervention', tekst: FEAT['Cleric|Greater Divine Intervention'] }] : [])];
  return FEAT[`Cleric|${naam}`] ? [{ naam, tekst: FEAT[`Cleric|${naam}`] }] : [];
}
/** Wie hoeveel krijgt: alleen partyleden, hele getallen, en samen niet meer dan er is. `null` als het niet klopt. */
function verdeel(wens, party, totaal) {
  const uit = []; let som = 0;
  for (const p of party) { const n = Math.floor(Number(wens?.[p.id]) || 0); if (n < 0) return null; if (n) { uit.push({ ...p, hp: n }); som += n; } }
  return uit.length && som <= totaal ? uit : null;
}
/** Hoeveel HP iemand nog kan krijgen; Preserve Life gaat niet boven de helft. Onbekend is `null`. */
const ruimte = (van, max, half) => (max == null ? null : Math.max(0, (half ? Math.floor(max / 2) : max) - van));

/** Wat het scherm nodig heeft. `leden` zijn de partyleden met hun HP. */
function stand(acties, leden, level) {
  return { schade: SCHADE, leden, luidt: acties.filter(a => a.klok).map(a => ({ id: a.id, slagen: slagen(a.id), tekst: tekst(a.id, a.label, level) })) };
}
module.exports = { SLAGEN, SCHADE, slagen, tekst, verdeel, ruimte, stand };
