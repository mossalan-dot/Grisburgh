// Klassekrachten — per klasse het ding waar hij aan tafel over gaat.
//
// Rage van de Barbarian heeft zijn eigen route (`/characters/:id/rage`); voor
// de andere klassen staat hier één catalogus, en daaruit volgt alles: de
// knoppen op het blad, de controle op de server, wat een rust teruggeeft en
// hoe het tafelscherm het brengt. Een nieuwe klasse is een blok hier, geen
// nieuwe route.
//
// De regels zijn die van de PHB 2024. Wat de app níét doet blijft hetzelfde
// als bij Rage: de tafel gooit aanvallen en saves, de app laat zien wat er
// geldt. Wat hier wél gerold wordt is wat het boek zelf laat rollen zonder
// doelwit om te raken: een genezing (Second Wind, Divine Spark), en de schade
// die al vaststaat zodra je hem aankondigt (Sneak Attack, Eldritch Blast).
//
// Vormen:
//   bron   — { label, max(lvl, p), kort(lvl) → 'alles' | 'een' | 'helft' | null, eenheid? }
//            Een lange rust zet élke bron terug. `kort` zegt wat een korte doet.
//   actie  — { id, label, icoon, bron?, kost?, soort, vanaf?, … }
//            soort: 'flits'      — verbruiken en tonen
//                   'genees'     — HP erbij, `formule(lvl,p)` of `bedrag: true` uit de bron
//                   'worp'       — schade rollen, `formule(lvl,p)` of `stralen(lvl)`
//                   'actief'     — een toestand aan (met `conditie`, `tekst`, `tempHp`);
//                                  `vormen` = kies uit je bekende Beast-gedaantes (Wild Shape)
//                   'inspiratie' — een die aan een bondgenoot geven
//                   'slots'      — verbruikte spell slots terug (`budget`, `pact`)
//                   'herstel'    — een bron weer vullen (eenmalig per lange rust)
//                   'slot-maken' / 'slot-smelten' — Font of Magic
//   doel: 'zelf' | 'bondgenoot' | 'vijand'  (bondgenoot = iemand uit je party, ook jijzelf)

const drempel = (tabel, lvl) => {
  let v = 0;
  for (const t of Object.keys(tabel).map(Number).sort((a, b) => a - b)) if (lvl >= t) v = tabel[t];
  return v;
};
const mod = (p, k) => { const v = parseInt(p?.[k]); return Number.isFinite(v) ? Math.floor((v - 10) / 2) : 0; };
const pb  = (lvl) => 2 + Math.floor((Math.max(1, lvl) - 1) / 4);
// Save DC: wat de speler zelf invulde wint, anders 8 + PB + mod.
const dc  = (lvl, p, k) => parseInt(p?.spellSaveDC) || (8 + pb(p?._totaalLevel || lvl) + mod(p, k));

// Save DC op een ability die geen spellcasting is: 8 + PB + mod.
const kracht = (lvl, p, k) => 8 + pb(p?._totaalLevel || lvl) + mod(p, k);

