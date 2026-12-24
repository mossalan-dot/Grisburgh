// De inhoud van De Lantaarnmarkt, los van het vulscript. Hier staat alleen wát
// er is; hoe het in de campagne belandt (en er weer uit gaat) staat in
// `scripts/oneshot-vullen.js`.
//
// De regieblokken in `docs/oneshot/lantaarnmarkt-akte.md` zoeken op **naam**.
// Hernoem je hier iets, dan hernoem je het daar ook — bewaakt door
// `tests/oneshot-vullen.test.js`.
const PRE = 'lm_';
const id = (x) => PRE + x;
const js = (x) => JSON.stringify(x);

const PARTY = id('party');
const AKTE  = id('akte');

// ── Statblokken ─────────────────────────────────────────────────────────────
// Uit de meegeleverde SRD, dus geen overgetikte cijfers. De roddel overschrijven
// we waar hij een aanwijzing is.
const MONSTERS = [
  { id: id('mon_kapitein'), srd: 'Bandit Captain' },
  { id: id('mon_harnas'),   srd: 'Animated Armor' },
  { id: id('mon_zwaard'),   srd: 'Animated Flying Sword' },
  { id: id('mon_mage'),     srd: 'Mage' },
  { id: id('mon_schaduw'),  srd: 'Shadow',
    roddel: 'Zo’n beest is een schaduw die iemand kwijt is. Zoek degene die er geen heeft.' },
  // Een verrassing, dus niet in het bestiarium.
  { id: id('mon_mimic'),    srd: 'Mimic', verborgen: true },
];

// ── Personages ──────────────────────────────────────────────────────────────
const p = (kort, name, data, extra = {}) =>
  ({ id: id(kort), name, subtype: 'NPC', data: { kant: 'neutraal', ...data }, ...extra });

