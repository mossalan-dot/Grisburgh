#!/usr/bin/env node
// **De benefits oogsten tot tags.**
//
// De benefitmodule gaat de ijskast in: 1048 benefits over 583 van de 2085
// features is 28%, en 100% dekking was een illusie. Wat ervoor in de plaats
// komt is grover en daarom wél haalbaar — vijftien tekens die zeggen wát voor
// ding een feature is, zonder bedrag en zonder voorwaarde.
//
// Maar die 1048 benefits weten dat al. Dit script leest ze één keer uit en zet
// er tags van, zodat 583 features gevuld binnenkomen en de DM alleen de rest
// aantikt terwijl hij er toch langsloopt. Wat hij deze week invoerde is dus
// geen verloren werk maar de zaailing.
//
// **Drie regels.**
//   · De vertaling staat in `SOORT_NAAR_TAG` in `public/js/geeft.js`, niet
//     hier — anders zijn er twee lijsten en lopen ze uiteen.
//   · `tekst` levert niets op. Dat zijn 28 vrije zinnen, en een zin valt niet
//     in een teken te vangen.
//   · **Wat de DM zelf aantikte wint.** Draagt een feature al tags, dan blijft
//     hij met rust — ook bij een tweede ronde. Zonder die regel zet een
//     herhaling zijn handwerk terug naar wat de benefits zeggen.
//
//   node scripts/feature-tags.js <campagne> [--schrijf]
const fs   = require('fs');
const path = require('path');

const args     = process.argv.slice(2);
const campagne = args.find(a => !a.startsWith('--'));
const schrijf  = args.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

// De vertaling en de volgorde uit de vocabulaire zelf lezen. Het is een
// browsermodule, dus knippen in plaats van importeren — zelfde truc als
// `scripts/helpteksten.js` met HELP_CONFIG.
const GEEFT = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'geeft.js'), 'utf8');
const knip = (van, tot) => {
  const i = GEEFT.indexOf(van);
  if (i < 0) { console.error(`${van} staat niet in geeft.js`); process.exit(1); }
  return GEEFT.slice(i, GEEFT.indexOf(tot, i));
};
const VOLGORDE = [...knip('export const TAGS = [', '\n];').matchAll(/\{\s*v:\s*'([a-z]+)'/g)].map(m => m[1]);
const NAAR_TAG = Object.fromEntries(
  [...knip('export const SOORT_NAAR_TAG = {', '\n};').matchAll(/(\w+):\s*'([a-z]+)'/g)].map(m => [m[1], m[2]]));

const arr = (x) => (Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.values(x) : []));
// **`keuze` staat in twee vormen in de data**: als los object bij één keuze en
// als lijst bij meer. `arr()` erop loslaten geeft bij een object zijn *waarden*
// terug ('variant', 1, [...]) en dus nul varianten — zo telde een eerste
// meting 1 feature waar er 19 waren. Vandaar een eigen lezer.
const keuzes = (k) => (!k ? [] : (Array.isArray(k) ? k : [k]));

let features = 0, metBenefits = 0, gezet = 0, alEigen = 0, tagsTotaal = 0;
const onbekend = new Map();
const perTag = {};

function doe(f) {
  if (!f || typeof f !== 'object') return;
  features++;
  // **Ook de benefits binnen een vorm.** Bij 19 features hangen ze niet aan de
  // feature zelf maar aan de vormen van zijn Option — Totem Spirit geeft zijn
  // resistance via *Bear*, niet rechtstreeks. Samen 103 benefits, en zonder
  // deze lus zei zo'n kaartje niets terwijl er genoeg over bekend is.
  const benefits = [
    ...arr(f.geeft).filter(Boolean),
    ...keuzes(f.keuze).flatMap(k => (Array.isArray(k?.varianten) ? k.varianten : [])
      .flatMap(v => (Array.isArray(v?.geeft) ? v.geeft : []))).filter(Boolean),
  ];
  if (!benefits.length) return;
  metBenefits++;
  // Handwerk wint, altijd.
  if (Array.isArray(f.tags) && f.tags.length) { alEigen++; return; }

  const uit = new Set();
  for (const d of benefits) {
    const soort = String(d.soort || '');
    if (soort === 'tekst') continue;          // een zin is geen teken
    const tag = NAAR_TAG[soort];
    if (!tag) { onbekend.set(soort, (onbekend.get(soort) || 0) + 1); continue; }
    uit.add(tag);
  }
  if (!uit.size) return;
  const lijst = VOLGORDE.filter(v => uit.has(v));
  f._nieuweTags = lijst;
  gezet++; tagsTotaal += lijst.length;
  for (const v of lijst) perTag[v] = (perTag[v] || 0) + 1;
}

const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const scan = (obj) => {
  for (const def of Object.values(obj || {})) {
    for (const l of Object.values(def.levels || {})) for (const f of arr(l)) doe(f);
    for (const s of Object.values(def.subclasses || {})) for (const l of Object.values(s.levels || {})) for (const f of arr(l)) doe(f);
  }
};
scan(prog.classes); scan(prog.species); scan(prog.backgrounds);
for (const soort of Object.keys(prog.feats || {})) for (const f of arr(prog.feats[soort])) doe(f);

console.log(`${campagne}: ${features} features, ${metBenefits} met benefits`);
console.log(`  krijgen tags: ${gezet} (${tagsTotaal} tekens, gemiddeld ${(tagsTotaal / (gezet || 1)).toFixed(1)} per feature)`);
console.log(`  hadden er al eigen: ${alEigen}`);
console.log(`  nog zonder: ${features - gezet - alEigen}  — die tikt de DM zelf aan`);
if (onbekend.size) console.log(`  soorten zonder vertaling: ${[...onbekend].map(([k, v]) => `${k} ${v}`).join(' · ')}`);
console.log('\nper teken:');
for (const v of VOLGORDE) if (perTag[v]) console.log(`  ${v.padEnd(12)} ${String(perTag[v]).padStart(4)}`);

if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }

const stempel = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '').slice(0, 14);
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-tags.${stempel}.json`));
const zet = (f) => { if (f?._nieuweTags) { f.tags = f._nieuweTags; delete f._nieuweTags; } };
const scan2 = (obj) => {
  for (const def of Object.values(obj || {})) {
    for (const l of Object.values(def.levels || {})) for (const f of arr(l)) zet(f);
    for (const s of Object.values(def.subclasses || {})) for (const l of Object.values(s.levels || {})) for (const f of arr(l)) zet(f);
  }
};
scan2(prog.classes); scan2(prog.species); scan2(prog.backgrounds);
for (const soort of Object.keys(prog.feats || {})) for (const f of arr(prog.feats[soort])) zet(f);
fs.writeFileSync(PAD, `${JSON.stringify(prog, null, 2)}\n`);
console.log(`\nGeschreven. Kopie ernaast als progression.voor-tags.${stempel}.json`);
