#!/usr/bin/env node
// **De teksten van een nagelopen campagne worden de seed.**
//
// De meegeleverde progressie droeg namen, levels en getallen — en voor de
// beschrijvingen alleen wat onder de SRD 5.2 valt (CC BY 4.0). De rest kreeg
// `_geenTekst` en een verwijzing naar buiten. Dat was de voorzichtige keuze:
// shipped bronnen dragen namen en nummers, geen proza uit een boek.
//
// **Die keuze is op 20 dec 2026 bewust omgezet.** Grisburgh heeft zijn feats
// en features helemaal nagelopen — 2074 van de 2085 hebben tekst, samen 747 kB
// — en het gaat om één tweede DM, niet om brede verspreiding. Gevraagd en
// afgewogen: lever het mee.
//
// **Wat dit script doet.** Per feature in de seed de gelijknamige feature in
// de campagne opzoeken (zelfde class, zelfde subclass, zelfde level, zelfde
// naam) en zijn `desc` overnemen. Wat de campagne niet heeft, houdt wat de
// seed al had — dit vult aan en haalt niets weg.
//
// **Wat níét meegaat:** de afbeelding. Dat is een verwijzing naar een bestand
// in déze campagne; in een verse campagne wijst hij nergens heen. Die komen
// langs de knop *Heldenboek-beelden meeleveren* (POST /bron/heldenboekbeelden),
// die de bestanden kopieert en de verwijzing er zelf op schrijft.
//
//   node scripts/teksten-seed.js [<progressie.json>] [--schrijf]
const fs   = require('fs');
const path = require('path');

const WORTEL = path.join(__dirname, '..');
const SEED   = path.join(WORTEL, 'bronnen', 'class-progression.json');
const FEATS  = path.join(WORTEL, 'bronnen', 'feats-2024.json');
// **De backgrounds staan in een eigen bestand**, niet in de progressie-seed.
// Gemeten op een verse campagne: na de eerste ronde bood de kopieerknop nog
// 255 regels aan, en dat waren precies de 124 backgrounds met hun onderdelen.
const BG     = path.join(WORTEL, 'bronnen', 'backgrounds-2024.json');

const args    = process.argv.slice(2);
const schrijf = args.includes('--schrijf');
const pad     = args.find(a => !a.startsWith('--'))
  || path.join(process.env.GRISBURGH_DATA_DIR || path.join(WORTEL, 'data'),
               'campaigns', process.env.BEHEER_CAMPAGNE || 'grisburgh', 'progression.json');
if (!fs.existsSync(pad)) { console.error(`Niet gevonden: ${pad}`); process.exit(1); }

const lijst = (x) => (Array.isArray(x) ? x : []);
const kaal  = (s) => String(s || '').trim().toLowerCase();
const tekst = (f) => String(f?.desc || '').trim();

// ── Wat de campagne heeft, op volledige sleutel ──────────────────────────────
// `soort|houder|subhouder|naam` — niet op naam alleen: *Bonus Proficiency*
// bestaat bij vier Cleric-domeinen en zou anders de tekst van de laatste
// krijgen. Zelfde sleutelvorm als de kaartjes in het Heldenboek gebruiken.
const bron = JSON.parse(fs.readFileSync(pad, 'utf8'));
const uitCampagne = new Map();
const vul = (soort, houder, sub, f) => {
  if (!f?.name || !tekst(f)) return;
  uitCampagne.set(`${soort}|${kaal(houder)}|${kaal(sub)}|${kaal(f.name)}`, tekst(f));
};
for (const [soort, groep] of [['class', bron.classes], ['species', bron.species], ['background', bron.backgrounds]]) {
  for (const [houder, def] of Object.entries(groep || {})) {
    for (const l of Object.values(def.levels || {})) for (const f of lijst(l)) vul(soort, houder, '', f);
    for (const [sub, sd] of Object.entries(def.subclasses || {})) {
      for (const l of Object.values(sd.levels || {})) for (const f of lijst(l)) vul(soort, houder, sub, f);
    }
    // **En de varianten.** Een species kan varianten hebben met hun eigen
    // features — 94 stuks in Grisburgh, en die vielen hier buiten omdat ze
    // niet onder `subclasses` maar onder `varianten` hangen. De kopieerknop
    // telde ze wél, en meldde daardoor nog 77 regels werk.
    for (const [va, vd] of Object.entries(def.varianten || {})) {
      for (const l of Object.values(vd.levels || {})) for (const f of lijst(l)) vul(soort, houder, va, f);
    }
  }
}
for (const soort of Object.keys(bron.feats || {})) for (const f of lijst(bron.feats[soort])) vul('feat', '', '', f);