const PERSONAGES = [
  p('olle', 'Olle Dooven', {
    rol: 'Marktmeester', ras: 'Human', houding: 3,
    desc: 'Rijzig en hoffelijk, met een sleutelbos zonder sleutels. Hij onthoudt ieders naam na één keer horen, en herhaalt hem graag.',
    flavours: js([
      { id: 'f_eet',    tekst: 'Olle eet nooit. Vijftig jaar, en nooit een korst.' },
      { id: 'f_kaars',  tekst: 'Hij steekt elke kaars zelf aan. Doe je het voor hem, dan word je uitgelachen en daarna weggestuurd.' },
    ]),
    // Twee geheimen, en dat is opzet: met één zou de detective zélf de
    // ontknoping verklappen. Met twee vraagt hij jou welk hij vindt.
    geheimen: js([
      { id: 'vloed', tekst: 'Van voor de vloed bestaat er nergens een Olle Dooven. Geen doopboek, geen schuld, geen graf.' },
      { id: 'alias', tekst: 'Olle Dooven is Sybrand Waal, de schout die de namen van zijn eigen dorp verkocht.', alias: true, antagonist: true },
    ]),
    aliasVan: id('sybrand'), aliasMoment: 'geheim',
  }),
  p('sybrand', 'Sybrand Waal', {
    rol: 'Schout van Veenwijk', ras: 'Human', tags: js(['antagonist']), kant: 'vijand',
    desc: 'De laatste schout van Veenwijk. Hij verkocht honderd namen voor een markt die nooit eindigt, en noemde dat redden wat er te redden viel.',
  }, { srdStats: 'Mage', tiers: [
    { id: 'zonder-lantaarn', label: 'Zonder lantaarn', statblock: { ac: '12', hp: '54 (12d8)' } },
  ] }),
  p('griet', 'Griet Nachtegaal', {
    rol: 'Koopvrouw', ras: 'Halfling', tags: js(['verkoper']),
    desc: 'Verkoopt gisteren per ons en vandaag per stuk. Morgen heeft ze niet, daar doet ze niet aan.',
    winkelConfig: js({
      roterend: true, minItems: 4, maxItems: 5, koopt: true, koopRatio: 50,
      sfeerTekst: 'Boven de toonbank hangt een oude prent van Veenwijk. De schout staat vooraan, met een sleutelbos zonder sleutels aan zijn riem.',
    }),
    voorraad: js([
      { naam: 'Potion of Healing',        prijs: '40 fl', entityId: id('potion') },
      { naam: 'Prent van Veenwijk',       prijs: '3 fl',  entityId: id('prent') },
      { naam: 'Verguld snuifdoosje',      prijs: '30 fl', entityId: id('snuifdoos') },
      { naam: 'Een ons gisteren',         prijs: '2 fl' },
      { naam: 'Lantaarn die alleen achteruit schijnt', prijs: '8 fl' },
      { naam: 'Zak met andermans dromen', prijs: '5 kn' },
      { naam: 'Handschoen, links, warm',  prijs: '4 kn' },
    ]),
  }),
  p('toon', 'Toon Schuddebeurs', {
    rol: 'Waard', ras: 'Dwarf',
    desc: 'Schenkt met links, telt met rechts en luistert met allebei.',
    flavours: js([{ id: 'f_tap', tekst: 'Onder de tap van Toon zit een luik. Hij zegt dat het de kelder is. Hij zegt het te snel.' }]),
  }),
  p('mistel', 'Vrouwe Mistel', {
    rol: 'Waarzegger', ras: 'Tiefling',
    desc: 'Haar tent is van binnen groter dan van buiten, en van binnen is het altijd net opgehouden met regenen.',
  }),
  p('pluim', 'Doctor Pluim', {
    rol: 'Magizoöloog', ras: 'Gnome',
    desc: 'Draagt een ooievaar op zijn schouder, of andersom. Weet van elk beest wat het mist.',
  }),
  p('snoek', 'Isidoor Snoek', {
    rol: 'Detective', ras: 'Human',
    desc: 'Houdt kantoor in een ton. Er is een tweede ton voor cliënten.',
  }),
  p('berend', 'Berend Pandt', {
    rol: 'Geldschieter', ras: 'Human',
    desc: 'Glimlacht zoals een ander tekent: om iets vast te leggen.',
    geheimen: js([{ id: 'kelder', tekst: 'Wat Berend in pand neemt verkoopt hij door aan Olle. Het gaat naar de kelder onder de tap.' }]),
  }),
  p('brechtje', 'Brechtje IJzerhand', {
    rol: 'Huurling', ras: 'Orc', kant: 'bondgenoot', houding: 4,
    desc: 'Een leeg glas, een vol zwaard en een vast tarief per nacht. Zij kent de weg naar beneden.',
  }, { srdStats: 'Guard' }),
  p('krelis', 'Krelis Vos', {
    rol: 'Loopjongen', ras: 'Human',
    desc: 'Doet zo hard zijn best om niet op te vallen dat de hele tap naar hem kijkt.',
    flavours: js([{ id: 'f_krelis', tekst: 'Krelis kocht vanavond twee keer brood. Eén keer voor zichzelf.' }]),
    geheimen: js([{ id: 'hulp', tekst: 'Krelis liet Fenna binnen, en brengt haar elke kaars iets te eten.' }]),
  }, { srdStats: 'Commoner' }),
  p('fenna', 'Fenna Rietveld', {
    rol: 'De dief', ras: 'Human', kant: 'bondgenoot',
    desc: 'Een jonge vrouw met inkt tot aan haar ellebogen en een boek dat groter is dan zij.',
    geheimen: js([
      { id: 'boek', tekst: 'Fenna heeft het kasboek. Ze streept er namen in door, één voor één.' },
      { id: 'oma',  tekst: 'Haar oma was de enige die uit Veenwijk ontkwam. Ze liet een zusje achter.' },
    ]),
  }),
  p('aagje', 'Aagje Rietveld', {
    rol: 'Een meisje van negen', ras: 'Human', kant: 'bondgenoot',
    desc: 'Het zusje van Fenna’s oma, dat nooit is weggekomen. Voor haar is het nog steeds die ene nacht.',
  }),
  p('plas', 'Veerman Plas', {
    rol: 'Veerman', ras: 'Human',
    desc: 'Zette de party gisteren over. Hij wilde geen geld, alleen weten of ze terugkwamen.',
  }),
  { ...p('god', 'De Lichtdraagster', {
    domein: 'Light', symbool: 'Een lantaarn zonder vlam', kant: undefined,
    desc: 'Zij draagt het licht voor wie zijn eigen naam niet meer kan lezen.',
  }), subtype: 'god' },
  { ...p('hond', 'Pruim', {
    soortLabel: 'Mastiff', adopteerbaar: true, adoptiePrijs: { fl: 10 }, naamSuggestie: 'Pruim', kant: 'bondgenoot',
    desc: 'Een hond die op de markt is achtergebleven omdat iemand vergat dat hij een hond had.',
  }, { srdStats: 'Mastiff', tiers: [
    { id: 'gegroeid', minLevel: 6, label: 'Een maatje groter', maxHp: 22, statblock: { ac: '13', hp: '22 (4d8+4)' } },
  ] }), subtype: 'dier' },
];

