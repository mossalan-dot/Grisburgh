#!/usr/bin/env node
// **Eén plek voor wezens met een statblok.**
//
// Wat je kunt oproepen stond in het Heldenboek (de deur *Summons & Animal
// Forms*) en wat je kunt bewerken in het bestiarium. Om het statblok van een
// familiar bij te stellen moest je dus van de ene sectie naar de andere, en
// daar eerst een knop *laad in het bestiarium* vinden. Zoals de DM het zei:
// *"uiteindelijk gaat het om wezens met een stat block — geen gezeur met twee
// secties."*
//
// Dit script zet ze er in één keer in. Per wezen:
//
//   • staat hij er al (op naam, hoofdletterongevoelig) → **met rust laten**,
//     alleen `oproep` aanvullen. Wat de DM zelf schreef wint altijd.
//   • kennen we zijn statblok uit `bronnen/srd-monsters.json` → compleet erin.
//   • kennen we het niet (de achttien *Spirits* hangen aan het slotniveau, en
//     vier staan in een boek dat we niet mogen meeleveren) → een kaart met
//     alleen zijn naam en een regel die zegt wáár de cijfers staan. Dat is
//     precies de kaart die de DM wil invullen; een wezen weglaten omdat wij
//     zijn getallen niet hebben, laat hem juist zoeken.
//
// Elk wezen krijgt `oproep`: een lijst van wat hem oproept
// (`{soort, geeft, bron}` — spreuk/feature/feat/voorwerp). Daarop groepeert en
// filtert het bestiarium, zodat de indeling van de oude deur niet verloren
// gaat. Een wezen kan door meer dan één ding opgeroepen worden; dan staan ze
// er allebei in.
//
// **Spelers zien hier niets van.** Het bestiarium toont een speler alleen wat
// zijn party ontdekt heeft (`groups[gid].bestiarium[monsterId]`); een vers
// toegevoegd wezen heeft dat niet en blijft dus onzichtbaar tot de DM het
// niveau zet.
//
//   node scripts/oproepbaren-naar-bestiarium.js <campagne>
//   node scripts/oproepbaren-naar-bestiarium.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const args     = process.argv.slice(2);
const campagne = args.find(a => !a.startsWith('--'));
const schrijf  = args.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'monsters.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

const lees = (p) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', p), 'utf8'));
const MG  = lees('bronnen/metgezellen.json').metgezellen || [];
const SRD = (() => { const d = lees('bronnen/srd-monsters.json'); return d.monsters || d; })();
// De cijfers van wat de SRD niet heeft: de spirits, de companions, Deinonychus.
const OPR = lees('bronnen/oproep-wezens.json').wezens || [];

const norm = (s) => String(s || '').trim().toLowerCase();
const srdIndex = new Map(SRD.map(m => [norm(m.name || m.naam), m]));
const oprIndex = new Map(OPR.map(m => [norm(m.name), m]));

// ── Wie kan er opgeroepen worden, en waardoor? ─────────────────────────────
// Een metgezel zónder gedaantes ís zelf het wezen; één mét gedaantes levert er
// een per gedaante op. De bron blijft eraan hangen.
//
// **Behalve bij een variant.** Een Familiar wordt een Bat of een Cat, en dat
// zijn eigen wezens met een eigen statblok — daar hoort per gedaante een kaart.
// Een spirit blijft hetzelfde wezen: Air, Land en Water veranderen een regel in
// zíjn statblok. Een kaart "Air" in het bestiarium zou een wezen beloven dat
// niet bestaat, en de kaart die de DM wél wil (*Bestial Spirit*, met de reden
// dat zijn cijfers aan het slotniveau hangen) zou juist verdwijnen. Dat gebeurde
// ook, zodra die gedaantes uit de statblokteksten waren afgeleid: `vormSoort`
// is het veld dat de twee soorten uit elkaar houdt.
const oproepbaar = new Map();   // naam → [{soort, geeft, bron}]
const zet = (naam, m) => {
  const sleutel = norm(naam);
  if (!sleutel) return;
  const rij = oproepbaar.get(sleutel) || { naam: String(naam).trim(), bronnen: [] };
  const bron = { soort: m.soort || 'spreuk', geeft: m.geeft || m.naam, boek: m.boek || '' };
  if (!rij.bronnen.some(b => b.soort === bron.soort && b.geeft === bron.geeft)) rij.bronnen.push(bron);
  oproepbaar.set(sleutel, rij);
};
for (const m of MG) {
  const vormen = m.vormSoort === 'variant' ? [] : (m.vormen || []);
  if (!vormen.length) { zet(m.naam, m); continue; }
  for (const v of vormen) zet(typeof v === 'string' ? v : (v.naam || v.name), m);
}

