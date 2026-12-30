/**
 * render-progressie.js — Skill trees / klasse-progressie op het personagetabblad
 */

import { api } from './api.js?v=334';
import * as tabs from './bladtabs.js?v=5';
import * as bij from './bijhouden.js?v=2';
import { beheert } from './blad.js?v=5';
import { groeiVan } from './feature-groei.js?v=1';
import { eisenUit, eisenStand, groepTekst, kennisVan, stilAlsGehaald, momentVan } from './eisen.js?v=10';
import { ACTIE_SOORTEN, actiesVan, geeftTekst, voorstelVoorBlad, deelTekst as geeftDeelTekst, landtOpBlad, isVoorwaardelijk, keuzeWoord, kiesTerugZin, worpVoorLevel, worpTekst, worpFormule, worpWatVan, worpWatIcoon, worpGroepen } from './geeft.js?v=62';

// ── Hulpfuncties ───────────────────────────────────────────────────
const esc  = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// In een inline handler (`onclick="f('…')"`) decodeert de browser eerst het
// attribuut en voert dan de JavaScript uit: `esc()` alleen laat een apostrof
// de string sluiten. Eerst JS-escapen, dan HTML. Zie scripts/onclick-escapen.js.
const escArg = s => esc(typeof s === 'string' ? s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') : s);
const icon = (...a) => window.icon(...a);
const isDM = () => !!window.app?.isDM?.();

// Minimale markdown → HTML converter voor SRD-tekst
// De SRD-teksten komen uit een pdf en dragen de afbreekstreepjes van dáár mee:
// "Ar- mor Class", "Consti- tution". Op het printbare blad haalt `schoon()` in
// lib/character-sheet.js ze weg; hier hoort dat net zo goed te gebeuren, want
// het is dezelfde tekst. Alleen een streepje mét spatie erna en kleine letters
// eromheen — "half-elf" en "level-2" blijven dus staan.
const _schoonTekst = t => String(t ?? '').replace(/([a-z])-\s+([a-z])/g, '$1$2');

function _md(text) {
  text = _schoonTekst(text);
  if (!text) return '';
  let s = esc(text);
  // Bold (**text**)
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Cursief met één asterisk (*text*). Dit ontbrak, en juist dát is wat de
  // opmaakbalk invoegt als je op *I* drukt — dus alles wat een DM cursief
  // maakte kwam als sterretjes op het kaartje te staan. `mdToHtml` (de
  // renderer van een kaartje-tekst) kende hem allang; deze twee liepen uit
  // elkaar. **Ná** het vet, anders eet hij de helft van een `**`-paar op.
  s = s.replace(/\*(?!\*)([^*\n]+?)\*/g, '<em>$1</em>');
  // Italic (_text_) — alleen als het geen witruimte direct grenst
  s = s.replace(/(?<![a-z])_([^_\n]+)_(?![a-z])/gi, '<em>$1</em>');
  // Paragrafen (dubbele newline)
  const paras = s.split(/\n\n+/);
  return paras.map(p => {
    const lines = p.split('\n');
    // Bulletlijst
    if (lines.every(l => l.match(/^[-•]\s/))) {
      return '<ul>' + lines.map(l => `<li>${l.replace(/^[-•]\s+/, '')}</li>`).join('') + '</ul>';
    }
    // Gemengd: sommige regels bullet, rest tekst
    const items = lines.map(l => l.match(/^[-•]\s/) ? `<li>${l.replace(/^[-•]\s+/, '')}</li>` : l);
    const hasBullets = items.some(i => i.startsWith('<li>'));
    if (hasBullets) {
      // Groepeer bullets samen
      let out = '', inList = false;
      for (const item of items) {
        if (item.startsWith('<li>')) {
          if (!inList) { out += '<ul>'; inList = true; }
          out += item;
        } else {
          if (inList) { out += '</ul>'; inList = false; }
          if (item) out += item + ' ';
        }
      }
      if (inList) out += '</ul>';
      return out;
    }
    // Enkele regeleindes werden met een **spatie** samengevoegd, en de
    // SRD-teksten gebruiken alléén enkele newlines (Wizard Spellcasting:
    // 17 regels, nul lege regels). Alles liep dus aan elkaar tot één muur
    // tekst waarin "Cantrips.", "Spellbook." en "Spell Slots." middenin een
    // alinea stonden. Een harde return is een harde return.
    return `<p>${lines.join('<br>')}</p>`;
  }).join('');
}

// ── SRD-beschrijvingen (Engels, 2024 PHB) ─────────────────────────
// Geladen via /api/bron/feature-descriptions (buiten public/, dus achter een sessie).
// DM-beschrijvingen in class-progression.json hebben altijd prioriteit.
let _srd = null;
let _srdPromise = null;
async function _loadSrd() {
  if (_srd && Object.keys(_srd).length > 0) return _srd;
  if (!_srdPromise) {
    _srdPromise = fetch('/api/bron/feature-descriptions')
      .then(r => r.json())
      .then(d => { _srd = d; return d; })
      .catch(() => { _srd = {}; _srdPromise = null; return {}; });
  }
  return _srdPromise;
}
function _srdDesc(name, className) {
  if (!_srd || !name) return '';
  // Klasse-specifiek eerst, dan generiek, dan case-insensitief
  if (className) {
    const specific = _srd[`${className}|${name}`]
      || _srd[Object.keys(_srd).find(k => k.toLowerCase() === `${className.toLowerCase()}|${name.toLowerCase()}`)];
    if (specific) return specific;
  }
  return _srd[name] || _srd[Object.keys(_srd).find(k => k.toLowerCase() === name.toLowerCase())] || '';
}

// ── Backgrounds (2024) ────────────────────────────────────────────
// Ingebouwde bibliotheek (16 PHB-backgrounds) als fallback/seed. De DM kan
// een eigen versie opslaan in prog.backgrounds; die heeft dan voorrang.
let _bgLib = null;
let _bgPromise = null;
async function _loadBackgrounds() {
  if (_bgLib) return _bgLib;
  if (!_bgPromise) {
    _bgPromise = fetch('/api/bron/backgrounds-2024')
      .then(r => r.json())
      .then(d => { _bgLib = d; return d; })
      .catch(() => { _bgLib = {}; _bgPromise = null; return {}; });
  }
  return _bgPromise;
}
let _curBackgrounds = null; // gezet bij render: prog.backgrounds || _bgLib
function _findBackground(libObj, name) {
  if (!libObj || !name) return null;
  const n = _norm(name);
  for (const [key, data] of Object.entries(libObj)) {
    if (_norm(key) === n) return { key, data };
  }
  for (const [key, data] of Object.entries(libObj)) {
    if (n.startsWith(_norm(key)) || _norm(key).startsWith(n)) return { key, data };
  }
  return null;
}

const _norm = s => String(s || '').trim().toLowerCase();

// Klassen waarvoor een illustratie bestaat in /img/classes/
const _CLASS_ART = new Set(['Barbarian','Bard','Cleric','Druid','Fighter','Monk','Paladin','Ranger','Rogue','Sorcerer','Warlock','Wizard']);
const _classArtKey = key => _CLASS_ART.has(key) ? key : null;

// Categorie-inschatting op basis van de feature-naam.
const _CATS = [
  { id: 'subklasse',   label: 'Subclass',     icon: 'sparkles',       kw: [] },
  { id: 'versterking', label: 'ASI',          icon: 'plus',           kw: ['ability score'] },
  { id: 'epic',        label: 'Epic Boon',    icon: 'star',           kw: ['epic boon'] },
  { id: 'magie',       label: 'Magic',        icon: 'zap',            kw: ['spell','cantrip','ritual','magic','arcan','eldritch','metamagic','sorcer','wild magic','mystic','invocation','channel divinity','smite','font of magic','signature','words of creation','potent','sculpt','evocation','draconic spells','fiend spells','spellcasting'] },
  { id: 'genezing',    label: 'Healing',      icon: 'heart',          kw: ['heal','lay on hands','cure','preserve life','wholeness','blessing','sanctuary','restoration'] },
  { id: 'aanval',      label: 'Combat',       icon: 'crossed-swords', kw: ['rage','attack','strike','weapon mastery','brutal','reckless','frenzy','sneak','flurry','stunning','quivering','divine smite','breath weapon','action surge','fighting style','hunter','foe slayer','bombardment'] },
  { id: 'verdediging', label: 'Defense',      icon: 'shield',         kw: ['defense','resist','unarmored','armor','dodge','uncanny','evasion','endurance','relentless','indomitable','aura','shroud','deflect','superior defense','danger sense','survivor','elusive','ward','toughness','resilien','mindless rage'] },
  { id: 'beweging',    label: 'Movement',     icon: 'target',         kw: ['speed','flight','fly','step','dash','movement','agility','wings','roving','talons','pounce','tireless','nimble','acrobatic','disengage'] },
  { id: 'sociaal',     label: 'Social',       icon: 'users',          kw: ['inspiration','bardic','panache','audacity','countercharm','intimidating','luck','charm','persuasion'] },
  { id: 'kennis',      label: 'Knowledge',    icon: 'scroll-text',    kw: ['expertise','skill','proficien','cunning','lore','knowledge','scholar','cant','talents','versatility','jack of all','secrets','study','use magic device','reliable'] },
  { id: 'zintuig',     label: 'Senses',       icon: 'eye',            kw: ['darkvision','eyes of night','sense','keen','feral senses','vigilant','tremor'] },
];
const _TALENT = { id: 'talent', label: 'Talent', icon: 'hexagon' };
const _CAT_ALL = [..._CATS, _TALENT];
const _catById  = id => _CAT_ALL.find(c => c.id === id) || _TALENT;
const _CAT_CHOICES = ['magie','aanval','verdediging','genezing','beweging','sociaal','kennis','zintuig','talent'];

// `_TALENT` is de restbak: wat nergens op matcht belandt hier. Dat is prima
// als vangnet voor de kleur en het icoon, maar het **label** hoorde er niet uit
// te komen — "Talent" las als een categorie terwijl het "niet herkend"
// betekent, en de sortering kijkt alleen naar de naam van een feature. Monk's
// Focus heet nergens naar wat hij doet, dus die kreeg een etiket dat nergens
// op sloeg. `gegokt` zegt dat we het niet weten; het chipje blijft dan weg.
function _featCat(name, kind) {
  if (kind === 'subclass') return _CATS[0];
  const n = _norm(name);
  for (let i = 1; i < _CATS.length; i++) {
    if (_CATS[i].kw.some(k => n.includes(k))) return _CATS[i];
  }
  return { ..._TALENT, gegokt: true };
}
function _resolveCat(feat, kind) {
  // Heeft de DM er zelf een gekozen, dan staat die vast — ook 'Talent'.
  if (feat?.cat) return _catById(feat.cat);
  return _featCat(feat?.name, kind);
}
// Glossary-hover toepassen op de beschrijving(en) in de open modal.
// Synchroon (geen requestAnimationFrame): openModal zet de inhoud al synchroon,
// en rAF wordt op achtergrond-tabs gepauzeerd waardoor de uitleg niet verscheen.
function _applyGlossaryToModal() {
  const mbody = document.getElementById('m-body');
  if (!mbody || !window.glossary?.applyDom) return;
  mbody.querySelectorAll('.prog-detail-desc').forEach(el => window.glossary.applyDom(el));
}

function _kindLabel(kind) {
  return kind === 'eigen' ? 'Van jezelf' : kind === 'sub' ? 'Subclass' : kind === 'species' ? 'Origin' : kind === 'background' ? 'Background' : kind === 'shared' ? 'General' : kind === 'subclass' ? 'Feature' : 'Class';
}
function _featKey(scope, level, name) { return `${scope}|${level}|${name}`; }
// ── Keuzes die een feature je geeft ─────────────────────────────────────────
// **Ze werden alleen in de personagemaker gemaakt.** Een feature kan een
// `keuze`-blok dragen (`{soort, aantal, uit, geeft}`, zie `_keuzeUit` in
// routes/api.js), en wat je kiest landt echt op je blad: een skill wordt een
// proficiency, `expertise` wordt expert, een `+1` telt mee. Maar je kon hem
// alleen bij het scheppen maken — gemeten in Grisburgh: 53 blokken, waarvan er
// 48 na het aanmaken nergens meer te zien waren.
//
// Hier staan ze op de tijdlijn, op het kaartje van de feature zelf, want daar
// hoort "wat heb ik gekozen" thuis. Dezelfde route als de dagkeuze
// (`GET|POST /characters/:id/keuzes`), dus één waarheid en twee vensters: wie
// hier kiest ziet het in zijn rustoverlay en andersom.
//
// Het oude vrije tekstveld blijft staan voor features zónder zo'n blok — een
// aantekening is beter dan niets — en voor de ASI en de Epic Boon, die hun
// eigen feat-picker hebben.
let _keuzeSlots = [];

export async function laadKeuzes(charId) {
  if (!charId) { _keuzeSlots = []; return _keuzeSlots; }
  try {
    const r = await api.get(`/characters/${charId}/keuzes`);
    _keuzeSlots = r?.slots || [];
  } catch { _keuzeSlots = []; }
  return _keuzeSlots;
}

// Welke slots horen bij déze feature? Op naam en level: binnen één personage
// is dat eenduidig (hij heeft één class, één subclass, één species), en een
// feature mág twee blokken dragen — die horen er dan allebei te staan.
function _slotsVan(f) {
  const lv = Number(f?.level);
  const naam = f?.ruweNaam || f?.name;
  return _keuzeSlots.filter(sl => sl.naam === naam && Number(sl.level) === lv);
}

function _slotHtml(sl, i) {
  const gekozen = sl.gekozen || [];
  const over = Math.max(0, (sl.keuze?.aantal || 1) - gekozen.length);
  const n = Number(sl.keuze?.aantal) || 1;
  const kop = sl.keuze?.label
    || `Kies ${n > 1 ? `${n} ${keuzeWoord(sl.keuze?.soort, n)}` : `een ${keuzeWoord(sl.keuze?.soort)}`}`;
  return `
    <div class="prog-slot${over ? ' prog-slot--open' : ''}" data-slot="${esc(sl.sleutel)}">
      <div class="prog-slot-kop">
        <span class="prog-slot-naam">${esc(kop)}</span>
        ${sl.keuze?.geeft ? `<span class="prog-slot-geeft">${esc(sl.keuze.geeft)}</span>` : ''}
        ${kiesTerugZin(sl.keuze?.terug)
          ? `<span class="prog-slot-dag" title="${sl.keuze?.bijRust ? 'Dit staat ook in je rustoverzicht' : 'Dit kies je op dat moment opnieuw'}">${esc(kiesTerugZin(sl.keuze.terug))}</span>`
          : (sl.keuze?.bijRust ? `<span class="prog-slot-dag" title="Dit kies je elke dag opnieuw; het staat ook in je rustoverlay">elke dag opnieuw</span>` : '')}
      </div>
      ${sl.opties?.length
        ? `<div class="prog-slot-opties">${sl.opties.map(o => `
            <button type="button" class="prog-slot-optie${gekozen.includes(o) ? ' is-aan' : ''}"
              onclick="event.stopPropagation();window.progressie.kiesSlot('${escArg(sl.sleutel)}','${escArg(o)}')">${esc(o)}</button>`).join('')}</div>`
        : `<input class="prog-slot-vrij" value="${esc(gekozen[0] || '')}" placeholder="Schrijf op wat je koos"
             onclick="event.stopPropagation()"
             onchange="event.stopPropagation();window.progressie.vulSlot('${escArg(sl.sleutel)}',this.value)">`}
      ${over ? `<p class="prog-slot-open">Nog ${over} te kiezen</p>` : ''}
    </div>`;
}

function _slotsHtml(f) {
  const slots = _slotsVan(f);
  if (!slots.length) return '';
  return `<div class="prog-slots">${slots.map(_slotHtml).join('')}</div>`;
}

// **Eén vlag, drie spellingen.** De progressieregel draagt `choice` of
// `_kind: 'shared'`; het tegelobject dat eruit gebouwd wordt draagt `kind`.
// Dat laatste is lang misgegaan: de tegel kreeg `kind: f._kind` en liet
// `choice` vallen, dus `_isChoiceFeat` zei nee en het blad *Jouw keuze*
// verscheen nergens meer. Gevolg: sinds de tegel-verbouwing kon een speler op
// zijn tijdlijn **geen feat meer kiezen** — de hele featkiezer was onbereikbaar
// zonder dat er iets stuk leek. Het tegelobject draagt nu `choice` mee
// (hieronder berekend uit de bron), en deze functie leest alle drie.
// **En op de naam.** Een campagne die haar classes zelf heeft nagelopen tikt
// *Ability Score Improvement* gewoon in haar eigen lijst — Grisburgh heeft er
// 58 — en dan prikt de tijdlijn hem niet bij, dus draagt hij `_kind: 'shared'`
// niet. Gevolg: precies die campagnes hadden helemaal geen featkiezer, terwijl
// een verse campagne (waar hij wél bijgeprikt wordt) hem wel had. Dat is de
// omgekeerde wereld, en het viel niet op omdat een ontbrekend blad er
// hetzelfde uitziet als een feature zonder keuze.
const _KEUZEFEATURES = ['ability score improvement', 'epic boon'];
function _isChoiceFeat(feat) {
  if (feat.choice === true || feat._kind === 'shared' || feat.kind === 'shared') return true;
  return _KEUZEFEATURES.includes(String(feat.name || '').trim().toLowerCase());
}
function _totalLevel(ctx) {
  return ctx.level || ((ctx.klasseLevel || 0) + (ctx.multiKlasseLevel || 0)) || ctx.klasseLevel || 1;
}

// ── Data zoeken ────────────────────────────────────────────────────
function _findClass(prog, name) {
  if (!prog?.classes || !name) return null;
  const n = _norm(name);
  for (const [key, data] of Object.entries(prog.classes)) {
    if (_norm(key) === n) return { key, data };
    if ((data.aliassen || []).some(a => _norm(a) === n)) return { key, data };
  }
  for (const [key, data] of Object.entries(prog.classes)) {
    if (n.startsWith(_norm(key))) return { key, data };
  }
  return null;
}
function _findSpecies(prog, name) {
  if (!prog?.species || !name) return null;
  const n = _norm(name);
  for (const [key, data] of Object.entries(prog.species)) {
    if (_norm(key) === n) return { key, data };
    if ((data.aliassen || []).some(a => _norm(a) === n)) return { key, data };
  }
  return null;
}
// Zoeken op naam in drie stappen, van streng naar los. Het was één stap — een
// kale `includes` in beide richtingen — en die koos voor een Cleric met
// **Light Domain** de **Twilight** Domain: "light domain" staat letterlijk in
// "twilight domain". Zelfde val ligt klaar bij Life/Wildlife en Land/Wildland.
function _findSubclass(classData, name) {
  if (!classData?.subclasses || !name) return null;
  const paren = Object.entries(classData.subclasses);
  const n = _norm(name);
  // 1. precies dezelfde naam.
  for (const [key, data] of paren) if (_norm(key) === n) return { key, data };
  // 2. de een bevat de ander als héle woorden ("Wild Magic" in "Wild Magic
  //    Sorcery"), met leestekens als spatie — zo hangt "light" niet meer in
  //    "twilight".
  const woorden = t => ' ' + String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const nw = woorden(name);
  for (const [key, data] of paren) {
    const kw = woorden(key);
    if (kw.includes(nw) || nw.includes(kw)) return { key, data };
  }
  // 3. pas dan los, en alleen als er precies één kandidaat is: bij twijfel
  //    liever niets dan de verkeerde subklasse.
  const los = paren.filter(([key]) => n.includes(_norm(key)) || _norm(key).includes(n));
  return los.length === 1 ? { key: los[0][0], data: los[0][1] } : null;
}
function _featuresForLevel(prog, classData, subclass, level) {
  const out = [];
  const g = prog?.gedeeld || {};
  if ((g.subclassLevel || 3) === level) {
    out.push({ name: classData.subclassLabel || 'Subclass', desc: subclass ? '' : 'Choose your subclass.', _kind: 'subclass' });
  }
  for (const f of (classData.levels?.[level] || [])) out.push(f);
  if (subclass) for (const f of (subclass.data.levels?.[level] || [])) out.push({ ...f, _kind: 'sub' });
  // **Alleen bijprikken wat er nog niet staat.** De seed laat Ability Score
  // Improvement en Epic Boon met opzet weg — de tijdlijn zet ze er zelf bij,
  // op de levels uit `gedeeld`. Maar een campagne die haar classes zelf
  // nagelopen heeft kan ze wél hebben ingetikt, en dan stonden ze er twee
  // keer: één keer met de tekst van de DM en één keer leeg. Wat de campagne
  // zelf heeft wint, zoals overal.
  const alAanwezig = (naam) => out.some(f => String(f.name || '').toLowerCase() === naam.toLowerCase());
  if ((g.asiLevels || [4, 8, 12, 16]).includes(level) && !alAanwezig('Ability Score Improvement')) {
    out.push({ name: 'Ability Score Improvement', desc: '', _kind: 'shared' });
  }
  if ((g.epicBoonLevel || 19) === level && !alAanwezig('Epic Boon')) {
    out.push({ name: 'Epic Boon', desc: '', _kind: 'shared' });
  }
  return out;
}

// ── Module-state (minimaal) ────────────────────────────────────────
let _filter = '';      // wat het uitklapje laat zien: '' is alles
let _bhOpen = '';      // welke regel in Beheer openstaat, op naam
let _blokken = [];     // per raster: welke features erin horen (indexen in _featIndex)
let _featIndex = [];   // voor kaart-detail modal

// ── Hoofdfunctie ───────────────────────────────────────────────────
export async function renderProgressie(container, ctx) {
  if (!container) return;

  // Stabiel doel-element: gebruik altijd het element met dit ID uit de live DOM
  const getEl = () => (container.id ? document.getElementById(container.id) : null) || container;

  // Staat zijn lijst er al, dan blijft die staan tot de nieuwe er is; anders knippert elke tik.
  if (getEl().dataset.van !== String(ctx.charId) || !getEl().querySelector('.prog-panel')) getEl().innerHTML = window._overgang.skelet.tegels(8, 'los');
  getEl().dataset.van = String(ctx.charId);

  // Data ophalen (progression + SRD + backgrounds parallel)
  let prog;
  try {
    // De keuzeslots horen bij deze ronde ophalen: ze staan op de kaartjes, dus
    // ze moeten er zijn vóór `_buildPanel` tekent. Ze mogen nooit het hele
    // paneel tegenhouden — `laadKeuzes` vangt zijn eigen fout af.
    [prog] = await Promise.all([api.progression(), _loadSrd(), _loadBackgrounds(), _loadFeatLib(), _laadEisBronnen(),
      laadKeuzes(ctx.charId || null), ctx.charId ? window.summons?.laad?.(ctx.charId) : null]);
  } catch(e) {
    getEl().innerHTML = `<p style="color:#8a3020;padding:16px;
      font-family:'IM Fell English',serif;font-style:italic">
      Kon progressiedata niet laden. Ververs de pagina of probeer opnieuw.<br>
      <small style="opacity:.7">${esc(e.message)}</small></p>`;
    return;
  }
  if (!prog?.classes) {
    getEl().innerHTML = `<p style="color:#8a3020;padding:16px;font-family:'IM Fell English',serif">
      Geen progressiedata beschikbaar.</p>`;
    return;
  }

  const charId   = ctx.charId || null;
  const favs     = new Set(Array.isArray(ctx.favorites) ? ctx.favorites : []);
  const choices  = (ctx.choices && typeof ctx.choices === 'object') ? ctx.choices : {};
  _curFeats = (prog.feats && typeof prog.feats === 'object') ? prog.feats : null;
  _curBackgrounds = (prog.backgrounds && Object.keys(prog.backgrounds || {}).length) ? prog.backgrounds : _bgLib;
  _featIndex = [];

  _lastRenderArgs = { container, ctx, prog };
  if (!_filters().some(([v]) => v === _filter)) _filter = '';
  const html = _buildPanel(prog, ctx, charId, favs, choices);
  getEl().innerHTML = html;
  bij.zetTerug(getEl());   // wat je half had ingetikt, met je cursor erin
  if (_bhNaar) { _bhNaar = false; const v = getEl().querySelector('.bh.is-open'); v?.scrollIntoView({ block: 'center' }); }
  _blokkenBij(getEl());
  window._krachtDeurenOver?.();

  // Glossary hover toepassen op beschrijvingen
  if (window.glossary?.applyDom) {
    getEl().querySelectorAll('.prog-feat-desc, .prog-feat-confirmed-desc').forEach(el => {
      window.glossary.applyDom(el);
    });
  }

  // Sla state op voor re-renders
  _lastRenderArgs = { container, ctx, prog };

  // Sync nieuw ontgrendelde features naar Kenmerken & Eigenschappen
  if (charId) _syncNewFeaturesToTraits(prog, ctx, charId);
}

// Bewaar laatste args zodat refresh() werkt
let _lastRenderArgs = null, _bhNaar = false;
// Na een keuze tekent dit blad zichzelf opnieuw. Dat mag je niet merken — maar
// de scrollpositie werd bewaard met `window.scrollY`, en op het spelersblad
// scrolt niet het venster maar een bak eromheen. Die stond dus altijd op 0 en de
// herstelregel deed niets: je sprong naar boven, en dat leest als "de pagina
// herlaadt". Nu onthouden we de bak die écht schuift.
function _scrollBak(el) {
  for (let n = el?.parentElement; n && n !== document.body; n = n.parentElement) {
    const st = getComputedStyle(n);
    if (/(auto|scroll)/.test(st.overflowY) && n.scrollHeight > n.clientHeight + 4) return n;
  }
  return null;
}

function _refresh() {
  if (!_lastRenderArgs) return;
  const bak = _scrollBak(_lastRenderArgs.container);
  const top = bak ? bak.scrollTop : window.scrollY;
  renderProgressie(_lastRenderArgs.container, _lastRenderArgs.ctx)
    .then(() => {
      if (bak) bak.scrollTop = top;
      else window.scrollTo({ top, behavior: 'instant' });
    })
    .catch(() => {});
}

// ── Sync nieuw ontgrendelde features naar Kenmerken & Eigenschappen ──
// Houdt per speler bij welk level al gesynchroniseerd is (in localStorage).
// Bij level-up worden de nieuwe features automatisch als pinned trait toegevoegd.
async function _syncNewFeaturesToTraits(prog, ctx, charId) {
  if (!charId || !ctx.klasse) return;
  const storageKey = `prog-synced-${charId}`;
  let synced;
  try { synced = JSON.parse(localStorage.getItem(storageKey) || '{}'); }
  catch { synced = {}; }

  // Een multiclass heeft twee klassen die allebei features ontsluiten; deze
  // functie keek alleen naar de eerste, dus de Wizard-helft van een
  // Cleric 5 / Wizard 3 kwam nooit in Kenmerken terecht. De administratie stond
  // al per klassenaam in `synced`, dus dit is dezelfde ronde, twee keer.
  const klassen = [{ naam: ctx.klasse, sub: ctx.subclass, lvl: parseInt(ctx.klasseLevel) || parseInt(ctx.level) || 1 }];
  if (ctx.multiclass && ctx.multiKlasse) {
    klassen.push({ naam: ctx.multiKlasse, sub: ctx.multiSubclass, lvl: parseInt(ctx.multiKlasseLevel) || 1 });
  }

  const newFeatures = [];
  for (const k of klassen) {
    const lastSynced = parseInt(synced[k.naam]) || 0;
    if (k.lvl <= lastSynced) continue;           // niets nieuws voor deze klasse
    const cls = _findClass(prog, k.naam);
    if (!cls) continue;
    const subclass = _findSubclass(cls.data, k.sub);

    for (let lvl = lastSynced + 1; lvl <= k.lvl; lvl++) {
      for (const f of _featuresForLevel(prog, cls.data, subclass, lvl)) {
        // Sla ASI/EpicBoon en subklasse-marker over (speler kiest zelf)
        if (f._kind === 'shared' || f._kind === 'subclass') continue;
        const featName = (f._kind === 'sub' && subclass)
          ? `${f.name} (${subclass.key})`
          : f.name;
        // **Geen tekst meeschrijven.** Het heldenboek is leidend; het blad van
        // een speler is de neerslag daarvan. Zodra het kenmerk hier zijn tekst
        // zou dragen, staat dezelfde beschrijving op twee plekken en loopt er
        // één achter zodra de DM iets bijschaaft. `meta` is wat de koppeling
        // maakt: daarin staan de klasse en het level, en daarmee wordt hij bij
        // het openklappen opgezocht (zie `heldenboekTekst`).
        newFeatures.push({
          name:   featName,
          meta:   `${cls.key} · Lv. ${lvl}`,   // geen esc — plain text opgeslagen
          desc:   '',
          source: 'progression',
          index:  `progression-${cls.key}-${lvl}-${f.name}`.replace(/[^a-z0-9-]/gi, '_'),
        });
      }
    }
    // Altijd bijwerken, ook als er geen features waren (bv. alleen ASI-levels)
    synced[k.naam] = k.lvl;
  }
  localStorage.setItem(storageKey, JSON.stringify(synced));

  if (!newFeatures.length) return;

  // Voeg toe via API — server dedupliceert op index zodat dit veilig herhaald kan worden
  let added = 0;
  for (const feat of newFeatures) {
    try {
      const r = await api.addPlayerTrait(charId, feat);
      if (!r?.duplicate) added++;
    } catch { /* stille fout per feature — ga door met de rest */ }
  }
  // Geen melding. Deze sync draait precies op het moment dat je het
  // featuresscherm opent, en daar staan ze dan al — een toast die je vertelt
  // wat er een halve seconde later vanzelf voor je neus staat is ruis.
  // (De server dedupliceert op `index`, dus `added` blijft wel kloppen voor
  // wie het ooit ergens anders wil gebruiken.)
}

// ── Een feature als tegel ───────────────────────────────────────────────────
// Dit waren smalle balkjes met een sterretje: een naam, en de rest achter een
// klik. Terwijl dezelfde features in het Heldenboek al kaarten mét plaat zijn,
// en dezelfde beweging gebruiken als de kaartjes in het archief. Twee
// weergaven van hetzelfde ding, waarvan de ene veel minder zei.
//
// Nu zijn het tegels, met de hulpjes uit `render-campagne.js` — `_tegelFlip`,
// `_tegelBlader`, `_tegelVensterUit` — net als de spreuken en het bestiarium.
// De tijdlijn blijft: het level links is hier het hele punt, dat is wat dit
// tabblad onderscheidt van het Heldenboek.
let _progOpen = null;          // index in _featIndex van de open tegel
const _progBlad = {};          // index → welke bladzijde

const _PROG_BLAD_ICOON = { portret: 'image', beschrijving: 'book-open', keuze: 'pencil', notitie: 'feather' };

// **Een feature erft de plaat van zijn class of species**, net als in het
// Heldenboek (`_beeldKeten` daar). Zonder dat is dit een raster van lege
// vellen perkament: de meeste features hebben geen eigen plaat, en juist de
// class en het volk hebben er wél een. De keten is hetzelfde: eigen beeld →
// subclass → class, en bij een species → variant → species.
const _HB_BAK = { class: 'klassen', species: 'species', subclass: 'subclassen',
                  variant: 'varianten', background: 'backgrounds' };
function _hbBeeld(soort, naam) {
  const f = window.app?.state?.meta?.heldenboek?.[_HB_BAK[soort]]?.[naam];
  if (!f) return '';
  return typeof f === 'string' ? f : (f.id || '');
}
function _progBeeld(f) {
  if (f.img) return f.img;
  const ctx = _lastRenderArgs?.ctx || {};
  if (f.kind === 'species')    return _hbBeeld('variant', ctx.originVariant) || _hbBeeld('species', f.clsName);
  if (f.kind === 'background') return _hbBeeld('background', f.clsName);
  // Een subclass-feature valt eerst terug op zijn subclass; de naam daarvan
  // staat in het profiel, want de feature zelf draagt alleen zijn class.
  if (f.kind === 'sub' || f.kind === 'subclass') {
    return _hbBeeld('subclass', ctx.subclass) || _hbBeeld('class', f.clsName);
  }
  return _hbBeeld('class', f.clsName);
}

function _progBladen(f) {
  const bladen = [];
  if (_progBeeld(f)) bladen.push({ soort: 'portret', label: 'Plaat' });
  const tekst = _tekst(f);
  bladen.push({ soort: 'beschrijving', label: 'Beschrijving', tekst,
    html: tekst ? `<div class="tegel-tekst">${_md(tekst)}</div>` : f.kind === 'eigen' ? '<p class="prog-missing">Je schreef er nog niets bij.</p>' : _geenTekstBlok(f.name) });
  const note = bij.stand(_stand(f)).note;
  if (note) bladen.push({ soort: 'notitie', label: 'Aantekening', html: `<div class="tegel-tekst">${esc(note).replace(/\n/g, '<br>')}</div>` });
  if (_isChoiceFeat(f) || _slotsVan(f).length) bladen.push({ soort: 'keuze', label: 'Jouw keuze' });
  return bladen;
}

function _progBladInhoud(f, blad, fi) {
  if (blad.soort === 'portret') {
    return `<div class="tegel-naamband tegel-naamband--groot">
      <span class="card-name">${esc(f.name)}</span>
      <span class="tegel-ondertitel">${esc(_kindLabel(f.kind))} · level ${f.level}</span></div>`;
  }
  if (blad.soort === 'keuze') {
    const ctx = _lastRenderArgs?.ctx || {};
    return `<div class="tegel-vel">
      <div class="tegel-vel-kop">${icon('pencil')} Jouw keuze<span class="tegel-vel-naam">${esc(f.name)}</span></div>
      <div class="tegel-vel-tekst" onclick="event.stopPropagation()">
        ${_slotsHtml(f)}
        ${_isChoiceFeat(f) ? _choiceField(f.key, true, ctx.choices || {}, ctx.charId || null, f.name, f.level, f.clsName) : ''}
      </div></div>`;
  }
  return `<div class="tegel-vel">
    <div class="tegel-vel-kop">${icon('book-open')} ${esc(blad.label)}<span class="tegel-vel-naam">${esc(f.name)}</span></div>
    <div class="tegel-vel-tekst">${blad.html}</div>
  </div>`;
}

// `vergrendeld` is een level dat je nog niet hebt: je ziet dát het komt, maar
// het telt nog niet mee. Dat was een grijze balk en blijft een gedimde tegel.
function _progTegel(fi) {
  const f = _featIndex[fi], vergrendeld = !!f.dicht;
  let sub = f.sub || '';
  const charId = _lastRenderArgs?.ctx?.charId || null;
  const kleur  = f.cat?.kleur || '';
  const klassen = `entity-card tegel prog-tegel prog-tegel--${esc(f.kind || 'class')}`
    + (_progBeeld(f) ? '' : ' no-img') + (vergrendeld ? ' prog-tegel--dicht' : '') + (f.nu ? ' is-nu' : '') + (f.open || bij.stand(_stand(f)).open ? ' prog-tegel--kies' : '');
  const beeldId = _progBeeld(f);
  const geerfd = beeldId && beeldId !== f.img;
  const beeld = beeldId
    ? `<img class="tegel-img${geerfd ? ' prog-tegel-img--geerfd' : ''}" loading="lazy" src="${api.thumbUrl(beeldId)}" alt=""
         onerror="this.closest('.tegel')?.classList.add('no-img');this.remove()">`
    : '';
  const icoon = `<span class="tegel-icoon" aria-hidden="true">${icon(f.cat?.icon || 'scroll-text')}</span>`;
  // Het level staat er alleen als het iets zegt. Een species-trait en een
  // background-onderdeel krijg je bij het begin; "1" op elk van die kaartjes is
  // ruis, en juist bij een class-feature wil je het level zien.
  const toontNiv = f.kind === 'class' || f.kind === 'sub' || f.kind === 'subclass'
                   || f.kind === 'shared' || f.level > 1;
  const niv = toontNiv ? `<span class="prog-tegel-niv" title="Level ${f.level}">${f.level}</span>` : '';
  const ster = charId ? `<button type="button" class="prog-tegel-ster${f._fav ? ' on' : ''}"
    onclick="event.stopPropagation();window.progressie.toggleFav(${fi})"
    title="${f._fav ? 'Favoriet verwijderen' : 'Favoriet'}">${f._fav ? '★' : '☆'}</button>` : '';
  // Een teller hoort in één oogopslag zichtbaar te zijn en met één tik bij te
  // werken; hij stond drie klikken verderop in het detailvenster.
  const tel = _stand(f), bel = bij.stand(tel);
  if (bel.open) sub = tel.herinnerTekst || 'Herinnering';
  const telMax = tel ? (parseInt(tel.maxUses) || 0) : 0;
  // **Een keuze staat op dezelfde plek als de bolletjes**, want het antwoordt
  // op dezelfde vraag: wat heb ik hiervan nu. Alleen is het antwoord een naam
  // (Guardian) en geen aantal — en staat er een teken bij als je mag wisselen.
  // De worp staat naast de bolletjes: allebei antwoorden ze op "wat doet dit
  // ding", en allebei zijn ze één tik waard. Het level komt van het blad van
  // deze speler — zonder blad (de DM kijkt mee) de hoogste trap.
  const worpHtml = _worpPilHtml(f, window._lastPlayerProfile?.level ?? 20);
  // **En wie dit kaartje oproept.** De knop stond alleen in het summonsblok
  // onderaan het tabblad; hier staat hij waar je hem leest — op de feature die
  // hem geeft. Hij doet hetzelfde als *+ Roep op* daar: het venster opent met
  // dit wezen al gekozen.
  // Hangt er meer dan één wezen aan, dan kiest de speler; de knop zegt dan uit hoeveel.
  const zelf = (Array.isArray(f?.geeft) ? f.geeft : []).filter(d => d?.soort === 'oproep' && String(d.naam || '').trim());
  const bron = zelf.length || vergrendeld ? null : window.summons?.vanFeature?.(f.name);
  const oproepHtml = (vergrendeld ? [] : bron ? [{ naam: '', wie: bron.naam, vormen: bron.vormen || [] }] : zelf)
    .map(d => `<span class="prog-tegel-worp" onclick="event.stopPropagation()">
      <button type="button" class="card-damage-pill card-damage-pill--oproep"
        title="${d.vormen?.length > 1 ? 'Kies wie je oproept' : `Roep ${esc(d.naam || d.wie)} op`}"
        onclick="window.summons?.roepOpVanKaart('${escArg(d.naam)}','${escArg(f.name || '')}')">${
        icon('paw-print', { cls: 'icon-gi' })} ${d.vormen?.length > 1 ? `Kies uit ${d.vormen.length}` : esc(d.naam || d.wie)}</button>
    </span>`).join('');
  const telHtml = (tel?.opties || []).length
    ? `<span class="prog-tegel-dots" onclick="event.stopPropagation()">${window._traitKeuzeHtml?.(tel) || ''}</span>`
    : telMax > 0
      ? `<span class="prog-tegel-dots" onclick="event.stopPropagation()">${window._traitDotsHtml?.(tel.id, telMax, parseInt(tel.currentUses) || 0) || ''}</span>`
      : '';
  // Wat het je kost, met hetzelfde teken als in het Heldenboek en op *Jouw beurt*.
  const kost = _kosten(f).map(v => ACTIE_SOORTEN.find(o => o.v === v)).filter(Boolean)
    .map(o => `<span class="prog-kost prog-kost--${o.v}" title="${o.label}">${icon(o.icon)}</span>`).join('');
  const merk = `${bel.open ? `<span class="prog-kost prog-kost--bel" title="Herinnering">${icon('bell-ring')}</span>` : ''}${bel.note ? `<span class="prog-kost prog-kost--note" title="Er staat een aantekening bij">${icon('feather')}</span>` : ''}`;
  const hoek = niv || kost || merk ? `<span class="prog-tegel-hoek">${niv}${kost}${merk}</span>` : '';
  const plek = f.kind === 'class' || f.kind === 'sub' || f.kind === 'subclass' || f.kind === 'shared' ? ` data-prog-level="${f.level}"` : '';
  const klik = `window.progressie.tegel(${fi})`;

  if (_progOpen !== fi) {
    return `<div class="${klassen}" data-sleutel="p${fi}"${plek} role="button" tabindex="0"
      title="${esc(f.name)}" ${kleur ? `style="--soort-c2:${esc(kleur)}"` : ''}
      onclick="${klik}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${klik}}">
      ${icoon}${beeld}${hoek}${ster}
      <div class="tegel-naamband"><span class="card-name">${esc(f.name)}</span>${sub ? `<em class="prog-tegel-sub">${esc(sub)}</em>` : ''}</div>
      ${worpHtml}${oproepHtml}${telHtml}
    </div>`;
  }
  const bladen = _progBladen(f);
  const j = Math.min(_progBlad[fi] || 0, bladen.length - 1);
  return `<div class="${klassen} tegel--open" data-sleutel="p${fi}"${plek} role="button" tabindex="0"
    aria-label="${esc(f.name)}, blad ${j + 1} van ${bladen.length}"
    ${kleur ? `style="--soort-c2:${esc(kleur)}"` : ''} onclick="${klik}">
    ${icoon}${beeld}${hoek}
    <div class="tegel-blad" data-soort="${bladen[j].soort}">${_progBladInhoud(f, bladen[j], fi)}</div>
    <div class="tegel-voet" onclick="event.stopPropagation()">
      <div class="tegel-punten">${window._tegelPijlHtml?.(-1, bladen.length) || ''}${bladen.map((b, k) => `<button class="tegel-punt${k === j ? ' is-aan' : ''}"
        title="${esc(b.label)}" onclick="window.progressie.naar(${fi},${k})">${icon(_PROG_BLAD_ICOON[b.soort] || 'square')}</button>`).join('')}${window._tegelPijlHtml?.(1, bladen.length) || ''}</div>
      ${ster}
      <button class="tegel-knop" title="Het hele kaartje" onclick="window.progressie.vergroot(${fi})">${icon('maximize-2')}</button>
      <button class="tegel-knop" title="Kleiner" onclick="window.progressie.tegelDicht()">${icon('minimize-2')}</button>
    </div>
  </div>`;
}

// Zet een feature in de lijst en geef zijn plek terug. Staat dezelfde naam er al (een Ability
// Score Improvement op 4 én op 8), dan houd je die apart bij: `bij` is de naam om op te zoeken.
function _neem(f) {
  const dubbel = _featIndex.some(x => x.name.toLowerCase() === f.name.toLowerCase());
  f.bij = dubbel ? `${f.name} (level ${f.level})` : f.name;
  return _featIndex.push(f) - 1;
}
const _stand = (f) => window._traitBlokVoor?.(f.bij || f.name) || null;
const _bijMeta = (f) => f.meta || `${f.clsName || 'Eigen'} · Lv. ${f.level}`;
// Wat er staat, boven wat je invult. Een lange tekst begint ingekort, anders ligt het formulier een scherm lager.
const _tekst = (f) => f.desc || _srdDesc(f.name, f.clsName) || '';
let _bhHeel = '';
function _bhTekst(f) {
  const tekst = _tekst(f), lang = tekst.length > 420, heel = _bhHeel === f.bij;
  if (!tekst) return f.kind === 'eigen' ? '' : `<div class="bh-tekst">${_geenTekstBlok(f.name)}</div>`;
  return `<div class="bh-tekst"><div class="bh-lees${lang && !heel ? ' is-kort' : ''}">${_md(tekst)}</div>${lang ? `<button type="button" class="bh-meer" aria-expanded="${heel}" onclick="window.progressie.beheerLees('${escArg(f.bij)}')">${heel ? 'Minder' : 'Lees verder'}</button>` : ''}</div>`;
}
function _beheerRij(fi) {
  const f = _featIndex[fi], t = _stand(f), ctx = _lastRenderArgs?.ctx || {};
  return bij.rij({ sleutel: `p${fi}`, naam: f.bij, toon: f.name, meta: _bijMeta(f), level: ['species', 'background', 'eigen'].includes(f.kind) && f.level < 2 ? 0 : f.level, sub: f.sub, t, open: _bhOpen === f.bij, plek: ` data-prog-level="${f.level}"` },
    () => (window._bijFormHtml?.(f.bij, _bijMeta(f), _isChoiceFeat(f) || _slotsVan(f).length ? `${_slotsHtml(f)}${_isChoiceFeat(f) ? _choiceField(f.key, true, ctx.choices || {}, ctx.charId || null, f.name, f.level, f.clsName) : ''}` : '') || '')
      + (f.traitId ? `<div class="bh-voet"><button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._playerTraitDelete('${escArg(f.traitId)}')">${icon('trash')} Verwijderen</button></div>` : ''), _bhOpen === f.bij ? _bhTekst(f) : '');
}
const _inBeheer = () => beheert() && !!_lastRenderArgs?.ctx?.charId;

// Wat een feature van je beurt vraagt: `['bonus']`, of niets.
function _kosten(f) {
  return f._kosten ||= [...new Set(actiesVan({ acties: f.acties, name: f.ruweNaam || f.name, desc: f.desc }).map(a => a.kost).filter(k => k !== 'check'))];
}
const _FILTERS = [['', 'Alles', 'scroll-text'], ['fav', 'Favorieten', 'star'],
  ...ACTIE_SOORTEN.filter(o => o.v !== 'check').map(o => [o.v, o.label, o.icon]), ['tel', 'Met uses', 'hourglass']];
// In Beheer zoek je iets anders: wat je nog moet doen, en waar je iets bij zette.
const _BEHEERFILTERS = [['', 'Alles', 'scroll-text'], ['niet', 'Nog instellen', 'square'], ['tel', 'Met uses', 'hourglass'], ['note', 'Met aantekening', 'feather'], ['bel', 'Met herinnering', 'bell-ring']];
const _filters = () => (_inBeheer() ? _BEHEERFILTERS : _FILTERS);
// Favorieten mogen ook iets zijn waar je naar uitkijkt; de rest gaat over wat je nu kunt.
function _past(f, filter = _filter) {
  if (!filter) return true;
  if (filter === 'fav') return f._fav;
  if (f.dicht) return false;
  const s = bij.stand(_stand(f));
  if (filter === 'niet') return !s.ingesteld;
  if (filter === 'note') return !!s.note;
  if (filter === 'bel') return !!(s.bel || s.open);
  return filter === 'tel' ? s.max > 0 : _kosten(f).includes(filter);
}
const _rijHtml = (fis) => fis.filter(fi => _past(_featIndex[fi])).map(_inBeheer() ? _beheerRij : _progTegel).join('');
function _rasterHtml(fis) { return `<div class="${_inBeheer() ? 'bh-lijst' : 'prog-traits'}" data-raster="${_blokken.push(fis) - 1}">${_rijHtml(fis)}</div>`; }

// Alleen het raster waar deze tegel in staat opnieuw tekenen: de rest verandert
// niet, en het hele paneel hertekenen zou je uit je scrollpositie tillen.
function _progHerteken(fi) {
  const raster = document.querySelector(`.prog-tegel[data-sleutel="p${fi}"]`)?.closest('[data-raster]');
  if (!raster) return _refresh();
  const vul = () => { raster.innerHTML = _rijHtml(_blokken[raster.dataset.raster]); };
  if (window._tegelFlip) window._tegelFlip(raster, vul); else vul();
}

const _telling = () => { const l = _featIndex.filter(f => !f.dicht); return `${l.filter(f => _stand(f)?.verwerkt).length} van ${l.length} ingesteld`; };
function _filterBalk() {
  const opties = _filters().map(([v, naam, icoon]) => ({ v, naam, icoon, n: _featIndex.filter(f => _past(f, v) && (v || !f.dicht)).length }));
  return tabs.uitklap(opties.filter(o => !o.v || o.n || o.v === _filter), _filter, 'window.progressie.kies');
}
// Een blok zonder tegels staat er niet (wat wegvaagt draagt geen sleutel meer en telt dus niet), en met een filter aan ook de losse regels niet.
function _blokkenBij(el) {
  for (const b of el.querySelectorAll('[data-prog-blok]')) {
    const later = b.dataset.progBlok === 'later';
    b.hidden = (later && _inBeheer()) || (!!_filter && ((later && _filter !== 'fav') || !b.querySelector('[data-sleutel]')));
    if (later && _filter === 'fav' && !b.hidden) b.open = true;
  }
  el.querySelectorAll('.prog-groeilijst').forEach(g => { g.hidden = !!_filter || _inBeheer(); });
  const tel = el.querySelector('#bh-telling'); if (tel) tel.textContent = _telling();
  const leeg = el.querySelector('.prog-niets'); if (leeg) leeg.hidden = !_filter || !!el.querySelector('[data-sleutel]');
}

// ── Panel opbouwen ─────────────────────────────────────────────────
function _buildPanel(prog, ctx, charId, favs, choices) {
  const cls     = _findClass(prog, ctx.klasse);
  const species = _findSpecies(prog, ctx.species);
  const background = _findBackground(_curBackgrounds, ctx.background);
  _blokken = [];

  let body = '';

  // **Je class eerst**: daar zit wat je tijdens het spelen opzoekt. Waar je vandaan komt staat eronder.
  // Hoofdklasse
  if (cls) {
    body += _classTimeline(prog, cls, ctx.subclass, ctx.klasseLevel || ctx.level || 1, false, charId, favs, choices);
  } else if (ctx.klasse) {
    body += `<div class="prog-missing">Geen progressie-data voor klasse <strong>${esc(ctx.klasse)}</strong>.${
      isDM() ? ' Voeg toe in de editor of pas de naam aan.' : ' Vraag de DM om deze klasse toe te voegen.'}</div>`;
  } else {
    body += `<div class="prog-missing">Vul je klasse in bij je profiel om je progressie te zien.</div>`;
  }

  // Multiclass
  if (ctx.multiclass && ctx.multiKlasse) {
    const cls2 = _findClass(prog, ctx.multiKlasse);
    if (cls2) {
      // `ctx.subclass` hoort bij de éérste klasse; die hier meegeven gaf de
      // tweede klasse een subklasse die in haar lijst niet bestaat, en dus
      // eeuwig "Choose your subclass". Vandaar een eigen veld.
      const _sub2 = ctx.multiSubclass || '';
      body += _classTimeline(prog, cls2, _sub2, ctx.multiKlasseLevel || 1, true, charId, favs, choices);
    } else {
      body += `<div class="prog-missing">Geen data voor multiclass <strong>${esc(ctx.multiKlasse)}</strong>.</div>`;
    }
  }

  // Soort
  if (species) {
    body += _speciesBlock(species, ctx, charId, favs);
  } else if (ctx.species) {
    body += `<div class="prog-missing">Geen data voor origin <strong>${esc(ctx.species)}</strong>.${
      isDM() ? ' Voeg toe in de editor.' : ''}</div>`;
  }

  // Background
  if (background) {
    body += _backgroundBlock(background, charId, favs);
  } else if (ctx.background) {
    body += `<div class="prog-missing">Geen data voor background <strong>${esc(ctx.background)}</strong>.${
      isDM() ? ' Voeg toe in de editor.' : ''}</div>`;
  }

  // Wat je er zelf bij zette. Dat werd bewaard en stond daarna nergens.
  const eigen = charId ? (window._eigenKenmerken?.() || []) : [];
  if (eigen.length) body += `<div class="player-dash-section" data-prog-blok="eigen">
      <div class="player-dash-section-title">${icon('feather')} Van jezelf</div>
      ${_rasterHtml(eigen.map(t => _neem({ name: t.name, desc: t.desc || '', level: 1, kind: 'eigen', cat: _resolveCat(t, 'eigen'),
        sub: t.meta || '', key: _featKey('eigen', 1, t.name), _fav: favs.has(_featKey('eigen', 1, t.name)), traitId: t.id })))}</div>`;

  // Bovenaan het spel van je class (klassekracht.js vult het), dan het uitklapje.
  return `<div class="prog-panel">
    ${_inBeheer() ? '' : '<div class="prog-deuren" id="prog-deuren"></div>'}
    <div class="prog-balk"><h3>${_inBeheer() ? `<span id="bh-telling" role="status">${_telling()}</span>` : 'Wat je kunt'}</h3>
      ${isDM() ? `<button type="button" class="prog-edit-btn" onclick="window.progressie.openEditor()"
        title="Klassen, subklassen en soorten bewerken — inclusief afbeeldingen per ability">${icon('pencil')} Bewerk</button>` : ''}
      <span id="prog-filter">${_filterBalk()}</span></div>
    ${body}
    <p class="prog-missing prog-niets" hidden>Hier staat nu niets. Kies <button type="button" onclick="window.progressie.kies('')">Alles</button> om alles weer te zien.</p>
    ${charId ? `<button type="button" class="prog-erbij" onclick="window._traitCustomOpen?.()">${icon('plus')} Eigen kenmerk toevoegen</button>` : ''}
  </div>`;
}

// ── Een subklasse zonder tekst ──────────────────────────────────────
// 46 van de 62 subklassen hebben geen enkele feature in de meegeleverde data:
// alleen de twaalf uit de SRD staan erin, plus een handvol die er met de hand
// bij is gezet. (Het waren er 39 van de 55 toen dit geschreven werd; sindsdien
// heeft `import-structuur.js` de ontbrekende subklassen erbij gezet — als kop
// zonder tekst, en dat is precies waar dit blok voor is. Hertelt met
// `node -e` over `bronnen/class-progression.json`.) Voor de andere stond er niets — geen melding, geen lege rij,
// gewoon een tijdlijn die bij de klassefeatures ophoudt. Een speler die Circle
// of the Moon koos zag dus nergens dat hij op 3, 6, 10 en 14 iets kreeg.
// Dat zeggen we nu, met de weg naar de oplossing erbij: de DM kan ze zelf
// intikken uit zijn eigen boek, en dan staan ze er voor de hele campagne.
function _subLeegHtml(subclass, subclassName) {
  if (!subclassName) return '';
  const heeftIets = subclass && Object.values(subclass.data?.levels || {})
    .some(arr => (arr || []).length);
  if (heeftIets) return '';
  return `<div class="prog-missing prog-missing--sub">
    Van <strong>${esc(subclass?.key || subclassName)}</strong> staat er geen tekst in de app.
    De meegeleverde data heeft alleen de subklassen uit de SRD; de rest komt uit het
    Player's Handbook en mag daar niet uit overgenomen worden.
    ${isDM() ? 'Je kunt ze zelf intikken met <strong>Bewerken</strong> hierboven — dan staan ze er voor iedereen die deze subklasse speelt.'
             : 'Vraag je DM of hij ze invult; wat je krijgt staat gewoon in het boek.'}
  </div>`;
}

// ── Feat-lijst voor de datalist ───────────────────────────────────
// Origin Feats (niveau 1 / ASI-vervanging), General Feats, Epic Boons.
const _ORIGIN_FEATS = ['Alert','Crafter','Healer','Lucky','Magic Initiate','Savage Attacker','Skilled','Tavern Brawler','Tough'];
const _GENERAL_FEATS = [
  'Ability Score Improvement','Actor','Alert','Athlete','Charger','Crossbow Expert','Crusher',
  'Defensive Duelist','Dual Wielder','Dungeon Delver','Durable','Elemental Adept','Fey Touched',
  'Grappler','Great Weapon Master','Healer','Heavily Armored','Heavy Armor Master',
  'Inspiring Leader','Keen Mind','Lightly Armored','Lucky','Mage Slayer','Magic Initiate',
  'Martial Weapon Training','Medium Armor Master','Mobile','Moderately Armored',
  'Mounted Combatant','Observant','Piercer','Poisoner','Polearm Master','Resilient',
  'Ritual Caster','Savage Attacker','Sentinel','Shadow-Touched','Sharpshooter',
  'Shield Master','Skilled','Skulker','Slasher','Speedy','Spell Sniper',
  'Tavern Brawler','Telekinetic','Telepathic','Tough','War Caster','Weapon Master',
];
const _EPIC_FEATS = [
  'Boon of Combat Prowess','Boon of Dimensional Travel','Boon of Energy Resistance',
  'Boon of Fate','Boon of Fortitude','Boon of Irresistible Offense','Boon of Recovery',
  'Boon of Skill','Boon of Speed','Boon of Spell Recall','Boon of the Night Spirit','Boon of Truesight',
];

// ── Wat een feat vraagt ────────────────────────────────────────────────────
// Dezelfde regel als in het Heldenboek (`eisen.js`), hier op de plek waar de
// speler zijn feat **kiest**. Dat scherm zei er niets over: een keuzelijst met
// zestig namen en geen woord over wat ze vragen — en de eis stond wél op het
// kaartje twee tabbladen verderop.
//
// Twee bronnen erbij, allebei lui geladen zoals de SRD-teksten hierboven:
// `klasse-basis.json` (welke class geeft welke training, wie cast) en
// `feat-koppelingen.json` (de meegeleverde eisen, voor een campagne die ze
// niet zelf heeft ingevuld).
let _klasseBasis = null, _klasseBasisPromise = null, _castNu = null;
let _featKoppel = null, _featKoppelPromise = null;
function _laadEisBronnen() {
  if (!_klasseBasisPromise) {
    fetch('/api/spellcasting').then(r => (r.ok ? r.json() : null)).then(d => { _castNu = d?.nu || null; }).catch(() => {});
    _klasseBasisPromise = fetch('/api/bron/klasse-basis')
      .then(r => r.json()).then(d => { _klasseBasis = d?.klassen || {}; return _klasseBasis; })
      .catch(() => { _klasseBasis = {}; _klasseBasisPromise = null; return {}; });
  }
  if (!_featKoppelPromise) {
    _featKoppelPromise = fetch('/api/bron/feat-koppelingen')
      .then(r => r.json()).then(d => { _featKoppel = d?.feats || {}; return _featKoppel; })
      .catch(() => { _featKoppel = {}; _featKoppelPromise = null; return {}; });
  }
  return Promise.all([_klasseBasisPromise, _featKoppelPromise]);
}

// De eis van één feat op naam. Wat de campagne zelf invulde wint; anders de
// meegeleverde koppeling, en een Epic Boon vraagt sowieso level 19.
function _featEisen(naam, isEpic) {
  const eigen = [_curFeats?.general, _curFeats?.epic]
    .map(g => Array.isArray(g) && g.find(f => f.name === naam)).find(Boolean) || {};
  // **Naam, soort en tekst gaan altijd mee**, ook als de eis zelf uit het
  // meegeleverde koppelbestand komt: daar leidt `ingebouwdeEisen` het
  // keuzemoment (Origin, Epic Boon) en "is hij repeatable" uit af, en dat
  // staat op de feat zelf en niet in die koppeling.
  const kern = { name: naam, categorie: eigen.categorie || (isEpic ? 'Epic Boon' : ''), desc: eigen.desc || '' };
  if (eigen.vereist || eigen.vereistLevel || (Array.isArray(eigen.eisen) && eigen.eisen.length)) {
    return eisenUit({ ...kern, ...eigen });
  }
  const mee = _featKoppel?.[naam];
  if (mee) return eisenUit({ ...kern, ...mee });
  return eisenUit(isEpic ? { ...kern, vereistLevel: 19 } : kern);
}

// Haalt dít personage de eis? `null` zolang we het profiel niet hebben.
function _featStand(naam, isEpic) {
  const prof = window._lastPlayerProfile;
  if (!prof) return null;
  const { eisen } = _featEisen(naam, isEpic);
  if (!eisen.length) return { haalt: true, groepen: [] };
  // Het **moment** erbij: een Origin-feat kun je op een ASI-moment niet
  // nemen, hoe hoog je scores ook staan. Dat is geen "nog niet" maar een
  // "hier niet", en zonder dit weet `standVan` het niet.
  return eisenStand(eisen, prof,
    { ...kennisVan(_klasseBasis, prof.featChoices, _castNu), moment: isEpic ? 'epic' : 'asi' });
}

// Feat-bibliotheek uit de campagnedata (door DM bewerkbaar). Valt terug op de
// ingebouwde lijsten + SRD-beschrijvingen wanneer er nog niets is aangepast.
let _curFeats = null; // { general:[{name,desc}], epic:[{name,desc}] } — gezet bij render
// **Wat je op dít moment mag kiezen.** De lijst bood alles aan: op een
// ASI-moment stonden er 29 Origin-feats tussen (met een kruis erbij, want de
// eis klopte wel), plus negen Dark Gifts en elf Fighting Styles zónder enige
// opmerking. Een Origin-feat krijg je bij je background en een Fighting Style
// van een class-feature; die zijn hier niet "nog niet" maar **nooit**, en dan
// is een kruis tussen tweehonderd regels ruis in plaats van een antwoord.
//
// Let op de grens: alleen weg wat een categorie heeft die ergens ánders
// hoort. Een feat zonder categorie — een eigen feat van de DM, of een oudere
// campagne — blijft gewoon staan; stil verdwijnen is erger dan te veel tonen.
function _featNames(isEpic) {
  const moment = isEpic ? 'epic' : 'asi';
  const lib = isEpic ? _curFeats?.epic : _curFeats?.general;
  if (Array.isArray(lib) && lib.length) {
    return lib.filter(f => f?.name && (momentVan(f) || moment) === moment).map(f => f.name);
  }
  return isEpic ? _EPIC_FEATS : _GENERAL_FEATS;
}
function _featDesc(name) {
  for (const grp of [_curFeats?.general, _curFeats?.epic]) {
    const hit = Array.isArray(grp) && grp.find(f => f.name === name);
    if (hit && hit.desc) return hit.desc;
  }
  return _srdDesc(name, 'feat') || _srdDesc(name) || '';
}
// De namenlijst komt uit `bronnen/feats-2024.json` (structuur, geen tekst —
// dus hij gaat naar elke campagne). De arrays hierboven blijven staan als
// vangnet: zolang dat bestand nog niet binnen is, of als het ontbreekt.
let _featLib = null;
let _featLibPromise = null;
async function _loadFeatLib() {
  if (_featLib) return _featLib;
  if (!_featLibPromise) {
    _featLibPromise = fetch('/api/bron/feats-2024')
      .then(r => r.json())
      .then(d => { _featLib = (d && Array.isArray(d.general)) ? d : {}; return _featLib; })
      .catch(() => { _featLib = {}; _featLibPromise = null; return {}; });
  }
  return _featLibPromise;
}

// Bouw een verse feat-bibliotheek uit de meegeleverde lijst + SRD-tekst (voor
// de editor-seed).
//
// **De lijst draagt sinds 13 dec 2026 objecten, geen kale namen.** Hij was een
// rij strings; nu staan er per feat ook zijn categorie, zijn prerequisites, wat
// hij geeft en wat hij laat kiezen in — opgehaald uit een nagelopen campagne
// met `scripts/feats-seed.js`. De oudere vorm blijft gelezen worden, want de
// vangnetlijsten hieronder zijn nog strings en een campagne kan een oud bestand
// hebben. **De tekst zit er bewust níét in**: dit bestand gaat ongefilterd de
// deur uit, dus die komt hier uit `srd-features.json`, met de CC-BY-vermelding
// die daarbij hoort.
function _seedFeatLibrary() {
  const mk = lijst => lijst.map((x) => {
    const f = (typeof x === 'string') ? { name: x } : { ...x };
    return { ...f, desc: f.desc || _srdDesc(f.name, 'feat') || _srdDesc(f.name) || '' };
  });
  return {
    general: mk(_featLib?.general?.length ? _featLib.general : _GENERAL_FEATS),
    epic:    mk(_featLib?.epic?.length    ? _featLib.epic    : _EPIC_FEATS),
  };
}

// Een featKey is "Klasse|level|FeatureNaam"; de Epic Boon-slots heten zo.
const isEpicKey = (key) => /\|Epic Boon$/i.test(String(key || ''));

// **De eis, met een antwoord per regel** — hetzelfde blok als in het
// Heldenboek, en met dezelfde grens: hij rekent voor en weigert niets. Een
// kruis betekent "nog niet", niet "mag niet"; de knop *Bevestigen* blijft
// gewoon staan.
const _EIS_MERK = { true: 'check', false: 'x', null: 'circle-dashed' };
function _eisPreviewHtml(naam, isEpic) {
  const { eisen } = _featEisen(naam, isEpic);
  if (!eisen.length) return '';
  const stand = _featStand(naam, isEpic);
  const regels = eisen.map((groep, i) => {
    const st = stand?.groepen?.[i]?.stand;
    if (stilAlsGehaald(groep) && st !== false) return '';
    const cls = st === true ? 'ja' : st === false ? 'nee' : 'onbekend';
    return `<li class="prog-eisregel prog-eisregel--${cls}">
      ${stand ? icon(_EIS_MERK[String(st)] || 'circle-dashed') : ''}
      <span>${esc(groepTekst(groep))}</span></li>`;
  }).filter(Boolean).join('');
  if (!regels) return '';
  const haalt = stand?.haalt;
  return `<div class="prog-eis prog-eis--${haalt === true ? 'ja' : haalt === false ? 'nee' : 'onbekend'}">
    <div class="prog-eis-kop">${haalt === false ? 'Dit vraagt hij nog van je' : 'Dit vraagt hij'}</div>
    <ul class="prog-eislijst">${regels}</ul>
    ${haalt === false ? '<p class="prog-eis-noot">Je kunt hem toch kiezen — je DM beslist.</p>' : ''}
  </div>`;
}

// **Wat hij oplevert**, naast wat hij vraagt. De DM vult dat in op de feat
// (`geeft`); hier staat het in het voorbeeld zodat je het ziet vóór je kiest,
// en staat erbij wat het met je blad zou doen.
//
// Een gave met een voorwaarde komt níét op het blad — dat is het meest
// voorkomende geval (Rage geeft zijn resistance alleen terwijl je raast) en
// zo'n gave hoort bij het kenmerk, niet in een vakje.
function _featRegel(naam) {
  return [_curFeats?.general, _curFeats?.epic]
    .map(g => Array.isArray(g) && g.find(f => f.name === naam)).find(Boolean) || {};
}

function _featGeeft(naam, isEpic) {
  const eigen = _featRegel(naam);
  return Array.isArray(eigen.geeft) ? eigen.geeft : [];
}

// **Hetzelfde blok, maar voor een feature die je gewoon krijgt.** "Dit levert
// hij op" bestond alleen bij het kíézen van een feat; een class feature of een
// species trait toonde zijn benefits nergens op zijn eigen kaart. Zolang er
// alleen feats benefits droegen viel dat niet op — maar het is precies de
// plek waar een speler het zoekt, en bij een voorwaardelijke gave (Rage geeft
// zijn resistance alleen terwijl je raast) is het de énige plek: die komt
// niet in een vakje op je blad.
// **De worp van een feature, als knop.** Een wapen heeft die pil al — een
// dolk toont zijn 1d4 en gooit hem met één tik (`_tegelWorpPillen` in
// render-campagne.js) — en 229 features in deze campagne noemen een
// dobbelsteen in hun tekst. Dit is dezelfde mechaniek met dezelfde roller
// (`window.dice.rollFlash`), alleen komt de worp hier van een benefit en niet
// van een veld op een kaartje.
//
// **Welke worp, hangt af van wie er kijkt.** Op de tijdlijn van een speler is
// dat die van zíjn level: Storm Aura is 1d6 tot je tiende en 4d6 vanaf je
// twintigste, en de pil die je aantikt hoort te gooien wat jij doet. Zonder
// level (het Heldenboek is een bibliotheek, daar staat geen personage onder)
// is het de laatste trap met zijn level ervoor — zie `_worpPillenAlles` in
// render-vaardigheden.js.
function _worpPilHtml(f, level) {
  const geeft = Array.isArray(f?.geeft) ? f.geeft : [];
  const d = worpVoorLevel(geeft, level);
  if (!d) return '';
  // **Vier standen, niet twee.** Genezing had een hartje; Temporary HP stonden
  // daar ook onder (55 features) en schade verlágen (14) had geen plek.
  const wat = worpWatVan(d);
  // **Hier wél het uitgerekende getal.** Op de tijdlijn hangt een personage
  // onder het kaartje, dus "1d12 + je Strength modifier" is op dit blad
  // gewoon 1d12+4 — en dát is wat de knop moet gooien. In het Heldenboek, waar
  // geen blad is, staat de modifier als woord.
  const prof = window._lastPlayerProfile || null;
  const formule = worpFormule(d, prof);
  const cls = wat === 'schade' ? '' : ` card-damage-pill--${wat === 'heelt' ? 'heal' : wat}`;
  return `<span class="prog-tegel-worp" onclick="event.stopPropagation()">
    <button type="button" class="card-damage-pill${cls}"
      onclick="window.dice?.rollFlash('${escArg(formule)}','${escArg(f.name || '')}'${wat === 'heelt' ? ",'heal'" : ''})"
      title="Gooi ${esc(worpTekst(d, prof))}">${icon(worpWatIcoon(d), { cls: 'icon-gi' })} ${esc(formule)}</button>
  </span>`;
}

// **De trappen op een rij, met een knop per trap.** In het venster is er ruimte
// voor meer dan één pil, en dan is dát het eerlijke beeld: Psychic Blades is
// 2d6 en wordt 3d6, 5d6 en 8d6. De trap die bij jouw level hoort krijgt een
// accent; de rest staat er grijs bij, zodat je ziet wat er komt.
function _worpRijHtml(f) {
  const geeft = Array.isArray(f?.geeft) ? f.geeft : [];
  // **Per groep een eigen reeks.** Twee worpen zijn alleen trappen van elkaar
  // als ze hetzelfde doen onder dezelfde voorwaarde; Battlerager Armor heeft
  // er twee die niets met elkaar te maken hebben (1d4 met je Strength
  // modifier, en 3 als je iemand grijpt) en die stonden hier als één reeks —
  // alsof de tweede de volgende trap was. Zo werd het gemeld.
  const groepen = worpGroepen(geeft);
  if (!groepen.length) return '';
  const lvl = Number(window._lastPlayerProfile?.level ?? 20) || 20;
  const nu = worpVoorLevel(geeft, lvl);
  return groepen.map(trappen => `<p class="prog-geeft-worpen">${icon(worpWatIcoon(trappen[0]))} ${trappen.map(d => {
    const aan = d === nu;
    const vanaf = Number(d.level) || 0;
    const prof2 = window._lastPlayerProfile || null;
    const f2 = worpFormule(d, prof2);
    // Zelfde vier standen als bij de pil op de tegel; dit is dezelfde knop,
    // een rij lang.
    const wat2 = worpWatVan(d);
    const cls2 = wat2 === 'schade' ? '' : ` card-damage-pill--${wat2 === 'heelt' ? 'heal' : wat2}`;
    return `<button type="button" class="card-damage-pill${cls2}${
      aan ? '' : ' card-damage-pill--straks'}"
      onclick="window.dice?.rollFlash('${escArg(f2)}','${escArg(f.name || '')}'${wat2 === 'heelt' ? ",'heal'" : ''})"
      title="Gooi ${esc(worpTekst(d, prof2))}${vanaf > 1 ? ` — vanaf level ${vanaf}` : ''}">${
      icon(worpWatIcoon(d), { cls: 'icon-gi' })} ${esc(f2)}${
      vanaf > 1 ? `<em>L${vanaf}</em>` : ''}</button>`;
  }).join('')}</p>`).join('');
}