const ROTS = require('./rots');
// Mystic Arcanum: het level van de spreuk, en het Warlock-level waarop je hem krijgt.
const ARCANA = [[6, 11], [7, 13], [8, 15], [9, 17]];
const KLASSEN = {
  // De Barbarian heeft Rage op een eigen route; hier staat wat hij doet zolang hij raast.
  // `rots: true` hoort bij de rotswand en krijgt geen eigen knop; `bijRage` gaat vanzelf
  // mee als je in Rage gaat, `buiten` kan ook als je niet raast, en `metRage` stopt als de Rage dooft.
  barbarian: {
    naam: 'Barbarian', thema: 'barbarian', icoon: 'angry', bronnen: {}, acties: [
      { id: 'brutal', rots: true, buiten: true, vanaf: 9, label: 'Brutal Strike', icoon: 'hammer', soort: 'worp', woord: 'Brutal Strike',
        formule: (l) => (l >= 17 ? '2d10' : '1d10') } ],
  },

  bard: {
    naam: 'Bard', thema: 'bard', icoon: 'music',
    bronnen: {
      inspiratie: { label: 'Bardic Inspiration', max: (l, p) => Math.max(1, mod(p, 'cha')),
                    kort: (l) => (l >= 5 ? 'alles' : null) },
    },
    info: (l) => [`Inspiration die ${drempel({ 1: 'd6', 5: 'd8', 10: 'd10', 15: 'd12' }, l)}`],
    acties: [
      { id: 'inspireer', label: 'Inspireer', icoon: 'music', bron: 'inspiratie', kost: 1,
        soort: 'inspiratie', doel: 'bondgenoot', woord: 'Inspiratie', lied: true,
        die: (l) => drempel({ 1: 'd6', 5: 'd8', 10: 'd10', 15: 'd12' }, l) },
      { id: 'font', label: 'Font of Inspiration', icoon: 'sparkles', bron: 'inspiratie', soort: 'bijvullen', slot: true, vanaf: 5,
        woord: 'Font of Inspiration', regel: () => 'Een spell slot voor één use' },
    ],
  },

  cleric: {
    naam: 'Cleric', thema: 'cleric', icoon: 'church',
    bronnen: {
      channel: { label: 'Channel Divinity', max: (l) => drempel({ 2: 2, 6: 3, 18: 4 }, l), kort: () => 'een' },
      ingrijpen: { label: 'Divine Intervention', max: (l) => (l >= 10 ? 1 : 0), kort: () => null },
    },
    // `klok: true`: dit luid je in de klokkentoren, dus het krijgt geen eigen knop op het blad.
    info: (l, p) => [`Turn Undead DC ${dc(l, p, 'wis')}`],
    acties: [
      { id: 'spark-heal', klok: true, vanaf: 2, label: 'Divine Spark — genezen', icoon: 'heart-pulse', bron: 'channel', kost: 1,
        soort: 'genees', doel: 'bondgenoot', woord: 'Divine Spark',
        formule: (l, p) => `${drempel({ 1: 1, 7: 2, 13: 3, 18: 4 }, l)}d8+${Math.max(0, mod(p, 'wis'))}` },
      { id: 'spark-dmg', klok: true, vanaf: 2, label: 'Divine Spark — schade', icoon: 'sparkles', bron: 'channel', kost: 1,
        soort: 'worp', woord: 'Divine Spark', soortSchade: 'Radiant of Necrotic',
        formule: (l, p) => `${drempel({ 1: 1, 7: 2, 13: 3, 18: 4 }, l)}d8+${Math.max(0, mod(p, 'wis'))}`,
        regel: (l, p) => `Constitution save DC ${dc(l, p, 'wis')} voor de helft` },
      { id: 'turn-undead', klok: true, vanaf: 2, label: 'Turn Undead', icoon: 'skull', bron: 'channel', kost: 1,
        soort: 'flits', woord: 'Turn Undead',
        // Sear Undead: wie zijn save mist krijgt deze worp erbij.
        rolt: (l, p) => (l >= 5 ? { formule: `${minEen(mod(p, 'wis'))}d8`, wat: 'Radiant met Sear Undead' } : null),
        regel: (l, p) => `Undead binnen 30 voet: Wisdom save DC ${dc(l, p, 'wis')} of ze vluchten` },
      { id: 'ingrijpen', klok: true, vanaf: 10, label: 'Divine Intervention', icoon: 'church', bron: 'ingrijpen', kost: 1,
        soort: 'flits', woord: 'Divine Intervention', vrij: true,
        regel: (l) => (l >= 20 ? 'Een Cleric spell tot level 5, of Wish, zonder slot' : 'Een Cleric spell tot level 5, zonder slot') },
    ],
  },

  druid: {
    naam: 'Druid', thema: 'druid', icoon: 'tree-pine',
    bronnen: {
      wildshape: { label: 'Wild Shape', max: (l) => drempel({ 2: 2, 6: 3, 17: 4 }, l), kort: () => 'een' },
    },
    // Max CR en de bekende gedaantes staan in de eigen strook van Wild Shape.
    info: (l) => [`${l} Temporary HP`],
    acties: [
      { id: 'wildshape', label: 'Wild Shape', icoon: 'paw-print', bron: 'wildshape', kost: 1, vanaf: 2,
        soort: 'actief', conditie: 'wild-shape', tekst: 'Gedaante', vormen: true, woord: 'Wild Shape',
        // Circle of the Moon krijgt er drie keer zoveel.
        tempHp: (l, p) => l * (l >= 3 && [p?.subclass, p?.multiSubclass].some(x => /moon/i.test(String(x || ''))) ? 3 : 1),
        effecten: (l) => [`${l} Temporary HP`, 'Je game statistics worden die van de Beast; je houdt je eigen HP, Hit Dice en Intelligence, Wisdom en Charisma',
          'Geen spells casten, wél Concentration aanhouden'] },
    ],
  },

  fighter: {
    naam: 'Fighter', thema: 'fighter', icoon: 'swords',
    bronnen: {
      secondwind: { label: 'Second Wind', max: (l) => drempel({ 1: 2, 4: 3, 10: 4 }, l), kort: () => 'een' },
      surge:      { label: 'Action Surge', max: (l) => drempel({ 2: 1, 17: 2 }, l), kort: () => 'alles' },
      indomitable:{ label: 'Indomitable', max: (l) => drempel({ 9: 1, 13: 2, 17: 3 }, l), kort: () => null },
    },
    acties: [
      { id: 'secondwind', label: 'Second Wind', icoon: 'heart-pulse', bron: 'secondwind', kost: 1,
        soort: 'genees', doel: 'zelf', woord: 'Second Wind', formule: (l) => `1d10+${l}` },
      { id: 'surge', label: 'Action Surge', icoon: 'zap', bron: 'surge', kost: 1, vanaf: 2,
        soort: 'flits', woord: 'Action Surge', regel: () => 'Nog een Action deze beurt' },
      { id: 'indomitable', label: 'Indomitable', icoon: 'shield', bron: 'indomitable', kost: 1, vanaf: 9,
        soort: 'flits', woord: 'Indomitable', regel: (l) => `Gooi de save opnieuw, +${l}` },
    ],
  },

  monk: {
    naam: 'Monk', thema: 'monk', icoon: 'hand',
    bronnen: {
      focus: { label: 'Focus Points', max: (l) => (l >= 2 ? l : 0), kort: () => 'alles' },
    },
    info: (l, p) => [`Martial Arts ${drempel({ 1: 'd6', 5: 'd8', 11: 'd10', 17: 'd12' }, l)}`,
      ...(l >= 5 ? [`Stunning Strike DC ${dc(l, p, 'wis')}`] : [])],
    acties: [
      { id: 'flurry', inkt: true, label: 'Flurry of Blows', icoon: 'hand-fist', bron: 'focus', kost: 1, vanaf: 2,
        soort: 'flits', woord: 'Flurry of Blows', regel: (l) => `${l >= 10 ? 'Drie' : 'Twee'} Unarmed Strikes als Bonus Action` },
      { id: 'patient', inkt: true, label: 'Patient Defense', icoon: 'shield', bron: 'focus', kost: 1, vanaf: 2,
        soort: 'flits', woord: 'Patient Defense', regel: () => 'Disengage én Dodge als Bonus Action',
        tempHp: (l) => (l >= 10 ? `2${ma(l)}` : null) },
      { id: 'step', inkt: true, label: 'Step of the Wind', icoon: 'wind', bron: 'focus', kost: 1, vanaf: 2,
        soort: 'flits', woord: 'Step of the Wind', regel: () => 'Disengage én Dash, en je sprong verdubbelt' },
      { id: 'stun', inkt: true, label: 'Stunning Strike', icoon: 'shell', bron: 'focus', kost: 1, vanaf: 5,
        soort: 'flits', woord: 'Stunning Strike', regel: (l, p) => `Constitution save DC ${dc(l, p, 'wis')} of Stunned` },
      { id: 'deflect', inkt: true, label: 'Deflect Attacks', icoon: 'hand', vanaf: 3, soort: 'worp', woord: 'Deflect Attacks',
        formule: (l, p) => `1d10+${Math.max(0, l + mod(p, 'dex'))}`, regel: () => 'minder damage, als Reaction' },
      { id: 'redirect', inkt: true, label: 'Redirect Attack', icoon: 'zap', bron: 'focus', kost: 1, vanaf: 3, soort: 'worp',
        woord: 'Redirect Attack', formule: (l, p) => `2${ma(l)}+${Math.max(0, mod(p, 'dex'))}`,
        regel: (l, p) => `damage als de Dexterity save (DC ${dc(l, p, 'wis')}) mislukt` },
      { id: 'survivor', inkt: true, label: 'Disciplined Survivor', icoon: 'shield-check', bron: 'focus', kost: 1, vanaf: 14,
        soort: 'flits', woord: 'Disciplined Survivor', regel: () => 'Gooi je mislukte save opnieuw' },
      { id: 'superior', inkt: true, label: 'Superior Defense', icoon: 'mountain', bron: 'focus', kost: 3, vanaf: 18,
        soort: 'actief', woord: 'Superior Defense', conditie: 'resistance', eindeBijGevecht: true,
        effecten: () => ['Resistance tegen alle damage behalve Force', 'Eén minuut, of tot je Incapacitated bent'] },
      { id: 'metabolism', inkt: true, label: 'Uncanny Metabolism', icoon: 'refresh-cw', vanaf: 2,
        soort: 'herstel', herstelt: 'focus', woord: 'Uncanny Metabolism',
        formule: (l) => `1${drempel({ 1: 'd6', 5: 'd8', 11: 'd10', 17: 'd12' }, l)}+${l}`,
        regel: () => 'Bij initiative: alle Focus terug en genezing' },
    ],
  },

  paladin: {
    naam: 'Paladin', thema: 'paladin', icoon: 'shield-plus',
    bronnen: {
      handen:  { label: 'Lay on Hands', max: (l) => l * 5, kort: () => null, eenheid: 'HP' },
      channel: { label: 'Channel Divinity', max: (l) => drempel({ 3: 2, 11: 3 }, l), kort: () => 'een' },
      // **Paladin's Smite** (level 1, PHB 2024): "You always have the Divine
      // Smite spell prepared. In addition, you can cast it without expending a
      // spell slot, but you must finish a Long Rest before you can cast it in
      // this way again." Eén gratis smite per lange rust dus — die stond hier
      // niet, en dat is een hele feature die een Paladin van level 1 af heeft.
      smite:   { label: "Paladin's Smite", max: () => 1, kort: () => null },
    },
    acties: [
      { id: 'handen', eed: true, label: 'Lay on Hands', icoon: 'hand', bron: 'handen', bedrag: true,
        soort: 'genees', doel: 'bondgenoot', woord: 'Lay on Hands' },
      // **Geen plafond van 5d8.** Dat was de regel van 2014 ("to a maximum of
      // 5d8"). In 2024 is Divine Smite een spreuk van level 1 die 2d8 doet en
      // "1d8 for each spell slot level above 1" — zonder bovengrens. Een
      // Paladin die een slot van level 5 verbrandt doet 6d8, geen 5d8.
      { id: 'smite', eed: true, label: 'Divine Smite', icoon: 'zap', soort: 'worp', slot: true, woord: 'Divine Smite',
        soortSchade: 'Radiant', formule: (l, p, slot, fiend) => `${1 + (slot || 1) + (fiend ? 1 : 0)}d8` },
      // De gratis van Paladin's Smite: op zijn eigen teller, dus hij kost geen
      // slot en je ziet in één oogopslag of je hem nog hebt.
      { id: 'smite-gratis', eed: true, label: 'Divine Smite — zonder slot', icoon: 'zap', bron: 'smite', kost: 1,
        soort: 'worp', woord: 'Divine Smite', soortSchade: 'Radiant', formule: (l, p, slot, fiend) => (fiend ? '3d8' : '2d8') },
      { id: 'sense', eed: true, label: 'Divine Sense', icoon: 'eye', bron: 'channel', kost: 1, vanaf: 3,
        soort: 'flits', woord: 'Divine Sense', regel: () => 'Celestials, Fiends en Undead binnen 60 feet, tien minuten lang' },
      { id: 'abjure', eed: true, label: 'Abjure Foes', icoon: 'megaphone', bron: 'channel', kost: 1, vanaf: 9,
        soort: 'flits', woord: 'Abjure Foes', regel: (l, p) => `Tot ${minEen(mod(p, 'cha'))} ${minEen(mod(p, 'cha')) === 1 ? 'wezen' : 'wezens'} binnen 60 feet: Wisdom save DC ${dc(l, p, 'cha')} of Frightened` },
    ],
  },

  ranger: {
    naam: 'Ranger', thema: 'ranger', icoon: 'bow-arrow',
    bronnen: {
      // **De feature heet Favored Enemy, de spreuk Hunter's Mark.** In 2014 had
      // de Ranger een feature met die naam; in 2024 is het Favored Enemy, dat
      // je de spreuk altijd prepared geeft plus een aantal gratis castings.
      // De sleutel blijft `mark`: daar hangt de stand van elke Ranger aan.
      mark: { label: 'Favored Enemy', max: (l) => drempel({ 1: 2, 5: 3, 9: 4, 13: 5, 17: 6 }, l), kort: () => null },
    },
    info: (l) => [`Extra damage ${l >= 20 ? '1d10' : '1d6'}`],
    // `jacht: true`: deze drie hebben geen eigen knop, ze horen bij het scherm van de jacht.
    // `ofSlot`: zijn je gratis castings op, dan kan het ook met een spell slot.
    acties: [
      { id: 'raak', jacht: true, nodig: 'mark', label: "Hunter's Mark", icoon: 'bow-arrow', soort: 'worp', woord: "Hunter's Mark",
        formule: (l) => (l >= 20 ? '1d10' : '1d6'), soortSchade: 'Force' },
      { id: 'volg', jacht: true, nodig: 'mark', label: "Hunter's Mark", icoon: 'footprints', soort: 'volg', doel: 'vijand', woord: "Hunter's Mark" },
      { id: 'mark', jacht: true, ofSlot: true, label: "Hunter's Mark", icoon: 'crosshair', bron: 'mark', kost: 1,
        soort: 'actief', doel: 'vijand', conditie: 'concentration', doelConditie: 'hunters-mark',
        woord: "Hunter's Mark",
        effecten: (l) => [`+${l >= 20 ? '1d10' : '1d6'} Force damage als je het doelwit raakt`,
          'Advantage op Wisdom (Perception/Survival) om het te vinden', 'Concentration'] },
    ],
  },

  rogue: {
    naam: 'Rogue', thema: 'rogue', icoon: 'stiletto',
    bronnen: {},
    acties: [
      { id: 'sneak', label: 'Sneak Attack', icoon: 'stiletto', soort: 'worp', woord: 'Sneak Attack',
        formule: (l) => `${Math.ceil(l / 2)}d6`, regel: () => 'Eén keer per beurt',
        // Gaat via het schaduwpad (public/js/schaduwpad.js), met Cunning Strike erbij (lib/schaduwpad.js).
        sluip: true, dc: (l, p) => 8 + pb(p?._totaalLevel || l) + mod(p, 'dex') },
    ],
  },

  sorcerer: {
    naam: 'Sorcerer', thema: 'sorcerer', icoon: 'flame',
    bronnen: {
      innate: { label: 'Innate Sorcery', max: () => 2, kort: () => null },
      punten: { label: 'Sorcery Points', max: (l) => (l >= 2 ? l : 0), kort: () => null },
    },
    acties: [
      { id: 'innate', label: 'Innate Sorcery', icoon: 'wand-sparkles', bron: 'innate', kost: 1,
        soort: 'actief', conditie: 'innate-sorcery', woord: 'Innate Sorcery', eindeBijGevecht: true,
        effecten: () => ['Spell save DC +1', 'Advantage op spell attack rolls met Sorcerer-spells', 'Eén minuut'] },
      // `oer`: deze drie doe je in de Bron (public/js/oerbron.js), dus ze
      // krijgen geen eigen knop op het blad.
      { id: 'metamagic', oer: true, label: 'Metamagic', icoon: 'sparkles', bron: 'punten', vanaf: 2,
        soort: 'flits', keuze: {
          'Careful Spell': 1, 'Distant Spell': 1, 'Empowered Spell': 1, 'Extended Spell': 1,
          'Heightened Spell': 2, 'Quickened Spell': 2, 'Seeking Spell': 1, 'Subtle Spell': 1,
          'Transmuted Spell': 1, 'Twinned Spell': 1 } },
      { id: 'slot-maken', oer: true, label: 'Spell slot maken', icoon: 'plus', bron: 'punten', vanaf: 2,
        soort: 'slot-maken', woord: 'Font of Magic', kosten: { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 } },
      { id: 'slot-smelten', oer: true, label: 'Slot omsmelten', icoon: 'flame', bron: 'punten', vanaf: 2,
        soort: 'slot-smelten', woord: 'Font of Magic' },
    ],
  },

  warlock: {
    naam: 'Warlock', thema: 'warlock', icoon: 'eye',
    bronnen: {
      cunning: { label: 'Magical Cunning', max: (l) => (l >= 2 ? 1 : 0), kort: () => null },
      contact: { label: 'Contact Patron', max: (l) => (l >= 9 ? 1 : 0), kort: () => null },
      ...Object.fromEntries(ARCANA.map(([niv, vanaf]) => [`arcanum${niv}`, { label: `Mystic Arcanum, level ${niv}`, max: (l) => (l >= vanaf ? 1 : 0), kort: () => null }])),
    },
    info: (l) => [`Eldritch Blast: ${drempel({ 1: 1, 5: 2, 11: 3, 17: 4 }, l)} ${l >= 5 ? 'stralen' : 'straal'}`],
    acties: [
      { id: 'blast', label: 'Eldritch Blast', icoon: 'zap', soort: 'worp', woord: 'Eldritch Blast',
        soortSchade: 'Force', stralen: (l) => drempel({ 1: 1, 5: 2, 11: 3, 17: 4 }, l),
        // Wat je in je pact tekende telt hier meteen mee.
        formule: (l, p) => (blast(p, 'Agonizing Blast') && mod(p, 'cha') > 0 ? `1d10+${mod(p, 'cha')}` : '1d10'),
        regel: (l, p) => ['Per straal een eigen attack roll', blast(p, 'Eldritch Spear') && `bereik ${120 + 30 * l} ft.`,
          blast(p, 'Repelling Blast') && '10 ft. achteruit bij een treffer (Large of kleiner)'].filter(Boolean).join(' · ') },
      // `contract: true`: dit vraag je je patron op papier (de kleine lettertjes), dus het krijgt geen eigen knop op het blad.
      { id: 'cunning', contract: true, label: 'Magical Cunning', icoon: 'refresh-cw', bron: 'cunning', kost: 1, vanaf: 2,
        soort: 'slots', pact: true, alles: (l) => l >= 20, woord: 'Magical Cunning',
        regel: (l) => (l >= 20 ? 'Al je Pact Magic spell slots terug' : 'De helft van je Pact Magic spell slots terug, naar boven afgerond') },
      { id: 'contact', contract: true, vanaf: 9, label: 'Contact Patron', icoon: 'eye', bron: 'contact', kost: 1, soort: 'flits', woord: 'Contact Other Plane',
        vrij: true, vraag: 'Wat wil je weten?', regel: () => 'Contact Other Plane zonder spell slot; de saving throw lukt vanzelf' },
      ...ARCANA.map(([niv, vanaf]) => ({ id: `arcanum${niv}`, contract: true, vanaf, label: `Mystic Arcanum ${niv}`, icoon: 'sparkles', bron: `arcanum${niv}`, kost: 1, soort: 'flits', woord: 'Mystic Arcanum',
        vrij: true, vraag: 'Welke spreuk?', regel: () => `Eén level ${niv} spell zonder spell slot` })),
    ],
  },

  wizard: {
    naam: 'Wizard', thema: 'wizard', icoon: 'book-open',
    bronnen: {
      recovery: { label: 'Arcane Recovery', max: () => 1, kort: () => null },
    },
    info: (l) => [`Tot ${Math.ceil(l / 2)} slotniveaus terug`],
    acties: [
      { id: 'recovery', label: 'Arcane Recovery', icoon: 'book-open', bron: 'recovery', kost: 1,
        soort: 'slots', budget: (l) => Math.ceil(l / 2), maxNiveau: 5, woord: 'Arcane Recovery' },
    ],
  },

  artificer: {
    naam: 'Artificer', thema: 'artificer', icoon: 'hammer',
    bronnen: {
      genius: { label: 'Flash of Genius', max: (l, p) => (l >= 7 ? Math.max(1, mod(p, 'int')) : 0), kort: () => null },
    },
    acties: [
      { id: 'genius', label: 'Flash of Genius', icoon: 'cog', bron: 'genius', kost: 1, vanaf: 7,
        soort: 'flits', doel: 'bondgenoot', woord: 'Flash of Genius',
        regel: (l, p) => `+${Math.max(1, mod(p, 'int'))} op die ability check of saving throw` },
    ],
  },
};

