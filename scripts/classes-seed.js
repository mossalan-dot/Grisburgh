#!/usr/bin/env node
// **De classes-sectie van een nagelopen campagne wordt de seed.**
//
// Species en feats zijn eerder al overgenomen; de classes bleven achter. Het
// gat zit vooral bij de subclasses — gemeten op 20 dec 2026:
//
//                     seed   Grisburgh
//   classFeatures      148         255
//   subclasses          62         135
//   subFeatures         83         702
//
// Een tweede DM kreeg dus de namen van 62 subclasses en de features van bijna
// geen enkele. Dit script haalt ze op, net als `species-seed.js` voor de
// species deed.
//
// **En de teksten gaan nu wél mee.** Dat was eerder de voorzichtige keuze —
// shipped bronnen dragen namen en nummers, geen proza — maar het gaat om één
// tweede DM en niet om brede verspreiding. Gevraagd, afgewogen, en omgezet.
//
// **De afbeelding gaat níét mee.** Dat is een verwijzing naar een bestand in
// déze campagne; in een verse campagne wijst hij nergens heen en zie je
// gebroken plaatjes. Die komen langs de knop *Heldenboek-beelden meeleveren*
// (POST /bron/heldenboekbeelden), die de bestanden kopieert én de verwijzing
// erop schrijft — en die matcht op houder + subhouder + naam, dus juist door
// hier de namen te seeden wordt die knop voor een nieuwe DM bruikbaar.
//
// **Aanvullen, nooit weghalen.** Een subclass of feature die de seed wél heeft
// en de campagne niet, blijft staan.
//
//   node scripts/classes-seed.js [<progressie.json>] [--schrijf]
const fs   = require('fs');
const path = require('path');

const WORTEL = path.join(__dirname, '..');
const SEED   = path.join(WORTEL, 'bronnen', 'class-progression.json');

// Wat een feature in de seed draagt. `img`/`imgFocus` bewust niet; `tags` wél,
// want dat is precies wat een nieuwe DM niet zelf wil aantikken.
const VELDEN      = ['name', 'desc', 'herkomst', 'bron', 'keuze', 'acties', 'geeft', 'tags', 'elkLevel'];
const CLASS_VELDEN = ['herkomst', 'boek', 'hitDie', 'saves', 'kleur', 'icoon', 'samenvatting'];
const SUB_VELDEN   = ['herkomst', 'boek', 'kleur', 'samenvatting'];

const lijst = (x) => (Array.isArray(x) ? x : []);
const leeg  = (v) => v === undefined || v === null || v === ''
  || (Array.isArray(v) && !v.length)
  || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);

const args    = process.argv.slice(2);
const schrijf = args.includes('--schrijf');
const pad     = args.find(a => !a.startsWith('--'))
  || path.join(process.env.GRISBURGH_DATA_DIR || path.join(WORTEL, 'data'),
               'campaigns', process.env.BEHEER_CAMPAGNE || 'grisburgh', 'progression.json');
if (!fs.existsSync(pad)) { console.error(`Niet gevonden: ${pad}`); process.exit(1); }

const bron = JSON.parse(fs.readFileSync(pad, 'utf8'));
const seed = JSON.parse(fs.readFileSync(SEED, 'utf8'));
const t = { classes: 0, subsNieuw: 0, featsNieuw: 0, featsBij: 0, ongemoeid: 0, zonderTekst: 0 };

const featUit = (f) => {
  const uit = {};
  for (const veld of VELDEN) if (!leeg(f[veld])) uit[veld] = f[veld];
  if (!String(f.desc || '').trim()) t.zonderTekst++;
  return uit;
};

// Eén niveaublok samenvoegen: wat er al staat op naam bijwerken, de rest erbij.
const niveausSamen = (naarLevels, vanLevels) => {
  for (const [lv, vanL] of Object.entries(vanLevels || {})) {
    const naarL = naarLevels[lv] = lijst(naarLevels[lv]);
    for (const f of lijst(vanL)) {
      if (!f?.name) continue;
      const i = naarL.findIndex(x => String(x.name || '').toLowerCase() === String(f.name).toLowerCase());
      if (i < 0) { naarL.push(featUit(f)); t.featsNieuw++; }
      else { naarL[i] = { ...naarL[i], ...featUit(f) }; t.featsBij++; }
    }
  }
};

seed.classes = seed.classes || {};
for (const [naam, def] of Object.entries(bron.classes || {})) {
  const naar = seed.classes[naam] = seed.classes[naam] || {};
  t.classes++;
  for (const veld of CLASS_VELDEN) if (!leeg(def[veld]) && leeg(naar[veld])) naar[veld] = def[veld];
  naar.levels = naar.levels || {};
  niveausSamen(naar.levels, def.levels);
  naar.subclasses = naar.subclasses || {};
  for (const [sub, sd] of Object.entries(def.subclasses || {})) {
    const naarSub = naar.subclasses[sub] || (t.subsNieuw++, naar.subclasses[sub] = {});
    for (const veld of SUB_VELDEN) if (!leeg(sd[veld]) && leeg(naarSub[veld])) naarSub[veld] = sd[veld];
    naarSub.levels = naarSub.levels || {};
    niveausSamen(naarSub.levels, sd.levels);
  }
}
// Wat alleen de seed heeft blijft staan — dit vult aan.
for (const def of Object.values(seed.classes)) {
  for (const sd of Object.values(def.subclasses || {})) {
    for (const l of Object.values(sd.levels || {})) t.ongemoeid += 0 * lijst(l).length;
  }
}

const kB = (o) => Math.round(Buffer.byteLength(JSON.stringify(o)) / 1024);
console.log(`classes nagelopen: ${t.classes}`);
console.log(`  subclasses erbij: ${t.subsNieuw}`);
console.log(`  features erbij:   ${t.featsNieuw}`);
console.log(`  features bijgewerkt: ${t.featsBij}`);
console.log(`  waarvan zonder tekst: ${t.zonderTekst}`);
if (!schrijf) { console.log(`\nSeed zou ${kB(seed)} kB worden. Proefronde — draai opnieuw met --schrijf.`); process.exit(0); }

const stempel = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '').slice(0, 14);
fs.copyFileSync(SEED, SEED.replace(/\.json$/, `.voor-classes.${stempel}.json`));
fs.writeFileSync(SEED, `${JSON.stringify(seed, null, 2)}\n`);
console.log(`\nGeschreven: bronnen/class-progression.json (${kB(seed)} kB). Kopie ernaast.`);