function _geeftVanFeature(f) {
  const geeft = Array.isArray(f?.geeft) ? f.geeft : [];
  if (!geeft.length) return '';
  const prof = window._lastPlayerProfile;
  const { voorstel, bijKenmerk, tellers } = prof
    ? voorstelVoorBlad(geeft, prof, f.name, { abMax: _abMax(false) })
    : { voorstel: [], bijKenmerk: [], tellers: [] };
  const regel = (d) => {
    const cls = isVoorwaardelijk(d) ? 'mits' : landtOpBlad(d) ? 'blad' : 'kenmerk';
    return `<li class="prog-geeftregel prog-geeftregel--${cls}">${esc(geeftDeelTekst(d))}</li>`;
  };
  return `<div class="prog-geeft">
    <div class="prog-geeft-kop">Dit levert hij op</div>
    <ul class="prog-geeftlijst">
      ${geeft.filter(d => !isVoorwaardelijk(d)).map(regel).join('')}
      ${geeft.filter(isVoorwaardelijk).map(regel).join('')}
    </ul>
    ${voorstel.length ? `<p class="prog-geeft-blad">${icon('user')} Op je blad: ${
      esc(voorstel.map(v => `${v.label} ${v.van} → ${v.naar}`).join(' · '))}</p>` : ''}
    ${tellers.length ? `<p class="prog-geeft-blad">${icon('hourglass')} Bolletjes: ${
      esc(tellers.map(t => `${t.naam} ${t.max}×`).join(' · '))}</p>` : ''}
    ${_worpRijHtml(f)}
  </div>`;
}

