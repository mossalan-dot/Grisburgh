#!/usr/bin/env node
/**
 * De voorwerpen die de Artificer bij naam noemt, als kaartjes in het archief.
 *
 *   node scripts/artificer-kaartjes.js <campagne>             zeg wat er zou komen
 *   node scripts/artificer-kaartjes.js <campagne> --schrijf   doe het
 *
 * Twee features noemen spullen die nergens een kaartje hadden, waardoor een
 * `[[Bag of Holding]]` in hun tekst nergens heen ging:
 *
 *   **Tinker's Magic** somt dertig stuks gewone uitrusting op die je uit het
 *   niets kunt maken (Ball Bearings … Vial). Die staan allemaal in
 *   `bronnen/srd-items.json` — SRD 5.2, CC BY — dus naam, soort, prijs,
 *   gewicht én beschrijving mogen gewoon mee.
 *
 *   **Replicate Magic Item** beveelt vier plannen aan. Eén daarvan lag er al
 *   (Sending Stones). Van de andere drie heeft alleen Bag of Holding een
 *   SRD-tekst; Cap of Water Breathing en Wand of the War Mage staan in de
 *   DMG en krijgen dus **alleen naam en zeldzaamheid**. Dat is dezelfde
 *   grens als bij `features-elders.json`: een naam is geen beschermd werk,
 *   een beschrijving wél.
 *
 * Hij is idempotent — wat er al ligt (op naam, hoofdletterongevoelig) blijft
 * met rust, dus twee keer draaien kan geen kwaad. Er wordt niets overschreven
 * en niets weggegooid; bij `--schrijf` komt er een kopie naast het bestand.
 */
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const DATA = process.env.GRISBURGH_DATA_DIR || path.join(W, 'data');

const campagne = process.argv[2];
const schrijf = process.argv.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const bestand = path.join(DATA, 'campaigns', campagne, 'entities.json');
if (!fs.existsSync(bestand)) { console.error(`Niet gevonden: ${bestand}`); process.exit(1); }

// De lijst uit Tinker's Magic, in de volgorde en de schrijfwijze van de feature.
const TINKER = ['Ball Bearings', 'Basket', 'Bedroll', 'Bell', 'Blanket', 'Block and Tackle',
  'Bottle, Glass', 'Bucket', 'Caltrops', 'Candle', 'Crowbar', 'Flask', 'Grappling Hook',
  'Hunting Trap', 'Jug', 'Lamp', 'Manacles', 'Net', 'Oil', 'Paper', 'Parchment', 'Pole',
  'Pouch', 'Rope', 'Sack', 'Shovel', 'Spikes, Iron', 'String', 'Tinderbox', 'Torch', 'Vial'];
// De vier aanbevolen plannen uit Replicate Magic Item.
const REPLICATE = ['Bag of Holding', 'Cap of Water Breathing', 'Sending Stones', 'Wand of the War Mage'];

const lees = (p) => JSON.parse(fs.readFileSync(path.join(W, p), 'utf8'));
const uitLijst = (x) => (Array.isArray(x) ? x : (x.items || x.plannen || Object.values(x)[0] || []));
const SRD = uitLijst(lees('bronnen/srd-items.json'));
const MAGISCH = uitLijst(lees('bronnen/srd-magic-items.json'));
const PLAN = uitLijst(lees('bronnen/artificer-plannen.json'));

const opNaam = (lijst) => new Map(lijst.map((x) => [String(x.name || x.naam || '').toLowerCase(), x]));
const srdIdx = opNaam(SRD), magIdx = opNaam(MAGISCH), planIdx = opNaam(PLAN);
const tekst = (d) => (Array.isArray(d) ? d.join('\n\n') : String(d || '')).trim();

// **Alleen een exacte naam.** De feature noemt "Wand of the War Mage"; de SRD
// kent alleen "Wand of the War Mage +1", en dat is een ánder voorwerp — zijn
// tekst gaat over een bonus van +1 op je spell attacks. Die tekst onder de
// kale naam zetten zou een getal beloven dat er niet staat. Hij krijgt dus
// geen beschrijving, net als Cap of Water Breathing.
const magischVoor = (naam) => magIdx.get(naam.toLowerCase());
// Voor de zéldzaamheid mag de plus-variant wél meetellen: dat is een
// eigenschap van het plan en niet van de tekst, en +1 is er de goedkoopste.
const plusRe = (naam) => new RegExp(`^${naam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( \\+\\d)?$`, 'i');

