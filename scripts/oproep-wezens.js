#!/usr/bin/env node
// **Wat je kunt oproepen wordt de standaard.**
//
// Een nieuwe DM begon met een leeg bestiarium, en daarmee met een oproepvenster
// dat van elk wezen zei "statblok onbekend — zoek het op in je boek". Terwijl
// dát juist de groep is waar de getallen er het meest toe doen: de spirits en
// de companions rekenen hun AC en HP uit je slotniveau of je level, en dat is
// precies wat de speler in het venster moet intikken.
//
// **Wat hier níét in gaat: de koppeling.** Wélke spreuk of feature een wezen
// neerzet staat al in `bronnen/metgezellen.json` (`geeft`/`soort`/`vormen`), en
// `_oproepRelatie()` in `routes/api.js` is de enige plek die die relatie legt.
// Een tweede lijst van hetzelfde loopt uiteen; daarom draagt dit bestand alleen
// de **cijfers** van wat daar al in staat.
//
// **En de tekst gaat er ook niet in.** `traits`, `actions` en `reactions` zijn
// woordelijk uit de PHB en Tasha's, en dit bestand gaat ongefilterd naar elke
// campagne — zelfde grens als bij `feats-2024.json`. Mee gaat wat een gevecht
// nodig heeft: maat, type, snelheid, zintuigen, en de AC- en HP-regel.
//
// Wat de SRD al dekt blijft wég: `srd-monsters.json` heeft die dertig wezens
// compleet mét tekst (CC BY 4.0), en een tweede kopie hier zou alleen maar uit
// de pas gaan lopen.
//
//   node scripts/oproep-wezens.js <monsters.json> [--schrijf]
const fs   = require('fs');
const path = require('path');

const WORTEL = path.join(__dirname, '..');
const UIT    = path.join(WORTEL, 'bronnen', 'oproep-wezens.json');
const SRD    = path.join(WORTEL, 'bronnen', 'srd-monsters.json');
const MET    = path.join(WORTEL, 'bronnen', 'metgezellen.json');

// De velden die een oproep nodig heeft. Alles wat hier niet staat is ofwel
// tekst uit een boek, ofwel iets van dít bestiarium (een plaat, een id).
const VELDEN = ['size', 'type', 'creatureType', 'alignment', 'ac', 'hp', 'speed',
                'str', 'dex', 'con', 'int', 'wis', 'cha',
                'savingThrows', 'skills', 'damageVulnerabilities', 'damageResistances',
                'damageImmunities', 'conditionImmunities', 'senses', 'languages',
                'cr', 'xp', 'profBonus', 'initiative'];

const kaal = (n) => String(n || '').toLowerCase()
  .replace(/\bgrey\b/g, 'gray').replace(/[^a-z0-9]+/g, '');

