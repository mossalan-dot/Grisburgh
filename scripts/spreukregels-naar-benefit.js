#!/usr/bin/env node
// **Twee vormen voor één ding, en nu nog één.**
//
// Een feature kon een spreuk op twee manieren geven: de knop *+ Spell*
// schreef een kale naam in `geeftSpreuk`, en *+ Benefit → Spell* een regel in
// `geeft` met de soort `spreuk`. Die tweede kwam erbij toen een spreuk ook een
// casting ability en voorwaarden kreeg ("één keer per Long Rest zonder slot",
// "zonder Verbal component") — en dat is precies wat de eerste niet kan
// dragen. De knop maakt sinds 6 dec 2026 een benefit; dit zet om wat er al
// ligt, zodat er geen twee vormen naast elkaar blijven bestaan.
//
// Wat het **niet** doet:
//   1. iets verzinnen. Een omgezette regel krijgt alleen de naam; de casting
//      ability en de voorwaarden staan nergens, dus die blijven leeg en vult
//      de DM in als ze ertoe doen.
//   2. een naam omzetten die al als benefit staat. Staat dezelfde spreuk in
//      allebei, dan verdwijnt alleen de dubbele uit `geeftSpreuk`.
//   3. `bronnen/feat-koppelingen.json` aanraken. Dat is meegeleverde bron en
//      geen campagnedata; `_spreukenVan` leest die vorm gewoon door.
//
//   node scripts/spreukregels-naar-benefit.js <campagne>
//   node scripts/spreukregels-naar-benefit.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf  = process.argv.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const gedaan = [];

function loop(f, waar) {
  const namen = (f?.geeftSpreuk || []).map(x => String(x || '').trim()).filter(Boolean);
  if (!namen.length) return;
  const geeft = Array.isArray(f.geeft) ? f.geeft : [];
  const alBenefit = new Set(geeft
    .filter(d => d?.soort === 'spreuk')
    .map(d => String(d.naam || '').trim().toLowerCase()));
  const nieuw = [];
  for (const n of namen) {
    if (alBenefit.has(n.toLowerCase())) continue;   // staat er al; alleen de dubbele valt weg
    nieuw.push({ soort: 'spreuk', naam: n });
  }
  f._nieuweGeeft = [...geeft, ...nieuw];
  gedaan.push([waar, f.name, namen, nieuw.length]);
}

for (const [cn, d] of Object.entries(prog.classes || {})) {
  for (const fs2 of Object.values(d.levels || {})) for (const f of fs2) loop(f, cn);
  for (const [sn, sd] of Object.entries(d.subclasses || {})) {
    for (const fs2 of Object.values(sd.levels || {})) for (const f of fs2) loop(f, `${cn}/${sn}`);
  }
}
for (const [n, d] of Object.entries(prog.species || {})) {
  for (const fs2 of Object.values(d.levels || {})) for (const f of fs2) loop(f, n);
}
for (const [bak, soort] of [['general', 'feat'], ['epic', 'Epic Boon']]) {
  for (const f of (prog.feats?.[bak] || [])) loop(f, soort);
}
for (const [n, d] of Object.entries(prog.backgrounds || {})) {
  for (const fs2 of Object.values(d.levels || {})) for (const f of fs2) loop(f, n);
}

console.log(`\n${campagne}\n`);
console.log(`── om te zetten (${gedaan.length} features) ──`);
for (const [waar, naam, namen, n] of gedaan) {
  console.log(`  ${naam} (${waar}): ${namen.join(', ')}${n < namen.length ? `  — ${namen.length - n} stond er al als benefit` : ''}`);
}
const totaal = gedaan.reduce((t, g) => t + g[3], 0);

if (!schrijf) { console.log(`\n${totaal} nieuwe benefitregels. Proefronde — draai opnieuw met --schrijf.`); process.exit(0); }
if (!gedaan.length) { console.log('\nNiets te doen.'); process.exit(0); }

const zet = (f) => {
  if (!f?._nieuweGeeft) return;
  if (f._nieuweGeeft.length) f.geeft = f._nieuweGeeft; else delete f.geeft;
  delete f._nieuweGeeft;
  delete f.geeftSpreuk;
};
for (const d of Object.values(prog.classes || {})) {
  for (const fs2 of Object.values(d.levels || {})) fs2.forEach(zet);
  for (const sd of Object.values(d.subclasses || {})) for (const fs2 of Object.values(sd.levels || {})) fs2.forEach(zet);
}
for (const d of Object.values(prog.species || {})) for (const fs2 of Object.values(d.levels || {})) fs2.forEach(zet);
for (const bak of ['general', 'epic']) (prog.feats?.[bak] || []).forEach(zet);
for (const d of Object.values(prog.backgrounds || {})) for (const fs2 of Object.values(d.levels || {})) fs2.forEach(zet);

const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-spreukbenefit.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven: ${totaal} regels in ${gedaan.length} features. Kopie ernaast gezet.`);
