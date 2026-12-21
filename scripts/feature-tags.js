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
// **De class-bronnen komen uit dezelfde vocabulaire.** Welke features aan de
// motor van hun class haken staat niet in een benefit maar in hun tekst: "while
// you're Raging", "expend a use of your Bardic Inspiration". Eén lijst, in
// geeft.js, zodat de editor en dit script hetzelfde bedoelen.
const BRONNEN = (() => {
  const blok = knip('export const KLASSE_BRONNEN = {', '\n};');
  const uit = {};
  for (const m of blok.matchAll(/^\s*'?([A-Za-z ]+?)'?:\s*\[([^\]]*)\]/gm)) {
    uit[m[1].trim()] = [...m[2].matchAll(/["']([^"']+)["']/g)].map(x => x[1]);
  }
  return uit;
})();
const NAAR_TAG = Object.fromEntries(
  [...knip('export const SOORT_NAAR_TAG = {', '\n};').matchAll(/(\w+):\s*'([a-z]+)'/g)].map(m => [m[1], m[2]]));
// **Een worp hangt af van wát hij doet**, niet van zijn soort: schade,
// genezing, Temporary HP of schadeverlaging. De oude vorm (het vinkje
// `heelt: true` zonder `wat`) telt mee, net als in `worpWatVan()`.
const WORP_TAG = Object.fromEntries(
  [...knip('export const WORP_NAAR_TAG = {', '\n};').matchAll(/(\w+):\s*'([a-z]+)'/g)].map(m => [m[1], m[2]]));
const worpTag = (d) => {
  const w = String(d.wat || '');
  if (WORP_TAG[w]) return WORP_TAG[w];
  return d.heelt ? WORP_TAG.heelt : WORP_TAG.schade;
};

// **Een lichaam-benefit hangt net zo aan zijn stand.** Hij vertaalde platweg
// naar `body`, en daarmee kwam de dubbeling met *Sleep* terug zodra dit script
// weer draaide — ook nadat de tekstzeef al versmald was. Gemeten: 22 van de 32
// standen gaan over slaap.
const LICHAAM_TAG = Object.fromEntries(
  [...knip('export const LICHAAM_NAAR_TAG = {', '\n};').matchAll(/(\w+):\s*'([a-z]+)'/g)].map(m => [m[1], m[2]]));
const lichaamTag = (d) => LICHAAM_TAG[String(d.wat || '')] || null;

