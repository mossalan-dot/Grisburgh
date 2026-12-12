#!/usr/bin/env node
// **De progressie als spreadsheet, en terug.**
//
// 1563 features, waarvan **1123 zonder enkele benefit** en 1368 zonder eis. Die
// in de editor invullen is per feature: venster openen, soort kiezen, waarde
// tikken, opslaan, sluiten. Honderd keer. Dit script zet ze als drie CSV's op
// schijf, je vult ze in Excel of Numbers in — filteren op class, een kolom
// doorslepen, kopiëren en plakken — en leest ze terug.
//
//   node scripts/vaardigblad.js <campagne> --uit <map>
//   node scripts/vaardigblad.js <campagne> --lees <map>            (wat zou veranderen)
//   node scripts/vaardigblad.js <campagne> --lees <map> --schrijf
//
// Drie bestanden, want een feature heeft nul of meer benefits en nul of meer
// eisen: `vaardigheden.csv` (één rij per feature), `benefits.csv` en
// `eisen.csv` (één rij per benefit respectievelijk eis). Ze hangen aan elkaar
// met de **sleutel** in de eerste kolom; die laat je staan zoals hij is.
//
// **Wat je mag doen in de tabel**
//   · een cel invullen of overschrijven;
//   · een **rij erbij** zetten — kopieer een bestaande rij, pas de sleutel aan
//     naar de feature waar hij bij hoort en vul de velden in. Dat is waar dit
//     voor bedoeld is;
//   · een rij **weghalen** door een `x` in de kolom `weg` te zetten. **Niet**
//     door de rij te verwijderen: een vergeten rij mag geen stille
//     verwijdering zijn, en dan weet je bij 826 rijen nooit of je er een kwijt
//     bent. Een feature die helemaal niet in het bestand staat blijft met rust,
//     dus je kunt ook met een deel van de tabel werken.
//
// **Wat er níét gebeurt**: een sleutel die niet bestaat wordt gemeld en
// overgeslagen (dus geen nieuwe features via de tabel — dat is een andere
// handeling, met een eigen venster), en een benefit die de app zou weigeren
// valt eruit mét melding. Die zeef is dezelfde als in de editor
// (`geeftUitBody`/`eisenUitBody` uit routes/api.js), want twee lezers van
// hetzelfde gaan uiteenlopen.
const fs   = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const MET_WAARDE = new Set(['--uit', '--lees']);
const campagne = args.find((a, i) => !a.startsWith('--') && !MET_WAARDE.has(args[i - 1]));
const vlag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const uitMap = vlag('--uit');
const leesMap = vlag('--lees');
const schrijf = args.includes('--schrijf');

if (!campagne || (!uitMap && !leesMap)) {
  console.error('Gebruik: node scripts/vaardigblad.js <campagne> --uit <map>');
  console.error('         node scripts/vaardigblad.js <campagne> --lees <map> [--schrijf]');
  process.exit(1);
}

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }
const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

const V = require('../lib/vaardigblad.js');
const BESTANDEN = { features: 'vaardigheden.csv', benefits: 'benefits.csv', eisen: 'eisen.csv' };

// ── Eruit ──────────────────────────────────────────────────────────────────
if (uitMap) {
  fs.mkdirSync(uitMap, { recursive: true });
  const uit = V.exporteer(prog);
  for (const [soort, inhoud] of Object.entries(uit)) {
    const p = path.join(uitMap, BESTANDEN[soort]);
    fs.writeFileSync(p, inhoud);
    const rijen = inhoud.split('\n').filter(Boolean).length - 2;   // sep= en de kop
    console.log(`  ${BESTANDEN[soort].padEnd(20)} ${String(rijen).padStart(5)} rijen`);
  }
  console.log(`\nIn ${uitMap}. Open ze in Excel of Numbers, vul in, en bewaar weer als CSV.`);
  console.log('Terug naar binnen:  node scripts/vaardigblad.js ' + campagne + ' --lees ' + uitMap);
  process.exit(0);
}

