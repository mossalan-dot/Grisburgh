// ── Een personage in wording ─────────────────────────────────────────────────
// Een speler kon zijn blad al bijwerken, maar het kaartje zelf aanmaken was
// `requireDM`. Een nieuwe speler stond dus niet in de inloglijst en kwam
// nergens binnen; de DM moest eerst, midden in een sessie, een leeg kaartje
// maken terwijl de rest wachtte.
//
// **Een concept is geen kaartje.** Dat is de kern van dit bestand. Een half
// personage dat als entity in de wereld staat moet je op twintig plekken
// wegfilteren — uit de partylijst, het gevecht, de lootverdeling, het
// tafelscherm, de sheets — en elke plek die je vergeet is een fout die pas aan
// tafel opvalt. Een concept staat daarom los in `dm-state.conceptPersonages`.
// Pas als de DM het gunt ontstaan het kaartje, het profiel, de beurs en de
// boedel, in één keer en compleet.
//
// Hier staat alleen wat er van het concept te berekenen valt. De routes en het
// schrijven staan in `routes/api.js`, bij de andere verzoeken.
const SC = require('./spellcasting');
const fs   = require('fs');
const path = require('path');

const BRONNEN = path.join(__dirname, '..', 'bronnen');
const _lees = (naam) => {
  try { return JSON.parse(fs.readFileSync(path.join(BRONNEN, `${naam}.json`), 'utf8')); }
  catch { return {}; }
};

// De twee lijsten waar een keuzeblok uit put als hij zijn opties niet zelf
// opsomt. Lui lezen hoeft niet: samen zijn ze een paar kilobyte, en elke
// aanroep van `keuzeOpties` zou ze anders opnieuw van schijf halen.
const _KLASSE_BASIS = _lees('klasse-basis');
const _TALEN        = _lees('talen');

// ── De vier manieren om abilities te bepalen ─────────────────────────────────
// De DM zet aan welke er aan zijn tafel mogen. Niet omdat de app een mening
// heeft, maar omdat "hoe doen we de scores" een afspraak is die je één keer
// maakt en niet elke keer opnieuw wilt uitleggen.
const METHODES = {
  array:    { label: 'Standaardreeks', hint: 'De zes vaste getallen 15, 14, 13, 12, 10, 8 over je abilities verdelen.' },
  pointbuy: { label: 'Point buy',      hint: '27 punten te besteden; alles begint op 8 en hoger kopen kost meer.' },
  rollen:   { label: 'Rollen',         hint: 'Zes keer 4d6, de laagste valt af. Wat je rolt, dat is het.' },
  vrij:     { label: 'Vrij intikken',  hint: 'Zes vakjes. Voor een personage dat elders is gemaakt.' },
};
const STANDAARDREEKS = [15, 14, 13, 12, 10, 8];
// De kosttabel van de PHB. 8 is gratis; boven de 13 wordt elke stap duurder.
const PUNTEN = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
const PUNTEN_BUDGET = 27;
const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const AB_NAAM = {
  str: 'Strength', dex: 'Dexterity', con: 'Constitution',
  int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma',
};

// De achttien skills en bij welke ability ze horen. De client had deze lijst
// al; de server heeft hem nu ook nodig, om uit een background-zin ("History
// and Intimidation") de skills te vissen die echt bestaan.
const SKILLS = {
  Acrobatics: 'dex', 'Animal Handling': 'wis', Arcana: 'int', Athletics: 'str',
  Deception: 'cha', History: 'int', Insight: 'wis', Intimidation: 'cha',
  Investigation: 'int', Medicine: 'wis', Nature: 'int', Perception: 'wis',
  Performance: 'cha', Persuasion: 'cha', Religion: 'int', 'Sleight of Hand': 'dex',
  Stealth: 'dex', Survival: 'wis',
};

// De instellingen van deze campagne, met de standaarden erin. Ontbreekt het
// blok, dan staat alles aan behalve een beginlevel boven 1: dat is een
// beslissing van de DM en niet iets waar je stilzwijgend in rolt.
//
// `rerolls` is hoe vaak een speler de héle set opnieuw mag werpen. Standaard
// nul: "wat je rolt, dat is het" stond al in de uitleg van de methode, en een
// ontbrekende sleutel hoort het gedrag te beschrijven dat er al was.
function instellingen(meta) {
  const i = meta?.personageMaken || {};
  const methodes = Array.isArray(i.methodes) && i.methodes.length
    ? i.methodes.filter(m => METHODES[m]) : Object.keys(METHODES);
  return {
    aan:          i.aan !== false,
    methodes,
    maxLevel:     Math.max(1, Math.min(20, parseInt(i.maxLevel) || 1)),
    trinketTafel: String(i.trinketTafel || ''),
    rerolls:      Math.max(0, Math.min(10, parseInt(i.rerolls) || 0)),
    // **Uit welke boeken mag je kiezen?** Een lege lijst betekent: alles wat
    // de campagne heeft. Dat is de standaard, en hij beschrijft het gedrag van
    // vóór deze instelling — wie niets kiest merkt er niets van. Staat er wél
    // iets, dan valt alles buiten die lijst weg uit de maker; wat géén boek
    // draagt blijft altijd staan, want dat is eigen werk van de campagne.
    boeken:       Array.isArray(i.boeken) ? i.boeken.map(String).filter(Boolean) : [],
    // Mogen kwaadaardige alignments gekozen worden? Aan de ene tafel is dat
    // een personage, aan de andere een probleem; dus vraagt de app het.
    kwaadAan:     i.kwaadAan === true,
  };
}

// De negen alignments, in de volgorde van het boek. **Unaligned staat er niet
// bij**: dat is wat een beest of een construct is — iets zonder moreel kompas
// — en niet iets wat iemand kiest voor een personage dat hij gaat spelen. Op
// een kaartje in het archief kan het wél (daar staan ook wezens), dus de lijst
// in `volken-klassen.json` houdt hem; dit is de lijst voor de maker.
//
// Welke kwaadaardig zijn staat hier en niet in een regex op het woord "Evil":
// dan is het één lijst om na te lopen.
const ALIGNMENTS = ['Lawful Good', 'Neutral Good', 'Chaotic Good',
  'Lawful Neutral', 'True Neutral', 'Chaotic Neutral',
  'Lawful Evil', 'Neutral Evil', 'Chaotic Evil'];
const KWAAD = new Set(['Lawful Evil', 'Neutral Evil', 'Chaotic Evil']);

function alignmentsVoor(inst) {
  return ALIGNMENTS.filter(a => inst?.kwaadAan || !KWAAD.has(a));
}

// Hoort dit boek bij wat de DM toestaat? Zonder lijst mag alles; zonder boek
// ook — dat is dan eigen werk van de campagne en geen uitgave.
function boekMag(boek, inst) {
  const lijst = inst?.boeken || [];
  if (!lijst.length) return true;
  const b = String(boek || '').trim();
  return !b || lijst.includes(b);
}

// ── Rollen ───────────────────────────────────────────────────────────────────
// Op de server, want een maximum aantal herkansingen betekent niets als de
// browser zelf gooit: herladen is dan een gratis reroll. Elke worp onthoudt
// zijn vier stenen, zodat het scherm kan laten zien welke er afviel.
function rolSet() {
  return Array.from({ length: 6 }, () => {
    const stenen = [0, 0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6));
    const gesorteerd = [...stenen].sort((a, b) => b - a);
    return { totaal: gesorteerd[0] + gesorteerd[1] + gesorteerd[2], stenen };
  }).sort((a, b) => b.totaal - a.totaal);
}

const abMod = (score) => Math.floor(((parseInt(score) || 10) - 10) / 2);
const teken = (n) => (n >= 0 ? `+${n}` : `${n}`);
const profBonusVoor = (level) => 2 + Math.floor((Math.max(1, Math.min(20, level)) - 1) / 4);

// ── Wat de background geeft ──────────────────────────────────────────────────
// `backgrounds-2024.json` zet het als vier regels tekst op level 1: welke drie
// abilities, welke feat, welke twee skills, welk gereedschap. Dat is precies
// wat 2024 vraagt, dus we lezen het uit in plaats van het ergens anders nog
// eens op te schrijven.
//
// **De campagne gaat voor.** Een campagne met een eigen `progression.json`
// heeft daar haar eigen backgrounds in staan (Grisburgh: 124, waarvan een
// handvol door de DM bijgeschaafd), en die horen hier te verschijnen — niet de
// meegeleverde lijst eronder.
//
// **De bron schrijft dit niet overal hetzelfde.** Gemeten over alle 124:
//  - skills als "Insight, Religion", als "History and Intimidation" én als
//    "History, choose one: Arcana, Nature, Religion";
//  - het gereedschap onder "Tool Proficiency" óf "Tool Proficiencies", soms een
//    keuze ("Choose one kind of Artisan's Tools");
//  - 56 oudere backgrounds zonder Ability Scores en 45 zonder Feat — die hebben
//    in plaats daarvan één eigen **Feature** met een naam.
// Splitsen op komma's alleen maakte van "History and Intimidation" één skill
// die niet bestaat.
const _BG_VAST = new Set(['ability scores', 'feat', 'skill proficiencies', 'skill proficiency',
  'tool proficiencies', 'tool proficiency', 'languages', 'language', 'equipment']);