// Tot hoever een ability score mag stijgen. Geen instelling en geen invulveld:
// het staat in de tekst van elke ASI ("can't increase an ability score above
// 20") en van elke Epic Boon ("to a maximum of 30"). De app weet dus welk getal
// geldt zodra hij weet wat voor feat het is.
// Wat het kaartje zelf zegt wint; anders volgt de grens uit de soort feat
// (20, en 30 bij een Epic Boon — zo staat het in hun eigen tekst).
// De standaardgrens, als de regel zelf er geen noemt: 20, en 30 bij een Epic
// Boon. Dat staat in hun eigen tekst, dus het is geen instelling. Wat ervan
// afwijkt staat op de regel (`geeft[].max`), niet op de feat — een feat kan
// er meer dan één hebben.
const _abMax = (isEpic) => (isEpic ? 30 : 20);

function _geeftPreviewHtml(naam, isEpic) {
  const geeft = _featGeeft(naam, isEpic);
  if (!geeft.length) return '';
  const prof = window._lastPlayerProfile;
  const { voorstel, bijKenmerk, tellers } = prof
    ? voorstelVoorBlad(geeft, prof, naam, { abMax: _abMax(isEpic) })
    : { voorstel: [], bijKenmerk: [], tellers: [] };
  // **Niet alles zonder voorwaarde landt in een vakje.** Een teller, een
  // spreuk en een eigen tekst hebben op het blad geen plek; die stonden als
  // "gaat op je blad" in beeld terwijl ze bij je kenmerken komen. Wat er écht
  // in een vakje komt weet `voorstelVoorBlad`, dus daar vragen we het.
  const regel = (d) => {
    const cls = isVoorwaardelijk(d) ? 'mits' : landtOpBlad(d) ? 'blad' : 'kenmerk';
    return `<li class="prog-geeftregel prog-geeftregel--${cls}">${esc(geeftDeelTekst(d))}</li>`;
  };
  return `<div class="prog-geeft">
    <div class="prog-geeft-kop">Dit levert hij op</div>
    <ul class="prog-geeftlijst">
      ${geeft.filter(d => !isVoorwaardelijk(d)).map(regel).join('')}
      ${geeft.filter(isVoorwaardelijk).map(regel).join('')}
    </ul>
    ${voorstel.length ? `<p class="prog-geeft-blad">${icon('user')} Op je blad: ${
      esc(voorstel.map(v => `${v.label} ${v.van} → ${v.naar}`).join(' · '))}</p>` : ''}
    ${tellers.length ? `<p class="prog-geeft-blad">${icon('hourglass')} Bolletjes: ${
      esc(tellers.map(t => `${t.naam} ${t.max}×`).join(' · '))}</p>` : ''}
    ${bijKenmerk.length ? `<p class="prog-geeft-noot">De rest komt bij je kenmerken te staan.</p>` : ''}
  </div>`;
}