// ── Subclasses uit de PHB 2024 ───────────────────────────────────────────────
// Dezelfde maat als bij de subklassekaarten: alleen wat aan tafel een getal,
// een stand of een worp heeft. Een Champion die op 19 crit, een Thief met Fast
// Hands of een College of Dance die anders beweegt hebben geen knop nodig.
// Een subclass mag de bronnen van zijn class gebruiken (`bron: 'channel'`,
// `'wildshape'`, `'focus'`, `'inspiratie'`): die worden samengevoegd.
//
// Extra vormen die alleen hier voorkomen:
//   soort 'temp'      — Temporary HP geven (`formule`), aan jezelf of een bondgenoot
//   dobbels           — genezen uit een pool dobbelstenen; je kiest hoeveel
//   limiet            — genezen tot een maximum, voor een vaste prijs (Preserve Life)
//   opties            — een keuze zonder prijs (Bear/Eagle/Wolf, de maneuvers)
//   soort 'portent'   — d20's vooraf gooien; 'portent-gebruik' zet er een in
//   soort 'bijvullen' — een voorraad aanvullen (de Arcane Ward laden)
//   conditie bij 'flits' — zet die conditie op je token (Tides of Chaos)
//   thema             — de kleur op het tafelscherm, als die van de class niet past
const ma  = (l) => drempel({ 1: 'd6', 5: 'd8', 11: 'd10', 17: 'd12' }, l);
const psi = (l) => drempel({ 3: 'd6', 5: 'd8', 11: 'd10', 17: 'd12' }, l);
const rageSchade = (l) => drempel({ 1: 2, 9: 3, 16: 4 }, l);
const minEen = (n) => Math.max(1, n);
const BI = (l) => drempel({ 1: 'd6', 5: 'd8', 10: 'd10', 15: 'd12' }, l);

const MANEUVERS = ['Ambush', 'Bait and Switch', "Commander's Strike", 'Commanding Presence', 'Disarming Attack',
  'Distracting Strike', 'Evasive Footwork', 'Feinting Attack', 'Goading Attack', 'Lunging Attack',
  'Maneuvering Attack', 'Menacing Attack', 'Parry', 'Precision Attack', 'Pushing Attack', 'Rally',
  'Riposte', 'Sweeping Attack', 'Tactical Assessment', 'Trip Attack'];