// ── Wat staat er al? ───────────────────────────────────────────────────────
const data = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const monsters = data.monsters || [];
const bestaand = new Map(monsters.map(m => [norm(m.name), m]));

const nieuwVol = [], nieuwCijfers = [], nieuwLeeg = [], bijgewerkt = [], ongemoeid = [];
let volgnr = Date.now();

for (const [sleutel, rij] of oproepbaar) {
  const al = bestaand.get(sleutel);
  if (al) {
    // **Niets overschrijven.** Alleen de herkomst aanvullen, want dat is wat
    // het bestiarium nodig heeft om hem onder de juiste groep te zetten.
    const had = JSON.stringify(al.oproep || []);
    const samen = [...(al.oproep || [])];
    for (const b of rij.bronnen) {
      if (!samen.some(x => x.soort === b.soort && x.geeft === b.geeft)) samen.push(b);
    }
    if (JSON.stringify(samen) !== had) { al._nieuweOproep = samen; bijgewerkt.push(rij.naam); }
    else ongemoeid.push(rij.naam);
    continue;
  }
  const srd = srdIndex.get(sleutel);
  const entry = {
    id: `mon_oproep_${(volgnr++).toString(36)}`,
    name: rij.naam,
    oproep: rij.bronnen,
  };
  if (srd) {
    entry.statblock = { ...(srd.statblock || srd) };
    delete entry.statblock.name; delete entry.statblock.naam;
    if (srd.maxHp) entry.maxHp = srd.maxHp;
    if (srd.roddel) entry.roddel = srd.roddel;
    nieuwVol.push(rij.naam);
  } else if (oprIndex.get(sleutel)) {
    // **Wat de SRD niet heeft, hebben we zelf.** De spirits en de companions
    // staan in geen enkele SRD-dataset, en juist bij hen zijn de cijfers geen
    // cijfers maar formules — precies wat de speler in het oproepvenster moet
    // overnemen. Namen en getallen mogen mee; de traits en actions niet, dus
    // de reden waarom het kaartje verder leeg blijft staat er alsnog bij.
    const o = oprIndex.get(sleutel);
    entry.statblock = { ...o.statblock };
    if (o.maxHp) entry.maxHp = o.maxHp;
    entry.description = `Zijn cijfers staan erbij; zijn traits en actions staan in ${rij.bronnen[0]?.boek || 'het boek'} en mogen hier niet meegeleverd worden.`;
    nieuwCijfers.push(rij.naam);
  } else {
    // Geen statblok dat we mogen of kunnen leveren. Wél een kaart, met de
    // reden erop — anders staat de DM straks te zoeken waarom hij leeg is.
    const spirit = /spirit|companion|demons?|defender|servant/i.test(rij.naam);
    entry.statblock = {};
    entry.description = spirit
      ? `Zijn cijfers hangen af van het slotniveau waarop je hem oproept en staan in ${rij.bronnen[0]?.boek || 'het boek'}. Vul ze hier in zoals jij ze aan tafel gebruikt.`
      : `Zijn statblok staat in ${rij.bronnen[0]?.boek || 'het boek'} en mag hier niet meegeleverd worden. Vul het hier in.`;
    nieuwLeeg.push(rij.naam);
  }
  monsters.push(entry);
}

// ── Rapport ────────────────────────────────────────────────────────────────
const toon = (kop, lijst) => {
  if (!lijst.length) return;
  console.log(`\n── ${kop} (${lijst.length}) ──`);
  console.log('  ' + lijst.sort().join(', '));
};
console.log(`\n${campagne}: ${bestaand.size} wezens in het bestiarium, ${oproepbaar.size} oproepbaar\n`);
toon('erbij, mét statblok uit de SRD', nieuwVol);
toon('erbij, mét de meegeleverde cijfers', nieuwCijfers);
toon('erbij, kaart om zelf te vullen', nieuwLeeg);
toon('stonden er al — alleen de herkomst aangevuld', bijgewerkt);
toon('stonden er al, niets te doen', ongemoeid);

const totaal = nieuwVol.length + nieuwLeeg.length;
console.log(`\n${totaal} wezens erbij, ${bijgewerkt.length} bijgewerkt. Daarna: ${monsters.length} in het bestiarium.`);
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
if (!totaal && !bijgewerkt.length) { console.log('\nNiets te doen.'); process.exit(0); }

for (const m of monsters) { if (m._nieuweOproep) { m.oproep = m._nieuweOproep; delete m._nieuweOproep; } }
data.monsters = monsters;
const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-oproepbaren.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(data, null, 2));
console.log(`\nGeschreven. Kopie ernaast gezet als monsters.voor-oproepbaren.${stempel}.json`);