// Het venstertje dat vraagt of het op je blad mag. Eén knop, en wat er staat
// is precies wat er gebeurt — inclusief waar het vandaan komt.
// Dezelfde PHB-termen als in geeft.js: Long Rest en Short Rest worden niet
// vertaald, de rest wel.
const _TERUG_ZIN = { lang: 'terug na een Long Rest', kort: 'terug na een Short or Long Rest',
                     'kort-een': 'één terug na een Short Rest, alles na een Long Rest',
                     turn: 'elke turn weer', dag: 'per dag', level: 'terug bij elk nieuw level' };
// Bij een keuze zijn het andere woorden voor hetzelfde moment: je uses komen
// niet terug, je mag opnieuw kiezen.
const _TERUG_KIES_ZIN = { lang: 'kies opnieuw na een Long Rest',
                          kort: 'kies opnieuw na een Short or Long Rest',
                          'kort-een': 'kies opnieuw na een Short or Long Rest',
                          turn: 'kies elke turn opnieuw', dag: 'kies elke dag opnieuw',
                          level: 'kies opnieuw bij elk nieuw level' };

function _geeftVoorstelTonen(charId, voorstel, tellers = [], spreuken = []) {
  const rijen = voorstel.map(v =>
    `<li><strong>${esc(v.label)}</strong> ${esc(String(v.van))} → ${esc(String(v.naar))}
       <span class="dm-hint">${esc(v.waarom)}${v.noot ? ` — ${esc(v.noot)}` : ''}</span></li>`).join('');
  // **En de bolletjes.** Een teller op een feat zegt precies wat een rij
  // bolletjes nodig heeft: hoeveel, en wanneer ze terugkomen. Dat aantal is
  // hier al uitgerekend tegen dít blad, dus er staat een getal en geen formule
  // — "4 bolletjes" is wat je wilt lezen, niet "je Proficiency Bonus".
  const tellerRijen = tellers.map(t => ((t.opties || []).length
    // **Een keuze is geen rij bolletjes.** *Armor Model* geeft je één stand uit
    // een lijst, niet een aantal — dus zeggen we dát, met de lijst erbij.
    ? `<li><strong>${esc(t.naam)}</strong> — een keuze uit ${t.opties.length}:
         ${esc(t.opties.join(', '))}
         <span class="dm-hint">${esc(_TERUG_KIES_ZIN[t.terug] || 'blijft staan tot je hem zelf wijzigt')}</span></li>`
    : `<li><strong>${esc(t.naam)}</strong> — ${t.max} ${t.max === 1 ? 'bolletje' : 'bolletjes'}
         <span class="dm-hint">${esc(_TERUG_ZIN[t.terug] || 'komt niet vanzelf terug')}</span></li>`)).join('');
  // **En de spreuken.** Die stonden bij de kenmerken als zin, dus moest je ze
  // met de hand in je boek zetten — als speler via een verzoek aan de DM,
  // terwijl je feature hem je gewoon geeft.
  const spreukRijen = spreuken.map(sp =>
    `<li><strong>${esc(sp.naam)}</strong>
       <span class="dm-hint">${esc(sp.waarom)}</span></li>`).join('');
  window.app.openModal('Op je blad zetten?', '', `
    ${rijen ? `<ul class="prog-geeft-voorstel">${rijen}</ul>` : ''}
    ${tellerRijen ? `<div class="prog-teller-kop">${icon('hourglass')} ${
      tellers.every(t => (t.opties || []).length) ? 'Wat je kiest' : 'Bolletjes om af te vinken'}</div>
      <ul class="prog-geeft-voorstel">${tellerRijen}</ul>` : ''}
    ${spreukRijen ? `<div class="prog-teller-kop">${icon('open-book')} In je spreukenboek</div>
      <ul class="prog-geeft-voorstel">${spreukRijen}</ul>` : ''}
    <div class="dm-feature-row" style="justify-content:flex-end">
      <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">Laat maar</button>
      <button class="dm-btn dm-btn-primary"
        onclick="window.progressie.geeftToepassen('${escArg(charId)}')">${icon('check')} Doen</button>
    </div>`);
  _geeftWachtrij = voorstel;
  _tellerWachtrij = tellers;
  _spreukWachtrij = spreuken;
}
let _geeftWachtrij = [];
let _tellerWachtrij = [];
let _spreukWachtrij = [];

