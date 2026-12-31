/**
 * render-vaardigheden.js — Archief-tab "Heldenboek": waar een personage uit bestaat.
 *
 * Class features, subclass features, species traits, feats, epic boons en
 * backgrounds, doorzoekbaar als bibliotheek. De progressie-tab toont dezelfde
 * dingen, maar alleen langs de tijdlijn van één personage: je ziet er pas iets
 * als jouw level het ontsluit. Juist bij het kíézen (welke feat neem ik op 4?)
 * wil je ze alle zestig naast elkaar — vandaar deze tab.
 *
 * Zelfde machinerie als de spreukenbibliotheek: dezelfde drie zoekbakken
 * (naam / korte velden / tekst), een permanent open filterbalk en `.entity-card`
 * als kaartje. De teksten komen uit `naslagBron()` in render-progressie.js, dus
 * er is één plek die weet waar een beschrijving vandaan komt: eerst wat de DM
 * zelf schreef, dan de SRD, en anders een verwijzing naar buiten.
 */

import { api } from './api.js?v=336';
// De kop is die van het archief; de rij, het kompas en de indeling zijn van de naslag.
import * as kb from './kaartenbak.js?v=3';
import * as nb from './naslag.js?v=2';
import { optieKaarten } from './klassekeuzes.js?v=1';
import * as SC from './spellcasting.js?v=1';
import { naslagBron } from './render-progressie.js?v=178';
// De condities staan op één plek, en dat is dit bestand — zie de kop daar.
import { CONDITIONS, COND_ICON, condGroep, isEigenConditie, isAangepasteConditie } from './conditions.js?v=8';
// Eén renderer voor elk statblok in de app — zie render-statblock.js.
import { renderStatblock } from './render-statblock.js?v=10';
import { GEEFT_SOORTEN, TAGS, tagsVan, tagIcoon, tagLabel, TERUG_OPTIES, ADVANTAGE_WAAROP, ADVANTAGE_WIE, ACTIE_SOORTEN, USES_FORMULES, usesTekst, deelTekst as geeftDeelTekst, geeftTekst, voorstelVoorBlad,
         SKILLS, SCHADESOORTEN, ZINTUIGEN, BEWEGING, BEWEGING_FORMULES, HARNASSEN,
         WAPEN_PROFS, WORP_WAT, worpWatVan, worpWatIcoon, worpGroepen, LICHAAM_WAT, keuzeWoord,
         worpTrappen, worpTekst, worpenUitTekst, worpFormule, WORP_PLUS,
         SPREUK_VOORWAARDEN, voorwaardenTekst, watIcoon, actieWatLijst, actiesVan, actieTitel,
         landtOpBlad, isVoorwaardelijk } from './geeft.js?v=62';
import { eisenUit, eisenStand, groepStand, groepTekst, eisenTekst, kennisVan,
         EIS_SOORTEN, AB_NAAM, stilAlsGehaald, isHerhaalbaar, TRAINING } from './eisen.js?v=10';

const esc  = s => window.app?.esc?.(s) ?? String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// In een inline handler (`onclick="f('…')"`) decodeert de browser eerst het
// attribuut en voert dan de JavaScript uit: `esc()` alleen laat een apostrof
// de string sluiten. Eerst JS-escapen, dan HTML. Zie scripts/onclick-escapen.js.
const escArg = s => esc(typeof s === 'string' ? s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') : s);
// Hetzelfde, maar ook veilig tússen enkele quotes in een onclick. Een naam met
// een apostrof — "Giant's Power" — sloot daar de JS-string af en dan deed de
// klik niets: precies de kaartjes die een DM zelf bedenkt, want de meegeleverde
// namen hebben er zelden een. Op de paar plekken waar het al goed ging stond
// deze replace met de hand; nu staat hij op één plek.
// **Alleen in een handler, nooit in een gewoon attribuut.** Daar zet hij een
// backslash in de wáárde: `data-sleutel="Tinker\'s Magic"`. De tegel heette
// dan anders dan de sleutel die `naar()` opzoekt, `querySelector` gaf niets
// terug en de knoppen onder het kaartje deden niets — zonder foutmelding, want
// die functie stapt netjes uit op `if (!el) return`. Zo werd het gemeld
// (30 dec 2026), op precies de twee namen met een apostrof. In een attribuut
// hoort `esc()`.
const escA = s => esc(s).replace(/'/g, "\\'");
const icon = (...a) => window.icon(...a);
const isDM = () => !!window.app?.isDM?.();

// De zes soorten, elk met een eigen kleur en icoon — dezelfde rol als de
// scholen bij de spreuken: de indeling waarin je zoekt.
const SOORTEN = {
  class:      { label: 'Class',     icon: 'sword',          c1: '#4a1000', c2: '#a03810' },
  subclass:   { label: 'Subclass',  icon: 'star',           c1: '#200c4e', c2: '#5a2e8a' },
  species:    { label: 'Species',   icon: 'user',           c1: '#0a3020', c2: '#1a6a50' },
  // Een variant is voor een species wat een subclass voor een class is: een
  // Tiefling is een Infernal, een Elf is een Drow. Eigen soort, want
  // "subclass" op een speciekaartje zou niet kloppen — en hij erft de groene
  // familiekleur van species, want hij hoort daar.
  variant:    { label: 'Variant',   icon: 'sparkle',        c1: '#0a3020', c2: '#2a8a60' },
  feat:       { label: 'Feat',      icon: 'zap',            c1: '#0c2248', c2: '#1e4a8a' },
  boon:       { label: 'Epic Boon', icon: 'sparkles',       c1: '#301800', c2: '#7a4a08' },
  background: { label: 'Background',icon: 'scroll-text',    c1: '#4a082e', c2: '#962058' },
  // **Waaruit een class je laat kiezen**, los van je levels: Blood Curses,
  // en straks Eldritch Invocations, Metamagic, Maneuvers, Infusions. Ze
  // stonden nergens — de feature die ze geeft wél, en dan zegt *Blood
  // Maledict* dat je een curse kiest zonder te zeggen welke er zijn.
  //
  // **Een eigen soort, en niet `keuze`.** Die naam is verbrand: er was eerder
  // een laag die van elke optie van een subclass-feature een kaartje maakte
  // (maneuvers, totems, Starry Forms), en die is verworpen omdat zo'n optie
  // geen kaartje is — zij staan in de tekst van hun feature. Hier gaat het om
  // iets anders: een lijst die **nergens** staat. Ze krijgen hun eigen rij
  // onder de features met de naam van de lijst erboven, zodat je ziet dat het
  // een ander soort ding is; dat kopje is het onderscheid, en verder zien ze
  // eruit als elk kaartje — je moet er een plaat aan kunnen hangen.
  keuzeoptie: { label: 'Option',    icon: 'clipboard-list', c1: '#3a2410', c2: '#8a5a18' },
  // **Condities zijn drie soorten, niet één.** Dat onderscheid bestond al — in
  // de kleur van het icoon in `conditions.js` — maar nergens als lijst. Door
  // er drie soorten van te maken krijgt de deur Conditions zijn chips gratis
  // ("Condition 19 · Situatie 8 · Lopend effect 13") en kleurt elke groep
  // zoals hij op een token kleurt. Elk kaartje houdt daarnaast zijn eigen
  // kleur en icoon uit die ene bron.
  conditie:   { label: 'Condition', icon: 'shield-half',    c1: '#3a0e0e', c2: '#8a2a2a' },
  // **Engels, zoals elke andere D&D-term hier.** De filterbalk stond half in
  // het Nederlands ("Condition · Situatie · Lopend effect"), en dat las als
  // drie dingen uit drie verschillende werelden. Een Condition is een
  // PHB-term; de andere twee zijn het soort ding ernaast, en die horen dan in
  // dezelfde taal te staan.
  situatie:   { label: 'Situational', icon: 'mouse-pointer-2', c1: '#0e2438', c2: '#2a5a7a' },
  klassestaat:{ label: 'Class Effect', icon: 'sparkle',    c1: '#302000', c2: '#8a6a10' },
  // **Een beest is geen vaardigheid, maar wel iets wat een speler krijgt.** Een
  // Druid wordt er een, een Ranger krijgt er een als metgezel, en een Wizard
  // roept er een op. Tot nu toe stond die lijst alleen binnen de Wild
  // Shape-kiezer: je kon kiezen, maar niet eerst lezen wat je dan wordt.
  // Een metgezel is geen beest maar hij wijst er wel naar: wat je krijgt is
  // een naam plus een rij gedaantes, en elk van die gedaantes is een wezen.
  // Een maneuver, een totem, een Starry Form: een keuze binnen een subclass.
  // Hij hoort bij de feats omdat het dezelfde vraag is — wat kan ik kiezen? —
  // en de Fighting Styles zijn in de 2024-PHB zelfs letterlijk feats geworden.
  keuze:      { label: 'Keuze',     icon: 'swords',         c1: '#2a0c18', c2: '#8a3050' },
};
// Een icoon per class en per species. De soort bepaalt de kleur van het
// kaartje (dat is waar het filter op staat), het icoon zegt wáárvan het is —
// een Barbarian-feature hoort er anders uit te zien dan een Wizard-feature.
// Alles komt uit de bestaande sprite; er is niets bij getekend.
const KLASSE_ICOON = {
  Barbarian: 'hand-fist',  Bard: 'music',        Cleric: 'church',
  Druid: 'tree-pine',      Fighter: 'swords',    Monk: 'hand',
  Paladin: 'shield-plus',  Ranger: 'bow-arrow',  Rogue: 'stiletto',
  Sorcerer: 'flame',       Warlock: 'eye',       Wizard: 'book-open',
  Artificer: 'hammer',     'Blood Hunter': 'droplet',
};
// Waar een class zijn werk mee doet. Dat staat in geen tabel, maar het is wel
// hoe er over classes gepraat wordt — en het lost op dat elke zelfverzonnen
// class een zwaard kreeg: de app kan geen icoon hebben voor een naam die ze
// nog nooit zag, maar wel voor "dit is een caster".
const AARD = {
  martial: { label: 'Martial',     icoon: 'swords' },
  half:    { label: 'Half-Caster', icoon: 'zap' },
  caster:  { label: 'Full Caster', icoon: 'sparkles' },
};
// Een icoon per species — alle achtenvijftig, elk een eigen.
//
// Er stonden er dertien; de rest viel terug op `user`, en dan zie je in de
// tegelrij één poppetje naast vijfenveertig andere poppetjes. Het icoon is hier
// juist het enige dat de tegels van elkaar onderscheidt: de kleur zegt
// "species" en de naam staat eronder in kleine letters.
//
// Gekozen op wát het volk ís, niet op wat het kan — een Githyanki krijgt het
// astrale atoom en niet een zwaard, want `sword` betekent in deze app al
// *class*. Datzelfde gold voor `star` (favoriet), `link` (koppeling) en
// `potion` (itemtype); die staan hier dus niet.
const SPECIES_ICOON = {
  // De oorsprongen uit de Player's Handbook
  Human: 'user',              Elf: 'sparkle',             Dwarf: 'pickaxe',
  Halfling: 'house',          Dragonborn: 'flame',        Gnome: 'flask-conical',
  Orc: 'shield-half',         Tiefling: 'ghost',          Goliath: 'mountain',
  Aasimar: 'sparkles',        Aarakocra: 'wind',          Tabaxi: 'paw-print',
  'Half-Elf': 'users',        'Half-Orc': 'biceps-flexed',
  // Dier en halfdier
  Leonin: 'lion',             Lupin: 'wolf-howl',         Harengon: 'rabbit',
  Owlin: 'barn-owl',          Tortle: 'turtle',           Loxodon: 'elephant',
  Minotaur: 'bull',           Centaur: 'horse-head',      'Yuan-ti': 'worm',
  Lizardfolk: 'gecko',        Giff: 'snout',              Kenku: 'raven',
  // Goblinoïden en wat daarbij hoort
  Goblin: 'rat',              Hobgoblin: 'flag',          Bugbear: 'bear-head',
  Kobold: 'egg',              Verdan: 'flower-2',
  // Onder de grond
  'Deep Gnome': 'gem',        Duergar: 'hard-hat',
  // Fey
  Fairy: 'wand-sparkles',     Eladrin: 'leaf',
  Satyr: 'wine',              Firbolg: 'trees',           Hexblood: 'wand',           'Shadar-kai': 'cloud-moon',
  // Elementair en de elementen
  Genasi: 'tornado',          Duskling: 'sunset',
  // Water
  Triton: 'waves-vertical',   'Sea Elf': 'fish-symbol',
  // Uit de Astral Sea (Spelljammer) en van Lorwyn
  'Astral Elf': 'orbit',      Autognome: 'cog',           Hadozee: 'gorilla',
  Plasmoid: 'droplets',       'Thri-kreen': 'bug',        // Van gedaante wisselen
  Changeling: 'scan-face',    Shifter: 'moon-star',
  // Geest en gedachte
  Githyanki: 'atom',          Githzerai: 'infinity',      Kalashtar: 'brain-circuit',
  Vedalken: 'glasses',
  // Gemaakt, herrezen, gekruist
  Warforged: 'bot',           Reborn: 'bandage',          'Simic Hybrid': 'dna',
  Dhampir: 'droplet',         Khoravar: 'users-round',
};
// Het icoon van een class: het zijne als we hem kennen, anders dat van zijn
// aard, en pas als ook die ontbreekt het zwaard. Vijf plekken vroegen hier
// hetzelfde en deden het alle vijf zelf.
function _klasseIcoon(naam, terugval = 'sword') {
  return KLASSE_ICOON[naam] || AARD[_basisVan(naam).aard]?.icoon || terugval;
}

// Het icoon van één regel: klasse of species als we die kennen, anders het
// icoon van de soort.
function _itemIcoon(it) {
  // Een conditie draagt zijn eigen icoon mee uit `conditions.js`; dat is
  // hetzelfde teken als op zijn token in het gevecht.
  if (it.icoon) return it.icoon;
  if (it.soort === 'class' || it.soort === 'subclass') return _klasseIcoon(it.bron, SOORTEN[it.soort].icon);
  if (it.soort === 'species' || it.soort === 'variant') return SPECIES_ICOON[it.bron] || SOORTEN[it.soort].icon;
  return SOORTEN[it.soort]?.icon || 'hexagon';
}

// Zelfde drie woorden als bij de spreuken: het is een aantekening van de DM,
// geen mechaniek — maar wel de enige plek waar staat wat overgeschreven is uit
// andermans boek en dus niet mee de deur uit mag.
const HERKOMST = [
  { value: '',             label: '— niet ingevuld —' },
  { value: 'zelfbedacht',  label: 'Zelf verzonnen' },
  { value: 'aangepast',    label: 'Aangepast uit ander materiaal' },
  { value: 'overgenomen',  label: 'Overgenomen uit ander materiaal' },
];

// Waar een conditie "vandaan komt": zijn groep. Eén plek, zodat de deur, de
// chips en de bronregel hetzelfde woord gebruiken.
const _COND_BRON = { conditie: 'Conditions', situatie: 'Situaties', klasse: 'Van een feature of spreuk' };

// ── Wat roept het op? ───────────────────────────────────────────────────────
// De deur **Familiars** stopte twee vragen in één la. Hij heette Familiars —
// "wat loopt er met me mee" — maar zijn ruggengraat was **CR**, en dat is de
// Wild Shape-vraag: "wat kan ik wórden". Daardoor las het filter als een
// willekeurig onderscheid (Beasts tegenover Metgezellen) terwijl die
// metgezellen zélf familiars zijn. Zie `docs/voorstel-familiars.md`.
//

const SOORT_VOLGORDE = ['class', 'subclass', 'species', 'variant', 'feat', 'boon', 'background',
  'conditie', 'situatie', 'klassestaat', 'keuzeoptie'];

// **Welke kaartjes niet uit de progressie komen.** Een conditie staat in
// `conditions.js`, een beest en een metgezel in `bronnen/`, een maneuver in
// `lib/klassekrachten.js` — allemaal code of meegeleverde data, dus de
// feature-editor kan er niet bij. Wat de DM er zelf aan hangt (een plaat, zijn
// eigen woorden) gaat naar één bak: `meta.naslagkaarten['<soort>:<naam>']`.
// Zie de route `PUT /meta/naslagkaart`.
// `keuzeoptie` hoort hier: de namen komen uit `bronnen/klassekeuzes.json` en
// hun tekst staat in een boek, maar een DM wil er zijn eigen plaat en zijn
// eigen omschrijving aan hangen. Dat is precies waar een naslagkaart voor is —
// de bron blijft de bron, wat de campagne schrijft wint bij het tónen.
const _EIGEN_BAK = new Set(['conditie', 'situatie', 'klassestaat', 'keuzeoptie']);
// **De sleutel hangt aan de naam uit de bron, niet aan die van de DM.**
// Hernoemt hij een familiar, dan houdt `it.naam` zijn eigen naam en bewaart
// `it.bronNaam` waar het kaartje vandaan komt. Zou de sleutel meeverhuizen,
// dan raakt het kaartje bij het openen zijn eigen overschrijving kwijt (de
// editor zoekt onder de nieuwe naam en vindt niets) en zou een plaat onder
// een tweede sleutel belanden. Dat gebeurde bij het bouwen allebei.
const _bakSleutel = (it) => (it && _EIGEN_BAK.has(it.soort) ? `${it.soort}:${it.bronNaam || it.naam}` : '');
// En de naam waarmee je de server aanspreekt is diezelfde bronnaam.
const _bakNaam = (it) => String(it?.bronNaam || it?.naam || '');

let _all        = null;   // null = nog niet geladen
let _bron       = null;   // wat naslagBron() teruggaf (srdDesc, md, …)
let _container  = null;
// `sub` is de subklasse waarop je bent ingezoomd; `bron` de klasse, het volk of
// de achtergrond erboven. Samen vormen ze de keten die de band bovenaan toont.
let _filters    = { q: '', soort: null, oproep: null, bron: null, sub: null, level: null, tags: [] };
let _bronnen    = [];     // klassen, soorten en backgrounds die er zijn
let _levelsOpen = false;  // staat de levelrij uitgeklapt?
// Staat de tekenkiezer open? Eigen stand, want `_filterBar()` wordt bij elke
// filterwijziging opnieuw getekend — een kale `<details>` zou dan bij het
// eerste vinkje dichtklappen. Zelfde reden als bij `_levelsOpen`.
let _tekensOpen = false;

// ── Laden ─────────────────────────────────────────────────────────
// Eén platte lijst: elk item weet zijn soort, waar het bij hoort en op welk
// level het komt. Dat is alles wat het kaartje, het filter en het zoeken nodig
// hebben; de detailweergave haalt de tekst pas op als je erop klikt.
// Zoeken in de vaardighedenbibliotheek, voor wie er alleen iets uit wil halen.
// Gebouwd voor de kenmerk-zoeker op het spelerstabblad: die haalde zijn lijst
// **live op bij dnd5eapi.co** — een externe host in het pad van een speler
// midden in een sessie, en de editie van 2014. Precies wat we bij de monsters al
// hadden weggehaald. Nu komt hij uit dezelfde bron als de tijdlijn en deze
// bibliotheek, dus: offline, 2024, en met dezelfde namen en teksten.
//
// `eigen` (klasse, subklasse, volk, background) zet wat bij jóu hoort bovenaan —
// een Wizard die "ac" typt hoort niet eerst Action Surge te zien.
// ════════════════════════════════════════════════════════════════════════════
//  DE TEKST VAN ÉÉN FEATURE, UIT HET HELDENBOEK
// ════════════════════════════════════════════════════════════════════════════
// Wat bij een speler onder Features staat is de **neerslag** van het
// heldenboek, niet een tweede bron. Tot nu toe werd de tekst bij een level-up
// één keer overgeschreven naar het spelersblad; paste de DM hem daarna aan in
// het heldenboek, dan bleef de speler de oude lezen. Twee keer dezelfde tekst,
// en ze liepen uit elkaar.
//
// Deze functie zoekt hem op het moment van lezen op. `meta` is de regel die al
// bij het kenmerk staat ("Barbarian · Lv. 3", "Path of the Berserker · Lv. 3"):
// daarmee kiezen we de juiste als twee klassen een feature met dezelfde naam
// hebben — Extra Attack staat bij vijf klassen.
//
// Geen treffer? Dan geeft hij null terug en valt de aanroeper terug op wat er
// bij de speler was opgeslagen. Niemand verliest tekst doordat een feature
// hernoemd of weggehaald is.
export async function heldenboekTekst(naam, meta = '') {
  const n = String(naam || '').trim();
  if (!n) return null;
  let treffers = [];
  try { treffers = await zoekVaardigheden(n, {}, 12); } catch { return null; }
  const gelijk = treffers.filter(t => String(t.naam || '').toLowerCase() === n.toLowerCase());
  if (!gelijk.length) return null;

  // "Barbarian · Lv. 3" → de brokken waarop we mogen matchen.
  const delen = String(meta || '').split('·').map(d => d.trim()).filter(Boolean);
  const lvl   = (delen.map(d => /^Lv\.\s*(\d+)$/.exec(d)).find(Boolean) || [])[1];
  const herkomst = delen.filter(d => !/^Lv\.\s*\d+$/.test(d)).map(d => d.toLowerCase());

  const past = (t) => {
    if (lvl && String(t.level || '') !== String(lvl)) return false;
    if (!herkomst.length) return true;
    return herkomst.some(h => String(t.bron || '').toLowerCase() === h
                           || String(t.sub || '').toLowerCase() === h);
  };
  const raak = gelijk.find(past) || gelijk.find(t => !lvl || String(t.level || '') === String(lvl)) || gelijk[0];
  return raak?.desc ? raak.desc : null;
}

export async function zoekVaardigheden(query, eigen = {}, limiet = 12) {
  const alles = await _load();
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const norm = t => String(t || '').trim().toLowerCase();
  const mijn = new Set([eigen.klasse, eigen.multiKlasse, eigen.species, eigen.background].filter(Boolean).map(norm));
  const mijnSub = new Set([eigen.subclass, eigen.multiSubclass, eigen.originVariant].filter(Boolean).map(norm));

  return alles
    .filter(it => norm(it.naam).includes(q))
    .map(it => {
      // Van jou als de klasse/het volk klopt; een subklasse alleen als jij die
      // subklasse hebt — anders is "Channel Divinity: Sacred Weapon" van jou
      // zodra je Cleric bent, terwijl dat een Paladin-feature is.
      const vanMij = (it.soort === 'subclass' || it.soort === 'variant')
        ? mijnSub.has(norm(it.sub))
        : (it.soort === 'feat' || it.soort === 'boon') ? false : mijn.has(norm(it.bron));
      return { ...it, vanMij };
    })
    .sort((a, b) => (b.vanMij - a.vanMij) || a.naam.localeCompare(b.naam))
    .slice(0, limiet);
}

// ── Wanneer verandert deze feature nog? ─────────────────────────────────────
// Veel features staan één keer in de progressie en groeien daarna mee: "the
// die becomes a d8 at 5th level", "You gain this feature again at Fighter
// levels 6, 8, and 12". Dat staat alleen in de lopende tekst, dus niets in de
// app weet het — terwijl het precies is wat je op het kaartje wilt zien.
//
// Dit leest die levels uit de tekst. **Alleen de twee vormen die niet anders
// te lezen zijn**, want een spreuklevel is ook een level:
//
//   "at 5th level", "at 6th, 10th, and 14th level"   (de druk van 2014)
//   "Fighter levels 6, 8, and 12", "character level 5" (de druk van 2024)
//
// Wat een **spreukslot of een spreuklevel** is valt eruit: "level 1 spells",
// "a level 6 Warlock Spell", "slots you have of 2nd level or higher". Die
// laatste kostte een ronde — Wind Caller kreeg er een 2 van.
const _GROEI_ORD   = /\b(\d{1,2})(?:st|nd|rd|th)(?:\s*,\s*\d{1,2}(?:st|nd|rd|th))*(?:\s*,?\s*(?:and|or)\s+\d{1,2}(?:st|nd|rd|th))?[-\s]level\b/gi;
const _GROEI_REEKS = /\b(?:[A-Z][a-z]+(?:\s[A-Z][a-z]+)?|character)\s+levels?\s+(\d{1,2}(?:\s*,\s*\d{1,2})*(?:\s*,?\s*and\s+\d{1,2})?)\b/g;
// En de derde: "starting at level 17", "The die becomes a d8 at level 5". Het
// voorzetsel **at** doet hier het werk — een spreuk staat er altijd anders bij
// ("spells *of* levels 1 and 2", "a level 6 Warlock Spell"). In de 1158
// teksten van Grisburgh komt deze vorm 24 keer voor en geen enkele keer over
// een spreuk.
const _GROEI_AT    = /\bat\s+level\s+(\d{1,2})\b/gi;
const _GROEI_SPREUK = /^\s*(?:or (?:higher|lower)|(?:[a-z]+\s+)?(?:spell|slot|cantrip))/i;

function _groeiUitTekst(tekst, eigenLevel) {
  const t = String(tekst || '');
  if (!t) return [];
  const nrs = new Set();
  const pak = (re, groep) => {
    for (const m of t.matchAll(re)) {
      // Wat erachter staat beslist of dit over spreuken gaat.
      if (_GROEI_SPREUK.test(t.slice(m.index + m[0].length))) continue;
      for (const n of (groep ? m[groep] : m[0]).match(/\d{1,2}/g) || []) nrs.add(Number(n));
    }
  };
  pak(_GROEI_ORD, 0);
  pak(_GROEI_REEKS, 1);
  pak(_GROEI_AT, 1);
  return [...nrs].filter(n => n > Number(eigenLevel || 0) && n <= 20).sort((a, b) => a - b);
}

// **Eén kaartje per feature, met al zijn levels erop.** Ability Score
// Improvement staat vijf keer onder de Fighter — zo staat het in de brontekst,
// en zo hoort het in de tijdlijn te staan, want op 4, 8, 12, 14 én 16 krijg je
// echt iets. In het Heldenboek is het vijf keer hetzelfde antwoord op dezelfde
// vraag. Dus: in de progressie blijven het vijf regels, hier wordt het één
// kaartje met vijf pillen.
//
// **Geen tekst kwijt.** De laagste trede draagt meestal de volledige tekst
// ("You gain this feature again at Barbarian levels 8, 12, and 16" — precies
// wat de pillen nu zeggen), maar niet altijd: het Mystic Arcanum van de
// Warlock geeft op 11 een level 6-spreuk en op 13 een level 7. Wat afwijkt
// gaat mee als `extra` en staat in het venster onder de beschrijving, met zijn
// level ervoor. Samenvoegen mag nooit iets laten verdwijnen — dat is in dit
// bestand al twee keer misgegaan.
const _kaleTekst = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ')
  .replace(/[^a-z0-9 ]/g, '').trim();

function _voegLevelsSamen(lijst) {
  const bak = new Map();
  for (const it of lijst) {
    if (!['class', 'subclass', 'species', 'variant'].includes(it.soort)) continue;
    const k = `${it.soort}|${it.bron}|${it.sub || ''}|${it.naam.toLowerCase()}`;
    if (!bak.has(k)) bak.set(k, []);
    bak.get(k).push(it);
  }
  for (const groep of bak.values()) {
    // Eén regel: dan is wat er in de tekst staat het enige wat we weten.
    // Staat hij er meerdere keren in, dan zijn díé levels het antwoord — de
    // tekst van de Fighter noemt ook een 6 die in deze campagne niet als regel
    // bestaat, en dan wint wat de DM heeft ingevoerd.
    if (groep.length < 2) { groep[0].groei = _groeiUitTekst(groep[0].desc, groep[0].level); continue; }
    groep.sort((a, b) => (a.level || 0) - (b.level || 0));
    const [eerste, ...rest] = groep;
    eerste.levels = groep.map(x => x.level);
    const basis = _kaleTekst(eerste.desc);
    eerste.extra = rest
      .filter(x => x.desc && _kaleTekst(x.desc) !== basis && !basis.includes(_kaleTekst(x.desc)))
      .map(x => ({ level: x.level, desc: x.desc }));
    for (const x of rest) x._samengevoegd = true;
  }
  // Pas achteraf weghalen: hierboven wordt er nog doorheen gelopen.
  for (let i = lijst.length - 1; i >= 0; i--) if (lijst[i]._samengevoegd) lijst.splice(i, 1);
}

async function _load() {
  if (_all) return _all;
  _bron = await naslagBron();
  // Hoe elke class en subclass cast. Hoort bij de progressie, dus hij wordt met haar ververst.
  try { _castData = await api.get('/spellcasting'); } catch { _castData = null; }
  // **Hier ophalen en niet in `_klasseExtra()`.** De lus die er kaartjes van
  // maakt staat verderop in déze functie, en `_klasseExtra()` is een andere —
  // die draait los. De eerste versie zette `_klassekeuzes` daar, en dan draaide
  // de lus met een lege lijst: de bron kwam netjes binnen (gemeten: 12 opties)
  // en er stond geen enkele curse in het raster. Geen foutmelding, want een
  // lege lijst is een geldige lijst.
  if (!_klassekeuzes.length) {
    try {
      const d = await api.get('/bron/klassekeuzes');
      _klassekeuzes = Array.isArray(d?.lijsten) ? d.lijsten : [];
    } catch { _klassekeuzes = []; }
    try {
      const d = await api.get('/bron/srd-invocaties');
      _invocatieTekst = Object.fromEntries((d?.opties || []).map(o => [o.naam, (o.vraagt ? `*Prerequisite: ${o.vraagt}*\n\n` : '') + o.desc
        + '\n\n*Tekst uit de SRD 5.2, Wizards of the Coast, CC BY 4.0.*']));
    } catch { _invocatieTekst = {}; }
  }
  const prog = _bron.prog || {};
  const uit  = [];
  // **De subclass hoort in de sleutel.** Hij stond er niet in, en daardoor
  // droeg de Bonus Proficiency van het Death Domain dezelfde sleutel als die
  // van het Nature Domain — allebei `subclass|Cleric|3|Bonus Proficiency`. De
  // ontdubbeling hieronder gooide de tweede dan weg, en zo "laadde" een
  // feature die gewoon in de campagne stond niet. Datzelfde gold voor Extra
  // Attack en Bonus Proficiencies bij de Bard-colleges en voor Domain Spells
  // bij elk domein.
  const zet = (o) => { uit.push({ ...o, key: `${o.soort}|${o.bron}|${o.sub || ''}|${o.level}|${o.naam}` }); };

  // **Zes bouwers, dezelfde velden.** Ze staan los omdat de progressie zijn
  // features op zes plekken bewaart, maar wat eraf komt hoort gelijk te zijn —
  // en dat liep uiteen: `geeft` werd alleen op de feat- en de boonregel
  // overgenomen. Een class feature bewaarde zijn benefits dus netjes op de
  // server (gemeten: Tinker's Magic had zijn spreuk én zijn teller) en kreeg ze
  // bij het inlezen niet terug: de editor hertekende ze als leeg en het kaartje
  // liet ze niet zien — "ik heb het opgeslagen en daarna is het verdwenen".
  // De volgende opslagbeurt zou ze pas écht weggooien, want de editor leest
  // zijn rijen uit de DOM en stuurt dan een lege lijst. Erger dan verliezen:
  // je ziet er niets van. Zelfde halve verhuizing als in de route zelf,
  // één laag eromheen.
  //
  // **"Komt er een veld bij, zet het op alle zes" hielp niet.** Dat stond hier
  // als afspraak, en vijf velden stonden er alsnog maar op twee: `geeftSpreuk`,
  // `eisen`, `vereist`, `vereistLevel`, `sluitAan` en `categorie` kwamen alleen
  // op de feat- en de boonregel terug. Zo werd *Alchemist Spells* gemeld — de
  // spells uit zijn tabel sloeg je op, en bij het heropenen was de lijst leeg;
  // de opslagbeurt daarna wiste hem ook op de server. Dezelfde fout als bij
  // `geeft`, één veld verderop, en met dezelfde afspraak eroverheen. Daarom is
  // het nu geen afspraak meer maar één functie: `_featureVelden(f)`. Een nieuw
  // veld kan er niet meer bij één bouwer vergeten worden, want er is er maar
  // één. Bewaakt door `tests/vaardigheden-benefits.test.js`.
  const _featureVelden = (f) => ({
    naam: f.name, desc: f.desc || '', img: f.img || '', imgFocus: f.imgFocus || '',
    herkomst: f.herkomst || '', bronTekst: f.bron || '', keuze: f.keuze || null,
    sluitAan: f.sluitAan || [], vereist: f.vereist || '', vereistLevel: f.vereistLevel || 0,
    eisen: f.eisen || [], geeft: f.geeft || [], geeftSpreuk: f.geeftSpreuk || [],
    categorie: f.categorie || '',
    // Deze drie alleen als ze er zijn: een leeg vinkje, een afgeleide actierij
    // en een niet-gezette *herhaalbaar* betekenen "volg de tekst", en dat is
    // iets anders dan een lege keuze van de DM. `herhaalbaar` is bovendien een
    // boolean waarvan `false` een échte keuze is — met `|| false` zou
    // "niet gezet" stilzwijgend "nee" worden, en dan overschrijft de eerste
    // opslagbeurt de afleiding uit de tekst.
    ...(Array.isArray(f.acties) ? { acties: f.acties } : {}),
    ...(Array.isArray(f.tags) ? { tags: f.tags } : {}),
    ...(f.elkLevel ? { elkLevel: true } : {}),
    ...(typeof f.herhaalbaar === 'boolean' ? { herhaalbaar: f.herhaalbaar } : {}),
  });

  for (const [klasse, data] of Object.entries(prog.classes || {})) {
    for (const [lvl, fs] of Object.entries(data.levels || {})) {
      for (const f of (fs || [])) zet({ soort: 'class', bron: klasse, level: Number(lvl), ..._featureVelden(f) });
    }
    for (const [sub, sdata] of Object.entries(data.subclasses || {})) {
      for (const [lvl, fs] of Object.entries(sdata.levels || {})) {
        for (const f of (fs || [])) zet({ soort: 'subclass', bron: klasse, sub, level: Number(lvl), ..._featureVelden(f) });
      }
    }
  }
  for (const [soort, data] of Object.entries(prog.species || {})) {
    for (const [lvl, fs] of Object.entries(data.levels || {})) {
      for (const f of (fs || [])) zet({ soort: 'species', bron: soort, level: Number(lvl), ..._featureVelden(f) });
    }
    // En wat onder een variant hangt — net als de features van een subclass.
    for (const [variant, vdata] of Object.entries(data.varianten || {})) {
      for (const [lvl, fs] of Object.entries(vdata.levels || {})) {
        for (const f of (fs || [])) zet({ soort: 'variant', bron: soort, sub: variant, level: Number(lvl), ..._featureVelden(f) });
      }
    }
  }
  _voegLevelsSamen(uit);
  for (const f of (_bron.feats?.general || [])) zet({ soort: 'feat', bron: 'Feats',      level: 0, ..._featureVelden(f) });
  for (const f of (_bron.feats?.epic    || [])) zet({ soort: 'boon', bron: 'Epic Boons', level: 0, ..._featureVelden(f) });
  // Een background is één ding met vijf onderdelen (Ability Scores, Feat,
  // Skill Proficiencies, Tool Proficiency, Equipment). Als losse kaartjes krijg
  // je zestien keer "Ability Scores" in de lijst; als één kaartje per background
  // zoek je waar je op zoekt — de naam van de achtergrond.
  for (const [bg, data] of Object.entries(_bron.backgrounds || {})) {
    const delen = Object.values(data.levels || {}).flat().filter(Boolean);
    if (!delen.length) continue;
    // Wat er op het kaartje staat is zijn **verhaal**, niet zijn mechaniek:
    // "Ability Scores. Intelligence, Wisdom, Charisma Feat. Magic Initiate…"
    // is wat eronder al in rijtjes staat, en als aanprijzing zegt het niets.
    // Heeft hij geen eigen beschrijving, dan pas de onderdelen.
    const verhaal = String(data.desc || '').trim();
    // Staat die er niet — en bij de zestien meegeleverde backgrounds staat hij
    // er niet, want dat is tekst uit het boek — dan het kortste dat een
    // background van een ander onderscheidt: zijn skills en zijn feat. Niet de
    // hele opsomming: die staat op het kaartje al in rijtjes eronder.
    const deel = (n) => delen.find(d => String(d.name || '').toLowerCase() === n)?.desc || '';
    const kort = [deel('skill proficiencies'), deel('feat')].filter(Boolean).join(' · ');
    zet({
      soort: 'background', bron: 'Backgrounds', level: 0, naam: bg,
      desc: verhaal || kort,
    });
  }

  // ── Wat elders staat, ook als kaartje ──────────────────────────────────
  // Een class of subclass die de app niet meebrengt heeft hier geen features,
  // en dan stond er een leeg raster: de Artificer leek een class zonder
  // features, terwijl zijn twaalf namen bekend zijn. Ze horen gewoon in de
  // lijst, met alleen hun naam — net als een feature waarvan de tekst niet
  // overgenomen mag worden. Klikken opent hetzelfde venster als bij de rest,
  // met de weg naar het boek erin.
  //
  // Ze zien er verder niet anders uit dan de rest. Dat was wel zo (een
  // gestippeld randje, een vagere plaat), maar het kaartje zégt al dat de
  // beschrijving er niet staat en draagt een knop *Naslag* — twee signalen
  // zijn genoeg, een derde maakt er alleen een kaartje van dat er kapot uitziet.
  //
  // Per náám, niet per houder: wat de campagne zelf heeft wint, de rest blijft
  // als wegwijzer staan. Zie `_eldersAanvulling`.
  const uitVoorraad = (soort, bron, sub, naam, houder) => {
    for (const f of _eldersAanvulling(soort, naam, houder, bron)) {
      zet({ soort, bron, ...(sub ? { sub } : {}), level: f.level, naam: f.naam,
            // Waaruit? Uit het boek van zijn moeder. Dat is precies waar deze
            // wegwijzer naar wijst, en het stond er leeg.
            desc: '', img: '', imgFocus: '', herkomst: 'overgenomen',
            bronTekst: String(houder?.boek || ''),
            // **Dit kaartje staat niet in de campagne.** Het is een naam uit
            // `bronnen/features-elders.json` — meegeleverde broncode, geen
            // data van deze DM. Je kunt er dus wél iets eigens aan hangen (dan
            // komt hij alsnog in de progressie terecht) maar hem niet
            // verwijderen, en de knop die dat beloofde gaf een kale
            // "Verwijderen mislukt: Niet gevonden". Zo werd het gemeld.
            elders: true });
    }
  };
  for (const [klasse, data] of Object.entries(prog.classes || {})) {
    uitVoorraad('class', klasse, null, klasse, data);
    for (const [sub, sdata] of Object.entries(data.subclasses || {})) {
      uitVoorraad('subclass', klasse, sub, sub, sdata);
    }
  }
  for (const [volk, data] of Object.entries(prog.species || {})) {
    uitVoorraad('species', volk, null, volk, data);
    for (const [variant, vdata] of Object.entries(data.varianten || {})) {
      uitVoorraad('variant', volk, variant, variant, vdata);
    }
  }

  // ── Zegeningen en gunsten staan hier niet meer ─────────────────────────
  // Ze kwamen van het andere eind binnen: kaartjes uit de campagne in plaats
  // van regels uit de progressie. Dat was al een aanwijzing. Het Heldenboek
  // gaat over wat je **kiest** — je class, je species, je background, je
  // feats — en een zegening van een god of een gunst van een factie kies je
  // niet, die krijg je. Ze staan weer waar ze horen: bij de voorwerpen, met
  // een eigen deur in het Archief (*Zegeningen & Gunsten*) die het filter
  // voor je zet. Zelfde kaartjes, zelfde editor, één plek.


  // ── Keuzelijsten van een subclass: geen eigen kaartjes ───────────────────
  // **Ze stonden hier als los kaartje per optie** — Bear, Eagle en Wolf van
  // *Rage of the Wilds*, de drie Starry Forms, de twintig maneuvers van een
  // Battle Master: 26 kaartjes. Het argument was goed (je kon er een kiezen
  // maar nergens lezen wát je kunt kiezen), de uitwerking niet, en de DM wees
  // aan waarom: het is niet consequent. *Armor Model* van een Armorer laat je
  // precies zo kiezen tussen Dreadnaught, Guardian en Infiltrator, en die
  // staan níét als drie kaartjes in het Heldenboek — ze staan in de tekst van
  // de feature zelf, waar ze horen. Zo doen alle andere keuzes het ook.
  //
  // Er gaat niets verloren: de opties staan in `lib/klassekrachten.js` op de
  // actie waarmee je ze gebruikt (en zo komen ze in het keuzelijstje op het
  // spelerstabblad), en wát ze doen staat in de tekst van hun feature. Ook de
  // DM raakt niets kwijt — nagemeten: geen van deze 26 kaartjes had een plaat
  // of een eigen aantekening in `meta.naslagkaarten`.
  //
  // De soort `keuze` is daarmee weg: hij werd alleen hier gemaakt en is geen
  // soort die je zelf kunt aanmaken (`_VAARDIG_SOORTEN` op de server kent hem
  // niet). Vandaar dat hij ook uit `SOORT_VOLGORDE`, `_EIGEN_BAK` en de deur
  // *Classes* is gehaald in plaats van als lege bak te blijven staan.

  // ── Conditions ──
  // Veertig toestanden waar een personage in kan staan. Ze stonden alleen in de
  // picker van de DM en op een token, nooit als lijst — terwijl "wat betekent
  // Restrained ook alweer?" precies de vraag is die aan tafel valt. Breed
  // opgevat, want juist het brede deel staat nergens anders bij elkaar: naast
  // de condities uit het boek ook de situaties (Dodging, Hidden, Cover) en wat
  // een feature of spreuk op je laat lopen (Raging, Wild Shape, Twilight
  // Sanctuary, Steady Aim).
  //
  // **Ze komen uit `conditions.js`, de enige lijst die de app ervan heeft** —
  // dezelfde die het canvas, het spelerstabblad en de picker lezen. De groep
  // komt daar ook uit (`condGroep`, afgeleid uit de kleur), dus er is hier geen
  // tweede indeling die kan verlopen.
  // ── Waaruit een class laat kiezen ────────────────────────────────────────
  // Blood Curses nu; Eldritch Invocations, Metamagic, Maneuvers en Infusions
  // hebben hetzelfde gat en passen in dezelfde bron. **Alleen de namen** komen
  // mee — Blood Hunter is materiaal van Matt Mercer en geen SRD, dus hun tekst
  // staat in een boek en niet hier; het kaartje verwijst erheen. Hangt de DM
  // er in zijn eigen campagne een plaat of een omschrijving aan, dan staat dát
  // in `meta.naslagkaarten` en wint het bij het tónen (zie `_EIGEN_BAK`).
  //
  // Ze dragen hun lijstnaam als `sectie`, zodat het raster er een kop boven
  // zet: dát kopje is het onderscheid met een gewone feature, en verder zijn
  // het gewone kaartjes — je moet er een plaat aan kunnen hangen.
  //
  // **Een subclass heeft er net zo goed een**: de Arcane Shots van een Arcane
  // Archer, de Maneuvers van een Battle Master. Die dragen `sub` en liggen pas
  // in het raster als je die subclass aanvinkt. Welke kaartjes het zijn en waar
  // hun tekst vandaan komt staat in `klassekeuzes.js`.
  //
  // **En wat de campagne er zelf bij verzon** hoort in `meta.klassekeuzes`,
  // zelfde afspraak als bij de condities. Hij draagt `eigenKeuze`, want hij mag
  // weg; een meegeleverde niet, die kun je alleen overschrijven.
  optieKaarten({
    lijsten: _klassekeuzes, eigen: window.app?.state?.meta?.klassekeuzes || [],
    prog, teksten: _invocatieTekst,
  }).forEach((o, i) => zet({
    soort: 'keuzeoptie', img: '', imgFocus: '', ...o, optieNr: i,
  }));

  for (const c of CONDITIONS) {
    const groep = condGroep(c.id);
    const [ico, kleur] = COND_ICON[c.id] || ['circle-dashed', '#7a6040'];
    zet({
      soort: groep === 'situatie' ? 'situatie' : groep === 'klasse' ? 'klassestaat' : 'conditie',
      bron: _COND_BRON[groep], level: 0, naam: c.label, desc: c.desc || '',
      img: '', imgFocus: '', icoon: ico, kleur, condId: c.id,
      // Wat de campagne zelf verzon mag ook weg; wat de app meebrengt alleen
      // bijgeschaafd worden — allebei via `meta.condities`.
      eigenConditie: isEigenConditie(c.id),
      condAangepast: isAangepasteConditie(c.id),
    });
  }

  // Een background noemt een feat ("Feat. Magic Initiate (Cleric)"), en die
  // staat hier gewoon als kaartje. Dus schrijven we hem als [[verwijzing]],
  // net als een wikilink in een kaartje-tekst — het detailvenster maakt er een
  // knop van. De haakjes erachter ("(Cleric)") horen bij de background, niet
  // bij de naam van de feat.
  const featNamen = new Set(uit.filter(x => x.soort === 'feat' || x.soort === 'boon').map(x => x.naam));
  for (const it of uit) {
    if (it.soort !== 'background') continue;
    it.desc = it.desc.replace(/(\*\*Feat\.\*\*\s*)([^(\n]+?)(\s*\([^)]*\))?$/gm, (heel, kop, naam, rest) => {
      const schoon = naam.trim();
      return featNamen.has(schoon) ? `${kop}[[${schoon}]]${rest || ''}` : heel;
    });
  }

  // Dezelfde feature staat bij een multiklasse-campagne soms twee keer; de
  // eerste wint, maar een gelijknamige feature van een ándere klasse of
  // subclass blijft staan (Wizards Spellcasting is niet die van de Cleric, en
  // de Bonus Proficiency van het Death Domain niet die van het Nature Domain).
  const gezien = new Set();
  _all = uit.filter(x => { if (gezien.has(x.key)) return false; gezien.add(x.key); return true; });

  // De plaat en de eigen aantekening die de DM aan zo'n kaartje hing. Ze gaan
  // op `img` en `desc` staan, dus kaartje, tegel, venster en het zoeken hoeven
  // er niets van te weten — en de terugvalketen van het beeld werkt gewoon.
  const eigen = window.app?.state?.meta?.naslagkaarten || {};
  for (const it of _all) {
    const e = eigen[_bakSleutel(it)];
    if (!e) continue;
    if (e.beeld) { it.img = e.beeld; it.imgFocus = e.focus || ''; }
    if (e.tekst) { it.desc = e.tekst; it.eigenTekst = true; }
    // De tekens en de actiekost die de DM aan dit kaartje hing. Ze gaan op
    // dezelfde velden staan als bij een feature, dus de tegel, de merkenstrook
    // en het tekenfilter hoeven er niets van te weten.
    if (Array.isArray(e.tags) && e.tags.length) it.tags = [...e.tags];
    if (Array.isArray(e.acties)) it.acties = e.acties.map(a => ({ ...a, wat: [...(a.wat || [])] }));
    // **Sleutelen aan een familiar mag hier.** Dit is het naslagwerk van wat
    // je kunt oproepen, en de DM wil er zijn eigen wereld van maken: een
    // Familiar die in Grisburgh een Veenkat is, een Greater Steed die ook een
    // eland kan zijn. Zelfde patroon als bij een spreuk (`spells.json →
    // eigen[index]`): de bron blijft de bron, wat de DM schrijft staat in de
    // campagne en wint bij het tónen. Zo komen latere verbeteringen aan de
    // meegeleverde lijst gewoon binnen zolang hij niets eigens zette.
    //
    // Let op de volgorde: de sleutel is `metgezel:<bronnaam>`, en die is
    // hierboven al opgezocht. Pas daarná mag de naam veranderen — anders is
    // het kaartje zijn eigen overschrijving kwijt zodra je hem hernoemt.
    if (e.eigenNaam && e.eigenNaam !== it.naam) { it.bronNaam = it.naam; it.naam = e.eigenNaam; }
  }
  _bronnen = [...new Set(_all.map(x => x.bron))].sort();
  return _all;
}

// De tekst zoals hij getoond wordt: eerst wat de campagne zelf schreef, dan de
// SRD. Blijft het leeg, dan mág de tekst hier niet staan — dan verwijzen we.
const _schoonTekst = t => String(t ?? '').replace(/([a-z])-\s+([a-z])/g, '$1$2');
function _tekst(it) {
  return _schoonTekst(it.desc || _bron?.srdDesc?.(it.naam, it.soort === 'subclass' ? it.sub : it.bron) || _bron?.srdDesc?.(it.naam) || '');
}

// ── Zoeken ────────────────────────────────────────────────────────
// Zelfde drie bakken en dezelfde scores als bij de spreuken en de kaartjes:
// een treffer in de naam telt zwaarder dan een in de beschrijving.
function _hooibergen(it) {
  if (!it._h) {
    it._h = {
      name: (it.naam || '').toLowerCase(),
      meta: [it.bron, it.sub, SOORTEN[it.soort]?.label, _toontLevel(it.soort, it.level) ? `level ${it.level}` : ''].filter(Boolean).join(' ').toLowerCase(),
      rest: _tekst(it).toLowerCase(),
    };
  }
  return it._h;
}

function _score(it, tokens) {
  const h = _hooibergen(it);
  let totaal = 0;
  for (const t of tokens) {
    let best = 0;
    if (h.name === t) best = 1000;
    else if (h.name.startsWith(t)) best = 600;
    else if (new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(h.name)) best = 400;
    else if (t.length >= 2 && h.name.includes(t)) best = 250;
    else if (t.length >= 2 && h.meta.includes(t)) best = 120;
    else if (t.length >= 3 && h.rest.includes(t)) best = 60;
    if (best === 0) return -1;
    totaal += best;
  }
  return totaal;
}

// `zonderTags` laat het tekenfilter buiten beschouwing. Dat is wat de
// tekenkiezer zelf nodig heeft: zou hij zijn opties uit de **gefilterde** lijst
// tellen, dan verdwijnen ze door hun eigen keuze en kun je het filter niet meer
// uitzetten. Dezelfde fout stond al eens bij de bronchips.
function _filtered(opties = {}) {
  const tokens = window._searchTokens?.(_filters.q) || [];
  const scores = new Map();
  const lijst = (_all || []).filter(it => {
    if (tokens.length) {
      const sc = _score(it, tokens);
      if (sc < 0) return false;
      scores.set(it.key, sc);
    }
    // De open deur knipt het raster af, ook als je zoekt: de andere tabbladen
    // zeggen zelf hoeveel zij vonden. Op het overzicht zoek je in alles.
    if (_deur) {
      const d = _DEUR(_deur);
      if (d && !d.soorten.includes(it.soort)) return false;
    }
    if (_filters.soort && it.soort !== _filters.soort) return false;
    if (_filters.oproep && it.oproep !== _filters.oproep) return false;
    // Alle backgrounds staan onder dezelfde bron ("Backgrounds"); wat ze van
    // elkaar onderscheidt is hun naam. Op `bron` filteren gaf daar dus nul
    // regels terwijl het kaartje er wél stond.
    if (_filters.bron) {
      const sleutel = it.soort === 'background' ? it.naam : it.bron;
      if (sleutel !== _filters.bron) return false;
    }
    // Op een subklasse ingezoomd: haar eigen features én die van de klasse
    // eromheen. Een Battle Master is een Fighter die iets extra's heeft, niet
    // iets anders — alleen de subklassefeatures tonen liegt over wat je kunt.
    // Aangevinkte subclasses tellen erbij op: de features van de class zelf
    // blijven staan, en elke aangevinkte subclass legt de zijne erbovenop. Niets
    // aangevinkt betekent alleen de class — niet "alle subclasses door elkaar",
    // want dat is precies de brij waar dit tabblad vanaf moest.
    // **Maar zoeken zet ook dit opzij**, net als de deur hierboven. Deze regel
    // hoort bij het bláderen: binnen een class zie je zijn features plus die
    // van wat je aanvinkt. Zolang hij ook tijdens een zoekopdracht gold, was
    // een subclass-feature onvindbaar tenzij je toevallig die ene subclass
    // had aangevinkt — en features die *alleen* onder subclasses bestaan
    // waren dus nooit te vinden. "Tools of the Trade" (vijf Artificer-
    // subclasses) gaf nul treffers, "Bonus Proficiencies" (zeven subclasses)
    // gaf alleen een class-feature wiens tekst toevallig meematchte.
    if (!tokens.length && it.sub && !_subAan.has(it.sub)) return false;
    if (_filters.level !== null && !(it.levels || [it.level]).some(l => Number(l) === Number(_filters.level))) return false;
    // **Tekens: meerdere aangevinkt betekent *of*, niet *en*.** Gemeten over de
    // campagne: 681 van de 1148 features met een teken dragen er precies één,
    // dus elke *en*-combinatie is bijna leeg — Fly+Swim+Climb+Jump ("alles over
    // beweging", precies de combinatie die je wílt maken) geeft met *of* 61
    // features en met *en* nul.
    if (!opties.zonderTags && _filters.tags.length
      && !tagsVan(it).some(v => _filters.tags.includes(v))) return false;
    return true;
  });
  // Zolang je zoekt is relevantie de volgorde; daarna soort → bron → level → naam.
  if (tokens.length) return lijst.sort((a, b) => (scores.get(b.key) || 0) - (scores.get(a.key) || 0));
  if (_nbWijze()) return nb.schik(_nbWijze(), lijst, _NB_H);
  // **Level eerst.** Dit sorteerde op soort, en dus stonden alle features van
  // de class op een rij en die van de aangevinkte subclass er onderaan achter.
  // Dat is de verkeerde vraag: aan tafel wil je weten wat je op level 6 krijgt,
  // niet of iets uit de class of de subclass komt. Nu lopen ze door elkaar in
  // de volgorde waarin je ze krijgt, en zegt het kaartje zelf waar het vandaan
  // komt.
  //
  // **Beasts & metgezellen staan alfabetisch.** Daar betekent een level niets
  // (een Wolf heeft er geen) en een honderdtal namen zoek je op de letter;
  // waar iets vandaan komt staat als penning op de tegel.
  // **Per sectie**: eerst de class zelf, dan elke subclass onder zijn eigen
  // kop, en binnen een sectie gewoon op level. De volgorde van de subclasses
  // volgt de kolom ernaast (alfabetisch), zodat twee schermen hetzelfde zeggen.
  // Elke keuzelijst blijft bij elkaar: zonder dit liepen vier lijsten Eldritch
  // Invocations op level door elkaar en kwam hun kop telkens terug.
  const eerste = new Map();
  for (const x of lijst) if (x.soort === 'keuzeoptie') eerste.set(_sectieVan(x), Math.min(x.optieNr, eerste.get(_sectieVan(x)) ?? Infinity));
  const lijstNr = (x) => (x.soort === 'keuzeoptie' ? eerste.get(_sectieVan(x)) : -1);
  if (_volgorde === 'sectie' && _volgordeKeuzeZinvol()) {
    const orde = ['', ...[..._subAan].sort((a, b) => a.localeCompare(b, 'nl'))];
    // De opties van een subclass staan direct onder haar eigen features, die
    // van de class zelf helemaal onderaan.
    const idx = (it) => {
      const i = orde.indexOf(it.soort === 'keuzeoptie' ? (it.sub || null) : _sectieVan(it));
      return i < 0 ? orde.length : i + (it.soort === 'keuzeoptie' ? 0.5 : 0);
    };
    return lijst.sort((a, b) =>
      idx(a) - idx(b) || lijstNr(a) - lijstNr(b) ||
      (a.level || 0) - (b.level || 0) ||
      SOORT_VOLGORDE.indexOf(a.soort) - SOORT_VOLGORDE.indexOf(b.soort) ||
      a.naam.localeCompare(b.naam));
  }
  // Level 0 (een feat, een Epic Boon) heeft geen plek in die ladder en gaat
  // daarom vooraan; binnen hetzelfde level houden we de oude volgorde aan.
  //
  // **Een keuzeoptie staat altijd onderaan**, ongeacht zijn level. Hij hoort
  // niet in de ladder van "wat krijg je wanneer" — je kiest hem, en de lijst
  // waaruit je kiest hoort ónder de features te staan met een eigen kop. Zo
  // werd het ook gevraagd. Zonder deze regel zou een curse met prerequisite 15
  // tussen de features van level 15 belanden.
  const optie = (x) => (x.soort === 'keuzeoptie' ? 1 : 0);
  return lijst.sort((a, b) =>
    optie(a) - optie(b) || lijstNr(a) - lijstNr(b) ||
    (a.level || 0) - (b.level || 0) ||
    SOORT_VOLGORDE.indexOf(a.soort) - SOORT_VOLGORDE.indexOf(b.soort) ||
    a.bron.localeCompare(b.bron) || a.naam.localeCompare(b.naam));
}

// Waar iets bij hoort. Bij een feat, een Epic Boon of een background zegt de
// bron hetzelfde als de soort ("Feat · Feats") — dan laten we hem weg.
const _EIGEN_BRON = new Set(['Feats', 'Epic Boons', 'Backgrounds',
  'Conditions', 'Situaties', 'Van een feature of spreuk']);
// Een trait van een species is strikt genomen niet iets wat je op level 1
// krijgt — je bént een Dragonborn, Darkvision hoort erbij vanaf het moment dat
// het personage bestaat. Die 1 stond hier daarom even niet.
//
// **Hij staat er weer**, en om een goede reden: een kaartje draagt sinds kort
// ook de levels waarop een trait verándert. Zonder de 1 leest het Blessing of
// the Raven Queen als een losse open pil "3", en dan is niet te zien of je hem
// op 3 krijgt of dat er op 3 iets aan verandert. De gevulde 1 ernaast maakt
// dat verschil zichtbaar. Een beetje overbodig tegenover een beetje
// onleesbaar, en dan wint leesbaar.
function _toontLevel(soort, level) {
  return (Number(level) || 0) > 0;
}

function _bronRegel(it) {
  if (it.sub) return `${it.sub} · ${it.bron}`;
  return _EIGEN_BRON.has(it.bron) ? '' : it.bron;
}

// ── Kaartje ───────────────────────────────────────────────────────
// De eigen kleur van een subclass, als de DM er een koos. Hij kleurt zowel het
// kaartje van de subclass als zijn features — anders zie je aan tafel niet
// welke regel bij welke hoort zodra je er twee naast elkaar legt.
// De eigen kleur van de subclass of variant waar dit kaartje onder hangt, zodat
// je aan tafel in één oogopslag ziet wat van de Berserker is en wat van de
// Zealot — juist als je er twee hebt aangevinkt.
//
// **Hij keek alleen in `classes[...].subclasses`.** De tweede laag van een
// species kwam later: een trait van een subspecies kreeg dus de standaardkleur
// van de soort, terwijl zijn kaartje en zijn rij in de kolom de kleur van de
// variant dragen. Via `_houderVan`, die het verschil kent.
// **Een feat is niet één ding.** Een Origin-feat krijg je van je background,
// een General kies je bij een Ability Score Improvement, een Fighting Style
// hoort bij een wapen. Dat stond alleen als woordje in de ondertitel, dus in
// een raster van 220 blauwe kaartjes zag je het verschil niet.
// Kleuren uit dezelfde familie, niet zes losse tinten: het blijven feats, en
// een regenboog zou dat verbergen in plaats van ordenen. Wat geen soort heeft
// (in Grisburgh 166 van de 220) houdt het gewone featblauw.
const _FEAT_KLEUR = {
  'Origin':         { c1: '#06303a', c2: '#157a8e' },
  'General':        { c1: '#0c2248', c2: '#1e4a8a' },
  'Fighting Style': { c1: '#1c2630', c2: '#4e6a80' },
  'Epic Boon':      { c1: '#301800', c2: '#7a4a08' },
  'Dark Gift':      { c1: '#2a0a2e', c2: '#6a1a5a' },
  'Dragonmark':     { c1: '#3a2a06', c2: '#8a6a12' },
};

// Welke twee kleuren dit kaartje draagt. Eén plek, want hij wordt op drie
// plekken uitgelezen (dicht, open, venster) en die mogen niet uiteenlopen.
function _kaartKleuren(it) {
  const s = SOORTEN[it.soort] || SOORTEN.class;
  const eigen = _subKleur(it);
  if (eigen) return { c1: eigen, c2: eigen };
  if ((it.soort === 'feat' || it.soort === 'boon') && _FEAT_KLEUR[it.categorie]) return _FEAT_KLEUR[it.categorie];
  return { c1: s.c1, c2: s.c2 };
}

function _subKleur(it) {
  // Een regel mag zijn eigen kleur meebrengen (een conditie doet dat: dezelfde
  // kleur als zijn penning op een token).
  if (it.kleur) return it.kleur;
  if (!it.sub) return null;
  return nb.zichtbaar(_houderVan(it.soort === 'variant' ? 'variant' : 'subclass', it.sub, it.bron)?.kleur
    || window._subSignatureVoor?.(it.sub)?.kleur || null);
}

// De iconen die bij een toestand passen, uit de set die de app al heeft. Geen
// volledige lijst: een keuzehulp. Wie iets anders wil typt de naam zelf — het
// veld is een datalist en geen keuzelijst.
const _COND_ICOONKEUZE = [
  'sparkle', 'sparkles', 'flame', 'droplet', 'droplets', 'snowflake', 'wind', 'waves',
  'ghost', 'skull', 'eye', 'eye-off', 'ear-off', 'brain', 'heart', 'heart-pulse',
  'shield', 'shield-half', 'shield-check', 'shield-plus', 'swords', 'zap', 'moon',
  'moon-star', 'sunset', 'hourglass', 'lock', 'ban', 'weight', 'grab', 'hand',
  'bed', 'bandage', 'biohazard', 'brick-wall', 'shell', 'circle-dashed', 'fast-forward',
];

// Eén plek die de lijst wegschrijft: de twee knoppen (opslaan, verwijderen)
// doen hetzelfde en mogen niet uiteenlopen.
async function _conditiesBewaren(lijst) {
  try {
    const r = await api.put('/meta/condities', { condities: lijst });
    if (window.app?.state?.meta) window.app.state.meta.condities = r.condities || [];
    window._zetEigenCondities?.(r.condities || []);
    window.app.closeModal();
    _all = null;
    await _load();
    _bandHerteken(); _refreshFilterBar(); _paint();
  } catch (e) {
    alert(e?.message || 'Opslaan lukte niet');
  }
}

// En hetzelfde voor de bak ernaast. Vier aanroepers (tekst, plaat, plaat weg,
// focuspunt) en één weg naar buiten; `sluit` staat uit bij het focuspunt, want
// dat stel je bij terwijl het venster openstaat.
async function _naslagkaartBewaren(soort, naam, velden, sluit = true) {
  try {
    const r = await api.saveNaslagkaart(soort, naam, velden);
    if (window.app?.state?.meta) window.app.state.meta.naslagkaarten = r.naslagkaarten || {};
    if (sluit) window.app.closeModal();
    _all = null;
    await _load();
    _bandHerteken(); _refreshFilterBar(); _paint();
  } catch (e) {
    window._showToast?.(e?.message || 'Opslaan lukte niet');
  }
}

// ── Een kaartje dat opengaat waar het staat ────────────────────────────────
// **Zoals in het archief, het bestiarium en de spreuken.** Daar is een kaartje
// twee stappen: je klikt en het groeit ter plekke open naar 2×2 met bladzijden
// en een voetbalk, en pas de vergrootknop opent het hele venster. Hier sprong
// één klik meteen naar een modal — dezelfde kaart, een ander gebaar.
//
// De mechaniek komt van `render-campagne.js` (`_tegelBlader`, `_tegelFlip`,
// `_tegelVensterUit`, `_tegelPijlHtml`), net als bij die twee tabbladen: één
// plek waar "een tegel bladert" is uitgeschreven.
let _openKaart = null;        // key van het kaartje dat openstaat
const _kaartBlad = {};        // key → welke bladzijde

const _KAART_BLAD_ICOON = { portret: 'image', schets: 'play', beschrijving: 'book-open',
                            eigenschappen: 'scroll-text', naslag: 'external-link', kern: 'dice', spellcasting: 'sparkles',
                            statblok: 'paw-print' };


// **Welk potlood hoort bij dit kaartje?** Drie editors naast elkaar — de
// progressie-editor, het achtergrondvenster en de bak hierboven — en de keuze
// stond op drie plekken in dezelfde vorm. Dat is één plek te veel: een vierde
// soort zou er dan drie keer bij moeten.
// ── Het bewerkformulier voor een prerequisite ──────────────────────────────
// **Eén regel per eis, en binnen een regel mag je kiezen.** Dat is precies de
// vorm die de data vraagt: regels naast elkaar zijn *en*, opties binnen een
// regel zijn *of*. Zie `docs/voorstel-prerequisites.md` voor de inventaris —
// 124 eisen in Grisburgh, elf soorten, waarvan zes samengesteld.
//
// Het waardeveld voegt zich naar de soort. Dat is dezelfde regel die bij het
// keuzeveld misging: een veld tonen dat nergens op slaat laat je twijfelen aan
// de velden die wél kloppen. "Kan spreuken casten" en "mag juist níét" hebben
// geen drempel, een ability score wel, een species een optionele ondersoort.
//
// En de knop **Lees de tekst uit**. Niemand gaat 124 feats overtikken; de
// parser leest er 122 van de 124 (98%). Bewust een knop en geen migratie: de
// zes samengestelde eisen wil je met eigen ogen zien vóór je opslaat.
const _EIS_WAARDE = {
  ability:      { veld: 'ab+min' },
  level:        { veld: 'min' },
  class:        { veld: 'naam+min', plaats: 'bv. Fighter' },
  subclass:     { veld: 'naam',     plaats: 'bv. Battle Master' },
  species:      { veld: 'naam+onder', plaats: 'bv. Elf' },
  background:   { veld: 'naam',     plaats: 'bv. Knight of Solamnia' },
  feat:         { veld: 'naam',     plaats: 'bv. Magic Initiate' },
  classfeature: { veld: 'naam',     plaats: 'bv. Fighting Style' },
  caster:       { veld: '' },
  training:     { veld: 'wat',      plaats: 'Light · Medium · Heavy · Shields' },
  wereld:       { veld: 'naam',     plaats: 'bv. Eberron' },
  niet:         { veld: 'tekst',    plaats: 'bv. een andere Dragonmark-feat' },
  tekst:        { veld: 'tekst',    plaats: 'wat de app niet kan narekenen' },
};
const _eisLijst = () => (Array.isArray(_edit.eisen) ? _edit.eisen : []);

// **Namen laat je kiezen, niet intikken.** Een eis matcht op naam; één
// typefout en de regel wijst nergens heen — en dat zie je niet, want een eis
// die nergens heen wijst blijft gewoon "onbekend". Zelfde patroon als elke
// andere kiezer in de app: een invoerveld met een datalist van wat de
// campagne zelf heeft.
// **Welke kolom de naam van het ding zelf draagt.** `_all` is een lijst
// *features*, niet van classes: een regel met `soort: 'class'` heet "Reckless
// Attack" en hoort bij de class in `bron`. De eis *Class* bood daardoor een
// waslijst featurenamen aan in plaats van de veertien classes — zo gemeld.
// Een feat en een background zijn wél één ding, dus daar is `naam` goed.
const _EIS_BRON = {
  feat:       { soorten: ['feat', 'boon'], veld: 'naam' },
  background: { soorten: ['background'],   veld: 'naam' },
  class:      { soorten: ['class'],        veld: 'bron' },
  subclass:   { soorten: ['subclass'],     veld: 'sub'  },
  species:    { soorten: ['species'],      veld: 'bron' },
};
// Elke featurenaam die de campagne kent — voor de eis *Class Feature*, die
// tot nu toe vrij getypt werd ("bv. Fighting Style"). Uit de progressie zelf,
// dus wat je aanbiedt bestaat ook echt.
function _featureNamen() {
  const uit = new Set();
  for (const d of Object.values(_bron?.prog?.classes || {})) {
    for (const fs of Object.values(d.levels || {})) for (const f of (fs || [])) if (f?.name) uit.add(f.name);
    for (const sd of Object.values(d.subclasses || {})) {
      for (const fs of Object.values(sd.levels || {})) for (const f of (fs || [])) if (f?.name) uit.add(f.name);
    }
  }
  return [...uit];
}

// Welke settings er in deze campagne al als eis staan. Een vaste lijst zou
// hier liegen — welke werelden meespelen is per campagne anders — maar wat er
// al gebruikt is, is precies wat je de volgende keer weer wilt kiezen.
// Zelfde gedachte als de gebieden van de Markt, die ook uit de eigen data
// komen zolang de DM ze niet zelf heeft gezet.
function _settingNamen() {
  const uit = new Set();
  for (const it of (_all || [])) {
    for (const groep of (_koppelingVan(it)?.eisen || [])) {
      for (const deel of (groep || [])) if (deel?.soort === 'wereld' && deel.naam) uit.add(deel.naam);
    }
  }
  return [...uit];
}

function _eisSuggesties(soort) {
  if (soort === 'classfeature') return _featureNamen().sort((a, b) => a.localeCompare(b, 'nl'));
  // Harnas **en** wapen: drie feats vragen een wapentraining, en die stond
  // daardoor in drie schrijfwijzen in de data. De lijst komt uit eisen.js,
  // want daar wordt hij ook nagekeken.
  if (soort === 'training')     return [...TRAINING];
  if (soort === 'wereld')       return _settingNamen().sort((a, b) => a.localeCompare(b, 'nl'));
  // *Mag juist níét* wijst bijna altijd naar een andere feat ("can't have
  // another Dragonmark feat"), dus die leent die lijst.
  if (soort === 'niet')         return _eisSuggesties('feat');
  const bron = _EIS_BRON[soort];
  if (!bron) return [];
  const uit = new Set();
  for (const it of (_all || [])) {
    if (!bron.soorten.includes(it.soort)) continue;
    const naam = it[bron.veld];
    if (naam) uit.add(naam);
  }
  return [...uit].sort((a, b) => a.localeCompare(b, 'nl'));
}

function _eisDeelHtml(d, g, i, laatste) {
  const vorm = _EIS_WAARDE[d.soort] || _EIS_WAARDE.tekst;
  const inp = (sleutel, waarde, plaats, extra = '') => {
    // **Niet elk waardeveld heet `naam`.** Training zet zijn waarde in `wat`
    // en *Mag juist níét* in `tekst` — en omdat hier alleen op `naam` werd
    // gekeken kregen juist die twee hun lijst niet, terwijl hij er wél was.
    // Een getalveld (`min`) krijgt er nooit een.
    const lijst = ['naam', 'wat', 'tekst'].includes(sleutel) ? _eisSuggesties(d.soort) : [];
    const dl = lijst.length ? `vd-eisdl-${g}-${i}-${sleutel}` : '';
    return `<input class="dm-input dm-input-sm vd-eis-waarde" data-eis="${g}" data-deel="${i}"
       data-sleutel="${sleutel}" value="${esc(String(waarde ?? ''))}"
       placeholder="${esc(plaats || '')}" ${extra}${dl ? ` list="${dl}" autocomplete="off"` : ''}
       onchange="window.vaardigheden.eisVeld(${g},${i},'${sleutel}',this.value)">${
      dl ? `<datalist id="${dl}">${lijst.map(n => `<option value="${esc(n)}">`).join('')}</datalist>` : ''}`;
  };
  const getal = (sleutel, waarde, plaats) =>
    inp(sleutel, waarde, plaats, 'inputmode="numeric" maxlength="2" style="max-width:62px"');
  let velden = '';
  if (vorm.veld === 'ab+min') {
    velden = `<select class="dm-input dm-input-sm" style="max-width:130px"
        onchange="window.vaardigheden.eisVeld(${g},${i},'ab',this.value)">
        ${Object.entries(AB_NAAM).map(([k, n]) =>
          `<option value="${k}"${d.ab === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}
      </select>${getal('min', d.min, '13')}`;
  } else if (vorm.veld === 'naam+min') {
    velden = inp('naam', d.naam, vorm.plaats) + getal('min', d.min, 'lvl');
  } else if (vorm.veld === 'naam+onder') {
    velden = inp('naam', d.naam, vorm.plaats) + inp('onder', d.onder, 'ondersoort');
  } else if (vorm.veld) {
    velden = inp(vorm.veld, d[vorm.veld], vorm.plaats);
  }
  // **De prullenbak staat als laatste.** Weggooien is de onomkeerbare knop, dus
  // die hoort aan het eind — net als in een benefitrij. De *+ of…* hoort bij de
  // hele groep maar wordt bij het **laatste** deel getekend: zo staat hij naast
  // de plek waar je hem indrukt, en schuift hij niet tussen twee delen in.
  return `<div class="vd-eis-deel">
    <select class="dm-input dm-input-sm vd-eis-soort"
      onchange="window.vaardigheden.eisSoort(${g},${i},this.value)">
      ${EIS_SOORTEN.map(o => `<option value="${o.v}"${d.soort === o.v ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>
    ${velden}
    ${laatste ? `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm vd-eis-of-knop"
      onclick="window.vaardigheden.eisErbij(${g})">+ of…</button>` : ''}
    <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon"
      title="Deze eis weghalen" onclick="window.vaardigheden.eisWeg(${g},${i})">${icon('trash')}</button>
  </div>`;
}

function _eisEditorHtml(e) {
  const lijst = _eisLijst();
  // **De "en" hoort er net zo goed te staan als de "of".** Binnen een regel
  // stond "of" tussen de opties, maar tussen de regels stond niets — en dan
  // lees je twee regels onder elkaar even makkelijk als een keuze.
  const rijen = lijst.map((groep, g) => `
    ${g ? '<div class="vd-eis-en">en</div>' : ''}
    <div class="vd-eis-rij">
      ${groep.map((d, i) => _eisDeelHtml(d, g, i, i === groep.length - 1))
             .join('<span class="vd-eis-of">of</span>')}
    </div>`).join('');
  const zin = String(e.vereist || '').trim();
  const regels_er = lijst.length > 0;
  // **De zin blijft bewaard, maar verdwijnt uit beeld zodra er regels staan.**
  // Hij is de brontekst uit het boek, en zolang er nog geen regels zijn is hij
  // het veld waarin je typt of plakt om hem te laten uitlezen. Zodra de regels
  // er staan zegt hij hetzelfde als de regel erboven — "Setting · Ravenloft"
  // met daaronder "Wereld: Ravenloft" — en dan is het een tweede veld waarvan
  // je je afvraagt of je er nog iets mee moet. Hij stond eerst achter een
  // uitklapje; dat was de halve maatregel, want ook dicht blijft het een rij
  // die vraagt om aandacht. Nu staat hij er niet meer, en de knop *Opnieuw
  // uitlezen* ook niet: uitlezen doe je één keer, en daarna zijn de regels de
  // waarheid.
  //
  // De waarde zelf gaat niet verloren: `_editorLees` leest dit veld met
  // `!== undefined`, dus wat er niet staat wordt ook niet overschreven.
  //
  // Géén label boven dit blok: het tabje erboven zegt al "Wat is vereist?".
  const zinveld = `<input class="dm-input dm-input-sm vd-eis-zin" id="vd-vereist" value="${esc(zin)}"
    placeholder="of schrijf het als zin, bv. Medium armor training"
    title="De zin zoals hij in het boek staat. De regels hierboven winnen bij het narekenen.">`;
  return `
    <div class="dm-form-row vd-eis-blok">
      <div class="vd-eis-rijen">${rijen || '<p class="dm-hint vd-eis-leeg">Geen eis.</p>'}</div>
      <div class="vd-eis-knoppen">
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
          onclick="window.vaardigheden.eisRijErbij()">${icon('plus')} Eis erbij</button>
        ${zin && !regels_er ? `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
          title="Zet de zin hieronder om in regels — je ziet het resultaat voor je opslaat"
          onclick="window.vaardigheden.eisUitTekst()">${icon('scroll-text')} Lees de tekst uit</button>` : ''}
      </div>
      ${regels_er ? '' : zinveld}
    </div>`;
}

function _penAanroep(it) {
  // **Een beest van de campagne bewerk je in het bestiarium.** Daar staat de
  // echte editor — statblok, acties, traits — en een tweede formulier hier zou
  // met hem uit de pas gaan lopen. Dit tabblad is de bibliotheek, niet de
  // werkbank. Een SRD-beest heeft geen id en dus niets te bewerken; daar
  // opent het gewone venster voor een plaat en een aantekening.
  if (it.monsterId) return `naarBestiarium('${escA(it.monsterId)}')`;
  // **Een familiar die deze wereld zelf verzon, bewerk je hélemaal.** Bij een
  // familiar uit een boek kun je alleen overschrijven wat er al staat; bij een
  // eigen bepaal je ook wát hem oproept en hoe hij heet — er is geen bron om
  // naast te zetten.
  const bak = _bakSleutel(it);
  if (bak) return `naslagBewerk('${escA(it.soort)}','${escA(_bakNaam(it))}')`;
  if (it.soort === 'background') return `kaartBewerken('background','${escA(it.naam)}')`;
  return `bewerk('${escA(it.key)}')`;
}

function _kaartBladen(it) {
  // **Een plaat en een eigen aantekening horen bij élk kaartje.** De drie die
  // hun eigen bladen bouwen (een keuze, een beest, een metgezel) begonnen bij
  // hun gegevens: geen portretblad, en geen plek voor wat de DM erbij schreef.
  // De gewone tak heeft dat allebei al — daar ís `desc` de beschrijving.
  const eigen = (bladen) => {
    const uit = [...bladen];
    if (_beeldKeten(it).length) uit.unshift({ soort: 'portret', label: 'Portret' });
    if (it.eigenTekst) uit.push({ soort: 'beschrijving', label: 'Aantekening', tekst: it.desc,
      html: `<div class="tegel-tekst">${_verwijzingen(window._vaardigTekstHtml?.(it.desc) ?? esc(it.desc), it)}</div>` });
    return uit;
  };
  // Een beest ís zijn statblok: dat is wat je wilt lezen voordat je besluit
  // dat je het wordt. Eén renderer voor alle statblokken in de app
  // (`render-statblock.js`), dus hier staat er geen tweede.
  const bladen = [];
  if (_beeldKeten(it).length) bladen.push({ soort: 'portret', label: 'Portret' });
  // De schets krijgt een eigen blad: het tekstblad vervaagt onderaan, dus erboven
  // zou hij de helft van de tekst kosten. Een kaartje zonder plaat opent ermee.
  const schets = window.schetsen?.tegelHtml(it.naam, it.sub, it.bron);
  if (schets) bladen.push({ soort: 'schets', label: 'Schets', html: schets });
  const tekst = _tekst(it);
  bladen.push({ soort: 'beschrijving', label: 'Beschrijving', tekst,
    html: tekst ? `<div class="tegel-tekst">${_verwijzingen(window._vaardigTekstHtml?.(tekst) ?? esc(tekst), it)}</div>`
                : `<p class="dm-hint">De beschrijving staat hier niet — hij valt buiten de vrij te gebruiken SRD.</p>` });
  // Een background heeft daarnaast wát hij geeft: skills, uitrusting, zijn
  // feat. Dat is dezelfde lijst als in zijn venster, en dezelfde bladzijde als
  // "Eigenschappen" daar — één naam voor één ding.
  // **Eén wezen krijgt een eigen blad.** Bij meer dan één niet: vijf bladen
  // met statblokken leest niemand, en dan doen de links in de tekst het werk.
  const roept = _oproepNamen(it);
  if (roept.length === 1) {
    bladen.push({ soort: 'statblok', label: roept[0], tekst: roept[0],
      html: `<div class="vd-wezen" data-wezen="${esc(roept[0])}"></div>` });
  }
  if (it.soort === 'background') {
    const rijen = _achtergrondRijen(it.naam);
    if (rijen.length) bladen.push({ soort: 'eigenschappen', label: 'Eigenschappen',
      tekst: rijen.map(([k, v]) => `${k} ${v}`).join(' '),
      html: `<dl class="vk-training">${rijen.map(([k, v, html]) =>
        `<dt>${esc(k)}</dt><dd>${html ?? _rijWaardeHtml(v)}</dd>`).join('')}</dl>` });
  }
  // Een feat of Epic Boon heeft geen eigen blad voor wat hij is. Dat kreeg hij
  // eerst wel, maar de meeste feats hebben er twee regels staan — soort en
  // prerequisite — en dan kijk je naar een vel perkament dat voor negentig
  // procent leeg is. Ze staan nu als onderschrift op de plaat; bij een feat
  // zonder plaat bovenaan de beschrijving, want dan is er niets om op te
  // leggen.
  // Een conditie die naar een andere deur wijst krijgt die knop onder zijn
  // tekst, niet als los blad: het is een doorverwijzing en geen bladzijde.
  const regel = _featOnderTitel(it);
  if (regel && !bladen.some(b => b.soort === 'portret')) {
    const blad = bladen.find(b => b.soort === 'beschrijving');
    if (blad) blad.html = `<p class="tegel-feitregel">${_featOnderTitelHtml(it)}</p>${blad.html}`;
  }
  return bladen;
}

// De namen van alle spreuken die de bibliotheek kent, voor de kiezer bij
// "Geeft spreuk". Lui geladen: de lijst is 500+ regels en je hebt hem alleen
// nodig als je een feat openslaat om te bewerken.
// **Vrij typen is de laatste uitweg, geen eerste.** Een naam die je intikt
// kan één letter missen — en dan rekent de app de eis stilletjes niet na, of
// landt de gave nergens. Overal waar de app de lijst al heeft, hoort hij hem
// aan te bieden. Deze drie worden lui opgehaald, net als de spreuknamen.
let _talen = null;
async function _talenLaden() {
  if (_talen) return _talen;
  try {
    const d = await fetch('/api/bron/talen').then(r => r.json());
    const l = Array.isArray(d) ? d : (d.talen || Object.values(d).find(Array.isArray) || []);
    _talen = l.map(x => String(x?.naam || x?.name || x)).filter(Boolean).sort();
  } catch { _talen = []; }
  return _talen;
}

// **Gereedschap komt in soorten.** Een feat zegt bijna nooit "je krijgt
// Smith's Tools" maar *"one type of Artisan's Tools of your choice"* — gemeten
// over de 1970 vaardigheidsteksten: 43 noemen Artisan's Tools, 37 een Gaming
// Set, 23 een Musical Instrument. De editor kende alleen die groepsnamen, dus
// je kon niet zeggen waaruit er gekozen wordt. `bronnen/gereedschap.json` (uit
// de SRD, zie scripts/srd-2024/gereedschap.js) heeft de leden erbij: 17
// ambachten, 4 spellen, 10 instrumenten en 8 losse kits.
let _gereedschap = null;
async function _gereedschapLaden() {
  if (_gereedschap) return _gereedschap;
  try { _gereedschap = await fetch('/api/bron/gereedschap').then(r => r.json()); }
  catch { _gereedschap = { groepen: [], los: [] }; }
  return _gereedschap;
}
const _toolGroepen = () => (_gereedschap?.groepen || []).map(g => g.naam);
// Alles wat je als gereedschap kunt aanwijzen: eerst de groepen (dát is wat een
// feat meestal geeft), dan de leden, dan de losse kits.
function _toolNamen(groep = '') {
  const g = _gereedschap?.groepen || [];
  if (groep) return (g.find(x => x.naam === groep)?.leden || []).slice();
  return [...g.map(x => x.naam), ...g.flatMap(x => x.leden), ...(_gereedschap?.los || [])];
}

// **De tabel die in elk klassehoofdstuk vooraan staat.** Een class verandert
// per level op meer manieren dan features alleen: Rages en Rage Damage bij de
// Barbarian, Plans Known en Magic Items bij de Artificer, Martial Arts en
// Unarmored Movement bij de Monk — plus de spell slots. Die kolommen stonden
// nergens in de app; `bronnen/klassetabel.json` heeft ze (zie
// scripts/srd-2024/klassetabel.js), met alleen namen en getallen.
let _klasseTabel = null;
// De klassekeuzes van een class (Blood Curses en straks meer) — `null` is
// "nog niet opgehaald", `undefined` is "wordt opgehaald", een lijst is klaar.
let _klassekeuzes = [];
let _invocatieTekst = {};   // naam → tekst uit de SRD
async function _klasseTabelLaden() {
  if (_klasseTabel) return _klasseTabel;
  try { _klasseTabel = await fetch('/api/bron/klassetabel').then(r => r.json()); }
  catch { _klasseTabel = { klassen: {} }; }
  return _klasseTabel;
}
const _tabelVan = (klasse) => _klasseTabel?.klassen?.[klasse] || null;

let _spreukNamen = null;
async function _spreukNamenLaden() {
  if (_spreukNamen) return _spreukNamen;
  try { _spreukNamen = (await window.spreuken?.alle?.() || []).map(sp => sp.name).sort(); }
  catch { _spreukNamen = []; }
  return _spreukNamen;
}

function _spreukChipsHtml(lijst) {
  if (!lijst.length) return '';
  return lijst.map((n, i) => `<span class="vd-spreukchip">${esc(n)}
    <button type="button" title="Weghalen"
      onclick="window.vaardigheden.spreukEraf(${i})">${icon('x')}</button></span>`).join('');
}

// Wat een feat is en vraagt, als één regel. Eerst stond het als tweekoloms
// lijstje onder de naam, maar de naamband is gecentreerd: de koppen liepen naar
// het midden en de waardes stonden er los naast. Elders in het Heldenboek
// draagt een open kaartje één gecentreerde ondertitel ("Barbarian · level 11"),
// en dit is dezelfde soort regel — dus zo hoort hij er ook uit te zien.
// Het **minimumlevel** zit er niet in: dat is een penning geworden, net als het
// level van een class feature.
// **Welke spreuken geeft deze feature?** Bij een feat stond dat al op het
// kaartje (`geeftSpreuk`, met de zin uit `_geeftZin`), maar bij een class- of
// species-feature niet — terwijl juist daar de meeste zitten: Domain Spells,
// Circle Spells, Oath Spells, een Elven Lineage. In Grisburgh dragen 54
// features een spreukentabel in hun tekst en nul een `geeftSpreuk`-veld.
//
// Dus leiden we het af uit diezelfde tabel, met dezelfde regel die de tabel
// zelf al gebruikt om een kolom als spreukenlijst te markeren
// (`_SPREUKKOLOM`): de kolomkop zegt het, niet de inhoud. Buiten een
// spreukenkolom is "Shield" een schild en "Light" gewoon licht.
//
// **Twee wegen naar hetzelfde, en er werd er één gelezen.** Een spreuk komt
// van de knop *+ Spell* (`geeftSpreuk`) óf van een benefit van de soort
// *Spell* (`geeft[].soort === 'spreuk'`) — die tweede kwam erbij toen een
// spreuk ook een casting ability en voorwaarden kreeg. Op het kaartje stond
// alleen de eerste, dus een feat die je langs *+ Benefit* een spreuk gaf,
// zei dat nergens. Zo gemeld.
const _spreukenUitGeeft = (it) => (Array.isArray(it?.geeft) ? it.geeft : [])
  .filter(d => d?.soort === 'spreuk' && String(d.naam || '').trim())
  .map(d => String(d.naam).trim());

// Wat de DM zelf vastlegde wint — langs welke van de twee knoppen dan ook.
function _spreukenVan(it) {
  const eigen = [...new Set([...(it.geeftSpreuk || []), ..._spreukenUitGeeft(it)])];
  if (eigen.length) return eigen;
  if (it._spreuken) return it._spreuken;
  const uit = [];
  try {
    for (const t of (_tabellenUit(_tekst(it)).tabellen || [])) {
      const kolom = t.kop.map(k => _SPREUKKOLOM.test(k));
      if (!kolom.some(Boolean)) continue;
      for (const rij of t.rijen) {
        rij.forEach((cel, i) => {
          if (!kolom[i]) return;
          // Eén cel kan er meer bevatten ("Bless, Cure Wounds"); de komma is
          // hier de scheiding, zoals in de bron.
          for (const naam of String(cel).split(',')) {
            const n = _kaal(naam).replace(/\*/g, '').trim();
            if (n && n.length > 2 && !uit.includes(n)) uit.push(n);
          }
        });
      }
    }
  } catch { /* een onleesbare tabel levert gewoon niets op */ }
  it._spreuken = uit;
  return uit;
}

function _featOnderTitel(it) {
  const isFeat = it.soort === 'feat' || it.soort === 'boon';
  const spreuken = _spreukenVan(it);
  if (!isFeat && !spreuken.length) return '';
  return [
    isFeat ? _featSoortLabel(it.categorie || '') : '',
    // De kale versie wordt alleen gebruikt om te toetsen óf er iets staat; de
    // zin zelf komt uit `_featOnderTitelHtml`.
    spreuken.length ? `geeft ${spreuken.join(', ')}` : '',
  ].filter(Boolean).join(' \u00b7 ');
}

// Dezelfde regel, maar met de spreuknaam in een `sb-spellijst` — dan maakt
// `window.spreuken.linkInDom()` er een knop naar het spreukenboek van, net als
// in een statblok. Vanaf het kaartje kom je zo in één klik bij de spreuk die
// de feat je geeft; dat was eerder alleen in het venster zo.
function _featOnderTitelHtml(it) {
  const isFeat = it.soort === 'feat' || it.soort === 'boon';
  if (!isFeat && !_spreukenVan(it).length) return '';
  // De eis staat hier níét meer: die werd een regel van een halve kaartbreedte
  // ("Scion of the Outer Planes (Lawful Outer Plane) feat"), en hij heeft nu
  // zijn eigen penning. Wat overblijft is kort genoeg om op één regel te lezen.
  return [
    (isFeat && it.categorie) ? esc(_featSoortLabel(it.categorie)) : '',
    _geeftZin(_spreukenVan(it)),
  ].filter(Boolean).join(' \u00b7 ');
}

// De negen niveaus zoals D&D ze noemt; een spreuk van niveau 0 heet een
// cantrip en niets anders.
const _SP_ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];

// "geeft de cantrip Friends", "geeft de 1st level spell Mage Armor". Het
// niveau is het verschil tussen iets wat je onbeperkt doet en iets wat een
// slot kost, dus het hoort erbij. Kennen we de spreuk niet (een eigen spreuk
// van de campagne), dan staat er gewoon de naam — liever geen niveau dan een
// verzonnen niveau.
function _geeftZin(namen) {
  if (!namen.length) return '';
  const niveauVan = (n) => _spreukNiveau?.get(String(n).toLowerCase());
  // **Meer dan één: dan alleen hoevéél soort.** Conjuration Adept geeft er
  // vier, en de hele rij paste niet op één regel — hij brak af op "en de 2nd
  // level spell …". Wélke het zijn lees je in het venster; hier is het genoeg
  // om te weten dát hij spreuken geeft, en of er cantrips bij zitten.
  if (namen.length > 1) {
    const cantrips = namen.some(n => niveauVan(n) === 0);
    const spreuken = namen.some(n => (niveauVan(n) ?? 1) > 0);
    if (cantrips && spreuken) return 'geeft meerdere cantrips en spreuken';
    return cantrips ? 'geeft meerdere cantrips' : 'geeft meerdere spreuken';
  }
  const naam = namen[0];
  const lvl = niveauVan(naam);
  const namenHtml = `<span class="sb-spellijst">${esc(naam)}</span>`;
  if (lvl === undefined || lvl === null) return `geeft ${namenHtml}`;
  if (lvl === 0) return `geeft de cantrip ${namenHtml}`;
  return `geeft de ${_SP_ORD[lvl] || `${lvl}e`} level spell ${namenHtml}`;
}

// ── Wat vraagt deze feat? ──────────────────────────────────────────────────
// De regel staat in `eisen.js` — ontleden, in woorden zetten en narekenen —
// want vier schermen hebben hem nodig. Hier staat alleen wat déze campagne
// erbij weet: welke class welke training geeft en wie er cast
// (`klasse-basis.json`), en welke feats de speler al koos.
//
// Eén ding dat hier wél thuishoort: de **penningenhoek** toont het
// minimumlevel apart van de rest van de eis, dus `_eisUit` geeft die twee
// gescheiden terug. Dat was ooit de hele functie; zie
// `docs/voorstel-prerequisites.md` voor waarom er een model onder moest.
// De achtergrondkennis komt uit dezelfde helper als op de tijdlijn van de
// speler: twee schermen die hetzelfde narekenen horen niet elk hun eigen
// lijstje te bouwen.
const _eisKennis = () => kennisVan(_klasseBasis, window._lastPlayerProfile?.featChoices, _castData?.nu);

function _eisUit(it) {
  if (it.soort !== 'feat' && it.soort !== 'boon') return { level: 0, rest: '', eisen: [] };
  return eisenUit(_koppelingVan(it) || {});
}

// De eis nagerekend tegen het blad van wie kijkt. Voor de DM rekent hij niets
// voor: die kijkt naar de bibliotheek, niet naar één personage — en een kruis
// bij een feat die zíjn personage niet haalt zegt daar niets.
function _eisStand(it) {
  const prof = isDM() ? null : window._lastPlayerProfile;
  if (!prof) return null;
  const { eisen } = _eisUit(it);
  if (!eisen.length) return null;
  return eisenStand(eisen, prof, _eisKennis());
}

// **Wat het je kost, als pil op het kaartje.** Dat is de vraag die je midden
// in een gevecht stelt — *kan ik dit met mijn Bonus Action?* — en het antwoord
// staat al in de tekst. Afgeleid dus, niet ingevuld: 332 van de 1970
// featureteksten zeggen het letterlijk, en bij de class- en subclassfeatures
// zou niemand het ooit met de hand invullen.
//
// Een feature kan er meer dan één hebben (Rage: Bonus Action; sommige

// subclassfeatures een Magic action én een Bonus Action), dus het is een rij.
// De tooltip zegt waar hij vandaan komt: het is een lezing van de tekst, geen
// vastgelegd gegeven.
// **Wat het kost: de app leest voor, de DM tekent af.** De pil werd volledig
// afgeleid uit de tekst — goed genoeg voor 332 van de 1970 teksten, maar een
// lezing is geen gegeven. Hier staan de drie als vinkjes, voorgevuld met wat
// de app las, plus bij Action wélke het is (Cunning Action kost een Bonus
// Action en ís Dash, Disengage of Hide — dat zijn twee verschillende vragen).
//
// Zodra de DM iets aanraakt staat `acties` in de data en wint die; zolang het
// veld er niet is blijft de afleiding meelopen, zodat een betere lezing later
// vanzelf meekomt. Zelfde afweging als bij `verbruikt` op een voorwerp.
// **Eén benefit die wél bewerkbaar blijft.** De rest van de soorten is de
// ijskast in, maar `oproep` levert een echte knop op het kaartje op. Hij
// staat nog gewoon als benefit in de data — dus geen migratie, alleen een
// eigen veld eromheen.
// ── Gereedschap in een featuretekst ─────────────────────────────────────────
// Class features noemen voortdurend een stuk gereedschap bij naam — "using
// Smith's Tools", "while holding Tinker's Tools" — en in het archief ligt
// daar een kaartje van. Die twee wisten niets van elkaar. Zo gemeld op
// 30 dec 2026.
//
// **Alleen namen die op een gereedschapswoord eindigen.** Dat is de hele
// zeef, en hij is streng met reden: de archiefkaartjes heten ook *Rope*,
// *Net* en *Oil*, en die woorden staan in tientallen zinnen waar niets
// gekoppeld hoort te worden. Een naam die op *Tools*, *Supplies*, *Kit*,
// *Set* of *Instruments* eindigt is nooit een gewoon woord.
// Hoofdlettergevoelig, om dezelfde reden als bij de spreuken: "a set of
// tools" is geen kaartje.
const _TOOL_RE = /(?:Tools|Supplies|Kit|Instruments|Set)$/;
let _toolRe = null, _toolIdx = null;
function _toolLijst() {
  const idx = window._entityNameIndex || {};
  if (_toolRe && _toolIdx?.size) return { re: _toolRe, idx: _toolIdx };
  const namen = Object.keys(idx)
    .filter((n) => idx[n]?.type === 'voorwerpen' && _TOOL_RE.test(n.trim()))
    .sort((a, b) => b.length - a.length);           // de langste eerst
  if (!namen.length) return { re: null, idx: null };
  _toolIdx = new Map(namen.map((n) => [n, idx[n]]));
  const los = namen.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['\u2019]/g, "['\u2019]"));
  _toolRe = new RegExp(`\\b(${los.join('|')})\\b`, 'g');
  return { re: _toolRe, idx: _toolIdx };
}
/** Maakt van elk stuk gereedschap in deze tekst een knop naar zijn kaartje. */
function _gereedschapLinken(wortel) {
  if (!wortel || wortel.dataset?.toolGelinkt) return;
  const { re, idx } = _toolLijst();
  if (!re) return;                                  // index nog niet geladen
  // Dezelfde uitzonderingen als bij de spreuken: in een knop of een link zetten
  // we geen tweede knop, en een tabel doet zijn eigen koppelingen.
  const OVERSLAAN = 'a, button, code, pre, table, .sb-spell, .spreuk-verwijzing, .wikilink';
  const loper = document.createTreeWalker(wortel, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeValue && n.nodeValue.trim() && !n.parentElement?.closest(OVERSLAAN))
      ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  const knopen = []; while (loper.nextNode()) knopen.push(loper.currentNode);
  for (const knoop of knopen) {
    re.lastIndex = 0;
    if (!re.test(knoop.nodeValue)) continue;
    re.lastIndex = 0;
    const stuk = document.createElement('span');
    stuk.innerHTML = knoop.nodeValue.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
      .replace(re, (heel) => {
        const e = idx.get(heel);
        if (!e) return heel;
        // Een kaartje dat deze party niet kent wordt geen knop — dezelfde
        // regel als bij een `[[naam]]`.
        const dicht = e.vis === 'hidden' || e.vis === 'vague';
        if (dicht && !isDM()) return heel;
        return `<a class="wikilink wikilink--voorwerpen${dicht ? ' wikilink--dicht' : ''}" data-wl-type="voorwerpen"
          onclick="event.stopPropagation();window._openDetail('voorwerpen','${escA(e.id)}')"
          title="${esc(heel)}${dicht ? ' — nog niet zichtbaar voor de party' : ''}">${esc(heel)}</a>`;
      });
    knoop.parentNode.replaceChild(stuk, knoop);
  }
  if (wortel.dataset) wortel.dataset.toolGelinkt = '1';
}

// ── Het wezen dat een feature oproept ───────────────────────────────────────
// Roept een feature er precies één op, dan staat zijn statblok als eigen blad
// op het kaartje: dát is wat je wilt lezen voordat je hem neerzet, en het
// stond nergens. Zijn er meer, dan blijft het bij links in de tekst — vijf
// bladen met statblokken leest niemand.
//
// Eén renderer voor elk statblok in de app (`render-statblock.js`), dus hier
// staat er geen tweede. De gegevens komen van `GET /bron/wezen/:naam`, die
// alleen wezens teruggeeft die ergens opgeroepen worden.
const _wezenCache = new Map();
const _wezenHalen = (naam) => {
  if (!_wezenCache.has(naam)) {
    _wezenCache.set(naam, api.get(`/bron/wezen/${encodeURIComponent(naam)}`)
      .then((r) => r?.wezen || null).catch(() => null));
  }
  return _wezenCache.get(naam);
};
// Net als de spelknoppen: de plek staat er meteen, de inhoud komt erna.
function _wezenBladenVullen() {
  for (const plek of document.querySelectorAll('.vd-wezen[data-wezen]')) {
    const naam = plek.dataset.wezen;
    if (plek.dataset.klaar === naam) continue;
    plek.dataset.klaar = naam;
    _wezenHalen(naam).then((w) => {
      if (plek.dataset.wezen !== naam || !plek.isConnected) return;
      plek.innerHTML = w
        ? renderStatblock({ name: w.name, statblock: w.statblock }, { niveau: 'volledig', kop: false })
        : `<p class="dm-hint">Het statblok van ${esc(naam)} staat hier niet.</p>`;
      window.glossary?.applyDom?.(plek);
      window.spreuken?.linkInDom?.(plek);
    });
  }
}
const _oproepNaam = (e) => {
  const d = (Array.isArray(e?.geeft) ? e.geeft : []).find(x => x?.soort === 'oproep');
  return String(d?.naam || '');
};
// Eén wezen ligt vast; staan er meer, dan kiest de speler er bij het oproepen een uit.
const _oproepNamen = (e) => {
  const d = (Array.isArray(e?.geeft) ? e.geeft : []).find(x => x?.soort === 'oproep');
  return [...new Set([d?.naam, ...(Array.isArray(d?.vormen) ? d.vormen : [])].map(x => String(x || '').trim()).filter(Boolean))];
};

function _actieVelden(e) {
  const nu = actiesVan(e);
  const aanTags = new Set(tagsVan(e));
  const eigen = Array.isArray(e.acties);
  const heeft = (k) => nu.find(a => a.kost === k);
  return `
    <div class="dm-form-row vd-actie-rij">
      <!-- **Icoon, niet Soort.** Dat woord is al van de kiezer bovenaan (wát
           maak je), en twee keer hetzelfde kopje laat je raden welke je
           bedoelt. Wat hier staat is ook letterlijk één ding: de tekens die op
           het kaartje komen — wat het kost, en wat het geeft. -->
      <label class="dm-form-label">Icoon</label>
      <div class="vd-acties-blok">
        ${ACTIE_SOORTEN.map(o => {
          const a = heeft(o.v);
          return `
          <label class="vd-vink" title="${esc(o.label)}">
            <input type="checkbox" ${a ? 'checked' : ''}
              onchange="window.vaardigheden.actieKost('${escArg(o.v)}', this.checked)">
            <span>${icon(o.icon)} ${esc(o.label)}</span>
          </label>
          ${(() => {
            // Wélke action het is, of bij een Ability Check welke ability.
            // Eén blok: dit stond er twee keer (Action en Bonus Action), en
            // twee kopieën van hetzelfde lopen uiteen.
            if (!a) return '';
            const keus = actieWatLijst(o.v);
            if (!keus.length) return '';
            return `<span class="vd-actie-wat">${keus.map(w => `
              <button type="button" class="vd-lijst-chip${(a.wat || []).includes(w) ? ' is-aan' : ''}"
                title="${o.v === 'check' ? 'Welke ability je gooit' : 'Welke action dit is'}"
                onclick="window.vaardigheden.actieWat('${escArg(o.v)}','${escArg(w)}')"
                >${watIcoon(w) ? icon(watIcoon(w)) : ''} ${esc(w)}</button>`).join('')}</span>`;
          })()}`;
        }).join('')}
        <!-- **Anders: hij kost niets.** Niets aanvinken was dubbelzinnig —
             dat betekende "volg de tekst", en dus kon je niet zeggen dat een
             feature géén action kost. Dat kon de data al wel: een **lege**
             actielijst is iets anders dan een ontbrekende. Dit vinkje is die
             lege lijst, en daarmee is de vraag compleet.
             (Geen backticks in commentaar hierbinnen: die sluiten de
             template literal. Dat ging hier meteen weer mis.) -->
        <label class="vd-vink" title="Deze feature kost geen action — hij werkt vanzelf, of op een ander moment.">
          <input type="checkbox" ${eigen && !nu.length ? 'checked' : ''}
            onchange="window.vaardigheden.actieAnders(this.checked)">
          <span>${icon('circle-dashed')} Anders</span>
        </label>
        <!-- Staat er geen knop, dan volgt het kaartje de beschrijving. Daar
             stond een cursieve regel bij die dat herhaalde; de knop is al het
             signaal, want hij verschijnt pas zodra je zelf iets koos. -->
        ${eigen ? `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm vd-actie-terug"
          title="Terug naar wat de app uit de tekst leest"
          onclick="window.vaardigheden.actieTerug()">${icon('refresh-cw')} Volg de tekst</button>` : ''}
      </div>
      <!-- **En wat hij je geeft, in dezelfde vraag.** Dit stond als eigen rij
           *Wat het geeft* erboven, en dat las als een tweede onderwerp terwijl
           het dezelfde vraag beantwoordt: wat voor ding is dit? -->
      <!-- **De oproepkoppeling blijft.** Die hing aan een benefitrij, en die
           rijen zijn weg; dit is het enige stuk van de bevroren module dat
           echt iets dóét — er komt een knop van op het kaartje waarmee een
           speler het wezen in een gevecht zet. Dus een eigen veld, met de
           namen uit het bestiarium eronder.

           **Maar alleen als je Summon aantikt.** Hij stond altijd uitgestald
           terwijl één feature van de 2085 er iets in heeft staan; dat is een
           veld dat bij vrijwel iedereen niets doet. Het hangt nu aan zijn
           eigen teken — en aan een naam die er al staat, want een ingevulde
           waarde verbergen is erger dan een leeg veld tonen.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${(aanTags.has('summon') || _oproepNaam(e)) ? `
      <div class="vd-oproep-rij">
        <label class="bijhouden-label">Roept op</label>
        ${_oproepNamen(e).map(n => `<span class="vd-oproep-chip">${esc(n)}<button type="button" title="Weghalen" aria-label="${esc(n)} weghalen"
          onclick="window.vaardigheden.oproepZet(null, '${escArg(n)}')">${icon('x')}</button></span>`).join('')}
        <input class="dm-input dm-input-sm" list="vd-oproep-dl" autocomplete="off"
          placeholder="${_oproepNaam(e) ? 'Nog een wezen' : 'Zoek een wezen'}" aria-label="Wezen toevoegen"
          title="Eén wezen: de speler roept dat op. Meer: de speler kiest."
          onchange="window.vaardigheden.oproepZet(this.value)">
        <datalist id="vd-oproep-dl">${_wezenNamen().map(n =>
          `<option value="${esc(n)}"></option>`).join('')}</datalist>
      </div>` : ''}
      <!-- De tekenrij staat hieronder; waarom hij een eigen knop heeft en
           niet meer aan *Anders* hangt, staat daar. -->
      ${(() => {
        // **De tekens hangen niet meer aan *Anders*.** Dat was één vinkje met
        // twee betekenissen, en die sloten elkaar uit: *Anders* zegt "deze
        // feature kost geen action" en wist dus `acties`, terwijl het óók de
        // enige manier was om bij de tekenrij te komen. Wie Action had
        // aangevinkt en er een teken bij wilde, moest Anders aanzetten — en
        // raakte daarmee zijn Action kwijt. Zo is het ook gemeld.
        //
        // Nu zijn het twee vragen met twee ingangen: de **aangetikte** tekens
        // staan er altijd (een ingevulde waarde verberg je niet), en de volle
        // rij van tweeëndertig zit achter één knop. Dat is ook wat er eerder
        // gevraagd werd: niet standaard uitgestald.
        const aan = TAGS.filter(t => aanTags.has(t.v));
        const toon = _tagRijUit ? TAGS : aan;
        const chip = (t) => `
          <button type="button" class="vd-lijst-chip vd-tagchip--${t.v}${aanTags.has(t.v) ? ' is-aan' : ''}"
            title="${esc(t.label)}"
            onclick="window.vaardigheden.tagToggle('${escArg(t.v)}')"
            >${icon(t.icon)} ${esc(t.label)}</button>`;
        return `
      <div class="vd-tags-blok">
        ${toon.map(chip).join('')}
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm vd-tags-meer"
          title="${_tagRijUit ? 'Alleen de tekens die aanstaan' : 'Alle tekens die een feature kan dragen'}"
          onclick="window.vaardigheden.tagRij(${_tagRijUit ? 'false' : 'true'})"
          >${icon(_tagRijUit ? 'minimize-2' : 'plus')} ${_tagRijUit ? 'Minder' : 'Teken'}</button>
      </div>`;
      })()}
    </div>`;
}

// **De worp van een feature, als knop — net als bij een wapen.** Een dolk
// toont zijn 1d4 op de tegel en gooit hem met één tik; 229 features in deze
// campagne noemen een dobbelsteen in hun tekst en hadden dat niet. Dezelfde
// roller (`window.dice.rollFlash`), dezelfde pilklasse.
//
// **Hier staan álle trappen, en op de tijdlijn alleen die van jouw level.** Dit
// is een bibliotheek: er hangt geen personage onder, dus "welke geldt voor mij"
// is hier geen vraag — wát er mogelijk is wél. Vandaar het level achter de
// worp (`L10`) zodra er meer dan één trap is; bij één worp zou dat ruis zijn.
//
// **Op de dichte tegel staat er één.** Breath Weapon heeft vier trappen, en
// vier pillen onder elkaar lopen op een tegel van 166 bij 221 over de
// naamband heen — gemeten, niet geschat. Daar staat dus de eerste, met de hele
// trap in zijn tooltip; opengeklapt en in het venster staan ze alle vier. Een
// voorwerp doet het net zo: één schadepil op het kaartje.
// **Stond op het Heldenboek-kaartje, en staat er niet meer** (20 dec 2026).
// De pil las zijn getallen uit `geeft`, en die module is de ijskast in: wat
// een feature doet zegt nu het teken *Roll*, en met welk getal schrijft de
// speler zelf op zijn eigen kaart. Twee kaartjes naast elkaar waarvan er één
// nog een rood 2d8 droeg las als een fout — zo werd het ook gemeld.
//
// De functie blijft staan, want de **tijdlijn** heeft zijn eigen pil
// (`_worpPilHtml` in render-progressie.js) die wél met je modifier rekent;
// dit is de bibliotheekkant, en daar staat geen personage achter.
function _worpPillenHtml(it, { alles = false } = {}) {
  // **Per groep één reeks.** Twee worpen zijn alleen trappen van elkaar als ze
  // hetzelfde doen onder dezelfde voorwaarde; Battlerager Armor heeft er twee
  // die niets met elkaar te maken hebben (1d4 met je Strength modifier, en 3
  // als je iemand grijpt) en die stonden als één reeks met "groeit naar 3".
  const groepen = worpGroepen(it?.geeft);
  if (!groepen.length) return '';
  return groepen.map(groep => _worpGroepHtml(it, groep, alles)).join('');
}

function _worpGroepHtml(it, alleTrappen, alles) {
  if (!alleTrappen.length) return '';
  const trappen = alles ? alleTrappen : alleTrappen.slice(0, 1);
  const meer = trappen.length > 1;
  // Wat je niet ziet, staat in de tooltip van de pil die je wél ziet.
  // **Niet "+3".** Dat stond er eerst en het leest als rekenkunde: "1d10+3" is
  // een worp, geen worp met drie trappen erachter. Nu het teken dat het
  // spreukenboek al voor precies deze betekenis gebruikt — *At Higher Levels*
  // (`chevrons-up`) — en de reeks zelf in de tooltip.
  const rest = !alles && alleTrappen.length > 1
    ? ` — groeit naar ${alleTrappen.slice(1).map(d => `${d.worp} op level ${Number(d.level) || 1}`).join(', ')}`
    : '';
  return `<span class="vaardig-card-worpen">${trappen.map(d => {
    const vanaf = Number(d.level) || 0;
    // **Hier geen blad, dus de optelling als woord.** Het Heldenboek is een
    // bibliotheek: "1d12 + STR" zegt wat er gebeurt, en de dobbelsteen gooit
    // alleen het deel dat hij kán gooien. Op de tijdlijn staat het echte
    // getal, want daar hangt een personage onder.
    const plusKort = WORP_PLUS.find(o => o.v === d.plus)?.kort
      || (d.plus === 'mod' ? (AB_NAAM[d.ab] || 'ability').slice(0, 3).toUpperCase() : '');
    // **Vier standen, en dit kaartje kende er twee.** Hier stond nog het oude
    // vinkje `heelt`; een worp die Temporary HP geeft kwam daardoor als
    // gewone schade in beeld — rood, met een dobbelsteen. Zo werd het gemeld
    // bij Reckless Abandon, dat zijn stand al wél droeg.
    const wat = worpWatVan(d);
    const cls = wat === 'schade' ? '' : ` card-damage-pill--${wat === 'heelt' ? 'heal' : wat}`;
    // Zonder dobbelsteen is de optelling het hele getal, en dan staat die al
    // in het staartje hieronder — dan hoort er vooraan niets te staan.
    return `<button type="button" class="card-damage-pill${cls}"
      onclick="event.stopPropagation();window.dice?.rollFlash('${escArg(worpFormule(d))}','${escArg(it.naam || '')}'${wat === 'heelt' ? ",'heal'" : ''})"
      title="Gooi ${esc(worpTekst(d))}${vanaf > 1 ? ` — vanaf level ${vanaf}` : ''}${esc(rest)}">${
      icon(worpWatIcoon(d), { cls: 'icon-gi' })} ${esc(d.worp || '')}${
      plusKort ? `<em class="vaardig-worp-plus">+${esc(plusKort)}</em>` : ''}${
      meer && vanaf > 1 ? `<em>L${vanaf}</em>` : ''}${
      rest ? `<span class="vaardig-worp-meer" aria-hidden="true">${icon('chevrons-up')}</span>` : ''}</button>`;
  }).join('')}</span>`;
}

// **De tags op het kaartje: alleen het teken.** Geen naam erbij, anders is
// het een tweede zinnenrij naast de tekst die er al staat — en op een tegel
// van 150 px passen er dan twee. Wat het teken betekent staat in de tooltip,
// en op het open kaartje leest de speler het gewoon in de beschrijving.
//
// Een feature zonder tags krijgt niets: een lege strook zou zeggen dat er iets
// ontbreekt, en bij 72% van de features is er simpelweg nog niets aangetikt.
// **De merken linksboven: de kost en de tags onder elkaar.**
//
// Ze stonden als twee losse elementen in de kaart, en alleen de actiestrook
// had een plek: `position: absolute` met z-index 5. De tags bleven `static`
// met z-index auto en verdwenen dus **achter de plaat**, die op een tegel
// absoluut staat met z-index 3. In de DOM stonden ze er wél — daar heb ik ze
// ook gezien, en dat is precies de les: aanwezig in de DOM is niet zichtbaar
// op het scherm. Zo werd het gemeld ("plus ik zie de icoontjes niet").
//
// Nu één kolom die allebei draagt. Dat is ook inhoudelijk juist: de kost en de
// tags beantwoorden dezelfde vraag, en ze horen onder elkaar in dezelfde hoek
// in plaats van elk een eigen anker te zoeken.
function _merkenStrookHtml(it) {
  const acties = _actiePillenHtml(it);
  const tags   = _tagPillenHtml(it);
  if (!acties && !tags) return '';
  return `<span class="vaardig-merken">${acties}${tags}</span>`;
}

function _tagPillenHtml(it) {
  const tags = tagsVan(it);
  if (!tags.length) return '';
  // **Op de kleine tegel wisselen ze elkaar af.** Vier tekens naast elkaar
  // onder de actiepil maakten een tegel van 150 px druk; opengeklapt is er
  // ruimte en staan ze alle vier. Het aantal en de plek gaan als CSS-variabele
  // mee, zodat de beweging in de stylesheet staat en er geen timer per kaartje
  // in JS loopt — honderden tegels zijn honderden timers.
  return `<span class="vaardig-card-tags" data-n="${tags.length}">${tags.map((v, i) => `<span
    class="vaardig-tag vaardig-tag--${v}" style="--tag-i:${i}"
    title="${esc(tagLabel(v))}">${icon(tagIcoon(v))}</span>`).join('')}</span>`;
}

function _actiePillenHtml(it) {
  const acties = actiesVan({ ...it, desc: _tekst(it) });
  if (!acties.length) return '';
  // **Twee lagen naast elkaar**: eerst wat het kost, en daar rechts van wélke
  // action dat is. Die twee in één pil persen kon niet — één feature kan meer
  // dan één soort Action hebben (Cunning Action: Dash, Disengage *of* Hide),
  // en dan is er geen teken dat ze alle drie dekt.
  //
  // De naam staat in een eigen span: op de tegel is 150 px te smal voor
  // "⚡ REACTION" en zegt het teken het al — de tooltip doet de rest. Op het
  // open kaartje is er ruimte, dus daar blijft hij staan. Eén renderer, het
  // verschil staat in de CSS.
  // **Eén pil per ding, en de kleur draagt de kost.** Hier stonden er twee:
  // de kost ("Action") én wélke action het is ("Dodge"), naast elkaar, met de
  // tweede in een eigen neutrale kleur. Dat is dubbelop — Dodge *is* een
  // Action — en op een tegel van 150 px vraten die twee pillen de hele regel.
  // Zo werd het gemeld.
  //
  // Dus: koos de DM wélke action het is, dan ís dat de pil, in de kleur van
  // zijn kost (blauw Action, groen Bonus Action, rood Reaction, paars Ability
  // Check — die kleuren stonden er al). Koos hij niets, dan blijft de kale
  // kost staan; "alleen een Bonus Action" is een volwaardig antwoord.
  // De kost blijft in de tooltip, want een kleur lees je pas als je hem kent.
  return `<span class="vaardig-card-acties">${acties.map(a => {
    const o = ACTIE_SOORTEN.find(x => x.v === a.kost);
    const waar = Array.isArray(it.acties) ? '' : ' — gelezen uit de tekst van deze feature';
    const lijst = (a.wat || []).length ? a.wat : [null];
    // **Ook deze rij wisselt op een kleine tegel.** Een Ability Check met
    // History én Medicine (Arcane Undertaker) zet twee pillen naast elkaar, en
    // dat is dezelfde drukte als bij de tekens. Twintig acties in de campagne
    // hebben er meer dan één. Het aantal en de plek gaan mee als CSS, net als
    // daar — de kolom eromheen blijft staan.
    return `<span class="vaardig-actie-groep" data-n="${lijst.length}">${lijst.map((w, wi) => {
      const naam  = w || o.label;
      // Elk van de twaalf actions heeft een eigen teken; valt er toch een
      // buiten (een ability bij een check), dan staat dat van de kost er.
      const teken = (w && watIcoon(w)) || o.icon;
      const titel = w ? `${o.label}: ${w}${waar}` : `${o.label}${waar}`;
      return `<span class="vaardig-actie-pil vaardig-actie-pil--${a.kost}" style="--tag-i:${wi}"
        title="${esc(titel)}">${icon(teken)}<span class="vaardig-actie-naam">${esc(naam)}</span></span>`;
    }).join('')}</span>`;
  }).join('')}</span>`;
}

function _nivPenningenHtml(it) {
  // **Elk level één penning.** Stonden er twee regels met dezelfde naam op
  // hetzelfde level, dan voegde `_voegLevelsSamen` ze samen tot `levels:
  // [5, 5]` en hing er twee keer een "5" op het kaartje — zo werd het gemeld
  // bij Large Form van een Goliath. Die dubbele regel is opgeruimd
  // (`scripts/dubbele-features.js`), maar het getal mag sowieso niet twee keer
  // verschijnen: twee identieke penningen zeggen niets extra's en lezen als
  // een fout. Hetzelfde geldt tussen de drie soorten onderling — een groei op
  // het level waarop je hem krijgt is geen groei.
  const uniek = (l) => [...new Set((l || []).map(Number).filter(n => Number.isFinite(n) && n > 0))];
  const eis   = _eisUit(it).level;
  const vast  = uniek(_toontLevel(it.soort, it.level) ? (it.levels || [it.level]) : [])
    .filter(l => l !== eis);
  const groei = uniek(it.groei).filter(l => l !== eis && !vast.includes(l));
  // Een feat kan naast een level nog iets anders vragen ("Scion of the Outer
  // Planes feat", "Medium armor training"). Dat paste niet onder de titel —
  // Agent of Order liep daar over de volle breedte — en het hoeft daar ook
  // niet te staan: in het venster staat het voluit. Hier alleen een plusje
  // naast de levelpenning, met de eis in de tooltip. Het teken zegt: er is
  // meer, kijk even verder.
  const meer = _eisUit(it).rest;
  if (!vast.length && !groei.length && !eis && !meer) return '';
  const titel = eis ? `Vraagt level ${eis}`
    : groei.length ? `Verandert op level ${groei.join(', ')}` : '';
  return `<span class="vaardig-card-nivs"${titel ? ` title="${esc(titel)}"` : ''}>
    ${eis ? `<span class="vaardig-card-niv vaardig-card-niv--eis">${eis}</span>` : ''}
    ${meer ? `<span class="vaardig-card-niv vaardig-card-niv--meer"
      title="Vereist: ${esc(meer)}">${icon('plus')}</span>` : ''}
    ${vast.map(l => `<span class="vaardig-card-niv">${l}</span>`).join('')}
    ${groei.map(l => `<span class="vaardig-card-niv vaardig-card-niv--groei">${l}</span>`).join('')}
  </span>`;
}

function _kaartBladInhoud(it, blad) {
  if (blad.soort === 'portret') {
    const niveaus = (it.levels || [it.level]).join(' \u00b7 ');
    const meta = [_bronRegel(it), _toontLevel(it.soort, it.level) ? `level ${niveaus}` : ''].filter(Boolean).join(' \u00b7 ');
    // **Wat hij je aan spreuken geeft hoort er ook bij.** Dit toonde óf de
    // meta ("Cleric · level 3") óf de featregel, en bij een class-feature is
    // die meta er altijd — dus kwam "geeft meerdere spreuken" nooit in beeld,
    // terwijl juist Domain Spells, Circle Spells en Oath Spells daarover gaan.
    // Nu allebei, achter elkaar op dezelfde regel.
    const zin = _featOnderTitelHtml(it);
    const regel = [meta ? esc(meta) : '', zin].filter(Boolean).join(' \u00b7 ');
    return `<div class="tegel-naamband tegel-naamband--groot">
      <span class="card-name">${esc(it.naam)}</span>
      ${regel ? `<span class="tegel-ondertitel">${regel}</span>` : ''}</div>`;
  }
  return `<div class="tegel-vel">
    <div class="tegel-vel-kop">${icon(_KAART_BLAD_ICOON[blad.soort] || 'square')} ${esc(blad.label)}<span class="tegel-vel-naam">${esc(it.naam)}</span></div>
    <div class="tegel-vel-tekst">${blad.html}</div>
  </div>`;
}

function _card(it) {
  const s = SOORTEN[it.soort] || SOORTEN.class;
  const kleuren = _kaartKleuren(it);
  const tekst = _tekst(it);
  const bronRegel = _bronRegel(it);
  // Staat de tekst er niet, dan hoeft de kijker het kaartje daar niet eerst
  // voor te openen — zelfde regel als bij de spreuken.
  const link = tekst ? '' : (window.app?.bronLink?.(it.naam, 'features') || '');
  // Een zegening of een gunst is een kaartje in de campagne: hij is verborgen
  // tot de party hem krijgt, en dat onthullen hoort hier te kunnen. Dezelfde
  // knoppenrij als op een kaartje in het archief, met dezelfde handlers — een
  // tweede manier om hetzelfde te doen loopt vroeg of laat uit de pas.
  const dmRij = (isDM() && it.entityId) ? (() => {
    const vis = it.zichtbaar || 'hidden';
    const vIcon = vis === 'visible' ? icon('eye') : vis === 'vague' ? icon('eye-off') : icon('lock');
    const vTitel = vis === 'visible' ? 'Verbergen' : vis === 'vague' ? 'Volledig tonen' : 'Zichtbaar maken';
    const id = esc(it.entityId);
    return `<div class="vaardig-dmrij" onclick="event.stopPropagation()">
      <button class="vaardig-dmknop vaardig-dmknop--${esc(vis)}" title="${vTitel}"
        onclick="window.vaardigheden.zichtbaarheid('${id}', event)">${vIcon}</button>
      <button class="vaardig-dmknop" title="Bewerken"
        onclick="window._openEditor('voorwerpen','${id}')">${icon('pencil')}</button>
    </div>`;
  })() : '';

  // En op alles wat géén kaartje in de campagne is: hetzelfde potlood als op
  // een class, een species of een subclass. Dat zat daar op de flipkaart en
  // hier nergens, dus een background en een Epic Boon leken niet te bewerken —
  // terwijl het venster erachter gewoon een afbeelding, een boek en een
  // beschrijving aanbiedt. Eén regel: het potlood opent het bewerkvenster.
  // **Een vaste regel is niet te bewerken.** Een conditie komt uit
  // `conditions.js` en niet uit de progressie van de campagne; een potlood zou
  // een editor openen voor een regel die daar niet bestaat.
  const dmPen = (isDM() && !it.entityId) ? `
    <button class="vaardig-pen" title="Dit kaartje bewerken"
      onclick="event.stopPropagation();window.vaardigheden.${_penAanroep(it)}">${icon('pencil')}</button>` : '';

  // Een zegening of een gunst is een kaartje in de campagne, en dat heeft zijn
  // eigen venster — met de god, de eedtekst en de permanente zegen erin. Daar
  // klikken we dus heen: één plek om een zegening te bekijken, niet twee.
  // Een background is geen regel binnen iets maar een houder: één kaartje dat
  // zijn vijf onderdelen samenvat. Hij hoort dus zijn eigen venster te openen,
  // met zijn plaat, zijn verhaal en het potlood erbij — hetzelfde venster als
  // een class. De andere kaartjes zijn features en openen hun featurevenster.
  // Een zegening of gunst hoort bij de campagne en heeft daar zijn eigen
  // venster; een background is een houder met zijn eigen kaart. Die twee
  // springen dus meteen naar het venster. De rest gaat open waar hij staat,
  // zoals een kaartje in het archief.
  const klik = it.entityId
    ? `window._openDetail('voorwerpen','${esc(it.entityId)}')`
    : `window.vaardigheden.tegel('${escA(it.key)}')`;

  // ── Open: 2×2, met bladen en een voetbalk ──
  if (_openKaart === it.key && !it.entityId) {
    const bladen = _kaartBladen(it);
    const j = Math.min(_kaartBlad[it.key] || 0, bladen.length - 1);
    return `
      <div class="entity-card vaardig-card tegel tegel--open${_beeldKeten(it).length ? '' : ' no-img'}" data-soort="${esc(it.soort)}"
        data-sleutel="${esc(it.key)}" data-blad="${esc(bladen[j].soort)}" role="button" tabindex="0"
        aria-label="${esc(it.naam)}, blad ${j + 1} van ${bladen.length}"
        onclick="${klik}"
        style="--soort-c1:${esc(kleuren.c1)};--soort-c2:${esc(kleuren.c2)}">
        <div class="card-accent vaardig-accent"></div>
        <!-- **De boekcode stond hier, en lag over de actiepil.** Allebei
             linksboven op 7/7 (zie .vaardig-card-boek en .vaardig-card-acties
             in theme.css), dus bij een feature met een Bonus Action las je
             "MM" half onder een dubbele pijl. Zo werd het gemeld.

             Hij is eruit in plaats van verplaatst: waar een feature vandaan
             komt is iets om op te **filteren**, niet iets wat je op elke tegel
             wilt zien — en in het venster staat hij al. Dat filter is er nog
             niet; het staat op docs/todo.md. -->
        <!-- **Alleen op het portretblad, en dat gaat via een attribuut.** De
             penningen, de actiepil en de worp liggen over het beeld; op een
             vervolgblad is er geen beeld maar perkament met tekst, en dan
             hangen ze dwars door een alinea — bij Large Form stond de penning
             over het woord in de kop. Zo werd het gemeld.

             Ze staan er wél in de markup en worden door CSS verborgen, want
             de bladerfunctie hertekent de tegel niet: die vervangt alleen de
             inhoud van het bladvak en de puntjes. Een voorwaarde híér greep
             dus alleen bij het eerste tekenen, en bij het doorbladeren bleven
             ze gewoon staan — dat was de eerste poging, en die zag je niet in
             de code maar wel op het scherm. (Geen backticks in commentaar
             hierbinnen: die sluiten de template literal.)

             Een kaartje zónder plaat heeft geen portretblad en toont ze open
             dus niet. Dat is geen verlies: dicht staan ze er wel, en dicht is
             waar je ze scant. Open lees je de tekst. -->
        ${_nivPenningenHtml(it)}
        ${_merkenStrookHtml(it)}
        ${(() => {
          // **Met de terugvalketen, net als op het dichte kaartje.** Het eerste
          // id is vaak dood (een feature draagt het beeld van zijn class, en dat
          // is een ander bestand); zonder `data-terugval` bleef het bij een
          // gebroken plaatje.
          const [b, ...rest] = _beeldKeten(it);
          return b ? `<img class="tegel-img" src="/api/files/${esc(b.id)}" alt=""
            style="${b.focus ? `object-position:${esc(b.focus)}` : ''}"
            ${rest.length ? `data-terugval="${esc(JSON.stringify(rest))}"` : ''}
            onerror="window.vaardigheden.beeldMis(this)">` : '';
        })()}
        <div class="tegel-blad" data-soort="${bladen[j].soort}">${_kaartBladInhoud(it, bladen[j])}</div>
        <div class="tegel-voet" onclick="event.stopPropagation()">
          <div class="tegel-punten">${window._tegelPijlHtml?.(-1, bladen.length) || ''}${bladen.map((b, k) => `<button class="tegel-punt${k === j ? ' is-aan' : ''}"
            title="${esc(b.label)}" onclick="window.vaardigheden.naar('${escA(it.key)}',${k})">${icon(_KAART_BLAD_ICOON[b.soort] || 'square')}</button>`).join('')}${window._tegelPijlHtml?.(1, bladen.length) || ''}</div>
          ${isDM() ? `<button class="tegel-knop" title="Dit kaartje bewerken"
            onclick="window.vaardigheden.${_penAanroep(it)}">${icon('pencil')}</button>` : ''}
          <button class="tegel-knop" title="Het hele kaartje" onclick="window.vaardigheden.vergroot('${escA(it.key)}')">${icon('maximize-2')}</button>
          <button class="tegel-knop" title="Kleiner" onclick="window.vaardigheden.tegelDicht()">${icon('minimize-2')}</button>
        </div>
      </div>`;
  }

  // ── Dicht: dezelfde tegel als in het archief ──
  // Dit was een kaartje met een strook beeld van 96 pixels en daaronder een
  // naam, een bronregel, een stukje tekst en een boekbadge. Naast de andere
  // tabbladen — waar een tegel een plaat is met zijn naam erover, 3:4 — viel
  // het op als iets anders, en het was anderhalf keer zo groot. De tekst die
  // eraf valt staat één klik verder: de tegel gaat open waar hij staat.
  // **`no-img` hoort erop zodra er geen plaat is.** Het type-icoon staat achter
  // `.tegel.no-img` in de stijl — zonder die klasse tekende het Heldenboek een
  // leeg vel perkament waar het archief zijn icoon zet. Dat viel niet op zolang
  // bijna alles een plaat had; bij de conditions heeft niets er een.
  const geenBeeld = _beeldKeten(it).length ? '' : ' no-img';
  return `
    <div class="entity-card vaardig-card tegel${geenBeeld}" data-sleutel="${esc(it.key)}" data-soort="${esc(it.soort)}"
      role="button" tabindex="0" onclick="${klik}" title="${esc(it.naam)}"
      onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${klik}}"
      style="--soort-c1:${esc(kleuren.c1)};--soort-c2:${esc(kleuren.c2)}">
      <div class="card-accent vaardig-accent"></div>
      ${dmRij}${dmPen}
      ${it.pill ? `<span class="vaardig-pill">${esc(it.pill)}</span>` : ''}
      <span class="tegel-icoon" aria-hidden="true">${icon(_itemIcoon(it))}</span>
      ${(() => {
        const [b, ...rest] = _beeldKeten(it);
        return b ? `<img class="tegel-img" src="/api/files/${esc(b.id)}" alt="" loading="lazy"
          style="${b.focus ? `object-position:${esc(b.focus)}` : ''}"
          ${rest.length ? `data-terugval="${esc(JSON.stringify(rest))}"` : ''}
          onerror="window.vaardigheden.beeldMis(this)">` : '';
      })()}
      <!-- De levels in de hoek: gevuld waar je hem krijgt, open waar hij
           verandert. Draagt het kaartje een eigen penning (de CR van een
           beest, de class van een metgezel), dan staat die er al en zouden er
           twee naast elkaar hangen die allebei iets anders zeggen.
           (Geen backticks in commentaar hierbinnen.) -->
      ${it.pill ? '' : _nivPenningenHtml(it)}
      ${it.pill ? '' : _merkenStrookHtml(it)}
      ${link ? `<a class="vaardig-tegel-naslag" href="${esc(link)}" target="_blank" rel="noopener"
        onclick="event.stopPropagation()" title="De beschrijving staat hier niet — zoek hem elders op">${icon('book-open')}</a>` : ''}
      <!-- Alleen de naam, zoals op een archieftegel. De class en het level
           stonden eronder, maar die weet je al: je staat ín die class, en het
           level staat als penning op de plaat. -->
      <div class="tegel-naamband">
        <span class="card-name" data-fittext>${esc(it.naam)}</span>
      </div>
    </div>`;
}

// ── Waar komt dit vandaan, in één hoekje ────────────────────────────────────
// Het veld "Uit welk boek?" draagt de volle titel ("Player's Handbook (2024)")
// en die past niet op een kaartje. `bronnen/boeken.json` kent de codes die
// 5e.tools ook gebruikt, dus die hoeven we niet te verzinnen — alleen de twee
// drukken van dezelfde titel moeten uit elkaar te houden zijn, en daar zet dat
// bestand een X voor (XPHB naast PHB). Op een kaartje leest het jaartal beter
// dan die X.
const _BOEK_LABEL = {
  XPHB: "PHB'24", PHB: "PHB'14", XDMG: "DMG'24", DMG: "DMG'14", XMM: "MM'24",
  FRHoF: 'HoF',
};
// Wat in geen enkel boek staat maar wel een vaste plek heeft. Derde partijen
// dragen hun uitgever als naam; die herken je eerder aan het merk dan aan een
// afkorting van de titel.
const _BOEK_EIGEN = [
  [/mcdm/i, 'MCDM'],
  [/\bd\s*&?\s*n?\s*d\s*beyond\b|dndbeyond/i, 'DDB'],
  [/unearthed arcana|\bua\b/i, 'UA'],
  // Drie bronnen van feats die niet in de boekenlijst van 5e.tools staan: een
  // avontuur (dat staat daar in een ándere lijst) en twee Plane Shifts, die
  // gratis pdf's waren en geen boek.
  [/shadow of the dragon queen/i, 'DSotDQ'],
  [/plane shift:?\s*kaladesh/i, 'PSK'],
  [/plane shift:?\s*ixalan/i, 'PSX'],
];
let _boekIndex = null;
function _boekKort(titel) {
  const vol = String(titel || '').trim();
  if (!vol) return '';
  for (const [re, kort] of _BOEK_EIGEN) if (re.test(vol)) return kort;
  if (!_boekIndex) {
    _boekIndex = new Map();
    // Leestekens weg bij het vergelijken: in de campagne staat "Bigby Presents
    // - Glory of the Giants" en in de boekenlijst "Bigby Presents: Glory of
    // the Giants". Dat is dezelfde titel.
    for (const b of (_boeken || [])) _boekIndex.set(_boekSleutel(b.naam), b.code);
  }
  const code = _boekIndex.get(_boekSleutel(vol));
  if (code) return _BOEK_LABEL[code] || code;
  // Ook een kále code mag binnenkomen ("XPHB", "MPMM"): zo staat het in
  // `species-basis.json`, en dan hoeven we daar geen titels bij te zoeken.
  const alsCode = [...(_boeken || [])].find(b => String(b.code).toLowerCase() === vol.toLowerCase());
  if (alsCode) return _BOEK_LABEL[alsCode.code] || alsCode.code;
  // Onbekend: het eerste woord, kort. Beter dan niets, en het valt op als het
  // raar leest — dan hoort die titel in de boekenlijst.
  return vol.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/)[0].slice(0, 5).toUpperCase();
}
const _boekSleutel = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// Uit welk boek komt dít kaartje? Zijn eigen antwoord, en anders dat van zijn
// moeder — dezelfde keten als bij de afbeelding, en dezelfde regel die de
// editor hanteert als hij "Waaruit?" invult. De features die de app zelf
// meebrengt dragen geen eigen bron; die van de Fighter komen uit het boek dat
// op de Fighter staat.
//
// Hij stond als code op elke tegel en lag daar over de actiepil. Het is een
// vraag om op in te delen: *Op boek* bij feats en backgrounds.
function _boekVan(it) {
  if (it?.bronTekst) return it.bronTekst;
  const ketens = {
    class:      [['class', it?.bron]],
    subclass:   [['subclass', it?.sub, it?.bron], ['class', it?.bron]],
    species:    [['species', it?.bron]],
    variant:    [['variant', it?.sub, it?.bron], ['species', it?.bron]],
    background: [['background', it?.naam]],
    keuzeoptie: [['subclass', it?.sub, it?.bron], ['class', it?.bron]],
  }[it?.soort] || [];
  for (const [soort, naam, bron] of ketens) {
    if (!naam) continue;
    const boek = _houderVan(soort, naam, bron)?.boek;
    if (boek) return boek;
  }
  // Heeft het species zelf geen boek ingevuld, dan weet de meegeleverde bron
  // het meestal wel — daar staat per species uit welke druk zijn Creature
  // Type, Size en Speed komen. Beter die dan een leeg hoekje; wat de DM zelf
  // invult gaat er nog altijd overheen.
  const volk = (it?.soort === 'species' || it?.soort === 'variant') ? it.bron : '';
  if (volk && _volkBasis?.[volk]?._boek) return _volkBasis[volk]._boek;
  return '';
}

// De beschrijving zoals hij op het kaartje past: zonder opmaaktekens, en
// afgekapt op een woordgrens.
//
// De puntjes stonden er **altijd** achter, ook als de hele tekst er gewoon in
// paste. "Your Superiority Die becomes a d12.…" belooft dan iets wat er niet
// is. Ze horen er alleen te staan als er echt iets wegvalt — en dan op een
// woord, niet middenin een woord.
const _KAART_TEKST = 130;
function _kort(tekst) {
  const kaal = String(tekst || '')
    .replace(/\[\[([^\]|]+?)(?:\|[^\]]+?)?\]\]/g, '$1')
    .replace(/[*_#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (kaal.length <= _KAART_TEKST) return esc(kaal);
  const stuk = kaal.slice(0, _KAART_TEKST);
  const spatie = stuk.lastIndexOf(' ');
  // Een punt of komma vlak voor het afkappunt hoort niet vóór het beletselteken.
  return esc((spatie > _KAART_TEKST - 25 ? stuk.slice(0, spatie) : stuk).replace(/[\s.,;:]+$/, '')) + '…';
}

// ── Filterbalk ────────────────────────────────────────────────────
// Permanent open, net als bij de spreuken: in een lijst van honderden regels is
// filteren de normale handeling, niet de uitzondering.
// ── Het kaartje van een klasse of subklasse ─────────────────────────────────
// Een klik in de band filterde alleen de lijst. Maar "wat ís een Fighter" is
// een vraag op zich, en het antwoord stond nergens: de hit die zat in een
// tabel op de server, wanneer je je subklasse kiest in de progressiedata, de
// spreukentellers in een derde bestand. Hier staan ze bij elkaar, boven de
// features waar ze bij horen.
//
// Alles komt uit `bronnen/klasse-basis.json`, en dat komt op zijn beurt uit de
// SRD 5.2 (CC BY 4.0) — dezelfde licentie waar de spreuken en de statblokken
// uit komen. De Artificer staat niet in de SRD; daarvan tonen we alleen wat we
// weten, in plaats van de rest te raden.
let _klasseBasis = null, _spreukKlassen = null, _spreukAantal = null, _featKoppel = null, _mcEisen = null;
// Wat GET /spellcasting zegt (`nu['Wizard']`, `nu['Fighter|Eldritch Knight']`), en
// het tabblad Spellcasting dat nu openstaat.
let _castData = null, _castStand = null;
const _castVan = (klasse, sub = '') => _castData?.nu?.[sub ? `${klasse}|${sub}` : klasse] || null;
let _spreukNiveau = null;   // spreuknaam → niveau (0 = cantrip)
// Creature Type, Size en Speed per species — de drie regels waar het boek mee
// begint. Meegeleverd in `bronnen/species-basis.json`; wat de campagne zelf
// invult gaat eroverheen. Zelfde afspraak als bij de kerngegevens van een class.
let _volkBasis = {};
// De boeken waar materiaal uit kan komen. Het veld blijft vrij — je eigen
// wereld staat in geen enkel boek — maar wie overneemt hoeft de titel niet
// elke keer over te tikken, en dan staat er niet de ene keer "Xanathars" en de
// andere keer "XGtE".
let _boeken = [];
// Alle species die er bestaan, ook die deze campagne (nog) niet heeft. Net als
// bij de subclasses: je ziet wát er is en haalt het met één vinkje binnen.
let _alleVolken = [];
function _boekenLijstHtml(id) {
  if (!_boeken.length) return '';
  return `<datalist id="${esc(id)}">
    ${_boeken.map(b => `<option value="${esc(b.naam)}"></option>`).join('')}
  </datalist>`;
}
// De subclasses die niet in de app staan: alleen hun naam en in welk boek ze
// staan. Eén keer ophalen; valt het om, dan tonen we ze simpelweg niet.
let _elders = null;
// En van wat elders staat: de námen van hun features. Zonder die lijst is een
// subclass die je uit de elders-lijst overneemt een leeg kaartje — je ziet dát
// de Hexblade bestaat maar niet wát hij geeft.
let _eldersFeatures = null;

// Een regel uit de voorraadlijst is een naam, of een naam met een level erbij.
// Dat tweede alleen waar het level is nagekeken; raden uit de volgorde gaat mis
// zodra twee features op hetzelfde level liggen, en dat is bij elke subclass zo.
function _eldersRij(rij) {
  return (rij && typeof rij === 'object')
    ? { naam: String(rij.naam || ''), level: parseInt(rij.level) || 0 }
    : { naam: String(rij || ''), level: 0 };
}
// Welke namen uit de voorraadlijst deze houder **nog niet zelf heeft.**
//
// Dit was eerder alles-of-niets: had een subclass geen enkele feature, dan
// stonden zijn namen uit de voorraadlijst er als wegwijzer; had hij er één, dan
// verdwenen ze allemaal. Dat is precies de verkeerde kant op: bewerk je in de
// Battle Master één kaartje, dan maakt dat van die ene een echte feature — en
// vielen de andere elf namen weg, alsof je ze kwijt was. Het **ontbreken** van
// een feature is de reden om de wegwijzer te tonen, en dat geldt per naam.
//
// Vergelijken op naam, kleine letters: in de campagne staat dezelfde feature op
// een eigen level, en dan is de naam het enige dat de twee verbindt.
// Een variant staat onder zijn species: twee species kunnen allebei een
// variant "Air" hebben, dus daar is de sleutel `"Species|Variant"` en moet de
// moeder mee.
function _eldersAanvulling(soort, naam, houder, moeder = '') {
  const groep = soort === 'class' ? 'classes' : soort === 'species' ? 'species'
    : soort === 'variant' ? 'varianten' : 'subclasses';
  const sleutel = soort === 'variant' ? `${moeder}|${naam}` : naam;
  const al = new Set(Object.values(houder?.levels || {}).flat()
    .map(f => String(f?.name || '').trim().toLowerCase()).filter(Boolean));
  return (_eldersFeatures?.[groep]?.[sleutel] || [])
    .map(_eldersRij)
    .filter(f => f.naam && !al.has(f.naam.toLowerCase()));
}

// Welke varianten van dit species we bij naam kennen, ook als het species zelf
// nog niet in de campagne staat. Dat is wat de tegel van een species uit de
// "bestaat elders"-lijst erbij hoort te zetten, en wat `volkAan` meteen
// aanmaakt — een Genasi *is* zijn variant.
function _eldersVarianten(volk) {
  const pre = `${volk}|`;
  return Object.keys(_eldersFeatures?.varianten || {})
    .filter(k => k.startsWith(pre)).map(k => k.slice(pre.length));
}

async function _eldersLaden() {
  if (_elders !== null) return;
  try { _elders = await api.get('/bron/subclasses-elders'); }
  catch { _elders = { klassen: {}, boeken: {} }; }
  try { _eldersFeatures = await api.get('/bron/features-elders'); }
  catch { _eldersFeatures = { classes: {}, subclasses: {}, species: {} }; }
}

async function _klasseExtra() {
  if (_klasseBasis) return;
  const haal = async (naam) => {
    try { const r = await fetch(`/api/bron/${naam}`, { credentials: 'same-origin' });
          return r.ok ? await r.json() : null; } catch { return null; }
  };
  const [basis, spreuken, koppel, multi, boeken, volken, volkBasis, tabel] = await Promise.all([
    haal('klasse-basis'), haal('spells-2024'), haal('feat-koppelingen'),
    haal('srd-multiclass-eisen'), haal('boeken'), haal('volken-klassen'),
    haal('species-basis'),
    // De klassetabel hoort bij het klassekaartje en wordt hier meegenomen: hij
    // staat bij het eerste kaartje dat je opent al klaar, en lui laden zou
    // betekenen dat de tabel er pas ná een hertekening in springt.
    haal('klassetabel')]);
  _klasseTabel = tabel?.klassen ? tabel : { klassen: {} };

  _volkBasis = volkBasis?.species || {};
  _boeken = boeken?.boeken || [];
  _alleVolken = [...(volken?.volkenGangbaar || []), ...(volken?.volkenOverig || [])];
  _klasseBasis = (basis?.klassen) || {};
  _mcEisen = multi || {};
  _featKoppel = koppel?.feats || {};
  // Hoeveel spreuken staan er op de lijst van elke klasse? Dat telt zichzelf
  // uit de spreukenbron; nergens anders staat het, en het is precies wat je
  // wilt weten als je kiest wát je gaat spelen.
  _spreukAantal = new Map();
  // Welke klassen hebben deze spreuk op hun lijst? Dat staat al in de
  // spreukenbron; zo weet een feat die Misty Step geeft vanzelf bij wie hij
  // hoort, zonder dat iemand dat ergens invult.
  _spreukKlassen = new Map();
  // En op welk niveau staat hij? "Geeft Friends" zegt minder dan "geeft de
  // cantrip Friends": het niveau bepaalt of het iets is wat je onbeperkt doet
  // of een slot kost, en dat is precies wat je bij een feat wilt weten.
  _spreukNiveau = new Map();
  for (const sp of (spreuken?.results || [])) {
    const klassen = (sp.classes || []).map(c => c.name).filter(Boolean);
    _spreukKlassen.set(String(sp.name || '').toLowerCase(), klassen);
    _spreukNiveau.set(String(sp.name || '').toLowerCase(), Number(sp.level) || 0);
    for (const k of klassen) _spreukAantal.set(k, (_spreukAantal.get(k) || 0) + 1);
  }
}

const _AB_NAAM = { str: 'Strength', dex: 'Dexterity', con: 'Constitution',
                   int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };

// Wat deze feat vraagt en geeft. Eerst wat de DM zelf invulde — dat is zijn
// tafel en zijn beslissing. Staat er niets, dan het meegeleverde antwoord uit
// `bronnen/feat-koppelingen.json`, zodat een verse campagne niet leeg begint en
// niemand dit opnieuw hoeft in te tikken.
function _koppelingVan(it) {
  const eigen = {
    // De gestructureerde regels gaan voorop: `eisenUit` neemt ze zoals ze
    // zijn en leest de zin alleen als ze er niet staan. Zonder deze regel
    // bleven de regels die de DM in het formulier invulde onzichtbaar.
    eisen: Array.isArray(it.eisen) ? it.eisen : [],
    categorie: it.categorie || '',
    vereist: it.vereist || '',
    // Het minimumlevel staat apart van de rest van de eis. Abjuration Adept
    // vraagt een level én een school; die twee in één tekstvak betekent dat de
    // app er niets mee kan — en dat je ze per feat anders opschrijft.
    vereistLevel: Number(it.vereistLevel) || 0,
    geeftSpreuk: it.geeftSpreuk || [],
    sluitAan: it.sluitAan || [],
  };
  if (eigen.eisen.length || eigen.vereist || eigen.vereistLevel
      || eigen.geeftSpreuk.length || eigen.sluitAan.length) return eigen;
  const mee = _featKoppel?.[it.naam];
  if (!mee) {
    // Elke Epic Boon vraagt level 19; dat staat niet twaalf keer in het bestand.
    return it.soort === 'boon'
      ? { eisen: [], categorie: eigen.categorie, vereist: '', vereistLevel: 19, geeftSpreuk: [], sluitAan: [] }
      : eigen;
  }
  return {
    eisen: Array.isArray(mee.eisen) ? mee.eisen : [],
    categorie: eigen.categorie,
    vereist: mee.vereist || '',
    vereistLevel: Number(mee.vereistLevel) || 0,
    geeftSpreuk: mee.geeftSpreuk || [],
    // `casters: true` betekent "iedereen die cast"; wie dat zijn staat in
    // klasse-basis.json, dus die lijst hoeft niet in het koppelbestand.
    sluitAan: mee.casters
      ? Object.entries(_klasseBasis || {}).filter(([, v]) => v.castAbility).map(([k]) => k)
      : [],
  };
}

// ── Bij welke classes hoort deze feat? ─────────────────────────────────────
// Afgeleid uit de eis: de feat vraagt iets dat deze class geeft. Dat rekent
// zichzelf uit en is dus geen gok.
//
// Er stond een tweede weg naast — **aangewezen**, waarbij de DM de feat met
// een vinkje aan een class hing. Die is op 30 nov 2026 vervallen: wat zo'n
// vinkje zei was een verkapte eis (een feat "hoort bij de Fighter" omdat hij
// iets vraagt wat een Fighter heeft), en die hoort op één plek te staan.
// `sluitAan` blijft in de data staan; er is alleen geen lezer meer.
//
// Dit stond er ooit twee keer, één keer per richting: het classkaartje had een
// blok *Feats die hierop aansluiten*. Dat is op 6 okt 2026 van dat kaartje
// gehaald ("er stond een wand"), maar de negentig regels bleven staan en
// werden door niemand meer aangeroepen. Die zijn nu weg; wat overblijft is de
// kant die je wél ziet, op de feat zelf.
//
// **Eén plek beslist of een class aan de eis van een feat voldoet**, en beide
// richtingen vragen hem: het klassekaartje ("welke feats passen hierbij?") en
// de feat zelf ("bij wie hoor ík?"). Dat waren twee stukken code met elk hun
// eigen regex over het woord *armor*, en zodra er een soort eis bij komt loopt
// dat uit elkaar.
//
// Alleen eisen die een class kán geven doen mee — training en casten. Een
// ability score hoort bij een personage en niet bij een class: een Wizard met
// Strength 13 bestaat, dus *Grappler* "past bij" geen enkele class.
function _klasseVoldoet(klasse, eisen) {
  const hard = (eisen || []).filter(g => g.length && g.every(e => e.soort === 'training' || e.soort === 'caster'));
  if (!hard.length) return false;
  const blad = { klasse, armorProfs: '' };
  return hard.every(g => groepStand(g, blad, _eisKennis()) === true);
}


// ── Het kaartje van een class ───────────────────────────────────────────────
// **De kerntrekken, en verder niets.** Hier stond een wand met de signature
// feature, het aantal subclasses, op welke levels je een feat of ASI krijgt, de
// feats die erop aansluiten en een voetnoot over hoeveel feats geen tekst
// hebben. Allemaal waar, en allemaal dingen die je ergens anders ook ziet — het
// aantal subclasses staat ernaast, de feats hebben hun eigen deur. Wat
// overblijft is wat de PHB onder *Core Traits* zet, in die volgorde.
//
// Het kaartje heeft twee kanten: een plaat met alleen de naam erop, en de
// gegevens. Hij draait om bij hover en blijft om als je klikt — zo kun je er
// ook met een vinger bij.
// Het beeld bij een class, een species of een subclass. Drie eigen bakken in
// `meta.heldenboek`, want ze mogen dezelfde naam hebben.
// Een background hoorde hier niet in: hij had als enige geen kaartbeeld, en
// daarmee ook niets om aan zijn onderdelen door te geven. Hij heeft nu een
// eigen bak, net als de rest — eigen bakken en niet één gedeelde, want een
// class en een background mogen dezelfde naam hebben.
// Alle zes de soorten feats: vier uit de Player's Handbook 2024, plus Dark
// Gift (Van Richten's Guide to Ravenloft — Aberrant Anatomy en de zijne) en
// Dragonmark (Eberron — Aberrant Dragonmark, Mark of Detection). D&D-termen,
// dus Engels, en dezelfde lijst als de server bewaakt.
const _FEAT_SOORTEN = ['Origin', 'General', 'Fighting Style', 'Epic Boon', 'Dark Gift', 'Dragonmark'];

// Hoe hij in beeld heet. De Player's Handbook schrijft ze voluit — "Origin
// Feat", "General Feat" — en los gelezen zegt "Origin" niets. **Dark Gift
// niet**: Van Richten's Guide noemt ze Dark Gifts en nergens feats, en er een
// woord bij verzinnen is er een woord bij verzinnen. De opgeslagen waarde
// blijft de kale naam, dus dit is alleen een etiket.
const _featSoortLabel = (c) => (c && c !== 'Dark Gift') ? `${c} Feat` : (c || '');

const _HB_BAK = { class: 'klassen', species: 'species', subclass: 'subclassen', variant: 'varianten', background: 'backgrounds' };
// Een beeld bij een kaart was alleen een bestand-id. Nu mag het ook een id mét
// een focuspunt zijn — dezelfde kiezer als bij een spreuk of een kaartje, want
// een portret dat op de borst is uitgesneden mist het gezicht. Een oude waarde
// (een kale string) blijft gewoon werken.
function _hbBeeldRuw(soort, naam) {
  const f = window.app?.state?.meta?.heldenboek?.[_HB_BAK[soort]]?.[naam];
  if (!f) return null;
  return typeof f === 'string' ? { id: f, focus: '' } : { id: f.id || '', focus: f.focus || '' };
}
function _hbBeeld(soort, naam) {
  const f = _hbBeeldRuw(soort, naam);
  return f?.id ? `/api/files/${esc(f.id)}` : '';
}

// **Hetzelfde beeldblok in elk detailvenster.** Een feature toonde zijn plaat
// passend met een onscherpe vergroting erachter (`.detail-hero`, net als een
// kaartje uit het archief), en een class, subclass of species kreeg een strook
// van 190px waar de kop van af viel. Dat las als een banner en niet als een
// portret — en het was hetzelfde venster met twee gezichten.
function _heroHtml({ src, focus = '', id = '', terugval = '' }) {
  if (!src) return '';
  return `
    <div class="detail-hero mb-6" id="vd-hero" onclick="window.vaardigheden.beeldGroot()">
      <div class="detail-hero-bg" style="background-image:url('${src}')"></div>
      <img src="${src}" class="detail-hero-img"${id ? ` id="${id}"` : ''}
        style="${focus ? `object-position:${esc(focus)}` : ''}"
        ${terugval ? `data-terugval="${esc(terugval)}"` : ''}
        onerror="window.vaardigheden.beeldMis(this)">
      <div class="detail-hero-overlay"></div>
    </div>`;
}

// Een feature erft het beeld van waar hij onder hangt. Een class heeft er één,
// een subclass meestal ook, en daaronder zitten er vijf tot twintig — die een
// voor een een plaat geven is een avond werk voor een rij kaartjes die daarna
// allemaal iets anders laat zien dan waar ze bij horen.
//
// **Niet gekopieerd maar geërfd**: er wordt niets in de feature geschreven. Zet
// je later een andere plaat op de class, dan volgen ze allemaal mee; zet je er
// bij één zelf een, dan wint die. "Weghalen" betekent dus niet "geen beeld"
// maar "weer dat van mijn moeder".
//
// Een subclass zonder eigen plaat valt door naar zijn class: een feature van de
// Berserker hoort nog steeds bij een Barbarian.
//
// `_beeldKeten` geeft ze allemaal, van eigen naar moeder; `_beeldVan` pakt de
// eerste. De rest is er voor het geval de eerste er niet meer is: een bestand
// kan uit de bibliotheek verdwijnen terwijl het kaartje er nog naar wijst, en
// dan hoort het kaartje terug te vallen op zijn moeder in plaats van op niets.
function _beeldKeten(it) {
  if (!it) return [];
  const uit = [];
  if (it.img) uit.push({ id: it.img, focus: it.imgFocus || '' });
  const ketens = {
    class:    [['class', it.bron]],
    subclass: [['subclass', it.sub], ['class', it.bron]],
    species:  [['species', it.bron]],
    // Een variant valt terug op zijn species, zoals een subclass op zijn class.
    variant:  [['variant', it.sub], ['species', it.bron]],
    // Een background is één kaartje dat zijn vijf onderdelen samenvat, dus hij
    // is zijn eigen moeder: zijn naam staat in `naam`, niet in `bron` (daar
    // staat "Backgrounds", de deur waar hij achter hangt).
    background: [['background', it.naam]],
    keuzeoptie: [['subclass', it.sub], ['class', it.bron]],
  }[it.soort] || [];
  for (const [soort, naam] of ketens) {
    if (!naam) continue;
    const b = _hbBeeldRuw(soort, naam);
    if (b?.id) uit.push({ id: b.id, focus: b.focus || '', geerfd: `${naam}` });
  }
  return uit;
}
function _beeldVan(it) { return _beeldKeten(it)[0] || null; }

// Het beeld laadde niet. Schuif door naar de volgende uit de keten; is die er
// niet, dan pas verdwijnt de plaat en blijft het silhouet eronder staan.
function _beeldMis(img) {
  let rest = [];
  try { rest = JSON.parse(img.dataset.terugval || '[]'); } catch { rest = []; }
  const volgende = rest.shift();
  if (!volgende) {
    // In het detailvenster hangt er een onscherpe vergroting áchter de plaat;
    // die moet mee weg, anders blijft er een gekleurd vlak staan.
    const hero = img.closest('.detail-hero');
    if (hero) hero.style.display = 'none'; else img.remove();
    return;
  }
  img.dataset.terugval = JSON.stringify(rest);
  img.style.objectPosition = volgende.focus || '';
  img.src = `/api/files/${volgende.id}`;
  const bg = img.closest('.detail-hero')?.querySelector('.detail-hero-bg');
  if (bg) bg.style.backgroundImage = `url('/api/files/${volgende.id}')`;
}

// ── De bladerkaart ──────────────────────────────────────────────────────────
// Eén vorm voor een class, een species, een subclass en een background: een
// plaat met de naam erop, en pijltjes om door te bladeren naar wat erover te
// zeggen valt.
//
// **Dit was een flipkaart**: je ging er met de muis overheen en hij draaide om
// naar de gegevens. Dat zag er aardig uit en het kostte een kant — er was maar
// één achterkant, dus de beschrijving en de Core Traits moesten om dezelfde
// plek vechten. De oplossing was toen "heeft hij een beschrijving, dan de
// Core Traits niet", en zo stond bij elke class die een verhaal had niet meer
// wát hij is: geen hit die, geen saving throws. Drie bladzijden lossen dat op,
// en ze werken ook op een tablet, waar niets "hovert".
//
// `rijen` staat bij de beschrijving (een regel of twee), `kern` krijgt een
// eigen bladzijde.
function _bladerKaartHtml({ soort, naam, kleur, icoon, bijschrift = '', onder = '',
                            uitleg = '', rijen = [], kern = null, cast = null, extra = '', bron = '' }) {
  const beeld = _hbBeeld(soort, naam);
  const focus = _hbBeeldRuw(soort, naam)?.focus || '';
  const veilig = esc(naam).replace(/'/g, "\\'");
  const veiligB = esc(bron || '').replace(/'/g, "\\'");
  const dlHtml = (lijst) => lijst.length ? `<dl class="vk-training">
    ${lijst.map(([k, v, html]) => `<dt>${esc(k)}</dt><dd>${html ?? _rijWaardeHtml(v)}</dd>`).join('')}
  </dl>` : '';

  // Per bladzijde ook zijn soort en naam, zodat het balkje eronder dezelfde
  // knopjes-met-icoon kan dragen als de voetbalk van een tegel — en niet drie
  // naamloze bolletjes, waar je aan moet raden wat erachter zit.
  const soorten = [];
  const bladen = [];
  if (beeld) { soorten.push({ soort: 'portret', label: 'Portret' }); bladen.push(`
    <div class="vk-blad vk-blad--beeld">
      <span class="vk-voor-beeld" style="background-image:url('${beeld}')${focus ? `;background-position:${esc(focus)}` : ''}"></span>
      <span class="vk-voor-naam">${esc(naam)}</span>
    </div>`); }
  soorten.push({ soort: 'beschrijving', label: uitleg ? 'Beschrijving' : 'Wat het is' });
  bladen.push(`
    <div class="vk-blad vk-blad--tekst">
      <div class="vk-kop">
        <span class="vk-icoon">${icon(icoon)}</span>
        <div>
          <div class="vk-naam">${esc(naam)}</div>
          ${bijschrift ? `<div class="vk-sig">${esc(bijschrift)}</div>` : ''}
          ${onder ? `<div class="vk-onder">${esc(onder)}</div>` : ''}
        </div>
      </div>
      ${uitleg ? `<div class="vk-uitleg">${window._vaardigTekstHtml?.(uitleg) ?? _bron?.md?.(uitleg) ?? esc(uitleg)}</div>` : ''}
      ${dlHtml(rijen)}
      ${extra.trim() ? `<div class="vk-knoppen">${extra}</div>` : ''}
    </div>`);
  if (kern?.rijen?.length) { soorten.push({ soort: 'kern', label: kern.kop || 'Core Traits' }); bladen.push(`
    <div class="vk-blad vk-blad--kern">
      <div class="vk-kerntrekken">${esc(kern.kop || 'Core Traits')}</div>
      ${dlHtml(kern.rijen)}
    </div>`); }
  if (cast) { soorten.push({ soort: 'spellcasting', label: 'Spellcasting' }); bladen.push(`
    <div class="vk-blad vk-blad--kern">
      <div class="vk-kerntrekken">Spellcasting</div>
      ${dlHtml(SC.rijen(cast, _castData?.patronen))}
    </div>`); }

  // Klikken opent het venster met het hele verhaal, net als bij de features
  // eronder; de pijltjes houden hun klik bij zich.
  return `
    <div class="vk-kaart" style="--vk-kleur:${kleur};--vk-i:0" data-blad="0" data-bladen="${bladen.length}"
      ${beeld ? 'data-beeld="1"' : ''}
      title="Lees meer over ${esc(naam)}"
      onclick="window.vaardigheden.kaartOpen('${escArg(soort)}','${veilig}','${veiligB}')">
      <!-- **Het potlood staat buiten het spoor.** Het hing op de voorkant van
           de flipkaart, en een kaartje zonder afbeelding begon omgedraaid —
           dus juist bij de kaartjes die nog een plaat nodig hadden was de knop
           onbereikbaar. Buiten het spoor schuift hij niet mee en ligt hij
           altijd boven.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${isDM() ? `<button class="vk-beeldknop" title="Dit kaartje bewerken"
        onclick="event.stopPropagation();window.vaardigheden.kaartBewerken('${escArg(soort)}','${veilig}','${veiligB}')">${icon('pencil')}</button>` : ''}
      <div class="vk-spoor">${bladen.join('')}</div>
      <!-- Het balkje onderaan, niet twee pijltjes midden op de kaart: daar
           lagen ze over de tekst heen. Dezelfde vorm als onder de kolom met
           subclasses, waar je al zo bladert.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${bladen.length > 1 ? `
      <div class="vk-blader">
        <button class="tegel-pijl" title="Terug" aria-label="Vorige bladzijde"
          onclick="event.stopPropagation();window.vaardigheden.blader(this,-1)">${icon('chevron-left')}</button>
        ${soorten.map((b, i) => `<button class="tegel-punt${i ? '' : ' is-aan'}" title="${esc(b.label)}"
          onclick="event.stopPropagation();window.vaardigheden.bladNaar(this,${i})">${icon(_KAART_BLAD_ICOON[b.soort] || 'square')}</button>`).join('')}
        <button class="tegel-pijl" title="Verder" aria-label="Volgende bladzijde"
          onclick="event.stopPropagation();window.vaardigheden.blader(this,1)">${icon('chevron-right')}</button>
      </div>` : ''}
    </div>`;
}

// De kerngegevens van een class. Apart, want het kaartje én het venster
// erachter tonen ze allebei — en ze horen hetzelfde te zeggen.
// De volgorde van de PHB: Primary Ability, Hit Point Die, Saving Throws,
// Skills, Weapons, Armor.
// Wat de campagne zelf zette wint, veld voor veld, boven wat de app meebrengt.
// Een eigen class staat niet in `klasse-basis.json` en had daarom een leeg
// kaartje; de Artificer heeft er bewust maar de helft van.
function _basisVan(klasse) {
  const uitBron = _klasseBasis?.[klasse] || {};
  const eigen   = _bron?.prog?.classes?.[klasse]?.basis || null;
  const b = eigen ? { ...uitBron, ...eigen } : uitBron;
  // Waar een class mee cast staat op het tabblad Spellcasting en nergens anders.
  return _castData ? { ...b, castAbility: _castVan(klasse)?.ability || null } : b;
}

// Bijbeginnen in deze class. Dat stond alleen bij de level-up, waar de server
// het voorrekent — maar het is een eigenschap van de class, en de vraag "mag ik
// hier nog bij in?" stel je terwijl je naar het kaartje kijkt. Zelfde bestand
// als de server leest, dus één plek voor één feit.
//
// Er zijn achttien skills in het spel; mag je uit alle achttien kiezen, dan is
// dat "any" — net als bij de Skills-regel hierboven, waar een lege lijst
// hetzelfde betekent.
// **Eerst wat de campagne zegt, dan wat de app weet.** Dezelfde afspraak als
// bij `basis` (hit die, saves): leeg betekent "neem de SRD", zodat een latere
// verbetering daaraan vanzelf meekomt. Zonder dit kon een eigen class — de
// Artificer en de Blood Hunter hebben er geen — nooit een multiclass-eis
// krijgen, en een campagne die hem laat vallen kon dat nergens zeggen.
function _mcVan(klasse) {
  const eigen = _bron?.prog?.classes?.[klasse]?.multiclass;
  if (eigen && ((eigen.eisen || []).length || (eigen.keuze || []).length)) {
    return { eisen: [], keuze: [], training: [], keuzeTraining: [], ...eigen };
  }
  const n = String(klasse || '').trim().toLowerCase();
  const sleutel = Object.keys(_mcEisen || {}).find(k => k.toLowerCase() === n);
  return sleutel ? _mcEisen[sleutel] : null;
}
function _mcEisTekst(mc) {
  const ab = (e) => `${_AB_NAAM[e.ability] || e.ability} ${e.minimum}`;
  const delen = (mc.eisen || []).map(ab);
  if (mc.keuze?.length) delen.push(mc.keuze.map(ab).join(' or '));
  return delen.join(' and ');
}
function _mcTrainingTekst(mc) {
  const kaal = (w) => w.replace(/^(Skill|Tool): /, '');
  const delen = (mc.training || []).map(kaal);
  for (const k of mc.keuzeTraining || []) {
    const alleenSkills = k.waaruit.every(w => w.startsWith('Skill: '));
    const lijst = k.waaruit.map(kaal);
    delen.push(alleenSkills
      ? (lijst.length >= 18 ? `Choose any ${k.aantal} skill` : `Choose ${k.aantal} skill: ${lijst.join(', ')}`)
      : `Choose ${k.aantal}: ${lijst.join(', ')}`);
  }
  return delen.join(' · ');
}

// De tabel als tabel, niet als rijtje feiten: je leest hem van boven naar
// beneden om te zien wat er op jouw level staat. Hij leent `.akte-tabel` —
// de enige tabelstijl die de app heeft — en schuift mee als hij te breed is.
// Welke lijsten heeft deze class, of deze subclass? Afgelezen aan de kaartjes
// zelf, dus wat de campagne toevoegde staat er vanzelf bij.
function _klassekeuzesVan(klasse, sub = '') {
  const uit = new Map();
  for (const it of (_all || [])) {
    if (it.soort !== 'keuzeoptie' || it.bron !== klasse || (it.sub || '') !== sub) continue;
    if (!uit.has(it.sectie)) uit.set(it.sectie, { label: it.sectie, bij: it.bijFeature, uitleg: it.uitleg, opties: [] });
    uit.get(it.sectie).opties.push(it);
  }
  return [...uit.values()];
}

// **De aanhef hoeft maar één keer.** De Warlock heeft vier keuzelijsten die
// allemaal met "Eldritch Invocations: " beginnen; vier knoppen met diezelfde
// zes woorden aten de halve kaart op. Deelt een groep knoppen een aanhef, dan
// draagt alleen de kale lijst hem en houden de andere hun boek. De volledige
// naam blijft in de tooltip staan, en in het venster erachter.
function _keuzeKort(labels) {
  const kop = labels.map(l => (l.includes(': ') ? l.slice(0, l.indexOf(': ')) : l));
  const telling = {}; for (const k of kop) telling[k] = (telling[k] || 0) + 1;
  return labels.map((l, i) => (telling[kop[i]] > 1 && l.includes(': ') ? l.slice(kop[i].length + 2) : l));
}
const _klassekeuzeKnoppen = (klasse, sub = '') => {
  const lijsten = _klassekeuzesVan(klasse, sub);
  const kort = _keuzeKort(lijsten.map(l => l.label));
  return lijsten.map((l, i) => `
        <button class="vk-naar-spreuken" title="${esc(l.label)}${l.bij ? ` — waaruit ${esc(l.bij)} je laat kiezen` : ''}"
          onclick="event.stopPropagation();window.vaardigheden.klassekeuze('${escArg(klasse)}','${escArg(l.label)}','${escArg(sub)}')">
          ${icon('clipboard-list')} ${esc(kort[i])}</button>`).join('');
};

// **Een optie met tekst opent haar kaartje, een optie zonder wijst naar buiten.**
// Van een Blood Curse mag de tekst hier niet staan; dit zegt dan alleen dát hij
// bestaat, in dezelfde rij als een feature die we alleen bij naam kennen.
function _klassekeuzeHtml(klasse, label = '', sub = '') {
  const lijsten = _klassekeuzesVan(klasse, sub).filter(l => !label || l.label === label);
  if (!lijsten.length) return '';
  // Het vakje voor het level alleen als er in deze lijst iets in te zetten is.
  const metVak = (l) => l.opties.some(o => o.level || !_tekst(o));
  return lijsten.map(l => `
    <div class="vk-klassekeuze">
      ${l.bij || l.uitleg ? `<p class="dm-hint vk-klassekeuze-kop">${l.bij ? `Hoort bij <strong>${esc(l.bij)}</strong>. ` : ''}${esc(l.uitleg || '')}</p>` : ''}
      <div class="vd-subfeatures">
        ${l.opties.map(o => {
          const lvl = `${metVak(l) ? `<span class="vd-subfeature-lvl${o.level || !_tekst(o) ? '' : ' is-leeg'}">${o.level ? esc(String(o.level)) : _tekst(o) ? '' : icon('book-open')}</span>` : ''}
            <span class="vd-subfeature-naam">${esc(o.naam)}</span>`;
          if (_tekst(o)) return `<button class="vd-subfeature" onclick="window.vaardigheden.uitKaartVenster('${escArg(o.key)}')">${lvl}</button>`;
          const zoek = window.app?.bronLink?.(`${o.naam} ${sub || klasse}`, 'feature') || '';
          return `<a class="vd-subfeature vd-subfeature--elders" href="${esc(zoek)}" target="_blank" rel="noopener"
            title="${esc(o.naam)} opzoeken — de tekst staat in het boek, niet in de app">
            ${lvl}
            <span class="vd-subfeature-naslag">${icon('arrow-up-right')}</span>
          </a>`;
        }).join('')}
      </div>
      ${l.opties.some(o => o.level) || l.opties.some(o => !_tekst(o)) ? `<p class="dm-hint vk-tabel-bron">${
        l.opties.some(o => o.level) ? 'Een getal is het level dat hij vraagt. ' : ''}${
        l.opties.some(o => !_tekst(o)) ? 'Een pijltje wijst naar het boek: die tekst staat niet in de app.' : ''}</p>` : ''}
    </div>`).join('');
}

function _klasseTabelHtml(klasse, venster = false) {
  const t = _tabelVan(klasse);
  if (!t?.groepen?.length) return '';
  const koppen = [];
  for (const g of t.groepen) {
    for (const k of g.kolommen) koppen.push({ kop: k, titel: g.titel || '' });
  }
  // Een groep met een eigen titel (de spell slots) krijgt een kop erboven die
  // zijn kolommen overspant; zonder dat leest "1 2 3 4 5" als onzin.
  const heeftGroepkop = t.groepen.some(g => g.titel);
  const bovenrij = heeftGroepkop ? `<tr class="vk-tabel-groepkop">
      <th></th>
      ${t.groepen.map(g => `<th colspan="${g.kolommen.length}">${esc(g.titel || '')}</th>`).join('')}
    </tr>` : '';
  const rij = (lvl) => `<tr>
      <th>${lvl}</th>
      ${t.groepen.map(g => (g.rijen[lvl] || []).map(c => `<td>${esc(c)}</td>`).join('')).join('')}
    </tr>`;
  return `
    <div class="vk-klassetabel${venster ? ' in-venster' : ''}">
      <div class="vk-tabel-schuif${heeftGroepkop ? ' heeft-groepkop' : ''}">
        <table class="akte-tabel">
          <thead>
            ${bovenrij}
            <tr><th>Level</th>${koppen.map(k => `<th>${esc(k.kop)}</th>`).join('')}</tr>
          </thead>
          <tbody>${Array.from({ length: 20 }, (_, i) => rij(i + 1)).join('')}</tbody>
        </table>
      </div>
      <!-- Het lidwoord hoort bij de **titel**, niet bij de zin: "uit de
           Player's Handbook" klopt, "uit de Eberron: Forge of the Artificer"
           niet. Vandaar dat het in de naam zelf staat en er hier alleen "Uit"
           voor komt. -->
      <p class="dm-hint vk-tabel-bron">Uit ${esc(_drukNaam(t.druk))}.</p>
    </div>`;
}

// De naam van een druk zoals hij in een zin past, lidwoord en al.
const _DRUK_NAAM = {
  XPHB: "de Player's Handbook (2024)",
  EFA:  'Eberron: Forge of the Artificer',
};
const _drukNaam = (druk) => _DRUK_NAAM[druk] || String(druk || '');

function _klasseRijen(klasse) {
  const basis = _basisVan(klasse);
  return [
    AARD[basis.aard] ? ['Class Type', AARD[basis.aard].label] : null,
    basis.primary ? ['Primary Ability', basis.primary] : null,
    basis.hitDie ? ['Hit Point Die', `d${basis.hitDie} per ${klasse} level`] : null,
    basis.saves?.length
      ? ['Saving Throws', basis.saves.map(a => _AB_NAAM[a] || a).join(', ')] : null,
    // Engels, net als de rest van dit kaartje. "kies 3, vrij" stond tussen
    // Charisma, Simple en Light als enige in het Nederlands — en een skill
    // kiezen is een spelterm, geen Nederlandse zin.
    basis.skillAantal
      ? ['Skills', basis.skills?.length
          ? `Choose ${basis.skillAantal}: ${basis.skills.join(', ')}`
          : `Choose any ${basis.skillAantal}`]
      : null,
    basis.weapons ? ['Weapons', basis.weapons] : null,
    basis.armor   ? ['Armor Training', basis.armor] : null,
    basis.tools   ? ['Tools', basis.tools] : null,
    basis.castAbility
      ? ['Spellcasting', _AB_NAAM[basis.castAbility] || basis.castAbility] : null,
    ...(() => {
      // Wat de campagne zelf zette wint, veld voor veld — zoals bij de rest
      // van de Core Traits. Staat er niets, dan de tabel die de app meebrengt;
      // en voor een class die daar niet in staat (een eigen orde, de Blood
      // Hunter) is dit de enige plek waar het vandaan kan komen.
      const mc = _mcVan(klasse);
      const eis = String(basis.multiEis || '').trim() || (mc ? _mcEisTekst(mc) : '');
      const training = String(basis.multiTraining || '').trim() || (mc ? _mcTrainingTekst(mc) : '');
      return [
        eis ? ['Multiclassing', eis] : null,
        training ? ['Multiclass Training', training] : null,
      ];
    })(),
  ].filter(Boolean);
}

// De spell lists waar deze class of subclass uit leert, voor zover er iets op staat.
const _lijstenVan = (klasse, sub = '') => (_castVan(klasse, sub)?.lijst || []).filter(l => _spreukAantal?.get(l));

// ── De knop naar het klassespel ──────────────────────────────────────────────
// Elke class met een eigen spel krijgt er een knop voor op zijn kaartje: de
// rotswand bij de Barbarian, de klokkentoren bij de Cleric, de werkbank bij de
// Artificer. Hij werkt ook als je die class niet speelt — dan draait het spel
// op een verzonnen personage van level 20 en wordt er niets bewaard (zie
// `kijkDeuren` in klassekracht.js en de poort in api.js).
//
// Welke spellen dat zijn weet alleen de server, dus de knoppen komen ná de
// tekening binnen: hier staat een lege plek met de naam van de class erop, en
// `_spelKnoppenVullen()` hangt er de knoppen in zodra het antwoord er is. Een
// class zonder spel (Wizard, Fighter zonder masteries) houdt een lege plek —
// géén knop die zegt dat er niets is.
const _spelKlaar = new Set();
function _spelKnoppenVullen() {
  for (const plek of document.querySelectorAll('.vk-spel[data-klasse]')) {
    const klasse = plek.dataset.klasse;
    if (plek.dataset.klaar === klasse) continue;
    plek.dataset.klaar = klasse;
    window._klasseSpel?.deuren(klasse).then(({ deuren }) => {
      // Tussendoor weggeklikt of een andere class: dan hoort hier niets meer.
      if (plek.dataset.klasse !== klasse || !plek.isConnected) return;
      plek.innerHTML = (deuren || []).map(d => `
        <button class="vk-naar-spreuken vk-naar-spel" title="${esc(d.naam)} openen — je hoeft geen ${esc(klasse)} te zijn, er wordt niets bewaard"
          onclick="event.stopPropagation();window.vaardigheden.klasseSpel('${escArg(klasse)}','${escArg(d.spel)}')">
          ${icon(d.icoon)} ${esc(d.naam)}</button>`).join('');
    }).catch(() => {});
  }
}

function _klasseKaartHtml(klasse) {
  const basis = _basisVan(klasse);
  const data  = _bron?.prog?.classes?.[klasse];
  const uitleg = String(data?.desc || '').trim();
  const heeftSpreuken = _lijstenVan(klasse).length;
  // **Wat een class ís, niet wat hij heeft.** Hier stonden negen regels Core
  // Traits — hit die, saves, skills, trainingen — terwijl die allemaal ook in
  // het venster erachter staan. Een kaartje dat je omdraait hoort het verhaal
  // te vertellen, net als bij een subclass. Staat er geen verhaal, dan vallen
  // de gegevens terug: beter een half kaartje dan een leeg.
  // Een subclasskaartje droeg allang zijn soort, zijn ondertitel en de regel
  // **Uit** met zijn boek; een classkaartje geen van drieën. Dat is dezelfde
  // vraag en dus dezelfde vorm — en nu elk kaartje zijn bron draagt, hoort hij
  // ook hier te staan. Hij blijft staan als er een omschrijving is: anders dan
  // de Core Traits is dat geen samenvatting van wat eronder ligt.
  const uitRij = data?.boek ? [['Uit', data.boek]] : [];
  return _bladerKaartHtml({
    soort: 'class', naam: klasse, kleur: window._klasseKleur?.(klasse) || '#8a6d3f',
    icoon: _klasseIcoon(klasse), bijschrift: 'Class',
    onder: String(data?.ondertitel || '').trim(),
    uitleg,
    // De Core Traits hoeven niet meer te wijken voor de beschrijving: ze
    // hebben hun eigen bladzijde, met de vindplaats eronder.
    kern: { kop: 'Core Traits', rijen: [..._klasseRijen(klasse), ...uitRij] },
    cast: _castVan(klasse),
    extra: `
      ${_tabelVan(klasse) ? `
        <button class="vk-naar-spreuken" title="Wat er per level verandert"
          onclick="event.stopPropagation();window.vaardigheden.klasseTabel('${escArg(klasse)}')">
          ${icon('dice')} Class table</button>` : ''}
      ${heeftSpreuken ? `
        <button class="vk-naar-spreuken" title="De spreuken die deze class kan leren"
          onclick="event.stopPropagation();window.vaardigheden.naarSpreuken('${escArg(_lijstenVan(klasse)[0])}')">
          ${icon('book-open')} Spell list</button>` : ''}
      <span class="vk-spel" data-klasse="${esc(klasse)}"></span>
${_klassekeuzeKnoppen(klasse)}`,
  });
}

function _subklasseKaartHtml(klasse, sub) {
  const laag = _tweedeLaag(klasse);
  const data = laag?.bak?.[sub];
  if (!data) return '';
  const uitleg = String(data.desc || '').trim();
  const n = Object.values(data.levels || {}).reduce((t, a) => t + (a || []).length, 0);
  const levels = Object.keys(data.levels || {}).map(Number)
    .filter(l => (data.levels[l] || []).length).sort((a, b) => a - b);
  const veld = window._subSignatureVoor?.(sub);
  const label = laag.label;

  // "4 features" en "op level 3 · 6 · 10 · 14" stonden allebei op het kaartje
  // én in de lijst ernaast én in de kaartjes eronder. Drie keer hetzelfde
  // getal is twee keer te veel; wat hier overblijft is wat je nergens anders
  // ziet.
  const rijen = [
    veld ? ['Eigen veld', veld.feature] : null,
    data.boek ? ['Uit', data.boek] : null,
  ].filter(Boolean);

  return _bladerKaartHtml({
    soort: laag.soort, naam: sub, bron: klasse,
    kleur: _subVerf(laag, sub),
    icoon: veld?.icon || SOORTEN[laag.soort].icon, bijschrift: `${label} · ${klasse}`,
    // De eigen ondertitel van de DM, direct onder "Primal Path · Barbarian".
    onder: String(data.ondertitel || '').trim(),
    uitleg, rijen, cast: laag.soort === 'subclass' ? _castVan(klasse, sub) : null,
    extra: `
      ${n || uitleg ? '' : `<p class="vk-noot">Van deze ${laag.soort === 'variant' ? 'variant' : 'subklasse'} staat er geen tekst in de app — die komt uit het boek en mag daar niet uit overgenomen worden.</p>`}
      ${laag.soort === 'subclass' ? _klassekeuzeKnoppen(klasse, sub) : ''}`,
  });
}

// Een volk en een achtergrond kregen geen kaartje terwijl ze wel in de band
// stonden — dan klik je iets aan en er gebeurt alleen iets met de lijst
// eronder. Ze hebben minder harde getallen dan een klasse, dus het kaartje
// vertelt wat ze wél hebben: op welke levels je iets krijgt (een volk geeft
// niet alleen op 1 iets) en wat de onderdelen zijn.
// De drie kernregels van een species: eerst wat deze campagne zelf invulde,
// anders wat de app weet. Leeg laten betekent dus "neem de bron".
function _volkBasisVan(volk) {
  const eigen = _bron?.prog?.species?.[volk]?.basis || {};
  const bron = _volkBasis?.[volk] || {};
  const pak = (sleutel) => String(eigen[sleutel] || bron[sleutel] || '').trim();
  return { creatureType: pak('creatureType'), size: pak('size'), speed: pak('speed') };
}

// `kern: true` geeft alleen de drie regels waar het boek mee begint. De rest
// (Traits 3 · op level 1 · vanaf 1: …) zijn getallen óver de lijst eronder, en
// die staat er al — die vallen weg zodra er een omschrijving is. Creature Type,
// Size en Speed zijn geen afgeleide getallen maar inhoud, en horen er altijd.
function _volkRijen(volk, { kern = false, metOpties = false } = {}) {
  const data = _bron?.prog?.species?.[volk];
  if (!data) return [];
  const levels = Object.keys(data.levels || {}).map(Number)
    .filter(l => (data.levels[l] || []).length).sort((a, b) => a - b);
  const n = levels.reduce((t, l) => t + data.levels[l].length, 0);
  const vroeg = (data.levels?.[1] || []).map(f => f.name);
  // De keuze binnen het species staat bovenaan: dat is het eerste wat je kiest
  // als je er een speelt. De opties zijn echte houders (zie `_tweedeLaag`), dus
  // ze staan ook als kaartjes in de kolom ernaast — hier alleen hun namen.
  const laag = _tweedeLaag(volk);
  const opties = laag?.soort === 'variant' ? Object.keys(laag.bak) : [];
  const b = _volkBasisVan(volk);
  return [
    // In deze volgorde, want zo begint het boek: wát je bent, hoe groot, hoe snel.
    b.creatureType ? ['Creature Type', b.creatureType] : null,
    b.size ? ['Size', b.size] : null,
    b.speed ? ['Speed', b.speed] : null,
    // Moét je kiezen, dan zegt het kaartje dat erbij. Een Dragonborn zonder
    // Draconic Ancestry is niet af; een Half-Elf die niets koos wel.
    (kern && !metOpties) ? null : (opties.length
      ? [laag.label + (_bron?.prog?.species?.[volk]?.variantVerplicht === false ? '' : ' (verplicht)'),
         opties.join(' · ')]
      : null),
    kern ? null : (n ? ['Traits', String(n)] : null),
    kern ? null : (levels.length ? ['Op level', levels.join(' · ')] : null),
    kern ? null : (vroeg.length ? ['Vanaf 1', vroeg.join(', ')] : null),
  ].filter(Boolean);
}

function _volkKaartHtml(volk) {
  const data = _bron?.prog?.species?.[volk];
  if (!data) return '';
  const n = Object.values(data.levels || {}).reduce((t, a) => t + (a || []).length, 0);
  const uitleg = String(data.desc || '').trim();
  // Zoals bij een class: het kaartje vertelt wat dit volk ís. "Traits 3 · op
  // level 1 · vanaf 1: Flight, Talons" zijn getallen over de lijst eronder, en
  // die staat er al. Zonder beschrijving vallen ze terug, want dan heeft het
  // kaartje niets anders te zeggen.
  // De volledige titel, niet de afkorting: op het kaartje is er plaats voor,
  // en "MPMM" moet je weten. De afkorting blijft waar ze hoort — in het
  // hoekje van een featurekaartje, waar geen regel bij past.
  const boek = data.boek || _boekVol(_volkBasis?.[volk]?._boek);
  const uitRij = boek ? [['Uit', boek]] : [];
  return _bladerKaartHtml({
    soort: 'species', naam: volk, kleur: '#1a6a50',
    icoon: SPECIES_ICOON[volk] || 'user', bijschrift: 'Origin',
    onder: String(data.ondertitel || '').trim(),
    uitleg,
    // "Traits 3 · op level 1 · vanaf 1: Flight, Talons" zijn getallen óver de
    // lijst eronder, en die staat er al; `kern` geeft de drie regels waar het
    // boek mee begint. **Uit welk boek hoort daarbij**, en niet bij het
    // verhaal: zo heeft de beschrijving de hele bladzijde voor zich.
    kern: { kop: 'Core Traits', rijen: [..._volkRijen(volk, { kern: true }), ...uitRij] },
    extra: `
      ${n ? '' : (() => {
        // "Niets in de app" was te somber zodra we zijn traitnamen kennen: er
        // staat dan wél iets, alleen niet de tekst erbij.
        const e = _eldersAanvulling('species', volk, data).length;
        return `<p class="vk-noot">${e
          ? `${e} ${e === 1 ? 'trait' : 'traits'} bij naam bekend — hun tekst staat in het boek.`
          : 'Van dit volk staat er niets in de app.'}</p>`;
      })()}
`,
  });
}

// Een achtergrond is één ding met vaste onderdelen; die lezen als rijen,
// niet als getallen.
// Welk featkaartje hoort bij deze tekst? Exact, en anders zonder het stukje
// tussen haakjes — dat is in 2024 de variant en niet de naam.
function _featKaartVoor(tekst) {
  const heel = String(tekst || '').trim();
  const kaal = heel.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const norm = (x) => String(x || '').trim().toLowerCase();
  const feats = (_all || []).filter(x => x.soort === 'feat' || x.soort === 'boon');
  const exact = feats.find(f => norm(f.naam) === norm(heel))
             || feats.find(f => norm(f.naam) === norm(kaal));
  if (exact) return exact;
  // **Soms is het een zin.** De Haunted One geeft "Survivor or a Dark Gift feat
  // of your choice": dat is geen featnaam, maar er staat er wel een in. We
  // zoeken de langste featnaam die erin voorkomt — langste eerst, zodat
  // "Magic Initiate" wint van "Magic" en niet andersom.
  const zin = norm(heel);
  if (!zin || zin.length > 160) return null;
  return [...feats]
    .filter(f => norm(f.naam).length >= 4)
    .sort((a, b) => b.naam.length - a.naam.length)
    .find(f => new RegExp(`\\b${norm(f.naam).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(zin)) || null;
}

function _achtergrondRijen(naam) {
  const data = _bron?.backgrounds?.[naam];
  if (!data) return [];
  const delen = Object.values(data.levels || {}).flat().filter(Boolean);
  const rij = (kop) => delen.find(d => String(d.name || '').toLowerCase() === kop.toLowerCase())?.desc || '';
  // De feat die je van deze background krijgt staat ook als kaartje in het
  // Heldenboek, en dan wil je erheen kunnen. In het boek heet hij "Magic
  // Initiate (Cleric)" en in de lijst gewoon "Magic Initiate": de haakjes
  // zeggen wélke spreuklijst, niet welke feat.
  const feat = rij('Feat');
  const featKaart = feat ? _featKaartVoor(feat) : null;
  // **Alles wat erin zit, onder zijn eigen naam.** Dit waren vier vaste rijen
  // met een eigen etiket erop ("Skills" boven Skill Proficiencies), en dat
  // ging twee keer mis zodra er meer dan de zestien van 2024 in kwamen: het
  // zocht naar "Tool Proficiency" terwijl 91 van de 133 "Tool Proficiencies"
  // heten — die rij viel dus weg — en Languages (49), Equipment (133) en
  // Feature (59) stonden er helemaal niet bij.
  //
  // Nu leidt de volgorde en niet de lijst: wat hieronder staat komt eerst en
  // in deze volgorde, en wat een background verder nog draagt komt erachteraan.
  // Zo kan de DM er een onderdeel bij verzinnen zonder dat deze functie het
  // hoeft te weten.
  // Een voorwaarde staat vooraan: "deze background bestaat alleen in
  // Planescape" is het eerste wat je wilt weten, nog vóór wat hij geeft.
  const VOLGORDE = ['Prerequisite', 'Ability Scores', 'Feat', 'Skill Proficiencies',
                    'Tool Proficiency', 'Tool Proficiencies', 'Languages', 'Equipment', 'Feature'];
  const gezien = new Set();
  const uit = [];
  const zet = (d) => {
    const n = String(d?.name || '').trim();
    if (!n || gezien.has(n.toLowerCase())) return;
    gezien.add(n.toLowerCase());
    const tekst = String(d.desc || '').trim();
    // **Een leeg onderdeel blijft staan voor de DM.** De Feature van een
    // oudere background draagt alleen een naam — "Safe Haven" — en zijn tekst
    // staat in het boek. Die rij hoort dus leeg te beginnen en zichtbaar te
    // zijn, anders is er niets om op te klikken om hem te vullen. Een speler
    // ziet geen lege rijen.
    if (!tekst) { if (isDM()) uit.push([n, '—']); return; }
    if (n === 'Feat' && featKaart) {
      // `stopPropagation`: op het kaartje zit de klik óók op de hele kaart (die
      // opent de background), en zonder dit wonnen ze van elkaar — je klikte
      // op de feat en kreeg de background.
      uit.push(['Feat', tekst, `<button class="vd-rij-knop" title="Bekijk ${esc(featKaart.naam)}"
        onclick="event.stopPropagation();window.vaardigheden.open('${escA(featKaart.key)}')">${esc(tekst)} ${icon('arrow-up-right')}</button>`]);
      return;
    }
    uit.push([n, tekst]);
  };
  for (const kop of VOLGORDE) zet(delen.find(d => String(d.name || '').toLowerCase() === kop.toLowerCase()));
  for (const d of delen) zet(d);
  return uit;
}

// Dezelfde kaart als een class, een species en een subclass. Hij was als enige
// nog plat — en daarmee de enige zonder plaat, terwijl een achtergrond juist
// een beeld verdient: het is waar je vandaan komt.
function _achtergrondKaartHtml(naam) {
  const data = _bron?.backgrounds?.[naam];
  if (!data) return '';
  const vaste = _achtergrondRijen(naam);
  const uitleg = String(data.desc || '').trim();
  return _bladerKaartHtml({
    soort: 'background', naam, kleur: '#962058', icoon: 'scroll-text',
    bijschrift: 'Background', onder: String(data.ondertitel || '').trim(),
    uitleg,
    kern: { kop: 'Eigenschappen', rijen: [...vaste, ...(data.boek ? [['Uit', data.boek]] : [])] },
    extra: `
      ${vaste.length ? '' : '<p class="vk-noot">Van deze background staat er niets in de app.</p>'}
`,
  });
}

// ── Vier deuren ─────────────────────────────────────────────────────────────
// Dit tabblad begon als een platte lijst van features: je kon "Superiority
// Dice" vinden, maar niet "Battle Master". Daar kwam een band overheen met élke
// class, elk species en elke background als knop — veertig stuks naast elkaar,
// plus een filterbalk, plus vijfhonderd kaartjes eronder. Alles stond er, en
// juist daarom zag je niets.
//
// Nu zijn het **vier deuren**, en achter elke deur ligt precies één laag:
//
//   Classes   → alle classes → die class + haar subclasses + features
//   Species   → de species        → dat species + zijn traits
//   Backgrounds → de backgrounds  → die background + wat ze geeft
//   Feats & Epic Boons            → meteen de lijst; die hebben geen tweede laag
//
// Wat je zoekt loopt er dwars doorheen: typ iets en je krijgt resultaten uit
// alles, ongeacht welke deur openstond. Zo hoeft de indeling nooit in de weg te
// staan van "waar stond dat ook alweer".
const _DEUREN = [
  // **De klassekeuzes van een subclass stonden hier als `keuze`.** Eerst achter
  // Feats, daarna hier — maar ze hoorden nergens: een optie van een feature is
  // geen kaartje, net zoals Dreadnaught, Guardian en Infiltrator van *Armor
  // Model* er geen zijn. Wat je kunt kiezen staat in de tekst van de feature en
  // in het keuzelijstje waarmee je het gebruikt.
  { id: 'class',      label: 'Classes',            soorten: ['class', 'subclass', 'keuzeoptie'], icoon: 'swords', kleur: '#a03810' },
  // **`variant` hoort erbij.** De tweede laag van een species kwam later dan
  // deze regel, en zonder hem viel elk traitkaartje van een subspecies al bij
  // de deur af: je kon er een maken, hij stond in het bestand, en je zag hem
  // nooit. Bij Classes stond `subclass` er van begin af aan wel bij.
  { id: 'species',    label: 'Species',            soorten: ['species', 'variant'], icoon: 'user',       kleur: '#1a6a50' },
  { id: 'background', label: 'Backgrounds',        soorten: ['background'],        icoon: 'scroll-text', kleur: '#962058' },
  { id: 'feats',      label: 'Feats & Epic Boons', soorten: ['feat', 'boon'], icoon: 'zap', kleur: '#1e4a8a' },
  // **De spreuken wonen hier ook.** Ze stonden in het Archief, en dat was de
  // enige plek waar iets hoorde dat een personage kan zijn of kennen. Je zag
  // het aan de naden: een feat die een spreuk geeft linkt naar een ander
  // tabblad, de personagemaker zet spreukkaarten naast zijn class- en
  // speciestegels, en Spellcasting verwijst naar een lijst die elders staat.
  //
  // Deze deur filtert niet maar **gaat ergens heen**: de spreukenbibliotheek
  // heeft zijn eigen scherm met eigen filters en een eigen venster, en dat
  // hier nog eens nabouwen zou een tweede bibliotheek opleveren.
  { id: 'spreuken',   label: 'Spells',             soorten: [], icoon: 'sparkles', kleur: '#5a2e8a',
    sectie: 'spreuken', module: 'spreuken' },
  // **Conditions.** Veertig toestanden waar een personage in kan staan, en ze
  // waren nergens als lijst te zien — terwijl "wat betekent Restrained ook
  // alweer?" precies de vraag is die aan tafel valt. Breed opgevat: niet
  // alleen de condities uit het boek, maar ook de situaties (Dodging, Hidden,
  // Cover) en wat je van je class of subclass krijgt (Raging, Wild Shape,
  // Twilight Sanctuary, Steady Aim). Die laatste groep is juist de reden dat
  // zo'n lijst nut heeft: die staan nergens anders bij elkaar.
  { id: 'conditions', label: 'Conditions',         soorten: ['conditie', 'situatie', 'klassestaat'],
    icoon: 'shield-half', kleur: '#8a2a2a' },
  // **Beasts.** Eenennegentig uit de SRD plus wat de campagne zelf aan Beasts
  // heeft. Ze horen hier omdat een speler ze krijgt: een Druid wordt er een
  // (Wild Shape), een Ranger of Artificer krijgt er een als metgezel, en een
  // caster roept er een op. De lijst bestond al — maar alleen ín de Wild
  // Shape-kiezer, waar je moest kiezen zonder eerst te kunnen lezen.
  //
  // De tweede laag is de **CR**: dat is precies waar het om draait als je kiest
  // wat je kunt worden, en waar je op level 2, 4 en 8 een andere grens hebt.
];
const _DEUR = id => _DEUREN.find(d => d.id === id);
// Welke deuren meteen hun lijst tonen in plaats van eerst een tegelrij — zie
// `_bandHtml`. Eén set, zodat de band en het raster niet uit de pas lopen.
const _ZONDER_TWEEDE_LAAG = new Set(['feats', 'background', 'conditions']);
// Hoe heet het ding dat je achter deze deur toevoegt?
// Welke soort de editor moet openen voor een nieuwe achter die deur.
const _NIEUW_SOORT  = { class: 'class', species: 'species', background: 'background', feats: 'feat' };

// Welke deur staat open, en waar sta je daarbinnen.
let _deur = null;
// Welke subclasses er aangevinkt staan. **Een Set, geen enkele waarde**: aan
// tafel vergelijk je ze (wat krijgt een Berserker dat een Zealot niet krijgt?),
// en dat kan alleen als je er meer dan één tegelijk kunt aanzetten.
// **Op level, of per sectie?** Vink je twee of drie subclasses aan, dan liggen
// hun features door de hele lijst verspreid — alles staat op level, en juist
// het verschil tussen die subclasses (de reden dát je ze aanvinkt) verdwijnt in
// de bulk. Twee standen dus:
//   level   — de tijdlijn van één personage: wat krijg ik op 6? (standaard)
//   sectie  — eerst de class, dan elke subclass onder zijn eigen kop: wat
//             krijgt een Berserker dat een Zealot niet krijgt?
// De keuze hoort bij de kijker en niet bij de campagne, dus `localStorage` —
// zelfde afspraak als de uitgewaaierde favorietenstapel.
let _volgorde = 'level';
try { if (localStorage.getItem('vdVolgorde') === 'sectie') _volgorde = 'sectie'; } catch { /* privémodus */ }

// Onder welke kop valt dit kaartje? Een subclass-feature onder zijn subclass,
// al het andere onder de class zelf.
// Een keuzeoptie draagt de naam van zijn lijst ("Blood Curses"): die wordt de
// kop boven zijn eigen rij, en dát kopje is het onderscheid met een feature.
// Hoort de lijst bij een subclass, dan staat die erachter: je kunt er meer
// naast elkaar aanvinken.
const _sectieVan = (it) => (it.soort === 'keuzeoptie' && it.sectie) ? (it.sub ? `${it.sectie} · ${it.sub}` : it.sectie)
  : (((it.soort === 'subclass' || it.soort === 'variant') && it.sub) ? it.sub : '');

// De knop heeft alleen zin als de lijst écht gemengd is: binnen één class, met
// minstens één subclass aangevinkt. Daarbuiten zou hij een keuze aanbieden die
// niets verandert.
function _volgordeKeuzeZinvol() {
  if ((_filters.q || '').trim()) return false;      // tijdens zoeken is relevantie de volgorde
  return !!_filters.bron && _subAan.size > 0;
}

let _subAan = new Set();
// **Wat je aanvinkt blijft staan.** Je vinkt twee subclasses aan om ze te
// vergelijken, klikt door naar een feature en komt terug — en dan stond je
// weer bij de kale class. Zo werd het ook gemeld. Het is een keuze van de
// **kijker** en niet van de campagne (net als de volgorde op level of per
// sectie en de uitgewaaierde favorietenstapel), dus `localStorage`, en **per
// class**: wat je bij een Barbarian aanvinkt zegt niets over een Bard.
const _SUB_SLEUTEL = (bron) => `vdSub:${String(bron || '').toLowerCase()}`;
const _subLaad = (bron) => {
  if (!bron) return new Set();
  try {
    const rauw = JSON.parse(localStorage.getItem(_SUB_SLEUTEL(bron)) || '[]');
    return new Set(Array.isArray(rauw) ? rauw.filter(x => typeof x === 'string') : []);
  } catch { return new Set(); }   // privémodus, of iets anders in die sleutel
};
const _subBewaar = (bron) => {
  if (!bron) return;
  try {
    if (_subAan.size) localStorage.setItem(_SUB_SLEUTEL(bron), JSON.stringify([..._subAan]));
    // Niets aangevinkt is ook een keuze — dan hoort de sleutel weg te zijn en
    // niet als lege lijst te blijven liggen.
    else localStorage.removeItem(_SUB_SLEUTEL(bron));
  } catch { /* privémodus */ }
};

// **De plaat op een deur komt uit één bak**, voor alle voorpagina's dezelfde:
// `meta.deurbeelden['naslag:<deur>']`. Wat er vóór die bak al stond
// (`meta.heldenboek.beelden`) blijft de terugval, dus er is niets te migreren
// — en de nieuwe deuren (Conditions, Beasts) kunnen er nu ook een krijgen. Dat
// kon niet: de oude route had een vaste lijst van vier.
function _deurBeeld(id) {
  const nieuw = window.app?.state?.meta?.deurbeelden?.[`naslag:${id}`];
  if (nieuw) return `/api/files/${esc(nieuw)}`;
  const oud = window.app?.state?.meta?.heldenboek?.beelden?.[id];
  return oud ? `/api/files/${esc(oud)}` : '';
}

// Hoeveel zit er achter een deur? Bij Classes tellen we de classes zelf, niet
// hun features — "12" zegt meer dan "419".
function _deurTelling(d) {
  if (d.id === 'spreuken') return _spreukTelling ?? '';
  if (d.id === 'class') return Object.keys(_bron?.prog?.classes || {}).length;
  if (d.id === 'species' || d.id === 'background') return _bandBronnen(d).length;
  return (_all || []).filter(x => d.soorten.includes(x.soort)).length;
}

function _bandBronnen(groep) {
  const uit = new Map();
  // Eerst wat er in de progressie staat, ook als er nog geen enkele feature in
  // hangt: een class die je net begon hoort meteen zichtbaar te zijn. Hij werd
  // hiervoor uit de **features** afgeleid, dus een lege class bestond niet tot
  // je er iets in zette — en dan zoek je naar iets wat je net hebt aangemaakt.
  const houders = groep.id === 'class' ? Object.keys(_bron?.prog?.classes || {})
    : groep.id === 'species' ? Object.keys(_bron?.prog?.species || {})
    : groep.id === 'background' ? Object.keys(_bron?.backgrounds || {})
    : [];
  for (const naam of houders) uit.set(naam, 0);
  for (const it of (_all || [])) {
    // Alleen wat **direct** onder deze houder hangt. De features van een
    // subclass en de traits van een variant hangen onder hun eigen kaartje in
    // de kolom ernaast; op de tegel van de class of het species zouden ze de
    // telling opblazen met wat je daar niet ziet staan.
    if (it.soort !== groep.id) continue;
    const naam = groep.id === 'background' ? it.naam : it.bron;
    if (!naam) continue;
    uit.set(naam, (uit.get(naam) || 0) + 1);
  }
  return [...uit.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

// De subclasses van een class, met hoeveel er van bekend is. Eén zonder
// features blijft staan — juist dán wil je zien dát ze bestaat en dat er niets
// van in de app staat.
function _bandSubklassen(houder) {
  const laag = _tweedeLaag(houder);
  if (!laag) return [];
  return Object.entries(laag.bak)
    .map(([naam, data]) => [naam, Object.values(data.levels || {}).reduce((n, a) => n + (a || []).length, 0)])
    .sort((a, b) => a[0].localeCompare(b[0]));
}

// ── Laag 0: vier staande kaarten ────────────────────────────────────────────
// Hoog in plaats van breed, met het icoon, het aantal en de naam gecentreerd en
// verder niets. Een ondertitel las als uitleg bij een knop; wat erachter ligt
// zie je zodra je klikt, en dat is sneller dan het te lezen.
// Hoeveel spreuken er zijn. De bibliotheek laadt lui, dus dit getal komt pas
// als zij binnen is; tot dan staat er niets in plaats van een nul die liegt.
let _spreukTelling = null;
function _spreukTellingLaden() {
  if (_spreukTelling !== null) return;
  window.spreuken?.alle?.().then(l => {
    _spreukTelling = (l || []).length;
    if (!_deur && !_zoekt()) _bandHerteken();
    if (window.app?.state?.activeSection === 'vaardigheden') _nbBij();
  }).catch(() => { /* dan blijft het getal weg */ });
}

function _deurenHtml() {
  _spreukTellingLaden();
  // Een deur van een module die uitstaat bestaat niet — zelfde regel als
  // overal: uit is weg, niet grijs.
  return `<div class="vd-deuren">${_DEUREN.filter(d => !d.module || window._moduleAan?.(d.module) !== false).map(d => {
    const beeld = _deurBeeld(d.id);
    return `<div class="vd-deur-wrap">
      <button class="vd-deur" style="--vd-kleur:${d.kleur}" onclick="window.vaardigheden.deur('${d.id}')">
        ${beeld ? `<span class="vd-deur-beeld" style="background-image:url('${beeld}')"></span>` : ''}
        <span class="vd-deur-icoon">${icon(d.icoon)}</span>
        <span class="vd-deur-telling">${_deurTelling(d)}</span>
        <span class="vd-deur-naam">${esc(d.label)}</span>
        <!-- De laag eronder, kleiner. Alleen bij de classes: daar is het de
             tweede helft van het antwoord ("veertien classes, en honderd
             subclasses om uit te kiezen"). Bij de species niet — vijf van de
             negenenvijftig hebben varianten, dus dat getal zegt vooral iets
             over die vijf.
             (Geen backticks in commentaar hierbinnen: template literal.) -->
        ${d.id === 'class' ? (() => {
          const n = Object.keys(_bron?.prog?.classes || {})
            .reduce((t, k) => t + _bandSubklassen(k).length, 0);
          return n ? `<span class="vd-deur-onder">${n} subclasses</span>` : '';
        })() : ''}
      </button>
      ${isDM() ? `<button class="vd-deur-beeldknop" title="Een afbeelding bij deze kaart kiezen"
        onclick="event.stopPropagation();window.vaardigheden.deurBeeld('${d.id}')">${icon('image')}</button>` : ''}
    </div>`;
  }).join('')}</div>`;
}

// ── Laag 1: de keuzes achter een deur ───────────────────────────────────────
function _tegelsHtml(d) {
  const rijen = _bandBronnen(d);
  // Wat deze campagne niet heeft maar wel bestaat. Alleen bij species: bij de
  // classes zit die lijst in de subclasskolom, en backgrounds hebben er geen.
  const elders = d.id === 'species'
    ? _alleVolken.filter(v => !rijen.some(([n]) => n.toLowerCase() === v.toLowerCase())).sort()
    : [];
  if (!rijen.length && !elders.length) return `<p class="spreuk-empty">Hier staat nog niets in.</p>`;
  const icoonVan = (naam) => d.id === 'class' ? _klasseIcoon(naam)
    : d.id === 'species' ? (SPECIES_ICOON[naam] || 'user') : 'scroll-text';
  // Geen plustegel meer tussen de keuzes, en geen plusknop onder de
  // subclasses: er staat er één in de kopbalk naast de hulpknop, en die weet
  // zelf waar je staat. Een knop per onderdeel was hetzelfde gebaar op vier
  // plekken.
  return `<div class="vd-tegels">${rijen.map(([naam], i) => {
    // **Eerst de plaat van de houder zelf** — die heeft de DM bij Barbarian of
    // Dragonborn gezet, en dat is het portret dat bij die keuze hoort. Pas als
    // die er niet is pakken we de eerste plaat die onder hem hangt; dat was
    // eerst de enige weg, en omdat een feature zijn beeld van zijn class érft
    // (en dus zelf geen `img` heeft) bleven de meeste tegels leeg.
    const beeld = _hbBeeld(d.id === 'background' ? 'background' : d.id, naam)
      || _tegelBeeld(x => d.soorten.includes(x.soort)
        && (d.id === 'background' ? x.naam === naam : x.bron === naam));
    const subs = d.id === 'class' ? _bandSubklassen(naam).length : 0;
    // Een species met varianten: dát is wat je hier wilt weten, net als het
    // aantal subclasses bij een class. Maar 55 van de 62 hebben er geen, en
    // "geen varianten" op 55 tegels vertelt niemand iets — dan is het aantal
    // traits het enige dat er te melden valt, en bij een leeg species is
    // "nog leeg" juist het signaal waar je op zoekt tijdens het nalopen.
    const varN = d.id === 'species' ? Object.keys(_houderVan('species', naam)?.varianten || {}).length : 0;
    const tweedeLaag = d.id === 'class' ? (subs ? `${subs} subclasses` : '')
      : d.id === 'species' ? (varN ? `${varN} ${varN === 1 ? 'variant' : 'varianten'}` : '')
      : '';
    // **Hangen onder deze keuze eigen platen, dan laat de tegel ze zien.**
    // Een class is zijn subclasses; wat een Bard is zie je sneller aan tien
    // beelden dan aan het woord "Bard". Alleen bij hover, en alleen als er
    // echt meer dan één is — anders beweegt er iets zonder dat het iets zegt.
    const onder = d.id === 'class' ? _bandSubklassen(naam).map(([n]) => _hbBeeld('subclass', n))
      : d.id === 'species' ? Object.keys(_houderVan('species', naam)?.varianten || {}).map(n => _hbBeeld('variant', n))
      : [];
    const reeks = [beeld, ...onder].filter(Boolean).filter((x, k, a) => a.indexOf(x) === k);
    return `<button class="vd-tegel" style="--vd-kleur:${d.kleur};--vd-i:${i}" data-letter="${esc(nb.letter(naam))}"
      ${reeks.length > 1 ? `data-beelden="${esc(JSON.stringify(reeks))}"
      onmouseenter="window.vaardigheden.tegelReeks(this,1)"
      onmouseleave="window.vaardigheden.tegelReeks(this,0)"` : ''}
      onclick="window.vaardigheden.kies('${escArg(naam)}')">
      ${beeld ? `<span class="vd-tegel-beeld" style="background-image:url('${beeld}')"></span>` : ''}
      <!-- Het icoon is een vangnet, geen versiering: staat de plaat er, dan zegt
           die al wat dit is en is een penning in de hoek alleen maar drukte. -->
      ${beeld ? '' : `<span class="vd-tegel-icoon">${icon(icoonVan(naam))}</span>`}
      <span class="vd-tegel-naam">${esc(naam)}</span>
      <!-- **Alleen de naam, het icoon en de laag eronder.** Hoeveel features
           of traits er samen onder hangen zegt niets wat je op dit scherm
           wilt weten: het is de optelsom van alles wat je een laag dieper los
           ziet staan, en het verschilt ook nog eens per bron of het er al in
           staat. Heeft hij niets onder zich, dan staat er niets — een lege
           regel zegt genoeg.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <span class="vd-tegel-meta">${esc(tweedeLaag)}</span>
    </button>`;
  }).join('')}
  ${elders.map((naam, i) => {
    const varN = _eldersVarianten(naam).length;
    return `<div class="vd-tegel vd-tegel--elders" style="--vd-kleur:${d.kleur};--vd-i:${rijen.length + i}">
      ${isDM() ? `<label class="vd-tegel-vink" title="Zet ${esc(naam)} in deze campagne">
        <input type="checkbox" onchange="window.vaardigheden.volkAan('${escA(naam)}')"></label>` : ''}
      <span class="vd-tegel-icoon">${icon(SPECIES_ICOON[naam] || 'user')}</span>
      <span class="vd-tegel-naam">${esc(naam)}</span>
      <span class="vd-tegel-meta">${varN ? `${varN} varianten · ` : ''}elders</span>
    </div>`;
  }).join('')}</div>`;
}

// Eén timer voor het hele scherm: er kan maar één tegel tegelijk onder de muis
// liggen, en twee lopende intervallen zouden elkaars plaat overschrijven.
let _reeksTimer = null;
function _tegelReeks(el, aan) {
  clearInterval(_reeksTimer);
  const vlak = el.querySelector('.vd-tegel-beeld');
  if (!vlak) return;
  let lijst = [];
  try { lijst = JSON.parse(el.dataset.beelden || '[]'); } catch { /* geen reeks */ }
  if (!aan || lijst.length < 2) {
    if (lijst[0]) vlak.style.backgroundImage = `url('${lijst[0]}')`;
    return;
  }
  let i = 0;
  _reeksTimer = setInterval(() => {
    i = (i + 1) % lijst.length;
    vlak.style.backgroundImage = `url('${lijst[i]}')`;
  }, 850);
}

// Een portret achter een tegel: de eerste afbeelding die de DM aan iets uit die
// groep hing. Er is geen apart "beeld per class"-veld; hoe meer hij er plaatst,
// hoe rijker dit scherm vanzelf wordt.
function _tegelBeeld(filter) {
  const met = (_all || []).find(x => x.img && filter(x));
  return met ? `/api/files/${esc(met.img)}` : '';
}

// ── Laag 2: de subclasses als kolom, aanvinkbaar ────────────────────────────
// Bekijken én aanvinken, en meer dan één tegelijk: zo zie je wat een Berserker
// krijgt bovenop wat elke Barbarian al heeft, en kun je twee subclasses naast
// elkaar leggen. Het oogje opent het kaartje, het vinkje voegt zijn features
// toe aan het raster hiernaast.
// Dezelfde penning als rechtsonder op een kaartje: waar deze subclass vandaan
// komt, in drie tekens. In de kolom stond het boek alleen bij de rijen die
// elders bestaan, en dan als hoofdletters middenin de regel — terwijl een
// subclass die je wél hebt net zo goed uit een boek komt.
// ── De tweede laag: subclasses, of varianten ────────────────────────────────
// Ze lagen vier aan vier in een kolom naast de kaart, met een bladerknop
// eronder; bij een Fighter moest je dus drie keer bladeren om te zien wat er te
// kiezen viel, terwijl er een half scherm leeg naast stond. Nu staan ze er
// allemaal, in een rij boven de kaarten: daar blijft hij liggen als je iets
// aantikt. Tekenen doet `naslag.js`.
let _eldersOpen = false;
function _subRijHtml(klasse) {
  const laag = _tweedeLaag(klasse);
  const eigen = _bandSubklassen(klasse);
  // Wat er buiten deze campagne nog bestaat. Bij een class komt dat uit
  // `subclasses-elders.json`, bij een species uit de varianten die we bij naam
  // kennen: bij Genasi zit álles in de variant.
  const boeken = _elders?.boeken || {};
  const elders = (laag?.soort === 'variant'
      ? _eldersVarianten(klasse).map(naam => ({ naam, boek: '', variant: true }))
      : (_elders?.klassen?.[klasse] || []).map(x => ({ naam: x.naam, boek: boeken[x.boek] || x.boek || '' })))
    .filter(x => !eigen.some(([n]) => n.toLowerCase() === String(x.naam).toLowerCase()))
    .map(x => ({ ...x, code: _boekKort(x.boek) }));
  return nb.subrij({
    woord: laag?.soort === 'variant' ? 'Varianten' : 'Subclasses', dm: isDM(), open: _eldersOpen, elders,
    eigen: eigen.map(([naam]) => ({
      naam, aan: _subAan.has(naam), boek: laag?.bak?.[naam]?.boek || '', code: _boekKort(laag?.bak?.[naam]?.boek),
      beeld: _hbBeeld(laag?.soort || 'subclass', naam) || '', kleur: _subVerf(laag, naam),
    })),
  });
}
// Dezelfde kleur als op zijn kaart en op zijn features.
const _subVerf = (laag, naam) => nb.zichtbaar(laag?.bak?.[naam]?.kleur || window._subSignatureVoor?.(naam)?.kleur
  || (laag?.soort === 'variant' ? '#2a8a60' : '#5a2e8a'));

// De keuze staat boven de lijst die hij verandert, naast de tekens — daar ontstaat
// de vraag ("ik heb er nu drie aan, laat me ze vergelijken") en daar hoort het
// antwoord. Hij verschijnt pas zodra er iets aangevinkt is, want zonder
// subclass is er niets te groeperen.
function _volgordeKnopHtml() {
  if (!_volgordeKeuzeZinvol()) return '';
  const knop = (v, label, titel) => `<button class="vd-volgorde-knop${_volgorde === v ? ' is-aan' : ''}"
    title="${esc(titel)}" onclick="window.vaardigheden.volgorde('${v}')">${esc(label)}</button>`;
  return `<div class="vd-volgorde">
    <span class="vd-volgorde-lbl">Sorteer</span>
    ${knop('level', 'op level', 'Alles door elkaar in de volgorde waarin je het krijgt')}
    ${knop('sectie', 'per sectie', 'Eerst de class, dan elke subclass onder zijn eigen kop')}
  </div>`;
}
// Welke subclass de kaart naast die van de class laat zien: de laatste die je
// aantikte. Vergelijk je er twee, dan staan hun features allebei in de lijst en
// blader je tussen hun kaarten.
let _subKaart  = null;

const _zoekt = () => !!(_filters.q || '').trim();

function _bandHtml() {
  const d = _DEUR(_deur);
  // Tijdens het zoeken: wie zelf zo heet. "Battle Master" is geen feature en lag
  // dus nergens, terwijl je er vaak juist naartoe wilt.
  if (_zoekt()) return nb.houders(_houderTreffers(d));
  if (!d) return `${nb.vanJou(_vanJou)}<div class="vaardig-band">${_deurenHtml()}</div>`;
  // Feats, backgrounds en conditions hebben geen tweede laag: daar is de lijst
  // het antwoord.
  if (_ZONDER_TWEEDE_LAAG.has(d.id)) return '';
  if (!_filters.bron) return `<div class="vaardig-band">${_tegelsHtml(d)}</div>`;
  return `<div class="nb-vlak">${_vlakHtml()}</div>`;
}

// Classes, subclasses, species en varianten waarvan de náám past op wat je zoekt.
function _houderTreffers(d) {
  const tokens = window._searchTokens?.(_filters.q) || [];
  if (!tokens.length || (_filters.bron && !_ZONDER_TWEEDE_LAAG.has(_deur))) return [];
  const past = (naam) => { const h = window._normSearch?.(naam) || String(naam).toLowerCase(); return tokens.every(t => h.includes(t)); };
  const uit = [];
  const loop = (groep, bak, onderveld, woord, kleur) => {
    if (d && d.id !== groep) return;
    for (const [naam, data] of Object.entries(bak || {})) {
      if (past(naam)) uit.push({ groep, naam, onder: woord, kleur, icoon: groep === 'class' ? _klasseIcoon(naam) : (SPECIES_ICOON[naam] || 'user') });
      for (const sub of Object.keys(data?.[onderveld] || {})) {
        if (past(sub)) uit.push({ groep, naam, sub, onder: naam, kleur: _subVerf(_tweedeLaag(naam), sub), icoon: groep === 'class' ? _klasseIcoon(naam) : (SPECIES_ICOON[naam] || 'user') });
      }
    }
  };
  loop('class', _bron?.prog?.classes, 'subclasses', 'Class', _DEUR('class').kleur);
  loop('species', _bron?.prog?.species, 'varianten', 'Species', _DEUR('species').kleur);
  return uit.slice(0, 12);
}

// Waar het personage van deze speler uit bestaat, voor boven de deuren. Wat niet
// in deze naslag staat (een class die de DM verborg) krijgt geen knop.
let _vanJou = [];
async function _vanJouLaden() {
  _vanJou = [];
  const id = window.app?.state?.characterId;
  if (isDM() || !id) return;
  const p = await api.getPlayerProfile(id).catch(() => null);
  if (!p) return;
  const zoek = (bak, naam) => {
    const n = String(naam || '').trim().toLowerCase();
    return n ? Object.keys(bak || {}).find(k => k.toLowerCase() === n) || '' : '';
  };
  const classes = _bron?.prog?.classes || {}, uit = [];
  const klas = (naam, sub) => {
    const k = zoek(classes, window.app?.spellClassEN?.(naam)) || zoek(classes, naam);
    if (!k) return;
    const s = zoek(classes[k].subclasses, sub);
    uit.push({ groep: 'class', naam: k, sub: s, onder: s ? k : 'Class', icoon: _klasseIcoon(k), kleur: s ? _subVerf(_tweedeLaag(k), s) : _DEUR('class').kleur });
  };
  klas(p.klasse, p.subclass);
  if (p.multiclass === true || p.multiclass === 'true') klas(p.multiKlasse, p.multiSubclass);
  const volk = zoek(_bron?.prog?.species, p.origin);
  if (volk) uit.push({ groep: 'species', naam: volk, onder: 'Species', icoon: SPECIES_ICOON[volk] || 'user', kleur: _DEUR('species').kleur });
  const bg = zoek(_bron?.backgrounds, p.background);
  if (bg) uit.push({ groep: 'background', naam: bg, onder: 'Background', icoon: 'scroll-text', kleur: _DEUR('background').kleur });
  _vanJou = uit;
}

// De kaart van waar je op staat, met ernaast die van de subclass die je koos.
// Een Battle Master is een Fighter die iets extra's heeft: de kaart van de class
// blijft dus staan. Staat hij alleen, dan liggen zijn bladen naast elkaar.
function _vlakHtml() {
  // Ná deze beurt staat de tekening in de pagina; dan pas valt er iets in te
  // hangen. `_spelKnoppenVullen` doet niets dubbel, dus een extra aanroep uit
  // een volgende hertekening kan geen kwaad.
  setTimeout(_spelKnoppenVullen, 0);
  setTimeout(_wezenBladenVullen, 0);
  setTimeout(() => document.querySelectorAll('.nb-subs').forEach(r => window._nb?.subPijlen(r)), 0);
  const kaart = _bron?.prog?.classes?.[_filters.bron] ? _klasseKaartHtml(_filters.bron)
    : _bron?.prog?.species?.[_filters.bron] ? _volkKaartHtml(_filters.bron) : '';
  const laag = _tweedeLaag(_filters.bron);
  const aan = [..._subAan].filter(x => laag?.bak?.[x]);
  if (aan.length && !aan.includes(_subKaart)) _subKaart = aan[0];
  const sub = (laag && aan.length) ? _subklasseKaartHtml(_filters.bron, _subKaart) : '';
  return `${laag ? _subRijHtml(_filters.bron) : ''}
    <div class="nb-kaarten${sub ? ' nb-kaarten--2' : ''}">
      <div class="vd-klaskaart">${kaart}</div>
      ${sub ? `<div class="vd-klaskaart vd-klaskaart--sub">${sub}
        ${aan.length > 1 ? `<div class="vd-subblader vd-subblader--kaart">
          <button class="vd-subblader-knop" onclick="window.vaardigheden.subKaartBlader(-1)" title="Vorige subclass">${icon('chevron-left')}</button>
          <span class="vd-subblader-stand">${aan.indexOf(_subKaart) + 1} / ${aan.length}</span>
          <button class="vd-subblader-knop" onclick="window.vaardigheden.subKaartBlader(1)" title="Volgende subclass">${icon('chevron-right')}</button>
        </div>` : ''}</div>` : ''}
    </div>`;
}

// ── De kop, de strook en waar je heen kunt ──────────────────────────────────
const _NB_H = { boek: (it) => _boekVan(it), soort: (it) => _featSoortLabel(it.categorie || (it.soort === 'boon' ? 'Epic Boon' : '')) };
const _nbDeuren = () => _DEUREN.filter(d => !d.module || window._moduleAan?.(d.module) !== false);
let _nbWijzen = {};
try { _nbWijzen = JSON.parse(localStorage.getItem('naslagOp') || '{}') || {}; } catch { /* privémodus */ }
// Hoe ligt het raster? Leeg zodra er een andere volgorde geldt: binnen een class
// op level, en tijdens het zoeken op wat het beste past.
const _nbWijze = () => (_zoekt() || _filters.bron ? '' : nb.wijze(_deur, _nbWijzen[_deur]));

function _nbStand(nu, q) {
  const tokens = window._searchTokens?.(q || '') || [], telling = {}, treffers = tokens.length ? {} : null;
  for (const d of _nbDeuren()) {
    telling[d.id] = _deurTelling(d);
    if (treffers) treffers[d.id] = d.id === 'spreuken' ? (window.spreuken?.treffers?.(q) ?? '') : 0;
  }
  if (treffers) {
    const van = {}; for (const d of _DEUREN) for (const s of d.soorten) van[s] = d.id;
    for (const it of (_all || [])) if (van[it.soort] && _score(it, tokens) >= 0) treffers[van[it.soort]]++;
  }
  return { nu, telling, treffers, lijst: nb.lijst(_nbDeuren()), haak: '_nb', naam: 'Naslag' };
}

// Wat er in de strook staat: binnen een class het kompas, anders de indeling met
// de sprongen. Tijdens het zoeken niets, behalve als je binnen een class zoekt.
function _nbGroepen() {
  if (_deur === 'species' && !_filters.bron && !_zoekt()) return [...new Set(_bandBronnen(_DEUR('species')).map(([n]) => nb.letter(n)))];
  const w = _nbWijze();
  return w ? [...new Set(_filtered().map(it => nb.groepVan(w, it, _NB_H)))] : [];
}
// **Het kompas staat naast het zoekveld, niet op een eigen regel.** Boven een
// class stonden drie balken onder elkaar — tabbladen, zoeken, en dan pas
// *Alle classes · ‹ Artificer ›* — en daar ging het scherm aan op. Zo gemeld
// (31 dec 2026). Het hoort ook bij elkaar: allebei zeggen ze wáár je kijkt.
function _kompasHtml() {
  const d = _DEUR(_deur);
  if (!d || !_filters.bron || !['class', 'species', 'background'].includes(d.id)) return '';
  return `<span class="nb-kompas-bak">${
    nb.kompas({ label: d.label, namen: _bandBronnen(d).map(([n]) => n), nu: _filters.bron })}</span>`;
}
function _strookHtml() {
  const d = _DEUR(_deur);
  if (!d) return '';
  // Binnen een class staat er niets meer in de strook: het kompas is naar de
  // zoekbalk verhuisd en de indeling slaat op een raster dat er dan niet is.
  if (_filters.bron && ['class', 'species', 'background'].includes(d.id)) return '';
  const groepen = _nbGroepen();
  return groepen.length ? nb.strook({ deur: d.id, nu: _nbWijze() || 'naam', groepen }) : '';
}
// Alles wat om het raster heen staat. Het zoekveld blijft staan, anders ben je
// tijdens het typen je cursor kwijt.
function _nbBij() {
  const el = _container?.querySelector('.kb-strook');
  if (el) { const html = _strookHtml(); if (el._html !== html) { el.innerHTML = html; el._html = html; } }
  window._nb.kopBij(_container, _deur || nb.BEGIN, _filters.q);
}
const _nbWoord = () => (_filters.bron ? `in ${_filters.bron}` : _deur ? `in ${_DEUR(_deur).label.toLowerCase()}` : 'in de hele naslag');

window._nb = {
  // Je zoekterm gaat mee: een tabblad zegt immers hoeveel hij vond.
  async naar(id) {
    const st = window.app.state, q = st.activeSection === 'spreuken' ? window.spreuken.zoekterm() : _filters.q;
    if (id === 'spreuken') { window.spreuken.zetZoek(q); return window.app.switchSection('spreuken'); }
    if (st.activeSection !== 'vaardigheden') await window.app.switchSection('vaardigheden');
    window.vaardigheden.deur(id === nb.BEGIN ? null : id, q);
  },
  wis(nu) {
    const veld = document.querySelector(`#section-${nu === 'spreuken' ? 'spreuken' : 'vaardigheden'} .kb-zoek input`);
    if (veld) { veld.value = ''; veld.focus(); }
    if (nu === 'spreuken') window.spreuken.search(''); else window.vaardigheden.search('');
  },
  bron(naam) { window.vaardigheden.kies(naam); },
  // De subclass-rij schuift opzij in plaats van over vier regels te vallen.
  // Bijna een hele breedte per tik, zodat er altijd een chip blijft staan die
  // je herkent — anders weet je niet waar je was.
  subBlader(knop, kant) {
    const rij = knop.parentElement?.querySelector('.nb-subs');
    if (rij) rij.scrollBy({ left: kant * Math.max(160, rij.clientWidth * .8), behavior: 'smooth' });
  },
  // Een pijl die nergens heen gaat hoort er niet te staan.
  subPijlen(rij) {
    const bak = rij?.parentElement; if (!bak) return;
    const meer = rij.scrollWidth - rij.clientWidth;
    bak.querySelector('[data-kant="-1"]')?.classList.toggle('is-weg', rij.scrollLeft < 4);
    bak.querySelector('[data-kant="1"]')?.classList.toggle('is-weg', rij.scrollLeft >= meer - 4);
  },
  indeling(w) {
    _nbWijzen[_deur] = w;
    try { localStorage.setItem('naslagOp', JSON.stringify(_nbWijzen)); } catch { /* privémodus */ }
    _zacht();
  },
  // De strook blijft staan terwijl je schuift, dus het doel komt eronder.
  spring(i) {
    const c = _container, g = _nbGroepen()[i], w = _nbWijze();
    const doel = _deur === 'species' ? c.querySelector(`.vd-tegel[data-letter="${CSS.escape(g)}"]`)
      : c.querySelector(`[data-sleutel="${CSS.escape(_filtered().find(it => nb.groepVan(w, it, _NB_H) === g)?.key || '')}"]`);
    if (!doel) return;
    const kop = doel.previousElementSibling?.matches?.('.vd-sectiekop') ? doel.previousElementSibling : doel;
    c.scrollTo({ top: c.scrollTop + kop.getBoundingClientRect().top - c.getBoundingClientRect().top - (c.querySelector('.kb-strook')?.offsetHeight || 0) - 12,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  },
  elders() { _eldersOpen = !_eldersOpen; _bandHerteken(); },
  erbij(naam) {
    const laag = _tweedeLaag(_filters.bron);
    if (laag?.soort === 'variant') return window.vaardigheden.variantAan(_filters.bron, naam);
    const x = (_elders?.klassen?.[_filters.bron] || []).find(y => y.naam === naam);
    return window.vaardigheden.eldersAan(naam, _elders?.boeken?.[x?.boek] || x?.boek || '');
  },
  // Vanaf een treffer of van je eigen personage: de deur, de keuze en de subclass.
  ga(groep, naam, sub) {
    window.vaardigheden.bandKies(groep, naam);
    if (sub && !_subAan.has(sub)) window.vaardigheden.subToggle(sub);
    if (sub) { _subKaart = sub; _bandHerteken(); }
    if (groep === 'background') { const it = _filtered()[0]; if (it && _openKaart !== it.key) window.vaardigheden.tegel(it.key); }
    _container?.scrollTo?.({ top: 0 });
  },
  kopHtml: (nu, q, woord, invoer, knoppen) => kb.kop({ ..._nbStand(nu, q), zoek: q, woord, invoer, knoppen }),
  kopBij(c, nu, q) {
    const nav = c?.querySelector('.kb-tabs');
    if (!nav) return;
    const links = nav.scrollLeft;
    nav.outerHTML = kb.tabs(_nbStand(nu, q));
    window._kb?.tabInBeeld?.(c, links);
    const kop = c.querySelector('.kb-kop'), veld = c.querySelector('.kb-zoek input'), wis = c.querySelector('.kb-wis');
    if (kop) kop.className = `kb-kop section-banner--${nu}`;
    if (veld) {
      if (veld !== document.activeElement) veld.value = q || '';
      if (nu !== 'spreuken') { const w = `Zoek ${_nbWoord()}`; veld.placeholder = w; veld.setAttribute('aria-label', w); }
    }
    if (wis) { wis.classList.toggle('hidden', !q); wis.setAttribute('onclick', `window._nb.wis('${nu}')`); }
    // Het kompas hangt in diezelfde balk en verandert mee: een andere class,
    // of helemaal geen class meer.
    const balk = c.querySelector('.kb-balk');
    if (balk) {
      const bak = balk.querySelector('.nb-kompas-bak'), html = _kompasHtml();
      if (bak && !html) bak.remove();
      else if (bak && bak.outerHTML !== html) bak.outerHTML = html;
      else if (!bak && html) balk.querySelector('.kb-zoek')?.insertAdjacentHTML('afterend', html);
    }
  },
  // Voor Spells: de aantallen van de andere tabbladen, als die nog niet geladen zijn.
  async laad() { if (!_all) { await _eldersLaden(); await _load(); } },
};

// ── De tekens als filter ─────────────────────────────────────────────────────
//
// **Waar**: in de filterbalk boven het raster, naast *Sorteer* of de
// leveltrechter — daar staan de bedieningen voor "wat zie ik".
//
// Gemeten per deur wat er te filteren valt: **Feats & Epic Boons 231/241
// (96%)**, **Species 346/372 (93%)**, **Classes 573/957 (60%)**, en
// **Backgrounds 1/609 (0%)**. Achter die laatste hoort hij dus niet te
// verschijnen, en dat regelt de telling vanzelf: minder dan twee tekens in
// beeld is een mededeling en geen keuze — zelfde regel als bij de soortenrij.
//
// **Een uitklapper en geen knoppenrij**: vijfendertig tekens is te breed voor
// een rij, en met vinkjes leest *of* ook als een vraag ("alles over beweging").
function _tekensKiezerHtml() {
  const tagTel = _tekenTelling();
  const tagLijst = TAGS.filter(t => tagTel.has(t.v));
  const aanTags = TAGS.filter(t => _filters.tags.includes(t.v));
  // Minder dan twee tekens in beeld? Dan valt er niets te kiezen — behalve als
  // er iets áánstaat: een actief filter mag nooit onzichtbaar zijn, net zoals
  // de levelrij vanzelf openklapt bij een gekozen level.
  if (tagLijst.length < 2 && !aanTags.length) return '';
  return `
    <details class="vaardig-tekens"${_tekensOpen ? ' open' : ''}
      ontoggle="window.vaardigheden.tekensOpen(this.open)">
      <summary class="vaardig-tekens-knop${aanTags.length ? ' is-aan' : ''}"
        title="Filter op wat een feature je geeft">
        ${aanTags.length
          ? `<span class="vaardig-tekens-nu">${aanTags.map(t => icon(t.icon)).join('')}</span>`
          : icon('shapes')}
        <span class="vaardig-tekens-woord">${aanTags.length ? `${aanTags.length} teken${aanTags.length > 1 ? 's' : ''}` : 'Tekens'}</span>
      </summary>
      <div class="vaardig-tekens-lijst">
        ${aanTags.length ? `<button type="button" class="vaardig-tekens-wis"
          onclick="window.vaardigheden.tagsWis()">${icon('x')} Alles weer tonen</button>` : ''}
        ${tagLijst.map(t => `
          <label class="vaardig-tekens-regel${_filters.tags.includes(t.v) ? ' is-aan' : ''}">
            <input type="checkbox" ${_filters.tags.includes(t.v) ? 'checked' : ''}
              onchange="window.vaardigheden.tagFilter('${escA(t.v)}')">
            ${icon(t.icon)}
            <span class="vaardig-tekens-label">${esc(t.label)}</span>
            <span class="vaardig-telling">${tagTel.get(t.v)}</span>
          </label>`).join('')}
      </div>
    </details>`;
}

function _filterBar() {
  // De chips tellen wat er in dít gezichtsveld ligt, niet wat de hele
  // bibliotheek heeft. Binnen Wizard staan "Species 53" en "Background 16"
  // alleen maar in de weg: je kunt er niet heen en ze zeggen niets over waar je
  // staat. Alles buiten de open deur valt dus weg.
  // Wat er achter deze deur ligt, vóór het bronfilter — want de bronchips
  // mogen niet verdwijnen door hun eigen keuze. Dat gebeurde: koos je Ranger,
  // dan hield `inBeeld` alleen Rangers over, was er nog één bron, en viel de
  // hele rij weg. Je kon het filter dan niet meer uitzetten.
  //
  // Zoek je iets, dan tellen de chips de treffers. Ze bleven op het totaal staan:
  // "Class 215" naast tien kaartjes.
  const tokens = window._searchTokens?.(_filters.q) || [];
  const inDeur = (_all || []).filter(it => {
    if (tokens.length && _score(it, tokens) < 0) return false;
    const d = _DEUR(_deur);
    return !d || d.soorten.includes(it.soort);
  });
  const inBeeld = inDeur.filter(it =>
    !_filters.bron || (it.soort === 'background' ? it.naam : it.bron) === _filters.bron);
  const sleutel  = 'soort';
  const CAT      = SOORTEN;
  const groepen  = SOORT_VOLGORDE.filter(k => inDeur.some(x => x[sleutel] === k));
  const zet      = 'setSoort';
  const nu       = _filters[sleutel];
  // Eén groep over? Dan is de rij een mededeling, geen keuze. En op het
  // overzicht zeggen de tabbladen al hoeveel er waar gevonden is.
  const soortRij = (groepen.length < 2 || !_deur) ? '' : [`<button class="spreuk-school-btn${nu ? '' : ' active'}"
      onclick="window.vaardigheden.${zet}(null)">Alles</button>`]
    .concat(groepen.map(k => {
      const s = CAT[k];
      const n = inDeur.filter(x => x[sleutel] === k).length;
      return `<button class="spreuk-school-btn${nu === k ? ' active' : ''}"
        style="--school-c2:${s.c2}" onclick="window.vaardigheden.${zet}('${k}')">${icon(s.icon)} ${esc(s.label)} <span class="vaardig-telling">${n}</span></button>`;
    })).join('');

  const zichtbaar = inBeeld.filter(x => !nu || x[sleutel] === nu);
  // De bronnenkeuzelijst is weg: waar je bent staat in het kruimelpad, en twee
  // bedieningen voor dezelfde stap lopen uit elkaar.
  //
  // **Behalve achter een deur zonder tweede laag.** Daar is er geen kruimelpad
  // en is de bron juist het filter dat je wil: bij Beasts & metgezellen is dat
  // de class — "laat zien wat een Ranger krijgt". Dezelfde chips als bij de
  // soort, zodat er niet twee soorten filterknoppen naast elkaar staan.
  // **Een filter dat hetzelfde zegt als het filter erboven is geen filter.**
  // Bij Conditions viel de bron precies samen met de soort — "Condition 19 ·
  // Situatie 8 · Lopend effect 13" stond er twee keer onder elkaar, één keer
  // met andere woorden. Valt elke soort binnen één bron én zijn het er even
  // veel, dan zegt de rij niets nieuws en blijft hij weg.
  const alleBronnen = _ZONDER_TWEEDE_LAAG.has(_deur)
    ? [...new Set(inDeur.map(x => x.bron).filter(Boolean))].sort((a, b) => a.localeCompare(b))
    : [];
  // (`groepen` en `sleutel` hierboven: achter Familiars groepeert de rij op
  // oproepbron in plaats van op soort, en deze controle hoort dezelfde as te
  // gebruiken — anders vergelijkt hij de bronnen met de verkeerde telling.)
  const valtSamen = alleBronnen.length === groepen.length
    && groepen.every(k => new Set(inDeur.filter(x => x[sleutel] === k).map(x => x.bron)).size === 1);

  // **Twee opschoningen, en allebei om dezelfde reden: een chip die niets
  // toevoegt is ruis.** Achter Feats & Boons stonden er zeventien over drie
  // regels — vier die letterlijk herhaalden wat de rij erboven al zei
  // ("Feats 219", "Epic Boons 32") en dertien goden die alleen over de
  // zegeningen gaan.
  //
  // 1. Een bron die net zo heet als een soort zegt hetzelfde; die valt weg.
  // 2. Blijft er een stel over dat **binnen één soort** valt terwijl de deur
  //    er meer heeft, dan is het een onderverdeling van dát hoekje. Hij
  //    verschijnt zodra je die soort kiest — dan is het precies het filter dat
  //    je wil (welke god, welke class) — en blijft daarvoor weg.
  // Of een bron hetzelfde zegt als een soort toetsen we op **dekking**, niet op
  // spelling: hij valt samen als alles met die bron één soort is én die bron
  // álles van die soort dekt. Op de naam vergelijken ging mis bij "Gunsten" —
  // Nederlands meervoud op -en, waar "Feats" en "Keuzes" op -s eindigen — en
  // dan blijft er één chip staan die de hele regel in beeld houdt.
  const soortVanBron = (b) => [...new Set(inDeur.filter(x => x.bron === b).map(x => x.soort))];
  const dektEenSoort = (b) => {
    const k = soortVanBron(b);
    return k.length === 1 && inDeur.filter(x => x.soort === k[0]).every(x => x.bron === b);
  };
  const eigenBronnen = alleBronnen.filter(b => !dektEenSoort(b));
  const soortenVanRest = new Set(eigenBronnen.flatMap(soortVanBron));
  const binnenEenSoort = soortenVanRest.size === 1 && groepen.length > 1;
  const wacht = binnenEenSoort && _filters[sleutel] !== [...soortenVanRest][0];

  const bronnen = (valtSamen || wacht) ? [] : eigenBronnen;
  const bronSelect = bronnen.length < 2 ? '' : `
    <div class="spreuk-schools vaardig-bronrij">
      <button class="spreuk-school-btn${_filters.bron ? '' : ' active'}"
        onclick="window.vaardigheden.kies(null)">Overal</button>
      ${bronnen.map(b => {
        const n = inDeur.filter(x => x.bron === b).length;
        return `<button class="spreuk-school-btn${_filters.bron === b ? ' active' : ''}"
          onclick="window.vaardigheden.kies('${escA(b)}')">${esc(b)} <span class="vaardig-telling">${n}</span></button>`;
      }).join('')}
    </div>`;

  // Zelfde regel als bij de spreuken: wat je het vaakst gebruikt staat altijd in
  // beeld (soort en bron), de brede rij zit achter de trechter. Hier zijn dat de
  // twintig levels — je zoekt meestal op naam of op soort, niet op "wat krijg ik
  // op 14?". De rij klapt vanzelf open zodra er een level gekozen is, zodat een
  // actief filter nooit onzichtbaar is.
  const levels = ['<button class="spreuk-lvl-btn' + (_filters.level === null ? ' active' : '') +
    '" onclick="window.vaardigheden.setLevel(null)">Alle levels</button>'];
  for (let i = 1; i <= 20; i++) {
    if (!zichtbaar.some(x => x.level === i)) continue;
    levels.push(`<button class="spreuk-lvl-btn${_filters.level === i ? ' active' : ''}" onclick="window.vaardigheden.setLevel(${i})">${i}</button>`);
  }
  const heeftLevels = levels.length > 1;
  const dicht = !_levelsOpen && _filters.level === null;
  const trechter = heeftLevels ? `
    <button class="sf-toggle-btn${_filters.level !== null ? ' sf-toggle-btn--active' : ''}"
      onclick="window.vaardigheden.toggleLevels()" title="Filter op het level waarop iets komt"><svg width="13" height="11" viewBox="0 0 13 11" fill="currentColor"><polygon points="0,0 13,0 8,5.5 8,11 5,11 5,5.5"/></svg></button>` : '';

  const tekens = _tekensKiezerHtml();

  // Zelfde volgorde als bij de spreuken: wat altijd in beeld staat op de eerste
  // regel (daar niveau en klasse, hier soort en bron), de trechter erachter, en
  // de brede uitklaprij eronder. De soortenrij droeg `.spreuk-scholen`, en die
  // claimt een hele regel — daardoor zakte de trechter naar de tweede regel en
  // stond hij bij de twee tabbladen op een andere plek.
  // Binnen een class staan hier de twee bedieningen voor "wat zie ik": de
  // volgorde en de tekens. De soortenrij zou dezelfde vraag stellen als de rij
  // met subclasses erboven.
  if (_filters.bron && !_ZONDER_TWEEDE_LAAG.has(_deur) && !_zoekt()) {
    return `<div class="spreuk-filters vaardig-filters vaardig-filters--tekens">${_volgordeKnopHtml()}${tekens}</div>`;
  }
  return `
    <div class="spreuk-filters vaardig-filters">
      <div class="vaardig-soorten">${soortRij}</div>
      ${bronSelect}
      ${trechter}
      ${tekens}
      ${heeftLevels ? `<div class="spreuk-levels vaardig-levels${dicht ? ' vaardig-levels--dicht' : ''}">${levels.join('')}</div>` : ''}
    </div>`;
}

// Op de deurenlaag en de keuzelaag hoort er géén raster te staan: dat is
// precies de waslijst die we kwijt wilden. Pas als je iets gekozen hebt (of
// zoekt) is een lijst een antwoord in plaats van een muur.
// De rij met "Alles · Class 16 · Subclass 18" en de trechter eronder stelden
// binnen één class dezelfde vraag als de kolom ernaast: welke features wil je
// zien. Twee bedieningen voor één keuze lopen uit elkaar, dus de rij verdwijnt
// zodra je in een class, species of background staat. Bij de feats en bij een
// zoekopdracht is er geen kolom en blijft hij staan.
// Welke tekens liggen er in het huidige gezichtsveld, en hoeveel? Eén bron
// voor de kiezer én voor de vraag of de balk moet verschijnen — anders zegt de
// ene "er valt niets te filteren" terwijl de andere een rij opties tekent.
function _tekenTelling() {
  const tel = new Map();
  for (const it of _filtered({ zonderTags: true })) {
    for (const v of tagsVan(it)) tel.set(v, (tel.get(v) || 0) + 1);
  }
  return tel;
}

function _toontFilters() {
  if (!_toontRaster()) return false;
  if ((_filters.q || '').trim()) return true;
  // Achter een deur zónder tweede laag is de bron geen kruimelpad maar een
  // chip in deze balk; hem verbergen zodra je gekozen hebt zou betekenen dat
  // je het filter niet meer kunt uitzetten.
  if (_ZONDER_TWEEDE_LAAG.has(_deur)) return true;
  if (!_filters.bron) return true;
  return _volgordeKeuzeZinvol() || _tekenTelling().size >= 2 || _filters.tags.length > 0;
}

function _toontRaster() {
  if ((_filters.q || '').trim()) return true;
  if (!_deur) return false;
  if (_ZONDER_TWEEDE_LAAG.has(_deur)) return true;
  return !!_filters.bron;
}

// Het raster opnieuw tekenen met de schuifbeweging van het archief: de tegels
// die blijven staan verhuizen vloeiend naar hun nieuwe plek in plaats van te
// verspringen.
// `alleen` zijn de sleutels die écht veranderen: de kaart die dichtgaat en de
// kaart die opengaat. De rest verschuift alleen, en dat doet FLIP op de
// knooppunten die er al staan — geen nieuwe markup en geen opnieuw ingeladen
// platen. Zie de uitleg bij `_tegelWissel` in render-campagne.js.
function _hertekenRaster(alleen) {
  const grid = document.getElementById('vaardig-grid');
  if (!grid || !window._tegelFlip) return _paint();
  if (alleen && window._tegelWissel) {
    const wil = alleen.filter(Boolean);
    window._tegelFlip(grid, () => {
      const nieuw = window._tegelWissel(grid, wil, (k) => {
        const it = (_all || []).find(x => x.key === k);
        return it ? _card(it) : '';
      });
      if (nieuw.length !== wil.length) { _paint(); return; }
      // De spreuknamen in de tekst van een open kaartje zijn knoppen; die
      // haakt `_paint` normaal aan. Bij een gerichte wissel doen we dat zelf.
      for (const el of nieuw) {
        window.glossary?.applyDom?.(el);
        window.schetsen?.start(el); // zonder plaat is de schets het eerste blad
        _wezenBladenVullen();
        window.spreuken?.linkInDom?.(el);
        el.querySelectorAll('.tegel-tekst').forEach(t => { window.spreuken?.linkInProza?.(t); _gereedschapLinken(t); });
      }
    });
    return;
  }
  window._tegelFlip(grid, () => _paint());
}

// Na zoeken of filteren: wat wegvalt vervaagt, de rest schuift bij. De balk en
// de band horen bínnen `fn`, want die verschuiven het raster ook.
function _zacht(fn = _paint) {
  const grid = document.getElementById('vaardig-grid');
  if (!grid || !window._tegelFlip) return fn();
  window._tegelFlip(grid, fn, { zacht: true });
}

function _paint() {
  const grid = document.getElementById('vaardig-grid');
  const fb   = _container?.querySelector('.vaardig-filters');
  if (fb) fb.hidden = !_toontFilters();
  _nbBij();
  if (!grid) return;
  grid.hidden = !_toontRaster();
  if (!_toontRaster()) { grid.innerHTML = ''; return; }
  const lijst = _filtered();
  // Het kaartje met de algemene uitleg van een aangevinkte subclass hoort
  // bovenaan de waslijst: eerst wát een Berserker is, dan pas wat hij krijgt.
  // Vink je er meer aan, dan staan ze alle twee boven hun features.
  // Het kaartje van de aangevinkte subclass stond hier bovenaan het raster.
  // Dat staat nu naast de class in de band, waar het hoort — twee keer
  // hetzelfde kaartje op één scherm leest als een fout.
  // **Een background is een bladerkaart, net als een class.** Hij was als enige
  // nog een plat kaartje: een plaat, een naam en een afgekapte regel. Terwijl
  // het dezelfde vraag is — wat ís dit — en het antwoord uit dezelfde drie
  // delen bestaat: de plaat, het verhaal, en wat hij geeft. Zijn eigen
  // kaartfunctie bestond al en werd nergens aangeroepen: de deur Backgrounds
  // slaat de bandlaag over (ze hebben geen tussenlaag zoals subclasses), en
  // daardoor kwam hij nooit in beeld.
  // Per sectie krijgt elke groep een kop over de volle breedte van het raster.
  // De kop telt zelf mee als kaartje in de opkomstanimatie, vandaar dat hij
  // gewoon in dezelfde stroom staat.
  // Alleen in de sectie-stand krijgt een subclass een eigen kop. Op level lopen
  // haar features door die van de class heen, en dan zou er bij elke wissel een
  // kop tussen komen.
  const opSectie = _volgorde === 'sectie' && _volgordeKeuzeZinvol();
  // Feats en backgrounds liggen op soort of boek onder een kop; op naam niet,
  // want vijfentwintig letters boven rijtjes van drie zijn onrust.
  const wijze = _nbWijze(), opGroep = !!wijze && wijze !== 'naam';
  // Zoek je, dan ligt het beste bovenaan en loopt alles door elkaar: geen koppen.
  const kopVan = (it) => _zoekt() ? '' : opGroep ? nb.groepVan(wijze, it, _NB_H) : (it.soort === 'keuzeoptie' || opSectie ? _sectieVan(it) : '');
  const metKoppen = () => {
    let huidig = null;
    const uit = [];
    for (const it of lijst) {
      const sec = kopVan(it);
      if (sec !== huidig) {
        huidig = sec;
        const n = lijst.filter(x => kopVan(x) === sec).length;
        // Zonder sectie is het de class zelf; binnen een class waar ook
        // keuzeopties liggen heet die groep "Class features", anders zou er
        // twee keer de classnaam staan (in de band én hier).
        const kop = sec || (lijst.some(x => x.soort === 'keuzeoptie') && _filters.bron
          ? (_subAan.size && !opSectie ? 'Features' : 'Class features') : _filters.bron);
        uit.push(`<h3 class="vd-sectiekop">${esc(kop)}
          <span class="vd-sectiekop-n">${n}</span></h3>`);
      }
      uit.push(_card(it));
    }
    return uit.join('');
  };
  // Koppen staan er ook buiten de sectie-stand zodra er keuzeopties in beeld
  // zijn: die horen juist ónder een kop, anders lijken het features.
  const secties = opGroep || opSectie || (!_zoekt() && lijst.some(x => x.soort === 'keuzeoptie'));
  // **`dense` moet uit zodra er koppen staan.** Het raster pakt normaal dicht
  // (`grid-auto-flow: row dense`) om de gaten te vullen die een opengeklapte
  // tegel van 2×2 achterlaat. Een kop over de volle breedte laat óók gaten
  // achter — en dan trekt de browser de kaartjes die eróńder horen omhoog, de
  // rij vóór hun eigen kop in. Zo stonden vier Berserker- en vier World
  // Tree-features boven het kopje dat ze aankondigde.
  grid.classList.toggle('vd-secties', secties);
  grid.innerHTML = (lijst.length
      ? (secties ? metKoppen() : lijst.map(_card).join(''))
      : _leegHtml());
  // De spreuk die een feat geeft is een knop naar het spreukenboek — ook hier
  // in het raster, niet alleen in het venster. De bibliotheek laadt lui, dus
  // dit mag niets blokkeren; hij vult de knoppen in zodra hij binnen is.
  window.glossary?.applyDom?.(grid);
  window.schetsen?.start(grid.querySelector('.tegel--open'));
  _wezenBladenVullen();
  window.spreuken?.linkInDom?.(grid);
  // **Ook de lopende tekst.** `linkInDom` doet alleen de spreukenkolommen van
  // een tabel; namen in proza gaan via `linkInProza` (twee woorden of meer —
  // één woord is te vaak gewoon Engels). Dat gebeurde alleen bij het bláderen
  // naar een ander blad, dus een kaartje dat meteen op zijn beschrijving
  // opent — wat zoeken juist doet — toonde zijn spreuknamen als kale tekst
  // tot je er een keer langs en terug bladerde.
  grid.querySelectorAll('.tegel-tekst').forEach(el => { window.spreuken?.linkInProza?.(el); _gereedschapLinken(el); });
}

function _leegHtml() {
  const { treffers } = _nbStand(_deur || nb.BEGIN, _filters.q);
  return nb.leeg({ zoek: _filters.q.trim(), waar: _filters.bron || _DEUR(_deur)?.label || '',
    elders: treffers ? _nbDeuren().filter(d => treffers[d.id] && (d.id !== _deur || _filters.bron)).map(d => ({ ...d, n: treffers[d.id] })) : [] });
}

// Het uitwaaieren. De kaartjes krijgen één voor één een korte opkomst; de
// vertraging staat als `--vd-i` op de tegel zelf, zodat de CSS het werk doet en
// er geen timer per kaartje nodig is. Bewust kort (30 ms per stap, 12 stappen
// max): langer voelt als wachten in plaats van als openvouwen.
function _cinematisch() {
  const wrap = _container?.querySelector('.vaardig-band');
  if (!wrap) return;
  wrap.classList.remove('vd-waaier');
  // Een reflow afdwingen, anders ziet de browser geen klasseverandering en
  // speelt de animatie niet opnieuw af.
  void wrap.offsetWidth;
  wrap.classList.add('vd-waaier');
}

// Het lexicon en de spreukenbibliotheek lezen ook mee op het kaartje van een
// class of species — daar staat de omschrijving voluit, inclusief zijn tabel.
// In het venster gebeurde dat al; hier niet, en dan is dezelfde spreuknaam op
// het ene scherm een knop en op het andere niet.
function _bandLezers(el) {
  const vlak = el.querySelector('.nb-kaarten');
  if (!vlak) return;
  window.glossary?.applyDom?.(vlak);
  window.spreuken?.linkInDom?.(vlak);
}

function _bandHerteken() {
  const el = document.getElementById('vaardig-band');
  if (!el) return;
  // Wie met het toetsenbord een subclass aantikte, staat daarna nog op dezelfde.
  const sub = el.contains(document.activeElement) ? document.activeElement.dataset.sub : '';
  el.innerHTML = _bandHtml();
  _bandLezers(el);
  if (sub) el.querySelector(`[data-sub="${CSS.escape(sub)}"]`)?.focus({ preventScroll: true });
}

function _refreshFilterBar() {
  const fb = _container?.querySelector('.vaardig-filters');
  if (fb) fb.outerHTML = _filterBar();
}

// ── Detailvenster ─────────────────────────────────────────────────
// Zelfde opmaak als het progressie-detailvenster (`prog-detail*`), inclusief de
// verwijzing naar buiten wanneer de tekst hier niet mag staan.
// [[Naam]] → een knop die dat kaartje opent, als het bestaat. Zelfde truc als
// bij de spreuken: de gewone wikilink-resolver kent alleen kaartjes uit het
// archief, en een feat is er daar geen van.
// Welke sleutel er nú getekend wordt; die gaat mee als "waar kwam je vandaan"
// in elke verwijzing in zijn tekst.
let _vanWaarNu = '';

function _verwijzingen(html, it = null) {
  // **Wat een feature oproept is het wezen, niet de feature.** In de tekst van
  // *Reanimated Companion* staat `[[Reanimated Companion]]`, en dat wees naar
  // het kaartje waar je al op stond — een link naar jezelf. Zo gemeld op
  // 31 dec 2026. De naam die hij oproept wijst dus naar het statblok, en dat
  // geldt net zo goed als de namen verschillen (Find Familiar → Owl).
  const roept = new Set(_oproepNamen(it || {}).map((n) => n.toLowerCase()));
  return String(html).replace(/\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g, (heel, naam, alias) => {
    const kaal = naam.trim();
    const tekst = esc((alias || naam).trim());
    if (roept.has(kaal.toLowerCase())) {
      return `<a class="spreuk-verwijzing" onclick="window.vaardigheden.wezen('${escArg(kaal)}')" title="Het statblok van ${tekst}">${tekst}</a>`;
    }
    const doel = (_all || []).find(x => x.naam.toLowerCase() === kaal.toLowerCase());
    if (doel) {
      return `<a class="spreuk-verwijzing" onclick="window.vaardigheden.open('${escA(doel.key)}','${escA(_vanWaarNu || '')}')" title="Open ${tekst}">${tekst}</a>`;
    }
    // Geen class feature, geen feat, geen background — dan nog kan het een
    // **spreuk** zijn. Die staan niet in `_all` (dat is het Heldenboek, niet de
    // spreukenbibliotheek), dus markeren we hem en laat de bibliotheek er een
    // knop van maken zodra hij geladen is. Blijkt het ook geen spreuk, dan
    // blijft er gewoon de naam staan — en niet de vierkante haken.
    return `<span class="sb-spellijst">${tekst}</span>`;
  });
}

// ── De koppeling andersom ───────────────────────────────────────────────────
// Op het klassekaartje staat welke feats erbij passen. Sta je op de feat zelf,
// dan wil je het omgekeerde zien: bij wie hoor ík? Dezelfde drie wegen, alleen
// van de andere kant bekeken — en zonder nieuwe gegevens, want ze liggen er al.
function _klassenVoorFeat(it) {
  if (it.soort !== 'feat' && it.soort !== 'boon') return null;
  const klassen = Object.keys(_bron?.prog?.classes || {});
  const kop = _koppelingVan(it);

  const { level: eisLevel, rest: eis, eisen } = _eisUit(it);
  const viaEis = klassen.filter(k => _klasseVoldoet(k, eisen));

  // Ook de spreuken die als benefit staan: bij wélke class een feat past
  // hangt aan de spreuk, niet aan de knop waarmee hij is ingevoerd.
  const spreuken = [...new Set([...kop.geeftSpreuk, ..._spreukenUitGeeft(it)])];
  const viaSpreuk = [];
  for (const n of spreuken) {
    for (const k of (_spreukKlassen?.get(String(n).toLowerCase()) || [])) {
      if (klassen.includes(k) && !viaSpreuk.includes(k)) viaSpreuk.push(k);
    }
  }
  if (!viaEis.length && !viaSpreuk.length && !eis && !eisLevel) return null;
  // `geeftSpreuk` gaat mee: de weergave noemt eronder wélke spreuk het is, en
  // die staat niet per se op het item zelf — hij kan uit de meegeleverde
  // koppelingen komen.
  return { viaEis, viaSpreuk, eis, eisLevel, geeftSpreuk: spreuken };
}

// **De eis, nagerekend tegen je eigen blad.** Er stond één regel met de hele
// eis achter een slotje — leesbaar, maar je moest zelf nagaan of je hem haalt.
// Nu staat elke eis op zijn eigen regel met een antwoord:
//
//   ✓  je haalt hem        ✗  je haalt hem niet        ·  dat weten we niet
//
// Die derde is geen gemakzucht. De uitzonderingen zijn in 5e eerder regel dan
// uitzondering — een feat uit een background, een variant, een DM die iets
// toestaat — en een kruis dat vaak genoeg fout zit ga je wantrouwen. Vandaar
// ook dat er **niets geblokkeerd** wordt: het slotje is weg, want er gaat hier
// niets op slot. Dit rekent voor, zoals bij een spreukverzoek en een
// multiclass.
//
// De DM krijgt geen vinkjes: die kijkt naar de bibliotheek en niet naar één
// personage, en een kruis zegt daar niets.
const _EIS_MERK = {
  true:  { ic: 'check',  cls: 'ja',      titel: 'Dat haal je' },
  false: { ic: 'x',      cls: 'nee',     titel: 'Dat haal je (nog) niet' },
  null:  { ic: 'circle-dashed', cls: 'onbekend', titel: 'Dat kan de app niet nagaan' },
};
function _eisBlokHtml(it) {
  const { eisen } = _eisUit(it);
  if (!eisen.length) return '';
  const stand = _eisStand(it);
  const regels = eisen.map((groep, i) => {
    const st = stand?.groepen?.[i]?.stand;
    // "Je hebt hem nog niet" bij elke feat die je niet hebt is ruis; "je hebt
    // hem al" is nieuws. Dus alleen tonen als hij knelt.
    if (stilAlsGehaald(groep) && st !== false) return '';
    const m = _EIS_MERK[String(st)] || _EIS_MERK.null;
    return `<li class="vk-eisregel${stand ? ` vk-eisregel--${m.cls}` : ''}">
      ${stand ? `<span class="vk-eismerk" title="${esc(m.titel)}">${icon(m.ic)}</span>` : ''}
      <span>${esc(groepTekst(groep))}</span></li>`;
  }).filter(Boolean).join('');
  if (!regels) return '';
  // Eén zin erboven die zegt wat je ziet. Hij verandert mee met de uitslag,
  // want "je haalt dit nog niet" is iets anders dan "dit vraagt hij".
  const kop = !stand ? 'Wat hij vraagt'
    : stand.haalt === true  ? 'Je voldoet hieraan'
    : stand.haalt === false ? 'Dit haal je nog niet'
    : 'Dit vraagt hij';
  return `<div class="vk-eis${stand ? ` vk-eis--${stand.haalt === true ? 'ja' : stand.haalt === false ? 'nee' : 'onbekend'}` : ''}">
    <div class="vk-eis-kop">${esc(kop)}</div>
    <ul class="vk-eislijst">${regels}</ul>
    ${stand && stand.haalt === false ? '<p class="vk-eis-noot">Je kunt hem toch kiezen — je DM beslist.</p>' : ''}
  </div>`;
}

// ── Wat deze feature oplevert ─────────────────────────────────────────────
// Zelfde vorm als het eisblok hierboven — één rij per gave, een soort met een
// waardeveld dat zich daarnaar voegt — met twee verschillen. Er zijn **geen
// OF-groepen**: krijgen is geen keuze, en mag je wél kiezen dan is dat
// `keuze`. En elke rij heeft een veld **mits**: de voorwaarde. Dat is hier
// geen randgeval maar het meest voorkomende — *Rage* geeft zijn resistance
// alleen terwijl je raast — en zolang daar iets staat komt er niets op het
// spelersblad.
const _GEEFT_WAARDE = {
  // **De grens hoort bij de regel die de score verhoogt**, niet bij de feat:
  // het staat in de zin zelf ("increase … to a maximum of 20"), en een feat
  // kan er meer dan één hebben. Leeg = wat de soort feat zegt (20, bij een
  // Epic Boon 30), dus je vult hem alleen in als hij afwijkt.
  ability:     { velden: ['ab', 'bedrag', 'max'] },
  // De hint hing vast op "bv. Athletics", ook als je Tool of Weapon koos —
  // dan vraagt het veld iets anders dan het suggereert. `_profPlaats()`
  // kiest hem bij `wat`.
  proficiency: { velden: ['wat', 'naam'],  plaats: 'bv. Athletics' },
  expertise:   { velden: ['naam'],         plaats: 'bv. Stealth' },
  taal:        { velden: ['naam'],         plaats: 'bv. Druidic' },
  snelheid:    { velden: ['bedrag'],       plaats: '10' },   // in feet
  beweging:    { velden: ['wat', 'formule', 'bedrag'], plaats: 'Climb' },
  zintuig:     { velden: ['naam', 'bereik'], plaats: 'Darkvision' },
  // De worp eerst, dan waarvóór hij is. `level` doet de trap en zit al in elke
  // rij (zie `_toontNiveau`), dus "increasing to 2d6 at 10th level" zijn twee
  // regels en niet één veld met een tabel erin.
  worp:        { velden: ['worp', 'plus', 'ab', 'wat', 'schade'], plaats: 'bv. Fire' },
  lichaam:     { velden: ['wat', 'bedrag'] },
  oproep:      { velden: ['naam', 'aantal'], plaats: 'bv. Reanimated Companion' },
  resistance:  { velden: ['schade'],       plaats: 'bv. Fire' },
  immunity:    { velden: ['schade'],       plaats: 'bv. Fire' },
  conditie:    { velden: ['naam'],         plaats: 'bv. Charmed' },
  // Waaróp is een keuzelijst; waar het over gaat een tekstveld, want dat is
  // per zin anders ("Dexterity", "Stealth", "tegen Poisoned").
  // **Leeg betekent hier "maakt niet uit".** Dat veld mág leeg blijven — je
  // kunt advantage hebben op saving throws zónder dat het om één ability
  // gaat — maar een leeg veld met "bv. Dexterity" ernaast leest als iets dat
  // je vergeten bent. Vandaar dat de hint dat zegt; de suggestielijst
  // (abilities en skills) staat er nog, en een eigen bijzin mag ook.
  advantage:   { velden: ['waarop', 'wie', 'naam'], plaats: 'alles — of bv. Dexterity, tegen Poisoned' },
  hp:          { velden: ['bedrag', 'perLevel'], plaats: '1' },
  // Tot hoevéél, niet hoeveel erbij: alle vier de teksten zeggen "attune to up
  // to N magic items".
  attunement:  { velden: ['bedrag'],       plaats: '5' },
  // **Een spreuk komt zelden kaal.** 69 teksten schrijven voor waarmee je hem
  // cast en 36 laten hem één keer per Long Rest zonder slot casten; dat kon je
  // wel bij een *Option* kwijt maar niet bij de spreuk zelf.
  spreuk:      { velden: ['naam', 'spreukextra'], plaats: 'bv. Misty Step' },
  // **Het aantal is meestal geen getal.** Geteld over 1970 featureteksten: 85
  // zeggen "equal to your <Ability> modifier", 77 "your Proficiency Bonus", 25
  // je level — tegenover 54 met een vast aantal. Vandaar een keuzelijst met die
  // vijf vormen in plaats van een invulvakje: een 4 die je op level 9 intikt
  // klopt op level 13 niet meer, en dat zie je nergens aan.
  // (Dit was eerst een vrij tekstveld waar "PB" in kon; een keuzelijst is
  // hetzelfde idee, maar zonder spelfouten en met de uitkomst narekenbaar.)
  // `terug` zegt wannéér hij weer vol is; dat stond nergens, terwijl het bij
  // 200 regels in de progressie de helft van de regel is.
  bron:        { velden: ['naam', 'formule', 'opties', 'bedrag', 'min', 'terug'], plaats: 'waarvoor?' },
  tekst:       { velden: ['tekst'],        plaats: 'wat niet op het blad past' },
};
// Welke velden de rij van vorm veranderen en dus een hertekening vragen.
// `heelt` hoort er ook bij: hij laat het schadeveld verdwijnen (genezing heeft
// geen schadesoort), en dat is dezelfde soort vormverandering. Een vinkje kost
// je geen focus, dus hertekenen mag daar.
const _HERTEKEN_BIJ = ['wat', 'formule', 'heelt', 'plus'];
// PHB-termen, dus Engels — het stond hier als Gereedschap/Wapen/Harnas.
const _PROF_WAT = [['skill', 'Skill'], ['tool', 'Tool'], ['weapon', 'Weapon'], ['armor', 'Armor']];
// De wapenlijst staat sinds 13 dec 2026 in geeft.js als WAPEN_PROFS: de
// Option-rij *Weapon* en `keuzeOpties` op de server hebben hem ook nodig, en
// de zeven namen die hier stonden waren met de hand getikt.
// **Deze lijst was met de hand getikt en dus onvolledig** — negen namen, en
// Cook's Utensils stond er niet bij; zo gemeld ook. Hij komt nu uit
// `bronnen/gereedschap.json`: eerst de drie groepen (dát is wat een feat
// meestal geeft), dan de 31 leden, dan de losse kits. Zolang die bron nog
// laadt staan de groepsnamen er alvast, want die zijn er altijd.
const _GEREEDSCHAP_KEUZE_TERUGVAL = ["Artisan's Tools", 'Gaming Set', 'Musical Instrument'];
const _gereedschapKeuze = () => {
  const l = _toolNamen();
  return l.length ? l : _GEREEDSCHAP_KEUZE_TERUGVAL;
};
// Wat er in het zoeklijstje van een waardeveld hoort. Een skill tik je niet
// in — zo ontstaat "Percepton" en doet de gave niets zonder dat je het ziet.
// **De wezens uit het bestiarium**, voor het veld *Roept op*. Lui geladen en
// één keer: dit is een datalist, geen filter — en zolang hij nog niet binnen is
// blijft het veld gewoon een tekstveld. Dezelfde afweging als bij de
// spreuknamen, die ook pas na hun eigen fetch in de lijst staan.
let _wezens = null;
function _wezenNamen() {
  if (_wezens) return _wezens;
  if (_wezens === null) {
    _wezens = [];
    api.listMonsters().then((r) => {
      _wezens = (r?.monsters || r || []).map(m => m?.name).filter(Boolean).sort((a, b) => a.localeCompare(b));
      if (_wezens.length) _editorHerteken();
    }).catch(() => { /* dan blijft het een tekstveld */ });
  }
  return _wezens;
}

function _geeftSuggesties(d, sleutel) {
  if (d.soort === 'expertise' && sleutel === 'naam') return SKILLS;
  if (d.soort === 'proficiency' && sleutel === 'naam') {
    // Wapens en gereedschap werden vrij getypt. Wat een feat geeft is bijna
    // altijd een **categorie** ("Martial Weapons"), niet één wapen — vandaar
    // die twee vooraan, met de losse namen erachter voor het geval het er wél
    // één is.
    if (d.wat === 'weapon') return WAPEN_PROFS;
    if (d.wat === 'tool')   return _gereedschapKeuze();
    return d.wat === 'skill' ? SKILLS : d.wat === 'armor' ? HARNASSEN : [];
  }
  // De namen uit het bestiarium: dát is de lijst waar een oproep naar wijst,
  // en op naam zoeken is hoe de hele app een wezen terugvindt (`_wezenOpNaam`).
  if (d.soort === 'oproep' && sleutel === 'naam') return _wezenNamen();
  if (d.soort === 'taal' && sleutel === 'naam') return _talen || [];
  if (d.soort === 'worp' && sleutel === 'schade') return SCHADESOORTEN;
  if (d.soort === 'resistance' && sleutel === 'schade') return SCHADESOORTEN;
  // **Immunity gaat weer alleen over schade.** Hij bood ook de condities aan,
  // omdat er geen andere plek voor was; sinds er een eigen soort *Condition
  // Immunity* is, hoort die lijst daar — anders kun je dezelfde immuniteit op
  // twee manieren invoeren en belandt de ene in het vakje van de andere.
  if (d.soort === 'immunity' && sleutel === 'schade') return SCHADESOORTEN;
  if (d.soort === 'conditie' && sleutel === 'naam') {
    return CONDITIONS.map(c => c.label || c.id || c).filter(Boolean);
  }
  // Bij advantage gaat het meestal om een ability of een skill; de rest typ je
  // als bepaling ("tegen Poisoned"), en daar valt geen lijst voor te maken.
  if (d.soort === 'advantage' && sleutel === 'naam') {
    return [...Object.values(AB_NAAM), ...SKILLS];
  }
  if (d.soort === 'zintuig' && sleutel === 'naam') return ZINTUIGEN;
  if (d.soort === 'spreuk' && sleutel === 'naam') return _spreukNamen || [];
  // **De naam van een teller is tegelijk de koppeling.** Een latere feature die
  // een bestaande teller bijstelt — meer uses, of een andere oplaadregel —
  // draagt een Uses-benefit met **exact dezelfde naam**: dan groeit die rij
  // bolletjes mee in plaats van dat er een tweede naast komt, en blijft staan
  // wat al verbruikt was (zie `POST /player-trackers`). Precies zo verschuift
  // Advanced Artifice de rust van Flash of Genius.
  //
  // Dat mechaniek bestond al, maar je moest het wéten en de naam foutloos
  // overtypen — en één typefout levert een tweede rij bolletjes op waarvan de
  // speler moet raden welke telt. Vandaar deze lijst: de tellers die er al
  // staan, die van dezelfde class vooraan.
  if (d.soort === 'bron' && sleutel === 'naam') return _tellerNamen();
  return [];
}

// De namen van alle Uses-benefits die er al staan, op naam ontdubbeld. Van
// dezelfde bron als wat je nu bewerkt eerst: dát is wat je komt bijstellen.
function _tellerNamen() {
  const eigen = [], rest = [];
  for (const it of (_all || [])) {
    for (const d of (it.geeft || [])) {
      if (d?.soort !== 'bron' || !d.naam) continue;
      (it.bron && _edit?.bron && it.bron === _edit.bron ? eigen : rest).push(d.naam);
    }
  }
  const uit = [...new Set([...eigen.sort(), ...rest.sort()])];
  // De teller die je nu zelf aan het typen bent hoeft niet als suggestie.
  return uit.filter(n => n !== (_edit?.naam || ''));
}
// **Een eigen lijst was een tekstveld met komma's.** Dat is precies wat de
// afspraak verbiedt — "alles bij het instellen zo veel mogelijk al vindbaar en
// niet vrij in te vullen" — en het ging ook mis: "Strength, Dexterity" is één
// typefout van niets. Per soort weten we wát er te kiezen valt, dus dat wordt
// een keuzelijst die chips aanmaakt. Alleen waar we de namen níét kennen
// (Vrije keuze) blijft het een tekstveld.
function _keuzeKandidaten(k) {
  switch (k.soort) {
    case 'ability': return Object.values(AB_NAAM);
    case 'skill':   return SKILLS;
    case 'tool':    return _toolNamen(k.toolGroep || '');
    case 'armor':   return HARNASSEN;
    case 'weapon':  return WAPEN_PROFS;
    case 'schade':  return SCHADESOORTEN;
    // Vijfhonderd namen, dus de kiezer hierboven maakt er een zoekveld van.
    // De bibliotheek laadt lui; tot die tijd geen lijst en dus een tekstveld.
    case 'spell':   return (_spreukNamen || []).length ? _spreukNamen : null;
    case 'language':return _talen || [];
    // **Welke soort feat mag hij kiezen?** Een Human kiest een *Origin* feat,
    // een ASI een *General*. Zonder dat onderscheid kreeg hij alle 241 namen
    // aangeboden — inclusief Fighting Styles en Dark Gifts, die je op dat
    // moment helemaal niet mag nemen (zie MOMENT_BIJ_CATEGORIE in eisen.js).
    // Niets aangevinkt is *General*: dat is het gewone geval.
    case 'feat': {
      const cats = _featCatsUit(k);
      const namen = _eisSuggesties('feat');
      if (!cats.length) return namen;
      const past = new Set((_all || [])
        .filter(it => (it.soort === 'feat' || it.soort === 'boon') && cats.includes(it.categorie || 'General'))
        .map(it => it.naam));
      return namen.filter(n => past.has(n));
    }
    default:        return null;
  }
}
// De aangevinkte categorieën op een feat-keuze. Leeg = General.
const _featCatsUit = (k) => (Array.isArray(k?.featCat) ? k.featCat.filter(Boolean) : []);
const _uitLijst = (k) => (Array.isArray(k.uit) ? k.uit.filter(Boolean) : []);

const _geeftLijst = () => (Array.isArray(_edit.geeft) ? _edit.geeft : []);
// Welke voorwaardevelden openstaan — alleen een beeldstand; wat je intikt
// staat in de benefit zelf.
let _mitsOpen = new Set();
// **En de spreukextra's net zo.** Een spreukregel draagt een casting ability
// en acht voorwaardevinkjes; bij een feat met negen spreuken (Mark of
// Detection) zou dat tweeënzeventig vinkjes op één formulier geven. Ze staan
// dus dicht, en open zodra er iets in staat — zelfde afweging als bij `mits`.
let _spreukExtraOpen = new Set();
// **De sleutel van een rij.** De twee uitklappers (de extra's van een spreuk,
// en het voorwaardeveld) onthouden per rij of ze openstaan — op de index. Een
// benefit op een vorm heeft geen index maar een adres, dus maakt deze helper
// er één sleutel van. Zonder dat deelden alle vormen de stand van rij 0.
const _rijSleutel = (i, sub) => (sub ? `${i}.${sub.j}.${sub.gi}` : i);

// Hoe een kaartje in de overneem-lijst heet. De naam alleen is niet genoeg:
// Bonus Proficiency bestaat bij vier Cleric-domeinen, en dan weet je niet
// welke je pakt.
// Staat de overneem-rij open? Een beeldstand voor dit bewerkmoment, zoals de
// andere uitklappers in dit formulier.
let _overnemenOpen = false;
function _overnemenRijHtml() {
  const lijst = (_all || []).filter(x => x.naam && x.naam !== _edit?.naam
    && ((x.geeft || []).length || _keuzeBlokkenVan(x).length || (x.geeftSpreuk || []).length));
  if (!lijst.length) return `<p class="dm-hint">Er is nog geen ander kaartje met benefits om over te nemen.</p>`;
  return `<div class="vd-overnemen-rij">
    <input class="dm-input dm-input-sm" id="vd-overnemen" list="vd-overnemen-dl" autocomplete="off"
      placeholder="Van welk kaartje? — bv. Strange Modifications">
    <datalist id="vd-overnemen-dl">${lijst.map(x => `<option value="${esc(_overnemenLabel(x))}">`).join('')}</datalist>
    <button type="button" class="dm-btn dm-btn-primary dm-btn-sm"
      onclick="window.vaardigheden.overnemenDoen()">${icon('clipboard-list')} Overnemen</button>
    <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon"
      title="Sluiten" onclick="window.vaardigheden.overnemenOpen()">${icon('x')}</button>
    <span class="dm-hint vd-overnemen-hint">Een <strong>kopie</strong> van zijn benefits, options en
      spells — niet zijn naam, tekst of beeld. Moeten twee kaartjes hetzelfde blíjven zeggen, geef ze
      dan dezelfde naam (een Uses-teller) of hetzelfde label (een Option).</span>
  </div>`;
}

const _overnemenLabel = (x) => [x.naam, x.sub || x.bron].filter(Boolean).join(' — ');
// Eén blok of een lijst blokken — zo staat `keuze` in de data, en beide vormen
// komen voor. Zelfde normalisatie als `_keuzeLijst()` voor het formulier.
const _keuzeBlokkenVan = (x) => (Array.isArray(x?.keuze) ? x.keuze : (x?.keuze ? [x.keuze] : [])).filter(Boolean);

// **Een rij die af is, hoeft niet open te staan.** De editor is een lijst
// klassekeuzes geworden: een feature met vier benefits is zestien velden, en
// dan lees je niet meer wát er staat. Een dichte rij toont de zin die
// `deelTekst()` er zelf van maakt — "resistance tegen Fire, while Raging" —
// en klapt open als je hem aanraakt.
//
// **Dicht is de standaard, open is de uitzondering.** Precies andersom dan je
// zou bouwen, en met opzet: je opent dit venster veel vaker om te kíjken dan
// om één veld te wijzigen, en zestien klassekeuzes zeggen minder dan vier
// zinnen. Wat je aanraakt gaat open; een verse rij staat al open, want die ga
// je net invullen.
//
// De stand hoeft niet bewaard te worden — hij gaat over dit ene bewerkmoment
// — dus een Set die bij het sluiten van de editor leegloopt, zelfde patroon
// als `_mitsOpen` en `_spreukExtraOpen`.
let _geeftOpen = new Set();
// Zegt deze rij al iets? `deelTekst` valt bij een lege rij terug op een
// algemeen woord ("een worp", "Sense"); dat is geen samenvatting maar een
// plaatshouder, en dan hoort de rij open te staan.
const _rijZegtIets = (d) => {
  const t = String(geeftDeelTekst(d) || '').trim();
  if (!t) return false;
  return !_LEGE_ZIN.has(t.toLowerCase());
};
const _LEGE_ZIN = new Set(['een worp', 'sense', 'proficiency met ?', 'resistance tegen ?',
  'advantage op d20 tests', 'lichaam', '?']);
const _rijDicht = (d, sleutel) => !_geeftOpen.has(String(sleutel)) && _rijZegtIets(d);

// **Wat de keuzelijst tóónt, moet ook in de data staan.** Een `<select>` zonder
// lege eerste optie laat zijn eerste waarde zien, maar `_edit` draagt niets tot
// je hem aanraakt — en dan weigert de route de hele regel, stil, want een
// geweigerde benefit geeft geen melding.
//
// Dit is nu **vijf keer** misgegaan, en vier keer is het opgelost door er een
// regel bij te zetten: eerst `ability`, toen `proficiency`, toen `beweging`,
// toen `advantage` (*Brave* van een Halfling), en nu `lichaam` — *Slaapt niet*
// is de eerste stand in de lijst, dus wie hem kiest raakt nooit het veld aan en
// slaat niets op. Het commentaar bij `geeftSoort` beweerde intussen dat
// `ADVANTAGE_WAAROP` de enige lijst zonder lege optie was; dat klopte niet meer
// zodra `LICHAAM_WAT` erbij kwam.
//
// Daarom staat het nu **hier**, naast de lijsten zelf, en op één plek: de
// featurerij én de rij binnen een vorm lazen allebei hun eigen overgetikte
// kopie. Komt er een soort bij met een keuzelijst die niet leeg begint, dan
// hoort hij hier — bewaakt door `tests/geeft-standaard.test.js`, dat elke soort
// zelf rendert en kijkt of wat er geselecteerd staat ook opgeslagen wordt.
const _GEEFT_STAND = {
  ability:     { ab: 'str' },
  proficiency: { wat: 'skill' },
  beweging:    { wat: 'Climb' },
  advantage:   { waarop: ADVANTAGE_WAAROP[0].v },
  lichaam:     { wat: LICHAAM_WAT[0].v },
  // Deze zou het zonder redden: `worpWatVan(d)` valt aan **beide** kanten op
  // *schade* terug — in de rij die hem tekent én in de sanitiser op de server,
  // want het oude vinkje `heelt: true` moet daar nog gelezen worden. Hij staat
  // hier toch, omdat een uitzondering die alleen klopt zolang twee functies het
  // eens blijven geen uitzondering is maar een afhankelijkheid.
  worp:        { wat: 'schade' },
};
// Alleen aanvullen: wat de DM al koos blijft staan.
const _geeftStand = (soort, d) => {
  for (const [k, v] of Object.entries(_GEEFT_STAND[soort] || {})) if (d[k] === undefined || d[k] === '') d[k] = v;
  if (d.plus === 'mod' && !d.ab) d.ab = 'str';
  return d;
};

// **Open en dicht is één knop.** De eerste versie kon alleen openen: je klapte
// een rij uit, vulde hem in, en hij bleef de rest van je bewerkbeurt open
// staan. Elke ándere rij vatte zichzelf samen in een zin, deze ene niet — en
// dat las als "hij is niet opgeslagen". Zo werd het ook gemeld. Het dichtgaan
// ís de bevestiging: in die zin staat precies wat er bewaard is.
// Eerst lezen, anders is wat je net in een ander veld tikte weg bij het
// hertekenen — dezelfde val als bij het wisselen van tabblad.
function _geeftRijToggle(sleutel) {
  _editorLees();
  if (_geeftOpen.has(sleutel)) _geeftOpen.delete(sleutel); else _geeftOpen.add(sleutel);
  _editorHerteken();
}
const _spreukExtraAan = (d, i) =>
  !!d.cast || !!(d.voorwaarden || []).length || _spreukExtraOpen.has(i);

// Wat voor naam dit veld wil. Hij stond vast op "bv. Athletics", ook bij een
// Tool of een Weapon — en een veld dat iets anders suggereert dan het vraagt
// laat je twijfelen aan de velden die wél kloppen.
const _PROF_PLAATS = {
  skill:  'bv. Athletics',
  tool:   "bv. Artisan's Tools",
  weapon: 'bv. Martial Weapons',
  armor:  'bv. Medium armor',
};
const _profPlaats = (wat) => _PROF_PLAATS[wat] || 'bv. Athletics';

// **Een feature kan op een later level nóg iets geven.** Artificer
// Spellcasting leert een extra cantrip op 10 en op 14; een feat kent dat niet,
// want die krijg je in één keer. Geteld over de 1221 features met een
// beschrijving noemen er 85 een later level.
//
// De levels die de tekst zelf noemt staan vooraan — dezelfde afleiding die de
// penningen op het kaartje al gebruikt, dus je kiest wat er staat in plaats
// van het op te zoeken. Daarna de rest, want een DM mag afwijken.
function _niveauOpties() {
  const eigen = Math.max(0, parseInt(_edit?.level) || 0);
  const uitTekst = _groeiUitTekst(_edit?.desc || '', eigen);
  const uit = [{ v: '', label: 'Meteen bij deze feature' }];
  for (const n of uitTekst) uit.push({ v: String(n), label: `Level ${n} · staat in de tekst` });
  for (let n = Math.max(1, eigen); n <= 20; n++) {
    if (!uitTekst.includes(n)) uit.push({ v: String(n), label: `Level ${n}` });
  }
  return uit;
}
// Alleen waar het iets kan betekenen: een feat krijg je in één keer, dus daar
// is "op welk level" geen vraag.
const _toontNiveau = () => !['feat', 'boon'].includes(_edit?.soort);

// `sub` maakt van deze rij de benefitrij van een **vorm**: dezelfde velden,
// alleen hangen de handlers dan aan `(keuze i, vorm j, regel gi)` in plaats
// van aan `(benefit i)`. Zelfde truc als `_keuzeRijHtml` met zijn `sub`, en om
// dezelfde reden: twee renderers die hetzelfde moeten vragen lopen uiteen — en
// dat gebeurde ook. Mijn eerste poging was een eigen, verkleinde rij voor een
// vorm, en daar miste prompt wat een spreuk nodig heeft (waarmee je hem cast,
// de voorwaarden) én het niveauveld, terwijl Drow Magic zijn Faerie Fire juist
// pas op level 3 geeft. Zo werd het ook gemeld.
function _geeftRijHtml(d, i, sub = null) {
  const vorm = _GEEFT_WAARDE[d.soort] || _GEEFT_WAARDE.tekst;
  // Eén plek die het adres kent, zodat geen van de velden hieronder weet of
  // hij op een feature of op een vorm staat.
  const adres = sub ? `${i},${sub.j},${sub.gi}` : `${i}`;
  const veldH = sub ? 'variantGeeftVeld' : 'geeftVeld';
  const zet = (sleutel, val) =>
    `onchange="window.vaardigheden.${veldH}(${adres},'${sleutel}',this.value)"`;
  const inp = (sleutel, plaats, extra = '') => {
    const lijst = _geeftSuggesties(d, sleutel);
    const dl = lijst.length ? `vd-gdl-${sub ? `${i}-${sub.j}-${sub.gi}` : i}-${sleutel}` : '';
    return `<input class="dm-input dm-input-sm vd-eis-waarde" value="${esc(String(d[sleutel] ?? ''))}"
       placeholder="${esc(plaats || '')}" ${extra}${dl ? ` list="${dl}" autocomplete="off"` : ''} ${zet(sleutel)}>${
      dl ? `<datalist id="${dl}">${lijst.map(n => `<option value="${esc(n)}">`).join('')}</datalist>` : ''}`;
  };
  // `waarde` alleen waar de stand niet rechtstreeks in het veld staat: bij een
  // worp komt `wat` uit `worpWatVan(d)`, zodat het oude vinkje `heelt: true`
  // gewoon als *Genezing* geselecteerd staat.
  const kies = (sleutel, opties, waarde) => {
    const nu = waarde === undefined ? d[sleutel] : waarde;
    return `<select class="dm-input dm-input-sm" style="max-width:140px" ${zet(sleutel)}>
      ${opties.map(([v, l]) => `<option value="${v}"${nu === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}
     </select>`;
  };
  const velden = vorm.velden.map(f => {
    // **Wélke ability — maar alleen waar die vraag bestaat.** Bij *Ability
    // Score* altijd; bij een worp alleen als de optelling een ability modifier
    // ís. Die tweede voorwaarde stond dertig regels verderop in deze lus en
    // werd dus **nooit bereikt** — deze regel ving `f === 'ab'` al af, en op
    // *Niets erbij* stond er alsnog een keuzelijst Strength. Zo werd het
    // gemeld. Zelfde les als bij `_filterBar`: zoek op het kale veld, niet op
    // de eerste treffer, en zet een uitzondering bij de regel die hem afvangt.
    if (f === 'ab') {
      if (d.soort === 'worp' && d.plus !== 'mod') return '';
      return kies('ab', Object.entries(AB_NAAM));
    }
    // Een soort schade hoort alleen bij schade: "1d8 genezing Fire" bestaat niet.
    if (f === 'schade' && d.soort === 'worp' && worpWatVan(d) !== 'schade') return '';
    if (f === 'wat' && d.soort === 'proficiency') return kies('wat', _PROF_WAT);
    if (f === 'wat' && d.soort === 'beweging') return kies('wat', BEWEGING.map(x => [x, x]));
    if (f === 'terug')   return kies('terug', TERUG_OPTIES.map(o => [o.v, o.label]));
    if (f === 'waarop')  return kies('waarop', ADVANTAGE_WAAROP.map(o => [o.v, o.label]));
    // **Voor wie.** 12 van de 153 advantages in de campagne gaan over anderen
    // en 4 gaan juist tegen je; dat stond woordelijk in het veld ernaast, en
    // daar is het geen bijzonderheid maar het verschil tussen een voordeel en
    // een nadeel. *Jezelf* is de standaard en zegt niets extra's.
    if (f === 'wie')     return kies('wie', ADVANTAGE_WIE.map(o => [o.v, o.label]));
    // **Hoeveel keer is zelden een kaal getal.** 85 teksten zeggen "equal to
    // your <Ability> modifier", 77 "your Proficiency Bonus", 25 je level — maar
    // 54 wél gewoon een aantal. Een keuzelijst dekt die vijf vormen, en pas bij
    // *een vast aantal* komt er een cijfervakje bij. Een getal intikken dat bij
    // het volgende level niet meer klopt is erger dan geen getal.
    // Wat er verder voor deze spreuk geldt, achter één knop: waarmee je hem
    // cast (dezelfde lijst als bij een Option — één plek die weet dat 39
    // teksten de keuze Int/Wis/Cha laten) en de acht voorwaarden als vinkjes.
    // Geen vrij tekstveld: het is telkens dezelfde handvol zinnen, en een
    // getypte zin valt niet na te rekenen.
    if (f === 'spreukextra') {
      if (!_spreukExtraAan(d, _rijSleutel(i, sub))) return '';
      const aan = new Set(Array.isArray(d.voorwaarden) ? d.voorwaarden : []);
      return `<span class="vd-spreukextra">
        ${kies('cast', _CAST_OPTIES.map(o => [o.v, o.label]))}
        <span class="vd-voorwaarden">${SPREUK_VOORWAARDEN.map(o => `
          <label class="vd-vink" title="${esc(o.label)}">
            <input type="checkbox" ${aan.has(o.v) ? 'checked' : ''}
              onchange="window.vaardigheden.${sub ? 'variantVoorwaarde' : 'voorwaarde'}(${adres},'${escArg(o.v)}',this.checked)">
            <span>${esc(o.label)}</span>
          </label>`).join('')}</span>
      </span>`;
    }
    if (f === 'formule' && d.soort === 'beweging') {
      return kies('formule', BEWEGING_FORMULES.map(o => [o.v, o.label]));
    }
    if (f === 'formule') {
      return kies('formule', USES_FORMULES.map(o => [o.v, o.label]))
        + (d.formule === 'mod' ? kies('ab', Object.entries(AB_NAAM)) : '');
    }
    // Alleen bij *een aantal feet* hoort een cijfervakje: een getal naast
    // "gelijk aan je Speed" zou niet weten wat het betekent.
    // **Vóór de kale `bedrag`-tak hieronder.** Die vangt elk veld met die naam
    // af en zet er een cijfervakje neer; stond deze eronder, dan kreeg *Slaapt
    // niet* er ook een — en dat is precies wat er gebeurde. Zelfde val als bij
    // `ab`, één soort verderop: zoek op het kale veld en zet een uitzondering
    // bij de tak die hem afvangt, niet erachter.
    if (f === 'bedrag' && d.soort === 'lichaam') {
      const o = LICHAAM_WAT.find(x => x.v === String(d.wat || ''));
      if (!o?.getal) return '';
      return `<label class="vd-eenheid">${inp('bedrag', '4', 'inputmode="numeric" maxlength="3" style="max-width:62px"')} ${esc(o.eenheid)}</label>`;
    }
    if (f === 'bedrag' && d.soort === 'beweging') {
      return d.formule ? '' : inp(f, 'bv. 30', 'inputmode="numeric" maxlength="4" style="max-width:76px"');
    }
    if (f === 'bedrag' && d.soort === 'bron') {
      return d.formule ? '' : inp(f, 'bv. 2', 'inputmode="numeric" maxlength="2" style="max-width:62px"');
    }
    // **Een keuze in plaats van een aantal.** Niet elk "uses" is een getal:
    // *Armor Model* geeft je één gekozen stand (Dreadnaught, Guardian,
    // Infiltrator) die je bij een rust opnieuw mag kiezen. Dan hoort er een
    // tekstveld te staan en geen cijfervakje — vandaar dat `bedrag` hierboven
    // bij élke formule wegvalt en dit veld alleen bij `keuze` verschijnt.
    if (f === 'opties') {
      if (d.formule !== 'keuze') return '';
      return `<label class="vd-eenheid" title="De namen waaruit de speler kiest, gescheiden door komma's. Hij kiest er één; wanneer hij opnieuw mag kiezen staat in het veld erachter.">
        ${inp(f, 'Dreadnaught, Guardian, Infiltrator', 'style="min-width:220px"')}</label>`;
    }
    // **"Minimum of once".** 48 van de 50 teksten met een modifier als aantal
    // zeggen dat letterlijk, dus 1 is de standaard — maar hij stond nergens,
    // en bij de twee die het níét zeggen vloerde de app toch. Alleen bij een
    // formule: een vast aantal heeft geen ondergrens-vraag.
    if (f === 'min') {
      if (!d.formule) return '';
      return `<label class="vd-eenheid" title="Hoeveel je er minstens hebt, ook als de formule lager uitkomt. De boeken schrijven hier bijna altijd ‘minimum of once’.">
        min ${inp(f, '1', 'inputmode="numeric" maxlength="2" style="max-width:56px"')}</label>`;
    }
    if (f === 'max') {
      return inp(f, 'max 20', 'inputmode="numeric" maxlength="2" style="max-width:72px"'
                 + ' title="Tot hoever deze score mag stijgen. Leeg = 20, en 30 bij een Epic Boon."');
    }
    if (f === 'perLevel') {
      // Leeg = niets per level; dan is het de eenmalige verhoging ernaast.
      return `<label class="vd-perlevel" title="Hoeveel erbij komt bij élk volgend level. Tough is +2 per level; Boon of Fortitude is eenmalig +40.">
        ${inp(f, '0', 'inputmode="numeric" maxlength="3" style="max-width:62px"')} per level</label>`;
    }
    if (f === 'bedrag' || f === 'bereik') {
      // **Zeg dat het feet zijn.** Bij Speed stond er alleen een kaal
      // cijfervakje met "10" als hint, en dan is het gokken of er 10 of 10
      // voet bedoeld wordt.
      const eenheid = (d.soort === 'snelheid' || f === 'bereik') ? ' ft' : '';
      const veld = inp(f, f === 'bereik' ? 'feet' : vorm.plaats || '1',
                 'inputmode="numeric" maxlength="4" style="max-width:76px"');
      return eenheid ? `<label class="vd-eenheid">${veld}${eenheid}</label>` : veld;
    }
    // **De worp zelf.** Smal veld, want er staat "1d6" in en niet meer: wat de
    // formule verder zegt ("plus half your Barbarian level") is tekst van de
    // feature en niet iets wat de dobbelsteen kan gooien.
    if (f === 'worp') {
      // **Een kaal getal mag ook**, en de hint zei alleen "1d6": "You gain 5
      // temporary hit points" heeft niets te gooien. Leeg mag ook zodra er een
      // optelling naast staat — dan is díé het hele getal.
      return inp(f, '1d6 of 5', 'maxlength="12" style="max-width:92px" autocapitalize="off" spellcheck="false"');
    }
    // **Wat erbij opgeteld wordt.** Dezelfde vier vormen als bij een teller
    // (37 van de 61 optellingen in deze campagne zijn een ability modifier),
    // dus dezelfde lijst — en bij *een ability modifier* hoort de vraag wélke.
    // Een vást getal hoort niet hier maar in het worpveld ("2d6+3"): dat kan
    // de dobbelsteen rechtstreeks gooien.
    if (f === 'plus') {
      return `<label class="vd-eenheid" title="Wat er bij de worp opgeteld wordt. Een vast getal tik je in het worpveld zelf (2d6+3).">
        + ${kies('plus', WORP_PLUS.map(o => [o.v, o.label]))}</label>`;
    }
    // Genezing sluit een schadesoort uit — vandaar een vinkje en geen derde
    // keuzelijst, en het schadeveld verdwijnt zodra hij aanstaat.
    // **Wat die worp dóét.** Dit was een vinkje *heelt*, en dat dekte drie
    // dingen tegelijk: 26 genezingen, 55 features met Temporary Hit Points en
    // 14 die schade juist verlagen. Tijdelijke HP zijn geen genezing — ze
    // stapelen niet en vullen niet aan tot je maximum — en schade verlagen al
    // helemaal niet. Vier standen dus; het oude vinkje blijft gelezen worden,
    // vandaar dat de stand uit `worpWatVan(d)` komt en niet uit `d.wat`.
    if (f === 'wat' && d.soort === 'lichaam') {
      return kies('wat', LICHAAM_WAT.map(o => [o.v, o.label]), String(d.wat || LICHAAM_WAT[0].v));
    }
    // Alleen waar er een getal bij hoort: "slaapt niet 4" betekent niets.
    // Hoeveel er tegelijk komen. Leeg is één — dat is verreweg het gewone
    // geval, en "1×" op een kaartje is ruis.
    if (f === 'aantal' && d.soort === 'oproep') {
      return `<label class="vd-eenheid" title="Hoeveel wezens dit kaartje tegelijk oproept. Leeg is één.">
        ${inp('aantal', '1', 'inputmode="numeric" maxlength="2" style="max-width:56px"')}×</label>`;
    }
    if (f === 'wat' && d.soort === 'worp') {
      return kies('wat', WORP_WAT.map(o => [o.v, o.label]), worpWatVan(d));
    }
    if (f === 'schade' && d.soort === 'worp') return d.heelt ? '' : inp(f, 'bv. Fire');
    if (f === 'naam' && d.soort === 'proficiency') return inp(f, _profPlaats(d.wat));
    return inp(f, vorm.plaats);
  }).join('');
  const teken = GEEFT_SOORTEN.find(o => o.v === d.soort)?.icon || 'scroll-text';
  // **De voorwaarde staat achter een plusje.** Bij de meeste benefits blijft
  // hij leeg, en als vol veld nam hij de halve rij in beslag — precies de
  // ruimte die de naam nodig heeft. Staat er iets, dan klapt hij vanzelf open.
  const mitsAan = !!String(d.mits || '').trim() || _mitsOpen.has(_rijSleutel(i, sub));
  const sleutel = _rijSleutel(i, sub);
  // **Dicht: de zin die deze rij zelf maakt.** Dezelfde `deelTekst()` die op
  // het kaartje en op het spelersblad staat, dus wat je hier leest is precies
  // wat de speler straks ziet — en dat is meteen de controle.
  if (_rijDicht(d, sleutel)) {
    return `<div class="vd-eis-rij vd-geeft-rij vd-rij-dicht"
      onclick="window.vaardigheden.${sub ? 'variantGeeftOpen' : 'geeftRijOpen'}(${adres})"
      title="Klik om te bewerken">
      <span class="vd-rij-teken" title="${esc(GEEFT_SOORTEN.find(o => o.v === d.soort)?.label || '')}">${icon(teken)}</span>
      <span class="vd-rij-zin" title="${esc(geeftDeelTekst(d))}">${esc(geeftDeelTekst(d))}</span>
      ${d.level ? `<em class="vd-rij-vanaf">L${esc(String(d.level))}</em>` : ''}
      <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon"
        title="Deze benefit weghalen"
        onclick="event.stopPropagation();window.vaardigheden.${sub ? 'variantGeeftWeg' : 'geeftWeg'}(${adres})">${icon('trash')}</button>
    </div>`;
  }
  return `<div class="vd-eis-rij vd-geeft-rij${mitsAan ? ' heeft-mits' : ''}">
    <span class="vd-rij-teken" title="${esc(GEEFT_SOORTEN.find(o => o.v === d.soort)?.label || '')}">${icon(teken)}</span>
    <select class="dm-input dm-input-sm vd-eis-soort"
      onchange="window.vaardigheden.${sub ? 'variantGeeftSoort' : 'geeftSoort'}(${adres},this.value)">
      ${GEEFT_SOORTEN.map(o => `<option value="${o.v}"${d.soort === o.v ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>
    ${velden}
    ${_toontNiveau() ? `<select class="dm-input dm-input-sm vd-rij-niveau"
      title="Vanaf welk level je dit krijgt. Leeg = meteen bij deze feature."
      ${zet('level')}>
      ${_niveauOpties().map(o => `<option value="${esc(o.v)}"${String(d.level || '') === o.v ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>` : ''}
    ${d.soort === 'spreuk' ? `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon${_spreukExtraAan(d, _rijSleutel(i, sub)) ? ' is-aan' : ''}"
      title="Waarmee je hem cast, en wat er verder voor geldt"
      onclick="window.vaardigheden.${sub ? 'variantSpreukExtra' : 'spreukExtraToggle'}(${adres})">${icon('wand-sparkles')}</button>` : ''}
    <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon${mitsAan ? ' is-aan' : ''}"
      title="Een voorwaarde erbij — dan komt deze benefit niet op het spelersblad"
      onclick="window.vaardigheden.${sub ? 'variantMitsToggle' : 'mitsToggle'}(${adres})">${icon('plus')}</button>
    ${_rijZegtIets(d) ? `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon"
      title="Deze regel dichtklappen — dan staat er wat hij doet"
      onclick="window.vaardigheden.${sub ? 'variantGeeftOpen' : 'geeftRijOpen'}(${adres})">${icon('minimize-2')}</button>` : ''}
    <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon"
      title="Deze benefit weghalen" onclick="window.vaardigheden.${sub ? 'variantGeeftWeg' : 'geeftWeg'}(${adres})">${icon('trash')}</button>
    ${mitsAan ? `<input class="dm-input dm-input-sm vd-geeft-mits" value="${esc(String(d.mits || ''))}"
      placeholder="alleen als… (bv. while Raging)"
      title="Staat hier iets, dan komt het bij je kenmerken en niet in een vakje"
      ${zet('mits')}>` : ''}
  </div>`;
}

// **Alles wat een feat oplevert staat onder één kop.** Er stonden drie
// blokken onder elkaar die alle drie hetzelfde beantwoordden: *Wat levert het
// op?*, *Geeft spreuk* en *Wat laat deze feature kiezen?*. Een spreuk is een
// gave, en een keuze is een gave waarvan jij de smaak kiest — ze horen bij
// elkaar, en drie koppen maakten er drie onderwerpen van.
// Een spell als regel in dezelfde lijst, met hetzelfde teken en een eigen
// kleur. Hij was een rij chips onder een zoekveld — een derde vorm voor
// hetzelfde soort gegeven.
function _spreukRijHtml(naam, i) {
  return `<div class="vd-eis-rij vd-spell-rij">
    <span class="vd-rij-teken" title="Spell">${icon('sparkles')}</span>
    <span class="vd-spell-label">Spell</span>
    <input class="dm-input dm-input-sm vd-eis-waarde" list="vd-spreuk-dl" autocomplete="off"
      value="${esc(naam)}" placeholder="Zoek een spell of cantrip\u2026"
      onchange="window.vaardigheden.spreukRijZet(${i}, this.value)">
    <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon"
      title="Deze spell weghalen" onclick="window.vaardigheden.spreukEraf(${i})">${icon('trash')}</button>
  </div>`;
}

// **De beschrijving noemt de spells al.** 145 featureteksten in Grisburgh
// dragen een `[[naam]]`, samen 651 verwijzingen — daar zijn ze ooit met
// `scripts/spreuken-koppelen.js` in gezet. Niet alles tussen die haken is een
// spell ("Boon of Irresistible Offense" staat er ook zo), dus we houden alleen
// over wat de spreukenbibliotheek kent.
function _spreukenInTekst(desc) {
  const namen = new Set((_spreukNamen || []).map(n => n.toLowerCase()));
  const uit = [];
  for (const m of String(desc || '').matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) {
    const naam = m[1].trim();
    const echt = (_spreukNamen || []).find(n => n.toLowerCase() === naam.toLowerCase());
    if (echt && !uit.includes(echt)) uit.push(echt);
  }
  return uit;
}

// **Hier stond `_geeftEditorHtml`**: de lijst met benefits, options en spells
// plus hun plusknoppen. De benefits gingen op 20 dec 2026 de ijskast in en de
// Options volgden kort daarna — ASI en Epic Boon blijven achter de schermen
// gekoppeld, maar je bewerkt ze niet meer in dit formulier. Daarmee had het
// blok geen inhoud meer en is het weg. De data en de renderers zijn ongemoeid;
// de enige koppeling die hier echt thuishoort (een wezen uit het bestiarium)
// staat nu als eigen veld bij Soort.


// **Eén venster, twee tabjes.** Wat een feat vraagt en wat hij oplevert zijn
// twee kanten van dezelfde vraag, en ze zijn allebei lang: twaalf soorten
// gaven, elf soorten eisen, per rij vijf velden. Onder elkaar vulden ze het
// halve formulier terwijl je er bij de meeste features niets in hoeft. Als
// uitklap met twee tabjes heb je de ruimte wanneer je hem nodig hebt, en zie
// je dicht wát erin zit.
let _featTab = 'eis';
// **Of de uitklap openstaat, is een stand en geen afleiding.** Hij was
// `open` zodra er al iets ingevuld was — maar bij een lege feat is die telling
// leeg, dus klapte het paneel dicht zodra je op een tabje drukte: het
// formulier hertekent, en dan stond er geen `open` meer. Je zag het alleen bij
// een feat waar nog niets in stond, want bij de rest hield de telling hem open.
// `null` betekent "nog niet aangeraakt": dan beslist de telling, zoals eerst.
let _featTabsOpen = null;

// **Niet alleen een feat geeft iets.** Dit blok stond achter
// `soort === 'feat' || 'boon'`, en daarmee had een class feature of een
// species trait nergens een plek om te zeggen wát hij oplevert — terwijl juist
// dáár het meeste zit: 130 van de 288 keuzeblokken in deze campagne hangen aan
// een class. Zo werd het ook gemeld.
//
// De **eisen** blijven wel bij de feats. Een class feature heeft geen
// prerequisite: wanneer je hem krijgt staat in de tijdlijn, en een tweede plek
// om dat te zeggen loopt vroeg of laat uit de pas.
function _featTabsHtml(e, metEisen = true) {
  const nEis = metEisen ? (Array.isArray(_edit.eisen) ? _edit.eisen : []).length : 0;
  // Alleen de Options tellen nog: de benefits zijn de ijskast in en worden
  // hier niet meer bewerkt. Ze staan nog wél in de data en op het kaartje.
  const telling = nEis ? `${nEis} eis${nEis === 1 ? '' : 'en'}` : '';
  // Zonder eisen is er niets te wisselen: dan geen tabbalk en geen kop die
  // iets belooft wat er niet staat.
  // **Alleen de prerequisites nog.** De Options zijn mee de ijskast in: ASI en
  // Epic Boon blijven achter de schermen gekoppeld (ze staan in de data en de
  // personagemaker leest ze), maar je bewerkt ze hier niet meer. Wat wél in de
  // editor hoort is de koppeling met een wezen uit het bestiarium, en die
  // staat hierboven bij Soort.
  //
  // Zonder eisen valt er dus niets meer te tonen: dan geen uitklap.
  if (!metEisen) return '';
  const kop = 'Prerequisites';
  return `
    <details class="vd-uitklap vd-feattabs"${(_featTabsOpen === null ? !!telling : _featTabsOpen) ? ' open' : ''}
      ontoggle="window.vaardigheden.featTabsToggle(this.open)">
      <!-- "Opbrengst" was een eigen woord; de boeken zeggen het zelf. 104
           van de 124 feats met tekst in deze campagne schrijven letterlijk
           "You gain the following benefits". Bewust niet "abilities": dat is
           in D&D de ability score, en die staat hier al als soort. -->
      <summary>${kop}${telling ? ` · ${esc(telling)}` : ''}</summary>
      ${_eisEditorHtml(e)}
    </details>`;
}

// **Wat hij oplevert, op het kaartje zelf.** Dat stond alleen in het
// voorbeeld bij het kiezen op de tijdlijn — terwijl het Heldenboek juist de
// plek is waar je feats naast elkaar legt vóór je kiest. De eis stond er wel,
// de opbrengst niet.
//
// Benefits die in een vakje op het blad landen staan voorop; wat daar geen
// plek voor heeft (een teller, een spreuk, een eigen tekst) en alles met een
// voorwaarde staat eronder — het verschil is of het ergens in je blad komt te
// staan of alleen bij je kenmerken.
function _geeftBlokHtml(it) {
  const geeft = Array.isArray(it?.geeft) ? it.geeft : [];
  if (!geeft.length) return '';
  const prof = isDM() ? null : window._lastPlayerProfile;
  const { voorstel, bijKenmerk } = prof
    // Een Epic Boon mag tot 30, de rest tot 20 — dat staat in hun eigen tekst,
    // dus het is geen veld maar een afleiding uit de soort.
    ? voorstelVoorBlad(geeft, prof, it.naam, { abMax: it.soort === 'boon' ? 30 : 20 })
    : { voorstel: [], bijKenmerk: [] };
  const regel = (d) => {
    const cls = isVoorwaardelijk(d) ? 'mits' : landtOpBlad(d) ? 'blad' : 'kenmerk';
    return `<li class="vk-geeftregel vk-geeftregel--${cls}">${esc(geeftDeelTekst(d))}</li>`;
  };
  return `<div class="vk-eis vk-geeft">
    <div class="vk-eis-kop">Dit levert hij op</div>
    <ul class="vk-eislijst">${geeft.map(regel).join('')}</ul>
    ${voorstel.length ? `<p class="vk-eis-noot">${icon('user')} Op je blad: ${
      esc(voorstel.map(v => `${v.label} ${v.van} → ${v.naar}`).join(' · '))}</p>` : ''}
  </div>`;
}

// **De twee blokken hangen aan hun eigen data, niet aan de klassen.**
// Ze stonden achter een vroege uitstap op `_klassenVoorFeat`, en die gaat over
// iets anders: *welke class voldoet hieraan*. Is dat antwoord leeg, dan viel
// het eis- én het benefitblok weg. Dat is geen randgeval — **101 van de 247
// feats in Grisburgh vragen niets** (elke Origin feat, Alert, Crafter), en dat
// zijn juist de feats waar straks benefits in komen. Het bleef onzichtbaar
// omdat er op dit moment precies één feat benefits draagt.
function _featChipsHtml(lijst) {
  return lijst.sort().map(n =>
    `<button class="vk-feat" onclick="window.vaardigheden.naarKlasse('${escArg(n)}')">${icon(_klasseIcoon(n))} ${esc(n)}</button>`).join('');
}

// De uitleg achter elke kop ("hier aan gehangen", "staat op hun lijst") is
// eraf: een kop die zichzelf moet uitleggen is de verkeerde kop, en drie
// regels onderschrift onder een feat lezen als een handleiding.
function _featRij(label, lijst) {
  return lijst.length ? `
    <div class="vk-featrij">
      <div class="vk-featrij-kop">${esc(label)}</div>
      <div class="vk-featchips">${_featChipsHtml(lijst)}</div>
    </div>` : '';
}

// **De spreuk is hier het antwoord, niet de klassen.** Hij stond als
// voetnoot onder een rij classes die groter was afgedrukt — terwijl je bij
// "geeft een spreuk" wilt weten wélke. De naam staat nu bovenaan en de
// classes eronder als bijregel; de klasse sb-spellijst maakt er een knop naar
// het spreukenboek van zodra de bibliotheek geladen is.
function _featSpreukRij(it) {
  const k = _klassenVoorFeat(it);
  if (!k || !k.geeftSpreuk.length) return '';
  return `
    <div class="vk-featrij">
      <div class="vk-featrij-kop">Geeft een spreuk</div>
      <div class="vk-spreuknaam sb-spellijst">${k.geeftSpreuk.map(esc).join(', ')}</div>
      ${k.viaSpreuk.length ? `<div class="vk-featbijregel">Op de lijst van ${k.viaSpreuk.sort().map(esc).join(' \u00b7 ')}</div>` : ''}
    </div>`;
}

// **Eén manier waarop een tabblad in een venster werkt.** Dit stond als losse
// lus in het houder-venster; nu heeft het feat-venster hem ook, en twee
// kopieën van dezelfde vier regels lopen vroeg of laat uiteen.
// **Wie houdt deze feature bij?** Lui geladen nadat het venster openstaat:
// het is een vraag die de DM stelt, geen gegeven dat bij een beschrijving
// hoort. Zelfde vorm als het tabblad *Bezit* bij een voorwerp.
//
// De aantekening van de speler gaat mee. Dat is bewust: hij staat toch al op
// het geprinte blad, en juist daar lees je waarom iemand iets anders speelt
// dan het boek zegt.
const _MOMENT_WOORD = {
  lang: 'na een Long Rest', kort: 'na een Short or Long Rest',
  'kort-een': 'één na een Short Rest', dag: 'elke dag',
  turn: 'elke turn', level: 'bij een nieuw level',
};
async function _wieLaden(naam) {
  const vak = document.querySelector('#modal-overlay .vd-wie');
  if (!vak || !naam) return;
  let data;
  try { data = await api.featureWie(naam); } catch { vak.innerHTML = '<p class="dm-hint">Dat lukte niet.</p>'; return; }
  // Staat het venster er nog, en gaat het nog over dezelfde feature?
  if (!document.body.contains(vak) || vak.dataset.naam !== naam) return;
  const l = data?.spelers || [];
  if (!l.length) { vak.innerHTML = '<p class="dm-hint">Niemand houdt dit zelf bij.</p>'; return; }
  vak.innerHTML = l.map(p => {
    const moment = p.terug
      ? (p.terug === 'level' && p.terugLevel ? `op level ${p.terugLevel}` : (_MOMENT_WOORD[p.terug] || p.terug))
      : '';
    const stukjes = [
      p.max ? `${p.over}/${p.max} over` : '',
      p.gekozen?.length ? `koos ${p.gekozen.join(', ')}` : '',
      p.kiesOpen ? 'moet nog kiezen' : '',
      moment,
      p.verwerkt ? 'ingesteld' : '',
      p.herinner ? `herinnering ${p.herinner === 'elk' ? 'bij elk level' : `op level ${p.herinner}`}` : '',
    ].filter(Boolean);
    return `<div class="vd-wie-rij">
      <span class="vd-wie-naam">${esc(p.naam)}</span>
      ${p.groep ? `<span class="vd-wie-groep">${esc(p.groep)}</span>` : ''}
      ${stukjes.length ? `<span class="vd-wie-stand">${esc(stukjes.join(' · '))}</span>` : ''}
      ${p.note ? `<p class="vd-wie-notitie">${esc(p.note)}</p>` : ''}
    </div>`;
  }).join('');
}

function _tabsBinden(vak, sleutels) {
  if (!vak) return;
  vak.querySelectorAll('.detail-tab').forEach(btn => btn.addEventListener('click', () => {
    vak.querySelectorAll('.detail-tab').forEach(b => b.classList.toggle('detail-tab--active', b === btn));
    for (const k of sleutels) vak.querySelector(`#dtab-${k}`)?.classList.toggle('hidden', k !== btn.dataset.dtab);
  }));
}

// Wat de feat **vraagt** en wat hij **geeft**, elk als eigen paneel voor het
// venster. Dezelfde tweedeling als in de editor en met dezelfde woorden —
// vereisten en abilities — zodat invullen en nalezen hetzelfde heten. Een
// leeg paneel geeft een lege string terug en krijgt dus geen tabblad: zelfde
// regel als bij de bladen van een tegel.
function _vereistenHtml(it) {
  const k = _klassenVoorFeat(it);
  const binnen = _eisBlokHtml(it) + (k ? _featRij('Via de eis', k.viaEis) : '');
  return binnen.trim() ? `<div class="vk-feats vk-feats--omgekeerd">${binnen}</div>` : '';
}

function _abilitiesHtml(it) {
  const binnen = _geeftBlokHtml(it) + _featSpreukRij(it);
  return binnen.trim() ? `<div class="vk-feats vk-feats--omgekeerd">${binnen}</div>` : '';
}

// **Geen meldingen bij het bijwerken van een kaartje.** Dit tabblad gaf een
// toast bij elke bewaarde uitleg, elke gekozen plaat en elk focuspunt — en dat
// zijn precies de handelingen waarvan je het resultaat voor je neus ziet: het
// venster gaat dicht en het kaartje staat er anders bij. Een melding die zegt
// wat je net zag, onderbreekt alleen. Fouten melden zich wel.

// ── Het venster achter een kaartje ──────────────────────────────────────────
// Een class, een subclass, een species en een background hebben allemaal
// hetzelfde venster. Op het kaartje zelf past maar een stukje: dat heeft een
// vaste hoogte, want de voorkant en de achterkant liggen over elkaar heen om
// te kunnen draaien. Daarom kapt de tekst dáár af en staat hier het hele
// verhaal — precies zoals je op een feature klikt om die uit te lezen.
//
// Waar een houder staat, staat op één plek. Dat was drie keer apart
// uitgeschreven, en op één van die plekken stond `prog.backgrounds` in plaats
// van `backgrounds`: een background bewerken zei dan dat hij niet bestond.
function _houderVan(soort, naam, bron = '') {
  if (soort === 'subclass') return _bron?.prog?.classes?.[bron]?.subclasses?.[naam];
  if (soort === 'variant')  return _bron?.prog?.species?.[bron]?.varianten?.[naam];
  if (soort === 'class')    return _bron?.prog?.classes?.[naam];
  if (soort === 'species')  return _bron?.prog?.species?.[naam];
  return _bron?.backgrounds?.[naam];
}

// ── De tweede laag ───────────────────────────────────────────────────────────
// Een class heeft subclasses, een species heeft varianten. Hetzelfde begrip
// met twee namen, want "subclass" zou op een speciekaartje niet kloppen. Eén
// plek die zegt welke het is, zodat de kolom, het kaartje en de editor er niet
// ieder hun eigen antwoord op hoeven te hebben.
function _tweedeLaag(bron) {
  const k = _bron?.prog?.classes?.[bron];
  if (k) {
    return { bak: k.subclasses || {}, soort: 'subclass', veld: 'subclasses',
             label: k.subclassLabel || 'Subclass', level: parseInt(k.subclassLevel) || 3 };
  }
  const v = _bron?.prog?.species?.[bron];
  if (v) {
    return { bak: v.varianten || {}, soort: 'variant', veld: 'varianten',
             label: v.variantLabel || 'Variant', level: parseInt(v.variantLevel) || 1 };
  }
  return null;
}

// De features die onder een houder hangen, met het level ervoor. Je klikt er
// doorheen naar het kaartje van die feature zelf.
function _houderFeaturesHtml(soort, naam, bron) {
  const data = _houderVan(soort, naam, bron);
  const levels = Object.keys(data?.levels || {}).map(Number)
    .filter(l => (data.levels[l] || []).length).sort((a, b) => a - b);
  const eigen = levels.reduce((t, l) => t + data.levels[l].length, 0);
  // En wat de app níét heeft: de námen uit `bronnen/features-elders.json`, die
  // geen tekst dragen — je ziet waar het over gaat en klikt door naar de
  // naslag. Per naam, niet per houder: wat in de campagne staat wint, de rest
  // blijft wegwijzer. Zie `_eldersAanvulling`.
  const aanvul = _eldersAanvulling(soort, naam, data, bron);
  const aantal = eigen + aanvul.length;
  if (!eigen) return { ..._eldersFeaturesHtml(soort, naam, aanvul), eigen: 0 };
  const zoek = (f) => (_all || []).find(x => x.naam === f.name && x.soort === soort
    && ((soort === 'subclass' || soort === 'variant') ? x.bron === bron && x.sub === naam : x.bron === naam));
  // Dezelfde feature op vier levels is hier ook één regel — net als in het
  // raster. De treden erboven staan rechts in de rij; `_all` heeft ze al
  // samengevoegd, dus we lezen ze daar af.
  const gezien = new Set();
  const rijen = levels.map(l => (data.levels[l] || []).map(f => {
    const sleutel = String(f.name || '').toLowerCase();
    if (gezien.has(sleutel)) return '';
    gezien.add(sleutel);
    const it = zoek(f);
    const ook = (it?.levels || []).filter(x => x !== l);
    const klik = it
      ? ` onclick="window.vaardigheden.uitKaartVenster('${escA(it.key)}','${escA(soort)}','${escA(naam)}','${escA(bron || '')}')"`
      : '';
    return `<button class="vd-subfeature"${klik}${it ? '' : ' disabled'}>
      <!-- De bol blijft staan, leeg: in dezelfde lijst kan Darkvision
           (inherent) naast Gift of the Svirfneblin (op 3) staan, en dan horen
           hun namen nog steeds onder elkaar te beginnen.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <span class="vd-subfeature-lvl${_toontLevel(soort, l) ? '' : ' is-leeg'}">${_toontLevel(soort, l) ? l : ''}</span>
      <span class="vd-subfeature-naam">${esc(f.name)}</span>
      ${ook.length ? `<span class="vd-subfeature-ook">${ook.join(' · ')}</span>` : ''}
    </button>`;
  }).join('')).join('');
  const bij = _eldersFeaturesHtml(soort, naam, aanvul);
  return { aantal, rijen: rijen + bij.rijen, elders: bij.aantal, eigen };
}

// De namen van de features van iets dat niet in de app staat, elk met de weg
// naar buiten. Geen level ervoor: dat staat in het boek, en de ene druk zet het
// anders dan de andere.
// Op welke levels geeft deze class zijn subclasses features? Niet uit een
// tabel die we zelf bijhouden, maar afgelezen aan de subclasses die hun
// features wél meebrengen — bij elke class van de app is dat één vaste reeks.
function _subclassLevelsVan(klasse) {
  const subs = _bron?.prog?.classes?.[klasse]?.subclasses || {};
  for (const data of Object.values(subs)) {
    const lv = Object.entries(data.levels || {})
      .filter(([, rijen]) => (rijen || []).length)
      .map(([n]) => parseInt(n)).filter(Boolean).sort((a, b) => a - b);
    if (lv.length) return lv;
  }
  return [];
}

function _eldersFeaturesHtml(soort, naam, lijst) {
  const rijen_ = lijst || _eldersAanvulling(soort, naam, null);
  if (!rijen_.length) return { aantal: 0, rijen: '', elders: 0 };
  const rijen = rijen_.map(f => {
    const zoek = window.app?.bronLink?.(`${f.naam} ${naam}`, 'feature') || '';
    // Staat het level erbij, dan staat het waar het bij een eigen feature ook
    // staat. Zo niet, dan het boekje: hier niet, daar wel.
    return `<a class="vd-subfeature vd-subfeature--elders" href="${esc(zoek)}" target="_blank" rel="noopener"
      title="${esc(f.naam)} opzoeken — de tekst staat in het boek, niet in de app">
      <span class="vd-subfeature-lvl">${f.level ? esc(String(f.level)) : icon('book-open')}</span>
      <span class="vd-subfeature-naam">${esc(f.naam)}</span>
      <span class="vd-subfeature-naslag">${icon('arrow-up-right')}</span>
    </a>`;
  }).join('');
  return { aantal: rijen_.length, rijen, elders: rijen_.length };
}

// Wat er op het kaartje in de kolom "Core Traits" staat, hier als dezelfde
// rijen. Eén bron voor allebei, zodat het kaartje en het venster niet uit
// elkaar kunnen lopen.
function _houderRijen(soort, naam, bron, { metBoek = true } = {}) {
  if (soort === 'class')   return _klasseRijen(naam);
  // In het **venster** zijn "Traits 7", "Op level 1 · 3 · 5" en "Vanaf 1: …"
  // een samenvatting van de lijst die er tien pixels onder staat, mét de
  // levels erbij. Een class heeft dat probleem niet — daar zijn de rijen zijn
  // kerngegevens. Dus hier hetzelfde: alleen wat een species ís, plus de
  // keuze die erbij hoort (Elven Lineage), en niet wat je er zelf uit kunt
  // tellen.
  if (soort === 'species') return _volkRijen(naam, { kern: true, metOpties: true });
  if (soort === 'background') return _achtergrondRijen(naam);
  const data = _houderVan(soort, naam, bron);
  const veld = window._subSignatureVoor?.(naam);
  return [
    veld ? ['Eigen veld', veld.feature] : null,
    // Heeft deze subclass geen features met een level, dan is "wanneer krijg ik
    // wat" niet te beantwoorden uit wat hier staat. Wél te zeggen is waar ze
    // bij déze class liggen — dat leest de app af aan de subclasses die hun
    // features wél meebrengen.
    (() => {
      if (Object.values(data?.levels || {}).flat().length) return null;
      const lv = _subclassLevelsVan(bron);
      return lv.length ? ['Features op', `level ${lv.join(', ')}`] : null;
    })(),
    // In het venster staat het boek al in de regel bovenaan; twee keer
    // hetzelfde boek onder elkaar is er een te veel.
    metBoek && data?.boek ? ['Uit', data.boek] : null,
  ].filter(Boolean);
}

function _kaartVenster(soort, naam, bron = '') {
  const data = _houderVan(soort, naam, bron);
  if (!data) { window._showToast?.(`${naam} staat niet in deze campagne.`); return; }
  const uitleg = String(data.desc || '').trim();
  const beeld  = _hbBeeld(soort, naam);
  const focus  = _hbBeeldRuw(soort, naam)?.focus || '';
  const veilig = esc(naam).replace(/'/g, "\\'");
  const veiligB = esc(bron || '').replace(/'/g, "\\'");
  const soortLabel = (soort === 'subclass' || soort === 'variant')
    ? (_tweedeLaag(bron)?.label || (soort === 'variant' ? 'Variant' : 'Subclass'))
    : { class: 'Class', species: 'Origin', background: 'Background' }[soort] || soort;
  // Het boek: dat van de houder zelf, en anders dat van de meegeleverde lijst
  // — zo staat er bij een species niet alleen "Origin" terwijl we de druk
  // gewoon weten. Zelfde terugval als op het kaartje.
  const boek = data.boek
    || ((soort === 'species' || soort === 'variant')
        ? _boekVol(_volkBasis?.[soort === 'variant' ? bron : naam]?._boek) : '');
  const meta = [soortLabel, (soort === 'subclass' || soort === 'variant') ? bron : '', boek || '']
    .filter(Boolean).map(esc).join(' · ');
  const rijen = _houderRijen(soort, naam, bron, { metBoek: false });
  // De knop naar de spreukenlijst stond op het kaartje zelf en viel daar weg
  // zodra de kerngegevens de hoogte opmaakten. Hier is er plaats voor.
  const cast = soort === 'class' ? _castVan(naam) : soort === 'subclass' ? _castVan(bron, naam) : null;
  const naarSpreuken = soort === 'class' ? _lijstenVan(naam) : soort === 'subclass' ? _lijstenVan(bron, naam) : [];
  // `elders` is hier een **aantal**: hoeveel van die features alleen bij naam
  // bekend zijn. Dat kan nu naast eigen features staan — bewerk je er één van
  // een subclass uit een boek, dan is die eigen en blijven de andere wegwijzer.
  const { aantal, rijen: features, elders, eigen } = _houderFeaturesHtml(soort, naam, bron);

  // **Een background krijgt twee tabbladen.** Zijn verhaal is vier alinea's
  // lang (Far Traveler beschrijft vijf landstreken), en daaronder stonden de
  // proficiencies, de uitrusting én zijn bijzondere feature achter elkaar op
  // één rol. Wie wil weten wat hij krijgt, scrolt dan langs het hele verhaal.
  // Nu ligt het naast elkaar: Verhaal en Eigenschappen.
  //
  // Alleen bij een background: een class of species heeft zijn features als
  // kaartjes eronder, en dat is al een eigen laag.
  const tabs = soort === 'background' && (uitleg || rijen.length);
  // Wat een background geeft (skills, tools, uitrusting) tegenover zijn
  // **bijzondere feature** — die heeft een eigen naam en een eigen alinea, en
  // als rij in een tweekolommenlijst werd dat een prop tekst naast een label.
  const vast = new Set([..._BG_VAST, 'Tool Proficiency'].map(x => x.toLowerCase()));
  const bgVaste = tabs ? rijen.filter(([k]) => vast.has(String(k).toLowerCase())) : rijen;
  const bgEigen = tabs ? rijen.filter(([k]) => !vast.has(String(k).toLowerCase())) : [];
  const rijenHtml = (lijst) => lijst.length ? `<dl class="vk-training vd-kv-training">
    ${lijst.map(([k, v, html]) => `<dt>${esc(k)}</dt><dd>${html ?? _rijWaardeHtml(v)}</dd>`).join('')}
  </dl>` : '';
  const verhaalHtml = uitleg
    ? `<div class="prog-detail-desc">${window._vaardigTekstHtml?.(uitleg) ?? _bron?.md?.(uitleg) ?? esc(uitleg)}</div>`
    : `<p class="dm-hint">Er staat nog geen uitleg bij deze ${esc(soortLabel.toLowerCase())}. ${isDM() ? 'Schrijf hem erbij — dan leest iedereen aan tafel hetzelfde.' : 'Vraag je DM of hij hem invult.'}</p>`;
  const eigenHtml = `${rijenHtml(bgVaste)}
    ${bgEigen.map(([k, v]) => `<div class="vd-bgfeature">
      <div class="vd-bgfeature-kop">${icon('sparkle')} ${esc(k)}</div>
      ${String(v || '').trim()
        ? `<div class="prog-detail-desc">${window._vaardigTekstHtml?.(String(v)) ?? esc(v)}</div>`
        : `<p class="dm-hint">Wat deze feature doet staat in het boek. ${isDM() ? 'Tik hem erbij via Kaartje bewerken.' : 'Vraag je DM of hij hem invult.'}</p>`}
    </div>`).join('')}`;

  window.app.openModal(naam, '', `
    <div class="vd-subvenster">
      ${_heroHtml({ src: beeld, focus })}
      <p class="vd-subvenster-meta">${meta}</p>
      ${data.ondertitel ? `<p class="vd-kv-onder">${esc(String(data.ondertitel).trim())}</p>` : ''}
      ${tabs ? `
        <div class="detail-tab-nav">
          <button class="detail-tab detail-tab--active" data-dtab="verhaal">Verhaal</button>
          <button class="detail-tab" data-dtab="eigenschappen">Eigenschappen</button>
        </div>
        <div id="dtab-verhaal">${verhaalHtml}</div>
        <div id="dtab-eigenschappen" class="hidden">${eigenHtml}</div>`
      : cast ? `
        <div class="detail-tab-nav">
          <button class="detail-tab detail-tab--active" data-dtab="verhaal">${esc(soortLabel)}</button>
          <button class="detail-tab" data-dtab="spellcasting">Spellcasting</button>
        </div>
        <div id="dtab-verhaal">${verhaalHtml}${rijenHtml(rijen)}</div>
        <div id="dtab-spellcasting" class="hidden">${SC.leesHtml(cast, _castData?.patronen)}</div>`
      : `${verhaalHtml}${rijenHtml(rijen)}`}
      ${naarSpreuken.length || isDM() ? `<div class="spreuk-dm-knoppen">
        ${naarSpreuken.map(l => `<button class="spreuk-detail-imgbtn" onclick="window.vaardigheden.naarSpreuken('${escArg(l)}')">${icon('book-open')} Spreukenlijst${naarSpreuken.length > 1 || l !== naam ? ` ${esc(l)}` : ''}</button>`).join('')}
        ${isDM() ? `<button class="spreuk-detail-imgbtn" onclick="window.vaardigheden.kaartBewerken('${escArg(soort)}','${veilig}','${veiligB}')">${icon('pencil')} Kaartje bewerken</button>` : ''}
      </div>` : ''}
      ${soort === 'background' ? '' : `
        <div class="vd-subvenster-kop">${aantal ? `${aantal} ${aantal === 1 ? 'feature' : 'features'}${elders ? (eigen ? ` · ${elders} elders` : ' — elders') : ''}` : 'Nog geen features'}</div>
        ${elders ? `<p class="vd-elders-noot">${eigen ? `Van ${elders === 1 ? 'één staat' : `${elders} staan`} alleen de naam hier` : 'Deze staan niet in de app'}: hun tekst komt uit een boek en mag hier niet staan. Dit zijn hun namen, zodat je weet wat je krijgt — klik er een aan om hem op te zoeken.</p>` : ''}
        ${features || `<p class="dm-hint">De features komen uit het boek en mogen daar niet uit overgenomen worden. ${isDM() ? 'Tik ze zelf in met de plusknop rechtsboven, of lees ze in van een andere DM.' : ''}</p>`}`}
    </div>`);
  const vak = document.querySelector('#modal-overlay .vd-subvenster');
  if (vak) {
    window.glossary?.applyDom?.(vak);
    window.spreuken?.linkInDom?.(vak);
    // Élke prozablok, niet alleen de eerste: sinds de tabbladen staat het
    // verhaal in het ene paneel en de tekst van de feature in het andere.
    vak.querySelectorAll('.prog-detail-desc').forEach(el => { window.spreuken?.linkInProza?.(el); _gereedschapLinken(el); });
    // Wisselen van tabblad — zelfde patroon als het kaartvenster in het
    // archief, zodat er één manier is waarop een tabblad in een venster werkt.
    _tabsBinden(vak, ['verhaal', 'eigenschappen', 'spellcasting']);
  }
}

// ── De uitleg van een houder schrijven ──────────────────────────────────────
// Een houder (een class, subclass, species of background) heeft geen level en
// geen features van zichzelf, maar wel een verhaal. Dat is wat hier in gaat.
// Het beeld van een kaart vastleggen: één plek, want het venster en de
// bewaarknop doen het allebei.
async function _kaartBeeldZet(soort, naam, waarde) {
  const veld = _HB_BAK[soort] || 'klassen';
  await api.saveHeldenboek({ [veld]: { [naam]: waarde } });
  const m = window.app?.state?.meta;
  if (m) {
    m.heldenboek = m.heldenboek || {};
    const bak = { ...(m.heldenboek[veld] || {}) };
    if (waarde) bak[naam] = waarde; else delete bak[naam];
    m.heldenboek[veld] = bak;
  }
  _bandHerteken();
}

// De knoppen en de focuskiezer van de afbeelding. Apart, omdat alleen dít
// stuk ververst als je een andere plaat kiest — hertekende het venster zich
// helemaal, dan was alles wat je er net in had getypt weg, en schreef
// *Bewaren* daarna de oude tekst terug.
function _beeldBlokHtml(soort, veiligeNaam, beeld) {
  return `
    <div class="vaardig-img-rij">
      <button class="dm-btn dm-btn-ghost dm-btn-sm"
        onclick="window.vaardigheden.kaartBeeld('${escArg(soort)}','${veiligeNaam}')">${icon('image')} ${beeld?.id ? 'Andere kiezen' : 'Kiezen of uploaden'}</button>
      ${beeld?.id ? `<button class="dm-btn dm-btn-ghost dm-btn-sm"
        onclick="window.vaardigheden.kaartBeeldWeg('${escArg(soort)}','${veiligeNaam}')">${icon('x')} Weghalen</button>` : ''}
    </div>
    <div id="vd-kaart-fp">${beeld?.id ? (window._fpBlokHtml?.({
      src: `/api/files/${esc(beeld.id)}`,
      value: beeld.focus || '50% 50%',
      previews: [{ cls: 'fp-prev--hoog', label: 'De kaart' }],
    }) || '') : ''}</div>`;
}

// Alleen het beeldblok opnieuw tekenen, met de velden eromheen onaangeroerd.
function _beeldBlokVernieuwen(soort, naam, beeld) {
  const host = document.getElementById('vd-beeldblok');
  if (!host) return;
  host.innerHTML = _beeldBlokHtml(soort, String(naam).replace(/'/g, "\\'"), beeld);
  const kaart = document.getElementById('vd-kaart-bewerk');
  if (kaart) { if (beeld?.id) kaart.dataset.beeld = beeld.id; else delete kaart.dataset.beeld; }
  window._fpTeken?.();
}

// De kerngegevens van een class, in het bewerkvenster. Ze stonden alleen op het
// kaartje — en daarmee nergens te wijzigen: ze komen uit `klasse-basis.json`,
// en dat bestand is van de app en niet van deze campagne. Een eigen class had
// dus een leeg kaartje en geen enkele knop om dat te verhelpen.
//
// De velden staan vóór-ingevuld met wat de app weet. Laat je ze zo staan, dan
// verandert er niets en blijf je meeliften op latere verbeteringen aan de bron;
// typ je iets anders, dan geldt dat hier.
// Wat er in de twee multiclassvelden staat: wat de campagne zelf zette, en
// anders wat de app weet. Zo zie je in het formulier hetzelfde als op het
// kaartje, en leeg laten betekent nog steeds "neem wat de app weet".
function _basisMulti(klasse, welk) {
  const b = _basisVan(klasse);
  const eigen = String((welk === 'eis' ? b.multiEis : b.multiTraining) || '').trim();
  if (eigen) return eigen;
  const mc = _mcVan(klasse);
  if (!mc) return '';
  return welk === 'eis' ? _mcEisTekst(mc) : _mcTrainingTekst(mc);
}

// Dezelfde uitklapper als bij een class, met de drie regels die boven elk
// species staan. Leeg laten betekent "neem wat de app weet"; wat je invult
// geldt hier. Zo profiteer je van latere verbeteringen aan de bron zolang je
// niets eigens hebt gezet.
function _volkBasisVeldenHtml(volk, nu = null) {
  // **Wat de app al weet staat erin, niet erachter.** Dit stond hier als grijze
  // hint: het veld was leeg en "Humanoid" stond er als voorbeeld in. Op het
  // kaartje zie je dan Humanoid staan en in het bewerkvenster niets, en dat
  // leest als "de app is het kwijt". De klassevelden hiernaast deden het al
  // goed — die tonen wat `_basisVan` weet — dus nu deze ook.
  //
  // Wat je ongewijzigd laat gaat als dezelfde waarde terug naar de server, en
  // die gooit weg wat gelijk is aan de bron. Zo blijft "leeg = neem de bron"
  // onder water waar, ook al zie je hem hier ingevuld staan.
  const b = nu || _volkBasisVan(volk);
  const veld = (id, label, sleutel, hint) => `
    <div class="vd-basis-veld">
      <label class="dm-form-label" for="${id}">${esc(label)}</label>
      <input class="dm-input" id="${id}" maxlength="80" value="${esc(b[sleutel] || '')}"
        placeholder="${esc(hint)}">
    </div>`;
  return `
    <details class="dm-uitklap vd-basis">
      <summary>${icon('dice')} Core Traits</summary>
      <div class="dm-uitklap-body">
        <div class="vd-basis-raster">
          ${veld('vd-volk-type', 'Creature Type', 'creatureType', 'Humanoid')}
          ${veld('vd-volk-size', 'Size', 'size', 'Medium')}
          ${veld('vd-volk-speed', 'Speed', 'speed', '30 feet')}
        </div>
      </div>
    </details>`;
}

// De onderdelen van een background als velden: Ability Scores, Feat, Skill
// Proficiencies, Equipment en wat er verder in zit. Zelfde gedachte als de
// Core Traits van een class — **wat een kaartje ís, bewerk je in het
// bewerkvenster** en niet met een potlood in het leesvenster.
//
// Wat hij nog niet heeft staat er als leeg veld bij, zodat je Languages kunt
// toevoegen aan een background die er geen heeft zonder eerst ergens een
// onderdeel te moeten aanmaken.
const _BG_VAST = ['Prerequisite', 'Ability Scores', 'Feat', 'Skill Proficiencies',
                  'Tool Proficiencies', 'Languages', 'Equipment'];

function _bgOnderdelen(naam) {
  const delen = Object.values(_bron?.backgrounds?.[naam]?.levels || {}).flat().filter(Boolean);
  const uit = delen.map(d => ({ naam: String(d.name || '').trim(), tekst: String(d.desc || '') }))
    .filter(d => d.naam);
  const heeft = new Set(uit.map(d => d.naam.toLowerCase()));
  // "Tool Proficiency" en "Tool Proficiencies" zijn hetzelfde veld met twee
  // namen; staat de ene er, dan hoeft de andere er niet leeg bij.
  if (heeft.has('tool proficiency')) heeft.add('tool proficiencies');
  for (const vast of _BG_VAST) if (!heeft.has(vast.toLowerCase())) uit.push({ naam: vast, tekst: '' });
  // **In de volgorde van het boek**, niet in die van het bestand. Een veld dat
  // er nog niet was werd achteraan geplakt, en dan stond "Prerequisite" — het
  // eerste wat je over een background wilt weten — onderaan het formulier,
  // achter zijn uitrusting. Wat de app niet kent (de bijzondere feature) komt
  // daarna, want die hoort onderaan.
  const plek = (naam) => {
    const i = _BG_VAST.findIndex(v => v.toLowerCase() === naam.toLowerCase());
    if (i >= 0) return i;
    // "Tool Proficiency" staat op de plek van zijn meervoud.
    if (naam.toLowerCase() === 'tool proficiency') return _BG_VAST.indexOf('Tool Proficiencies');
    return _BG_VAST.length;
  };
  return uit.sort((a, b) => plek(a.naam) - plek(b.naam));
}

function _bgVeldenHtml(naam) {
  const delen = _bgOnderdelen(naam);
  if (!delen.length) return '';
  return `
    <details class="dm-uitklap vd-basis" open>
      <summary>${icon('scroll-text')} Eigenschappen</summary>
      <div class="dm-uitklap-body">
        ${delen.map((d, i) => {
          // Een vast onderdeel is een kort feit ("Insight, Religion") en past
          // op één regel. De Feature van een oudere background is proza — die
          // krijgt ruimte, want daar schrijft de DM uit wat hij doet.
          const kort = _BG_VAST.some(v => v.toLowerCase() === d.naam.toLowerCase())
            || d.naam.toLowerCase() === 'tool proficiency';
          return `
          <div class="dm-form-row">
            <label class="dm-form-label" for="vd-bg-${i}">${esc(d.naam)}</label>
            ${kort
              ? `<input class="dm-input" id="vd-bg-${i}" data-onderdeel="${esc(d.naam)}"
                   maxlength="400" value="${esc(d.tekst)}">`
              : `<textarea class="dm-input" id="vd-bg-${i}" data-onderdeel="${esc(d.naam)}"
                   rows="3" placeholder="Wat deze feature doet — die tekst staat in het boek, dus die tik je zelf.">${esc(d.tekst)}</textarea>`}
          </div>`;
        }).join('')}
      </div>
    </details>`;
}

function _basisVeldenHtml(klasse, nu = null) {
  const b = nu || _basisVan(klasse);
  const lijst = (v) => Array.isArray(v) ? v.join(', ') : String(v || '');
  const veld = (id, label, waarde, hint = '', extra = '') => `
    <div class="vd-basis-veld">
      <label class="dm-form-label" for="${id}">${esc(label)}</label>
      <input class="dm-input" id="${id}" value="${esc(waarde)}" placeholder="${esc(hint)}" ${extra}>
    </div>`;
  return `
    <details class="dm-uitklap vd-basis">
      <summary>${icon('dice')} Core Traits</summary>
      <div class="dm-uitklap-body">
        <div class="vd-basis-raster">
          <div class="vd-basis-veld">
            <label class="dm-form-label" for="vd-basis-aard">Class Type</label>
            <select class="dm-input" id="vd-basis-aard">
              <option value=""${b.aard ? '' : ' selected'}>—</option>
              ${Object.entries(AARD).map(([k, v]) =>
                `<option value="${k}"${b.aard === k ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}
            </select>
          </div>
          ${veld('vd-basis-primary', 'Primary Ability', b.primary || '', 'Strength')}
          ${veld('vd-basis-hitdie', 'Hit Point Die', b.hitDie ? 'd' + b.hitDie : '', 'd8')}
          ${veld('vd-basis-saves', 'Saving Throws', lijst(b.saves), 'str, con')}
          ${veld('vd-basis-skillaantal', 'Skills — hoeveel', b.skillAantal || '', '2')}
          ${veld('vd-basis-skills', 'Skills — waaruit', lijst(b.skills), 'Arcana, History, …')}
          ${veld('vd-basis-weapons', 'Weapons', b.weapons || '', 'Simple, Martial')}
          ${veld('vd-basis-armor', 'Armor Training', b.armor || '', 'Light, Medium, Shields')}
          ${veld('vd-basis-tools', 'Tools', b.tools || '', "Thieves' Tools")}
          ${veld('vd-basis-multi', 'Multiclassing', _basisMulti(klasse, 'eis'), 'Strength 13')}
          ${veld('vd-basis-multitr', 'Multiclass Training', _basisMulti(klasse, 'training'), 'Light Armor, Shields')}
        </div>
      </div>
    </details>`;
}

// De onderdelen van een background zoals ze nú in het formulier staan. Eén
// lezer voor allebei de vensters, net als bij de kerngegevens hieronder.
function _bgUitFormulier() {
  const velden = document.querySelectorAll('[data-onderdeel]');
  if (!velden.length) return undefined;
  return [...velden].map(el => ({ name: el.dataset.onderdeel, desc: el.value }));
}

// De kerngegevens zoals ze nú in het formulier staan. **Eén lezer voor allebei
// de vensters:** maken en bewerken tonen dezelfde velden, dus ze horen ze ook
// op dezelfde manier te lezen. Stond er twee keer, en dat is hoe een nieuw
// veld in het ene venster wel en in het andere niet wordt opgeslagen.
//
// Welke van de twee het is leest hij aan het formulier af: een species heeft
// er drie, een class dertien. Staat er geen van beide, dan undefined — de
// server laat wat hij heeft dan met rust.
// **Wat je nodig hebt om hier bij in te stappen.** Stond alleen in
// `bronnen/srd-multiclass-eisen.json`: zichtbaar op het kaartje, maar niet bij
// te stellen — en voor een class die daar niet in staat helemaal afwezig.
//
// Nooit allebei de lijsten tegelijk: geteld over de twaalf die de SRD kent
// heeft elke class óf een rij eisen die allemaal moeten (Monk: DEX 13 én WIS
// 13), óf een rij waaruit er één telt (Fighter: STR 13 of DEX 13). Vandaar
// één lijst met een schakelaar ernaast in plaats van twee lijsten.
function _mcVeldenHtml(klasse, nu = null) {
  const mc = nu || _mcVan(klasse) || { eisen: [], keuze: [] };
  const uitBron = _mcVan(klasse);
  const alle = (mc.keuze || []).length ? mc.keuze : (mc.eisen || []);
  const modus = (mc.keuze || []).length ? 'een' : 'alle';
  const rij = (e, i) => `
    <div class="vd-mc-rij" data-mc="${i}">
      <select class="dm-input dm-input-sm" data-mc="${i}" data-veld="ability">
        ${['str', 'dex', 'con', 'int', 'wis', 'cha'].map(k =>
          `<option value="${k}"${e.ability === k ? ' selected' : ''}>${esc(_AB_NAAM[k])}</option>`).join('')}
      </select>
      <input class="dm-input dm-input-sm" type="number" min="1" max="30" style="max-width:72px"
        data-mc="${i}" data-veld="minimum" value="${esc(String(e.minimum ?? 13))}">
      <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon" title="Deze eis weghalen"
        onclick="window.vaardigheden.mcWeg(${i})">${icon('trash')}</button>
    </div>`;
  return `
    <details class="dm-uitklap vd-basis">
      <summary>${icon('swords')} Multiclassing${alle.length ? ` · ${esc(_mcEisTekst(mc))}` : ''}</summary>
      <div class="dm-uitklap-body">
        <p class="dm-hint" style="margin:0 0 6px">
          ${uitBron && !nu ? `Nu: ${esc(_mcEisTekst(uitBron))} — uit de SRD. Pas je hier iets aan, dan geldt dat.`
            : 'Wat een personage nodig heeft om een level in deze class te nemen.'}</p>
        <div class="dm-form-row">
          <label class="dm-form-label" for="vd-mc-modus">Hij haalt het als</label>
          <select class="dm-input" id="vd-mc-modus" onchange="window.vaardigheden.mcHerteken()">
            <option value="alle"${modus === 'alle' ? ' selected' : ''}>hij aan alle eisen voldoet</option>
            <option value="een"${modus === 'een' ? ' selected' : ''}>hij aan één ervan voldoet</option>
          </select>
        </div>
        <div class="vd-mc-rijen">${alle.map(rij).join('')}</div>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
          onclick="window.vaardigheden.mcErbij()">${icon('plus')} Eis erbij</button>
      </div>
    </details>`;
}

// De rijen uit het formulier. Leeg = niets eigens, en dan blijft de SRD
// gelden — vandaar `null` en geen lege lijsten.
function _mcUitFormulier() {
  if (!document.getElementById('vd-mc-modus')) return undefined;
  const modus = document.getElementById('vd-mc-modus').value;
  const rijen = [...document.querySelectorAll('.vd-mc-rij')].map((r) => ({
    ability: r.querySelector('[data-veld="ability"]')?.value || 'str',
    minimum: Math.max(1, Math.min(30, parseInt(r.querySelector('[data-veld="minimum"]')?.value) || 13)),
  }));
  if (!rijen.length) return null;
  return modus === 'een' ? { eisen: [], keuze: rijen } : { eisen: rijen, keuze: [] };
}

function _basisUitFormulier() {
  const v = (id) => document.getElementById(id)?.value?.trim() || '';
  if (document.getElementById('vd-volk-type')) return {
    creatureType: v('vd-volk-type'),
    size:         v('vd-volk-size'),
    speed:        v('vd-volk-speed'),
  };
  if (!document.getElementById('vd-basis-primary')) return undefined;
  return {
    aard:        v('vd-basis-aard'),
    primary:     v('vd-basis-primary'),
    // `d8` en `8` allebei goed — een hit die schrijf je nu eenmaal met een d.
    hitDie:      v('vd-basis-hitdie').replace(/^d/i, ''),
    saves:       v('vd-basis-saves'),
    skillAantal: v('vd-basis-skillaantal'),
    skills:      v('vd-basis-skills'),
    weapons:     v('vd-basis-weapons'),
    armor:       v('vd-basis-armor'),
    tools:       v('vd-basis-tools'),
    multiEis:      v('vd-basis-multi'),
    multiTraining: v('vd-basis-multitr'),
  };
}

// Het boek dat de app zelf al van dit species weet. Staat per species in
// `bronnen/species-basis.json` als code ("MPMM"), en de boekenlijst maakt er
// de titel van die ook in de keuzelijst staat.
//
// Alleen voor een species, niet voor een variant of een subclass: die erven
// het boek van hun moeder, en dat erven hoort te blijven erven — vul je het
// hier in, dan staat het straks vijf keer apart en loopt het uit elkaar.
function _eigenBoekUitBron(soort, naam) {
  return soort === 'species' ? _boekVol(_volkBasis?.[naam]?._boek) : '';
}

// De volledige titel bij een boekcode. `species-basis.json` noteert het boek
// als code ("MPMM"), want dat is wat de bron zelf schrijft; op een kaartje
// staat liever waar het echt in staat. Kent de boekenlijst de code niet, dan
// is de code nog altijd beter dan niets.
function _boekVol(code) {
  const c = String(code || '').trim();
  if (!c) return '';
  return _boeken.find(b => b.code === c)?.naam || c;
}

// Focus blijft op het veld dat je net gebruikte, anders springt hij naar boven.
function _castHerteken(id) {
  const vak = document.getElementById('sc-paneel'); if (!vak) return;
  vak.innerHTML = SC.editorHtml(_castStand, _castData);
  document.getElementById(id)?.focus({ preventScroll: true });
}

function _uitlegVenster(soort, naam, bron) {
  const h = _houderVan(soort, naam, bron);
  if (!h) { alert(`${naam} staat niet in deze campagne.`); return; }
  const veilig = esc(naam).replace(/'/g, "\\'");
  const veiligB = esc(bron || '').replace(/'/g, "\\'");
  const beeld = _hbBeeldRuw(soort, naam);
  const metCast = (soort === 'class' || soort === 'subclass') && !!_castData;
  _castStand = !metCast ? null : soort === 'class' ? SC.begin(_castData, naam)
    : SC.begin(_castData, bron, naam, _tweedeLaag(bron)?.level || 3);

  window.app.openModal(`${naam} bewerken`, '', `
    ${metCast ? `<div class="detail-tab-nav">
      <button class="detail-tab detail-tab--active" data-dtab="kaartje">Kaartje</button>
      <button class="detail-tab" data-dtab="spellcasting">Spellcasting</button>
    </div>` : ''}
    <div class="dm-feature-section" style="margin:0" id="vd-kaart-bewerk"
      data-soort="${esc(soort)}" data-naam="${esc(naam)}" data-bron="${esc(bron || '')}"
      data-beeld="${esc(beeld?.id || '')}">
      <div id="dtab-kaartje">
      <!-- De naam stond hier niet, dus een class die je anders wilde noemen kon
           alleen weg en opnieuw — met zijn features, zijn kleur en zijn plaat.
           Hernoemen neemt de verwijzingen mee: wat spelers op hun blad dragen
           en de afbeelding, die aan de naam hangt. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-houder-naam">Naam</label>
        <input class="dm-input" id="vd-houder-naam" maxlength="60" value="${esc(naam)}">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-houder-onder">Ondertitel</label>
        <input class="dm-input" id="vd-houder-onder" maxlength="120" value="${esc(h.ondertitel || '')}"
          placeholder="Eén regel onder de soort — bijv. &quot;Woede als wapen&quot;">
      </div>
      ${soort === 'species' && Object.keys(h.varianten || {}).length ? `
      <div class="dm-form-row">
        <label class="dm-form-label">
          <input type="checkbox" id="vd-houder-variantmoet" ${h.variantVerplicht === false ? '' : 'checked'}>
          ${esc(h.variantLabel || 'De tweede laag')} is verplicht
        </label>
      </div>` : ''}
      <!-- Herkomst en boek stonden alleen in het maakvenster, en het boek
           daar ook nog eens onder een andere naam ("Waaruit?") en alleen als
           je op overgenomen stond. Je kon een kaartje dus wel met een
           herkomst beginnen en hem daarna nooit meer veranderen.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-houder-herkomst">Herkomst</label>
        <select class="dm-input" id="vd-houder-herkomst"
          title="Wat je later met een andere campagne mag delen: zelf verzonnen mag mee, overgenomen materiaal niet."
          onchange="window.vaardigheden.herkomstGewisseld(this.value)">
          ${HERKOMST.map(x => `<option value="${esc(x.value)}"${(h.herkomst || '') === x.value ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}
        </select>
      </div>
      <div class="dm-form-row" id="vd-houder-boekrij"${h.herkomst === 'zelfbedacht' ? ' hidden' : ''}>
        <label class="dm-form-label" for="vd-houder-boek">Uit welk boek?</label>
        <input class="dm-input" id="vd-houder-boek" maxlength="120" value="${esc(h.boek || _eigenBoekUitBron(soort, naam))}"
          list="vd-boeken-houder" autocomplete="off"
          placeholder="Bijv. Xanathar's Guide to Everything">
        ${_boekenLijstHtml('vd-boeken-houder')}
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Beschrijving</label>
        ${window._fmtToolbarHtml?.('vd-houder-desc', { tabel: true }) ?? ''}
        <textarea class="dm-input" id="vd-houder-desc" rows="8" onkeydown="window._fmtKey(event)"
          placeholder="Wat is dit? Dit staat bovenaan het kaartje, vóór de features.">${esc(_schoonVoorEditor(h.desc || ''))}</textarea>
      </div>
      <!-- Een eigen kleur voor een subclass. Die kleurt zijn kaartje én de
           features eronder, zodat je aan tafel in één oogopslag ziet wat van
           de Berserker is en wat van de Zealot — juist als je er twee hebt
           aangevinkt om te vergelijken.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${(soort === 'subclass' || soort === 'variant') ? `
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-houder-kleur">Kleur</label>
        <div class="vd-kleurrij">
          <input type="color" class="vd-kleurveld" id="vd-houder-kleur"
            value="${esc(h.kleur || window._subSignatureVoor?.(naam)?.kleur || '#5a2e8a')}">
          <span class="dm-hint" style="margin:0">Kleurt dit kaartje en zijn features.</span>
        </div>
      </div>` : ''}
      ${soort === 'class' ? _basisVeldenHtml(naam) : ''}
      ${soort === 'species' ? _volkBasisVeldenHtml(naam) : ''}
      ${soort === 'background' ? _bgVeldenHtml(naam) : ''}
      <!-- De afbeelding hoort hier, niet achter een eigen knopje op de kaart:
           dan staat de focuskiezer er meteen bij en is er één plek waar je dit
           kaartje bijwerkt. -->
      <div class="dm-form-row" style="flex-direction:column;align-items:stretch;gap:6px">
        <label class="dm-form-label">Afbeelding</label>
        <div id="vd-beeldblok">${_beeldBlokHtml(soort, veilig, beeld)}</div>
      </div>
      </div>
      ${metCast ? `<div id="dtab-spellcasting" class="hidden"><div id="sc-paneel">${SC.editorHtml(_castStand, _castData)}</div></div>` : ''}
      <div class="dm-feature-row" style="margin-top:8px">
        <button class="dm-btn dm-btn-primary" onclick="window.vaardigheden.bewaarUitleg('${escArg(soort)}','${veilig}','${veiligB}')">${icon('save')} Bewaren</button>
        <!-- Weghalen staat waar bewerken staat, net als bij een feature. Het
             zat nergens, dus een class die je per ongeluk aanmaakte bleef
             staan tot je de hele progressie reset. -->
        <button class="dm-btn dm-btn-danger" onclick="window.vaardigheden.verwijderHouder('${escArg(soort)}','${veilig}','${veiligB}')">${icon('trash')} Verwijderen</button>
      </div>
    </div>`, 'hulp_heldenboek_kaart');
  if (metCast) _tabsBinden(document.getElementById('m-body'), ['kaartje', 'spellcasting']);
}

// ── Een tabel in een vaardigheidstekst ──────────────────────────────────────
// Elf features dragen er een — de spreukentabel van een domein, de Draconic
// Spells van een Sorcerer — en ze stonden er als een alinea met pijpjes in.
// Het ís geen markdown-tabel en we kunnen hem ook niet als zodanig inlezen: de
// SRD-import heeft hem platgeslagen. Geen streepjesrij eronder, geen pijp aan
// het begin of eind, de titel soms vastgeplakt aan de eerste kolomkop
// ("Draconic Spells Sorcerer Level | Spells"), en twee rijen kunnen op één
// regel staan ("5 | Fear, Fly 7 | Arcane Eye").
//
// Dus herkennen we hem aan wat er wél staat: opeenvolgende regels met een pijp
// erin. De kop van de tabel staat meestal in de zin ervoor ("specified in the
// Draconic Spells table"); die naam halen we daar weg en zetten we erboven,
// zodat hij niet twee keer in de eerste kolomkop blijft plakken.
const _TAFELKOP = /\bthe ([A-Z][\w'’ -]*?) table\b/g;
// De tabellen van het kaartje dat nu openstaat — de knop *Bewaren als tafel*
// verwijst ernaar met zijn nummer, net zoals de akte dat met zijn regelnummer
// doet.
let _tabelBak = [];

// Een regel die doorloopt uit elkaar halen. Niet op gevoel — op het aantal
// kolommen dat de kop noemt. Een kale regex op "een getal met een pijp" knipt
// `1 | 2 | 2` middendoor; de kop zegt dat die rij drie cellen heeft en dan is
// er niets te knippen. Alleen waar er cellen óver zijn kan er een volgend
// rijnummer aan de laatste cel vastgeplakt zitten ("Fear, Fly 7").
function _rijenUit(cellen, n) {
  const rijen = [];
  let rij = [];
  for (let i = 0; i < cellen.length; i++) {
    if (rij.length === n - 1) {
      const m = (i < cellen.length - 1) && /^(.*\S)\s+(\d{1,2})$/.exec(cellen[i]);
      if (m) { rijen.push([...rij, m[1]]); rij = [m[2]]; continue; }
      rijen.push([...rij, cellen[i]]); rij = []; continue;
    }
    rij.push(cellen[i]);
  }
  if (rij.length) rijen.push(rij);
  return rijen;
}

// Een regel is een tabelrij als er ná het weghalen van de pijpen aan de
// buitenkant nog een pijp in zit. Dat dekt allebei de vormen: de platgeslagen
// SRD-regel ("3 | Aid, Bless") en een gewoon getypte markdown-tabel
// ("| 3 | Aid, Bless |"), die de DM met de tabelknop in de opmaakbalk maakt.
const _kaal = (r) => String(r || '').trim().replace(/^\|/, '').replace(/\|$/, '');
// Welk teken scheidt de kolommen? Een pijp, of een **tab** — zo plakt een
// tabel uit een boek-website: "Cleric Level\tSpells". Dat is de vorm waarin de
// oudere spreukenlijsten binnenkwamen, en zonder dit stonden ze als losse
// regels onder elkaar terwijl de nieuwere er als tabel bij stonden.
const _scheider = (r) => (_kaal(r).includes('|') ? '|' : (String(r || '').includes('\t') ? '\t' : null));
const _isRij = (r) => !!_scheider(r);
// De streepjesregel onder de kop (`| --- | --- |`) hoort bij markdown en niet
// in de tabel.
const _isStreep = (r) => /^[\s:|-]+$/.test(String(r || '').trim()) && String(r).includes('-');

function _tabellenUit(tekst) {
  const bron = String(tekst || '');
  if (!bron.includes('|') && !bron.includes('\t')) return { tekst: bron, tabellen: [] };
  // Alleen de pijpen aan de rand weghalen; een tab aan het begin van een regel
  // is inspringing en geen lege cel.
  // Een kopregel die met een pijp begint maar zijn kolommen met een **tab**
  // scheidt ("| d8⇥Reason for Infiltration") hoort bij de pijp-rijen eronder:
  // zo komt een half overgetypte tabel binnen. Zonder dit verschilt zijn
  // scheidingsteken van dat van de rijen en valt de tabel in tweeën.
  const regels = bron.split('\n').map(r => r.replace(/\s+$/, '').replace(/^[ ]+/, ''))
    .map(r => (r.startsWith('|') && !_kaal(r).includes('|') && r.includes('\t'))
      ? r.replace(/\t+/g, ' | ') : r);

  const uit = [], tabellen = [];
  for (let i = 0; i < regels.length; i++) {
    // Een rij hoort bij de tabel erboven als hij hetzelfde scheidingsteken
    // gebruikt. Zo loopt een tab-tabel niet door in een pijp-tabel eronder.
    const sep = _scheider(regels[i]);
    const rij = (n) => _scheider(regels[n] || '') === sep;
    if (!sep || !rij(i + 1)) { uit.push(regels[i]); continue; }
    let eind = i;
    while (rij(eind + 1)) eind++;
    const cel = (r) => (sep === '|' ? _kaal(r) : String(r).trim()).split(sep).map(c => c.trim());
    const kopCellen = cel(regels[i]);
    const blok = [kopCellen, ...regels.slice(i + 1, eind + 1)
      .filter(r => !_isStreep(r))
      .flatMap(r => _rijenUit(cel(r), kopCellen.length))];

    // Hoe heet deze tabel? Drie vormen, en ze moeten in déze volgorde
    // geprobeerd worden — anders eet de ene de andere op.
    //
    //  1. Een losse titelregel er direct boven ("Life Domain Spells", en wat
    //     de tabelknop neerzet). Kort, geen pijp, geen leesteken op het eind:
    //     een zin eindigt wél op een leesteken, een titel niet.
    //  2. Anders: "…specified in the Draconic Spells table" in de zin ervoor,
    //     mits die naam ook echt het begin van de eerste kolomkop is.
    //  3. Anders: de titel hangt aan de kolomkop vast terwijl hij nergens als
    //     "the X table" staat ("Creating Spell Slots Spell Slot Level").
    //     Het langste begin van die kolomkop dat hierboven letterlijk staat.
    //
    // Stond 3 vóór 1, dan verloor een tabel met vier kolommen zijn eerste
    // kolomnaam: boven "Creating Spell Slots" met een kolomkop "Spell Slot
    // Level" vindt die zoektocht "Spell Slot" en knipt dat eraf.
    const ervoor = uit.join('\n');
    const boven = uit.length ? uit[uit.length - 1].trim() : '';
    const titelregel = boven && boven.length <= 60 && !boven.includes('|') && !/[.!?:;]$/.test(boven);
    let naam = '';
    if (titelregel) {
      naam = uit.pop().trim();
    } else {
      const genoemd = [...ervoor.matchAll(_TAFELKOP)].map(m => m[1])
        .filter(k => blok[0][0].startsWith(k + ' '));
      let kop = genoemd.pop() || '';
      if (!kop) {
        const woorden = blok[0][0].split(' ');
        for (let w = woorden.length - 1; w >= 2; w--) {
          const stuk = woorden.slice(0, w).join(' ');
          if (ervoor.includes(stuk)) { kop = stuk; break; }
        }
      }
      if (kop) { naam = kop; blok[0][0] = blok[0][0].slice(kop.length + 1); }
    }

    // Een rij met te weinig cellen vullen we aan tot de breedte van de kop.
    // Zonder dat mist de tabel een hokje en schuift alles ernaast een plek op.
    for (let r = 1; r < blok.length; r++) {
      while (blok[r].length < blok[0].length) blok[r].push('');
    }

    tabellen.push({ naam, kop: blok[0], rijen: blok.slice(1) });
    uit.push(`@@tafel${tabellen.length - 1}@@`);
    i = eind;
  }
  return { tekst: uit.join('\n'), tabellen };
}

// De tabel als tabel, met dezelfde opmaak als in een akte — dat is de enige
// tabelstijl die de app heeft, en twee zouden er een te veel zijn.
// Welke kolom gaat over spreuken? Die van de kop, niet die van de inhoud:
// "Prepared Spells", "Spells", "Spreuken". Dat is hetzelfde oordeel dat het
// statblok maakt — bínnen een spreukenlijst is Shield een spreuk, daarbuiten
// is het een schild. Alleen dáár maken we namen klikbaar.
const _SPREUKKOLOM = /\bspells?\b|\bspreuk/i;

// Een cel is een stukje tekst zoals elk ander: vet, cursief en [[verwijzingen]]
// horen er te werken. Ze gingen kaal door `esc()`, dus stonden de vierkante
// haken er letterlijk in. `md()` maakt er een alinea van en die pellen we eraf
// — in een cel hoort geen <p>.
function _celHtml(tekst) {
  const kaal = String(tekst ?? '');
  if (!kaal.trim()) return '';
  const html = _bron?.md?.(kaal) ?? esc(kaal);
  return _verwijzingen(html.replace(/^\s*<p>([\s\S]*?)<\/p>\s*$/, '$1'));
}

// De waarde naast een etiket ("Equipment", "Feature", "Azorius Guild Spells").
// Die ging kaal door `esc()`, en zo stonden er sterretjes, pijpen en
// [[haken]] letterlijk op het kaartje — terwijl de uitleg erboven wél opgemaakt
// was. Een korte waarde is een cel (geen <p> eromheen, anders staat hij een
// regel lager dan zijn etiket); een waarde met regels of een tabel is een
// stukje tekst als elk ander en gaat door dezelfde renderer als de uitleg.
function _rijWaardeHtml(v) {
  const t = String(v ?? '');
  if (!/[\n|\t]/.test(t)) return _celHtml(t);
  return `<div class="vd-rij-tekst">${_verwijzingen(window._vaardigTekstHtml(t))}</div>`;
}

function _tabelHtml(t, nr) {
  const dobbel = window.tafels?.dobbelUitKop?.(t.kop[0]);
  const spreukKolom = t.kop.map(k => _SPREUKKOLOM.test(k));
  // Bewaren als tafel kan alleen bij een **worptabel**: zelfde regel als bij
  // een |-tabel in een akte. Een spreukenlijst per level is een overzicht, en
  // die hoort niet als "rol maar" in de tafelbibliotheek te belanden.
  return `<div class="vd-tabelblok">
    ${t.naam ? `<p class="vd-tabelkop">${_celHtml(t.naam)}</p>` : ''}
    <table class="akte-tabel"${dobbel ? ` data-dobbel="${esc(dobbel)}"` : ''}>
      <thead><tr>${t.kop.map(c => `<th>${_celHtml(c)}</th>`).join('')}</tr></thead>
      <tbody>${t.rijen.map(r => `<tr>${r.map((c, i) =>
        `<td${spreukKolom[i] ? ' class="sb-spellijst"' : ''}>${_celHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
    ${(dobbel && isDM()) ? `<button class="dm-btn dm-btn-ghost dm-btn-sm"
      onclick="window.vaardigheden.tabelBewaren(${nr})">${icon('dices')} Bewaren als tafel</button>` : ''}
  </div>`;
}

// Tekst mét zijn tabellen, als HTML. Het kaartje tekent hem zo, en de
// voorbeeldknop in de opmaakbalk leent hem — anders zie je in het voorbeeld
// nog de pijpen staan en op het kaartje een tabel, en dan vertrouw je die knop
// niet meer.
window._vaardigTekstHtml = (tekst) => {
  const stuk = _tabellenUit(String(tekst || ''));
  const bak = stuk.tabellen;
  return (_bron?.md?.(stuk.tekst) ?? esc(stuk.tekst))
    .replace(/@@tafel(\d+)@@/g, (m, n) => _tabelHtml(bak[n], Number(n)));
};

function _open(key, vanWaar = null) {
  const it = (_all || []).find(x => x.key === key);
  if (!it) return;
  // `vanWaar` wordt hieronder gelezen voor de terugknop; het stond hier ook in
  // een `_vanWaar` die nergens bestond, en dáár brak elk featurevenster op:
  // toewijzen aan een naam die niet verklaard is gooit in een module.
  _vanWaarNu = key;                 // verwijzingen in deze tekst wijzen hierheen terug
  const s = SOORTEN[it.soort] || SOORTEN.class;
  const tekst = _tekst(it);
  // De tabellen gaan er eerst uit en na het opmaken weer in: `mdToHtml` kent
  // deze platgeslagen vorm niet, en een merkteken overleeft hem ongeschonden.
  const stuk = _tabellenUit(tekst);
  _tabelBak = stuk.tabellen;
  const body = (window.schetsen?.bladHtml(it.naam, it.sub, it.bron) || '') + (tekst
    ? `<div class="prog-detail-desc">${_verwijzingen(_bron?.md?.(stuk.tekst) ?? esc(stuk.tekst), it)
        .replace(/@@tafel(\d+)@@/g, (m, n) => _tabelHtml(stuk.tabellen[n], Number(n)))}</div>`
    : (_bron?.geenTekstBlok?.(it.naam) ?? ''))
    // Wat er op een hógere trede anders staat. Het Mystic Arcanum van de
    // Warlock geeft op 11 een level 6-spreuk en op 13 een level 7; die vier
    // regels zijn één feature met vier pillen, maar ze zeggen niet hetzelfde.
    // Wat wél hetzelfde zegt (de meeste) staat hier niet nog een keer.
    + (it.extra || []).map(x => `
      <div class="vd-trede">
        <span class="vd-trede-lvl">${x.level}</span>
        <div class="prog-detail-desc">${_verwijzingen(_bron?.md?.(x.desc) ?? esc(x.desc), it)}</div>
      </div>`).join('');
  // Kwam je ergens vandaan, dan hoort er een weg terug te zijn. Zonder dit
  // opende een background zijn feat en stond je vast: het featkaartje weet
  // niets van de background die ernaar wees.
  const terug = (() => {
    // Kwam je van een **houder** (het venster van een class, species, subclass
    // of background), dan brengt de knop je daarheen terug. Dat venster werd
    // gesloten om plaats te maken voor dit; zonder weg terug sta je na één
    // klik op een feature buiten de class waar je in zat te lezen.
    if (vanWaar && typeof vanWaar === 'object' && vanWaar.houder) {
      const h = vanWaar;
      return `<button class="vaardig-terug"
        onclick="window.vaardigheden.kaartOpen('${escA(h.soort)}','${escA(h.naam)}','${escA(h.bron || '')}')">
          ${icon('chevron-left')} Terug naar ${esc(h.naam)}</button>`;
    }
    const vorige = vanWaar ? (_all || []).find(x => x.key === vanWaar) : null;
    return vorige
      ? `<button class="vaardig-terug" onclick="window.vaardigheden.open('${escA(vorige.key)}')">
           ${icon('chevron-left')} Terug naar ${esc(vorige.naam)}</button>`
      : '';
  })();
  // De DM stelt de afbeelding hier in, niet in de bewerkmodal: bij de spreuken
  // gaat het ook zo, en dan hoef je voor een plaatje niet eerst het potlood.
  // Erft hij zijn beeld van zijn class of subclass, dan tonen we dát — maar
  // zonder focuskiezer: het uitsnijdpunt hoort bij de plaat, en die is van zijn
  // moeder. Wie hem hier anders wil snijden geeft hem eerst een eigen plaat.
  const geerfd = !it.img ? _beeldVan(it) : null;
  // **Zelfde beeldblok als op een kaartje uit het archief.** Dat toont zijn
  // plaat *passend* met een onscherpe vergroting erachter en een verloop
  // eronder (`.detail-hero`), en een klik opent hem groot. Hier werd hij
  // bijgesneden tot een strook van 220px en deed een klik niets — dat las als
  // een banner in plaats van als een portret.
  //
  // En het hele blok zat achter `isDM()`, dus een speler zag de afbeelding
  // helemaal niet. Op een kaartje uit het archief ziet hij hem wel; alleen het
  // instellen is van de DM.
  // Dezelfde **terugvalketen** als op het kaartje: laadt het bestand niet, dan
  // schuift hij door naar het beeld van zijn subclass of class. Zonder dat
  // toonde het venster niets terwijl het kaartje ernaast wél een plaat had —
  // Rage draagt een id van een bestand dat niet meer bestaat.
  const keten = _beeldKeten(it);
  const beeldBlok = (() => {
    const [eerste, ...rest] = keten;
    if (!eerste) return '';
    return _heroHtml({
      src: `/api/files/${esc(eerste.id)}`, focus: eerste.focus || '',
      id: (!!it.img && eerste.id === it.img) ? 'vaardig-detail-img' : '',
      terugval: rest.length ? JSON.stringify(rest) : '',
    });
  })();
  const dmBeeld = isDM() ? `
      ${geerfd ? `<p class="dm-hint" style="margin:4px 0 0">Neemt de afbeelding over van <strong>${esc(geerfd.geerfd || 'zijn class')}</strong>.
      Geef hem er zelf een via <em>Bewerken</em> als hij iets anders moet laten zien.</p>` : ''}
      ${it.img ? `
      <details class="spreuk-focus-blok">
        <summary>${icon('image')} Focuspunt bijstellen</summary>
        <div class="spreuk-focus-body">${window._fpBlokHtml?.({
          src: `/api/files/${esc(it.img)}`, value: it.imgFocus || '50% 50%',
          previews: [{ cls: 'fp-prev--tegel', label: 'Kaartje' }],
        }) || ''}</div>
      </details>` : ''}
      <div class="spreuk-dm-knoppen">
        <!-- "Afbeelding kiezen of uploaden" en "Afbeelding weghalen" stonden
             hier naast "Bewerken", terwijl de bewerkmodus allebei al doet —
             en daar staat ook de focuskiezer bij. Twee wegen naar hetzelfde,
             waarvan er één minder kan. -->
        <button class="spreuk-detail-imgbtn" onclick="window.vaardigheden.${_penAanroep(it)}">
          ${icon('pencil')} Bewerken</button>
      </div>` : '';

  // **Drie vragen, drie tabbladen — en alleen die iets te zeggen hebben.**
  // Onder elkaar werd dit venster te lang: gemeten op productie staat het
  // eisblok van een feat met plaat en beschrijving op 744 px, dus onder de
  // vouw van elke telefoon, en met negen benefits erbij komt het boven de
  // 1200. Een paneel zonder inhoud krijgt geen tabblad, dus bij de 101 feats
  // die niets vragen en niets opleveren verandert er niets: die houden één lap
  // tekst zonder tabbalk.
  // **Het kruisje hoort op het tabblad.** Achter een klik kan een speler dit
  // venster sluiten zonder te weten dát hij de feat niet haalt — en dat stond
  // er eerst gewoon. Alleen als hij knelt: "je voldoet hieraan" is geen
  // nieuws, en bij de DM rekent de app niets voor.
  const eisStand = _eisStand(it);
  const eisMerk = eisStand && eisStand.haalt === false
    ? `<span class="detail-tab-merk" title="Dit haal je nog niet">${icon('x')}</span>` : '';
  const panelen = [
    ['verhaal',   'Beschrijving', body],
    ['vereisten', 'Vereisten',    _vereistenHtml(it), eisMerk],
    ['abilities', 'Abilities',    _abilitiesHtml(it)],
    // **Wie houdt dit bij?** Alleen voor de DM, en alleen bij een echte
    // feature: de administratie staat per speler, dus zonder dit tabblad moet
    // hij elf spelersbladen los openen om te zien of iemand zijn Rage
    // bijhoudt. Zelfde vraag als het tabblad *Bezit* bij een voorwerp.
    // Hij laadt lui — het is een vraag die je stelt, niet iets wat er hoort te
    // staan bij het lezen van een beschrijving.
    ...(isDM() && it.naam ? [['spelers', 'Spelers',
      `<div class="vd-wie" data-naam="${esc(it.naam)}"><p class="dm-hint">Kijken wie dit bijhoudt…</p></div>`]] : []),
  ].filter(([, , html]) => String(html || '').trim());
  const metTabs = panelen.length > 1;
  const tabsHtml = !metTabs ? panelen.map(([, , html]) => html).join('') : `
        <div class="detail-tab-nav">
          ${panelen.map(([id, label, , merk], i) => `<button class="detail-tab${i ? '' : ' detail-tab--active'}${merk ? ' detail-tab--let' : ''}"
            data-dtab="${id}">${esc(label)}${merk || ''}</button>`).join('')}
        </div>
        ${panelen.map(([id, , html], i) => `<div id="dtab-${id}"${i ? ' class="hidden"' : ''}>${html}</div>`).join('')}`;

  window.app.openModal(it.naam, '', `
    <div class="prog-detail">
      <div class="prog-detail-body">
        ${terug}
        <div class="prog-detail-chips">
          <span class="prog-detail-chip">${icon(_itemIcoon(it))} ${esc(s.label)}</span>
          ${_bronRegel(it) ? `<span class="prog-detail-chip">${esc(_bronRegel(it))}</span>` : ''}
          ${_toontLevel(it.soort, it.level) ? `<span class="prog-detail-chip">Level ${(it.levels || [it.level]).join(' · ')}</span>` : ''}
          ${(it.groei || []).length ? `<span class="prog-detail-chip prog-detail-chip--groei">Groeit op ${it.groei.join(' · ')}</span>` : ''}
        </div>
        ${beeldBlok}
        ${dmBeeld}
        ${tabsHtml}
      </div>
    </div>`);
  if (metTabs) _tabsBinden(document.querySelector('#modal-overlay .prog-detail-body'),
                           panelen.map(([id]) => id));
  _wieLaden(it.naam);
  // De gedeelde focuskiezer schrijft naar déze vaardigheid tot een ander blok
  // hem claimt (zelfde afspraak als in het spreukdetail).
  window._fpOnChange = isDM() && it.img ? (v => _zetBeeldFocus(it, v)) : null;
  // Bladeren met de pijltjes en met een veeg, net als bij een kaartje uit het
  // archief en bij het bestiarium. "De volgende" is de volgende **zoals je hem
  // nu gefilterd ziet** — anders spring je naar iets dat nergens op het scherm
  // ligt. De gedeelde ingang slaat dit over zolang er een terugknop staat, dus
  // een sprong vanuit een verwijzing komt hier niet in de weg.
  window._bladerBron = (richting) => {
    const lijst = _filtered();
    const i = lijst.findIndex(x => x.key === it.key);
    const doel = i >= 0 ? lijst[i + richting] : null;
    if (!doel) return false;
    return _open(doel.key);
  };
  // Het lexicon leest mee, net als in het spreukdetail en het statblok.
  const el = document.querySelector('#modal-overlay .prog-detail');
  if (el) { window.glossary?.applyDom?.(el); window.schetsen?.start(el); }
  // En de spreuknamen worden knoppen naar het spreukenboek. Twee stappen, net
  // als in een statblok: de weergave markeert hierboven wélke stukken een
  // spreukenlijst zijn, en de bibliotheek — die lui laadt — maakt daarbinnen
  // van elke naam die hij kent een knop.
  window.spreuken?.linkInDom?.(el);
  // En de spreuknamen die in de lópende tekst staan — alleen die van twee
  // woorden of meer, zie `linkInProza`.
  el?.querySelectorAll('.prog-detail-desc').forEach(d => { window.spreuken?.linkInProza?.(d); _gereedschapLinken(d); });
}

// ── Afbeelding vanuit het detailvenster ───────────────────────────
// Eén regel opnieuw wegschrijven. De route vervangt de hele regel, dus gaat
// alles mee wat we al weten — anders verdwijnt de beschrijving bij het zetten
// van een plaatje.
async function _bewaarBeeld(it, velden) {
  // `seedFeats` hoort hier net zo goed bij als in de editor. De featbibliotheek
  // (51 general + 12 Epic Boons) zit niet in de progressie-seed maar in de
  // frontend; schrijft deze campagne haar eerste featregel via dit pad, dan
  // bestaat `prog.feats.general` daarna uit dat ene ding en zijn de rest weg.
  // De editor stuurde hem al mee, dit pad niet — en een afbeelding opplakken is
  // precies zo'n eerste schrijfactie.
  await api.post('/progression/feature', {
    oud: { soort: it.soort, bron: it.bron, sub: it.sub, level: it.level, naam: it.naam },
    soort: it.soort, bron: it.bron, sub: it.sub || '', level: it.level || 1,
    naam: it.naam, desc: it.desc || '', herkomst: it.herkomst || '',
    img: it.img || null, imgFocus: it.imgFocus || '',
    seedFeats: (it.soort === 'feat' || it.soort === 'boon') ? _bron?.feats : undefined,
    ...velden,
  });
  Object.assign(it, { img: velden.img || '', imgFocus: velden.imgFocus ?? (velden.img ? it.imgFocus : '') });
  _paint();
}

let _focusTimer = null;
function _zetBeeldFocus(it, focus) {
  const img = document.getElementById('vaardig-detail-img');
  if (img) img.style.objectPosition = focus;
  clearTimeout(_focusTimer);
  // Niet bij elke sleepstap schrijven.
  _focusTimer = setTimeout(() => { _bewaarBeeld(it, { img: it.img, imgFocus: focus }).catch(() => {}); }, 350);
}

// ── Bewerken en toevoegen (DM) ────────────────────────────────────
// Eén venster voor allebei. Wat de DM hier schrijft is campagnedata: de eerste
// bewerking legt de meegeleverde seed vast in progression.json (zie de route),
// daarna is het van deze campagne.
function _bronnenVanSoort(soort) {
  const prog = _bron?.prog || {};
  // Een keuzeoptie hangt aan een class, net als een class feature — je kiest
  // hem binnen die class, niet binnen een level.
  if (soort === 'class' || soort === 'subclass' || soort === 'keuzeoptie') return Object.keys(prog.classes || {}).sort();
  if (soort === 'variant') return Object.keys(prog.species || {}).sort();
  if (soort === 'species')    return Object.keys(prog.species || {}).sort();
  if (soort === 'background') return Object.keys(_bron?.backgrounds || {}).sort();
  return [];
}
// De tweede laag van een houder, bij naam: subclasses bij een class,
// varianten bij een species.
// **Een typefout in het bronveld maakt een class aan.** Dat veld is met opzet
// een zoekveld en geen keuzelijst — uit een lijst kun je alleen kiezen wat er
// al is, en dan kun je nooit een eigen class beginnen. Maar het is daarmee ook
// de enige plek in dit scherm waar een vergissing iets achterlaat: "Fightr"
// levert een lege class op in je progressie, zonder dat iemand het zegt.
//
// Dus vragen we het, één keer, op het moment van opslaan. Niet bij het typen:
// halverwege "Fighter" bestaat "Figh" ook niet, en een scherm dat tijdens het
// tikken waarschuwt leer je wegklikken.
const _kentHouder = (soort, naam) => _bronnenVanSoort(soort)
  .some(b => b.toLowerCase() === String(naam || '').trim().toLowerCase());
const _kentTweede = (houder, naam) => _subklassenVan(houder)
  .some(b => b.toLowerCase() === String(naam || '').trim().toLowerCase());

// Wat er straks nieuw wordt aangemaakt, in woorden. Leeg = niets nieuws.
function _nieuwDoorOpslaan(e) {
  const soort = e?.soort || '';
  const uit = [];
  const woord = { class: 'class', subclass: 'class', species: 'species',
                  variant: 'species', background: 'background' }[soort];
  const bron = String(e?.bron || '').trim();
  if (woord && bron && !_kentHouder(soort, bron)) uit.push(`de ${woord} ${bron}`);
  const sub = String(e?.sub || '').trim();
  if (sub && (soort === 'subclass' || soort === 'variant') && !_kentTweede(bron, sub)) {
    uit.push(`${soort === 'variant' ? 'de variant' : 'de subclass'} ${sub}`);
  }
  return uit;
}

function _subklassenVan(houder) {
  return Object.keys(_tweedeLaag(houder)?.bak || {}).sort();
}

// ── Wat laat deze feature kiezen? ───────────────────────────────────────────
// Een feature kan je iets laten kiezen — een skill, een taal, een cantrip — en
// dat stond tot nu toe alleen in zijn tekst. Prachtig voor een lezer,
// onbruikbaar voor een formulier: de personagemaker kan er geen keuzelijst van
// maken en het blad weet niet dat er een skill bij komt.
//
// Drie dingen die hier bewust in zitten:
//   * **Meer dan één keuze per feature.** Giant's Power geeft een taal én een
//     cantrip; die passen niet in één blok, en samenvoegen tot "kies maar iets"
//     is geen keuze meer.
//   * **Een vorm met vervolgkeuzes** (`variant`). Half-Elf laat je kiezen
//     tussen Skill Versatility en Drow Magic; alleen de eerste geeft skills.
//     Zonder die laag deelt de app ze allebei uit.
//   * **Waaruit** hoeft niet overgetypt: `class` pakt de skill-lijst van de
//     class waar de feature bij hoort, `eigen` wat je al hebt (Expertise), en
//     een taal krijgt vanzelf de lijst uit `bronnen/talen.json`.
// Dezelfde afspraak als bij de gaven: PHB-termen in het Engels, een icoon
// erbij, en wat géén PHB-term is blijft Nederlands.
// **Waarmee cast je hem.** 69 regels in de progressie schrijven een
// spellcasting ability voor: 39 zeggen "Intelligence, Wisdom, or Charisma …
// (choose when you select this feat)" en de rest noemt er één (9× Wisdom, 8×
// Intelligence, 6× Charisma, 1× Constitution). Dat bepaalt je save DC, dus het
// is mechaniek.
//
// Dit stond eerst als een losse soort Option — maar dan staat de vraag los van
// de spreuk waar hij over gaat, en dat leest als twee ongerelateerde regels.
// Hij hoort op de spreukregel zelf.
const _CAST_OPTIES = [
  { v: '',      label: '— je eigen casting ability' },
  { v: 'keuze', label: 'Je kiest: Int, Wis of Cha' },
  ...Object.entries(AB_NAAM).map(([v, label]) => ({ v, label })),
];

const _KEUZE_SOORTEN = [
  { v: 'skill',    label: 'Skill',             icon: 'check-circle' },
  { v: 'tool',     label: 'Tool',              icon: 'hammer' },
  // **Proficiency in armor en weapons kon hier niet.** Als *benefit* bestond
  // het allang (Proficiency → Armor / Weapon), maar een feature die je er een
  // laat kíézen had geen rij: Astral Knowledge en Astral Trance geven "one
  // weapon or tool of your choice", en Elf Weapon Training stond daardoor als
  // een vrije keuze zonder lijst in de data. Zo werd het ook gemeld.
  //
  // Een harnas gaat altijd per categorie — geen enkele regel geeft je
  // proficiency met één borstplaat — dus daar is de lijst de vier van
  // `HARNASSEN`. Bij een wapen kan het allebei, vandaar de categorieën met de
  // namen erachter.
  { v: 'armor',    label: 'Armor',             icon: 'shield' },
  { v: 'weapon',   label: 'Weapon',            icon: 'sword' },
  { v: 'language', label: 'Language',          icon: 'message-circle' },
  { v: 'spell',    label: 'Spell or Cantrip',  icon: 'sparkles' },
  { v: 'ability',  label: 'Ability Score',     icon: 'hexagon' },
  // **Een feat kiezen is wél een ding**, en hij stond hier even niet. Hij is
  // er op 6 dec 2026 uit gehaald omdat geen enkele regel in deze campagne hem
  // gebruikte — maar dat was "nog niet vastgelegd", niet "bestaat niet": een
  // Ability Score Improvement laat je juist kiezen tussen twee scores omhoog
  // en *een feat naar keuze*. Nul keer in de data is geen bewijs zolang het
  // formulier het nog niet kón.
  //
  // Let op het verschil met de **eis** Feat: die vraagt of je er al een hebt
  // ("Prerequisite: Magic Initiate"). Deze geeft er een.
  { v: 'feat',     label: 'Feat',              icon: 'zap' },
  // **Een schadesoort kies je echt.** Zeven features laten je er een
  // aanwijzen — Strange Endurance ("Resistance to one of the following damage
  // types of your choice"), Fiendish Resilience, Aura of Elemental Shielding,
  // Elemental Adept. Als *benefit* bestond Resistance al, maar dan ligt de
  // soort vast; hier kiest de speler hem.
  { v: 'schade',   label: 'Damage type',       icon: 'flame' },
  { v: 'vrij',     label: 'Vrije keuze',       icon: 'scroll-text' },
  { v: 'variant',  label: 'Een vorm, met eigen vervolgkeuzes', icon: 'shapes' },
];
// **Een spreukkeuze is zelden "een willekeurige spreuk".** Het boek zegt
// *"a cantrip of your choice from the Sorcerer spell list"*, of *"a level 1
// spell from the Divination school"*. Dat zijn drie onafhankelijke filters —
// niveau, lijst en school — en zonder die drie kon je alleen "alles van die
// soort" of een eigen opsomming kiezen.
const _SPELL_NIVEAUS = [['', '— elk niveau'], ['0', 'Cantrip'],
  ...Array.from({ length: 9 }, (_, i) => [String(i + 1), `Level ${i + 1}`])];
const _SPELL_SCHOLEN = ['Abjuration', 'Conjuration', 'Divination', 'Enchantment',
  'Evocation', 'Illusion', 'Necromancy', 'Transmutation'];
// De lijsten komen uit de campagne zelf: wie cast, cast volgens zijn eigen
// klassenlijst, en een eigen class hoort er net zo goed bij te staan.
// **Eén lijst was te weinig.** Arcane Undertaker laat je "one Cleric or Wizard
// cantrip" kiezen, en dat kon niet: het veld hield één waarde. Hij leest nu
// allebei de vormen — een string van vroeger, of een rij — en schrijft altijd
// een rij terug.
// **Ook een school kan er meer dan één zijn.** Fey-Touched zegt "choose one
// level 1 spell from the Divination or Enchantment school of magic", en zo
// zijn er zes. Dezelfde vorm als de spell lists hiernaast: een rij, met een
// oude enkele waarde die gewoon meegelezen wordt.
const _lijstUit = (w) => (Array.isArray(w) ? w.filter(Boolean)
  : String(w || '').split(',').map(x => x.trim()).filter(Boolean));
const _spellSchoolUit = (k) => _lijstUit(k?.spellSchool);

function _spellLijstUit(k) {
  const w = k?.spellLijst;
  if (Array.isArray(w)) return w.filter(Boolean);
  return String(w || '').split(',').map(x => x.trim()).filter(Boolean);
}

function _spellLijsten() {
  const uit = [...new Set(Object.values(_castData?.nu || {}).flatMap(c => c?.lijst || []))].sort();
  return uit.length ? uit : ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard'];
}

const _KEUZE_GEEFT = [
  { v: '',           label: '—' },
  { v: 'proficiency', label: 'Proficiency' },
  { v: 'expertise',  label: 'Expertise' },
  // Alleen zinvol bij een schadesoort; `_KEUZE_PASSEND` houdt ze bij de rest
  // weg. Niet élke keuze uit schadesoorten gaat over weerstand: Elemental
  // Adept kiest het type van de schade die je zelf uitdeelt, en dan is "—"
  // het goede antwoord.
  { v: 'resistance', label: 'Resistance' },
  { v: 'immunity',   label: 'Immunity' },
  { v: '+1',         label: '+1' },
  { v: '+2',         label: '+2' },
];
const _KEUZE_UIT = [
  { v: '',      label: 'Alles van die soort' },
  { v: 'lijst', label: 'Een eigen lijst' },
  { v: 'eigen', label: 'Uit wat je al hebt' },
  { v: 'class', label: 'De skills van deze class' },
];

// **Niet elke vraag hoort bij elke soort.** Beide klassekeuzes stonden bij
// álle soorten, en dan vraagt het formulier dingen die nergens op slaan: *"hoe
// kun je proficiency in een spell hebben?"* — zo meldde de DM het, en hij had
// gelijk. Een `+1` bij een taal is net zo min iets, en *"de skills van deze
// class"* is geen bron voor een cantrip.
//
// Hier staat per soort wát er te kiezen valt. Een lijst waar maar één optie in
// overblijft (het kale "—") verdwijnt helemaal: een keuzelijst die niets kan
// zeggen is erger dan geen keuzelijst — dan vraag je je af wat je mist.
const _KEUZE_PASSEND = {
  skill:    { geeft: ['proficiency', 'expertise'], uit: ['', 'lijst', 'eigen', 'class'] },
  tool:     { geeft: ['proficiency', 'expertise'], uit: ['', 'lijst', 'eigen'] },
  // Net als bij een taal valt er niets bovenop te kiezen: een wapen of een
  // harnas dat je aanwijst *ís* de proficiency. Expertise bestaat er niet in,
  // en een `+1` op een harnas al helemaal niet.
  armor:    { geeft: [],                           uit: ['', 'lijst'] },
  weapon:   { geeft: [],                           uit: ['', 'lijst'] },
  // Een taal is geen proficiency waar je expertise in kunt hebben, en een
  // bonus erop bestaat niet. Je kiest hem gewoon.
  language: { geeft: [],                           uit: ['', 'lijst'] },
  spell:    { geeft: [],                           uit: ['', 'lijst'] },
  // Hier zijn `+1` en `+2` juist het hele punt, en proficiency bestaat niet.
  // **En "—" hoort er niet bij**: een ability score die je mag kiezen gaat
  // altijd ergens mee omhoog, dus "niets" is geen antwoord — het las als een
  // vakje waarvan je je afvraagt wat je mist. Vandaar `moet`.
  ability:  { geeft: ['+1', '+2'], moet: true,     uit: ['', 'lijst'] },
  // Een feat geef je gewoon; er komt niets bovenop. Wél een eigen lijst, want
  // een ASI uit een boek beperkt de keuze soms ("an Origin feat").
  feat:     { geeft: [],                           uit: ['', 'lijst'] },
  schade:   { geeft: ['', 'resistance', 'immunity'], uit: ['', 'lijst'] },
  vrij:     { geeft: [],                           uit: [] },
  variant:  { geeft: [],                           uit: [] },
};
const _keuzePassend = (soort) => _KEUZE_PASSEND[soort] || { geeft: [], uit: ['', 'lijst'] };
// Waar komt de keuze uit? Een string is de keuze zelf, een gevulde array is
// een eigen lijst. Eén lezer hiervan, want de rij en de opruiming hieronder
// moeten het over hetzelfde eens zijn.
function _keuzeUitStand(k) {
  if (typeof k.uit === 'string' && k.uit) return k.uit;
  // **Een lége lijst is ook een lijst.** Dit eiste eerst `.length`, en daarmee
  // zat er een klem in het formulier: het invoerveld verscheen pas als er al
  // namen in stonden, en namen kon je alleen in dat veld typen. Je koos *Een
  // eigen lijst*, het formulier hertekende, en de keuzelijst sprong terug naar
  // *Alles van die soort* — zonder dat er ergens een veld was om hem te
  // bewerken. Bij het opslaan verdwijnt een lege lijst alsnog (de server laat
  // hem vallen), en dat is goed: geen namen betekent alles van die soort.
  return Array.isArray(k.uit) ? 'lijst' : '';
}
// **Een waarde die niet meer past, gaat weg.** Zet je een skill-keuze om naar
// een spreuk, dan verdwijnt de keuzelijst *Proficiency* — en zonder deze
// opruiming blijft `geeft: 'proficiency'` stil in de data staan, op een plek
// waar het niets betekent en waar je het niet meer weg kúnt halen omdat het
// veld er niet meer is. Staat hier en niet in de knophandler, zodat er een
// toets op kan.
function _keuzeOpruimen(lijst) {
  for (const k of (lijst || [])) {
    const past = _keuzePassend(k.soort);
    if (k.geeft && !past.geeft.includes(k.geeft)) delete k.geeft;
    const stand = _keuzeUitStand(k);
    if (stand && !past.uit.includes(stand)) delete k.uit;
  }
  return lijst;
}
// Alleen de opties die bij deze soort horen. Het kale "—" staat vooraan zolang
// "niets" een geldig antwoord is; bij een soort met `moet` is dat niet zo en
// valt hij weg.
const _keuzeOpties = (alle, toegestaan, moet = false) =>
  alle.filter(o => (o.v === '' ? !moet : toegestaan.includes(o.v)));

// De blokken zoals ze nú in het formulier staan. `_edit.keuze` is altijd een
// lijst zolang je bewerkt; bij het opslaan wordt één blok weer een object,
// zodat alles wat er al stond onveranderd terugkomt.
const _keuzeLijst = () => Array.isArray(_edit?.keuze) ? _edit.keuze : (_edit?.keuze ? [_edit.keuze] : []);


// Een eigen lijst als chips. Kennen we de namen niet (Vrije keuze), dan blijft
// het een tekstveld — een keuzelijst zonder opties is erger dan geen.
function _uitKiezerHtml(k, i, vj = 'null', dv = '') {
  const gekozen = _uitLijst(k);
  const kan = _keuzeKandidaten(k);
  if (!kan) {
    // **`${dv}` hoort hier ook.** Zonder dat merk las de bovenste rij dit veld
    // als haar eigen `uit` — het sub-veld van een vorm droeg geen
    // `data-variant`, dus wat je er binnen een vorm in typte landde op de
    // verkeerde regel en was na het hertekenen weg. Zo gemeld bij Strixhaven
    // Initiate: "als ik iets aanpas verandert de tekst, opslaan lukt niet".
    return `<input class="dm-input dm-input-sm" data-keuze="${i}"${dv} data-veld="uit"
      value="${esc(gekozen.join(', '))}" placeholder="Namen, gescheiden door komma's">`;
  }
  const vrij = kan.filter(n => !gekozen.includes(n));
  // **Bij een lange lijst zoek je, bij een korte kies je.** Vijfhonderd
  // spreuken in een keuzelijst is geen keuzelijst meer; achttien skills wél.
  // Zelfde grens en hetzelfde patroon als de entiteit-kiezers in de
  // Meesterkamer: een invoerveld met een datalist erachter.
  const dl = `vd-uitdl-${i}-${String(vj).replace(/\W/g, '')}`;
  const ingang = kan.length > 40
    ? `<input class="dm-input dm-input-sm" list="${dl}" autocomplete="off" style="max-width:220px"
         placeholder="${gekozen.length ? '+ nog een' : 'Zoek en kies…'}"
         onchange="window.vaardigheden.uitErbij(${i}, this.value, ${vj}); this.value = '';">
       <datalist id="${dl}">${vrij.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`
    : `<select class="dm-input dm-input-sm" style="max-width:190px"
         onchange="window.vaardigheden.uitErbij(${i}, this.value, ${vj})">
         <option value="">${gekozen.length ? '+ nog een' : 'Waaruit mag je kiezen?'}</option>
         ${vrij.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}
       </select>`;
  return `<span class="vd-uitlijst">
    ${gekozen.map(n => `<button type="button" class="vd-lijst-chip" title="Deze eraf"
      onclick="window.vaardigheden.uitEraf(${i},'${escArg(n)}',${vj})">${esc(n)} ${icon('x')}</button>`).join('')}
    ${vrij.length ? ingang : ''}
  </span>`;
}

// **Eén rij uit het formulier lezen.** Dit stond inline in `_editorLees`, en
// kon dat ook zolang een vorm twee tekstvelden was. Nu een vorm dezelfde regel
// draagt, moet hetzelfde lezen twee keer gebeuren — dus één functie, met `j`
// voor de vorm waar hij in zit. `was` is wat er vóór de hertekening stond: de
// chips (spell lists, een eigen lijst) leven in de stand en niet in een veld.
// **Chips zijn de stand, niet een veld.** Deze zet er een bij of haalt er een
// af — op rij `i`, of op de keuze binnen vorm `j` daarvan. Eén schrijver voor
// de spell lists en de eigen lijst: het is twee keer dezelfde handeling, en
// twee kopieën lopen uiteen (zoals de drie woordenlijstjes deden).
function _chipZet(i, j, veld, maak) {
  _editorLees();
  const l = _keuzeLijst().slice();
  if (!l[i]) return;
  // `uit` kan ook een stand zijn ('eigen', 'class') in plaats van een rij —
  // dan is er niets om chips uit te maken en begint hij leeg.
  const huidig = (rij) => (veld === 'uit' ? _uitLijst(rij) : _lijstUit(rij[veld]));
  const zet = (rij) => {
    const nieuw = maak(huidig(rij));
    const uit = { ...rij };
    if (nieuw.length) uit[veld] = nieuw; else delete uit[veld];
    return uit;
  };
  if (j === null || j === undefined) l[i] = zet(l[i]);
  else {
    const vormen = (l[i].varianten || []).slice();
    const v = vormen[Number(j)];
    if (!v) return;
    vormen[Number(j)] = { ...v, keuze: [zet((v.keuze || [])[0] || {})] };
    l[i] = { ...l[i], varianten: vormen };
  }
  _edit.keuze = l;
  _editorHerteken();
}

function _keuzeUitDom(rij, i, was = {}, j = null) {
  const zoek = (veld) => (j === null
    ? rij.querySelector(`[data-keuze="${i}"][data-veld="${veld}"]:not([data-variant])`)
    : rij.querySelector(`[data-keuze="${i}"][data-variant="${j}"][data-veld="${veld}"]`));
  const v = (veld) => zoek(veld)?.value;
  const soort = v('soort') ?? (j === null ? 'skill' : '');
  const k = { soort, aantal: Math.max(1, Math.min(10, parseInt(v('aantal')) || 1)) };
  const label = String(v('label') || '').trim();
  if (label) k.label = label;
  // Vanaf welk level deze keuze er is. Leeg = meteen bij de feature zelf.
  const lv = parseInt(v('level'));
  if (lv >= 1 && lv <= 20) k.level = lv;

  // **Wanneer je opnieuw kiest.** Dit veld stáát in de DOM maar werd hier niet
  // meegelezen, en `_editorLees()` bouwt de keuze volledig uit het formulier
  // op — dus bij de eerstvolgende hertekening stond hij weer op *Eenmalig*.
  // Zo werd het gemeld. Precies dezelfde les als drie keer eerder: een veld
  // toevoegen is drie plekken (het formulier, de route, en de lezer die het
  // formulier terugleest), niet twee.
  //
  // **Boven de vorm-tak**, want die keert hieronder al terug — en een vorm is
  // net zo goed een keuze die terugkomt: Duskling kiest bij Inner Magic tussen
  // Ardor, Mobility en Vigor en mag dat na elke Long Rest opnieuw. Stond hij
  // eronder, dan was dat precies de soort die hem niet kreeg.
  const terug = String(v('terug') || '').trim();
  if (terug) k.terug = terug;

  if (soort === 'variant') {
    k.varianten = [...rij.querySelectorAll('[data-variant][data-veld="naam"]')].map(inp => {
      const vj = inp.dataset.variant;
      const naam = String(inp.value || '').trim();
      const oud = (was.varianten || [])[Number(vj)] || {};
      // **Geen keuzerij in beeld betekent geen keuze.** `_keuzeUitDom` valt
      // zonder velden terug op een lege soort, maar bij een vorm die alleen
      // iets geeft staan die velden er helemaal niet — dan mag er ook niets
      // uit komen. Zonder deze controle kreeg zo'n vorm bij elke opslagbeurt
      // een lege keuze terug.
      const heeftRij = !!rij.querySelector(`[data-keuze="${i}"][data-variant="${vj}"][data-veld="soort"]`);
      const sub = heeftRij ? _keuzeUitDom(rij, i, (oud.keuze || [])[0] || {}, vj) : { soort: '' };
      // **En wat de vorm geeft.** Die staat niet in de DOM maar in `_edit` —
      // de knoppen eronder houden hem bij, zoals bij de benefits van een
      // feature. Hem hier niet meelezen zou betekenen dat elke bewerking aan
      // een naam de benefits van die vorm wist; precies de fout die eerder bij
      // de Options zat.
      const geeftV = Array.isArray(oud.geeft) ? oud.geeft : [];
      // **Een vorm zonder naam telt mee** zolang hij iets laat kiezen of
      // geeft: de naam is optioneel geworden (de app beschrijft hem anders
      // zelf), en eerst viel zo'n vorm stilzwijgend weg bij het opslaan.
      if (!naam && !sub.soort && !geeftV.length) return null;
      return { ...(naam ? { naam } : {}), ...(sub.soort ? { keuze: [sub] } : {}),
               ...(geeftV.length ? { geeft: geeftV } : {}) };
    }).filter(Boolean);
    // Een nieuwe vormrij begint leeg; dan houden we vast wat er stond.
    if (!k.varianten.length) k.varianten = was.varianten || [];
    return k;
  }

  const geeft = v('geeft') || '';
  if (geeft) k.geeft = geeft;
  // En de soorten feat: die staan níét in een veld maar als vinkjes in de
  // stand, net als de spreukchips hieronder. Uit het formulier lezen zou ze
  // juist wissen, dus ze komen uit wat er al stond.
  if (soort === 'feat') {
    const cats = Array.isArray(was.featCat) ? was.featCat.filter(Boolean) : [];
    if (cats.length) k.featCat = cats;
  }
  // De filters van een spreukkeuze: "a cantrip of your choice from the
  // Sorcerer spell list" is niveau plus lijst.
  if (soort === 'spell') {
    for (const f of ['spellNiveau', 'cast']) {
      const w = String(v(f) || '').trim();
      if (w) k[f] = w;
    }
    // Net als de lijsten zijn de scholen chips: ze staan in de stand, niet in
    // een veld, dus uit het formulier lezen zou ze juist wissen.
    const scholen = _spellSchoolUit(was);
    if (scholen.length) k.spellSchool = scholen;
    // De voorwaarden net zo: vinkjes leven in de stand, niet in een veld.
    const vw = Array.isArray(was.voorwaarden) ? was.voorwaarden : [];
    if (vw.length) k.voorwaarden = vw;
    // De lijsten staan niet in een veld maar in de stand: ze zijn chips, en de
    // keuzelijst ernaast is alleen de ingang. Uit het formulier lezen zou ze
    // dus juist wissen.
    const lijsten = _spellLijstUit(was);
    if (lijsten.length) k.spellLijst = lijsten;
  }
  // Welk sóórt gereedschap: "one type of Artisan's Tools of your choice".
  if (soort === 'tool') {
    const g = String(v('toolGroep') || '').trim();
    if (g) k.toolGroep = g;
  }
  // Tot hoe hoog deze keuze de score mag brengen — zelfde veld als op een
  // benefit, want het staat in dezelfde zin.
  if (soort === 'ability') {
    const m = parseInt(v('abMax'));
    if (m > 0) k.abMax = m;
  }
  const stand = v('uitstand') || '';
  if (['eigen', 'class', 'ambacht', 'instrument', 'spel'].includes(stand)) k.uit = stand;
  else if (stand === 'lijst') {
    // Ook een lege lijst bewaren, anders is de keuze *Een eigen lijst* bij de
    // eerstvolgende hertekening weer weg en kun je er nooit iets in kiezen.
    // Kennen we de namen van die soort, dan zijn het **chips** en staat de
    // stand in `_edit`; een tekstveld (Vrije keuze) wordt wél gelezen.
    const veld = v('uit');
    k.uit = veld === undefined
      ? _uitLijst(was)
      : String(veld).split(',').map(x => x.trim()).filter(Boolean);
  }
  return k;
}

// Of de voorwaarden van een Option openstaan. Zelfde afweging als bij een
// benefit: dicht, en open zodra er iets in staat.
let _keuzeVwOpenSet = new Set();
const _keuzeVwOpen = (k, i) => !!(k.voorwaarden || []).length || _keuzeVwOpenSet.has(i);

function _keuzeRijHtml(k, i, sub = null) {
  const stand = _keuzeUitStand(k);
  const past  = _keuzePassend(k.soort);
  const geeftOpties = _keuzeOpties(_KEUZE_GEEFT, past.geeft, past.moet);
  const uitOpties   = _keuzeOpties(_KEUZE_UIT, past.uit);
  // Een vorm is **dezelfde rij, een niveau dieper**: `j` is dan zijn plek in de
  // lijst vormen. Vandaar één extra attribuut in plaats van een tweede
  // renderer — twee formulieren die hetzelfde moeten vragen lopen uiteen, en
  // dat is precies hoe die vorm aan zijn twee vrije tekstvelden kwam.
  const dv = sub ? ` data-variant="${sub.j}"` : '';
  const vj = sub ? String(sub.j) : 'null';
  const sel = (id, opties, waarde) => `<select class="dm-input dm-input-sm" data-keuze="${i}"${dv} data-veld="${id}"
      onchange="window.vaardigheden.keuzeHerteken()">
      ${opties.map(o => `<option value="${esc(o.v)}"${String(waarde || '') === o.v ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>`;
  const teken = _KEUZE_SOORTEN.find(o => o.v === k.soort)?.icon || 'scroll-text';
  // **Een vorm is dezelfde rij, een niveau dieper** — en dat is precies wat
  // `_editorLees` niet mocht zien: die pakt elke `.vd-keuze-rij` in het venster
  // en maakte van elke vorm een lósse Option. Eén vorm met twee onderdelen gaf
  // zo drie keuzes, de teller liep op, en een rij weghalen trof de verkeerde.
  // Vandaar een eigen merk op de geneste rij, zodat de lezer alleen de
  // bovenste laag leest.
  return `<div class="vd-keuze-rij${sub ? ' vd-keuze-rij--sub' : ''}">
    <div class="vd-keuze-kop">
      <span class="vd-rij-teken" title="${esc(_KEUZE_SOORTEN.find(o => o.v === k.soort)?.label || '')}">${icon(teken)}</span>
      ${sel('soort', sub
        ? [{ v: '', label: '— laat niets kiezen' },
           ..._KEUZE_SOORTEN.filter(o => o.v !== 'variant')]
        : _KEUZE_SOORTEN, k.soort)}
      <input class="dm-input dm-input-sm vd-keuze-aantal" type="number" min="1" max="10"
        data-keuze="${i}"${dv} data-veld="aantal" value="${Number(k.aantal) || 1}" title="Hoeveel je er kiest">
      ${geeftOpties.length > 1 ? sel('geeft', geeftOpties, k.geeft) : ''}
      ${k.soort === 'ability' ? `<label class="vd-keuze-max" title="Tot hoe hoog deze keuze de score mag brengen. Leeg = de gewone grens van dit personage (20, of 30 bij een Epic Boon).">
        max <input class="dm-input dm-input-sm" type="number" min="1" max="30" data-keuze="${i}"${dv}
          data-veld="abMax" value="${esc(String(k.abMax ?? ''))}" placeholder="20"></label>` : ''}
      ${k.soort === 'spell' ? `
        ${sel('spellNiveau', _SPELL_NIVEAUS.map(([v, l]) => ({ v, label: l })), k.spellNiveau)}
        ${(() => {
          // Gekozen lijsten als chips met een kruisje, en een keuzelijst om er
          // een bij te zetten — zodat "Cleric of Wizard" gewoon twee chips is.
          const gekozen = _spellLijstUit(k);
          const vrij = _spellLijsten().filter(n => !gekozen.includes(n));
          return `<span class="vd-spellijsten">
            ${gekozen.map(n => `<button type="button" class="vd-lijst-chip"
              title="Deze lijst eraf" onclick="window.vaardigheden.spellLijstEraf(${i},'${escArg(n)}',${vj})"
              >${esc(n)} ${icon('x')}</button>`).join('')}
            ${vrij.length ? `<select class="dm-input dm-input-sm" style="max-width:150px"
              onchange="window.vaardigheden.spellLijstErbij(${i}, this.value, ${vj})">
              <option value="">${gekozen.length ? '+ nog een lijst' : '— elke lijst'}</option>
              ${vrij.map(n => `<option value="${esc(n)}">${esc(n)} spell list</option>`).join('')}
            </select>` : ''}
          </span>`;
        })()}
        ${(() => {
          const gekozen = _spellSchoolUit(k);
          const vrij = _SPELL_SCHOLEN.filter(n => !gekozen.includes(n));
          return `<span class="vd-spellijsten">
            ${gekozen.map(n => `<button type="button" class="vd-lijst-chip"
              title="Deze school eraf" onclick="window.vaardigheden.spellSchoolEraf(${i},'${escArg(n)}',${vj})"
              >${esc(n)} ${icon('x')}</button>`).join('')}
            ${vrij.length ? `<select class="dm-input dm-input-sm" style="max-width:150px"
              onchange="window.vaardigheden.spellSchoolErbij(${i}, this.value, ${vj})">
              <option value="">${gekozen.length ? '+ nog een school' : '— elke school'}</option>
              ${vrij.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}
            </select>` : ''}
          </span>`;
        })()}
        ${sel('cast', _CAST_OPTIES, k.cast)}
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon${(k.voorwaarden || []).length ? ' is-aan' : ''}"
          title="Wat er verder voor deze spreuk geldt"
          onclick="window.vaardigheden.keuzeVoorwaardeToggle(${i})">${icon('wand-sparkles')}</button>` : ''}
      ${(!sub && _toontNiveau()) ? `<select class="dm-input dm-input-sm vd-rij-niveau" data-keuze="${i}" data-veld="level"
        title="Vanaf welk level je deze keuze krijgt. Leeg = meteen bij deze feature."
        onchange="window.vaardigheden.keuzeHerteken()">
        ${_niveauOpties().map(o => `<option value="${esc(o.v)}"${String(k.level || '') === o.v ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select>` : ''}
      ${sub ? '' : `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon" title="Deze option weghalen"
        onclick="window.vaardigheden.keuzeWeg(${i})">${icon('x')}</button>`}
    </div>
    <!-- **Dezelfde voorwaarden als bij een benefit.** Een gekozen cantrip kan
         net zo goed "één keer per Long Rest zonder slot" zijn of "zonder
         Verbal component"; dat kon bij *+ Spell* wél en hier niet, en zo werd
         het gemeld. Achter dezelfde knop, want acht vinkjes op elke rij is
         een muur.
         (Geen backticks in commentaar hierbinnen: template literal.) -->
    ${(k.soort === 'spell' && _keuzeVwOpen(k, i)) ? `
      <span class="vd-spreukextra">${SPREUK_VOORWAARDEN.map(o => `
        <label class="vd-vink" title="${esc(o.label)}">
          <input type="checkbox" ${(k.voorwaarden || []).includes(o.v) ? 'checked' : ''}
            onchange="window.vaardigheden.keuzeVoorwaarde(${i},'${escArg(o.v)}',this.checked)">
          <span>${esc(o.label)}</span>
        </label>`).join('')}</span>` : ''}
    ${k.soort === 'variant' ? `
      <div class="vd-keuze-varianten">
        <!-- **Een vorm is zelf een Option.** Hij had twee vrije tekstvelden: een
             naam, en een afkorting als "2 skill" die je uit je hoofd moest
             kennen. ASI is precies het geval waar dat op stukloopt — *"increase
             one ability score by 2, or two ability scores by 1"* zijn twee
             vormen die allebei een volwaardige keuze zijn, mét hun eigen
             maximum. Elke vorm krijgt daarom dezelfde regel als hierboven. -->
        ${(k.varianten || []).map((v, j) => `
          <div class="vd-keuze-variant">
            <div class="vd-variant-kop">
              <span class="vd-variant-nr">${j + 1}</span>
              <input class="dm-input dm-input-sm" data-keuze="${i}" data-variant="${j}" data-veld="naam"
                value="${esc(v.naam || '')}" placeholder="${esc(_variantNaamHint(v))}"
                title="Hoe deze vorm heet. Leeg = de app beschrijft hem zelf.">
              <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon" title="Deze vorm weghalen"
                onclick="window.vaardigheden.variantWeg(${i},${j})">${icon('x')}</button>
            </div>
            <!-- **De keuzerij staat er alleen als deze vorm er een heeft.**
                 Hij stond er altijd, ook leeg — logisch toen een vorm álleen
                 een vervolgkeuze kon dragen, maar sinds hij ook een benefit
                 kan hebben is zo'n lege rij een belofte die niet klopt: bij
                 een vorm die enkel een Swim Speed geeft stond er "Vrije
                 keuze, 1" bovenaan. Zo werd het gemeld. Nu kies je het met
                 de knop eronder, net als bij een Benefit. -->
            ${(v.keuze || [])[0]?.soort ? `<div class="vd-variant-keuze">
              ${_keuzeRijHtml(v.keuze[0], i, { j })}
              <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-icon vd-variant-keuze-weg"
                title="De vervolgkeuze van deze vorm weghalen"
                onclick="window.vaardigheden.variantKeuzeWeg(${i},${j})">${icon('x')}</button>
            </div>` : ''}
            <!-- **Een vorm kan ook iets geven in plaats van iets te laten
                 kiezen.** Half-Elf laat kiezen tussen Skill Versatility (twee
                 skills: een vervolgkeuze) en Drow Magic (drie vaste spreuken).
                 Dat tweede kon nergens heen. Dezelfde rijen als bij de
                 benefits van de feature zelf, alleen een laag dieper. -->
            ${(v.geeft || []).map((d, gi) => _geeftRijHtml(d, i, { j, gi })).join('')}
            <div class="vd-variant-knoppen">
              ${(v.keuze || [])[0]?.soort ? '' : `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
                title="Deze vorm laat de speler nóg iets kiezen — twee skills bijvoorbeeld"
                onclick="window.vaardigheden.variantKeuzeErbij(${i},${j})">${icon('plus')} Option</button>`}
              <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
                title="Wat deze vorm je geeft, zonder dat je nog iets kiest"
                onclick="window.vaardigheden.variantGeeftErbij(${i},${j})">${icon('plus')} Benefit</button>
            </div>
          </div>`).join('')}
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.vaardigheden.variantErbij(${i})">
          ${icon('plus')} Vorm erbij</button>
      </div>`
    : `
      <div class="vd-keuze-uit">
        ${uitOpties.length > 1 ? sel('uitstand', uitOpties, stand) : ''}
        ${k.soort === 'tool' ? sel('toolGroep', [{ v: '', label: 'Elk gereedschap' },
              ..._toolGroepen().map(n => ({ v: n, label: n }))], k.toolGroep) : ''}
        ${stand === 'lijst' ? _uitKiezerHtml(k, i, vj, dv) : ''}
      </div>
      <!-- **Wanneer kies je opnieuw?** Een Option las als een keuze voor het
           leven, en 53 features zeggen letterlijk het tegendeel: "whenever you
           finish a Long Rest, you can replace…" of "whenever you gain a Bard
           level…". Dezelfde momenten als bij een Uses-benefit, want het is
           dezelfde vraag; leeg blijft eenmalig.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${k.soort === 'feat' ? `
      <!-- **Welke soort feat.** Niets aangevinkt is General — het gewone
           geval, en wat je op een ASI mag nemen. Een Human kiest juist een
           Origin feat; een Fighting Style komt van een class-feature en hoort
           hier zelden.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <div class="vd-voorwaarden">
        ${Object.keys(_FEAT_KLEUR).map(c => `
          <label class="vd-vink" title="${esc(_featSoortLabel(c) || c)}">
            <input type="checkbox" ${_featCatsUit(k).includes(c) ? 'checked' : ''}
              onchange="window.vaardigheden.keuzeFeatCat(${i},'${escArg(c)}',this.checked)">
            <span>${esc(c)}</span>
          </label>`).join('')}
      </div>` : ''}
`}
    <!-- **Wanneer kies je opnieuw?** Een Option las als een keuze voor het
         leven, en 53 features zeggen letterlijk het tegendeel: "whenever you
         finish a Long Rest, you can replace…" of "whenever you gain a Bard
         level…". Dezelfde momenten als bij een Uses-benefit, want het is
         dezelfde vraag; leeg blijft eenmalig.

         **Hij staat hier en niet in één van de twee takken hierboven**: een
         *vorm* is net zo goed een keuze. Duskling kiest bij Inner Magic tussen
         Ardor, Mobility en Vigor en mag dat na elke Long Rest opnieuw; Aspect
         of the Wilds zegt het met zoveel woorden. Toen dit veld alleen in de
         andere tak stond, was dat precies de groep die hem niet kreeg.
         (Geen backticks in commentaar hierbinnen: template literal.) -->
    ${sub ? '' : `<div class="vd-keuze-uit">
      ${sel('terug', [{ v: '', label: 'Eenmalig — blijft staan' },
        // **Twee momenten vallen af, en allebei om een eigen reden.**
        // `kort-een` ("één terug na een Short Rest, alles na een Long Rest")
        // is een voorraad die half bijvult, en een keuze maak je heel of niet;
        // hij blijft wél bestaan voor een Uses-benefit.
        //
        // `turn` is er niet omdat er **niets gebeurt**: de app ruimt een keuze
        // op bij een rust (dan staat hij in het rustoverzicht en wordt hij
        // leeggemaakt) en kent geen beurtwissel waarop ze teruggezet worden.
        // Een stand die per beurt wisselt is in deze app een **klassekracht**
        // met een Bonus Action en een teller — zo staat Duskling · Inner Magic
        // er ook in: kiezen bij een Long Rest, wisselen kost een Bonus Action
        // en gaat tegen zijn eigen teller. Een moment aanbieden dat nergens
        // toe leidt is erger dan het weglaten.
        ...TERUG_OPTIES.filter(o => o.v && !['kort-een', 'turn'].includes(o.v))
          .map(o => ({ v: o.v, label: `Opnieuw kiezen: ${o.label}` }))], k.terug)}
    </div>`}
    <!-- **Het label staat er alleen als er iets te onderscheiden valt.** Zijn
         eigen tekst zei het al: "alleen nodig als deze feature meer dan één
         keuze heeft". Bij één keuze is er niets om uit elkaar te houden en
         staat alles al in de beschrijving — dan is het een leeg vakje dat
         vraagt of je iets vergeet. Een waarde die er staat blijft wél in beeld,
         anders kun je hem niet meer weghalen.

         Op één na: bij een **vrije keuze** staat er verder niets. Geen soort,
         geen lijst, geen opbrengst — dan is het label het enige dat zegt wát
         de speler kiest, en zonder dat is de regel een leeg vakje met een
         aantal ervoor. -->
    ${(!sub && (_keuzeLijst().length > 1 || k.label || k.soort === 'vrij')) ? `
      <input class="dm-input dm-input-sm" data-keuze="${i}" data-veld="label" maxlength="60"
        value="${esc(k.label || '')}" placeholder="Label — om deze keuze van de andere te onderscheiden">` : ''}
  </div>`;
}

// Hoe een vorm heet als de DM er geen naam bij zet. Afgeleid uit wat hij laat
// kiezen, dus "1 Ability Score +2" — wat bij ASI precies de twee vormen zijn.
// Als placeholder, niet als waarde: hij hoort niet stilletjes opgeslagen te
// worden, want dan verandert hij niet meer mee als je de keuze bijstelt.
function _variantNaamHint(v) {
  const k = (v.keuze || [])[0];
  if (k?.soort) {
    const n = Number(k.aantal) || 1;
    return `${n} ${keuzeWoord(k.soort, n)}${k.geeft ? ` ${k.geeft}` : ''}`;
  }
  // **Een vorm die niets laat kiezen maar wél iets geeft, beschrijft zichzelf
  // uit die benefits.** Drow Magic heet zo in het boek, maar zet je er alleen
  // zijn drie spreuken op, dan staat er anders "Naam van de vorm" in een veld
  // dat al gevuld lijkt — en bij het opslaan heeft die vorm geen naam.
  const g = Array.isArray(v.geeft) ? v.geeft : [];
  if (g.length) return geeftTekst(g).slice(0, 60);
  return 'Naam van de vorm — bijv. Skill Versatility';
}


let _edit = null;    // { oud, soort, bron, sub, level, naam, desc, herkomst, img, keuze }
// Staat de volle tekenrij open? Per bewerkmoment, net als `_geeftOpen` —
// bij het volgende kaartje begin je weer dicht.
let _tagRijUit = false;

// Wat kun je hier maken? Twee heel verschillende dingen, en die zaten door
// elkaar: een **houder** (een class, een species) is een ding op zichzelf, een
// **feature** is een regel binnen zo'n houder. Het formulier vroeg altijd om
// een level en een beschrijving, ook als je een class wilde beginnen — en dat
// kon pas als je er meteen een feature bij verzon.
const _MAAKSELS = [
  { id: 'f-class',      label: 'Feature van een class',    houder: false, soort: 'class' },
  { id: 'f-subclass',   label: 'Feature van een subclass', houder: false, soort: 'subclass' },
  { id: 'f-species',    label: 'Trait van een species',    houder: false, soort: 'species' },
  { id: 'f-variant',    label: 'Trait van een variant',    houder: false, soort: 'variant' },
  { id: 'feat',         label: 'Feat',                     houder: false, soort: 'feat' },
  { id: 'boon',         label: 'Epic Boon',                houder: false, soort: 'boon' },
  { id: 'f-background', label: 'Onderdeel van een background', houder: false, soort: 'background' },
  { id: 'h-class',      label: 'Een nieuwe class',         houder: true,  soort: 'class' },
  { id: 'h-subclass',   label: 'Een nieuwe subclass',      houder: true,  soort: 'subclass' },
  { id: 'h-species',    label: 'Een nieuw species',        houder: true,  soort: 'species' },
  { id: 'h-variant',    label: 'Een variant van een species', houder: true, soort: 'variant' },
  { id: 'h-background', label: 'Een nieuwe background',    houder: true,  soort: 'background' },
  // **Iets dat in geen enkel boek staat dat wij meeleveren.** Een Blood Curse
  // die jij erbij verzint, een Eldritch Invocation uit een bron die we niet
  // kennen. Gevraagd met de vorm erbij: naam, waar het bij hoort, een level en
  // een eigen tekst — want wat jij schrijft is van jou. Hij komt in
  // `meta.klassekeuzes` te staan, naast de meegeleverde lijst.
  { id: 'keuzeoptie',   label: 'Verwijzing naar elders',   houder: false, soort: 'keuzeoptie' },
];
const _MAAKSEL = id => _MAAKSELS.find(m => m.id === id) || _MAAKSELS[0];

// Wat vraag je als naam? "Vlasbaards Greep" is een prima feature, maar een
// rare class.
const _NAAM_HINT = {
  'h-class': 'Bijv. Artificer', 'h-subclass': 'Bijv. Path of the Ashen Road',
  'h-species': 'Bijv. Leemlander', 'h-background': 'Bijv. Veerman',
  feat: 'Bijv. Sentinel', boon: 'Bijv. Epic Boon of Fortitude',
};

// Bij het maken van een class of subclass zeg je meteen hoe hij cast. De stand
// hangt aan `_edit`, want dit formulier tekent zichzelf steeds opnieuw.
function _castNieuwHtml(e, soort) {
  if (!_castData) return '';
  const klasse = soort === 'class' ? (e.naam || '').trim() : e.bron || '', sleutel = soort === 'class' ? 'class' : `sub:${klasse}`;
  if (e.castVoor !== sleutel) { e.castVoor = sleutel; e.cast = SC.begin(_castData, soort === 'class' ? '' : klasse, soort === 'class' ? '' : '?', _tweedeLaag(klasse)?.level || 3); }
  if (soort === 'class') e.cast.klasse = klasse;
  _castStand = e.cast;
  return `<details class="dm-uitklap vd-basis"${e.cast.geraakt ? ' open' : ''}><summary>${icon('sparkles')} Spellcasting</summary>
    <div class="dm-uitklap-body" id="sc-paneel">${SC.editorHtml(e.cast, _castData)}</div></details>`;
}

function _editorHtml() {
  const e = _edit;
  const maaksel = _MAAKSEL(e.maaksel);
  // Alleen een feat of Epic Boon heeft een soort, eisen en benefits.
  const toonKoppeling = e.soort === 'feat' || e.soort === 'boon';
  const houder  = maaksel.houder;
  const bronnen = _bronnenVanSoort(e.soort);
  const toonBron   = houder ? (maaksel.soort === 'subclass' || maaksel.soort === 'variant') : bronnen.length > 0;
  // Een keuzeoptie mág bij een subclass horen (Arcane Shots), maar hoeft niet.
  const toonSub    = !houder && (e.soort === 'subclass' || e.soort === 'variant' || e.soort === 'keuzeoptie');
  // Een houder zit niet op een level: die heeft er juist een hele reeks.
  // Bij een keuzeoptie is het level geen "wanneer krijg je hem" maar een
  // **prerequisite** ("vanaf 15"), en hij mag leeg blijven — de meeste Blood
  // Curses vragen niets. Vandaar dat het veld daar anders heet.
  const toonLevel  = !houder && (e.soort === 'class' || e.soort === 'subclass' || e.soort === 'species' || e.soort === 'variant' || e.soort === 'keuzeoptie');
  // Een feat hangt aan niemand: iedereen mag hem nemen. Juist daarom is "waar
  // sluit hij op aan" een eigen vraag — en het antwoord is er niet, want van 58
  // van de 67 feats hebben we geen tekst om het uit af te leiden. Dus vraagt de
  // app het: één keer invullen, en het geldt voor de hele campagne.
  const klassen = Object.keys(_bron?.prog?.classes || {});
  const subs = toonSub ? _subklassenVan(e.bron) : [];
  return `
    <div class="dm-feature-section" style="margin:0">
      <div class="dm-form-row">
        <label class="dm-form-label">Soort</label>
        <select class="dm-input" id="vd-soort" onchange="window.vaardigheden.veld('maaksel',this.value)">
          <optgroup label="Een regel binnen iets">
            ${_MAAKSELS.filter(m => !m.houder).map(m => `<option value="${m.id}"${e.maaksel === m.id ? ' selected' : ''}>${esc(m.label)}</option>`).join('')}
          </optgroup>
          <optgroup label="Iets nieuws beginnen">
            ${_MAAKSELS.filter(m => m.houder).map(m => `<option value="${m.id}"${e.maaksel === m.id ? ' selected' : ''}>${esc(m.label)}</option>`).join('')}
          </optgroup>
        </select>
      </div>
      ${toonBron ? `
      <!-- Zoekbaar invoerveld en geen keuzelijst: uit een lijst kun je alleen
           kiezen wat er al is, en dan kun je dus nooit een **eigen class**
           beginnen. Typ je een naam die er nog niet is, dan legt de server hem
           aan. Zelfde patroon als de entiteit-kiezers in de Meesterkamer. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-bron">${(e.soort === 'species' || e.soort === 'variant') ? 'Species'
          : e.soort === 'background' ? 'Background' : 'Class'}</label>
        <input class="dm-input" id="vd-bron" list="vd-bron-dl" autocomplete="off"
          value="${esc(e.bron || '')}" placeholder="Kies er een, of typ een nieuwe naam"
          onchange="window.vaardigheden.veld('bron',this.value)">
        <datalist id="vd-bron-dl">${bronnen.map(b => `<option value="${esc(b)}"></option>`).join('')}</datalist>
      </div>` : ''}
      ${toonSub ? `
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-sub">${e.soort === 'variant' ? (_tweedeLaag(e.bron)?.label || 'Variant') : 'Subclass'}</label>
        <input class="dm-input" id="vd-sub" list="vd-sub-dl" autocomplete="off"
          value="${esc(e.sub || '')}" placeholder="${e.soort === 'keuzeoptie' ? 'Leeg: van de class zelf' : 'Kies er een, of typ een nieuwe naam'}"
          onchange="window.vaardigheden.veld('sub',this.value)">
        <datalist id="vd-sub-dl">${subs.map(b => `<option value="${esc(b)}"></option>`).join('')}</datalist>
      </div>` : ''}
      ${toonLevel ? `
      <div class="dm-form-row">
        <label class="dm-form-label">${e.soort === 'keuzeoptie' ? 'Vanaf level' : 'Level'}</label>
        <select class="dm-input" id="vd-level">
          ${e.soort === 'keuzeoptie' ? `<option value="0"${!Number(e.level) ? ' selected' : ''}>geen eis</option>` : ''}
          ${Array.from({ length: 20 }, (_, i) => i + 1).map(i => `<option value="${i}"${Number(e.level) === i ? ' selected' : ''}>${i}</option>`).join('')}
        </select>
      </div>` : ''}
      ${e.soort === 'keuzeoptie' ? `
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-keuze-bij">Hoort bij</label>
        <input class="dm-input" id="vd-keuze-bij" list="vd-keuze-bij-dl" autocomplete="off"
          placeholder="de feature die je laat kiezen, bijv. Blood Maledict"
          value="${esc(e.bijFeature || '')}">
        <datalist id="vd-keuze-bij-dl">${
          (_all || []).filter(x => x.bron === e.bron && (e.sub ? x.soort === 'subclass' && x.sub === e.sub : x.soort === 'class'))
            .map(x => `<option value="${esc(x.naam)}"></option>`).join('')}</datalist>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-keuze-label">Naam van de lijst</label>
        <input class="dm-input" id="vd-keuze-label" maxlength="60" list="vd-keuze-label-dl" autocomplete="off"
          placeholder="Blood Curses — dit wordt de kop boven hun rij"
          value="${esc(e.keuzeLabel || '')}">
        <datalist id="vd-keuze-label-dl">${_klassekeuzesVan(e.bron, e.sub || '')
          .map(l => `<option value="${esc(l.label)}"></option>`).join('')}</datalist>
      </div>` : ''}
      <div class="dm-form-row">
        <label class="dm-form-label">Naam</label>
        <input class="dm-input" id="vd-naam" value="${esc(e.naam || '')}"
          placeholder="${esc(_NAAM_HINT[maaksel.id] || 'Bijv. Vlasbaards Greep')}">
      </div>
      ${houder ? `
      <!-- Dezelfde regel als in het bewerkvenster: een houder draagt onder zijn
           soort één regel van zichzelf. Die stond daar wel en hier niet, dus
           moest je een nieuwe subclass eerst aanmaken en daarna nog eens openen
           om hem te geven — terwijl je op dat moment precies weet wat er staan
           moet. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-onder">Ondertitel</label>
        <input class="dm-input" id="vd-onder" maxlength="120" value="${esc(e.ondertitel || '')}"
          placeholder="Eén regel onder de soort — bijv. &quot;Woede als wapen&quot;">
      </div>` : ''}
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-herkomst">Herkomst</label>
        <select class="dm-input" id="vd-herkomst" onchange="window.vaardigheden.veld('herkomst',this.value)"
          title="Wat je later met een andere campagne mag delen: zelf verzonnen mag mee, overgenomen materiaal niet.">
          ${HERKOMST.map(h => `<option value="${esc(h.value)}"${(e.herkomst || '') === h.value ? ' selected' : ''}>${esc(h.label)}</option>`).join('')}
        </select>
      </div>
      <!-- Wáár het vandaan komt, in woorden. De keuzelijst hierboven zegt
           alleen óf het overgenomen is; bij "ja" wil je weten waaruit, anders
           is over een jaar niet meer na te gaan wat er gedeeld mag worden. -->
      <!-- Het heette hier "Waaruit?" en in het bewerkvenster "Uit welk boek?",
           terwijl het hetzelfde veld is: nu overal die tweede naam. Wát het
           vraagt blijft hetzelfde — zelf verzonnen heeft geen boek, dus dan
           staat de vraag er niet.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${_edit.herkomst !== 'zelfbedacht' ? `
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-bronnaam">Uit welk boek?</label>
        <!-- Dit toont bronTekst en niet bron: dat laatste is de class of het
             species waar dit onder hangt. Het veld stond dus altijd op
             "Barbarian" in plaats van op het boek, en het lezen van het
             formulier schreef dat daarna terug — elke overgenomen feature
             kreeg zo zijn eigen class als vindplaats.
             (Geen backticks in commentaar hierbinnen: template literal.) -->
        <input class="dm-input" id="vd-bronnaam" maxlength="120" value="${esc(e.bronTekst || '')}"
          list="vd-boeken-feature" autocomplete="off"
          placeholder="Bijv. Xanathar's Guide to Everything">
        ${_boekenLijstHtml('vd-boeken-feature')}
      </div>` : ''}
      <div class="dm-form-row">
        <label class="dm-form-label">Beschrijving</label>
        ${window._fmtToolbarHtml?.('vd-desc', { tabel: true }) ?? ''}
        <textarea class="dm-input" id="vd-desc" rows="${houder ? 6 : 9}" onkeydown="window._fmtKey(event)"
          placeholder="${houder ? 'Wat is dit? Dit staat bovenaan het kaartje, vóór de features.' : 'Wat doet het? Een lege regel begint een nieuwe alinea.'}">${esc(e.desc || '')}</textarea>
      </div>
      <!-- Dezelfde kerngegevens als in het bewerkvenster. Ze stonden daar
           alleen, dus een nieuwe class of een nieuw species moest je eerst
           aanmaken en daarna nog eens openen om te zeggen wat hij is —
           terwijl je het op dit moment precies weet.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${houder && maaksel.soort === 'class'   ? _basisVeldenHtml(e.naam || '', e.basis || null) : ''}
      ${houder && maaksel.soort === 'class'   ? _mcVeldenHtml(e.naam || '', e.multiclass || null) : ''}
      ${houder && (maaksel.soort === 'class' || maaksel.soort === 'subclass') ? _castNieuwHtml(e, maaksel.soort) : ''}
      ${houder && maaksel.soort === 'species' ? _volkBasisVeldenHtml(e.naam || '', e.basis || null) : ''}
      ${houder && maaksel.soort === 'background' ? _bgVeldenHtml(e.naam || '') : ''}

      <!-- De drie grijze alinea's die hier stonden (wat "Sluit aan op" doet,
           dat een armor training zichzelf uitrekent, en hoe "Geeft spreuk"
           gelezen wordt) zijn naar het boekje verhuisd. Uitleg hoort in de
           hulptekst, niet onder een veld.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${toonKoppeling ? `
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-categorie">Soort feat</label>
        <select class="dm-input" id="vd-categorie">
          <option value="">—</option>
          ${_FEAT_SOORTEN.map(k => `<option value="${esc(k)}"${e.categorie === k ? ' selected' : ''}>${esc(_featSoortLabel(k))}</option>`).join('')}
        </select>
      </div>
      <!-- **Ja of nee, meer standen zijn er niet.** Hier stond ook een derde,
           een derde die de tekst volgde — maar wát de tekst zegt is geen antwoord op de
           vraag of deze feat herhaalbaar is; het is hoogstens de manier waarop
           de app het raadt als niemand het invulde. Die afleiding blijft (ze
           vult de stand voor), maar in het formulier kies je gewoon.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-herhaalbaar">Herhaalbaar</label>
        <select class="dm-input" id="vd-herhaalbaar">
          <option value="nee"${isHerhaalbaar(e) ? '' : ' selected'}>Nee</option>
          <option value="ja"${isHerhaalbaar(e) ? ' selected' : ''}>Ja</option>
        </select>
      </div>
      <!-- Het losse veld Prerequisite Level is hier weg: Level is nu een soort
           in de regels hierboven, en twee plekken om hetzelfde te zeggen lopen
           vroeg of laat uit elkaar. Het veld blijft wel in de data bestaan (de
           penning op de tegel en oudere campagnes lezen het) en wordt bij het
           opslaan uit de levelregel afgeleid. -->
      <!-- "Sluit aan op" is hier weg. Veertien vinkjes met klasse-iconen,
           en wat ze zeiden was een verkapte eis: een feat die "bij de
           Fighter hoort" hoort daar omdat hij iets vraagt wat een Fighter
           heeft. Dat staat nu als eis, waar het thuishoort, en wordt
           vandaar afgeleid — "Via de eis" op het kaartje. -->
      ` : ''}
      <!-- **Buiten het feat-blok**, want een class feature en een species
           trait geven net zo goed iets: proficiencies, een snelheid, een
           keuze. Het stond achter dezelfde voorwaarde als *Soort feat* en
           *Herhaalbaar*, en die twee zijn wél alleen van een feat. Een houder
           (een hele class, een heel species) heeft geen benefits — die hangen
           aan zijn regels.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <!-- **Wat het kost geldt voor elke feature.** Rage kost een Bonus
           Action, Second Wind ook, Deflect Attacks een Reaction — dat is
           geen feat-vraag. Deze rij stond achter dezelfde voorwaarde als
           *Soort feat* en *Herhaalbaar*, en viel daardoor weg bij een class
           feature; zo werd het ook gemeld. Zelfde verhuizing als het
           benefitblok eronder.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${!houder ? _actieVelden(e) : ''}
      <!-- **Een feature die elk level iets laat wisselen.** Replicate Magic
           Item geeft niets nieuws maar zegt "whenever you gain an Artificer
           level, you can replace one of the items". Dat hangt aan geen enkel
           level en aan geen enkele benefit, dus het is geen veld op een regel
           maar een eigenschap van de feature zelf.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <!-- **Hier stond *Elk level*.** Een vinkje waarmee de DM een feature bij
           elke level-up onder de aandacht liet brengen. Dat is sinds de
           spelerslaag niet meer van hem: een speler zet op zijn eigen kaart
           een herinnering met het moment *bij een nieuw level*, en dan geldt
           hij voor hém en niet voor iedereen die die class speelt.
           Het veld blijft in de data en in de route — wat er staat blijft
           werken — alleen is het hier niet meer te zetten.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      ${!houder ? _featTabsHtml(e, toonKoppeling) : ''}
      ${houder && (maaksel.soort === 'subclass' || maaksel.soort === 'variant') ? `
      <!-- Dezelfde vraag als in het bewerkvenster, en om dezelfde reden: vink
           je er twee aan om ze te vergelijken, dan lopen hun features door
           elkaar in de lijst eronder en zegt de kleur welke regel van wie is.
           Hij stond daar alleen, dus moest je een subclass eerst aanmaken en
           hem daarna nog eens openen — terwijl je het op dit moment weet.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="vd-kleur">Kleur</label>
        <div class="vd-kleurrij">
          <input type="color" class="vd-kleurveld" id="vd-kleur" value="${esc(e.kleur || '#5a2e8a')}">
          <span class="dm-hint" style="margin:0">Kleurt zijn kaartje, zijn rij in de kolom en zijn features.</span>
        </div>
      </div>` : ''}
      <div class="dm-form-row" style="flex-direction:column;align-items:stretch;gap:6px">
        <label class="dm-form-label">Afbeelding</label>
        ${!e.img && !houder ? (() => {
          // Wat hij nú laat zien, geërfd van waar hij onder hangt. Zonder deze
          // regel lijkt "geen afbeelding" te betekenen dat het kaartje leeg is.
          const g = _beeldVan({ soort: e.soort, bron: e.bron, sub: e.sub });
          return g ? `<p class="dm-hint" style="margin:0">Laat nu de afbeelding van <strong>${esc(g.geerfd || 'zijn class')}</strong> zien.
            Kies er hier een om dat voor dit kaartje te overrulen.</p>` : '';
        })() : ''}
        <div class="vaardig-img-rij">
          <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.vaardigheden.kiesAfbeelding()">${icon('image')} ${e.img ? 'Andere kiezen' : 'Kiezen of uploaden'}</button>
          ${e.img ? `<button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.vaardigheden.wisAfbeelding()">${icon('x')} Weghalen</button>` : ''}
        </div>
        ${e.img ? `<!-- Dezelfde kiezer als op een kaartje, in het spreukdetail en
             bij de aktebanner: één plek waar het focuspunt gekozen wordt
             (window._fpBlokHtml). De preview toont de echte uitsnede. -->
          ${window._fpBlokHtml?.({
            src: `/api/files/${esc(e.img)}`,
            value: e.imgFocus || '50% 50%',
            previews: [{ cls: 'fp-prev--tegel', label: 'Kaartje' }],
          }) ?? ''}` : ''}
      </div>
    </div>
    <div class="dm-feature-row" style="justify-content:flex-end">
      ${e.oud ? `<button class="dm-btn dm-btn-danger" onclick="window.vaardigheden.verwijder()">${icon('trash')} Verwijderen</button>` : ''}
      <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">Annuleren</button>
      <button class="dm-btn dm-btn-primary" onclick="window.vaardigheden.bewaar()">${icon('save')} Opslaan</button>
    </div>`;
}

// Wat er in het tekstvak komt te staan. De SRD-teksten dragen de opmaak van de
// bron-pdf mee: afbreekstreepjes ("Blud- geoning") en een inspringing aan het
// begin van elke alinea. In de weergave worden die weggepoetst, maar in de
// bewerkstand kijk je naar de rauwe tekst — en wat je daar ziet, sla je ook zo
// weer op. Dus poetsen we hier, bij het inladen.
function _schoonVoorEditor(tekst) {
  return _schoonTekst(tekst)
    .split('\n')
    .map(r => r.replace(/^[ \t]+/, ''))
    .join('\n')
    .trim();
}

async function _bewaarOpties(opties) {
  const r = await api.put('/meta/klassekeuzes', { opties });
  // De lijst komt uit `window.app.state.meta`; zonder deze regel staat het
  // kaartje er pas na een herladen.
  if (window.app?.state?.meta) window.app.state.meta.klassekeuzes = r.opties || [];
  window.app.closeModal();
  _all = null;
  await _load();
  _bandHerteken(); _refreshFilterBar(); _paint();
}

function _editorOpen(it) {
  // Een background is in deze lijst één kaartje met zijn onderdelen eronder;
  // dat bewerk je niet als één tekst. (De onderdelen zelf staan in de
  // progressie-editor.)
  if (it?.bg) { alert('Een background bewerk je in de progressie-editor — dit kaartje is de samenvatting van zijn onderdelen.'); return; }
  // De drie beeldstanden horen bij één bewerkmoment, niet bij de editor. Zonder
  // dit stond bij het volgende kaartje rij 2 open omdat je hem hier opende.
  _geeftOpen.clear(); _mitsOpen.clear(); _spreukExtraOpen.clear(); _tagRijUit = false;
  const eersteKlasse = Object.keys(_bron?.prog?.classes || {})[0] || '';
  _edit = it
    ? { oud: { soort: it.soort, bron: it.bron, sub: it.sub, level: it.level, naam: it.naam },
        soort: it.soort, bron: it.bron, sub: it.sub || '', level: it.level || 1,
        naam: it.naam, desc: _schoonVoorEditor(it.desc || ''), herkomst: it.herkomst || '',
        bronTekst: it.bronTekst || '', img: it.img || '', imgFocus: it.imgFocus || '',
        // Een wegwijzer uit `features-elders.json` staat niet in de campagne;
        // `verwijder()` leest dit om te kunnen zeggen waaróm dat niet gaat in
        // plaats van op een 404 te stranden.
        ...(it.elders ? { elders: true } : {}),
        sluitAan: Array.isArray(it.sluitAan) ? [...it.sluitAan] : [], vereist: it.vereist || '',
        categorie: it.categorie || '', vereistLevel: it.vereistLevel || 0,
        // Een diepe kopie: de regels worden in de editor bijgewerkt, en zonder
        // kopie verander je het item in de lijst terwijl je nog niet opsloeg.
        eisen: Array.isArray(it.eisen) ? JSON.parse(JSON.stringify(it.eisen)) : [],
        geeft: Array.isArray(it.geeft) ? JSON.parse(JSON.stringify(it.geeft)) : [],
        geeftSpreuk: Array.isArray(it.geeftSpreuk) ? [...it.geeftSpreuk] : [],
        // Altijd als lijst in de editor; bij het opslaan wordt één blok weer
        // een object, zodat het bestand er onveranderd uitziet.
        keuze: it.keuze ? JSON.parse(JSON.stringify(Array.isArray(it.keuze) ? it.keuze : [it.keuze])) : [],
        // **Wat het formulier terugstuurt, hoort hier gezaaid te worden.** Deze
        // twee ontbraken, en dat is geen schoonheidsfout: het venster toont dan
        // een leeg vinkje en een afgeleide actierij, en `bewaar()` leest het
        // formulier — dus stuurt het `null` en gooit de route wég wat er stond.
        // Je ziet precies wat de DM meldde: "ik heb het opgeslagen en het vinkje
        // staat weer uit". Gemeten op 7 dec 2026: 1 feature met `elkLevel` en
        // **102** met een eigen actierij; die laatste vielen bij de volgende
        // bewerking terug op wat de app uit de tekst leest, inclusief het
        // verlies van *welke* action het is (Magic, Help).
        //
        // Beide met een voorwaardelijke spread en niet met een lege waarde: een
        // **ontbrekende** `acties` betekent "volg de tekst" en een lege lijst
        // betekent "deze kost niets". Dat zijn twee dingen.
        ...(Array.isArray(it.acties) ? { acties: JSON.parse(JSON.stringify(it.acties)) } : {}),
        // **De derde plek.** Een veld toevoegen is het formulier, de route, en
        // de lezer die het formulier vult — vergeet je deze, dan staat de rij
        // leeg bij het openen en wist de eerste opslagbeurt wat er stond.
        tags: tagsVan(it),
        ...(it.elkLevel ? { elkLevel: true } : {}) }
    : { oud: null, maaksel: 'feat', soort: 'feat', bron: 'Feats', sub: '', level: 1, naam: '', desc: '', herkomst: 'zelfbedacht', bron_: '', img: '', imgFocus: '',
        sluitAan: [], vereist: '', geeftSpreuk: [], categorie: '', vereistLevel: 0, tags: [],
        eisen: [], geeft: [], keuze: [] };
  // Bij bewerken weten we welk soort het is; dat is altijd een regel binnen
  // iets, nooit een houder.
  if (it) _edit.maaksel = { class: 'f-class', subclass: 'f-subclass', species: 'f-species',
    feat: 'feat', boon: 'boon', background: 'f-background' }[it.soort] || 'f-class';
  // De kiezer bewaart hier niet meteen (dat doet het spreukdetail); de waarde
  // gaat mee met het formulier. Haak dus leegmaken, anders schrijft een eerder
  // geopend venster mee.
  window._fpOnChange = null;
  // Een featurekaartje neemt de vindplaats van zijn moeder over. Dat gebeurde
  // alleen als je in de editor van class of subclass wisselde; opende je een
  // kaartje dat er al stond, dan bleef "Waaruit?" leeg terwijl het boek bij de
  // subclass erboven gewoon bekend is.
  if (it) _volgHerkomst({ alleenLeeg: true });
  window.app.openModal(it ? `${it.naam} bewerken` : 'Iets toevoegen aan de naslag', '', _editorHtml(),
    'hulp_heldenboek_editor');
}

// Wat er in de velden staat, terug in _edit — nodig zodra het venster
// zichzelf opnieuw tekent (van soort wisselen wisselt de velden).
// De herkomst en het boek van de houder waar je iets onder hangt. Alleen voor
// een feature (een houder heeft zijn eigen antwoord), en alleen als die houder
// het zelf weet — anders blijft staan wat je al koos.
function _volgHerkomst({ alleenLeeg = false } = {}) {
  if (_MAAKSEL(_edit.maaksel).houder) return;
  const h = (_edit.soort === 'subclass' || _edit.soort === 'variant') ? _houderVan(_edit.soort, _edit.sub, _edit.bron)
    : (_edit.soort === 'class' || _edit.soort === 'species') ? _houderVan(_edit.soort, _edit.bron)
    : null;
  if (!h) return;
  // Bij het **openen** van een bestaand kaartje vullen we alleen de gaten: wat
  // de DM daar zelf neerzette is een afwijking van zijn moeder, en die mag een
  // bewerkronde niet stilzwijgend rechttrekken. Wisselt hij van class of
  // subclass, dan is het wél een nieuwe moeder en wint die.
  if (h.herkomst && !(alleenLeeg && _edit.herkomst)) _edit.herkomst = h.herkomst;
  if (h.boek && !(alleenLeeg && _edit.bronTekst)) _edit.bronTekst = h.boek;
}

function _editorLees() {
  const v = id => document.getElementById(id)?.value;
  // Het naslagvenster heeft eigen veld-ids; zonder deze regel was wat je net
  // typte weg zodra je een teken aantikte (dat hertekent het venster).
  if (v('cond-desc') !== undefined) _edit.desc = v('cond-desc');
  if (v('vd-keuze-bij') !== undefined) _edit.bijFeature = v('vd-keuze-bij');
  if (v('vd-keuze-label') !== undefined) _edit.keuzeLabel = v('vd-keuze-label');
  if (v('vd-naam') !== undefined) _edit.naam = v('vd-naam');
  if (v('vd-desc') !== undefined) _edit.desc = v('vd-desc');
  if (v('vd-herkomst') !== undefined) _edit.herkomst = v('vd-herkomst');
  if (v('vd-onder') !== undefined) _edit.ondertitel = v('vd-onder');
  if (v('vd-level') !== undefined) _edit.level = Number(v('vd-level')) || 1;
  if (v('vd-sub') !== undefined) _edit.sub = v('vd-sub');
  if (v('vd-bron') !== undefined) _edit.bron = v('vd-bron');
  if (v('vd-vereist') !== undefined) _edit.vereist = v('vd-vereist');
  // De eisregels staan niet in losse velden met een vaste id maar in een
  // lijst die de knoppen bijhouden; hier hoeft dus niets gelezen te worden.
  if (v('vd-categorie') !== undefined) _edit.categorie = v('vd-categorie');
  // Twee standen, dus altijd een expliciete waarde. De afleiding uit de tekst
  // vulde hem voor; wat je hier laat staan is vanaf nu je eigen keuze.
  if (v('vd-herhaalbaar') !== undefined) _edit.herhaalbaar = v('vd-herhaalbaar') === 'ja';
  const elk = document.getElementById('vd-elklevel');
  if (elk) { if (elk.checked) _edit.elkLevel = true; else delete _edit.elkLevel; }
  // Het level komt uit de regels; zie de toelichting bij het formulier.
  _edit.vereistLevel = eisenUit({ eisen: _eisLijst() }).level || 0;
  if (v('vd-bronnaam') !== undefined) _edit.bronTekst = v('vd-bronnaam');
  if (v('vd-kleur') !== undefined) _edit.kleur = v('vd-kleur');
  // De kerngegevens horen bij de rest van het formulier: het venster tekent
  // zichzelf opnieuw zodra je van soort wisselt, en zonder deze regel was wat
  // je net intikte dan weg.
  const basis = _basisUitFormulier();
  if (basis) _edit.basis = basis;
  const mc = _mcUitFormulier();
  if (mc !== undefined) { if (mc) _edit.multiclass = mc; else delete _edit.multiclass; }
  const onderdelen = _bgUitFormulier();
  if (onderdelen) _edit.onderdelen = onderdelen;
  // `geeftSpreuk` wordt niet uit een tekstvak gelezen: de chips erboven zijn
  // de stand, en `spreukErbij`/`spreukEraf` houden `_edit` bij. Het veld
  // `vd-geeft` is alleen de zoekingang en hoort hier dus niet thuis.
  // De keuzeblokken: alles uit de DOM, niet uit losse handlers. Zo kan er niets
  // verdwijnen omdat een `change` net niet gevuurd had.
  // Alleen de bovenste laag: de rijen bínnen een vorm worden door
  // `_keuzeUitDom` meegelezen als onderdeel van die vorm.
  const rijen = document.querySelectorAll('#m-body .vd-keuze-rij:not(.vd-keuze-rij--sub)');
  if (rijen.length) {
    const was = _keuzeLijst();
    _edit.keuze = [...rijen].map((rij, i) => _keuzeUitDom(rij, i, was[i] || {}));
  }
  // **Hier stond een tak die `_edit.keuze` leegde** zodra er geen keuzerijen in
  // de DOM stonden. Dat moest zolang die rijen getekend wérden, want dan
  // betekende hun afwezigheid "alles weggehaald". Sinds de Options uit de
  // editor zijn (20 dec 2026) worden ze nooit meer getekend, en zou diezelfde
  // tak bij élke bewerking stilzwijgend de Options van ASI en Epic Boon wissen
  // — precies wat achter de schermen gekoppeld moet blijven. Weg dus.
  // De focuskiezer staat buiten de gewone velden; zijn waarde leest hij zelf uit.
  const fp = window._fpWaarde?.();
  if (fp && document.querySelector('#m-body .fp-blok')) _edit.imgFocus = fp;
}

function _editorHerteken() {
  // Het gedeelde venster vult `#m-body`; de minimale hoogte die openModal
  // vastzet blijft staan, dus het venster springt niet bij het wisselen.
  const body = document.getElementById('m-body');
  if (!body) return;
  // **Twee vensters delen deze knoppen.** De tekenrij en de actievinkjes
  // staan zowel in de feature-editor als in het naslagvenster; zonder deze
  // tak tekende een klik daar de féature-editor over het naslagvenster heen.
  body.innerHTML = _edit?.naslag ? _naslagBodyHtml() : _editorHtml();
}

// Escape sluit een opengeslagen kaartje — zelfde afspraak als bij de spreuken
// en het bestiarium. Staat er een venster open, dan is dat aan de beurt.
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape' || !_openKaart) return;
  if (document.querySelector('#modal-overlay.active')) return;
  window.vaardigheden.tegelDicht();
});

// **De tekenkiezer sluit als je ernaast klikt.** Een `<details>` doet dat niet
// uit zichzelf: hij blijft openstaan tot je zijn eigen kopje weer aanraakt, en
// dan hangt er een paneel van vijfendertig regels over het raster waar je
// doorheen wilt klikken. Zo werd het ook gemeld.
//
// Eén luisteraar op het document, niet één per hertekening — de balk en de
// kolom worden bij elk vinkje opnieuw getekend, en dan zou hij zich opstapelen.
// `capture` staat uit: een klik op een vinkje binnen het paneel mag zijn eigen
// handler eerst doen, en die valt hieronder vanzelf af (hij zit erin).
document.addEventListener('click', (ev) => {
  const open = document.querySelector('.vaardig-tekens[open]');
  if (!open || open.contains(ev.target)) return;
  open.open = false;          // de `ontoggle` hierboven meldt de stand terug
});
// En Escape sluit hem ook, zoals elk ander paneel in de app.
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape') return;
  const open = document.querySelector('.vaardig-tekens[open]');
  if (open) { open.open = false; ev.stopPropagation(); }
});

// **Het naslagvenster tekent zichzelf opnieuw.** Het droeg eerst één keer zijn
// HTML aan `openModal` en kon daarna niet meer hertekenen — en dat moet wél,
// want de tekenrij en de actievinkjes werken met knoppen die de stand
// veranderen. `_naslagStand` houdt wat het venster nodig heeft; `_edit` draagt
// de tekens en de kost, zodat `_actieVelden()` en zijn handlers hier
// ongewijzigd werken. Zo staat er één blok *Icoon* in de app en niet twee.
let _naslagStand = null;
let _naslagKop = '';

function _naslagBodyHtml() {
  const st = _naslagStand;
  if (!st) return '';
  const { soort, it, cond, bak, groepen, eigen, uitBoek, isCond, plaat, sl } = st;
  return `
      ${uitBoek ? `<p class="dm-hint">${esc(it.naam)} komt uit het boek. Wat je hier invult komt daar
        overheen — op dit kaartje, in de tooltip op een token en op het spelerstabblad. Leeg laten
        betekent: hou wat de app meebrengt.</p>` : ''}
      ${isCond ? `
      <div class="dm-form-row">
        <label class="dm-form-label" for="cond-label">Naam</label>
        <input class="dm-input" id="cond-label" maxlength="60" value="${esc(cond?.label || (uitBoek ? '' : it?.naam || ''))}"
          placeholder="${uitBoek ? esc(it.naam) : 'Zoals hij op een token staat'}">
      </div>
      ${eigen || !it ? `<div class="dm-form-row">
        <label class="dm-form-label" for="cond-groep">Soort</label>
        <select class="dm-input" id="cond-groep">
          ${groepen.map(([v, l]) => `<option value="${v}"${(cond?.groep || 'conditie') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}
        </select>
      </div>` : ''}
      <div class="dm-form-row">
        <label class="dm-form-label">Icoon</label>
        <!-- **Je kiest een teken, geen woord.** Dit was een invoerveld met een
             datalist: je moest "shield-half" typen of uit een lijst namen
             kiezen zonder te zien wat eruit kwam. Elders in de app staat
             daarvoor al een rij knoppen met de tekening erop — het icoonveld
             op een kaartje, zie _kaartIcoonKies in render-campagne.js.
             Dezelfde rij, dezelfde klasse, dezelfde knop. -->
        <!-- **Dicht, met het gekozen teken erop.** Veertig knoppen in twee
             rijen vulden het halve venster, en bij een licht verschil tussen
             aan en uit zag je bovendien niet wélke je had. Nu is het een
             uitklapper: dicht staat jouw teken er groot op, open staat de rij.
             (Geen backticks in commentaar hierbinnen: template literal.) -->
        <details class="cond-icoonkiezer">
          <summary>
            <span class="cond-icoon-nu">${icon(cond?.icoon || (uitBoek ? (it?.icoon || 'x') : 'sparkle'))}</span>
            <span class="cond-icoon-woord">${esc(cond?.icoon || (uitBoek ? 'uit het boek' : 'sparkle'))}</span>
          </summary>
          <div class="kaart-icoon-picker">
            <input type="hidden" id="cond-icoon" value="${esc(cond?.icoon || (uitBoek ? '' : 'sparkle'))}">
            ${uitBoek ? `<button type="button" class="kaart-icoon-btn${!cond?.icoon ? ' kaart-icoon-btn--actief' : ''}"
              title="Hou het teken uit het boek${it?.icoon ? ` (${esc(it.icoon)})` : ''}"
              onclick="window.vaardigheden.condIcoon('',this)">${icon('x')}</button>` : ''}
            ${_COND_ICOONKEUZE.map(n => `
              <button type="button" class="kaart-icoon-btn${(cond?.icoon || (uitBoek ? '' : 'sparkle')) === n ? ' kaart-icoon-btn--actief' : ''}"
                title="${esc(n)}" onclick="window.vaardigheden.condIcoon('${escA(n)}',this)">${icon(n)}</button>`).join('')}
          </div>
        </details>
      </div>` : ''}
      <div class="dm-form-row">
        <label class="dm-form-label" for="cond-desc">Beschrijving</label>
        <!-- **Dezelfde opmaakbalk als elk ander tekstveld in de app**: vet,
             cursief, Ctrl+B en het oogje dat het veld omklapt naar de
             getoonde tekst. Hij ontbrak hier als enige, en dat viel op zodra
             er echte beschrijvingen in dit venster getypt werden.
             (Geen backticks in commentaar hierbinnen: template literal.) -->
        ${window._fmtToolbarHtml?.('cond-desc') || ''}
        <textarea class="dm-input" id="cond-desc" rows="6"
          onkeydown="window._fmtKey?.(event,'cond-desc')"
          placeholder="${isCond ? 'Wat het met je doet. Dit staat op het kaartje en in de tooltip op een token.'
            : 'Wat jij hierover kwijt wil — een aantekening bij dit kaartje.'}">${esc(_edit?.desc ?? (isCond ? (cond?.desc || '') : (bak.tekst || '')))}</textarea>
      </div>
      <!-- **En dezelfde tekens als bij een class feature**, gevraagd en
           terecht: een Blood Curse kost een Bonus Action en geeft Advantage of
           Disadvantage, precies wat die rij zegt. Het is letterlijk hetzelfde
           blok, dus er staat niet een tweede versie die uit de pas gaat lopen.
           (Geen backticks in commentaar hierbinnen: die sluiten de template
           literal. Dit ging hier meteen weer mis — de tiende keer.) -->
      ${_actieVelden(_edit || {})}
      ${it ? `
      <div class="dm-form-row">
        <label class="dm-form-label">Afbeelding</label>
        <div class="spreuk-dm-knoppen">
          <button class="dm-btn dm-btn-ghost" onclick="window.vaardigheden.naslagBeeld(${sl})">
            ${icon('image')} ${plaat ? 'Andere afbeelding' : 'Afbeelding kiezen of uploaden'}</button>
          ${plaat ? `<button class="dm-btn dm-btn-ghost" onclick="window.vaardigheden.naslagBeeldWeg(${sl})">
            ${icon('trash')} Weghalen</button>` : ''}
        </div>
        ${plaat ? `<details class="spreuk-focus-blok">
          <summary>${icon('image')} Focuspunt bijstellen</summary>
          <div class="spreuk-focus-body">${window._fpBlokHtml?.({
            src: `/api/files/${esc(plaat)}`, value: it.imgFocus || bak.focus || '50% 50%',
            previews: [{ cls: 'fp-prev--tegel', label: 'Kaartje' }],
          }) || ''}</div>
        </details>` : ''}
      </div>` : ''}
      <div class="dm-feature-row" style="justify-content:flex-end">
        ${eigen ? `<button class="dm-btn dm-btn-danger"
          onclick="window.vaardigheden.conditieWeg('${escA(it.condId)}')">${icon('trash')} Verwijderen</button>` : ''}
        ${it?.eigenKeuze ? `<button class="dm-btn dm-btn-danger"
          onclick="window.vaardigheden.optieWeg('${escArg(it.key)}')">${icon('trash')} Verwijderen</button>` : ''}
        ${uitBoek && cond ? `<button class="dm-btn dm-btn-ghost"
          onclick="window.vaardigheden.conditieTerug('${escA(it.condId)}')">${icon('refresh-cw')} Terug naar het boek</button>` : ''}
        <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">Annuleren</button>
        <button class="dm-btn dm-btn-primary"
          onclick="window.vaardigheden._naslagBewaar('${escA(soort)}',${it ? `'${escA(_bakNaam(it))}'` : "''"},${
            it?.condId ? `'${escA(it.condId)}'` : 'null'})">${icon('save')} Opslaan</button>
      </div>`;
}

// **Vegen tussen de bladen van een open kaartje.** Op een telefoon zijn de
// bolletjes onderaan klein, en links/rechts vegen is daar het gebaar dat je
// verwacht — zo werd het ook gevraagd. Hergebruikt `window._veegNavigatie`,
// dat al weet wat het níét moet doen: een gebaar dat begint in iets dat zelf
// horizontaal schuift of in een invoerveld hoort daar en niet hier.
//
// **Zonder pijltjestoetsen** (`toetsen: false`): die zijn in het Heldenboek al
// van het bladeren door kaartjes, en twee betekenissen voor één toets is er
// één te veel. Zelfde keuze als in het spreukenboek en het beurtscherm.
//
// De binding gaat er bij elke hertekening af (de tegel wordt opnieuw
// opgebouwd), dus hij wordt opnieuw gelegd na elk blad — anders stapelen de
// luisteraars zich op, de fout die het hulpvenster ooit drie stappen per
// pijltje liet nemen.
let _veegAf = null;
function _veegBinden(el, key, aantal) {
  _veegAf?.();
  _veegAf = null;
  if (!el || aantal < 2) return;
  const stap = (d) => {
    const nu = _kaartBlad[key] || 0;
    window.vaardigheden.naar(key, (nu + d + aantal) % aantal);
  };
  _veegAf = window._veegNavigatie?.(el, {
    vorige: () => stap(-1), volgende: () => stap(1), toetsen: false,
  }) || null;
}

// ── Publieke API ──────────────────────────────────────────────────
window.vaardigheden = {
  open: _open,
  // ── Een kaartje dat opengaat waar het staat ──────────────────────────────
  // Eén klik vouwt hem open (2×2, met bladen); nog een klik bladert door, net
  // als in het archief. De vergrootknop opent pas het hele venster.
  tegel(key) {
    const it = (_all || []).find(x => x.key === key);
    if (!it) return;
    if (_openKaart !== key) {
      const vorige = _openKaart;
      _openKaart = key;
      // Zoek je iets, dan opent hij op de bladzijde waar dat woord staat —
      // anders kijk je naar een portret terwijl je naar een zin zocht.
      const q = window._normSearch?.(_filters.q || '') || '';
      const bladen = _kaartBladen(it);
      const i = q ? bladen.findIndex(b => b.tekst && window._normSearch(b.tekst).includes(q)) : -1;
      _kaartBlad[key] = i > 0 ? i : 0;
      _hertekenRaster([vorige, key]);
      setTimeout(() => {
        const el = document.querySelector(`#vaardig-grid .tegel[data-sleutel="${CSS.escape(key)}"]`);
        el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        _veegBinden(el, key, bladen.length);
      }, 360);
      return;
    }
    const n = _kaartBladen(it).length;
    this.naar(key, ((_kaartBlad[key] || 0) + 1) % n);
  },
  async naar(key, i) {
    const el = document.querySelector(`#vaardig-grid .tegel--open[data-sleutel="${CSS.escape(key)}"]`);
    const it = (_all || []).find(x => x.key === key);
    if (!el || !it) return;
    const bladen = _kaartBladen(it);
    const vorige = _kaartBlad[key] || 0;
    _kaartBlad[key] = Math.max(0, Math.min(bladen.length - 1, i));
    if (_kaartBlad[key] === vorige) return;
    const wissel = () => {
      const blad = el.querySelector('.tegel-blad');
      blad.dataset.soort = bladen[_kaartBlad[key]].soort;
      // **Ook op de tegel zelf**: daar hangt de CSS aan die de penningen en de
      // pillen verbergt zodra je van het portret af bladert. Zonder deze regel
      // klopt het alleen bij het openen — en dan zie je ze alsnog over de
      // tekst liggen, wat precies de melding was.
      el.dataset.blad = bladen[_kaartBlad[key]].soort;
      blad.innerHTML = _kaartBladInhoud(it, bladen[_kaartBlad[key]]);
      el.querySelectorAll('.tegel-punt').forEach((p, j) => p.classList.toggle('is-aan', j === _kaartBlad[key]));
      el.setAttribute('aria-label', `${it.naam}, blad ${_kaartBlad[key] + 1} van ${bladen.length}`);
      window.glossary?.applyDom?.(blad);
      window.schetsen?.start(blad);
      _wezenBladenVullen();
      window.spreuken?.linkInDom?.(blad);
      window.spreuken?.linkInProza?.(blad.querySelector('.tegel-tekst'));
      _gereedschapLinken(blad.querySelector('.tegel-tekst'));
    };
    if (window._tegelBlader) await window._tegelBlader(el, _kaartBlad[key] > vorige ? 1 : -1, wissel);
    else wissel();
    _veegBinden(el, key, bladen.length);
  },
  tegelDicht() { if (_openKaart) { const v = _openKaart; _openKaart = null; _hertekenRaster([v]); } },
  // Het venster groeit uit de tegel, zoals in het archief — zolang het nog
  // over dít kaartje gaat.
  vergroot(key) {
    const it = (_all || []).find(x => x.key === key);
    // Een background is een **houder**: zijn hele kaartje is het venster met
    // Verhaal en Eigenschappen, niet het featurevenster.
    const open = it?.soort === 'background'
      ? () => this.kaartOpen('background', it.naam)
      : () => _open(key);
    const tegel = () => document.querySelector(`#vaardig-grid .tegel[data-sleutel="${CSS.escape(key)}"]`);
    if (!window._tegelVensterUit) return open();
    // Een conditie krijgt bij het vergroten de sfeer die bij hem hoort — niet
    // bij zijn groep maar bij wat hij met je doet; zie `kaartsfeer.js`.
    const sfeer = it?.condId ? (window._kaartSfeerConditie?.(it.condId, condGroep(it.condId)) || '') : '';
    window._tegelVensterUit(tegel, open, () => _vanWaarNu === key || it?.soort === 'background', { sfeer });
  },
  // ── De keuzeblokken in de editor ──
  // Elke handler leest eerst het hele formulier, verandert dan de lijst en
  // tekent opnieuw: zo gaat er niets verloren wat je net intikte.
  keuzeErbij() { _editorLees(); _edit.keuze = [..._keuzeLijst(), { soort: 'skill', aantal: 1, geeft: 'proficiency' }]; _editorHerteken(); },
  keuzeWeg(i)  { _editorLees(); const l = _keuzeLijst(); l.splice(i, 1); _edit.keuze = l; _editorHerteken(); },
  // Een spell list erbij of eraf. De lijst zelf is de stand; de keuzelijst is
  // alleen de ingang — zelfde patroon als de chips bij een wapeneigenschap.
  uitErbij(i, naam, j = null) { if (naam) _chipZet(i, j, 'uit', (nu) => (nu.includes(naam) ? nu : [...nu, naam])); },
  uitEraf(i, naam, j = null)  { _chipZet(i, j, 'uit', (nu) => nu.filter(x => x !== naam)); },
  keuzeFeatCat(i, cat, aan) {
    _editorLees();
    const k = _keuzeLijst()[i]; if (!k) return;
    const nu = new Set(Array.isArray(k.featCat) ? k.featCat : []);
    if (aan) nu.add(cat); else nu.delete(cat);
    k.featCat = [...nu];
    if (!k.featCat.length) delete k.featCat;
    _editorHerteken();
  },
  keuzeVoorwaardeToggle(i) {
    _editorLees();
    if (_keuzeVwOpenSet.has(i)) _keuzeVwOpenSet.delete(i); else _keuzeVwOpenSet.add(i);
    _editorHerteken();
  },
  // De vinkjes zijn de stand, net als de chips: uit het formulier lezen zou
  // ze bij de eerstvolgende hertekening wissen.
  keuzeVoorwaarde(i, v, aan) {
    _editorLees();
    const l = _keuzeLijst().slice();
    if (!l[i]) return;
    const nu = new Set(Array.isArray(l[i].voorwaarden) ? l[i].voorwaarden : []);
    if (aan) nu.add(v); else nu.delete(v);
    l[i] = { ...l[i] };
    if (nu.size) l[i].voorwaarden = SPREUK_VOORWAARDEN.map(o => o.v).filter(x => nu.has(x));
    else delete l[i].voorwaarden;
    _edit.keuze = l;
    _editorHerteken();
  },
  spellSchoolErbij(i, naam, j = null) { if (naam) _chipZet(i, j, 'spellSchool', (nu) => (nu.includes(naam) ? nu : [...nu, naam])); },
  spellSchoolEraf(i, naam, j = null)  { _chipZet(i, j, 'spellSchool', (nu) => nu.filter(x => x !== naam)); },
  spellLijstErbij(i, naam, j = null) { if (naam) _chipZet(i, j, 'spellLijst', (nu) => (nu.includes(naam) ? nu : [...nu, naam])); },
  spellLijstEraf(i, naam, j = null)  { _chipZet(i, j, 'spellLijst', (nu) => nu.filter(x => x !== naam)); },
  keuzeHerteken() { _editorLees(); _keuzeOpruimen(_keuzeLijst()); _editorHerteken(); },

  // **Een dichte benefitrij openklappen.** Puur een beeldstand voor dít
  // bewerkmoment; bij het volgende kaartje begint alles weer dicht. Eerst
  // lezen, anders is wat je net in een ánder veld tikte weg bij het
  // hertekenen — dezelfde val als bij het wisselen van tabblad.
  // **Overnemen van een ander kaartje.** Eén vraag met een zoekbaar veld —
  // dezelfde vorm als de entiteit-kiezers in de Meesterkamer, want uit een
  // lijst van tweeduizend kun je niet kiezen. Wat hij meeneemt: de benefits,
  // de options en de spellregels. Níét de naam, de tekst, het beeld of het
  // level: dat is wat dít kaartje eigen maakt.
  // **Geen tweede venster.** De eerste versie opende hiervoor een modal — en
  // de editor zít in dat ene gedeelde venster, dus die werd eroverheen
  // getekend: je koos een kaartje, drukte op *Overnemen*, en het hele
  // bewerkvenster klapte dicht zonder dat er iets veranderd was. Zo werd het
  // ook gemeld. Nu is het een rij ín het formulier, net als het voorwaardeveld
  // bij een benefit.
  overnemenOpen() { _editorLees(); _overnemenOpen = !_overnemenOpen; _editorHerteken(); },
  overnemenDoen() {
    const veld = document.getElementById('vd-overnemen');
    const gezocht = String(veld?.value || '').trim().toLowerCase();
    const bron = (_all || []).find(x => _overnemenLabel(x).toLowerCase() === gezocht)
      || (_all || []).find(x => String(x.naam || '').toLowerCase() === gezocht);
    if (!bron) { veld?.classList.add('dm-input--err'); return; }
    // Eerst lezen: wat je elders in het formulier net intikte mag niet weg.
    _editorLees();
    // Een diepe kopie: zonder dat deelt het nieuwe kaartje zijn rijen met het
    // oude, en wijzigt één bewerking er stilletjes twee.
    const kopie = (x) => JSON.parse(JSON.stringify(x));
    _edit.geeft = [..._geeftLijst(), ...kopie(bron.geeft || [])];
    _edit.keuze = [..._keuzeLijst(), ...kopie(_keuzeBlokkenVan(bron))];
    _edit.geeftSpreuk = [...(_edit.geeftSpreuk || []), ...kopie(bron.geeftSpreuk || [])];
    _overnemenOpen = false;
    _editorHerteken();
    window._showToast?.(`Overgenomen van ${bron.naam} — nog niet opgeslagen`);
  },

  geeftRijOpen(i) { _geeftRijToggle(String(i)); },
  variantGeeftOpen(i, j, gi) { _geeftRijToggle(`${i}.${j}.${gi}`); },
  // Puur een beeldstand: of het paneel open- of dichtgeklapt staat. Hij wordt
  // niet opgeslagen — bij het volgende kaartje beslist de telling weer.
  featTabsToggle(open) { _featTabsOpen = !!open; },

  // Het tabje onthouden over een hertekening heen: het venster tekent zich
  // opnieuw bij elke wijziging, en zonder dit sprong je telkens terug.
  // **Eerst lezen, dan hertekenen.** Zonder `_editorLees()` was alles wat je
  // net intikte weg zodra je op het andere tabje drukte — het venster tekent
  // zich opnieuw en leest dan `_edit`, niet de velden. Elke andere handler
  // hier begint er ook mee; deze was de uitzondering, en dat kostte je tekst.
  featTab(id) {
    _editorLees();
    _featTab = (id === 'geeft' ? 'geeft' : 'eis');
    // Je kunt een tabje alleen indrukken terwijl het paneel openstaat, dus na
    // het hertekenen hoort het open te blijven.
    _featTabsOpen = true;
    _editorHerteken();
  },

  // ── Wat de feature oplevert ──────────────────────────────────────────────
  geeftErbij() {
    _editorLees();
    const l = _geeftLijst();
    // De verse rij staat open: je drukte net op *+ Benefit*, dus je gaat hem
    // invullen. Zonder dit klapte hij meteen dicht als "Strength +1".
    _geeftOpen.add(String(l.length));
    _edit.geeft = [...l, _geeftStand('ability', { soort: 'ability', bedrag: 1 })];
    _editorHerteken();
  },
  geeftWeg(i) {
    _editorLees();
    const l = _geeftLijst().slice(); l.splice(i, 1);
    _edit.geeft = l; _editorHerteken();
  },
  // Van soort wisselen gooit weg wat niet meer past — zelfde regel als bij de
  // eisen en bij het keuzeveld. `mits` blijft: die hoort bij de gave, niet bij
  // de soort.
  geeftSoort(i, soort) {
    _editorLees();
    const l = _geeftLijst().slice();
    if (!l[i]) return;
    const houd = new Set((_GEEFT_WAARDE[soort] || _GEEFT_WAARDE.tekst).velden);
    const oud = l[i], nieuw = { soort };
    for (const k of houd) if (oud[k] !== undefined && oud[k] !== '') nieuw[k] = oud[k];
    if (oud.mits) nieuw.mits = oud.mits;
    // Wat de keuzelijst toont hoort ook in de data te staan; die standen
    // staan bij `_GEEFT_STAND`, op één plek voor allebei de rijen.
    _geeftStand(soort, nieuw);
    l[i] = nieuw; _edit.geeft = l; _editorHerteken();
  },
  spreukExtraToggle(i) {
    _editorLees();
    if (_spreukExtraOpen.has(i)) _spreukExtraOpen.delete(i); else _spreukExtraOpen.add(i);
    _editorHerteken();
  },
  // De multiclass-eisen van een class. Dezelfde drie handelingen als overal:
  // erbij, eraf, en hertekenen zodra de schakelaar omgaat.
  mcErbij() {
    _editorLees();
    const nu = _edit.multiclass || { eisen: [], keuze: [] };
    const lijst = (nu.keuze || []).length ? 'keuze' : 'eisen';
    _edit.multiclass = { eisen: [], keuze: [], ...nu, [lijst]: [...(nu[lijst] || []), { ability: 'str', minimum: 13 }] };
    _editorHerteken();
  },
  mcWeg(i) {
    _editorLees();
    const nu = _edit.multiclass;
    if (!nu) return;
    const lijst = (nu.keuze || []).length ? 'keuze' : 'eisen';
    const l = [...(nu[lijst] || [])]; l.splice(i, 1);
    if (l.length) _edit.multiclass = { ...nu, [lijst]: l };
    else delete _edit.multiclass;     // leeg = weer de SRD
    _editorHerteken();
  },
  mcHerteken() { _editorLees(); _editorHerteken(); },
  mitsToggle(i) {
    _editorLees();
    if (_mitsOpen.has(i)) _mitsOpen.delete(i); else _mitsOpen.add(i);
    _editorHerteken();
  },
  // Een voorwaarde bij een gekregen spreuk ("zonder Material component"). De
  // vinkjes zijn de stand — net als de chips elders — dus ze worden hier
  // geschreven en niet uit het formulier teruggelezen.
  // **De eerste aanraking legt de stand vast.** Zolang `acties` er niet is
  // volgt het kaartje de tekst; zodra de DM een vinkje zet staat zijn keuze in
  // de data — mét wat de app al gelezen had, anders zou aanvinken van één soort
  // de andere twee stilletjes weghalen.
  // Een tag is aan of uit. De lijst blijft in de volgorde van `TAGS`, zodat
  // twee kaartjes met dezelfde tags er hetzelfde uitzien.
  tagToggle(v) {
    _editorLees();
    const aan = new Set(tagsVan(_edit));
    if (aan.has(v)) aan.delete(v); else aan.add(v);
    _edit.tags = TAGS.filter(t => aan.has(t.v)).map(t => t.v);
    _editorHerteken();
  },
  // **Anders = hij kost niets.** Een lege `acties` zegt dat met zoveel
  // woorden; uitvinken laat het kaartje de tekst weer volgen.
  // Zet er een wezen bij, of haalt er een weg. Zonder wezens gaat de koppeling eraf.
  oproepZet(naam, weg) {
    _editorLees();
    const schoon = String(naam || '').trim(), oud = _geeftLijst().find(d => d?.soort === 'oproep');
    const rest = _geeftLijst().filter(d => d?.soort !== 'oproep');
    const namen = [...new Set([..._oproepNamen(_edit), schoon])].filter(n => n && n !== weg);
    _edit.geeft = namen.length ? [...rest, { ...oud, soort: 'oproep', naam: namen[0], vormen: namen.length > 1 ? namen : undefined }] : rest;
    // Vul je een wezen in, dan hoort het teken erbij — anders staat er een
    // oproepknop op een kaartje dat nergens zegt dat hij iets oproept.
    if (schoon && !tagsVan(_edit).includes('summon')) {
      _edit.tags = TAGS.filter(t => t.v === 'summon' || tagsVan(_edit).includes(t.v)).map(t => t.v);
    }
    _editorHerteken();
  },
  actieAnders(aan) {
    _editorLees();
    if (aan) _edit.acties = [];
    else delete _edit.acties;
    _editorHerteken();
  },
  // De volle tekenrij open of dicht. `_editorLees()` eerst, anders gaat wat je
  // net typte verloren bij het hertekenen — zelfde reden als bij elke andere
  // handler hier.
  tagRij(aan) {
    _editorLees();
    _tagRijUit = !!aan;
    _editorHerteken();
  },
  actieKost(kost, aan) {
    _editorLees();
    const nu = actiesVan(_edit).slice();
    const bij = nu.findIndex(a => a.kost === kost);
    if (aan && bij < 0) nu.push({ kost, wat: [] });
    if (!aan && bij >= 0) nu.splice(bij, 1);
    // In de volgorde van de catalogus, zodat twee pillen altijd hetzelfde
    // naast elkaar staan.
    _edit.acties = ACTIE_SOORTEN.map(o => nu.find(a => a.kost === o.v)).filter(Boolean);
    _editorHerteken();
  },
  // Welke action het is. Een chip is aan of uit — Cunning Action heeft er drie.
  actieWat(kost, wat) {
    _editorLees();
    const nu = actiesVan(_edit).map(a => ({ ...a, wat: [...(a.wat || [])] }));
    const a = nu.find(x => x.kost === kost);
    if (!a) return;
    const i = a.wat.indexOf(wat);
    if (i < 0) a.wat.push(wat); else a.wat.splice(i, 1);
    // In de volgorde van de lijst die bij déze kost hoort — bij een Ability
    // Check zijn dat de zes abilities, niet de twaalf actions.
    a.wat = actieWatLijst(kost).filter(w => a.wat.includes(w));
    _edit.acties = nu;
    _editorHerteken();
  },
  // Terug naar de afleiding: het veld eraf, niet leegmaken. Een lege rij
  // betekent "deze kost niets" en dat is iets anders dan "volg de tekst".
  actieTerug() {
    _editorLees();
    delete _edit.acties;
    _editorHerteken();
  },
  voorwaarde(i, v, aan) {
    _editorLees();
    const l = _geeftLijst().slice();
    if (!l[i]) return;
    const nu = new Set(Array.isArray(l[i].voorwaarden) ? l[i].voorwaarden : []);
    if (aan) nu.add(v); else nu.delete(v);
    l[i] = { ...l[i] };
    if (nu.size) l[i].voorwaarden = SPREUK_VOORWAARDEN.map(o => o.v).filter(x => nu.has(x));
    else delete l[i].voorwaarden;
    _edit.geeft = l;
    _editorHerteken();
  },
  geeftVeld(i, sleutel, waarde) {
    _editorLees();
    const l = _geeftLijst().slice();
    if (!l[i]) return;
    // `min` is ook bij een teller een getal; `bedrag` blijft daar bewust tekst
    // ("equal to your Proficiency Bonus" is geen getal).
    const getal = ['bereik', 'level', 'perLevel'].includes(sleutel)
      || (sleutel === 'min')
      || (sleutel === 'bedrag' && l[i].soort !== 'bron');
    // Een vinkje levert een boolean, en `String(false)` is `"false"` — dat
    // staat dan als waarheid in de data. Vandaar deze tak vóór de rest.
    const w = typeof waarde === 'boolean' ? waarde
      : getal ? (parseInt(waarde, 10) || 0) : String(waarde || '').trim();
    l[i] = { ...l[i], [sleutel]: w };
    if (w === '' || w === undefined || w === false) delete l[i][sleutel];
    // **Een keuzelijst die er nét bij komt, moet meteen zijn eerste waarde
    // dragen.** Kies je bij een worp *een ability modifier*, dan verschijnt de
    // vraag wélke — met "Strength" in beeld maar niets in de data, tot je hem
    // aanraakt. Dan staat er op het kaartje "+ABI" in plaats van "+STR", want
    // de app weet niet welke ability je bedoelde. Zo werd het gemeld bij
    // *Hooves* van een Centaur. Dezelfde val als bij `waarop` hierboven, één
    // veld verderop; de toets dekt nu élke lijst zonder lege optie.
    if (sleutel === 'plus' && w === 'mod' && !l[i].ab) l[i].ab = 'str';
    if (sleutel === 'formule' && w === 'mod' && !l[i].ab) l[i].ab = 'str';
    _edit.geeft = l;
    // **Sommige keuzes veranderen de vórm van de rij, niet alleen een waarde.**
    // `wat` bepaalt welk zoeklijstje erbij hoort (kies je *Wapen*, dan hoor je
    // geen skills aangeboden te krijgen) en `formule` bepaalt of er nog een
    // cijfervakje bij staat en of er naar een ability gevraagd wordt. Zonder
    // hertekenen blijft de rij van de vórige stand staan.
    // Alleen deze twee, want het zijn klassekeuzes — bij een tekstveld zou
    // hertekenen je de focus kosten midden in het typen.
    if (_HERTEKEN_BIJ.includes(sleutel)) _editorHerteken();
  },

  // ── De prerequisite-regels ───────────────────────────────────────────────
  // Allemaal hetzelfde patroon: lees wat er in het formulier staat, pas de
  // lijst aan, teken opnieuw. `_editorLees()` eerst, anders is wat je net in
  // een ander veld tikte weg zodra je hier een knop indrukt.
  eisRijErbij() {
    _editorLees();
    _edit.eisen = [..._eisLijst(), [{ soort: 'ability', ab: 'str', min: 13 }]];
    _editorHerteken();
  },
  eisErbij(g) {
    _editorLees();
    const l = _eisLijst().map(x => [...x]);
    if (!l[g]) return;
    l[g].push({ soort: 'feat', naam: '' });
    _edit.eisen = l; _editorHerteken();
  },
  eisWeg(g, i) {
    _editorLees();
    const l = _eisLijst().map(x => [...x]);
    if (!l[g]) return;
    l[g].splice(i, 1);
    _edit.eisen = l.filter(groep => groep.length);
    _editorHerteken();
  },
  // **Van soort wisselen gooit weg wat niet meer past.** Zelfde regel als bij
  // het keuzeveld: een `min` die op een species blijft plakken is een waarde
  // die niemand meer kan weghalen, omdat het veld er niet meer is.
  eisSoort(g, i, soort) {
    _editorLees();
    const l = _eisLijst().map(x => [...x]);
    if (!l[g]?.[i]) return;
    const vorm = _EIS_WAARDE[soort] || _EIS_WAARDE.tekst;
    const houd = new Set(String(vorm.veld || '').split('+').filter(Boolean));
    const oud = l[g][i];
    const nieuw = { soort };
    for (const k of houd) {
      // **`min` betekent per soort iets anders**: een ability score (13), een
      // personagelevel (4) en het level ín een class (Fighter 1). Dat getal
      // meenemen naar een andere soort levert onzin op — zo stond er bij
      // *Class* ineens een 13, overgewaaid van een Strength-eis. Een naam of
      // een ability mag wél blijven staan: die betekenen overal hetzelfde.
      if (k === 'min' && oud.soort !== soort) continue;
      if (oud[k] !== undefined && oud[k] !== '') nieuw[k] = oud[k];
    }
    if (soort === 'ability' && !nieuw.ab) nieuw.ab = 'str';
    // Bij een class is *geen* level het gewone geval ("je bent een Fighter");
    // de 1 van "Fighter 1" tik je erbij als hij ertoe doet.
    if ((soort === 'ability' || soort === 'level') && !nieuw.min) nieuw.min = soort === 'level' ? 4 : 13;
    l[g][i] = nieuw;
    _edit.eisen = l; _editorHerteken();
  },
  eisVeld(g, i, sleutel, waarde) {
    _editorLees();
    const l = _eisLijst().map(x => [...x]);
    if (!l[g]?.[i]) return;
    const w = (sleutel === 'min') ? (parseInt(waarde, 10) || 0) : String(waarde || '').trim();
    l[g][i] = { ...l[g][i], [sleutel]: w };
    if (!w) delete l[g][i][sleutel];
    _edit.eisen = l;
  },
  // De zin omzetten in regels. Een **voorstel**: je ziet het resultaat staan
  // en kunt het bijschaven voor je opslaat. De zin zelf blijft bewaard.
  eisUitTekst() {
    _editorLees();
    const { eisen } = eisenUit({ vereist: _edit.vereist || '', vereistLevel: _edit.vereistLevel || 0 });
    if (!eisen.length) { window._showToast?.('Daar valt geen eis uit te lezen'); return; }
    _edit.eisen = eisen;
    const tekst = eisen.some(g => g.some(d => d.soort === 'tekst'));
    window._showToast?.(tekst
      ? 'Gelezen — één stuk kon niet ontleed worden en staat als tekst'
      : `Gelezen: ${eisen.length} eis${eisen.length === 1 ? '' : 'en'}`);
    _editorHerteken();
  },
  variantErbij(i) {
    _editorLees();
    const l = _keuzeLijst();
    if (!l[i]) return;
    l[i].varianten = [...(l[i].varianten || []), { naam: '' }];
    _edit.keuze = l; _editorHerteken();
  },
  // **Een vervolgkeuze op een vorm, als je erom vraagt.** Hij stond er altijd
  // en leeg; bij een vorm die alleen iets gééft las dat als een keuze die er
  // niet is. `skill` is de gewone start, net als bij een keuze op de feature
  // zelf (`_keuzeUitDom` valt daar ook op terug).
  variantKeuzeErbij(i, j) {
    _editorLees();
    const l = _keuzeLijst();
    const v = (l[i]?.varianten || [])[j];
    if (!v) return;
    v.keuze = [{ soort: 'skill', aantal: 1 }];
    _edit.keuze = l; _editorHerteken();
  },
  // **En er weer af.** De knop *+ Option* verdween zodra er een keuze stond,
  // en de rij die er dan kwam had geen kruisje: de vormrijen worden getekend
  // met `sub`, en dáár staat de weghaalknop niet (op een gewone Option zit hij
  // op de rij zelf). Je kon hem dus aanmaken en nooit meer kwijt. Zo werd het
  // gemeld.
  variantKeuzeWeg(i, j) {
    _editorLees();
    const l = _keuzeLijst();
    const v = (l[i]?.varianten || [])[j];
    if (!v) return;
    delete v.keuze;
    _edit.keuze = l; _editorHerteken();
  },
  // De benefits van een vorm. Drie handlers, dezelfde vorm als bij
  // `geeftErbij`/`geeftVeld`/`geeftWeg` — alleen een laag dieper.
  variantGeeftErbij(i, j) {
    _editorLees();
    const l = _keuzeLijst();
    const v = (l[i]?.varianten || [])[j];
    if (!v) return;
    v.geeft = [...(v.geeft || []), { soort: 'spreuk', naam: '' }];
    _edit.keuze = l; _editorHerteken();
  },
  // **Eén hulpje dat de regel opzoekt.** De vijf handlers eromheen doen verder
  // precies wat hun tegenhanger op een feature doet; ze hoeven alleen te weten
  // wáár de regel staat (keuze i → vorm j → regel gi).
  _variantRegel(i, j, gi) {
    const l = _keuzeLijst();
    const v = (l[i]?.varianten || [])[j];
    return v?.geeft?.[gi] ? { l, v, d: v.geeft[gi] } : null;
  },
  variantGeeftVeld(i, j, gi, veld, waarde) {
    _editorLees();
    const r = this._variantRegel(i, j, gi);
    if (!r) return;
    // Dezelfde omzetting als bij een benefit op een feature: een vinkje levert
    // een boolean, en de drie getalvelden een getal.
    const getal = ['bereik', 'level', 'perLevel', 'min', 'max'].includes(veld);
    const w = typeof waarde === 'boolean' ? waarde
      : getal ? (parseInt(waarde, 10) || 0) : String(waarde || '').trim();
    if (w === '' || w === undefined || w === false) delete r.d[veld];
    else r.d[veld] = w;
    if (w === 'mod' && (veld === 'plus' || veld === 'formule') && !r.d.ab) r.d.ab = 'str';
    _edit.keuze = r.l;
    if (_HERTEKEN_BIJ.includes(veld)) _editorHerteken();
  },
  variantGeeftSoort(i, j, gi, soort) {
    _editorLees();
    const r = this._variantRegel(i, j, gi);
    if (!r) return;
    // Van soort wisselen gooit weg wat niet meer past — zelfde regel als op
    // een feature, inclusief het zaaien van de lijsten zonder lege optie.
    const houd = new Set((_GEEFT_WAARDE[soort] || _GEEFT_WAARDE.tekst).velden);
    const nieuw = { soort };
    for (const k of houd) if (r.d[k] !== undefined && r.d[k] !== '') nieuw[k] = r.d[k];
    if (r.d.mits) nieuw.mits = r.d.mits;
    if (r.d.level) nieuw.level = r.d.level;
    _geeftStand(soort, nieuw);
    r.v.geeft[gi] = nieuw;
    _edit.keuze = r.l; _editorHerteken();
  },
  variantVoorwaarde(i, j, gi, waarde, aan) {
    _editorLees();
    const r = this._variantRegel(i, j, gi);
    if (!r) return;
    const set = new Set(Array.isArray(r.d.voorwaarden) ? r.d.voorwaarden : []);
    if (aan) set.add(waarde); else set.delete(waarde);
    if (set.size) r.d.voorwaarden = [...set]; else delete r.d.voorwaarden;
    _edit.keuze = r.l;
  },
  variantSpreukExtra(i, j, gi) {
    const sleutel = `${i}.${j}.${gi}`;
    if (_spreukExtraOpen.has(sleutel)) _spreukExtraOpen.delete(sleutel);
    else _spreukExtraOpen.add(sleutel);
    _editorLees(); _editorHerteken();
  },
  variantMitsToggle(i, j, gi) {
    const sleutel = `${i}.${j}.${gi}`;
    if (_mitsOpen.has(sleutel)) _mitsOpen.delete(sleutel); else _mitsOpen.add(sleutel);
    _editorLees(); _editorHerteken();
  },
  variantGeeftWeg(i, j, gi) {
    _editorLees();
    const l = _keuzeLijst();
    const v = (l[i]?.varianten || [])[j];
    if (!v?.geeft) return;
    v.geeft.splice(gi, 1);
    if (!v.geeft.length) delete v.geeft;
    _edit.keuze = l; _editorHerteken();
  },
  variantWeg(i, j) {
    _editorLees();
    const l = _keuzeLijst();
    (l[i]?.varianten || []).splice(j, 1);
    _edit.keuze = l; _editorHerteken();
  },

  async naslagBewerk(soort, naam) {
    // De dierenlijst eerst: het veld is een datalist en die moet gevuld zijn
    // vóór hij getekend wordt, anders staat er één keer een leeg lijstje.
    const isCond = soort === 'conditie' || soort === 'situatie' || soort === 'klassestaat';
    // Op de bronnaam zoeken: na een hernoeming heet het kaartje anders, maar
    // de sleutel — en dus wat de aanroeper meegeeft — blijft de bronnaam.
    const it = naam ? (_all || []).find(x => x.soort === soort && _bakNaam(x) === naam) : null;
    const cond = it?.condId
      ? (window.app?.state?.meta?.condities || []).find(c => c.id === it.condId) || null : null;
    const bak = it ? (window.app?.state?.meta?.naslagkaarten || {})[_bakSleutel(it)] || {} : {};
    const groepen = [['conditie', 'Condition'], ['situatie', 'Situational'], ['klasse', 'Class Effect']];
    const eigen = !!it?.eigenConditie;
    const uitBoek = isCond && it && !eigen;
    // "Condition" is de PHB-term en staat overal elders in de app ook zo.
    const kop = it ? `${it.naam} bewerken` : 'Nieuwe condition';
    const plaat = it?.img || bak.beeld || '';
    const sl = it ? `'${escA(soort)}','${escA(_bakNaam(it))}'` : null;

    _naslagStand = { soort, it, cond, bak, groepen, eigen, uitBoek, isCond, plaat, sl };
    // **`_edit` draagt de tekens en de kost**, zodat `_actieVelden()` en zijn
    // handlers (tagToggle, actieKost, tagRij) hier ongewijzigd werken — één
    // blok *Icoon* in de app, niet twee die uit elkaar lopen. De `naslag`-vlag
    // zegt tegen `_editorHerteken()` welk venster er hertekend moet worden.
    _edit = {
      naslag: true,
      tags: Array.isArray(bak.tags) ? [...bak.tags] : (Array.isArray(it?.tags) ? [...it.tags] : []),
      ...(Array.isArray(bak.acties) ? { acties: bak.acties.map(a => ({ ...a, wat: [...(a.wat || [])] })) } : {}),
      desc: isCond ? (cond?.desc || '') : (bak.tekst || ''),
    };
    _naslagKop = kop;
    window.app.openModal(kop, '', _naslagBodyHtml());
    // **Het focuspunt gaat mee met Opslaan.** Het spreukvenster bewaart hem
    // meteen, en dat leek hier ook te kunnen — maar `_fpOnChange` vuurt bij
    // élke sleepbeweging, en elke opslagbeurt gooit de lijst weg en laadt hem
    // opnieuw. Gevolg: tientallen verzoeken tijdens één sleep, en wie daarna
    // op Opslaan drukte terwijl de lijst nog onderweg was kreeg "een conditie
    // heeft een naam nodig" — het kaartje was even niet te vinden. En
    // Annuleren annuleerde niets, want het was al opgeslagen.
    window._fpOnChange = null;
    if (it && plaat) window._fpTeken?.();
  },

  // Dezelfde beweging als `_kaartIcoonKies` op een kaartje: de waarde in het
  // verborgen veld, en de knop die je aanwees licht op.
  condIcoon(naam, knop) {
    const hid = document.getElementById('cond-icoon');
    if (hid) hid.value = naam;
    knop.closest('.kaart-icoon-picker')?.querySelectorAll('.kaart-icoon-btn')
      .forEach(b => b.classList.remove('kaart-icoon-btn--actief'));
    knop.classList.add('kaart-icoon-btn--actief');
    // **En de uitklapper gaat dicht met jouw teken erop.** Anders blijft de
    // hele rij staan en zie je nog steeds niet wat je koos — precies de
    // klacht waar deze kiezer voor veranderde.
    const kiezer = knop.closest('.cond-icoonkiezer');
    if (kiezer) {
      const teken = kiezer.querySelector('.cond-icoon-nu');
      const woord = kiezer.querySelector('.cond-icoon-woord');
      if (teken) teken.innerHTML = knop.innerHTML;
      if (woord) woord.textContent = naam || 'uit het boek';
      kiezer.open = false;
    }
  },

  // Nieuwe conditie: hetzelfde venster, zonder kaartje erachter.
  conditieBewerk(id) {
    if (!id) return this.naslagBewerk('conditie', '');
    const c = (window.app?.state?.meta?.condities || []).find(x => x.id === id);
    const it = (_all || []).find(x => x.condId === id);
    return this.naslagBewerk(it?.soort || 'conditie', it?.naam || c?.label || '');
  },

  // `condId` komt uit het venster zelf mee en wordt niet opnieuw opgezocht:
  // een kaartje terugvinden in een lijst die net ververst wordt is precies hoe
  // een bestaande conditie er als nieuw uitzag.
  async _naslagBewaar(soort, naam, condId) {
    const v = (x) => document.getElementById(x)?.value?.trim() || '';
    const isCond = soort === 'conditie' || soort === 'situatie' || soort === 'klassestaat';
    const focus = document.getElementById('fp-input')?.value || '';
    if (!isCond) {
      if (!naam) return;
      await _naslagkaartBewaren(soort, naam, {
        tekst: v('cond-desc'),
        // **De tekens en de kost gaan mee.** Ze staan in `_edit` omdat dit
        // venster hetzelfde blok gebruikt als de feature-editor; hier worden
        // ze pas vastgelegd, bij Opslaan — niet bij elke klik, want dan zou
        // Annuleren niets meer annuleren.
        tags: tagsVan(_edit || {}),
        acties: Array.isArray(_edit?.acties) ? _edit.acties : null,
        ...(focus ? { focus } : {}),
      });
      return;
    }
    const lijst = [...(window.app?.state?.meta?.condities || [])];
    const id = condId || null;
    const label = v('cond-label');
    // Een nieuwe conditie heeft een naam nodig; bij een meegeleverde mag het
    // veld leeg blijven — dat betekent "hou de naam uit het boek".
    if (!id && !label) { alert('Een conditie heeft een naam nodig.'); return; }
    // De plaat en zijn focuspunt horen bij het naslagkaartje, de rest bij de
    // conditie zelf. Eerst het focuspunt, want de tweede opslagbeurt sluit het
    // venster en hertekent.
    if (focus && naam) await _naslagkaartBewaren(soort, naam, { focus }, false);
    // Ook een conditie mag tekens dragen: hetzelfde blok staat in hetzelfde
    // venster, en een halve knop is erger dan geen knop.
    if (naam) await _naslagkaartBewaren(soort, naam, {
      tags: tagsVan(_edit || {}),
      acties: Array.isArray(_edit?.acties) ? _edit.acties : null,
    }, false);
    const velden = { label: label || naam || '', icoon: v('cond-icoon'), desc: v('cond-desc') };
    const groep = document.getElementById('cond-groep')?.value;
    if (groep) velden.groep = groep;
    const i = id ? lijst.findIndex(c => c.id === id) : -1;
    if (i >= 0) lijst[i] = { ...lijst[i], ...velden };
    else lijst.push({ ...(id ? { id } : {}), ...velden });
    await _conditiesBewaren(lijst);
  },

  // De plaat. Hij gaat altijd naar `meta.naslagkaarten` — ook bij een
  // conditie, want `meta.condities` heeft geen beeldveld en een token toont
  // geen plaat; dit is iets van het naslagkaartje alleen.
  // De plaat zelf gaat meteen naar de server — hij is geüpload, daar valt
  // niets aan te annuleren — maar het venster blijft open en tekent zichzelf
  // opnieuw. Anders viel het dicht en moest je het heropenen om het
  // focuspunt te kunnen zetten, en dat is precies waar je mee bezig was.
  async naslagBeeld(soort, naam) {
    if (!window.mediaPicker?.open) { alert('Mediabibliotheek niet beschikbaar'); return; }
    window.mediaPicker.open({
      type: 'afbeelding', suggestedName: `${soort}-${naam}`,
      onSelect: async (srcId) => {
        await _naslagkaartBewaren(soort, naam, { beeld: srcId }, false);
        window.vaardigheden.naslagBewerk(soort, naam);
      },
    });
  },
  async naslagBeeldWeg(soort, naam) {
    await _naslagkaartBewaren(soort, naam, { beeld: '' }, false);
    window.vaardigheden.naslagBewerk(soort, naam);
  },

  async conditieWeg(id) {
    const c = (window.app?.state?.meta?.condities || []).find(x => x.id === id);
    if (!confirm(`"${c?.label || id}" weghalen? Een token dat hem draagt houdt het kale id.`)) return;
    await _conditiesBewaren((window.app?.state?.meta?.condities || []).filter(x => x.id !== id));
  },

  // Een meegeleverde conditie terugzetten: zijn regel uit `meta.condities`
  // weghalen is genoeg — `zetEigenCondities` zet dan de tekst uit het boek
  // terug, want die bewaart hij.
  async conditieTerug(id) {
    if (!confirm('Jouw naam, icoon en tekst weghalen en terugvallen op wat de app meebrengt?')) return;
    await _conditiesBewaren((window.app?.state?.meta?.condities || []).filter(x => x.id !== id));
  },

  // De bron is veranderd (een monster bewerkt, een kaartje gekoppeld): gooi de
  // lijst weg en teken opnieuw als dit tabblad openstaat. Zonder dit stond het
  // oude statblok er nog, en dan lijkt bewerken niets op te leveren.
  async herlaad() {
    _all = null;
    if (window._sectieNu !== 'vaardigheden') return;
    try { await _load(); } catch { return; }
    _bandHerteken(); _refreshFilterBar(); _paint();
  },

  // Naar het personagekaartje waar zijn statblok en zijn tiers op staan. Het
  // archief heeft daar één venster voor, met het potlood erin.
  naarKaartje(entityId) {
    window.app?.closeModal?.();
    window._openDetail?.('personages', entityId);
  },

  // Naar de editor van het bestiarium. Eén monster-editor in de hele app (zie
  // `dmPanel.monsterModal`); dit is de derde plek die hem leent, na het
  // bestiarium zelf en de Monsters-tab.
  naarBestiarium(monsterId) {
    if (!window.dmPanel?.monsterModal) { window._showToast?.('Het bestiarium is hier niet beschikbaar'); return; }
    window.dmPanel.monsterModal(monsterId);
  },

  // Welke deur openstaat, voor het label en het vinkje in het Naslag-menu.
  // Twee kleine haken in plaats van de navigatie laten gokken wat er open is.
  deurNu: () => _deur || '',
  // Kale tekst: de enige lezer zet hem met `textContent`, en die escapet
  // zelf. Met `esc()` erin stond er letterlijk "Feats &amp; Epic Boons".
  deurLabel() { return _DEUR(_deur)?.label || ''; },
  // Het icoon apart, zodat de Naslag-knop in de tabbalk hetzelfde teken kan
  // dragen als de deur waar je in staat. Stond eerder ín het label, naast het
  // vaste `book-open` van de knop zelf — dus twee iconen die iets anders
  // zeiden.
  deurIcoon: () => _DEUR(_deur)?.icoon || '',

  beeldMis: _beeldMis,
  // Het icoon van een class of species, voor wie ze elders tekent (de
  // personagemaker): zelfde tekening als op de tegel hier, anders lijkt het
  // twee verschillende dingen.
  iconen: { klasse: KLASSE_ICOON, species: SPECIES_ICOON },
  // Eén plusknop voor het hele Heldenboek, in de kopbalk naast de hulpknop.
  // Hij hoeft niet dom te zijn: sta je in Barbarian, dan is een feature van
  // deze class het waarschijnlijkste, en staat de class al ingevuld. Sta je op
  // de keuzelaag van Classes, dan is het een nieuwe class.
  nieuw() {
    // Op de deur Conditions maakt de plus een conditie en geen feature: wat je
    // aanmaakt hoort bij wat je voor je ziet.
    if (_deur === 'conditions') return this.conditieBewerk(null);
    // En achter Familiars een familiar. Dit is het naslagwerk van wat je kunt
    // oproepen; dan hoort er ook iets in te kunnen dat deze wereld zelf
    // verzon. In de campagne, niet in de broncode — zelfde afspraak als bij
    // een eigen spreuk.
    _editorOpen(null);
    const maaksel = (_filters.bron && _deur === 'class') ? 'f-class'
      : (_filters.bron && _deur === 'species') ? 'f-species'
      : (_filters.bron && _deur === 'background') ? 'f-background'
      : _deur === 'class' ? 'h-class'
      : _deur === 'species' ? 'h-species'
      : _deur === 'background' ? 'h-background'
      : 'feat';
    setTimeout(() => {
      this.veld('maaksel', maaksel);
      if (_filters.bron && !maaksel.startsWith('h-')) { _edit.bron = _filters.bron; _editorHerteken(); }
    }, 60);
  },
  bewerk(key) {
    const it = (_all || []).find(x => x.key === key);
    _editorOpen(it);
    // De spreukenbibliotheek laadt lui. Hem hier ophalen en het formulier
    // daarna nog eens tekenen is de goedkoopste weg naar een gevulde
    // keuzelijst: het venster staat er al, en je bent dan nog aan het lezen.
    // **Hertekenen, niet één datalist vullen.** Dit vulde `vd-spreuk-dl` — het
    // lijstje van de oude losse spreukrij. Sinds *+ Spell* een gewone benefit
    // maakt, bouwt die rij haar eigen datalist bij het tekenen, en dat gebeurt
    // vóórdat de bibliotheek binnen is: dan is er geen lijst en moet je de
    // naam intikken. Zo werd het ook gemeld. Zelfde oplossing als bij de
    // talen hieronder, en hij geldt meteen voor elke rij die spreuknamen wil.
    //
    // En voor élke soort, niet alleen een feat: een class feature geeft net zo
    // goed een spreuk.
    _spreukNamenLaden().then(l => { if (l?.length && _edit) _editorHerteken(); });
    // De talen komen uit een bron die we nog niet hadden opgehaald. Eén keer
    // laden en dan hertekenen — zodat het veld *Language* net zo goed een
    // keuzelijst is als de rest, en je "Druidic" niet hoeft te spellen.
    _talenLaden().then(l => { if (l.length && _edit) _editorHerteken(); });
    // Het gereedschap net zo: de keuzelijst bij een Tool-option leeft ervan.
    _gereedschapLaden().then(g => { if (g?.groepen?.length && _edit) _editorHerteken(); });
  },
  // Kiezen gaat via dezelfde mediabibliotheek als in de bewerkmodal; het
  // detailvenster tekent zichzelf daarna opnieuw, zodat het beeld er staat.
  veld(naam, waarde) {
    _editorLees();
    _edit[naam] = waarde;
    // "Wat maak je?" bepaalt de soort én of het een houder is; de rest van het
    // formulier hangt daaraan.
    if (naam === 'maaksel') {
      const m = _MAAKSEL(waarde);
      _edit.soort = m.soort;
      if (m.houder) { _edit.bron = (m.soort === 'subclass' || m.soort === 'variant') ? (_edit.bron || '') : ''; _edit.sub = ''; }
      else if (m.soort === 'feat') _edit.bron = 'Feats';
      else if (m.soort === 'boon') _edit.bron = 'Epic Boons';
      else _edit.bron = _bronnenVanSoort(m.soort)[0] || '';
      if ((m.soort === 'subclass' || m.soort === 'variant') && !m.houder) _edit.sub = _subklassenVan(_edit.bron)[0] || '';
      // Bij een optie nemen we over waar je naar kijkt: de open class, en de
      // subclass die je aangevinkt hebt.
      if (m.soort === 'keuzeoptie') {
        _edit.level = 0;
        if (_kentHouder('class', _filters.bron)) _edit.bron = _filters.bron;
        _edit.sub = _edit.bron === _filters.bron && _subklassenVan(_edit.bron).includes(_subKaart) ? _subKaart : '';
      }
      _editorHerteken();
      return;
    }
    if (naam === 'herkomst') { _editorHerteken(); return; }
    if (naam === 'soort') {
      // Van soort wisselen betekent een andere bron: pak de eerste die past.
      const b = _bronnenVanSoort(waarde);
      _edit.bron = waarde === 'feat' ? 'Feats' : waarde === 'boon' ? 'Epic Boons' : (b[0] || '');
      _edit.sub  = waarde === 'subclass' ? (_subklassenVan(_edit.bron)[0] || '') : '';
    }
    if (naam === 'bron' && _edit.soort === 'keuzeoptie') _edit.sub = '';
    if (naam === 'bron' && (_edit.soort === 'subclass' || _edit.soort === 'variant')) _edit.sub = _subklassenVan(waarde)[0] || '';
    // Een feature van een subclass komt uit hetzelfde boek als die subclass.
    // Dat stond er al bij de subclass zelf, en je tikte het er per feature
    // opnieuw in — tien keer dezelfde regel, met tien kansen op een afwijking.
    if (naam === 'sub' || naam === 'bron' || naam === 'soort') _volgHerkomst();
    _editorHerteken();
  },
  kiesAfbeelding() {
    if (!window.mediaPicker?.open) { alert('Mediabibliotheek niet beschikbaar'); return; }
    _editorLees();
    window.mediaPicker.open({
      type: 'afbeelding',
      suggestedName: (_edit.naam || 'vaardigheid').toLowerCase().replace(/\s+/g, '-'),
      onSelect: async (srcId) => {
        // Een eigen id, zodat de afbeelding blijft staan als de naam verandert.
        const id = _edit.img || `feat-img-${Math.random().toString(36).slice(2, 10)}`;
        try {
          await api.copyFile(id, srcId);
          _edit.img = id;
          _editorHerteken();
        } catch (e) { alert('Afbeelding instellen mislukt: ' + e.message); }
      },
    });
  },
  wisAfbeelding() { _editorLees(); _edit.img = ''; _edit.imgFocus = ''; _editorHerteken(); },
  async bewaar() {
    _editorLees();
    if (!_edit.naam.trim()) { document.getElementById('vd-naam')?.focus(); return; }
    const maaksel = _MAAKSEL(_edit.maaksel);
    try {
      // **Een verwijzing naar elders is geen regel in de progressie.** Hij
      // hoort bij geen enkel level van een class — je kiest hem — en hij gaat
      // dus naar `meta.klassekeuzes`, naast de meegeleverde lijst. Zelfde
      // afspraak als bij een eigen conditie: de app levert een lijst mee en
      // wat de campagne erbij verzint staat in de campagne.
      if (maaksel.soort === 'keuzeoptie') {
        const klasse = _edit.bron?.trim() || '', sub = _edit.sub?.trim() || '';
        // Wat nergens onder valt zou nergens te zien zijn.
        if (!_kentHouder('class', klasse)) { alert('Bij welke class hoort hij? Kies er een uit de lijst.'); return; }
        if (sub && !_kentTweede(klasse, sub)) { alert(`${klasse} kent geen subclass die ${sub} heet.`); return; }
        const gelijk = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
        const was = (window.app?.state?.meta?.klassekeuzes || []).filter(o =>
          !(gelijk(o.klasse, klasse) && gelijk(o.subklasse, sub) && gelijk(o.naam, _edit.naam.trim())));
        await _bewaarOpties([...was, {
          naam: _edit.naam.trim(), klasse, ...(sub ? { subklasse: sub } : {}), bij: _edit.bijFeature || '',
          label: _edit.keuzeLabel?.trim() || 'Options',
          ...(_edit.level ? { level: Number(_edit.level) } : {}),
          ...(_edit.desc?.trim() ? { desc: _edit.desc.trim() } : {}),
        }]);
        return;
      }
      // Een houder is geen regel: andere route, andere velden. Hij heeft geen
      // level — wél een beschrijving, want "wat is een Berserker" is iets
      // anders dan wat zijn features doen.
      if (maaksel.houder) {
        const houderNaam = _edit.naam.trim();
        await api.nieuweHouder({ soort: maaksel.soort, naam: houderNaam, bron: _edit.bron || '',
          desc: _edit.desc || '', boek: _edit.bronTekst || '', herkomst: _edit.herkomst || '',
          ondertitel: _edit.ondertitel || '',
          ...((maaksel.soort === 'subclass' || maaksel.soort === 'variant') && _edit.kleur ? { kleur: _edit.kleur } : {}) });
        // En de kerngegevens, langs de route die ze nakijkt. Dat is dezelfde
        // route als waar het bewerkvenster ze heen stuurt — één plek die
        // beslist wat een geldige hit die of een geldige Size is, in plaats
        // van dezelfde regels nog eens bij het aanmaken.
        const extra = {};
        if (_edit.basis && Object.values(_edit.basis).some(Boolean)) extra.basis = _edit.basis;
        if (maaksel.soort === 'class' || maaksel.soort === 'subclass') {
          // De naam kan ná de soort getikt zijn: een eigen class leert van zijn eigen lijst.
          if (maaksel.soort === 'class' && _edit.cast?.c && !_edit.cast.c.lijst.length) _edit.cast.c.lijst = [houderNaam];
          const spellcasting = SC.uitvoer(_edit.cast);
          if (spellcasting) extra.spellcasting = spellcasting;
        }
        if (_edit.onderdelen?.some(o => o.desc?.trim())) extra.onderdelen = _edit.onderdelen;
        if (Object.keys(extra).length) {
          try {
            await api.put('/progression/houder', { soort: maaksel.soort, naam: houderNaam,
              bron: _edit.bron || '', ...extra });
          } catch { /* het kaartje staat er; de rest vul je dan bij het bewerken aan */ }
        }
        // De gekozen plaat ging hier verloren. Het beeld van een class, subclass
        // of species staat niet in de progressie maar in `meta.heldenboek`
        // (daar kijkt het kaartje), en dit formulier stuurde hem nergens heen:
        // je koos een afbeelding, sloeg op, en er stond een leeg kaartje.
        if (_edit.img && _HB_BAK[maaksel.soort]) {
          await _kaartBeeldZet(maaksel.soort, houderNaam, { id: _edit.img, focus: _edit.imgFocus || '' });
        }
        window.app.closeModal();
        _all = null;
        await _load(); await _klasseExtra();
        _bandHerteken(); _refreshFilterBar(); _paint();
        return;
      }
      // Maakt deze opslagbeurt iets aan wat er nog niet was? Dan zeggen we
      // het eerst. Het antwoord is vaak "ja, dat is de bedoeling" — en dan
      // kost het één klik; is het een typefout, dan scheelt het een lege
      // class in je progressie die je later moet terugvinden.
      const nieuw = _nieuwDoorOpslaan(_edit);
      if (nieuw.length && !confirm(
        `${nieuw.join(' en ')} ${nieuw.length === 1 ? 'bestaat' : 'bestaan'} nog niet in deze campagne.\n\n`
        + `Opslaan maakt ${nieuw.length === 1 ? 'hem' : 'ze'} aan. Is dat de bedoeling?`)) return;
      await api.post('/progression/feature', {
        oud: _edit.oud, soort: _edit.soort, bron: _edit.bron, sub: _edit.sub,
        level: _edit.level, naam: _edit.naam.trim(), desc: _edit.desc,
        // `bron` is hierboven al de class/het species; de **vindplaats** is een
        // eigen veld, anders botsen twee betekenissen op één naam.
        herkomst: _edit.herkomst, bronTekst: _edit.bronTekst || '',
        // **De afbeelding ging hier niet mee.** Je koos er een in de editor,
        // drukte op opslaan, en er stond een leeg kaartje — en omdat de route
        // een ontbrekende `imgFocus` als "weghalen" leest, raakte je bij elke
        // bewerking ook het focuspunt kwijt van een plaatje dat er al stond.
        // Leeg betekent hier echt weg (de wisknop), vandaar `null` en niet ''.
        img: _edit.img || null, imgFocus: _edit.imgFocus || '',
        sluitAan: _edit.sluitAan || [], vereist: _edit.vereist || '',
        geeftSpreuk: (_edit.geeftSpreuk || []).filter(Boolean),
        eisen: _eisLijst(), geeft: _geeftLijst(),
        // **Alleen meesturen als de DM hem zette.** Ontbreekt het veld, dan
        // blijft het kaartje de tekst volgen; `null` haalt een eerdere keuze
        // er weer af (de knop *Volg de tekst*).
        acties: Array.isArray(_edit.acties) ? _edit.acties : null,
        // **Altijd meesturen, ook leeg.** Anders dan bij `acties` leidt de app
        // een tag nergens uit af, dus een lege lijst is een echte keuze van de
        // DM ("haal ze er allemaal af") en geen "weet ik niet".
        tags: tagsVan(_edit),
        // `null` haalt hem er weer af; zie de route.
        elkLevel: _edit.elkLevel ? true : null,
        // Een lege spreukregel is een rij waar je nog niets in getypt hebt.
        categorie: _edit.categorie || '', vereistLevel: _edit.vereistLevel || 0,
        // Eén blok gaat als object de deur uit, meer als lijst — zo blijft wat
        // er al stond letterlijk hetzelfde in het bestand.
        keuze: (() => { const l = _keuzeLijst(); return l.length === 1 ? l[0] : l; })(),
        // Bij een feat of Epic Boon: de bibliotheek mee, zodat de server hem
        // vastlegt als deze campagne er nog geen eigen had (zie de route).
        seedFeats: (_edit.soort === 'feat' || _edit.soort === 'boon') ? _bron?.feats : undefined,
      });
      window.app.closeModal();
      _all = null;
      await _load();
      // Óók de band: daar staat per subclass hoeveel features hij heeft en
      // hoeveel er alleen bij naam bekend zijn. Zonder dit bleef die teller op
      // de stand van vóór het opslaan staan.
      _bandHerteken();
      _refreshFilterBar();
      _paint();
    } catch (e) { alert('Opslaan mislukt: ' + e.message); }
  },
  async verwijder() {
    if (!_edit?.oud) return;
    // **Een wegwijzer staat niet in de campagne en valt dus niet te
    // verwijderen.** Hij komt uit `bronnen/features-elders.json`: alleen een
    // naam, zodat je ziet dát die feature bestaat en waar je hem naleest. De
    // route vond hem niet en meldde "Verwijderen mislukt: Niet gevonden" — een
    // foutmelding waar je niets mee kunt, terwijl er niets stuk is. Nu staat
    // er wat er aan de hand is, en wat je wél kunt doen.
    if (_edit.elders) {
      alert(`"${_edit.oud.naam}" staat niet in deze campagne.\n\n`
        + 'Het is een naam uit de meegeleverde lijst "bestaat elders" — die zegt alleen dát '
        + 'deze feature bestaat en in welk boek je hem naleest.\n\n'
        + 'Vul je er iets in (een beschrijving, een benefit), dan komt hij alsnog in jouw '
        + 'progressie te staan en kun je hem daarna wél weghalen.');
      return;
    }
    if (!confirm(`"${_edit.oud.naam}" verwijderen uit deze campagne?`)) return;
    try {
      await api.post('/progression/feature/verwijderen', _edit.oud);
      window.app.closeModal();
      _all = null;
      await _load();
      _bandHerteken();
      _refreshFilterBar();
      _paint();
    } catch (e) { alert('Verwijderen mislukt: ' + e.message); }
  },
  // De band verandert mee: zodra je typt wordt hij een kruimelpad met de weg
  // terug, en als je het veld leegmaakt staat je deur er weer. Zonder deze
  // hertekening bleef de oude laag staan onder de resultaten.
  search(q) {
    const had = _zoekt();
    _filters.q = q || '';
    if (_zoekt() || had) _zacht(() => { _bandHerteken(); _refreshFilterBar(); _paint(); });
  },
  // **De tekens als filter.** Aanvinken is *of*: gemeten dragen 681 van de 1148
  // getagde features er precies één, dus *en* zou bijna altijd niets opleveren.
  tagFilter(v) {
    const nu = new Set(_filters.tags);
    if (nu.has(v)) nu.delete(v); else nu.add(v);
    // In de volgorde van de catalogus, zodat de knop zijn tekens altijd in
    // dezelfde volgorde toont — die staat sinds 20 dec op alfabet.
    _filters.tags = TAGS.filter(t => nu.has(t.v)).map(t => t.v);
    _zacht(() => { _refreshFilterBar(); _paint(); });
  },
  tagsWis() { _filters.tags = []; _zacht(() => { _refreshFilterBar(); _paint(); }); },
  // De uitklapper houdt zijn eigen stand, want de balk wordt bij elk vinkje
  // opnieuw getekend. Zonder dit klapt hij dicht zodra je iets aanvinkt.
  tekensOpen(aan) { _tekensOpen = !!aan; },
  setSoort(k) { _filters.soort = k || null; _filters.bron = null; _filters.level = null; _zacht(() => { _refreshFilterBar(); _paint(); }); },
  setOproep(k) { _filters.oproep = k || null; _filters.bron = null; _filters.level = null; _zacht(() => { _refreshFilterBar(); _paint(); }); },
  // Op level of per sectie. Alleen de kijker heeft hier iets over te zeggen,
  // dus de keuze blijft in `localStorage` en gaat nooit naar de server.
  volgorde(v) {
    _volgorde = v === 'sectie' ? 'sectie' : 'level';
    try { localStorage.setItem('vdVolgorde', _volgorde); } catch { /* privémodus */ }
    _zacht();
  },
  setBron(b)  { _filters.bron = b || null; _filters.sub = null; _bandHerteken(); _paint(); },
  // Een klasse, volk of achtergrond uit de band. Een achtergrond heeft geen
  // eigen bron (ze staan allemaal onder "Backgrounds"), dus die zoeken we op
  // naam — dat is hetzelfde kaartje.
  // Een deur openen of sluiten. Alles wat eronder hing gaat mee terug, anders
  // sta je achter een andere deur nog op de class die je daarvoor koos.
  // `q` komt mee van een ander tabblad; van buiten (het menu) begin je schoon.
  deur(id, q = '') {
    // Een deur die ergens heen gaat in plaats van te filteren: de spreuken
    // hebben hun eigen scherm.
    const d = _DEUR(id);
    if (d?.sectie) { window.app?.switchSection?.(d.sectie); return; }
    _deur = id || null;
    _filters.bron = null; _filters.sub = null; _filters.soort = null; _filters.oproep = null;
    // Een deurwissel is een andere wereld: achter Backgrounds dragen 1 van de
    // 609 features een teken, dus een filter dat blijft staan geeft daar een
    // lege lijst zonder te zeggen waarom.
    _filters.level = null; _filters.q = q || ''; _filters.tags = []; _tekensOpen = false;
    _subAan = new Set(); _subKaart = null; _eldersOpen = false;
    _bandHerteken(); _refreshFilterBar(); _paint();
    _cinematisch();
    // De knop in de kop toont de deur waar je in staat; dit is geen
    // sectiewissel, dus die moet het hier zelf horen.
    window._naslagNavBij?.();
    _container?.scrollTo?.({ top: 0 });
  },
  // Eén class, species of background achter de open deur.
  kies(naam) {
    _filters.bron = naam || null;
    _filters.sub = null; _filters.level = null;
    // Terug bij dezelfde class staat je selectie er weer; bij een andere die
    // van díé class, of niets.
    _subAan = _subLaad(naam); _subKaart = [..._subAan].pop() || null; _eldersOpen = false;
    _filters.tags = []; _tekensOpen = false; _openKaart = null;
    _bandHerteken(); _refreshFilterBar(); _paint();
    _cinematisch();
    _container?.scrollTo?.({ top: 0 });
  },
  // Aanvinken: zijn features komen erbij in het raster hiernaast.
  subToggle(naam) {
    if (_subAan.has(naam)) {
      _subAan.delete(naam);
      if (_subKaart === naam) _subKaart = [..._subAan].pop() || null;
    } else {
      _subAan.add(naam);
      _subKaart = naam;      // het kaartje naast de class volgt wat je net koos
    }
    _subBewaar(_filters.bron);
    _zacht(() => { _bandHerteken(); _refreshFilterBar(); _paint(); });
    // Op een telefoon liggen de kaarten naast elkaar: schuif naar de nieuwe.
    const rij = _container?.querySelector('.nb-kaarten--2');
    if (rij && _subAan.has(naam)) rij.scrollLeft = rij.scrollWidth;
  },
  // Bekijken: de subclass **zelf**. Dit opende zijn eerste feature — je klikte
  // op Path of the Berserker en kreeg Frenzy, wat leest als een fout in de
  // gegevens. Nu komt zijn eigen uitleg bovenaan en staan de features eronder
  // als lijst; daar klik je door naar de feature die je wil.
  subBekijk(naam) { _kaartVenster('subclass', naam, _filters.bron); },
  // Hetzelfde venster voor elk kaartje in de band.
  kaartOpen(soort, naam, bron) { _kaartVenster(soort, naam, bron || _filters.bron || ''); },
  kiesSub(naam) { this.subToggle(naam); },
  // Tussen de kaartjes van de aangevinkte subklassen.
  // Bladeren door de aangevinkte kaartjes naast de class. **Via `_tweedeLaag`**,
  // want die weet of de tweede laag subclasses zijn (een class) of varianten
  // (een species). Dit keek rechtstreeks in `classes[...].subclasses`, dus bij
  // een species vond hij nooit iets en deden de pijltjes niets.
  subKaartBlader(richting) {
    const laag = _tweedeLaag(_filters.bron);
    const lijst = [..._subAan].filter(x => laag?.bak?.[x]);
    if (lijst.length < 2) return;
    const nu = Math.max(0, lijst.indexOf(_subKaart));
    _subKaart = lijst[(nu + richting + lijst.length) % lijst.length];
    _bandHerteken();
  },
  // Een afbeelding bij een class, een species of een subclass. Eén picker voor
  // alle drie: het is dezelfde handeling.
  // De knop op het kaartje: één venster voor alles.
  kaartBewerken(soort, naam, bron) { _uitlegVenster(soort, naam, bron || _filters.bron || ''); },
  // Een bladzijde verder op een kaartje. De stand staat op het kaartje zelf
  // (`data-blad`) en niet in een variabele hier: er staan er twaalf naast
  // elkaar, ze hertekenen bij elke filterwissel, en dan is "welke bladzijde
  // lag er ook alweer open" precies het soort boekhouding dat scheef gaat.
  //
  // Hij loopt rond: voorbij de laatste bladzijde ben je weer bij de plaat.
  // Rechtstreeks naar een bladzijde, via het knopje met zijn icoon.
  bladNaar(knop, i) {
    const kaart = knop.closest('.vk-kaart');
    if (!kaart) return;
    const n = Number(kaart.dataset.bladen) || 1;
    const doel = Math.max(0, Math.min(n - 1, i));
    kaart.dataset.blad = String(doel);
    kaart.style.setProperty('--vk-i', String(doel));
    kaart.querySelectorAll('.vk-blader .tegel-punt').forEach((s, j) => s.classList.toggle('is-aan', j === doel));
  },
  tegelReeks: (el, aan) => _tegelReeks(el, aan),
  // Een spreuk erbij of eraf bij "Geeft spreuk". De chips zijn de stand; het
  // zoekveld is alleen de ingang. Een naam die de bibliotheek niet kent mag
  // erin — een campagne mag eigen spreuken hebben — maar hij wordt wel
  // rechtgetrokken naar onze schrijfwijze, zodat de koppeling naar het
  // spreukenboek werkt.
  // ── Spells als regel in dezelfde lijst ───────────────────────────────────
  // Ze waren chips onder een eigen zoekveld; nu een rij zoals een gave en een
  // keuze. Een lege rij is het beginpunt: je drukt op *Spell* en typt erin.
  // **De knop maakt nu een benefit.** Een spreuk kon langs twee wegen binnen:
  // deze knop (een kale naam in `geeftSpreuk`) of *+ Benefit → Spell* (een
  // regel in `geeft`). Alleen die tweede draagt de casting ability en de
  // voorwaarden — "één keer per Long Rest zonder slot", "zonder Verbal
  // component" — en dat ontbrak hier dus, terwijl het bij Option wél kon.
  //
  // Wat er al als `geeftSpreuk` ligt blijft gewoon gelezen worden; alleen
  // nieuwe regels krijgen de rijkere vorm.
  spreukRijErbij() {
    _editorLees();
    _edit.geeft = [..._geeftLijst(), { soort: 'spreuk', naam: '' }];
    _editorHerteken();
  },
  // De naam uit de lijst halen zoals hij daar geschreven staat: typ je
  // "misty step", dan hoort er *Misty Step* te staan — de rest van de app
  // matcht op naam.
  spreukRijZet(i, waarde) {
    _editorLees();
    const naam = String(waarde || '').trim();
    const juist = (_spreukNamen || []).find(n => n.toLowerCase() === naam.toLowerCase()) || naam;
    const l = [...(_edit.geeftSpreuk || [])];
    l[i] = juist;
    _edit.geeftSpreuk = l;
    _editorHerteken();
  },
  spreukEraf(i) {
    _editorLees();
    const l = [...(_edit.geeftSpreuk || [])];
    l.splice(i, 1);
    _edit.geeftSpreuk = l;
    _editorHerteken();
  },
  // De beschrijving noemt de spells al tussen dubbele haken; alleen wat de
  // bibliotheek kent komt erbij, en nooit dubbel.
  //
  // **Ze gaan naar dezelfde lijst als de knop *+ Spell*.** Die twee knoppen
  // schreven in twee verschillende velden: *+ Spell* maakte een benefit-regel
  // (`geeft`, met *waarmee je hem cast* en de acht voorwaarden erbij), deze
  // vulde de oudere platte namenlijst `geeftSpreuk`. Dezelfde handeling, twee
  // vormen — en dat is precies de "één plek"-regel geschonden: de weergave
  // moest ze allebei lezen en samenvoegen, de editor toonde twee soorten rij,
  // en de rijen van de een misten wat de ander wél kon bewaren. Nu is er één
  // lijst; `geeftSpreuk` wordt alleen nog **gelezen**, voor wat er al ligt.
  // **De worpen uit de tekst**, als voorstel. Zelfde patroon als de knop
  // hierboven en als de actiepillen: de app leest wat er staat, de DM tekent
  // af. De zeef zit in `worpenUitTekst` (geeft.js) en is er een die *weigert*
  // bij twijfel — "until you finish 2d4 Long Rests" is geen schade. Gemeten
  // over deze campagne: 107 van de 1552 features leveren er een op, 19 met een
  // trap per level.
  worpenUitTekst() {
    _editorLees();
    const gevonden = worpenUitTekst(_edit.desc);
    if (!gevonden.length) { window._showToast?.('Geen worp met schade of genezing in de tekst gevonden'); return; }
    const l = _geeftLijst();
    // Dezelfde worp op hetzelfde level staat er al; de rest komt erbij. Zo kan
    // je de knop twee keer indrukken zonder dubbele regels.
    const al = new Set(l.filter(d => d.soort === 'worp')
      .map(d => `${String(d.worp || '').toLowerCase()}@${Number(d.level) || 0}`));
    const erbij = gevonden.filter(d => !al.has(`${d.worp}@${Number(d.level) || 0}`));
    if (!erbij.length) { window._showToast?.('Die staan er al'); return; }
    _edit.geeft = [...l, ...erbij];
    window._showToast?.(`${erbij.length} ${erbij.length === 1 ? 'worp' : 'worpen'} erbij`);
    _editorHerteken();
  },
  spreukenUitTekst() {
    _editorLees();
    const gevonden = _spreukenInTekst(_edit.desc);
    if (!gevonden.length) { window._showToast?.('Geen spells in de tekst gevonden'); return; }
    const l = _geeftLijst();
    const al = new Set([
      ...l.filter(d => d.soort === 'spreuk').map(d => String(d.naam || '').toLowerCase()),
      ...(_edit.geeftSpreuk || []).filter(Boolean).map(n => n.toLowerCase()),
    ]);
    const erbij = gevonden.filter(n => !al.has(n.toLowerCase()));
    if (!erbij.length) { window._showToast?.('Die staan er al'); return; }
    _edit.geeft = [...l, ...erbij.map(naam => ({ soort: 'spreuk', naam }))];
    window._showToast?.(`${erbij.length} spell${erbij.length === 1 ? '' : 's'} erbij`);
    _editorHerteken();
  },
  blader(knop, richting) {
    const kaart = knop.closest('.vk-kaart');
    if (!kaart) return;
    const n = Number(kaart.dataset.bladen) || 1;
    const i = ((Number(kaart.dataset.blad) || 0) + richting + n) % n;
    kaart.dataset.blad = String(i);
    kaart.style.setProperty('--vk-i', String(i));
    kaart.querySelectorAll('.vk-blader .tegel-punt').forEach((s, j) => s.classList.toggle('is-aan', j === i));
  },
  // Zelf verzonnen heeft geen boek, dus dan is de vraag er niet. Het
  // maakvenster tekent zichzelf opnieuw bij zo'n wissel; dit venster is één
  // formulier dat blijft staan, dus hier schuift alleen die ene rij weg.
  herkomstGewisseld(waarde) {
    const rij = document.getElementById('vd-houder-boekrij');
    if (rij) rij.hidden = waarde === 'zelfbedacht';
  },

  // Een afbeelding kiezen vanuit dat venster. Hij wordt meteen vastgelegd —
  // anders zou de focuskiezer naar een bestand wijzen dat nog nergens staat —
  // en daarna tekent het venster zichzelf opnieuw met de kiezer erin.
  kaartBeeld(soort, naam) {
    if (!window.mediaPicker?.open) { alert('Mediabibliotheek niet beschikbaar'); return; }
    window.mediaPicker.open({
      type: 'afbeelding',
      suggestedName: soort + '-' + String(naam).toLowerCase(),
      onSelect: async (srcId) => {
        try {
          await _kaartBeeldZet(soort, naam, { id: srcId, focus: '' });
          // **Niet het hele venster hertekenen.** Dat deed het eerst, en dan
          // was de beschrijving die je net had getypt weg — en schreef
          // *Bewaren* daarna de oude tekst terug over de nieuwe heen.
          _beeldBlokVernieuwen(soort, naam, { id: srcId, focus: '' });
        } catch (e) { window._showToast?.('Instellen mislukt: ' + (e.message || e)); }
      },
    });
  },
  async kaartBeeldWeg(soort, naam) {
    try {
      await _kaartBeeldZet(soort, naam, null);
      _beeldBlokVernieuwen(soort, naam, null);
    } catch (e) { alert('Weghalen mislukt: ' + e.message); }
  },

  // De uitleg bij een species, net als bij een subclass.
  volkUitleg(volk) { _uitlegVenster('species', volk, ''); },
  // Een zegening of gunst onthullen. Langs dezelfde weg als in het archief,
  // inclusief de waarschuwing als iemand hem draagt; alleen het verversen is
  // hier anders, want we staan in het Heldenboek.
  async zichtbaarheid(id, ev) {
    try {
      await window._toggleVis?.('voorwerpen', id, ev);
      _all = null;
      await _load(); await _klasseExtra();
      _paint();
    } catch (e) { alert('Niet gelukt: ' + e.message); }
  },
  // Een zegening of gunst onthullen. Langs dezelfde weg als in het archief,
  // inclusief de waarschuwing als iemand hem draagt; alleen het verversen is
  // hier anders, want we staan in het Heldenboek.
  async zichtbaarheid(id, ev) {
    try {
      await window._toggleVis?.('voorwerpen', id, ev);
      _all = null;
      await _load(); await _klasseExtra();
      _paint();
    } catch (e) { alert('Niet gelukt: ' + e.message); }
  },
  // Het focuspunt van de afbeelding op een kaart. Dezelfde kiezer als bij een
  // spreuk, een kaartje en de aktebanner — één plek waar dit gekozen wordt.
  // Een zegening of gunst onthullen. Langs dezelfde weg als in het archief,
  // inclusief de waarschuwing als iemand hem draagt; alleen het verversen is
  // hier anders, want we staan in het Heldenboek.
  async zichtbaarheid(id, ev) {
    try {
      await window._toggleVis?.('voorwerpen', id, ev);
      _all = null;
      await _load(); await _klasseExtra();
      _paint();
    } catch (e) { alert('Niet gelukt: ' + e.message); }
  },
  // Een zegening of gunst onthullen. Langs dezelfde weg als in het archief,
  // inclusief de waarschuwing als iemand hem draagt; alleen het verversen is
  // hier anders, want we staan in het Heldenboek.
  async zichtbaarheid(id, ev) {
    try {
      await window._toggleVis?.('voorwerpen', id, ev);
      _all = null;
      await _load(); await _klasseExtra();
      _paint();
    } catch (e) { alert('Niet gelukt: ' + e.message); }
  },
  // Het focuspunt van de afbeelding op een kaart. Dezelfde kiezer als bij een
  // spreuk, een kaartje en de aktebanner — één plek waar dit gekozen wordt.
  kaartFocus(soort, naam) {
    const huidig = _hbBeeldRuw(soort, naam);
    if (!huidig?.id) return;
    window.app.openModal(`Focuspunt — ${naam}`, '', `
      <div class="dm-feature-section" style="margin:0">
        <p class="dm-hint">Welk deel van de afbeelding op de kaart te zien is. Sleep het kruis naar wat er niet af mag vallen.</p>
        ${window._fpBlokHtml?.({
          src: `/api/files/${esc(huidig.id)}`,
          value: huidig.focus || '50% 50%',
          previews: [{ cls: 'fp-prev--hoog', label: 'De kaart' }],
        }) || ''}
        <div class="dm-feature-row" style="margin-top:10px">
          <button class="dm-btn dm-btn-primary" onclick="window.vaardigheden.bewaarKaartFocus('${escArg(soort)}','${escArg(naam)}')">${icon('save')} Bewaren</button>
        </div>
      </div>`);
  },
  async bewaarKaartFocus(soort, naam) {
    const focus = window._fpWaarde?.() || document.getElementById('fp-value')?.value || '50% 50%';
    const huidig = _hbBeeldRuw(soort, naam);
    if (!huidig?.id) return;
    const bak = _HB_BAK[soort];
    const veld = soort === 'subclass' ? 'subclassen' : soort === 'species' ? 'species' : 'klassen';
    try {
      await api.saveHeldenboek({ [veld]: { [naam]: { id: huidig.id, focus } } });
      const m = window.app?.state?.meta;
      if (m) { m.heldenboek = m.heldenboek || {}; m.heldenboek[bak] = { ...(m.heldenboek[bak] || {}), [naam]: { id: huidig.id, focus } }; }
      window.app.closeModal();
      _bandHerteken();
    } catch (e) { alert('Bewaren mislukt: ' + e.message); }
  },
  // Een subclass uit de elders-lijst in deze campagne zetten. Alleen de naam en
  // het boek: de tekst hoort in dat boek te blijven.
  async eldersAan(naam, boek) {
    try {
      await api.nieuweHouder({ soort: 'subclass', naam, bron: _filters.bron || '', boek, herkomst: 'overgenomen' });
    } catch (e) {
      // Bestaat hij al, dan is dat precies wat we wilden en gaan we door.
      if (!/bestaat al/i.test(e.message || '')) { alert('Toevoegen mislukt: ' + e.message); return; }
    }
    _all = null;
    await _load(); await _klasseExtra();
    _subAan.add(naam);
    _bandHerteken(); _refreshFilterBar(); _paint();
  },
  // Een worptabel uit een vaardigheidstekst in de tafelbibliotheek zetten.
  // Een **kopie**, net als bij een |-tabel in een akte: de tekst van de
  // feature blijft zoals hij is, anders verandert het bewaren stilzwijgend wat
  // er op het kaartje staat.
  // Groot bekijken opent wat er **nu** staat: de keten kan doorgeschoven zijn
  // naar het beeld van de class omdat het eigen bestand weg is.
  beeldGroot() {
    const img = document.querySelector('#modal-overlay .detail-hero-img');
    if (img?.src) window.app.openLightbox(img.getAttribute('src'), '');
  },
  async tabelBewaren(nr) {
    const t = _tabelBak[nr];
    if (!t) return;
    const regels = [t.kop, ...t.rijen].map(r => '| ' + r.join(' | ') + ' |');
    const tafel = window.tafels?.uitMarkdown?.(regels, t.naam || '');
    if (!tafel) { alert('Dit is geen worptabel — de eerste kolom hoort een steen te noemen (d6, d100).'); return; }
    try {
      await api.post('/tables', tafel);
      window._showToast?.(`"${tafel.name}" staat nu in de Tafels-tab.`);
    } catch (e) { alert('Bewaren mislukt: ' + (e.message || e)); }
  },
  // Een variant die we bij naam kennen bij dit species zetten. Zelfde gebaar
  // als bij een subclass uit een ander boek, en nodig omdat een species dat er
  // al stond zijn varianten niet vanzelf meekrijgt — Genasi stond er met één
  // trait en zonder zijn Air/Earth/Fire/Water.
  async variantAan(volk, naam) {
    try {
      await api.nieuweHouder({ soort: 'variant', naam, bron: volk, herkomst: 'overgenomen' });
    } catch (e) {
      if (!/bestaat al/i.test(e.message || '')) { alert('Toevoegen mislukt: ' + e.message); return; }
    }
    _all = null;
    await _load(); await _klasseExtra();
    _subAan.add(naam);
    _bandHerteken(); _refreshFilterBar(); _paint();
    window._showToast?.(`${naam} staat nu bij ${volk}.`);
  },
  // Een species uit de lijst "bestaat elders" in deze campagne zetten. Daarna
  // staat hij tussen de andere, met zijn traits uit de voorraadlijst.
  async volkAan(naam) {
    try {
      await api.nieuweHouder({ soort: 'species', naam, herkomst: 'overgenomen' });
    } catch (e) {
      if (!/bestaat al/i.test(e.message || '')) { alert('Toevoegen mislukt: ' + e.message); return; }
    }
    // En zijn varianten, waar we die bij naam kennen. Een Genasi zónder zijn
    // Air/Earth/Fire/Water is een leeg kaartje met één trait: bij dit volk zit
    // alles in de variant, net als bij een subclass.
    for (const v of _eldersVarianten(naam)) {
      try { await api.nieuweHouder({ soort: 'variant', naam: v, bron: naam, herkomst: 'overgenomen' }); }
      catch { /* bestaat al, of hij wil hem niet — het volk staat er en dat is de hoofdzaak */ }
    }
    _all = null;
    await _load(); await _klasseExtra();
    _bandHerteken(); _refreshFilterBar(); _paint();
    window._showToast?.(`${naam} staat nu in deze campagne.`);
  },
  // De uitleg van een subclass: wát het is, los van wat het geeft.
  subUitleg(sub) { _uitlegVenster('subclass', sub, _filters.bron); },
  // Een feature openen vanuit het subclassvenster: het ene venster sluit, het
  // andere komt ervoor in de plaats. Twee modals over elkaar is geen stapel
  // die je nog terug kunt lopen.
  // ── Van buiten het Heldenboek ──────────────────────────────────────────
  // Een feat, een boon, een class feature: ze zijn allemaal een kaartje hier,
  // en `[[Epic Boon of Combat Prowess]]` hoort dus overal te werken — niet
  // alleen in een vaardigheidstekst. Twee haken naar buiten: één om de namen
  // op te halen (voor de suggestielijst bij `[[`) en één om er een te openen.
  //
  // De lijst laadt lui, net als de spreukenbibliotheek: wie het Heldenboek
  // nooit opent hoeft er niet op te wachten.
  async namen() {
    if (!_all) { try { await _load(); } catch { return []; } }
    return (_all || []).map(x => ({ naam: x.naam, soort: x.soort, key: x.key }));
  },
  async openOpNaam(naam) {
    if (!_all) { try { await _load(); } catch { return; } }
    const laag = String(naam || '').trim().toLowerCase();
    const doel = (_all || []).find(x => String(x.naam).toLowerCase() === laag);
    if (doel) _open(doel.key);
  },
  uitKaartVenster(key, soort, naam, bron) {
    window.app.closeModal?.();
    // De houder gaat mee, zodat het featurevenster een weg terug heeft. Twee
    // vensters over elkaar is geen stapel die je nog terug kunt lopen; één
    // venster met een kruimel wel.
    const vanWaar = soort ? { houder: true, soort, naam, bron: bron || '' } : null;
    setTimeout(() => _open(key, vanWaar), 40);
  },
  // Het tabblad Spellcasting. Alleen een andere soort of een ander beginlevel
  // tekent opnieuw; een getal in de tabel past alleen de cellen eronder aan.
  castSoort(v) { SC.kies(_castStand, v, _castData); _castHerteken('sc-soort'); },
  castBoek() { SC.terugNaarBoek(_castStand); _castHerteken('sc-soort'); },
  castVeld(veld, v) { SC.zetVeld(_castStand, veld, v); if (veld === 'vanaf') _castHerteken('sc-vanaf'); },
  castLijst(b) {
    SC.zetVeld(_castStand, 'lijst', b.dataset.lijst);
    const aan = _castStand.c.lijst.includes(b.dataset.lijst);
    b.classList.toggle('is-aan', aan); b.setAttribute('aria-pressed', aan);
  },
  castCel(el) {
    const [kolom, l] = el.dataset.cel.split(':'), uit = SC.zetCel(_castStand, kolom, l, el.value);
    for (const n of uit.levels) {
      const vak = document.querySelector(`#sc-paneel [data-cel="${kolom}:${n}"]`); if (!vak) continue;
      vak.value = uit.waarde || '';
      if (vak !== el) { vak.classList.remove('sc-mee'); void vak.offsetWidth; vak.classList.add('sc-mee'); }
    }
  },
  async bewaarUitleg(soort, naam, bron) {
    // Eerst de naam, als die veranderd is: de rest wordt daarna onder de
    // nieuwe naam weggeschreven. Andersom zou de beschrijving bij de oude
    // naam belanden en meteen daarna meeverhuizen — of niet, als het
    // hernoemen stukloopt.
    const getikt = (document.getElementById('vd-houder-naam')?.value || '').trim();
    if (getikt && getikt !== naam) {
      try {
        const r = await api.post('/progression/houder/hernoemen',
          { soort, naam, bron, nieuweNaam: getikt });
        const oudeNaam = naam;
        naam = r?.naam || getikt;
        // Waar je stond wees nog naar de oude naam: de open class in de band,
        // en de aangevinkte subclasses. Zonder dit kijk je na het opslaan naar
        // een lege lijst.
        if (_filters.bron === oudeNaam) _filters.bron = naam;
        if (_subAan.delete(oudeNaam)) _subAan.add(naam);
        if (_subKaart === oudeNaam) _subKaart = naam;
        if (r?.meegegaan?.length) {
          window._showToast?.(`Hernoemd; ${r.meegegaan.length === 1 ? 'één personage ging' : `${r.meegegaan.length} personages gingen`} mee.`);
        }
      } catch (e) { alert('Hernoemen mislukt: ' + (e.message || e)); return; }
    }
    const desc = document.getElementById('vd-houder-desc')?.value || '';
    // De kerngegevens gaan als geheel mee: wat je leegmaakt valt terug op de
    // bron, wat je invult geldt hier. `d8` en `8` allebei goed — een hit die
    // schrijf je nu eenmaal met een d ervoor.
    const basis = _basisUitFormulier();
    const onderdelen = _bgUitFormulier();
    const herkomst = document.getElementById('vd-houder-herkomst')?.value || '';
    // Alleen de uitzondering wordt vastgelegd: aangevinkt is wat de app toch
    // al deed, en dan hoort er niets in de data te komen staan.
    const vinkje = document.getElementById('vd-houder-variantmoet');
    const variantVerplicht = vinkje ? vinkje.checked : undefined;
    // Zelf verzonnen heeft geen boek. Stond er een omdat je hem eerst
    // overgenomen noemde, dan hoort die weg te gaan en niet onzichtbaar te
    // blijven staan.
    const boek = herkomst === 'zelfbedacht' ? '' : (document.getElementById('vd-houder-boek')?.value || '');
    const ondertitel = document.getElementById('vd-houder-onder')?.value || '';
    const kleur = document.getElementById('vd-houder-kleur')?.value || '';
    // Het focuspunt staat in hetzelfde venster, dus het gaat in dezelfde klik
    // mee. Twee keer opslaan voor één bewerking voelt als een fout van de app.
    const beeldId = document.getElementById('vd-kaart-bewerk')?.dataset.beeld || '';
    if (beeldId) {
      const focus = window._fpWaarde?.() || '50% 50%';
      try { await _kaartBeeldZet(soort, naam, { id: beeldId, focus }); } catch { /* het beeld is bijzaak */ }
    }
    try {
      await api.put('/progression/houder', { soort, naam, bron, desc, boek, ondertitel, kleur,
        herkomst, basis, onderdelen, spellcasting: SC.uitvoer(_castStand),
        ...(variantVerplicht === undefined ? {} : { variantVerplicht }) });
      window.app.closeModal();
      _all = null; await _load(); await _klasseExtra();
      _bandHerteken(); _refreshFilterBar(); _paint();
    } catch (e) { alert('Bewaren mislukt: ' + e.message); }
  },
  // Een class, subclass, species of background weghalen — met alles wat eronder
  // hangt. Wat dat is telt de client zelf uit wat hij al heeft, zodat je vóór
  // de klik leest hoeveel je kwijtraakt in plaats van erna.
  async verwijderHouder(soort, naam, bron) {
    const h = _houderVan(soort, naam, bron);
    const tel = (x) => Object.values(x?.levels || {}).reduce((t, a) => t + (a || []).length, 0);
    const subs = soort === 'class' ? Object.keys(h?.subclasses || {}) : [];
    let features = tel(h);
    for (const sub of subs) features += tel(h.subclasses[sub]);
    const erbij = [
      subs.length ? `${subs.length} subclass${subs.length === 1 ? '' : 'es'}` : '',
      features ? `${features} feature${features === 1 ? '' : 's'}` : '',
    ].filter(Boolean).join(' en ');
    if (!confirm(`"${naam}" verwijderen uit deze campagne?` + (erbij ? `\n\nDaar gaat ${erbij} mee weg.` : ''))) return;

    const stuur = (toch) => api.post('/progression/houder/verwijderen', { soort, naam, bron, toch });
    try {
      try { await stuur(false); }
      catch (e) {
        // In gebruik: de server noemt bij wie. Dat is geen fout maar een vraag.
        const wie = e?.data?.gebruik;
        if (!wie?.length) throw e;
        if (!confirm(`${naam} staat nog bij ${wie.join(', ')}.\n\nToch verwijderen? Dan houden zij een ${soort} die nergens meer op slaat.`)) return;
        await stuur(true);
      }
      window.app.closeModal();
      // Je keek naar het kaartje dat net weg is: terug naar de laag erboven.
      _filters.bron = '';
      _all = null; await _load();
      _bandHerteken(); _refreshFilterBar(); _paint();
    } catch (e) { alert('Verwijderen mislukt: ' + (e.message || e)); }
  },
  // Een beeld bij één class. Staat los van de vier deurkaarten: dit is het
  // portret van de Barbarian, niet van "Classes".
  // Een beeld bij een van de vier kaarten.
  deurBeeld(id) {
    if (!window.mediaPicker?.open) { alert('Mediabibliotheek niet beschikbaar'); return; }
    window.mediaPicker.open({
      type: 'afbeelding',
      suggestedName: 'heldenboek-' + id,
      onSelect: async (srcId) => {
        try {
          const r = await api.saveDeurbeeld(`naslag:${id}`, srcId);
          const m = window.app?.state?.meta;
          if (m) m.deurbeelden = r.deurbeelden || {};
          _bandHerteken();
        } catch (e) { window._showToast?.('Instellen mislukt: ' + (e.message || e)); }
      },
    });
  },
  // Blijft bestaan voor wie er van buiten naartoe springt (een feat die naar
  // zijn class wijst, de level-up-omslag).
  bandKies(groep, naam) {
    if (!groep || !naam) { this.deur(null); return; }
    _deur = groep === 'background' ? 'background' : groep === 'species' ? 'species' : 'class';
    _filters.q = ''; _filters.soort = null; _filters.oproep = null; _filters.level = null;
    _filters.bron = naam; _filters.sub = null; _filters.tags = []; _tekensOpen = false;
    // Ook hier de bewaarde selectie: dit is de tweede weg naar een class (vanaf
    // het spelersblad, de level-up-omslag), en twee ingangen die iets anders
    // doen lopen uit elkaar.
    _subAan = _subLaad(naam); _subKaart = [..._subAan].pop() || null; _eldersOpen = false;
    _bandHerteken(); _refreshFilterBar(); _paint();
    window._naslagNavBij?.();
  },
  // Naar de spreukenbibliotheek met de zeef al op deze klasse — zelfde gebaar
  // als de knop in de level-up-omslag.
  // Vanaf een feat naar de klasse waar hij bij hoort: het venster dicht en de
  // band eronder springt erheen.
  naarKlasse(klasse) {
    window.app.closeModal?.();
    this.bandKies('class', klasse);
    _container?.scrollTo?.({ top: 0 });
  },
  // ── Je eigen invoer meenemen ──
  // Wat een DM intikt — subklasseteksten, eigen features, afbeeldingen — blijft
  // nu in zijn campagne. Dit pakt het in één bestand, zodat hij het mee kan
  // nemen naar zijn volgende campagne of kan geven aan wie hetzelfde boek heeft.
  //
  // **Geen knop meer in het Heldenboek** (6 okt 2026). Niemand begreep waarom
  // een downloadpijl juist daar stond, en het hoort ook niet alleen daar:
  // spreuken, tafels en kaartjes hebben hetzelfde probleem. Het wordt één
  // plek voor de hele app — zie docs/todo.md, "Meenemen & overnemen". Tot die
  // tijd blijft dit staan met zijn endpoints en tests: aan te roepen vanuit de
  // console, niet vanaf het scherm. Dit is dus geen dode code die weg mag.
  deelVenster() {
    window.app.openModal('Meenemen of overnemen', '', `
      <div class="dm-feature-section" style="margin:0">
        <div class="dm-section-label">Uitpakken</div>
        <p class="dm-hint">Alles wat jij hier zelf hebt ingetikt gaat in één bestand: eigen classes en subclasses, de teksten, wat je bij een feat invulde en de afbeeldingen die je koos. Daarmee neem je het mee naar een andere campagne, of geef je het aan een andere DM.</p>
        <label class="dm-form-checkbox"><input type="checkbox" id="vd-exp-alles">
          <span>Ook overgenomen materiaal meenemen</span></label>
        <p class="dm-hint">Standaard gaat alleen mee wat je bij <em>Herkomst</em> op <strong>Zelf verzonnen</strong> zette. Overgenomen tekst — uit het Player's Handbook bijvoorbeeld — hoort niet gepubliceerd te worden; neem die alleen mee naar je eigen campagnes, of naar iemand die het boek ook heeft.</p>
        <label class="dm-form-checkbox"><input type="checkbox" id="vd-exp-beeld" checked>
          <span>Afbeeldingen meenemen</span></label>
        <p class="dm-hint">Ze gaan mee in het bestand zelf, want een verwijzing betekent in een andere campagne niets. Dat maakt het bestand wel groot; zet het uit als je alleen de teksten wilt.</p>
        <div class="dm-feature-row" style="margin-top:8px">
          <button class="dm-btn dm-btn-primary" onclick="window.vaardigheden.exporteer()">${icon('save')} Uitpakken</button>
        </div>

        <div class="dm-section-label" style="margin-top:16px">Inpakken</div>
        <p class="dm-hint">Een bestand van een andere DM inlezen. Wat hier al staat blijft staan, tenzij je het laat overschrijven.</p>
        <label class="dm-form-checkbox"><input type="checkbox" id="vd-imp-over">
          <span>Bestaande teksten overschrijven</span></label>
        <div class="dm-feature-row" style="margin-top:8px">
          <input type="file" id="vd-imp-bestand" accept="application/json,.json" style="font-size:12px">
          <button class="dm-btn dm-btn-ghost" onclick="window.vaardigheden.importeer()">${icon('arrow-up-right')} Inlezen</button>
        </div>
      </div>`);
  },
  async exporteer() {
    const alles = document.getElementById('vd-exp-alles')?.checked ? '1' : '0';
    const beelden = document.getElementById('vd-exp-beeld')?.checked ? '1' : '0';
    try {
      const d = await api.get(`/progression/export?alles=${alles}&beelden=${beelden}`);
      if (!d.regels?.length) { alert('Er is niets om mee te nemen. Vink eventueel "ook overgenomen materiaal" aan.'); return; }
      const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `progressie-${(d._uit || 'campagne').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      window._showToast?.(`${icon('check')} ${d.regels.length} stuks ingepakt${d._teGroot ? ` · ${d._teGroot} afbeelding(en) te groot en overgeslagen` : ''}.`);
    } catch (e) { alert('Uitpakken mislukt: ' + e.message); }
  },
  async importeer() {
    const inp = document.getElementById('vd-imp-bestand');
    const bestand = inp?.files?.[0];
    if (!bestand) { alert('Kies eerst een bestand.'); return; }
    let data;
    try { data = JSON.parse(await bestand.text()); }
    catch { alert('Dat is geen leesbaar JSON-bestand.'); return; }
    data.overschrijf = !!document.getElementById('vd-imp-over')?.checked;
    try {
      const r = await api.post('/progression/import', data);
      window.app.closeModal();
      _all = null; await _load(); _refreshFilterBar(); _bandHerteken(); _paint();
      alert(`Ingelezen: ${r.nieuw} nieuw, ${r.bijgewerkt} bijgewerkt, ${r.overgeslagen} overgeslagen` +
            (r.beelden ? `, ${r.beelden} afbeelding(en)` : '') + '.');
    } catch (e) { alert('Inlezen mislukt: ' + e.message); }
  },
  // **De tabel staat achter een knop.** Twintig rijen maakten de klassekaart
  // twee schermen lang, ook mét een schuifbak: de kaart hoort zijn gewone
  // formaat te houden en de tabel sla je erbij op het moment dat je hem nodig
  // hebt. In het venster is er wél ruimte, dus daar mag hij hoger worden.
  // Het spel van een class, ook voor wie hem niet speelt. Alles staat er;
  // wat je erin doet gaat nergens heen (api.js houdt `characters/kijk` tegen).
  async klasseSpel(klasse, spel) {
    if (!window._klasseSpel) return;
    const ok = await window._klasseSpel.open(klasse, spel).catch(() => false);
    if (!ok) window._showToast?.('Dat spel ging niet open.');
  },
  // Het statblok van een opgeroepen wezen, vanuit een link in de tekst.
  async wezen(naam) {
    const w = await _wezenHalen(naam);
    if (!w) { window._showToast?.(`Het statblok van ${naam} staat hier niet.`); return; }
    window.app.openModal(w.name, '', `<div class="sb-modal-body">${
      renderStatblock({ name: w.name, statblock: w.statblock }, { kop: false })}</div>`);
  },
  klasseTabel(klasse) {
    const html = _klasseTabelHtml(klasse, true);
    if (!html) return;
    window.app.openModal(`${klasse} · per level`, '', html);
  },
  // **Waaruit een class laat kiezen.** Zelfde vorm als de class table: achter
  // een knop, want het zijn twaalf regels die het kaartje anders uitrekken.
  // De namen staan in `bronnen/klassekeuzes.json` en hun tekst nergens — die
  // komt uit een boek. Zo werd het ook gevraagd: de Blood Curses ontbraken
  // terwijl *Blood Maledict* er wel staat.
  klassekeuze(klasse, label = '', sub = '') {
    const html = _klassekeuzeHtml(klasse, label, sub);
    if (html) window.app.openModal(`${sub || klasse} · ${label || _klassekeuzesVan(klasse, sub)[0].label}`, '', html);
  },
  // Een eigen optie mag weg, met haar plaat en aantekening erbij.
  async optieWeg(key) {
    const it = (_all || []).find(x => x.key === key && x.eigenKeuze);
    if (!it || !confirm(`${it.naam} verwijderen uit ${it.sectie}? Zijn tekst en afbeelding gaan mee.`)) return;
    try {
      const gelijk = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
      // De plaat en aantekening hangen aan de naam. Draagt een andere optie die
      // naam ook, dan blijven ze staan.
      const sl = _bakSleutel(it), bak = window.app?.state?.meta?.naslagkaarten || {};
      if (bak[sl] && !_all.some(x => x !== it && _bakSleutel(x) === sl)) {
        await api.put('/meta/naslagkaart', { soort: it.soort, naam: _bakNaam(it), beeld: '', tekst: '', tags: [], acties: [] });
        delete bak[sl];
      }
      await _bewaarOpties((window.app?.state?.meta?.klassekeuzes || []).filter(o =>
        !(gelijk(o.klasse, it.bron) && gelijk(o.subklasse, it.sub) && gelijk(o.naam, it.naam))));
    } catch (e) { alert('Verwijderen mislukt: ' + (e?.message || e)); }
  },
  naarSpreuken(klasse) {
    // Hij staat nu ook in het venster achter een kaartje; dat moet dicht, want
    // anders sta je op het spreukentabblad met de kaart er nog overheen.
    window.app.closeModal?.();
    window.spreuken?.zetFilter?.({ klasse });
    window.app.switchSection('spreuken');
    setTimeout(() => window.spreuken?.zetFilter?.({ klasse }), 400);
  },
  // Oude naam, voor aanroepen van buiten dit bestand.
  bandSub(naam) { this.kiesSub(naam); },
  setLevel(l) { _filters.level = (l === null ? null : Number(l)); _zacht(() => { _refreshFilterBar(); _paint(); }); },
  toggleLevels() { _levelsOpen = !_levelsOpen; _refreshFilterBar(); },
};

export async function renderVaardigheden(container) {
  _container = container || document.getElementById('section-vaardigheden');
  if (!_container) return;
  { const o = window._overgang; o.wacht(_container, o.skelet.kop() + o.skelet.deuren(), '#vaardig-grid'); }
  // Eerst de voorraadnamen, dan pas de lijst: `_load` zet de features van wat
  // elders staat als kaartjes in het raster, en daarvoor moet die lijst er zijn.
  await _eldersLaden();
  await _load();
  await _klasseExtra();
  if (window.app?.state?.activeSection !== 'vaardigheden') return;   // tijdens het laden gewisseld

  await _vanJouLaden();
  if (window.app?.state?.activeSection !== 'vaardigheden') return;

  // Dezelfde kop als het archief. Hij heet *Naslag* en niet Heldenboek: dat zegt
  // wat je er doet. De sectiesleutel en de module blijven `vaardigheden`.
  _container.innerHTML = `
    ${window._nb.kopHtml(_deur || nb.BEGIN, _filters.q, _nbWoord(), 'window.vaardigheden.search(this.value)', `
      ${_kompasHtml()}
      ${window._helpBtn?.('vaardigheden') ?? ''}
      ${isDM() ? `<button class="sbs-add-btn" onclick="window.vaardigheden.nieuw()" title="Iets toevoegen aan de naslag">${icon('plus')}</button>` : ''}`)}
    <div class="kb-strook"></div>
    <div class="spreuk-wrap">
      <div id="vaardig-band">${_bandHtml()}</div>
      ${_filterBar()}
      <!-- tegel-raster: dezelfde kolommen en dezelfde 3:4-tegels als in het
           archief en het bestiarium. (Geen backticks: template literal.) -->
      <div class="cards-grid tegel-raster grid" id="vaardig-grid"></div>
    </div>`;
  _bandLezers(_container);
  _paint();
}
