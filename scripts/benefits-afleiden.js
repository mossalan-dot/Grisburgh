#!/usr/bin/env node
// **Benefits afleiden uit de featureteksten.**
//
// 1327 class-, subclass- en species-features, waarvan er 23 een benefit
// droegen. De teksten zeggen het wél — "you have Resistance to Fire damage",
// "You have Darkvision with a range of 60 feet" — maar zolang dat alleen
// proza is rekent de app er niets mee: het komt niet op het blad en het staat
// niet in de level-up.
//
// Dit script schrijft **alleen wat eenduidig uit de zin volgt**. Alles waar
// meer dan één lezing mogelijk is komt op een lijst in plaats van in de data:
// wat ik oversloeg, waar ik twijfel, en de **vrije-vormgevallen** — zinnen die
// eigenlijk een keuze beschrijven ("one type of Artisan's Tools of your
// choice") en dus een Option horen te zijn en geen vaste benefit.
//
// Twee regels die overal gelden:
//   · een zin met een "while …" levert een `mits` op — zo'n gave komt niet in
//     een vakje op het blad maar bij je kenmerken, en dat is bij veel features
//     het verschil tussen waar en onwaar;
//   · staat er al een benefit van diezelfde soort op de feature, dan blijft
//     hij met rust. Dit script vult aan, het overschrijft niet.
//
//   node scripts/benefits-afleiden.js <campagne>
//   node scripts/benefits-afleiden.js <campagne> --schrijf
//   node scripts/benefits-afleiden.js <campagne> --lijst   (alleen de twijfels)
const fs   = require('fs');
const path = require('path');

const campagne = process.argv[2];
const schrijf  = process.argv.includes('--schrijf');
const alleenLijst = process.argv.includes('--lijst');
if (!campagne) { console.error('Geef een campagne op.'); process.exit(1); }

const WORTEL = process.env.GRISBURGH_DATA_DIR || path.join(__dirname, '..', 'data');
const PAD    = path.join(WORTEL, 'campaigns', campagne, 'progression.json');
if (!fs.existsSync(PAD)) { console.error(`Niet gevonden: ${PAD}`); process.exit(1); }
const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));

const SCHADE = ['Acid','Bludgeoning','Cold','Fire','Force','Lightning','Necrotic',
  'Piercing','Poison','Psychic','Radiant','Slashing','Thunder'];