const LEEG = {
  itemType: '', rariteit: '', werking: '[]', damage: '', wapenSoort: '', weaponProperties: '[]',
  armorType: '', armorBaseAC: '', armorDexCap: '', stealthDisadvantage: '', strengthRequirement: '',
  healing: '', tempHp: '', buffLabel: '', buffDesc: '', verbruikt: '', spellIndexes: '[]',
  godNaam: '', goddelijkType: '', effect: '', permanenteZegen: '', eedTekst: '', prijs: '',
  gebruik: '', maxCharges: '', rechargeOn: '', rechargeRoll: '', playerMaxAdjustable: '',
  attunement: '', attunementEis: '', nietVerkoopbaar: '', nietRuilbaar: '', tafelId: '',
  metgezel: '', metgezelAantal: '', desc: '', persoonlijkheid: '', imgFocus: '50% 50%',
  imageId: '', imgCaption: '', flavours: '', flavour: '', geheimen: '', geheim: '',
  geheimenAntagonist: '', geheimeAntagonist: '', extraImages: '',
};

function kaartje(naam, i) {
  const srd = srdIdx.get(naam.toLowerCase());
  const mag = magischVoor(naam);
  const plan = planIdx.get(naam.toLowerCase()) || PLAN.find((p) => plusRe(naam).test(p.naam));
  const data = { ...LEEG };
  let bron;
  if (srd) {
    // Gewone uitrusting: alles mag mee, want dit is SRD 5.2 onder CC BY.
    bron = 'srd-items';
    data.itemType = srd.itemType || 'Adventuring Gear';
    data.rariteit = 'Common';
    data.prijs = srd.prijs || '';
    data.gebruik = 'stapelbaar';
    data.desc = tekst(srd.desc);
  } else if (mag) {
    bron = 'srd-magic-items';
    data.itemType = mag.itemType || 'Wondrous Item';
    data.rariteit = mag.rariteit || plan?.rariteit || '';
    data.werking = mag.werking || '[]';
    data.desc = tekst(mag.desc);
  } else {
    // **Alleen naam en zeldzaamheid.** De tekst staat in de Dungeon Master's
    // Guide en valt buiten de SRD; die hoort hier niet te staan.
    bron = plan ? 'alleen naam (DMG)' : 'alleen naam';
    data.itemType = 'Wondrous Item';
    data.rariteit = plan?.rariteit || '';
  }
  if (plan) {
    // Wat de Artificer ervan moet weten staat op het kaartje zelf, in onze
    // eigen woorden: het is een plan, niet iets wat ergens in de wereld ligt.
    data.imgCaption = '';
    data.persoonlijkheid = '';
  }
  return {
    kaart: {
      id: `e_artificer_${naam.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
      name: naam, icon: '', subtype: '', data,
      links: { personages: [], locaties: [], organisaties: [], voorwerpen: [], archief: [] },
      stats: null,
    },
    bron, i,
  };
}

const ent = JSON.parse(fs.readFileSync(bestand, 'utf8'));
ent.voorwerpen = ent.voorwerpen || [];
const bestaat = new Set(ent.voorwerpen.map((v) => String(v.name || '').toLowerCase().trim()));

const gevraagd = [...TINKER, ...REPLICATE];
const nieuw = [], over = [];
for (const naam of gevraagd) {
  if (bestaat.has(naam.toLowerCase())) { over.push(naam); continue; }
  nieuw.push(kaartje(naam));
  bestaat.add(naam.toLowerCase());   // een naam die in beide lijsten staat, komt er één keer
}

console.log(`${campagne}: ${ent.voorwerpen.length} voorwerpkaartjes`);
console.log(`gevraagd ${gevraagd.length} · staat er al ${over.length} · nieuw ${nieuw.length}`);
if (over.length) console.log(`  met rust gelaten: ${over.join(', ')}`);
const perBron = {};
for (const n of nieuw) (perBron[n.bron] ||= []).push(n.kaart.name);
for (const [b, namen] of Object.entries(perBron)) {
  console.log(`  ${String(namen.length).padStart(3)} uit ${b}`);
  if (b.startsWith('alleen naam')) console.log(`      ${namen.join(', ')} — zonder beschrijving, met opzet`);
}
const zonderTekst = nieuw.filter((n) => !n.kaart.data.desc).map((n) => n.kaart.name);
if (zonderTekst.length) console.log(`  zonder tekst: ${zonderTekst.join(', ')}`);

if (!schrijf) { console.log('\nProefronde. Draai met --schrijf om het door te voeren.'); process.exit(0); }
if (!nieuw.length) { console.log('\nNiets te doen.'); process.exit(0); }

const kopie = bestand.replace(/\.json$/, `.voor-artificer.${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`);
fs.copyFileSync(bestand, kopie);
ent.voorwerpen.push(...nieuw.map((n) => n.kaart));
fs.writeFileSync(bestand, JSON.stringify(ent, null, 2));
console.log(`\nGeschreven: ${nieuw.length} erbij, nu ${ent.voorwerpen.length}.`);
console.log(`Kopie ernaast: ${path.basename(kopie)}`);