const SUBKLASSEN = [
  // ── Barbarian ──
  { klasse: 'barbarian', naam: 'Path of the Berserker', match: /berserker/i,
    bronnen: { vrees: { label: 'Intimidating Presence', max: (l) => (l >= 14 ? 1 : 0), kort: () => null } },
    acties: [
      { id: 'frenzy', rots: true, label: 'Frenzy', icoon: 'angry', soort: 'worp', woord: 'Frenzy',
        formule: (l) => `${rageSchade(l)}d6`, regel: () => 'Eerste treffer met Reckless Attack terwijl je raast' },
      { id: 'vrees', rots: true, buiten: true, ofRage: true, vanaf: 14, label: 'Intimidating Presence', icoon: 'megaphone', bron: 'vrees', kost: 1, soort: 'flits', woord: 'Intimidating Presence',
        regel: (l, p) => `Wie je kiest binnen 30 voet: Wisdom save DC ${kracht(l, p, 'str')} of 1 minuut Frightened` } ] },
  { klasse: 'barbarian', naam: 'Path of the Wild Heart', match: /wild ?heart/i, acties: [
    { id: 'wilds', rots: true, bijRage: true, metRage: true, label: 'Rage of the Wilds', icoon: 'paw-print', soort: 'actief', woord: 'Rage of the Wilds',
      opties: ['Bear', 'Eagle', 'Wolf'], eindeBijGevecht: true, thema: 'druid',
      effecten: () => ['Bear: Resistance tegen alles behalve Force, Necrotic, Psychic en Radiant',
        'Eagle: Disengage en Dash als Bonus Action', 'Wolf: bondgenoten hebben Advantage tegen vijanden naast jou'] } ] },
  { klasse: 'barbarian', naam: 'Path of the World Tree', match: /world ?tree/i, acties: [
    { id: 'vitality', rots: true, bijRage: true, label: 'Vitality Surge', icoon: 'tree-pine', soort: 'temp', doel: 'zelf', woord: 'Vitality of the Tree',
      formule: (l) => String(l), regel: () => 'Als je in Rage gaat', thema: 'druid' },
    { id: 'lifegiving', rots: true, label: 'Life-Giving Force', icoon: 'sprout', soort: 'temp', doel: 'bondgenoot', woord: 'Life-Giving Force',
      formule: (l) => `${rageSchade(l)}d6`, regel: () => 'Aan het begin van je beurt, terwijl je raast', thema: 'druid' } ] },
  { klasse: 'barbarian', naam: 'Path of the Zealot', match: /zealot/i,
    bronnen: { goden: { label: 'Warrior of the Gods', max: (l) => drempel({ 3: 4, 6: 5, 12: 6, 17: 7 }, l), kort: () => null, eenheid: 'd12' } },
    acties: [
      { id: 'fury', rots: true, label: 'Divine Fury', icoon: 'sun', soort: 'worp', woord: 'Divine Fury', thema: 'paladin',
        formule: (l) => `1d6+${Math.floor(l / 2)}`, soortSchade: 'Necrotic of Radiant', regel: () => 'Eerste treffer per beurt terwijl je raast' },
      { id: 'goden', label: 'Warrior of the Gods', icoon: 'heart-pulse', bron: 'goden', soort: 'genees', doel: 'zelf',
        dobbels: { die: 'd12', max: (l) => drempel({ 3: 4, 6: 5, 12: 6, 17: 7 }, l) }, woord: 'Warrior of the Gods', thema: 'paladin' } ] },
  // De paden uit de oudere boeken, in eigen woorden.
  { klasse: 'barbarian', naam: 'Path of the Totem Warrior', match: /totem/i, acties: [
    { id: 'totem', rots: true, bijRage: true, metRage: true, label: 'Totem Spirit', icoon: 'paw-print', soort: 'actief', woord: 'Totem Spirit', eindeBijGevecht: true, thema: 'druid',
      opties: ['Bear', 'Eagle', 'Elk', 'Tiger', 'Wolf'],
      effecten: () => ['Bear: Resistance tegen alles behalve Psychic', 'Eagle: Dash als Bonus Action, Disadvantage op Opportunity Attacks tegen jou', 'Elk: 15 voet meer Speed', 'Tiger: verder en hoger springen', 'Wolf: bondgenoten hebben Advantage tegen vijanden naast jou'] } ] },
  { klasse: 'barbarian', naam: 'Path of the Battlerager', match: /battlerager/i, acties: [
    { id: 'stekels', rots: true, label: 'Battlerager Armor', icoon: 'shield', soort: 'worp', woord: 'Battlerager Armor',
      formule: (l, p) => { const n = mod(p, 'str') + rageSchade(l); return `1d4${n < 0 ? n : `+${n}`}`; }, soortSchade: 'Piercing', regel: () => 'Een Bonus Action met je stekels' },
    { id: 'abandon', rots: true, vanaf: 6, label: 'Reckless Abandon', icoon: 'shield-plus', soort: 'temp', doel: 'zelf', woord: 'Reckless Abandon',
      formule: (l, p) => String(minEen(mod(p, 'con'))), regel: () => 'Bij Reckless Attack terwijl je raast' } ] },
  { klasse: 'barbarian', naam: 'Path of the Ancestral Guardian', match: /ancestral/i, acties: [
    { id: 'voorouders', rots: true, label: 'Ancestral Protectors', icoon: 'ghost', soort: 'flits', woord: 'Ancestral Protectors',
      regel: () => 'Wie je het eerst raakt: Disadvantage tegen anderen, en die krijgen Resistance' },
    { id: 'geestschild', rots: true, vanaf: 6, label: 'Spirit Shield', icoon: 'shield-half', soort: 'flits', woord: 'Spirit Shield',
      rolt: (l) => ({ formule: `${l >= 14 ? 4 : l >= 10 ? 3 : 2}d6`, wat: 'minder damage' }), regel: () => 'Reaction voor iemand binnen 30 voet' } ] },
  { klasse: 'barbarian', naam: 'Path of the Storm Herald', match: /storm ?herald/i, acties: [
    { id: 'aura', rots: true, label: 'Storm Aura', icoon: 'cloud-lightning', soort: 'flits', woord: 'Storm Aura', opties: ['Desert', 'Sea', 'Tundra'],
      perKeuze: (l, p, k) => { const n = l >= 20 ? 6 : l >= 15 ? 5 : l >= 10 ? 4 : l >= 5 ? 3 : 2; return k === 'Sea' ? { formule: `${l >= 20 ? 4 : l >= 15 ? 3 : l >= 10 ? 2 : 1}d6`, wat: `Lightning, Dexterity save DC ${kracht(l, p, 'con')} voor de helft` } : k === 'Tundra' ? { formule: String(n), wat: 'Temporary HP voor wie je kiest' } : { formule: String(n), wat: 'Fire voor iedereen in je aura' }; },
      regel: () => '10 voet om je heen, als je in Rage gaat en daarna als Bonus Action' } ] },
  { klasse: 'barbarian', naam: 'Path of the Beast', match: /\bbeast\b/i, acties: [
    { id: 'gedaante', rots: true, bijRage: true, metRage: true, label: 'Form of the Beast', icoon: 'bone', soort: 'actief', woord: 'Form of the Beast', eindeBijGevecht: true, thema: 'druid',
      opties: ['Bite', 'Claws', 'Tail'],
      effecten: (l, p) => [`Bite: 1d8 Piercing, en ${pb(p?._totaalLevel || l)} HP terug als je onder de helft zit`, 'Claws: 1d6 Slashing, en een extra aanval', 'Tail: 1d8 Piercing met Reach, en een d8 op je AC als Reaction'] } ] },
  { klasse: 'barbarian', naam: 'Path of Wild Magic', match: /wild ?magic/i, acties: [
    { id: 'wildsurge', rots: true, bijRage: true, label: 'Wild Surge', icoon: 'sparkles', soort: 'flits', woord: 'Wild Surge',
      rolt: () => ({ formule: '1d8', lijst: ROTS.SURGE }), regel: () => 'Een d8 als je in Rage gaat' } ] },
  { klasse: 'barbarian', naam: 'Path of the Giant', match: /giant/i, acties: [
    { id: 'reus', rots: true, bijRage: true, metRage: true, label: "Giant's Havoc", icoon: 'mountain', soort: 'actief', woord: "Giant's Havoc", eindeBijGevecht: true,
      effecten: (l) => ['Je bent Large, met 5 voet meer Reach', `+${rageSchade(l)} op wapens die je gooit`] },
    { id: 'cleaver', rots: true, vanaf: 6, label: 'Elemental Cleaver', icoon: 'axe', soort: 'worp', woord: 'Elemental Cleaver', opties: ['Acid', 'Cold', 'Fire', 'Lightning', 'Thunder'],
      formule: (l) => (l >= 14 ? '2d6' : '1d6'), regel: () => 'Extra bij elke treffer met je wapen' } ] },

  // ── Bard ──
  { klasse: 'bard', naam: 'College of Glamour', match: /glamour/i, acties: [
    { id: 'mantle', label: 'Mantle of Inspiration', icoon: 'sparkles', bron: 'inspiratie', kost: 1, soort: 'worp',
      woord: 'Mantle of Inspiration', formule: (l) => '1' + BI(l),
      regel: (l, p) => `Tot ${minEen(mod(p, 'cha'))} bondgenoten krijgen twee keer dat aan Temporary HP` } ] },
  { klasse: 'bard', naam: 'College of Lore', match: /lore/i, acties: [
    { id: 'cutting', label: 'Cutting Words', icoon: 'quote', bron: 'inspiratie', kost: 1, soort: 'worp',
      woord: 'Cutting Words', formule: (l) => '1' + BI(l), regel: () => 'Van de attack roll, damage roll of ability check af' } ] },

  // ── Cleric ──
  { klasse: 'cleric', naam: 'Life Domain', match: /\blife\b/i, acties: [
    { id: 'preserve', klok: true, label: 'Preserve Life', icoon: 'heart-pulse', bron: 'channel', kost: 1, soort: 'verdeel',
      totaal: (l) => l * 5, half: true, woord: 'Preserve Life',
      regel: (l) => `Verdeel ${l * 5} HP; niemand boven de helft van zijn maximum` } ] },
  { klasse: 'cleric', naam: 'Light Domain', match: /\blight\b/i,
    bronnen: { flare: { label: 'Warding Flare', max: (l, p) => minEen(mod(p, 'wis')), kort: () => null } },
    acties: [
      { id: 'dawn', klok: true, label: 'Radiance of the Dawn', icoon: 'sunset', bron: 'channel', kost: 1, soort: 'worp',
        woord: 'Radiance of the Dawn', formule: (l) => `2d10+${l}`, soortSchade: 'Radiant',
        regel: (l, p) => `Constitution save DC ${dc(l, p, 'wis')} voor de helft` },
      { id: 'flare', label: 'Warding Flare', icoon: 'sun', bron: 'flare', kost: 1, soort: 'flits', woord: 'Warding Flare',
        regel: () => 'Disadvantage op de aanval tegen jou of een bondgenoot' } ] },
  { klasse: 'cleric', naam: 'Trickery Domain', match: /trickery/i, acties: [
    { id: 'duplicity', klok: true, label: 'Invoke Duplicity', icoon: 'venetian-mask', bron: 'channel', kost: 1, soort: 'actief',
      woord: 'Invoke Duplicity', eindeBijGevecht: true,
      effecten: () => ['Een illusie van jezelf binnen 30 voet', 'Je cast spells vanaf zijn plek', 'Advantage op aanvallen tegen wie naast hem staat'] } ] },
  { klasse: 'cleric', naam: 'War Domain', match: /\bwar\b/i,
    bronnen: { priest: { label: 'War Priest', max: (l, p) => minEen(mod(p, 'wis')), kort: () => 'alles' } },
    acties: [
      { id: 'priest', label: 'War Priest', icoon: 'swords', bron: 'priest', kost: 1, soort: 'flits', woord: 'War Priest',
        regel: () => 'Een aanval als Bonus Action' },
      { id: 'guided', klok: true, label: 'Guided Strike', icoon: 'target', bron: 'channel', kost: 1, soort: 'flits', woord: 'Guided Strike',
        regel: () => '+10 op die attack roll' } ] },
  // De domeinen uit de andere boeken: alleen hun Channel Divinity, in eigen woorden.
  // Knowledge, Arcana en Grave volgens hun nieuwste druk.
  { klasse: 'cleric', naam: 'Knowledge Domain', match: /knowledge/i, acties: [
    { id: 'mind', klok: true, label: 'Mind Magic', icoon: 'brain', bron: 'channel', kost: 1, soort: 'flits', woord: 'Mind Magic',
      regel: () => 'Cast een Divination spell van je domein zonder slot of materials' } ] },
  { klasse: 'cleric', naam: 'Nature Domain', match: /nature/i, acties: [
    { id: 'charm', klok: true, label: 'Charm Animals and Plants', icoon: 'leaf', bron: 'channel', kost: 1, soort: 'flits', woord: 'Charm Animals and Plants',
      regel: (l, p) => `Beasts en Plants binnen 30 voet: Wisdom save DC ${dc(l, p, 'wis')} of 1 minuut Charmed` } ] },
  { klasse: 'cleric', naam: 'Tempest Domain', match: /tempest/i, acties: [
    { id: 'wrath', klok: true, label: 'Destructive Wrath', icoon: 'cloud-lightning', bron: 'channel', kost: 1, soort: 'flits', woord: 'Destructive Wrath',
      regel: () => 'Neem het maximum van je Lightning of Thunder damage in plaats van te rollen' } ] },
  { klasse: 'cleric', naam: 'Death Domain', match: /\bdeath\b/i, acties: [
    { id: 'touch', klok: true, label: 'Touch of Death', icoon: 'skull', bron: 'channel', kost: 1, soort: 'worp', woord: 'Touch of Death',
      formule: (l) => String(5 + 2 * l), soortSchade: 'Necrotic', regel: () => 'extra, bij een melee treffer' } ] },
  { klasse: 'cleric', naam: 'Arcana Domain', match: /arcana/i, acties: [
    { id: 'fortify', klok: true, label: 'Fortifying Spell', icoon: 'shield-plus', bron: 'channel', kost: 1, soort: 'temp', doel: 'bondgenoot', woord: 'Fortifying Spell',
      formule: (l) => `2d8+${l}`, regel: () => 'Een doelwit van je spell krijgt Temporary HP' },
    { id: 'tenacious', klok: true, label: 'Tenacious Spell', icoon: 'minus', bron: 'channel', kost: 1, soort: 'flits', woord: 'Tenacious Spell',
      rolt: () => ({ formule: '1d6', wat: 'van de save af' }), regel: () => 'Een gelukte save tegen je spell wordt lager' } ] },
  { klasse: 'cleric', naam: 'Forge Domain', match: /forge/i, acties: [
    { id: 'artisan', klok: true, label: "Artisan's Blessing", icoon: 'anvil', bron: 'channel', kost: 1, soort: 'flits', woord: "Artisan's Blessing",
      regel: () => 'Een ritual van een uur maakt een metalen voorwerp tot 100 gp' } ] },
  { klasse: 'cleric', naam: 'Grave Domain', match: /grave/i, acties: [
    { id: 'path', klok: true, label: 'Path to the Grave', icoon: 'skull', bron: 'channel', kost: 1, soort: 'flits', woord: 'Path to the Grave',
      regel: (l) => `Een vervloekt doelwit: Disadvantage op attack rolls en saves, en één treffer doet ${l} extra` } ] },
  { klasse: 'cleric', naam: 'Order Domain', match: /\border\b/i, acties: [
    { id: 'demand', klok: true, label: "Order's Demand", icoon: 'megaphone', bron: 'channel', kost: 1, soort: 'flits', woord: "Order's Demand",
      regel: (l, p) => `Wie je kiest binnen 30 voet: Wisdom save DC ${dc(l, p, 'wis')} of Charmed, en laat vallen wat hij vasthoudt` } ] },
  { klasse: 'cleric', naam: 'Peace Domain', match: /peace/i, acties: [
    { id: 'balm', klok: true, label: 'Balm of Peace', icoon: 'heart-pulse', bron: 'channel', kost: 1, soort: 'verdeel', woord: 'Balm of Peace',
      formule: (l, p) => `2d6+${minEen(mod(p, 'wis'))}`, regel: () => 'Wie je onderweg aanraakt krijgt een eigen worp' } ] },
  { klasse: 'cleric', naam: 'Twilight Domain', match: /twilight/i, acties: [
    { id: 'sanctuary', klok: true, label: 'Twilight Sanctuary', icoon: 'cloud-moon', bron: 'channel', kost: 1, soort: 'actief', eindeBijGevecht: true, woord: 'Twilight Sanctuary',
      effecten: (l) => ['Dim light, 30 voet om je heen, 1 minuut', `Wie daar zijn beurt eindigt: 1d6+${l} Temporary HP`, 'Of er stopt een Charmed of Frightened'] } ] },

  // ── Druid ──
  { klasse: 'druid', naam: 'Circle of the Land', match: /\bland\b/i, acties: [
    { id: 'landsaid', label: "Land's Aid", icoon: 'sprout', bron: 'wildshape', kost: 1, soort: 'worp', woord: "Land's Aid",
      formule: () => '2d6', soortSchade: 'Necrotic', regel: (l, p) => `Constitution save DC ${dc(l, p, 'wis')}; en één wezen geneest 2d6` } ] },
  { klasse: 'druid', naam: 'Circle of the Sea', match: /\bsea\b/i, acties: [
    { id: 'wrath', label: 'Wrath of the Sea', icoon: 'waves', bron: 'wildshape', kost: 1, soort: 'actief',
      woord: 'Wrath of the Sea', eindeBijGevecht: true,
      effecten: (l, p) => [`Emanation van 5 voet, tien minuten`, `${minEen(mod(p, 'wis'))}d6 Cold damage, Constitution save DC ${dc(l, p, 'wis')}`, 'Wie faalt, schuift 15 voet weg'] } ] },
  { klasse: 'druid', naam: 'Circle of the Stars', match: /\bstars?\b/i,
    bronnen: { starmap: { label: 'Star Map', max: (l, p) => minEen(mod(p, 'wis')), kort: () => null } },
    acties: [
      { id: 'starry', label: 'Starry Form', icoon: 'sparkle', bron: 'wildshape', kost: 1, soort: 'actief', woord: 'Starry Form',
        opties: ['Archer', 'Chalice', 'Dragon'], eindeBijGevecht: true, thema: 'wizard',
        effecten: (l, p) => ['Archer: Ranged spell attack als Bonus Action, 1d8 + WIS Radiant',
          'Chalice: wie je geneest met een slot, geneest iemand anders 1d8 + WIS',
          'Dragon: een 9 of lager op INT/WIS-checks en Concentration wordt een 10'] },
      { id: 'starmap', label: 'Guiding Bolt', icoon: 'star', bron: 'starmap', kost: 1, soort: 'flits', woord: 'Guiding Bolt',
        regel: () => 'Zonder spell slot, via je Star Map', thema: 'wizard' } ] },

  // ── Fighter ──
  { klasse: 'fighter', naam: 'Battle Master', match: /battle ?master/i,
    bronnen: { superiority: { label: 'Superiority Dice', max: (l) => drempel({ 3: 4, 7: 5, 15: 6 }, l), kort: () => 'alles',
      eenheid: '' } },
    info: (l) => [`Superiority Die ${drempel({ 3: 'd8', 10: 'd10', 18: 'd12' }, l)}`],
    acties: [
      { id: 'maneuver', label: 'Maneuver', icoon: 'swords', bron: 'superiority', kost: 1, soort: 'worp', woord: 'Maneuver',
        opties: MANEUVERS, formule: (l) => '1' + drempel({ 3: 'd8', 10: 'd10', 18: 'd12' }, l) } ] },
  { klasse: 'fighter', naam: 'Psi Warrior', match: /psi ?warrior/i,
    bronnen: { psi: { label: 'Psionic Energy Dice', max: (l) => 2 * pb(l), kort: () => 'een' } },
    info: (l) => [`Psionic Energy Die ${psi(l)}`],
    acties: [
      { id: 'field', label: 'Protective Field', icoon: 'shield', bron: 'psi', kost: 1, soort: 'worp', woord: 'Protective Field',
        formule: (l, p) => `1${psi(l)}+${Math.max(0, mod(p, 'int'))}`, regel: () => 'Zoveel minder damage voor jou of een bondgenoot', thema: 'wizard' },
      { id: 'strike', label: 'Psionic Strike', icoon: 'brain', bron: 'psi', kost: 1, soort: 'worp', woord: 'Psionic Strike',
        formule: (l, p) => `1${psi(l)}+${Math.max(0, mod(p, 'int'))}`, soortSchade: 'Force', thema: 'wizard' },
      { id: 'telekinetic', label: 'Telekinetic Movement', icoon: 'wind', bron: 'psi', kost: 1, soort: 'flits',
        woord: 'Telekinetic Movement', regel: () => 'Verplaats een wezen of voorwerp 30 voet', thema: 'wizard' } ] },

  // ── Monk ──
  { klasse: 'monk', naam: 'Warrior of Mercy', match: /mercy/i, acties: [
    { id: 'healing', label: 'Hand of Healing', icoon: 'hand', bron: 'focus', kost: 1, soort: 'genees', doel: 'bondgenoot',
      woord: 'Hand of Healing', formule: (l, p) => `1${ma(l)}+${Math.max(0, mod(p, 'wis'))}`, thema: 'cleric' },
    { id: 'harm', label: 'Hand of Harm', icoon: 'skull', bron: 'focus', kost: 1, soort: 'worp', woord: 'Hand of Harm',
      formule: (l, p) => `1${ma(l)}+${Math.max(0, mod(p, 'wis'))}`, soortSchade: 'Necrotic', regel: () => 'Eén keer per beurt' } ] },
  { klasse: 'monk', naam: 'Warrior of Shadow', match: /shadow/i, acties: [
    { id: 'darkness', label: 'Shadow Arts', icoon: 'moon', bron: 'focus', kost: 1, soort: 'flits', woord: 'Darkness',
      regel: () => 'Darkness zonder spell slot, en jij ziet erin' } ] },
  { klasse: 'monk', naam: 'Warrior of the Elements', match: /elements/i, acties: [
    { id: 'attune', label: 'Elemental Attunement', icoon: 'flame', bron: 'focus', kost: 1, soort: 'actief',
      woord: 'Elemental Attunement', eindeBijGevecht: true, thema: 'sorcerer',
      effecten: () => ['Tien minuten: je reikwijdte +10 voet', 'Unarmed Strikes doen Acid, Cold, Fire, Lightning of Thunder damage',
        'Een treffer mag het doelwit 10 voet duwen of trekken'] } ] },
  { klasse: 'monk', naam: 'Warrior of the Open Hand', match: /open ?hand/i,
    bronnen: { wholeness: { label: 'Wholeness of Body', max: (l, p) => (l >= 6 ? minEen(mod(p, 'wis')) : 0), kort: () => null } },
    acties: [
      { id: 'wholeness', label: 'Wholeness of Body', icoon: 'heart-pulse', bron: 'wholeness', kost: 1, vanaf: 6, soort: 'genees',
        doel: 'zelf', woord: 'Wholeness of Body', formule: (l, p) => `1${ma(l)}+${Math.max(0, mod(p, 'wis'))}` } ] },

  // ── Paladin ──
  { klasse: 'paladin', naam: 'Oath of Devotion', match: /devotion/i, acties: [
    { id: 'sacred', eed: true, label: 'Sacred Weapon', icoon: 'sword', bron: 'channel', kost: 1, soort: 'actief', woord: 'Sacred Weapon',
      eindeBijGevecht: true, effecten: (l, p) => [`+${minEen(mod(p, 'cha'))} op attack rolls met dat wapen`, 'Het wapen geeft licht en doet Radiant damage', 'Tien minuten'] } ] },
  { klasse: 'paladin', naam: 'Oath of Glory', match: /glory/i, acties: [
    { id: 'athlete', eed: true, label: 'Peerless Athlete', icoon: 'footprints', bron: 'channel', kost: 1, soort: 'actief', woord: 'Peerless Athlete',
      effecten: () => ['Advantage op Athletics en Acrobatics', 'Je springt 10 voet verder', 'Een uur'] },
    { id: 'inspiring', eed: true, label: 'Inspiring Smite', icoon: 'sparkles', bron: 'channel', kost: 1, soort: 'temp', doel: 'bondgenoot',
      woord: 'Inspiring Smite', formule: (l) => `2d8+${l}`, regel: () => 'Na een Divine Smite; te verdelen over wie je wilt' } ] },
  { klasse: 'paladin', naam: 'Oath of the Ancients', match: /ancients/i, acties: [
    { id: 'wrath', eed: true, label: "Nature's Wrath", icoon: 'trees', bron: 'channel', kost: 1, soort: 'flits', woord: "Nature's Wrath",
      thema: 'druid', regel: (l, p) => `Strength save DC ${dc(l, p, 'cha')} of Restrained` } ] },
  { klasse: 'paladin', naam: 'Oath of Vengeance', match: /vengeance/i, acties: [
    { id: 'vow', eed: true, label: 'Vow of Enmity', icoon: 'crosshair', bron: 'channel', kost: 1, soort: 'actief', doel: 'vijand',
      woord: 'Vow of Enmity', eindeBijGevecht: true, effecten: () => ['Advantage op attack rolls tegen dit wezen', 'Eén minuut'] } ] },

  // ── Ranger ──
  { klasse: 'ranger', naam: 'Fey Wanderer', match: /fey ?wanderer/i, acties: [
    { id: 'dreadful', label: 'Dreadful Strikes', icoon: 'sparkle', soort: 'worp', woord: 'Dreadful Strikes', thema: 'bard',
      formule: (l) => (l >= 11 ? '1d6' : '1d4'), soortSchade: 'Psychic', regel: () => 'Eén keer per beurt per doelwit' } ] },
  { klasse: 'ranger', naam: 'Gloom Stalker', match: /gloom/i,
    bronnen: { dread: { label: 'Dreadful Strike', max: (l, p) => minEen(mod(p, 'wis')), kort: () => null } },
    acties: [
      { id: 'dread', label: 'Dreadful Strike', icoon: 'moon', bron: 'dread', kost: 1, soort: 'worp', woord: 'Dreadful Strike',
        formule: () => '2d6', soortSchade: 'Psychic', thema: 'rogue' } ] },
  { klasse: 'ranger', naam: 'Hunter', match: /\bhunter\b/i, acties: [
    { id: 'colossus', label: 'Colossus Slayer', icoon: 'target', soort: 'worp', woord: 'Colossus Slayer',
      formule: () => '1d8', regel: () => 'Eén keer per beurt, tegen een gewond doelwit' } ] },

  // ── Rogue ──
  { klasse: 'rogue', naam: 'Assassin', match: /assassin/i, acties: [
    { id: 'assassinate', label: 'Assassinate', icoon: 'skull', soort: 'flits', woord: 'Assassinate',
      regel: (l) => `Eerste ronde: Advantage, en een treffer doet +${l} damage` } ] },
  { klasse: 'rogue', naam: 'Soulknife', match: /soulknife/i,
    bronnen: { psi: { label: 'Psionic Energy Dice', max: (l) => 2 * pb(l), kort: () => 'een' } },
    info: (l) => [`Psionic Energy Die ${psi(l)}`],
    acties: [
      { id: 'blades', label: 'Psychic Blades', icoon: 'stiletto', soort: 'worp', woord: 'Psychic Blades', thema: 'wizard',
        formule: () => '1d6', soortSchade: 'Psychic', regel: () => 'Het tweede mes als Bonus Action doet 1d4' },
      { id: 'knack', label: 'Psi-Bolstered Knack', icoon: 'brain', bron: 'psi', kost: 1, soort: 'worp', woord: 'Psi-Bolstered Knack',
        thema: 'wizard', formule: (l) => '1' + psi(l), regel: () => 'Bij een gefaalde check met een proficient skill of tool' } ] },

  // ── Sorcerer ──
  { klasse: 'sorcerer', naam: 'Clockwork Sorcery', match: /clockwork/i,
    bronnen: { balance: { label: 'Restore Balance', max: (l) => pb(l), kort: () => null } },
    acties: [
      { id: 'balance', label: 'Restore Balance', icoon: 'cog', bron: 'balance', kost: 1, soort: 'flits', woord: 'Restore Balance',
        thema: 'artificer', regel: () => 'Haalt Advantage of Disadvantage weg van één worp' } ] },
  { klasse: 'sorcerer', naam: 'Draconic Sorcery', match: /draconic/i, acties: [
    { id: 'wings', label: 'Dragon Wings', icoon: 'wind', vanaf: 14, soort: 'actief', woord: 'Dragon Wings',
      effecten: () => ['Vliegsnelheid 60 voet', 'Een uur'] } ] },
  { klasse: 'sorcerer', naam: 'Wild Magic Sorcery', match: /wild ?magic/i,
    bronnen: { tides: { label: 'Tides of Chaos', max: () => 1, kort: () => null } },
    acties: [
      { id: 'tides', label: 'Tides of Chaos', icoon: 'dices', bron: 'tides', kost: 1, soort: 'flits', woord: 'Tides of Chaos',
        conditie: 'tides-of-chaos', regel: () => 'Advantage op één d20 Test' },
      // De server rolt alleen het getal; wat erbij hoort staat in de tabel op het scherm.
      { id: 'surge', oer: true, label: 'Wild Magic Surge', icoon: 'zap', vanaf: 3, soort: 'flits', formule: () => '1d100' } ] },

  // ── Warlock ──
  { klasse: 'warlock', naam: 'Archfey Patron', match: /archfey/i,
    bronnen: { steps: { label: 'Steps of the Fey', max: (l, p) => minEen(mod(p, 'cha')), kort: () => null } },
    acties: [
      { id: 'steps', contract: true, label: 'Steps of the Fey', icoon: 'sparkle', bron: 'steps', kost: 1, soort: 'flits', woord: 'Misty Step',
        thema: 'bard', regel: () => 'Misty Step zonder spell slot' } ] },
  { klasse: 'warlock', naam: 'Celestial Patron', match: /celestial/i,
    bronnen: { light: { label: 'Healing Light', max: (l) => 1 + l, kort: () => null, eenheid: 'd6' } },
    acties: [
      { id: 'light', contract: true, label: 'Healing Light', icoon: 'sun', bron: 'light', soort: 'genees', doel: 'bondgenoot', woord: 'Healing Light',
        thema: 'cleric', dobbels: { die: 'd6', max: (l, p) => minEen(mod(p, 'cha')) } } ] },
  { klasse: 'warlock', naam: 'Fiend Patron', match: /fiend/i,
    bronnen: { luck: { label: "Dark One's Own Luck", max: (l, p) => (l >= 6 ? minEen(mod(p, 'cha')) : 0), kort: () => null },
      hurl: { label: 'Hurl Through Hell', max: (l) => (l >= 14 ? 1 : 0), kort: () => null } },
    acties: [
    { id: 'luck', contract: true, vanaf: 6, label: "Dark One's Own Luck", icoon: 'dice', bron: 'luck', kost: 1, soort: 'flits', woord: "Dark One's Own Luck",
      thema: 'sorcerer', rolt: () => ({ formule: '1d10', wat: 'erbij' }), regel: () => 'Voor je ability check of saving throw' },
    { id: 'hurl', contract: true, vanaf: 14, label: 'Hurl Through Hell', icoon: 'flame', bron: 'hurl', kost: 1, soort: 'worp', soortSchade: 'Psychic', woord: 'Hurl Through Hell',
      thema: 'sorcerer', formule: () => '8d10', regel: (l, p) => `Charisma save DC ${dc(l, p, 'cha')}; Incapacitated tot het eind van je volgende beurt` },
    // Met een Pact Magic spell slot krijg je hem eerder terug.
    { id: 'hurl-terug', vanaf: 14, label: 'Hurl Through Hell terug', icoon: 'refresh-cw', bron: 'hurl', soort: 'bijvullen', slot: true, woord: 'Hurl Through Hell' },
    { id: 'blessing', label: "Dark One's Blessing", icoon: 'flame', soort: 'temp', doel: 'zelf', woord: "Dark One's Blessing",
      thema: 'sorcerer', formule: (l, p) => String(minEen(mod(p, 'cha') + l)), regel: () => 'Als je een vijand op 0 HP brengt' } ] },
  { klasse: 'warlock', naam: 'Great Old One Patron', match: /old one/i,
    bronnen: { clairvoyant: { label: 'Clairvoyant Combatant', max: (l) => (l >= 6 ? 1 : 0), kort: () => 'alles' } },
    acties: [
      { id: 'clairvoyant', contract: true, label: 'Clairvoyant Combatant', icoon: 'eye', bron: 'clairvoyant', kost: 1, vanaf: 6, soort: 'flits',
        woord: 'Clairvoyant Combatant', regel: (l, p) => `Wisdom save DC ${dc(l, p, 'cha')}; bij een mislukking Advantage voor jou, Disadvantage voor hem` } ] },
  // Uit oudere boeken: alleen de naam en de getallen.
  { klasse: 'warlock', naam: 'The Hexblade', match: /hexblade/i,
    bronnen: { curse: { label: "Hexblade's Curse", max: () => 1, kort: () => 'alles' } },
    acties: [
      { id: 'curse', contract: true, label: "Hexblade's Curse", icoon: 'sword', bron: 'curse', kost: 1, soort: 'actief', doel: 'vijand', eindeBijGevecht: true, woord: "Hexblade's Curse",
        effecten: (l, p) => [`+${pb(p?._totaalLevel || l)} damage op je doelwit`, 'Critical Hit op 19 en 20', `Sterft het, dan krijg jij ${minEen(l + mod(p, 'cha'))} HP`] } ] },
  { klasse: 'warlock', naam: 'The Fathomless', match: /fathomless/i,
    bronnen: { tentakel: { label: 'Tentacle of the Deeps', max: (l, p) => pb(p?._totaalLevel || l), kort: () => null } },
    acties: [
      { id: 'tentakel', contract: true, label: 'Tentacle of the Deeps', icoon: 'waves', bron: 'tentakel', kost: 1, soort: 'worp', soortSchade: 'Cold', woord: 'Tentacle of the Deeps',
        formule: (l) => (l >= 10 ? '2d8' : '1d8'), regel: () => 'Speed 10 ft. lager bij een treffer' } ] },
  { klasse: 'warlock', naam: 'The Undead', match: /undead/i,
    bronnen: { dread: { label: 'Form of Dread', max: (l, p) => pb(p?._totaalLevel || l), kort: () => null } },
    acties: [
      { id: 'dread', contract: true, label: 'Form of Dread', icoon: 'ghost', bron: 'dread', kost: 1, soort: 'temp', doel: 'zelf', woord: 'Form of Dread',
        formule: (l) => `1d10+${l}`, regel: (l, p) => `1 minuut; Wisdom save DC ${dc(l, p, 'cha')} tegen Frightened als je raakt` } ] },
  { klasse: 'warlock', naam: 'The Undying', match: /undying/i,
    bronnen: { onsterfelijk: { label: 'Indestructible Life', max: (l) => (l >= 14 ? 1 : 0), kort: () => 'alles' } },
    acties: [
      { id: 'onsterfelijk', contract: true, vanaf: 14, label: 'Indestructible Life', icoon: 'heart-pulse', bron: 'onsterfelijk', kost: 1, soort: 'genees', doel: 'zelf', woord: 'Indestructible Life',
        formule: (l) => `1d8+${l}` } ] },
  { klasse: 'warlock', naam: 'The Genie', match: /genie/i,
    bronnen: { rust: { label: 'Bottled Respite', max: () => 1, kort: () => null }, wens: { label: 'Limited Wish', max: (l) => (l >= 14 ? 1 : 0), kort: () => null } },
    acties: [
      { id: 'rust', contract: true, label: 'Bottled Respite', icoon: 'potion', bron: 'rust', kost: 1, soort: 'flits', woord: 'Bottled Respite',
        regel: (l, p) => `Hooguit ${2 * pb(p?._totaalLevel || l)} uur in je vessel` },
      { id: 'wens', contract: true, vanaf: 14, label: 'Limited Wish', icoon: 'wand-sparkles', bron: 'wens', kost: 1, soort: 'flits', woord: 'Limited Wish',
        vrij: true, vraag: 'Wat wens je?', regel: () => 'Een spell van level 6 of lager; daarna pas weer na 1d4 Long Rests' } ] },

  // ── Wizard ──
  { klasse: 'wizard', naam: 'Abjurer', match: /abjur/i,
    bronnen: { ward: { label: 'Arcane Ward', max: (l, p) => Math.max(0, 2 * l + mod(p, 'int')), kort: () => null, eenheid: 'HP' } },
    acties: [
      { id: 'ward', label: 'Ward vangt op', icoon: 'shield', bron: 'ward', bedragVerbruik: true, soort: 'flits', woord: 'Arcane Ward' },
      { id: 'laden', label: 'Ward laden', icoon: 'plus', bron: 'ward', soort: 'bijvullen', woord: 'Arcane Ward',
        keuze: { 'Niveau 1': 2, 'Niveau 2': 4, 'Niveau 3': 6, 'Niveau 4': 8, 'Niveau 5': 10, 'Niveau 6': 12,
          'Niveau 7': 14, 'Niveau 8': 16, 'Niveau 9': 18 }, regel: () => 'Na een Abjuration-spell met een slot' } ] },
  { klasse: 'wizard', naam: 'Diviner', match: /divin/i, acties: [
    { id: 'portent', label: 'Portent rollen', icoon: 'eye', soort: 'portent', aantal: (l) => (l >= 14 ? 3 : 2),
      woord: 'Portent', regel: () => 'Na een Long Rest' },
    { id: 'voorteken', label: 'Portent inzetten', icoon: 'dices', soort: 'portent-gebruik', woord: 'Portent',
      regel: () => 'Vervangt één d20-worp die je ziet' } ] },
  { klasse: 'wizard', naam: 'Evoker', match: /evoc|evoker/i,
    bronnen: { overchannel: { label: 'Overchannel', max: (l) => (l >= 14 ? 1 : 0), kort: () => null } },
    acties: [
      { id: 'overchannel', label: 'Overchannel', icoon: 'zap', bron: 'overchannel', kost: 1, vanaf: 14, soort: 'flits',
        woord: 'Overchannel', thema: 'sorcerer', regel: () => 'Maximale damage — de volgende keer kost het je zelf' } ] },
  { klasse: 'wizard', naam: 'Illusionist', match: /illusion/i,
    bronnen: { illusory: { label: 'Illusory Self', max: (l) => (l >= 10 ? 1 : 0), kort: () => 'alles' } },
    acties: [
      { id: 'illusory', label: 'Illusory Self', icoon: 'venetian-mask', bron: 'illusory', kost: 1, vanaf: 10, soort: 'flits',
        woord: 'Illusory Self', regel: () => 'Een aanval mist je vanzelf' } ] },
];

