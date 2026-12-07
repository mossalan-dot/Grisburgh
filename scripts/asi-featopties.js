#!/usr/bin/env node
// **De feat-optie op elk ASI-kaartje, per level.**
//
// Een Ability Score Improvement zegt in zijn eigen tekst "of een feat naar
// keuze", en de app wist dat al: `groeiSlots` deelt per ASI-level een slot uit
// met de drie vormen (+2 op één score, +1 op twee, of een feat). Op het
// **kaartje** stond het niet: daar zag je bij Options niets staan, terwijl dat
// nu juist de plek is waar per level te lezen hoort wat je mag kiezen.
//
// Dit zet dus geen nieuwe regel in de wereld; het schrijft op wat er geldt, in
// de vorm die het kaartje en de level-uptekst lezen. Dat een feat-optie op een
// ASI géén tweede keuzeslot oplevert, is een afspraak die in
// `lib/personage-concept.js` staat (zoek op `_ASI_NAAM`) — zonder die regel
// zou een speler de vraag twee keer krijgen.
//
// Per class één kaartje: de ASI-rijen van 4, 8, 12, 16 (en bij de Fighter ook
// 6 en 14, bij de Rogue ook 10) worden in het Heldenboek tot één kaart
// samengevoegd, dus de blokken komen op de **laagste** rij te staan met een
// `level` per volgende. Het eerste blok houdt geen level: dat is het level van
// de rij zelf.
//
//   node scripts/asi-featopties.js <campagne>
//   node scripts/asi-featopties.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf  = process.argv.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const isASI = (f) => /^ability score improvement$/i.test(f?.name || '');

let gedaan = 0, goed = 0, over = 0;

for (const [klasse, data] of Object.entries(prog.classes || {})) {
  // Welke levels van déze class een ASI-rij hebben. Niet de levels uit het
  // boek: wat de campagne heeft, is wat een speler krijgt.
  const levels = Object.keys(data.levels || {})
    .map(Number).filter(l => (data.levels[l] || []).some(isASI)).sort((a, b) => a - b);
  if (!levels.length) continue;

  const rij = (data.levels[levels[0]] || []).find(isASI);
  const nu  = Array.isArray(rij.keuze) ? rij.keuze : (rij.keuze ? [rij.keuze] : []);

  // De blokken die erbij horen: één per level, het eerste zonder level.
  const wil = levels.map((l, i) => (i ? { soort: 'feat', aantal: 1, level: l } : { soort: 'feat', aantal: 1 }));

  if (JSON.stringify(nu) === JSON.stringify(wil)) {
    console.log(`  ·  ${klasse} (${levels.join(', ')}) — staat al goed`);
    goed++; continue;
  }
  // Staat er iets ánders dan feat-opties, dan is dit kaartje met de hand
  // ingericht en blijft het met rust: overschrijven zou werk weggooien.
  const vreemd = nu.filter(b => b?.soort !== 'feat');
  if (vreemd.length) {
    console.log(`  ?  ${klasse} — overgeslagen: er staan al ${vreemd.length} andere opties `
      + `(${vreemd.map(b => b.soort).join(', ')})`);
    over++; continue;
  }
  rij.keuze = wil;
  console.log(`  +  ${klasse} — ${wil.length} feat-opties op level ${levels.join(', ')}`
    + (nu.length ? ` (${nu.length} stond er al)` : ''));
  gedaan++;
}

console.log(`\n${gedaan} bij te werken · ${goed} stond al goed · ${over} overgeslagen`);

// Wat de campagne zelf níét heeft, verzint dit script niet. Maar het hóórt het
// wel te zeggen: een class zonder ASI op een level dat de PHB 2024 wél geeft,
// is een gat in de data en geen keuze — en op dat level krijgt een speler dus
// niets te kiezen.
const STANDAARD = [4, 8, 12, 16];
for (const [klasse, data] of Object.entries(prog.classes || {})) {
  const levels = Object.keys(data.levels || {})
    .map(Number).filter(l => (data.levels[l] || []).some(isASI));
  if (!levels.length) continue;
  const mist = STANDAARD.filter(l => !levels.includes(l));
  if (mist.length) console.log(`  !  ${klasse} heeft geen ASI op level ${mist.join(', ')} — gat in de data?`);
}

if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
if (!gedaan)  { console.log('Niets te doen.'); process.exit(0); }

const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-asiopties.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven: ${gedaan} kaartjes. Kopie ernaast gezet.`);
