#!/usr/bin/env node
// **Lege statblokken in het bestiarium aanvullen.**
//
// Gemeten op 16 dec 2026: van de 111 wezens in Grisburgh hadden er negen geen
// enkel cijfer. Acht daarvan zijn **metgezellen** (Beast of the Land/Sea/Sky,
// Drake Companion, Steel Defender, Homunculus Servant, Vestige Companion,
// Dragon Companion) en die hebben geen vaste cijfers: hun AC en HP zijn
// formules die van je level en je Proficiency Bonus afhangen. De negende,
// *Grey Ooze*, is een gewoon SRD-wezen dat alleen anders gespeld stond dan de
// bron (*Gray*).
//
// Dit script vult aan uit `bronnen/srd-monsters.json` — SRD 5.2, CC BY 4.0,
// dus die tekst mag mee — en raakt niets aan wat al gevuld is. Wat niet in de
// SRD staat laat hij staan en meldt hij: dat zijn de metgezellen, en daarvoor
// is de **formuleregel** het goede antwoord (zie `_formuleZin` in routes/api.js
// en het oproepvenster), niet een verzonnen getal.
//
//   node scripts/statblok-aanvullen.js <campagne-map> [--schrijf]
//
// Op de server:
//   node scripts/statblok-aanvullen.js /var/www/grisburgh/data/campaigns/grisburgh --schrijf
const fs   = require('fs');
const path = require('path');

const BRON = path.join(__dirname, '..', 'bronnen', 'srd-monsters.json');
// Namen vergelijken zonder spelling-ruis: Grey/Gray, koppeltekens, hoofdletters.
const kaal = (n) => String(n || '').toLowerCase()
  .replace(/\bgrey\b/g, 'gray')
  .replace(/[^a-z0-9]+/g, '');
// Een statblok telt als leeg zodra er geen enkel cijfer of veld in staat dat
// een gevecht nodig heeft.
const VELDEN = ['ac', 'hp', 'speed', 'str', 'dex', 'con', 'int', 'wis', 'cha'];
const isLeeg = (sb) => !sb || !VELDEN.some(k => String(sb[k] ?? '').trim());

function hoofd() {
  const schrijf = process.argv.includes('--schrijf');
  const map = process.argv.slice(2).find(a => !a.startsWith('--'));
  if (!map) { console.error('Geef de campagne-map op.'); process.exit(1); }
  const pad = path.join(map, 'monsters.json');
  if (!fs.existsSync(pad)) { console.error(`Niet gevonden: ${pad}`); process.exit(1); }

  const data = JSON.parse(fs.readFileSync(pad, 'utf8'));
  const lijst = data.monsters || [];
  const bronLijst = (() => {
    const b = JSON.parse(fs.readFileSync(BRON, 'utf8'));
    return Array.isArray(b) ? b : (b.monsters || []);
  })();
  const opNaam = new Map(bronLijst.map(m => [kaal(m.name), m]));

  const gevuld = [], rest = [];
  for (const m of lijst) {
    if (!isLeeg(m.statblock)) continue;
    const bron = opNaam.get(kaal(m.name));
    if (!bron) { rest.push(m.name); continue; }
    // **Alleen de lege velden.** Wat de DM zelf schreef blijft staan — ook een
    // naam, een plaat of een roddel die al bij dit kaartje hoort.
    m.statblock = { ...(bron.statblock || {}), ...(m.statblock || {}) };
    if (!m.maxHp && bron.maxHp) m.maxHp = bron.maxHp;
    if (!m.initiative && bron.initiative) m.initiative = bron.initiative;
    gevuld.push(`${m.name}${kaal(m.name) !== String(m.name).toLowerCase().replace(/[^a-z0-9]+/g, '') ? ` (als ${bron.name})` : ''}`);
  }

  console.log(`Bestiarium: ${lijst.length} wezens`);
  console.log(`  aangevuld uit de SRD: ${gevuld.length}${gevuld.length ? ` — ${gevuld.join(', ')}` : ''}`);
  if (rest.length) {
    console.log(`  blijft leeg (${rest.length}): ${rest.join(', ')}`);
    console.log('  → dat zijn de metgezellen: hun AC en HP zijn formules, geen getallen.');
    console.log('    Die horen in het statblok als zin ("10 + your Intelligence modifier");');
    console.log('    het oproepvenster toont hem en de speler vult het getal in.');
  }
  if (!schrijf) { console.log('\nNiets geschreven. Draai met --schrijf.'); return; }
  if (!gevuld.length) { console.log('\nNiets aan te vullen.'); return; }
  const kopie = path.join(map, `monsters.voor-statblok.${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '')}.json`);
  fs.copyFileSync(pad, kopie);
  fs.writeFileSync(pad, JSON.stringify(data, null, 2));
  console.log(`\nGeschreven. Kopie: ${path.basename(kopie)}`);
}

hoofd();
