#!/usr/bin/env node
// **Waar raken de nieuwe benefitvormen aan, bij species en feats?**
//
// Op 14 dec 2026 kwamen er drie vormen bij die er eerder niet waren, en de
// features die erom vragen staan er dus nog zonder: een worp die **Temporary
// HP** geeft (die stond tot dan onder *genezing*, en dat klopt niet — ze
// stapelen niet en vullen niet aan tot je maximum), een worp die **schade
// verlaagt**, en een advantage die **voor een ander of juist tegen je** geldt.
//
// Dit script zoekt ze op in de featureteksten en zet ze op een rij. Bewust
// alleen **species, feats en Epic Boons**: dat is waar de naloopronde nu zit.
// Classes en subclasses staan niet in de lijst, en dat is geen vergissing maar
// de afbakening.
//
// **Het vult niets in** — zelfde reden als bij `keuzes-nalopen.js`: welk van
// de getallen in een zin de worp is, en of "you and the creature each gain"
// over jou of over de ander gaat, hoort een mens te beslissen.
//
//   node scripts/benefits-aanvullen.js [<progressie.json>] [--schrijf]
const fs   = require('fs');
const path = require('path');

const WORTEL = path.join(__dirname, '..');
const UIT    = path.join(WORTEL, 'docs', 'benefits-aanvullen.md');

// Wat de zin moet zeggen. Ruim genomen: liever een regel te veel op de lijst
// dan een gemiste, want een mens leest hem toch na.
const THP = /temporary hit points/i;
const RED = /reduce (?:the|that|your) damage|damage (?:you take )?is reduced|reduce the damage/i;
// Advantage voor iemand anders, of juist tegen je.
const ADV_ANDER = /\byou and\b|\ballies\b|\beach creature of your choice\b|\bcreatures? of your choice\b|\bthat creature has advantage\b/i;
const ADV_TEGEN = /(?:attack rolls|creatures?)[^.]{0,40}\badvantage\b[^.]{0,40}against you|have advantage against you/i;

const heeftWorp = (f, wat) => (f.geeft || []).some(g => g.soort === 'worp' && g.wat === wat);
const heeftWie  = (f) => (f.geeft || []).some(g => g.soort === 'advantage' && g.wie);

// De zin waarin het staat, niet de hele beschrijving.
const zinMet = (desc, re) => {
  for (const z of String(desc || '').split(/(?<=\.)\s+/)) if (re.test(z)) return z.replace(/\s+/g, ' ').trim();
  return '';
};
// En het getal dat er waarschijnlijk bij hoort, als er een worp in staat.
const worpIn = (zin) => (String(zin).match(/\b\d{0,2}d\d{1,3}\b/i) || [''])[0];

function* regels(prog) {
  for (const [v, d] of Object.entries(prog.species || {})) {
    for (const a of Object.values(d.levels || {})) for (const f of (a || [])) yield [`Species · ${v}`, f];
    for (const [vn, vd] of Object.entries(d.varianten || {}))
      for (const a of Object.values(vd.levels || {})) for (const f of (a || [])) yield [`Species · ${v} / ${vn}`, f];
  }
  for (const f of (prog.feats?.general || [])) yield ['Feat', f];
  for (const f of (prog.feats?.epic || [])) yield ['Epic Boon', f];
}

function hoofd() {
  const schrijf = process.argv.includes('--schrijf');
  const pad = process.argv.slice(2).find(a => !a.startsWith('--'))
    || path.join(process.env.GRISBURGH_DATA_DIR || path.join(WORTEL, 'data'),
                 'campaigns', process.env.BEHEER_CAMPAGNE || 'grisburgh', 'progression.json');
  if (!fs.existsSync(pad)) { console.error(`Niet gevonden: ${pad}`); process.exit(1); }
  const prog = JSON.parse(fs.readFileSync(pad, 'utf8'));

  const thp = [], red = [], adv = [];
  let bekeken = 0;
  for (const [waar, f] of regels(prog)) {
    bekeken++;
    const d = f.desc || '';
    const zThp = zinMet(d, THP);
    if (zThp && !heeftWorp(f, 'thp')) {
      thp.push({ waar, naam: f.name, worp: worpIn(zThp), zin: zThp.slice(0, 180) });
    }
    const zRed = zinMet(d, RED);
    if (zRed && !heeftWorp(f, 'minder')) {
      red.push({ waar, naam: f.name, worp: worpIn(zRed), zin: zRed.slice(0, 180) });
    }
    const zAdv = zinMet(d, /\badvantage\b/i);
    if (zAdv && (ADV_ANDER.test(zAdv) || ADV_TEGEN.test(zAdv)) && !heeftWie(f)) {
      adv.push({ waar, naam: f.name, wie: ADV_TEGEN.test(zAdv) ? 'Tegen jou' : 'Een ander / je party', zin: zAdv.slice(0, 180) });
    }
  }

  const tabel = (rijen, derde) => [
    `| Waar | Feature | ${derde} | De zin die het zegt |`,
    '|---|---|---|---|',
    ...rijen.map(r => `| ${r.waar} | **${r.naam}** | ${r.worp || r.wie || '—'} | ${r.zin.replace(/\|/g, '\\|')} |`),
  ].join('\n');

  const md = `# Benefits die nog aangevuld kunnen worden

Alleen **species, feats en Epic Boons** — dat is waar de naloopronde zit;
classes en subclasses staan er bewust niet in. Afgeleid uit de featureteksten
met \`node scripts/benefits-aanvullen.js\`, en **niets is ingevuld**: welk
getal in een zin de worp is, en of "you and the creature each gain" over jou of
over de ander gaat, hoort een mens te beslissen.

Van ${bekeken} regels bekeken.

## Temporary HP (${thp.length})

Een worp met de stand **Temporary HP**. Ze stonden tot 14 dec 2026 onder
*genezing*, en dat is iets anders: tijdelijke HP stapelen niet (de hoogste
wint) en vullen niet aan tot je maximum.

**Let op: de meeste hebben geen dobbelsteen.** "equal to your Proficiency
Bonus", "2 times your Proficiency Bonus", "your character level" — laat het
worpveld dan leeg en zet alleen de optelling. Staat er in de kolom *Worp* een
streepje, dan is dat het geval.

${tabel(thp, 'Worp')}

## Schade verlagen (${red.length})

Een worp met de stand **Verlaagt schade**.

${tabel(red, 'Worp')}

## Advantage voor een ander (${adv.length})

Het doelveld op een advantage-benefit: *Een ander*, *Jij en je party* of
*Tegen jou*. Stond het er al woordelijk in het bijzonderhedenveld, dan mag dat
nu weg — daar is het geen bijzonderheid maar het verschil tussen een voordeel
en een nadeel.

${tabel(adv, 'Vermoedelijk')}
`;

  console.log(`Bron: ${pad}`);
  console.log(`  Temporary HP ${thp.length} · schade verlagen ${red.length} · advantage voor een ander ${adv.length}`);
  console.log(`  (van ${bekeken} regels in species, feats en Epic Boons)`);
  if (!schrijf) { console.log('\nNiets geschreven. Draai met --schrijf.'); return; }
  fs.writeFileSync(UIT, md);
  console.log(`\nGeschreven: docs/${path.basename(UIT)}`);
}

hoofd();