// ── Terug ──────────────────────────────────────────────────────────────────
const bron = {};
for (const [soort, naam] of Object.entries(BESTANDEN)) {
  const p = path.join(leesMap, naam);
  if (fs.existsSync(p)) bron[soort] = fs.readFileSync(p, 'utf8');
  else console.log(`(${naam} staat er niet — dat deel blijft met rust)`);
}
if (!Object.keys(bron).length) { console.error('Geen van de drie bestanden gevonden.'); process.exit(1); }

const { wijzigingen, meldingen, index } = V.leesBladen(prog, bron);
// De zeef van de app, niet een tweede: zie de kop van dit bestand.
const api = require('../routes/api.js');

let nf = 0, nb = 0, ne = 0, nv = 0;
const regels = [];
for (const [sleutel, w] of wijzigingen) {
  const { f } = index.get(sleutel);
  const was = { geeft: f.geeft || [], eisen: f.eisen || [],
                categorie: f.categorie || '', vereist: f.vereist || '', herhaalbaar: f.herhaalbaar === true };
  const nu = {};
  if (w.geeft !== undefined) {
    nu.geeft = api.geeftUitBody(w.geeft);
    const kwijt = w.geeft.length - nu.geeft.length;
    if (kwijt > 0) meldingen.push(`${sleutel}: ${kwijt} benefit${kwijt === 1 ? '' : 's'} geweigerd (soort of waarde klopt niet)`);
  }
  if (w.eisen !== undefined) {
    nu.eisen = api.eisenUitBody(w.eisen);
  }
  for (const k of ['categorie', 'vereist']) if (w[k] !== undefined) nu[k] = w[k];
  if (w.herhaalbaar !== undefined) nu.herhaalbaar = w.herhaalbaar;

  const anders = [];
  if (nu.geeft && !V.gelijk(nu.geeft, was.geeft)) {
    anders.push(`benefits ${was.geeft.length} → ${nu.geeft.length}`);
    nb += Math.abs(nu.geeft.length - was.geeft.length) || 1;
  }
  if (nu.eisen && !V.gelijk(nu.eisen, was.eisen)) {
    anders.push(`eisen ${was.eisen.flat().length} → ${nu.eisen.flat().length}`);
    ne += Math.abs(nu.eisen.flat().length - was.eisen.flat().length) || 1;
  }
  for (const k of ['categorie', 'vereist', 'herhaalbaar']) {
    if (nu[k] !== undefined && String(nu[k]) !== String(was[k])) { anders.push(`${k}: "${was[k]}" → "${nu[k]}"`); nv++; }
  }
  if (!anders.length) continue;
  nf++;
  regels.push(`  ${sleutel}\n     ${anders.join(' · ')}`);
  if (!schrijf) continue;

  // Doorvoeren. Een lege lijst betekent "deze feature heeft er geen", dus gaat
  // het veld eraf in plaats van als `[]` te blijven staan — zo blijft het
  // bestand leesbaar en gedraagt hij zich als de route.
  if (nu.geeft) { if (nu.geeft.length) f.geeft = nu.geeft; else delete f.geeft; }
  if (nu.eisen) { if (nu.eisen.length) f.eisen = nu.eisen; else delete f.eisen; }
  if (nu.categorie !== undefined) { if (nu.categorie) f.categorie = nu.categorie; else delete f.categorie; }
  if (nu.vereist !== undefined) { if (nu.vereist) f.vereist = nu.vereist; else delete f.vereist; }
  if (nu.herhaalbaar !== undefined) { if (nu.herhaalbaar) f.herhaalbaar = true; else delete f.herhaalbaar; }
}

if (regels.length) { console.log(`── Zou veranderen (${nf} features) ──`); for (const r of regels) console.log(r); }
if (meldingen.length) {
  console.log(`\n── Overgeslagen of geweigerd (${meldingen.length}) ──`);
  for (const m of meldingen.slice(0, 40)) console.log(`  ${m}`);
  if (meldingen.length > 40) console.log(`  … en nog ${meldingen.length - 40}`);
}
console.log(`\n${nf} features · ${nb} benefits · ${ne} eisen · ${nv} losse velden · ${meldingen.length} meldingen`);
if (!nf) { console.log('Niets te doen.'); process.exit(0); }
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-blad.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven. Kopie ernaast gezet als progression.voor-blad.${stempel}.json`);
