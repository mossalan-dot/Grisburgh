#!/usr/bin/env node
// **De vier features die de attunement-grens verhogen, als benefit.**
//
// Ze stáán in de campagne, met het getal in hun tekst ("you can attune to up
// to five magic items at once"), maar een tekst rekent niets uit: de app ging
// voor iedereen van drie uit, ook voor een Artificer van 18. Dit zet het getal
// erbij als `geeft`-regel, zodat de grens op het blad meegroeit.
//
// Het getal komt **uit de tekst van de feature zelf** en wordt hier niet
// gegokt: staat er geen "attune to up to <getal>", dan blijft de regel met
// rust en zegt het script dat.
//
//   node scripts/attunement-benefits.js <campagne>
//   node scripts/attunement-benefits.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf  = process.argv.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

const WOORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

// Elke feature in de progressie, met de lijst waar hij in staat.
function* features(p) {
  for (const [klasse, d] of Object.entries(p.classes || {})) {
    for (const [lvl, fs_] of Object.entries(d.levels || {})) for (const f of (fs_ || [])) yield [f, `${klasse} ${lvl}`];
    for (const [sub, sd] of Object.entries(d.subclasses || {})) {
      for (const [lvl, fs_] of Object.entries(sd.levels || {})) for (const f of (fs_ || [])) yield [f, `${klasse}/${sub} ${lvl}`];
    }
  }
  for (const [soort, d] of Object.entries(p.species || {})) {
    for (const [lvl, fs_] of Object.entries(d.levels || {})) for (const f of (fs_ || [])) yield [f, `${soort} ${lvl}`];
  }
  for (const f of (p.feats?.general || [])) yield [f, 'feat'];
  for (const f of (p.feats?.epic || []))    yield [f, 'boon'];
}

let gedaan = 0, goed = 0, over = 0;

for (const [f, waar] of features(prog)) {
  const m = String(f.desc || '').match(/attune to up to (\w+) magic items?/i);
  if (!m) continue;
  const n = WOORD[m[1].toLowerCase()] ?? parseInt(m[1], 10);
  if (!Number.isFinite(n) || n < 1 || n > 10) {
    console.log(`  ?  ${waar} — ${f.name}: "${m[1]}" is geen getal dat ik ken`);
    over++; continue;
  }
  const bestaat = (f.geeft || []).find(d => d?.soort === 'attunement');
  if (bestaat && Number(bestaat.bedrag) === n) {
    console.log(`  ·  ${waar} — ${f.name}: staat al op ${n}`);
    goed++; continue;
  }
  if (bestaat) {
    console.log(`  ?  ${waar} — ${f.name}: er staat al ${bestaat.bedrag}, de tekst zegt ${n} — met rust gelaten`);
    over++; continue;
  }
  f.geeft = [...(f.geeft || []), { soort: 'attunement', bedrag: n }];
  console.log(`  +  ${waar} — ${f.name}: attunement tot ${n}`);
  gedaan++;
}

console.log(`\n${gedaan} bij te werken · ${goed} stond al goed · ${over} overgeslagen`);
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
if (!gedaan)  { console.log('Niets te doen.'); process.exit(0); }

const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-attunement.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven: ${gedaan} features. Kopie ernaast gezet.`);
