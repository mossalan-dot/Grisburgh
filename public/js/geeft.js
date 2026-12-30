// ── Wat een feat of feature je oplevert ─────────────────────────────────────
// De spiegel van `eisen.js`: dat zegt wat een feature van je vraagt, dit wat
// hij je geeft. Zelfde opzet, één verschil in vorm: **geen OF-groepen**. Krijgen
// is geen keuze — mag je kiezen wát je krijgt, dan is dat `keuze`, en dat veld
// bestaat al. Dus een platte lijst.
//
// **Waarom de DM dit invult en geen parser het leest.** Bij de prerequisites
// haalde een parser er 98% uit; hier loopt hetzelfde recept stuk, om drie
// redenen die alle drie in de data zitten (gemeten over 2.088 featureregels,
// zie `docs/voorstel-wat-een-feature-geeft.md`):
//
//   1. Het patroon voor "verhoog je ability score" raakt 86 regels, maar daar
//      zitten *increase your size*, *increase your sturdiness* en *increase
//      your powers of perception* tussen.
//   2. De voorwaarde staat vaak niet in de zin maar in de feature. *Rage* zegt
//      "You have Resistance to Bludgeoning, Piercing, and Slashing damage" —
//      als zin onvoorwaardelijk, in werkelijkheid alleen terwijl je raast. Een
//      parser zet daar een blijvende resistance op het blad.
//   3. 196 regels dragen een dobbelsteen. Dat lees je aan tafel; het is geen
//      waarde om te bewaren.
//
// Vandaar `mits`: het veld voor precies dat tweede geval, en het **meest
// voorkomende**. Staat er een voorwaarde, dan wordt er niets op het blad gezet
// — het komt als regel bij het kenmerk te staan.

// **De namen zijn de PHB-termen.** Dit zijn D&D-begrippen, en die blijven
// Engels — zoals overal in deze app. "Een zintuig" las als iets anders dan
// *Sense*, en juist bij een keuzelijst wil je het woord zien dat ook in het
// boek staat. Wat géén PHB-term is (de ontsnapping) blijft Nederlands.
//
// Het icoon erbij: twaalf regels met alleen tekst lezen als een lijst, en met
// een teken ervoor zie je in één oogopslag wat een feat je geeft. Geen icoon
// dat in deze app al iets anders betekent — `star` is favoriet, `award` is
// Naslag, `book-open` het Logboek.
// **Wanneer een teller weer vol is.** Geteld over de hele progressie: 200
// regels houden iets bij, en ze doen dat in een handvol vormen — bij de feats
// alleen al 21× "gelijk aan je Proficiency Bonus, terug bij een lange rust",
// 15× één per lange rust, 8× één per korte of lange rust en 5× één per turn.
// Vier waarden dekken dat, en "niet genoemd" blijft bestaan: sommige tellers
// komen helemaal niet terug (Boon of Combat Prowess).
// **Long Rest en Short Rest zijn PHB-termen en blijven Engels.** Ze stonden
// hier vertaald ("lange rust"), tegen de afspraak in dat D&D-terminologie niet
// vertaald wordt — en een speler die op zijn blad "Long Rest" leest en in dit
// menu "lange rust" ziet, kan het niet opzoeken. *Niet genoemd* en *Per dag*
// blijven Nederlands: dat zijn geen termen uit het boek.
// **Eén terug na een Short Rest is een eigen vorm.** "Short or Long Rest"
// betekent *helemaal vol*, en dat is te gunstig voor de tien features die
// zeggen "you regain one expended use" — Rage, Second Wind, Wild Shape, Font
// of Inspiration, Bladesong, Archdruid, Ever-Ready Shot, Dread Incarnate,
// Sanguine Mastery en Advanced Artifice. Dat gedrag bestond al in de app, maar
// alleen ingebakken bij Rage; nu is het een waarde die elke teller kan dragen.
// Een Long Rest zet hem daarbij wél helemaal vol: zo staat het in alle tien.
// Waarop je advantage hebt. "D20 Test" is de 2024-term die alle drie de worpen
// omvat; die staat achteraan, want hij komt het minst voor.
// **Advantage voor wie?** Gemeten over de 153 advantage-zinnen in de
// progressie: 137 gaan over jezelf, **12 over anderen** (Kobold · Draconic
// Cry, Rage of the Wilds, Invoke Duplicity, Oath of the Watchers) en 4 gaan
// juist de andere kant op — iemand heeft advantage **tegen jou**. Die laatste
// twee stonden woordelijk in het bijzonderhedenveld, en daar is het geen
// bijzonderheid maar het verschil tussen een voordeel en een nadeel.
//
// `zelf` is de standaard en zegt niets extra's: 137 van de 153 is het gewone
// geval, en "advantage (op jezelf) op saving throws" leest als ruis.
// Wat een *Lichaam*-benefit kan zeggen. `getal` zegt of er een cijfervakje
// bij hoort, en `eenheid` waarin.
export const LICHAAM_WAT = [
  { v: 'slaap',      label: 'Slaapt niet',                 zin: 'slaapt niet' },
  { v: 'slaapmagie', label: 'Magie brengt je niet in slaap', zin: 'magie kan je niet in slaap brengen' },
  // **Long Rest, niet "lange rust".** Het is een PHB-term en die blijft
  // Engels — ook midden in een Nederlandse zin.
  { v: 'rust',       label: 'Long Rest in … uur',          zin: 'Long Rest in', getal: true, eenheid: 'uur' },
  { v: 'eten',       label: 'Hoeft niet te eten of drinken', zin: 'hoeft niet te eten of drinken' },
  { v: 'adem',       label: 'Hoeft niet te ademen',        zin: 'hoeft niet te ademen' },
  // **Ademen onder water hoort in deze familie.** Elf features zeggen het:
  // *Amphibious* (Triton, Water Genasi), *Child of the Sea* (Sea Elf),
  // *Animal Enhancement* (Simic Hybrid), Storm Soul, Gift of the Sea, Gift of
  // the Depths. Ze stonden als los tekstje of helemaal nergens. Met een getal
  // erbij dekt hij ook Vedalken, die het **een uur** volhoudt.
  { v: 'water',      label: 'Ademt ook onder water',       zin: 'ademt ook onder water', getal: true, eenheid: 'uur' },
  { v: 'ademinhouden', label: 'Houdt adem in … minuten',   zin: 'houdt zijn adem', getal: true, eenheid: 'minuten' },
  { v: 'uitputting', label: 'Geen Exhaustion van honger, dorst of verstikking',
                     zin: 'geen Exhaustion van honger, dorst of verstikking' },
];
const _LICHAAM = (w) => LICHAAM_WAT.find(o => o.v === w) || null;

export const ADVANTAGE_WIE = [
  { v: '',       label: 'Jezelf',        zin: '' },
  { v: 'ander',  label: 'Een ander',     zin: 'voor een ander' },
  { v: 'party',  label: 'Jij en je party', zin: 'voor jou en je party' },
  { v: 'tegen',  label: 'Tegen jou',     zin: 'tegen jou' },
];
const ADV_WIE_ZIN = Object.fromEntries(ADVANTAGE_WIE.map(o => [o.v, o.zin]));

export const ADVANTAGE_WAAROP = [
  { v: 'save',       label: 'Saving throws',  zin: 'saving throws' },
  { v: 'check',      label: 'Ability checks', zin: 'ability checks' },
  { v: 'attack',     label: 'Attack rolls',   zin: 'attack rolls' },
  { v: 'initiative', label: 'Initiative',     zin: 'Initiative rolls' },
  { v: 'd20',        label: 'D20 Tests',      zin: 'D20 Tests' },
  // **Soms gaat het niet om een worpsoort maar om een situatie.** "Advantage
  // om in slaap te vallen" slaat op elke worp die daarbij hoort, en "D20
  // Tests" is daar het verkeerde woord voor: dat is de PHB-term voor álle
  // d20-worpen en die zet je in de zin ("advantage op D20 Tests"). Hier wil je
  // de soort juist níét noemen. Achteraan, want *Saving throws* is met 65 van
  // de 140 verreweg het gewone geval en blijft dus de standaard.
  { v: 'alles',      label: 'Maakt niet uit', zin: '' },
];
const ADV_ZIN = Object.fromEntries(ADVANTAGE_WAAROP.map(o => [o.v, o.zin]));

export const TERUG_OPTIES = [
  { v: '',         label: 'Niet genoemd' },
  { v: 'lang',     label: 'Long Rest' },
  { v: 'kort',     label: 'Short or Long Rest' },
  { v: 'kort-een', label: 'Eén na een Short Rest, alles na een Long Rest' },
  { v: 'turn',     label: 'Elke turn' },
  { v: 'dag',      label: 'Per dag' },
  // **Een nieuw level is ook een moment.** Een Battle Master mag bij elk
  // Fighter-level een maneuver inruilen; dat is geen rust en het stond er niet.
  { v: 'level',    label: 'Bij een nieuw level' },
];
const TERUG_KORT = { lang: 'terug na een Long Rest', kort: 'terug na een Short or Long Rest',
                     'kort-een': 'waarvan één terug na een Short Rest en alles na een Long Rest',
                     turn: 'elke turn weer', dag: 'per dag', level: 'bij elk nieuw level' };
// Dezelfde momenten, maar dan als "je mag opnieuw kiezen" in plaats van "je
// uses komen terug" — bij een keuze zijn het andere woorden voor hetzelfde
// moment, en twee zinnen voor één moment lopen uiteen.
const TERUG_KIES = { lang: 'kies opnieuw na een Long Rest', kort: 'kies opnieuw na een Short or Long Rest',
                     'kort-een': 'kies opnieuw na een Short or Long Rest',
                     turn: 'kies elke turn opnieuw', dag: 'kies elke dag opnieuw',
                     level: 'kies opnieuw bij elk nieuw level' };
// **Wanneer je opnieuw kiest — ook bij een Option.** Dit stond alleen op een
// Uses-benefit met `formule: 'keuze'`; een Option zelf kon niet zeggen dat de
// keuze terugkomt. Gemeten over de progressie: **53 features** zeggen het
// letterlijk — "whenever you finish a Long Rest, you can replace…" of
// "whenever you gain a Bard level, you can replace…" — en zonder dit veld las
// elke Option als een keuze voor het leven.
//
// Het haalt meteen een tweede gat dicht: bij drie features (Githyanki ·
// Astral Knowledge, Astral Elf · Astral Trance, Kalashtar · Severed from
// Dreams) is de **proficiency** die je kiest tijdelijk. Dat is geen aparte
// soort benefit maar precies dit: een keuze die na een Long Rest opnieuw
// gemaakt wordt, en dus is wat hij gaf niet blijvend.
export const kiesTerugZin = (terug) => TERUG_KIES[String(terug || '')] || '';