// Wat de campagne zelf heeft wint — maar een lege houder (de DM nam hem over
// en vulde hem nog niet) is geen "eigen versie", en dan valt de meegeleverde
// eronder in. Anders stond Agent of the Ninth Quill in Grisburgh zonder skills
// en zonder uitrusting in de maker.
function _bgRegels(naam, prog) {
  const regels = (bg) => (Array.isArray(bg?.levels?.['1']) ? bg.levels['1'] : []);
  const eigen = regels(prog?.backgrounds?.[naam]);
  return eigen.length ? eigen : regels(_lees('backgrounds-2024')[naam]);
}

// Komma's binnen haakjes horen bij het ding zelf: "Book (prayers, hymns)".
function _splitsBuitenHaakjes(s, scheider = /,/) {
  const uit = [];
  let diepte = 0, nu = '';
  for (const t of String(s || '')) {
    if (t === '(') diepte++;
    if (t === ')') diepte = Math.max(0, diepte - 1);
    if (diepte === 0 && scheider.test(t)) { uit.push(nu); nu = ''; continue; }
    nu += t;
  }
  uit.push(nu);
  return uit.map(x => x.trim()).filter(Boolean);
}

// Een zin met namen → de namen die echt een skill zijn. "and" telt als komma.
function _skillsUit(zin) {
  return _splitsBuitenHaakjes(String(zin || '').replace(/\s+and\s+/gi, ', '))
    .map(x => Object.keys(SKILLS).find(s => s.toLowerCase() === x.toLowerCase()))
    .filter(Boolean);
}

function backgroundDelen(naam, prog) {
  const regels = _bgRegels(naam, prog);
  const vind = (...namen) => regels.find(r => namen.includes(String(r.name || '').toLowerCase()))?.desc || '';
  const abilities = _splitsBuitenHaakjes(vind('ability scores').replace(/\s+and\s+/gi, ', '))
    .map(n => ABILITIES.find(a => AB_NAAM[a].toLowerCase() === n.toLowerCase()))
    .filter(Boolean);
  // "History, choose one: Arcana, Nature, Religion": vóór de dubbele punt staat
  // wat je krijgt, erna waaruit je er één kiest.
  const skillZin = vind('skill proficiencies', 'skill proficiency');
  const keuze = skillZin.match(/choose\s+(one|two|\d+)\s*(?:from)?\s*:?\s*(.*)$/i);
  const skills = _skillsUit(keuze ? skillZin.slice(0, keuze.index).replace(/,\s*$/, '') : skillZin);
  const skillKeuze = keuze ? {
    aantal: { one: 1, two: 2 }[keuze[1].toLowerCase()] || parseInt(keuze[1]) || 1,
    uit: _skillsUit(keuze[2]).filter(s => !skills.includes(s)),
  } : null;
  const tool = vind('tool proficiencies', 'tool proficiency');
  const feature = regels.find(r => !_BG_VAST.has(String(r.name || '').toLowerCase()) && r.name);
  return {
    abilities,
    feat:  vind('feat'),
    skills,
    skillKeuze: skillKeuze?.uit?.length ? skillKeuze : null,
    tool,
    // "Choose one kind of Gaming Set", "any 1 artisan's tools": dan schrijft de
    // speler zelf op welke het wordt.
    toolKeuze: /\b(choose|any)\b/i.test(tool),
    talen: vind('languages', 'language'),
    feature: feature ? feature.name : '',
    uitrusting: vind('equipment'),
  };
}

// ── Wat je meekrijgt ─────────────────────────────────────────────────────────
// De Equipment-regel van een background is er een van twee: een stapel spullen
// met wat geld, of alleen geld. Hij staat als zin in de bron ("Choose A or B:
// (A) …, 8 GP; or (B) 50 GP"), want zo staat hij in het boek. Hier wordt het
// twee keuzes met een lijst en een bedrag, zodat de wizard er knoppen van kan
// maken en het gunnen er spullen van kan maken.
//
// De oudere backgrounds hebben geen keuze maar één lijst, en hun geld zit in
// een buideltje: "…, Pouch containing 10 GP". Dat wordt één optie A.
function uitrustingOpties(backgroundNaam, prog) {
  const zin = backgroundDelen(backgroundNaam, prog).uitrusting;
  if (!zin) return [];
  const leesDeel = (sleutel, deel) => {
    let goud = 0;
    const spullen = [];
    for (const stuk of _splitsBuitenHaakjes(deel)) {
      const geld = stuk.match(/^(?:or\s+)?(?:(?:a\s+)?pouch containing\s+)?(\d+)\s*GP$/i);
      if (geld) { goud += parseInt(geld[1]); continue; }
      spullen.push(stuk.replace(/^or\s+/i, '').trim());
    }
    return { sleutel, spullen, goud };
  };
  const a = zin.match(/\(A\)([^;]*)/);
  if (!a) return [leesDeel('A', zin.replace(/^choose[^:]*:\s*/i, ''))];
  const uit = [leesDeel('A', a[1])];
  const b = zin.match(/\(B\)(.*)$/);
  if (b) uit.push(leesDeel('B', b[1]));
  return uit;
}

// ── Feats ────────────────────────────────────────────────────────────────────
// Welke feats kent deze campagne, en wat voor soort zijn het? De soort staat
// niet als veld in de data maar als kop boven de tekst ("_General Feat
// (Prerequisite: Level 4+)_"), en bij een campagne zonder eigen lijst zijn het
// kale namen. Een feat zonder kop telt als General: dat is de soort die je op
// een ASI-level mag kiezen, en een onbekende feat die je niet kúnt kiezen is
// erger dan één waar de DM een vraag bij stelt.
function featLijst(prog) {
  const seed = _lees('feats-2024');
  const lees = (lijst, standaard) => (Array.isArray(lijst) && lijst.length ? lijst : [])
    .map(f => (typeof f === 'string' ? { name: f, desc: '' } : f))
    .filter(f => f?.name && f.name !== 'Ability Score Improvement')
    .map(f => {
      // **De categorie staat er tegenwoordig gewoon op.** Hij werd afgeleid uit
      // een kop boven de tekst ("_General Feat (Prerequisite: Level 4+)_"),
      // en dat was een noodgreep: in Grisburgh draagt **geen enkele** van de
      // 241 feats zo'n kop, dus heette daar alles "general". Sinds de
      // meegeleverde lijst uit een nagelopen campagne komt is er een veld
      // `categorie`, en dat wint. De kop blijft de terugval voor oudere data.
      const kop = String(f.desc || '').match(/^_([^_]+)_/)?.[1] || '';
      const cat = String(f.categorie || kop);
      // Dragonmark en Dark Gift horen bij het **maken** van een personage, niet
      // bij een ASI. Zie MOMENT_BIJ_CATEGORIE in public/js/eisen.js: dat is de
      // plek waar staat waar elke categorie vandaan komt.
      const soort = /^origin/i.test(cat) ? 'origin'
        : /^fighting style/i.test(cat) ? 'fighting'
        : /^epic boon/i.test(cat) ? 'boon'
        : /^(dragonmark|dark gift)/i.test(cat) ? 'start' : standaard;
      const pre = kop.match(/Prerequisite:\s*([^)]*)\)?/i)?.[1] || '';
      // Het boek erbij: zonder dat kan de maker niet weglaten wat deze tafel
      // niet speelt. Op een feat heet de vindplaats `bron` — `boek` is daar
      // de naam van de houder, en dat is bij een feat niets.
      return { naam: f.name, soort, boek: String(f.bron || ''),
               vereist: [pre, f.vereist].filter(Boolean).join(' · ') };
    });
  const general = lees(prog?.feats?.general, 'general');
  const epic    = lees(prog?.feats?.epic, 'boon');
  return [
    ...(general.length ? general : lees(seed.general, 'general')),
    ...(epic.length ? epic : lees(seed.epic, 'boon')),
  ];
}