// ── Locaties ────────────────────────────────────────────────────────────────
const LOCATIES = [
  { id: id('veenwijk'), name: 'Veenwijk', data: { locType: 'Dorp',
    desc: 'Een dorp dat vijftig jaar geleden in het veen zonk. Eén nacht per jaar ligt er een straat.',
    betrokkenen: js([{ naam: 'Sybrand Waal', rol: 'Schout', id: id('sybrand'), geheim: { id: id('olle'), gid: 'alias' } }]) } },
  { id: id('emmer'), name: 'De Lekke Emmer', data: { locType: 'Herberg', wijk: 'Veenwijk', wijkId: id('veenwijk'),
    desc: 'De enige herberg waar de emmer onder het lek de beste plaats van het huis is.',
    betrokkenen: js([{ naam: 'Toon Schuddebeurs', rol: 'Waard', id: id('toon') }]) } },
  { id: id('oog'), name: 'Het Halve Oog', data: { locType: 'Gebouw', wijk: 'Veenwijk', wijkId: id('veenwijk'),
    desc: 'Een gokhuis met één tafel, één dobbelsteen en een strijdperk van drie bij drie passen.' } },
  { id: id('pandhuis'), name: 'Het Pandhuis', data: { locType: 'Gebouw', wijk: 'De Lekke Emmer', wijkId: id('emmer'),
    desc: 'De kelder onder de markt. Alles wat ooit als entree betaald is, staat hier in een pot.' } },
  { id: id('veerstoep'), name: 'De Veerstoep', data: { locType: 'Haven',
    desc: 'Een steiger, een bel en een veerman die niet vraagt waar u heen gaat.',
    betrokkenen: js([{ naam: 'Veerman Plas', rol: 'Veerman', id: id('plas') }]) } },
];

// ── Organisaties ────────────────────────────────────────────────────────────
const ORGANISATIES = [
  { id: id('gilde'), name: 'Het Kaarsengilde', data: { orgType: 'Gilde', motto: 'Zolang het brandt.',
    desc: 'Wie op de Lantaarnmarkt een kraam heeft, betaalt contributie. Niet in geld.',
    betrokkenen: js([
      { naam: 'Olle Dooven',       rol: 'Marktmeester',     id: id('olle') },
      { naam: 'Berend Pandt',      rol: 'Penningmeester',   id: id('berend'), chef: 'Olle Dooven' },
      { naam: 'Toon Schuddebeurs', rol: 'Keldermeester',    id: id('toon'),   chef: 'Olle Dooven' },
      { naam: 'Griet Nachtegaal',  rol: 'Koopvrouw',        id: id('griet'),  chef: 'Berend Pandt' },
      { naam: 'Krelis Vos',        rol: 'Loopjongen',       id: id('krelis'), chef: 'Toon Schuddebeurs' },
    ]) } },
  { id: id('ongetelden'), name: 'De Ongetelden', data: { orgType: 'Orde', motto: 'Zeg hem hardop.',
    desc: 'Nazaten van wie Veenwijk verloor. Ze verzamelen namen en geven ze terug.',
    betrokkenen: js([{ naam: 'Fenna Rietveld', rol: 'Namenlezer', id: id('fenna'), geheim: { id: id('fenna'), gid: 'oma' } }]) } },
];