// ── Wat een feature je geeft, als teken ──────────────────────────────────────
//
// **Eén tag is een teken op het kaartje, meer niet.** Geen bedrag, geen
// voorwaarde, geen lijst — die stonden in de benefits, en die machinerie gaat
// de ijskast in: 1048 benefits over 583 van de 2085 features is 28%, en 100%
// dekking was een illusie. Wat een speler aan een kaartje heeft is zien wát
// voor ding het is; de rest schrijft hij er zelf bij.
//
// **Waarom een eigen lijst en niet `GEEFT_SOORTEN`.** Die lijst is de
// vocabulaire van de bevroren module, en ze is te fijn: negentien soorten
// waarvan er zes samen vijftien keer voorkomen. Hier zijn het er vijftien,
// met de families samengevoegd zoals ze op een kaartje gelezen worden —
// resistance en immunity zijn één teken, proficiency en expertise ook.
//
// De tekens komen uit `GEEFT_SOORTEN`, op drie na die daar tegen de
// huisregel *één teken, één betekenis* in gingen:
//   · advantage droeg `dices` naast schade's `dice` — twee bijna gelijke
//     dobbelstenen voor twee losse dingen, en op 5 kaartjes naast elkaar.
//   · speed droeg `fast-forward`, en dat ís het teken van Bonus Action.
//   · attunement droeg `link`, en dat betekent hier al *koppeling* (12×).
//
// Geteld over de campagne op 20 dec 2026; de aantallen staan erbij zodat een
// volgende verbouwing ziet wat elk teken draagt.
// **Uses staat er bewust niet bij.** Hij was met 157 features de grootste van
// allemaal, en juist daarom zei hij niets: zoveel features hebben een teller
// dat het teken geen onderscheid meer maakt. En sinds de speler zijn eigen
// bolletjes op de kaart zet, stáát het er al — twee keer hetzelfde, waarvan
// één keer zonder getal. Zo werd het ook gemeld.
// **De lijst staat op alfabet, op label.** Hij stond op aantal — de meest
// voorkomende tag vooraan — en dat las als een rangorde die nergens voor
// nodig is: met tweeëndertig knoppen onder elkaar zoek je *Cover*, en dan wil
// je weten waar de C's staan. De frequentie is niet verdwenen, die staat in
// `n` (gemeten op de campagne, geen schatting).
//
// **Deze volgorde bestuurt drie dingen tegelijk**, dus hij is geen opmaak:
// de knoppenrij in de editor, wat `_edit.tags` bij het opslaan wegschrijft,
// en — via `_TAG_VOLGORDE_LEES()` in `routes/api.js` — de volgorde van de
// pillen op het kaartje. Dat laatste is de reden dat de route de lijst
// hiervandaan leest en niet van de aanroeper: twee features met dezelfde
// tags horen er hetzelfde uit te zien.
//
// **Drie verhalen gaan over een groepje en niet over één teken**, en die
// stonden tot nu toe boven dat groepje in de lijst. Op alfabet liggen die
// groepjes uit elkaar (Damage op 12 en Temporary Hit Points op 32), dus ze
// staan hier:
//
// 1. **Roll is in vieren gesplitst** — *Damage*, *Healing*, *Temporary Hit
//    Points* en *Damage Reduction*. Eén teken voor vier mededelingen zei te
//    weinig. Gemeten: schade 106, genezing 23, verlaging 6, Temporary HP 3.
//    De tekens zijn die van de worp-standen zelf (`WORP_WAT`), want daar
//    betekenen ze dit al.
// 2. **Beweging staat niet onder één noemer** — *Fly*, *Swim*, *Climb* en
//    *Jump* zaten onder *Speed*, en *Sleep* onder *Body*. Aan tafel is een
//    Fly Speed iets heel anders dan tien voet erbij. Gemeten: 34 · 15 · 8 · 9
//    · 9.
// 3. **Veertien komen alléén uit de tekst** en hebben geen benefitsoort:
//    Class Resource, Initiative, Heroic Inspiration, Fly, Swim, Climb, Jump,
//    Sleep, Reroll, Opportunity Attack, Teleport, Concentration, Cover,
//    Critical Hit en Armor Class. Ze worden geoogst door `UIT_TEKST` in
//    `scripts/feature-tags.js`, en die zeven moeten **smal**: het kale woord
//    pakt net zo vaak het tegenovergestelde (*Rage* noemt Concentration
//    omdat hij hem verbreekt). Bewaakt door `tests/feature-tags.test.js`.
export const TAGS = [
  { v: 'ability',     label: 'Ability Score',        icon: 'hexagon',      n: 154 },
  { v: 'advantage',   label: 'Advantage',            icon: 'chevrons-up',  n: 129 },
  // `brick-wall` is Damage Reduction, `shield-check` Resistance en
  // `shield-plus` Temporary HP — het kale schild was nog vrij, en het is
  // hier het meest directe teken.
  { v: 'ac',          label: 'Armor Class',          icon: 'shield',       n: 23 },
  // `gem` en niet `link`: dat laatste betekent in deze app al *koppeling*.
  { v: 'attunement',  label: 'Attunement',           icon: 'gem',          n: 5 },
  // **Niet langer het bed.** Dat was het teken van vóór de splitsing, en zodra
  // *Sleep* er een eigen maan bij kreeg beloofde een bed iets wat het niet meer
  // was — zo werd het ook gemeld. Wat hier overblijft zijn **levensbehoeften**:
  // niet hoeven eten, drinken of ademen, onder water ademen, geen Exhaustion
  // van ontbering. Vandaar een lichaam.
  { v: 'body',        label: 'Body',                 icon: 'person-standing', n: 37 },
  // **Raakt de eigen motor van je class.** Rage, Bardic Inspiration, Channel
  // Divinity, Focus Points, Sneak Attack — features die daaraan haken zijn
  // iets anders dan features die hun eigen teller hebben, en juist die wil je
  // herkennen: ze veranderen wat je al de hele avond doet. Gemeten: **177 van
  // de 957 class features**, netjes verdeeld over alle veertien classes
  // (Monk 27, Bard 21, Cleric 18, Sorcerer 18, Barbarian 17…). Welke bron een
  // class heeft staat in `KLASSE_BRONNEN` hieronder; het migratiescript kijkt
  // of een feature die van zijn éígen class noemt. "Class Resource" is het
  // woord dat het geprinte blad ook gebruikt.
  { v: 'resource',    label: 'Class Resource',       icon: 'flame-kindling', n: 261 },
  { v: 'climb',       label: 'Climb',                icon: 'mountain',     n: 9 },
  // Hetzelfde teken als de conditie *Concentration* in `COND_ICON` — zelfde
  // betekenis, dus geen botsing maar juist herkenning.
  { v: 'concentration', label: 'Concentration',      icon: 'brain',        n: 21 },
  { v: 'condition',   label: 'Condition',            icon: 'ban',          n: 69 },
  // **Niet `columns-4`** (dat zijn hier de tralies van een gevangene) en niet
  // `shield-half` (dat is de Dodge-action, die als pil op hetzelfde kaartje
  // kan staan). Een hek is wat Half Cover in de praktijk ís.
  { v: 'cover',       label: 'Cover',                icon: 'fence',        n: 11 },
  { v: 'critical',    label: 'Critical Hit',         icon: 'crosshair',    n: 14 },
  // **Niet langer de dobbelsteen.** Die was logisch toen dit teken nog *Roll*
  // heette — een worp — maar sinds de splitsing in vier zegt hij alleen nog
  // "er wordt gegooid" en niet wát. Zo werd het ook gemeld. Geen tweede zwaard
  // (`crossed-swords` is Opportunity Attack) en geen derde hart (`heart` is
  // Healing, `heart-pulse` het maximum) — dat zou de `dice`/`dices`-fout
  // herhalen, en damage en healing staan op elf kaartjes samen.
  { v: 'damage',      label: 'Damage',               icon: 'bomb',         n: 208 },
  { v: 'reduction',   label: 'Damage Reduction',     icon: 'brick-wall',   n: 9 },
  // Een vogel staat in deze app al op de token van wie vliegt.
  { v: 'fly',         label: 'Fly',                  icon: 'bird',         n: 37 },
  // **Wat jij een ánder aandoet** — het spiegelbeeld van *Advantage*, en
  // daarom `chevrons-down` naast zijn `chevrons-up`: één betekenis, twee
  // richtingen. Dat onderscheid is precies wat telt aan tafel, want het woord
  // staat in 69 features in drie betekenissen: jij geeft het (48), jij hébt
  // het zelf (5 — Shell Defense, Pull of the Grave; dat is een prijs, geen
  // wapen) en jij hebt het juist **niet** (3 — Sneak Attack, Rakish Audacity;
  // dat is winst). Vandaar *Give* in het label.
  { v: 'disadvantage', label: 'Give Disadvantage',   icon: 'chevrons-down', n: 49 },
  // **Wat je een ander aandoet zonder hem te raken**: vastpakken of wegduwen.
  // Gemeten: 7 features grappelen, 18 duwen, samen 25 — en aan tafel is het één
  // mededeling ("hij pakt of verplaatst je"), dus één teken. `grab` draagt in
  // deze app al de conditie *Grappled*: zelfde betekenis, dus herkenning en
  // geen botsing — net als `brain` bij Concentration.
  { v: 'grapple',     label: 'Grapple and Push',     icon: 'grab',         n: 23 },
  { v: 'healing',     label: 'Healing',              icon: 'heart',        n: 81 },
  // Een klavertje, want dat ís wat het is: je mag een d20 overdoen. Op de
  // hele term zoeken, want "Inspiration" alleen is ook Bardic Inspiration —
  // en die hoort bij Class Resource, niet hier.
  { v: 'inspiration', label: 'Heroic Inspiration',   icon: 'clover',       n: 10 },
  // `heart` is sinds de splitsing van Roll het teken van Healing; dit is iets
  // anders — je maximum gaat omhoog — en krijgt daarom zijn eigen hartslag.
  { v: 'hp',          label: 'Hit Point Maximum',    icon: 'heart-pulse',  n: 4 },
  // **Wanneer je aan de beurt komt**: niet "wat krijg je" maar "wanneer begin
  // je". Het teken was vrij sinds *Uses* verviel, en een zandloper leest hier
  // als volgorde en niet als een teller.
  { v: 'initiative',  label: 'Initiative',           icon: 'hourglass',    n: 31 },
  { v: 'jump',        label: 'Jump',                 icon: 'rabbit',       n: 10 },
  { v: 'language',    label: 'Language',             icon: 'message-circle', n: 78 },
  { v: 'opportunity', label: 'Opportunity Attack',   icon: 'crossed-swords', n: 22 },
  { v: 'proficiency', label: 'Proficiency',          icon: 'check-circle', n: 108 },
  { v: 'reroll',      label: 'Reroll',               icon: 'refresh-cw',   n: 27 },
  // **"and Immunity" hoort erbij en stond er niet.** De soort `immunity`
  // vertaalt al naar dit teken — op een kaartje is "resistance tegen Fire" en
  // "immune voor Fire" dezelfde mededeling — maar het label zei alleen het
  // eerste. Zo werd het gemeld.
  { v: 'resistance',  label: 'Resistance and Immunity', icon: 'shield-check', n: 109 },
  { v: 'sense',       label: 'Sense',                icon: 'eye',          n: 54 },
  // **Alleen wat jóúw grootte raakt**, of die van je metgezel. 79 features
  // noemen een maat, en daar zit van alles doorheen: een doelwit dat "Large or
  // smaller" moet zijn (25×) is een routinevoorwaarde die niets zegt — zelfde
  // reden waarom *Uses* met zijn 157 features verviel — en de rest noemt de
  // maat van een voorwerp dat je máákt ("a Tiny quill"), een dobbelsteen
  // ("die size") of, zes keer, gewoon **Medium armor**. Blijft over: 31
  // features die je een maat groter of kleiner maken, of die de jouwe
  // vergelijken (Powerful Build, Giant's Might, Charger, Grappler).
  // `proportions` is één vlak met een deellijn: een grote maat en een kleine.
  // Niet `maximize`: dat ligt te dicht bij de vergrootknop van een tegel.
  { v: 'size',        label: 'Size',                 icon: 'proportions',  n: 32 },
  // De maan en niet het bed: een bed is waar je lichaam rust, en dat blijft
  // *Body* — dit gaat over slaap zelf (een Elf trancet, een Warforged slaapt
  // niet, magie krijgt je niet onder zeil).
  { v: 'sleep',       label: 'Sleep',                icon: 'moon',         n: 11 },
  // `wind` en niet `fast-forward`: dat laatste ís Bonus Action.
  { v: 'speed',       label: 'Speed',                icon: 'wind',         n: 69 },
  { v: 'spell',       label: 'Spell',                icon: 'sparkles',     n: 161 },
  { v: 'summon',      label: 'Summon',               icon: 'paw-print',    n: 2 },
  { v: 'swim',        label: 'Swim',                 icon: 'waves',        n: 17 },
  // `waypoints` en niet `orbit`: dat laatste is het teken van een species
  // (Plasmoid), en punt-naar-punt zegt precies wat teleporteren is.
  { v: 'teleport',    label: 'Teleport',             icon: 'waypoints',    n: 44 },
  { v: 'thp',         label: 'Temporary Hit Points', icon: 'shield-plus',  n: 55 },
];