// **En de houders zelf.** Een class, een subclass, een species, een variant en
// een background hebben hun eigen beschrijving — "wat is een Bladesinger?" —
// en die staat niet op een feature. Gemeten op een verse campagne: 358 van de
// 489 regels die de kopieerknop nog aanbood waren houders. Zonder deze lus
// krijgt een tweede DM 135 subclasskaartjes zonder één woord uitleg.
const houders = new Map();
const vulHouder = (sleutel, d) => {
  const t = String(d?.desc || '').trim();
  if (t) houders.set(sleutel, t);
};
for (const [c, d] of Object.entries(bron.classes || {})) {
  vulHouder(`class|${kaal(c)}`, d);
  for (const [sub, sd] of Object.entries(d.subclasses || {})) vulHouder(`subclass|${kaal(c)}|${kaal(sub)}`, sd);
}
for (const [v, d] of Object.entries(bron.species || {})) {
  vulHouder(`species|${kaal(v)}`, d);
  for (const [va, vd] of Object.entries(d.varianten || {})) vulHouder(`variant|${kaal(v)}|${kaal(va)}`, vd);
}
for (const [b, d] of Object.entries(bron.backgrounds || {})) vulHouder(`background|${kaal(b)}`, d);

// ── En die teksten in de seed zetten ────────────────────────────────────────
let gezet = 0, alGelijk = 0, geenBron = 0, hield = 0;
const zet = (soort, houder, sub, f) => {
  if (!f?.name) return;
  const nieuw = uitCampagne.get(`${soort}|${kaal(houder)}|${kaal(sub)}|${kaal(f.name)}`);
  if (!nieuw) { if (tekst(f)) hield++; else geenBron++; return; }
  if (tekst(f) === nieuw) { alGelijk++; return; }
  if (schrijf) f.desc = nieuw;
  gezet++;
};

const seed = JSON.parse(fs.readFileSync(SEED, 'utf8'));
for (const [soort, groep] of [['class', seed.classes], ['species', seed.species], ['background', seed.backgrounds]]) {
  for (const [houder, def] of Object.entries(groep || {})) {
    for (const l of Object.values(def.levels || {})) for (const f of lijst(l)) zet(soort, houder, '', f);
    for (const [sub, sd] of Object.entries(def.subclasses || {})) {
      for (const l of Object.values(sd.levels || {})) for (const f of lijst(l)) zet(soort, houder, sub, f);
    }
    for (const [va, vd] of Object.entries(def.varianten || {})) {
      for (const l of Object.values(vd.levels || {})) for (const f of lijst(l)) zet(soort, houder, va, f);
    }
  }
}
const feats = JSON.parse(fs.readFileSync(FEATS, 'utf8'));
for (const soort of Object.keys(feats)) for (const f of lijst(feats[soort])) zet('feat', '', '', f);

const bg = JSON.parse(fs.readFileSync(BG, 'utf8'));
for (const [naam, def] of Object.entries(bg)) {
  for (const l of Object.values(def.levels || {})) for (const f of lijst(l)) zet('background', naam, '', f);
}

let houdersGezet = 0;
const zetHouder = (sleutel, d) => {
  const nieuw = houders.get(sleutel);
  if (!nieuw || String(d?.desc || '').trim() === nieuw) return;
  if (schrijf) d.desc = nieuw;
  houdersGezet++;
};
for (const [c, d] of Object.entries(seed.classes || {})) {
  zetHouder(`class|${kaal(c)}`, d);
  for (const [sub, sd] of Object.entries(d.subclasses || {})) zetHouder(`subclass|${kaal(c)}|${kaal(sub)}`, sd);
}
for (const [v, d] of Object.entries(seed.species || {})) {
  zetHouder(`species|${kaal(v)}`, d);
  for (const [va, vd] of Object.entries(d.varianten || {})) zetHouder(`variant|${kaal(v)}|${kaal(va)}`, vd);
}
for (const [b, d] of Object.entries(seed.backgrounds || {})) zetHouder(`background|${kaal(b)}`, d);
for (const [b, d] of Object.entries(bg)) zetHouder(`background|${kaal(b)}`, d);

const kB = (o) => Math.round(Buffer.byteLength(JSON.stringify(o)) / 1024);
console.log(`Campagne: ${uitCampagne.size} features en feats met tekst`);
console.log(`  nieuw of bijgewerkt in de seed: ${gezet}`);
console.log(`  stond er al woordelijk zo:      ${alGelijk}`);
console.log(`  seed houdt zijn eigen tekst:    ${hield}  (de campagne heeft die regel niet)`);
console.log(`  blijft leeg:                    ${geenBron}`);
console.log(`  houders met een beschrijving:   ${houdersGezet} van de ${houders.size}`);
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }

fs.writeFileSync(SEED,  `${JSON.stringify(seed,  null, 2)}\n`);
fs.writeFileSync(FEATS, `${JSON.stringify(feats, null, 2)}\n`);
fs.writeFileSync(BG,    `${JSON.stringify(bg,    null, 2)}\n`);
console.log(`\nGeschreven. class-progression ${kB(seed)} kB · feats-2024 ${kB(feats)} kB · backgrounds-2024 ${kB(bg)} kB`);