// De subclass die bij dit profiel hoort: de eerste naam of, bij multiclass, de tweede.
function subklasseVoor(klasseId, profiel, alsTweede) {
  const naam = String((alsTweede ? profiel?.multiSubclass : profiel?.subclass) || '');
  if (!naam) return null;
  return SUBKLASSEN.find(s => s.klasse === klasseId && s.match.test(naam)) || null;
}

// Class en subclass samen, zoals de server ermee werkt: bronnen en acties bij
// elkaar, en elke actie van de subclass draagt zijn naam zodat het blad ze
// apart kan zetten.
function definitie(klasseId, profiel, alsTweede) {
  const basis = KLASSEN[klasseId];
  if (!basis) return null;
  const sub = subklasseVoor(klasseId, profiel, alsTweede);
  if (!sub) return { ...basis, sub: null };
  return {
    ...basis,
    sub: sub.naam,
    bronnen: { ...basis.bronnen, ...(sub.bronnen || {}) },
    info: (l, p) => [...(basis.info ? basis.info(l, p) : []), ...(sub.info ? sub.info(l, p) : [])],
    acties: [...basis.acties, ...sub.acties.map(a => ({ ...a, sub: sub.naam }))],
  };
}

// Een actie terugvinden zonder te weten welke subclass iemand had (bij het
// opruimen na een gevecht).
function actieOp(klasseId, actieId) {
  return KLASSEN[klasseId]?.acties.find(a => a.id === actieId)
    || SUBKLASSEN.filter(s => s.klasse === klasseId).flatMap(s => s.acties).find(a => a.id === actieId) || null;
}