// Wat elke class aan eigen brandstof heeft. Alleen de naam waaronder andere
// features eraan refereren — geen regels, geen aantallen.
export const KLASSE_BRONNEN = {
  Barbarian: ['Rage', 'Raging'],
  Bard: ['Bardic Inspiration'],
  Cleric: ['Channel Divinity'],
  Druid: ['Wild Shape'],
  Fighter: ['Second Wind', 'Action Surge'],
  Monk: ['Focus Point', 'Martial Arts', 'Flurry of Blows'],
  Paladin: ['Channel Divinity', 'Lay on Hands', 'Divine Smite'],
  Ranger: ["Hunter's Mark", 'Favored Enemy'],
  Rogue: ['Sneak Attack', 'Cunning Action'],
  Sorcerer: ['Sorcery Point', 'Font of Magic', 'Metamagic'],
  Warlock: ['Eldritch Invocation', 'Pact Magic', 'Mystic Arcanum'],
  Wizard: ['Arcane Recovery', 'Spellbook'],
  Artificer: ['Infusion', 'Magical Tinkering'],
  'Blood Hunter': ['Blood Curse', 'Crimson Rite'],
};

const _TAG = new Map(TAGS.map(t => [t.v, t]));
export const tagIcoon = (v) => _TAG.get(v)?.icon || '';
export const tagLabel = (v) => _TAG.get(v)?.label || v;
// Alleen wat de lijst kent, in de volgorde van de lijst: twee kaartjes met
// dezelfde tags horen er hetzelfde uit te zien.
export const tagsVan = (it) => {
  const rauw = Array.isArray(it?.tags) ? it.tags.map(String) : [];
  return TAGS.filter(t => rauw.includes(t.v)).map(t => t.v);
};

// **Van een benefit naar een tag.** De zaailijn: 583 features dragen samen
// 1048 benefits, en die zeggen al wát voor ding ze zijn. Het migratiescript
// (`scripts/feature-tags.js`) leest ze hier doorheen, zodat de vertaling op
// één plek staat en een tweede ronde dezelfde uitkomst geeft.
//
// `tekst` staat er bewust **niet** in: dat zijn 28 vrije zinnen, en een zin
// valt niet in een teken te vangen. `expertise` gaat met proficiency mee en
// `immunity` met resistance — op een kaartje is dat dezelfde mededeling.
// Een worp levert vier verschillende tags op, afhankelijk van zijn stand.
// Dezelfde sleutels als `WORP_WAT`, en `worpWatVan()` leest de oude vorm
// (het vinkje `heelt: true`) nog mee.
export const WORP_NAAR_TAG = {
  schade: 'damage', heelt: 'healing', thp: 'thp', minder: 'reduction',
};

// **En een lichaam-benefit net zo.** Hij vertaalde platweg naar `body`, en
// daardoor kwam de dubbeling met *Sleep* terug zodra het script weer draaide:
// van de 32 standen op 16 features gaan er **22 over slaap** (slaap 10,
// slaapmagie 9, rust 3) en maar 10 over levensbehoeften (water 4, eten 2,
// adem 2, uitputting 2). Een Trance kreeg dus `body` uit zijn benefits, hoe
// smal de tekstzeef ook stond — en dat was precies de meetfout achter de
// eerste reparatie van 21 dec.
//
// `rust` hoort bij slaap: "Long Rest in 4 hours" is een kortere **nachtrust**.
export const LICHAAM_NAAR_TAG = {
  slaap: 'sleep', slaapmagie: 'sleep', rust: 'sleep',
  eten: 'body', adem: 'body', water: 'body', ademinhouden: 'body', uitputting: 'body',
};

export const SOORT_NAAR_TAG = {
  // `bron` (de uses) levert geen tag op: zie de opmerking bij TAGS. En `worp`
  // en `lichaam` staan hier niet, want welke tag die worden hangt af van hun
  // **stand** — zie WORP_NAAR_TAG en LICHAAM_NAAR_TAG hieronder.
  spreuk: 'spell',
  advantage: 'advantage', resistance: 'resistance', immunity: 'resistance',
  taal: 'language',       zintuig: 'sense',
  proficiency: 'proficiency', expertise: 'proficiency',
  ability: 'ability',     snelheid: 'speed',     beweging: 'speed',
  conditie: 'condition',  attunement: 'attunement', hp: 'hp',
  oproep: 'summon',
};

export const GEEFT_SOORTEN = [
  // **Op volgorde van hoe vaak ze gebruikt worden.** Deze lijst stond zo'n
  // beetje omgekeerd: *Ability Score* bovenaan met zeventien vermeldingen, en
  // *Spell* — met 384 verreweg de grootste — op plek elf, *Damage / Roll* op
  // zestien. Geteld over de hele progressie zoals die er nu staat, met species
  // en feats ingevuld: 1163 benefits.
  //
  // Het is een **vaste** volgorde en geen teller die meeloopt: een lijst die
  // onder je handen van plek verandert kun je niet uit je hoofd leren. Hij
  // klopt met de stand van 13 dec 2026; loopt dat uit de pas, dan hoort hij
  // opnieuw gemeten te worden (`tests/geeft-volgorde.test.js` zegt hoe).
  //
  // Twee uitzonderingen op de telling. *Expertise* (2×) staat direct achter
  // *Proficiency*, want dat is dezelfde vraag een trede hoger. En *Iets
  // anders* blijft laatst, ook al wordt hij 35× gebruikt: hij is het vangnet
  // voor wat nergens in past, en bovenaan zou hij juist de soorten verdringen
  // die wél in een vakje landen.
  { v: 'spreuk',      label: 'Spell',              icon: 'sparkles',      hint: 'bv. Misty Step' },
  // **De worp die bij een feature hoort.** 229 features in deze campagne
  // noemen een dobbelsteen in hun tekst — Divine Fury 1d6, Sear Undead 1d8,
  // Psychic Blades 2d6 — en een wapen heeft daar al een pil voor die je kunt
  // gooien. Dit is dezelfde mechaniek: de worp als gegeven, zodat de kaart er
  // een knop van kan maken in plaats van dat je hem uit de tekst vist.
  //
  // **De trap per level is het niveauveld dat elke benefit al heeft.** 42
  // teksten zeggen "increasing to 2d6 at 10th level, 3d6 at 15th level"; dat
  // zijn dus drie worp-regels met een eigen `level`, niet één regel met een
  // tabel erin. Zo hoefde er niets nieuws bij, en weet de kaart welke worp bij
  // welk level hoort.
  { v: 'worp',        label: 'Damage / Roll',      icon: 'dice',          hint: 'bv. 1d6' },
  // "Resource" las als jargon: het zegt niet wát je invult. Dit veld is
  // "hoe vaak kun je dit, en wanneer komt het terug" — Channel Divinity 2
  // per korte rust, Lay on Hands 5× je level. Het landt niet in een vakje
  // op het blad (daar is geen veld voor) maar komt bij je kenmerken, waar de
  // bolletjes staan.
  { v: 'bron',        label: 'Uses',               icon: 'hourglass',     hint: 'bv. 2, of PB' },
  // **Advantage is de grootste groep die nog niet kon.** 140 zinnen in de
  // featureteksten van deze campagne zeggen "you have advantage on …", en ze
  // vallen in vijf vormen: saving throw (65), ability check (38), attack roll
  // (28), initiative (4) en D20 Test (5). Waaróp is dus een keuzelijst; waar
  // het precies over gaat ("Strength", "Stealth", "tegen Poisoned") blijft een
  // tekstveld, want dat is per zin anders.
  { v: 'advantage',   label: 'Advantage',          icon: 'chevrons-up',   hint: 'bv. Dexterity, of tegen Poisoned' },
  { v: 'resistance',  label: 'Resistance',         icon: 'shield-check',  hint: 'bv. Fire' },
  { v: 'taal',        label: 'Language',           icon: 'message-circle', hint: 'bv. Druidic' },
  { v: 'zintuig',     label: 'Sense',              icon: 'eye',           hint: 'bv. Darkvision 60' },
  { v: 'proficiency', label: 'Proficiency',        icon: 'check-circle',  hint: 'een skill, tool, wapen of harnas' },
  { v: 'expertise',   label: 'Expertise',          icon: 'sparkle',       hint: 'bv. Stealth' },
  { v: 'ability',     label: 'Ability Score',      icon: 'hexagon',       hint: 'bv. Strength +1' },
  // **Immuun voor een conditie is iets anders dan immuun voor schade.** Het
  // stond samen onder *Immunity*, met één tekstveld dat zowel Fire als Charmed
  // aannam — en dat landde dan allebei in het vakje *Resistances* op het blad.
  // Negen features in Grisburgh geven er een (Aura of Courage, Nature's Ward,
  // Form of Dread…), dus het verdient een eigen soort met een eigen vakje.
  { v: 'conditie',    label: 'Condition Immunity', icon: 'ban',           hint: 'bv. Charmed' },
  { v: 'snelheid',    label: 'Speed',              icon: 'wind',          hint: 'erbij, bv. +10 ft' },
  { v: 'beweging',    label: 'Climb / Swim / Fly Speed', icon: 'footprints', hint: 'Climb · Swim · Fly · Burrow' },
  // **Hoeveel magische voorwerpen je tegelijk kunt dragen.** Vier features
  // veranderen dat getal — Magic Item Adept (Artificer 10), Advanced Artifice
  // (14), Magic Item Master (18) en Use Magic Device (Thief 13) — en ze zeggen
  // het alle vier als een **totaal**: "you can attune to up to five magic
  // items". Dus geen "+1" maar het getal zelf, en van twee features wint de
  // hoogste. Optellen zou van een Artificer van 18 een zeventien maken.
  { v: 'attunement',  label: 'Attunement',         icon: 'gem',           hint: 'tot hoeveel items, bv. 5' },
  { v: 'hp',          label: 'Hit Point Maximum',  icon: 'heart',         hint: 'bv. 1 per level' },
  // **Immunity stond er niet**, terwijl 22 teksten hem noemen — en anders dan
  // Resistance gaat hij net zo vaak over een **conditie** als over schade:
  // Mindless Rage geeft "Immunity to the Charmed and Frightened conditions",
  // Saint of Forge and Fire "immunity to fire damage". Vandaar dat dit veld
  // allebei de lijsten aanbiedt.
  //
  // Resistance houdt alleen de schadesoorten: weerstand tégen een conditie
  // bestaat in de regels niet. Wat daarop lijkt ("resistance against being
  // Poisoned") is in de boeken ofwel Immunity, ofwel Advantage op de save —
  // en dat laatste is een eigen ding dat hier nog niet staat.
  { v: 'immunity',    label: 'Immunity',           icon: 'shield-plus',   hint: 'schade of een conditie' },
  // **Wat je lichaam níét nodig heeft.** Een kleine familie die tot nu toe als
  // *Iets anders* werd opgeschreven, of helemaal niet: Trance (Elf, Eladrin,
  // Sea Elf, Shadar-kai, Astral Elf), Sentry's Rest (Warforged), Everlasting
  // (Reborn), Sleepless (Thri-kreen), Mechanical Nature (Autognome), Tireless
  // (Warforged), Undying Nature, Grave Touched, en de zes die hun adem
  // inhouden. Samen een stuk of twintig regels met telkens dezelfde handvol
  // zinnen — precies de vorm waar een vrij tekstveld het slechtst in is.
  //
  // En er zit **mechaniek** in die de app al kan gebruiken: "you can finish a
  // Long Rest in 4 hours" is een getal waar het rustsysteem iets mee kan.
  // **Welk wezen dit kaartje oproept.** Tot nu toe liep die relatie via
  // `bronnen/metgezellen.json`: dáár stond welke spreuk of feature een Familiar
  // of een Steel Defender geeft, en het statblok werd op naam gezocht. Dat
  // werkt voor de meegeleverde vijfentwintig en is verder niet te volgen —
  // "ik snap helemaal niks meer van die koppeling", en terecht: je ziet het
  // nergens op het kaartje zelf staan.
  //
  // Dit is de rechtstreekse vorm: op het kaartje staat wie hij oproept, en die
  // naam wijst naar een wezen in het bestiarium. Werkt voor een spreuk, een
  // feature én een feat, want het is gewoon een benefit.
  { v: 'oproep',      label: 'Roept op',           icon: 'paw-print',     hint: 'een wezen uit het bestiarium' },
  { v: 'lichaam',     label: 'Body',               icon: 'person-standing', hint: 'slaap, eten, adem' },
  { v: 'tekst',       label: 'Iets anders',        icon: 'scroll-text',   hint: 'wat niet op het blad past' },
];

