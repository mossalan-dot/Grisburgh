#!/usr/bin/env node
// **Dezelfde feature bij meer dan één volk, dezelfde plaat.**
//
// *Languages* staat bij 51 species, *Darkvision* bij 30, *Hellish Resistance*
// bij 12. Dat is geen toeval maar hoe de 2024-PHB in elkaar zit: een handvol
// traits komt overal terug met dezelfde naam. Een plaat bij elk van die 51
// kaartjes los uploaden is 51 keer hetzelfde werk, dus zet dit script hem bij
// alle naamgenoten die er nog geen hebben.
//
// **Ze delen één fileId, en dat is met opzet.** Vijftig kopieën van dezelfde
// plaat is vijftig keer 90 kB (de app perst beelden juist naar WebP om dát te
// vermijden), en het is ook niet waar: het ís één plaat bij één feature die
// nu eenmaal bij vijftig volken staat. De keerzijde hoort erbij: kies je op
// één van die kaartjes een ándere afbeelding, dan verandert hij bij alle
// vijftig — de editor schrijft naar hetzelfde id (zie `kiesAfbeelding` in
// `render-vaardigheden.js`). Wil je er één laten afwijken, haal daar dan eerst
// de plaat weg en kies dán een nieuwe: dat levert een eigen id op.
//
// Hij overschrijft nooit een plaat die er al staat, en zonder `--schrijf`
// verandert er niets.
//
//   node scripts/feature-beeld-delen.js <campagnemap> [--naam "Languages"] [--soort species] [--schrijf]
//
// Zonder `--naam` is het een overzicht: welke namen komen meer dan één keer
// voor, en bij hoeveel staat al iets.
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const DIR = args.find(a => !a.startsWith('--'));
const vlag = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
const NAAM = vlag('naam');
const SOORT = vlag('soort') || 'species';
const SCHRIJF = args.includes('--schrijf');
if (!DIR) { console.error('gebruik: node feature-beeld-delen.js <campagnemap> [--naam "X"] [--soort species|class] [--schrijf]'); process.exit(1); }

const PAD = path.join(DIR, 'progression.json');
const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

// Elke regel met zijn plek, zodat we hem straks op dezelfde plek kunnen zetten.
// Species en classes hebben dezelfde vorm (houder → levels → regels, plus een
// tweede laag), dus één lezer voor beide.
function regels(soort) {
  const uit = [];
  const bak = soort === 'class' ? prog.classes : prog.species;
  const tweede = soort === 'class' ? 'subclasses' : 'varianten';
  for (const [hn, hd] of Object.entries(bak || {})) {
    for (const [lv, l] of Object.entries(hd.levels || {})) for (const f of l || []) uit.push({ f, waar: `${hn} L${lv}` });
    for (const [vn, vd] of Object.entries(hd[tweede] || {}))
      for (const [lv, l] of Object.entries(vd.levels || {})) for (const f of l || []) uit.push({ f, waar: `${hn}/${vn} L${lv}` });
  }
  return uit;
}

const alle = regels(SOORT);
const perNaam = new Map();
for (const r of alle) {
  const k = String(r.f.name || '').trim();
  if (!k) continue;
  if (!perNaam.has(k)) perNaam.set(k, []);
  perNaam.get(k).push(r);
}

if (!NAAM) {
  const rijen = [...perNaam.entries()].filter(([, r]) => r.length > 1)
    .sort((a, b) => b[1].length - a[1].length);
  console.log(`${SOORT}: ${alle.length} regels, ${perNaam.size} namen, ${rijen.length} namen bij meer dan één houder\n`);
  for (const [naam, r] of rijen) {
    const met = r.filter(x => x.f.img);
    console.log(`${String(r.length).padStart(3)}×  ${naam.padEnd(28)} plaat bij ${met.length}` +
      (met.length ? `  (${met.map(x => x.waar).join(', ')})` : ''));
  }
  console.log('\n(geef --naam "…" om er een te vullen)');
  process.exit(0);
}

const groep = perNaam.get(NAAM);
if (!groep) { console.error(`Geen ${SOORT}-feature met de naam "${NAAM}".`); process.exit(1); }
const bronnen = groep.filter(r => r.f.img);
if (!bronnen.length) { console.error(`"${NAAM}" heeft nog nergens een plaat — zet er eerst één bij één volk.`); process.exit(1); }
// **Tel de verschillende platen, niet de regels die er een hebben.** Na een
// eerste ronde dragen ze allemaal hetzelfde id, en dan zijn het geen
// "verschillende platen" maar precies het resultaat dat we wilden. Op het
// aantal regels tellen maakte een tweede ronde een weigering mét een
// misleidende melding — gevonden door de toets op twee keer draaien.
const ids = [...new Set(bronnen.map(r => r.f.img))];
if (ids.length > 1) {
  console.error(`"${NAAM}" heeft ${ids.length} verschillende platen:`);
  for (const id of ids) {
    console.error(`  ${id} — ${bronnen.filter(r => r.f.img === id).map(r => r.waar).join(', ')}`);
  }
  console.error('Welke de bedoeling is weet alleen jij; dit script raadt dat niet.');
  process.exit(1);
}
const bron = bronnen[0];
const leeg = groep.filter(r => !r.f.img);
console.log(`"${NAAM}" (${SOORT}): ${groep.length} regels`);
console.log(`  bron: ${bron.waar} → ${bron.f.img}${bron.f.imgFocus ? ` (focus ${bron.f.imgFocus})` : ''}`);
console.log(`  zonder plaat: ${leeg.length}`);
for (const r of leeg) console.log(`    ${r.waar}`);
if (!leeg.length) { console.log('\nNiets te doen.'); process.exit(0); }
if (!SCHRIJF) { console.log('\n(droog — niets geschreven)'); process.exit(0); }

const stempel = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(PAD, path.join(DIR, `progression.voor-beeld.${stempel}.json`));
for (const r of leeg) {
  r.f.img = bron.f.img;
  if (bron.f.imgFocus) r.f.imgFocus = bron.f.imgFocus;
}
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\ngeschreven: ${leeg.length} regels kregen ${bron.f.img}. Kopie: progression.voor-beeld.${stempel}.json`);