// ── Voorwerpen ──────────────────────────────────────────────────────────────
// `srd` haalt naam, type, zeldzaamheid en tekst uit de meegeleverde lijst.
const VOORWERPEN = [
  { id: id('potion'),  srd: 'Potion of Healing', data: { rariteit: 'Common', prijs: '40 fl', werking: js(['healing']), healing: '2d4+2', verbruikt: 'true', gebruik: 'stapelbaar' } },
  { id: id('wand'),    srd: 'Wand of Wonder', data: { maxCharges: '7', rechargeOn: 'longRestRoll', rechargeRoll: '1d6+1', gebruik: 'uniek', tafelId: id('taf_wand') } },
  { id: id('lantaarn'), srd: 'Lantern of Revealing', data: { gebruik: 'uniek' } },
  { id: id('raaf'),    srd: 'Figurine of Wondrous Power (Silver Raven)', data: { gebruik: 'uniek' } },
  { id: id('kasboek'), name: 'Kasboek van Veenwijk', data: { itemType: 'Wondrous item', rariteit: 'Very Rare', attunement: 'true', gebruik: 'uniek',
    desc: 'Honderd namen in één hand geschreven. Wie een naam doorstreept geeft hem terug. Wie er een bijschrijft, neemt hem.' } },
  { id: id('snuifdoos'), name: 'Verguld snuifdoosje', data: { itemType: 'Wondrous item', rariteit: 'Common', prijs: '30 fl', gebruik: 'uniek',
    desc: 'Verguld, gebutst en van niemand meer. In het deksel staat een V.' } },
  { id: id('prent'), name: 'Prent van Veenwijk', data: { itemType: 'Wondrous item', rariteit: 'Common', prijs: '3 fl', gebruik: 'uniek',
    desc: 'Het dorp van voor de vloed, met iedereen op straat. De schout staat vooraan. Aan zijn riem hangt een sleutelbos zonder sleutels.' } },
  { id: id('zegen'), name: 'Zegen van de Lichtdraagster', data: { itemType: 'Blessing', godNaam: 'De Lichtdraagster', goddelijkType: 'zegen',
    effect: 'Een klein licht', desc: 'Een klein licht: tel 1d4 op bij één saving throw.' } },
  { id: id('eed'), name: 'Eed aan de Lichtdraagster', data: { itemType: 'Blessing', godNaam: 'De Lichtdraagster', goddelijkType: 'eed',
    effect: 'De eed van de open lantaarn', permanenteZegen: 'Je kunt Light casten zonder iets te verbruiken',
    eedTekst: 'Ik zal geen naam verzwijgen die mij gevraagd wordt, en geen licht doven dat ik niet zelf ontstak.' } },
  { id: id('vloek'), name: 'Vloek van de Lichtdraagster', data: { itemType: 'Blessing', godNaam: 'De Lichtdraagster', goddelijkType: 'vloek',
    effect: 'Dim Light is voor jou Darkness, tot je een naam teruggeeft.' } },
];

const DOCUMENTEN = [
  { id: id('brief'), name: 'Brief in dooreengeschudde letters', data: { docType: 'Brief', gecodeerd: 'true',
    desc: 'Eén regel, in een haastige hand. De letters staan door elkaar.',
    tekst: 'Wie zijn naam terugvraagt, dooft mijn licht.\n--handtekening--\nS.W.' } },
];

// ── Tafels ──────────────────────────────────────────────────────────────────
const TAFELS = [
  { id: id('taf_dromen'), name: 'Dromen op de Lantaarnmarkt', type: 'weighted', dobbel: 'd20', entries: [
    '1-3: Je droomt dat je je naam zegt en dat iemand anders zich omdraait.',
    '4-6: Je wordt wakker met natte schoenen. Ze staan naast je bed.',
    '7-9: Iemand telt in het donker. Bij dertien houdt hij op.',
    '10-12: Onder je kussen ligt een handvol munten en een briefje: "Verkeerde kamer." {+3kn}',
    '13-15: Je droomt van een dorp waar niemand een schaduw heeft, op één na.',
    '16-18: Een meisje vraagt hoe je heet. Als je antwoordt schrijft ze het op.',
    '19: Je slaapt zo diep dat je niets hoort. Volgens de anderen heb je gezongen.',
    '20: Je droomt de weg naar beneden, tot en met de laatste tree.',
  ] },
  { id: id('taf_toon'), name: 'Begroeting — De Lekke Emmer', type: 'simple', entries: [
    'Toon zet een kroes neer voor je erom vraagt. "Die is van gisteren, {naam}. Hier is alles van gisteren."',
    '"Ga zitten. Niet daar, daar lekt het."',
    'Toon kijkt langs je heen naar de kaarsen, telt, en schenkt dan pas.',
  ] },
  { id: id('taf_snoek'), name: 'Wat Isidoor Snoek zo weet', type: 'simple', entries: [
    'Hij betaalt altijd gepast. Dat doet alleen iemand die vooraf telt.',
    'Er zit klei aan zijn zolen die je alleen onder de tap vindt.',
    'Hij draait zich om als je hem roept, maar een tel te laat.',
  ] },
  { id: id('taf_thuis'), name: 'Wat er thuis gebeurde', type: 'simple', entries: [
    'Er stond een ooievaar in de keuken. Hij is weer weg. De lepels ook.',
    'Een buurman kwam zeggen dat hij uw buurman is. Hij wist het sinds vanochtend.',
    'Onder een losse tegel lag een pot, leeg, met uw naam op het etiket.',
  ] },
];

