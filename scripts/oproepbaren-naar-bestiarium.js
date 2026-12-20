#!/usr/bin/env node
// **Eén plek voor wezens met een statblok.**
//
// Wat je kunt oproepen stond in het Heldenboek (de deur *Summons & Animal
// Forms*) en wat je kunt bewerken in het bestiarium. Om het statblok van een
// familiar bij te stellen moest je dus van de ene sectie naar de andere, en
// daar eerst een knop *laad in het bestiarium* vinden. Zoals de DM het zei:
// *"uiteindelijk gaat het om wezens met een stat block — geen gezeur met twee
// secties."*
//
// Dit script zet ze er in één keer in. Per wezen:
//
//   • staat hij er al (op naam, hoofdletterongevoelig) → **met rust laten**,
//     alleen `oproep` aanvullen. Wat de DM zelf schreef wint altijd.
//   • kennen we zijn statblok uit `bronnen/srd-monsters.json` → compleet erin.
//   • kennen we het niet (de achttien *Spirits* hangen aan het slotniveau, en
//     vier staan in een boek dat we niet mogen meeleveren) → een kaart met
//     alleen zijn naam en een regel die zegt wáár de cijfers staan. Dat is
//     precies de kaart die de DM wil invullen; een wezen weglaten omdat wij
//     zijn getallen niet hebben, laat hem juist zoeken.
//
// Elk wezen krijgt `oproep`: een lijst van wat hem oproept
// (`{soort, geeft, bron}` — spreuk/feature/feat/voorwerp). Daarop groepeert en
// filtert het bestiarium, zodat de indeling van de oude deur niet verloren
// gaat. Een wezen kan door meer dan één ding opgeroepen worden; dan staan ze
// er allebei in.
//
// **Spelers zien hier niets van.** Het bestiarium toont een speler alleen wat
// zijn party ontdekt heeft (`groups[gid].bestiarium[monsterId]`); een vers
// toegevoegd wezen heeft dat niet en blijft dus onzichtbaar tot de DM het
// niveau zet.
//
//   node scripts/oproepbaren-naar-bestiarium.js <campagne>
//   node scripts/oproepbaren-naar-bestiarium.js <campagne> --schrijf
//
// **De afleiding staat in `lib/oproepbestiarium.js`.** Hij stond hier, maar
// sinds een verse campagne de wezens bij het aanmaken meekrijgt zijn er twee
// aanroepers — en twee kopieën van dezelfde afleiding lopen uiteen. Dit script
// is er nog voor een campagne die al bestond.
const fs   = require('fs');
const path = require('path');
const { oproepbareWezens } = require('../lib/oproepbestiarium');

const args     = process.argv.slice(2);
const campagne = args.find(a => !a.startsWith('--'));
const schrijf  = args.includes('--schrijf');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'monsters.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }

const norm = (s) => String(s || '').trim().toLowerCase();
const data = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const monsters = data.monsters || [];

// ── Wat er bijkomt ─────────────────────────────────────────────────────────
const erbij = oproepbareWezens({ bestaand: monsters });

// ── En wat er al staat: alleen de herkomst aanvullen ───────────────────────
// Niets overschrijven. `oproep` is wat het bestiarium nodig heeft om een wezen
// onder de juiste groep te zetten; de rest is van de DM.
const alle = oproepbareWezens({ bestaand: [] });
const opNaam = new Map(alle.map(m => [norm(m.name), m]));
const bijgewerkt = [];
for (const m of monsters) {
  const bron = opNaam.get(norm(m.name));
  if (!bron) continue;
  const had = JSON.stringify(m.oproep || []);
  const samen = [...(m.oproep || [])];
  for (const b of (bron.oproep || [])) {
    if (!samen.some(x => x.soort === b.soort && x.geeft === b.geeft)) samen.push(b);
  }
  if (JSON.stringify(samen) !== had) { m._nieuweOproep = samen; bijgewerkt.push(m.name); }
}

const metCijfers = erbij.filter(m => Object.keys(m.statblock || {}).length);
console.log(`\n${campagne}: ${monsters.length} wezens in het bestiarium, ${alle.length} oproepbaar\n`);
console.log(`  erbij:               ${erbij.length}  (${metCijfers.length} met cijfers, ${erbij.length - metCijfers.length} als kaart om zelf te vullen)`);
console.log(`  herkomst aangevuld:  ${bijgewerkt.length}`);
if (erbij.length) console.log(`\n  ${erbij.map(m => m.name).sort().join(', ')}`);

if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }

for (const m of monsters) { if (m._nieuweOproep) { m.oproep = m._nieuweOproep; delete m._nieuweOproep; } }
data.monsters = [...monsters, ...erbij];
const stempel = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '').slice(0, 14);
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-oproepbaren.${stempel}.json`));
fs.writeFileSync(PAD, `${JSON.stringify(data, null, 2)}\n`);
console.log(`\nGeschreven. Kopie ernaast als monsters.voor-oproepbaren.${stempel}.json`);
