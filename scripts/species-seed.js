#!/usr/bin/env node
// De speciessectie van een nagelopen campagne wordt de meegeleverde seed.
//
// `bronnen/class-progression.json` had dertien species met eenenvijftig
// features en **nul** benefits: een nieuwe DM kreeg de namen, en de rest mocht
// hij zelf uitzoeken. In Grisburgh is die sectie helemaal nagelopen — 59
// species, 372 features, 442 benefits — en dat is het betere antwoord. Dit
// script haalt het op, net als `voorraad-uit-campagne.js` dat voor de
// featurenamen van een class doet.
//
// **Drie dingen gaan bewust níét mee.**
//
// 1. De **beschrijving**. Dat is tekst uit een boek, en de seed draagt namen en
//    getallen. Wat in de SRD 5.2 staat (CC BY 4.0) mag wel, dus die tekst gaat
//    mee — `kaleProgressie()` zet hem er voor een kale campagne toch weer in,
//    maar een campagne die bronteksten wél mag zien moet er niet op achteruit
//    gaan. Wat de seed al droeg en nog bij een bestaande featurenaam hoort,
//    blijft ook staan: dit vult aan, het haalt niets weg.
// 2. De **flavourtekst** van het species zelf en van een variant. Diezelfde
//    reden, en de seed heeft hem nu ook nergens.
// 3. De **afbeelding** (`img`/`imgFocus`). Dat is een verwijzing naar een
//    bestand in déze campagne; in een verse campagne wijst hij nergens heen en
//    zie je 236 gebroken plaatjes. Die komen langs de knop *Heldenboek-beelden
//    meeleveren* (`POST /bron/heldenboekbeelden`), die de bestanden uit de
//    beheercampagne kopieert en de verwijzing er zelf op schrijft — en die
//    matcht op `species|<naam>||<feature>`, dus juist door hier de **namen** te
//    seeden wordt die knop voor een nieuwe DM bruikbaar.
//
// Wat wél meegaat: namen, levels, benefits (`geeft`), keuzes, acties, aliassen,
// `basis` (creature type, maat, snelheid), het boek, de herkomst, en de
// varianten met hun kleur. Allemaal namen en getallen.
//
//   node scripts/species-seed.js [<progressie.json>] [--schrijf]
//
// Zonder pad pakt hij `data/campaigns/<beheercampagne>/progression.json`.
const fs   = require('fs');
const path = require('path');

const WORTEL = path.join(__dirname, '..');
const SEED   = path.join(WORTEL, 'bronnen', 'class-progression.json');
const SRDF   = path.join(WORTEL, 'bronnen', 'srd-features.json');

// Op een feature houden we dit, en in deze volgorde — zodat een diff leesbaar
// blijft en niet elke sleutel van plaats wisselt.
const VELDEN = ['name', 'desc', 'herkomst', 'bron', 'keuze', 'acties', 'geeft'];
const SOORT_VELDEN   = ['aliassen', 'basis', 'boek', 'herkomst', 'variantLabel', 'variantLevel'];
const VARIANT_VELDEN = ['herkomst', 'boek', 'kleur'];

const leeg = (v) => v === undefined || v === null || v === ''
  || (Array.isArray(v) && !v.length)
  || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);