// ── Dungeon ─────────────────────────────────────────────────────────────────
// Getekend op een raster, dus er is geen plattegrond nodig. Kamers staan in
// vakjes; het vulscript rekent ze om naar procenten.
const DUNGEONS = [
  { id: id('dng_kelder'), name: 'Pandhuis kelder', verdieping: -1, kolommen: 26, rijen: 16, stijl: 'steen',
    description: 'De kelder onder de tap van De Lekke Emmer.',
    kamers: [
      { id: id('k_trap'),  name: 'Trappenhuis', vak: [2, 5, 8, 11], dmNotes: 'Potten tot het plafond. Een etiket: "De lach van Aagje".' },
      { id: id('k_weeg'),  name: 'Weegkamer',   vak: [9, 3, 17, 12], vijand: true, dmNotes: 'De harnassen lopen. De balans is het omgevingseffect *stenen*.' },
      { id: id('k_pand'),  name: 'Pandkamer',   vak: [18, 5, 24, 12], buit: true, dmNotes: 'Drie vondsten en de gecodeerde brief. De derde vondst is een mimic.' },
      { id: id('k_neer'),  name: 'Luik naar beneden', vak: [12, 12, 14, 14], trap: ['dng_diepte', 'k_op'] },
    ] },
  { id: id('dng_diepte'), name: 'Pandhuis diepte', verdieping: -2, kolommen: 26, rijen: 16, stijl: 'steen',
    description: 'Waar de kaarsen vandaan komen.',
    kamers: [
      { id: id('k_kaars'), name: 'Kaarsenkamer', vak: [7, 3, 19, 12], ovaal: true, dmNotes: 'Hier zit [[Fenna Rietveld]]. Ze vecht niet.' },
      { id: id('k_op'),    name: 'Trap omhoog',  vak: [12, 12, 14, 14], trap: ['dng_kelder', 'k_neer'] },
    ] },
];

// ── Gevechten ───────────────────────────────────────────────────────────────
const GEVECHTEN = [
  { id: id('enc_strijdperk'), name: 'In het strijdperk', canvasPreset: 'city', monsters: [[id('mon_kapitein'), 1]] },
  { id: id('enc_wachters'), name: 'De wachters van het Pandhuis', canvasPreset: 'crypt',
    dungeonId: id('dng_kelder'), roomId: id('k_weeg'),
    monsters: [[id('mon_harnas'), 2, true], [id('mon_zwaard'), 3, true]] },
  { id: id('enc_lantaarn'), name: 'De dertiende lantaarn', canvasPreset: 'nacht', overgang: 'spiraal',
    monsters: [['m_ent_' + id('sybrand'), 1], [id('mon_schaduw'), 2]],
    lair: [
      { preset: 'fluistering', tekst: 'De kooplui fluisteren allemaal dezelfde naam. Niet die van jou.', save: { ab: 'WIS', dc: 13 }, schade: { worp: '2d6', type: 'psychic', half: true }, conditie: null },
      { preset: 'duisternis' },
      { preset: 'aftellen', tekst: 'De laatste kaars sist. Is hij op, dan slaat het licht naar buiten.', rondes: 3, save: { ab: 'DEX', dc: 14 }, schade: { worp: '3d6', type: 'fire', half: true } },
    ] },
  { id: id('enc_mimic'), name: 'De kist met het mooie slot (mimic)', mimic: true, canvasPreset: 'crypt',
    dungeonId: id('dng_kelder'), roomId: id('k_pand'), monsters: [[id('mon_mimic'), 1]] },
];

// ── Vondsten ────────────────────────────────────────────────────────────────
const pand = { dungeonId: id('dng_kelder'), roomId: id('k_pand') };
const VONDSTEN = [
  { id: id('loot_lade'), naam: 'De toonbanklade', ...pand, goud: { fl: 12, kn: 0, cl: 0 }, relicten: { ep: 3, pp: 0 },
    items: [{ entityId: id('potion') }, { entityId: id('potion') }] },
  { id: id('loot_plank'), naam: 'Achter de losse plank', dc: 15, vaardigheid: 'Investigation', ...pand, items: [{ entityId: id('wand') }] },
  { id: id('loot_kist'), naam: 'De kist met het mooie slot', ...pand, mimicEncounterId: id('enc_mimic'), items: [] },
  { id: id('loot_dageraad'), naam: 'Wat de markt achterliet', goud: { fl: 150, kn: 0, cl: 0 },
    items: [{ entityId: id('lantaarn') }, { entityId: id('raaf') }] },
];

