#!/usr/bin/env node
// **Dezelfde feature bij tien volken, dezelfde benefit.**
//
// *Fey Ancestry* staat bij negen species en varianten en betekent overal
// hetzelfde: Advantage op saving throws om de Charmed condition te ontlopen of
// te beëindigen. Zeven van die negen hebben niet eens een beschrijving — die
// staat in een boek — en dus valt er niets uit af te leiden, terwijl de
// benefit wél vaststaat. Dit script zet hem bij alle naamgenoten die er nog
// geen hebben, zoals `feature-beeld-delen.js` dat met een plaat doet.
//
// **De benefit geef je mee op de opdrachtregel**, als JSON. Dat is met opzet
// geen lijst in dit bestand: wat *Fey Ancestry* in jouw campagne doet weet
// jij, niet dit script — en een lijst hier zou over een jaar de enige plek
// zijn waar nog staat wat er ooit bedoeld was.
//
//   node scripts/gedeelde-benefit.js <campagne> --naam "Fey Ancestry" \
//     --geeft '[{"soort":"advantage","waarop":"save","naam":"to avoid or end the Charmed condition"}]'
//   … en dan nog eens met --schrijf
//
// Hij raakt nooit een feature aan die al een benefit draagt, en de ingevoerde
// benefit gaat langs dezelfde zeef als de editor (`geeftUitBody`).
const fs   = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const MET_WAARDE = new Set(['--naam', '--geeft', '--soort']);
const campagne = args.find((a, i) => !a.startsWith('--') && !MET_WAARDE.has(args[i - 1]));
const vlag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const NAAM = vlag('--naam');
const RUW = vlag('--geeft');
const schrijf = args.includes('--schrijf');
if (!campagne || !NAAM || !RUW) {
  console.error('Gebruik: node scripts/gedeelde-benefit.js <campagne> --naam "X" --geeft \'[...]\' [--schrijf]');
  process.exit(1);
}
let gewenst;
try { gewenst = JSON.parse(RUW); } catch (e) { console.error('--geeft is geen geldige JSON: ' + e.message); process.exit(1); }
if (!Array.isArray(gewenst) || !gewenst.length) { console.error('--geeft moet een niet-lege lijst zijn.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }
const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

// Dezelfde zeef als het formulier: wat de editor zou weigeren, komt er niet in.
const schoon = require('../routes/api.js').geeftUitBody(gewenst);
if (schoon.length !== gewenst.length) {
  console.error(`De app weigert ${gewenst.length - schoon.length} van de ${gewenst.length} regels — kijk de soort en de velden na.`);
  console.error('Aangenomen: ' + JSON.stringify(schoon));
  process.exit(1);
}
console.log(`"${NAAM}" krijgt: ${JSON.stringify(schoon)}\n`);

const raak = [], over = [];
const loop = (l, waar) => {
  for (const f of (l || [])) {
    if (String(f?.name || '').trim().toLowerCase() !== NAAM.trim().toLowerCase()) continue;
    const al = Array.isArray(f.geeft) ? f.geeft : [];
    if (al.length) { over.push({ waar, waarom: `heeft al ${al.length} benefit${al.length === 1 ? '' : 's'}` }); continue; }
    if (schrijf) f.geeft = JSON.parse(JSON.stringify(schoon));
    raak.push({ waar, tekst: f.desc ? 'met eigen tekst' : 'zonder tekst' });
  }
};
for (const [cn, cd] of Object.entries(prog.classes || {})) {
  for (const [lv, l] of Object.entries(cd.levels || {})) loop(l, `class ${cn} L${lv}`);
  for (const [sn, sd] of Object.entries(cd.subclasses || {}))
    for (const [lv, l] of Object.entries(sd.levels || {})) loop(l, `sub ${sn} L${lv}`);
}
for (const [sn, sd] of Object.entries(prog.species || {})) {
  for (const [lv, l] of Object.entries(sd.levels || {})) loop(l, `species ${sn} L${lv}`);
  for (const [vn, vd] of Object.entries(sd.varianten || {}))
    for (const [lv, l] of Object.entries(vd.levels || {})) loop(l, `variant ${sn}/${vn} L${lv}`);
}
loop(prog.feats?.general, 'feat'); loop(prog.feats?.epic, 'boon');

console.log(`── Krijgt hem (${raak.length}) ──`);
for (const r of raak) console.log(`  ${r.waar.padEnd(30)} ${r.tekst}`);
if (over.length) {
  console.log(`\n── Met rust gelaten (${over.length}) ──`);
  for (const o of over) console.log(`  ${o.waar.padEnd(30)} ${o.waarom}`);
}
console.log(`\n${raak.length} erbij · ${over.length} met rust`);
if (!raak.length) { console.log('Niets te doen.'); process.exit(0); }
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-gedeeld.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven. Kopie ernaast als progression.voor-gedeeld.${stempel}.json`);
