#!/usr/bin/env node
// **Het schadetype van een Breath Weapon hoort bij de lijn.**
//
// *Breath Weapon* zelf zegt het letterlijk: "damage of the type determined by
// your Draconic Ancestry trait" — dus draagt die feature zijn worp zonder
// schadesoort, en dat is goed. Welk type het is staat op de tien
// lijn-features: "Your Breath Weapon does Acid damage" bij Black, Fire bij
// Red. Die stonden met nul benefits, dus wist de app van een Red Dragonborn
// niet dat zijn adem vuur is.
//
// Dit script neemt de worp van de hoofdfeature over op elke lijn en zet er het
// type bij dat in de lijn zijn eigen tekst staat. De soort komt dus **uit de
// zin**, niet uit een lijstje dat ik hier overtik — dan blijft hij kloppen als
// de campagne een eigen draak toevoegt.
//
// Alleen een lijn die (a) een Breath Weapon-feature heeft die zijn type noemt
// en (b) daar nog geen worp op heeft staan. Twee keer draaien doet niets.
//
//   node scripts/breath-weapon.js <campagne> [--species Dragonborn] [--schrijf]
const fs   = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const MET_WAARDE = new Set(['--species']);
const campagne = args.find((a, i) => !a.startsWith('--') && !MET_WAARDE.has(args[i - 1]));
const vlag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const SPECIES = vlag('--species') || 'Dragonborn';
const schrijf = args.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }
const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const sd = (prog.species || {})[SPECIES];
if (!sd) { console.error(`Geen species "${SPECIES}" in deze campagne.`); process.exit(1); }

// De hoofdfeature: de worp staat daar, en alleen daar hoort hij te groeien.
let hoofd = null;
for (const l of Object.values(sd.levels || {})) {
  for (const f of (l || [])) if (/^breath weapon$/i.test(String(f.name || '').trim())) hoofd = f;
}
if (!hoofd) { console.error(`Geen feature "Breath Weapon" bij ${SPECIES}.`); process.exit(1); }
const trappen = (hoofd.geeft || []).filter(d => d.soort === 'worp' && d.worp);
if (!trappen.length) {
  console.error('Breath Weapon heeft zelf nog geen worp — draai eerst scripts/worpen-afleiden.js.');
  process.exit(1);
}
console.log(`Breath Weapon: ${trappen.map(d => d.worp + (d.level ? `@${d.level}` : '')).join(' · ')}`);
if (trappen.some(d => d.schade)) {
  console.log('  (let op: de hoofdfeature draagt zelf een schadesoort — die hoort bij de lijn)');
}

// **De soort komt uit de zin van de lijn zelf.** "Your Breath Weapon does Acid
// damage" — één vorm, en als een campagne hem anders opschrijft valt die lijn
// op de lijst in plaats van dat we iets raden.
const TYPE_UIT = /Breath Weapon (?:does|deals) (\w+) damage/i;
const gedaan = [], over = [];
for (const [lijn, vd] of Object.entries(sd.varianten || {})) {
  let doel = null, soort = null;
  for (const l of Object.values(vd.levels || {})) {
    for (const f of (l || [])) {
      const m = String(f.desc || '').match(TYPE_UIT);
      if (m && /breath weapon/i.test(String(f.name || ''))) { doel = f; soort = m[1]; }
    }
  }
  if (!doel) { over.push({ lijn, waarom: 'geen Breath Weapon-feature die zijn type noemt' }); continue; }
  const al = (doel.geeft || []).filter(d => d.soort === 'worp');
  if (al.length) { over.push({ lijn, waarom: `heeft al ${al.length} worp${al.length === 1 ? '' : 'en'}` }); continue; }
  const nieuw = trappen.map(d => ({
    soort: 'worp', worp: d.worp,
    schade: soort[0].toUpperCase() + soort.slice(1).toLowerCase(),
    ...(d.level ? { level: d.level } : {}),
  }));
  if (schrijf) doel.geeft = [...(doel.geeft || []), ...nieuw];
  gedaan.push({ lijn, feature: doel.name, soort, aantal: nieuw.length });
}

console.log(`\n── Zou krijgen (${gedaan.length} lijnen) ──`);
for (const g of gedaan) console.log(`  ${g.lijn.padEnd(10)} ${g.feature.padEnd(26)} ${g.aantal}× ${g.soort}`);
if (over.length) {
  console.log(`\n── Overgeslagen (${over.length}) ──`);
  for (const o of over) console.log(`  ${o.lijn.padEnd(10)} ${o.waarom}`);
}
const regels = gedaan.reduce((n, g) => n + g.aantal, 0);
console.log(`\n${gedaan.length} lijnen · ${regels} worpen`);
if (!gedaan.length) { console.log('Niets te doen.'); process.exit(0); }
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-breath.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven. Kopie ernaast als progression.voor-breath.${stempel}.json`);