// ── Missies ─────────────────────────────────────────────────────────────────
const MISSIES = [
  { id: id('q_kasboek'), title: 'Het gestolen kasboek', geverId: id('olle'), geverType: 'personages', factieId: id('gilde'), renownBeloning: 3,
    description: 'Breng het kasboek van Veenwijk terug voor de laatste kaars dooft.' },
  { id: id('q_namen'), title: 'De namen van Veenwijk', geverId: id('fenna'), geverType: 'personages', factieId: id('ongetelden'), renownBeloning: 3,
    description: 'Geef het dorp terug wat zijn schout verkocht.' },
];

// ── Facties ─────────────────────────────────────────────────────────────────
const FACTIES = [
  { id: id('gilde'), naam: 'Het Kaarsengilde', entityId: id('gilde'), npcEntityId: id('olle'), locatieEntityId: id('veenwijk'),
    beschrijving: 'De kooplui van de Lantaarnmarkt.', npcGreet: 'Een kaars houdt u hier niet vast. Hij houdt u vast.',
    rangen: [
      { naam: 'Buitenstaander', renown: 0, voordelen: '', unlocks: [] },
      { naam: 'Klant', renown: 1, voordelen: 'Je mag blijven tot de laatste kaars.', unlocks: [] },
      { naam: 'Kaarsendrager', renown: 3, voordelen: 'Een vaste plek onder het touw.', unlocks: [{ type: 'titel', titel: 'Kaarsendrager' }] },
      { naam: 'Lantaarnmeester', renown: 10, voordelen: 'Niemand heeft dit ooit gehaald.', unlocks: [] },
    ] },
  { id: id('ongetelden'), naam: 'De Ongetelden', entityId: id('ongetelden'), npcEntityId: id('fenna'), locatieEntityId: id('veenwijk'),
    beschrijving: 'Nazaten van wie Veenwijk verloor.', npcGreet: 'Zeg hem hardop. Dan schrijf ik hem op, en dan streep ik hem door.',
    rangen: [
      { naam: 'Buitenstaander', renown: 0, voordelen: '', unlocks: [] },
      { naam: 'Getuige', renown: 1, voordelen: 'Jouw naam staat in ons boek, vrijwillig.', unlocks: [] },
      { naam: 'Naamgever', renown: 3, voordelen: 'Een Ongetelde herkent je en zal je helpen.', unlocks: [{ type: 'titel', titel: 'Naamgever' }] },
      { naam: 'Lichtbewaarder', renown: 10, voordelen: 'De eerste lantaarn van volgend jaar is van jou.', unlocks: [] },
    ] },
];

// ── De diensten ─────────────────────────────────────────────────────────────
// Eén sleutel in meta.json per dienst. Bestond hij al, dan gaat het origineel in
// het geheugenbestand en zet `--weg` hem terug. Deze blokken **vervangen**.
const DIENSTEN = {
  herberg: { naam: 'De Lekke Emmer', waard: 'Toon Schuddebeurs', imageId: id('toon'), locatieId: id('emmer'),
    groetTafelId: id('taf_toon'), groet: 'Ga zitten. Niet daar, daar lekt het.', overnachtingPrijs: '5 kn',
    menu: [
      { id: id('menu_bier'), naam: 'Bier van gisteren', prijs: '1 kn', beschrijving: 'Smaakt naar de avond waarop je het voor het eerst dronk.', tempHp: '1d4', buffLabel: 'Warm van binnen' },
      { id: id('menu_stoof'), naam: 'Mistige stoofpot', prijs: '5 kn', beschrijving: 'Niemand weet wat erin zit. Iedereen herkent het.', tempHp: '5', buffLabel: 'Goed gegeten' },
      { id: id('menu_potion'), naam: 'Rood flesje onder de tap', prijs: '45 fl', beschrijving: 'Voor als het tegenvalt.', entityId: id('potion') },
    ] },
  tempel: { naam: 'De kapel van de Lichtdraagster', prijs: { fl: 5 }, eedPrijs: { fl: 10 }, boetePrijs: { fl: 40 },
    goden: [{ id: id('god_licht'), naam: 'De Lichtdraagster', domein: 'Light', symbool: 'Een lantaarn zonder vlam',
      priesterGreet: 'Op de kniebank staan namen gekrast. Eén is er weggevijld, en opnieuw gekrast, en weer weggevijld.' }] },
  gock: { naam: 'Isidoor Snoek', imageId: id('snoek'), groet: 'Kom binnen. Pas op uw hoofd. En op het mijne.',
    prijs: { fl: 10 }, geruchtPrijs: { fl: 8 }, tidbitTafelId: id('taf_snoek') },
  ursula: { naam: 'Vrouwe Mistel', imageId: id('mistel'), groet: 'U komt vragen wat u al weet. Dat kost hetzelfde.', prijs: { fl: 8 },
    // De waarzegger voorziet de **volgende** akte. Zie AKTES hieronder.
    voorspellingen: { [id('laatste')]: {
      concreet: 'De naam die u zoekt is Sybrand.' } } },
  magizoo: { naam: 'Doctor Pluim', imageId: id('pluim'), groet: 'Niet aaien. Hij aait u.', prijs: { fl: 8 }, prijsVolledig: { fl: 15 } },
  tweespalt: { naam: 'Het Halve Oog', imageId: null, locatieId: id('oog'), groet: 'Eén tafel, één steen, één kans.',
    arena: [{ id: id('bout'), naam: 'De Kapitein zonder schip', tegenstander: 'Bandit Captain', inzet: '2 fl', prijs: '15 fl',
      beschrijving: 'Drie rondes. Wie het meeste schade deed, wint.' }],
    geldschieter: { naam: 'Berend Pandt', entityId: id('berend'), maxLeenCl: 5000 } },
  woekeraar: { naam: 'Berend Pandt', entityId: id('berend'), tekst: 'Geld is maar een naam voor iets dat u mij schuldig bent.' },
};
// Deze twee vullen we **aan**: wat er al ingesteld stond blijft staan.
const AANVULLEN = {
  rust:    { herbergEventTableId: id('taf_dromen') },
  bastion: { cadans: 1, vanafLevel: 5, eventTableId: id('taf_thuis') },
};
const ZINTUIGEN = {
  zien:   'Eén kaars, en honderd schaduwen die allemaal dezelfde kant op wijzen.',
  horen:  'Een sleutelbos die rammelt, zonder sleutels.',
  ruiken: 'Nat veen, en kaarsvet dat al vijftig jaar brandt.',
  voelen: 'Een hand die de uwe schudt en hem daarna houdt.',
  proeven: 'Appels. U was vergeten dat u wist hoe die smaakten.',
};