// ── Groei: de keuzes die je onderweg had gemaakt ────────────────────────────
// Wie op level 6 begint heeft al een Ability Score Improvement achter de rug.
// Die keuze hoort in de maker, niet doorgeschoven naar een level-up die nooit
// komt. **Dezelfde regel als de tijdlijn** (`_featuresForLevel` in
// render-progressie.js): een ASI waar de class er zelf een heeft óf waar
// `gedeeld.asiLevels` er een zet, een Epic Boon op `epicBoonLevel`. En dezelfde
// sleutel (`Klasse|level|Ability Score Improvement`), anders kies je hier iets
// dat de tijdlijn straks nergens kan neerleggen.
function groeiSlots(concept, prog) {
  const c = concept || {};
  const level = Math.max(1, Math.min(20, parseInt(c.level) || 1));
  const tweede = String(c.multiKlasse || '').trim();
  const tweedeLevel = tweede ? Math.max(0, Math.min(level - 1, parseInt(c.multiKlasseLevel) || 0)) : 0;
  const g = prog?.gedeeld || {};
  const asiLv = Array.isArray(g.asiLevels) ? g.asiLevels.map(Number) : [4, 8, 12, 16];
  const epicLv = parseInt(g.epicBoonLevel) || 19;
  const uit = [];
  for (const [klasse, lv] of [[c.klasse, level - tweedeLevel], [tweede, tweedeLevel]]) {
    if (!klasse || lv < 1) continue;
    const data = prog?.classes?.[klasse] || {};
    for (let l = 1; l <= lv; l++) {
      const namen = (data.levels?.[l] || []).map(f => String(f?.name || '').toLowerCase());
      if (namen.includes('ability score improvement') || asiLv.includes(l)) {
        uit.push({ klasse, level: l, soort: 'asi', sleutel: `${klasse}|${l}|Ability Score Improvement` });
      }
      if (namen.includes('epic boon') || l === epicLv) {
        uit.push({ klasse, level: l, soort: 'boon', sleutel: `${klasse}|${l}|Epic Boon` });
      }
    }
  }
  return uit;
}

// **Hoeveel magische voorwerpen je tegelijk kunt dragen.** De regel is drie;
// vier features verhogen dat getal en zeggen het alle vier als een totaal
// ("you can attune to up to five magic items"). Van twee features wint dus de
// hoogste — optellen zou van een Artificer van 18 een zeventien maken.
//
// Een benefit mag een eigen level dragen, en dat telt hier: wie Artificer 10
// is heeft Magic Item Adept wél en Advanced Artifice nog niet.
const ATTUNEMENT_STANDAARD = 3;

function attunementMax(concept, prog) {
  let max = ATTUNEMENT_STANDAARD;
  for (const g of wordtGegeven(concept, prog)) {
    for (const d of (g.geeft || [])) {
      if (d?.soort !== 'attunement') continue;
      const opLevel = parseInt(d.level, 10);
      if (opLevel >= 1 && opLevel > (g.bronLevel ?? g.level)) continue;
      const n = parseInt(d.bedrag, 10);
      if (Number.isFinite(n)) max = Math.max(max, n);
    }
  }
  return max;
}

// **Welke keuzes je features je laten maken.** Elke feature tot je beginlevel
// die een `keuze`-blok draagt levert hier één slot op, met dezelfde soort
// sleutel als `groeiSlots` — `Class|level|Naam` — zodat de Progressie-tijdlijn
// hem straks op dezelfde plek terugvindt.
//
// Wát er te kiezen valt staat op de feature en wordt hier niet afgeleid; zie
// `_keuzeUit` in routes/api.js en `scripts/feature-keuzes.js`.
// **Eén feature kan meer dan één keuze hebben.** Giant's Power geeft een taal
// én een cantrip. `keuze` is daarom een blok óf een lijst blokken; hier worden
// het losse slots.
//
// De sleutel van het eerste blok blijft precies wat hij was
// (`bron|level|naam`), zodat elke keuze die al gemaakt is blijft staan; het
// tweede en verdere krijgen er een nummer achter.
function _keuzeBlokken(k) {
  return (Array.isArray(k) ? k : [k]).filter(b => b?.soort);
}

// Wordt deze keuze al door `groeiSlots` uitgedeeld? Een ASI-kaartje zegt in
// zijn eigen tekst "of een feat naar keuze", en dat is precies wat het
// ASI-slot aanbiedt: +2 op één score, +1 op twee, of een feat. Zet de DM die
// feat er óók als Option bij — en dat hoort hij te kunnen, want op het kaartje
// wil je per level zien wat je mag — dan staat de vraag er twee keer, met twee
// sleutels voor één beslissing.
//
// Het ASI-slot wint, en niet omgekeerd: de twee ability-vormen zijn met een
// Option niet uit te drukken, dus die kant zou wél iets verliezen. De Option
// blijft dus staan en doet zijn werk op het kaartje en in de level-uptekst;
// alleen een tweede *slot* komt er niet van.
const _ASI_NAAM = /^(ability score improvement|epic boon)$/i;

function keuzeSlots(concept, prog) {
  const uit = [];
  const gekozen = concept?.keuzes || {};
  const groei = new Set(groeiSlots(concept, prog).map(s => `${s.klasse}|${s.level}`));
  for (const g of wordtGegeven(concept, prog)) {
    const blokken = _keuzeBlokken(g.keuze);
    blokken.forEach((k, i) => {
      // **Een keuze kan op een later level komen dan de feature zelf.**
      // Artificer Spellcasting leert een extra cantrip op 10 en op 14; zonder
      // deze regel stond dat slot er al op level 1 open.
      // `Math.max(1, …) || null` kán nooit null worden: een blok **zonder** eigen
      // level werd daardoor level 1 in plaats van het level van de feature zelf.
      // De tijdlijn zoekt een slot op naam én level, dus landde zo'n keuze
      // nergens: gemeten op 7 dec 2026 stonden er vijf op 1 terwijl hun feature
      // op 2, 3 en 9 staat — een Barbarian kon zijn Primal Knowledge-skills dus
      // niet kiezen. De sleutel zei het goede level al; alleen dit veld niet.
      const n = parseInt(k.level, 10);
      const opLevel = (n >= 1 && n <= 20) ? n : null;
      if (opLevel && opLevel > (g.bronLevel ?? g.level)) return;
      // Zie `_ASI_NAAM` hierboven: dit is de feat die het ASI-slot al aanbiedt.
      if (k.soort === 'feat' && _ASI_NAAM.test(g.naam)
          && groei.has(`${g.bron}|${opLevel || g.level}`)) return;
      const sleutel = `${g.bron}|${g.level}|${g.naam}${i ? `|${i + 1}` : ''}`;
      const rij = { sleutel, bron: g.bron, level: opLevel || g.level, naam: g.naam,
                    soort: g.soort, sub: g.sub, keuze: k, via: [g.naam] };
      // **Dezelfde keuze, drie keer groter.** Een Reanimator kiest op 5 één
      // *modification* uit twee, op 9 twee uit vijf, en op 14 drie. Dat zijn
      // niet drie keuzes maar één die meegroeit — en zo stond het er ook in:
      // dezelfde vormen twee keer ingetikt, met het risico dat ze uit elkaar
      // lopen zodra je er één bijstelt.
      //
      // Het **label** is de koppeling, precies zoals de naam van een teller
      // dat is bij Uses ("een latere feature die een bestaande teller
      // bijstelt draagt exact dezelfde naam"). Dezelfde naam én dezelfde
      // soort betekent: dit is die keuze, een trede verder. Het slot houdt de
      // **sleutel van de eerste** — wat de speler al koos blijft dus staan.
      const label = String(k.label || '').trim().toLowerCase();
      const eerder = label ? uit.find(r => !r.onder && r.keuze?.soort === k.soort
                                        && String(r.keuze?.label || '').trim().toLowerCase() === label) : null;
      if (eerder) { _keuzeSamenvoegen(eerder, k, g.naam); return; }
      uit.push(rij);
    });
  }
  // **De vervolgkeuzes pas ná het samenvoegen.** Welke vormen er zijn hangt af
  // van álle features die aan dit label bijdragen, en die zijn hierboven pas
  // allemaal gezien. Deed je het in dezelfde lus, dan kende de vorm die een
  // speler op level 9 koos zijn eigen vervolgvragen niet — die stond immers in
  // de lijst van de tweede feature.
  const metSub = [];
  for (const rij of uit) {
    metSub.push(rij);
    // **Een variant opent zijn eigen vervolgkeuzes.** Pas als je weet dát hij
    // Skill Versatility koos, bestaat er een slot voor die twee skills — en
    // kiest hij Drow Magic, dan bestaat dat slot niet. Dat is precies waarom
    // deze laag er is; zonder hem deelde de app allebei uit.
    if (rij.keuze?.soort !== 'variant') continue;
    // **Elke gekozen vorm**, niet alleen de eerste: zodra je er twee mag
    // kiezen (Macabre Modifications) horen ze allebei hun vervolgvragen te
    // krijgen.
    for (const naam of (gekozen[rij.sleutel] || [])) {
      const v = (rij.keuze.varianten || []).find(x => x.naam === naam);
      for (const [j, sub] of (v?.keuze || []).entries()) {
        metSub.push({
          sleutel: `${rij.sleutel}#${v.naam}#${j + 1}`,
          bron: rij.bron, level: rij.level, naam: rij.naam, soort: rij.soort, sub: rij.sub,
          keuze: sub, onder: rij.sleutel, variant: v.naam,
        });
      }
    }
  }
  return metSub;
}

