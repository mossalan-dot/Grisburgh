#!/usr/bin/env node
// De blauwdrukken van de Artificer: welke Magic Item Plans er te leren zijn.
//
// Replicate Magic Item (Eberron: Forge of the Artificer) geeft per level een
// lijst, plus drie verzamelregels: elk Common voorwerp, en vanaf 10 en 14 elk
// Uncommon en Rare Wondrous Item. Dit script zet dat om in één platte lijst.
//
// **Alleen feiten, geen tekst.** Naam, level, rariteit, attunement en het aantal
// charges; de beschrijving komt van `srd-magic-items.json` waar de SRD hem heeft
// en anders van de DM of van elders. Zelfde grens als bij `klassekeuzes.json`.
//
//   node scripts/srd-2024/artificer-plannen.js [--schrijf]

const fs = require('fs'), path = require('path');
const BASIS = 'https://raw.githubusercontent.com/5etools-mirror-3/5etools-src/main/data/';
const DOEL = path.join(__dirname, '..', '..', 'bronnen', 'artificer-plannen.json');

// Wat er in de vier tabellen staat. Een `kies` vraagt nog wélk wapen of harnas;
// `patroon` is hoe het voorwerp dan in de SRD heet.
const VAST = {
  2: ['Alchemy Jug', 'Bag of Holding', 'Cap of Water Breathing', 'Goggles of Night', 'Manifold Tool',
    { naam: 'Repeating Shot', kies: 'weapon' }, { naam: 'Returning Weapon', kies: 'weapon' }, 'Rope of Climbing', 'Sending Stones',
    { naam: 'Shield +1', patroon: 'Shield (+1)', bron: '+1 Shield (*)' }, 'Wand of Magic Detection', 'Wand of Secrets',
    { naam: 'Wand of the War Mage +1', bron: '+1 Wand of the War Mage' }, { naam: 'Weapon +1', kies: 'weapon', patroon: '{} (+1)', bron: '+1 Weapon' },
    { naam: 'Wraps of Unarmed Power +1', bron: '+1 Wraps of Unarmed Power' }],
  6: [{ naam: 'Armor +1', kies: 'armor', patroon: '{} (+1)', bron: '+1 Armor' }, 'Boots of Elvenkind', 'Boots of the Winding Path', 'Cloak of Elvenkind', 'Cloak of the Manta Ray',
    { naam: 'Dazzling Weapon', kies: 'weapon' }, 'Eyes of Charming', 'Eyes of Minute Seeing', 'Gloves of Thievery', 'Helm of Awareness', 'Lantern of Revealing', 'Mind Sharpener',
    'Necklace of Adaptation', 'Pipes of Haunting', 'Repulsion Shield', 'Ring of Swimming', 'Ring of Water Walking', 'Sentinel Shield', 'Spell-Refueling Ring',
    'Wand of Magic Missiles', 'Wand of Web', { naam: 'Weapon of Warning', kies: 'weapon', patroon: 'Weapon of Warning ({})' }],
  10: [{ naam: 'Armor of Resistance', kies: 'armor', patroon: 'Armor of Resistance ({})', rariteit: 'Rare', attunement: true }, 'Dagger of Venom', { naam: 'Elven Chain', patroon: 'Elven Chain Mail' },
    'Ring of Feather Falling', 'Ring of Jumping', 'Ring of Mind Shielding', { naam: 'Shield +2', patroon: 'Shield (+2)', bron: '+2 Shield (*)' },
    { naam: 'Wand of the War Mage +2', bron: '+2 Wand of the War Mage' }, { naam: 'Weapon +2', kies: 'weapon', patroon: '{} (+2)', bron: '+2 Weapon' },
    { naam: 'Wraps of Unarmed Power +2', bron: '+2 Wraps of Unarmed Power' }],
  14: [{ naam: 'Armor +2', kies: 'armor', patroon: '{} (+2)', bron: '+2 Armor' }, 'Arrow-Catching Shield', { naam: 'Flame Tongue', kies: 'weapon', patroon: 'Flame Tongue {}' },
    'Ring of Free Action', 'Ring of Protection', 'Ring of the Ram'],
};
// Een generieke variant (Moon-Touched Sword) staat in een ander bestand, met zijn
// eigenschappen een laag dieper.
const v = (x, k) => x[k] ?? x.inherits?.[k];
// Common voorwerpen die een gewoon wapen of harnas als basis hebben.
const KIES = { 'Moon-Touched Sword': 'weapon', 'Silvered Weapon': 'weapon', 'Sylvan Talon': 'weapon', 'Armor of Gleaming': 'armor', 'Cast-Off Armor': 'armor', 'Smoldering Armor': 'armor' };
// De SRD laat namen van bedenkers weg.
const ANDERS = { 'Stone of Good Luck': 'Stone of Good Luck (Luckstone)', 'Bag of Tricks, Gray': 'Bag of Tricks', 'Bag of Tricks, Rust': 'Bag of Tricks', 'Bag of Tricks, Tan': 'Bag of Tricks',
  'Elemental Gem, Blue Sapphire': 'Elemental Gem', 'Elemental Gem, Emerald': 'Elemental Gem', 'Elemental Gem, Red Corundum': 'Elemental Gem', 'Elemental Gem, Yellow Diamond': 'Elemental Gem',
  'Quiver of Ehlonna': 'Efficient Quiver', "Heward's Handy Haversack": 'Handy Haversack', 'Iron Bands of Bilarro': 'Iron Bands', "Daern's Instant Fortress": 'Instant Fortress',
  'Belt of Hill Giant Strength': 'Belt of Giant Strength (Hill)', 'Horn of Valhalla, Brass': 'Horn of Valhalla', 'Horn of Valhalla, Silver': 'Horn of Valhalla' };