// Welke klassen dit profiel heeft, met level. Ook de tweede klasse telt.
function klassenVan(profiel) {
  const p = profiel || {};
  const uit = [];
  const voeg = (naam, lvl) => {
    const k = String(naam || '').trim().toLowerCase();
    const n = parseInt(lvl) || 0;
    if (KLASSEN[k] && n > 0) uit.push({ id: k, level: n, tweede });
  };
  let tweede = false;
  voeg(p.klasse, p.klasseLevel ?? p.level);
  tweede = true;
  if (p.multiclass === true || p.multiclass === 'true') voeg(p.multiKlasse, p.multiKlasseLevel);
  return uit;
}

// **De keuzelijsten hadden hier een eigen afleider** (`keuzelijsten()`), die
// van elke optie een kaartje in het Heldenboek maakte. Die kaartjes zijn eruit
// — *Armor Model* laat je precies zo kiezen en had ze niet, dus het was geen
// regel maar een uitzondering. De opties blijven staan waar ze horen: op de
// actie hierboven, want dáár kies je er een.

/** Tekende deze Warlock die invocation voor Eldritch Blast? Niets ingevuld telt als ja. */
function blast(p, naam) {
  return (p?._invocaties || []).some(i => i.naam === naam && (!i.keuze || /eldritch blast/i.test(i.keuze)));
}
/** Hoeveel Eldritch Invocations je op dit level kent (Warlock Features, 2024). */
const invocatiesOp = (l) => drempel({ 1: 1, 2: 3, 5: 5, 7: 6, 9: 7, 12: 8, 15: 9, 18: 10 }, l);