// Waar een soort op het spelersblad landt. `null` betekent: hier is geen vakje
// voor — dat geldt voor een worp, een teller en alles wat `tekst` is.
//
// **Eén ontbrak er**: `resistances`. Met zestig onvoorwaardelijke vermeldingen
// is dat juist de grootste groep, en het blad had er geen plek voor.
export const BLADVELD = {
  ability:     (d) => d.ab,
  proficiency: (d) => ({ skill: 'skillProfs', tool: 'toolProfs',
                         weapon: 'weaponProfs', armor: 'armorProfs' }[d.wat] || null),
  expertise:   () => 'skillProfs',
  taal:        () => 'languages',
  snelheid:    () => 'speed',
  // Wat je lichaam niet nodig heeft past in geen enkel vakje op het blad —
  // het hoort bij je kenmerken, net als een worp of een teller. `null` is hier
  // een antwoord en geen vergeten regel; de toets op BLADVELD eist dat elke
  // soort erin staat, juist zodat dit een keuze blijft.
  lichaam:     () => null,
  // Wie je oproept staat niet in een vakje op je blad: hij komt in het
  // gevecht te staan, en tot die tijd bij je kenmerken.
  oproep:      () => null,
  beweging:    () => 'extraSpeeds',
  zintuig:     () => 'senses',
  resistance:  () => 'resistances',
  // Hetzelfde vakje op het blad: daar staat wat schade niet op je bijt, en
  // een immuniteit is daar de sterkste vorm van.
  immunity:    () => 'resistances',
  // Een conditie hoort daar níét bij: *Resistances* gaat over schade, en
  // "Charmed" ertussen leest als een schadesoort die niet bestaat.
  conditie:    () => 'condImmunities',
  // Advantage heeft geen vakje: het is geen lijstje maar een omstandigheid, en
  // 89 van de 140 zinnen gelden alleen sóms. Hij hoort dus bij je kenmerken.
  advantage:   () => null,
  hp:          () => null,
  spreuk:      () => null,
  bron:        () => null,
  // Geen vakje: de grens wordt afgeleid uit de features die je hebt
  // (`attunementMax` in lib/personage-concept.js), dus er valt niets voor te
  // stellen — hij verschuift vanzelf zodra je het level haalt.
  attunement:  () => null,
  // Een worp landt nergens op het blad: hij is geen stand maar iets wat je
  // gooit. Hij hoort op het kaartje, als knop.
  worp:        () => null,
  tekst:       () => null,
};

// **Wat je kunt kiezen, kies je — je tikt het niet.** "Perception" intikken
// is precies waar een typefout ontstaat, en een gave die naar een skill wijst
// die niet bestaat doet niets zonder dat je dat ziet. Dit zijn PHB-lijsten en
// geen campagnedata, dus ze horen bij de catalogus.
// ── Hoeveel keer? ──────────────────────────────────────────────────────────
// **Een teller is zelden een kaal getal.** Geteld over 1970 featureteksten:
// 85× "equal to your <Ability> modifier", 77× "equal to your Proficiency
// Bonus", 25× je level, 12× de helft daarvan — tegenover 54× een vast aantal.
// Vrij laten intikken zou dus bij de meeste features een getal opleveren dat
// bij het volgende level niet meer klopt.
export const USES_FORMULES = [
  { v: '',          label: 'Een vast aantal' },
  { v: 'pb',        label: 'Proficiency Bonus' },
  { v: 'level',     label: 'Je level' },
  { v: 'halflevel', label: 'De helft van je level, naar beneden' },
  { v: 'mod',       label: 'Een ability modifier' },
  // **Niet elk "uses" is een aantal.** *Armor Model* geeft je geen drie
  // bolletjes maar één gekozen stand — Dreadnaught, Guardian of Infiltrator —
  // en die mag je bij een rust opnieuw kiezen. Dat is dezelfde vraag als een
  // teller (wat heb ik hiervan nog, en wanneer komt het terug) met een ander
  // antwoord: geen getal maar een naam. Vandaar een formule en geen eigen
  // soort; alles eromheen — `terug`, de rust, het blad — werkt hetzelfde.
  { v: 'keuze',     label: 'Een keuze uit een lijst' },
];

// **De opties van een keuze, in één vorm.** De editor levert ze als één regel
// tekst (met komma's of regels ertussen), de data als lijst. Eén lezer, zodat
// er nergens een tweede split staat die net anders knipt.
export const optiesUit = (d) => (Array.isArray(d?.opties)
  ? d.opties
  : String(d?.opties || '').split(/[\n,]/)).map(x => String(x).trim()).filter(Boolean);

const _mod = (score) => Math.floor((Number(score) || 10) - 10) >= 0
  ? Math.floor(((Number(score) || 10) - 10) / 2)
  : Math.ceil(((Number(score) || 10) - 10) / 2);

// De proficiency bonus volgt het level: +2 vanaf 1, +3 vanaf 5, enzovoort.
export const pbVanLevel = (lvl) => 2 + Math.floor((Math.max(1, Number(lvl) || 1) - 1) / 4);

// **Minstens één.** De PHB zegt het overal expliciet ("a minimum of once"),
// en een teller van nul bolletjes is sowieso geen teller.
// **"Minimum of once" stond er wel in de regel, maar niet in het formulier.**
// 48 van de 50 teksten die een modifier als aantal gebruiken zeggen het
// letterlijk; de app vloerde daarom altijd op 1 — óók bij de twee die het
// niet zeggen. Nu een veld met 1 als standaard: zichtbaar, en bij te stellen
// voor die twee.
const _minVan = (d) => {
  const n = parseInt(d?.min, 10);
  return Number.isFinite(n) && n >= 0 ? n : 1;
};
export function usesUit(d, profiel = {}) {
  const lvl = Number(profiel.level) || 1;
  const vast = parseInt(d?.bedrag, 10);
  const vloer = _minVan(d);
  switch (d?.formule) {
    // Een keuze heeft geen aantal: wat je ervan "over" hebt is de gekozen
    // optie, niet een getal. Nul, zodat er nergens een rij bolletjes van nul
    // of één verschijnt.
    case 'keuze':     return 0;
    case 'pb':        return Math.max(vloer, pbVanLevel(lvl));
    case 'level':     return Math.max(vloer, lvl);
    case 'halflevel': return Math.max(vloer, Math.floor(lvl / 2));
    case 'mod':       return Math.max(vloer, _mod(profiel[d.ab] ?? profiel[AB_NAAM[d.ab]]));
    default:          return Number.isFinite(vast) && vast > 0 ? vast : 1;
  }
}

// Hoe je het opschrijft zolang je niet weet wiens blad het is. Een getal krijgt
// een maalteken ("2×"), een formule het woord "keer" — "proficiency bonus×"
// leest nergens naar.
export function usesTekst(d) {
  if (d?.formule === 'keuze') {
    const o = optiesUit(d);
    return o.length ? `je kiest één van: ${o.join(', ')}` : 'je kiest er één';
  }
  if (!d?.formule) {
    const n = parseInt(d?.bedrag, 10);
    return `${Number.isFinite(n) && n > 0 ? n : 1}×`;
  }
  if (d.formule === 'mod')       return `je ${AB_NAAM[d.ab] || 'ability'} modifier keer`;
  if (d.formule === 'pb')        return 'je Proficiency Bonus keer';
  if (d.formule === 'level')     return 'je level keer';
  if (d.formule === 'halflevel') return 'de helft van je level keer';
  return '';
}

// ── Wat het je kost ────────────────────────────────────────────────────────
// **Afgeleid uit de tekst, niet ingevuld.** Geteld over 1970 featureteksten:
// 183 zeggen "as a Bonus Action" of "take a Bonus Action", 66 iets met een
// Reaction en 83 iets met een action. Dat met de hand laten invullen is 332
// keer typen voor iets wat er al letterlijk staat — en het zou bij de
// class- en subclassfeatures (die samen de grote helft zijn) nooit gebeuren.
//
// Het is een **lezing van de tekst** en geen bewering: vandaar een pil op het
// kaartje met een tooltip die zegt waar hij vandaan komt, en geen veld dat
// doet alsof het vastligt. Zelfde soort afleiding als `isHerhaalbaar`.
// **De volgorde van de PHB**: Action, Bonus Action, Reaction — van wat een
// hele beurt kost naar wat je buiten je beurt doet. Die stond omgekeerd, en
// omdat dit de enige lijst is bepaalt hij meteen de vinkjes in de editor én de
// volgorde van de pillen op een kaartje.
export const ACTIE_SOORTEN = [
  { v: 'actie',   label: 'Action',       icon: 'hand' },
  { v: 'bonus',   label: 'Bonus Action', icon: 'fast-forward' },
  { v: 'reactie', label: 'Reaction',     icon: 'zap' },
  // **Een Ability Check is geen kost zoals de drie hierboven**, en toch hoort
  // hij in dezelfde adem: "wat moet ik doen om dit te gebruiken?" — Grappler
  // en Shield Master vragen een Strength (Athletics) check. Hij wordt wél
  // anders behandeld: hij staat niet in `_ACTIE_UIT` en wordt dus **nooit uit
  // de tekst gelezen**. Van de 58 teksten die "ability check" noemen gaan de
  // meeste over een voordeel dat je erop krijgt ("Advantage on Strength
  // checks"), en die zouden allemaal een pil krijgen die nergens op slaat.
  // De DM vinkt hem dus zelf aan.
  { v: 'check',   label: 'Ability Check', icon: 'dices' },
];
const _ACTIE_ORDE = (kost) => {
  const i = ACTIE_SOORTEN.findIndex(o => o.v === kost);
  return i < 0 ? ACTIE_SOORTEN.length : i;
};

// "take the Attack action" is een **voorwaarde**, geen gift: 41 teksten zeggen
// "when you take the Attack action, you can…". Die zin mag de pil dus niet
// zetten, anders krijgt elke martial feature er een.
const _ACTIE_UIT = [
  ['actie',   /\b(as|take) (a|the) Magic action\b|\bas an action\b/i],
  ['bonus',   /\b(as|take) a Bonus Action\b/i],
  ['reactie', /\b(as|take) a Reaction\b/i],
];

export function actiesUitTekst(desc) {
  const t = String(desc || '').replace(/\s+/g, ' ');
  if (!t) return [];
  return _ACTIE_UIT.filter(([, re]) => re.test(t)).map(([v]) => v);
}

// **De twaalf actions van de PHB 2024.** Welke action het is, is iets anders
// dan wat hij kost: Cunning Action kost een Bonus Action en ís Dash, Disengage
// of Hide. Geteld over de 1364 teksten met een beschrijving komen ze allemaal
// voor — Magic 53×, Attack 52×, Dodge 14×, Dash 11×, Help 9× — dus dit is geen
// theoretische lijst.
// Elk met zijn eigen teken, want op een kaartje is dát wat je ziet: de pil
// toont niet meer dat het "een Action" is maar wélke. Bewust niet uit de set
// die de kost zelf al gebruikt (`zap` = Reaction, `fast-forward` = Bonus
// Action, `hand` = Action) — anders zegt hetzelfde teken twee dingen.
export const ACTIE_WAT_ICOON = {
  Attack:    'sword',
  Dash:      'footprints',
  Disengage: 'arrow-up-right',
  Dodge:     'shield-half',
  Help:      'users',
  Hide:      'eye-off',
  Influence: 'message-circle',
  Magic:     'sparkles',
  Ready:     'hourglass',
  Search:    'search',
  Study:     'book-open',
  Utilize:   'package',
};
export const ACTIE_WAT = Object.keys(ACTIE_WAT_ICOON);