// ── Tijdlijn-weergave ──────────────────────────────────────────────
// key     = featKey
// unlocked = lvl <= charLevel
// choices  = { key → waarde }
// charId   = speler-ID
// featName = 'Ability Score Improvement' | 'Epic Boon' | andere feature
// lvl      = level waarop deze feature zit
// clsName  = klassenaam (voor context)
// otherFeats = andere feature-namen op hetzelfde level (voor #4 context)
function _choiceField(key, unlocked, choices, charId, featName, lvl, clsName, otherFeats) {
  if (!charId) return '';
  const saved = choices[key] || '';

  const isASI  = featName === 'Ability Score Improvement';
  const isEpic = featName === 'Epic Boon';

  if (!isASI && !isEpic) {
    // Gewoon tekstveld voor andere keuzes
    return `<div class="prog-choice-row">
      <input class="prog-choice-input" type="text"
        placeholder="Noteer jouw keuze…"
        value="${esc(saved)}"
        ${!unlocked ? 'disabled' : ''}
        onchange="event.stopPropagation();window.progressie.saveChoice('${escArg(key)}',this.value)"
        onclick="event.stopPropagation()">
    </div>`;
  }

  // ASI / Epic Boon: feat-picker
  const featOptions = _featNames(isEpic);
  const safeKey = key.replace(/[^a-z0-9]/gi, '_');

  // Al bevestigd → toon feat prominent, kleine Wijzigen-knop
  if (saved && unlocked) {
    const featDesc = _featDesc(saved);
    return `<div class="prog-feat-confirmed" onclick="event.stopPropagation()">
      <span class="prog-feat-confirmed-label">${icon('check')} Gekozen feat:</span>
      <button type="button" class="prog-feat-confirmed-name"
        onclick="event.stopPropagation();window.progressie.openFeatDetail('${escArg(saved)}')"
        title="Klik voor beschrijving">${esc(saved)} ${icon('eye', {cls:'prog-feat-eye'})}</button>
      ${featDesc ? `<div class="prog-feat-confirmed-desc">${_md(featDesc)}</div>` : ''}
      <button type="button" class="prog-feat-wijzigen"
        onclick="event.stopPropagation();window.progressie.clearFeat('${escArg(key)}')"
        title="Een andere feat kiezen">${icon('pencil')} Wijzigen</button>
    </div>`;
  }

  // Picker: dropdown + preview-zone
  const contextHtml = (otherFeats && otherFeats.length)
    ? `<div class="prog-feat-context">Ook op level ${lvl}: ${otherFeats.map(n => `<em>${esc(n)}</em>`).join(', ')}</div>`
    : '';

  // **Gegroepeerd, niet gefilterd.** Een feat die je niet haalt blijft
  // gewoon te kiezen — de uitzonderingen zijn in 5e eerder regel dan
  // uitzondering, en de DM beslist. Maar in een lijst van zestig namen wil je
  // wél zien welke bij je passen, dus staan die bovenaan. Weten we het niet,
  // dan staan ze bij de rest: een aparte bak "onbekend" is precisie die we
  // niet hebben.
  const past = [], rest = [];
  for (const f of featOptions) (_featStand(f, isEpic)?.haalt === false ? rest : past).push(f);
  const optie = (f) => `<option value="${esc(f)}">${esc(f)}</option>`;
  const gesplitst = past.length && rest.length;
  const soortLabel = isEpic ? 'Epic Boons' : 'General feats';

  return `<div class="prog-choice-row prog-choice-row--feat" onclick="event.stopPropagation()">
    ${contextHtml}
    <select class="prog-feat-select" id="prog-feat-sel-${safeKey}"
      ${!unlocked ? 'disabled' : ''}
      onchange="event.stopPropagation();window.progressie.previewFeat('${escArg(key)}','${safeKey}',this.value,'${escArg(clsName||'')}',${lvl||0})">
      <option value="">— Kies een feat —</option>
      ${gesplitst ? `
        <optgroup label="Passen bij jou">${past.map(optie).join('')}</optgroup>
        <optgroup label="Vragen nog iets van je">${rest.map(optie).join('')}</optgroup>`
      : `<optgroup label="${esc(soortLabel)}">${featOptions.map(optie).join('')}</optgroup>`}
      <option value="__custom__">Anders (typ zelf)…</option>
    </select>
    <div class="prog-feat-preview" id="prog-feat-prev-${safeKey}"></div>
  </div>`;
}

// **Wat er op een later level verandert, staat op dat level.** Een feature
// staat één keer in de progressie en wordt later sterker — "The die becomes a
// d8 at level 5" — en dat zat tot nu alleen in de alinea op level 1. Op de
// tijdlijn van een Bard van 10 stond bij 5 en bij 10 dus niets, terwijl er op
// allebei iets gebeurde.
//
// `groeiVan` (zie `feature-groei.js`) haalt per trede de **zin** uit de tekst
// die er al staat. Eén uitzondering: staat de feature op dat level toch al als
// eigen regel in de progressie (Ability Score Improvement staat vijf keer),
// dan is de groeiregel een herhaling en laten we hem weg.
function _groeiPerLevel(prog, cls, subclass) {
  const staatOp = new Map();
  const alle = [];
  for (let lvl = 1; lvl <= 20; lvl++) {
    for (const f of _featuresForLevel(prog, cls.data, subclass, lvl)) {
      if (!staatOp.has(f.name)) staatOp.set(f.name, new Set());
      staatOp.get(f.name).add(lvl);
      alle.push({ f, lvl });
    }
  }
  const uit = new Map();
  for (const { f, lvl } of alle) {
    const desc = f.desc || _srdDesc(f.name, cls.key) || '';
    for (const g of groeiVan({ ...f, desc }, lvl)) {
      if (staatOp.get(f.name)?.has(g.level)) continue;
      if (!uit.has(g.level)) uit.set(g.level, []);
      const rij = uit.get(g.level);
      if (!rij.some(x => x.naam === f.name)) rij.push({ naam: f.name, tekst: g.tekst, van: lvl });
    }
  }
  return uit;
}

function _groeiHtml(rijen) {
  return (rijen || []).map(r => `
    <div class="prog-groei" title="${esc(r.naam)} — je kreeg hem op level ${r.van}">
      <span class="prog-groei-kop"><span class="prog-tegel-niv">${r.lvl}</span> ${esc(r.naam)}</span>
      <span class="prog-groei-tekst">${_md(r.tekst)}</span>
    </div>`).join('');
}

// Welke classes je hebt uitgeklapt onder *Wat komt er nog*; een hertekening klapt ze niet dicht.
const _laterOpen = new Set();
// "Ranger Subclass" en "Subclass feature" zijn plaatshouders uit het boek. Heb je gekozen,
// dan staan de echte features eronder en zegt de kop al welke het is.
const _PLAATSHOUDER = /^(\w+ )?subclass( feature)?$/i;
function _classTimeline(prog, cls, subclassName, charLevel, isMulti, charId, favs, choices) {
  const subclass = _findSubclass(cls.data, subclassName);
  const artKey   = _classArtKey(cls.key);
  const klas = [], sub = [], later = [], gegroeid = [], groeitNog = [];
  const groeiOp = _groeiPerLevel(prog, cls, subclass);
  for (let lvl = 1; lvl <= 20; lvl++) {
    const unlocked = lvl <= charLevel;
    (unlocked ? gegroeid : groeitNog).push(...(groeiOp.get(lvl) || []).map(g => ({ ...g, lvl })));
    for (const f of _featuresForLevel(prog, cls.data, subclass, lvl)) {
      const fKey = _featKey(cls.key, lvl, f.name);
      const huls = (f._kind === 'subclass' && subclass) || (f._kind !== 'subclass' && _PLAATSHOUDER.test(f.name) && (subclass || !/feature/i.test(f.name)));
      if (huls && !_slotsVan({ ...f, clsName: cls.key, level: lvl, kind: f._kind }).length) continue;
      const kiest = _isChoiceFeat(f), gekozen = kiest ? choices[fKey] || '' : '';
      const fi = _neem({
        name: f._kind === 'subclass' && subclass ? `${f.name}: ${subclass.key}` : f.name,
        // **De naam zoals hij in de progressie staat**, zonder de subclass erachter: alles
        // wat een regel moet terugvinden (een keuzeslot, een groeitrede) zoekt daarop.
        ruweNaam: f.name,
        desc: f.desc || _srdDesc(f.name, cls.key) || '', level: lvl, artKey, kind: f._kind || 'class',
        // Berekend uit de bronregel, waar de vlag nog heel is — zie `_isChoiceFeat`.
        choice: kiest, geeft: f.geeft, acties: f.acties,
        cat: _resolveCat(f, f._kind), img: f.img, imgKind: f.imgKind, key: fKey, _fav: favs.has(fKey), clsName: cls.key,
        subName: f._kind === 'sub' || f._kind === 'subclass' ? subclass?.key || '' : '',
        dicht: !unlocked, nu: lvl === charLevel,
        // Bij een keuze is het antwoord wat je wilt lezen, niet de vraag.
        sub: gekozen || (kiest && unlocked ? 'Nog te kiezen' : f._kind === 'sub' && !unlocked ? subclass.key : ''), open: kiest && unlocked && !gekozen,
      });
      (!unlocked ? later : f._kind === 'sub' ? sub : klas).push(fi);
    }
  }
  const groei = (rij, open) => rij.length ? `<details class="prog-groeilijst"${open ? ' open' : ''}><summary>${icon('chevrons-up')} ${open ? 'Wat er meegroeit' : 'Meegegroeid'} <small>${rij.length}</small></summary>${_groeiHtml(rij)}</details>` : '';
  const kop = (ic, naam, meta) => `<div class="player-dash-section-title">${icon(ic, { cls: 'icon-gi' })} ${esc(naam)} <span class="prog-sub-meta">${esc(meta)}</span></div>`;
  return `
    <div class="player-dash-section prog-class${isMulti ? ' prog-class--multi' : ''}" data-prog-blok="class">
      ${kop('crossed-swords', cls.key, `level ${charLevel}${subclassName ? '' : ' · nog geen subclass'}`)}
      ${_subLeegHtml(subclass, subclassName)}
      ${_rasterHtml(klas)}${groei(gegroeid, false)}
    </div>
    ${sub.length ? `<div class="player-dash-section" data-prog-blok="sub">${kop('sparkles', subclass.key, 'subclass')}${_rasterHtml(sub)}</div>` : ''}
    ${later.length || groeitNog.length ? `<details class="prog-later" data-prog-blok="later" data-klas="${esc(cls.key)}"${_laterOpen.has(cls.key) ? ' open' : ''}
      ontoggle="window.progressie.later(this)"><summary>${icon('lock')} Wat komt er nog<span>${isMulti ? esc(cls.key) + ' ' : ''}level ${charLevel + 1} en hoger</span></summary>
      ${_rasterHtml(later)}${groei(groeitNog, true)}</details>` : ''}`;
}

function _speciesBlock(species, ctx, charId, favs) {
  const charLvl = _totalLevel(ctx);
  const levels  = species.data.levels || {};
  const fis = Object.keys(levels).map(Number).sort((a, b) => a - b).flatMap(lvl => levels[lvl].map(f => {
    const fKey = _featKey(species.key, lvl, f.name);
    return _neem({
      name: f.name, desc: f.desc || _srdDesc(f.name, species.key) || '',
      level: lvl, kind: 'species', cat: _resolveCat(f, 'species'), geeft: f.geeft, acties: f.acties, dicht: lvl > charLvl,
      key: fKey, _fav: !!favs?.has(fKey), clsName: species.key, subName: ctx.originVariant || '',
    });
  }));
  return `
    <div class="player-dash-section prog-species" data-prog-blok="species">
      <div class="player-dash-section-title">${icon('user')} ${esc(species.key)} <span class="prog-sub-meta">species</span></div>
      ${_rasterHtml(fis)}
    </div>`;
}

function _backgroundBlock(background, charId, favs) {
  const feats = background.data.levels?.[1] || background.data.levels?.['1'] || [];
  const fis = feats.map(f => {
    const fKey = _featKey('bg:' + background.key, 1, f.name);
    return _neem({
      name: f.name, desc: f.desc || '', level: 1, kind: 'background', cat: _resolveCat(f, 'background'), geeft: f.geeft, acties: f.acties,
      key: fKey, _fav: !!favs?.has(fKey), clsName: background.key,
    });
  });
  return `
    <div class="player-dash-section prog-background" data-prog-blok="background">
      <div class="player-dash-section-title">${icon('scroll-text')} ${esc(background.key)} <span class="prog-sub-meta">background</span></div>
      ${_rasterHtml(fis)}
    </div>`;
}

// ── Publieke API (window.progressie) ──────────────────────────────
// Wat je niet mag tonen, wijs je aan. Zelfde regel als bij de spreuken: de
// SRD-tekst geven we door, de rest niet — maar linken naar een plek waar het wél
// staat mag wel. Leeg sjabloon (`meta.bronLink`) = alleen de mededeling.
function _geenTekstBlok(naam) {
  const link = window.app?.bronLink?.(naam, 'features') || '';
  return `<div class="prog-geen-tekst">
    <p>Deze beschrijving maakt geen deel uit van de vrij te gebruiken SRD, dus hij staat hier niet.</p>
    ${link ? `<a class="prog-geen-tekst-knop" href="${esc(link)}" target="_blank" rel="noopener">
      ${icon('book-open')} Lees hem elders</a>` : ''}
  </div>`;
}