function hoofd() {
  const schrijf = process.argv.includes('--schrijf');
  const pad = process.argv.slice(2).find(a => !a.startsWith('--'))
    || path.join(process.env.GRISBURGH_DATA_DIR || path.join(WORTEL, 'data'),
                 'campaigns', process.env.BEHEER_CAMPAGNE || 'grisburgh', 'monsters.json');
  if (!fs.existsSync(pad)) { console.error(`Niet gevonden: ${pad}`); process.exit(1); }

  const lijst = (JSON.parse(fs.readFileSync(pad, 'utf8')).monsters || []);
  const srd = (() => { const b = JSON.parse(fs.readFileSync(SRD, 'utf8')); return Array.isArray(b) ? b : (b.monsters || []); })();
  const inSrd = new Set(srd.map(m => kaal(m.name)));
  // Alleen wezens die `metgezellen.json` ook echt kent: dit bestand vult die
  // bron aan en mag er niets naast zetten. Een gedaante telt mee — Bat en Owl
  // zijn geen metgezel maar een vorm van de Familiar.
  const bekend = new Set();
  for (const c of (JSON.parse(fs.readFileSync(MET, 'utf8')).metgezellen || [])) {
    bekend.add(kaal(c.naam));
    for (const v of (c.vormen || [])) bekend.add(kaal(v));
  }

  const uit = [];
  const gemeld = [];
  let tekstWeg = 0, srdAl = 0, onbekend = 0;
  for (const m of lijst) {
    if (!m.name || !Array.isArray(m.oproep) || !m.oproep.length) continue;
    const k = kaal(m.name);
    if (inSrd.has(k)) { srdAl++; continue; }
    if (!bekend.has(k)) { onbekend++; gemeld.push(`${m.name} — kent metgezellen.json niet, overgeslagen`); continue; }

    const sb = {};
    for (const veld of VELDEN) {
      const w = m.statblock?.[veld];
      if (w !== undefined && String(w).trim() !== '') sb[veld] = w;
    }
    // **Een AC die woordelijk de HP herhaalt, is geen AC.** Bij het overtikken
    // van een statblok schuift een regel makkelijk een vakje op; dan staat er
    // "50 (Demon only) or 40 (Devil only)" bij AC én bij HP. Raden wat er had
    // moeten staan doen we niet (dat getal staat in het boek), dus het veld
    // gaat eruit en de melding zegt bij wie. Zelfde redenering als bij het
    // hp-veld zonder cijfer in `_wezenOpNaam`.
    if (sb.ac && sb.hp && String(sb.ac).trim() === String(sb.hp).trim()) {
      gemeld.push(`${m.name} — AC herhaalt de HP-regel; AC weggelaten`);
      delete sb.ac;
    }
    // "AC 14 + PB" in een veld dat zelf al AC heet: het woord is dubbel.
    if (sb.ac && /^ac\s+/i.test(String(sb.ac))) sb.ac = String(sb.ac).replace(/^ac\s+/i, '');

    for (const veld of ['traits', 'actions', 'bonusActions', 'reactions', 'legendaryActions', 'lairActions']) {
      if (String(m.statblock?.[veld] || '').trim()) tekstWeg++;
    }
    if (!Object.keys(sb).length) { gemeld.push(`${m.name} — geen cijfers ingevuld`); continue; }
    const rij = { name: m.name, statblock: sb };
    if (m.maxHp) rij.maxHp = m.maxHp;
    uit.push(rij);
  }

  // Wat er al stond en dit bestiarium niet heeft, blijft staan: de wezens uit
  // Arcana Unleashed zijn met de hand toegevoegd.
  let was = []; try { was = JSON.parse(fs.readFileSync(UIT, 'utf8')).wezens || []; } catch { /* nog geen bestand */ }
  for (const w of was) if (bekend.has(kaal(w.name)) && !uit.some(u => kaal(u.name) === kaal(w.name))) uit.push(w);
  uit.sort((a, b) => a.name.localeCompare(b.name));
  console.log(`Bestiarium: ${lijst.length} wezens, ${lijst.filter(m => m.oproep?.length).length} oproepbaar`);
  console.log(`  staan al in de SRD, dus niet nodig: ${srdAl}`);
  console.log(`  mét hun cijfers hierheen: ${uit.length}`);
  console.log(`  niet in metgezellen.json: ${onbekend}`);
  console.log(`  tekstvelden weggelaten: ${tekstWeg}`);
  if (gemeld.length) console.log(`\nGemeld:\n${gemeld.map(r => `  · ${r}`).join('\n')}`);
  if (!schrijf) { console.log('\nNiets geschreven. Draai met --schrijf.'); return; }
  fs.writeFileSync(UIT, `${JSON.stringify({
    _wat: 'De cijfers van wat een spreuk of feature oproept en wat niet in de SRD staat.',
    _grens: 'Namen en getallen. Geen traits of actions (die staan in de boeken) en geen koppeling (die staat in metgezellen.json).',
    wezens: uit,
  }, null, 2)}\n`);
  console.log(`\nGeschreven: bronnen/${path.basename(UIT)} (${uit.length} wezens)`);
}

hoofd();