// **En de zes abilities, want die staan in dezelfde pil.** Bij een Ability
// Check is de soort een ability, en zonder teken bleef dat een leeg rondje op
// de tegel — daar staat de naam immers niet.
//
// Gekozen op wat niet al iets anders zegt op diezelfde regel: geen van deze
// zes is een kost (`hand`, `fast-forward`, `zap`, `dices`) en geen van de
// twaalf actions. Dat de app `eye` elders als Warlock-teken gebruikt en
// `brain` als Concentration mag: die staan op een klassekaartje en op een
// token, niet naast een ability.
export const AB_ICOON = {
  Strength:     'biceps-flexed',
  Dexterity:    'rabbit',
  Constitution: 'heart-pulse',
  Intelligence: 'brain',
  Wisdom:       'eye',
  Charisma:     'megaphone',
};
// Het teken bij wát een actie precies is — een action of een ability. Eén
// ingang, zodat de pil en de chips in de editor niet elk hun eigen lijstje
// gaan raadplegen.
// Een skill leent het teken van zijn ability: Medicine *is* een Wisdom-check,
// dus achttien eigen tekens erbij zou achttien keer hetzelfde zeggen.
export const watIcoon = (w) => ACTIE_WAT_ICOON[w] || AB_ICOON[w] || AB_ICOON[SKILL_AB[w]] || '';
// Wát je kunt aanwijzen hangt af van wat het kost: bij een Action is dat welke
// action, bij een Ability Check welke ability. Eén lijst die de twee uit
// elkaar houdt, zodat de editor en de server dezelfde vraag stellen.
// **Een check is vaker een skill dan een kale ability.** Geteld over de
// progressie: 75 teksten schrijven "Wisdom (Insight) check" en 21 een kale
// "Strength check". Allebei dus — eerst de zes, dan de achttien.
export const actieWatLijst = (kost) =>
  (kost === 'check' ? [...Object.values(AB_NAAM), ...SKILLS]
 : (kost === 'actie' || kost === 'bonus') ? ACTIE_WAT
 : []);   // een Reaction is geen van de twaalf actions



// **Wat een feature kost: eerst wat de DM zei, anders wat de tekst zegt.**
// De pil werd volledig afgeleid, en dat is goed genoeg voor 332 van de 1970
// teksten — maar een lezing is geen gegeven, en de DM moet hem kunnen
// bijstellen. Zelfde afspraak als overal: de app rekent voor, de DM tekent af.
//
// `it.acties` is een rij `{ kost, wat }`. Is hij er, dan wint hij — ook als hij
// **leeg** is: dat is de manier om te zeggen "deze kost niets", tegen de tekst
// in. Vandaar `Array.isArray` en niet `.length`.
export function actiesVan(it) {
  if (Array.isArray(it?.acties)) {
    return it.acties
      .map(a => ({ kost: String(a?.kost || ''), wat: (Array.isArray(a?.wat) ? a.wat : []).filter(Boolean) }))
      .filter(a => ACTIE_SOORTEN.some(o => o.v === a.kost))
      // Ook wat vóór deze volgorde is opgeslagen komt er zo goed uit.
      .sort((a, b) => _ACTIE_ORDE(a.kost) - _ACTIE_ORDE(b.kost));
  }
  return actiesUitTekst(it?.desc ?? it?.tekst ?? '').map(kost => ({ kost, wat: [] }));
}

// Wat er op de pil staat als tooltip: "Bonus Action — Dash, Disengage of Hide".
export function actieTitel(a) {
  const label = ACTIE_SOORTEN.find(o => o.v === a.kost)?.label || a.kost;
  if (!a.wat?.length) return label;
  const w = a.wat.length > 1
    ? `${a.wat.slice(0, -1).join(', ')} of ${a.wat[a.wat.length - 1]}`
    : a.wat[0];
  return `${label} — ${w}`;
}

// **Wat een feat met een spreuk doet, naast hem geven.** Geteld over de 1364
// teksten met een beschrijving: 36 laten hem één keer per Long Rest zonder
// slot casten, 17 zonder Material component, 7 als Ritual, 4 zonder hem voor
// te bereiden. Dat zijn geen uitzonderingen maar de gewone bijzinnen, en ze
// stonden nergens.
//
// Vinkjes dus, geen vrij tekstveld: het is telkens dezelfde handvol zinnen, en
// een getypte zin is niet te doorzoeken of na te rekenen. Wat er écht buiten
// valt gaat in de beschrijving van de feat — daar staat de volle tekst al.
export const SPREUK_VOORWAARDEN = [
  { v: 'geenslot',  label: 'Eén keer per Long Rest zonder slot' },
  { v: 'atwill',    label: 'Onbeperkt (at will)' },
  { v: 'ritual',    label: 'Mag als Ritual' },
  { v: 'onvoorbereid', label: 'Zonder hem voor te bereiden' },
  { v: 'geenm',     label: 'Zonder Material component' },
  { v: 'geens',     label: 'Zonder Somatic component' },
  { v: 'geenv',     label: 'Zonder Verbal component' },
  { v: 'eigenlijst', label: 'Telt als een spreuk van jouw class' },
];
// Waarmee je een gekregen spreuk cast. 39 van de 69 teksten die dit
// voorschrijven laten de keuze tussen Intelligence, Wisdom en Charisma; de
// rest noemt er één. Leeg = je eigen casting ability, en dan valt er niets te
// melden.
export const CAST_LABEL = {
  keuze: 'je kiest: Int, Wis of Cha',
  str: 'cast met Strength', dex: 'cast met Dexterity', con: 'cast met Constitution',
  int: 'cast met Intelligence', wis: 'cast met Wisdom', cha: 'cast met Charisma',
};
export const castTekst = (v) => CAST_LABEL[v] || '';

const _VW_LABEL = Object.fromEntries(SPREUK_VOORWAARDEN.map(o => [o.v, o.label]));
export const voorwaardenTekst = (lijst) =>
  (Array.isArray(lijst) ? lijst : []).map(v => _VW_LABEL[v]).filter(Boolean);

// Onder welke ability elke skill valt. Een check heet in de PHB "Wisdom
// (Medicine)", dus een skill is altijd een check mét een ability — daarom
// staat dit hier bij elkaar en niet als tweede lijst.
export const SKILL_AB = {
  Acrobatics: 'Dexterity', 'Animal Handling': 'Wisdom', Arcana: 'Intelligence',
  Athletics: 'Strength', Deception: 'Charisma', History: 'Intelligence',
  Insight: 'Wisdom', Intimidation: 'Charisma', Investigation: 'Intelligence',
  Medicine: 'Wisdom', Nature: 'Intelligence', Perception: 'Wisdom',
  Performance: 'Charisma', Persuasion: 'Charisma', Religion: 'Intelligence',
  'Sleight of Hand': 'Dexterity', Stealth: 'Dexterity', Survival: 'Wisdom',
};
export const SKILLS = Object.keys(SKILL_AB).sort((a, b) => a.localeCompare(b));
// **Wat een worp is, in één vorm.** Drie lezers hebben hem nodig: de zin op
// het kaartje, de pil die hem gooit en de editor. De formule blijft zoals de
// DM hem intikt — `window.dice.rollFlash` leest "2d6+3" zelf — en de
// schadesoort staat er los van, want 26 van de 229 worpen in de campagne zijn
// genezing en niet elke worp heeft een soort.
// **Wat er bij de worp opgeteld wordt.** Geteld over de featureteksten van
// deze campagne: van de 61 worpen met een "+ iets" erachter zijn er 37 een
// ability modifier, 8 je class level en 5 je Proficiency Bonus. Dat zijn
// exact de vormen die `USES_FORMULES` al kent — dezelfde lijst dus, en
// dezelfde rekenregel (`usesUit`), in plaats van een tweede die ernaast gaat
// lopen. Leeg betekent: er komt niets bij.
export const WORP_PLUS = [
  { v: '',          label: 'Niets erbij',     kort: '' },
  { v: 'mod',       label: 'Een ability modifier', kort: '' },   // `kort` komt van de ability
  { v: 'pb',        label: 'Proficiency Bonus',    kort: 'PB' },
  { v: 'level',     label: 'Je level',             kort: 'level' },
  { v: 'halflevel', label: 'De helft van je level, naar beneden', kort: 'halflevel' },
];

// Hoe je die optelling opschrijft zonder te weten wiens blad het is. Met een
// blad erbij rekent `worpPlusVan()` hem uit en staat er gewoon een getal.
export function worpPlusTekst(d) {
  const p = String(d?.plus || '');
  if (!p) return '';
  if (p === 'mod') return `je ${AB_NAAM[d.ab] || 'ability'} modifier`;
  return { pb: 'je Proficiency Bonus', level: 'je level',
           halflevel: 'de helft van je level' }[p] || '';
}

// En het getal, tegen een blad. Dezelfde rekenregel als een teller: één plek
// die weet wat "je Proficiency Bonus" op level 9 is.
export function worpPlusVan(d, profiel) {
  if (!d?.plus || !profiel) return null;
  // **Een ability modifier kan negatief zijn, en dat telt mee.** `usesUit`
  // rekent voor een *teller* en legt daar een ondergrens onder — min één use
  // bestaat niet. Bij een worp wél: een Centaur met Strength 8 slaat voor
  // 1d6−1. Klakkeloos hergebruiken maakte daar 1d6 van, en dat zag je nergens
  // aan. Gemeten als speler op productie, niet in een toets.
  if (d.plus === 'mod') {
    const score = profiel[d.ab] ?? profiel[AB_NAAM[d.ab]];
    if (score === undefined || score === null || score === '') return null;
    const n = Math.floor((Number(score) - 10) / 2);
    return Number.isFinite(n) ? n : null;
  }
  const n = usesUit({ formule: d.plus, ab: d.ab, min: 0 }, profiel);
  return Number.isFinite(n) ? n : null;
}

// De formule zoals de dobbelsteen hem kan gooien: "1d10+4" met een blad,
// "1d10" zonder. Nooit "1d10 + je Strength modifier" — dat leest `rollFlash`
// niet, en een knop die niets doet is erger dan geen knop.
export function worpFormule(d, profiel) {
  const w = String(d?.worp || '').trim();
  const n = worpPlusVan(d, profiel);
  // **Zonder dobbelsteen is de optelling het hele getal.** Veertien van de
  // zestien features die Temporary HP geven noemen er geen steen: "equal to
  // your Proficiency Bonus". Dan staat er "3" op de pil, niet "+3" — en
  // zonder blad valt er niets te rekenen en dus niets te tonen.
  if (!w) return n === null ? '' : String(n);
  // `null` is "geen blad of geen optelling", 0 is "de modifier is nul" — en
  // die hoort niet als "+0" in de formule te staan.
  if (n === null || n === 0) return w;
  return `${w}${n > 0 ? '+' : ''}${n}`;
}

// **Een worp doet vier dingen, niet twee.** Hij was schade, met een vinkje
// *heelt* ernaast. Geteld over de progressie: naast de schade en de 26
// genezingen staan er **55 features met Temporary Hit Points** en **14 die
// schade juist verlagen** (Stone's Endurance, Hadozee Dodge, Deflect Attacks,
// Interception, Psi Warrior). Die eerste groep landde onder *heelt*, en dat
// is iets anders: Temporary HP **stapelen niet** (de hoogste wint) en vullen
// niet aan tot je maximum. Die regel staat op de server op één plek —
// `_tempHpGeven()` in routes/api.js — en zo hoort hij ook hier één naam te
// hebben in plaats van weg te vallen onder "genezing".
export const WORP_WAT = [
  { v: 'schade', label: 'Schade',          icoon: 'dice',         kort: '' },
  { v: 'heelt',  label: 'Genezing',        icoon: 'heart',        kort: 'genezing' },
  { v: 'thp',    label: 'Temporary HP',    icoon: 'shield-plus',  kort: 'Temporary HP' },
  { v: 'minder', label: 'Verlaagt schade', icoon: 'shield-check', kort: 'minder schade' },
];
// Het oude vinkje blijft gelezen worden: `heelt: true` is de stand *heelt*.
export const worpWatVan = (d) => {
  const w = String(d?.wat || '');
  if (WORP_WAT.some(o => o.v === w)) return w;
  return d?.heelt ? 'heelt' : 'schade';
};
const _WAT = (w) => WORP_WAT.find(o => o.v === w) || WORP_WAT[0];
export const worpWatIcoon = (d) => _WAT(worpWatVan(d)).icoon;