// Wat een latere feature aan dezelfde keuze toevoegt. Het aantal groeit mee
// (de hoogste wint), de lijst wordt een vereniging — op naam, zodat een vorm
// die in allebei staat niet dubbel verschijnt — en een regel die de nieuwe
// feature meebrengt (wanneer je opnieuw kiest, wat het oplevert) wint, want
// die beschrijft de nieuwste stand.
function _keuzeSamenvoegen(rij, k, featureNaam) {
  const nu = rij.keuze;
  nu.aantal = Math.max(Number(nu.aantal) || 1, Number(k.aantal) || 1);
  const erbij = (oud, nieuw, sleutel) => {
    if (!Array.isArray(nieuw) || !nieuw.length) return oud;
    const uit = Array.isArray(oud) ? [...oud] : [];
    for (const x of nieuw) {
      const naam = sleutel ? x?.[sleutel] : x;
      if (!uit.some(y => (sleutel ? y?.[sleutel] : y) === naam)) uit.push(x);
    }
    return uit;
  };
  if (k.varianten) nu.varianten = erbij(nu.varianten, k.varianten, 'naam');
  if (Array.isArray(k.uit)) nu.uit = erbij(nu.uit, k.uit, null);
  for (const veld of ['terug', 'bijRust', 'geeft', 'toolGroep', 'spellNiveau', 'cast']) {
    if (k[veld] !== undefined && k[veld] !== '') nu[veld] = k[veld];
  }
  if (featureNaam && !rij.via.includes(featureNaam)) rij.via.push(featureNaam);
}

