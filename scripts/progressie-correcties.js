#!/usr/bin/env node
// **Wat er mis bleek in de progressie van een campagne.**
//
// Twee soorten fouten komen er bij het nalopen uit en geen van beide is met
// code op te lossen, want het zijn gegevens: een feature die ontbreekt, of een
// tekst die iets anders zegt dan het boek. Ze stonden als regel in
// `docs/todo.md` en dat is de verkeerde plek — daar vergeet je ze, en bij de
// volgende campagne begin je opnieuw.
//
// De tabel hieronder is dus de correctie zelf, met erbij waaróm. Het script
// doet niets wat er al goed staat, en elke correctie zegt eerst wat hij
// verwacht aan te treffen: klopt dat niet, dan is er intussen iets veranderd
// en blijft de regel met rust.
//
//   node scripts/progressie-correcties.js <campagne>
//   node scripts/progressie-correcties.js <campagne> --schrijf
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf  = process.argv.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

const CORRECTIES = [
  {
    wat: 'Fighter krijgt zijn Ability Score Improvement op level 6 terug',
    waarom: 'De Fighter is de enige class die er twee extra krijgt — op 6 en op 14. '
          + 'In deze campagne staat 14 er wel en 6 niet, dus wie boven level 6 begint '
          + 'mist een keuze: de maker en de Progressie-tijdlijn volgen de campagne, '
          + 'niet het boek.',
    doe(p) {
      const lv = p.classes?.Fighter?.levels;
      if (!lv) return 'Fighter staat niet in deze campagne';
      const heeft = (n) => (lv[n] || []).some(f => /^ability score improvement$/i.test(f?.name || ''));
      if (heeft(6)) return null;                       // staat al goed
      if (!heeft(14)) return 'level 14 heeft er ook geen — dan is deze class anders ingericht';
      // Letterlijk dezelfde regel als op 14; die staat er al en is nagelopen.
      const voorbeeld = (lv[14] || []).find(f => /^ability score improvement$/i.test(f?.name || ''));
      lv[6] = [...(lv[6] || []), JSON.parse(JSON.stringify(voorbeeld))];
      return { gedaan: 'Ability Score Improvement toegevoegd op Fighter level 6' };
    },
  },
  {
    wat: 'De Bard krijgt zijn Ability Score Improvement op level 12 terug',
    waarom: 'Zijn eigen kaartje op level 4 zegt "You gain this feature again at Bard '
          + 'levels 8, 12, and 16" — en op 12 staat in deze campagne niets, geen enkele '
          + 'feature. De data spreekt zichzelf dus tegen, en een Bard die 12 haalt krijgt '
          + 'niets te kiezen waar het boek hem een feat of twee punten geeft. Zelfde gat '
          + 'als de Fighter op 6, gevonden 7 dec 2026 bij het invullen van de feat-opties.',
    doe(p) {
      const lv = p.classes?.Bard?.levels;
      if (!lv) return 'Bard staat niet in deze campagne';
      const heeft = (n) => (lv[n] || []).some(f => /^ability score improvement$/i.test(f?.name || ''));
      if (heeft(12)) return null;                      // staat al goed
      if (!heeft(8) || !heeft(16)) return '8 of 16 heeft er ook geen — dan is deze class anders ingericht';
      // Letterlijk de rij van 8: die staat er al, is nagelopen, en draagt niet
      // de "again at levels"-zin die alleen op de eerste hoort.
      const voorbeeld = (lv[8] || []).find(f => /^ability score improvement$/i.test(f?.name || ''));
      lv[12] = [...(lv[12] || []), JSON.parse(JSON.stringify(voorbeeld))];
      return { gedaan: 'Ability Score Improvement toegevoegd op Bard level 12' };
    },
  },
  {
    wat: 'De fighting styles krijgen hun soort, zodat ze als groep te vinden zijn',
    waarom: 'Ze stáán er als feat — dertien van de vijftien — maar negen zonder '
          + '`categorie`. Daardoor vielen ze buiten de chip "Fighting Style Feat" en '
          + 'waren ze alleen op naam te vinden: wie wil zien wat hij kan kiezen, moest '
          + 'de namen al kennen. Het is geen ontbrekende feat maar een ontbrekende '
          + 'indeling.',
    doe(p) {
      // De vijftien uit de 2024-PHB en Tasha's. Alleen wie er al staat krijgt
      // zijn soort; dit script verzint geen feats.
      const NAMEN = ['Archery', 'Blind Fighting', 'Defense', 'Dueling', 'Great Weapon Fighting',
        'Interception', 'Protection', 'Thrown Weapon Fighting', 'Two-Weapon Fighting',
        'Unarmed Fighting', 'Druidic Warrior', 'Blessed Warrior', 'Arcane Warrior',
        'Superior Technique', 'Close Quarters Shooting'];
      const raak = (p.feats?.general || []).filter(f => NAMEN.includes(f.name) && f.categorie !== 'Fighting Style');
      if (!raak.length) return null;
      // Staat er al een andere soort op, dan heeft iemand dat zelf gekozen.
      const anders = raak.filter(f => f.categorie);
      if (anders.length) return `${anders.map(f => f.name).join(', ')} staan op een andere soort`;
      for (const f of raak) f.categorie = 'Fighting Style';
      return { gedaan: `${raak.length} feats op soort Fighting Style: ${raak.map(f => f.name).join(', ')}` };
    },
  },
  {
    wat: 'Urban Bounty Hunter laat twee skills kiezen, geen één',
    waarom: 'Het boek zegt "choose two from among Deception, Insight, Persuasion, and '
          + 'Stealth". De maker leest die zin letterlijk, dus vroeg hij er één — en '
          + 'kwam elke Urban Bounty Hunter een skill tekort.',
    doe(p) {
      const rijen = Object.values(p.backgrounds?.['Urban Bounty Hunter']?.levels || {}).flat();
      const rij = rijen.find(f => /^skill proficiencies$/i.test(f?.name || ''));
      if (!rij) return 'die background of die regel staat er niet';
      if (/choose two/i.test(rij.desc || '')) return null;      // staat al goed
      if (!/choose one/i.test(rij.desc || '')) return `de tekst is intussen "${rij.desc}"`;
      rij.desc = rij.desc.replace(/choose one/i, 'choose two');
      return { gedaan: `Skill Proficiencies → "${rij.desc}"` };
    },
  },
];

let gedaan = 0, goed = 0, over = 0;
for (const c of CORRECTIES) {
  const r = c.doe(prog);
  if (r === null) { console.log(`  ·  ${c.wat}\n       staat al goed`); goed++; continue; }
  if (typeof r === 'string') { console.log(`  ?  ${c.wat}\n       overgeslagen: ${r}`); over++; continue; }
  console.log(`  +  ${c.wat}\n       ${r.gedaan}\n       ${c.waarom.replace(/\s+/g, ' ')}`);
  gedaan++;
}

console.log(`\n${CORRECTIES.length} correcties · ${gedaan} te doen · ${goed} stond al goed · ${over} overgeslagen`);

if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
if (!gedaan)  { console.log('Niets te doen.'); process.exit(0); }

const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-correcties.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven: ${gedaan} correcties. Kopie ernaast gezet.`);