function hoofd() {
  const schrijf = process.argv.includes('--schrijf');
  const pad = process.argv.slice(2).find(a => !a.startsWith('--'))
    || path.join(process.env.GRISBURGH_DATA_DIR || path.join(WORTEL, 'data'),
                 'campaigns', process.env.BEHEER_CAMPAGNE || 'grisburgh', 'progression.json');

  if (!fs.existsSync(pad)) { console.error(`Niet gevonden: ${pad}`); process.exit(1); }
  const bron = JSON.parse(fs.readFileSync(pad, 'utf8'));
  const seed = JSON.parse(fs.readFileSync(SEED, 'utf8'));
  const srd  = JSON.parse(fs.readFileSync(SRDF, 'utf8'));

  if (!bron.species || !Object.keys(bron.species).length) {
    console.error('Die progressie heeft geen speciessectie.'); process.exit(1);
  }

  // Wat de seed nu al aan tekst draagt, op naam. Een featurenaam die in de
  // nieuwe stand niet meer bestaat verdwijnt met zijn feature mee.
  const oudeTekst = new Map();
  for (const [soort, def] of Object.entries(seed.species || {})) {
    const pak = (levels, waar) => {
      for (const arr of Object.values(levels || {})) for (const f of (arr || [])) {
        if (f?.name && f.desc) oudeTekst.set(`${waar}|${f.name}`, f.desc);
      }
    };
    pak(def.levels, soort);
    for (const [vn, vd] of Object.entries(def.varianten || {})) pak(vd.levels, `${soort}/${vn}`);
  }

  const telling = { soorten: 0, varianten: 0, features: 0, geeft: 0, keuze: 0, acties: 0,
                    srdTekst: 0, seedTekst: 0, geenTekst: 0, beelden: 0 };

  // De SRD kent "Darkvision (60 ft.)" waar wij "Darkvision" schrijven, dus na
  // de exacte sleutel ook een vergelijking zonder de haakjes erachter.
  //
  // **Alleen als die vergelijking maar één kant op kan.** In die haakjes staat
  // hier juist het getal dat het verschil maakt: er is een kale sleutel
  // "Darkvision (60 ft.)" én een "Darkvision (120 ft.)", en wie zomaar de
  // laatste pakt geeft een Dhampir het bereik van een Dwarf. Een naam die na
  // het strippen bij meer dan één sleutel past, valt dus af.
  const kaalVan = (k) => k.replace(/\s*\([^)]*\)\s*$/, '').toLowerCase();
  const telPerKaal = new Map();
  for (const k of Object.keys(srd)) telPerKaal.set(kaalVan(k), (telPerKaal.get(kaalVan(k)) || 0) + 1);
  const srdSleutels = new Map();
  for (const k of Object.keys(srd)) if (telPerKaal.get(kaalVan(k)) === 1) srdSleutels.set(kaalVan(k), k);
  const srdTekst = (soort, naam) => {
    const kaal = kaalVan(String(naam || ''));
    for (const k of [`${soort}|${naam}`, naam, srdSleutels.get(`${soort}|${kaal}`), srdSleutels.get(kaal)]) {
      if (k && srd[k]) return srd[k];
    }
    return '';
  };

  const feature = (f, soort, waar) => {
    telling.features++;
    if (f.img) telling.beelden++;
    const uit = {};
    for (const veld of VELDEN) {
      if (veld === 'desc') {
        const tekst = srdTekst(soort, f.name) || oudeTekst.get(`${waar}|${f.name}`) || '';
        if (!tekst) { telling.geenTekst++; continue; }
        if (srdTekst(soort, f.name)) telling.srdTekst++; else telling.seedTekst++;
        uit.desc = tekst;
        continue;
      }
      if (leeg(f[veld])) continue;
      uit[veld] = f[veld];
      if (veld === 'geeft')  telling.geeft += f.geeft.length;
      if (veld === 'keuze')  telling.keuze++;
      if (veld === 'acties') telling.acties++;
    }
    return uit;
  };

  const niveaus = (levels, soort, waar) => Object.fromEntries(
    Object.entries(levels || {})
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([lv, arr]) => [lv, (arr || []).map(f => feature(f, soort, waar))]),
  );

  const species = {};
  for (const [soort, def] of Object.entries(bron.species)) {
    telling.soorten++;
    const uit = {};
    for (const veld of SOORT_VELDEN) if (!leeg(def[veld])) uit[veld] = def[veld];
    uit.levels = niveaus(def.levels, soort, soort);
    if (def.varianten) {
      // Een lege `varianten: {}` is een antwoord: de DM heeft die losse
      // kaartjes bewust samengevoegd met de feature zelf (Aasimar). Dus ook
      // een leeg object gaat mee — zie de afspraak over schakelaars die uit staan.
      const varianten = {};
      for (const [vn, vd] of Object.entries(def.varianten)) {
        telling.varianten++;
        const v = {};
        for (const veld of VARIANT_VELDEN) if (!leeg(vd[veld])) v[veld] = vd[veld];
        v.levels = niveaus(vd.levels, soort, `${soort}/${vn}`);
        varianten[vn] = v;
      }
      uit.varianten = varianten;
    }
    species[soort] = uit;
  }

  const voor = seed.species || {};
  const nieuw = Object.keys(species).filter(n => !voor[n]);
  const weg   = Object.keys(voor).filter(n => !species[n]);

  console.log(`Bron: ${pad}`);
  console.log(`  species    ${Object.keys(voor).length} → ${telling.soorten}` + (nieuw.length ? `  (+${nieuw.length} nieuw)` : ''));
  console.log(`  varianten  ${Object.values(voor).reduce((n, d) => n + Object.keys(d.varianten || {}).length, 0)} → ${telling.varianten}`);
  console.log(`  features   ${telling.features}`);
  console.log(`  benefits   ${telling.geeft}   keuzes ${telling.keuze}   acties ${telling.acties}`);
  console.log(`  tekst      ${telling.srdTekst} uit de SRD, ${telling.seedTekst} uit de seed, ${telling.geenTekst} zonder`);
  console.log(`  beelden    ${telling.beelden} blijven in de campagne (knop Heldenboek-beelden)`);
  if (weg.length) console.log(`  LET OP, verdwijnt: ${weg.join(', ')}`);
  if (nieuw.length) console.log(`  nieuw: ${nieuw.join(', ')}`);

  if (!schrijf) { console.log('\nNiets geschreven. Draai met --schrijf.'); return; }
  // Geen kopie ernaast, anders dan bij de scripts die campagnedata aanraken:
  // dit bestand staat in git en wordt uitgerold. `git diff` is hier de kopie,
  // en een .bak in `bronnen/` gaat mee de server op.
  fs.writeFileSync(SEED, `${JSON.stringify({ ...seed, species }, null, 2)}\n`);
  console.log('\nGeschreven. Terugdraaien: git checkout bronnen/class-progression.json');
}

hoofd();