// ── Bron voor de Vaardigheden-tab ─────────────────────────────────
// De Vaardigheden-tab (render-vaardigheden.js) toont dezelfde features, traits
// en feats, maar dan als doorzoekbare lijst in plaats van langs één tijdlijn.
// Hij haalt ze hier op en niet zelf bij de API, zodat er maar één plek is die
// weet waar een beschrijving vandaan komt: eerst wat de DM zelf schreef, dan
// de SRD, en anders niets (`geenTekst`, waarop de app naar buiten verwijst).
// Wat één level van één klasse ontsluit — met de tekst er al bij gezocht.
// Hier en niet in app.js, omdat dit bestand de enige plek is die weet waar een
// beschrijving vandaan komt (eigen tekst, SRD, of nergens en dan de verwijzing).
// Drie soorten, want ze vragen iets anders van de speler: iets dat je krijgt,
// iets dat je moet kiezen, en iets dat vanzelf meegroeit (dat laatste rekent de
// server uit, want daar staan de slot- en proficiency-tabellen).
export async function levelupFeatures(klasse, subclassNaam, level, opties = {}) {
  const bron = await naslagBron();
  const krijgt = [], kiest = [], verandert = [];

  // Species-traits hangen aan het **personagelevel**, niet aan een klasse: een
  // Elf krijgt op 3 en 5 zijn Lineage-spreuk, ook als hij dat level in een
  // tweede klasse haalt. Ze stonden hier niet, en juist daar zitten de spreuken
  // die je van je volk krijgt.
  // **En wat je al had, maar nu anders is.** Een feature staat één keer in de
  // progressie en wordt later sterker ("The die becomes a d8 at level 5"). Dat
  // stond nergens in dit venster: je ging omhoog, er kwam "niets nieuws op dit
  // level" te staan, en je Bardic Inspiration was intussen een d8 geworden
  // zonder dat iemand het zei. `groeiVan` haalt de zin uit de tekst die er al
  // staat (zie `feature-groei.js`).
  //
  // Staat de feature op dít level toch al als eigen regel, dan hoort hij bij
  // *dit krijg je* en niet hier — anders leest de speler hem twee keer.
  const groeiBij = (lijst, eigenLevel, doelLevel, label, alStaatErOp) => {
    for (const f of (lijst || [])) {
      if (!f?.name || alStaatErOp.has(f.name)) continue;
      const desc = f.desc || _srdDesc(f.name, label) || '';
      for (const g of groeiVan({ ...f, desc }, eigenLevel)) {
        if (g.level !== doelLevel) continue;
        if (verandert.some(x => x.naam === f.name)) continue;
        verandert.push({ naam: f.name, html: _md(g.tekst), soort: 'verandert' });
      }
    }
  };

  // **En wat een feature je pas op dít level geeft.** Een benefit of een
  // option kan sinds 7 dec 2026 een eigen level dragen: Artificer
  // Spellcasting leert een extra cantrip op 10 en 14, Channel Divinity gaat
  // van 2 naar 3 uses op 6. Dat zijn geen nieuwe features — ze staan één keer
  // in de progressie, op hun eigen level — dus zonder deze lus zou de
  // level-up zeggen dat er niets nieuws is.
  //
  // Het hoort bij *wat er verandert* en niet bij *dit krijg je*: je hád die
  // feature al. `groeiVan` hierboven doet hetzelfde voor wat alleen in de
  // tekst staat; dit is wat de DM zelf vastlegde.
  const opLevelBij = (lijst, doelLevel, label) => {
    for (const f of (lijst || [])) {
      if (!f?.name) continue;
      // **Een feature die elk level om aandacht vraagt.** Replicate Magic
      // Item geeft niets nieuws maar laat je er wél een wisselen; zonder deze
      // regel zweeg het venster erover, en dan vergeet je het.
      if (f.elkLevel) {
        const naamE = label ? `${f.name} (${label})` : f.name;
        if (!verandert.some(x => x.naam === naamE)) {
          verandert.push({ naam: naamE, soort: 'verandert',
            html: '<p>Je mag hier bij elk nieuw level iets aan wisselen.</p>' });
        }
      }
      const delen = (Array.isArray(f.geeft) ? f.geeft : [])
        .filter(d => Number(d?.level) === doelLevel);
      if (!delen.length) continue;
      const zin = delen.map(d => geeftDeelTekst(d)).filter(Boolean).join(' · ');
      if (!zin) continue;
      const naam = label ? `${f.name} (${label})` : f.name;
      if (verandert.some(x => x.naam === naam)) continue;
      verandert.push({ naam, html: _md(zin), soort: 'verandert' });
    }
  };

  const species = _findSpecies(bron.prog, opties.species);
  const totaal = parseInt(opties.totaalLevel) || 0;
  if (species && totaal) {
    for (const f of (species.data.levels?.[totaal] || [])) {
      const desc = f.desc || _srdDesc(f.name, species.key) || '';
      krijgt.push({
        naam: `${f.name} (${species.key})`,
        html: desc ? _md(desc) : _geenTekstBlok(f.name),
        soort: 'species',
      });
    }
  }

  // Een species-trait hangt aan je **personage**level, dus zijn groei ook: een
  // Dragonborn blaast harder op 5, 11 en 17 — ook als hij dat level in zijn
  // tweede klasse haalt.
  if (species && totaal) {
    const opDitLevel = new Set((species.data.levels?.[totaal] || []).map(f => f?.name).filter(Boolean));
    for (const [lv, fs] of Object.entries(species.data.levels || {})) {
      groeiBij(fs, Number(lv) || 0, totaal, species.key, opDitLevel);
    }
  }

  const cls = _findClass(bron.prog, klasse);
  if (!cls) return { krijgt, kiest, verandert };
  const subclass = _findSubclass(cls.data, subclassNaam);

  for (const f of _featuresForLevel(bron.prog, cls.data, subclass, parseInt(level) || 1)) {
    const desc = f.desc || _srdDesc(f.name, f._kind === 'sub' && subclass ? subclass.key : cls.key) || '';
    const regel = {
      naam: f._kind === 'sub' && subclass ? `${f.name} (${subclass.key})` : f.name,
      html: desc ? _md(desc) : _geenTekstBlok(f.name),
      soort: f._kind === 'sub' ? 'subclass' : (f._kind || 'class'),
    };
    // Een ASI, een Epic Boon of de subklassekeuze zelf zijn geen cadeautjes
    // maar vragen: die horen apart te staan, anders scrolt de speler eroverheen.
    if (f._kind === 'shared' || f._kind === 'subclass') {
      kiest.push({ ...regel, html: f._kind === 'subclass' && !subclass
        ? '<p>Kies je subklasse — dat doe je op het Progressie-tabblad.</p>'
        : regel.html });
    } else {
      krijgt.push(regel);
    }
  }

  // En van de class en zijn subclass: alles van een eerder level dat op dít
  // klasselevel een trede heeft.
  const lv = parseInt(level) || 1;
  const opDitLevel = new Set(_featuresForLevel(bron.prog, cls.data, subclass, lv).map(f => f?.name).filter(Boolean));
  for (let l = 1; l < lv; l++) {
    groeiBij(_featuresForLevel(bron.prog, cls.data, subclass, l), l, lv, cls.key, opDitLevel);
  }
  // Ook van dít level zelf: een feature die je nu krijgt kan een benefit
  // dragen die pas later aangaat, maar net zo goed een die nú geldt.
  for (let l = 1; l <= lv; l++) {
    opLevelBij(_featuresForLevel(bron.prog, cls.data, subclass, l), lv, '');
  }
  // En van je species, dat op je personagelevel loopt.
  if (species && totaal) {
    for (const arr of Object.values(species.data.levels || {})) opLevelBij(arr, totaal, species.key);
  }
  return { krijgt, kiest, verandert };
}

export async function naslagBron() {
  const [prog] = await Promise.all([api.progression(), _loadSrd(), _loadBackgrounds(), _loadFeatLib(), _laadEisBronnen()]);
  // Een **lege** lijst is geen keuze maar een restant: schrijft de DM één eigen
  // feat weg, dan staat er ineens `feats: { general: [x], epic: [] }` en zouden
  // de twaalf Epic Boons uit de seed verdwenen zijn — ook uit de keuzelijst op
  // de tijdlijn. Leeg betekent hier dus "nog niets eigens".
  const seed = _seedFeatLibrary();
  const opgeslagen = (prog?.feats && typeof prog.feats === 'object') ? prog.feats : {};
  const feats = {
    general: opgeslagen.general?.length ? opgeslagen.general : seed.general,
    epic:    opgeslagen.epic?.length    ? opgeslagen.epic    : seed.epic,
  };
  _curFeats = feats;
  return {
    prog,
    backgrounds: (prog?.backgrounds && Object.keys(prog.backgrounds).length) ? prog.backgrounds : (_bgLib || {}),
    feats,
    srdDesc: _srdDesc,
    geenTekstBlok: _geenTekstBlok,
    md: _md,
  };
}

// Eén plek die een slot wegschrijft; de twee ingangen (een knop, een vrij
// veld) doen hetzelfde en mogen niet uiteenlopen. De server stuurt daarna
// `player:keuzes`, waar de dagkeuze en het spelersblad al aan hangen.
let _slotBezig = false;
async function _slotBewaar(sleutel, namen) {
  const charId = _lastRenderArgs?.ctx?.charId;
  if (!charId || _slotBezig) return;
  _slotBezig = true;
  try {
    const r = await api.post(`/characters/${charId}/keuzes`, { sleutel, namen });
    _keuzeSlots = r?.slots || _keuzeSlots;
    _refresh();
  } catch (e) {
    window._showToast?.(e?.message || 'Dat lukte niet');
  } finally { _slotBezig = false; }
}

/**
 * Wat je class en subclass je tot level 20 geven, voor de medaillekast. Wat je zelf
 * kiest (ASI, Epic Boon) en wat alleen een keuzemoment is blijft eruit: dat is geen
 * onderscheiding. `klassen` is [{naam, level, sub}].
 */
export async function onderscheidingen(klassen) {
  const bron = await naslagBron(), uit = [];
  for (const k of klassen) {
    const c = _findClass(bron.prog, k.naam), s = c && k.sub ? _findSubclass(c.data, k.sub) : null;
    for (const [van, data] of [[c, c?.data], [s, s?.data]]) for (const [lvl, lijst] of Object.entries(data?.levels || {})) for (const f of (lijst || [])) {
      if (!f?.name || /^(ability score|epic boon|weapon mastery)|subclass( feature)?$/i.test(f.name) || uit.some(x => x.naam === f.name && x.klasse === k.naam)) continue;
      const desc = f.desc || _srdDesc(f.name, van.key) || _srdDesc(f.name, c.key) || '';
      uit.push({ naam: f.name, level: Number(lvl), klasse: k.naam, van: van.key, heeft: k.level >= Number(lvl), icoon: _resolveCat(f).icon, html: desc ? _md(desc) : _geenTekstBlok(f.name) });
    }
  }
  return uit.sort((a, b) => a.level - b.level);
}

/**
 * Welke features van dit personage iets van je beurt vragen, voor het beurtscherm:
 * `[{naam, van, kost: ['bonus'], wat: ['Dash'], html}]`. De kost is wat de DM aantikte, en anders wat
 * de tekst zegt (`actiesVan`). `aanvallen` is hoe vaak je mag slaan met één Attack action.
 */
export async function beurtFeatures(p) {
  const bron = await naslagBron(), uit = []; let aanvallen = 1;
  const multi = p.multiclass === true || p.multiclass === 'true', totaal = parseInt(p.level) || 1;
  const bij = (data, tot, van, ...sleutels) => {
    for (const [lvl, lijst] of Object.entries(data?.levels || {})) if (Number(lvl) <= tot) for (const f of (lijst || [])) neem(f, van, sleutels);
  };
  const neem = (f, van, sleutels) => {
    if (!f?.name || uit.some(x => x.naam === f.name)) return;
    const extra = /^(two |three )?extra attacks?$/i.exec(f.name);
    if (extra) { aanvallen = Math.max(aanvallen, /two/i.test(extra[1] || '') ? 3 : /three/i.test(extra[1] || '') ? 4 : 2); return; }
    const desc = f.desc || sleutels.map(s => _srdDesc(f.name, s)).find(Boolean) || '';
    const acties = actiesVan({ ...f, desc }).filter(a => a.kost !== 'check');
    if (acties.length) uit.push({ naam: f.name, van, kost: acties.map(a => a.kost), wat: [...new Set(acties.flatMap(a => a.wat))], html: desc ? _md(desc) : _geenTekstBlok(f.name) });
  };
  for (const [klasse, sub, lvl] of [[p.klasse, p.subclass, multi ? parseInt(p.klasseLevel) || 1 : totaal], ...(multi ? [[p.multiKlasse, p.multiSubclass, parseInt(p.multiKlasseLevel) || 1]] : [])]) {
    const c = _findClass(bron.prog, klasse), s = c && sub ? _findSubclass(c.data, sub) : null;
    if (c) bij(c.data, lvl, c.key, c.key);
    if (s) bij(s.data, lvl, s.key, s.key, c.key);
  }
  const volk = _findSpecies(bron.prog, p.origin);
  if (volk) { bij(volk.data, totaal, volk.key, volk.key); bij(volk.data.varianten?.[p.originVariant], totaal, p.originVariant, p.originVariant, volk.key); }
  let gekozen = {}; try { gekozen = JSON.parse(p.featChoices || '{}'); } catch { /* niets gekozen */ }
  const namen = new Set(Object.values(gekozen).map(v => String(v || '').trim().toLowerCase()));
  for (const f of [...bron.feats.general, ...bron.feats.epic]) if (namen.has(String(f?.name || '').toLowerCase())) neem(f, 'Feat', ['feat']);
  return { features: uit, aanvallen };
}