const ZINTUIGEN = ['Darkvision','Blindsight','Tremorsense','Truesight'];
const ABILITIES = ['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
const SKILLS = ['Acrobatics','Animal Handling','Arcana','Athletics','Deception','History',
  'Insight','Intimidation','Investigation','Medicine','Nature','Perception','Performance',
  'Persuasion','Religion','Sleight of Hand','Stealth','Survival'];

function* features(p) {
  for (const [k, d] of Object.entries(p.classes || {})) {
    for (const [lvl, fs_] of Object.entries(d.levels || {})) for (const f of (fs_ || [])) yield [f, `${k} ${lvl}`];
    for (const [s, sd] of Object.entries(d.subclasses || {}))
      for (const [lvl, fs_] of Object.entries(sd.levels || {})) for (const f of (fs_ || [])) yield [f, `${k}/${s} ${lvl}`];
  }
  for (const [k, d] of Object.entries(p.species || {})) {
    for (const [lvl, fs_] of Object.entries(d.levels || {})) for (const f of (fs_ || [])) yield [f, `${k} ${lvl}`];
    for (const [v, vd] of Object.entries(d.varianten || {}))
      for (const [lvl, fs_] of Object.entries(vd.levels || {})) for (const f of (fs_ || [])) yield [f, `${k}/${v} ${lvl}`];
  }
}

const toegevoegd = [], twijfel = [], vrijeVorm = [];
const zinnenVan = (t, re) => [...t.matchAll(re)].map(m => m[0].trim());
// "while you are raging", "while in your Aura of Protection". Alleen de korte
// vorm: een halve alinea als voorwaarde leest niemand meer.
const MITS = /\b(while [^.,;]{3,60})/i;
const mitsVan = (zin) => { const m = zin.match(MITS); return m ? m[1].trim() : null; };
// **Een keuze is geen vaste benefit.** "of your choice", "one of the
// following", "either … or" — dan weet de app niet wát je krijgt, en hoort er
// een Option te staan die de speler invult. Zo'n zin wordt gemeld, niet
// geschreven.
const KEUZE = /\bof your choice\b|\bone of the following\b|\beither\b|\bchoose\b/i;

// **Niet elke zin met "Resistance" erin geeft je resistance.** Uit de eerste
// steekproef van 231 afleidingen kwamen er drie soorten onzin:
//   · *Inescapable Destruction* — "your spells ignore Resistance to Necrotic
//     damage": het tegenovergestelde van resistance krijgen;
//   · *Dampen Elements* — een Reaction die één keer resistance geeft aan
//     iemand anders, geen blijvende eigenschap van jou;
//   · *Moonlight Step* — advantage op "the next attack roll", dus één worp.
// Vandaar deze zeef: een zin die iets anders doet dan jou blijvend iets geven,
// wordt gemeld en niet geschreven. Liever twintig op de lijst dan één
// verzonnen regel op iemands blad.
const NIET_BLIJVEND = /\bignores?\b|\btreats?\b|\bas if\b|\binstead\b|\bReaction\b|\bthe next\b|\buntil the (?:end|start)\b|\bfor \d+ (?:minute|hour|round)s?\b|\bone creature\b|\ban ally\b|\bthat creature\b|\btarget\b|\bAs a (?:Bonus Action|Action|Magic Action)\b|\bfor the duration\b/i;
// Het moet over jóu gaan en je moet het krijgen.
const JIJ_KRIJGT = /\b[Yy]ou (?:have|gain|are)\b/;

// **De voorwaarde staat vaak in de openingszin.** Rage zegt "While your Rage
// is active, you gain the following benefits" en noemt zijn resistance pas
// daarna; zonder deze regel kwam die als onvoorwaardelijk op het blad — en dat
// is precies het voorbeeld dat in CLAUDE.md staat. Form of Dread deed hetzelfde
// bij de conditie-immuniteiten.
// Vier manieren waarop een feature zijn voorwaarde vooraf zet. Rage gebruikt
// de laatste — "While active, your Rage follows the rules below" — en viel
// daarmee buiten de eerste versie van dit patroon, terwijl juist zijn
// resistance alleen geldt terwijl je raast.
const LEIDT_IN = new RegExp(
  '\\b(While [^.,;]{2,60}),?\\s*(?:you (?:gain|have)\\b|' +
  'your [^.,;]{2,30} follows the rules below|' +
  'gaining the benefits below|' +
  '[^.]{0,40}the following benefits)', 'i');
// Een feature die je **aanzet** — "As a Bonus Action, you gain the following
// benefits for 1 minute" — geeft die gaven alleen zolang hij loopt. Dat staat
// in de openingszin en niet in de zin met de gave zelf, dus zonder deze regel
// kwamen Giant's Might en Hybrid Transformation als permanent op het blad.
const AANZETTER = /\bAs a (?:Bonus Action|Action|Magic Action)\b[^.]{0,80}(?:the following|gain)|you gain the following benefits for \d+/i;

function inleidendeMits(t, featureNaam) {
  const m = t.match(LEIDT_IN);
  if (!m) {
    if (AANZETTER.test(t) && featureNaam) return `While ${featureNaam} is active`;
    return null;
  }
  const zin = m[1].trim();
  // "While active" zegt op een kaartje niets — actief wát? De feature zelf is
  // het onderwerp, dus die naam hoort erin. Afgeleid, niet verzonnen.
  if (/^while active$/i.test(zin) && featureNaam) return `While ${featureNaam} is active`;
  return zin;
}

for (const [f, waar] of features(prog)) {
  const t = String(f.desc || '').replace(/\s+/g, ' ');
  if (!t) continue;
  const heeft = (soort) => (f.geeft || []).some(d => d.soort === soort);
  // **Veilig opnieuw te draaien.** Een tweede ronde moet niets doen; anders
  // staat er na twee keer draaien twee keer "advantage op Dexterity saving
  // throws" op dezelfde feature. De resistances hadden al een rem (`heeft`),
  // advantage niet — gemeten: een tweede ronde wilde er 58 bijzetten.
  const bestaat = (regel) => (f.geeft || []).some(d => JSON.stringify(d) === JSON.stringify(regel));
  const zet = (regel, zin) => {
    if (bestaat(regel)) return;
    f.geeft = [...(f.geeft || []), regel];
    toegevoegd.push({ waar, naam: f.name, regel, zin });
  };
  const meld = (lijst, soort, zin, reden) => lijst.push({ waar, naam: f.name, soort, zin, reden });

  // ── Resistance ──────────────────────────────────────────────────────────
  const inleiding = inleidendeMits(t, f.name);
  // **Een feature die een lijst effecten aanbiedt, geeft je er één — niet
  // allemaal.** Elemental Smite ("invoke one of the following effects") liet
  // zo een resistance uit het ene effect als vaste eigenschap op het blad
  // belanden. Dat is een Option, en wélke je kiest weet de app niet.
  // Alleen als die lijst over **effecten of voordelen** gaat. "You can extend
  // the Rage by doing one of the following" is een lijst manieren om iets te
  // doen, geen keuze uit gaven — en daarmee viel Rage zelf er eerst uit.
  const keuzelijst = /one of the following (?:effects|benefits|options)|choose one of the following/i.test(t);
  for (const zin of zinnenVan(t, /[^.]*\bResistance to\b[^.]*\./gi)) {
    // Staat er al een resistance op deze feature, dan blijft hij met rust —
    // maar dat is geen twijfelgeval: op de lijst hoort wat iemand moet
    // nakijken, niet wat hier vorige ronde zelf is neergezet.
    if (heeft('resistance')) break;
    if (keuzelijst) { meld(vrijeVorm, 'resistance', zin, 'de feature biedt een lijst effecten — je krijgt er één'); continue; }
    if (KEUZE.test(zin)) { meld(vrijeVorm, 'resistance', zin, 'een keuze, dus een Option en geen vaste benefit'); continue; }
    if (NIET_BLIJVEND.test(zin)) { meld(twijfel, 'resistance', zin, 'geen blijvende eigenschap van jou'); continue; }
    if (!JIJ_KRIJGT.test(zin)) { meld(twijfel, 'resistance', zin, 'de zin gaat niet over wat jij krijgt'); continue; }
    const soorten = SCHADE.filter(s => new RegExp(`\\b${s}\\b`, 'i').test(zin));
    if (!soorten.length) { meld(twijfel, 'resistance', zin, 'geen herkenbare schadesoort'); continue; }
    if (/all damage|every damage/i.test(zin)) { meld(twijfel, 'resistance', zin, 'alle schade — geen enkele soort'); continue; }
    const mits = mitsVan(zin) || inleiding;
    for (const s of soorten) zet({ soort: 'resistance', schade: s, ...(mits ? { mits } : {}) }, zin);
  }

  // ── Zintuig ─────────────────────────────────────────────────────────────
  for (const zin of zinnenVan(t, /[^.]*\b(?:Darkvision|Blindsight|Tremorsense|Truesight)\b[^.]*\./g)) {
    if (heeft('zintuig')) break;
    const naam = ZINTUIGEN.find(z => new RegExp(`\\b${z}\\b`).test(zin));
    if (!naam) continue;
    if (keuzelijst) { meld(vrijeVorm, 'zintuig', zin, 'de feature biedt een lijst effecten — je krijgt er één'); continue; }
    // "a range of 60 feet", "Darkvision with a range of 120 feet"
    const b = zin.match(/range of (\d+) (?:feet|ft)/i) || zin.match(/(\d+)\s*(?:feet|ft)/i);
    if (!b) { meld(twijfel, 'zintuig', zin, 'geen bereik in de zin'); continue; }
    if (/if you (?:already )?have|increases/i.test(zin)) { meld(twijfel, 'zintuig', zin, 'verhoogt een bestaand bereik'); continue; }
    if (NIET_BLIJVEND.test(zin)) { meld(twijfel, 'zintuig', zin, 'geen blijvende eigenschap van jou'); continue; }
    zet({ soort: 'zintuig', naam, bereik: Number(b[1]) }, zin);
  }

  // ── Advantage ───────────────────────────────────────────────────────────
  for (const zin of zinnenVan(t, /[^.]*\b(?:have|has|gain)\s+(?:a\s+)?[Aa]dvantage\s+on\b[^.]*\./g)) {
    if (keuzelijst) { meld(vrijeVorm, 'advantage', zin, 'de feature biedt een lijst effecten — je krijgt er één'); continue; }
    if (KEUZE.test(zin)) { meld(vrijeVorm, 'advantage', zin, 'een keuze in de zin'); continue; }
    if (NIET_BLIJVEND.test(zin)) { meld(twijfel, 'advantage', zin, 'geldt één worp of iemand anders'); continue; }
    const waarop = /saving throw/i.test(zin) ? 'save'
      : /attack roll/i.test(zin) ? 'attack'
      : /[Ii]nitiative/.test(zin) ? 'initiative'
      : /D20 Test/i.test(zin) ? 'd20'
      : /\bcheck/i.test(zin) ? 'check' : null;
    if (!waarop) { meld(twijfel, 'advantage', zin, 'niet te zien waaróp'); continue; }
    // Twee worpen in één zin ("attack rolls and saving throws") is twee
    // benefits; dat raden we niet, dat meldt het script.
    // **Twee worpen in één zin is twee benefits, niet onleesbaar.** Rage zegt
    // "Advantage on Strength checks and Strength saving throws"; dat weigerde
    // de eerste versie, terwijl het gewoon twee regels zijn zodra de rest van
    // de zin voor allebei hetzelfde is. Alleen dán splitsen: staan er twee
    // verschillende bepalingen in, dan valt niet te zien wat bij wat hoort.
    const soorten = [['save', /saving throw/i], ['attack', /attack roll/i], ['check', /\bcheck/i],
                     ['initiative', /[Ii]nitiative/], ['d20', /D20 Test/i]]
      .filter(([, re]) => re.test(zin)).map(([v]) => v);
    if (soorten.length > 2) { meld(twijfel, 'advantage', zin, 'meer dan twee soorten worp in één zin'); continue; }
    const ab = ABILITIES.find(a => new RegExp(`\\b${a}\\b`).test(zin));
    const sk = SKILLS.find(x => new RegExp(`\\b${x}\\b`).test(zin));
    // **Het bijzonderhedenveld mag niet leeg blijven.** Fey Ancestry gaf
    // "advantage op saving throws" zonder meer, terwijl de zin zegt waartegen:
    // "to avoid or end the Charmed condition". Zonder die bepaling is de regel
    // op een kaartje nietszeggend.
    const bepaling = (zin.match(/(?:saving throws?|attack rolls?|checks?|D20 Tests?)\s+((?:to|against|made to|when)[^.,;]{3,70})/i) || [])[1];
    const naam = sk || ab || (bepaling ? bepaling.trim() : '');
    // "unless you have the Incapacitated condition" is net zo goed een
    // voorwaarde als een "while …".
    const tenzij = (zin.match(/\b(unless [^.,;]{3,60})/i) || [])[1];
    const mits = mitsVan(zin) || tenzij || inleiding;
    // **Zonder bijzonderheid zegt de regel niets.** "Advantage op saving
    // throws" zonder meer is nooit wat er staat — er hoort altijd bij waarop,
    // waartegen of waarbij. Lukt dat niet uit de zin, dan is het handwerk.
    // Initiative en D20 Tests mogen wél kaal: daar ís geen nadere bepaling.
    if (!naam && !['initiative', 'd20'].includes(waarop)) {
      meld(twijfel, 'advantage', zin, 'geen bijzonderheid uit de zin te halen');
      continue;
    }
    // **Splitsen mag alleen als de bepaling bij allebei hoort.** "Strength
    // checks and Strength saving throws" noemt Strength twee keer; "Initiative
    // rolls and Athletics checks" noemt Athletics één keer, en dan zou de
    // splitsing er "Athletics initiative" van maken — een regel die nergens
    // staat. Twee keer de naam in de zin is het bewijs.
    const tweeKeer = naam && (zin.match(new RegExp(naam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')) || []).length >= 2;
    const splitsen = soorten.length === 2 && (!naam || tweeKeer);
    if (soorten.length === 2 && !splitsen) {
      meld(twijfel, 'advantage', zin, 'twee soorten worp, maar de bepaling hoort maar bij één');
      continue;
    }
    for (const w of (splitsen ? soorten : [waarop])) {
      zet({ soort: 'advantage', waarop: w, ...(naam ? { naam } : {}), ...(mits ? { mits: mits.trim() } : {}) }, zin);
    }
  }

  // ── Taal ────────────────────────────────────────────────────────────────
  for (const zin of zinnenVan(t, /[^.]*\blanguage[^.]*\./gi)) {
    if (heeft('taal')) break;
    // "Common and one other language that you and your DM agree is
    // appropriate" is de standaardzin van bijna elk species: één vaste taal en
    // één die de speler kiest. Dat laatste is een Option, geen benefit — en
    // dat is een keuze die de DM maakt, niet dit script.
    if (KEUZE.test(zin) || /one (?:other|additional|more) language|a language\b/i.test(zin)) {
      meld(vrijeVorm, 'taal', zin, 'één vaste taal plus een keuze — de keuze hoort een Option te zijn');
      continue;
    }
    meld(twijfel, 'taal', zin, 'niet eenduidig welke taal');
  }
}

const toon = (titel, lijst) => {
  if (!lijst.length) return;
  console.log(`\n── ${titel} (${lijst.length}) ──`);
  for (const x of lijst) console.log(`  ${x.waar} — ${x.naam}\n     ${x.soort}: ${x.reden}\n     "${x.zin.slice(0, 150)}"`);
};

if (!alleenLijst) {
  console.log(`── Toegevoegd (${toegevoegd.length}) ──`);
  for (const x of toegevoegd) console.log(`  ${x.waar} — ${x.naam}: ${JSON.stringify(x.regel)}`);
}
toon('Vrije vorm — hoort een Option te zijn', vrijeVorm);
toon('Twijfel — met de hand nakijken', twijfel);

console.log(`\n${toegevoegd.length} toegevoegd · ${vrijeVorm.length} vrije vorm · ${twijfel.length} twijfel`);
if (alleenLijst) process.exit(0);
if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }
if (!toegevoegd.length) { console.log('Niets te doen.'); process.exit(0); }
const stempel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-afleiden.${stempel}.json`));
fs.writeFileSync(PAD, JSON.stringify(prog, null, 2));
console.log(`\nGeschreven: ${toegevoegd.length} benefits. Kopie ernaast gezet.`);
