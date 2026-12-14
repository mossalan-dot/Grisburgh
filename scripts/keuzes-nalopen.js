#!/usr/bin/env node
// **Welke Options komen terug, en wanneer?**
//
// Een Option kon tot 14 dec 2026 niet zeggen dat de keuze terugkomt, en 53
// features zeggen in hun eigen tekst letterlijk van wel — "whenever you finish
// a Long Rest, you can replace…", "whenever you gain a Bard level, you can
// replace…". Sinds die datum draagt een Option een moment (`terug`), en dit
// script zet naast elkaar welke features erom vragen en wat er nu staat.
//
// **Het vult niets in.** Dat is met opzet: de zin die de treffer veroorzaakt
// zegt niet altijd over wélke keuze hij gaat (een feature kan er twee hebben),
// en "you regain all expended uses when you finish a Long Rest" gaat over een
// voorraad en niet over een keuze. Dat onderscheid hoort een mens te maken.
//
//   node scripts/keuzes-nalopen.js [<progressie.json>] [--schrijf]
//
// `--schrijf` zet het resultaat in docs/keuzes-die-terugkomen.md.
const fs   = require('fs');
const path = require('path');

const WORTEL = path.join(__dirname, '..');
const UIT    = path.join(WORTEL, 'docs', 'keuzes-die-terugkomen.md');

// De zin die zegt dat je opnieuw kiest. Bewust **niet** "you regain all
// expended uses": dat is een voorraad die bijvult, en die vraag stelt een
// Uses-benefit al.
const RUST  = /when(?:ever)? you finish (?:a|an) (long rest|short rest|short or long rest)[^.]{0,90}?you can (?:replace|change|choose)|you can (?:replace|change|swap)[^.]{0,90}?when(?:ever)? you finish (?:a|an) (?:long rest|short rest|short or long rest)/i;
const LEVEL = /when(?:ever)? you (?:gain|reach) (?:a |an )?(?:\w+ )?level[^.]{0,90}?you can (?:replace|change|choose)|you can (?:replace|change|swap)[^.]{0,90}?when(?:ever)? you (?:gain|reach) (?:a |an )?(?:\w+ )?level/i;
const ANDERS = /until you choose a different|you can change (?:this|that|your) choice/i;

const zinMet = (desc, re) => {
  for (const z of String(desc || '').split(/(?<=\.)\s+/)) if (re.test(z)) return z.replace(/\s+/g, ' ').trim();
  return '';
};

function* regels(prog) {
  for (const [v, d] of Object.entries(prog.species || {})) {
    for (const a of Object.values(d.levels || {})) for (const f of (a || [])) yield [`Species · ${v}`, f];
    for (const [vn, vd] of Object.entries(d.varianten || {}))
      for (const a of Object.values(vd.levels || {})) for (const f of (a || [])) yield [`Species · ${v} / ${vn}`, f];
  }
  for (const [c, d] of Object.entries(prog.classes || {})) {
    for (const a of Object.values(d.levels || {})) for (const f of (a || [])) yield [`Class · ${c}`, f];
    for (const [s, sd] of Object.entries(d.subclasses || {}))
      for (const a of Object.values(sd.levels || {})) for (const f of (a || [])) yield [`Subclass · ${c} / ${s}`, f];
  }
  for (const f of (prog.feats?.general || [])) yield ['Feat', f];
  for (const f of (prog.feats?.epic || [])) yield ['Epic Boon', f];
}

const blokken = (k) => [].concat(k || []).filter(Boolean);

function hoofd() {
  const schrijf = process.argv.includes('--schrijf');
  const pad = process.argv.slice(2).find(a => !a.startsWith('--'))
    || path.join(process.env.GRISBURGH_DATA_DIR || path.join(WORTEL, 'data'),
                 'campaigns', process.env.BEHEER_CAMPAGNE || 'grisburgh', 'progression.json');
  if (!fs.existsSync(pad)) { console.error(`Niet gevonden: ${pad}`); process.exit(1); }
  const prog = JSON.parse(fs.readFileSync(pad, 'utf8'));

  const groepen = { lang: [], level: [], anders: [] };
  let metOption = 0, alGezet = 0;
  for (const [waar, f] of regels(prog)) {
    const ks = blokken(f.keuze);
    const zinR = zinMet(f.desc, RUST);
    const zinL = zinMet(f.desc, LEVEL);
    const zinA = zinMet(f.desc, ANDERS);
    if (!zinR && !zinL && !zinA) continue;
    if (ks.length) metOption++;
    const staat = ks.map(k => k.terug || '—').join(' · ');
    if (ks.some(k => k.terug)) alGezet++;
    const rij = {
      waar, naam: f.name, level: f.level,
      opties: ks.map(k => `${k.aantal || 1}× ${k.soort}`).join(' + ') || '— geen Option —',
      staat: staat || '·',
      zin: (zinR || zinL || zinA).slice(0, 200),
    };
    (zinR ? groepen.lang : zinL ? groepen.level : groepen.anders).push(rij);
  }

  const totaal = groepen.lang.length + groepen.level.length + groepen.anders.length;
  const tabel = (rijen) => [
    '| Waar | Feature | Wat je kiest | Staat er nu | De zin die het zegt |',
    '|---|---|---|---|---|',
    ...rijen.map(r => `| ${r.waar} | **${r.naam}** | ${r.opties} | ${r.staat} | ${r.zin.replace(/\|/g, '\\|')} |`),
  ].join('\n');

  // De naam van de campagne, als het pad er een is; anders gewoon het pad.
  const onder = path.basename(path.dirname(pad));
  const bron = path.basename(path.dirname(path.dirname(pad))) === 'campaigns' ? `de campagne \`${onder}\`` : `\`${pad}\``;
  const md = `# Options die terugkomen

Afgeleid uit de featureteksten van ${bron} met
\`node scripts/keuzes-nalopen.js\`. **Niets hiervan is ingevuld** — de zin die de
treffer veroorzaakt zegt niet altijd over wélke keuze hij gaat, en dat oordeel
hoort bij een mens.

In de kolom *Staat er nu* betekent \`—\` dat die Option nog geen moment draagt.

- **${totaal}** features zeggen in hun tekst dat je opnieuw kiest
- **${metOption}** daarvan hebben ook echt een Option-rij
- **${alGezet}** hebben het moment al ingevuld

## Opnieuw kiezen na een rust (${groepen.lang.length})

${tabel(groepen.lang)}

## Opnieuw kiezen bij een nieuw level (${groepen.level.length})

${tabel(groepen.level)}

## Anders gezegd (${groepen.anders.length})

${tabel(groepen.anders)}
`;

  console.log(`Bron: ${pad}`);
  console.log(`  rust ${groepen.lang.length} · level ${groepen.level.length} · anders ${groepen.anders.length}  (samen ${totaal})`);
  console.log(`  met een Option-rij: ${metOption}   moment al gezet: ${alGezet}`);
  if (!schrijf) { console.log('\nNiets geschreven. Draai met --schrijf.'); return; }
  fs.writeFileSync(UIT, md);
  console.log(`\nGeschreven: docs/${path.basename(UIT)}`);
}

hoofd();
