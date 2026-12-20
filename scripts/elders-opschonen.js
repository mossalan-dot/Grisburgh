#!/usr/bin/env node
// **Wat de app zelf meebrengt, hoort niet in de "bestaat elders"-lijst.**
//
// `bronnen/subclasses-elders.json` en `features-elders.json` zijn wegwijzers:
// namen van subclasses en species die de app *niet* heeft, met hun vindplaats,
// zodat een leeg kaartje toch zegt wat je mist. Zodra de seed zo'n subclass
// wél gaat dragen is die wegwijzer een onwaarheid — en staat hij er twee keer.
//
// Dat gebeurde op 20 dec 2026: `classes-seed.js` zette er 73 subclasses bij.
// Twee toetsen vingen het meteen ("dubbelt niet met wat de app zelf
// meebrengt"), en dit script ruimt op wat zij aanwijzen.
//
//   node scripts/elders-opschonen.js [--schrijf]
const fs   = require('fs');
const path = require('path');

const WORTEL = path.join(__dirname, '..');
const P_SUB  = path.join(WORTEL, 'bronnen', 'subclasses-elders.json');
const P_FEAT = path.join(WORTEL, 'bronnen', 'features-elders.json');
const schrijf = process.argv.includes('--schrijf');

const kaal = (s) => String(s || '').trim().toLowerCase();
const seed = JSON.parse(fs.readFileSync(path.join(WORTEL, 'bronnen', 'class-progression.json'), 'utf8'));

// Welke subclasses brengt de app zelf mee, en bij welke class?
const eigen = new Set();      // "class|subclass"
const eigenNaam = new Set();  // alleen de naam, voor de featurelijst
for (const [klasse, def] of Object.entries(seed.classes || {})) {
  for (const sub of Object.keys(def.subclasses || {})) {
    eigen.add(`${kaal(klasse)}|${kaal(sub)}`);
    eigenNaam.add(kaal(sub));
  }
}

const sub = JSON.parse(fs.readFileSync(P_SUB, 'utf8'));
let subVoor = 0, subNa = 0;
for (const [klasse, lijst] of Object.entries(sub.klassen || {})) {
  subVoor += lijst.length;
  sub.klassen[klasse] = lijst.filter(x => !eigen.has(`${kaal(klasse)}|${kaal(x.naam)}`));
  subNa += sub.klassen[klasse].length;
}
// Een class zonder overgebleven namen hoort niet als lege kop te blijven staan.
for (const [klasse, lijst] of Object.entries(sub.klassen || {})) if (!lijst.length) delete sub.klassen[klasse];
console.log(`subclasses-elders: ${subVoor} → ${subNa}  (${subVoor - subNa} eruit)`);

const feat = JSON.parse(fs.readFileSync(P_FEAT, 'utf8'));
const voorFeat = Object.keys(feat.subclasses || {}).length;
for (const naam of Object.keys(feat.subclasses || {})) {
  if (eigenNaam.has(kaal(naam))) delete feat.subclasses[naam];
}
const naFeat = Object.keys(feat.subclasses || {}).length;
console.log(`features-elders:   ${voorFeat} → ${naFeat} subclasses  (${voorFeat - naFeat} eruit)`);

if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
fs.writeFileSync(P_SUB,  `${JSON.stringify(sub,  null, 2)}\n`);
fs.writeFileSync(P_FEAT, `${JSON.stringify(feat, null, 2)}\n`);
console.log('\nGeschreven.');