export function worpTekst(d, profiel = null) {
  const w = String(d?.worp || '').trim();
  // **Een "worp" zonder dobbelsteen.** Veertien van de zestien features in
  // species en feats die Temporary HP geven noemen er geen: "equal to your
  // Proficiency Bonus". Dan ís de optelling het getal, en "een worp" is het
  // verkeerde woord. Zonder allebei valt er niets te zeggen.
  if (!w && !d?.plus) return 'een worp';
  const soort = String(d?.schade || '').trim();
  const wat = worpWatVan(d);
  // Alleen schade heeft een soort; de andere drie dragen hun eigen woord.
  const staart = wat === 'schade' ? (soort ? ` ${soort} damage` : '') : ` ${_WAT(wat).kort}`;
  // **De optelling staat achteraan, niet tussen de worp en zijn soort.**
  // "1d10 + je Strength modifier Bludgeoning damage" leest als onzin; "1d10
  // Bludgeoning damage + je Strength modifier" is hoe je het zegt. Met een
  // blad erbij staat er gewoon het getal.
  const n = worpPlusVan(d, profiel);
  const plus = n !== null
    ? (n ? ` ${n > 0 ? '+' : '−'} ${Math.abs(n)}` : '')
    : (worpPlusTekst(d) ? ` + ${worpPlusTekst(d)}` : '');
  // Zonder steen: "Temporary HP gelijk aan je Proficiency Bonus".
  if (!w) {
    const getal = n !== null ? String(n) : worpPlusTekst(d);
    return `${_WAT(wat).kort || 'schade'} gelijk aan ${getal}`;
  }
  return `${w}${staart}${plus}`;
}

