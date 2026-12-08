#!/usr/bin/env node
// **Wat er in de benefits is ingevuld vóór de editor zijn lijsten kreeg.**
//
// De velden waren toen vrije tekst, en een waarde die in geen enkele lijst
// staat doet niets: hij komt niet op het blad, hij valt buiten elk filter, en
// je ziet er niets van — op het kaartje leest hij als een gewone zin.
//
// Dit script legt elke ingevulde waarde naast de lijst waar hij uit hoort te
// komen (skills, wapens, harnassen, gereedschap, talen, zintuigen,
// schadesoorten, condities) en meldt wat er niet in past. Met `--schrijf`
// voert hij de correcties uit die hieronder bij naam staan — en niets anders:
// de rest is handwerk, want wat een DM bedoelde valt niet te raden.
//
//   node scripts/benefits-nalopen.js <campagne>
//   node scripts/benefits-nalopen.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf  = process.argv.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }
const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

// Elke feature met de plek waar hij staat.
function* features(p) {
  for (const [k, d] of Object.entries(p.classes || {})) {
    for (const [lvl, fs_] of Object.entries(d.levels || {})) for (const f of (fs_ || [])) yield [f, `${k} ${lvl}`];
    for (const [s, sd] of Object.entries(d.subclasses || {}))
      for (const [lvl, fs_] of Object.entries(sd.levels || {})) for (const f of (fs_ || [])) yield [f, `${k}/${s} ${lvl}`];
  }
  for (const [k, d] of Object.entries(p.species || {}))
    for (const [lvl, fs_] of Object.entries(d.levels || {})) for (const f of (fs_ || [])) yield [f, `${k} ${lvl}`];
  for (const f of (p.feats?.general || [])) yield [f, 'feat'];
  for (const f of (p.feats?.epic || []))    yield [f, 'boon'];
}

// **De correcties, elk met de zin uit de feature die hem rechtvaardigt.**
// Ze zeggen eerst wat ze verwachten aan te treffen: klopt dat niet, dan is er
// intussen iets veranderd en blijft de regel met rust.
const CORRECTIES = [
  {
    naam: 'Martial Weapon Training', wat: '"Martial" → "Martial Weapons"',
    waarom: 'De tekst zegt "You gain proficiency with Martial weapons". '
          + '"Martial" alleen staat in geen enkele lijst, dus het veld deed niets.',
    doe: (f) => {
      const d = (f.geeft || []).find(x => x.soort === 'proficiency' && x.wat === 'weapon');
      if (!d) return 'geen wapen-proficiency meer';
      if (d.naam === 'Martial Weapons') return null;
      if (d.naam !== 'Martial') return `er staat nu "${d.naam}"`;
      d.naam = 'Martial Weapons';
      return 'bijgewerkt';
    },
  },
  {
    naam: 'Dungeon Delver', wat: 'de resistance tegen "Traps" wordt een aantekening',
    waarom: 'De tekst zegt "You have advantage on saving throws made to avoid or resist '
          + 'traps" — dat is advantage op een save, geen resistance tegen schade. Zo '
          + 'ingevuld kwam "Traps" tussen Fire en Poison op het blad te staan. De app '
          + 'kent advantage nog niet als benefit, dus wordt het een aantekening: '
          + 'zichtbaar op het kaartje, en hij rekent niets uit.',
    doe: (f) => {
      const i = (f.geeft || []).findIndex(x => x.soort === 'resistance' && x.schade === 'Traps');
      if (i < 0) return (f.geeft || []).some(x => x.soort === 'tekst' && /trap/i.test(x.tekst || ''))
        ? null : 'de resistance op Traps staat er niet meer';
      f.geeft[i] = { soort: 'tekst', tekst: 'Advantage op saving throws om traps te ontwijken of te weerstaan' };
      return 'omgezet naar een aantekening';
    },
  },
];

// **Immuniteit voor een conditie krijgt zijn eigen soort.** Hij stond als
// `immunity` met de conditienaam in het schadeveld, en landde daarmee in het
// vakje *Resistances* op het blad.
const CONDITIES = new Set(['Blinded','Charmed','Deafened','Exhaustion','Frightened','Grappled',
  'Incapacitated','Invisible','Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious']);

let raak = 0, over = 0;
for (const [f, waar] of features(prog)) {
  for (const d of (f.geeft || [])) {
    if (d.soort !== 'immunity' || !CONDITIES.has(String(d.schade || ''))) continue;
    console.log(`  ~  ${waar} — ${f.name}: immunity "${d.schade}" is een conditie → eigen soort`);
    d.soort = 'conditie'; d.naam = d.schade; delete d.schade;
    raak++;
  }
}

// **En de conditie-immuniteiten die alleen in de tekst stonden.** Zeven
// features beloven er een zonder dat het als benefit vastligt, dus kwam het
// niet op het blad. De conditie komt uit de zin zelf en wordt niet geraden;
// staat er een "while …" in, dan is dat de voorwaarde (`mits`) — en dan hoort
// hij juist níét op het blad maar bij je kenmerken, want hij geldt niet altijd.
const WHILE = /\b(while [^.,]+)/i;
for (const [f, waar] of features(prog)) {
  const t = String(f.desc || '').replace(/\s+/g, ' ');
  for (const m of t.matchAll(/[^.]*\b(?:Immunity to|immune to)\s+the\s+(\w+)\s+condition[^.]*\./gi)) {
    const cond = m[1];
    if (!CONDITIES.has(cond)) continue;
    if ((f.geeft || []).some(d => d.soort === 'conditie' && d.naam === cond)) continue;
    const mits = (m[0].match(WHILE) || [])[1];
    // Form of Dread zegt het in zijn **openingszin** ("gaining the benefits
    // below for 1 minute"), niet in de zin met de immuniteit zelf. Zonder deze
    // uitzondering zou hij als onvoorwaardelijk op het blad belanden.
    const vorm = /gaining the benefits below/i.test(t) && !mits ? 'while transformed' : null;
    const regel = { soort: 'conditie', naam: cond, ...((mits || vorm) ? { mits: (mits || vorm) } : {}) };
    f.geeft = [...(f.geeft || []), regel];
    console.log(`  +  ${waar} — ${f.name}: immunity voor de ${cond} condition`
      + (regel.mits ? ` (${regel.mits})` : ''));
    raak++;
  }
}

for (const c of CORRECTIES) {
  const treffers = [...features(prog)].filter(([f]) => f.name === c.naam);
  if (!treffers.length) { console.log(`  ?  ${c.naam} — staat niet in deze campagne`); over++; continue; }
  for (const [f, waar] of treffers) {
    const r = c.doe(f);
    if (r === null) { console.log(`  ·  ${waar} — ${c.naam}: staat al goed`); continue; }
    if (r !== 'bijgewerkt' && r !== 'omgezet naar een aantekening') {
      console.log(`  ?  ${waar} — ${c.naam}: overgeslagen (${r})`); over++; continue;
    }
    console.log(`  +  ${waar} — ${c.naam}: ${c.wat}\n       ${c.waarom.replace(/\s+/g, ' ')}`);
    raak++;
  }
}

console.log(`\n${raak} wijziging(en) · ${over} overgeslagen`);
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
if (!raak)    { console.log('Niets te doen.'); process.exit(0); }
const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-nalopen.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven. Kopie ernaast gezet.`);
