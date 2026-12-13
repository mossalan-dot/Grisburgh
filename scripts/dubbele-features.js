#!/usr/bin/env node
// **Twee regels met dezelfde naam op hetzelfde level.**
//
// Dat is altijd een fout: het Heldenboek voegt ze samen tot één kaartje en zet
// dan hun levels als penningen erop, dus *Large Form* van een Goliath toonde
// twee keer een "5". Zo werd het gemeld. Maar weggooien mag niet blind — bij
// die twee stond op de één een `advantage`-benefit en op de ander een teller,
// dus één van de twee schrappen kost je een benefit.
//
// Dit script voegt ze samen: de eerste regel wint voor de losse velden, de
// lijsten (`geeft`, `eisen`, `geeftSpreuk`, `sluitAan`) worden samengenomen en
// ontdubbeld. Verschillen die hij **niet** kan samenvoegen — twee verschillende
// beschrijvingen, twee verschillende platen — worden gemeld en met rust
// gelaten, want dan weet alleen de DM welke de bedoeling is.
//
//   node scripts/dubbele-features.js <campagne> [--schrijf]
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf = process.argv.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }
const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }
const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

const LIJSTEN = ['geeft', 'eisen', 'geeftSpreuk', 'sluitAan', 'acties'];
const samengevoegd = [], gemeld = [];

// Elke lijst met features, zodat we er ín kunnen schrijven.
const lijsten = [];
for (const [cn, cd] of Object.entries(prog.classes || {})) {
  for (const [lv, l] of Object.entries(cd.levels || {})) lijsten.push([l, `class ${cn} L${lv}`]);
  for (const [sn, sd] of Object.entries(cd.subclasses || {}))
    for (const [lv, l] of Object.entries(sd.levels || {})) lijsten.push([l, `sub ${sn} L${lv}`]);
}
for (const [sn, sd] of Object.entries(prog.species || {})) {
  for (const [lv, l] of Object.entries(sd.levels || {})) lijsten.push([l, `species ${sn} L${lv}`]);
  for (const [vn, vd] of Object.entries(sd.varianten || {}))
    for (const [lv, l] of Object.entries(vd.levels || {})) lijsten.push([l, `variant ${sn}/${vn} L${lv}`]);
}
if (prog.feats?.general) lijsten.push([prog.feats.general, 'feats']);
if (prog.feats?.epic) lijsten.push([prog.feats.epic, 'boons']);

for (const [lijst, waar] of lijsten) {
  const zien = new Map();
  for (const f of (lijst || [])) {
    const k = String(f?.name || '').trim().toLowerCase();
    if (!k) continue;
    if (!zien.has(k)) zien.set(k, []);
    zien.get(k).push(f);
  }
  for (const rijen of zien.values()) {
    if (rijen.length < 2) continue;
    const [eerste, ...rest] = rijen;
    // Wat valt er niet samen te voegen? Een los veld dat op beide staat en
    // verschilt. De beschrijving telt mee: twee verschillende teksten onder
    // één naam is een keuze, geen opruimklus.
    const botst = [];
    for (const x of rest) {
      for (const [k, v] of Object.entries(x)) {
        if (LIJSTEN.includes(k)) continue;
        if (eerste[k] === undefined) continue;
        if (JSON.stringify(eerste[k]) !== JSON.stringify(v)) botst.push(k);
      }
    }
    if (botst.length) {
      gemeld.push({ waar, naam: eerste.name, n: rijen.length, botst: [...new Set(botst)] });
      continue;
    }
    const erbij = [];
    for (const x of rest) {
      for (const [k, v] of Object.entries(x)) {
        if (LIJSTEN.includes(k) && Array.isArray(v) && v.length) {
          const was = Array.isArray(eerste[k]) ? eerste[k] : [];
          const nieuw = v.filter(d => !was.some(a => JSON.stringify(a) === JSON.stringify(d)));
          if (nieuw.length) { eerste[k] = [...was, ...nieuw]; erbij.push(`${k} +${nieuw.length}`); }
        } else if (eerste[k] === undefined) {
          eerste[k] = v; erbij.push(k);
        }
      }
      if (schrijf) lijst.splice(lijst.indexOf(x), 1);
    }
    samengevoegd.push({ waar, naam: eerste.name, n: rijen.length, erbij });
  }
}

console.log(`── Samen te voegen (${samengevoegd.length}) ──`);
for (const s of samengevoegd) console.log(`  ${s.waar.padEnd(28)} ${s.naam.padEnd(24)} ${s.n}× → 1${s.erbij.length ? `  (${s.erbij.join(', ')})` : ''}`);
if (gemeld.length) {
  console.log(`\n── Niet samen te voegen, met de hand nakijken (${gemeld.length}) ──`);
  for (const g of gemeld) console.log(`  ${g.waar.padEnd(28)} ${g.naam.padEnd(24)} verschilt in: ${g.botst.join(', ')}`);
}
console.log(`\n${samengevoegd.length} samengevoegd · ${gemeld.length} gemeld`);
if (!samengevoegd.length) { console.log('Niets te doen.'); process.exit(0); }
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-dubbel.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven. Kopie ernaast als progression.voor-dubbel.${stempel}.json`);
