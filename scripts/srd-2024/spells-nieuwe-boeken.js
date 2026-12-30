#!/usr/bin/env node
// ── De spells uit de nieuwere boeken ────────────────────────────────────────
// Zet in `bronnen/extra-spells.json` wat deze boeken toevoegen aan de lijst.
//
// **De regeltekst gaat niet mee.** Die staat niet in de SRD. Wat wel meegaat is
// structuur (level, school, casting time, range, components, duration, classes,
// de dobbelstenen) en `kort`: een samenvatting in eigen woorden, hieronder met
// de hand geschreven. De app zet er een verwijzing naar het boek bij, en de DM
// kan er zijn eigen tekst overheen schrijven.
//
// Wat al in `spells-2024.json` staat (Catnap, Enervation, …) blijft ongemoeid.
//
//   B=https://raw.githubusercontent.com/5etools-mirror-3/5etools-src/main/data
//   for f in au frhof efa; do curl -o <map>/$f.json $B/spells/spells-$f.json; done
//   curl -o <map>/look.json $B/generated/gendata-spell-source-lookup.json
//   node scripts/srd-2024/spells-nieuwe-boeken.js <map> [--schrijf]
const fs = require('fs'), path = require('path');
const BOEKEN = { au: 'Arcana Unleashed', frhof: 'Forgotten Realms: Heroes of Faerûn', efa: 'Eberron: Forge of the Artificer' };
const SCHOOL = { A: 'Abjuration', C: 'Conjuration', D: 'Divination', E: 'Enchantment', V: 'Evocation', I: 'Illusion', N: 'Necromancy', T: 'Transmutation' };