// Wat er aan moet staan om alle kramen te zien.
const MODULES = ['kaarten', 'missies', 'prikbord', 'aktes', 'gevecht', 'rust', 'tafels', 'berichten', 'geluiden', 'bestiarium',
  'bastion', 'markt', 'herberg', 'herberg-tap', 'herberg-roddels', 'tempel', 'tempel-eden', 'facties', 'arena', 'gokhuis-arena',
  'detective', 'gock-geruchten', 'waarzegger', 'magizoo', 'magizoo-adoptie', 'woekeraar', 'houding'];

const WEDDENSCHAP = { id: id('wed'), type: 'gevecht', soort: 'De nacht', naam: 'Haalt de markt de ochtend?', uitkomstModus: 'dm', uitkomst: null,
  status: 'open', sluitRust: null, inzetten: {},
  opties: [{ id: id('opt_ja'), naam: 'Ja', kans: 60, payout: 1.5 }, { id: id('opt_nee'), naam: 'Nee (Olle zette zelf hierop in)', kans: 40, payout: 2.5 }] };

// ── Aktes ───────────────────────────────────────────────────────────────────
// Drie, en dat is geen versiering. De eerste draagt het verslag dat de Terugblik
// afspeelt. De derde is leeg, maar zonder komende akte heeft de waarzegger niets
// te voorzien en weigert ze.
const AKTES = [
  { key: id('vorig'),   title: 'De weg naar het water', short: 'De weg naar het water' },
  { key: AKTE,          title: 'De Lantaarnmarkt',      short: 'De Lantaarnmarkt', hoofd: true },
  { key: id('laatste'), title: 'De laatste kaars',      short: 'De laatste kaars',
    tekst: '> [!dm]\n> Deze akte hoort leeg te zijn. Hij staat hier omdat de waarzegger altijd de **volgende** akte voorziet; haar voorspelling hangt eraan.\n' },
];

const VERSLAG = { id: id('verslag'), hoofdstuk: id('vorig'), groep: PARTY, datum: 'De langste nacht, een dag te vroeg',
  korteSamenvatting: 'De veerman wilde geen geld',
  samenvatting: 'Drie dagen lang volgde het gezelschap een lantaarn die steeds net achter de volgende bocht hing. Bij het water hield de weg op. Veerman Plas zette hen over zonder te roeien. Hij wilde geen geld. Hij vroeg alleen hoe ze heetten, en schreef dat nergens op. Aan de overkant lag niets dan mist, en op een paal hing een brief met hun namen erop.',
  citaat: 'Ik breng iedereen heen. Terug is een ander tarief.',
  images: [], nieuwPersonages: ['Veerman Plas'], terugkerendPersonages: [], nieuwLocaties: ['De Veerstoep'], terugkerendLocaties: [], visible: true };