// **De worpen uit de tekst halen — als voorstel, niet als bewering.** Zelfde
// patroon als `actiesUitTekst`: de app leest wat er staat, de DM tekent af.
// Dat is hier geen voorzichtigheid maar noodzaak; geteld over de 346 worpen in
// de featureteksten van deze campagne staan er genoeg die géén worp van die
// feature zijn:
//
//   · "until you finish 2d4 Long Rests"  (Greater Divine Intervention — tijd)
//   · "roll 1d6 and subtract the number" (Modify Magic — een worp, maar geen schade)
//   · "instead of restoring 2d6 Hit Points" (Supreme Healing — een vóórbeeld)
//   · "Star Map | 1d6 | Map Form"        (een dobbeltabel in de tekst)
//
// De zeef hieronder is dus niet "alles wat op `\dd\d` lijkt" maar: er moet
// schade, genezing of tijdelijke HP in de buurt staan. Wat er ná de worp komt
// weegt zwaarder dan wat ervoor staat, want zo schrijft de PHB het op ("2d6
// Fire damage", "regain 2d4 Hit Points").
const _WORP_RE = /\b(\d{1,2})d(\d{1,3})\b/g;
const _SCHADE_NA = /^\s*(?:\+\s*\d+\s*)?(?:extra\s+)?(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)?\s*damage/i;
// **Schade staat niet altijd ná de worp.** "takes extra damage equal to 1d6"
// (Divine Fury) en "Radiant damage equal to 2d10" (Radiance of the Dawn)
// zetten hem ervóór; dat is de tweede helft van hoe de PHB het opschrijft, en
// zonder deze regel mist de afleiding precies de features waar het om gaat.
const _SCHADE_VOOR = /\b(?:(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\s+)?damage(?:\s+equal\s+to)?\s*$/i;
// Ruim genoeg voor "restore a number of hit points to that creature equal to
// 2d6" (Balm of Peace) — zeven woorden tussen het werkwoord en de worp. Dat
// het daarmee ook "instead of restoring 2d6" zou vangen is geen probleem: die
// wordt door `_VOORBEELD` geweerd, en dat is precies waarom die zeef er los
// naast staat in plaats van in dit patroon verwerkt te zijn.
const _HEEL_VOOR = /\b(regain|regains|heal|heals|restore|restores|restoring)\b[^.]{0,70}$/i;
const _HEEL_NA   = /^\s*(hit points|hp)\b/i;
// **"equal to" staat er net zo vaak bij als niet.** "temporary hit points
// equal to 1d6 plus your Cleric level" (Twilight Sanctuary, Improved Warding
// Flare, Modify Magic) zet de tijdelijke HP vóór de worp met drie woorden
// ertussen; zonder die ruimte in het patroon mist de afleiding precies de
// features waar de pil het nuttigst is. Dezelfde vorm als bij schade, waar
// "damage equal to 1d6" hierboven al opgevangen wordt.
const _THP_VOOR  = /\btemporary\s+hit\s+points(\s+equal\s+to)?\s*$|\btemporary\s*$/i;
const _THP_NA    = /^\s*temporary\s+hit points/i;
// En deze drie sluiten een treffer uít, ook als er verderop "damage" staat.
const _NOOIT_NA  = /^\s*(hours?|minutes?|days?|rounds?|weeks?|long rests?|short rests?)\b/i;
const _VOORBEELD = /\b(for example|instead of)\b[^.]{0,60}$/i;

export function worpenUitTekst(desc) {
  const t = String(desc || '').replace(/\s+/g, ' ');
  if (!t) return [];
  const uit = [];
  for (const m of t.matchAll(_WORP_RE)) {
    const worp = m[0].toLowerCase();
    const voor = t.slice(Math.max(0, m.index - 60), m.index);
    const na = t.slice(m.index + worp.length, m.index + worp.length + 60);
    if (Number(m[2]) === 20) continue;                 // een d20 is een test, geen schade
    if (_NOOIT_NA.test(na) || _VOORBEELD.test(voor)) continue;
    const schadeM = na.match(_SCHADE_NA) || voor.match(_SCHADE_VOOR);
    // **Temporary HP en genezing zijn niet hetzelfde**, en de afleiding gooide
    // ze op één hoop. Tijdelijke HP stapelen niet en vullen niet aan tot je
    // maximum; dat hoort niet als "genezing" op een kaartje te staan.
    const isThp = _THP_VOOR.test(voor) || _THP_NA.test(na);
    const heelt = isThp || (_HEEL_VOOR.test(voor) && !schadeM) || _HEEL_NA.test(na);
    // **Een trap erft van de worp waar hij bij hoort.** "increasing to 2d6 at
    // 10th level, 3d6 at 15th level" en "levels 7 (2d8), 13 (3d8)" noemen de
    // schadesoort één keer, bij de eerste; de rest is dezelfde schade op een
    // hoger level. Zonder dit vond de afleiding bij Storm Aura alleen de 1d6
    // en bij Channel Divinity niets.
    const vervolg = !schadeM && !heelt && uit.length
      && (/\b(increas\w*|rais\w*|becomes|levels?)\b[^.]{0,80}$/i.test(voor)
          || /^[^.]{0,30}?\bat \d{1,2}(?:st|nd|rd|th) level/i.test(na))
      ? uit[uit.length - 1] : null;
    if (!schadeM && !heelt && !vervolg) continue;
    // Op welk level? "increasing to 2d6 at 10th level" en "levels 7 (2d8)"
    // zijn de twee vormen waarin de PHB een trap opschrijft; staat er geen
    // level bij de worp, dan geldt hij vanaf het begin.
    // **Het level moet bij dezelfde worp horen.** Staat er "1d6 Lightning
    // damage, increasing to 2d6 at 10th level", dan hoort die 10 bij de 2d6 en
    // niet bij de 1d6 — dus knippen we wat we vooruit lezen af bij de
    // eerstvolgende worp. Zonder dat kreeg de eerste trap het level van de
    // tweede, en stond de hele reeks een stap verkeerd. Gevonden door de toets,
    // niet door de meting: in de échte tekst staan er net genoeg woorden
    // tussen om het te verbergen.
    const tot = na.search(/\b\d{1,2}d\d{1,3}\b/);
    const naEigen = tot >= 0 ? na.slice(0, tot) : na;
    // **Drie vormen waarin de PHB een trap opschrijft**, en de derde miste.
    // "increasing to 2d6 at 10th level" (ná de worp) en "at Cleric levels 7"
    // (ervóór) stonden er al; "levels 5 (2d10), 11 (3d10), and 17 (4d10)" zet
    // het level direct vóór de worp met een haakje ertussen, en daar reikte
    // het tweede patroon niet: na "levels 5" volgen meer dan twaalf tekens
    // voordat de 3d10 komt. Gevolg: van Breath Weapon kwamen alleen 1d10 en
    // 2d10 door, en 3d10 en 4d10 vielen weg — gemeld als "level 17 staat er
    // nog niet bij". Hetzelfde trof Channel Divinity en Land's Aid.
    //
    // Een getal met een open haakje er direct achter is eenduidig genoeg: in
    // de 1552 teksten van deze campagne komt die vorm alleen voor waar een
    // level bij een worp hoort.
    const lvlM = naEigen.match(/^[^.]{0,40}?\bat (\d{1,2})(?:st|nd|rd|th) level/i)
      || voor.match(/\b(\d{1,2})\s*\(\s*$/)
      || voor.match(/\blevels? (\d{1,2})[^.]{0,12}$/i);
    const d = { soort: 'worp', worp };
    // **En wat erbij opgeteld wordt.** 37 van de 61 optellingen in deze
    // campagne zijn "plus your <Ability> modifier", 8 een class level, 5 de
    // Proficiency Bonus — en die staan altijd direct achter de worp. Alleen
    // díé drie vormen: "plus half your Barbarian level (round down)" en
    // "1d10 + your Dexterity modifier and Monk level" zijn samenstellingen die
    // de app niet kan narekenen, en die laat hij dus liggen.
    const plusM = na.match(/^\s*(?:\+|plus)\s+your\s+(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+modifier\b/i)
      || na.match(/^\s*(?:\+|plus)\s+your\s+Proficiency\s+Bonus\b/i)
      || na.match(/^\s*(?:\+|plus)\s+your\s+\w+\s+level\b/i);
    if (plusM) {
      // De volle naam terug naar de sleutel ("Strength" → "str"). Bij elke
      // aanroep opgebouwd en niet als module-constante: `AB_NAAM` staat
      // verderop in dit bestand, en een `const` hierboven zou bij het laden
      // al draaien — dan is hij leeg. (Eén keer gezien, en de module viel
      // stil om zonder dat er iets in beeld kwam.)
      const abSleutel = Object.fromEntries(Object.entries(AB_NAAM).map(([k, v]) => [v.toLowerCase(), k]));
      const ab = plusM[1] && abSleutel[plusM[1].toLowerCase()];
      if (ab) { d.plus = 'mod'; d.ab = ab; }
      else if (/Proficiency/i.test(plusM[0])) d.plus = 'pb';
      else d.plus = 'level';
    }
    if (isThp) d.wat = 'thp';
    else if (heelt || vervolg?.heelt) d.wat = 'heelt';
    else {
      const soort = schadeM?.[1] || vervolg?.schade;
      if (soort) d.schade = soort[0].toUpperCase() + soort.slice(1).toLowerCase();
    }
    const lvl = lvlM ? parseInt(lvlM[1], 10) : 0;
    if (lvl >= 2 && lvl <= 20) d.level = lvl;
    // Een trap zónder level is geen trap maar dezelfde worp nog eens genoemd.
    if (vervolg && !d.level) continue;
    // Dezelfde worp twee keer in één tekst is één regel (hij wordt vaak
    // herhaald in een voorbeeld), tenzij de levels verschillen.
    if (uit.some(x => x.worp === d.worp && (x.level || 0) === (d.level || 0))) continue;
    uit.push(d);
  }
  return uit;
}

// **Welke worp hoort bij dit level?** Een trap staat als losse regels met een
// eigen `level`; de hoogste die je gehaald hebt geldt. Een regel zonder level
// geldt vanaf het begin, en een `mits` valt af: dat is geen trap maar een
// voorwaarde, en die hoort bij het kenmerk.
// **Telt deze regel als een worp om te tonen?** Met een dobbelsteen altijd;
// zonder steen alleen als er een optelling is — dan is dát het getal. Veertien
// van de zestien Temporary HP-regels in species en feats hebben geen steen, en
// zonder deze zeef kregen die geen pil.
const _toonbareWorp = (d) => d?.soort === 'worp'
  && (!!String(d.worp || '').trim() || !!d.plus);

export function worpVoorLevel(geeft, level = 20) {
  const lvl = Number(level) || 0;
  let beste = null;
  for (const d of (geeft || [])) {
    if (!_toonbareWorp(d)) continue;
    const vanaf = Number(d.level) || 0;
    if (vanaf > lvl) continue;
    if (!beste || vanaf >= (Number(beste.level) || 0)) beste = d;
  }
  return beste;
}

// Alle trappen op een rij, voor een kaartje zonder level eronder (het
// Heldenboek is een bibliotheek: daar hoort te staan wát er mogelijk is).
export const worpTrappen = (geeft) => (geeft || [])
  .filter(_toonbareWorp)
  .sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0));

// **Niet elke tweede worp is een trap van de eerste.** Battlerager Armor doet
// 1d4 Piercing met je Strength modifier én 3 Piercing als je iemand grijpt —
// twee losse worpen, en op het kaartje stonden ze als één reeks met "groeit
// naar 3". Zo werd het ook gemeld. Een trap is hetzelfde ding op een hoger
// level (Psychic Blades 2d6 → 3d6 → 5d6); twee worpen horen dus alleen bij
// elkaar als ze **hetzelfde doen** (dezelfde stand) en **onder dezelfde
// voorwaarde** gelden. Verschilt de `mits`, dan is het een andere worp.
export function worpGroepen(geeft) {
  const groepen = new Map();
  for (const d of worpTrappen(geeft)) {
    const sleutel = `${worpWatVan(d)}|${String(d.mits || '').trim().toLowerCase()}|${String(d.schade || '').trim().toLowerCase()}`;
    if (!groepen.has(sleutel)) groepen.set(sleutel, []);
    groepen.get(sleutel).push(d);
  }
  return [...groepen.values()];
}

export const SCHADESOORTEN = ['Acid', 'Bludgeoning', 'Cold', 'Fire', 'Force', 'Lightning',
  'Necrotic', 'Piercing', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Thunder'];
export const ZINTUIGEN = ['Darkvision', 'Blindsight', 'Tremorsense', 'Truesight'];
export const BEWEGING = ['Climb', 'Swim', 'Fly', 'Burrow'];
// **Een extra snelheid is meestal geen getal.** Geteld over de progressie van
// Grisburgh: van de 32 vermeldingen van een Climb/Swim/Fly Speed zeggen er 15
// "equal to your Speed" en 3 "equal to twice your Speed" — vaker dan welk vast
// aantal ook. Een 30 die je intikt klopt niet meer zodra iets de snelheid
// verzet, en dat zie je nergens aan; vandaar dezelfde vorm als bij Uses.
export const BEWEGING_FORMULES = [
  { v: '',       label: 'Een aantal feet' },
  { v: 'speed',  label: 'Gelijk aan je Speed' },
  { v: 'speed2', label: 'Twee keer je Speed' },
];
// Hoeveel feet het wordt. Zonder bekende snelheid geen getal — dan hoort het
// bij je kenmerken en niet in een vakje.
export function bewegingUit(d, profiel = {}) {
  const sp = parseInt(String(profiel.speed ?? '').replace(/[^0-9-]/g, ''), 10);
  if (d.formule === 'speed')  return Number.isFinite(sp) ? sp : null;
  if (d.formule === 'speed2') return Number.isFinite(sp) ? sp * 2 : null;
  const n = parseInt(String(d.bedrag ?? '').replace(/[^0-9-]/g, ''), 10);
  return Number.isFinite(n) ? n : null;
}
export const bewegingTekst = (d) =>
  d.formule === 'speed'  ? 'gelijk aan je Speed'
: d.formule === 'speed2' ? 'twee keer je Speed'
: (d.bedrag ? `${d.bedrag} ft` : '');
export const HARNASSEN = ['Light', 'Medium', 'Heavy', 'Shields'];

// **Waarin je weaponproficiency krijgt.** Dit stond als `_WAPEN_KEUZE` in
// render-vaardigheden.js, met zeven wapennamen erin die met de hand getikt
// waren — precies de fout die de gereedschapslijst al had gemaakt ("negen
// namen, en Cook's Utensils stond er niet bij"). De categorieën staan vooraan,
// want dat is wat een feature meestal geeft; de losse namen erachter voor het
// geval het om één wapen gaat (College of Swords geeft "the scimitar").
//
// Hij staat hier en niet daar omdat er inmiddels drie vragers zijn: het veld
// bij de benefit *Proficiency*, de Option-rij *Weapon*, en `keuzeOpties` op de
// server. De namen komen uit `bronnen/srd-items.json` — een wapennaam is een
// naam, geen tekst, dus die mag gewoon mee.
export const WAPEN_GROEPEN = ['Simple Weapons', 'Martial Weapons',
  'Simple Melee Weapons', 'Simple Ranged Weapons',
  'Martial Melee Weapons', 'Martial Ranged Weapons',
  'Firearms', 'Improvised Weapons'];
export const WAPENS = ['Battleaxe', 'Blowgun', 'Club', 'Dagger', 'Dart', 'Flail',
  'Glaive', 'Greataxe', 'Greatclub', 'Greatsword', 'Halberd', 'Hand Crossbow',
  'Handaxe', 'Heavy Crossbow', 'Javelin', 'Lance', 'Light Crossbow',
  'Light Hammer', 'Longbow', 'Longsword', 'Mace', 'Maul', 'Morningstar',
  'Musket', 'Net', 'Pike', 'Pistol', 'Quarterstaff', 'Rapier', 'Scimitar',
  'Shortbow', 'Shortsword', 'Sickle', 'Sling', 'Spear', 'Trident', 'War Pick',
  'Warhammer', 'Whip'];
export const WAPEN_PROFS = [...WAPEN_GROEPEN, ...WAPENS];

export const AB_NAAM = { str: 'Strength', dex: 'Dexterity', con: 'Constitution',
                         int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export const PROF_WAT = { skill: 'Skill', tool: 'Tool', weapon: 'Weapon', armor: 'Armor' };

// **Hoe een openstaande keuze heet, in één lijst.** Dit stond drie keer:
// `_SLOT_WOORD` in app.js (de herinnering na een level-up), `_SOORT_WOORD` in
// render-progressie.js (de kop boven een keuzeslot) en een naamloos lijstje in
// personage-maken.js. Ze waren al uit elkaar gelopen — de een kende `vrij`,
// de ander `feat` en `ability` — en ze stonden alle drie in het Nederlands,
// tegen de afspraak in dat een PHB-term Engels blijft.
//
// Het meervoud staat erbij in plaats van een `+ 's'` achter het woord: dat gaf
// "variants" waar "vormen" hoort, en het is precies het soort fout dat je pas
// ziet als een feature er twee tegelijk geeft. Wat géén PHB-term is (een vorm,
// een vrije keuze) blijft gewoon Nederlands.
export const KEUZE_WOORD = {
  skill:    ['Skill',        'Skills'],
  tool:     ['Tool',         'Tools'],
  language: ['Language',     'Languages'],
  spell:    ['Spell',        'Spells'],
  feat:     ['Feat',         'Feats'],
  ability:  ['Ability Score','Ability Scores'],
  schade:   ['Damage type',  'Damage types'],
  // Twee soorten proficiency die er niet in stonden. Een harnas kies je per
  // categorie ("Medium armor"), een wapen allebei — een categorie of één naam.
  armor:    ['Armor',        'Armor'],
  weapon:   ['Weapon',       'Weapons'],
  variant:  ['vorm',         'vormen'],
  vrij:     ['keuze',        'keuzes'],
};
// Eén of meer. Een onbekende soort heet gewoon "keuze" — nooit de kale sleutel,
// want dan leest een speler `castability` op zijn blad.
export const keuzeWoord = (soort, aantal = 1) =>
  (KEUZE_WOORD[soort] || KEUZE_WOORD.vrij)[Number(aantal) > 1 ? 1 : 0];
// Hoe een vakje op het blad heet. Bij een lijstveld is dát het label — "Fire
// — → Fire" las als een fout; "Resistances — → Fire" zegt wat er gebeurt.
export const VELDLABEL = {
  resistances: 'Resistances', languages: 'Talen', senses: 'Senses',
  toolProfs: 'Tools', weaponProfs: 'Weapons', armorProfs: 'Armor',
  extraSpeeds: 'Beweging', speed: 'Snelheid',
};

// Heeft dit deel een voorwaarde? Dan blijft het van het blad af.
export const isVoorwaardelijk = (d) => !!String(d?.mits || '').trim();

// **Landt dit soort benefit in een vakje op het blad?** Let op het verschil
// met "staat het in het voorstel": dát is nee zodra je het al hebt. Dit zegt
// alleen waar zo'n benefit thuishoort, en dat verandert niet met je stand —
// anders leest "expertise in Stealth" als "komt bij je kenmerken" op het
// moment dat je die expertise net gekregen hebt.
// Een advantage **tegen jou** is geen voordeel en hoort dus niet als zodanig
// op je blad; hij komt bij je kenmerken te staan, net als een voorwaardelijke.
export const landtOpBlad = (d) =>
  !isVoorwaardelijk(d) && !!(BLADVELD[d?.soort] || (() => null))(d || {});

export function deelTekst(d) {
  const mits = isVoorwaardelijk(d) ? ` — ${String(d.mits).trim()}` : '';
  const plus = (n) => (Number(n) >= 0 ? `+${Number(n)}` : String(n));
  switch (d?.soort) {
    case 'ability':     return `${AB_NAAM[d.ab] || d.ab} ${plus(d.bedrag ?? 1)}${mits}`;
    case 'proficiency': return `proficiency met ${d.naam || PROF_WAT[d.wat] || '?'}${mits}`;
    case 'expertise':   return `expertise in ${d.naam || '?'}${mits}`;
    case 'taal':        return `de taal ${d.naam || '?'}${mits}`;
    case 'snelheid':    return `${plus(d.bedrag ?? 0)} ft Speed${mits}`;
    case 'beweging':    return `${d.wat || 'Speed'}${bewegingTekst(d) ? ` ${bewegingTekst(d)}` : ''}${mits}`;
    case 'zintuig':     return `${d.naam || 'Sense'}${d.bereik ? ` ${d.bereik} ft` : ''}${mits}`;
    case 'resistance':  return `resistance tegen ${d.schade || '?'}${mits}`;
    // **Niet alles waar je immuun voor bent is schade.** Autognome ·
    // Mechanical Nature geeft "immunity to disease", en dat werd "immunity
    // voor Disease damage" — ziekte is geen schadesoort. Het woord komt er
    // alleen bij als het er een ís; de dertien van de PHB staan in
    // SCHADESOORTEN. (Opgevallen zodra een dichte benefitrij zijn eigen zin
    // ging tonen — dat is precies waar die voor is.)
    case 'immunity': {
      const soort = String(d.schade || '').trim();
      if (!soort) return `immunity${mits}`;
      const isSchade = SCHADESOORTEN.some(x => x.toLowerCase() === soort.toLowerCase());
      return `immunity voor ${soort}${isSchade ? ' damage' : ''}${mits}`;
    }
    case 'conditie':    return `immunity voor de ${d.naam || '?'} condition${mits}`;
    // "advantage op Dexterity saving throws" maar "advantage op attack rolls
    // tegen ondoden": waar het tweede deel staat hangt ervan af wát het is.
    // Een **naam** (Dexterity, Stealth) is een bijvoeglijk woord en gaat
    // ervóór; een **bepaling** (tegen Poisoned, om te klimmen) gaat erachter.
    // Het verschil is te zien aan de hoofdletter: D&D schrijft zijn abilities
    // en skills met een hoofdletter, een bepaling begint met een klein woord.
    // Zo hoeft er geen tweede veld bij om hetzelfde te vragen.
    case 'advantage': {
      const wat = String(d.naam || '').trim();
      // **Maakt niet uit** laat de worpsoort weg: "advantage om in slaap te
      // vallen", niet "advantage op D20 Tests om in slaap te vallen". Zonder
      // bijzonderheid blijft er niets over om op te schrijven, en dan is het
      // wél D20 Tests — dát is de enige lezing die klopt.
      // Voor wie, als het niet jezelf is. Achteraan en vóór de voorwaarde:
      // "advantage op attack rolls voor jou en je party, while Raging".
      const wie = ADV_WIE_ZIN[String(d.wie || '')] ? ` ${ADV_WIE_ZIN[String(d.wie)]}` : '';
      if (d.waarop === 'alles') return wat ? `advantage ${wat}${wie}${mits}` : `advantage op D20 Tests${wie}${mits}`;
      const waarop = ADV_ZIN[d.waarop] || 'D20 Tests';
      if (!wat) return `advantage op ${waarop}${wie}${mits}`;
      const bepaling = wat[0] === wat[0].toLowerCase();
      return `advantage op ${bepaling ? `${waarop} ${wat}` : `${wat} ${waarop}`}${wie}${mits}`;
    }
    // **Een HP-verhoging is vaak per level.** Van de vier teksten die hem
    // noemen is er één een vast bedrag (Boon of Fortitude +40) en zijn de
    // andere drie per level: Tough "twice your character level", Dwarven
    // Toughness "+1, and +1 again whenever you gain a level", Draconic
    // Resilience "+3, and +1 whenever you gain another Sorcerer level".
    case 'hp': {
      const vast = getal(d.bedrag);
      const perL = getal(d.perLevel);
      const delen = [vast ? `${plus(vast)} HP` : '', perL ? `${plus(perL)} HP per level` : ''];
      return `${delen.filter(Boolean).join(' en ') || '+0 HP'}${mits}`;
    }
    // **Wat de DM erbij zette hoort in de zin.** Een spreuk-benefit draagt
    // sinds kort ook waarmee je hem cast en wat ervoor geldt (één keer per
    // Long Rest zonder slot, zonder Material component); zonder dit stond er
    // alleen "de spreuk Misty Step" en was de rest onzichtbaar voor de speler.
    case 'spreuk': {
      const bij = [castTekst(d.cast), ...voorwaardenTekst(d.voorwaarden)].filter(Boolean);
      return `de spreuk ${d.naam || '?'}${bij.length ? ` — ${bij.join(', ')}` : ''}${mits}`;
    }
    case 'bron':        return `${d.naam || 'een bron'} (${usesTekst(d)}${
                              (d.formule === 'keuze' ? TERUG_KIES : TERUG_KORT)[d.terug]
                                ? `, ${(d.formule === 'keuze' ? TERUG_KIES : TERUG_KORT)[d.terug]}` : ''})${mits}`;
    // Een totaal, geen verhoging — zie de toelichting bij de soort hierboven.
    case 'attunement':  return `attunement tot ${getal(d.bedrag) ?? '?'} magische voorwerpen${mits}`;
    // "1d6 Fire damage", of zonder soort gewoon "1d6" — want 26 van de 229
    // zijn genezing en niet elke worp is schade.
    case 'oproep':      return Array.isArray(d.vormen) && d.vormen.length > 1
      ? `roept een wezen op, naar keuze: ${d.vormen.slice(0, -1).join(', ')} of ${d.vormen[d.vormen.length - 1]}${mits}`
      : `roept ${d.naam || '?'} op${d.aantal > 1 ? ` (${d.aantal}×)` : ''}${mits}`;
    case 'lichaam': {
      const o = _LICHAAM(String(d.wat || ''));
      if (!o) return `lichaam${mits}`;
      const n = Number(d.bedrag);
      return o.getal && Number.isFinite(n) && n > 0
        ? `${o.zin} ${n} ${o.eenheid}${mits}`
        : `${o.zin}${mits}`;
    }
    case 'worp':        return `${worpTekst(d)}${mits}`;
    default:            return `${String(d?.tekst || '')}${mits}`;
  }
}
export const geeftTekst = (lijst) => (lijst || []).map(deelTekst).join(' · ');

// ── Wat zou dit met het blad doen? ─────────────────────────────────────────
// **Voorrekenen, niet toepassen.** De app zegt wat er zou moeten veranderen en
// waaróm; wat er daadwerkelijk op het blad komt beslist de DM. Zelfde regel als
// bij een missiebeloning en een winkelprijs.
//
// Alles met een `mits` valt af: dat hoort bij het kenmerk, niet bij een vakje.
const getal = (x) => { const n = parseInt(x, 10); return Number.isFinite(n) ? n : null; };
const lijstUit = (s) => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const heeftAl = (s, naam) => lijstUit(s).some(x => x.toLowerCase() === String(naam).toLowerCase());

/**
 * @param geeft    de lijst van de feature
 * @param profiel  het spelersblad (`playerProfiles[id]`)
 * @param herkomst wie dit geeft, voor de regel erbij ("Alert, level 4")
 * @returns `{ voorstel: [{veld, label, van, naar, waarom}], bijKenmerk: [tekst] }`
 */
// **Een ability score gaat niet boven de 20.** Dat staat in de tekst van elke
// ASI ("This feat can't increase an ability score above 20") en het is geen
// smaak van deze campagne maar de regel — dus hoeft de DM het nergens in te
// vullen. De uitzondering is net zo'n regel: een **Epic Boon** gaat tot 30
// ("increase... to a maximum of 30"), en dat weet de app aan de categorie van
// de feat. Vandaar `abMax` als meegegeven grens en niet als veld in het
// formulier: een invulvakje dat bij 247 van de 247 feats hetzelfde getal
// bevat, is een invulvakje te veel.
//
// En hij **blokkeert niet**: de regel komt gewoon in het voorstel, met de
// grens erin verwerkt en een noot die zegt waarom er minder bijkomt dan je
// zou denken. Zit je al op het maximum, dan valt hij bij je kenmerken — daar
// is niets aan je blad te veranderen.
export function voorstelVoorBlad(geeft, profiel = {}, herkomst = '', { abMax = 20 } = {}) {
  const voorstel = [], bijKenmerk = [], tellers = [], spreuken = [];
  for (const d of (geeft || [])) {
    if (isVoorwaardelijk(d)) { bijKenmerk.push(deelTekst(d)); continue; }
    // **Een teller wordt een rij bolletjes op je blad.** Die machinerie bestond
    // al (`playerTrackers`) maar stond los: je maakte hem met de hand aan en
    // niets wist waar hij vandaan kwam. Een feat die zegt hoeveel uses hij
    // geeft en wanneer ze terugkomen, zegt daarmee precies wat zo'n rij nodig
    // heeft — dus stellen we hem voor, net als een verandering op je blad.
    // Het aantal wordt hier uitgerekend tegen dít blad: "je Proficiency Bonus"
    // is op level 9 een 4.
    if (d.soort === 'bron') {
      const opties = d.formule === 'keuze' ? optiesUit(d) : [];
      tellers.push({ naam: d.naam || 'Uses', max: usesUit(d, profiel), terug: d.terug || '',
                     ...(opties.length ? { opties } : {}),
                     bron: herkomst, waarom: deelTekst(d) });
      continue;
    }
    // **Een spreuk hoort in je boek.** Hij stond bij de kenmerken als zin, en
    // daarmee moest je hem met de hand toevoegen — als speler zelfs via een
    // verzoek aan de DM, terwijl je feature hem je gewoon geeft. Net als een
    // teller is dit geen vakje maar wel iets wat de app kan zetten.
    if (d.soort === 'spreuk' && d.naam) {
      spreuken.push({ naam: d.naam, bron: herkomst, cast: d.cast || '',
                      voorwaarden: Array.isArray(d.voorwaarden) ? d.voorwaarden : [],
                      waarom: deelTekst(d) });
      continue;
    }
    const veld = (BLADVELD[d.soort] || (() => null))(d);
    if (!veld) { bijKenmerk.push(deelTekst(d)); continue; }
    const waarom = herkomst ? `${deelTekst(d)} — ${herkomst}` : deelTekst(d);

    if (d.soort === 'ability') {
      const nu = getal(profiel[veld]);
      if (nu === null) { bijKenmerk.push(deelTekst(d)); continue; }
      // De grens staat op de regel zelf als hij afwijkt; anders geldt wat de
      // soort feat zegt (20, en 30 bij een Epic Boon).
      const eigen = getal(d.max);
      const grens = (eigen !== null && eigen > 0) ? eigen : abMax;
      const wens = nu + (getal(d.bedrag) ?? 1);
      const naar = Math.min(wens, grens);
      if (naar <= nu) { bijKenmerk.push(`${deelTekst(d)} — je zit al op ${grens}`); continue; }
      voorstel.push({ veld, label: AB_NAAM[d.ab] || d.ab, van: nu, naar, waarom,
                      ...(wens > grens ? { noot: `niet hoger dan ${grens}` } : {}) });
      continue;
    }
    if (d.soort === 'snelheid') {
      const nu = getal(profiel.speed);
      if (nu === null) { bijKenmerk.push(deelTekst(d)); continue; }
      voorstel.push({ veld, label: 'Snelheid', van: profiel.speed,
                      naar: `${nu + (getal(d.bedrag) ?? 0)} ft`, waarom });
      continue;
    }
    // De rest is een lijst in een tekstveld. Wat er al staat blijft staan —
    // dubbel toevoegen is precies wat je bij een tweede bewerking krijgt.
    const naam = d.soort === 'resistance' ? d.schade
               : d.soort === 'zintuig'    ? [d.naam, d.bereik ? `${d.bereik} ft` : ''].filter(Boolean).join(' ')
               // Op het blad hoort een getal te staan, geen formule: "Climb 30 ft".
               // Kennen we de snelheid niet, dan komt hij bij de kenmerken terecht
               // (hieronder, want `naam` blijft dan leeg).
               : d.soort === 'beweging'   ? (() => {
                   const ft = bewegingUit(d, profiel);
                   return ft === null ? '' : `${d.wat || 'Speed'} ${ft} ft`;
                 })()
               : d.naam;
    if (!naam) { bijKenmerk.push(deelTekst(d)); continue; }
    // `skillProfs` is geen tekst maar een object {skill: 'prof'|'expert'}.
    if (veld === 'skillProfs') {
      let bak = {};
      try { bak = typeof profiel.skillProfs === 'string' ? JSON.parse(profiel.skillProfs || '{}') : (profiel.skillProfs || {}); }
      catch { bak = {}; }
      const sleutel = String(naam).toLowerCase();
      const nu = bak[sleutel] || '';
      const naar = d.soort === 'expertise' ? 'expert' : 'prof';
      if (nu === naar || (nu === 'expert' && naar === 'prof')) continue;   // al minstens dit
      voorstel.push({ veld, sleutel, label: naam, van: nu || '—', naar, waarom });
      continue;
    }
    if (heeftAl(profiel[veld], naam)) continue;
    voorstel.push({ veld, label: VELDLABEL[veld] || veld, van: profiel[veld] || '—',
                    naar: [profiel[veld], naam].filter(Boolean).join(', '), waarom });
  }
  return { voorstel, bijKenmerk, tellers, spreuken };
}