// naam → [samenvatting, op een hoger slot, damage]
const KORT = {
  'Aura of Evasion': ['Jij en je bondgenoten binnen 30 feet hebben Advantage op Dexterity saving throws. Geeft een geslaagde save normaal halve damage, dan nemen jullie niets, en bij een mislukte save de helft. Wie Incapacitated is heeft er niets aan.'],
  'Battle Familiar': ['Een strijdlustige familiar (Celestial, Fey of Fiend) vecht een uur met je mee. Je kiest de vorm Brute, Flyer of Stalker; hij heeft zijn eigen Initiative. Heb je al een familiar van Find Familiar, dan wordt die tijdelijk sterker.', 'Zijn AC, HP en damage groeien mee met het slot.'],
  'Detonate': ['Je stopt een zaadje van vuur in één wezen: Constitution save, 10d10 Fire damage of de helft. Daarna ontploft het, en doet alles binnen 60 feet daaromheen een Dexterity save tegen nog eens 10d10. Viel het doelwit op 0 HP, dan heeft de rest Disadvantage.', '', '10d10 fire'],
  'Disruptive Tune': ['Een storend deuntje in een bol met een straal van 20 feet. Wie zijn Constitution save niet haalt is zijn Concentration kwijt, en houdt zolang de spell duurt Disadvantage op saves om Concentration vast te houden.'],
  'Distorted Distance': ['In een bol met een straal van 60 feet kloppen afstanden niet meer. Per wezen kies jij: Intelligence save tegen 2d10 Psychic damage en Difficult Terrain, of juist 20 feet extra Speed. Het werkt ook op wie er later in komt of er zijn beurt eindigt, één keer per beurt.', '', '2d10 psychic'],
  'Dueling Ground': ['Een kring van runen voor een eerlijk duel tussen twee vrijwilligers. Wie op 0 HP komt sterft niet, maar staat Stable buiten de kring. Stapt er een ander in, dan is het voorbij. De winnaar krijgt even een kroon van licht.', 'Eén deelnemer meer per level boven 2.'],
  'Entrancing Mirrors': ['Spiegels rond maximaal drie wezens: Intelligence save, 7d6 Psychic damage en Stunned (met halve Speed), of alleen de halve damage. Aan het einde van elke beurt mogen ze opnieuw proberen los te komen.', '', '7d6 psychic'],
  'Festering Blast': ['Een baan van rottende damp, 60 feet lang en 10 feet breed: Constitution save, of 4d10 Necrotic damage en Poisoned. Zolang dat duurt komt er elke beurt 2d10 Poison damage bij, met aan het einde van de beurt een nieuwe save.', 'Eén d10 meer bij de eerste klap, per level boven 4.', '4d10 necrotic'],
  'Fractured Awareness': ['Eén wezen ziet tien toekomsten tegelijk: Intelligence save, 12d10 Psychic damage en Disadvantage op elke D20 Test, of alleen de halve damage. Elke beurt mag het een nieuwe save doen.', '', '12d10 psychic'],
  'Grave Ground': ['Knokige handen grijpen uit maximaal vier aaneengesloten vakken van 10 feet. Voor je vijanden is dat Difficult Terrain. Wie zijn Strength save mist krijgt 6d6 Necrotic damage en trekt tot het einde van zijn volgende beurt 1d6 van zijn damage af.', 'Eén d6 meer per level boven 5.', '6d6 necrotic'],
  'Hindsight': ['Je ziet wat er hier de afgelopen tien jaar gebeurde, ongeveer een dag per seconde. Je kunt vertragen, stilzetten en terugspoelen.'],
  'Inflict Doubt': ['Eén wezen gaat aan zichzelf twijfelen: Wisdom save, of Disadvantage op elke D20 Test. Aan het einde van elke beurt mag het opnieuw.'],
  'Iron Body': ['Een bondgenoot wordt levend metaal: Resistance tegen Bludgeoning, Fire, Piercing en Slashing, en Immunity tegen Poison damage, Paralyzed, Petrified en Poisoned. Had hij een van die conditions, dan is hij ervan af. Exhaustion loopt niet verder op.'],
  'Lightning Ring': ['Een ring van bliksem, 10 feet om je heen: Constitution save tegen 3d6 Lightning en 3d6 Thunder damage, en Deafened. Met een Magic action schiet je er een straal van 60 feet uit: Dexterity save tegen 6d6 Lightning damage.', '', '6d6 lightning'],
  'Moment of Prescience': ['Je zag het aankomen. Je eigen mislukte D20 Test wordt een 20, of de attack roll die jou raakt wordt een 1.'],
  "Mordenkainen's Lucubration": ['Je krijgt maximaal twee gebruikte spell slots terug, van level 2 of lager.', 'Met een slot van level 6 of 7 mogen ze level 3 zijn, met level 8 of hoger level 4.'],
  'Reweave Fate': ['Iemand binnen 60 feet mist een D20 Test? Hij gooit opnieuw, met Advantage, en moet die worp nemen. Lukt het nu, dan krijgt hij 6d10 Temporary Hit Points.'],
  'Spirit Lantern': ['Een zwarte lantaarn zweeft boven je en vangt een stukje ziel van elke vijand die in zijn licht (60 feet) sterft, hooguit je spellcasting modifier. Met een Bonus Action geef je er een uit: 4d8 plus je modifier Necrotic damage, evenveel genezing voor een Undead, of Disadvantage op aanvallen tegen een bondgenoot.', '', '4d8 necrotic'],
  'Summon Dinosaur': ['De geest van een dinosaurus vecht een uur met je mee, direct na jouw beurt. Je kiest Ankylosaur, Triceratops of Tyrannosaur. Op 0 HP is hij weg.', 'Zijn AC, HP en damage groeien mee met het slot.'],
  'Summon Plant': ['De geest van een plant vecht een uur met je mee, direct na jouw beurt. Je kiest Fungus, Tree of Vine. Op 0 HP is hij weg.', 'Zijn AC, HP en damage groeien mee met het slot.'],
  'Transfix': ['Eén wezen kan zijn ogen niet van je afhouden: Charisma save, of Charmed en Incapacitated. Het loopt naar je toe, en neemt 4d8 Psychic damage als het zijn beurt vlak naast je eindigt. Met een Magic action kies je een volgend doelwit.', 'Eén d8 meer per level boven 7.', '4d8 psychic'],
  'Uncertain Footing': ['Maximaal drie wezens zien rotsen en punten die er niet zijn: Intelligence save, of halve Speed en geen Dash. Aan het einde van elke beurt mogen ze opnieuw.'],
  'Vision of Elapsing Eons': ['Eén wezen ziet zichzelf en alles om zich heen vergaan: Intelligence save, of 10d12 Psychic damage en Paralyzed. Elke mislukte save daarna geeft een level Exhaustion. Iemand naast hem kan hem wakker schudden.', '', '10d12 psychic'],
  'Wail of the Banshee': ['Een gil voor maximaal tien wezens die je kunnen horen. Met 50 HP of minder sterven ze. De rest doet een Constitution save: 12d10 Psychic damage en een uur Deafened, of alleen de halve damage.', '', '12d10 psychic'],
  'Waves of Exhaustion': ['Zolang de spell duurt stuur je met een Magic action een golf grijs licht vooruit, een kegel van 60 feet. Constitution save, of een level Exhaustion erbij, tot hooguit 4. Als de spell stopt zijn die levels weg.'],
  // ── Heroes of Faerûn ──
  "Alustriel's Mooncloak": ['Maanlicht, 20 feet om je heen: jij en je bondgenoten hebben Half Cover en Resistance tegen Cold, Lightning en Radiant damage. Je kunt de spell opmaken om een mislukte save tegen Frightened, Grappled of Restrained toch te halen (Reaction), of om iemand 4d10 plus je spellcasting modifier te genezen (Magic action).'],
  'Backlash': ['Je krijgt damage en vangt 4d6 plus je spellcasting modifier op. Kwam die van een wezen binnen 60 feet, dan mag je het laten terugslaan: Constitution save, 4d6 Force damage of de helft.', 'Allebei 4d6 meer per level boven 4.', '4d6 force'],
  'Cacophonic Shield': ['Een muur van lawaai, 10 feet om je heen: Constitution save, 3d6 Thunder damage en Deafened, of alleen de halve damage. Jij kiest wie er geen last van heeft. Zelf heb je Resistance tegen Thunder, en wie van afstand op je schiet doet dat met Disadvantage.', '3d6 meer per level boven 3.', '3d6 thunder'],
  'Conjure Constructs': ['Een groepje geesten in de vorm van modrons. Met een Magic action raken ze iemand vlak naast zich (Dexterity save, 3d6 Force damage of de helft) of geven ze 1d6 plus je spellcasting modifier Temporary Hit Points. Loop jij, dan mogen zij 30 feet mee.', '3d6 meer damage en Temporary Hit Points per level boven 3.', '3d6 force'],
  'Death Armor': ['Een inktzwarte gloed om wie je aanraakt: Advantage op Death Saving Throws, en één keer per beurt krijgt iemand die hem van dichtbij raakt 2d4 Necrotic damage.', '', '2d4 necrotic'],
  "Deryan's Helpful Homunculi": ['Handige geesten helpen je acht uur lang met knutselen. Samen tellen ze als één assistent, en halveren ze de tijd die je nodig hebt om iets te maken.'],
  'Dirge': ['Doodse kracht, 60 feet om je heen: wie jij niet uitzondert kan geen HP terugkrijgen. Constitution save, 3d10 Necrotic damage en Prone, of de halve damage en halve Speed. Met minstens twee anderen erbij kan het als Circle spell: dan duurt hij langer en geeft hij ook Exhaustion.', '', '3d10 necrotic'],
  'Doomtide': ['Een bol inktzwarte mist met een straal van 20 feet, vol magical Darkness. Wisdom save, 5d6 Psychic damage en 1d6 van je saves af, of alleen de halve damage. Elke beurt rolt hij 10 feet van je weg. Kan ook als Circle spell, met minstens vijf anderen.', '', '5d6 psychic'],
  "Elminster's Effulgent Spheres": ['Zes gekleurde bollen draaien om je heen. Geef er een uit als Reaction voor Resistance tegen Acid, Cold, Fire, Lightning of Thunder, of schiet er een weg als Bonus Action: spell attack, 120 feet ver, 3d6 van een van die soorten.', 'Eén bol meer per level boven 6.', '3d6 fire'],
  "Elminster's Elusion": ['Je hebt Advantage op saves tegen spells en magie. Haal je zo\'n save en zou je halve damage krijgen, dan krijg je niets.'],
  'Holy Star of Mystra': ['Een ster boven je hoofd geeft je Three-Quarters Cover. Bij het casten, en daarna elke beurt als Bonus Action, schiet hij: spell attack, 120 feet ver, 4d10 plus je spellcasting modifier Force of Radiant damage. Haal je een save tegen een spell van level 7 of lager die alleen jou raakt, dan kaats je die met je Reaction terug.', '', '4d10 radiant'],
  "Laeral's Silver Lance": ['Een zilveren straal, 120 feet lang en 5 feet breed. Wie jij kiest doet een Strength save: 3d10 Force damage en Prone, of alleen de halve damage.', '3d10 meer per level boven 3.', '3d10 force'],
  "Simbul's Synostodweomer": ['Een uur lang geneest wie je aanraakt van zijn eigen spells: cast hij met een slot, dan mag hij evenveel ongebruikte Hit Dice gooien als het level van dat slot, plus jouw spellcasting modifier. Die Hit Dice zijn dan op.'],
  "Songal's Elemental Suffusion": ['De kracht van een genie: Resistance tegen een soort naar keuze (Acid, Cold, Fire, Lightning of Thunder) en een Fly Speed van 30 feet. Bij het casten en aan het begin van elke beurt barst er energie uit je, 15 feet ver: Dexterity save, 2d6 damage en Prone, of de helft. Kan ook als Circle spell.', '', '2d6 fire'],
  'Spellfire Flare': ['Een straal verblindend vuur: spell attack, 60 feet ver, 2d10 Radiant damage. Half Cover en Three-Quarters Cover helpen niet.', 'Eén straal meer per level boven 1, los te richten.', '2d10 radiant'],
  'Spellfire Storm': ['Een zuil van spellfire, straal en hoogte 20 feet: Constitution save, 4d10 Radiant damage of de helft. Wie erin een spell cast doet nog een Constitution save. Mislukt die, dan verdampt de spell, maar het slot blijft. Jij kiest wie er geen last van heeft. Kan ook als Circle spell.', '4d10 meer per level boven 4.', '4d10 radiant'],
  "Syluné's Viper": ['Een spookslang kronkelt om je heen: 15 Temporary Hit Points, en je klimt even snel als je loopt. Met een Magic action bijt hij, tot 50 feet ver: spell attack, 1d6 Force damage, Poisoned en Incapacitated tot je volgende beurt. Zijn je Temporary Hit Points op, dan is hij weg.', '5 Temporary Hit Points en 1d6 meer per level boven 3.', '1d6 force'],
  'Wardaway': ['Een duw magie waar je van gaat tollen: Constitution save, 2d4 Force damage, halve Speed, en de volgende beurt een action óf een Bonus Action, niet allebei. Bij een geslaagde save alleen de halve damage. Constructs en Undead slagen altijd.', '2d4 meer per level boven 1.', '2d4 force'],
  // ── Forge of the Artificer ──
  'Homunculus Servant': ['Je maakt een klein bouwsel dat met je meevecht, direct na jouw beurt. Hoe het eruitziet bepaal je zelf. Je hebt er één tegelijk: een nieuwe vervangt de oude.', 'Zijn HP en damage groeien mee met het slot.'],
  'Zone of Amicability': ['Binnen 60 feet om je heen is iedereen net wat makkelijker te overtuigen: gooi je daar een ability check om iemand te beïnvloeden, dan telt een 9 of lager als een 10.'],
};