window.progressie = {
  later: (el) => { _laterOpen[el.open ? 'add' : 'delete'](el.dataset.klas); },
  onderscheidingen,
  beurtFeatures,
  // Tikken op een optie: aan of uit. Mag je er maar één en kies je een tweede,
  // dan valt de oudste eraf — prettiger dan een knop die niets doet en je laat
  // raden waarom. Zelfde gedrag als in de dagkeuze.
  kiesSlot(sleutel, naam) {
    const sl = _keuzeSlots.find(x => x.sleutel === sleutel);
    if (!sl) return;
    const nu = [...(sl.gekozen || [])];
    const i = nu.indexOf(naam);
    if (i >= 0) nu.splice(i, 1);
    else { nu.push(naam); while (nu.length > (sl.keuze?.aantal || 1)) nu.shift(); }
    return _slotBewaar(sleutel, nu);
  },
  vulSlot(sleutel, waarde) { return _slotBewaar(sleutel, [waarde]); },

  // Aangeroepen vanuit app.js na level-/klasse-wijziging, zonder dat het Progressie-tabblad open hoeft te zijn.
  async triggerSync(charId, ctx) {
    if (!charId || !ctx?.klasse) return;
    try {
      const prog = await api.progression();
      if (prog?.classes) await _syncNewFeaturesToTraits(prog, ctx, charId);
    } catch { /* stille fout — sync is best-effort */ }
  },

  // ── Beheer ──
  beheerOpen(naam) {
    const vorige = _bhOpen; _bhOpen = _bhOpen === naam ? '' : naam;
    for (const n of new Set([vorige, naam])) if (n) this.bijRegel(n);
  },
  beheerNaar(naam) { _filter = ''; _bhOpen = _featIndex.find(f => f.bij === naam || _stand(f)?.name === naam)?.bij || naam; _bhNaar = true; },
  beheerLees(naam) { _bhHeel = _bhHeel === naam ? '' : naam; this.bijRegel(naam); },
  tekstVan(naam) { const f = _featIndex.find(x => x.bij === naam || _stand(x)?.name === naam); return f ? _tekst(f) : ''; },
  // Eén regel of tegel bijwerken nadat er iets bewaard is. `stil`: alleen de tekens, want je tikt nog.
  bijRegel(naam, stil) {
    const fi = _featIndex.findIndex(f => f.bij === naam || _stand(f)?.name === naam), el = document.querySelector(`.prog-panel [data-sleutel="p${fi}"]`);
    if (fi < 0 || !el) return;
    if (stil) { const s = el.querySelector('.bh-tekens'); if (s) { s.innerHTML = bij.tekens(_stand(_featIndex[fi])); return; } }
    const doos = document.createElement('div'), sel = document.activeElement?.closest?.('.bh') === el ? [...el.querySelectorAll('button,input,select,textarea')].indexOf(document.activeElement) : -1;
    doos.innerHTML = (_inBeheer() ? _beheerRij : _progTegel)(fi); const nieuw = doos.firstElementChild; el.replaceWith(nieuw);
    if (sel >= 0) nieuw.querySelectorAll('button,input,select,textarea')[sel]?.focus({ preventScroll: true });
    const t = document.getElementById('bh-telling'); if (t) t.textContent = _telling();
  },

  // Laat een deel zien. Elk raster schuift zelf naar zijn nieuwe stand; de blokken blijven staan.
  kies(v) {
    const el = document.querySelector('.prog-panel'); _filter = v; _progOpen = null;
    if (!el) return;
    for (const r of el.querySelectorAll('[data-raster]')) {
      const vul = () => { r.innerHTML = _rijHtml(_blokken[r.dataset.raster]); };
      if (window._tegelFlip && r.offsetParent) window._tegelFlip(r, vul, { zacht: true }); else vul();
    }
    document.getElementById('prog-filter').innerHTML = _filterBalk();
    _blokkenBij(el);
  },

  // Feat geselecteerd in dropdown → toon beschrijving + bevestig-knop
  async previewFeat(key, safeKey, featName, clsName, lvl) {
    const prevEl = document.getElementById(`prog-feat-prev-${safeKey}`);
    if (!prevEl) return;
    if (!featName) { prevEl.innerHTML = ''; return; }

    const actionsHtml = (name) => `
      <div class="prog-feat-actions">
        <button type="button" class="prog-feat-confirm"
          onclick="event.stopPropagation();window.progressie.confirmFeat('${escArg(key)}','${safeKey}','${escArg(name)}','${escArg(clsName)}',${lvl})">
          ${icon('check')} Bevestigen
        </button>
        <button type="button" class="prog-feat-cancel"
          onclick="event.stopPropagation();document.getElementById('prog-feat-sel-${safeKey}').value='';document.getElementById('prog-feat-prev-${safeKey}').innerHTML=''">
          Annuleren
        </button>
      </div>`;

    if (featName === '__custom__') {
      prevEl.innerHTML = `<div class="prog-feat-preview-body">
        <input class="prog-choice-input" type="text" placeholder="Naam van de feat…"
          style="margin-top:6px"
          onkeydown="if(event.key==='Enter'){event.preventDefault();window.progressie.confirmFeat('${escArg(key)}','${safeKey}',this.value,'${escArg(clsName)}',${lvl})}">
        ${actionsHtml('__custom_input__')}
      </div>`;
      // Overschrijf confirm-knop met versie die input leest
      const btn = prevEl.querySelector('.prog-feat-confirm');
      if (btn) btn.onclick = (e) => {
        e.stopPropagation();
        const val = prevEl.querySelector('input')?.value?.trim();
        if (val) window.progressie.confirmFeat(key, safeKey, val, clsName, lvl);
      };
      prevEl.querySelector('input')?.focus();
      return;
    }

    // Toon laad-indicator terwijl we de beschrijving ophalen
    prevEl.innerHTML = `<div class="prog-feat-preview-body">
      <strong class="prog-feat-preview-name">${esc(featName)}</strong>
      <p style="font-style:italic;color:#9a8060;font-size:12px">Beschrijving laden…</p>
    </div>`;

    // SRD laden en beschrijving zoeken
    await Promise.all([_loadSrd(), _laadEisBronnen()]);
    const desc = _featDesc(featName);

    prevEl.innerHTML = `<div class="prog-feat-preview-body">
      <strong class="prog-feat-preview-name">${esc(featName)}</strong>
      ${window.schetsen?.bladHtml(featName, isEpicKey(key) ? 'Epic Boons' : 'Feats') || ''}
      ${_eisPreviewHtml(featName, isEpicKey(key))}
      ${_geeftPreviewHtml(featName, isEpicKey(key))}
      ${desc
        ? `<div class="prog-feat-preview-desc">${_md(desc)}</div>`
        : `<p style="font-style:italic;color:#8a7050;font-size:12px">Geen beschrijving beschikbaar — zie de Player's Handbook.</p>`}
      ${actionsHtml(featName)}
    </div>`; window.schetsen?.start(prevEl);
  },

  // Feat bevestigd → opslaan + toevoegen aan personage-kenmerken (karakter-tab)
  // Het voorstel toepassen. Per veld één patch; `skillProfs` is een object en
  // gaat als geheel mee, de rest is een tekstveld.
  async geeftToepassen(charId) {
    const werk = _geeftWachtrij; _geeftWachtrij = [];
    const tellers = _tellerWachtrij; _tellerWachtrij = [];
    const spreuken = _spreukWachtrij; _spreukWachtrij = [];
    window.app.closeModal();
    // **De spreuken eerst, net als de bolletjes**: ze hangen niet aan het
    // profiel, dus ze mogen ook landen als er verder niets op je blad
    // verandert. De naam uit de benefit wordt hier een index: het boek wil
    // weten wélke spreuk het is, en dat weet alleen de bibliotheek.
    if (spreuken.length) {
      let lijst = [];
      try { lijst = await window.spreuken?.alle?.() || []; } catch { lijst = []; }
      const vind = (naam) => lijst.find(s =>
        String(s.name || '').toLowerCase() === String(naam || '').toLowerCase());
      let gezet = 0;
      for (const sp of spreuken) {
        const bron = vind(sp.naam);
        if (!bron?.index) continue;   // een naam die de bibliotheek niet kent raden we niet
        try {
          await api.post(`/player-spells/${charId}`, {
            ...bron, bron: sp.bron || '', cast: sp.cast || '', voorwaarden: sp.voorwaarden || [],
          });
          gezet++;
        } catch { /* één mislukte spreuk mag de rest niet tegenhouden */ }
      }
      if (gezet) window._showToast?.(`${icon('open-book')} ${gezet} ${gezet === 1 ? 'spreuk' : 'spreuken'} in je boek`);
    }
    // De bolletjes eerst: die hangen niet aan het profiel, dus ze mogen ook
    // staan als er verder niets op het blad verandert.
    //
    // **Ze gaan naar `playerTraits` en niet naar `playerTrackers`.** Dat tweede
    // is de bak die nergens in de app getoond wordt — hij staat alleen op het
    // geprinte blad, en de vijf handlers die hem ooit tekenden wijzen naar
    // id's die geen renderer meer maakt. Een feature die zijn uses netjes
    // opsloeg gaf de speler dus een rij bolletjes die hij nooit zag; gemeten:
    // in de hele campagne stond er precies één tracker, "test 0/3". `traits`
    // hangt aan de kaart van de feature in Progressie — dáár kijk je — en
    // draagt sinds vandaag ook `terug`, zodat een rust hem bijvult.
    for (const t of tellers) {
      try {
        await api.post(`/player-traits/${charId}`, {
          name: t.naam, source: 'benefit', maxUses: t.max, terug: t.terug, bron: t.bron,
          ...((t.opties || []).length ? { opties: t.opties } : {}),
        });
      } catch { /* één mislukte teller mag de rest niet tegenhouden */ }
    }
    if (tellers.length) {
      const keuzes = tellers.filter(t => (t.opties || []).length).length;
      window._showToast?.(keuzes === tellers.length
        ? `${icon('hourglass')} ${keuzes} ${keuzes === 1 ? 'keuze' : 'keuzes'} om te maken`
        : `${icon('hourglass')} ${tellers.length} ${
            tellers.length === 1 ? 'rij bolletjes' : 'rijen bolletjes'} erbij`);
    }
    if (!werk.length) { if (tellers.length || spreuken.length) _refresh(); return; }
    const prof = window._lastPlayerProfile || {};
    const patch = {};
    let skills = null;
    for (const v of werk) {
      if (v.veld === 'skillProfs') {
        if (!skills) {
          try { skills = typeof prof.skillProfs === 'string' ? JSON.parse(prof.skillProfs || '{}') : { ...(prof.skillProfs || {}) }; }
          catch { skills = {}; }
        }
        skills[v.sleutel] = v.naar;
      } else patch[v.veld] = v.naar;
    }
    if (skills) patch.skillProfs = JSON.stringify(skills);
    try {
      await api.patchPlayerProfile(charId, patch);
      window._showToast?.(`${icon('check')} Op je blad gezet`);
      _refresh();
    } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); }
  },

  async confirmFeat(key, safeKey, featName, clsName, lvl) {
    if (!featName || featName === '__custom__') return;
    const ctx = _lastRenderArgs?.ctx;
    if (!ctx?.charId) return;

    // 1. Sla op in featChoices
    await window.progressie.saveChoice(key, featName);

    // 2. Voeg toe aan Kenmerken & Eigenschappen (personage-tab, punt #3)
    try {
      const featDesc = _featDesc(featName);
      await api.addPlayerTrait(ctx.charId, {
        name:   featName,
        meta:   `Feat · Lv. ${lvl}`,
        desc:   featDesc,
        source: 'progression',
        index:  `progression-${key}`,
      });
    } catch(e) { /* stille fout — feat keuze is al opgeslagen */ }

    // 3. **Wat hij op je blad zet, vraagt hij eerst.** Een feat die stilletjes
    //    je Constitution ophoogt is precies het soort verandering waarvan je
    //    je later afvraagt waar hij vandaan kwam. Dus: wat er zou veranderen
    //    staat er, met de herkomst, en één klik doet het. Zelfde regel als bij
    //    een missiebeloning en een winkelprijs — de app rekent voor, jij tekent.
    try {
      const geeft = _featGeeft(featName, isEpicKey(key));
      const prof = window._lastPlayerProfile;
      if (geeft.length && prof) {
        const { voorstel, tellers, spreuken } = voorstelVoorBlad(geeft, prof, `${featName}, level ${lvl}`,
                                              { abMax: _abMax(isEpicKey(key)) });
        if (voorstel.length || tellers.length || spreuken.length) {
          _geeftVoorstelTonen(ctx.charId, voorstel, tellers, spreuken);
        }
      }
    } catch { /* het kiezen zelf is al gelukt */ }

    _refresh();
  },

  // Keuze wissen → terug naar picker
  async clearFeat(key) {
    await window.progressie.saveChoice(key, '');
    _refresh();
  },

  // Beschrijving van een feat tonen in een modal
  // Zorgt eerst dat SRD geladen is, dan direct uit cache — geen externe API-calls meer
  async openFeatDetail(featName) {
    // Altijd eerst laden, ook als er eerder een timing-probleem was
    await _loadSrd();

    const _setBody = (html) => {
      const mbody = document.getElementById('m-body');
      if (!mbody) return;
      mbody.innerHTML = html;
      _applyGlossaryToModal();
    };

    const desc = _featDesc(featName);

    window.app.openModal(featName, 'Feat',
      desc
        ? `<div class="prog-detail-desc">${_md(desc)}</div>`
        : _geenTekstBlok(featName)
    );

    if (desc) _applyGlossaryToModal();
  },

  // ── De tegels ────────────────────────────────────────────────────────────
  // Eén klik vouwt hem open waar hij staat, nog een klik bladert door — net als
  // in het archief, het bestiarium en de spreuken. De vergrootknop opent pas
  // het hele venster (`openFeature`), dat ongewijzigd bleef.
  tegel(fi) {
    const f = _featIndex[fi];
    if (!f) return;
    if (_progOpen !== fi) {
      const vorige = _progOpen;
      _progOpen = fi;
      _progBlad[fi] = _progBladen(f).findIndex(b => b.soort === 'beschrijving');
      if (_progBlad[fi] < 0) _progBlad[fi] = 0;
      // Allebei hertekenen: de tegel die dichtgaat staat vaak in een ander
      // level en dus in een ander raster.
      if (vorige != null) _progHerteken(vorige);
      _progHerteken(fi);
      setTimeout(() => document.querySelector(`.prog-tegel[data-sleutel="p${fi}"]`)
        ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 360);
      return;
    }
    const n = _progBladen(f).length;
    this.naar(fi, ((_progBlad[fi] || 0) + 1) % n);
  },

  async naar(fi, k) {
    const el = document.querySelector(`.prog-tegel.tegel--open[data-sleutel="p${fi}"]`);
    const f  = _featIndex[fi];
    if (!el || !f) return;
    const bladen = _progBladen(f);
    const vorige = _progBlad[fi] || 0;
    _progBlad[fi] = Math.max(0, Math.min(bladen.length - 1, k));
    if (_progBlad[fi] === vorige) return;
    const wissel = () => {
      const blad = el.querySelector('.tegel-blad');
      const b = bladen[_progBlad[fi]];
      blad.dataset.soort = b.soort;
      blad.innerHTML = _progBladInhoud(f, b, fi);
      el.querySelectorAll('.tegel-punt').forEach((p, j) => p.classList.toggle('is-aan', j === _progBlad[fi]));
    };
    if (window._tegelBlader) await window._tegelBlader(el, _progBlad[fi] > vorige ? 1 : -1, wissel);
    else wissel();
  },

  tegelDicht() {
    if (_progOpen == null) return;
    const fi = _progOpen;
    _progOpen = null;
    _progHerteken(fi);
  },

  vergroot(fi) {
    const tegel = () => document.querySelector(`.prog-tegel[data-sleutel="p${fi}"]`);
    if (!window._tegelVensterUit) return this.openFeature(fi);
    window._tegelVensterUit(tegel, () => this.openFeature(fi), () => true);
  },

  openFeature(fi) {
    const f = _featIndex[fi];
    if (!f) return;
    const favBtn = _lastRenderArgs?.ctx?.charId
      ? `<button class="prog-detail-fav${f._fav ? ' on' : ''}" onclick="window.progressie.toggleFav(${fi})">${f._fav ? '★ Favoriet' : '☆ Favoriet'}</button>` : '';
    const isChoice = _isChoiceFeat(f);
    const choices  = _lastRenderArgs?.ctx?.choices || {};
    const charId   = _lastRenderArgs?.ctx?.charId || null;
    // Hetzelfde blok als op de tegel: het venster en de kaart horen dezelfde
    // keuze te tonen, anders staat er op het ene scherm iets anders dan op het
    // andere.
    const slotsHtml = _slotsHtml(f);
    const detailChoice = (isChoice || slotsHtml) ? `
      <div class="prog-detail-choice">
        <label class="prog-detail-choice-label">${icon('pencil')} Jouw keuze</label>
        ${slotsHtml}
        ${isChoice ? _choiceField(f.key, true, choices, charId, f.name) : ''}
      </div>` : '';
    window.app.openModal(f.name, '', `
      <div class="prog-detail">
        <div class="prog-detail-body">
          <div class="prog-detail-chips">
            ${f.cat?.gegokt ? '' : `<span class="prog-detail-chip">${icon(f.cat.icon)} ${esc(f.cat.label)}</span>`}
            ${f.kind === 'eigen' ? '' : `<span class="prog-detail-chip">Level ${f.level}</span>`}
            <span class="prog-detail-chip prog-chip--${f.kind || 'class'}">${_kindLabel(f.kind)}</span>
            ${favBtn}
          </div>
          ${window.schetsen?.bladHtml(f.ruweNaam || f.name, f.subName, f.clsName) || ''}
          ${(() => {
            const tekst = f.desc || _srdDesc(f.name, f.clsName);
            if (tekst) return `<div class="prog-detail-desc">${_md(tekst)}</div>`;
            // Geen tekst omdat deze campagne de bronteksten niet mag zien:
            // dan geen leeg vak maar een verwijzing. Zie window.app.bronLink.
            return f.kind === 'eigen' ? '' : _geenTekstBlok(f.name);
          })()}
          ${_geeftVanFeature(f)}
          ${detailChoice}
          ${(() => {
            // Een feature is niet alleen iets om te lezen: Rage heeft ladingen
            // en een aantekening. Dat stond in een tweede lijst op het
            // personageblad met exact dezelfde namen erin. Nu hangt het hier,
            // aan de kaart van die feature zelf.
            //
            // **En het staat er altijd, ook als er nog niets is.** Hier stond
            // `if (!t) return ''`, waardoor je het blok pas zag nadat je de
            // feature elders had vastgezet — een knop in een zoeklijstje dat
            // niemand vond. Gemeten: 122 regels, 12 met bolletjes, nul met een
            // aantekening. Niet omdat niemand het wil; omdat het onvindbaar
            // was. De regel ontstaat nu bij de eerste aanraking.
            if (!charId) return '';   // de DM kijkt naar de bibliotheek
            return window._bijhoudenBlokHtml?.(f.bij, _bijMeta(f), _stand(f)) || '';
          })()}
          ${f.traitId ? `<button type="button" class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._playerTraitDelete('${escArg(f.traitId)}')">${icon('trash')} Verwijderen</button>` : ''}
        </div>
      </div>`);
    _applyGlossaryToModal(); window.schetsen?.start(document.getElementById('m-body'));
    // **Zodat een handler de kaart opnieuw kan tekenen.** Het bijhoudenblok
    // verandert van vórm als je iets aanraakt (een keuzelijst verschijnt, het
    // levelvakje komt erbij), dus een losse DOM-bewerking zou per veld anders
    // zijn. Eén haak, en hij wijst altijd naar de kaart die openstaat.
    window._progDetailHerteken = () => this.openFeature(fi);
  },

  async toggleFav(fi) {
    const ctx = _lastRenderArgs?.ctx;
    if (!ctx?.charId) return;
    const f = _featIndex[fi];
    if (!f) return;
    const favs = new Set(Array.isArray(ctx.favorites) ? ctx.favorites : []);
    if (favs.has(f.key)) favs.delete(f.key); else favs.add(f.key);
    ctx.favorites = [...favs];
    if (_lastRenderArgs) _lastRenderArgs.ctx = ctx;
    try { await api.patchPlayerProfile(ctx.charId, { featFavorites: JSON.stringify(ctx.favorites) }); } catch {}
    // Het venster ging dicht en de hele tijdlijn werd opnieuw getekend — dat
    // las als een pagina die herlaadt, terwijl je alleen een sterretje
    // aantikte. Nu draait de ster ter plekke om en blijft het venster staan;
    // de lijst eronder wordt wel bijgewerkt.
    const knop = document.querySelector('#modal-overlay.active .prog-detail-fav');
    if (knop) {
      const aan = favs.has(f.key);
      knop.classList.toggle('on', aan);
      knop.textContent = aan ? '★ Favoriet' : '☆ Favoriet';
    }
    f._fav = favs.has(f.key);
    _refresh();
  },

  async saveChoice(key, value) {
    const ctx = _lastRenderArgs?.ctx;
    if (!ctx?.charId) return;
    if (!ctx.choices) ctx.choices = {};
    if (value?.trim()) ctx.choices[key] = value.trim();
    else delete ctx.choices[key];
    if (_lastRenderArgs) _lastRenderArgs.ctx = ctx;
    try { await api.patchPlayerProfile(ctx.charId, { featChoices: JSON.stringify(ctx.choices) }); } catch {}
    _refresh();
  },

  // ── DM-editor ─────────────────────────────────────────────────
  async openEditor() {
    const [raw] = await Promise.all([api.progression().catch(() => null), _loadSrd(), _loadBackgrounds(), _loadFeatLib(), _laadEisBronnen()]);
    if (!raw) { alert('Kon progressiedata niet laden.'); return; }
    _edit = JSON.parse(JSON.stringify(raw));
    if (!_edit.classes) _edit.classes = {};
    if (!_edit.species) _edit.species = {};
    if (!_edit.gedeeld) _edit.gedeeld = { asiLevels: [4,8,12,16], subclassLevel: 3, epicBoonLevel: 19 };
    if (!_edit.feats || typeof _edit.feats !== 'object') _edit.feats = _seedFeatLibrary();
    if (!Array.isArray(_edit.feats.general)) _edit.feats.general = [];
    if (!Array.isArray(_edit.feats.epic))    _edit.feats.epic = [];
    if (!_edit.backgrounds || typeof _edit.backgrounds !== 'object' || !Object.keys(_edit.backgrounds).length)
      _edit.backgrounds = JSON.parse(JSON.stringify(_bgLib || {}));
    _editDirty = false;
    const firstClass = Object.keys(_edit.classes)[0];
    _editSel = firstClass ? { type: 'class', key: firstClass } : null;
    window.app.openModal('Progressie bewerken', 'Klassen, subklassen, soorten en feats — startpunt, vrij aan te passen', _editorHtml());
    document.querySelector('#modal-overlay .modal')?.classList.add('modal--wide');
  },
  selectEntry(type, key) { _editSel = { type, key }; _refreshEditor(); },
  addClass() {
    const naam = prompt('Naam van de nieuwe klasse:'); if (!naam) return;
    if (_edit.classes[naam]) { alert('Bestaat al.'); return; }
    _edit.classes[naam] = { subclassLabel: 'Subklasse', subclassLevel: 3, levels: {}, subclasses: {} };
    _editSel = { type: 'class', key: naam }; _editDirty = true; _refreshEditor();
  },
  addSpecies() {
    const naam = prompt('Naam van de nieuwe soort/ras:'); if (!naam) return;
    if (_edit.species[naam]) { alert('Bestaat al.'); return; }
    _edit.species[naam] = { levels: { '1': [] } };
    _editSel = { type: 'species', key: naam }; _editDirty = true; _refreshEditor();
  },
  addBackground() {
    const naam = prompt('Naam van de nieuwe background:'); if (!naam) return;
    if (!_edit.backgrounds) _edit.backgrounds = {};
    if (_edit.backgrounds[naam]) { alert('Bestaat al.'); return; }
    _edit.backgrounds[naam] = { levels: { '1': [] } };
    _editSel = { type: 'background', key: naam }; _editDirty = true; _refreshEditor();
  },
  removeEntry() {
    if (!_editSel) return;
    if (!confirm(`"${_editSel.key}" verwijderen uit de progressie?`)) return;
    if (_editSel.type === 'class') delete _edit.classes[_editSel.key];
    else if (_editSel.type === 'background') delete _edit.backgrounds[_editSel.key];
    else delete _edit.species[_editSel.key];
    _editSel = null; _editDirty = true; _refreshEditor();
  },
  addSubclass() {
    if (_editSel?.type !== 'class') return;
    const naam = prompt('Naam van de subklasse:'); if (!naam) return;
    const c = _edit.classes[_editSel.key];
    if (!c.subclasses) c.subclasses = {};
    if (c.subclasses[naam]) { alert('Bestaat al.'); return; }
    c.subclasses[naam] = { levels: {} }; _editDirty = true; _refreshEditor();
  },
  removeSubclass(name) {
    if (_editSel?.type !== 'class') return;
    if (!confirm(`Subklasse "${name}" verwijderen?`)) return;
    delete _edit.classes[_editSel.key].subclasses[name]; _editDirty = true; _refreshEditor();
  },
  addFeature(scope, sub, level) {
    const node = _scopeNode(scope, sub); if (!node) return;
    if (!node.levels) node.levels = {};
    if (!node.levels[level]) node.levels[level] = [];
    node.levels[level].push({ name: 'Nieuwe feature', desc: '' }); _editDirty = true; _refreshEditor();
  },
  removeFeature(scope, sub, level, idx) {
    const node = _scopeNode(scope, sub); if (!node?.levels?.[level]) return;
    node.levels[level].splice(idx, 1);
    if (!node.levels[level].length) delete node.levels[level]; _editDirty = true; _refreshEditor();
  },
  editFeature(scope, sub, level, idx, field, value) {
    const node = _scopeNode(scope, sub);
    if (node?.levels?.[level]?.[idx]) { node.levels[level][idx][field] = value; _editDirty = true; }
  },
  // ── Feat-bibliotheek ──
  selectFeats() { _editSel = { type: 'feats' }; _refreshEditor(); },
  addFeatLib(group) {
    if (!_edit.feats[group]) _edit.feats[group] = [];
    _edit.feats[group].push({ name: 'Nieuwe feat', desc: '' });
    _editDirty = true; _refreshEditor();
  },
  editFeatLib(group, idx, field, value) {
    const f = _edit.feats?.[group]?.[idx];
    if (f) { f[field] = value; _editDirty = true; }
  },
  removeFeatLib(group, idx) {
    if (!_edit.feats?.[group]?.[idx]) return;
    if (!confirm(`Feat "${_edit.feats[group][idx].name}" verwijderen?`)) return;
    _edit.feats[group].splice(idx, 1); _editDirty = true; _refreshEditor();
  },
  async uploadMedia(scope, sub, level, idx, input) {
    const file = input.files?.[0]; if (!file) return;
    const id = 'feat_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try {
      await api.uploadFile(id, file);
      const node = _scopeNode(scope, sub);
      const feat = node?.levels?.[level]?.[idx];
      if (feat) { feat.img = id; feat.imgKind = file.type.startsWith('video') ? 'video' : 'image'; }
      _refreshEditor(); _toast('Media toegevoegd — vergeet niet op te slaan.');
    } catch(e) { alert('Upload mislukt: ' + e.message); }
  },
  pickMedia(scope, sub, level, idx) {
    window.mediaPicker.open({
      type: 'afbeelding',
      onSelect: (fileId) => {
        const node = _scopeNode(scope, sub);
        const feat = node?.levels?.[level]?.[idx];
        if (feat) { feat.img = fileId; feat.imgKind = 'image'; _editDirty = true; }
        _refreshEditor(); _toast('Afbeelding gekoppeld — vergeet niet op te slaan.');
      },
    });
  },
  removeMedia(scope, sub, level, idx) {
    const node = _scopeNode(scope, sub);
    const feat = node?.levels?.[level]?.[idx];
    if (feat) { delete feat.img; delete feat.imgKind; } _refreshEditor();
  },
  async save() {
    try {
      await api.saveProgression({ bron: 'Aangepast door de DM', classes: _edit.classes, species: _edit.species, gedeeld: _edit.gedeeld, feats: _edit.feats, backgrounds: _edit.backgrounds });
      _editDirty = false;
      window.app.closeModal();
      _toast('Progressie opgeslagen.');
      _refresh();
    } catch(e) { alert('Opslaan mislukt: ' + e.message); }
  },
  closeEditor() {
    if (_editDirty && !confirm('Niet-opgeslagen wijzigingen worden verworpen. Toch sluiten?')) return;
    _editDirty = false;
    window.app.closeModal();
  },
  // Dubbele bevestiging: typ exact RESET om de hele progressie terug te zetten.
  async resetSeed() {
    const answer = prompt(
      '⚠️ LET OP — dit zet ALLE klassen, subklassen, soorten én feats terug naar de ' +
      'meegeleverde 2024-startdata. Al je eigen aanpassingen gaan onherroepelijk verloren.\n\n' +
      'Typ RESET (in hoofdletters) om door te gaan:');
    if (answer !== 'RESET') { if (answer !== null) _toast('Reset geannuleerd.'); return; }
    try {
      await api.resetProgression();
      _edit = JSON.parse(JSON.stringify(await api.progression()));
      if (!_edit.feats) _edit.feats = _seedFeatLibrary();
      _editDirty = false;
      _editSel = { type: 'class', key: Object.keys(_edit.classes)[0] };
      _refreshEditor(); _toast('Teruggezet naar de startdata.');
    } catch(e) { alert(e.message); }
  },
};

// ── DM-editor helpers ──────────────────────────────────────────────
let _edit      = null;
let _editSel   = null;
let _editDirty = false;

function _scopeNode(scope, sub) {
  if (scope === 'species') return _edit.species[_editSel.key];
  if (scope === 'background') return _edit.backgrounds[_editSel.key];
  const c = _edit.classes[_editSel.key];
  return sub ? c.subclasses?.[sub] : c;
}

function _editorHtml() {
  const classList  = Object.keys(_edit.classes).sort().map(k =>
    `<button class="prog-ed-item${_editSel?.type==='class'&&_editSel.key===k?' active':''}"
      onclick="window.progressie.selectEntry('class','${escArg(k)}')">${esc(k)}</button>`).join('');
  const specList = Object.keys(_edit.species).sort().map(k =>
    `<button class="prog-ed-item${_editSel?.type==='species'&&_editSel.key===k?' active':''}"
      onclick="window.progressie.selectEntry('species','${escArg(k)}')">${esc(k)}</button>`).join('');
  const bgList = Object.keys(_edit.backgrounds || {}).sort().map(k =>
    `<button class="prog-ed-item${_editSel?.type==='background'&&_editSel.key===k?' active':''}"
      onclick="window.progressie.selectEntry('background','${escArg(k)}')">${esc(k)}</button>`).join('');
  return `
    <div class="prog-ed">
      <div class="prog-ed-side">
        <div class="prog-ed-group">
          <div class="prog-ed-group-head"><span>Klassen</span>
            <button class="prog-ed-add" onclick="window.progressie.addClass()" title="Klasse toevoegen">${icon('plus')}</button></div>
          ${classList || '<p class="prog-ed-empty">—</p>'}
        </div>
        <div class="prog-ed-group">
          <div class="prog-ed-group-head"><span>Soorten</span>
            <button class="prog-ed-add" onclick="window.progressie.addSpecies()" title="Soort toevoegen">${icon('plus')}</button></div>
          ${specList || '<p class="prog-ed-empty">—</p>'}
        </div>
        <div class="prog-ed-group">
          <div class="prog-ed-group-head"><span>Backgrounds</span>
            <button class="prog-ed-add" onclick="window.progressie.addBackground()" title="Background toevoegen">${icon('plus')}</button></div>
          ${bgList || '<p class="prog-ed-empty">—</p>'}
        </div>
        <div class="prog-ed-group">
          <div class="prog-ed-group-head"><span>Overig</span></div>
          <button class="prog-ed-item${_editSel?.type==='feats'?' active':''}"
            onclick="window.progressie.selectFeats()">${icon('hexagon')} Feats</button>
        </div>
      </div>
      <div class="prog-ed-main" id="prog-ed-main">${_editorMain()}</div>
    </div>
    <div class="prog-ed-foot">
      <button class="prog-ed-reset" onclick="window.progressie.resetSeed()"
        title="Naar 2024-startdata terugzetten (vraagt bevestiging)">${icon('refresh-cw')}</button>
      <span class="prog-ed-foot-spacer"></span>
      <button class="prog-ed-cancel" onclick="window.progressie.closeEditor()" title="Sluiten zonder opslaan">${icon('x')} Annuleren</button>
      <button class="prog-ed-save" onclick="window.progressie.save()" title="Opslaan">${icon('save')} Opslaan</button>
    </div>`;
}

function _featRow(scope, sub, lvl, i, f) {
  const s = scope, su = sub || '';
  const cur  = f.cat || '';
  const opts = ['<option value="">— auto —</option>',
    ..._CAT_CHOICES.map(c => `<option value="${c}"${cur===c?' selected':''}>${_catById(c).label}</option>`)].join('');
  const hasMedia = !!f.img;
  return `
    <div class="prog-ed-feat">
      <div class="prog-ed-feat-fields">
        <input class="prog-ed-in prog-ed-name" value="${esc(f.name)}" placeholder="Naam"
          oninput="window.progressie.editFeature('${s}','${su}',${lvl},${i},'name',this.value)">
        <textarea class="prog-ed-in prog-ed-desc" rows="2" placeholder="Beschrijving (uitleg)"
          oninput="window.progressie.editFeature('${s}','${su}',${lvl},${i},'desc',this.value)">${esc(f.desc||'')}</textarea>
      </div>
      <div class="prog-ed-feat-tools">
        <select class="prog-ed-cat" title="Categorie" onchange="window.progressie.editFeature('${s}','${su}',${lvl},${i},'cat',this.value)">${opts}</select>
        <div class="prog-ed-feat-icons">
          <button class="prog-ed-media" title="Afbeelding uit bibliotheek kiezen"
            onclick="window.progressie.pickMedia('${s}','${su}',${lvl},${i})">${icon('folder-open')}</button>
          <label class="prog-ed-media${hasMedia?' has':''}" title="${hasMedia?'Media vervangen':'Afbeelding of filmpje uploaden'}"
            >${hasMedia?(f.imgKind==='video'?icon('play'):icon('image')):icon('image')}
            <input type="file" accept="image/*,video/mp4,video/webm" style="display:none"
              onchange="window.progressie.uploadMedia('${s}','${su}',${lvl},${i},this)"></label>
          ${hasMedia?`<button class="prog-ed-del" title="Media verwijderen"
            onclick="window.progressie.removeMedia('${s}','${su}',${lvl},${i})">${icon('x')}</button>`:''}
          <button class="prog-ed-del" title="Feature verwijderen"
            onclick="window.progressie.removeFeature('${s}','${su}',${lvl},${i})">${icon('trash')}</button>
        </div>
      </div>
    </div>`;
}

// Automatisch toegekende, gedeelde markers (niet per klasse opgeslagen maar
// op renderniveau ingevoegd). Read-only ter info zodat de DM ze ziet staan.
function _sharedMarkers(lvl) {
  const g = _edit.gedeeld || {};
  const out = [];
  if ((g.subclassLevel || 3) === lvl)
    out.push(`<span class="prog-ed-marker prog-ed-marker--sub" title="Op dit level kiest de speler een subklasse (automatisch)">${icon('crossed-swords',{cls:'icon-gi'})} Subklasse-keuze</span>`);
  if ((g.asiLevels || [4,8,12,16]).includes(lvl))
    out.push(`<span class="prog-ed-marker prog-ed-marker--asi" title="Ability Score Improvement / feat-keuze (automatisch op dit level)">${icon('hexagon')} ASI / feat</span>`);
  if ((g.epicBoonLevel || 19) === lvl)
    out.push(`<span class="prog-ed-marker prog-ed-marker--boon" title="Epic Boon-keuze (automatisch op dit level)">${icon('sparkles')} Epic Boon</span>`);
  return out.length ? `<div class="prog-ed-markers">${out.join('')}</div>` : '';
}

function _levelEditor(scope, sub, levels) {
  if (scope === 'background') {
    // Backgrounds hebben geen levels — platte lijst van onderdelen (op niveau 1).
    const feats = levels?.[1] || levels?.['1'] || [];
    const rows  = feats.map((f, i) => _featRow('background', '', 1, i, f)).join('');
    return `<div class="prog-ed-feats" style="margin-top:4px">${rows}
      <button class="prog-ed-addfeat" onclick="window.progressie.addFeature('background','',1)" title="Onderdeel toevoegen">${icon('plus')} onderdeel</button>
    </div>`;
  }
  if (scope === 'species') {
    const lvls = new Set([1, ...Object.keys(levels||{}).map(Number)]);
    return [...lvls].sort((a,b)=>a-b).map(lvl => {
      const feats = levels?.[lvl] || [];
      const rows  = feats.map((f,i) => _featRow('species','',lvl,i,f)).join('');
      return `<div class="prog-ed-lvl"><span class="prog-ed-lvlnum">lvl ${lvl}</span>
        <div class="prog-ed-feats">${rows}
          <button class="prog-ed-addfeat" onclick="window.progressie.addFeature('species','',${lvl})" title="Feature toevoegen">${icon('plus')} feature</button>
        </div></div>`;
    }).join('');
  }
  return Array.from({length:20},(_,i)=>i+1).map(lvl => {
    const feats   = levels?.[lvl] || [];
    const markers = _sharedMarkers(lvl);
    if (!feats.length && !markers)
      return `<div class="prog-ed-lvl prog-ed-lvl--empty"><span class="prog-ed-lvlnum">${lvl}</span>
        <button class="prog-ed-addfeat" onclick="window.progressie.addFeature('${scope}','${sub||''}',${lvl})" title="Feature toevoegen">${icon('plus')} feature</button></div>`;
    const rows = feats.map((f,i) => _featRow(scope, sub||'', lvl, i, f)).join('');
    return `<div class="prog-ed-lvl"><span class="prog-ed-lvlnum">${lvl}</span>
      <div class="prog-ed-feats">${markers}${rows}
        <button class="prog-ed-addfeat" onclick="window.progressie.addFeature('${scope}','${sub||''}',${lvl})" title="Feature toevoegen">${icon('plus')} feature</button>
      </div></div>`;
  }).join('');
}

function _levelEditorSub(subName, levels) {
  const start = _edit.gedeeld?.subclassLevel || 3;
  return Array.from({length: 20 - start + 1}, (_, i) => start + i).map(lvl => {
    const feats = levels?.[lvl] || [];
    if (!feats.length)
      return `<div class="prog-ed-lvl prog-ed-lvl--empty"><span class="prog-ed-lvlnum">${lvl}</span>
        <button class="prog-ed-addfeat" onclick="window.progressie.addFeature('class','${escArg(subName)}',${lvl})" title="Feature toevoegen">${icon('plus')}</button></div>`;
    const rows = feats.map((f,i) => _featRow('class', subName, lvl, i, f)).join('');
    return `<div class="prog-ed-lvl"><span class="prog-ed-lvlnum">${lvl}</span>
      <div class="prog-ed-feats">${rows}
        <button class="prog-ed-addfeat" onclick="window.progressie.addFeature('class','${escArg(subName)}',${lvl})" title="Feature toevoegen">${icon('plus')}</button>
      </div></div>`;
  }).join('');
}

function _featLibSection(group, label) {
  const list = _edit.feats?.[group] || [];
  const rows = list.map((f, i) => `
    <div class="prog-ed-feat">
      <div class="prog-ed-feat-fields">
        <input class="prog-ed-in prog-ed-name" value="${esc(f.name||'')}" placeholder="Naam van de feat"
          oninput="window.progressie.editFeatLib('${group}',${i},'name',this.value)">
        <textarea class="prog-ed-in prog-ed-desc" rows="2" placeholder="Beschrijving (uitleg)"
          oninput="window.progressie.editFeatLib('${group}',${i},'desc',this.value)">${esc(f.desc||'')}</textarea>
      </div>
      <div class="prog-ed-feat-tools">
        <button class="prog-ed-del" title="Feat verwijderen"
          onclick="window.progressie.removeFeatLib('${group}',${i})">${icon('trash')}</button>
      </div>
    </div>`).join('');
  return `
    <div class="prog-ed-featlib-group">
      <div class="prog-ed-subs-head"><span>${esc(label)} <em class="prog-ed-count">(${list.length})</em></span>
        <button class="prog-ed-add" onclick="window.progressie.addFeatLib('${group}')" title="Feat toevoegen">${icon('plus')} feat</button></div>
      <div class="prog-ed-feats">${rows || '<p class="prog-ed-empty">Nog geen feats.</p>'}</div>
    </div>`;
}

function _editorMain() {
  if (!_editSel) return '<p class="prog-ed-empty">Kies links een klasse, soort of de feats — of voeg er een toe.</p>';
  if (_editSel.type === 'feats') {
    return `<div class="prog-ed-main-head"><h4>Feats <span>bibliotheek</span></h4></div>
      <p class="prog-ed-hint">${icon('hexagon')} Deze feats verschijnen in de keuzelijst die spelers zien op ASI- en Epic Boon-levels. Laat de beschrijving leeg om op de SRD-standaard terug te vallen.</p>
      ${_featLibSection('general', 'General feats')}
      ${_featLibSection('epic', 'Epic Boons')}`;
  }
  if (_editSel.type === 'species') {
    const sp = _edit.species[_editSel.key];
    return `<div class="prog-ed-main-head"><h4>${esc(_editSel.key)} <span>soort</span></h4>
      <button class="prog-ed-removeentry" onclick="window.progressie.removeEntry()" title="Soort verwijderen">${icon('trash')} Verwijderen</button></div>
      ${_levelEditor('species', '', sp.levels)}`;
  }
  if (_editSel.type === 'background') {
    const bg = _edit.backgrounds[_editSel.key];
    return `<div class="prog-ed-main-head"><h4>${esc(_editSel.key)} <span>background</span></h4>
      <button class="prog-ed-removeentry" onclick="window.progressie.removeEntry()" title="Background verwijderen">${icon('trash')} Verwijderen</button></div>
      <p class="prog-ed-hint">${icon('scroll-text')} Onderdelen van deze background (Ability Scores, Origin-feat, Skill Proficiencies, Tool, Equipment). Spelers zien ze in hun progressie wanneer ze deze background kiezen.</p>
      ${_levelEditor('background', '', bg.levels)}`;
  }
  const c    = _edit.classes[_editSel.key];
  const subs = Object.keys(c.subclasses || {}).map(sn => `
    <div class="prog-ed-subblock">
      <div class="prog-ed-subhead">${esc(sn)}
        <button class="prog-ed-del" onclick="window.progressie.removeSubclass('${escArg(sn)}')" title="Subklasse verwijderen">${icon('trash')}</button></div>
      ${_levelEditorSub(sn, c.subclasses[sn].levels)}
    </div>`).join('');
  return `
    <div class="prog-ed-main-head"><h4>${esc(_editSel.key)} <span>klasse</span></h4>
      <button class="prog-ed-removeentry" onclick="window.progressie.removeEntry()" title="Klasse verwijderen">${icon('trash')} Verwijderen</button></div>
    <div class="prog-ed-cls-levels">${_levelEditor('class', '', c.levels)}</div>
    <div class="prog-ed-subs">
      <div class="prog-ed-subs-head"><span>Subklassen</span>
        <button class="prog-ed-add" onclick="window.progressie.addSubclass()" title="Subklasse toevoegen">${icon('plus')} subklasse</button></div>
      ${subs || '<p class="prog-ed-empty">Nog geen subklassen.</p>'}
    </div>`;
}

function _refreshEditor() {
  const body = document.getElementById('m-body');
  if (body) body.innerHTML = _editorHtml();
  document.querySelector('#modal-overlay .modal')?.classList.add('modal--wide');
}

function _toast(msg) {
  const t = document.createElement('div');
  t.className = 'map-toast'; t.innerHTML = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('map-toast--show'));
  setTimeout(() => { t.classList.remove('map-toast--show'); t.addEventListener('transitionend', () => t.remove(), { once: true }); }, 3000);
}

// Herlaad wanneer DM de data wijzigt
window.addEventListener('progression:reload', () => { _refresh(); });
