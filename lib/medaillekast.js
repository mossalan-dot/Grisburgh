// De medaillekast: Weapon Mastery in regels.
//
// Alleen het rekenwerk. Welke wapens er zijn en welke mastery ze hebben staat in
// srd-items.json, de tekst van die mastery in srd-masteries.json; hoeveel soorten
// je er mag kennen volgt uit je class. Opslaan doet routes/api.js.
const bronnen = require('./bronnen');

// Player's Handbook 2024, kolom Weapon Mastery. Paladin, Ranger en Rogue blijven op twee.
const AANTAL = { barbarian: [[1, 2], [4, 3], [10, 4]], fighter: [[1, 3], [4, 4], [10, 5], [16, 6]], paladin: [[1, 2]], ranger: [[1, 2]], rogue: [[1, 2]] };
const aantal = (id, level) => (AANTAL[id] || []).reduce((n, [van, x]) => (level >= van ? x : n), 0);
const TACTICAL = 9;                                // Fighter: Tactical Master
const TACTICAL_KEUS = ['Push', 'Sap', 'Slow'];

const AFSTAND = /^(Dart|Blowgun)$/;
const masteries = () => bronnen.lees('srd-masteries')?.masteries || [];
/** Elk wapen met een mastery property. */
const wapens = () => (bronnen.lees('srd-items')?.items || []).filter(i => i.itemType === 'Weapon' && i.mastery && i.wapenSoort)
  .map(i => ({ naam: i.name, soort: i.wapenSoort, mastery: i.mastery, damage: i.damage, eigenschappen: i.weaponProperties || '', afstand: AFSTAND.test(i.name) || /Ammunition/.test(i.weaponProperties || '') }))
  .map(w => ({ ...w, past: Object.keys(AANTAL).filter(id => past(id, w)) }));
const wapen = (naam) => wapens().find(w => w.naam === naam) || null;

// Voor welke wapens de Weapon Mastery van een class geldt. Een opmerking, geen slot:
// een feat of je DM kan er anders over denken.
const MAG = { barbarian: (w) => !w.afstand, rogue: (w) => w.soort === 'Simple' || /Finesse|Light/.test(w.eigenschappen) };
const past = (id, w) => !!AANTAL[id] && (MAG[id] || (() => true))(w);

/** Waar je class je in traint, als lintjes voor onder in de kast. */
function training(id) {
  const b = Object.entries(bronnen.lees('klasse-basis')?.klassen || bronnen.lees('klasse-basis') || {}).find(([n]) => n.toLowerCase() === id)?.[1];
  if (!b) return [];
  const rij = (t) => String(t || '').split(',').map(x => x.trim()).filter(Boolean), VOL = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  return [...rij(b.weapons).map(x => ({ soort: 'weapon', naam: `${x.replace(' with ', ' weapons with ')}${/ with /.test(x) ? '' : ' weapons'}` })),
    ...rij(b.armor).map(x => ({ soort: 'armor', naam: x === 'Shields' ? x : `${x} armor` })), ...(b.saves || []).map(s => ({ soort: 'save', naam: `${VOL[s]} saves` }))];
}
module.exports = { AANTAL, aantal, TACTICAL, TACTICAL_KEUS, masteries, wapens, wapen, past, training };