const kaal = (s) => String(s).replace(/\{@\w+ ([^|}]*)[^}]*\}/g, '$1');
const meer = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function tijd(s) {
  const t = s.time[0];
  const basis = t.unit === 'action' ? 'Action' : t.unit === 'bonus' ? 'Bonus Action' : t.unit === 'reaction' ? 'Reaction' : meer(t.number, t.unit);
  return basis + (t.condition ? `, ${kaal(t.condition)}` : '') + (s.meta?.ritual ? ' or Ritual' : '');
}
function bereik({ type, distance: d }) {
  if (type !== 'point') return `Self (${d.amount}-foot ${type})`;
  return d.type === 'self' ? 'Self' : d.type === 'touch' ? 'Touch' : `${d.amount} feet`;
}
function duur([d]) {
  if (d.type === 'instant') return 'Instantaneous';
  return (d.concentration ? 'Concentration, up to ' : '') + meer(d.duration.amount, d.duration.type);
}
function regel(s, look, boek) {
  const [kort, hoger = '', damage = null] = KORT[s.name];
  const bij = look[s.source.toLowerCase()]?.[s.name.toLowerCase()]?.class || {};
  // Alleen de officiële classes; de lookup kent ook die van andere spellen.
  const classes = [...new Set(['XPHB', 'EFA', 'TCE'].flatMap(b => Object.keys(bij[b] || {})))].sort();
  const m = s.components.m;
  return {
    index: s.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, '-'),
    name: s.name, level: s.level, school: { name: SCHOOL[s.school] }, classes: classes.map(name => ({ name })),
    casting_time: tijd(s), range: bereik(s.range),
    components: ['v', 's', 'm'].filter(k => s.components[k]).map(k => k.toUpperCase()),
    ...(m ? { material: m.text || m } : {}),
    ritual: !!s.meta?.ritual, duration: duur(s.duration), concentration: !!s.duration[0].concentration,
    desc: [], higher_level: [], damage, kort, ...(hoger ? { kort_hoger: hoger } : {}), boek, source: 'extra',
  };
}
module.exports = { KORT, BOEKEN };

