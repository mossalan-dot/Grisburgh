#!/usr/bin/env node
// De feats en Epic Boons van een nagelopen campagne worden de meegeleverde lijst.
//
// `bronnen/feats-2024.json` was precies wat de kop van `lib/bronnen.js` zegt:
// een **kale namenlijst**, 67 feats en 12 boons, als losse strings. Een nieuwe
// DM kreeg dus 79 namen en mocht voor elk zelf uitzoeken wat hij vraagt en wat
// hij geeft. In Grisburgh staan er 241 mét hun structuur — prerequisites,
// benefits, keuzes, acties en hun categorie — en dat is het betere antwoord.
//
// **Dezelfde grens als bij `species-seed.js`:**
//
// 1. **Geen beschrijving.** Dit bestand gaat ongefilterd de deur uit (anders
//    dan de progressie-seed, die nog langs `kaleProgressie()` komt), dus hier
//    hoort geen letter boektekst in. En het kost niets: `_seedFeatLibrary()`
//    in render-progressie.js vult de tekst al aan uit `srd-features.json`,
//    met de CC-BY-vermelding die daarbij hoort.
// 2. **Geen beeld-ids.** Een `img` wijst naar een bestand in déze campagne; in
//    een verse campagne zijn dat 241 gebroken plaatjes. Ze komen langs de knop
//    *Heldenboek-beelden meeleveren*, die matcht op `feat|||<naam>` — dus juist
//    door hier de námen te zetten wordt die knop bruikbaar.
// 3. Wat wél meegaat: de categorie (General, Origin, Fighting Style, Epic
//    Boon, Dragonmark, Dark Gift), het boek, de herkomst, de prerequisites
//    (gestructureerd én de korte zin ernaast), de benefits, de keuzes, de
//    acties en bij welke classes hij aansluit. Namen en getallen.
//
//   node scripts/feats-seed.js [<progressie.json>] [--schrijf]
const fs   = require('fs');
const path = require('path');

const WORTEL = path.join(__dirname, '..');
const UIT    = path.join(WORTEL, 'bronnen', 'feats-2024.json');

// In deze volgorde, zodat een diff leesbaar blijft.
const VELDEN = ['name', 'categorie', 'bron', 'herkomst', 'vereist', 'vereistLevel',
                'sluitAan', 'eisen', 'keuze', 'acties', 'geeft'];
// Wat er bewust afvalt, met de reden in de kop hierboven.
const WEG = ['desc', 'img', 'imgFocus'];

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
  const oud  = JSON.parse(fs.readFileSync(UIT, 'utf8'));
  const general = bron.feats?.general || [];
  const epic    = bron.feats?.epic || [];
  if (!general.length) { console.error('Die progressie heeft geen feats.'); process.exit(1); }

  const telling = { feats: 0, eisen: 0, geeft: 0, keuze: 0, acties: 0, beelden: 0, tekst: 0 };
  const uitFeat = (f) => {
    telling.feats++;
    if (f.img) telling.beelden++;
    if (String(f.desc || '').trim()) telling.tekst++;
    const uit = {};
    for (const veld of VELDEN) {
      if (leeg(f[veld])) continue;
      uit[veld] = f[veld];
      if (veld === 'eisen')  telling.eisen += f.eisen.length;
      if (veld === 'geeft')  telling.geeft += f.geeft.length;
      if (veld === 'keuze')  telling.keuze++;
      if (veld === 'acties') telling.acties++;
    }
    return uit;
  };

  const nieuw = { general: general.map(uitFeat), epic: epic.map(uitFeat) };

  // Een naam die de oude lijst had en de nieuwe niet is een verlies, en dat
  // hoort niet stil te gebeuren: de meegeleverde lijst is waar een verse
  // campagne het mee moet doen.
  const naamVan = (f) => (typeof f === 'string' ? f : f?.name || '');
  // Vergelijken zonder streepje en hoofdletter: de PHB schrijft "Fey Touched"
  // en deze campagne "Fey-Touched". Dat is dezelfde feat, en zonder deze
  // normalisatie meldt het script een verlies dat er niet is.
  const kaal = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '');
  const oudeNamen = [...(oud.general || []), ...(oud.epic || [])].map(naamVan).filter(Boolean);
  const nieuweNamen = new Set([...nieuw.general, ...nieuw.epic].map(naamVan).map(kaal));
  const weg = oudeNamen.filter(n => !nieuweNamen.has(kaal(n)));

  const catTel = {};
  for (const f of [...nieuw.general, ...nieuw.epic]) catTel[f.categorie || '(leeg)'] = (catTel[f.categorie || '(leeg)'] || 0) + 1;

  console.log(`Bron: ${pad}`);
  console.log(`  feats      ${(oud.general || []).length} → ${nieuw.general.length}`);
  console.log(`  boons      ${(oud.epic || []).length} → ${nieuw.epic.length}`);
  console.log(`  eisen      ${telling.eisen}   benefits ${telling.geeft}   keuzes ${telling.keuze}   acties ${telling.acties}`);
  console.log(`  categorie  ${Object.entries(catTel).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  console.log(`  blijft in de campagne: ${telling.beelden} beeld-ids, ${telling.tekst} beschrijvingen`);
  if (weg.length) console.log(`  LET OP, verdwijnt uit de lijst: ${weg.join(', ')}`);

  if (!schrijf) { console.log('\nNiets geschreven. Draai met --schrijf.'); return; }
  fs.writeFileSync(UIT, `${JSON.stringify(nieuw, null, 2)}\n`);
  console.log('\nGeschreven. Terugdraaien: git checkout bronnen/feats-2024.json');
}

hoofd();