// ── De party ────────────────────────────────────────────────────────────────
const SPELERS = [
  { id: id('pc_barbarian'), naam: 'Hilde Steenbreker', klasse: 'Barbarian', sub: 'Path of the Berserker', ras: 'Goliath', bg: 'Soldier', hd: 12,
    rol: 'Vraagt pas daarna', scores: { str: 18, dex: 14, con: 16, int: 8, wis: 12, cha: 10 }, saves: 'str,con',
    skills: ['athletics', 'intimidation', 'perception', 'survival'], ac: 15, speed: '40 ft',
    wapens: [{ name: 'Greataxe', atk: '+7', dmg: '1d12+4 Slashing', props: ['Heavy', 'Two-Handed'] }], spreuken: [] },
  { id: id('pc_cleric'), naam: 'Broeder Tijs', klasse: 'Cleric', sub: 'Life Domain', ras: 'Dwarf', bg: 'Acolyte', hd: 8,
    rol: 'Gelooft in soep', scores: { str: 14, dex: 10, con: 15, int: 10, wis: 18, cha: 12 }, saves: 'wis,cha',
    skills: ['medicine', 'religion', 'insight', 'persuasion'], ac: 18, speed: '30 ft', dc: 15, atk: 7,
    wapens: [{ name: 'Mace', atk: '+5', dmg: '1d6+2 Bludgeoning' }],
    spreuken: ['guidance', 'sacred-flame', 'light', 'thaumaturgy', 'bless', 'cure-wounds', 'healing-word', 'guiding-bolt', 'aid', 'lesser-restoration', 'spiritual-weapon', 'spirit-guardians', 'revivify'] },
  { id: id('pc_wizard'), naam: 'Ottilie Inktvis', klasse: 'Wizard', sub: 'Evoker', ras: 'Gnome', bg: 'Sage', hd: 6,
    rol: 'Heeft er een boek over', scores: { str: 8, dex: 14, con: 14, int: 18, wis: 12, cha: 10 }, saves: 'int,wis',
    skills: ['arcana', 'history', 'investigation', 'insight'], ac: 12, speed: '30 ft', dc: 15, atk: 7,
    wapens: [{ name: 'Dagger', atk: '+5', dmg: '1d4+2 Piercing', props: ['Finesse', 'Light', 'Thrown (20/60)'] }],
    spreuken: ['fire-bolt', 'mage-hand', 'minor-illusion', 'prestidigitation', 'find-familiar', 'magic-missile', 'shield', 'detect-magic', 'misty-step', 'scorching-ray', 'fireball', 'counterspell'] },
  { id: id('pc_druid'), naam: 'Linde Moerasvoet', klasse: 'Druid', sub: 'Circle of the Moon', ras: 'Elf', bg: 'Hermit', hd: 8,
    rol: 'Praat liever met de ooievaar', scores: { str: 10, dex: 14, con: 14, int: 12, wis: 18, cha: 8 }, saves: 'int,wis',
    skills: ['nature', 'survival', 'perception', 'animalHandling'], ac: 15, speed: '30 ft', dc: 15, atk: 7,
    wapens: [{ name: 'Quarterstaff', atk: '+3', dmg: '1d6 Bludgeoning', props: ['Versatile (1d8)'] }],
    spreuken: ['druidcraft', 'produce-flame', 'shillelagh', 'entangle', 'faerie-fire', 'goodberry', 'speak-with-animals', 'moonbeam', 'pass-without-trace', 'conjure-animals', 'call-lightning'] },
];
const LEVEL = 5;
// [voorwerp, eigenaar, aantal]
const BEZIT = [[id('potion'), id('pc_barbarian'), 1], [id('snuifdoos'), id('pc_druid'), 1]];
// Wat de party al kent als de avond begint: alleen de vorige avond.
const BEKEND = [id('plas'), id('veerstoep')];

module.exports = { PRE, PARTY, AKTE, MONSTERS, PERSONAGES, LOCATIES, ORGANISATIES, VOORWERPEN, DOCUMENTEN, TAFELS, DUNGEONS,
  GEVECHTEN, VONDSTEN, MISSIES, FACTIES, DIENSTEN, AANVULLEN, ZINTUIGEN, MODULES, WEDDENSCHAP, AKTES, VERSLAG, SPELERS, LEVEL, BEZIT, BEKEND };
