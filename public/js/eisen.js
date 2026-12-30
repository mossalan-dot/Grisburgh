// ── Wat een feat van je vraagt ──────────────────────────────────────────────
// Een prerequisite stond als vrije tekst op een feat, en dat kwam niet verder
// dan een tooltip. **Het probleem is niet dat tekst lelijk is, maar dat de
// komma er twee tegengestelde dingen betekent:**
//
//   "Intelligence, Wisdom of Charisma 13"  →  één van deze drie   (een keuze)
//   "Strength 13, Shield training"         →  deze twee allebei   (twee eisen)
//
// Zelfde teken, omgekeerde betekenis. Elke parser die daarop gokt zit bij een
// van de twee groepen fout, en dat merk je pas aan tafel. Daarom is een eis
// hier een **lijst OF-groepen**: alles in de lijst moet gelden, en binnen een
// groep mag je kiezen.
//
//   eisen: [ [ {soort:'ability', ab:'int', min:13},
//              {soort:'ability', ab:'wis', min:13},
//              {soort:'ability', ab:'cha', min:13} ] ]        ← één van de drie
//   eisen: [ [ {soort:'ability', ab:'str', min:13} ],
//            [ {soort:'training', wat:'Shields'} ] ]          ← allebei
//
// **De laatste soort is de belangrijkste: `tekst`.** Wat we niet kunnen
// ontleden blijft een zin en gedraagt zich precies zoals het veld altijd deed.
// Daardoor is dit geen migratie met risico — `vereist` blijft bestaan en wordt
// bij het lezen omgezet.
//
// En de huisregel: **voorrekenen, niet blokkeren.** Niets hier weigert iets.
// `standVan()` geeft drie antwoorden — ja, nee, en *dat weten we niet* — en die
// derde is net zo belangrijk als de eerste twee: de uitzonderingen zijn in 5e
// eerder regel dan uitzondering (een feat uit een background, een variant, een
// DM die iets toestaat), en een rood kruis dat vaak genoeg fout zit ga je
// wantrouwen.
//
// Eigen bestand om dezelfde reden als `ac-rekenen.js`: het is pure rekenkunde,
// vier schermen hebben het nodig (het Heldenboek, de tijdlijn van de speler, de
// personagemaker en de aansluit-afleiding), en in een closure valt er niets aan
// te toetsen.