// ── Tekens uit de tekst ──────────────────────────────────────────────────────
//
// De benefits dekken 600 van de 2085 features. De rest moest de DM zelf
// aantikken — en bij 1514 kaartjes is dat een avond werk. Een deel is af te
// leiden uit de beschrijving, en dat deel is hier gemeten en nagelezen.
//
// **Precisie boven dekking.** Een verkeerd teken is erger dan geen teken: het
// staat op het kaartje en niemand controleert het meer. Elke regel hieronder
// is op de echte teksten geprobeerd en met voorbeelden nagekeken; wat te vaak
// miszat is aangescherpt of geschrapt:
//
//   · *proficiency* ving eerst ook "...are recommended **if you have
//     proficiency** in them" (Expertise) — dat is een voorwaarde, geen gave.
//     Nu alleen "you gain proficiency".
//   · *healing* ving "a number of **Temporary Hit Points** equal to..." —
//     dat is thp, niet genezing. Nu alleen "regains ... Hit Points".
//   · *damage* ving "when you **take damage** from a creature" (Retaliation)
//     — een trigger, niet wat de feature doet. Nu alleen "deals ... damage".
//   · *spell* ving "you know the location of any **spell** or magic item"
//     (Magic Awareness). Nu moet de spreuknaam een hoofdletter hebben.
//
// Gemeten over Grisburgh: 285 van de 1514 krijgen zo minstens één teken. De
// rest blijft voor de DM — dat is de afspraak, de app rekent voor.
const UIT_TEKST = {
  advantage:  /\byou (?:have|gain) Advantage\b/i,
  resistance: /\byou (?:have|gain) Resistance to\b/i,
  sense:      /\byou (?:have|gain) (?:Darkvision|Blindsight|Truesight|Tremorsense)\b/i,
  language:   /\byou (?:can speak, read, and write|know|learn)[^.]{0,40}\blanguages?\b/i,
  speed:      /\byour Speed increases\b|\byou (?:have|gain) a (?:Climb|Swim|Fly|Burrow) Speed\b/i,
  proficiency:/\byou gain proficiency\b|\byou (?:also )?gain (?:proficiency|training)\b/i,
  ability:    /\bincrease (?:one|your) Ability Score\b/i,
  thp:        /\bTemporary Hit Points\b/i,
  healing:    /\bregains? [^.]{0,30}Hit Points\b/i,
  damage:     /\bdeals? (?:an )?(?:extra |additional )?\d*d?\d*[^.]{0,24}\bdamage\b/i,
  spell:      /\byou (?:always )?have [^.]{0,40}\bprepared\b|\byou (?:learn|know) the [A-Z][\w' ]{2,30} spell\b|\byou can cast (?:the )?\[\[|\byou can cast [A-Z][\w' ]{2,30}\b/,
  // **Body gaat over levensbehoeften, niet over slaap.** Hij dekte allebei, en
  // sinds *Sleep* een eigen teken heeft was dat dubbelop: gemeten droegen
  // **9 van de 10** Sleep-features óók Body, en op de kaart stonden dan twee
  // tekens die hetzelfde zeiden. De slaaptermen zijn eruit; wat erbij moest is
  // de formulering van *Everlasting*, die wél over voeding en lucht gaat maar
  // het anders zegt ("dehydration, malnutrition, or suffocation").
  // "hold your breath" hoort er ook bij: de benefitstand `ademinhouden`
  // vertaalt al naar body, en dan moet de tekst hetzelfde zeggen. Vier
  // features zeggen het alleen in woorden (*Unending Breath*, *Hold Breath*).
  body:       /\byou (?:don't|do not) need to (?:eat|breathe|drink)\b|\byou can breathe (?:air and water|underwater)\b|\b(?:dehydration|malnutrition|suffocation)\b|\bhold (?:your|its) breath\b|\brequire (?:food|air)\b/i,
  // **Initiative is een eigen vraag**: niet wat je krijgt maar wanneer je
  // begint. Bewust niet op het kale woord: "the item **shares your initiative
  // count**" gaat over een summon die meelift, niet over iets dat met de
  // volgorde doet. Vier van die vijf vielen zo af; *Thief's Reflexes* ("at
  // your normal Initiative") hoorde er juist wél bij en staat daarom apart.
  initiative: /\bAdvantage on Initiative\b|\byou roll Initiative\b|\bInitiative rolls?\b|\bto your Initiative\b|\bat your [\w ]{0,10}Initiative\b/i,
  // Op de hele term, want "Inspiration" alleen is ook Bardic Inspiration — en
  // die hoort bij Class Resource, niet hier.
  inspiration:/\bHeroic Inspiration\b/,
  // Vliegen en zwemmen staan los van *Speed*: aan tafel is een Fly Speed iets
  // heel anders dan tien voet erbij.
  fly:        /\b(?:Fly Speed|flying speed|you can fly\b|gain the ability to fly)/i,
  swim:       /\b(?:Swim Speed|swimming speed|you can breathe underwater)/i,
  climb:      /\b(?:Climb Speed|climbing speed)/i,
  jump:       /\b(?:jump distance|Long Jump|High Jump|your jump|you jump)/i,
  // *Trance* is de Elf-feature die slaap vervangt; hij heet er ook naar.
  sleep:      /\b(?:don't need to sleep|doesn't need to sleep|put you to sleep|magic can't put|Trance\b|instead of sleeping)/i,
  condition:  /\byou (?:can't|cannot) be (?:Frightened|Charmed|Poisoned|Blinded|Deafened|Paralyzed|Stunned)\b|\bimmune to the\b[^.]{0,30}\bcondition\b/i,
  // **De laatste zeven, en ze moesten alle zeven smaller.** Het kale woord
  // vangt namelijk net zo vaak het tegenovergestelde: *Rage* noemt
  // Concentration omdat hij hem **verbreekt**, *Storm Aura* noemt total cover
  // als uitzondering ("creatures with total cover are unaffected"), en
  // "Armor Class" staat ook gewoon als kopregel in een statblok. De zeef moet
  // dus zien dat de feature het ding **geeft of doet**. Gemeten vóór en ná:
  // 29→24, 34→18, 57→41, 33→19, 24→7, 15→14; AC bleef 11 nadat "base Armor
  // Class of 13 +" en "bonus to the creature's Armor Class" erbij kwamen.
  reroll:     /\b(?:you can reroll|can reroll|must reroll|reroll the die|reroll it|reroll that|reroll any|reroll the d20|roll (?:it|the die|that die) again)\b/i,
  opportunity:/\b(?:make an Opportunity Attack|Opportunity Attack against|provoke (?:an )?Opportunity Attack|don't provoke|doesn't provoke|can't make Opportunity Attacks|Opportunity Attacks against you)/i,
  teleport:   /\b(?:you teleport|can teleport|teleport (?:up to|to an|yourself|instead)|teleports? (?:up to|to a|to an)|magically teleport)/i,
  concentration:/\b(?:requires? Concentration|as if concentrating|Concentration, up to|concentrate on (?:it|this|the)|without (?:requiring )?Concentration|maintain Concentration|while concentrating on)/i,
  cover:      /\b(?:(?:have|has|gain|gains|grants?|provides?|give[sn]?) (?:them |you |it )?(?:Half|Three-Quarters|Total) Cover|treated as if (?:you|it) had [^.]{0,20}Cover|benefit from (?:Half|Three-Quarters|Total) Cover)/i,
  critical:   /\b(?:score (?:a|an) Critical Hit|Critical Hit (?:against|on)|scoring a Critical Hit|Critical Hit,? you|deal(?:s)? (?:an )?extra [^.]{0,30}Critical Hit)/i,
  // **Give Disadvantage: alleen wat jij een ánder aandoet.** Het woord staat
  // in 69 features, maar in drie betekenissen die aan tafel niets met elkaar
  // te maken hebben: jij geeft het (48), jij hébt het zelf (5) en jij hebt het
  // juist níét (3). Die laatste twee horen hier niet — "you don't have
  // Disadvantage" is winst, geen wapen.
  //
  // **Anders dan bij `size` is de uitsluiting hier geen dode code**, en dat is
  // nagemeten: 48 mét, 57 zónder. De negen die erbij komen zijn stuk voor stuk
  // het tegendeel — *Aspect of the Beast* ("dim light **doesn't impose**
  // disadvantage"), *Sneak Attack*, *Rakish Audacity*, *Brutal Strike*
  // ("mustn't have Disadvantage"). Vandaar dat hij als enige zeef in twee
  // stappen werkt: eerst het tegendeel wegknippen, dan pas zoeken.
  disadvantage: {
    niet: /\b(?:don't have Disadvantage|doesn't have Disadvantage|doesn't impose disadvantage|don't impose disadvantage|ignore[s]? Disadvantage|without Disadvantage|no longer have Disadvantage|negate[s]? Disadvantage|mustn't have Disadvantage)/gi,
    re: /(?:(?:has|have|gains?|suffers?) Disadvantage[^.]{0,70}against|impose[s]? Disadvantage|give[s]? (?:one )?(?:target|creature|it|them)[^.]{0,30}Disadvantage|(?:target|creature|enemy|enemies|it|they|other creatures)[^.]{0,30}(?:has|have) Disadvantage|Disadvantage on (?:its|their|the target's)|or (?:have|has) Disadvantage on)/i,
  },
  // **Grapple & Push: wat je een ander aandoet zonder hem te raken.** Zeven
  // features grappelen, achttien duwen; samen 25. Bewust één teken, want aan
  // tafel is het één mededeling. Niet op het kale "push": "push your limits"
  // en "pushed to the ground" zijn iets anders — er moet een doelwit en een
  // afstand bij staan, of het woord Shove.
  grapple:    /\b(?:Grappled condition|you can Grapple|grapple (?:the|a|it|that)|push(?:es)? (?:it|the target|them|the creature|that creature)[^.]{0,20}(?:up to )?\d+ feet|pushed up to \d+ feet|\bShove\b)/i,
  // **Size: alleen wat jóúw maat raakt.** Op het kale woord zijn het er 79, en
  // daar zit zes keer **Medium armor** in (armour training, geen grootte),
  // plus "die size" en de maat van een voorwerp dat je maakt. Die ruis vangen
  // we **niet** met een uitsluiting maar door de zeef zelf smal te houden:
  // nagemeten geeft hij met en zonder uitsluitlijst exact 31, dus zo'n lijst
  // zou dode code zijn die suggereert dat ze nodig is.
  // Bewust niet: een doelwit dat "Large or smaller" moet zijn (25 features) —
  // dat is een voorwaarde, geen eigenschap, en wat overal staat is geen nieuws.
  size:       /\b(?:size (?:category|increases|becomes|changes)|(?:your|its|his|her|their) size (?:is|becomes|can increase|increases|changes)|change (?:your|its) size|counts? as (?:one size|a size|being one size)|one size (?:larger|smaller)|a size larger than you|your size or smaller|size is larger than yours|become[s]? (?:Large|Huge)\b|grows? to (?:Large|Huge|Small|Tiny)|same size as you|changes in size|doesn't change size)/i,
  // Niet op het kale "Armor Class": dat staat ook als kopregel in een
  // statblok dat een feature meelevert (*Circle Forms* draagt "***Armor
  // Class***" en hoort hier niet).
  ac:         /\b(?:base Armor Class|bonus to (?:your|the|that|its) [^.]{0,30}Armor Class|Armor Class (?:equals|increases|becomes)|\+\s?\d+ bonus to [^.]{0,20}Armor Class)/i,
};

const arr = (x) => (Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.values(x) : []));
// **`keuze` staat in twee vormen in de data**: als los object bij één keuze en
// als lijst bij meer. `arr()` erop loslaten geeft bij een object zijn *waarden*
// terug ('variant', 1, [...]) en dus nul varianten — zo telde een eerste
// meting 1 feature waar er 19 waren. Vandaar een eigen lezer.
const keuzes = (k) => (!k ? [] : (Array.isArray(k) ? k : [k]));

const HERZIE   = args.includes('--herzie');
// Een losse vlag, want dit is een lezing van proza: je draait hem één keer en
// kijkt het na. `--herzie` gaat over de vocabulaire, dit over de tekst.
const UITTEKST = args.includes('--uittekst');
const perTekst = {};
let features = 0, metBenefits = 0, gezet = 0, alEigen = 0, tagsTotaal = 0, uitTekst = 0;
const onbekend = new Map();
const perTag = {};

function doe(f, klasse) {
  if (!f || typeof f !== 'object') return;
  features++;
  // **Ook de benefits binnen een vorm.** Bij 19 features hangen ze niet aan de
  // feature zelf maar aan de vormen van zijn Option — Totem Spirit geeft zijn
  // resistance via *Bear*, niet rechtstreeks. Samen 103 benefits, en zonder
  // deze lus zei zo'n kaartje niets terwijl er genoeg over bekend is.
  // **Raakt hij de eigen bron van zijn class?** Dat staat in de tekst en niet
  // in een benefit. De feature die de bron zélf ís telt niet mee: die heet er
  // ook naar, en "Rage draagt de tag Rage" zegt niets.
  const bronWoorden = BRONNEN[klasse] || [];
  const raaktBron = bronWoorden.length
    && !bronWoorden.some(w => f.name === w)
    && bronWoorden.some(w => String(f.desc || '').includes(w));

  const benefits = [
    ...arr(f.geeft).filter(Boolean),
    ...keuzes(f.keuze).flatMap(k => (Array.isArray(k?.varianten) ? k.varianten : [])
      .flatMap(v => (Array.isArray(v?.geeft) ? v.geeft : []))).filter(Boolean),
  ];
  if (!benefits.length && !raaktBron && !UITTEKST) return;
  if (benefits.length) metBenefits++;
  // **Handwerk wint, altijd** — behalve bij `--herzie`, en dat is dan ook een
  // aparte vlag: die herleidt alles opnieuw en overschrijft wat er staat. Je
  // draait hem als de vocabulaire zelf verandert (een tag erbij, een tag
  // eruit), niet als gewone herhaling.
  // **Een tekstronde vult aan.** De wacht hieronder beschermt het handwerk van
  // de DM tegen de gewone ronde, en dat hoort zo. Maar bij `--uittekst` gaat
  // het om een teken dat er nog níét is — en dan is overslaan juist fout:
  // *Feral Instinct* draagt al *advantage* en moet er *initiative* bij.
  // Gemeten toen Initiative erbij kwam: 13 features konden het krijgen en 18
  // werden overgeslagen omdat ze toevallig al iets anders droegen.
  //
  // Dus: aanvullen, nooit weghalen. Wat de DM zelf aantikte blijft staan.
  const alTags = Array.isArray(f.tags) ? f.tags.filter(Boolean) : [];
  if (!HERZIE && !UITTEKST && alTags.length) { alEigen++; return; }

  const uit = new Set(UITTEKST ? alTags : []);
  if (raaktBron) { uit.add('resource'); uitTekst++; }
  // **En wat de beschrijving zegt.** Alleen met `--uittekst`, want dit is een
  // lezing en geen gegeven: hij hoort één keer te draaien en daarna door de
  // DM nagekeken te worden.
  if (UITTEKST) {
    const t = String(f.desc || '');
    for (const [tag, zeef] of Object.entries(UIT_TEKST)) {
      // Een zeef is meestal één regex. Draagt hij een `niet`, dan wordt dat
      // eerst uit de tekst geknipt — zie `disadvantage` hierboven voor waarom
      // dat één keer nodig was en waarom het geen standaard is.
      const re = zeef instanceof RegExp ? zeef : zeef.re;
      const bron = zeef instanceof RegExp ? t : t.replace(zeef.niet, ' ');
      if (re.test(bron)) { uit.add(tag); perTekst[tag] = (perTekst[tag] || 0) + 1; }
    }
  }
  for (const d of benefits) {
    const soort = String(d.soort || '');
    if (soort === 'tekst') continue;          // een zin is geen teken
    const tag = soort === 'worp' ? worpTag(d) : soort === 'lichaam' ? lichaamTag(d) : NAAR_TAG[soort];
    if (!tag) { onbekend.set(soort, (onbekend.get(soort) || 0) + 1); continue; }
    uit.add(tag);
  }
  // **Leeg is bij een herziening ook een uitkomst.** Haalt de vocabulaire een
  // tag weg (zoals `uses`), dan levert deze feature niets meer op — en dan
  // hoort wat er stond eráf, niet te blijven staan. Zonder deze regel hielden
  // 99 features hun oude teken na de herziening; zo werd het ook gemeten.
  if (!uit.size) { if (HERZIE && Array.isArray(f.tags)) f._nieuweTags = []; return; }
  const lijst = VOLGORDE.filter(v => uit.has(v));
  // Niets veranderd? Dan is er niets te melden ook.
  if (UITTEKST && lijst.length === alTags.length && lijst.every(v => alTags.includes(v))) { alEigen++; return; }
  f._nieuweTags = lijst;
  gezet++; tagsTotaal += lijst.length;
  for (const v of lijst) perTag[v] = (perTag[v] || 0) + 1;
}

const prog = JSON.parse(fs.readFileSync(PAD, 'utf8'));
const scan = (obj, metKlasse) => {
  for (const [naam, def] of Object.entries(obj || {})) {
    const k = metKlasse ? naam : '';
    for (const l of Object.values(def.levels || {})) for (const f of arr(l)) doe(f, k);
    // Een subclass erft de bron van zijn class: Path of the Totem Warrior
    // raakt Rage, al heet de class daar niet meer zo.
    for (const s of Object.values(def.subclasses || {})) for (const l of Object.values(s.levels || {})) for (const f of arr(l)) doe(f, k);
  }
};
scan(prog.classes, true); scan(prog.species, false); scan(prog.backgrounds, false);
for (const soort of Object.keys(prog.feats || {})) for (const f of arr(prog.feats[soort])) doe(f, '');

console.log(`${campagne}: ${features} features, ${metBenefits} met benefits`);
console.log(`  krijgen tags: ${gezet} (${tagsTotaal} tekens, gemiddeld ${(tagsTotaal / (gezet || 1)).toFixed(1)} per feature)`);
console.log(`  waarvan uit de tekst (Class Resource): ${uitTekst}`);
if (UITTEKST) console.log(`  uit de beschrijving: ${Object.entries(perTekst).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
console.log(`  hadden er al eigen: ${alEigen}${HERZIE ? ' (genegeerd: --herzie)' : ''}`);
console.log(`  nog zonder: ${features - gezet - alEigen}  — die tikt de DM zelf aan`);
if (onbekend.size) console.log(`  soorten zonder vertaling: ${[...onbekend].map(([k, v]) => `${k} ${v}`).join(' · ')}`);
console.log('\nper teken:');
for (const v of VOLGORDE) if (perTag[v]) console.log(`  ${v.padEnd(12)} ${String(perTag[v]).padStart(4)}`);

if (!schrijf) { console.log('\nProefronde — draai opnieuw met --schrijf.'); process.exit(0); }

const stempel = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '').slice(0, 14);
fs.copyFileSync(PAD, PAD.replace(/\.json$/, `.voor-tags.${stempel}.json`));
const zet = (f) => {
  if (!f?._nieuweTags) return;
  if (f._nieuweTags.length) f.tags = f._nieuweTags; else delete f.tags;
  delete f._nieuweTags;
};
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
