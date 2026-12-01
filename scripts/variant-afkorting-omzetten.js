#!/usr/bin/env node
// **De afkorting in de naam van een vorm wordt een echte keuze.**
//
// Een keuze van de soort `variant` had per vorm twee vrije tekstvelden: een
// naam, en een afkorting als "2 skill" die je uit je hoofd moest kennen. Sinds
// 2 dec 2026 draagt elke vorm een volwaardige Option-regel — dezelfde als een
// gewone keuze — en daarmee kan er ook een maximum op een ability score bij,
// wat bij Ability Score Improvement nou juist in de tekst staat.
//
// Wat er al ligt kan deels mee. Wie de afkorting in het **afkortingsveld**
// zette heeft een echte `keuze` en hoeft niets; wie hem als **naam** intikte
// (ASI staat er zo in: "1 ability +2", "2 ability +1") niet. Dat is geen
// gokwerk om op te lossen: het is de grammatica die de app zelf schreef en
// las, dus dit script leest hem met precies dezelfde regel.
//
// Drie dingen doet hij met opzet **niet**:
//   1. een vorm die al een `keuze` draagt aanraken — daar staat het goed;
//   2. een naam omzetten die níét exact de afkorting is ("Craftiness",
//      "Een taal", "Skill Versatility") — dat zijn namen, en een naam die
//      toevallig op een soort lijkt mag geen keuze worden;
//   3. de naam weghalen als hij wél omgezet wordt. De app beschrijft een
//      naamloze vorm nu zelf, maar "1 ability +2" was wat de DM intikte en
//      dat weggooien is zijn keuze, niet die van een script. Zie er na afloop
//      zelf naar: leeg maken mag, dan beschrijft de app hem.
//
//   node scripts/variant-afkorting-omzetten.js <campagne>
//   node scripts/variant-afkorting-omzetten.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf  = process.argv.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

// Dezelfde grammatica als `_variantUit` had: een aantal, een soort, en
// eventueel wat het geeft. De soortenlijst staat in de client; hier staan ze
// uitgeschreven mét de reden dat `variant` er niet bij hoort — een vorm binnen
// een vorm bestaat niet.
const SOORTEN = ['skill', 'tool', 'language', 'ability', 'feat', 'spell', 'vrij'];
const GEEFT   = ['proficiency', 'expertise', '+1', '+2'];

function afkorting(tekst) {
  const m = String(tekst || '').trim().match(/^(\d+)?\s*([a-z]+)(?:\s+([a-z+0-9]+))?$/i);
  if (!m) return null;
  const soort = String(m[2]).toLowerCase();
  if (!SOORTEN.includes(soort)) return null;
  const geeft = String(m[3] || '').toLowerCase();
  if (geeft && !GEEFT.includes(geeft)) return null;
  const aantal = Math.max(1, Math.min(10, parseInt(m[1]) || 1));
  return { soort, aantal, ...(geeft ? { geeft } : {}) };
}

const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const gedaan = [], gelaten = [];

const keuzesVan = (f) => (Array.isArray(f?.keuze) ? f.keuze : (f?.keuze ? [f.keuze] : []));

function loop(f, waar) {
  for (const k of keuzesVan(f)) {
    if (k?.soort !== 'variant') continue;
    for (const v of (k.varianten || [])) {
      if ((v.keuze || []).length) continue;          // staat al goed
      const sub = afkorting(v.naam);
      if (!sub) { if (v.naam) gelaten.push([waar, f.name, v.naam]); continue; }
      v._nieuweKeuze = [sub];
      gedaan.push([waar, f.name, v.naam, sub]);
    }
  }
}

for (const [cn, d] of Object.entries(prog.classes || {})) {
  for (const fs2 of Object.values(d.levels || {})) for (const f of fs2) loop(f, cn);
  for (const [sn, sd] of Object.entries(d.subclasses || {})) {
    for (const fs2 of Object.values(sd.levels || {})) for (const f of fs2) loop(f, `${cn}/${sn}`);
  }
}
for (const [n, d] of Object.entries(prog.species || {})) {
  for (const fs2 of Object.values(d.levels || {})) for (const f of fs2) loop(f, n);
}
for (const [bak, soort] of [['general', 'feat'], ['epic', 'Epic Boon']]) {
  for (const f of (prog.feats?.[bak] || [])) loop(f, soort);
}
for (const [n, d] of Object.entries(prog.backgrounds || {})) {
  for (const fs2 of Object.values(d.levels || {})) for (const f of fs2) loop(f, n);
}

console.log(`\n${campagne}\n`);
console.log(`── om te zetten (${gedaan.length}) ──`);
for (const [waar, naam, was, sub] of gedaan) {
  console.log(`  ${naam} (${waar})`);
  console.log(`     "${was}" → ${JSON.stringify(sub)}`);
}
console.log(`\n── namen die een naam blijven (${gelaten.length}) ──`);
for (const [waar, naam, was] of gelaten) console.log(`  ${naam} (${waar}): "${was}"`);

if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
if (!gedaan.length) { console.log('\nNiets te doen.'); process.exit(0); }

const zet = (f) => { for (const k of keuzesVan(f)) for (const v of (k.varianten || [])) {
  if (v._nieuweKeuze) { v.keuze = v._nieuweKeuze; delete v._nieuweKeuze; } } };
for (const d of Object.values(prog.classes || {})) {
  for (const fs2 of Object.values(d.levels || {})) fs2.forEach(zet);
  for (const sd of Object.values(d.subclasses || {})) for (const fs2 of Object.values(sd.levels || {})) fs2.forEach(zet);
}
for (const d of Object.values(prog.species || {})) for (const fs2 of Object.values(d.levels || {})) fs2.forEach(zet);
for (const bak of ['general', 'epic']) (prog.feats?.[bak] || []).forEach(zet);
for (const d of Object.values(prog.backgrounds || {})) for (const fs2 of Object.values(d.levels || {})) fs2.forEach(zet);

const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-variantkeuze.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven: ${gedaan.length} vormen. Kopie ernaast gezet.`);