export const AB_NAAM = { str: 'Strength', dex: 'Dexterity', con: 'Constitution',
                         int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const AB_SLEUTEL = Object.fromEntries(Object.entries(AB_NAAM).map(([k, v]) => [v.toLowerCase(), k]));

// **Waarin je getraind kunt zijn.** Dit waren alleen de vier harnascategorieën
// — en dat was precies de helft: drie feats hebben een **wapen**-prerequisite
// (Fighting Initiate, Purple Dragon Commandant en Strike of the Giants), en die
// stond daardoor in drie schrijfwijzen in de data ("Martial weapons", "Martial
// Weapons", "Martial Weapon"). Erger: de controle hieronder keek alleen in
// `armorProfs`, dus een Fighter met "Simple, Martial" kreeg bij Fighting
// Initiate een **rood kruis** — gemeten `false`, niet "onbekend".
export const TRAINING_ARMOR  = ['Light', 'Medium', 'Heavy', 'Shields'];
export const TRAINING_WAPEN  = ['Simple Weapons', 'Martial Weapons',
  'Simple Melee Weapons', 'Simple Ranged Weapons',
  'Martial Melee Weapons', 'Martial Ranged Weapons', 'Firearms'];
export const TRAINING = [...TRAINING_ARMOR, ...TRAINING_WAPEN];

// Het woord dat de vergelijking draagt. Een class schrijft op zijn kaart
// "Simple, Martial" en een feat vraagt "Martial Weapons"; zonder het woord
// *weapons* eraf te halen vindt de een de ander nooit. Idem "Heavy armor"
// tegenover "Heavy".
const _trainingKern = (w) => String(w || '').toLowerCase()
  .replace(/\b(armor|armour|weapons?)\b/g, ' ')
  .replace(/\s+/g, ' ').trim()
  .replace(/s$/, '');
// Gaat deze eis over een harnas of over een wapen? Dat bepaalt waar we kijken,
// en dat is niet overdreven precies: "Heavy" als harnas-eis mag niet aanslaan
// op een Heavy Crossbow in iemands wapenlijst.
const _trainingKant = (w) => {
  const k = _trainingKern(w);
  if (TRAINING_ARMOR.some(x => _trainingKern(x) === k)) return 'armor';
  if (TRAINING_WAPEN.some(x => _trainingKern(x) === k)) return 'wapen';
  return 'beide';
};

// **De soorten eis, gemeten en niet bedacht.** Over de 124 feats met een eis
// in Grisburgh staan 77 verschillende teksten, en die vallen in elf soorten.
// De twee grootste zijn er twee die in geen enkele samenvatting voorkwamen:
// *een andere feat* (42×, de Dragonmarks en de Strikes of the Giants) en
// *een wereld* (25×, Eberron en Ravenloft). Vandaar dat deze lijst hier staat
// en niet in een voorstel: het is de inventaris.
export const EIS_SOORTEN = [
  { v: 'ability',      label: 'Ability Score',        hint: 'bv. Strength 13' },
  { v: 'level',        label: 'Level',                hint: 'bv. 4' },
  { v: 'class',        label: 'Class',                hint: 'bv. Fighter' },
  { v: 'subclass',     label: 'Subclass',             hint: 'bv. Battle Master' },
  { v: 'species',      label: 'Species',              hint: 'bv. Elf (Wood)' },
  { v: 'background',   label: 'Background',           hint: 'bv. Knight of Solamnia' },
  { v: 'feat',         label: 'Feat',                hint: 'bv. Magic Initiate' },
  { v: 'classfeature', label: 'Class Feature',    hint: 'bv. Fighting Style' },
  { v: 'caster',       label: 'Spellcasting',    hint: '' },
  { v: 'training',     label: 'Training',             hint: 'Light · Medium · Heavy · Shields' },
  { v: 'wereld',       label: 'Setting',                  hint: 'bv. Eberron' },
  { v: 'niet',         label: 'Mag juist níét',       hint: 'bv. een andere Dragonmark-feat' },
];

// **Sommige eisen tik je niet in: ze volgen uit wat voor feat het is.** Een
// Origin-feat krijg je bij je background, bij het maken van je personage — hij
// is op geen enkel later keuzemoment te kiezen, hoe hoog je ability scores ook
// staan. Een Epic Boon kan alleen op het Epic Boon-moment. Dat is geen eis aan
// het personage maar aan het **moment**, en de app weet welk moment het is.
//
// Zestien van de 247 feats in Grisburgh zijn Origin-feats, en die stonden
// gewoon tussen de keuzes op level 4.
//
// **Sinds 14 dec 2026 staan alle vijf de categorieën erin, niet twee.** Op een
// ASI-moment werden 29 Origin-feats aangeboden met een kruis erbij, en negen
// Dark Gifts en elf Fighting Styles zónder enige opmerking — gemeten over de
// meegeleverde lijst. Waar ze vandaan komen:
//
//   Origin          je background, bij het maken van je personage
//   Epic Boon       het Epic Boon-moment (level 19)
//   Fighting Style  een class- of subclassfeature die er een geeft; dat staat
//                   bij elf van de dertien letterlijk in het veld *Vereist*
//                   ("Fighting Style Feature")
//   Dragonmark      Eberron: bij het maken van je personage, en maar één
//   Dark Gift       Ravenloft: bij het maken van je personage, met de DM erbij
//
// Die laatste twee staan nergens in onze data met zoveel woorden; ze komen uit
// de boeken waar ze in staan. Klopt het voor jouw tafel niet, dan is dit de
// ene plek om het te veranderen.
const MOMENT_BIJ_CATEGORIE = {
  'Origin': 'origin', 'Epic Boon': 'epic', 'Fighting Style': 'fighting',
  'Dragonmark': 'start', 'Dark Gift': 'start',
};
// Op welk moment hoort deze feat? `null` = de app weet het niet, en dan mag
// hij overal mee — een eigen feat van de DM zonder categorie hoort niet stil
// uit elke lijst te verdwijnen.
export const momentVan = (feat) => MOMENT_BIJ_CATEGORIE[String(feat?.categorie || '')] || null;

// **Een feat neem je één keer.** Dat is de regel in de PHB; wie het anders
// doet zegt het in zijn eigen tekst, met het woord *Repeatable*. In Grisburgh
// zijn dat er vier van de 247: Skilled, Ability Score Improvement, Elemental
// Adept en Magic Initiate.
//
// **Let op de grens van wat we weten.** Maar 124 van die 247 hebben een
// beschrijving; bij de rest staat het woord er niet omdat er niets staat. We
// nemen dan de PHB-standaard aan — niet herhaalbaar — en dat is een aanname,
// geen meting. Hij is ook ongevaarlijk: er wordt niets geblokkeerd, de DM
// hakt de knoop door, en voor de 123 zonder tekst is dit het antwoord dat in
// verreweg de meeste gevallen klopt.
const HERHAALBAAR = /\brepeatable\b|\bherhaalbaar\b|take this feat (?:more than once|multiple times)/i;
// **Afgeleid, tenzij de DM het anders zegt.** De tekst is de bron (104 van de
// feats met tekst zeggen het letterlijk), maar niet elke bron zegt het netjes
// — en een afleiding die je niet kunt overrulen is een afleiding waar je niets
// aan hebt als hij ernaast zit. `herhaalbaar` wint dus als hij gezet is.
export const isHerhaalbaar = (feat) =>
  (typeof feat?.herhaalbaar === 'boolean') ? feat.herhaalbaar
    : HERHAALBAAR.test(String(feat?.desc || ''));

// Wat de tekst er zelf over zegt, los van de keuze van de DM — zodat het
// formulier kan laten zien waar de standaard vandaan komt.
export const herhaalbaarUitTekst = (feat) => HERHAALBAAR.test(String(feat?.desc || ''));
export const MOMENT_LABEL = {
  origin:   'bij het maken van je personage, via je background',
  epic:     'op het Epic Boon-moment',
  asi:      'bij een Ability Score Improvement',
  fighting: 'bij een feature die je een Fighting Style geeft',
  start:    'bij het maken van je personage',
};

// De eisen die uit de categorie volgen. Aparte functie, zodat de editor hem
// niet als bewerkbare regel toont — er valt niets aan te kiezen.
export function ingebouwdeEisen(feat) {
  const uit = [];
  const m = MOMENT_BIJ_CATEGORIE[String(feat?.categorie || '')];
  if (m) uit.push([{ soort: 'moment', wat: m }]);
  const naam = String(feat?.name || feat?.naam || '').trim();
  if (naam && !isHerhaalbaar(feat)) uit.push([{ soort: 'nietnogmaals', naam }]);
  return uit;
}

// Een regel die je alleen wilt zien als hij knelt. "Je hebt hem nog niet" bij
// elk van de 243 feats die je niet hebt is ruis; "je hebt hem al" is nieuws.
export const stilAlsGehaald = (groep) =>
  (groep || []).length === 1 && groep[0]?.soort === 'nietnogmaals';

// **"Geen eis" is geen eis.** Zestien van de 51 feats in het meegeleverde
// koppelbestand droegen die woorden letterlijk — een leeg veld dat is
// uitgeschreven. De data is opgeschoond, maar de regel blijft staan: een DM
// tikt het net zo goed zelf in, en dan hoort het veld leeg te zijn.
const GEEN = /^\s*(geen(\s+eis(en)?)?|niets|n\.?v\.?t\.?|none|[-–—])\s*$/i;
// De namen die we als species en class herkennen. Bewust een lijst en geen
// "een hoofdletterwoord is een species": dan wordt elke eigennaam er een.
const _SPECIES = /^(elf|dwarf|halfling|gnome|human|half-elf|half-orc|orc|dragonborn|tiefling|aasimar|goliath|tabaxi|vampire|a small race|small race)$/i;
const _CLASSES = /^(barbarian|bard|cleric|druid|fighter|monk|paladin|ranger|rogue|sorcerer|warlock|wizard|artificer|blood hunter)$/i;

// Een level is het enige dat als getal apart stond (`vereistLevel`). Hij mag
// ook in de tekst staan; dan wint de tekst, want die schreef de DM zelf.
const LEVEL = /(?:^|[,;·]\s*)level\s*(\d{1,2})\s*(?=$|[,;·])/i;

const leeg = (t) => !String(t || '').trim() || GEEN.test(String(t));

// ── Van tekst naar structuur ───────────────────────────────────────────────
// Eén deel van een eis. Herkent hij het niet, dan wordt het `tekst` — en dat
// is geen fout maar de bedoeling.
function deelUit(deel) {
  let t = String(deel || '').trim();
  if (!t) return null;
  // Een haakje dat nergens op slaat: in de campagne staat één eis die eindigt
  // op een losse `)`. Alleen een **ongepaarde** sluiter weghalen — anders
  // sloop je "Elf (Wood)" en wordt een ondersoort stilletjes tekst.
  while (t.endsWith(')') && (t.match(/\(/g) || []).length < (t.match(/\)/g) || []).length) {
    t = t.slice(0, -1).trim();
  }
  if (!t) return null;

  // **Mag juist níét.** "Can't Have Another Dragonmark Feat" — een eis die
  // iets uitsluit. Drie feats in Grisburgh hebben er een, en zonder deze
  // soort wordt dat stilzwijgend een eis die altijd onbekend blijft.
  const nee = t.match(/^(?:can'?t have|mag geen|geen)\s+(.+?)\s*$/i);
  if (nee) return { soort: 'niet', tekst: nee[1].replace(/\s+feats?$/i, '').trim() };

  // "Wereld: Eberron"
  const w = t.match(/^wereld\s*:\s*(.+)$/i);
  if (w) return { soort: 'wereld', naam: w[1].trim() };

  // "Strength 13", "Dexterity 13+" — met of zonder plus; de plus zegt
  // hetzelfde als het getal zelf (het is een minimum).
  const ab = t.match(/^([A-Za-z]+)\s+(\d{1,2})\+?$/);
  if (ab && AB_SLEUTEL[ab[1].toLowerCase()]) {
    return { soort: 'ability', ab: AB_SLEUTEL[ab[1].toLowerCase()], min: Number(ab[2]) };
  }
  // "Light armor training", "Shield training", "Medium armor"
  const tr = t.match(/^(light|medium|heavy|shield)s?\b.*\btraining$|^(light|medium|heavy|shield)s?\s+armor$/i);
  if (tr) {
    const woord = (tr[1] || tr[2]).toLowerCase();
    return { soort: 'training', wat: woord === 'shield' ? 'Shields' : woord[0].toUpperCase() + woord.slice(1) };
  }
  // "X feat", "X (Y) feat" — met 42 stuks de grootste groep.
  const ft = t.match(/^(.+?)\s+feats?$/i);
  if (ft) return { soort: 'feat', naam: ft[1].trim() };
  // "Knight of Solamnia background"
  const bg = t.match(/^(.+?)\s+background$/i);
  if (bg) return { soort: 'background', naam: bg[1].trim() };
  // "Een spellcasting- of pact magic-feature", "Spellcasting Feature"
  if (/spellcasting|pact magic/i.test(t)) return { soort: 'caster' };
  // "Fighting Style feature" — een class feature bij naam.
  const cf = t.match(/^(.+?)\s+feature$/i);
  if (cf) return { soort: 'classfeature', naam: cf[1].trim() };
  // "Martial weapon proficiency"
  const wp = t.match(/^(.+?)\s+weapon proficiency$/i);
  if (wp) return { soort: 'training', wat: `${wp[1].trim()} weapons` };
  // Een species, met of zonder ondersoort tussen haakjes: "Elf (Wood)".
  const sp = t.match(/^([A-Z][a-z-]+(?:\s[a-z]+)?)\s*(?:\(([^)]+)\))?$/);
  if (sp && _SPECIES.test(sp[1])) {
    return { soort: 'species', naam: sp[1].trim(), ...(sp[2] ? { onder: sp[2].trim() } : {}) };
  }
  // "Fighter 1" — een class met een minimumlevel erbij.
  const cl = t.match(/^([A-Za-z][A-Za-z ]+?)\s+(\d{1,2})$/);
  if (cl && _CLASSES.test(cl[1])) return { soort: 'class', naam: cl[1].trim(), min: Number(cl[2]) };
  // "Level 4", of een kaal getal — dat laatste staat zo in de campagne.
  const lv = t.match(/^(?:level\s*)?(\d{1,2})$/i);
  if (lv) return { soort: 'level', min: Number(lv[1]) };

  return { soort: 'tekst', tekst: t };
}

// **Een OF-groep splitsen.** "Intelligence, Wisdom of Charisma 13" is één
// groep van drie, en de drempel (13) staat maar één keer — achteraan. Dus
// splitsen we eerst op het woord "of" en de komma's die ervóór staan, en
// dragen we het getal van het laatste deel terug naar de delen zonder getal.
// Zonder dat laatste wordt "Intelligence" een `tekst`-eis en rekent de app
// niets voor bij zes van de feats die een eis hébben.
// **"of" is ook een gewoon woord.** In het Nederlands is het de keuze, maar
// in de Engelse namen die hier staan zit het middenin: *Mark **of** Detection*,
// *Strike **of** the Giants*, *Scion **of** the Outer Planes*, *Knight **of**
// Solamnia*. Dertig van de 124 eisen in Grisburgh zijn zo'n naam, en blind
// splitsen hakte ze doormidden.
//
// Daarom eerst de **hele** zin proberen: levert die een herkende eis op, dan
// was er niets te splitsen. Pas als dat niets oplevert gaan we knippen — op
// "of" én op het Engelse "or", want allebei staan er.
function groepUit(stuk) {
  const splits = (x) => String(x).split(/\s*\b(?:of|or)\b\s*|\s*,\s*(?=[^,]*\b(?:of|or)\b)/i)
    .map(y => y.trim()).filter(Boolean);
  const heel = deelUit(stuk);
  const losse = splits(stuk).map(deelUit).filter(Boolean);
  const herkend = (l) => l.filter(e => e.soort !== 'tekst').length;
  // **Welke lezing wint?** Knippen levert meer op *alleen* als elk stuk iets
  // betekent. "Mark of Detection feat" valt uiteen in "Mark" (niets) en
  // "Detection feat" — dan was het één naam. "… of Rune Carver background"
  // valt uiteen in twee eisen die allebei iets zeggen — dan was het een
  // keuze. Zonder deze afweging ging het de ene of de andere kant altijd
  // mis, en stil: er kwam een eis uit die er plausibel uitzag.
  const knippenWint = losse.length > 1
    && losse.every(e => e.soort !== 'tekst')
    && herkend(losse) > (heel && heel.soort !== 'tekst' ? 1 : 0);
  if (!knippenWint && heel && heel.soort !== 'tekst') return [heel];

  const delen = splits(stuk);
  // **Dezelfde eis twee keer is één eis.** "Een spellcasting- of pact
  // magic-feature" splitst op dat "of" in twee stukken die allebei `caster`
  // opleveren; zonder ontdubbelen staat er in beeld "… of …" met twee keer
  // hetzelfde.
  const gezien = new Set();
  const uit = delen.map(deelUit).filter(e => {
    if (!e) return false;
    const sleutel = JSON.stringify(e);
    if (gezien.has(sleutel)) return false;
    gezien.add(sleutel);
    return true;
  });
  const metGetal = uit.find(e => e.soort === 'ability' && e.min);
  if (metGetal) {
    for (let i = 0; i < uit.length; i++) {
      const e = uit[i];
      if (e.soort !== 'tekst') continue;
      const sl = AB_SLEUTEL[e.tekst.toLowerCase()];
      if (sl) uit[i] = { soort: 'ability', ab: sl, min: metGetal.min };
    }
  }
  return uit;
}

/**
 * De eisen van een feat, als lijst OF-groepen.
 * @param it  het item of de koppeling: `{eisen?, vereist?, vereistLevel?}`
 * @returns   `{ eisen: [[deel, …], …], level: number, rest: string }`
 *            `level` en `rest` zijn er voor de penningenhoek, die het
 *            minimumlevel apart toont van de rest van de eis.
 */
export function eisenUit(it) {
  if (!it) return { eisen: [], level: 0, rest: '' };
  const vast = ingebouwdeEisen(it);
  // Staat er een structuur, dan is dát de waarheid; de tekst is dan hoogstens
  // nog wat er ooit stond.
  if (Array.isArray(it.eisen) && it.eisen.length) {
    const eisen = it.eisen.map(g => (Array.isArray(g) ? g : [g])).filter(g => g.length);
    const lvl = eisen.find(g => g.length === 1 && g[0].soort === 'level');
    return {
      eisen: [...vast, ...eisen],
      level: Number(lvl?.[0]?.min) || Number(it.vereistLevel) || 0,
      rest: eisen.filter(g => g !== lvl).map(groepTekst).join(', '),
    };
  }

  let tekst = leeg(it.vereist) ? '' : String(it.vereist).trim();
  let level = Number(it.vereistLevel) || 0;
  const m = tekst.match(LEVEL);
  if (m) {
    level = Number(m[1]);
    tekst = (tekst.slice(0, m.index) + tekst.slice(m.index + m[0].length))
      .replace(/^\s*[,;·]\s*|\s*[,;·]\s*$/g, '').trim();
  }

  // Wat overblijft is een EN-lijst van OF-groepen. Een komma scheidt alleen
  // EN-eisen als er geen "of" achteraan in datzelfde stuk staat — zie de
  // toelichting bovenaan.
  const eisen = [];
  if (level) eisen.push([{ soort: 'level', min: level }]);
  for (const stuk of tekst.split(/\s*,\s*(?![^,]*\bof\b)/i)) {
    const groep = groepUit(stuk);
    if (groep.length) eisen.push(groep);
  }
  return { eisen: [...vast, ...eisen], level, rest: tekst };
}

// ── Van structuur naar woorden ─────────────────────────────────────────────
export function deelTekst(e) {
  switch (e?.soort) {
    case 'ability':  return `${AB_NAAM[e.ab] || e.ab} ${e.min}`;
    case 'training': return e.wat === 'Shields' ? 'Shield training'
                          : /weapon/i.test(e.wat) ? `${e.wat} proficiency`
                          : `${e.wat} armor training`;
    case 'caster':   return 'een spellcasting- of pact magic-feature';
    case 'level':    return `level ${e.min}`;
    case 'class':    return e.min ? `${e.naam} ${e.min}` : e.naam;
    case 'background':   return `${e.naam} background`;
    case 'classfeature': return `de feature ${e.naam}`;
    case 'wereld':       return `de wereld ${e.naam}`;
    case 'niet':         return `geen ${e.tekst}`;
    case 'moment':       return `alleen ${MOMENT_LABEL[e.wat] || e.wat}`;
    case 'nietnogmaals': return 'je hebt hem nog niet (deze feat is niet repeatable)';
    case 'subclass': return e.naam;
    case 'species':  return e.onder ? `${e.naam} (${e.onder})` : e.naam;
    case 'feat':     return `de feat ${e.naam}`;
    default:         return String(e?.tekst || '');
  }
}
// **Een gedeelde drempel noem je één keer.** Het boek schrijft "Intelligence,
// Wisdom of Charisma 13", niet "Intelligence 13 of Wisdom 13 of Charisma 13" —
// en wie de eis in de editor naast de brontekst legt moet hetzelfde lezen.
export function groepTekst(groep) {
  const g = groep || [];
  const abs = g.filter(e => e?.soort === 'ability');
  if (g.length > 1 && abs.length === g.length && new Set(abs.map(e => e.min)).size === 1) {
    const namen = abs.map(e => AB_NAAM[e.ab] || e.ab);
    const laatste = namen.pop();
    return `${namen.join(', ')} of ${laatste} ${abs[0].min}`;
  }
  return g.map(deelTekst).join(' of ');
}
export const eisenTekst = (eisen) => (eisen || []).map(groepTekst).join(', ');

// ── Voorrekenen ────────────────────────────────────────────────────────────
// Drie antwoorden: `true` (haalt het), `false` (haalt het niet) en `null`
// (dat weten we niet). Die derde is geen gemakzucht: een `tekst`-eis kunnen we
// per definitie niet narekenen, en dan is zwijgen beter dan gokken.
//
// `profiel` is het spelersblad zoals het in `playerProfiles` staat.
// `kennis` levert wat niet op het blad staat: `armorVan(klasse)` en
// `castVan(klasse)` uit `klasse-basis.json`.
const getal = (x) => { const n = parseInt(x, 10); return Number.isFinite(n) ? n : null; };
const norm  = (s) => String(s || '').trim().toLowerCase();

function klassenVan(profiel) {
  return [profiel?.klasse, profiel?.multiKlasse].map(norm).filter(Boolean);
}

export function standVan(e, profiel, kennis = {}) {
  if (!profiel) return null;
  switch (e?.soort) {
    case 'ability': {
      const v = getal(profiel[e.ab]);
      return v === null ? null : v >= Number(e.min);
    }
    case 'level': {
      // Het personagelevel, niet het klasselevel: een feat kies je op je
      // eigen level, ook als je hem in je tweede class haalt.
      const v = getal(profiel.level);
      return v === null ? null : v >= Number(e.min);
    }
    case 'training': {
      // **Allebei tellen mee, niet het een óf het ander.** Een training komt
      // meestal van je class, maar net zo goed van een feat, een background
      // of omdat de DM hem gaf — en dat laatste staat op het blad. Dus is dit
      // de optelsom; alleen als er nergens iets staat is het antwoord
      // onbekend in plaats van nee.
      const kant = _trainingKant(e.wat);
      const bronnen = [];
      if (kant !== 'wapen') {
        bronnen.push(profiel.armorProfs);
        for (const k of klassenVan(profiel)) bronnen.push(kennis.armorVan?.(k));
      }
      if (kant !== 'armor') {
        bronnen.push(profiel.weaponProfs);
        for (const k of klassenVan(profiel)) bronnen.push(kennis.weaponVan?.(k));
      }
      const alles = bronnen.map(x => norm(x)).filter(Boolean).join(', ');
      if (!alles) return null;
      if (/\ball\b|\balle\b/.test(alles)) return true;
      // Op het kernwoord **per onderdeel**, zodat "Martial Weapons" een class
      // met "Simple, Martial" vindt en elk van de drie schrijfwijzen in de data
      // werkt. Bewust géén `alles.includes(kern)` erachter: dat las "Heavy" in
      // "Heavy Crossbow" en gaf iemand met die kruisboog heavy-armortraining.
      const kern = _trainingKern(e.wat);
      if (!kern) return null;
      return alles.split(/[,;/]+/).map(x => _trainingKern(x)).some(x => x && x === kern);
    }
    case 'caster': {
      // Een Spell Save DC op het blad is het hardste bewijs dat iemand cast;
      // anders de class. Een Eldritch Knight cast zonder dat zijn class dat
      // doet, en die heeft wél een DC.
      if (profiel.spellSaveDC || profiel.spellAttackBonus) return true;
      const klassen = klassenVan(profiel);
      if (!klassen.length) return null;
      const weet = klassen.map(k => kennis.castVan?.(k));
      if (weet.some(Boolean) || [profiel.subclass, profiel.multiSubclass].some(s => kennis.castSub?.(s))) return true;
      return weet.every(x => x !== undefined) ? false : null;
    }
    case 'class':
    case 'subclass': {
      const mijn = e.soort === 'class' ? klassenVan(profiel)
        : [profiel.subclass, profiel.multiSubclass].map(norm).filter(Boolean);
      return mijn.length ? mijn.includes(norm(e.naam)) : null;
    }
    case 'species': {
      // Het veld heet `origin`; `ras` is de oude naam en staat nog op één
      // profiel in Grisburgh. Een scan op alleen `ras` vindt er dus niets.
      const mijn = norm(profiel.origin || profiel.ras);
      return mijn ? mijn.includes(norm(e.naam)) : null;
    }
    case 'feat': {
      const gekozen = Object.values(kennis.feats || {}).map(norm);
      return gekozen.length ? gekozen.includes(norm(e.naam)) : null;
    }
    // **Het moment waarop je kiest.** Niet iets van het personage maar van de
    // plek waar je staat: een Origin-feat kun je op een ASI-moment niet nemen,
    // en dat is geen "nog niet" maar een "hier niet".
    case 'moment': {
      if (!kennis.moment) return null;
      return kennis.moment === e.wat;
    }
    // Heb je hem al? `kennis.feats` is het keuzeveld van het blad: leeg
    // betekent dat hij nog niets koos, niet dat we het niet weten.
    case 'nietnogmaals': {
      if (!kennis.feats) return null;
      return !Object.values(kennis.feats).map(norm).includes(norm(e.naam));
    }
    default: return null;   // `tekst` — dit valt niet na te rekenen.
  }
}

// Een OF-groep: haalt één van de delen het, dan de groep. Weet er geen enkele
// het zeker en is er één onbekend, dan is de groep onbekend — niet afgewezen.
export function groepStand(groep, profiel, kennis) {
  const standen = (groep || []).map(e => standVan(e, profiel, kennis));
  if (standen.some(s => s === true)) return true;
  if (standen.some(s => s === null)) return null;
  return standen.length ? false : null;
}

/**
 * De hele eis nagerekend.
 * @returns `{ haalt: true|false|null, groepen: [{groep, stand, tekst}] }`
 *          `haalt` is `false` zodra één groep hard faalt — wat je nog niet
 *          weet maakt het niet onwaar.
 */
export function eisenStand(eisen, profiel, kennis) {
  const groepen = (eisen || []).map(groep => ({
    groep, stand: groepStand(groep, profiel, kennis), tekst: groepTekst(groep),
  }));
  if (!groepen.length) return { haalt: true, groepen };
  if (groepen.some(g => g.stand === false)) return { haalt: false, groepen };
  if (groepen.some(g => g.stand === null))  return { haalt: null, groepen };
  return { haalt: true, groepen };
}

// ── Wat de campagne erbij weet ─────────────────────────────────────────────
// `standVan` krijgt zijn achtergrondkennis van buiten, want die hangt aan de
// campagne en niet aan de regel: welke class geeft welke training, en wie
// cast. Twee schermen hebben hem nodig (het Heldenboek en de tijdlijn van de
// speler), en die moeten hem **op dezelfde manier** bouwen — anders zegt het
// ene scherm ja waar het andere nee zegt.
//
// `klassen` is `bronnen/klasse-basis.json → klassen`; `featChoices` is het
// veld van het spelersblad (een JSON-string of een object).
export function kennisVan(klassen, featChoices, cast = null) {
  const tabel = klassen || {};
  const naam = (kleine) => Object.keys(tabel)
    .find(n => n.toLowerCase() === String(kleine || '').toLowerCase()) || '';
  let feats = featChoices;
  if (typeof feats === 'string') { try { feats = JSON.parse(feats || '{}'); } catch { feats = {}; } }
  return {
    armorVan: (k) => tabel[naam(k)]?.armor,
    // De tegenhanger, die er niet was: `klasse-basis.json` draagt `weapons`
    // naast `armor`, maar niemand vroeg ernaar.
    weaponVan: (k) => tabel[naam(k)]?.weapons,
    // Wat de campagne zegt gaat voor (GET /spellcasting), ook over een subclass.
    castVan:  (k) => {
      const n = cast && Object.keys(cast).find(x => x.toLowerCase() === String(k || '').toLowerCase());
      if (n) return !!cast[n];
      const b = naam(k); return b ? !!tabel[b].castAbility : undefined;
    },
    castSub:  (s) => !!s && Object.keys(cast || {}).some(k => cast[k] && k.toLowerCase().endsWith(`|${String(s).toLowerCase()}`)),
    feats: feats || {},
  };
}