// ── Wat een kracht kost in je beurt ─────────────────────────────────────────
// `kost` hierboven gaat over de voorraad (Focus Points, een use); dit gaat over je beurt.
//   actie · bonus · reactie   wat het boek ervoor vraagt
//   aanval                    hoort bij een aanval of een treffer
//   vrij                      kost niets van je beurt
//   rust                      doe je niet midden in een gevecht
// Een kracht die hier niet staat laat een toets vallen (tests/beurt.test.js).
const TIJD = {
  barbarian: { bonus: 'vrees goden stekels aura', reactie: 'geestschild', aanval: 'brutal frenzy fury abandon voorouders cleaver', vrij: 'wilds vitality lifegiving totem gedaante wildsurge reus' },
  bard:      { bonus: 'inspireer mantle', reactie: 'cutting', vrij: 'font' },
  cleric:    { actie: 'spark-heal spark-dmg turn-undead ingrijpen preserve dawn mind charm demand balm sanctuary', bonus: 'duplicity priest path', reactie: 'flare', aanval: 'guided touch', vrij: 'wrath fortify tenacious', rust: 'artisan' },
  druid:     { actie: 'landsaid starmap', bonus: 'wildshape wrath starry' },
  fighter:   { actie: 'telekinetic', bonus: 'secondwind', reactie: 'field', aanval: 'maneuver strike', vrij: 'surge indomitable' },
  monk:      { actie: 'healing darkness', bonus: 'flurry patient step wholeness', reactie: 'deflect redirect', aanval: 'stun harm', vrij: 'survivor superior metabolism attune' },
  paladin:   { actie: 'abjure wrath', bonus: 'handen smite smite-gratis sense athlete', vrij: 'sacred vow inspiring' },
  ranger:    { bonus: 'mark volg', aanval: 'raak dreadful dread colossus' },
  rogue:     { aanval: 'sneak assassinate blades', vrij: 'knack' },
  sorcerer:  { bonus: 'innate slot-maken wings', reactie: 'balance', vrij: 'metamagic slot-smelten tides surge' },
  warlock:   { actie: 'blast arcanum6 arcanum7 arcanum8 arcanum9 wens', bonus: 'steps light clairvoyant curse tentakel dread onsterfelijk', aanval: 'hurl', vrij: 'luck hurl-terug blessing', rust: 'cunning contact rust' },
  wizard:    { bonus: 'laden', reactie: 'illusory', vrij: 'ward voorteken overchannel', rust: 'recovery portent' },
  artificer: { reactie: 'genius' },
};
/** 'actie', 'bonus', 'reactie', 'aanval', 'vrij' of 'rust'; '' als we het niet weten. */
const tijdVan = (klasse, actie) => Object.entries(TIJD[klasse] || {}).find(([, ids]) => ids.split(' ').includes(actie))?.[0] || '';

module.exports = { tijdVan, KLASSEN, SUBKLASSEN, MANEUVERS, klassenVan, definitie, actieOp, drempel, mod, pb, invocatiesOp };
