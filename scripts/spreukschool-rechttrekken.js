#!/usr/bin/env node
// **De school van een spreuk in een spelersboek hoort een string te zijn.**
//
// In de bibliotheek is hij een object (`{name: "Illusion"}`, zo staat hij in
// `bronnen/spells-2024.json`), en `_spreukInBoek` sloeg hem tot 30 nov 2026 op
// zoals hij binnenkwam. Het spreukenboek las hem met `school.charAt(0)` en liep
// daarop stuk — niet op die ene bladzijde, maar op het **hele boek**: de render
// gooit en er komt niets meer in beeld.
//
// Gemeten op productie: negen regels, waarvan **zeven van Rafaël** — zijn
// complete spreukenboek. Niemand had het gemeld; je ziet alleen een leeg boek.
//
// De route zet hem sindsdien om en het label leest beide vormen. Dit script
// trekt recht wat er al ligt.
//
//   node scripts/spreukschool-rechttrekken.js <campagne>
//   node scripts/spreukschool-rechttrekken.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const args     = process.argv.slice(2);
const campagne = args.find(a => !a.startsWith('--'));
const schrijf  = args.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'dm-state.json');
const ENT    = path.join(WORTEL, 'campaigns', campagne, 'entities.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

const dmState  = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const entities = fs.existsSync(ENT) ? JSON.parse(fs.readFileSync(ENT, 'utf8')) : { personages: [] };
const naamVan  = (id) => (entities.personages || []).find(e => e.id === id)?.name || id;

const uitObject = (v) => (v && typeof v === 'object') ? String(v.name || v.naam || '') : null;

const gevonden = [];
for (const [charId, lijst] of Object.entries(dmState.playerSpells || {})) {
  for (const sp of (Array.isArray(lijst) ? lijst : [])) {
    const naam = uitObject(sp.school);
    if (naam === null) continue;
    gevonden.push([charId, sp.name, sp.school, naam]);
    sp._nieuweSchool = naam;
  }
}

console.log(`\n${campagne}\n`);
if (!gevonden.length) { console.log('Niets te doen: elke school is al een string.'); process.exit(0); }
const perSpeler = {};
for (const [c, n, , naar] of gevonden) (perSpeler[naamVan(c)] ||= []).push(`${n} → ${naar}`);
for (const [speler, regels] of Object.entries(perSpeler)) {
  console.log(`  ${speler} (${regels.length})`);
  for (const r of regels) console.log(`    ${r}`);
}

if (!schrijf) {
  console.log(`\n${gevonden.length} regels. Proefronde — draai opnieuw met --schrijf.`);
  process.exit(0);
}

for (const lijst of Object.values(dmState.playerSpells || {})) {
  for (const sp of (Array.isArray(lijst) ? lijst : [])) {
    if (sp._nieuweSchool !== undefined) { sp.school = sp._nieuweSchool; delete sp._nieuweSchool; }
  }
}
const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-spreukschool.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(dmState, null, 2));
console.log(`\nGeschreven: ${gevonden.length} regels. Kopie ernaast gezet.`);