const groot = (s) => s ? s[0].toUpperCase() + s.slice(1) : '';
const worp = (s) => String(s ?? '').replace(/\{@dice ([^}|]+)[^}]*\}/g, '$1').replace(/\s/g, '');

(async () => {
  const haal = async (f, k) => (await (await fetch(BASIS + f)).json())[k];
  const alles = [...await haal('items.json', 'item'), ...await haal('magicvariants.json', 'magicvariant')];
  const srd = JSON.parse(fs.readFileSync(path.join(path.dirname(DOEL), 'srd-magic-items.json'), 'utf8')).items;
  const van2024 = alles.filter(x => ['EFA', 'XDMG'].includes(v(x, 'source')));
  const feiten = (x) => {
    const n = parseInt(v(x, 'charges'), 10) || 0, terug = worp(v(x, 'rechargeAmount'));
    return { rariteit: groot(v(x, 'rarity')), ...(v(x, 'reqAttune') ? { attunement: true } : {}),
      ...(n ? { charges: n, ...(terug && !/^\d+$/.test(terug) ? { terug } : {}) } : {}) };
  };
  const boek = (x) => (v(x, 'source') === 'EFA' ? 'Eberron: Forge of the Artificer' : "Dungeon Master's Guide (2024)");
  const uit = [], gehad = new Set(), mis = [];
  for (const [level, rij] of Object.entries(VAST)) for (const r of rij) {
    const p = typeof r === 'string' ? { naam: r } : r, x = van2024.find(y => y.name === (p.bron || p.naam));
    if (!x && !p.rariteit) mis.push(p.naam);
    uit.push({ naam: p.naam, level: +level, ...(x ? feiten(x) : { rariteit: p.rariteit, attunement: p.attunement }), ...(p.kies ? { kies: p.kies } : {}), ...(p.patroon ? { patroon: p.patroon } : {}), boek: x ? boek(x) : "Dungeon Master's Guide (2024)" });
    gehad.add(p.bron || p.naam);
  }
  // De verzamelregels. Een Potion, een Scroll en alles met een vloek doen niet mee.
  // De groep heet hoe de regel hem noemt; daarop deelt de werkbank hem in.
  const soort = (x) => String(v(x, 'type') || '').split('|')[0];
  for (const [level, rar, groep, past] of [[2, 'common', 'Common magic items', x => !['P', 'SC'].includes(soort(x))],
    [10, 'uncommon', 'Uncommon wondrous items', x => x.wondrous], [14, 'rare', 'Rare wondrous items', x => x.wondrous]]) {
    for (const x of van2024.filter(y => v(y, 'rarity') === rar && past(y) && !y.curse && !gehad.has(y.name)).sort((a, b) => a.name.localeCompare(b.name))) {
      gehad.add(x.name); uit.push({ naam: x.name, level, groep, ...feiten(x), ...(KIES[x.name] ? { kies: KIES[x.name] } : {}), boek: boek(x) });
    }
  }
  // Waar Open5e het voorwerp anders spelt: "Figurine of Wondrous Power, Onyx Dog"
  // tegenover "… (Onyx Dog)". Anders kreeg dat plan ten onrechte geen tekst.
  const kaal = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), opNaam = new Map(srd.map(s => [kaal(s.name), s.name]));
  let met = 0;
  for (const p of uit) {
    if (p.patroon) { met++; continue; }
    const n = ANDERS[p.naam] || opNaam.get(kaal(p.naam.replace(/^Quaal's /, ''))); if (n) { met++; if (n !== p.naam) p.patroon = n; }
  }
  console.log(`${uit.length} plannen, ${met} met SRD-tekst; niet gevonden: ${mis.join(', ') || 'geen'}`);
  if (!process.argv.includes('--schrijf')) return;
  fs.writeFileSync(DOEL, JSON.stringify({ bron: 'Namen en getallen: Eberron: Forge of the Artificer en Dungeon Master\'s Guide (2024). Geen regeltekst.', plannen: uit }, null, 1) + '\n');
  console.log(`geschreven: ${DOEL}`);
})();