if (require.main === module) {
  const map = process.argv[2];
  if (!map) { console.error('gebruik: spells-nieuwe-boeken.js <map met de json-bestanden> [--schrijf]'); process.exit(1); }
  const lees = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  const DOEL = path.join(__dirname, '..', '..', 'bronnen', 'extra-spells.json');
  const heeft = new Set(lees(path.join(__dirname, '..', '..', 'bronnen', 'spells-2024.json')).results.map(s => s.name.toLowerCase()));
  const look = lees(path.join(map, 'look.json')), extra = lees(DOEL);
  const nieuw = Object.keys(BOEKEN).flatMap(b => lees(path.join(map, `${b}.json`)).spell.map(s => ({ ...s, _boek: BOEKEN[b] }))).filter(s => !heeft.has(s.name.toLowerCase()));
  const zonder = nieuw.filter(s => !KORT[s.name]).map(s => s.name);
  if (zonder.length) { console.error('Nog geen samenvatting:', zonder.join(', ')); process.exit(1); }
  const rijen = nieuw.map(s => regel(s, look, s._boek));
  for (const r of rijen) console.log(`${r.name} | ${r.level} ${r.school.name} | ${r.casting_time.slice(0, 40)} | ${r.range} | ${r.duration} | ${r.components.join('')} ${r.material || ''} | ${r.classes.map(c => c.name).join(', ')}`);
  extra.results = [...extra.results.filter(s => !Object.values(BOEKEN).includes(s.boek)), ...rijen];
  if ('count' in extra) extra.count = extra.results.length;
  if (process.argv.includes('--schrijf')) { fs.writeFileSync(DOEL, JSON.stringify(extra, null, 2) + '\n'); console.log(`${rijen.length} spells geschreven`); }
}