// Waaruit je mag kiezen bij zo'n slot. `uit: 'eigen'` betekent: uit de skills
// die je op dit moment al hebt — zo werkt Expertise, en dat hangt dus af van
// wat je verderop in de maker koos.
// `alleTools` komt van de aanroeper (`_gereedschapLijst()` in routes/api.js):
// die lijst wordt daar al ontdubbeld en van een soort voorzien, en hem hier
// nog eens afleiden zou een tweede waarheid opleveren.
// De dertien schadesoorten van de PHB. Staat ook in `public/js/geeft.js`, maar
// die is een browser-module; hier is dezelfde lijst nodig om een keuze uit
// schadesoorten te kunnen aanbieden.
const SCHADESOORTEN = ['Acid', 'Bludgeoning', 'Cold', 'Fire', 'Force', 'Lightning',
  'Necrotic', 'Piercing', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Thunder'];

// Hetzelfde verhaal voor de twee soorten proficiency die geen skill of tool
// zijn. Een harnas gaat altijd per categorie; bij een wapen kan het ook om één
// naam gaan. Ze staan in `public/js/geeft.js` als HARNASSEN, WAPEN_GROEPEN en
// WAPENS; dat is de bron. Dat deze drie lijsten gelijk blijven aan die daar
// wordt getoetst (*Eén lijst, twee modulesoorten* in tests/keuze-uitrusting.test.js)
// — een kopie die stil uit de pas loopt is precies hoe de condities ooit in
// drievoud stonden.
const HARNASSEN = ['Light', 'Medium', 'Heavy', 'Shields'];
const WAPEN_GROEPEN = ['Simple Weapons', 'Martial Weapons',
  'Simple Melee Weapons', 'Simple Ranged Weapons',
  'Martial Melee Weapons', 'Martial Ranged Weapons',
  'Firearms', 'Improvised Weapons'];
const WAPENS = ['Battleaxe', 'Blowgun', 'Club', 'Dagger', 'Dart', 'Flail',
  'Glaive', 'Greataxe', 'Greatclub', 'Greatsword', 'Halberd', 'Hand Crossbow',
  'Handaxe', 'Heavy Crossbow', 'Javelin', 'Lance', 'Light Crossbow',
  'Light Hammer', 'Longbow', 'Longsword', 'Mace', 'Maul', 'Morningstar',
  'Musket', 'Net', 'Pike', 'Pistol', 'Quarterstaff', 'Rapier', 'Scimitar',
  'Shortbow', 'Shortsword', 'Sickle', 'Sling', 'Spear', 'Trident', 'War Pick',
  'Warhammer', 'Whip'];
// Welk vakje op het blad hoort bij welke keuzesoort. Dezelfde afbeelding als
// BLADVELD.proficiency in geeft.js maakt voor een *benefit*; dit is de kant van
// de **keuze**.
const UITRUSTING_VELD = { tool: 'toolProfs', armor: 'armorProfs', weapon: 'weaponProfs' };
// Eén komma-regel uit wat de class meebrengt en wat er gekozen is. Ontdubbeld
// zonder op hoofdletters te letten: "Longsword" naast "longsword" op hetzelfde
// blad leest als een fout, en een class die een wapen al geeft hoort het niet
// twee keer te krijgen.
const _samen = (...delen) => {
  const uit = [];
  const gezien = new Set();
  for (const deel of delen) {
    for (const stuk of (Array.isArray(deel) ? deel : String(deel || '').split(','))) {
      const naam = String(stuk || '').trim();
      if (!naam || gezien.has(naam.toLowerCase())) continue;
      gezien.add(naam.toLowerCase()); uit.push(naam);
    }
  }
  return uit.join(', ');
};

// De groepsnaam zoals hij in het boek staat → het korte woord waarmee
// `_gereedschapLijst()` zijn soorten markeert.
const _TOOLGROEP = {
  "artisan's tools": 'ambacht',
  'gaming set': 'spel',
  'musical instrument': 'instrument',
};

// Hoe een vorm heet. Zonder naam beschrijft hij zichzelf uit wat hij laat
// kiezen — zelfde zin als de editor als placeholder toont.
function vormNaam(v) {
  if (v?.naam) return v.naam;
  const k = (v?.keuze || [])[0];
  if (!k?.soort) return 'Geen keuze';
  const n = Number(k.aantal) || 1;
  const woord = { skill: 'Skill', tool: 'Tool', language: 'Language', spell: 'Spell',
                  feat: 'Feat', ability: 'Ability Score', schade: 'Damage type' }[k.soort] || 'keuze';
  return `${n} ${woord}${n > 1 ? 's' : ''}${k.geeft ? ` ${k.geeft}` : ''}`;
}

function keuzeOpties(slot, concept, prog, { alleSkills = [], alleTools = [] } = {}) {
  const k = slot?.keuze || {};
  if (Array.isArray(k.uit)) return k.uit;
  if (k.uit === 'eigen') {
    const c = concept || {};
    const bg = c.background ? backgroundDelen(c.background, prog) : null;
    return [...new Set([
      ...(Array.isArray(c.skills) ? c.skills : []),
      ...(bg?.skills || []),
      ...(c.bgKeuze?.skills || []),
    ])];
  }
  // "uit de skills die deze class op level 1 aanbiedt" — Primal Knowledge en
  // Student of War zeggen dat allebei. Die lijst staat al in
  // `bronnen/klasse-basis.json`, dus hem hier overtypen zou een tweede
  // waarheid zijn die stil uit de pas loopt.
  if (k.uit === 'class') {
    const basis = _KLASSE_BASIS.klassen?.[slot.bron];
    if (basis?.skills?.length) return basis.skills;
    return alleSkills;
  }
  // **Een vorm hoeft geen naam te hebben.** Sinds elke vorm een volwaardige
  // Option-regel draagt beschrijft de app hem zelf ("1 Ability Score +2") —
  // zonder deze regel stond er een leeg knopje waar de speler op moest kiezen.
  if (k.soort === 'variant') return (k.varianten || []).map(vormNaam);
  if (k.soort === 'language') return _TALEN.talen?.map(t => t.naam) || [];
  // De dertien schadesoorten. Staat er een eigen lijst, dan is die al
  // hierboven teruggegeven ("Acid, Cold, Fire, Lightning, or Thunder").
  if (k.soort === 'schade') return [...SCHADESOORTEN];
  // **Welke soort feat.** Leeg = General: dat is wat je op een ASI mag nemen,
  // en het gewone geval. Een Human kiest juist een Origin feat.
  if (k.soort === 'feat') {
    const cats = Array.isArray(k.featCat) && k.featCat.length ? k.featCat : ['General'];
    const wil = new Set(cats.map(c => String(c).toLowerCase()));
    return featLijst(prog)
      .filter(f => wil.has(({ origin: 'origin', fighting: 'fighting style', boon: 'epic boon', start: '' }[f.soort] ?? 'general')
        || (f.soort === 'start' ? 'dragonmark' : '')))
      .map(f => f.naam);
  }
  if (k.soort === 'armor')  return [...HARNASSEN];
  if (k.soort === 'weapon') return [...WAPEN_GROEPEN, ...WAPENS];
  if (k.soort === 'tool') {
    // "one musical instrument of your choice", "one type of Artisan's Tools":
    // welk soort staat in `toolGroep` (de naam zoals hij in het boek heet) of,
    // bij oudere data, als kort woord in `uit`. Eén vertaling, want twee
    // manieren om hetzelfde te zeggen lopen uiteen.
    const soort = _TOOLGROEP[String(k.toolGroep || '').toLowerCase()]
      || (['instrument', 'ambacht', 'spel'].includes(k.uit) ? k.uit : '');
    return alleTools.filter(t => !soort || t.soort === soort).map(t => t.naam);
  }
  return k.soort === 'skill' ? alleSkills : [];
}

// **Wat je onderweg krijgt.** Alles wat je op weg naar je beginlevel van je
// class, je subclass en je species hebt gekregen, per level. Puur uit
// `progression.json` — dit verzint niets en rekent niets uit; het is de
// tijdlijn van de Progressie-tab, maar dan vooruit gelezen in plaats van
// achteraf.
//
// Waaróm dit er is: wie op level 6 begint heeft zes levels aan features die
// hij nergens zag staan. Hij koos een class uit een plaatje en kreeg daarna
// een blad waarop dingen stonden die hij nooit voorbij had zien komen.
function wordtGegeven(concept, prog) {
  const c = concept || {};
  const level = Math.max(1, Math.min(20, parseInt(c.level) || 1));
  const tweede = String(c.multiKlasse || '').trim();
  const tweedeLevel = tweede ? Math.max(0, Math.min(level - 1, parseInt(c.multiKlasseLevel) || 0)) : 0;
  const uit = [];
  // `nu` is hoe ver je in déze bron bent: je level in die class, of — bij een
  // species — je personagelevel. Een feature kan namelijk op een later level
  // nóg iets geven (Artificer Spellcasting leert een extra cantrip op 10 en
  // 14), en dan moet er iets zijn om dat tegen af te zetten.
  const zet = (lv, bron, soort, f, sub, nu = lv) => {
    if (!f?.name) return;
    uit.push({
      level: lv, bronLevel: nu, bron, soort, naam: f.name, sub: sub || '',
      tekst: String(f.desc || '').slice(0, 400),
      // De keuze die op deze feature staat, als de DM er een zette — één blok
      // of een lijst. Dit stond op `f.keuze?.soort`, en een lijst heeft dat
      // niet: een feature met twee keuzes raakte ze zo allebei stilzwijgend
      // kwijt, en op het blad zag je er niets van.
      ...(_keuzeBlokken(f.keuze).length ? { keuze: f.keuze } : {}),
      // En wat hij geeft. Dat stond hier niet, en daardoor viel elke benefit
      // die de server moet **afleiden** buiten beeld — de attunement-grens is
      // de eerste die dat echt nodig heeft. Een benefit mag een eigen level
      // dragen (Artificer Spellcasting geeft op 10 en 14 iets extra's), dus
      // `bronLevel` hierboven is waar dat tegen afgezet wordt.
      ...(Array.isArray(f.geeft) && f.geeft.length ? { geeft: f.geeft } : {}),
    });
  };

  for (const [klasse, lv, subclass] of [
    [c.klasse, level - tweedeLevel, c.subclass],
    [tweede, tweedeLevel, c.multiSubclass],
  ]) {
    if (!klasse || lv < 1) continue;
    const data = prog?.classes?.[klasse] || {};
    for (let l = 1; l <= lv; l++) {
      for (const f of (data.levels?.[l] || [])) zet(l, klasse, 'class', f, '', lv);
      const sd = subclass ? data.subclasses?.[subclass] : null;
      for (const f of (sd?.levels?.[l] || [])) zet(l, klasse, 'subclass', f, subclass, lv);
    }
  }

  // Een species geeft zijn traits op level 1 — ze horen bij wie je bent, niet
  // bij hoe ver je bent. De variant erbij, want daar zit bij veel volken juist
  // het verschil in.
  const sp = prog?.species?.[c.species];
  if (sp) {
    // Bij een species telt je **personage**level: een Elven Lineage geeft zijn
    // spreuk op 3 en 5, ook als je dat level in je tweede class haalde.
    for (const arr of Object.values(sp.levels || {})) for (const f of arr) zet(1, c.species, 'species', f, '', level);
    const va = c.speciesVariant ? sp.varianten?.[c.speciesVariant] : null;
    if (va) for (const arr of Object.values(va.levels || {})) for (const f of arr) zet(1, c.species, 'variant', f, c.speciesVariant, level);
  }

  return uit.sort((a, b) => a.level - b.level || a.bron.localeCompare(b.bron) || a.naam.localeCompare(b.naam));
}

// De meegeleverde voorwerpen, voor de wapen- en harnaskeuze. Bewust uit
// dezelfde bron als de winkels: wat je hier kiest moet je later kunnen
// verkopen.
let _items = null;
function srdItems() {
  if (!_items) _items = _lees('srd-items').items || [];
  return _items;
}
function itemOp(sleutel) {
  return srdItems().find(i => i.key === sleutel) || null;
}

// Welke harnassen mag deze class dragen? `armor` is een zin ("Light, Medium,
// Shields"), want zo leest het op het kaartje; hier wordt het een filter.
// Wapens hebben in de bron geen simple/martial-veld, dus die filteren we niet
// — de class zegt wat hij mag en de DM ziet wat er gekozen is.
function harnassenVoor(klasse, prog) {
  const mag = String(klasseBasis(klasse, prog).armor || '').toLowerCase();
  return srdItems().filter(i => {
    if (i.itemType === 'Shield') return mag.includes('shield');
    if (i.itemType !== 'Armor') return false;
    return mag.includes(String(i.armorType || '').toLowerCase());
  });
}
function wapensVoor() {
  // Een wapen is iets waarmee je aanvalt; `werking: attack` scheidt de
  // zwaarden van de zuurflesjes die ook onder Weapon staan.
  return srdItems().filter(i => i.itemType === 'Weapon' && (i.werking || []).includes('attack'));
}

// ── Nakijken ─────────────────────────────────────────────────────────────────
// Voorrekenen, niet blokkeren — dezelfde afweging als bij de multiclass-eisen.
// Wat hier uitkomt is een lijst opmerkingen: de wizard toont ze, de DM ziet ze
// voordat hij gunt, en niemand wordt tegengehouden. De enige échte eis is een
// naam, want zonder naam is er geen kaartje.
function nakijken(concept, { meta, prog, spreuken } = {}) {
  const c = concept || {};
  const inst = instellingen(meta);
  const fouten = [], opmerkingen = [];
  if (!String(c.naam || '').trim()) fouten.push('Hij heeft nog geen naam.');
  if (!c.klasse)     fouten.push('Er is nog geen class gekozen.');
  if (!c.species)    fouten.push('Er is nog geen species gekozen.');
  // Wat de DM in het Heldenboek uitzette bestaat aan deze tafel niet. De maker
  // biedt het niet aan, maar een concept van vóór het uitzetten kan het nog
  // dragen — en dan is het geen opmerking maar iets dat eerst anders moet.
  const verborgen = meta?.heldenboek?.verborgen || {};
  const uit = (lijst, naam) => (Array.isArray(lijst) ? lijst : []).some(n => String(n).toLowerCase() === String(naam || '').toLowerCase());
  for (const k of [c.klasse, c.multiKlasse].filter(Boolean)) {
    if (uit(verborgen.classes, k)) fouten.push(`${k} staat aan deze tafel niet open.`);
    else if (prog?.classes && !prog.classes[k]) fouten.push(`De class ${k} bestaat hier niet meer.`);
  }
  for (const s of [c.subclass, c.multiSubclass].filter(Boolean)) {
    if (uit(verborgen.subclasses, s)) fouten.push(`${s} staat aan deze tafel niet open.`);
  }
  if (c.species && prog?.species && !prog.species[c.species]) fouten.push(`Het species ${c.species} bestaat hier niet meer.`);
  if (c.background && !_bgRegels(c.background, prog).length) {
    opmerkingen.push(`De background ${c.background} staat niet meer in deze campagne.`);
  }
  // Heeft zijn species een keuze en is die niet gemaakt, dan mist hij wat die
  // keuze geeft. Een opmerking, geen blokkade: misschien beslist hij aan tafel.
  const volk = prog?.species?.[c.species];
  // Alleen vragen waar het moet. Een Half-Elf die niets koos is af; een
  // Dragonborn zonder Draconic Ancestry niet. Het verschil staat op de houder
  // (`variantVerplicht: false` = mag leeg blijven); ontbreekt het veld, dan
  // geldt verplicht — dat is wat de app hiervoor bij elk species deed.
  if (volk?.varianten && Object.keys(volk.varianten).length
      && volk.variantVerplicht !== false && !c.speciesVariant) {
    opmerkingen.push(`${c.species} kiest nog een ${volk.variantLabel || 'variant'}.`);
  }
  // Een feature die je iets laat kiezen en waar niets staat: dat is een gat op
  // het blad, geen smaakkwestie.
  for (const slot of keuzeSlots(c, prog)) {
    const n = (c.keuzes?.[slot.sleutel] || []).length;
    if (n < slot.keuze.aantal) {
      opmerkingen.push(`${slot.naam} (${slot.bron} ${slot.level}) laat nog ${slot.keuze.aantal - n} keuze${slot.keuze.aantal - n === 1 ? '' : 's'} open.`);
    }
  }
  if (!c.background) opmerkingen.push('Er is geen background gekozen — dan mis je zijn skills, zijn feat en zijn startgoud.');

  const level = Math.max(1, Math.min(20, parseInt(c.level) || 1));
  // De DM is niet gebonden aan wat hij zijn spelers toestaat; `maxLevel` is
  // een afspraak aan tafel en die maakt hij zelf.
  if (!c.doorDm && level > inst.maxLevel) {
    opmerkingen.push(`Hij vraagt om level ${level}; de tafel staat ${inst.maxLevel} toe.`);
  }
  if (c.methode && !inst.methodes.includes(c.methode)) {
    opmerkingen.push(`De scores zijn met "${METHODES[c.methode]?.label || c.methode}" bepaald, en dat staat hier niet aan.`);
  }

  const scores = c.scores || {};
  for (const a of ABILITIES) {
    const v = parseInt(scores[a]);
    if (!v) { fouten.push('Niet alle ability scores zijn ingevuld.'); break; }
  }
  if (c.methode === 'array') {
    const gekozen = ABILITIES.map(a => parseInt(scores[a]) || 0).sort((x, y) => y - x);
    if (gekozen.join() !== [...STANDAARDREEKS].sort((x, y) => y - x).join()) {
      opmerkingen.push('De scores zijn niet precies de standaardreeks.');
    }
  }
  if (c.methode === 'pointbuy') {
    const kosten = ABILITIES.reduce((t, a) => t + (PUNTEN[parseInt(scores[a])] ?? 99), 0);
    if (kosten > PUNTEN_BUDGET) opmerkingen.push(`De scores kosten ${kosten} punten; er zijn er ${PUNTEN_BUDGET}.`);
  }
  // Gerold is gerold: de getallen moeten precies de worpen zijn die de server
  // gooide, in welke volgorde ook. Anders is het "vrij intikken" met een
  // ander label.
  if (c.methode === 'rollen') {
    const worpen = (Array.isArray(c.worpen) ? c.worpen : []).map(w => parseInt(w?.totaal ?? w) || 0);
    if (worpen.length !== 6) fouten.push('Er is nog niet gerold.');
    else {
      const gekozen = ABILITIES.map(a => parseInt(scores[a]) || 0).sort((x, y) => y - x).join();
      if (gekozen !== [...worpen].sort((x, y) => y - x).join()) {
        opmerkingen.push(`De scores zijn niet de zes worpen (${worpen.join(', ')}).`);
      }
    }
  }

  // De verhoging van de background: +2 en +1, of drie keer +1, op de drie die
  // hij noemt. Een oudere background noemt er geen; dan mag het op elke ability
  // — en dat zegt de nakijker erbij, want dat is een afspraak en geen regel.
  const bgDelen = c.background ? backgroundDelen(c.background, prog) : null;
  if (bgDelen) {
    const bonus = Object.entries(c.bgBonus || {}).filter(([, v]) => parseInt(v) > 0);
    const waarden = bonus.map(([, v]) => parseInt(v)).sort((x, y) => y - x).join();
    // **Een background zonder ability scores is er een van vóór 2024.** Die
    // verhoogt niets — de verhoging en de origin feat kwamen pas met de
    // Player's Handbook van dat jaar. Hier stond dat de verhoging dan "vrij
    // verdeeld" was, en dat las als toestemming: de maker gaf er +3 bij
    // bovenop de eigen feature van die background.
    if (!bgDelen.abilities.length) {
      if (bonus.length) {
        opmerkingen.push(`${c.background} komt van vóór de Player's Handbook 2024 en verhoogt geen abilities; hier staat toch een verhoging.`);
      }
    } else {
      const toegestaan = bgDelen.abilities;
      if (!bonus.length) opmerkingen.push(`De verhoging van ${c.background} is nog niet verdeeld.`);
      else if (!['2,1', '1,1,1'].includes(waarden)) opmerkingen.push(`De verhoging van ${c.background} hoort +2 en +1 te zijn, of drie keer +1.`);
      else if (bonus.some(([a]) => !toegestaan.includes(a))) opmerkingen.push(`${c.background} verhoogt alleen ${toegestaan.map(a => AB_NAAM[a]).join(', ')}.`);
    }
    if (bgDelen.skillKeuze && !(c.bgKeuze?.skills || []).length) {
      opmerkingen.push(`${c.background} laat nog een skill kiezen uit ${bgDelen.skillKeuze.uit.join(', ')}.`);
    }
  }

  // Zoveel skills als de class geeft. Wat de background al gaf telt niet mee:
  // die skill heb je toch al, en dubbel tellen liet hem een plek tekortkomen.
  const basis = klasseBasis(c.klasse, prog);
  const nodig = parseInt(basis.skillAantal) || 0;
  const vanBg = new Set([...(bgDelen?.skills || []), ...(c.bgKeuze?.skills || [])]);
  const gekozenSkills = (Array.isArray(c.skills) ? c.skills : []).filter(s => !vanBg.has(s));
  if (nodig && gekozenSkills.length !== nodig) {
    opmerkingen.push(`Zijn class kiest ${nodig} skills; er ${gekozenSkills.length === 1 ? 'is er 1' : `zijn er ${gekozenSkills.length}`} gekozen.`);
  }

  // Een subclass hoort er te zijn vanaf het level waarop de class hem geeft —
  // per class, want een multiclass heeft er twee.
  const level0 = Math.max(1, Math.min(20, parseInt(c.level) || 1));
  const tweedeLv = c.multiKlasse ? Math.max(0, Math.min(level0 - 1, parseInt(c.multiKlasseLevel) || 0)) : 0;
  for (const [k, lv, sub] of [[c.klasse, level0 - tweedeLv, c.subclass], [c.multiKlasse, tweedeLv, c.multiSubclass]]) {
    const data = prog?.classes?.[k];
    if (!k || !data || !Object.keys(data.subclasses || {}).length) continue;
    const vanaf = parseInt(data.subclassLevel) || 3;
    if (lv >= vanaf && !sub) opmerkingen.push(`Een ${k} van level ${lv} heeft een ${data.subclassLabel || 'subclass'}; die is nog niet gekozen.`);
  }
  // Multiclassen vraagt om een minimum in allebei de classes. Zelfde regel als
  // bij het multiclassverzoek tijdens het spelen: voorrekenen, niet blokkeren.
  if (c.multiKlasse && parseInt(c.multiKlasseLevel) > 0) {
    const eisen = _lees('srd-multiclass-eisen');
    const vind = (k) => Object.entries(eisen).find(([n]) => n.toLowerCase() === String(k || '').toLowerCase())?.[1];
    for (const klasse of [c.klasse, c.multiKlasse]) {
      const eis = vind(klasse);
      if (!eis) continue;
      const tekort = [];
      for (const e of (eis.eisen || [])) {
        const heeft = (parseInt(c.scores?.[e.ability]) || 0) + (parseInt(c.bgBonus?.[e.ability]) || 0);
        if (heeft < e.minimum) tekort.push(`${AB_NAAM[e.ability]} ${e.minimum} (heeft ${heeft})`);
      }
      if ((eis.keuze || []).length) {
        const gehaald = eis.keuze.some(e =>
          ((parseInt(c.scores?.[e.ability]) || 0) + (parseInt(c.bgBonus?.[e.ability]) || 0)) >= e.minimum);
        if (!gehaald) tekort.push(eis.keuze.map(e => `${AB_NAAM[e.ability]} ${e.minimum}`).join(' of '));
      }
      if (tekort.length) opmerkingen.push(`Om ${klasse} te multiclassen is ${tekort.join(' en ')} nodig.`);
    }
  }

  // De keuzes van onderweg. Een lege staat erbij in plaats van stilzwijgend
  // overgeslagen; een feat die hij niet kán nemen ook — voorrekenen, niet
  // blokkeren.
  const groei = c.groei || {};
  for (const slot of groeiSlots(c, prog)) {
    const g = groei[slot.sleutel];
    const waar = `${slot.klasse} ${slot.level}`;
    if (!g || (g.keuze === 'feat' ? !g.feat : !Object.keys(g.asi || {}).length)) {
      opmerkingen.push(`Op ${waar} hoort nog een ${slot.soort === 'boon' ? 'Epic Boon' : 'Ability Score Improvement of feat'}.`);
    }
  }
  // Zoveel cantrips en spreuken als zijn class op zijn level kent — per class,
  // want een multiclass kiest ze per class. Alleen als de route de spreuken
  // meegaf: zonder die lijst valt een cantrip niet van een spreuk te
  // onderscheiden.
  if (spreuken) {
    const niv = new Map(spreuken.map(sp => [sp.index, sp.niveau]));
    for (const [k, lv, sub] of [[c.klasse, level0 - tweedeLv, c.subclass], [c.multiKlasse, tweedeLv, c.multiSubclass]]) {
      const cast = k && lv > 0 ? SC.voor(prog, k, sub) : null, t = SC.op(cast, lv);
      if (!t.cantrips && !t.voorbereid) continue;
      const mijn = c.spreukenPer?.[k] ?? (k === c.klasse && !c.spreukenPer ? (c.spreuken || []) : []);
      const nC = mijn.filter(i => niv.get(i) === 0).length;
      const nS = mijn.filter(i => (niv.get(i) || 0) > 0).length;
      if (nC !== (t.cantrips || 0) || nS !== (t.voorbereid || 0)) {
        opmerkingen.push(`Een ${cast.van === 'subclass' ? sub : k} van level ${lv} kent ${t.cantrips || 0} cantrips en ${t.voorbereid || 0} spreuken; er zijn er ${nC} en ${nS} gekozen.`);
      }
    }
  }
  const scoresNa = _scoresMetGroei(c, prog);
  if (scoresNa.afgetopt.length) {
    opmerkingen.push(`${scoresNa.afgetopt.map(a => AB_NAAM[a]).join(', ')} komt boven de 20 uit; dat is afgetopt.`);
  }
  return { fouten, opmerkingen, kanWeg: fouten.length === 0 };
}

// De scores zoals ze op het blad komen: wat je koos, plus je background, plus
// wat je onderweg verhoogde. Elke bron met zijn eigen plafond — een background
// en een ASI tillen je niet boven de 20, een Epic Boon wel tot 30. Wat
// afgetopt werd komt mee, zodat de nakijker het kan zeggen.
function _scoresMetGroei(c, prog) {
  const scores = {}, afgetopt = new Set();
  const tel = (a, n, max) => {
    const voor = scores[a] + n;
    if (voor > max) afgetopt.add(a);
    scores[a] = Math.max(scores[a], Math.min(max, voor));
  };
  for (const a of ABILITIES) scores[a] = parseInt(c.scores?.[a]) || 10;
  for (const a of ABILITIES) tel(a, parseInt(c.bgBonus?.[a]) || 0, 20);
  const slots = groeiSlots(c, prog);
  for (const slot of slots) {
    const g = (c.groei || {})[slot.sleutel];
    if (!g) continue;
    if (g.keuze === 'asi' && slot.soort === 'asi') {
      for (const [a, n] of Object.entries(g.asi || {})) if (ABILITIES.includes(a)) tel(a, parseInt(n) || 0, 20);
    }
    // Elke feat van 2024 (en elke Epic Boon) geeft er +1 bij op een ability
    // die je zelf kiest; zonder keuze rekenen we niets.
    if (g.keuze === 'feat' && ABILITIES.includes(g.plus)) tel(g.plus, 1, slot.soort === 'boon' ? 30 : 20);
  }
  // En wat een feature je liet kiezen: een `geeft: '+1'` of `'+2'` op een
  // ability die je zelf aanwees. Zonder deze regel stond de keuze wel op het
  // personage en rekende het blad er niets mee — en dat is precies waar het
  // om begonnen was.
  for (const slot of keuzeSlots(c, prog)) {
    if (!/^\+[12]$/.test(slot.keuze?.geeft || '')) continue;
    const n = parseInt(slot.keuze.geeft.slice(1)) || 0;
    for (const a of (c.keuzes?.[slot.sleutel] || [])) if (ABILITIES.includes(a)) tel(a, n, 20);
  }
  return { scores, afgetopt: [...afgetopt] };
}

// De kerngegevens van een class: wat de app meebrengt, met de afwijking van
// deze campagne eroverheen. Zelfde volgorde als in het Heldenboek, zodat een
// eigen class hier hetzelfde doet als daar.
function klasseBasis(klasse, prog) {
  const uitBron = _lees('klasse-basis').klassen?.[klasse] || {};
  const eigen   = prog?.classes?.[klasse]?.basis || null;
  return eigen ? { ...uitBron, ...eigen } : uitBron;
}

// ── Van concept naar blad ────────────────────────────────────────────────────
// Eén functie die zegt wat er in het profiel komt te staan. De wizard toont
// hem als voorbeeld, de DM ziet hetzelfde bij het gunnen, en bij het gunnen
// wordt hij letterlijk weggeschreven. Drie plekken, één berekening.
function profielVan(concept, { prog } = {}) {
  const c = concept || {};
  const level = Math.max(1, Math.min(20, parseInt(c.level) || 1));
  const basis = klasseBasis(c.klasse, prog);
  const bg    = c.background ? backgroundDelen(c.background, prog) : null;

  // De bonus van de background en de keuzes van onderweg komen bovenop de
  // ruwe scores. Ze staan apart in het concept, zodat je in de wizard kunt
  // zien wat je zelf koos en wat je ervan kreeg.
  const { scores } = _scoresMetGroei(c, prog);

  const skills = {};
  for (const s of (Array.isArray(c.skills) ? c.skills : [])) skills[_skillSleutel(s)] = 'prof';
  for (const s of (bg?.skills || [])) skills[_skillSleutel(s)] = 'prof';
  for (const s of (c.bgKeuze?.skills || [])) skills[_skillSleutel(s)] = 'prof';
  // **Wat zijn features hem lieten kiezen, landt hier op het blad.** Een
  // `geeft: 'proficiency'` maakt er een proficiency van, `'expertise'` tilt
  // hem naar expert — en die laatste overschrijft een proficiency, nooit
  // andersom: je raakt een expertise niet kwijt doordat een andere feature je
  // diezelfde skill nóg eens geeft.
  const talen = [];
  const uitrusting = {};
  for (const slot of keuzeSlots(c, prog)) {
    const gekozen = c.keuzes?.[slot.sleutel] || [];
    if (!gekozen.length) continue;
    if (slot.keuze.soort === 'language') { talen.push(...gekozen); continue; }
    // **Een gekozen tool, harnas of wapen landde nergens.** Alleen skills en
    // talen werden hier verwerkt; wie via Specialized Design twee tools koos
    // of via Astral Knowledge een wapen, zag dat op zijn blad niet terug — het
    // vakje bestond al (`toolProfs`, `armorProfs`, `weaponProfs`, zie BLADVELD
    // in geeft.js) en bleef leeg. Een benefit landde wél; alleen de keuze niet.
    if (UITRUSTING_VELD[slot.keuze.soort]) {
      (uitrusting[UITRUSTING_VELD[slot.keuze.soort]] ||= []).push(...gekozen);
      continue;
    }
    if (slot.keuze.soort !== 'skill') continue;
    for (const naam of gekozen) {
      const sl = _skillSleutel(naam);
      if (slot.keuze.geeft === 'expertise') skills[sl] = 'expert';
      else if (slot.keuze.geeft === 'proficiency' && skills[sl] !== 'expert') skills[sl] = 'prof';
    }
  }

  // Wat hij onderweg koos, in de vorm die de Progressie-tijdlijn al leest:
  // `featChoices` met dezelfde sleutel als daar. Een ASI heet daar zo; de
  // verdeling zelf zit al in de scores hierboven.
  const featChoices = {};
  for (const slot of groeiSlots(c, prog)) {
    const g = (c.groei || {})[slot.sleutel];
    if (!g) continue;
    if (g.keuze === 'feat' && g.feat) featChoices[slot.sleutel] = g.feat;
    else if (g.keuze === 'asi' && slot.soort === 'asi' && Object.keys(g.asi || {}).length) {
      featChoices[slot.sleutel] = 'Ability Score Improvement';
    }
  }
  const snelheid = _snelheden(c.species, prog);

  // Begint hij als multiclass, dan is zijn level de som van twee classes. Het
  // profiel kent die velden al — dit is dezelfde vorm als na een goedgekeurd
  // multiclassverzoek, zodat de rest van de app er niets bijzonders aan ziet.
  const tweede = String(c.multiKlasse || '').trim();
  const tweedeLevel = tweede ? Math.max(0, Math.min(level - 1, parseInt(c.multiKlasseLevel) || 0)) : 0;
  const eersteLevel = level - tweedeLevel;

  const hitDie = parseInt(basis.hitDie) || 8;
  const conMod = abMod(scores.con);
  const dexMod = abMod(scores.dex);
  // Level 1 is het maximum van je hit die; elk level daarna het gemiddelde,
  // naar boven afgerond — de vaste regel, want laten rollen bij het maken van
  // een personage hoort aan tafel en niet in een formulier. Bij een multiclass
  // telt elk level met de hit die van zijn eigen class.
  const tweedeDie = tweedeLevel ? (parseInt(klasseBasis(tweede, prog).hitDie) || 8) : 0;
  const gem = (d) => Math.floor(d / 2) + 1 + conMod;
  const hp = Math.max(1, hitDie + conMod
    + (eersteLevel - 1) * gem(hitDie)
    + tweedeLevel * gem(tweedeDie));

  return {
    level: String(level),
    klasse: c.klasse || '',
    subclass: c.subclass || '',
    ...(tweedeLevel > 0 ? {
      multiclass: 'true', multiKlasse: tweede,
      multiKlasseLevel: String(tweedeLevel), klasseLevel: String(eersteLevel),
    } : {}),
    background: c.background || '',
    origin: c.species || '',
    // De keuze binnen zijn species, als hij er een heeft. Het blad kent dit
    // veld al; het staat daar onder Origin met zijn eigen naam ernaast.
    ...(c.speciesVariant ? { originVariant: c.speciesVariant } : {}),
    ...Object.fromEntries(ABILITIES.map(a => [a, scores[a]])),
    hitDie: tweedeLevel > 0 ? `${eersteLevel}d${hitDie} + ${tweedeLevel}d${tweedeDie}` : `${level}d${hitDie}`,
    profBonus: teken(profBonusVoor(level)),
    initiative: teken(dexMod),
    ac: String(_acVan(c, dexMod)),
    ...snelheid,
    saveProfs: (basis.saves || []).join(','),
    skillProfs: JSON.stringify(skills),
    skillAdj: '{}',
    armorProfs:  _samen(basis.armor, uitrusting.armorProfs),
    weaponProfs: _samen(basis.weapons, uitrusting.weaponProfs),
    // Een gereedschap dat een keuze is ("Choose one kind of Gaming Set")
    // vervangen we door wat de speler opschreef; de zin zelf hoort niet op een
    // blad.
    toolProfs: _samen(basis.tools, [(bg?.toolKeuze ? c.bgKeuze?.tool : bg?.tool)], uitrusting.toolProfs),
    // **De talen die hij koos, achter wat zijn background al gaf.** Eén regel,
    // want zo staat het ook op het blad.
    //
    // Dit stond twintig regels hoger als voorwaardelijke spread, en hier stond
    // daarna `languages: 'Common'` — dus het overschreef zichzelf en elke
    // gekozen taal verdween stilzwijgend van het blad. Nu één plek, en Common
    // staat vooraan omdat iedereen die spreekt.
    languages: [...new Set(['Common', ...String(bg?.talen || '').split(',').map(t => t.trim()), ...talen]
      .filter(Boolean))].join(', '),
    featuresTraits: '',
    ...(Object.keys(featChoices).length ? { featChoices: JSON.stringify(featChoices) } : {}),
    _hp: hp,
  };
}

// "30 feet, fly 30 feet, swim 30 feet" → de velden die het blad kent. Uit wat
// de campagne bij het species zette, anders uit wat de app meebrengt. Een
// species zonder bekende snelheid krijgt de 30 voet die bijna elk volk heeft.
function _snelheden(species, prog) {
  const zin = String(prog?.species?.[species]?.basis?.speed
    || _lees('species-basis').species?.[species]?.speed || '');
  const voet = (re) => zin.match(re)?.[1];
  const loop = voet(/^\s*(\d+)\s*(?:feet|ft)/i) || '30';
  const uit = { speed: `${loop} ft` };
  const fly = voet(/fly\s+(?:speed\s+)?(?:of\s+)?(\d+)/i);
  const swim = voet(/swim\s+(?:speed\s+)?(?:of\s+)?(\d+)/i);
  if (fly) uit.flySpeed = `${fly} ft`;
  if (swim) uit.swimSpeed = `${swim} ft`;
  return uit;
}

// Zonder harnas 10 + Dex; met een harnas zijn basis plus zoveel Dex als hij
// doorlaat. Een schild komt er bij op. Dat staat allemaal in de bron, dus het
// hoeft nergens overgetikt.
function _acVan(c, dexMod) {
  const harnas = c.harnas ? itemOp(c.harnas) : null;
  let ac = 10 + dexMod;
  if (harnas && harnas.itemType === 'Armor') {
    // Zwaar harnas laat geen Dex door; licht harnas juist alles. Alleen
    // middelzwaar heeft een plafond, en dat staat in de bron.
    const cap = String(harnas.armorType || '').toLowerCase() === 'heavy' ? 0
      : harnas.armorDexCap === undefined ? 99 : (parseInt(harnas.armorDexCap) || 0);
    ac = (parseInt(harnas.armorBaseAC) || 10) + Math.min(dexMod, cap);
  }
  if (c.schild) ac += 2;
  return ac;
}

// De sleutels waarmee het spelersblad zijn skills opslaat: kleine letters,
// zonder spaties. "Sleight of Hand" wordt `sleightofhand`.
function _skillSleutel(naam) {
  return String(naam || '').toLowerCase().replace(/[^a-z]/g, '');
}


// ── Hoe zie je eruit? ────────────────────────────────────────────────────────
//
// Het enige blok van het officiële blad dat de app helemaal miste. Gemeten op
// 20 dec 2026: van de elf spelers in Grisburgh had er geen één een leeftijd,
// een lengte of een oogkleur — niet in de maker, niet op het profiel, niet op
// het geprinte blad. *Alignment* stond er wel in de maker, maar kwam nergens
// op dat blad terug.
//
// **Allemaal vrije tekst, met opzet.** "Lengte" is aan de ene tafel 1,78 m en
// aan de andere 5'10"; de app hoort daar niet over te beslissen. Zelfde reden
// waarom er geen eenheid, geen getalveld en geen keuzelijst staat.
//
// Eén lijst, en de maker krijgt hem over de lijn (net als de alignments) —
// anders staat dezelfde opsomming in de maker, in de route en op het kaartje,
// en lopen die drie uiteen.
const UITERLIJK = [
  { key: 'voornaamwoorden', label: 'Voornaamwoorden', hint: 'zij/haar' },
  { key: 'leeftijd', label: 'Leeftijd',  hint: '27' },
  { key: 'lengte',   label: 'Lengte',    hint: '1,78 m' },
  { key: 'gewicht',  label: 'Gewicht',   hint: '72 kg' },
  { key: 'ogen',     label: 'Ogen',      hint: 'Grijsgroen' },
  { key: 'haar',     label: 'Haar',      hint: 'Zwart, kortgeknipt' },
  { key: 'huid',     label: 'Huid',      hint: 'Gebruind' },
  { key: 'geloof',   label: 'Geloof',    hint: 'Ursun' },
];
const UITERLIJK_KEYS = UITERLIJK.map(v => v.key);

module.exports = {
  UITERLIJK, UITERLIJK_KEYS,
  wordtGegeven, keuzeSlots, keuzeOpties, attunementMax, ATTUNEMENT_STANDAARD,
  ALIGNMENTS, KWAAD, alignmentsVoor, boekMag,
  METHODES, STANDAARDREEKS, PUNTEN, PUNTEN_BUDGET, ABILITIES, AB_NAAM, SKILLS,
  instellingen, backgroundDelen, klasseBasis, nakijken, profielVan,
  uitrustingOpties, srdItems, itemOp, harnassenVoor, wapensVoor,
  featLijst, groeiSlots, rolSet,
  abMod, teken, profBonusVoor, skillSleutel: _skillSleutel,
};
